<?php
/**
 * Front-end setup shared by the Stubli theme and the Stubli plugin's
 * built-in look: assets, reading mode, the extra pages, titles, privacy.
 * The same file ships in both; stubli_look_dir()/stubli_look_uri() say
 * where the assets live.
 *
 * @package Stubli
 */

defined( 'ABSPATH' ) || exit;

/**
 * Supports and image sizes.
 */
add_action(
	'after_setup_theme',
	static function () {
		add_theme_support( 'post-thumbnails' );
		add_theme_support( 'title-tag' );
		add_theme_support( 'html5', array( 'gallery', 'caption', 'style', 'script' ) );
		add_theme_support( 'post-formats', array( 'image', 'gallery', 'status' ) );
		add_image_size( 'stubli-tile', 640, 800, true );   // 4:5 grid tiles.
		add_image_size( 'stubli-large', 1280, 1600, false );
	},
	20
);

/**
 * Styles, the small script, and fonts. No third-party requests.
 */
add_action(
	'wp_enqueue_scripts',
	static function () {
		$uri = stubli_look_uri();
		$dir = stubli_look_dir();
		wp_enqueue_style( 'stubli', $uri . '/assets/css/stubli.css', array(), (string) filemtime( $dir . '/assets/css/stubli.css' ) );
		wp_add_inline_style( 'stubli', wp_strip_all_tags( stubli_font_faces() ) );
		wp_enqueue_script( 'stubli', $uri . '/assets/js/stubli.js', array(), (string) filemtime( $dir . '/assets/js/stubli.js' ), array( 'strategy' => 'defer', 'in_footer' => true ) );
		wp_localize_script(
			'stubli',
			'stubliText',
			array(
				/* translators: 1: current photo, 2: number of photos */
				'of'          => __( '%1$d of %2$d', 'stubli' ),
				'close'       => __( 'Close', 'stubli' ),
				'prevPhoto'   => __( 'Previous photo', 'stubli' ),
				'nextPhoto'   => __( 'Next photo', 'stubli' ),
				/* translators: 1: current photo, 2: number of photos */
				'photoOf'     => __( 'Photo %1$d of %2$d', 'stubli' ),
				'badAddress'  => __( 'That doesn\'t look like a website address. Try something like yourname.com.', 'stubli' ),
				/* translators: %s: name */
				'invitedBy'   => __( '%s invited you', 'stubli' ),
				/* translators: %s: first name of the friend who shared the link */
				'friendBy'    => __( '%s thinks you\'d like Stubli', 'stubli' ),
				/* translators: 1: step number, 2: step name */
				'badInvite'   => __( 'That doesn\'t look like an invite link. It looks like theirname.com/invite/?t=… Ask your friend to send it again if you can\'t find it.', 'stubli' ),
				'gs1'         => __( 'A home', 'stubli' ),
				'gs2'         => __( 'Connect', 'stubli' ),
				'gs3'         => __( 'Your Stubli', 'stubli' ),
				/* translators: %1$s: step number, 1 to 3. */
				'stepOf'      => __( 'Step %1$s of 3', 'stubli' ),
				// The name the person's own WordPress shows on its Approve screen and under Application Passwords.
				'setupName'   => __( 'Stubli Setup', 'stubli' ),
				'cantInstall' => __( 'Your site didn\'t let this account add plugins. You need to be the site\'s administrator, and on WordPress.com plugins need a paid plan. You can still add Stubli by hand.', 'stubli' ),
				'keyRefused'  => __( 'Your site didn\'t accept Stubli Setup\'s key. Some hosts and security plugins block it. You can still add Stubli by hand.', 'stubli' ),
				'keyLeft'     => __( 'A key named Stubli Setup may still be on your site. You can delete it in WordPress under Users → Profile → Application Passwords.', 'stubli' ),
				'installFailed' => __( 'Stubli couldn\'t be added to your site this time. You can add it by hand instead.', 'stubli' ),
				/* translators: 1: step number, 2: step name. */
				'backTo'      => __( 'Back to step %1$s: %2$s', 'stubli' ),
			)
		);
		// Keep WordPress's global block styles from fighting the design.
		wp_dequeue_style( 'global-styles' );
		wp_dequeue_style( 'wp-block-library-theme' );
	},
	20
);

/**
 * Theme colours for the phone's browser bar.
 */
add_action(
	'wp_head',
	static function () {
		?>
<meta name="theme-color" content="#fbfaf8">
		<?php
	},
	1
);

/**
 * Set the reading mode before anything paints, so there's no flash: a tiny
 * script with no file, enqueued in the head.
 */
