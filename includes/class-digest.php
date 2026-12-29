<?php
/**
 * The daily summary (DESIGN §12): once a day, at the time the owner
 * picks, and only when something is new. Letters (unless turned off for a
 * phone) and Library requests are sent as they come (0.67.1, audit B5), and so are comments and
 * guest book entries from people you follow (0.73.0, class-tell.php). Sent to the installed app as a
 * phone notification (Web Push), with email as the fallback.
 *
 * Web Push is implemented here without outside libraries: VAPID (RFC 8292)
 * for the sender's identity and aes128gcm (RFC 8291) for the message, using
 * PHP's OpenSSL. Push services only ever see encrypted bytes.
 *
 * @package Stubli
 */

namespace Stubli;

defined( 'ABSPATH' ) || exit;

/**
 * Daily summary and phone notifications.
 */
class Digest {

	const SUBS   = 'stubli_push_subs';
	const VAPID  = 'stubli_vapid';
	const SENT   = 'stubli_digest_sent';
	const MAX_SUBS = 10;

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( Install::CRON_HOOK, array( self::class, 'maybe_send' ), 30 );
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
	}

	/* ── What's new since the last summary ── */

	/**
	 * Counts for the summary.
	 *
	 * @param int $since Unix time.
	 * Comments and guest book entries a phone was already told about (0.73.0) are counted apart, in
	 * told_comments and told_guestbook, so the phone's summary doesn't repeat them; the email still has them.
	 *
	 * @return array { waiting, comments, guestbook, told_comments, told_guestbook, posts, people[] }.
	 */
	public static function summary( $since ) {
		global $wpdb;
		$after     = gmdate( 'Y-m-d H:i:s', (int) $since );
		$guestbook = Guestbook::page_id();
		$owner_ids = get_users( array( 'role__in' => array( 'administrator', 'editor', 'author' ), 'fields' => 'ID' ) );
		$out       = array(
			'waiting'   => 0,
			'comments'  => 0,
			'guestbook' => 0,
			'told_comments'  => 0,
			'told_guestbook' => 0,
			'posts'     => 0,
			'people'    => array(),
		);
		$comments  = get_comments(
			array(
				'status'     => 'all',
				'number'     => 500,
				'date_query' => array( array( 'after' => $after, 'column' => 'comment_date_gmt' ) ),
			)
		);
		foreach ( $comments as $c ) {
			if ( in_array( (int) $c->user_id, array_map( 'intval', $owner_ids ), true ) || 'spam' === $c->comment_approved || 'trash' === $c->comment_approved ) {
				continue;
			}
			if ( '0' === (string) $c->comment_approved ) {
				if ( ! get_comment_meta( $c->comment_ID, 'stubli_later', true ) ) {
					++$out['waiting'];
				}
			} else {
				$told = get_comment_meta( $c->comment_ID, Tell::TOLD, true ) ? 'told_' : '';
				++$out[ $told . ( (int) $c->comment_post_ID === (int) $guestbook ? 'guestbook' : 'comments' ) ];
			}
		}
		$items = Install::items_table();
		$fols  = Install::follows_table();
		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.PreparedSQL.InterpolatedNotPrepared -- plugin tables.
		$rows = $wpdb->get_results( $wpdb->prepare( "SELECT f.name, f.site_url, COUNT(*) AS n FROM %i i JOIN %i f ON f.id = i.follow_id WHERE i.published > %s AND f.muted = 0 GROUP BY f.id ORDER BY MAX(i.published) DESC", $items, $fols, $after ) );
		foreach ( (array) $rows as $r ) {
			$out['posts'] += (int) $r->n;
			$out['people'][] = '' !== (string) $r->name ? (string) $r->name : (string) wp_parse_url( $r->site_url, PHP_URL_HOST );
		}
		return $out;
	}

	/**
	 * The summary in words. Empty when nothing is new.
	 *
	 * @param array $s Summary.
	 * @return array { title, body, url } or empty array.
	 */
	public static function message( array $s ) {
		$s    += array(
			'told_comments'  => 0,
			'told_guestbook' => 0,
		);
		$lines = array();
		if ( $s['waiting'] ) {
			/* translators: %d: number */
			$lines[] = sprintf( _n( '%d comment is waiting for your OK', '%d comments are waiting for your OK', $s['waiting'], 'stubli' ), $s['waiting'] );
		}
		if ( $s['comments'] ) {
			/* translators: %d: number */
			$lines[] = sprintf( _n( '%d new comment', '%d new comments', $s['comments'], 'stubli' ), $s['comments'] );
		}
		if ( $s['guestbook'] ) {
			/* translators: %d: number */
			$lines[] = sprintf( _n( '%d new guest book entry', '%d new guest book entries', $s['guestbook'], 'stubli' ), $s['guestbook'] );
		}
		if ( $s['posts'] ) {
			$people = array_slice( $s['people'], 0, 2 );
			$more   = count( $s['people'] ) - count( $people );
			$who    = 2 === count( $people ) ? sprintf( /* translators: 1, 2: names */ __( '%1$s and %2$s', 'stubli' ), $people[0], $people[1] ) : (string) ( $people[0] ?? '' );
			if ( $more > 0 ) {
				/* translators: 1: names, 2: number of other people */
				$who = sprintf( _n( '%1$s and %2$d other', '%1$s and %2$d others', $more, 'stubli' ), implode( ', ', $people ), $more );
			}
			/* translators: 1: number of posts, 2: names */
			$lines[] = sprintf( _n( '%1$d new post from %2$s', '%1$d new posts from %2$s', $s['posts'], 'stubli' ), $s['posts'], $who );
		}
		if ( ! $lines ) {
			return array();
		}
		return array(
			'title' => __( 'Your Stubli today', 'stubli' ),
			'body'  => implode( ' · ', $lines ),
			'url'   => home_url( $s['waiting'] || $s['comments'] || $s['guestbook'] ? '/app/#whatsnew' : '/app/#home' ),
		);
	}

	/**
	 * Called every 15 minutes: send today's summary once the chosen time has passed.
	 *
	 * @param bool $force Send now regardless of the time (tests).
	 * @return string What happened.
	 */
	public static function maybe_send( $force = false ) {
		$tz    = wp_timezone();
		$now   = new \DateTimeImmutable( 'now', $tz );
		$today = $now->format( 'Y-m-d' );
		$last  = (array) get_option( self::SENT, array() );
		if ( ! $force ) {
			$at = \DateTimeImmutable::createFromFormat( 'Y-m-d H:i', $today . ' ' . Settings::get()['digest_time'], $tz );
			if ( ! $at || $now < $at || ( $last['day'] ?? '' ) === $today ) {
				return 'not yet';
			}
		}
		$since = isset( $last['at'] ) ? (int) $last['at'] : time() - DAY_IN_SECONDS;
		$since = max( $since, time() - 2 * DAY_IN_SECONDS );
		update_option(
			self::SENT,
			array(
				'day' => $today,
				'at'  => time(),
			),
			false
		);
		$sum = self::summary( $since );
		// The email tells everything new; a phone already heard about comments from your people as they came (0.73.0).
		$all = self::message( self::with_told( $sum ) );
		if ( ! $all ) {
			return 'nothing new';
		}
		$msg    = self::message( $sum );
		$pushed = $msg ? self::push_all( $msg + self::daily_tag() ) : 0;
		$mailed = false;
		if ( Settings::get()['digest_email'] ) {
			$mailed = self::email( $all );
		}
		return sprintf( 'pushed %d, email %s', $pushed, $mailed ? 'yes' : 'no' );
	}

	/**
	 * The summary with the comments that phones were already told about counted back in (for email).
	 *
	 * @param array $s Summary.
	 * @return array
	 */
	public static function with_told( array $s ) {
		$s['comments']      += (int) ( $s['told_comments'] ?? 0 );
		$s['guestbook']     += (int) ( $s['told_guestbook'] ?? 0 );
		$s['told_comments']  = 0;
		$s['told_guestbook'] = 0;
		return $s;
	}

	/**
	 * Email fallback.
	 *
	 * @param array $msg Message.
	 * @return bool
	 */
	public static function email( array $msg ) {
		$to = (string) get_option( 'admin_email' );
		if ( ! is_email( $to ) ) {
			return false;
		}
		$body = $msg['body'] . "\n\n" . __( 'Open Stubli:', 'stubli' ) . ' ' . $msg['url'] . "\n\n" .
			__( 'You get at most one of these a day, and only when something is new. Turn it off in the app: Profile → Settings → Notifications.', 'stubli' );
		return wp_mail( $to, $msg['title'], str_replace( ' · ', "\n", $body ) );
	}

	/* ── Web Push ── */

	/**
	 * base64url without padding.
	 *
	 * @param string $s Bytes.
	 * @return string
	 */
	public static function b64u( $s ) {
		return rtrim( strtr( base64_encode( $s ), '+/', '-_' ), '=' ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode
	}

	/**
	 * Decode base64url.
	 *
	 * @param string $s Text.
	 * @return string Bytes.
	 */
	public static function unb64u( $s ) {
		$s = strtr( (string) $s, '-_', '+/' );
		return (string) base64_decode( $s . str_repeat( '=', ( 4 - strlen( $s ) % 4 ) % 4 ), true ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_decode
	}

	/**
	 * The site's VAPID key pair, made on first use.
	 *
	 * @return array|null { private (PEM), public (raw 65 bytes, base64url) }.
	 */
	public static function vapid() {
		$v = get_option( self::VAPID );
		if ( is_array( $v ) && ! empty( $v['private'] ) && ! empty( $v['public'] ) ) {
			return $v;
		}
		if ( ! function_exists( 'openssl_pkey_new' ) ) {
			return null;
		}
		$key = openssl_pkey_new(
			array(
				'curve_name'       => 'prime256v1',
				'private_key_type' => OPENSSL_KEYTYPE_EC,
			)
		);
		if ( ! $key || ! openssl_pkey_export( $key, $pem ) ) {
			return null;
		}
		$v = array(
			'private' => $pem,
			'public'  => self::b64u( self::raw_public( $key ) ),
		);
		update_option( self::VAPID, $v, false );
		return $v;
	}

	/**
	 * Uncompressed P-256 public point (0x04 || X || Y).
	 *
	 * @param \OpenSSLAsymmetricKey|resource $key Key.
	 * @return string 65 bytes.
	 */
	private static function raw_public( $key ) {
		$d = openssl_pkey_get_details( $key );
		return "\x04" . str_pad( $d['ec']['x'], 32, "\0", STR_PAD_LEFT ) . str_pad( $d['ec']['y'], 32, "\0", STR_PAD_LEFT );
	}

	/**
	 * A raw P-256 public point as a PEM key.
	 *
	 * @param string $raw 65 bytes.
	 * @return string PEM.
	 */
	private static function pem_public( $raw ) {
		$der = hex2bin( '3059301306072a8648ce3d020106082a8648ce3d030107034200' ) . $raw;
		return "-----BEGIN PUBLIC KEY-----\n" . chunk_split( base64_encode( $der ), 64, "\n" ) . "-----END PUBLIC KEY-----\n"; // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode
	}

	/**
	 * A DER ECDSA signature as the 64-byte r||s that JWT ES256 needs.
	 *
	 * @param string $der Signature.
	 * @return string
	 */
	private static function der_to_raw( $der ) {
		$p    = 2;
		$out  = '';
		for ( $i = 0; $i < 2; $i++ ) {
			$len  = ord( $der[ $p + 1 ] );
			$int  = substr( $der, $p + 2, $len );
			$out .= str_pad( ltrim( $int, "\0" ), 32, "\0", STR_PAD_LEFT );
			$p   += 2 + $len;
		}
		return $out;
	}

	/**
	 * VAPID Authorization header for a push endpoint.
	 *
	 * @param string $endpoint Push endpoint URL.
	 * @return string|null
	 */
	public static function vapid_header( $endpoint ) {
		$v = self::vapid();
		if ( ! $v ) {
			return null;
		}
		$parts = wp_parse_url( $endpoint );
		if ( empty( $parts['scheme'] ) || empty( $parts['host'] ) ) {
			return null; // Not an address a push service could have (0.85.0).
		}
		$aud   = $parts['scheme'] . '://' . $parts['host'] . ( isset( $parts['port'] ) ? ':' . $parts['port'] : '' );
		$email = (string) get_option( 'admin_email' );
		$jwt   = self::b64u( '{"typ":"JWT","alg":"ES256"}' ) . '.' . self::b64u(
			wp_json_encode(
				array(
					'aud' => $aud,
					'exp' => time() + 12 * HOUR_IN_SECONDS,
					'sub' => is_email( $email ) ? 'mailto:' . $email : home_url( '/' ),
				)
			)
		);
		if ( ! openssl_sign( $jwt, $sig, $v['private'], OPENSSL_ALGO_SHA256 ) ) {
			return null;
		}
		return 'vapid t=' . $jwt . '.' . self::b64u( self::der_to_raw( $sig ) ) . ', k=' . $v['public'];
	}

	/**
	 * Encrypt a message for one subscription (RFC 8291, aes128gcm).
	 *
	 * @param string $payload Plain text.
	 * @param string $p256dh  Subscriber public key, base64url.
	 * @param string $auth    Subscriber auth secret, base64url.
	 * @return string|null Body bytes.
	 */
	public static function encrypt( $payload, $p256dh, $auth ) {
		$ua_public = self::unb64u( $p256dh );
		$secret    = self::unb64u( $auth );
		if ( 65 !== strlen( $ua_public ) || "\x04" !== $ua_public[0] || 16 !== strlen( $secret ) ) {
			return null;
		}
		$eph = openssl_pkey_new(
			array(
				'curve_name'       => 'prime256v1',
				'private_key_type' => OPENSSL_KEYTYPE_EC,
			)
		);
		$peer = openssl_pkey_get_public( self::pem_public( $ua_public ) );
		if ( ! $eph || ! $peer ) {
			return null;
		}
		$shared = openssl_pkey_derive( $peer, $eph, 32 );
		if ( false === $shared ) {
			return null;
		}
		$as_public = self::raw_public( $eph );
		$ikm       = hash_hkdf( 'sha256', $shared, 32, "WebPush: info\0" . $ua_public . $as_public, $secret );
		$salt      = random_bytes( 16 );
		$cek       = hash_hkdf( 'sha256', $ikm, 16, "Content-Encoding: aes128gcm\0", $salt );
		$nonce     = hash_hkdf( 'sha256', $ikm, 12, "Content-Encoding: nonce\0", $salt );
		$tag       = '';
		$cipher    = openssl_encrypt( $payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag );
		if ( false === $cipher ) {
			return null;
		}
		return $salt . pack( 'N', 4096 ) . chr( 65 ) . $as_public . $cipher . $tag;
	}

	/**
	 * Send one message to one subscription.
	 *
	 * @param array $sub Subscription { endpoint, p256dh, auth }.
	 * @param array $msg Message.
	 * @return int HTTP status (0 on failure to send).
	 */
	public static function push( array $sub, array $msg ) {
		// Each kind of notification has its own name on the phone, so one never silently replaces another (0.67.1, audit B1).
		// Only the daily summary and News keep a push-service topic: a newer one of those may replace an older one still
		// waiting, but every letter and Library request gets through.
		$topic = isset( $msg['topic'] ) ? preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $msg['topic'] ) : '';
		unset( $msg['topic'], $msg['kind'] );
		$msg += array(
			'icon' => STUBLI_PLUGIN_URL . 'assets/app/icon-192.png',
			'tag'  => self::TAG_DAILY,
		);
		$body = self::encrypt( wp_json_encode( $msg ), $sub['p256dh'], $sub['auth'] );
		$auth = self::vapid_header( $sub['endpoint'] );
		if ( null === $body || null === $auth ) {
			return 0;
		}
		$headers = array(
			'Authorization'    => $auth,
			'Content-Encoding' => 'aes128gcm',
			'Content-Type'     => 'application/octet-stream',
			'TTL'              => (string) ( 12 * HOUR_IN_SECONDS ),
			'Urgency'          => 'normal',
		);
		if ( '' !== $topic ) {
			$headers['Topic'] = substr( $topic, 0, 32 );
		}
		$res = wp_safe_remote_post(
			$sub['endpoint'],
			array(
				'timeout' => 15,
				'headers' => $headers,
				'body'    => $body,
			)
		);
		return is_wp_error( $res ) ? 0 : (int) wp_remote_retrieve_response_code( $res );
	}

	const TAG_DAILY = 'stubli-daily';

	/**
	 * The daily summary's name on the phone and its push-service topic: a newer summary replaces an older one.
	 *
	 * @return array
	 */
	public static function daily_tag() {
		return array(
			'tag'   => self::TAG_DAILY,
			'topic' => self::TAG_DAILY,
		);
	}

	/**
	 * A short name for one notification kind and one person or thing, the same each time (0.67.1).
	 *
	 * @param string $kind  letter | library.
	 * @param string $about An address or a title.
	 * @return string
	 */
	public static function tag_for( $kind, $about ) {
		return 'stubli-' . preg_replace( '/[^a-z]/', '', (string) $kind ) . '-' . substr( md5( strtolower( (string) $about ) ), 0, 12 );
	}

	/**
	 * Send to every subscribed device; forget the ones the push service says are gone.
	 *
	 * @param array $msg Message.
	 * @return int How many accepted it.
	 */
	public static function push_all( array $msg ) {
		$subs = (array) get_option( self::SUBS, array() );
		$ok   = 0;
		foreach ( $subs as $key => $sub ) {
			// "Letters on this phone" (0.67.1, audit B5): on unless turned off for that phone.
			if ( 'letter' === ( $msg['kind'] ?? '' ) && isset( $sub['letters'] ) && ! $sub['letters'] ) {
				continue;
			}
			// "Comments on this phone" (0.73.0): the same, for comments and guest book entries from your people.
			if ( 'comment' === ( $msg['kind'] ?? '' ) && isset( $sub['comments'] ) && ! $sub['comments'] ) {
				continue;
			}
			$code = self::push( $sub, $msg );
			if ( $code >= 200 && $code < 300 ) {
				++$ok;
			} elseif ( 404 === $code || 410 === $code ) {
				unset( $subs[ $key ] );
			}
		}
		update_option( self::SUBS, $subs, false );
		return $ok;
	}

	/**
	 * Is this a push service we should send to? https only, never this site's network.
	 *
	 * @param string $url Endpoint.
	 * @return bool
	 */
	private static function valid_endpoint( $url ) {
		return (bool) wp_http_validate_url( $url ) && 'https' === wp_parse_url( $url, PHP_URL_SCHEME ) || (bool) apply_filters( 'stubli_push_allow_endpoint', false, $url );
	}

	/* ── REST ── */

	/**
	 * Routes (owner only).
	 */
	public static function routes() {
		$owner = array( Rest::class, 'is_owner' );
		Rest::register(
			'/push',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => static function ( \WP_REST_Request $r ) {
						$v    = self::vapid();
						$subs = (array) get_option( self::SUBS, array() );
						$mine = $r['endpoint'] ? ( $subs[ md5( esc_url_raw( (string) $r['endpoint'] ) ) ] ?? null ) : null;
						return rest_ensure_response(
							array(
								'key'     => $v ? $v['public'] : '',
								// "Letters on this phone": on unless this phone turned it off (0.67.1).
								'letters' => ! $mine || ! isset( $mine['letters'] ) || (bool) $mine['letters'],
								'comments' => ! $mine || ! isset( $mine['comments'] ) || (bool) $mine['comments'],
								'devices' => count( (array) get_option( self::SUBS, array() ) ),
								'time'    => Settings::get()['digest_time'],
								'email'   => Settings::get()['digest_email'],
								'address' => (string) get_option( 'admin_email' ),
							)
						);
					},
					'permission_callback' => $owner,
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => static function ( \WP_REST_Request $r ) {
						$endpoint = esc_url_raw( (string) $r['endpoint'] );
						$keys     = (array) $r['keys'];
						if ( ! self::valid_endpoint( $endpoint ) || empty( $keys['p256dh'] ) || empty( $keys['auth'] ) ) {
							return new \WP_Error( 'stubli_push', __( 'This phone didn\'t give a usable address for notifications.', 'stubli' ), array( 'status' => 400 ) );
						}
						$subs = (array) get_option( self::SUBS, array() );
						$was  = $subs[ md5( $endpoint ) ] ?? array();
						$subs[ md5( $endpoint ) ] = array(
							'endpoint' => $endpoint,
							'p256dh'   => sanitize_text_field( (string) $keys['p256dh'] ),
							'auth'     => sanitize_text_field( (string) $keys['auth'] ),
							'device'   => mb_substr( sanitize_text_field( (string) $r['device'] ), 0, 60 ),
							'since'    => time(),
							'letters'  => ! isset( $was['letters'] ) || (bool) $was['letters'],
							'comments' => ! isset( $was['comments'] ) || (bool) $was['comments'],
						);
						update_option( self::SUBS, array_slice( $subs, -self::MAX_SUBS, null, true ), false );
						return rest_ensure_response( array( 'devices' => count( $subs ) ) );
					},
					'permission_callback' => $owner,
				),
				array(
					'methods'             => \WP_REST_Server::DELETABLE,
					'callback'            => static function ( \WP_REST_Request $r ) {
						$subs = (array) get_option( self::SUBS, array() );
						unset( $subs[ md5( esc_url_raw( (string) $r['endpoint'] ) ) ] );
						update_option( self::SUBS, $subs, false );
						return rest_ensure_response( array( 'devices' => count( $subs ) ) );
					},
					'permission_callback' => $owner,
				),
			)
		);
		// One switch per phone for each kind that comes as it arrives: letters (0.67.1) and comments (0.73.0).
		foreach ( array( 'letters', 'comments' ) as $what ) {
			Rest::register(
				'/push/' . $what,
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => static function ( \WP_REST_Request $r ) use ( $what ) {
						$subs = (array) get_option( self::SUBS, array() );
						$key  = md5( esc_url_raw( (string) $r['endpoint'] ) );
						if ( ! isset( $subs[ $key ] ) ) {
							return new \WP_Error( 'stubli_push', __( 'Notifications aren\'t on for this phone yet.', 'stubli' ), array( 'status' => 404 ) );
						}
						$subs[ $key ][ $what ] = rest_sanitize_boolean( $r['on'] );
						update_option( self::SUBS, $subs, false );
						return rest_ensure_response( array( $what => $subs[ $key ][ $what ] ) );
					},
					'permission_callback' => $owner,
				)
			);
		}
		Rest::register(
			'/push/test',
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => static function () {
					$msg = self::message( self::with_told( self::summary( time() - DAY_IN_SECONDS ) ) );
					if ( ! $msg ) {
						$msg = array(
							'title' => __( 'Your Stubli today', 'stubli' ),
							'body'  => __( 'This is how your daily summary will look. Nothing new right now.', 'stubli' ),
							'url'   => home_url( '/app/#whatsnew' ),
						);
					}
					return rest_ensure_response( array( 'sent' => self::push_all( $msg + self::daily_tag() ) ) );
				},
				'permission_callback' => $owner,
			)
		);
	}

	/**
	 * The service worker: shows the summary and opens the app when tapped.
	 */
	public static function service_worker() {
		header( 'Content-Type: application/javascript; charset=utf-8' );
		header( 'Service-Worker-Allowed: ' . wp_parse_url( home_url( '/app/' ), PHP_URL_PATH ) );
		header( 'Cache-Control: no-cache' );
		// The version in front makes each update a new worker, which drops the files kept for the version before (0.61.2).
		echo 'var STUBLI_SW = ' . wp_json_encode( array( 'v' => VERSION, 'assets' => STUBLI_PLUGIN_URL . 'assets/app/' ) ) . ";\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- JSON for a script.
		// A plain file (assets/app/sw.js), served from /app/ so it may look after the app.
		readfile( STUBLI_PLUGIN_DIR . 'assets/app/sw.js' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_readfile -- the plugin's own script file.
		exit;
	}
}
