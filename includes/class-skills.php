<?php
/**
 * "I can help with…" (0.89.0, Celestine 30 Dec): up to five things you can help people with, on a card of their own
 * after your prompt cards. Skills were a kind of Library thing from 0.64.0 to 0.88.0; a skill is part of who you are,
 * not something to borrow.
 *
 * With a rough area (0.90.0, Celestine 30 Dec: "if you live close to me, I am happy to help you with...") it says who it
 * is for. The area is optional and typed by its owner, never looked up, and everyone can see it, like the card.
 *
 * Asking is a letter that quotes the card. The app shows Ask for help only on the card of someone who follows you
 * back, as the Library's Ask for help did; everyone else sees the skills without it.
 *
 * Skills people had put in their Library stay stored as they were (nothing is deleted), but the Library no longer shows
 * them. Those everyone could already see move to the card by themselves, once. Any others (for friends only, more than
 * five, or a Library that was off) are offered in Edit profile, because the card is public.
 *
 * @package Stubli
 */

namespace Stubli;

defined( 'ABSPATH' ) || exit;

/**
 * Skills.
 */
class Skills {

	const OPTION = 'stubli_skills';
	const MAX    = 5;
	const LENGTH = 40;

	const AREA        = 'stubli_skills_area';
	const AREA_LENGTH = 40;

	/** In a letter's "prompt" number: it answers the skills card. An older Stubli takes any number below 0 as no card. */
	const CARD = -2;

	/**
	 * Hooks.
	 */
	public static function init() {
		add_action( 'rest_api_init', array( self::class, 'routes' ) );
	}

	/**
	 * What the owner can help with, in order.
	 *
	 * @return string[]
	 */
	public static function get() {
		$s = get_option( self::OPTION, null );
		return self::clean( null === $s ? self::from_library()['card'] : $s );
	}

	/**
	 * A list as short plain lines: no empty ones, none twice, at most MAX. Used for our own and for other sites'.
	 *
	 * @param mixed $list Anything.
	 * @return string[]
	 */
	public static function clean( $list ) {
		$out = array();
		foreach ( is_array( $list ) ? $list : array() as $s ) {
			if ( ! is_scalar( $s ) ) {
				continue;
			}
			$s   = trim( mb_substr( trim( sanitize_text_field( (string) $s ) ), 0, self::LENGTH ) );
			$key = mb_strtolower( $s );
			if ( '' !== $s && ! isset( $out[ $key ] ) ) {
				$out[ $key ] = $s;
			}
			if ( count( $out ) >= self::MAX ) {
				break;
			}
		}
		return array_values( $out );
	}

	/**
	 * Save the owner's list. Too many or too long is said, never cut off quietly.
	 *
	 * @param mixed $list Lines.
	 * @return string[]|\WP_Error
	 */
	public static function save( $list ) {
		if ( ! is_array( $list ) ) {
			return new \WP_Error( 'stubli_bad_skills', __( 'Something about those cards didn\'t look right. Try again.', 'stubli' ), array( 'status' => 400 ) );
		}
		$list = array_values( array_filter( array_map( static fn( $s ) => is_scalar( $s ) ? trim( sanitize_text_field( (string) $s ) ) : '', $list ), 'strlen' ) );
		if ( count( $list ) > self::MAX ) {
			/* translators: %s: how many skills fit on the card */
			return new \WP_Error( 'stubli_skills_many', sprintf( __( 'The “I can help with…” card holds up to %s lines.', 'stubli' ), self::MAX ), array( 'status' => 400 ) );
		}
		foreach ( $list as $s ) {
			if ( mb_strlen( $s ) > self::LENGTH ) {
				/* translators: 1: characters, 2: the line that is too long */
				return new \WP_Error( 'stubli_skill_long', sprintf( __( 'Keep each thing you can help with under %1$s characters: “%2$s”', 'stubli' ), self::LENGTH, $s ), array( 'status' => 400 ) );
			}
		}
		$list = self::clean( $list );
		update_option( self::OPTION, $list, true ); // Autoloaded: every visit to your page shows the card.
		return $list;
	}

	/**
	 * Roughly where the owner lives, for the card, or ''. Nothing to say without skills.
	 *
	 * @return string
	 */
	public static function area() {
		return self::get() ? (string) get_option( self::AREA, '' ) : '';
	}

	/**
	 * An area as one short plain line. Used for our own and for other sites'.
	 *
	 * @param mixed $a Anything.
	 * @return string
	 */
	public static function clean_area( $a ) {
		return is_scalar( $a ) ? trim( mb_substr( trim( sanitize_text_field( (string) $a ) ), 0, self::AREA_LENGTH ) ) : '';
	}

