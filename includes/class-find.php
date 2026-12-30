<?php
/**
 * Find in Libraries (0.62.0, Celestine 11 Nov and 18 Dec): search the Libraries of the people you follow and of the
 * people they follow (their public "Sites I follow" lists), by words, kind and area. Your circle, not a directory:
 * nothing central, each site's public shelf is asked directly. Friends-only things come only from people who ticked
 * you as Friend, through the key they gave you, exactly as their Library does in your app.
 *
 * @package Stubli
 */

namespace Stubli;

defined( 'ABSPATH' ) || exit;

/**
 * Search other people's shelves for the owner of this site.
 */
class Find {

	const MAX_DIRECT   = 60;  // People you follow whose shelves are asked.
	const MAX_INDIRECT = 40;  // People they follow whose shelves are asked.
	const MAX_RESULTS  = 60;
	const CACHE        = 'stubli_shelf_';
	const TTL          = HOUR_IN_SECONDS;
	const TTL_MISS     = 10 * MINUTE_IN_SECONDS;

	/**
	 * Register the route.
	 */
	public static function init() {
		add_action(
			'rest_api_init',
			static function () {
				Rest::register(
					'/library/find',
					array(
						'methods'             => \WP_REST_Server::READABLE,
						'callback'            => static function ( \WP_REST_Request $r ) {
							return rest_ensure_response( self::search( (string) $r['q'], (string) $r['kind'] ) );
						},
						'permission_callback' => array( Rest::class, 'is_owner' ),
						'args'                => array(
							'q'    => array(
								'type'    => 'string',
								'default' => '',
							),
							'kind' => array(
								'type'    => 'string',
								'default' => '',
							),
						),
					)
				);
			}
		);
	}

	/**
	 * Words to match, lower case and without accents, so "zurich" finds "Zürich".
	 *
	 * @param string $text Any text.
	 * @return string
	 */
	public static function fold( $text ) {
		return mb_strtolower( remove_accents( (string) $text ) );
	}

	/**
	 * Does a thing match every word of the search (in its title, author, note or kind) and the kind chosen?
	 *
	 * @param array    $item  A cleaned shelf item.
	 * @param string[] $words Folded words.
	 * @param string   $kind  '' for any kind.
	 * @param string   $area  The owner's area, also searched.
	 * @return bool
	 */
	public static function matches( array $item, array $words, $kind, $area = '' ) {
		if ( '' !== $kind && $kind !== $item['kind'] ) {
			return false;
		}
		$hay = self::fold( implode( ' ', array( $item['title'], $item['author'], $item['note'], $area ) ) );
		foreach ( $words as $w ) {
			if ( false === strpos( $hay, $w ) ) {
				return false;
			}
		}
		return true;
	}

	/**
	 * The sites to ask: everyone you follow (with the key they gave you), then the people they follow publicly,
	 * with the first names of whoever led there. Never this site, never a blocked one.
	 *
	 * @return array origin => { site, follow, name, via[] }
	 */
	public static function sources() {
		$self    = Follows::origin( home_url() );
		$out     = array();
		$follows = array_slice( Follows::all(), 0, self::MAX_DIRECT );
		foreach ( $follows as $f ) {
			$o = Follows::origin( (string) $f['site_url'] );
			if ( ! $o || $o === $self || Moderation::is_blocked( $o ) ) {
				continue;
			}
			$out[ $o ] = array(
				'site'   => (string) $f['site_url'],
				'follow' => (int) $f['id'],
				'name'   => (string) ( $f['name'] ?? '' ),
				'via'    => array(),
				// They follow you back, as far as this site knows: enough to offer Ask for help (0.89.0).
				'back'   => in_array( $self, (array) json_decode( (string) ( $f['their_follows'] ?? '' ), true ), true ),
			);
		}
		$extra = 0;
		foreach ( $follows as $f ) {
			$theirs = json_decode( (string) ( $f['their_follows'] ?? '' ), true );
			$first  = strtok( (string) ( $f['name'] ?? '' ), ' ' );
			$first  = false !== $first && '' !== $first ? $first : wp_parse_url( (string) $f['site_url'], PHP_URL_HOST );
			foreach ( is_array( $theirs ) ? $theirs : array() as $o ) {
				$o = Follows::origin( (string) $o );
				if ( ! $o || $o === $self || Moderation::is_blocked( $o ) ) {
					continue;
				}
				if ( isset( $out[ $o ] ) ) {
					if ( ! $out[ $o ]['follow'] && ! in_array( $first, $out[ $o ]['via'], true ) ) {
						$out[ $o ]['via'][] = $first;
					}
					continue;
				}
				if ( $extra >= self::MAX_INDIRECT ) {
					continue;
				}
				++$extra;
				$out[ $o ] = array(
					'site'   => $o . '/',
					'follow' => 0,
					'name'   => '',
					'via'    => array( $first ),
				);
			}
		}
		return $out;
	}

