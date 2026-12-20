<?php
/**
 * Anonymous counts (0.79.0): once a week, a few anonymous counts to
 * stubli.app, only from sites whose owner turned them on.
 *
 * - Off unless the owner says yes: asked once in setup, or once on a card
 *   in What's new for sites set up before 0.79.0, and changed any time in
 *   Settings (WordPress.org guideline 7: outside calls need consent;
 *   guideline 11: no nags). Updates never turn it on.
 * - What's sent is versions, yes/no answers and counts in bands, with a
 *   random number made on the site so each site counts once a week. No site
 *   address, names, emails, posts, photos or anything about visitors. The
 *   request carries no cookies and says only "Stubli/<version>", because
 *   WordPress would otherwise put the site's address in the user agent.
 * - Turning it off, or deleting Stubli, stops it and deletes the number.
 * - stubli.app (the hub) keeps one row per site and week, without the
 *   sender's network address, for 12 months, and shows the totals on a page
 *   with [stubli_counts]. Groups of fewer than 3 sites show as "Other".
 *
 * @package Stubli
 */

namespace Stubli;

use WP_REST_Request;

defined( 'ABSPATH' ) || exit;

/**
 * Opt-in anonymous weekly counts.
 */
class Counts {

	const OPT    = 'stubli_counts';       // Unset: not asked yet. 1: on. 0: not now.
	const ID     = 'stubli_counts_id';    // The random site number, only while on.
	const LAST   = 'stubli_counts_last';  // When the last one got through.
	const CRON   = 'stubli_counts_send';
	const TABLE  = 'stubli_counts';       // stubli.app only.
	const KEEP   = 52;                    // Weeks kept on stubli.app.
	const HOURLY = 500;                   // Most messages stubli.app takes in an hour, from everyone.
	const FEW    = 3;                     // Smaller groups show as "Other" in the totals.
	const PARTS  = array( 'library', 'journal', 'guestbook', 'news', 'credit', 'email' );

	/**
	 * Register hooks.
	 */
	public static function init() {
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
		add_action( self::CRON, array( self::class, 'send' ) );
		add_action( 'init', array( self::class, 'schedule' ), 30 );
		if ( Feedback::is_hub() ) {
			add_shortcode( 'stubli_counts', array( self::class, 'shortcode' ) );
		}
	}

	/**
	 * Has the owner turned the counts on?
	 *
	 * @return bool
	 */
	public static function is_on() {
		return 1 === (int) get_option( self::OPT, 0 );
	}

	/**
	 * Has the owner answered the question yet?
	 *
	 * @return bool
	 */
	public static function asked() {
		return false !== get_option( self::OPT, false );
	}

	/**
	 * Turn the counts on or off.
	 *
	 * @param bool $on New state.
	 */
	public static function set( $on ) {
		if ( $on ) {
			update_option( self::OPT, 1, false );
			if ( ! get_option( self::ID ) ) {
				update_option( self::ID, bin2hex( random_bytes( 16 ) ), false );
			}
			if ( ! wp_next_scheduled( self::CRON ) ) {
				// The first one goes out within a day, then once a week.
				wp_schedule_event( time() + wp_rand( HOUR_IN_SECONDS, DAY_IN_SECONDS ), 'weekly', self::CRON );
			}
			return;
		}
		update_option( self::OPT, 0, false );
		delete_option( self::ID );
		delete_option( self::LAST );
		wp_clear_scheduled_hook( self::CRON );
	}

	/**
	 * Keep the weekly send in step with the switch, also after updates and moves.
	 */
	public static function schedule() {
		$next = wp_next_scheduled( self::CRON );
		if ( self::is_on() && ! $next ) {
			wp_schedule_event( time() + wp_rand( HOUR_IN_SECONDS, DAY_IN_SECONDS ), 'weekly', self::CRON );
		} elseif ( ! self::is_on() && $next ) {
			wp_clear_scheduled_hook( self::CRON );
		}
	}

	/**
	 * A count as a band, never the number itself.
	 *
	 * @param int $n Count.
	 * @return string
	 */
	public static function band( $n ) {
		$n = (int) $n;
		if ( $n <= 0 ) {
			return '0';
		}
		if ( $n <= 5 ) {
			return '1-5';
		}
		return $n <= 20 ? '6-20' : '20+';
	}

