<?php
/**
 * A friend's full profile in the app (0.67.0, Celestine 19 Dec: "their actual profile (like on their website) should be
 * represented, it should not be simplified in any way").
 *
 * Two sides:
 *
 * - Public, on every Stubli: what its page shows, as data. GET page (the tabs: collections in the owner's order with
 *   their short labels and lines, whether there is All, a guest book, a Library; journal topics and pins), GET page/<id>
 *   (one collection's posts in the page's order, pins and hand order kept, the collection's shape), GET favourites. Only
 *   what the public page already shows; a friend's site that brings its key (?sf=) also gets its friends-only posts, as
 *   the feed does.
 * - Owner only, in your app: GET friend/<id>/live (their profile and tabs, asked from their site) and GET
 *   friend/<id>/tab?key= (one tab's contents), every field cleaned here. Nothing for a site you blocked or muted.
 *
 * A site on an older Stubli answers what it can: the profile, the journal, the guest book, the sites it follows and
 * the Library are older routes; the collections and Favourites are new in 0.67.0. The app shows such a tab with a link
 * to their site instead.
 *
 * @package Stubli
 */

namespace Stubli;

use WP_Error;
use WP_REST_Request;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

/**
 * Page data for other Stublis, and a friend's page for your app.
 */
class Page {

	/** Posts in one answer for a collection; the app asks for more with Show more. */
	const PER = 60;

