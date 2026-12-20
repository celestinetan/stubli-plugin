<?php
/**
 * Closing the loop (0.73.0, Fable audit "What Instagram teaches Stubli about coming back", Celestine's yes 20 Dec 2026).
 *
 * - Words from your people arrive when they are written, by name: a comment or guest book entry from a site you
 *   follow sends a phone notification straight away ("Anna commented on your photo"), as letters already do.
 *   Comments that wait for your OK (strangers, links from outside your circle) stay quiet, as before, and new posts
 *   stay in the once-a-day summary.
 * - You hear when your friend has joined: when someone uses your invite, your phone is told and Home shows
 *   "Anna has made a Stubli. You follow each other now." with Say hello, until you say hello or close it.
 *
 * Nothing here counts anything or ranks anything, and nothing is sent when nothing is new.
 *
 * @package Stubli
 */

namespace Stubli;

defined( 'ABSPATH' ) || exit;

/**
 * Tell the owner as it happens.
 */
class Tell {

	const PUSH_HOOK = 'stubli_comment_push';
	/** A comment already told to a phone, so the daily summary doesn't tell it again on that phone. */
	const TOLD = 'stubli_told';
	/** Friends who joined by your invite and haven't been greeted yet: [ origin => { name, site, at } ]. */
	const JOINED = 'stubli_joined';
	/** How long the "has made a Stubli" card waits on Home. */
	const JOINED_FOR = 14 * DAY_IN_SECONDS;

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'comment_post', array( self::class, 'comment_arrived' ), 20, 3 );
		add_action( self::PUSH_HOOK, array( self::class, 'push_comment' ) );
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
	}

	/* ── Comments and guest book entries from your people ── */

	/**
	 * A comment was saved. If it came from a site you follow and shows straight away, tell the phone.
	 * The push itself runs as a background job, like a letter's, so the other site isn't kept waiting.
	 *
	 * @param int        $id       Comment ID.
	 * @param int|string $approved 1, 0, 'spam' or 'trash'.
	 */
	public static function comment_arrived( $id, $approved ) {
		if ( 1 !== (int) $approved ) {
			return;
		}
		if ( self::who( get_comment( (int) $id ) ) ) {
			wp_schedule_single_event( time(), self::PUSH_HOOK, array( (int) $id ) );
			// WordPress 6.9 and newer start due jobs as this request ends; before 6.9 they waited for the next visit,
			// which on a quiet site could be hours (Fable audit, 20 Dec 2026).
			if ( version_compare( (string) get_bloginfo( 'version' ), '6.9', '<' ) && ! has_action( 'shutdown', 'spawn_cron' ) ) {
				add_action( 'shutdown', 'spawn_cron' );
			}
		}
	}

	/**
	 * The person you follow who wrote this comment, or null when it isn't one to tell.
	 *
	 * @param \WP_Comment|null $c Comment.
	 * @return array|null { name, origin }
	 */
	public static function who( $c ) {
		if ( ! $c || '1' !== (string) $c->comment_approved || 'webmention' !== get_comment_meta( $c->comment_ID, 'protocol', true ) ) {
			return null;
		}
		$source = (string) get_comment_meta( $c->comment_ID, 'webmention_source_url', true );
		$origin = Follows::origin( '' !== $source ? $source : (string) $c->comment_author_url );
		if ( '' === $origin || Moderation::is_blocked( $origin ) ) {
			return null;
		}
		foreach ( Follows::all() as $f ) {
			if ( Follows::origin( $f['site_url'] ) === $origin ) {
				$name = '' !== trim( (string) $f['name'] ) ? (string) $f['name'] : (string) $c->comment_author;
				return array(
					'name'   => '' !== trim( $name ) ? trim( $name ) : (string) wp_parse_url( $origin, PHP_URL_HOST ),
					'origin' => $origin,
				);
			}
		}
		return null;
	}

	/**
	 * The notification for one comment, in words.
	 *
	 * @param \WP_Comment $c   Comment.
	 * @param array       $who From who().
	 * @return array
	 */
	public static function comment_message( $c, array $who ) {
		$post_id = (int) $c->comment_post_ID;
		$first   = wp_trim_words( wp_strip_all_tags( (string) $c->comment_content ), 16, '…' );
		if ( Guestbook::page_id() === $post_id ) {
			return array(
				/* translators: %s: a person's name */
				'title' => sprintf( __( '%s signed your guest book', 'stubli' ), $who['name'] ),
				'body'  => $first,
				'url'   => home_url( '/app/#guestbook' ),
				'tag'   => Digest::tag_for( 'guestbook', $who['origin'] ),
				'kind'  => 'comment',
			);
		}
		$title = has_post_format( 'status', $post_id )
			/* translators: %s: a person's name */
			? sprintf( __( '%s commented on your journal entry', 'stubli' ), $who['name'] )
			/* translators: %s: a person's name */
			: sprintf( __( '%s commented on your photo', 'stubli' ), $who['name'] );
		return array(
			'title' => $title,
			'body'  => $first,
			'url'   => home_url( '/app/#comments/' . $post_id ),
			'tag'   => Digest::tag_for( 'comment', $who['origin'] ),
			'kind'  => 'comment',
		);
	}

	/**
	 * Background job: send one comment to the owner's phones.
	 *
	 * @param int $id Comment ID.
	 * @return int How many phones took it.
	 */
	public static function push_comment( $id ) {
		$c   = get_comment( (int) $id );
		$who = self::who( $c );
		if ( ! $who || get_comment_meta( $c->comment_ID, self::TOLD, true ) ) {
			return 0;
		}
		$sent = Digest::push_all( self::comment_message( $c, $who ) );
		if ( $sent > 0 ) {
			update_comment_meta( $c->comment_ID, self::TOLD, time() );
		}
		return $sent;
	}

	/* ── Your friend has joined ── */

	/**
	 * On the inviter's site, after the friend's invite was accepted: remember it for Home and tell the phone.
	 *
	 * @param array $follow The new follow (site_url, name).
	 */
	public static function friend_joined( array $follow ) {
		$origin = Follows::origin( (string) $follow['site_url'] );
		if ( '' === $origin ) {
			return;
		}
		$name   = '' !== trim( (string) $follow['name'] ) ? trim( (string) $follow['name'] ) : (string) wp_parse_url( $origin, PHP_URL_HOST );
		$all    = self::joined_raw();
		$all[ $origin ] = array(
			'name' => $name,
			'site' => $origin,
			'at'   => time(),
		);
		update_option( self::JOINED, $all, false );
		if ( class_exists( __NAMESPACE__ . '\\Digest' ) ) {
			Digest::push_all(
				array(
					/* translators: %s: a person's name */
					'title' => sprintf( __( '%s has made a Stubli', 'stubli' ), $name ),
					'body'  => __( 'You follow each other now. Say hello?', 'stubli' ),
					'url'   => home_url( '/app/#letters/' . rawurlencode( $origin ) . '/write' ),
					'tag'   => Digest::tag_for( 'joined', $origin ),
					'kind'  => 'joined',
				)
			);
		}
	}

	/**
	 * @return array
	 */
	private static function joined_raw() {
		$all = get_option( self::JOINED, array() );
		return is_array( $all ) ? $all : array();
	}

	/**
	 * Friends who joined in the last two weeks and haven't been greeted, newest first (for Home).
	 *
	 * @return array[] { name, site, avatar }
	 */
	public static function joined() {
		$out = array();
		foreach ( self::joined_raw() as $j ) {
			if ( empty( $j['site'] ) || time() - (int) $j['at'] > self::JOINED_FOR ) {
				continue;
			}
			$f     = null;
			foreach ( Follows::all() as $row ) {
				if ( Follows::origin( $row['site_url'] ) === $j['site'] ) {
					$f = $row;
					break;
				}
			}
			if ( ! $f ) {
				continue; // Unfollowed since: nothing to say hello to.
			}
			$out[] = array(
				'name'   => (string) $j['name'],
				'site'   => (string) $j['site'],
				'avatar' => (string) ( $f['avatar_url'] ?? '' ),
				'at'     => (int) $j['at'],
			);
		}
		usort( $out, static fn( $a, $b ) => $b['at'] <=> $a['at'] );
		return $out;
	}

	/**
	 * Put a "has made a Stubli" card away (Say hello or Close), and forget old ones.
	 *
	 * @param string $site The friend's address.
	 */
	public static function joined_done( $site ) {
		$origin = Follows::origin( (string) $site );
		$all    = self::joined_raw();
		unset( $all[ $origin ] );
		foreach ( $all as $k => $j ) {
			if ( time() - (int) ( $j['at'] ?? 0 ) > self::JOINED_FOR ) {
				unset( $all[ $k ] );
			}
		}
		update_option( self::JOINED, $all, false );
	}

	/**
	 * Routes (owner only).
	 */
	public static function routes() {
		Rest::register(
			'/joined/done',
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => static function ( \WP_REST_Request $r ) {
					self::joined_done( (string) $r['site'] );
					return rest_ensure_response( array( 'joined' => self::joined() ) );
				},
				'permission_callback' => array( Rest::class, 'is_owner' ),
			)
		);
	}
}