	/**
	 * Save the area. Too long is said, never cut off quietly.
	 *
	 * @param mixed $a Area, or '' for none.
	 * @return string|\WP_Error
	 */
	public static function save_area( $a ) {
		if ( ! is_scalar( $a ) || mb_strlen( trim( sanitize_text_field( (string) $a ) ) ) > self::AREA_LENGTH ) {
			/* translators: %s: characters */
			return new \WP_Error( 'stubli_area_long', sprintf( __( 'Keep where you live under %s characters. Your town or postcode is enough.', 'stubli' ), self::AREA_LENGTH ), array( 'status' => 400 ) );
		}
		$a = self::clean_area( $a );
		update_option( self::AREA, $a, true ); // Autoloaded, like the skills.
		return $a;
	}

	/**
	 * The card's first line: for neighbours when it has an area, for anyone when it doesn't.
	 *
	 * @param string $area Area, or ''.
	 * @return string
	 */
	public static function head( $area ) {
		return '' !== $area ? __( 'If you live near me, I’m happy to help with…', 'stubli' ) : __( 'I can help with…', 'stubli' );
	}

	/**
	 * Skills from before 0.89.0, kept in the Library: those for the card, and the rest.
	 *
	 * @return array { card: string[], rest: string[] }
	 */
	private static function from_library() {
		$posts = get_posts(
			array(
				'post_type'      => Library::TYPE,
				'post_status'    => 'private',
				'posts_per_page' => 50,
				'orderby'        => 'date',
				'order'          => 'ASC',
				'meta_key'       => '_stubli_kind', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
				'meta_value'     => 'skill', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
			)
		);
		$on   = Library::is_on();
		$card = array();
		$rest = array();
		foreach ( $posts as $p ) {
			$t = html_entity_decode( $p->post_title, ENT_QUOTES, 'UTF-8' );
			// Only what everyone could already see goes on the public card by itself, and only if it fits whole.
			if ( $on && count( $card ) < self::MAX && mb_strlen( $t ) <= self::LENGTH && 'friends' !== get_post_meta( $p->ID, '_stubli_audience', true ) ) {
				$card[] = $t;
			} else {
				$rest[] = $t;
			}
		}
		return array(
			'card' => $card,
			'rest' => $rest,
		);
	}

	/**
	 * Move Library skills to the card, once (from Install::maybe_upgrade).
	 */
	public static function move_once() {
		add_option( self::AREA, '', '', true ); // Stored even when empty, so a visit to your page needs no lookup for it.
		if ( null === get_option( self::OPTION, null ) ) {
			add_option( self::OPTION, self::clean( self::from_library()['card'] ), '', true );
		}
	}

	/**
	 * Skills kept from the Library that aren't on the card, to offer in Edit profile.
	 *
	 * @return string[]
	 */
	public static function kept() {
		$all  = self::from_library();
		$have = array_map( 'mb_strtolower', self::get() );
		return array_values( array_unique( array_filter( array_merge( $all['card'], $all['rest'] ), static fn( $t ) => ! in_array( mb_strtolower( $t ), $have, true ) ) ) );
	}

	/**
	 * The card as a letter quotes it.
	 *
	 * @param string[] $list Skills.
	 * @param string   $area Area, or ''.
	 * @return array|null { q, a }
	 */
	public static function quote( array $list, $area = '' ) {
		return $list ? array(
			'q' => self::head( $area ),
			'a' => implode( ', ', $list ),
		) : null;
	}

	/**
	 * REST, owner only.
	 */
	public static function routes() {
		$answer = static fn() => array(
			'skills' => self::get(),
			'kept'   => self::kept(),
			'area'   => (string) get_option( self::AREA, '' ),
			// Offered, never used by itself: the area your Library already shows on your page.
			'near'   => Library::is_on() ? self::clean_area( Library::settings()['area'] ) : '',
			'area_length' => self::AREA_LENGTH,
			'max'    => self::MAX,
			'length' => self::LENGTH,
		);
		Rest::register(
			'/skills',
			array(
				array(
					'methods'             => \WP_REST_Server::READABLE,
					'callback'            => static fn() => rest_ensure_response( $answer() ),
					'permission_callback' => array( Rest::class, 'is_owner' ),
				),
				array(
					'methods'             => \WP_REST_Server::CREATABLE,
					'callback'            => static function ( \WP_REST_Request $r ) use ( $answer ) {
						// The area first: a list that is refused leaves an area nobody sees, never the other way round.
						$res = null === $r['area'] ? '' : self::save_area( $r['area'] );
						$res = is_wp_error( $res ) ? $res : self::save( $r['skills'] );
						return is_wp_error( $res ) ? $res : rest_ensure_response( $answer() );
					},
					'permission_callback' => array( Rest::class, 'is_owner' ),
				),
			)
		);
	}
}
