<?php
/**
 * Background fetching of followed sites' feeds, and the reader feed.
 *
 * @package Stubli
 */

namespace Stubli;

defined( 'ABSPATH' ) || exit;

/**
 * Scheduled polling (design decision Q9): the server fetches followed feeds
 * every 15 minutes and stores new posts locally, so opening the app never
 * waits on other sites.
 */
class Sync {

	const MAX_ITEMS_PER_FETCH = 30;

	/** How the guid of WordPress's sample post ends (its ID is 1). */
	const SAMPLE_GUID_END = '/?p=1';

	/**
	 * How the sample post's words begin, in WordPress ("Welcome to WordPress.") and on hosts that change its ID or
	 * wording ("Welcome to WordPress!"), 0.74.2.
	 */
	const SAMPLE_START = 'Welcome to WordPress';
	const MAX_CAPTION_LENGTH  = 2200;

	/** At most this many followed sites are asked at the same moment (0.80.0). */
	const AT_ONCE = 6;

	/** A refresh stops asking new sites after this many seconds; the rest go first next time (0.80.0). */
	const BUDGET = 25;

	/** Seconds to wait for a site's feed; less for a site that didn't answer last time (0.80.0). */
	const TIMEOUT        = 10;
	const TIMEOUT_FAILED = 4;

	/** A site checked this recently is left for the next round: 10 minutes for the 15-minute job, 2 for the app. */
	const RECENT     = 600;
	const RECENT_APP = 120;

	/** Only one refresh at a time: this option holds when it started. */
	const LOCK = 'stubli_sync_running';

	/**
	 * Feeds fetched together before they're read, by address (see prefetched()).
	 *
	 * @var array
	 */
	private static $ready = array();

	/**
	 * Register hooks.
	 */
	public static function init() {
		// After the daily summary (30), letter resends (35), comment retries (36) and clean-ups (40), so a slow
		// friend's site never holds those up (0.80.0, code audit 20 Dec).
		add_action( Install::CRON_HOOK, array( self::class, 'poll_due' ), 50 );
	}

	/**
	 * The 15-minute job: check every followed site that wasn't checked in the last 10 minutes.
	 *
	 * @return int Number of new items stored.
	 */
	public static function poll_due() {
		return self::poll_all( self::RECENT );
	}

	/**
	 * Poll the followed sites, several at the same moment, the one waiting longest first (0.80.0, code audit 20 Dec:
	 * they were asked one after another, A to Z, with no overall limit). A site checked in the last $recent seconds is
	 * left out, a refresh stops starting new sites after BUDGET seconds, and only one refresh runs at a time.
	 *
	 * @param int $recent Leave out sites checked this many seconds ago or less; 0 checks every site.
	 * @return int Number of new items stored.
	 */
	public static function poll_all( $recent = self::RECENT_APP ) {
		if ( ! self::lock() ) {
			return 0;
		}
		$new = 0;
		try {
			$start   = microtime( true );
			$cutoff  = time() - max( 0, (int) $recent );
			$waiting = array_filter(
				Follows::all(),
				static function ( $follow ) use ( $cutoff ) {
					return empty( $follow['last_fetched'] ) || strtotime( $follow['last_fetched'] . ' UTC' ) <= $cutoff;
				}
			);
			// Never checked first, then whoever has waited longest.
			usort(
				$waiting,
				static function ( $a, $b ) {
					return strcmp( (string) $a['last_fetched'], (string) $b['last_fetched'] );
				}
			);
			foreach ( array_chunk( $waiting, self::AT_ONCE ) as $batch ) {
				if ( microtime( true ) - $start > self::BUDGET ) {
					break; // The rest have waited longest next time, so they go first then.
				}
				self::prefetch( $batch );
				foreach ( $batch as $follow ) {
					$new += self::poll_one( $follow );
				}
				self::$ready = array();
			}
		} finally {
			self::$ready = array();
			delete_option( self::LOCK );
		}
		return $new;
	}

