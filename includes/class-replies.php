<?php
/**
 * Comments you write on other people's posts and guest books (Q10).
 *
 * @package Stubli
 */

namespace Stubli;

use WP_Error;

defined( 'ABSPATH' ) || exit;

/**
 * Stubli has comments, not likes. Commenting on someone else's post creates a
 * small public page on your own site (an h-entry with u-in-reply-to) and sends
 * a Webmention to their post. Their site fetches your page, checks it links
 * to their post, and shows your words as a comment, either straight away or
 * after their OK. Deleting the comment deletes the page and tells their site.
 */
class Replies {

	const POST_TYPE  = 'stubli_reply';
	const MAX_LENGTH = 1000;

	/**
	 * Register hooks.
	 */
	public static function init() {
		add_action( 'init', array( self::class, 'register_post_type' ) );
		add_action( 'template_redirect', array( self::class, 'render_reply_page' ) );
		add_action( 'pre_get_posts', array( self::class, 'unlisted' ) );
		add_filter( 'wp_sitemaps_post_types', array( self::class, 'no_sitemap' ) );
		add_action( Install::CRON_HOOK, array( self::class, 'retry' ), 36 );
		// Replies you write in the WordPress dashboard travel too (0.45.9).
		add_action( 'comment_post', array( self::class, 'dashboard_reply' ), 20, 2 );
		// A comment or guest book entry changed on its writer's Stubli shows "Edited" here too (0.71.0).
		add_filter( 'webmention_comment_data', array( self::class, 'mark_edited' ), 101 );
	}

	const EDITED = 'stubli_edited';

	/**
	 * Their Stubli sent a comment again with other words: remember when, so it shows as edited (0.71.0). A comment sent
	 * again with the same words (a retry) isn't an edit.
	 *
	 * @param array|\WP_Error $commentdata What the Webmention plugin is about to save.
	 * @return array|\WP_Error
	 */
	public static function mark_edited( $commentdata ) {
		if ( ! is_array( $commentdata ) || empty( $commentdata['comment_ID'] ) ) {
			return $commentdata;
		}
		$old = get_comment( (int) $commentdata['comment_ID'] );
		$new = (string) ( $commentdata['comment_content'] ?? '' );
		if ( $old && '' !== trim( $new ) && self::words( $old->comment_content ) !== self::words( $new ) ) {
			update_comment_meta( (int) $old->comment_ID, self::EDITED, time() );
		}
		return $commentdata;
	}

	/**
	 * A comment's words, for comparing two versions.
	 *
	 * @param string $html Comment content.
	 * @return string
	 */
	private static function words( $html ) {
		return trim( (string) preg_replace( '/\s+/u', ' ', wp_strip_all_tags( html_entity_decode( (string) $html, ENT_QUOTES ) ) ) );
	}

	/**
	 * Do two versions of a comment say the same thing?
	 *
	 * @param string $a One.
	 * @param string $b The other.
	 * @return bool
	 */
	public static function same_words( $a, $b ) {
		return self::words( $a ) === self::words( $b );
	}

	/**
	 * When a comment was changed, as an ISO date, or ''.
	 *
	 * @param int $comment_id Comment.
	 * @return string
	 */
	public static function edited_at( $comment_id ) {
		$t = (int) get_comment_meta( (int) $comment_id, self::EDITED, true );
		return $t ? gmdate( 'c', $t ) : '';
	}

