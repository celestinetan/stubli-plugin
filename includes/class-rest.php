<?php
/**
 * REST API used by the app (design decision Q6) and by other Stubli sites.
 *
 * @package Stubli
 */

namespace Stubli;

use WP_Error;
use WP_REST_Request;
use WP_REST_Server;

defined( 'ABSPATH' ) || exit;

/**
 * Routes under /wp-json/og/v1/.
 *
 * Public:  GET profile, following, journal, guestbook, posts/{id}/comments
 *          (page, page/{id} and favourites: class-page.php, 0.67.0)
 * Owner:   follows, friend, sync, feed, comments, posts, journal (write), queue,
 *          guest book pins, blocks, settings, activity
 *          (friend/{id}/live and friend/{id}/tab: class-page.php, 0.67.0)
 */
class Rest {

	/**
	 * Register hooks.
	 */
	public static function init() {
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
	}

	/**
	 * Only the site owner may use the app endpoints.
	 *
	 * @return bool
	 */
	/**
	 * Register a route at stubli/v1. Sites that ran Stubli before 0.17 also
	 * answer at the older og/v1, so friends' sites that haven't updated yet
	 * can still reach them.
	 *
	 * @param string $path Route.
	 * @param array  $args Route arguments.
	 */
	public static function register( $path, array $args ) {
		register_rest_route( REST_NS, $path, $args );
		if ( get_option( 'stubli_legacy_api' ) ) {
			register_rest_route( LEGACY_NS, $path, $args );
		}
	}

	/** What GET together answers: the lists behind Letters, What's new and the dots. */
	const TOGETHER = array( 'letters', 'follows', 'queue', 'activity', 'library/news', 'notes', 'news/mine', 'dots' );

	/**
	 * Address of a route on another Stubli site.
	 *
	 * @param string $site  Site address.
	 * @param string $route Route, starting with a slash.
	 * @param array  $query Extra query arguments.
	 * @param string $ns    Namespace.
	 * @return string
	 */
	public static function remote_url( $site, $route, array $query = array(), $ns = REST_NS ) {
		return add_query_arg( array_merge( array( 'rest_route' => '/' . $ns . $route ), $query ), trailingslashit( $site ) );
	}

	/**
	 * Call another Stubli site's API: stubli/v1 first, then og/v1 for sites
	 * still on Stubli 0.16 or older.
	 *
	 * @param string $site  Site address.
	 * @param string $route Route, starting with a slash.
	 * @param array  $args  Arguments for wp_safe_remote_request().
	 * @param array  $query Extra query arguments.
	 * @return array|\WP_Error
	 */
	public static function remote( $site, $route, array $args = array(), array $query = array() ) {
		$res = null;
		foreach ( array( REST_NS, LEGACY_NS ) as $ns ) {
			$res = wp_safe_remote_request( self::remote_url( $site, $route, $query, $ns ), $args );
			if ( is_wp_error( $res ) || 404 !== (int) wp_remote_retrieve_response_code( $res ) ) {
				break;
			}
			$body = json_decode( (string) wp_remote_retrieve_body( $res ), true );
			if ( ! is_array( $body ) || 'rest_no_route' !== ( $body['code'] ?? '' ) ) {
				break;
			}
		}
		return $res;
	}

	/**
	 * Owner of this site (can publish).
	 *
	 * @return bool
	 */
	public static function is_owner() {
		return current_user_can( 'manage_options' );
	}

	/**
	 * Wrap a result that may be a WP_Error.
	 *
	 * @param mixed $result Result.
	 * @return \WP_REST_Response|WP_Error
	 */
	private static function respond( $result ) {
		return is_wp_error( $result ) ? $result : rest_ensure_response( $result );
	}

	/**
	 * Register one route.
	 *
	 * @param string       $path    Route.
	 * @param string       $methods Methods.
	 * @param callable     $cb      Callback.
	 * @param bool         $public  Public route.
	 * @param array        $args    Arguments.
	 */
	private static function route( $path, $methods, $cb, $public = false, $args = array() ) {
		Rest::register(
			$path,
			array(
				'methods'             => $methods,
				'callback'            => $cb,
				'permission_callback' => $public ? '__return_true' : array( self::class, 'is_owner' ),
				'args'                => $args,
			)
		);
	}