	/**
	 * Their shelves, asked in parallel and kept for an hour (a site that didn't answer: 10 minutes).
	 *
	 * @param array $sources From sources().
	 * @return array origin => cleaned shelf (see Library::clean_shelf) or null
	 */
	private static function shelves( array $sources ) {
		$out  = array();
		$todo = array();
		foreach ( $sources as $o => $src ) {
			$key   = $src['follow'] ? Friends::key_from( $src['site'] ) : '';
			$cache = self::CACHE . md5( $o . '|' . $key );
			$hit   = get_transient( $cache );
			if ( false !== $hit ) {
				$out[ $o ] = is_array( $hit ) ? $hit : null;
				continue;
			}
			$todo[ $o ] = array(
				'url'   => Rest::remote_url( $src['site'], '/library/shelf', $key ? array( Friends::PARAM => $key ) : array() ),
				'cache' => $cache,
			);
		}
		$responses = array();
		if ( $todo && class_exists( '\WpOrg\Requests\Requests' ) ) {
			$reqs = array();
			foreach ( $todo as $o => $t ) {
				if ( wp_http_validate_url( $t['url'] ) || apply_filters( 'http_request_host_is_external', false, (string) wp_parse_url( $t['url'], PHP_URL_HOST ), $t['url'] ) ) {
					// One set of hooks per request: Requests adds its own per-request hooks to it, so a shared set mixes
					// the answers up. Redirects are checked like WordPress's own safe requests (security review 11 Nov, finding 8).
					$hooks = new \WpOrg\Requests\Hooks();
					$hooks->register( 'requests.before_redirect', array( \WP_Http::class, 'validate_redirects' ) );
					$reqs[ $o ] = array(
						'url'     => $t['url'],
						'type'    => 'GET',
						'options' => array(
							'timeout'   => 8,
							'redirects' => 3,
							'hooks'     => $hooks,
						),
					);
				}
			}
			try {
				$responses = $reqs ? \WpOrg\Requests\Requests::request_multiple( $reqs ) : array();
			} catch ( \Throwable $e ) {
				$responses = array();
			}
		}
		foreach ( $todo as $o => $t ) {
			$r     = $responses[ $o ] ?? null;
			$data  = ( $r instanceof \WpOrg\Requests\Response && 200 === (int) $r->status_code ) ? json_decode( $r->body, true ) : null;
			$shelf = ( is_array( $data ) && ! empty( $data['on'] ) ) ? Library::clean_shelf( $data, (string) ( $sources[ $o ]['name'] ?? '' ) ) : null;
			// Skills are on their profile's card since 0.89.0; they're found with or without a Library.
			$skills = is_array( $data ) ? Skills::clean( $data['skills'] ?? null ) : array();
			if ( $skills ) {
				$shelf           = $shelf ? $shelf : array(
					'name'  => mb_substr( sanitize_text_field( (string) ( $data['name'] ?? '' ) ), 0, 80 ),
					'area'  => '',
					'items' => array(),
				);
				$shelf['skills'] = $skills;
				$shelf['skills_area'] = Skills::clean_area( $data['skills_area'] ?? '' );
			}
			$known = $r instanceof \WpOrg\Requests\Response && in_array( (int) $r->status_code, array( 200, 404 ), true );
			set_transient( $t['cache'], $shelf ? $shelf : 0, $known ? self::TTL : self::TTL_MISS );
			$out[ $o ] = $shelf;
		}
		return $out;
	}