	/** Journal entries in one answer (the journal route's own page size). */
	const JOURNAL_PER = 20;

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
	}

	/**
	 * Routes.
	 */
	public static function routes() {
		$page = array(
			'type'    => 'integer',
			'default' => 1,
			'minimum' => 1,
			'maximum' => 50,
		);
		// ——— Public: what this page shows ———
		Rest::register(
			'/page',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => static fn() => self::private_for_friend( rest_ensure_response( self::overview() ) ),
				'permission_callback' => '__return_true',
			)
		);
		Rest::register(
			'/page/(?P<id>\d+)',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => static function ( WP_REST_Request $r ) {
					$res = self::collection( (int) $r['id'], (int) $r['page'] );
					return is_wp_error( $res ) ? $res : self::private_for_friend( rest_ensure_response( $res ) );
				},
				'permission_callback' => '__return_true',
				'args'                => array( 'page' => $page ),
			)
		);
		Rest::register(
			'/favourites',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => static fn() => rest_ensure_response( self::favourites() ),
				'permission_callback' => '__return_true',
			)
		);
		// ——— Owner only: a friend's page in your app ———
		$id = array(
			'id' => array(
				'type'     => 'integer',
				'required' => true,
				'minimum'  => 1,
			),
		);
		Rest::register(
			'/friend/(?P<id>\d+)/live',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => static function ( WP_REST_Request $r ) {
					$res = self::live( (int) $r['id'] );
					return is_wp_error( $res ) ? $res : rest_ensure_response( $res );
				},
				'permission_callback' => array( Rest::class, 'is_owner' ),
				'args'                => $id,
			)
		);
		Rest::register(
			'/friend/(?P<id>\d+)/tab',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => static function ( WP_REST_Request $r ) {
					$res = self::tab( (int) $r['id'], (string) $r['key'], (int) $r['page'] );
					return is_wp_error( $res ) ? $res : rest_ensure_response( $res );
				},
				'permission_callback' => array( Rest::class, 'is_owner' ),
				'args'                => $id + array(
					'key'  => array(
						'type'     => 'string',
						'required' => true,
						'pattern'  => '^(all|c\d{1,12}|journal|guestbook|favourites)$',
					),
					'page' => $page,
				),
			)
		);
	}

	/**
	 * An answer that carries friends-only posts is for that friend only: never kept by a cache in between.
	 *
	 * @param \WP_REST_Response $res Response.
	 * @return \WP_REST_Response
	 */
	private static function private_for_friend( $res ) {
		if ( '' !== Friends::viewer() ) {
			$res->header( 'Cache-Control', 'no-store, private' );
		}
		return $res;
	}

	/* ───────────── Their side: what this page shows ───────────── */

	/**
	 * The page's helpers: the Stubli theme's, or the plugin's own copy (the same file, tests/sync-look.sh), so the
	 * answer follows the rules the page is drawn with.
	 *
	 * @return bool
	 */
	private static function look() {
		if ( ! function_exists( 'stubli_collections' ) && file_exists( STUBLI_PLUGIN_DIR . 'look/inc/helpers.php' ) ) {
			require_once STUBLI_PLUGIN_DIR . 'look/inc/helpers.php';
		}
		return function_exists( 'stubli_collections' ) && function_exists( 'stubli_photos' );
	}

	/**
	 * The collections that show as tabs, in the owner's order.
	 *
	 * @return \WP_Term[]
	 */
	private static function tab_terms() {
		return function_exists( 'stubli_tab_collections' ) ? stubli_tab_collections() : array_slice( stubli_collections(), 0, 5 );
	}

	/**
	 * GET page: the tabs this page shows, and the bits of the guest book and journal tabs that aren't in older routes.
	 *
	 * @return array
	 */
	public static function overview() {
		$colls = array();
		if ( self::look() ) {
			foreach ( self::tab_terms() as $t ) {
				$name    = function_exists( 'stubli_collection_name' ) ? stubli_collection_name( $t ) : $t->name;
				$colls[] = array(
					'id'          => (int) $t->term_id,
					'label'       => function_exists( 'stubli_tab_label' ) ? stubli_tab_label( $t ) : $name,
					'name'        => $name,
					'description' => trim( wp_strip_all_tags( (string) $t->description ) ),
				);
			}
		}
		// Only topics that have a public entry, as on the Journal tab.
		$used = array();
		$ids  = get_posts(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'posts_per_page' => 500,
				'fields'         => 'ids',
				'tax_query'      => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
					array(
						'taxonomy' => 'post_format',
						'field'    => 'slug',
						'terms'    => array( 'post-format-status' ),
					),
				),
			)
		);
		foreach ( Journal::topics() ? $ids : array() as $eid ) {
			$used[ (int) Journal::topic_of( $eid ) ] = true;
		}
		return array(
			'v'           => 1,
			'all'         => self::look() && function_exists( 'stubli_has_all' ) ? (bool) stubli_has_all() : false,
			'collections' => $colls,
			'guestbook'   => Guestbook::page_id() ? Guestbook::url() : '',
			'gb_intro'    => Guestbook::page_id() ? trim( html_entity_decode( wp_strip_all_tags( (string) get_post_field( 'post_content', Guestbook::page_id() ) ), ENT_QUOTES ) ) : '',
			'library'     => Library::is_on(),
			'topics'      => array_values( array_filter( Journal::topics(), static fn( $t ) => isset( $used[ (int) $t['id'] ] ) ) ),
			'pins'        => Journal::pins(),
		);
	}

	/**
	 * GET page/<id>: one collection's posts as the page shows them (0 is All): pinned ones first, then newest first, or
	 * the owner's own order when arranged by hand. A friend's key adds that site's friends-only posts of the collection.
	 *
	 * @param int $cat  Collection (category) ID, 0 for All.
	 * @param int $page 1-based.
	 * @return array|WP_Error
	 */
	public static function collection( $cat, $page = 1 ) {
		if ( ! self::look() ) {
			return new WP_Error( 'stubli_not_found', __( 'Post not found.', 'stubli' ), array( 'status' => 404 ) );
		}
		$cat  = (int) $cat;
		$term = null;
		if ( $cat ) {
			foreach ( stubli_collections() as $t ) {
				if ( (int) $t->term_id === $cat ) {
					$term = $t;
				}
			}
			if ( ! $term ) {
				return new WP_Error( 'stubli_not_found', __( 'Post not found.', 'stubli' ), array( 'status' => 404 ) );
			}
		}
		$posts = stubli_photos( $cat )->posts;
		if ( '' !== Friends::viewer() ) {
			$posts = self::with_friends_posts( $posts, $cat );
		}
		$shape = self::shape( $posts );
		$size  = 'portrait' === $shape ? 'stubli-tile' : 'medium_large';
		$page  = max( 1, (int) $page );
		$items = array();
		foreach ( array_slice( $posts, ( $page - 1 ) * self::PER, self::PER ) as $p ) {
			$items[] = self::post_data( $p, $size );
		}
		return array(
			'id'          => $cat,
			'name'        => $term ? ( function_exists( 'stubli_collection_name' ) ? stubli_collection_name( $term ) : $term->name ) : '',
			'description' => $term ? trim( wp_strip_all_tags( (string) $term->description ) ) : '',
			'shape'       => $shape,
			'items'       => $items,
			'more'        => count( $posts ) > $page * self::PER,
		);
	}

	/**
	 * The collection's friends-only posts, for the friend whose key came with the request: among the newer ones by
	 * date, or at the start of a collection arranged by hand (as new posts are). Pinned posts stay first.
	 *
	 * @param \WP_Post[] $posts Public posts, in the page's order.
	 * @param int        $cat   Collection, 0 for All.
	 * @return \WP_Post[]
	 */
	private static function with_friends_posts( array $posts, $cat ) {
		$args = array(
			'post_type'      => 'post',
			'post_status'    => 'private',
			'posts_per_page' => 200,
			'no_found_rows'  => true,
			'meta_query'     => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
				'relation' => 'AND',
				array(
					'key'   => Friends::META,
					'value' => 'friends',
				),
				function_exists( 'stubli_has_photos_query' ) ? stubli_has_photos_query() : array(
					'key'     => '_stubli_photos',
					'compare' => 'EXISTS',
				),
			),
			'tax_query'      => function_exists( 'stubli_photo_tax_query' ) ? stubli_photo_tax_query() : array(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
		);
		if ( $cat ) {
			$args['cat'] = (int) $cat;
		}
		$theirs = array_values( array_filter( ( new \WP_Query( $args ) )->posts, array( Friends::class, 'is_friends_post' ) ) );
		if ( ! $theirs ) {
			return $posts;
		}
		$pinned = array_values( array_filter( $posts, static fn( $p ) => ! empty( $p->stubli_pinned ) ) );
		$rest   = array_values( array_filter( $posts, static fn( $p ) => empty( $p->stubli_pinned ) ) );
		$hand   = $cat && function_exists( 'stubli_hand_ids' ) && null !== stubli_hand_ids( (int) $cat );
		if ( $hand ) {
			return array_merge( $pinned, $theirs, $rest );
		}
		$rest = array_merge( $rest, $theirs );
		usort( $rest, static fn( $a, $b ) => strcmp( (string) $b->post_date_gmt, (string) $a->post_date_gmt ) );
		return array_merge( $pinned, $rest );
	}

	/**
	 * The collection takes the shape of its first photo, as on the page: landscape, square, portrait or tall.
	 *
	 * @param \WP_Post[] $posts Posts in order.
	 * @return string
	 */
	private static function shape( array $posts ) {
		if ( ! $posts ) {
			return 'portrait';
		}
		$ids = function_exists( 'stubli_tile_ids' ) ? stubli_tile_ids( $posts[0]->ID ) : Posts::photo_ids( $posts[0]->ID );
		$m   = $ids ? wp_get_attachment_metadata( $ids[0] ) : array();
		if ( empty( $m['width'] ) || empty( $m['height'] ) ) {
			return 'portrait';
		}
		$r = (float) $m['width'] / (float) $m['height'];
		return $r > 1.15 ? 'landscape' : ( $r >= 0.9 ? 'square' : ( $r < 0.72 ? 'tall' : 'portrait' ) );
	}

	/**
	 * One post of a collection: its tile, every photo larger with its description and video, the content note, the
	 * caption; or, for a journal entry filed there, its title, first lines and text.
	 *
	 * @param \WP_Post $p    Post.
	 * @param string   $size Tile image size.
	 * @return array
	 */
	private static function post_data( $p, $size ) {
		$entry  = Journal::is_filed( $p->ID );
		$images = array();
		$ids    = $entry ? array_filter( array( (int) Journal::tile_photo( $p->ID ) ) ) : Posts::photo_ids( $p->ID );
		foreach ( array_values( $ids ) as $k => $aid ) {
			$tile  = wp_get_attachment_image_src( $aid, $size );
			$large = wp_get_attachment_image_src( $aid, 'stubli-large' );
			$large = $large ? $large : wp_get_attachment_image_src( $aid, 'large' );
			$video = method_exists( Posts::class, 'video_for' ) ? (int) Posts::video_for( $aid ) : 0;
			$images[] = array(
				'tile'  => 0 === $k && $tile ? (string) $tile[0] : '',
				'url'   => $large ? (string) $large[0] : (string) wp_get_attachment_url( $aid ),
				'alt'   => (string) get_post_meta( $aid, '_wp_attachment_image_alt', true ),
				'video' => $video ? (string) wp_get_attachment_url( $video ) : '',
				'type'  => $video ? (string) get_post_mime_type( $video ) : '',
			);
		}
		$out = array(
			'id'      => (int) $p->ID,
			'link'    => (string) get_permalink( $p ),
			'date'    => (string) get_post_time( 'c', true, $p ),
			'label'   => function_exists( 'stubli_post_label' ) ? stubli_post_label( $p ) : get_the_title( $p ),
			'note'    => (string) get_post_meta( $p->ID, '_stubli_content_note', true ),
			'pinned'  => ! empty( $p->stubli_pinned ),
			'friends' => Friends::is_friends_post( $p ),
			'kind'    => $entry ? 'entry' : 'photo',
			'images'  => $images,
			'caption' => $entry ? '' : wp_kses_post( wpautop( (string) $p->post_content ) ),
		);
		if ( $entry ) {
			$out['entry'] = array(
				'title'   => Journal::title( $p->ID ),
				'opening' => Journal::opening( $p, 45 ),
				'html'    => (string) apply_filters( 'the_content', $p->post_content ),
			);
		}
		return $out;
	}

	/**
	 * GET favourites: the Favourites tab, without Sites I follow (that is GET following, older).
	 *
	 * @return array { sections: { group, items: { label, url, note, map } } }
	 */
	public static function favourites() {
		$out = array();
		foreach ( Links::sections() as $s ) {
			$items = array();
			foreach ( $s['items'] as $i ) {
				$items[] = array(
					'label' => (string) $i['label'],
					'url'   => (string) $i['url'],
					'note'  => (string) $i['note'],
					'map'   => '' !== (string) $i['url'] && Links::is_map( (string) $i['url'] ),
				);
			}
			$out[] = array(
				'group' => (string) $s['group'],
				'items' => $items,
			);
		}
		return array( 'sections' => $out );
	}

	/* ───────────── Your side: a friend's page in your app ───────────── */

	/**
	 * The follow behind a friend's page, or why there is none: not followed, or blocked (as GET friend/<id>).
	 *
	 * @param int $id Follow ID.
	 * @return array|WP_Error
	 */
	private static function follow( $id ) {
		$f = Follows::get( (int) $id );
		if ( ! $f || Moderation::is_blocked( $f['site_url'] ) ) {
			return new WP_Error( 'stubli_not_found', __( 'You don\'t follow that site.', 'stubli' ), array( 'status' => 404 ) );
		}
		return $f;
	}

	/**
	 * Ask their site. An array when it answered, 'old' when their Stubli doesn't know the route yet (an older
	 * version), '' when it couldn't be reached or answered something else.
	 *
	 * @param string $site  Their site.
	 * @param string $route Route.
	 * @param array  $query Query arguments.
	 * @return array|string
	 */
	private static function ask( $site, $route, array $query = array() ) {
		$res = Rest::remote(
			$site,
			$route,
			array(
				'timeout'     => 10,
				'redirection' => 2,
			),
			$query
		);
		if ( is_wp_error( $res ) ) {
			return '';
		}
		$code = (int) wp_remote_retrieve_response_code( $res );
		$body = json_decode( (string) wp_remote_retrieve_body( $res ), true );
		if ( 404 === $code && is_array( $body ) && 'rest_no_route' === ( $body['code'] ?? '' ) ) {
			return 'old';
		}
		return 200 === $code && is_array( $body ) ? $body : '';
	}

	/**
	 * Their key, when they ticked us as a friend: it opens their friends-only posts, as in Home.
	 *
	 * @param array $f Follow row.
	 * @return array
	 */
	private static function keyed( array $f ) {
		$key = Friends::key_from( $f['site_url'] );
		return '' !== $key ? array( Friends::PARAM => $key ) : array();
	}

	/**
	 * GET friend/<id>/live: their profile and tabs, from their site.
	 *
	 * @param int $id Follow ID.
	 * @return array|WP_Error { profile|null, page|null, why: ''|old|unreachable|muted, library: bool }
	 */
	public static function live( $id ) {
		$f = self::follow( $id );
		if ( is_wp_error( $f ) ) {
			return $f;
		}
		$none = array(
			'profile' => null,
			'page'    => null,
			'library' => false,
		);
		if ( ! empty( $f['muted'] ) ) {
			return $none + array( 'why' => 'muted' );
		}
		// The demo's friends are made up: nothing to ask.
		if ( Demo::on() && Demo::person( $f['site_url'] ) ) {
			return $none + array( 'why' => 'old' );
		}
		$site    = (string) $f['site_url'];
		$profile = self::ask( $site, '/profile' );
		$page    = self::ask( $site, '/page', self::keyed( $f ) );
		$out     = array(
			'profile' => is_array( $profile ) ? self::clean_profile( $profile, $site ) : null,
			'page'    => is_array( $page ) ? self::clean_overview( $page, $site ) : null,
			'why'     => is_array( $page ) ? '' : ( 'old' === $page ? 'old' : 'unreachable' ),
			'library' => false,
		);
		if ( is_array( $out['page'] ) ) {
			$out['library'] = $out['page']['library'];
		} elseif ( 'old' === $page ) {
			// An older Stubli doesn't say whether it has a Library: its shelf does (0.46.0 and later).
			$lib            = Library::of( (int) $f['id'] );
			$out['library'] = ! is_wp_error( $lib ) && ! empty( $lib['on'] );
		}
		return $out;
	}

	/**
	 * Their profile, every field cleaned: what their page's top card shows.
	 *
	 * @param array  $p    Their GET profile answer.
	 * @param string $site Their site.
	 * @return array
	 */
	public static function clean_profile( array $p, $site ) {
		$origin  = Follows::origin( $site );
		$prompts = array();
		foreach ( array_slice( (array) ( $p['prompts'] ?? array() ), 0, 10 ) as $c ) {
			if ( is_array( $c ) && '' !== trim( (string) ( $c['q'] ?? '' ) ) && '' !== trim( (string) ( $c['a'] ?? '' ) ) ) {
				$prompts[] = array(
					'q' => mb_substr( sanitize_text_field( (string) $c['q'] ), 0, 200 ),
					'a' => mb_substr( sanitize_textarea_field( (string) $c['a'] ), 0, 300 ),
				);
			}
		}
		$link = is_array( $p['link'] ?? null ) ? $p['link'] : array();
		$lurl = esc_url_raw( (string) ( $link['url'] ?? '' ), array( 'http', 'https' ) );
		$gb   = esc_url_raw( (string) ( $p['guestbook'] ?? '' ), array( 'http', 'https' ) );
		return array(
			'name'     => mb_substr( sanitize_text_field( (string) ( $p['name'] ?? '' ) ), 0, 190 ),
			'pronouns' => mb_substr( sanitize_text_field( (string) ( $p['pronouns'] ?? '' ) ), 0, 40 ),
			'avatar'   => esc_url_raw( (string) ( $p['avatar'] ?? '' ), array( 'http', 'https' ) ),
			'cover'    => esc_url_raw( (string) ( $p['cover'] ?? '' ), array( 'http', 'https' ) ),
			'bio'      => mb_substr( sanitize_textarea_field( (string) ( $p['bio'] ?? '' ) ), 0, 500 ),
			'link'     => '' !== $lurl ? array(
				'url'  => $lurl,
				'text' => mb_substr( sanitize_text_field( (string) ( $link['text'] ?? '' ) ), 0, 80 ),
			) : null,
			'prompts'  => $prompts,
			'on_break' => ! empty( $p['on_break'] ),
			'moved_to' => esc_url_raw( (string) ( $p['moved_to'] ?? '' ), array( 'http', 'https' ) ),
			'guestbook' => '' !== $gb && Follows::origin( $gb ) === $origin ? $gb : '',
		);
	}

	/**
	 * Their tabs, cleaned.
	 *
	 * @param array  $d    Their GET page answer.
	 * @param string $site Their site.
	 * @return array
	 */
	public static function clean_overview( array $d, $site ) {
		$colls = array();
		foreach ( array_slice( (array) ( $d['collections'] ?? array() ), 0, 5 ) as $c ) {
			if ( ! is_array( $c ) || empty( $c['id'] ) ) {
				continue;
			}
			$name    = mb_substr( sanitize_text_field( (string) ( $c['name'] ?? '' ) ), 0, 100 );
			$label   = mb_substr( sanitize_text_field( (string) ( $c['label'] ?? '' ) ), 0, 40 );
			$colls[] = array(
				'id'          => (int) $c['id'],
				'label'       => '' !== $label ? $label : $name,
				'name'        => $name,
				'description' => mb_substr( sanitize_textarea_field( (string) ( $c['description'] ?? '' ) ), 0, 400 ),
			);
		}
		$topics = array();
		foreach ( array_slice( (array) ( $d['topics'] ?? array() ), 0, 10 ) as $t ) {
			if ( is_array( $t ) && ! empty( $t['id'] ) && '' !== (string) ( $t['name'] ?? '' ) ) {
				$topics[] = array(
					'id'   => (int) $t['id'],
					'name' => mb_substr( sanitize_text_field( (string) $t['name'] ), 0, 40 ),
				);
			}
		}
		$gb = esc_url_raw( (string) ( $d['guestbook'] ?? '' ), array( 'http', 'https' ) );
		return array(
			'all'         => ! empty( $d['all'] ),
			'collections' => $colls,
			'guestbook'   => '' !== $gb && Follows::origin( $gb ) === Follows::origin( $site ) ? $gb : '',
			'gb_intro'    => mb_substr( sanitize_textarea_field( (string) ( $d['gb_intro'] ?? '' ) ), 0, 500 ),
			'library'     => ! empty( $d['library'] ),
			'topics'      => $topics,
			'pins'        => array_slice( array_values( array_filter( array_map( 'intval', (array) ( $d['pins'] ?? array() ) ) ) ), 0, 10 ),
		);
	}

	/**
	 * GET friend/<id>/tab: one tab of their page, from their site.
	 *
	 * @param int    $id   Follow ID.
	 * @param string $key  all | c<id> | journal | guestbook | favourites.
	 * @param int    $page 1-based, for collections and the journal.
	 * @return array|WP_Error { ok: true, … } or { ok: false, why: old|unreachable|muted }
	 */
	public static function tab( $id, $key, $page = 1 ) {
		$f = self::follow( $id );
		if ( is_wp_error( $f ) ) {
			return $f;
		}
		if ( ! empty( $f['muted'] ) ) {
			return array(
				'ok'  => false,
				'why' => 'muted',
			);
		}
		$site = (string) $f['site_url'];
		$page = max( 1, (int) $page );
		$fail = static fn( $r ) => array(
			'ok'  => false,
			'why' => 'old' === $r ? 'old' : 'unreachable',
		);
		if ( Demo::on() && Demo::person( $site ) ) {
			return $fail( 'old' );
		}
		if ( 'all' === $key || preg_match( '/^c(\d+)$/', $key, $m ) ) {
			$cat = 'all' === $key ? 0 : (int) $m[1];
			$r   = self::ask( $site, '/page/' . $cat, self::keyed( $f ) + array( 'page' => $page ) );
			return is_array( $r ) ? array( 'ok' => true ) + self::clean_collection( $r, $f ) : $fail( $r );
		}
		if ( 'journal' === $key ) {
			$r = self::ask( $site, '/journal', array( 'page' => $page ) );
			if ( ! is_array( $r ) ) {
				return $fail( $r );
			}
			$entries = array();
			foreach ( array_slice( $r, 0, self::JOURNAL_PER ) as $e ) {
				if ( is_array( $e ) && ! empty( $e['id'] ) && 'only_me' !== ( $e['visibility'] ?? '' ) ) {
					$entries[] = self::clean_entry( $e, $site );
				}
			}
			return array(
				'ok'      => true,
				'entries' => $entries,
				'more'    => count( $r ) >= self::JOURNAL_PER,
			);
		}
		if ( 'guestbook' === $key ) {
			$r = self::ask( $site, '/guestbook' );
			if ( ! is_array( $r ) ) {
				return $fail( $r );
			}
			$out = array();
			foreach ( array_slice( $r, 0, 300 ) as $e ) {
				if ( ! is_array( $e ) || ! empty( $e['parent'] ) ) {
					continue;
				}
				$a     = is_array( $e['author'] ?? null ) ? $e['author'] : array();
				$guest = ! empty( $a['guest'] );
				$url   = $guest ? '' : esc_url_raw( (string) ( $a['url'] ?? '' ), array( 'http', 'https' ) );
				$mine  = $url ? self::followed( $url ) : null;
				$out[] = array(
					'text'   => mb_substr( sanitize_textarea_field( (string) ( $e['text'] ?? '' ) ), 0, 1000 ),
					'date'   => self::date( $e['date'] ?? '' ),
					'pinned' => ! empty( $e['pinned'] ),
					'author' => array(
						'name'   => mb_substr( sanitize_text_field( (string) ( $a['name'] ?? '' ) ), 0, 100 ),
						'url'    => $url,
						'avatar' => $guest ? '' : esc_url_raw( (string) ( $a['avatar'] ?? '' ), array( 'http', 'https' ) ),
						'guest'  => $guest,
						'from'   => $guest ? mb_substr( sanitize_text_field( (string) ( $a['from'] ?? '' ) ), 0, 40 ) : '',
						'fid'    => $mine ? (int) $mine['id'] : 0,
					),
				);
			}
			return array(
				'ok'      => true,
				'entries' => $out,
			);
		}
		// Favourites: their groups and links (0.67.0 and later), and the sites they follow (every version).
		$fav   = self::ask( $site, '/favourites' );
		$sites = self::ask( $site, '/following' );
		if ( ! is_array( $fav ) && ! is_array( $sites ) ) {
			return $fail( 'old' === $fav ? 'old' : '' );
		}
		$secs = array();
		foreach ( is_array( $fav ) ? array_slice( (array) ( $fav['sections'] ?? array() ), 0, 13 ) : array() as $s ) {
			$items = array();
			foreach ( is_array( $s ) ? array_slice( (array) ( $s['items'] ?? array() ), 0, 100 ) : array() as $i ) {
				$label = is_array( $i ) ? mb_substr( sanitize_text_field( (string) ( $i['label'] ?? '' ) ), 0, 100 ) : '';
				if ( '' === $label ) {
					continue;
				}
				$url     = esc_url_raw( (string) ( $i['url'] ?? '' ), array( 'http', 'https' ) );
				$items[] = array(
					'label' => $label,
					'url'   => $url,
					'note'  => mb_substr( sanitize_text_field( (string) ( $i['note'] ?? '' ) ), 0, 140 ),
					'map'   => '' !== $url && Links::is_map( $url ),
				);
			}
			if ( $items ) {
				$secs[] = array(
					'group' => mb_substr( sanitize_text_field( (string) ( $s['group'] ?? '' ) ), 0, 60 ),
					'items' => $items,
				);
			}
		}
		$list = array();
		foreach ( is_array( $sites ) ? array_slice( $sites, 0, 500 ) : array() as $s ) {
			$url = is_array( $s ) ? esc_url_raw( (string) ( $s['url'] ?? '' ), array( 'http', 'https' ) ) : '';
			if ( '' === $url || Moderation::is_blocked( $url ) ) {
				continue;
			}
			$mine   = self::followed( $url );
			$list[] = array(
				'name'   => mb_substr( sanitize_text_field( (string) ( $s['name'] ?? '' ) ), 0, 190 ),
				'url'    => $url,
				'avatar' => esc_url_raw( (string) ( $s['avatar'] ?? '' ), array( 'http', 'https' ) ),
				'note'   => mb_substr( sanitize_text_field( (string) ( $s['note'] ?? '' ) ), 0, 140 ),
				'fid'    => $mine ? (int) $mine['id'] : 0,
			);
		}
		return array(
			'ok'       => true,
			'sections' => $secs,
			'sites'    => $list,
			// An older Stubli has no favourites route: the app links to that part of their page.
			'partial'  => ! is_array( $fav ),
		);
	}

	/**
	 * Someone you follow (and haven't blocked), by any address on their site.
	 *
	 * @param string $url Address.
	 * @return array|null Follow row.
	 */
	private static function followed( $url ) {
		static $by = null;
		if ( null === $by ) {
			$by = array();
			foreach ( Follows::all() as $f ) {
				$by[ Follows::origin( $f['site_url'] ) ] = $f;
			}
		}
		$f = $by[ Follows::origin( $url ) ] ?? null;
		return $f && ! Moderation::is_blocked( $f['site_url'] ) ? $f : null;
	}

	/**
	 * A date as ISO 8601, or ''.
	 *
	 * @param mixed $d Date text.
	 * @return string
	 */
	private static function date( $d ) {
		$t = strtotime( (string) $d );
		return $t ? gmdate( 'c', $t ) : '';
	}

	/**
	 * The HTML a journal entry or caption from another site may keep in the app: words, links, lists, headings,
	 * quotes and pictures, nothing else.
	 *
	 * @param string $html HTML.
	 * @return string
	 */
	public static function clean_html( $html ) {
		$html = wp_kses(
			(string) $html,
			array(
				'p'          => array(),
				'br'         => array(),
				'a'          => array( 'href' => true ),
				'strong'     => array(),
				'b'          => array(),
				'em'         => array(),
				'i'          => array(),
				's'          => array(),
				'h2'         => array(),
				'h3'         => array(),
				'h4'         => array(),
				'ul'         => array(),
				'ol'         => array(),
				'li'         => array( 'data-checked' => true ),
				'blockquote' => array(),
				'hr'         => array(),
				'figure'     => array(),
				'figcaption' => array(),
				'img'        => array(
					'src'    => true,
					'alt'    => true,
					'width'  => true,
					'height' => true,
				),
			),
			array( 'http', 'https' )
		);
		// Their links open outside the app.
		return str_replace( '<a href=', '<a target="_blank" rel="noopener nofollow" href=', $html );
	}

	/**
	 * One journal entry, cleaned.
	 *
	 * @param array  $e    Entry from their GET journal (or a filed entry of a collection).
	 * @param string $site Their site.
	 * @return array
	 */
	private static function clean_entry( array $e, $site ) {
		$url = esc_url_raw( (string) ( $e['url'] ?? '' ), array( 'http', 'https' ) );
		return array(
			'id'      => (int) $e['id'],
			'date'    => self::date( $e['date'] ?? '' ),
			'title'   => mb_substr( sanitize_text_field( (string) ( $e['title'] ?? '' ) ), 0, 200 ),
			'excerpt' => mb_substr( sanitize_text_field( (string) ( $e['excerpt'] ?? '' ) ), 0, 200 ),
			'html'    => self::clean_html( (string) ( $e['html'] ?? '' ) ),
			'url'     => '' !== $url && Follows::origin( $url ) === Follows::origin( $site ) ? $url : '',
			'topic'   => (int) ( $e['topic'] ?? 0 ),
		);
	}

	/**
	 * One collection from their site, cleaned. Posts that Home also has carry its id there, so a photo opens and
	 * takes a comment exactly as from Home.
	 *
	 * @param array $d Their GET page/<id> answer.
	 * @param array $f Follow row.
	 * @return array
	 */
	public static function clean_collection( array $d, array $f ) {
		global $wpdb;
		$site   = (string) $f['site_url'];
		$origin = Follows::origin( $site );
		$norm   = static fn( $u ) => untrailingslashit( remove_query_arg( Friends::PARAM, html_entity_decode( (string) $u, ENT_QUOTES ) ) );
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- the plugin's own reader table.
		$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT id, permalink FROM %i WHERE follow_id = %d', Install::items_table(), (int) $f['id'] ), ARRAY_A );
		$home = array();
		foreach ( (array) $rows as $row ) {
			$home[ $norm( $row['permalink'] ) ] = (int) $row['id'];
		}
		$shape = in_array( $d['shape'] ?? '', array( 'portrait', 'tall', 'square', 'landscape' ), true ) ? (string) $d['shape'] : 'portrait';
		$items = array();
		foreach ( array_slice( (array) ( $d['items'] ?? array() ), 0, self::PER ) as $p ) {
			if ( ! is_array( $p ) || empty( $p['id'] ) ) {
				continue;
			}
			$link = esc_url_raw( (string) ( $p['link'] ?? '' ), array( 'http', 'https' ) );
			if ( '' === $link || Follows::origin( $link ) !== $origin ) {
				continue;
			}
			$images = array();
			foreach ( array_slice( (array) ( $p['images'] ?? array() ), 0, 20 ) as $im ) {
				$url = is_array( $im ) ? esc_url_raw( (string) ( $im['url'] ?? '' ), array( 'http', 'https' ) ) : '';
				if ( '' === $url ) {
					continue;
				}
				$video    = esc_url_raw( (string) ( $im['video'] ?? '' ), array( 'http', 'https' ) );
				$images[] = array(
					'tile'  => esc_url_raw( (string) ( $im['tile'] ?? '' ), array( 'http', 'https' ) ),
					'url'   => $url,
					'alt'   => mb_substr( sanitize_text_field( (string) ( $im['alt'] ?? '' ) ), 0, 300 ),
					'video' => $video,
					'type'  => $video && preg_match( '#^video/[a-z0-9.+-]+$#', (string) ( $im['type'] ?? '' ) ) ? (string) $im['type'] : '',
				);
			}
			$entry = 'entry' === ( $p['kind'] ?? '' ) && is_array( $p['entry'] ?? null );
			if ( ! $entry && ! $images ) {
				continue;
			}
			$item    = $home[ $norm( $link ) ] ?? 0;
			$row     = array(
				'id'       => (int) $p['id'],
				'item'     => $item,
				'mine'     => $item ? Replies::count_for_item( $item ) : 0,
				'link'     => $link,
				'date'     => self::date( $p['date'] ?? '' ),
				'label'    => mb_substr( sanitize_text_field( (string) ( $p['label'] ?? '' ) ), 0, 200 ),
				'note'     => mb_substr( sanitize_text_field( (string) ( $p['note'] ?? '' ) ), 0, 200 ),
				'pinned'   => ! empty( $p['pinned'] ),
				'friends'  => ! empty( $p['friends'] ),
				'kind'     => $entry ? 'entry' : 'photo',
				'images'   => $images,
				'caption'  => $entry ? '' : Sync::safe_caption( (string) ( $p['caption'] ?? '' ) ),
			);
			if ( $entry ) {
				$row['entry'] = self::clean_entry(
					array(
						'id'      => (int) $p['id'],
						'date'    => $p['date'] ?? '',
						'title'   => $p['entry']['title'] ?? '',
						'excerpt' => $p['entry']['opening'] ?? '',
						'html'    => $p['entry']['html'] ?? '',
						'url'     => $link,
					),
					$site
				);
			}
			$items[] = $row;
		}
		return array(
			'id'          => (int) ( $d['id'] ?? 0 ),
			'name'        => mb_substr( sanitize_text_field( (string) ( $d['name'] ?? '' ) ), 0, 100 ),
			'description' => mb_substr( sanitize_textarea_field( (string) ( $d['description'] ?? '' ) ), 0, 400 ),
			'shape'       => $shape,
			'items'       => $items,
			'more'        => ! empty( $d['more'] ),
		);
	}
}