	/**
	 * Register routes.
	 */
	public static function routes() {
		$id   = array(
			'id' => array(
				'type'     => 'integer',
				'required' => true,
				'minimum'  => 1,
			),
		);
		$text = array(
			'type'     => 'string',
			'required' => true,
		);
		$url  = array(
			'type'     => 'string',
			'format'   => 'uri',
			'required' => true,
		);
		$str  = array(
			'type'    => 'string',
			'default' => '',
		);

		// ——— Public ———
		self::route( '/profile', WP_REST_Server::READABLE, static fn() => rest_ensure_response( self::public_profile() ), true );
		// The app asks this when you come back to it, to offer a reload after an update.
		self::route( '/app-version', WP_REST_Server::READABLE, static fn() => rest_ensure_response( array( 'version' => VERSION ) ) );
		// The Letters and What's new dots, asked once when the app comes back to the screen (0.67.1, audit B4).
		self::route(
			'/dots',
			WP_REST_Server::READABLE,
			static fn() => rest_ensure_response(
				array(
					'unread'  => Notes::unread(),
					'waiting' => App::waiting(),
				)
			)
		);
		// What the app asks quietly a moment after it opens, in one request instead of eight (0.85.0). A fixed list; each
		// answer is the same as asking for it by itself, and one that fails is left out, so the app asks for that one again.
		self::route(
			'/together',
			WP_REST_Server::READABLE,
			static function () {
				$out = array();
				foreach ( self::TOGETHER as $path ) {
					$res = rest_do_request( new WP_REST_Request( 'GET', '/' . REST_NS . '/' . $path ) );
					if ( ! $res->is_error() ) {
						$out[ $path ] = rest_get_server()->response_to_data( $res, false );
					}
				}
				return rest_ensure_response( $out );
			}
		);
		self::route( '/following', WP_REST_Server::READABLE, static fn() => rest_ensure_response( Follows::public_list() ), true );
		self::route(
			'/posts/(?P<id>\d+)/comments',
			WP_REST_Server::READABLE,
			static function ( WP_REST_Request $r ) {
				$post = get_post( (int) $r['id'] );
				// A friend's key opens the conversation under friends-only posts too, as on the page and in the comment feed (0.81.1).
				$friend = $post && 'post' === $post->post_type && Friends::is_friends_post( $post ) && '' !== Friends::viewer();
				if ( ! $post || ( 'publish' !== $post->post_status && ! $friend ) || ! in_array( $post->post_type, array( 'post', 'page' ), true ) || post_password_required( $post ) ) {
					return new WP_Error( 'stubli_not_found', __( 'Post not found.', 'stubli' ), array( 'status' => 404 ) );
				}
				$res = rest_ensure_response( Moderation::for_post( $post->ID ) );
				if ( $friend ) {
					$res->header( 'Cache-Control', 'no-store, private' );
				}
				return $res;
			},
			true,
			$id
		);
		self::route( '/guestbook', WP_REST_Server::READABLE, static fn() => rest_ensure_response( Guestbook::entries() ), true );
		// Visitors without a Stubli sign with a name and a message; it waits for the owner's OK (0.45.15).
		self::route(
			'/guestbook/sign',
			WP_REST_Server::CREATABLE,
			static fn( WP_REST_Request $r ) => self::respond(
				Guestbook::sign_as_guest(
					array(
						'name'    => (string) $r['name'],
						'text'    => (string) $r['text'],
						'from'    => (string) $r['from'],
						'website' => (string) $r['website'],
					)
				)
			),
			true
		);

		// ——— Invites (follow each other) ———
		self::route( '/invites', WP_REST_Server::CREATABLE, static fn() => rest_ensure_response( Invites::create() ) );
		self::route(
			'/invites/accept',
			WP_REST_Server::CREATABLE,
			static function ( WP_REST_Request $r ) {
				// Counted per network address, so strangers can't use up everyone's tries (security review 11 Nov, finding 7).
				if ( ! Notes::under_limit( 'invite_' . Notes::guest_hash(), 20, HOUR_IN_SECONDS ) ) {
					return new \WP_Error( 'stubli_rate_limited', __( 'Too many tries. Please wait a little.', 'stubli' ), array( 'status' => 429 ) );
				}
				return self::respond( Invites::accept_remote( (string) $r['token'], (string) $r['site'] ) );
			},
			true,
			array(
				'token' => array(
					'type'     => 'string',
					'required' => true,
				),
				'site'  => array(
					'type'     => 'string',
					'required' => true,
				),
			)
		);
		self::route(
			'/invites/proof',
			WP_REST_Server::READABLE,
			static fn( WP_REST_Request $r ) => self::respond( Invites::proof( (string) $r['token'] ) ),
			true,
			array(
				'token' => array(
					'type'     => 'string',
					'required' => true,
				),
			)
		);
		Rest::register(
			'/journal',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => static fn( WP_REST_Request $r ) => rest_ensure_response( $r['drafts'] && self::is_owner() ? Journal::drafts() : Journal::entries( self::is_owner(), (int) $r['page'] ) ),
					'permission_callback' => '__return_true',
					'args'                => array(
						'page' => array(
							'type'    => 'integer',
							'default' => 1,
							'minimum' => 1,
						),
					),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => static fn( WP_REST_Request $r ) => self::respond( self::filed( Journal::create( (string) $r['text'], (string) $r['visibility'], is_array( $r['photos'] ) ? $r['photos'] : array(), null !== $r['html'] ? (string) $r['html'] : null, (bool) $r['draft'], (string) $r['title'] ), $r ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
					'args'                => array(
						'text'       => array_merge( $text, array( 'required' => false ) ),
						'html'       => array( 'type' => 'string' ),
						'visibility' => array(
							'type'    => 'string',
							'enum'    => array( 'everyone', 'only_me' ),
							'default' => 'everyone',
						),
						'photos'     => array(
							'type'    => 'array',
							'default' => array(),
							'items'   => array( 'type' => 'object' ),
						),
					),
				),
			)
		);

		// One entry, for the owner: read it into the editor, change it, delete it.
		Rest::register(
			'/journal/(?P<id>\d+)',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => static fn( WP_REST_Request $r ) => self::respond( Journal::get( (int) $r['id'] ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => static fn( WP_REST_Request $r ) => self::respond( self::filed( Journal::update( (int) $r['id'], (string) $r['html'], (string) $r['visibility'], is_array( $r['photos'] ) ? $r['photos'] : array(), (bool) $r['draft'], null !== $r['title'] ? (string) $r['title'] : null ), $r ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
					'args'                => array(
						'html'       => array(
							'type'     => 'string',
							'required' => true,
						),
						'visibility' => array(
							'type'    => 'string',
							'enum'    => array( 'everyone', 'only_me' ),
							'default' => 'everyone',
						),
						'photos'     => array(
							'type'    => 'array',
							'default' => array(),
							'items'   => array( 'type' => 'object' ),
						),
					),
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => static fn( WP_REST_Request $r ) => self::respond( Journal::delete( (int) $r['id'] ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
				),
			)
		);
		// Journal topics and pins (0.51.0).
		Rest::register(
			'/journal/topics',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => static fn() => rest_ensure_response( array( 'topics' => Journal::topics(), 'pins' => Journal::pins() ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => static function ( WP_REST_Request $r ) {
						if ( is_array( $r['topics'] ) ) {
							$t = Journal::save_topics( $r['topics'] );
							if ( is_wp_error( $t ) ) {
								return $t;
							}
						}
						if ( is_array( $r['pins'] ) ) {
							$p = Journal::set_pins( $r['pins'] );
							if ( is_wp_error( $p ) ) {
								return $p;
							}
						}
						return rest_ensure_response( array( 'topics' => Journal::topics(), 'pins' => Journal::pins() ) );
					},
					'permission_callback' => array( self::class, 'is_owner' ),
				),
			)
		);
		Rest::register(
			'/journal/(?P<id>\d+)/restore',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => static fn( WP_REST_Request $r ) => self::respond( Journal::restore( (int) $r['id'] ) ),
				'permission_callback' => array( self::class, 'is_owner' ),
			)
		);

		// The once-only support note: Support Stubli or Not now puts it away for good (0.72.0).
		Rest::register(
			'/supportnote',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => static function () {
					update_option( 'stubli_support_note', 'done', false );
					return rest_ensure_response( array( 'done' => true ) );
				},
				'permission_callback' => array( self::class, 'is_owner' ),
			)
		);
		// Has the site been launched yet? Asked when the owner comes back from WordPress.com (0.88.0).
		Rest::register(
			'/launch',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => static fn() => rest_ensure_response( array( 'hidden' => Launch::check() ) ),
				'permission_callback' => array( self::class, 'is_owner' ),
			)
		);
		// Hide the "Your first day" card for good.
		Rest::register(
			'/firstday',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => static function () {
					update_option( 'stubli_firstday', 'off', false );
					return rest_ensure_response( array( 'hidden' => true ) );
				},
				'permission_callback' => array( self::class, 'is_owner' ),
			)
		);
		Rest::register(
			'/journal/photos',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => static fn( WP_REST_Request $r ) => self::respond( Journal::upload_photo( $r->get_file_params()['photo'] ?? array() ) ),
				'permission_callback' => array( self::class, 'is_owner' ),
			)
		);

