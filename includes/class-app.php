<?php
/**
 * The Stubli app at /app: the owner's private side (Q6 C, Q8 B).
 * v0.4 ships the shell and the composer (photos and journal); the feed,
 * Discover and What's new follow.
 *
 * @package Stubli
 */

namespace Stubli;

defined( 'ABSPATH' ) || exit;

/**
 * Serves /app and /app/manifest.webmanifest without rewrite rules, so it
 * works right after the plugin is updated.
 */
class App {

	/**
	 * Register hooks.
	 */
	public static function init() {
		add_action( 'parse_request', array( self::class, 'route' ), 0 );
		add_action( 'admin_bar_menu', array( self::class, 'admin_bar' ), 70 );
		// No WordPress toolbar over a Stubli page: the app is the owner's way in.
		add_filter( 'show_admin_bar', array( self::class, 'hide_toolbar' ), 99 );
		// Signing out tells the app on this phone to forget what it kept for opening fast (0.61.2).
		add_action( 'clear_auth_cookie', array( self::class, 'signed_out' ) );
	}

	/**
	 * Mark the browser as signed out: the app, opened offline from its kept copy, sees this and forgets its kept
	 * feed and page. A plain flag with no data in it; the app's page clears it once someone is signed in again.
	 */
	public static function signed_out() {
		if ( ! headers_sent() ) {
			setcookie( 'stubli_out', '1', 0, COOKIEPATH ? COOKIEPATH : '/', COOKIE_DOMAIN, is_ssl(), false ); // phpcs:ignore WordPressVIPMinimum.Functions.RestrictedFunctions.cookies_setcookie
		}
	}

	/**
	 * Hide the toolbar on the front end of Stubli sites (theme or built-in look).
	 *
	 * @param bool $show Show it.
	 * @return bool
	 */
	public static function hide_toolbar( $show ) {
		if ( is_admin() ) {
			return $show;
		}
		if ( 'stubli' === get_option( 'stylesheet' ) || Look::active() ) {
			return false;
		}
		return $show;
	}