	/**
	 * Take the refresh lock. One left by a refresh that was cut off expires after a few minutes.
	 *
	 * @return bool False while another refresh is running.
	 */
	private static function lock() {
		if ( add_option( self::LOCK, time(), '', false ) ) {
			return true;
		}
		$since = (int) get_option( self::LOCK, 0 );
		if ( $since && time() - $since < self::BUDGET + 5 * MINUTE_IN_SECONDS ) {
			return false;
		}
		delete_option( self::LOCK );
		return add_option( self::LOCK, time(), '', false );
	}

	/**
	 * Ask several followed sites for their feed at the same moment. poll_one() then reads each answer through
	 * WordPress's usual feed reader (see prefetched()), so a feed is read exactly as before. Skipped when a proxy is
	 * set or other code answers web requests itself (pre_http_request): then each site is asked in turn, as before.
	 *
	 * @param array[] $follows Follow rows.
	 */
	private static function prefetch( array $follows ) {
		self::$ready = array();
		if ( count( $follows ) < 2 || has_filter( 'pre_http_request' ) || ( new \WP_HTTP_Proxy() )->is_enabled() ) {
			return;
		}
		$multi = class_exists( '\WpOrg\Requests\Requests' ) ? '\WpOrg\Requests\Requests' : ( class_exists( '\Requests' ) ? '\Requests' : '' );
		if ( '' === $multi || ! is_callable( array( $multi, 'request_multiple' ) ) ) {
			return;
		}
		$requests = array();
		foreach ( $follows as $follow ) {
			$url = Friends::feed_url( $follow );
			// The same check WordPress makes before it fetches a feed: no local or private addresses.
			if ( ! wp_http_validate_url( $url ) ) {
				continue;
			}
			$requests[ $url ] = array(
				'url'     => $url,
				'type'    => 'GET',
				'headers' => array( 'Accept' => 'application/atom+xml, application/rss+xml, application/rdf+xml;q=0.9, application/xml;q=0.8, text/xml;q=0.8, text/html;q=0.7, unknown/unknown;q=0.1, application/unknown;q=0.1, */*;q=0.1' ),
				'data'    => array(),
				'options' => array(
					'timeout'          => self::timeout_for( $follow ),
					'connect_timeout'  => self::timeout_for( $follow ),
					// A site that moves its feed is asked again the usual way, which checks where it leads.
					'follow_redirects' => false,
					/** This filter is documented in wp-includes/class-wp-http.php */
					'useragent'        => apply_filters( 'http_headers_useragent', 'WordPress/' . get_bloginfo( 'version' ) . '; ' . get_bloginfo( 'url' ), $url ), // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- WordPress's own filter.
					'verify'           => ABSPATH . WPINC . '/certificates/ca-bundle.crt',
				),
			);
		}
		if ( count( $requests ) < 2 ) {
			return;
		}
		try {
			$answers = call_user_func( array( $multi, 'request_multiple' ), $requests, array() );
		} catch ( \Throwable $e ) {
			return;
		}
		foreach ( (array) $answers as $url => $answer ) {
			if ( $answer instanceof \Throwable ) {
				// No answer in time: say so now rather than wait for this site a second time.
				self::$ready[ $url ] = new \WP_Error( 'http_request_failed', $answer->getMessage() );
			} elseif ( is_object( $answer ) && isset( $answer->status_code ) && ( $answer->status_code < 300 || $answer->status_code >= 400 ) && class_exists( '\WP_HTTP_Requests_Response' ) ) {
				self::$ready[ $url ] = ( new \WP_HTTP_Requests_Response( $answer ) )->to_array();
			}
		}
	}