		// ——— Following and the reader ———
		Rest::register(
			'/follows',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => static fn() => rest_ensure_response( array_map( static fn( $f ) => $f + array( 'friend' => Friends::is_friend( $f['site_url'] ) ), Follows::all() ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => static fn( WP_REST_Request $r ) => self::respond( Follows::add( (string) $r['url'], sanitize_text_field( (string) $r['list'] ) ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
					'args'                => array(
						'url'  => $url,
						'list' => $str,
					),
				),
			)
		);
		Rest::register(
			'/follows/(?P<id>\d+)',
			array(
				array(
					'methods'             => 'PATCH',
					'callback'            => static function ( WP_REST_Request $r ) {
						$changes = array_intersect_key( $r->get_params(), array_flip( array( 'list_name', 'note', 'is_public', 'muted' ) ) );
						$row     = $changes ? Follows::update( (int) $r['id'], $changes ) : Follows::get( (int) $r['id'] );
						if ( ! $row ) {
							return new WP_Error( 'stubli_not_found', __( 'You don\'t follow that site.', 'stubli' ), array( 'status' => 404 ) );
						}
						$sent = null;
						if ( null !== $r['friend'] ) {
							$res = Friends::set( $row['site_url'], rest_sanitize_boolean( $r['friend'] ) );
							if ( is_wp_error( $res ) ) {
								return $res;
							}
							$sent = $res['sent'];
						}
						return rest_ensure_response( $row + array( 'friend' => Friends::is_friend( $row['site_url'] ), 'sent' => $sent ) );
					},
					'permission_callback' => array( self::class, 'is_owner' ),
					'args'                => $id,
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => static fn( WP_REST_Request $r ) => rest_ensure_response( array( 'deleted' => Follows::remove( (int) $r['id'] ) ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
					'args'                => $id,
				),
			)
		);
		// A friend's page in the app (0.63.0): their name, picture, bio and recent posts, from what Home keeps.
		self::route( '/friend/(?P<id>\d+)', WP_REST_Server::READABLE, static fn( WP_REST_Request $r ) => self::respond( Follows::page( (int) $r['id'] ) ), false, $id );
		self::route( '/sync', WP_REST_Server::CREATABLE, static fn() => rest_ensure_response( array( 'new_items' => Sync::poll_all() ) ) );
		self::route(
			'/feed',
			WP_REST_Server::READABLE,
			static fn( WP_REST_Request $r ) => rest_ensure_response( Sync::reader_feed( sanitize_text_field( (string) $r['list'] ), (int) $r['page'] ) ),
			false,
			array(
				'list' => $str,
				'page' => array(
					'type'    => 'integer',
					'default' => 1,
					'minimum' => 1,
				),
			)
		);

		// ——— Comments you write ———
		self::route(
			'/items/(?P<id>\d+)/comments',
			WP_REST_Server::CREATABLE,
			static fn( WP_REST_Request $r ) => self::respond( Replies::comment_on_item( (int) $r['id'], (string) $r['text'] ) ),
			false,
			$id + array( 'text' => $text )
		);
		self::route(
			'/comments',
			WP_REST_Server::CREATABLE,
			static fn( WP_REST_Request $r ) => self::respond( Replies::comment_on_url( (string) $r['url'], (string) $r['text'] ) ),
			false,
			array(
				'url'  => $url,
				'text' => $text,
			)
		);
		self::route( '/replies/(?P<id>\d+)', WP_REST_Server::DELETABLE, static fn( WP_REST_Request $r ) => self::respond( Replies::delete( (int) $r['id'] ) ), false, $id );
		// Change a comment or guest book entry you wrote on someone else's Stubli (0.71.0).
		self::route(
			'/replies/(?P<id>\d+)',
			WP_REST_Server::CREATABLE,
			static fn( WP_REST_Request $r ) => self::respond( Replies::edit( (int) $r['id'], (string) $r['text'] ) ),
			false,
			$id + array( 'text' => $text )
		);

		// ——— Comments you receive ———
		self::route(
			'/comments/(?P<id>\d+)/reply',
			WP_REST_Server::CREATABLE,
			static fn( WP_REST_Request $r ) => self::respond( Replies::reply_to_comment( (int) $r['id'], (string) $r['text'] ) ),
			false,
			$id + array( 'text' => $text )
		);
		// Your own comments on your page: change the words, or delete (0.45.10).
		self::route(
			'/comments/(?P<id>\d+)/own',
			WP_REST_Server::CREATABLE,
			static fn( WP_REST_Request $r ) => self::respond( Replies::edit_own_comment( (int) $r['id'], (string) $r['text'] ) ),
			false,
			$id + array( 'text' => $text )
		);
		self::route(
			'/comments/(?P<id>\d+)/own',
			WP_REST_Server::DELETABLE,
			static fn( WP_REST_Request $r ) => self::respond( Replies::delete_own_comment( (int) $r['id'] ) ),
			false,
			$id
		);
		self::route( '/queue', WP_REST_Server::READABLE, static fn() => rest_ensure_response( Moderation::queue() ) );
		self::route(
			'/queue/(?P<id>\d+)',
			WP_REST_Server::CREATABLE,
			static fn( WP_REST_Request $r ) => self::respond( Moderation::act( (int) $r['id'], (string) $r['action'] ) ),
			false,
			$id + array(
				'action' => array(
					'type'     => 'string',
					'enum'     => array( 'show', 'later', 'block' ),
					'required' => true,
				),
			)
		);
		self::route( '/guestbook/intro', WP_REST_Server::READABLE, static fn() => rest_ensure_response( array( 'text' => Guestbook::intro() ) ) );
		self::route( '/guestbook/intro', WP_REST_Server::CREATABLE, static fn( WP_REST_Request $r ) => self::respond( is_wp_error( $t = Guestbook::set_intro( (string) $r['text'] ) ) ? $t : array( 'text' => $t ) ) );
		self::route( '/guestbook/(?P<id>\d+)', WP_REST_Server::DELETABLE, static fn( WP_REST_Request $r ) => self::respond( Guestbook::remove( (int) $r['id'] ) ? array( 'removed' => true ) : new \WP_Error( 'stubli_not_found', __( 'That entry isn\'t here any more.', 'stubli' ), array( 'status' => 404 ) ) ), false, $id );
		self::route( '/guestbook/(?P<id>\d+)/restore', WP_REST_Server::CREATABLE, static fn( WP_REST_Request $r ) => self::respond( Guestbook::remove( (int) $r['id'], true ) ? array( 'restored' => true ) : new \WP_Error( 'stubli_not_found', __( 'That entry can\'t be brought back.', 'stubli' ), array( 'status' => 404 ) ) ), false, $id );
		self::route(
			'/guestbook/(?P<id>\d+)/pin',
			'POST, DELETE',
			static fn( WP_REST_Request $r ) => rest_ensure_response( array( 'pinned' => Guestbook::pin( (int) $r['id'], 'DELETE' !== $r->get_method() ) && 'DELETE' !== $r->get_method() ) ),
			false,
			$id
		);
		self::route( '/activity', WP_REST_Server::READABLE, array( self::class, 'activity' ) );

		// ——— Blocks and settings ———
		Rest::register(
			'/blocks',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => static fn() => rest_ensure_response( Moderation::blocked() ),
					'permission_callback' => array( self::class, 'is_owner' ),
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => static fn( WP_REST_Request $r ) => self::respond( Moderation::block( (string) $r['url'] ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
					'args'                => array( 'url' => $url ),
				),
				array(
					'methods'             => WP_REST_Server::DELETABLE,
					'callback'            => static fn( WP_REST_Request $r ) => rest_ensure_response( Moderation::unblock( (string) $r['url'] ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
					'args'                => array( 'url' => $url ),
				),
			)
		);
		Rest::register(
			'/settings',
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => static fn() => rest_ensure_response( Settings::get() ),
					'permission_callback' => array( self::class, 'is_owner' ),
				),
				array(
					'methods'             => WP_REST_Server::EDITABLE,
					'callback'            => static fn( WP_REST_Request $r ) => rest_ensure_response( Settings::update( $r->get_params() ) ),
					'permission_callback' => array( self::class, 'is_owner' ),
				),
			)
		);

		// ——— Posting photos ———
		self::route(
			'/posts',
			WP_REST_Server::CREATABLE,
			array( self::class, 'create_post' ),
			false,
			array(
				'caption'      => $str,
				'collection'   => $str,
				'content_note' => $str,
				'alt'          => $str,
				'date'         => array( 'type' => 'integer', 'default' => 0 ),
				'import_key'   => $str,
			)
		);
		// One photo at a time, parked until the post is made (0.51.3).
		self::route( '/posts/stage', WP_REST_Server::CREATABLE, array( self::class, 'stage_photo' ), false, array() );
	}

	/**
	 * Files sent as name[] in a form, one array per file, keyed by position.
	 *
	 * @param array  $params File parameters of the request.
	 * @param string $name   Field name.
	 * @return array
	 */
	public static function file_list( array $params, $name ) {
		$out = array();
		if ( ! empty( $params[ $name ] ) && is_array( $params[ $name ]['name'] ?? null ) ) {
			foreach ( array_keys( $params[ $name ]['name'] ) as $i ) {
				$out[ (int) $i ] = array(
					'name'     => $params[ $name ]['name'][ $i ],
					'type'     => $params[ $name ]['type'][ $i ],
					'tmp_name' => $params[ $name ]['tmp_name'][ $i ],
					'error'    => $params[ $name ]['error'][ $i ],
					'size'     => $params[ $name ]['size'][ $i ],
				);
			}
		}
		return $out;
	}

	/**
	 * Receive one photo (as "photo", with "poster" for a video) and park it until the post is made (0.51.3).
	 *
	 * @param WP_REST_Request $request Request.
	 * @return \WP_REST_Response|WP_Error
	 */
	public static function stage_photo( WP_REST_Request $request ) {
		if ( ! current_user_can( 'upload_files' ) ) {
			return new WP_Error( 'stubli_forbidden', __( 'You can\'t upload photos here.', 'stubli' ), array( 'status' => 403 ) );
		}
		$params = $request->get_file_params();
		if ( empty( $params['photo']['tmp_name'] ) ) {
			return new WP_Error( 'stubli_stage_missing', __( 'That photo didn\'t arrive. Try again.', 'stubli' ), array( 'status' => 400 ) );
		}
		return self::respond( Posts::stage( $params['photo'], ! empty( $params['poster']['tmp_name'] ) ? $params['poster'] : null ) );
	}

	/**
	 * Publish a photo or carousel: from "staged" tokens (photos sent one at a time first, since 0.51.3), or with the
	 * files themselves as "photo" (one) or "photos[]" (up to Posts::max_photos()), with "alts[]" in the same order.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return \WP_REST_Response|WP_Error
	 */
	public static function create_post( WP_REST_Request $request ) {
		if ( ! current_user_can( 'upload_files' ) ) {
			return new WP_Error( 'stubli_forbidden', __( 'You can\'t upload photos here.', 'stubli' ), array( 'status' => 403 ) );
		}
		$alts = $request->get_param( 'alts' );
		$alts = is_array( $alts ) ? array_values( $alts ) : array( (string) $request['alt'] );
		if ( is_array( $request['staged'] ) ) {
			// Photos sent one at a time first (0.51.3).
			if ( count( $request['staged'] ) > Posts::MAX_PHOTOS ) {
				/* translators: %d: how many photos a post can hold */
				return new WP_Error( 'stubli_too_many_photos', sprintf( __( 'A post can hold up to %d photos.', 'stubli' ), Posts::MAX_PHOTOS ), array( 'status' => 400 ) );
			}
			$staged = Posts::unstage( $request['staged'] );
			if ( is_wp_error( $staged ) ) {
				return $staged;
			}
			$files   = $staged['files'];
			$posters = $staged['posters'];
		} else {
			$params  = $request->get_file_params();
			$files   = array_values( self::file_list( $params, 'photos' ) );
			$posters = self::file_list( $params, 'posters' );
			if ( ! $files && ! empty( $params['photo'] ) ) {
				$files[] = $params['photo'];
			}
			$short = Posts::short_upload( count( $alts ), count( $files ) );
			if ( $short ) {
				return $short;
			}
		}

		return self::respond(
			Posts::create_photo_post(
				$files,
				$alts,
				(string) $request['caption'],
				(string) $request['collection'],
				(string) $request['content_note'],
				array(
					'date'       => (int) $request['date'],
					'import_key' => (string) $request['import_key'],
					'posters'    => $posters,
					'audience'   => 'friends' === (string) $request['audience'] ? 'friends' : 'everyone',
				)
			)
		);
	}

	/**
	 * After saving an entry: put it in a collection, or take it out, when the
	 * app sent "collection" ('' = none). Without it, the entry stays where it was.
	 *
	 * @param array|WP_Error  $res Saved entry.
	 * @param WP_REST_Request $r   Request.
	 * @return array|WP_Error
	 */
	private static function filed( $res, WP_REST_Request $r ) {
		if ( is_wp_error( $res ) || empty( $res['id'] ) ) {
			return $res;
		}
		// A topic (0.51.0): sent as a number, 0 for none; left alone when not sent.
		if ( null !== $r['topic'] ) {
			Journal::set_topic( (int) $res['id'], (int) $r['topic'] );
			$res['topic'] = Journal::topic_of( (int) $res['id'] );
		}
		if ( null === $r['collection'] ) {
			return $res;
		}
		return Journal::file( (int) $res['id'], sanitize_text_field( (string) $r['collection'] ), sanitize_key( (string) $r['tile'] ) );
	}

	/**
	 * GET profile: the profile, and the page's colour (0.86.0), so the cards about you wear it in the app and in friends'
	 * apps, as they do on the page. The page itself knows its colour already and never asks here.
	 *
	 * @return array
	 */
	public static function public_profile() {
		return Posts::profile() + array( 'colour' => Setup::colours( Setup::accent() )['hex'] );
	}

	/**
	 * Recent comments and guest book entries, with their status.
	 *
	 * @return \WP_REST_Response
	 */
	public static function activity() {
		$guestbook = Guestbook::page_id();
		$out       = array();
		$owner     = get_current_user_id();
		$comments  = get_comments( array( 'status' => 'all', 'number' => 50, 'orderby' => 'comment_date_gmt', 'order' => 'DESC' ) );
		// The posts these comments are on, with their details, and which ones you've answered: one lookup each for
		// all 50, not several per comment (0.80.0, code audit 20 Dec).
		$post_ids = array_values( array_unique( array_map( 'intval', wp_list_pluck( $comments, 'comment_post_ID' ) ) ) );
		if ( $post_ids ) {
			_prime_post_caches( $post_ids, true, true );
		}
		$answered = array();
		if ( $owner && $comments ) {
			$answers = get_comments(
				array(
					'parent__in'                => array_map( 'intval', wp_list_pluck( $comments, 'comment_ID' ) ),
					'user_id'                   => $owner,
					'update_comment_meta_cache' => false,
				)
			);
			foreach ( $answers as $answer ) {
				$answered[ (int) $answer->comment_parent ] = true;
			}
		}
		foreach ( $comments as $comment ) {
			if ( $owner && (int) $comment->user_id === $owner ) {
				continue; // Your own replies aren't news to you.
			}
			$item           = Moderation::public_comment( $comment );
			$item['post_title'] = html_entity_decode( get_the_title( (int) $comment->comment_post_ID ), ENT_QUOTES, 'UTF-8' );
			$item['post_url']   = get_permalink( (int) $comment->comment_post_ID );
			$item['status'] = wp_get_comment_status( $comment );
			$item['where']  = (int) $comment->comment_post_ID === $guestbook ? 'guestbook' : 'post';
			$item['post']   = (int) $comment->comment_post_ID;
			// A photo post opens in the app (0.66.0); anything else opens its page.
			$item['photo']  = 'post' === get_post_type( (int) $comment->comment_post_ID ) && in_array( get_post_format( (int) $comment->comment_post_ID ), array( 'image', 'gallery' ), true );
			// Someone answered a comment you left on their post (0.45.9).
			if ( Replies::POST_TYPE === get_post_type( (int) $comment->comment_post_ID ) ) {
				$item['where']      = 'reply';
				$item['post_url']   = (string) get_post_meta( (int) $comment->comment_post_ID, '_stubli_in_reply_to', true );
				$item['post_title'] = html_entity_decode( (string) get_post_field( 'post_content', (int) $comment->comment_post_ID ), ENT_QUOTES, 'UTF-8' );
			}
			// Have you answered it already?
			$item['replied'] = $owner && ! empty( $answered[ (int) $comment->comment_ID ] );
			$out[]          = $item;
		}
		return rest_ensure_response( $out );
	}
}