	/**
	 * Is this site on WordPress.com?
	 *
	 * @return bool
	 */
	private static function on_wpcom() {
		return defined( 'IS_WPCOM' ) || defined( 'WPCOMSH_VERSION' ) || defined( 'WPCOM_IS_VIP_ENV' ) || defined( 'IS_ATOMIC' );
	}

	/**
	 * Posts (photos and journal entries) published in the last 7 days, up to 21.
	 *
	 * @return int
	 */
	private static function posts_this_week() {
		$q = new \WP_Query(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'posts_per_page' => 21,
				'fields'         => 'ids',
				'no_found_rows'  => true,
				'date_query'     => array( array( 'after' => '7 days ago' ) ),
			)
		);
		return count( $q->posts );
	}

	/**
	 * Has the owner written a journal entry?
	 *
	 * @return bool
	 */
	private static function has_journal() {
		$q = new \WP_Query(
			array(
				'post_type'      => 'post',
				'post_status'    => array( 'publish', 'private' ),
				'posts_per_page' => 1,
				'fields'         => 'ids',
				'no_found_rows'  => true,
				'tax_query'      => array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
					array(
						'taxonomy' => 'post_format',
						'field'    => 'slug',
						'terms'    => array( 'post-format-status' ),
					),
				),
			)
		);
		return (bool) $q->posts;
	}

	/**
	 * Exactly what this site would send. Shown to the owner before and after
	 * they say yes, so they can check it.
	 *
	 * @return array
	 */
	public static function message() {
		global $wp_version;
		$wp = preg_match( '/^(\d+\.\d+)/', (string) $wp_version, $m ) ? $m[1] : '';
		return array(
			'id'      => (string) get_option( self::ID, '' ),
			'stubli'  => VERSION,
			'wp'      => $wp,
			'php'     => PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION,
			'lang'    => (string) get_locale(),
			'host'    => self::on_wpcom() ? 'wpcom' : 'other',
			'posts'   => self::band( self::posts_this_week() ),
			'follows' => self::band( count( Follows::all() ) ),
			'parts'   => array(
				'library'   => Library::is_on(),
				'journal'   => self::has_journal(),
				'guestbook' => (bool) get_option( 'stubli_guest_sign', 1 ),
				'news'      => News::is_on(),
				'credit'    => (bool) get_option( 'stubli_credit', 0 ),
				'email'     => (bool) get_option( 'stubli_digest_email', 0 ),
			),
			'mode'    => Setup::mode(),
			'setup'   => (bool) get_option( 'stubli_setup_done' ),
		);
	}

	/**
	 * Send this week's counts (or, on stubli.app, keep them).
	 *
	 * @return bool Got through.
	 */
	public static function send() {
		if ( ! self::is_on() || ! get_option( self::ID ) ) {
			return false;
		}
		$msg = self::message();
		if ( Feedback::is_hub() ) {
			$ok = true === self::keep( $msg );
		} else {
			$res = wp_safe_remote_post(
				Feedback::hub() . '/wp-json/' . REST_NS . '/counts',
				array(
					'timeout'     => 10,
					'redirection' => 0,
					// Nothing about this site: WordPress would otherwise send its address here.
					'user-agent'  => 'Stubli/' . VERSION,
					'headers'     => array( 'Content-Type' => 'application/json' ),
					'body'        => wp_json_encode( $msg ),
				)
			);
			$ok = ! is_wp_error( $res ) && 200 === (int) wp_remote_retrieve_response_code( $res );
		}
		if ( $ok ) {
			update_option( self::LAST, time(), false );
		}
		return $ok; // Not through: it just tries again next week.
	}

	/**
	 * Routes.
	 */
	public static function routes() {
		Rest::register(
			'/counts/mine',
			array(
				'methods'             => 'GET',
				'callback'            => static fn() => rest_ensure_response( self::state() ),
				'permission_callback' => array( Rest::class, 'is_owner' ),
			)
		);
		Rest::register(
			'/counts/mine',
			array(
				'methods'             => 'POST',
				'callback'            => static function ( WP_REST_Request $r ) {
					self::set( rest_sanitize_boolean( $r['on'] ) );
					return rest_ensure_response( self::state() );
				},
				'permission_callback' => array( Rest::class, 'is_owner' ),
				'args'                => array( 'on' => array( 'type' => 'boolean', 'required' => true ) ),
			)
		);
		if ( Feedback::is_hub() ) {
			Rest::register(
				'/counts',
				array(
					'methods'             => 'POST',
					'callback'            => array( self::class, 'receive' ),
					'permission_callback' => '__return_true', // Anonymous by design; checked and capped in receive().
				)
			);
			Rest::register(
				'/counts/totals',
				array(
					'methods'             => 'GET',
					'callback'            => static fn() => rest_ensure_response( self::totals() ),
					'permission_callback' => '__return_true',
				)
			);
		}
	}

	/**
	 * What the app needs: on or off, and the message as it stands.
	 *
	 * @return array
	 */
	public static function state() {
		$msg = self::message();
		if ( '' === $msg['id'] ) {
			$msg['id'] = __( '(made when you turn this on)', 'stubli' );
		}
		return array(
			'on'      => self::is_on(),
			'asked'   => self::asked(),
			'last'    => (int) get_option( self::LAST, 0 ),
			'message' => $msg,
		);
	}

	/* ── stubli.app only ── */

	/**
	 * Clean an incoming message: known fields, known values, nothing else.
	 *
	 * @param mixed $in Decoded JSON.
	 * @return array|null
	 */
	public static function clean( $in ) {
		if ( ! is_array( $in ) || ! isset( $in['id'] ) || ! preg_match( '/^[a-f0-9]{32}$/', (string) $in['id'] ) ) {
			return null;
		}
		$ver   = static fn( $v, $max ) => is_scalar( $v ) && preg_match( '/^\d{1,2}(\.\d{1,3}){1,' . $max . '}$/', (string) $v ) ? (string) $v : '';
		$bands = array( '0', '1-5', '6-20', '20+' );
		$parts = array();
		foreach ( self::PARTS as $p ) {
			$parts[ $p ] = ! empty( $in['parts'][ $p ] );
		}
		$lang = isset( $in['lang'] ) && is_string( $in['lang'] ) && preg_match( '/^[a-z]{2,3}(_[A-Za-z0-9]{2,8}){0,2}$/', $in['lang'] ) ? $in['lang'] : '';
		return array(
			'id'      => (string) $in['id'],
			'stubli'  => $ver( $in['stubli'] ?? '', 3 ),
			'wp'      => $ver( $in['wp'] ?? '', 1 ),
			'php'     => $ver( $in['php'] ?? '', 1 ),
			'lang'    => $lang,
			'host'    => isset( $in['host'] ) && 'wpcom' === $in['host'] ? 'wpcom' : 'other',
			'posts'   => isset( $in['posts'] ) && in_array( $in['posts'], $bands, true ) ? $in['posts'] : '0',
			'follows' => isset( $in['follows'] ) && in_array( $in['follows'], $bands, true ) ? $in['follows'] : '0',
			'parts'   => $parts,
			'mode'    => isset( $in['mode'] ) && 'paper' === $in['mode'] ? 'paper' : 'light',
			'setup'   => ! empty( $in['setup'] ),
		);
	}

	/**
	 * Take a message from another Stubli. Nothing about the sender is kept
	 * beyond the cleaned message: not its network address, not its headers.
	 *
	 * @param WP_REST_Request $r Request.
	 * @return array|\WP_Error
	 */
	public static function receive( WP_REST_Request $r ) {
		// A cap for everyone together, so nothing about any one sender needs keeping.
		$hour = 'stubli_counts_h' . gmdate( 'YmdH' );
		$seen = (int) get_transient( $hour );
		if ( $seen >= self::HOURLY ) {
			return new \WP_Error( 'stubli_busy', 'Busy, try next week.', array( 'status' => 429 ) );
		}
		set_transient( $hour, $seen + 1, HOUR_IN_SECONDS + 60 );
		$msg = self::clean( json_decode( (string) $r->get_body(), true ) );
		if ( ! $msg ) {
			return new \WP_Error( 'stubli_counts', 'Not a Stubli counts message.', array( 'status' => 400 ) );
		}
		$ok = self::keep( $msg );
		return is_wp_error( $ok ) ? $ok : array( 'ok' => true );
	}

	/**
	 * The hub's table name.
	 *
	 * @return string
	 */
	private static function table() {
		global $wpdb;
		return $wpdb->prefix . self::TABLE;
	}

	/**
	 * Make the hub's table once.
	 */
	private static function make_table() {
		if ( (int) get_option( 'stubli_counts_table' ) === 1 ) {
			return;
		}
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		dbDelta(
			'CREATE TABLE ' . self::table() . " (
				week char(8) NOT NULL,
				site char(32) NOT NULL,
				data text NOT NULL,
				PRIMARY KEY  (week,site)
			) " . $wpdb->get_charset_collate() . ';'
		);
		update_option( 'stubli_counts_table', 1, false );
	}

	/**
	 * This ISO week, as 2026-W51.
	 *
	 * @param int $time Time.
	 * @return string
	 */
	public static function week( $time = 0 ) {
		return gmdate( 'o-\WW', $time ? $time : time() );
	}

	/**
	 * Keep a cleaned message: one row per site and week (a second message the
	 * same week replaces the first). Rows older than a year go.
	 *
	 * @param array $msg Clean message.
	 * @return true|\WP_Error
	 */
	public static function keep( array $msg ) {
		global $wpdb;
		self::make_table();
		$site = $msg['id'];
		unset( $msg['id'] );
		// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- the hub's own small table.
		$ok = $wpdb->replace(
			self::table(),
			array(
				'week' => self::week(),
				'site' => $site,
				'data' => wp_json_encode( $msg ),
			),
			array( '%s', '%s', '%s' )
		);
		if ( ! get_transient( 'stubli_counts_tidy' ) ) {
			set_transient( 'stubli_counts_tidy', 1, DAY_IN_SECONDS );
			$wpdb->query( $wpdb->prepare( 'DELETE FROM %i WHERE week < %s', self::table(), self::week( time() - self::KEEP * WEEK_IN_SECONDS ) ) );
		}
		// phpcs:enable
		return false === $ok ? new \WP_Error( 'stubli_counts_db', 'Could not keep it.', array( 'status' => 500 ) ) : true;
	}

	/**
	 * Totals for the last full week (this week while it's the first one).
	 *
	 * @return array
	 */
	public static function totals() {
		global $wpdb;
		self::make_table();
		// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- the hub's own small table, cached below.
		$cached = get_transient( 'stubli_counts_totals' );
		if ( is_array( $cached ) ) {
			return $cached;
		}
		$week = self::week( time() - WEEK_IN_SECONDS );
		$rows = $wpdb->get_col( $wpdb->prepare( 'SELECT data FROM %i WHERE week = %s', self::table(), $week ) );
		if ( ! $rows ) {
			$week = self::week();
			$rows = $wpdb->get_col( $wpdb->prepare( 'SELECT data FROM %i WHERE week = %s', self::table(), $week ) );
		}
		$weeks = $wpdb->get_results( $wpdb->prepare( 'SELECT week, COUNT(*) AS sites FROM %i GROUP BY week ORDER BY week DESC LIMIT %d', self::table(), 12 ), ARRAY_A );
		// phpcs:enable
		$out = array(
			'week'    => $week,
			'sites'   => count( $rows ),
			'weeks'   => array_map( static fn( $w ) => array( 'week' => (string) $w['week'], 'sites' => (int) $w['sites'] ), (array) $weeks ),
			'stubli'  => array(),
			'wp'      => array(),
			'php'     => array(),
			'lang'    => array(),
			'host'    => array(),
			'posts'   => array(),
			'follows' => array(),
			'mode'    => array(),
			'setup'   => 0,
			'parts'   => array_fill_keys( self::PARTS, 0 ),
		);
		foreach ( $rows as $raw ) {
			$d = json_decode( (string) $raw, true );
			if ( ! is_array( $d ) ) {
				continue;
			}
			foreach ( array( 'stubli', 'wp', 'php', 'lang', 'host', 'posts', 'follows', 'mode' ) as $k ) {
				$v               = '' === (string) ( $d[ $k ] ?? '' ) ? 'unknown' : (string) $d[ $k ];
				$out[ $k ][ $v ] = ( $out[ $k ][ $v ] ?? 0 ) + 1;
			}
			$out['setup'] += empty( $d['setup'] ) ? 0 : 1;
			foreach ( self::PARTS as $p ) {
				$out['parts'][ $p ] += empty( $d['parts'][ $p ] ) ? 0 : 1;
			}
		}
		foreach ( array( 'stubli', 'wp', 'php', 'lang', 'host', 'posts', 'follows', 'mode' ) as $k ) {
			$out[ $k ] = self::fold( $out[ $k ] );
		}
		set_transient( 'stubli_counts_totals', $out, HOUR_IN_SECONDS );
		return $out;
	}

	/**
	 * Largest first; groups of fewer than FEW sites fold into "other".
	 *
	 * @param array $counts Value => sites.
	 * @return array
	 */
	public static function fold( array $counts ) {
		arsort( $counts );
		$out   = array();
		$other = 0;
		foreach ( $counts as $v => $n ) {
			if ( $n < self::FEW ) {
				$other += $n;
			} else {
				$out[ (string) $v ] = $n;
			}
		}
		if ( $other ) {
			$out['other'] = $other;
		}
		return $out;
	}

	/**
	 * [stubli_counts]: the totals as plain tables, for a page on stubli.app.
	 *
	 * @return string
	 */
	public static function shortcode() {
		$t     = self::totals();
		$table = static function ( $title, array $rows ) {
			if ( ! $rows ) {
				return '';
			}
			$h = '<h3>' . esc_html( $title ) . '</h3><table class="stubli-counts"><tbody>';
			foreach ( $rows as $k => $n ) {
				$h .= '<tr><th scope="row">' . esc_html( 'other' === $k ? __( 'Other', 'stubli' ) : $k ) . '</th><td>' . esc_html( number_format_i18n( $n ) ) . '</td></tr>';
			}
			return $h . '</tbody></table>';
		};
		$parts = array(
			'library'   => __( 'Library on', 'stubli' ),
			'journal'   => __( 'Journal used', 'stubli' ),
			'guestbook' => __( 'Guest book open to visitors', 'stubli' ),
			'news'      => __( 'News from Stubli on', 'stubli' ),
			'credit'    => __( 'Made with Stubli line on', 'stubli' ),
			'email'     => __( 'Daily summary by email', 'stubli' ),
		);
		$used  = array();
		foreach ( $parts as $k => $label ) {
			$used[ $label ] = (int) $t['parts'][ $k ];
		}
		$used[ __( 'Setup finished', 'stubli' ) ] = (int) $t['setup'];
		$weeks = array();
		foreach ( $t['weeks'] as $w ) {
			$weeks[ $w['week'] ] = $w['sites'];
		}
		/* translators: 1: number of sites, 2: week, like 2026-W51 */
		$lead = sprintf( _n( '%1$s Stubli shared its counts in %2$s.', '%1$s Stublis shared their counts in %2$s.', $t['sites'], 'stubli' ), number_format_i18n( $t['sites'] ), $t['week'] );
		return '<div class="stubli-counts-page"><p>' . esc_html( $lead ) . ' ' . esc_html__( 'Only sites whose owner turned on anonymous counts are here. Groups of fewer than 3 sites are shown as Other.', 'stubli' ) . '</p>' .
			$table( __( 'Sites each week', 'stubli' ), $weeks ) .
			$table( __( 'Stubli version', 'stubli' ), $t['stubli'] ) .
			$table( __( 'Parts in use', 'stubli' ), $used ) .
			$table( __( 'Posts in the last 7 days', 'stubli' ), $t['posts'] ) .
			$table( __( 'People followed', 'stubli' ), $t['follows'] ) .
			$table( __( 'Reading mode', 'stubli' ), $t['mode'] ) .
			$table( __( 'WordPress version', 'stubli' ), $t['wp'] ) .
			$table( __( 'PHP version', 'stubli' ), $t['php'] ) .
			$table( __( 'Language', 'stubli' ), $t['lang'] ) .
			$table( __( 'Host', 'stubli' ), $t['host'] ) .
			'</div>';
	}
}