add_action(
	'wp_enqueue_scripts',
	static function () {
		$pref = get_option( 'stubli_mode', 'light' );
		$pref = 'paper' === $pref ? 'paper' : 'light'; // No dark mode since 0.2.117 (Celestine 8 Nov).
		// The owner's choice only (0.2.146, Celestine 18 Dec): a visitor's saved "Aa" choice on this device is ignored.
		wp_register_script( 'stubli-mode', false, array(), (string) filemtime( stubli_look_dir() . '/assets/js/stubli.js' ), false );
		wp_enqueue_script( 'stubli-mode' );
		wp_add_inline_script( 'stubli-mode', "(function(){document.documentElement.classList.add('st-js');document.addEventListener('error',function(e){var i=e.target;if(!i||i.tagName!=='IMG'||!i.hasAttribute('data-st-face'))return;var s=document.createElement('span');s.className='st-face-ini '+(i.className||'');s.setAttribute('aria-hidden','true');s.textContent=i.getAttribute('data-st-face');s.style.width=s.style.height=(i.getAttribute('width')||40)+'px';i.replaceWith(s);},true);try{var p=" . wp_json_encode( $pref ) . ";var m=p==='paper'?'paper':'light';document.documentElement.setAttribute('data-mode',m);document.documentElement.setAttribute('data-mode-pref',m);}catch(e){document.documentElement.setAttribute('data-mode','light');}})();" );
	},
	1
);

add_filter(
	'query_vars',
	static function ( $vars ) {
		$vars[] = 'stubli_links';
		$vars[] = 'stubli_library';
		$vars[] = 'stubli_remote';
		$vars[] = 'stubli_invite';
		return $vars;
	}
);

/**
 * /favourites/ (and the old /links/), /library/, /from-your-stubli/ and /invite/ without rewrite rules, so they
 * work straight after an update with nothing to flush.
 */
add_filter(
	'request',
	static function ( $vars ) {
		if ( is_admin() ) {
			return $vars;
		}
		$uri  = isset( $_SERVER['REQUEST_URI'] ) ? (string) wp_parse_url( wp_unslash( $_SERVER['REQUEST_URI'] ), PHP_URL_PATH ) : ''; // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized
		$base = (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH );
		if ( '' !== $base && 0 === strpos( $uri, $base ) ) {
			$uri = substr( $uri, strlen( $base ) );
		}
		$map = array(
			'links'            => 'stubli_links',
			'favourites'       => 'stubli_links',
			'library'          => 'stubli_library',
			'from-your-stubli' => 'stubli_remote',
			'invite'           => 'stubli_invite',
		);
		$key = trim( $uri, '/' );
		if ( isset( $map[ $key ] ) ) {
			return array( $map[ $key ] => '1' );
		}
		return $vars;
	}
);

add_action(
	'pre_get_posts',
	static function ( $query ) {
		if ( ! $query->is_main_query() || is_admin() ) {
			return;
		}
		if ( $query->get( 'stubli_links' ) || $query->get( 'stubli_library' ) || $query->get( 'stubli_remote' ) || $query->get( 'stubli_invite' ) ) {
			$query->set( 'posts_per_page', 1 );
			$query->is_home = false;
		}
	}
);

/**
 * These pages aren't 404s.
 */
add_action(
	'template_redirect',
	static function () {
		if ( get_query_var( 'stubli_links' ) || get_query_var( 'stubli_library' ) || get_query_var( 'stubli_remote' ) || get_query_var( 'stubli_invite' ) || get_query_var( 'stubli_journal' ) ) {
			global $wp_query;
			$wp_query->is_404 = false;
			status_header( 200 );
		}
	},
	0
);

/**
 * Signed in, your own pages are never kept by the browser, so what you just
 * changed in the app (a cover, the order of your tabs) shows at once.
 */
add_action(
	'template_redirect',
	static function () {
		if ( is_user_logged_in() && ! headers_sent() ) {
			nocache_headers();
		}
	}
);

/**
 * Titles for the custom pages.
 */