	/**
	 * The skills on someone's card, in the shape of shelf items, so they match and sort like the rest.
	 *
	 * @param string[] $skills Cleaned skills.
	 * @return array[]
	 */
	private static function skill_items( array $skills ) {
		$out = array();
		foreach ( array_values( $skills ) as $k => $s ) {
			$out[] = array(
				'id'      => -1 - $k,
				'title'   => $s,
				'author'  => '',
				'year'    => '',
				'note'    => '',
				'cover'   => '',
				'onLoan'  => false,
				'kind'    => 'skill',
				'friends' => false,
				'reading' => '',
				'just'    => false,
				'card'    => true,
			);
		}
		return $out;
	}

	/**
	 * Search. People you follow come first, then the people they follow; A to Z within each.
	 *
	 * @param string $q    Words, at least 2 characters, or '' with a kind.
	 * @param string $kind One of Library::KINDS, or ''.
	 * @return array { q, kind, results[] }
	 */
	public static function search( $q, $kind = '' ) {
		$q     = trim( mb_substr( sanitize_text_field( $q ), 0, 80 ) );
		$kind  = in_array( $kind, Library::KINDS, true ) ? $kind : '';
		$words = array_values( array_filter( preg_split( '/\s+/u', self::fold( $q ) ), static fn( $w ) => mb_strlen( $w ) >= 2 || ctype_digit( $w ) ) );
		$base  = array(
			'q'       => $q,
			'kind'    => $kind,
			'results' => array(),
		);
		if ( ! $words && '' === $kind ) {
			return $base;
		}
		$sources = self::sources();
		$shelves = $sources ? self::shelves( $sources ) : array();
		$found   = array();
		foreach ( $sources as $o => $src ) {
			$shelf = $shelves[ $o ] ?? null;
			if ( ! $shelf ) {
				continue;
			}
			$skills = (array) ( $shelf['skills'] ?? array() );
			$near   = (string) ( $shelf['skills_area'] ?? '' ); // The card's own area (0.90.0), else the Library's.
			foreach ( array_merge( $shelf['items'], self::skill_items( $skills ) ) as $item ) {
				// Something kept only under Now reading is never to borrow.
				$area = ! empty( $item['card'] ) && '' !== $near ? $near : $shelf['area'];
				if ( $item['just'] || ! self::matches( $item, $words, $kind, $area ) ) {
					continue;
				}
				$row = array(
					'site'   => $src['site'],
					'follow' => $src['follow'],
					'name'   => '' !== $src['name'] ? $src['name'] : $shelf['name'],
					'area'   => $area,
					'via'    => $src['via'],
					'item'   => $item,
				);
				if ( ! empty( $item['card'] ) ) {
					$row['skills']  = $skills;
					$row['skills_area'] = $near;
					$row['can_ask'] = $src['follow'] && ! empty( $src['back'] );
				}
				$found[] = $row;
			}
		}
		usort(
			$found,
			static function ( $a, $b ) {
				$d = ( $a['follow'] ? 0 : 1 ) <=> ( $b['follow'] ? 0 : 1 );
				return $d ? $d : strcasecmp( Library::sort_key( $a['item']['title'] ), Library::sort_key( $b['item']['title'] ) );
			}
		);
		$base['results'] = array_slice( $found, 0, self::MAX_RESULTS );
		return $base;
	}
}