	/**
	 * While poll_one() reads a feed: hand WordPress's feed reader the answer prefetch() already has for it.
	 *
	 * @param false|array|\WP_Error $pre  Answer so far.
	 * @param array                 $args Request arguments.
	 * @param string                $url  Address.
	 * @return false|array|\WP_Error
	 */
	public static function prefetched( $pre, $args, $url ) {
		if ( false !== $pre || ! isset( self::$ready[ $url ] ) ) {
			return $pre;
		}
		$answer = self::$ready[ $url ];
		unset( self::$ready[ $url ] ); // Used once: anything after it (a redirect, say) goes out as usual.
		return $answer;
	}

	/**
	 * Seconds to wait for this site's feed.
	 *
	 * @param array $follow Follow row.
	 * @return int
	 */
	private static function timeout_for( array $follow ) {
		return empty( $follow['last_error'] ) ? self::TIMEOUT : self::TIMEOUT_FAILED;
	}

	/**
	 * Poll one followed site.
	 *
	 * @param array $follow Follow row.
	 * @return int Number of new items stored.
	 */
	public static function poll_one( array $follow ) {
		global $wpdb;

		if ( Demo::on() ) {
			return Demo::poll( $follow );
		}

		require_once ABSPATH . WPINC . '/feed.php';

		// WordGram stores what it fetches, so WordPress's own feed cache would
		// only hide new posts (and keep showing deleted ones) until it expires.
		$no_cache = static function ( $feed ) {
			$feed->enable_cache( false );
		};
		// Wait less for a site that didn't answer last time (0.80.0).
		$wait = static function ( $args ) use ( $follow ) {
			$args['timeout'] = min( (float) ( $args['timeout'] ?? self::TIMEOUT ), (float) self::timeout_for( $follow ) );
			return $args;
		};
		add_action( 'wp_feed_options', $no_cache );
		add_filter( 'http_request_args', $wait );
		add_filter( 'pre_http_request', array( self::class, 'prefetched' ), 10, 3 );
		$feed = fetch_feed( Friends::feed_url( $follow ) );
		remove_filter( 'pre_http_request', array( self::class, 'prefetched' ), 10 );
		remove_filter( 'http_request_args', $wait );
		remove_action( 'wp_feed_options', $no_cache );

		$now = current_time( 'mysql', true );
		if ( is_wp_error( $feed ) ) {
			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- plugin tables.
			$wpdb->update(
				Install::follows_table(),
				array(
					'last_fetched' => $now,
					'last_error'   => $feed->get_error_message(),
				),
				array( 'id' => (int) $follow['id'] )
			);
			return 0;
		}

		// Their site says our key no longer works: drop what we kept of their friends-only posts.
		$flag = $feed->get_channel_tags( Posts::NS, 'friend' );
		if ( ! empty( $flag[0]['data'] ) && 'no' === trim( (string) $flag[0]['data'] ) ) {
			Friends::no_longer_theirs( $follow );
		}

		$new    = 0;
		$table  = Install::items_table();
		$origin = Follows::origin( $follow['site_url'] );
		$seen   = array();
		$oldest = null;
		foreach ( $feed->get_items( 0, self::MAX_ITEMS_PER_FETCH ) as $item ) {
			$guid      = (string) ( $item->get_id() ? $item->get_id() : $item->get_permalink() );
			$permalink = (string) $item->get_permalink();
			if ( '' === $guid || '' === $permalink ) {
				continue;
			}
			// Only accept posts that live on the followed site itself, so a feed
			// can't point your likes and comments at someone else's posts.
			if ( Follows::origin( $permalink ) !== $origin ) {
				continue;
			}

			$seen[]    = substr( $guid, 0, 255 );
			$published = (int) $item->get_date( 'U' );
			$oldest    = null === $oldest ? $published : min( $oldest, $published );

			$images = self::with_videos( self::images_from_item( $item ), $item );
			$note   = '';
			$tags   = $item->get_item_tags( Posts::NS, 'contentNote' );
			if ( ! empty( $tags[0]['data'] ) ) {
				$note = mb_substr( sanitize_text_field( (string) $tags[0]['data'] ), 0, Posts::MAX_NOTE_LENGTH );
			}

			$aud      = $item->get_item_tags( Posts::NS, 'audience' );
			$audience = ! empty( $aud[0]['data'] ) && 'friends' === trim( (string) $aud[0]['data'] ) ? 'friends' : '';

			// WordPress's own sample post ("Hello world!") on a friend's new site is never news (0.74.1).
			if ( ! $images && self::is_sample_post( $guid, (string) $item->get_content() ) ) {
				continue;
			}

			$exists = $wpdb->get_var( $wpdb->prepare( "SELECT id FROM %i WHERE follow_id = %d AND guid = %s", $table, $follow['id'], $guid ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.PreparedSQL.InterpolatedNotPrepared
			if ( $exists ) {
				// The owner may have edited the caption, descriptions or content note.
				// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- plugin tables.
				$wpdb->update(
					$table,
					array(
						'caption'      => self::safe_caption( (string) $item->get_content() ),
						'image_url'    => $images ? $images[0]['url'] : '',
						'images'       => wp_json_encode( $images ),
						'content_note' => $note,
						'audience'     => $audience,
						'permalink'    => esc_url_raw( $permalink ),
					),
					array( 'id' => (int) $exists ),
					array( '%s', '%s', '%s', '%s', '%s', '%s' ),
					array( '%d' )
				);
				continue;
			}

			// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- plugin tables.
			$wpdb->insert(
				$table,
				array(
					'follow_id'    => (int) $follow['id'],
					'guid'         => substr( $guid, 0, 255 ),
					'permalink'    => esc_url_raw( $permalink ),
					'caption'      => self::safe_caption( (string) $item->get_content() ),
					'image_url'    => $images ? $images[0]['url'] : '',
					'images'       => wp_json_encode( $images ),
					'content_note' => $note,
					'audience'     => $audience,
					'published'    => gmdate( 'Y-m-d H:i:s', (int) $item->get_date( 'U' ) ),
				),
				array( '%d', '%s', '%s', '%s', '%s', '%s', '%s', '%s', '%s' )
			);
			++$new;
		}

		// A post that is missing from the feed but newer than its oldest item was
		// deleted by its owner, so it leaves the reader too.
		if ( $seen && null !== $oldest ) {
			$marks = implode( ',', array_fill( 0, count( $seen ), '%s' ) );
			$wpdb->query( $wpdb->prepare( "DELETE FROM %i WHERE follow_id = %d AND published >= %s AND guid NOT IN ({$marks})", array_merge( array( $table, (int) $follow['id'], gmdate( 'Y-m-d H:i:s', $oldest ) ), $seen ) ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.PreparedSQL.InterpolatedNotPrepared,WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare
		}

		$wpdb->update(
			Install::follows_table(),
			array(
				'last_fetched' => $now,
				'last_error'   => null,
			),
			array( 'id' => (int) $follow['id'] )
		);

		// Their public Following list changes slowly; refresh it a few times a day.
		$key = 'stubli_their_follows_' . (int) $follow['id'];
		if ( ! get_transient( $key ) ) {
			Follows::refresh_their_follows( $follow );
			set_transient( $key, 1, 6 * HOUR_IN_SECONDS );
		}

		return $new;
	}

	/**
	 * Every photo of a feed item (a carousel has up to ten), with its
	 * description for people who can't see it.
	 *
	 * @param \SimplePie\Item|\SimplePie_Item $item Feed item.
	 * @return array[] Each { url, alt }.
	 */
	private static function images_from_item( $item ) {
		$out  = array();
		$seen = array();
		foreach ( (array) $item->get_enclosures() as $enclosure ) {
			$link   = esc_url_raw( (string) $enclosure->get_link() );
			$medium = (string) $enclosure->get_medium();
			$type   = (string) $enclosure->get_type();
			if ( ! $link || isset( $seen[ $link ] ) || ! ( 'image' === $medium || 0 === strpos( $type, 'image/' ) ) ) {
				continue;
			}
			if ( ! in_array( wp_parse_url( $link, PHP_URL_SCHEME ), array( 'http', 'https' ), true ) ) {
				continue;
			}
			$seen[ $link ] = true;
			$out[]         = array(
				'url' => $link,
				'alt' => mb_substr( sanitize_text_field( (string) $enclosure->get_description() ), 0, 500 ),
			);
			if ( count( $out ) >= Posts::MAX_PHOTOS ) {
				break;
			}
		}
		return $out;
	}

	/**
	 * Attach each video to its poster image (stubli:video, plugin 0.15+).
	 *
	 * @param array  $images Images from the item.
	 * @param object $item   SimplePie item.
	 * @return array
	 */
	private static function with_videos( array $images, $item ) {
		$tags = (array) $item->get_item_tags( Posts::NS, 'video' );
		foreach ( $tags as $tag ) {
			$url    = esc_url_raw( trim( (string) ( $tag['data'] ?? '' ) ) );
			$poster = esc_url_raw( (string) ( $tag['attribs']['']['poster'] ?? '' ) );
			$type   = (string) ( $tag['attribs']['']['type'] ?? '' );
			if ( ! $url || ! in_array( wp_parse_url( $url, PHP_URL_SCHEME ), array( 'http', 'https' ), true ) || ! in_array( $type, Posts::VIDEO_TYPES, true ) ) {
				continue;
			}
			foreach ( $images as $i => $im ) {
				if ( $im['url'] === $poster ) {
					$images[ $i ]['video'] = $url;
					$images[ $i ]['type']  = $type;
				}
			}
		}
		return $images;
	}

	/**
	 * A followed post's caption, keeping its links clickable (Q25) and
	 * nothing else. Links get rel="nofollow ugc" because they come from
	 * someone else's site.
	 *
	 * @param string $html Description from the feed.
	 * @return string Safe HTML.
	 */
	public static function safe_caption( $html ) {
		$html = Posts::drop_code( $html );
		$html = wp_kses( $html, array( 'a' => array( 'href' => true ), 'p' => array(), 'br' => array() ), array( 'http', 'https' ) );
		// A photo's own block leaves empty paragraphs behind, which showed as a blank gap under the photo (0.86.1).
		$html = preg_replace( '#<!--.*?-->#s', '', $html );
		$html = preg_replace( '#<p>(?:\s|&nbsp;|<br\s*/?>)*</p>#', '', $html );
		$html = trim( preg_replace( '#</p>\s*<p>#', '<br><br>', preg_replace( '#^<p>|</p>$#', '', trim( $html ) ) ) );
		$html = str_replace( array( '<p>', '</p>' ), '', $html );
		if ( Posts::visible_length( $html ) > self::MAX_CAPTION_LENGTH ) {
			$html = esc_html( mb_substr( trim( wp_strip_all_tags( $html ) ), 0, self::MAX_CAPTION_LENGTH ) );
		}
		return str_replace( '<a href=', '<a rel="nofollow ugc" href=', $html );
	}

	/**
	 * The reader's home feed, newest first (design decision Q14).
	 *
	 * @param string $list_name Optional tab; '' for All.
	 * @param int    $page      1-based page.
	 * @param int    $per_page  Items per page.
	 * @param int    $follow_id Optional: one followed site only (a friend's page in the app, 0.63.0), with the same rules as Home.
	 * @return array[]
	 */
	public static function reader_feed( $list_name = '', $page = 1, $per_page = 20, $follow_id = 0 ) {
		global $wpdb;
		$items   = Install::items_table();
		$follows = Install::follows_table();
		$offset  = max( 0, ( (int) $page - 1 ) * (int) $per_page );

		$list_name = (string) $list_name;

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- the plugin's own reader table.
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT i.*, f.name AS author_name, f.avatar_url AS author_avatar, f.site_url AS author_url, f.list_name AS list_name
				FROM %i i INNER JOIN %i f ON f.id = i.follow_id
				WHERE ( f.muted = 0 OR %d > 0 ) AND ( %s = '' OR f.list_name = %s ) AND ( %d = 0 OR f.id = %d )
				AND NOT ( i.image_url = '' AND ( i.guid LIKE %s OR TRIM( i.caption ) LIKE %s ) )
				ORDER BY i.published DESC
				LIMIT %d OFFSET %d",
				$items,
				$follows,
				(int) $follow_id,
				$list_name,
				$list_name,
				(int) $follow_id,
				(int) $follow_id,
				'%' . $wpdb->esc_like( self::SAMPLE_GUID_END ),
				$wpdb->esc_like( self::SAMPLE_START ) . '%',
				(int) $per_page,
				$offset
			),
			ARRAY_A
		);

		// Your comments on every post of the page, in one lookup (0.80.0).
		$counts = Replies::counts_for_items( array_column( (array) $rows, 'id' ) );

		return array_map(
			static function ( $row ) use ( $counts ) {
				$images = json_decode( (string) $row['images'], true );
				if ( ! is_array( $images ) ) {
					$images = $row['image_url'] ? array( array( 'url' => $row['image_url'], 'alt' => '' ) ) : array();
				}
				return array(
					'id'           => (int) $row['id'],
					'follow'       => (int) $row['follow_id'],
					'permalink'    => $row['permalink'],
					'caption_html' => $row['caption'],
					'caption'      => html_entity_decode( wp_strip_all_tags( $row['caption'] ), ENT_QUOTES, 'UTF-8' ),
					'image'        => $images ? $images[0]['url'] : '',
					'images'       => $images,
					'content_note' => $row['content_note'],
					'audience'     => (string) ( $row['audience'] ?? '' ),
					'published'    => gmdate( 'c', (int) strtotime( $row['published'] . ' UTC' ) ),
					'my_comments'  => (int) ( $counts[ (int) $row['id'] ] ?? 0 ),
					'list'         => (string) $row['list_name'],
					'author'       => array(
						'name'   => $row['author_name'],
						'url'    => $row['author_url'],
						'avatar' => $row['author_avatar'],
					),
				);
			},
			$rows
		);
	}

	/**
	 * Whether a feed item is WordPress's sample post, the "Hello world!" every new WordPress site starts with (0.74.1,
	 * from the iPhone check: two of six posts in Home were friends' sample posts). WordPress gives it ID 1 and the guid
	 * <home>/?p=1 in every language; Stubli only leaves it out when it has no photo, so a real first photo post stays.
	 * Some hosts give it another ID and say "Welcome to WordPress!" (0.74.2, a friend's site on the iPhone check), so
	 * words that begin "Welcome to WordPress" count too.
	 *
	 * @param string $guid    The item's guid.
	 * @param string $content The item's words, as HTML; optional.
	 * @return bool
	 */
	public static function is_sample_post( $guid, $content = '' ) {
		$guid = (string) $guid;
		if ( strlen( $guid ) >= strlen( self::SAMPLE_GUID_END ) && substr( $guid, -strlen( self::SAMPLE_GUID_END ) ) === self::SAMPLE_GUID_END ) {
			return true;
		}
		$words = ltrim( html_entity_decode( wp_strip_all_tags( (string) $content ), ENT_QUOTES, 'UTF-8' ) );
		return 0 === stripos( $words, self::SAMPLE_START );
	}

	/**
	 * @param int $id Item ID.
	 * @return array|null
	 */
	public static function get_item( $id ) {
		global $wpdb;
		$table = Install::items_table();
		return $wpdb->get_row( $wpdb->prepare( "SELECT * FROM %i WHERE id = %d", $table, $id ), ARRAY_A ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared
	}
}
