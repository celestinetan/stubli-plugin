<?php
/**
 * The journal: short written entries, for everyone or only you (Q17, Q21).
 *
 * @package Stubli
 */

namespace Stubli;

use WP_Error;
use WP_Query;

defined( 'ABSPATH' ) || exit;

/**
 * Journal entries are ordinary posts in the "status" format. They live in
 * the Journal tab only: never on the home page, never in the RSS feed, so
 * they never reach anyone's reader. "Only me" entries are private posts.
 */
class Journal {

	const TOPICS     = 5;
	const TOPIC_NAME = 20;
	const PINS       = 3;

	const MAX_LENGTH = 5000;
	const MAX_TITLE  = 120;
	const QUERY_VAR  = 'stubli_journal';

	/**
	 * Register hooks.
	 */
	public static function init() {
		add_action( 'init', array( self::class, 'rewrite' ) );
		add_action( 'init', array( self::class, 'register_shelf' ), 5 );
		add_filter( 'query_vars', array( self::class, 'query_vars' ) );
		add_filter( 'request', array( self::class, 'route' ), 5 );
		add_action( 'pre_get_posts', array( self::class, 'keep_out_of_feeds' ) );
	}

	/**
	 * Entries the owner files into a collection carry the "filed" mark of
	 * this private taxonomy, so a collection's grid can ask for "photo posts
	 * or filed entries" in one query. Nobody sees it; it has no pages.
	 */
	const SHELF = 'stubli_shelf';

	/**
	 * Register the private mark.
	 */
	public static function register_shelf() {
		register_taxonomy(
			self::SHELF,
			'post',
			array(
				'public'            => false,
				'show_ui'           => false,
				'show_in_rest'      => false,
				'show_in_nav_menus' => false,
				'rewrite'           => false,
				'query_var'         => false,
				'hierarchical'      => false,
			)
		);
	}

	/**
	 * Put an entry in a collection, or take it out ('' = none). In a
	 * collection it shows as a tile like a photo post: its first photo, or a
	 * paper tile with its title and first lines ($tile 'words'). It stays in
	 * the Journal tab either way.
	 *
	 * @param int    $id         Entry.
	 * @param string $collection Collection name, or ''.
	 * @param string $tile       'photo' or 'words'.
	 * @return array|WP_Error The entry, as get() shapes it.
	 */
	public static function file( $id, $collection, $tile = 'photo' ) {
		$post = self::own_entry( $id );
		if ( ! $post ) {
			return new WP_Error( 'stubli_not_found', __( 'That entry isn\'t here any more.', 'stubli' ), array( 'status' => 404 ) );
		}
		$collection = trim( (string) $collection );
		if ( '' === $collection ) {
			wp_set_object_terms( $post->ID, array(), self::SHELF );
			delete_post_meta( $post->ID, '_stubli_filed' );
			delete_post_meta( $post->ID, '_stubli_tile' );
			wp_set_post_categories( $post->ID, array( (int) get_option( 'default_category' ) ) );
			return self::get( $post->ID );
		}
		$cat = Posts::collection_id( $collection );
		if ( ! $cat ) {
			return new WP_Error( 'stubli_bad_collection', __( 'That collection name didn\'t work. Try another.', 'stubli' ), array( 'status' => 400 ) );
		}
		wp_set_post_categories( $post->ID, array( (int) $cat ) );
		wp_set_object_terms( $post->ID, 'filed', self::SHELF );
		update_post_meta( $post->ID, '_stubli_filed', 1 );
		update_post_meta( $post->ID, '_stubli_tile', 'words' === $tile ? 'words' : 'photo' );
		return self::get( $post->ID );
	}

	/**
	 * Is this entry filed into a collection?
	 *
	 * @param int $id Entry.
	 * @return bool
	 */
	public static function is_filed( $id ) {
		return (bool) get_post_meta( (int) $id, '_stubli_filed', true );
	}

	/**
	 * The photo a filed entry shows as its tile: its first photo, unless the
	 * owner chose words. 0 for a paper tile.
	 *
	 * @param int $id Entry.
	 * @return int Attachment ID.
	 */
	public static function tile_photo( $id ) {
		if ( 'words' === get_post_meta( (int) $id, '_stubli_tile', true ) ) {
			return 0;
		}
		return self::first_photo( $id );
	}

	/**
	 * The address of an entry's tile photo, as the Journal tab draws it (0.69.0), or '' for a paper tile.
	 *
	 * @param int $id Entry.
	 * @return string
	 */
	public static function tile_url( $id ) {
		$photo = self::tile_photo( $id );
		$src   = $photo ? wp_get_attachment_image_src( $photo, 'stubli-tile' ) : false;
		return $src ? (string) $src[0] : '';
	}

	/**
	 * The first photo in an entry's text, 0 if none.
	 *
	 * @param int $id Entry.
	 * @return int
	 */
	public static function first_photo( $id ) {
		$post = get_post( (int) $id );
		if ( $post && preg_match( '#data-photo-id="(\d+)"#', (string) $post->post_content, $m ) && 'attachment' === get_post_type( (int) $m[1] ) ) {
			return (int) $m[1];
		}
		// A post written before Stubli: the first photo WordPress's editor put in its text (0.82.0).
		if ( $post && preg_match( '#<img\b[^>]*\bwp-image-(\d+)#', (string) $post->post_content, $m ) && self::is_words_post( $post ) && 'attachment' === get_post_type( (int) $m[1] ) ) {
			return (int) $m[1];
		}
		return 0;
	}