add_filter(
	'document_title_parts',
	static function ( $parts ) {
		if ( 'all' === get_query_var( 'stubli_journal' ) ) {
			$parts['title'] = __( 'All entries', 'stubli' );
		} elseif ( get_query_var( 'stubli_journal' ) ) {
			$parts['title'] = __( 'Journal', 'stubli' );
		} elseif ( get_query_var( 'stubli_links' ) ) {
			$parts['title'] = __( 'Favourites', 'stubli' );
		} elseif ( get_query_var( 'stubli_library' ) ) {
			$parts['title'] = __( 'Library', 'stubli' );
		} elseif ( get_query_var( 'stubli_remote' ) ) {
			$parts['title'] = __( 'From your own Stubli', 'stubli' );
		} elseif ( get_query_var( 'stubli_invite' ) ) {
			$parts['title'] = __( 'You\'re invited', 'stubli' );
		} elseif ( is_front_page() && class_exists( '\\Stubli\\Feedback' ) && \Stubli\Feedback::is_hub() ) {
			// stubli.app is found by people searching for Stubli, not for its owner's name.
			$parts['title'] = 'Stubli';
		}
		// Every other stubli.app page ends in "– Stubli", not its owner's name.
		if ( ! is_front_page() && class_exists( '\\Stubli\\Feedback' ) && \Stubli\Feedback::is_hub() ) {
			$parts['site'] = 'Stubli';
		}
		return $parts;
	}
);

/**
 * No calls to outside servers when someone visits: keep emoji as text (no
 * wordpress.org emoji script) and never ask Gravatar for avatars.
 */
remove_action( 'wp_head', 'print_emoji_detection_script', 7 );
remove_action( 'wp_print_styles', 'print_emoji_styles' );
remove_action( 'admin_print_scripts', 'print_emoji_detection_script' );
remove_action( 'admin_print_styles', 'print_emoji_styles' );
remove_filter( 'the_content_feed', 'wp_staticize_emoji' );
remove_filter( 'comment_text_rss', 'wp_staticize_emoji' );
add_filter( 'emoji_svg_url', '__return_false' );

add_filter(
	'get_avatar_url',
	static function ( $url ) {
		if ( false === strpos( (string) $url, 'gravatar.com' ) ) {
			return $url;
		}
		return 'data:image/svg+xml,' . rawurlencode( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#e6e1d8"/><circle cx="20" cy="16" r="7" fill="#c9c1b4"/><path d="M6 38c2-8 8-12 14-12s12 4 14 12z" fill="#c9c1b4"/></svg>' );
	}
);

/*
 * Visitor view (0.2.137): remember the switch for this browser session, and show only what
 * visitors see (no friends-only or only-me posts, which are private posts).
 */
add_action(
	'template_redirect',
	static function () {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- display only.
		if ( ! isset( $_GET['stubli_visitor'] ) || ! current_user_can( 'manage_options' ) || headers_sent() ) {
			return;
		}
		$on = '1' === $_GET['stubli_visitor']; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		setcookie( 'stubli_visitor', $on ? '1' : '', $on ? 0 : time() - 3600, COOKIEPATH ? COOKIEPATH : '/', COOKIE_DOMAIN, is_ssl(), true );
		nocache_headers();
	}
);
add_action(
	'pre_get_posts',
	static function ( $q ) {
		if ( is_admin() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) || ! function_exists( 'stubli_visitor_view' ) || ! stubli_visitor_view() ) {
			return;
		}
		if ( ! $q->get( 'post_status' ) || 'any' === $q->get( 'post_status' ) ) {
			$q->set( 'post_status', 'publish' );
		}
	}
);

/**
 * Is something else already writing link-preview tags on this site: Jetpack (always, on WordPress.com) or an SEO plugin?
 *
 * @return bool
 */
function stubli_previews_taken() {
	if ( has_action( 'wp_head', 'jetpack_og_tags' ) || has_action( 'wp_head', 'opengraph_meta_tags' ) ) {
		return true;
	}
	foreach ( array( 'WPSEO_VERSION', 'RANK_MATH_VERSION', 'AIOSEO_VERSION', 'SEOPRESS_VERSION', 'THE_SEO_FRAMEWORK_VERSION', 'SLIM_SEO_VER', 'SMARTCRAWL_VERSION', 'SQ_VERSION' ) as $c ) {
		if ( defined( $c ) ) {
			return true;
		}
	}
	return false;
}

/**
 * What a link to this page shows when it's sent to someone (0.2.163): only what the page itself shows a stranger. A post
 * behind a content note or a password gives its name, never its photo or words; a friends-only post gives nothing.
 *
 * @return array { title, text, type, url, image: [ url, width, height, alt ] or null }, or empty.
 */