	/**
	 * The request path relative to the site, e.g. "app" or "app/manifest.webmanifest".
	 *
	 * @return string
	 */
	private static function path() {
		$uri  = isset( $_SERVER['REQUEST_URI'] ) ? (string) wp_parse_url( wp_unslash( $_SERVER['REQUEST_URI'] ), PHP_URL_PATH ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
		$base = (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH );
		if ( '' !== $base && 0 === strpos( $uri, $base ) ) {
			$uri = substr( $uri, strlen( $base ) );
		}
		return trim( $uri, '/' );
	}

	/**
	 * Is this request for the app?
	 *
	 * @return bool
	 */
	public static function is_app_request() {
		$p = self::path();
		return 'app' === $p || 0 === strpos( $p, 'app/' );
	}

	/**
	 * Route /app requests.
	 */
	public static function route() {
		$path = self::path();
		if ( 'app/manifest.webmanifest' === $path ) {
			self::manifest();
		}
		// No ".js" in the address: some hosts (WordPress.com) answer those
		// themselves and never pass them to WordPress.
		if ( 'app/notifications' === $path || 'app/sw.js' === $path ) {
			Digest::service_worker();
		}
		if ( 'app' !== $path && 0 !== strpos( $path, 'app/' ) ) {
			return;
		}
		nocache_headers();
		if ( ! is_user_logged_in() ) {
			$back = home_url( '/' . $path . '/' );
			if ( ! empty( $_SERVER['QUERY_STRING'] ) ) {
				$back .= '?' . wp_unslash( $_SERVER['QUERY_STRING'] ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- passed through esc_url_raw by wp_login_url.
			}
			wp_safe_redirect( wp_login_url( esc_url_raw( $back ) ) );
			exit;
		}
		if ( ! Rest::is_owner() ) {
			wp_die( esc_html__( 'The Stubli app is for the owner of this site.', 'stubli' ), esc_html__( 'Stubli', 'stubli' ), array( 'response' => 403 ) );
		}
		// A plain letter (not a reply to a card) opens the conversation in the app, ready to type (0.54.0).
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- display only.
		if ( isset( $_GET['act'], $_GET['do'], $_GET['url'] ) && 'note' === $_GET['do'] && ! isset( $_GET['done'] ) && ! isset( $_GET['error'] ) && ( ! isset( $_GET['p'] ) || '' === $_GET['p'] || (int) $_GET['p'] < 0 ) ) {
			$to = Follows::origin( esc_url_raw( wp_unslash( $_GET['url'] ) ) );
			if ( $to && preg_match( '#^https?://#', $to ) && Follows::origin( home_url() ) !== $to ) {
				wp_safe_redirect( home_url( '/app/' ) . '#letters/' . rawurlencode( $to ) );
				exit;
			}
		}
		// phpcs:enable
		if ( isset( $_COOKIE['stubli_out'] ) && ! headers_sent() ) {
			setcookie( 'stubli_out', '', time() - 3600, COOKIEPATH ? COOKIEPATH : '/', COOKIE_DOMAIN, is_ssl(), false ); // phpcs:ignore WordPressVIPMinimum.Functions.RestrictedFunctions.cookies_setcookie
		}
		self::render( isset( $_GET['act'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- display only.
		exit;
	}

	/**
	 * "Stubli app" link in the toolbar.
	 *
	 * @param \WP_Admin_Bar $bar Toolbar.
	 */
	public static function admin_bar( $bar ) {
		if ( Rest::is_owner() ) {
			$bar->add_node(
				array(
					'id'    => 'stubli-app',
					'title' => __( 'Stubli app', 'stubli' ),
					'href'  => home_url( '/app/' ),
				)
			);
		}
	}

	/**
	 * The web app manifest, for Add to Home Screen.
	 */
	private static function manifest() {
		$icons = STUBLI_PLUGIN_URL . 'assets/app/';
		header( 'Content-Type: application/manifest+json; charset=utf-8' );
		echo wp_json_encode(
			array(
				'name'             => 'Stubli',
				'short_name'       => 'Stubli',
				'start_url'        => home_url( '/app/' ),
				'scope'            => home_url( '/app/' ),
				'display'          => 'standalone',
				'background_color' => '#fbfaf8',
				'theme_color'      => '#fbfaf8',
				'icons'            => array(
					array(
						'src'     => $icons . 'icon-192.png',
						'sizes'   => '192x192',
						'type'    => 'image/png',
						'purpose' => 'any maskable',
					),
					array(
						'src'     => $icons . 'icon-512.png',
						'sizes'   => '512x512',
						'type'    => 'image/png',
						'purpose' => 'any maskable',
					),
				),
			)
		);
		exit;
	}

	/**
	 * Data the app starts with.
	 *
	 * @return array
	 */
	private static function boot() {
		$user        = wp_get_current_user();
		$collections = array();
		$default     = (int) get_option( 'default_category' );
		foreach ( get_categories( array( 'hide_empty' => false, 'orderby' => 'count', 'order' => 'DESC' ) ) as $term ) {
			// WordPress's untouched "Uncategorized" is no collection: posts there
			// show in All on the page (0.44.0). Renamed, it's a collection like any other.
			if ( $default === (int) $term->term_id && Posts::is_unsorted( $term ) ) {
				continue;
			}
			$collections[] = html_entity_decode( $term->name, ENT_QUOTES, 'UTF-8' );
		}
		return array(
			'rest'        => esc_url_raw( rest_url( REST_NS . '/' ) ),
			'nonce'       => wp_create_nonce( 'wp_rest' ),
			'version'     => VERSION,
			'demo'        => Demo::on() ? Demo::words() : null,
			'ajax'        => admin_url( 'admin-ajax.php' ),
			'home'        => home_url( '/' ),
			'journal'     => home_url( '/journal/' ),
			'name'        => self::first_name( $user ),
			'ownerFirst'  => Notes::owner_first(),
			'settings'    => admin_url( 'options-general.php?page=stubli' ),
			'dashboard'   => admin_url(),
			'collections' => array_values( array_unique( $collections ) ),
			'noneOk'      => Posts::is_unsorted( get_term( $default, 'category' ) ),
			'collOrder'   => array_column( Arrange::collections(), 'name' ),
			'library'     => Library::is_on(),
			'jTopics'     => Journal::topics(),
			'scanner'     => STUBLI_PLUGIN_URL . 'assets/app/isbn-scan.min.js?ver=' . VERSION,
			'maxPhotos'   => Posts::max_photos(),
			'maxFiles'    => Posts::max_files(),
			'maxCaption'  => Posts::MAX_CAPTION_LENGTH,
			'maxNote'     => Posts::MAX_NOTE_LENGTH,
			'friends'     => count( (array) get_option( 'stubli_friends', array() ) ),
			'requests'    => Notes::waiting(),
			'unread'      => Notes::unread(),
			'maxJournal'  => 5000,
			'today'       => wp_date( 'l, j F' ),
			'waiting'     => self::waiting(),
			'setupDone'   => (bool) get_option( 'stubli_setup_done' ),
			'firstDay'    => self::first_day(),
			'supportNote' => self::support_note(),
			// Still behind WordPress.com's Coming soon page (0.88.0), and where its Launch site button is.
			'notLaunched' => Launch::check(),
			'launchUrl'   => admin_url( 'options-reading.php' ),
			// Anonymous counts (0.79.0): a Stubli set up before 0.79.0 is asked once on Home.
			'countsAsk'   => get_option( 'stubli_setup_done' ) && ! Counts::asked(),
			// Closing the loop (0.73.0): friends who joined by your invite, and the once-only notifications question.
			'joined'      => Tell::joined(),
			'askPush'     => (bool) get_option( 'stubli_ask_push' ),
			'logo'        => Seasonal::logo(),
			'maxUpload'   => (int) wp_max_upload_size(),
			'videoTypes'  => Posts::video_types_allowed(),
			'noVideo'     => Posts::no_video_message(),
			'sw'          => home_url( '/app/notifications' ),
			'swScope'     => home_url( '/app/' ),
			// Where the app's sign-in button goes, back to the app after (0.61.2). Respects login address plugins.
			'login'       => wp_login_url( home_url( '/app/' ) ),
			// Names the feed kept on this phone, so one person's never shows for another (no user ID in it).
			'uid'         => substr( wp_hash( 'stubli-app|' . get_current_user_id() ), 0, 12 ),
			'maxPost'     => (int) wp_convert_hr_to_bytes( (string) ini_get( 'post_max_size' ) ),
			'mode'        => Setup::mode(),
			'hour'        => (int) wp_date( 'G' ),
		);
	}

	/**
	 * How many comments and guest book entries wait for an OK (not set aside).
	 *
	 * @return int
	 */
	public static function waiting() {
		$n = 0;
		foreach ( get_comments( array( 'status' => 'hold', 'number' => 100, 'fields' => 'ids' ) ) as $id ) {
			if ( ! get_comment_meta( $id, 'stubli_later', true ) ) {
				++$n;
			}
		}
		return $n;
	}

	/**
	 * A name to greet the owner with: their first name, or a display name
	 * that looks like a real name (not a username like "celestinetan").
	 *
	 * @param \WP_User $user User.
	 * @return string
	 */
	private static function first_name( $user ) {
		if ( '' !== trim( (string) $user->first_name ) ) {
			return trim( (string) $user->first_name );
		}
		$d = trim( (string) $user->display_name );
		if ( '' === $d || strtolower( $d ) === strtolower( (string) $user->user_login ) || strtolower( $d ) === strtolower( (string) $user->user_nicename ) ) {
			// Fall back to the name on your page ("Ana Keller" → "Ana").
			$d = trim( wp_specialchars_decode( (string) get_bloginfo( 'name' ), ENT_QUOTES ) );
			if ( '' === $d || preg_match( '/^(your|my|the)\b/i', $d ) || preg_match( '/^(stubli|wordpress|my blog|site title)$/i', $d ) ) {
				return '';
			}
			// "Mia's Stubli" → "Mia". A longer name is likely a club or shop
			// ("Pink Pony Social Club"), not a person: then no name at all.
			$d = trim( (string) preg_replace( "/['’]s\b.*$/u", '', $d ) );
			if ( '' === $d || count( preg_split( '/\s+/', $d ) ) > 2 ) {
				return '';
			}
		}
		if ( preg_match( '/\s/', $d ) ) {
			return (string) strtok( $d, ' ' );
		}
		return preg_match( '/^\p{Lu}/u', $d ) ? $d : '';
	}

	/**
	 * Font faces from the Stubli theme, when it's active.
	 *
	 * @return string
	 */
	private static function fonts() {
		return function_exists( 'stubli_font_faces' ) ? stubli_font_faces() : '';
	}

	/**
	 * The app page.
	 */
	private static function render( $act = false ) {
		$assets = STUBLI_PLUGIN_URL . 'assets/app/';
		// The app is its own page, outside the theme, but its files still go
		// through WordPress's script and style registry.
		wp_register_style( 'stubli-app', $assets . 'app.css', array(), VERSION );
		// The app is always Moss, the way Instagram is always its blue (Celestine 20 Dec 2026). The owner's colour
		// is for their public page (Setup::enqueue_accent()) and, since 0.86.0, the cards about them on their profile.
		wp_add_inline_style( 'stubli-app', wp_strip_all_tags( self::fonts() ) );
		wp_register_script( 'stubli-app', $assets . 'app.js', array( 'wp-i18n' ), VERSION, true );
		// The app's words in the site's language: from WordPress.org's language
		// packs, or from the plugin's own languages folder.
		wp_set_script_translations( 'stubli-app', 'stubli', STUBLI_PLUGIN_DIR . 'languages' );
		wp_add_inline_script( 'stubli-app', 'window.STUBLI = ' . wp_json_encode( self::boot(), JSON_HEX_TAG | JSON_HEX_AMP ) . ';', 'before' );
		status_header( 200 );
		header( 'Content-Type: text/html; charset=utf-8' );
		header( 'X-Robots-Tag: noindex, nofollow' );
		?>
<!doctype html>
<html lang="<?php echo esc_attr( get_bloginfo( 'language' ) ); ?>" data-mode="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="<?php echo esc_attr( 'paper' === Setup::mode() ? '#f5efe6' : '#fbfaf8' ); ?>">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Stubli">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<title><?php esc_html_e( 'Stubli', 'stubli' ); ?></title>
<link rel="manifest" href="<?php echo esc_url( home_url( '/app/manifest.webmanifest' ) ); ?>">
<link rel="apple-touch-icon" href="<?php echo esc_url( $assets . 'icon-180.png' ); ?>">
<?php
// Launch pictures for iPhone home-screen apps: the smiling ü on the app's own Light background (0.61.2).
foreach ( array( array( 375, 667, 2 ), array( 414, 896, 2 ), array( 375, 812, 3 ), array( 414, 896, 3 ), array( 390, 844, 3 ), array( 428, 926, 3 ), array( 393, 852, 3 ), array( 430, 932, 3 ), array( 402, 874, 3 ), array( 440, 956, 3 ) ) as $l ) {
	printf( '<link rel="apple-touch-startup-image" media="screen and (device-width: %1$dpx) and (device-height: %2$dpx) and (-webkit-device-pixel-ratio: %3$d) and (orientation: portrait)" href="%4$s">' . "\n", (int) $l[0], (int) $l[1], (int) $l[2], esc_url( $assets . 'launch-' . ( $l[0] * $l[2] ) . 'x' . ( $l[1] * $l[2] ) . '.png' ) );
}
?>
<link rel="icon" type="image/png" sizes="192x192" href="<?php echo esc_url( $assets . 'icon-192.png' ); ?>">
<?php // Light or Paper as the owner chose it in Colour and reading mode; a saved "Aa" choice from the page is ignored (0.62.1).
wp_print_inline_script_tag( "(function(){try{var p=" . wp_json_encode( Setup::mode() ) . ";var m=p==='paper'?'paper':'light';document.documentElement.setAttribute('data-mode',m);var t=document.querySelector('meta[name=\"theme-color\"]');if(t){t.setAttribute('content',m==='paper'?'#f5efe6':'#fbfaf8');}}catch(e){}})();" ); ?>
<?php wp_print_styles( array( 'stubli-app' ) ); ?>
</head>
<body>
<?php if ( $act ) : ?>
<div class="a-app"><header class="a-head"><a class="a-text-btn" href="<?php echo esc_url( home_url( '/app/' ) ); ?>"><?php esc_html_e( 'Close', 'stubli' ); ?></a><span></span><span></span></header><main id="main"><?php Act::body( true ); ?></main></div>
<?php else : ?>
<div id="app" class="a-app"><noscript><p class="a-pad"><?php esc_html_e( 'The Stubli app needs JavaScript.', 'stubli' ); ?></p></noscript></div>
<?php endif; ?>
<?php
if ( ! $act ) {
	wp_print_scripts( array( 'stubli-app' ) );
}
?>
</body>
</html>
		<?php
	}

	/**
	 * Has the owner posted any photos yet?
	 *
	 * @return bool
	 */
	public static function has_photos() {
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
						'terms'    => array( 'post-format-image', 'post-format-gallery' ),
					),
				),
			)
		);
		return (bool) $q->posts;
	}

	/**
	 * The once-only "Support Stubli" note on Home (0.72.0, Celestine 20 Dec): about four weeks after setup,
	 * shown until the owner taps Support Stubli or Not now, then never again. Not on stubli.app itself.
	 * Option stubli_support_note: when the four weeks started (a timestamp), or 'done'. A Stubli set up
	 * before 0.72.0 starts counting the first time its app opens.
	 *
	 * @return bool
	 */
	public static function support_note() {
		if ( ! get_option( 'stubli_setup_done' ) || ( class_exists( __NAMESPACE__ . '\\Feedback' ) && Feedback::is_hub() ) ) {
			return false;
		}
		$since = get_option( 'stubli_support_note', false );
		if ( 'done' === $since ) {
			return false;
		}
		if ( ! is_numeric( $since ) ) {
			update_option( 'stubli_support_note', time(), false );
			return false;
		}
		return time() - (int) $since >= self::SUPPORT_NOTE_AFTER;
	}

	/** How long after setup the support note appears: four weeks. */
	const SUPPORT_NOTE_AFTER = 28 * DAY_IN_SECONDS;

	/**
	 * The "Your first day" card: null when it's off, hidden or a month old.
	 *
	 * @return array|null
	 */
	public static function first_day() {
		$since = get_option( 'stubli_firstday', false );
		if ( ! is_numeric( $since ) || time() - (int) $since > 30 * DAY_IN_SECONDS ) {
			return null;
		}
		return array(
			'photo'   => self::has_photos(),
			'invited' => (bool) get_option( 'stubli_invited' ),
		);
	}
}