	/**
	 * The first lines of an entry, for a paper tile.
	 *
	 * @param WP_Post $post Entry.
	 * @param int     $words How many words.
	 * @return string Plain text.
	 */
	public static function opening( $post, $words = 40 ) {
		$text = preg_replace( '#<figure\b.*?</figure>#is', ' ', (string) $post->post_content );
		$text = html_entity_decode( wp_strip_all_tags( strip_shortcodes( str_replace( '</', ' </', (string) $text ) ) ), ENT_QUOTES, 'UTF-8' );
		return wp_trim_words( trim( (string) preg_replace( '/\s+/', ' ', $text ) ), $words, '…' );
	}

	/**
	 * The owner's journal topics (0.51.0): up to five, each a short name or emoji, like collection tabs. An entry has
	 * at most one (meta _stubli_topic); the Journal tab shows them as filters.
	 *
	 * @return array[] { id: int, name: string }
	 */
	public static function topics() {
		$out = array();
		foreach ( (array) get_option( 'stubli_journal_topics', array() ) as $t ) {
			if ( is_array( $t ) && ! empty( $t['id'] ) && '' !== (string) ( $t['name'] ?? '' ) ) {
				$out[] = array( 'id' => (int) $t['id'], 'name' => (string) $t['name'] );
			}
		}
		return array_slice( $out, 0, self::TOPICS );
	}

	/**
	 * Save the topics, in the order given. New ones (no id) get one; an entry whose topic is gone has none.
	 *
	 * @param array $list [ { id?, name } ].
	 * @return array[]|WP_Error The topics now.
	 */
	public static function save_topics( array $list ) {
		$next = max( 1, (int) get_option( 'stubli_journal_topic_next', 1 ) );
		$old  = array_column( self::topics(), 'id' );
		$next = max( $next, $old ? max( $old ) + 1 : 1 );
		$out  = array();
		$seen = array();
		foreach ( $list as $t ) {
			$name = trim( mb_substr( sanitize_text_field( (string) ( is_array( $t ) ? ( $t['name'] ?? '' ) : '' ) ), 0, self::TOPIC_NAME ) );
			if ( '' === $name || isset( $seen[ mb_strtolower( $name ) ] ) ) {
				continue;
			}
			$seen[ mb_strtolower( $name ) ] = true;
			$id    = (int) ( $t['id'] ?? 0 );
			$out[] = array( 'id' => in_array( $id, $old, true ) ? $id : $next++, 'name' => $name );
		}
		if ( count( $out ) > self::TOPICS ) {
			/* translators: %s: how many topics there can be */
			return new WP_Error( 'stubli_topics', sprintf( __( 'Up to %s topics.', 'stubli' ), self::TOPICS ), array( 'status' => 400 ) );
		}
		update_option( 'stubli_journal_topics', $out, false );
		update_option( 'stubli_journal_topic_next', $next, false );
		$keep = array_column( $out, 'id' );
		$tagged = get_posts( array( 'post_type' => 'post', 'post_status' => 'any', 'numberposts' => -1, 'fields' => 'ids', 'meta_key' => '_stubli_topic' ) ); // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
		foreach ( $tagged as $pid ) {
			if ( ! in_array( (int) get_post_meta( $pid, '_stubli_topic', true ), $keep, true ) ) {
				delete_post_meta( $pid, '_stubli_topic' );
			}
		}
		return self::topics();
	}

	/**
	 * An entry's topic id, or 0.
	 *
	 * @param int $id Post ID.
	 * @return int
	 */
	public static function topic_of( $id ) {
		$t = (int) get_post_meta( $id, '_stubli_topic', true );
		return $t && in_array( $t, array_column( self::topics(), 'id' ), true ) ? $t : 0;
	}

	/**
	 * Give an entry a topic (0 for none).
	 *
	 * @param int $id    Post ID.
	 * @param int $topic Topic id.
	 */
	public static function set_topic( $id, $topic ) {
		$topic = (int) $topic;
		if ( $topic && in_array( $topic, array_column( self::topics(), 'id' ), true ) ) {
			update_post_meta( $id, '_stubli_topic', $topic );
		} else {
			delete_post_meta( $id, '_stubli_topic' );
		}
	}

	/**
	 * Entries pinned to the top of the Journal tab, in order (up to three, public entries only).
	 *
	 * @return int[]
	 */
	public static function pins() {
		$out = array();
		foreach ( (array) get_option( 'stubli_journal_pins', array() ) as $id ) {
			$id = (int) $id;
			if ( $id && 'publish' === get_post_status( $id ) && has_post_format( 'status', $id ) && ! in_array( $id, $out, true ) ) {
				$out[] = $id;
			}
		}
		return array_slice( $out, 0, self::PINS );
	}

	/**
	 * Pin entries to the top of the Journal tab.
	 *
	 * @param array $ids Entry ids, in order.
	 * @return int[]|WP_Error
	 */
	public static function set_pins( array $ids ) {
		$ids = array_values( array_unique( array_filter( array_map( 'intval', $ids ) ) ) );
		if ( count( $ids ) > self::PINS ) {
			/* translators: %s: how many entries can be pinned */
			return new WP_Error( 'stubli_pins', sprintf( __( 'You can pin up to %s entries.', 'stubli' ), self::PINS ), array( 'status' => 400 ) );
		}
		update_option( 'stubli_journal_pins', $ids, false );
		return self::pins();
	}

	/**
	 * Put pinned entries first, keeping the rest newest first.
	 *
	 * @param \WP_Post[] $posts Newest first.
	 * @return \WP_Post[]
	 */
	public static function pinned_first( array $posts ) {
		$pins = self::pins();
		if ( ! $pins ) {
			return $posts;
		}
		$at  = array_flip( $pins );
		$top = array();
		$no  = array();
		foreach ( $posts as $p ) {
			if ( isset( $at[ $p->ID ] ) ) {
				$p->stubli_pinned     = true;
				$top[ $at[ $p->ID ] ] = $p;
			} else {
				$no[] = $p;
			}
		}
		ksort( $top );
		return array_merge( array_values( $top ), $no );
	}