function stubli_preview() {
	$p    = stubli_profile();
	$name = (string) $p['name'];
	$out  = array(
		'title' => $name,
		'text'  => (string) $p['bio'],
		'type'  => 'website',
		'url'   => home_url( '/' ),
		'image' => null,
	);
	if ( is_singular( 'post' ) ) {
		$post = get_queried_object();
		if ( ! $post instanceof WP_Post || 'publish' !== $post->post_status ) {
			return array();
		}
		$out['type'] = 'article';
		$out['url']  = (string) get_permalink( $post );
		/* translators: %s: the site owner's name. */
		$out['title'] = sprintf( __( 'A post by %s', 'stubli' ), $name );
		$out['text']  = '';
		if ( '' !== $post->post_password || '' !== (string) get_post_meta( $post->ID, '_stubli_content_note', true ) ) {
			return $out;
		}
		$title = trim( html_entity_decode( wp_strip_all_tags( get_the_title( $post ) ), ENT_QUOTES, 'UTF-8' ) );
		if ( '' !== $title ) {
			$out['title'] = $title;
		}
		$out['text'] = wp_trim_words( html_entity_decode( wp_strip_all_tags( strip_shortcodes( excerpt_remove_blocks( $post->post_content ) ) ), ENT_QUOTES, 'UTF-8' ), 30, '…' );
		$ids         = stubli_photo_ids( $post->ID );
		if ( ! $ids && has_post_format( 'status', $post ) ) {
			$ids = stubli_tile_ids( $post->ID );
		}
		$img = $ids ? wp_get_attachment_image_src( $ids[0], 'large' ) : false;
		if ( $img ) {
			$out['image'] = array( $img[0], (int) $img[1], (int) $img[2], trim( (string) get_post_meta( $ids[0], '_wp_attachment_image_alt', true ) ) );
		}
		return $out;
	}
	if ( is_singular() ) {
		$post = get_queried_object();
		if ( ! $post instanceof WP_Post || 'publish' !== $post->post_status || '' !== $post->post_password ) {
			return array();
		}
		if ( ! is_front_page() ) {
			$out['title'] = trim( html_entity_decode( wp_strip_all_tags( get_the_title( $post ) ), ENT_QUOTES, 'UTF-8' ) ) . ' · ' . $name;
			$out['url']   = (string) get_permalink( $post );
		}
	} elseif ( ! is_front_page() && ! is_home() ) {
		return array();
	}
	$icon = (int) get_option( 'site_icon' );
	$img  = $icon ? wp_get_attachment_image_src( $icon, 'full' ) : false;
	if ( $img ) {
		$out['image'] = array( $img[0], (int) $img[1], (int) $img[2], $name );
		return $out;
	}
	// No photo of the owner's own: the newest photo on the page that has no content note.
	foreach ( stubli_latest_photos( 6 ) as $post ) {
		$ids = '' === (string) get_post_meta( $post->ID, '_stubli_content_note', true ) ? stubli_tile_ids( $post->ID ) : array();
		$img = $ids ? wp_get_attachment_image_src( $ids[0], 'large' ) : false;
		if ( $img ) {
			$out['image'] = array( $img[0], (int) $img[1], (int) $img[2], trim( (string) get_post_meta( $ids[0], '_wp_attachment_image_alt', true ) ) );
			break;
		}
	}
	return $out;
}

/**
 * Link previews on hosts where nothing else writes them (0.2.163).
 */
add_action(
	'wp_head',
	static function () {
		/**
		 * Whether Stubli writes link-preview tags.
		 *
		 * @param bool $on On unless Jetpack or an SEO plugin already does.
		 */
		if ( ! apply_filters( 'stubli_link_previews', ! stubli_previews_taken() ) ) {
			return;
		}
		$v = stubli_preview();
		if ( ! $v ) {
			return;
		}
		$tags = array(
			'og:type'        => $v['type'],
			'og:site_name'   => (string) stubli_profile()['name'],
			'og:title'       => $v['title'],
			'og:description' => $v['text'],
			'og:url'         => $v['url'],
		);
		if ( $v['image'] ) {
			$tags['og:image']        = $v['image'][0];
			$tags['og:image:width']  = $v['image'][1];
			$tags['og:image:height'] = $v['image'][2];
			$tags['og:image:alt']    = $v['image'][3];
		}
		foreach ( $tags as $k => $val ) {
			if ( '' !== (string) $val && 0 !== $val ) {
				echo '<meta property="' . esc_attr( $k ) . '" content="' . ( in_array( $k, array( 'og:url', 'og:image' ), true ) ? esc_url( $val ) : esc_attr( $val ) ) . '">' . "\n";
			}
		}
		echo '<meta name="twitter:card" content="' . ( 'article' === $v['type'] && $v['image'] ? 'summary_large_image' : 'summary' ) . '">' . "\n";
	},
	5
);