	/**
	 * Comments that didn't reach the other site are sent again in the
	 * background: for a week when their site didn't answer, and for up to a
	 * month when they were taking a break. Gentle spacing: after 15 minutes,
	 * an hour, six hours, then once a day.
	 */
	public static function retry() {
		if ( ! Helper::active() ) {
			return;
		}
		$ids = get_posts(
			array(
				'post_type'      => self::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => 20,
				'fields'         => 'ids',
				'meta_key'       => '_stubli_retry_at', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
				'meta_value'     => time(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
				'meta_compare'   => '<=',
				'meta_type'      => 'NUMERIC',
			)
		);
		foreach ( $ids as $id ) {
			$target = (string) get_post_meta( $id, '_stubli_in_reply_to', true );
			$result = $target ? send_webmention( get_permalink( $id ), $target ) : null;
			self::schedule_retry( $id, self::delivered_status( $result ) );
		}
	}

	/**
	 * Remember when to try a comment again, or stop trying.
	 *
	 * @param int    $id     Reply page ID.
	 * @param string $status sent, paused or not_sent.
	 */
	private static function schedule_retry( $id, $status ) {
		$tries = (int) get_post_meta( $id, '_stubli_retries', true );
		$age   = time() - (int) get_post_time( 'U', true, $id );
		$limit = 'paused' === $status ? 30 * DAY_IN_SECONDS : WEEK_IN_SECONDS;
		if ( 'sent' === $status || $age > $limit ) {
			delete_post_meta( $id, '_stubli_retry_at' );
			delete_post_meta( $id, '_stubli_retries' );
			update_post_meta( $id, '_stubli_delivery', 'sent' === $status ? 'sent' : 'gave_up' );
			return;
		}
		$gaps = array( 15 * MINUTE_IN_SECONDS, HOUR_IN_SECONDS, 6 * HOUR_IN_SECONDS );
		update_post_meta( $id, '_stubli_retries', $tries + 1 );
		update_post_meta( $id, '_stubli_retry_at', time() + ( $gaps[ $tries ] ?? DAY_IN_SECONDS ) );
		update_post_meta( $id, '_stubli_delivery', $status );
	}

	/**
	 * Comment pages answer only at their own unguessable address: never in
	 * feeds, lists, by number or in sitemaps (security review 11 Nov).
	 *
	 * @param \WP_Query $q Query.
	 */
	public static function unlisted( $q ) {
		if ( is_admin() || ! $q->is_main_query() ) {
			return;
		}
		$types = (array) $q->get( 'post_type' );
		$id    = (int) ( $q->get( 'p' ) ? $q->get( 'p' ) : $q->get( 'page_id' ) );
		$by_id = $id && self::POST_TYPE === get_post_type( $id );
		if ( $by_id || ( in_array( self::POST_TYPE, $types, true ) && ( ! $q->is_singular() || '' === (string) $q->get( 'name' ) ) ) ) {
			$q->set( 'post__in', array( 0 ) );
		}
	}

	/**
	 * Leave comment pages out of the sitemap.
	 *
	 * @param array $types Post types.
	 * @return array
	 */
	public static function no_sitemap( $types ) {
		unset( $types[ self::POST_TYPE ] );
		return $types;
	}

	/**
	 * Reply pages: public so other sites can verify them, hidden from search,
	 * menus, archives and the site's own feed.
	 */
	public static function register_post_type() {
		register_post_type(
			self::POST_TYPE,
			array(
				'label'               => __( 'Comments I wrote', 'stubli' ),
				'public'              => true,
				'publicly_queryable'  => true,
				'exclude_from_search' => true,
				'show_ui'             => false,
				'show_in_nav_menus'   => false,
				'show_in_rest'        => false,
				'has_archive'         => false,
				'rewrite'             => array(
					'slug'       => 'replies',
					'with_front' => false,
				),
				// Webmentions: so someone can answer your comment from their own Stubli (0.45.9).
				'supports'            => array( 'editor', 'author', 'webmentions' ),
			)
		);
	}

	/**
	 * Render a reply page as a small, readable h-entry.
	 */
	public static function render_reply_page() {
		if ( ! is_singular( self::POST_TYPE ) ) {
			return;
		}
		$post   = get_queried_object();
		$target = (string) get_post_meta( $post->ID, '_stubli_in_reply_to', true );
		// Signed with the Stubli's name, as on the page, never the WordPress login's (0.85.0).
		$name = Posts::site_name();
		if ( '' === $name ) {
			$name = (string) wp_parse_url( home_url(), PHP_URL_HOST );
		}

		status_header( 200 );
		header( 'Content-Type: text/html; charset=utf-8' );
		// Where an answer to this comment can be delivered (0.45.9).
		$endpoint = function_exists( 'get_webmention_endpoint' ) ? (string) get_webmention_endpoint() : '';
		if ( $endpoint ) {
			header( 'Link: <' . esc_url_raw( $endpoint ) . '>; rel="webmention"', false );
		}
		?>
<!doctype html>
<html lang="<?php echo esc_attr( get_bloginfo( 'language' ) ); ?>">
<head><meta charset="utf-8"><?php if ( $endpoint ) : ?><link rel="webmention" href="<?php echo esc_url( $endpoint ); ?>"><?php endif; ?><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1"><title><?php echo esc_html( sprintf( /* translators: %s: author name */ __( 'A comment by %s', 'stubli' ), $name ) ); ?></title></head>
<body>
<article class="h-entry">
	<p class="p-author h-card"><img class="u-photo" src="<?php echo esc_url( Posts::profile()['avatar'] ); ?>" alt="" width="48" height="48"> <a class="u-url p-name" href="<?php echo esc_url( home_url( '/' ) ); ?>"><?php echo esc_html( $name ); ?></a></p>
	<p><?php esc_html_e( 'In reply to', 'stubli' ); ?> <a class="u-in-reply-to" href="<?php echo esc_url( $target ); ?>"><?php echo esc_html( $target ); ?></a></p>
	<div class="e-content p-name"><?php echo wp_kses( wpautop( $post->post_content ), array( 'p' => array(), 'br' => array(), 'a' => array( 'href' => true, 'rel' => true ) ) ); ?></div>
	<time class="dt-published" datetime="<?php echo esc_attr( get_post_time( 'c', true, $post ) ); ?>"><?php echo esc_html( get_the_date( '', $post ) ); ?></time>
	<?php $stubli_edited = (int) get_post_meta( $post->ID, '_stubli_edited', true ); ?>
	<?php if ( $stubli_edited ) : ?><time class="dt-updated" datetime="<?php echo esc_attr( gmdate( 'c', $stubli_edited ) ); ?>"><?php esc_html_e( 'Edited', 'stubli' ); ?></time><?php endif; ?>
	<a class="u-url" href="<?php echo esc_url( get_permalink( $post ) ); ?>"></a>
</article>
</body>
</html>
		<?php
		exit;
	}

	/**
	 * Comment on a post in your reader.
	 *
	 * @param int    $item_id Reader item ID.
	 * @param string $text    Comment text.
	 * @return array|WP_Error
	 */
	public static function comment_on_item( $item_id, $text ) {
		$item = Sync::get_item( $item_id );
		if ( ! $item ) {
			return new WP_Error( 'stubli_not_found', __( 'That post isn\'t in your feed.', 'stubli' ), array( 'status' => 404 ) );
		}
		return self::send( $item['permalink'], $text, (int) $item['id'] );
	}

	/**
	 * Comment on, or sign the guest book of, any Stubli page by address
	 * (the "Comment from your own Stubli" flow, H · Remote).
	 *
	 * @param string $url  The page you're replying to.
	 * @param string $text Comment text.
	 * @return array|WP_Error
	 */
	public static function comment_on_url( $url, $text ) {
		$url = esc_url_raw( trim( (string) $url ) );
		if ( ! $url || ! in_array( wp_parse_url( $url, PHP_URL_SCHEME ), array( 'http', 'https' ), true ) ) {
			return new WP_Error( 'stubli_bad_url', __( 'That doesn\'t look like a page address.', 'stubli' ), array( 'status' => 400 ) );
		}
		if ( Follows::origin( $url ) === Follows::origin( home_url() ) ) {
			return new WP_Error( 'stubli_self', __( 'That\'s your own site. Reply there directly.', 'stubli' ), array( 'status' => 400 ) );
		}
		return self::send( $url, $text, 0 );
	}

	/**
	 * Create the reply page and send the Webmention.
	 *
	 * @param string $target  Page being replied to.
	 * @param string $text    Comment text.
	 * @param int    $item_id Reader item, if any.
	 * @return array|WP_Error
	 */
	private static function send( $target, $text, $item_id ) {
		// A friend's key never goes on a public reply page (design Q44).
		$target = remove_query_arg( Friends::PARAM, html_entity_decode( (string) $target, ENT_QUOTES ) );
		$text = self::clean( $text );
		if ( is_wp_error( $text ) ) {
			return $text;
		}

		$reply_id = wp_insert_post(
			array(
				'post_type'    => self::POST_TYPE,
				'post_status'  => 'publish',
				'post_title'   => wp_trim_words( $text, 8, '…' ),
				'post_content' => $text,
				// Each comment gets its own unguessable address.
				'post_name'    => 'c-' . strtolower( wp_generate_password( 12, false ) ),
				'post_author'  => get_current_user_id(),
				'meta_input'   => array(
					'_stubli_in_reply_to' => esc_url_raw( $target ),
					'_stubli_item_id'     => (int) $item_id,
				),
			),
			true
		);
		if ( is_wp_error( $reply_id ) ) {
			return $reply_id;
		}

		// The demo's friends are made up: nothing to send to, so it counts as sent.
		$result = Demo::person( $target ) ? array( 'response' => array( 'code' => 202 ) ) : ( Helper::active() ? send_webmention( get_permalink( $reply_id ), $target ) : null );
		$status = self::delivered_status( $result );
		if ( 'sent' !== $status ) {
			self::schedule_retry( $reply_id, $status );
		}

		return array(
			'id'        => $reply_id,
			'url'       => get_permalink( $reply_id ),
			'delivered' => self::delivered( $result ),
			// The other site decides whether it shows now or after their OK.
			'status'    => $status,
		);
	}

	/**
	 * Answer a comment on your own post or guest book (0.45.9). The answer
	 * shows under their comment on your page, and goes to their Stubli the way
	 * your comments on their posts do, so they see it there too.
	 *
	 * @param int    $comment_id The comment you're answering.
	 * @param string $text       Your answer.
	 * @return array|WP_Error
	 */
	public static function reply_to_comment( $comment_id, $text ) {
		$parent = get_comment( (int) $comment_id );
		if ( ! $parent || '1' !== (string) $parent->comment_approved || self::POST_TYPE === get_post_type( (int) $parent->comment_post_ID ) ) {
			return new WP_Error( 'stubli_not_found', __( 'That comment isn\'t on your page any more.', 'stubli' ), array( 'status' => 404 ) );
		}
		$text = self::clean( $text );
		if ( is_wp_error( $text ) ) {
			return $text;
		}
		$id = wp_insert_comment(
			array(
				'comment_post_ID'      => (int) $parent->comment_post_ID,
				'comment_parent'       => (int) $parent->comment_ID,
				'comment_content'      => $text,
				'comment_author'       => Posts::site_name(),
				'comment_author_url'   => home_url( '/' ),
				'comment_author_email' => (string) get_option( 'admin_email' ),
				'user_id'              => get_current_user_id(),
				'comment_approved'     => 1,
				'comment_type'         => 'comment',
			)
		);
		if ( ! $id ) {
			return new WP_Error( 'stubli_reply_failed', __( 'That didn\'t work. Try again.', 'stubli' ), array( 'status' => 500 ) );
		}
		$sent = self::pass_on( get_comment( $id ) );
		return array(
			'id'      => (int) $id,
			'comment' => Moderation::public_comment( get_comment( $id ) ),
			// "local": they wrote it without a Stubli, so it only shows on your page.
			'status'  => is_array( $sent ) ? $sent['status'] : 'local',
		);
	}

	/**
	 * Comments on one of your posts, oldest first, for the app's Comments
	 * screen (0.45.9). Each says whether you've answered it.
	 *
	 * @param int $post_id Your post.
	 * @return array|WP_Error
	 */
	public static function for_own_post( $post_id ) {
		$post = self::own_post( $post_id );
		if ( is_wp_error( $post ) ) {
			return $post;
		}
		$owner = get_current_user_id();
		$out   = array();
		foreach ( Moderation::for_post( $post->ID ) as $c ) {
			$c['replied'] = $owner && ! $c['author']['owner'] && (bool) get_comments(
				array(
					'parent'  => (int) $c['id'],
					'user_id' => $owner,
					'count'   => true,
				)
			);
			$out[] = $c;
		}
		return array(
			'post'     => array(
				'id'    => (int) $post->ID,
				'title' => html_entity_decode( get_the_title( $post ), ENT_QUOTES, 'UTF-8' ),
				'url'   => get_permalink( $post ),
				'thumb' => self::thumb( $post ),
			),
			'comments' => $out,
		);
	}

	/**
	 * Write the first comment (or any comment) on your own post (Celestine,
	 * 1 Nov: "I want the option to add my comment anyway"). It shows under the
	 * post on your page; there's nobody else to send it to.
	 *
	 * @param int    $post_id Your post.
	 * @param string $text    Your comment.
	 * @return array|WP_Error
	 */
	public static function comment_on_own_post( $post_id, $text ) {
		$post = self::own_post( $post_id );
		if ( is_wp_error( $post ) ) {
			return $post;
		}
		$text = self::clean( $text );
		if ( is_wp_error( $text ) ) {
			return $text;
		}
		$id = wp_insert_comment(
			array(
				'comment_post_ID'      => (int) $post->ID,
				'comment_content'      => $text,
				'comment_author'       => Posts::site_name(),
				'comment_author_url'   => home_url( '/' ),
				'comment_author_email' => (string) get_option( 'admin_email' ),
				'user_id'              => get_current_user_id(),
				'comment_approved'     => 1,
				'comment_type'         => 'comment',
			)
		);
		if ( ! $id ) {
			return new WP_Error( 'stubli_reply_failed', __( 'That didn\'t work. Try again.', 'stubli' ), array( 'status' => 500 ) );
		}
		return array(
			'id'      => (int) $id,
			'comment' => Moderation::public_comment( get_comment( $id ) ),
		);
	}

	/**
	 * One of your own comments on your own page (yours, on a post or a reply).
	 *
	 * @param int $comment_id Comment ID.
	 * @return \WP_Comment|WP_Error
	 */
	private static function own_comment( $comment_id ) {
		$c = get_comment( (int) $comment_id );
		if ( ! $c || 'trash' === $c->comment_approved || ! get_current_user_id() || (int) $c->user_id !== get_current_user_id() || self::POST_TYPE === get_post_type( (int) $c->comment_post_ID ) ) {
			return new WP_Error( 'stubli_not_found', __( 'That comment isn\'t on your page any more.', 'stubli' ), array( 'status' => 404 ) );
		}
		return $c;
	}

	/**
	 * Change the words of a comment you wrote on your page (Celestine, 1 Nov).
	 * If it was a reply that went to someone's Stubli, the new words go there too.
	 *
	 * @param int    $comment_id Your comment.
	 * @param string $text       New words.
	 * @return array|WP_Error
	 */
	public static function edit_own_comment( $comment_id, $text ) {
		$c = self::own_comment( $comment_id );
		if ( is_wp_error( $c ) ) {
			return $c;
		}
		$text = self::clean( $text );
		if ( is_wp_error( $text ) ) {
			return $text;
		}
		if ( self::words( $c->comment_content ) !== self::words( $text ) ) {
			update_comment_meta( (int) $c->comment_ID, self::EDITED, time() );
		}
		wp_update_comment(
			array(
				'comment_ID'      => (int) $c->comment_ID,
				'comment_content' => $text,
			)
		);
		$status = 'local';
		$page   = (int) get_comment_meta( $c->comment_ID, 'stubli_reply_page', true );
		if ( $page && self::POST_TYPE === get_post_type( $page ) ) {
			wp_update_post(
				array(
					'ID'           => $page,
					'post_content' => $text,
					'post_title'   => wp_trim_words( $text, 8, '…' ),
				)
			);
			update_post_meta( $page, '_stubli_edited', time() );
			$target = (string) get_post_meta( $page, '_stubli_in_reply_to', true );
			$result = ( $target && Helper::active() ) ? send_webmention( get_permalink( $page ), $target ) : null;
			$status = self::delivered_status( $result );
			if ( 'sent' !== $status ) {
				self::schedule_retry( $page, $status );
			}
		}
		return array(
			'id'      => (int) $c->comment_ID,
			'comment' => Moderation::public_comment( get_comment( $c->comment_ID ) ),
			'status'  => $status,
		);
	}

	/**
	 * Delete a comment you wrote on your page. It goes to the WordPress Trash
	 * (kept 30 days), and a reply that went to someone's Stubli is taken back there.
	 *
	 * @param int $comment_id Your comment.
	 * @return array|WP_Error
	 */
	public static function delete_own_comment( $comment_id ) {
		$c = self::own_comment( $comment_id );
		if ( is_wp_error( $c ) ) {
			return $c;
		}
		$page = (int) get_comment_meta( $c->comment_ID, 'stubli_reply_page', true );
		wp_trash_comment( (int) $c->comment_ID );
		$out = array(
			'deleted' => true,
			'status'  => 'local',
		);
		if ( $page && self::POST_TYPE === get_post_type( $page ) ) {
			$gone          = self::delete( $page );
			$out['status'] = ( is_array( $gone ) && $gone['delivered'] ) ? 'sent' : 'not_sent';
			delete_comment_meta( $c->comment_ID, 'stubli_reply_page' );
		}
		return $out;
	}

	/**
	 * A small picture for a post: its first photo, as in the You tab.
	 *
	 * @param \WP_Post $post Post.
	 * @return string
	 */
	private static function thumb( $post ) {
		$photos = Mine::photos( $post->ID );
		if ( $photos ) {
			return (string) $photos[0]['src'];
		}
		return (string) get_the_post_thumbnail_url( $post, 'thumbnail' );
	}

	/**
	 * One of your published posts.
	 *
	 * @param int $post_id Post ID.
	 * @return \WP_Post|WP_Error
	 */
	private static function own_post( $post_id ) {
		$post = get_post( (int) $post_id );
		if ( ! $post || 'post' !== $post->post_type || 'publish' !== $post->post_status ) {
			return new WP_Error( 'stubli_not_found', __( 'That post isn\'t here any more.', 'stubli' ), array( 'status' => 404 ) );
		}
		return $post;
	}

	/**
	 * A reply typed in the WordPress dashboard: pass it on like one from the app.
	 *
	 * @param int        $id       Comment ID.
	 * @param int|string $approved 1 when approved.
	 */
	public static function dashboard_reply( $id, $approved ) {
		$c = get_comment( $id );
		if ( 1 === (int) $approved && $c && $c->comment_parent && (int) $c->user_id > 0 && user_can( (int) $c->user_id, 'manage_options' ) ) {
			self::pass_on( $c );
		}
	}

	/**
	 * Send your answer to the Stubli the original comment came from.
	 *
	 * @param \WP_Comment|null $c Your answer.
	 * @return array|WP_Error|null Null when there's nowhere to send it.
	 */
	private static function pass_on( $c ) {
		if ( ! $c || ! $c->comment_parent || get_comment_meta( $c->comment_ID, 'stubli_reply_page', true ) ) {
			return null;
		}
		$target = (string) get_comment_meta( (int) $c->comment_parent, 'webmention_source_url', true );
		if ( ! $target || Follows::origin( $target ) === Follows::origin( home_url() ) ) {
			return null;
		}
		$sent = self::send( $target, $c->comment_content, 0 );
		if ( is_array( $sent ) ) {
			update_comment_meta( $c->comment_ID, 'stubli_reply_page', (int) $sent['id'] );
		}
		return $sent;
	}

	/**
	 * Comment text, tidied and checked.
	 *
	 * @param string $text Text.
	 * @return string|WP_Error
	 */
	private static function clean( $text ) {
		$text = trim( sanitize_textarea_field( (string) $text ) );
		if ( '' === $text ) {
			return new WP_Error( 'stubli_empty', __( 'Write a few words first.', 'stubli' ), array( 'status' => 400 ) );
		}
		if ( mb_strlen( $text ) > self::MAX_LENGTH ) {
			return new WP_Error( 'stubli_comment_too_long', __( 'That comment is over 1,000 characters. Trim a little and it will fit.', 'stubli' ), array( 'status' => 400 ) );
		}
		return $text;
	}

	/**
	 * Change a comment or guest book entry you wrote on someone else's Stubli (0.71.0, Celestine 20 Dec): new words on
	 * your comment's page, and the Webmention sent again, so their Stubli replaces its copy and shows it as edited.
	 *
	 * @param int    $reply_id Reply page ID.
	 * @param string $text     New words.
	 * @return array|WP_Error { reply, text, date, edited, status }
	 */
	public static function edit( $reply_id, $text ) {
		$post = get_post( (int) $reply_id );
		if ( ! $post || self::POST_TYPE !== $post->post_type || 'publish' !== $post->post_status ) {
			return new WP_Error( 'stubli_not_found', __( 'That comment is already gone.', 'stubli' ), array( 'status' => 404 ) );
		}
		$text = self::clean( $text );
		if ( is_wp_error( $text ) ) {
			return $text;
		}
		$status = 'sent';
		if ( self::words( $post->post_content ) !== self::words( $text ) ) {
			wp_update_post(
				array(
					'ID'           => $post->ID,
					'post_content' => $text,
					'post_title'   => wp_trim_words( $text, 8, '…' ),
				)
			);
			update_post_meta( $post->ID, '_stubli_edited', time() );
			$target = (string) get_post_meta( $post->ID, '_stubli_in_reply_to', true );
			$result = Demo::person( $target ) ? array( 'response' => array( 'code' => 202 ) ) : ( ( $target && Helper::active() ) ? send_webmention( get_permalink( $post->ID ), $target ) : null );
			$status = self::delivered_status( $result );
			if ( 'sent' !== $status ) {
				self::schedule_retry( $post->ID, $status );
			}
		}
		return array_merge( self::mine_row( get_post( $post->ID ) ), array( 'status' => $status ) );
	}

	/**
	 * One comment you wrote elsewhere, for the app.
	 *
	 * @param \WP_Post $p Reply page.
	 * @return array { reply, text, date, edited }
	 */
	private static function mine_row( $p ) {
		$edited = (int) get_post_meta( $p->ID, '_stubli_edited', true );
		return array(
			'reply'  => (int) $p->ID,
			'text'   => (string) $p->post_content,
			'date'   => get_post_time( 'c', true, $p ),
			'edited' => $edited ? gmdate( 'c', $edited ) : '',
		);
	}

	/**
	 * Take back a comment you wrote.
	 *
	 * @param int $reply_id Reply page ID.
	 * @return array|WP_Error
	 */
	public static function delete( $reply_id ) {
		$post = get_post( $reply_id );
		if ( ! $post || self::POST_TYPE !== $post->post_type ) {
			return new WP_Error( 'stubli_not_found', __( 'That comment is already gone.', 'stubli' ), array( 'status' => 404 ) );
		}
		$source = get_permalink( $post );
		$target = (string) get_post_meta( $post->ID, '_stubli_in_reply_to', true );
		wp_delete_post( $post->ID, true );
		$result = ( $source && $target && Helper::active() ) ? send_webmention( $source, $target ) : null;
		return array(
			'deleted'   => true,
			'delivered' => self::delivered( $result, true ),
		);
	}

	/**
	 * The comments you wrote on one post of someone else's (0.68.0), oldest first: by Home's id when Home keeps it, and
	 * by the post's address.
	 *
	 * @param string $url     The post's address.
	 * @param int    $item_id Home's id of it, or 0.
	 * @return array[] { reply, text, date, edited }
	 */
	public static function for_target( $url, $item_id = 0 ) {
		$url   = (string) $url;
		$where = array(
			'relation' => 'OR',
			array(
				'key'     => '_stubli_in_reply_to',
				'value'   => array_values( array_unique( array( $url, trailingslashit( $url ), untrailingslashit( $url ) ) ) ),
				'compare' => 'IN',
			),
		);
		if ( $item_id ) {
			$where[] = array(
				'key'   => '_stubli_item_id',
				'value' => (int) $item_id,
			);
		}
		$out = array();
		foreach ( get_posts(
			array(
				'post_type'      => self::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => 50,
				'orderby'        => 'date',
				'order'          => 'ASC',
				'meta_query'     => $where, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
			)
		) as $p ) {
			$out[] = self::mine_row( $p );
		}
		return $out;
	}

	/**
	 * Comments you've written on one reader item.
	 *
	 * @param int $item_id Reader item ID.
	 * @return int
	 */
	public static function count_for_item( $item_id ) {
		$ids = get_posts(
			array(
				'post_type'      => self::POST_TYPE,
				'post_status'    => 'publish',
				'posts_per_page' => 50,
				'fields'         => 'ids',
				'meta_key'       => '_stubli_item_id', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
				'meta_value'     => (int) $item_id, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
			)
		);
		return count( $ids );
	}

	/**
	 * How many comments you left on each of many reader items, in one database lookup instead of one per item
	 * (0.80.0, code audit 20 Dec: Home asked once per post).
	 *
	 * @param int[] $item_ids Reader item IDs.
	 * @return int[] Reader item ID => count, at most 50 each as before.
	 */
	public static function counts_for_items( array $item_ids ) {
		global $wpdb;
		$item_ids = array_values( array_unique( array_filter( array_map( 'intval', $item_ids ) ) ) );
		if ( ! $item_ids ) {
			return array();
		}
		$out   = array_fill_keys( $item_ids, 0 );
		$marks = implode( ',', array_fill( 0, count( $item_ids ), '%s' ) );
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.PreparedSQL.InterpolatedNotPrepared,WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare -- $marks is only %s placeholders; counts change with every comment.
		$rows = $wpdb->get_results( $wpdb->prepare( "SELECT pm.meta_value AS item, COUNT(*) AS n FROM {$wpdb->postmeta} pm INNER JOIN {$wpdb->posts} p ON p.ID = pm.post_id WHERE pm.meta_key = '_stubli_item_id' AND p.post_type = %s AND p.post_status = 'publish' AND pm.meta_value IN ({$marks}) GROUP BY pm.meta_value", array_merge( array( self::POST_TYPE ), array_map( 'strval', $item_ids ) ) ) );
		foreach ( (array) $rows as $row ) {
			$out[ (int) $row->item ] = min( 50, (int) $row->n );
		}
		return $out;
	}

	/**
	 * Did the other site accept the Webmention?
	 *
	 * @param mixed $result   send_webmention() result.
	 * @param bool  $removing True when taking a comment back: the receiver
	 *                        finds our page gone (404/410) and removes it.
	 * @return bool
	 */
	private static function delivered( $result, $removing = false ) {
		if ( ! is_array( $result ) || is_wp_error( $result ) ) {
			return false;
		}
		$code = (int) wp_remote_retrieve_response_code( $result );
		if ( $code >= 200 && $code < 300 ) {
			return true;
		}
		return $removing && in_array( $code, array( 404, 410 ), true );
	}

	/**
	 * Plain status for the app: sent, paused (they're on a break) or not sent.
	 *
	 * @param mixed $result send_webmention() result.
	 * @return string
	 */
	private static function delivered_status( $result ) {
		if ( self::delivered( $result ) ) {
			return 'sent';
		}
		if ( is_array( $result ) && ! is_wp_error( $result ) && 403 === (int) wp_remote_retrieve_response_code( $result ) && false !== strpos( (string) wp_remote_retrieve_body( $result ), 'stubli_on_break' ) ) {
			return 'paused';
		}
		return 'not_sent';
	}
}