	/**
	 * /journal/ lists entries; the theme renders it.
	 */
	public static function rewrite() {
		add_rewrite_rule( '^journal/?$', 'index.php?' . self::QUERY_VAR . '=1', 'top' );
		add_rewrite_rule( '^journal/page/([0-9]+)/?$', 'index.php?' . self::QUERY_VAR . '=1&paged=$matches[1]', 'top' );
		add_rewrite_rule( '^journal/all/?$', 'index.php?' . self::QUERY_VAR . '=all', 'top' );
	}

	/**
	 * /journal/ works even when the host hasn't refreshed its address rules
	 * (WordPress.com doesn't after a plugin update), like /links/ in the theme.
	 *
	 * @param array $vars Query vars.
	 * @return array
	 */
	public static function route( $vars ) {
		if ( is_admin() || ! isset( $_SERVER['REQUEST_URI'] ) ) {
			return $vars;
		}
		$uri  = (string) wp_parse_url( esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ), PHP_URL_PATH );
		$base = (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH );
		if ( '' !== $base && 0 === strpos( $uri, $base ) ) {
			$uri = substr( $uri, strlen( $base ) );
		}
		if ( 'journal/all' === trim( $uri, '/' ) ) {
			return array( self::QUERY_VAR => 'all' );
		}
		if ( preg_match( '#^journal(?:/page/(\d+))?/?$#', trim( $uri, '/' ), $m ) ) {
			$out = array( self::QUERY_VAR => '1' );
			if ( ! empty( $m[1] ) ) {
				$out['paged'] = (int) $m[1];
			}
			return $out;
		}
		return $vars;
	}

	/**
	 * @param string[] $vars Public query vars.
	 * @return string[]
	 */
	public static function query_vars( $vars ) {
		$vars[] = self::QUERY_VAR;
		return $vars;
	}

	/**
	 * Journal entries never appear on the home page or in any feed; the
	 * journal page shows only journal entries.
	 *
	 * @param WP_Query $query Query.
	 */
	public static function keep_out_of_feeds( $query ) {
		if ( ! $query->is_main_query() || is_admin() ) {
			return;
		}
		$tax = array(
			'taxonomy' => 'post_format',
			'field'    => 'slug',
			'terms'    => array( 'post-format-status' ),
		);
		if ( $query->get( self::QUERY_VAR ) ) {
			$query->set( 'tax_query', array( $tax ) );
			$query->set( 'post_type', 'post' );
			$query->is_home = false;
			return;
		}
		if ( $query->is_home() || $query->is_feed() || $query->is_archive() || $query->is_search() ) {
			$tax['operator'] = 'NOT IN';
			$query->set( 'tax_query', array( $tax ) );
		}
	}

	/**
	 * Write a journal entry.
	 *
	 * @param string $text       Entry text; links and video addresses allowed.
	 * @param string $visibility "everyone" or "only_me".
	 * @param array  $photos     Attached photos.
	 * @param string $html       Editor HTML (instead of plain text).
	 * @param bool   $draft      Save as a draft.
	 * @param string $title      Optional title.
	 * @return array|WP_Error
	 */
	public static function create( $text, $visibility = 'everyone', array $photos = array(), $html = null, $draft = false, $title = '' ) {
		$content = null !== $html ? self::sanitize_html( (string) $html, $photos ) : self::content_with_photos( (string) $text, $photos );
		$check   = self::check( $content );
		if ( is_wp_error( $check ) ) {
			return $check;
		}
		$private = 'only_me' === $visibility;

		$post_id = wp_insert_post(
			array(
				'post_status'  => $draft ? 'draft' : ( $private ? 'private' : 'publish' ),
				'post_title'   => '' !== self::clean_title( $title ) ? self::clean_title( $title ) : wp_date( get_option( 'date_format' ) ),
				'post_content' => $content,
				'post_author'  => get_current_user_id(),
			),
			true
		);
		if ( is_wp_error( $post_id ) ) {
			return $post_id;
		}
		set_post_format( $post_id, 'status' );
		self::store_title( $post_id, $title );
		self::attach_photos( $post_id, $photos );
		if ( $draft ) {
			update_post_meta( $post_id, '_stubli_visibility', $private ? 'only_me' : 'everyone' );
			return self::get( $post_id );
		}

		return array(
			'id'         => $post_id,
			'url'        => get_permalink( $post_id ),
			'type'       => 'journal',
			'visibility' => $private ? 'only_me' : 'everyone',
		);
	}

	/**
	 * A title as the owner typed it: one plain line, up to MAX_TITLE characters.
	 *
	 * @param string|null $title Title.
	 * @return string
	 */
	public static function clean_title( $title ) {
		return trim( mb_substr( sanitize_text_field( (string) $title ), 0, self::MAX_TITLE ) );
	}

	/**
	 * Keep the owner's own title (or note that there is none).
	 *
	 * @param int    $post_id Entry.
	 * @param string $title   Title.
	 */
	private static function store_title( $post_id, $title ) {
		$title = self::clean_title( $title );
		if ( '' === $title ) {
			delete_post_meta( $post_id, '_stubli_title' );
		} else {
			update_post_meta( $post_id, '_stubli_title', $title );
		}
	}

	/**
	 * The title the owner gave an entry, or '' (entries without one are
	 * known by their date and first words).
	 *
	 * @param int $id Entry.
	 * @return string
	 */
	public static function title( $id ) {
		$title = (string) get_post_meta( (int) $id, '_stubli_title', true );
		// A post written before Stubli, listed in the Journal (0.82.0), has WordPress's own title.
		return '' === $title && self::is_words_post( $id ) ? trim( html_entity_decode( wp_strip_all_tags( get_the_title( (int) $id ) ), ENT_QUOTES, 'UTF-8' ) ) : $title;
	}

	/**
	 * Is this an ordinary post without a photo of its own (0.82.0)? A blog that was here before Stubli has them. The
	 * photo tabs can't show them, so they are listed in the Journal, with their own title. Journal entries have the
	 * status format; photo posts have photos or a featured image; WordPress's sample post is nobody's.
	 *
	 * @param int|\WP_Post $post Post.
	 * @return bool
	 */
	public static function is_words_post( $post ) {
		$post = get_post( $post );
		return $post && 'post' === $post->post_type && ! has_post_format( 'status', $post ) && ! Posts::photo_ids( $post->ID ) && ! Sync::is_sample_post( (string) $post->guid, (string) $post->post_content );
	}

	/**
	 * The posts the Journal lists: the entries and, for visitors, the blog's own posts without a photo. The owner's own
	 * list in the app has only what the app can edit.
	 *
	 * @param bool $include_private The owner's list.
	 * @return int[] Never empty (0 stands for "none"), so it can go straight into a query.
	 */
	public static function listed_ids( $include_private = false ) {
		$base = array(
			'post_type'      => 'post',
			'post_status'    => $include_private ? array( 'publish', 'private' ) : array( 'publish' ),
			'has_password'   => $include_private ? null : false, // For visitors, behind its password (0.81.1).
			'posts_per_page' => 2000,
			'no_found_rows'  => true,
		);
		$status = array(
			'taxonomy' => 'post_format',
			'field'    => 'slug',
			'terms'    => array( 'post-format-status' ),
		);
		$ids = get_posts( $base + array( 'fields' => 'ids', 'tax_query' => array( $status ) ) ); // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
		if ( ! $include_private ) {
			$words = get_posts(
				$base + array(
					'tax_query'  => array( $status + array( 'operator' => 'NOT IN' ) ), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
					'meta_query' => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
						array(
							'key'     => '_stubli_photos',
							'compare' => 'NOT EXISTS',
						),
						array(
							'key'     => '_thumbnail_id',
							'compare' => 'NOT EXISTS',
						),
					),
				)
			);
			$ids   = array_merge( $ids, wp_list_pluck( array_filter( $words, array( self::class, 'is_words_post' ) ), 'ID' ) );
		}
		return $ids ? array_map( 'intval', $ids ) : array( 0 );
	}

	/**
	 * The first few words of an entry, for lists.
	 *
	 * @param \WP_Post $post  Entry.
	 * @param int      $words How many words.
	 * @return string
	 */
	public static function first_words( $post, $words = 8 ) {
		$text = trim( preg_replace( '/\s+/', ' ', html_entity_decode( wp_strip_all_tags( str_replace( '</', ' </', (string) $post->post_content ) ), ENT_QUOTES, 'UTF-8' ) ) );
		return wp_trim_words( $text, $words, '…' );
	}

	/**
	 * Every published entry, newest first, for the "All entries" page:
	 * date, title (or first words) and address. Visitors get public entries.
	 *
	 * @param bool $include_private Include "Only me" entries (owner).
	 * @return array[]
	 */
	public static function contents( $include_private = false ) {
		$query = new WP_Query(
			array(
				'post_type'      => 'post',
				'post_status'    => $include_private ? array( 'publish', 'private' ) : array( 'publish' ),
				'has_password'   => $include_private ? null : false, // For visitors, behind its password (0.81.1).
				'posts_per_page' => 2000,
				'no_found_rows'  => true,
				'post__in'       => self::listed_ids( $include_private ), // Also a blog's own posts without a photo (0.82.0).
			)
		);
		$out = array();
		foreach ( $query->posts as $post ) {
			$title = self::title( $post->ID );
			$out[] = array(
				'id'      => (int) $post->ID,
				'time'    => (int) get_post_time( 'U', true, $post ),
				'title'   => $title,
				'label'   => '' !== $title ? $title : self::first_words( $post ),
				'url'     => (string) get_permalink( $post ),
				'private' => 'private' === $post->post_status,
			);
		}
		return $out;
	}

	/**
	 * An entry needs words, and fits in 5,000 characters.
	 *
	 * @param string $content Entry HTML.
	 * @return true|WP_Error
	 */
	private static function check( $content ) {
		if ( '' === trim( wp_strip_all_tags( (string) $content ) ) ) {
			return new WP_Error( 'stubli_empty', __( 'Write a few words first.', 'stubli' ), array( 'status' => 400 ) );
		}
		if ( Posts::visible_length( $content ) > self::MAX_LENGTH ) {
			return new WP_Error( 'stubli_entry_too_long', __( 'That entry is over 5,000 characters. Trim a little and it will fit.', 'stubli' ), array( 'status' => 400 ) );
		}
		return true;
	}

	/**
	 * Hang the entry's photos under it and save their descriptions.
	 *
	 * @param int   $post_id Entry.
	 * @param array $photos  Raw photo list.
	 */
	private static function attach_photos( $post_id, array $photos ) {
		foreach ( self::valid_photos( $photos ) as $ph ) {
			wp_update_post(
				array(
					'ID'          => $ph['id'],
					'post_parent' => $post_id,
				)
			);
			update_post_meta( $ph['id'], '_wp_attachment_image_alt', $ph['alt'] );
		}
	}

	/**
	 * Clean HTML from the journal editor: simple formatting only (headings,
	 * bold, italic, underline, strikethrough, lists, checklists, quotes, links), and each photo
	 * rebuilt from its upload, never from what the browser sent.
	 *
	 * @param string $html   Editor HTML.
	 * @param array  $photos Attached photos.
	 * @return string
	 */
	public static function sanitize_html( $html, array $photos ) {
		$valid = self::valid_photos( $photos );
		$html  = str_replace( "\u{200B}", '', Posts::drop_code( (string) $html ) );
		// Photos become markers first, so nothing inside them survives.
		$html = (string) preg_replace( '#<figure\b[^>]*\bdata-photo="(\d{1,2})"[^>]*>.*?</figure>#is', "\n[[stubli-photo:$1]]\n", $html );
		$html = (string) preg_replace( '#<figure\b[^>]*>.*?</figure>#is', '', $html );
		// Browsers write new lines as <div>; the page wants paragraphs.
		$html = (string) preg_replace( '#<div\b[^>]*>#i', '<p>', $html );
		$html = (string) preg_replace( '#</div\s*>#i', '</p>', $html );
		$html = (string) preg_replace( '#<(/?)b\b[^>]*>#i', '<$1strong>', $html );
		$html = (string) preg_replace( '#<(/?)i\b[^>]*>#i', '<$1em>', $html );
		$html = (string) preg_replace( '#<(/?)(?:strike|del)\b[^>]*>#i', '<$1s>', $html );
		$html = (string) preg_replace( '#<(/?)h[1-6]\b[^>]*>#i', '<$1h3>', $html );
		$html = wp_kses(
			$html,
			array(
				'p'          => array(),
				'br'         => array(),
				'strong'     => array(),
				'em'         => array(),
				'u'          => array(),
				's'          => array(),
				'h3'         => array(),
				'ul'         => array( 'class' => true ),
				'ol'         => array(),
				'li'         => array( 'data-checked' => true ),
				'blockquote' => array(),
				'a'          => array( 'href' => true ),
			),
			array( 'http', 'https' )
		);
		$html = make_clickable( $html );
		$html = wp_kses(
			$html,
			array(
				'p'          => array(),
				'br'         => array(),
				'strong'     => array(),
				'em'         => array(),
				'u'          => array(),
				's'          => array(),
				'h3'         => array(),
				'ul'         => array( 'class' => true ),
				'ol'         => array(),
				'li'         => array( 'data-checked' => true ),
				'blockquote' => array(),
				'a'          => array(
					'href' => true,
					'rel'  => true,
				),
			),
			array( 'http', 'https' )
		);
		// The only class kept is a checklist's, and a ticked item says so.
		$html = (string) preg_replace( '#<ul\s+class="(?![^"]*\bchecklist\b)[^"]*"#i', '<ul', $html );
		$html = (string) preg_replace( '#<ul\s+class="[^"]*"#i', '<ul class="checklist"', $html );
		$html = (string) preg_replace( '#<li\s+data-checked="(?!true")[^"]*"#i', '<li', $html );
		// Lists, headings and quotes never sit inside a paragraph.
		$html = (string) preg_replace( '#<p>\s*(?=<(?:ul|ol|h3|blockquote|p)\b)#i', '', $html );
		$html = (string) preg_replace( '#(</(?:ul|ol|h3|blockquote|p)>)\s*</p>#i', '$1', $html );
		$html = force_balance_tags( $html );
		// Text typed straight into the box, outside any paragraph.
		if ( ! preg_match( '#^\s*<(p|h3|ul|ol|blockquote)\b#i', $html ) && false === strpos( $html, '[[stubli-photo:' ) ) {
			$html = wpautop( $html );
		}
		$used = array();
		$html = (string) preg_replace_callback(
			'#(?:<p>\s*)?\[\[stubli-photo:(\d{1,2})\]\](?:\s*</p>)?#',
			static function ( $m ) use ( $valid, &$used ) {
				$n = (int) $m[1];
				if ( ! isset( $valid[ $n ] ) || isset( $used[ $n ] ) ) {
					return '';
				}
				$used[ $n ] = true;
				return self::figure( $valid[ $n ] );
			},
			$html
		);
		foreach ( $valid as $n => $ph ) {
			if ( ! isset( $used[ $n ] ) ) {
				$html .= self::figure( $ph );
			}
		}
		// Empty lines and empty paragraphs go; spacing comes from the page.
		$html = (string) preg_replace( '#<(p|h3|li|blockquote)>(?:\s|&nbsp;|<br\s*/?>)*</\1>#i', '', $html );
		$html = (string) preg_replace( '#<(ul|ol)>\s*</\1>#i', '', $html );
		return trim( $html );
	}

	/**
	 * The owner's own journal entry, or null.
	 *
	 * @param int  $id       Post ID.
	 * @param bool $trashed  Also find entries in the bin.
	 * @return \WP_Post|null
	 */
	private static function own_entry( $id, $trashed = false ) {
		$post = get_post( (int) $id );
		if ( ! $post || 'post' !== $post->post_type || ! has_post_format( 'status', $post ) ) {
			return null;
		}
		$ok = $trashed ? array( 'publish', 'private', 'draft', 'trash' ) : array( 'publish', 'private', 'draft' );
		if ( ! in_array( $post->post_status, $ok, true ) || ! current_user_can( 'edit_post', $post->ID ) ) {
			return null;
		}
		return $post;
	}

	/**
	 * When the entry was last edited (Unix time), or 0.
	 *
	 * @param int $id Post ID.
	 * @return int
	 */
	public static function edited( $id ) {
		return (int) get_post_meta( (int) $id, '_stubli_edited', true );
	}

	/**
	 * One entry, ready for the editor: its HTML with each photo as a
	 * numbered placeholder, and the photos with their captions.
	 *
	 * @param int $id Post ID.
	 * @return array|WP_Error
	 */
	public static function get( $id ) {
		$post = self::own_entry( $id );
		if ( ! $post ) {
			return new WP_Error( 'stubli_not_found', __( 'That entry isn\'t here any more.', 'stubli' ), array( 'status' => 404 ) );
		}
		// Every size of every photo under the entry, to recognise older entries' photos.
		$by_url = array();
		foreach ( get_attached_media( 'image', $post->ID ) as $att ) {
			foreach ( array( 'large', 'medium', 'full', 'medium_large' ) as $size ) {
				$src = wp_get_attachment_image_src( $att->ID, $size );
				if ( $src ) {
					$by_url[ $src[0] ] = (int) $att->ID;
				}
			}
		}
		$photos = array();
		$html   = (string) preg_replace_callback(
			'#<figure class="og-journal-photo"[^>]*>(.*?)</figure>#is',
			static function ( $m ) use ( &$photos, $by_url ) {
				$id = 0;
				if ( preg_match( '#data-photo-id="(\d+)"#', $m[0], $d ) ) {
					$id = (int) $d[1];
				} elseif ( preg_match( '#<img[^>]+src="([^"]+)"#i', $m[1], $u ) && isset( $by_url[ html_entity_decode( $u[1] ) ] ) ) {
					$id = $by_url[ html_entity_decode( $u[1] ) ];
				}
				if ( ! $id || 'attachment' !== get_post_type( $id ) ) {
					return '';
				}
				$n   = count( $photos ) + 1;
				$src = wp_get_attachment_image_src( $id, 'medium' );
				$cap = preg_match( '#<figcaption>(.*?)</figcaption>#is', $m[1], $c ) ? html_entity_decode( wp_strip_all_tags( $c[1] ), ENT_QUOTES ) : '';
				$photos[] = array(
					'n'       => $n,
					'id'      => $id,
					'url'     => $src ? $src[0] : (string) wp_get_attachment_url( $id ),
					'caption' => $cap,
					'alt'     => (string) get_post_meta( $id, '_wp_attachment_image_alt', true ),
				);
				return '<figure data-photo="' . $n . '"></figure>';
			},
			(string) $post->post_content
		);
		return array(
			'id'         => (int) $post->ID,
			'title'      => self::title( $post->ID ),
			'html'       => $html,
			'photos'     => $photos,
			'visibility' => self::visibility( $post ),
			'date'       => 'draft' === $post->post_status ? self::iso( $post->post_date ) : get_post_time( 'c', true, $post ),
			'edited'     => self::edited( $post->ID ) ? gmdate( 'c', self::edited( $post->ID ) ) : '',
			'url'        => 'draft' === $post->post_status ? '' : get_permalink( $post ),
			'draft'      => 'draft' === $post->post_status,
			'saved'      => self::iso( $post->post_modified ),
			'collection' => self::is_filed( $post->ID ) ? Mine::collection_of( $post->ID ) : '',
			'tile'       => 'words' === get_post_meta( $post->ID, '_stubli_tile', true ) ? 'words' : 'photo',
			'topic'      => self::topic_of( $post->ID ),
		);
	}

	/**
	 * Change an entry. Its date stays; it gets an "Edited" time, and the
	 * earlier version is kept as a WordPress revision.
	 *
	 * @param int    $id         Post ID.
	 * @param string $html       Editor HTML.
	 * @param string $visibility "everyone" or "only_me".
	 * @param array       $photos     Attached photos.
	 * @param bool        $draft      Saving a draft as you write.
	 * @param string|null $title      New title ('' removes it), or null to keep it.
	 * @return array|WP_Error
	 */
	public static function update( $id, $html, $visibility, array $photos, $draft = false, $title = null ) {
		$post = self::own_entry( $id );
		if ( ! $post ) {
			return new WP_Error( 'stubli_not_found', __( 'That entry isn\'t here any more.', 'stubli' ), array( 'status' => 404 ) );
		}
		$was_draft = 'draft' === $post->post_status;
		if ( $draft && ! $was_draft ) {
			// A published entry never goes back to being a draft.
			return new WP_Error( 'stubli_not_draft', __( 'That entry is already published.', 'stubli' ), array( 'status' => 409 ) );
		}
		$content = self::sanitize_html( (string) $html, $photos );
		$check   = self::check( $content );
		if ( is_wp_error( $check ) ) {
			return $check;
		}
		$old_title = self::title( $post->ID );
		$new_title = null === $title ? $old_title : self::clean_title( $title );
		// Without a title of its own, an entry is called by its date (the page title search engines see).
		$date_title = wp_date( get_option( 'date_format' ), (int) get_post_time( 'U', true, $post ) );
		if ( $draft ) {
			// Saving a draft as you write: quietly, no "Edited" time.
			wp_update_post(
				array(
					'ID'           => $post->ID,
					'post_content' => $content,
					'post_title'   => '' !== $new_title ? $new_title : wp_date( get_option( 'date_format' ) ),
				)
			);
			self::store_title( $post->ID, $new_title );
			update_post_meta( $post->ID, '_stubli_visibility', 'only_me' === $visibility ? 'only_me' : 'everyone' );
			self::attach_photos( $post->ID, $photos );
			return self::get( $post->ID );
		}
		if ( $was_draft ) {
			// Publishing a draft: it's dated today, the day it goes out.
			$now = current_time( 'mysql' );
			$res = wp_update_post(
				array(
					'ID'            => $post->ID,
					'post_content'  => $content,
					'post_status'   => 'only_me' === $visibility ? 'private' : 'publish',
					'post_title'    => '' !== $new_title ? $new_title : wp_date( get_option( 'date_format' ) ),
					'post_date'     => $now,
					'post_date_gmt' => get_gmt_from_date( $now ),
					'edit_date'     => true,
				),
				true
			);
			if ( is_wp_error( $res ) ) {
				return new WP_Error( 'stubli_not_saved', __( 'That didn\'t save. Your changes are still here, so try again.', 'stubli' ), array( 'status' => 500 ) );
			}
			delete_post_meta( $post->ID, '_stubli_visibility' );
			self::store_title( $post->ID, $new_title );
			self::attach_photos( $post->ID, $photos );
			return self::get( $post->ID );
		}
		$status = 'only_me' === $visibility ? 'private' : 'publish';
		if ( $content !== $post->post_content || $status !== $post->post_status || $new_title !== $old_title ) {
			$res = wp_update_post(
				array(
					'ID'           => $post->ID,
					'post_content' => $content,
					'post_status'  => $status,
					'post_title'   => '' !== $new_title ? $new_title : $date_title,
				),
				true
			);
			self::store_title( $post->ID, $new_title );
			if ( is_wp_error( $res ) ) {
				return new WP_Error( 'stubli_not_saved', __( 'That didn\'t save. Your changes are still here, so try again.', 'stubli' ), array( 'status' => 500 ) );
			}
			update_post_meta( $post->ID, '_stubli_edited', time() );
		}
		self::attach_photos( $post->ID, $photos );
		return self::get( $post->ID );
	}

	/**
	 * Move an entry to the bin (it can come back straight after).
	 *
	 * @param int $id Post ID.
	 * @return array|WP_Error
	 */
	public static function delete( $id ) {
		$post = self::own_entry( $id );
		if ( ! $post ) {
			return new WP_Error( 'stubli_not_found', __( 'That entry isn\'t here any more.', 'stubli' ), array( 'status' => 404 ) );
		}
		wp_trash_post( $post->ID );
		return array(
			'deleted' => true,
			'id'      => (int) $post->ID,
		);
	}

	/**
	 * Bring an entry back from the bin, as it was.
	 *
	 * @param int $id Post ID.
	 * @return array|WP_Error
	 */
	public static function restore( $id ) {
		$post = self::own_entry( $id, true );
		if ( ! $post || 'trash' !== $post->post_status ) {
			return new WP_Error( 'stubli_not_found', __( 'That entry can\'t be brought back.', 'stubli' ), array( 'status' => 404 ) );
		}
		add_filter( 'wp_untrash_post_status', 'wp_untrash_post_set_previous_status', 10, 3 );
		wp_untrash_post( $post->ID );
		remove_filter( 'wp_untrash_post_status', 'wp_untrash_post_set_previous_status', 10 );
		return self::get( $post->ID );
	}

	/**
	 * Everyone or Only me (a draft remembers which you picked).
	 *
	 * @param \WP_Post $post Entry.
	 * @return string
	 */
	private static function visibility( $post ) {
		if ( 'draft' === $post->post_status ) {
			return 'only_me' === get_post_meta( $post->ID, '_stubli_visibility', true ) ? 'only_me' : 'everyone';
		}
		return 'private' === $post->post_status ? 'only_me' : 'everyone';
	}

	/**
	 * A site-time date as ISO 8601 in UTC (drafts have no UTC dates yet).
	 *
	 * @param string $local Site-time MySQL date.
	 * @return string
	 */
	private static function iso( $local ) {
		return gmdate( 'c', strtotime( get_gmt_from_date( (string) $local ) . ' UTC' ) );
	}

	/**
	 * The owner's journal drafts, last saved first.
	 *
	 * @return array[]
	 */
	public static function drafts() {
		$query = new WP_Query(
			array(
				'post_type'      => 'post',
				'post_status'    => 'draft',
				'posts_per_page' => 50,
				'orderby'        => 'modified',
				'order'          => 'DESC',
				'author'         => get_current_user_id(),
				'tax_query'      => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
					array(
						'taxonomy' => 'post_format',
						'field'    => 'slug',
						'terms'    => array( 'post-format-status' ),
					),
				),
			)
		);
		return array_map(
			static function ( $post ) {
				return array(
					'id'         => $post->ID,
					'date'       => self::iso( $post->post_date ),
					'saved'      => self::iso( $post->post_modified ),
					'visibility' => self::visibility( $post ),
					'draft'      => true,
					'title'      => self::title( $post->ID ),
					'topic'      => self::topic_of( $post->ID ),
					// The entry's tile on the Journal tab (0.69.0): its photo, or '' for a paper tile with its words.
					'tile'       => self::tile_url( $post->ID ),
					'excerpt'    => wp_html_excerpt( trim( preg_replace( '/\s+/', ' ', html_entity_decode( wp_strip_all_tags( str_replace( '</', ' </', $post->post_content ) ), ENT_QUOTES ) ) ), 140, '…' ),
				);
			},
			$query->posts
		);
	}

	/**
	 * Entries for the Journal tab. Visitors see public ones; the owner also
	 * sees "Only me" entries, marked as such.
	 *
	 * @param bool $include_private Include private entries.
	 * @param int  $page            1-based page.
	 * @return array[]
	 */
	public static function entries( $include_private = false, $page = 1 ) {
		$query = new WP_Query(
			array(
				'post_type'      => 'post',
				'post_status'    => $include_private ? array( 'publish', 'private' ) : array( 'publish' ),
				'has_password'   => $include_private ? null : false, // For visitors, behind its password (0.81.1).
				'posts_per_page' => 20,
				'paged'          => max( 1, (int) $page ),
				'post__in'       => self::listed_ids( $include_private ), // Also a blog's own posts without a photo (0.82.0).
			)
		);
		return array_map(
			static function ( $post ) {
				return array(
					'id'         => $post->ID,
					'date'       => get_post_time( 'c', true, $post ),
					'html'       => apply_filters( 'the_content', $post->post_content ),
					'visibility' => 'private' === $post->post_status ? 'only_me' : 'everyone',
					'url'        => get_permalink( $post ),
					'edited'     => self::edited( $post->ID ) ? gmdate( 'c', self::edited( $post->ID ) ) : '',
					'title'      => self::title( $post->ID ),
					'topic'      => self::topic_of( $post->ID ),
					// The entry's tile on the Journal tab (0.69.0): its photo, or '' for a paper tile with its words.
					'tile'       => self::tile_url( $post->ID ),
					'excerpt'    => wp_html_excerpt( trim( preg_replace( '/\s+/', ' ', html_entity_decode( wp_strip_all_tags( str_replace( '</', ' </', $post->post_content ) ), ENT_QUOTES ) ) ), 140, '…' ),
				);
			},
			$query->posts
		);
	}

	/**
	 * Photos the owner attached: their own image uploads, with a caption and
	 * a description each, keyed by the marker number ("[Photo 2]").
	 *
	 * @param array $photos Raw list of { n, id, caption, alt }.
	 * @return array n => { id, caption, alt }
	 */
	public static function valid_photos( array $photos ) {
		$out = array();
		foreach ( array_slice( $photos, 0, 20 ) as $ph ) {
			if ( ! is_array( $ph ) ) {
				continue;
			}
			$id = (int) ( $ph['id'] ?? 0 );
			$n  = (int) ( $ph['n'] ?? 0 );
			if ( $n < 1 || ! $id || 'attachment' !== get_post_type( $id ) || ! wp_attachment_is_image( $id ) ) {
				continue;
			}
			if ( (int) get_post_field( 'post_author', $id ) !== get_current_user_id() ) {
				continue;
			}
			$out[ $n ] = array(
				'id'      => $id,
				'caption' => mb_substr( sanitize_text_field( (string) ( $ph['caption'] ?? '' ) ), 0, 300 ),
				'alt'     => mb_substr( sanitize_text_field( (string) ( $ph['alt'] ?? '' ) ), 0, 300 ),
			);
		}
		return $out;
	}

	/**
	 * The entry's HTML: text with each "[Photo N]" line turned into the photo
	 * and its caption. Photos without a marker go at the end.
	 *
	 * @param string $text   Entry text.
	 * @param array  $photos Attached photos.
	 * @return string
	 */
	public static function content_with_photos( $text, array $photos ) {
		$valid = self::valid_photos( $photos );
		if ( ! $valid ) {
			return Posts::safe_text_html( $text );
		}
		$used  = array();
		$parts = preg_split( '/^[ \t]*\[Photo (\d{1,2})\][ \t]*$/mi', $text, -1, PREG_SPLIT_DELIM_CAPTURE );
		$html  = '';
		foreach ( $parts as $i => $part ) {
			if ( 1 === $i % 2 ) {
				$n = (int) $part;
				if ( isset( $valid[ $n ] ) && ! isset( $used[ $n ] ) ) {
					$html       .= self::figure( $valid[ $n ] );
					$used[ $n ] = true;
				}
				continue;
			}
			if ( '' !== trim( $part ) ) {
				$html .= Posts::safe_text_html( trim( $part ) ) . "\n";
			}
		}
		foreach ( $valid as $n => $ph ) {
			if ( ! isset( $used[ $n ] ) ) {
				$html .= self::figure( $ph );
			}
		}
		return $html;
	}

	/**
	 * One photo with its caption.
	 *
	 * @param array $ph { id, caption, alt }.
	 * @return string
	 */
	private static function figure( array $ph ) {
		$img = wp_get_attachment_image(
			$ph['id'],
			'large',
			false,
			array(
				'alt'     => $ph['alt'],
				'loading' => 'lazy',
				'class'   => 'og-journal-img',
			)
		);
		return "\n<figure class=\"og-journal-photo\" data-photo-id=\"" . (int) $ph['id'] . "\">" . $img . ( '' !== $ph['caption'] ? '<figcaption>' . esc_html( $ph['caption'] ) . '</figcaption>' : '' ) . "</figure>\n";
	}

	/**
	 * Upload one photo for a journal entry (owner only).
	 *
	 * @param array $file Uploaded file.
	 * @return array|WP_Error { id, url }
	 */
	public static function upload_photo( $file ) {
		if ( empty( $file ) || ! empty( $file['error'] ) ) {
			return new WP_Error( 'stubli_no_photo', __( 'Choose a photo first.', 'stubli' ), array( 'status' => 400 ) );
		}
		$check = wp_check_filetype_and_ext( $file['tmp_name'] ?? '', $file['name'] ?? '' );
		if ( ! in_array( $check['type'], Posts::PHOTO_TYPES, true ) ) {
			return new WP_Error( 'stubli_not_a_photo', __( 'That file isn\'t a photo. Try a JPEG, PNG or WebP image.', 'stubli' ), array( 'status' => 400 ) );
		}
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/media.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';
		Posts::$fresh = true;
		$id           = media_handle_sideload( $file, 0 );
		Posts::$fresh = false;
		if ( is_wp_error( $id ) ) {
			return new WP_Error( 'stubli_upload_failed', __( 'That photo didn\'t upload. Try again in a moment.', 'stubli' ), array( 'status' => 400 ) );
		}
		$src = wp_get_attachment_image_src( $id, 'medium' );
		return array(
			'id'  => (int) $id,
			'url' => $src ? $src[0] : wp_get_attachment_url( $id ),
		);
	}
}
