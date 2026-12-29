<?php
/**
 * Small helpers shared by the views.
 *
 * @package Stubli
 */

defined( 'ABSPATH' ) || exit;

/**
 * Is the Stubli plugin active?
 *
 * @return bool
 */
function stubli_has_plugin() {
	return class_exists( '\Stubli\Posts' );
}

/**
 * @font-face rules for the self-hosted fonts that are present in
 * assets/fonts. Missing files fall back to system fonts, never to a CDN.
 *
 * @return string CSS.
 */
function stubli_font_faces() {
	$dir   = stubli_look_dir() . '/assets/fonts/';
	$uri   = stubli_look_uri() . '/assets/fonts/';
	$faces = array(
		array( 'Figtree', 'Figtree-Variable.woff2', '300 900', 'normal' ),
		array( 'Figtree', 'Figtree-Italic-Variable.woff2', '300 900', 'italic' ),
		array( 'Literata', 'Literata-Variable.woff2', '200 900', 'normal' ),
		array( 'Literata', 'Literata-Italic-Variable.woff2', '200 900', 'italic' ),
	);
	$css   = '';
	foreach ( $faces as $f ) {
		if ( file_exists( $dir . $f[1] ) ) {
			$css .= sprintf( "@font-face{font-family:'%s';src:url('%s') format('woff2');font-weight:%s;font-style:%s;font-display:swap}\n", $f[0], esc_url( $uri . $f[1] ), $f[2], $f[3] );
		}
	}
	return $css;
}

/**
 * The owner's profile, from the plugin when present.
 *
 * @return array
 */
function stubli_profile() {
	// Asked several times while one page is drawn; worked out once (0.2.153, code audit 20 Dec).
	static $cache = null;
	if ( null !== $cache ) {
		return $cache;
	}
	if ( stubli_has_plugin() ) {
		$p = \Stubli\Posts::profile();
	} else {
		$p = array(
			'name'        => get_bloginfo( 'name' ),
			'description' => get_bloginfo( 'description' ),
			'pronouns'    => '',
			'url'         => home_url( '/' ),
			'avatar'      => get_site_icon_url( 256 ),
			'guestbook'   => '',
			'on_break'    => false,
		);
	}
	$p['host'] = (string) wp_parse_url( home_url(), PHP_URL_HOST );
	$p['bio']  = (string) get_option( 'stubli_bio', '' );
	if ( '' === $p['bio'] ) {
		$p['bio'] = (string) $p['description'];
	}
	// Link in bio (plugin 0.58.0): one link under the bio, shown only with a plugin that has it.
	$p['link'] = class_exists( '\\Stubli\\Setup' ) && method_exists( '\\Stubli\\Setup', 'bio_link' ) ? \Stubli\Setup::bio_link() : null;
	$cache     = $p;
	return $p;
}

/**
 * Is the visitor the site owner?
 *
 * @return bool
 */
function stubli_is_owner() {
	return current_user_can( 'manage_options' ) && ! stubli_visitor_view();
}

/**
 * The owner looking at their own Stubli as a visitor sees it (0.2.137, Celestine 20 Nov):
 * ?stubli_visitor=1 turns it on for this browser session, ?stubli_visitor=0 turns it off.
 * It only hides things; nothing the owner can do changes.
 *
 * @return bool
 */
function stubli_visitor_view() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return false;
	}
	// phpcs:disable WordPress.Security.NonceVerification.Recommended -- display only.
	if ( isset( $_GET['stubli_visitor'] ) ) {
		return '1' === $_GET['stubli_visitor'];
	}
	// phpcs:enable
	return isset( $_COOKIE['stubli_visitor'] ) && '1' === $_COOKIE['stubli_visitor'];
}

/**
 * Address of this page with the visitor view switched on or off.
 *
 * @param bool $on On.
 * @return string
 */
function stubli_visitor_url( $on ) {
	$here = remove_query_arg( 'stubli_visitor', home_url( add_query_arg( array() ) ) );
	return add_query_arg( 'stubli_visitor', $on ? '1' : '0', $here );
}

/**
 * Meta query for posts that have a photo (or are journal entries filed into a
 * collection).
 *
 * @return array
 */
function stubli_has_photos_query() {
	return array(
		'relation' => 'OR',
		array(
			'key'     => '_stubli_photos',
			'compare' => 'EXISTS',
		),
		array(
			'key'     => '_thumbnail_id',
			'compare' => 'EXISTS',
		),
		array(
			'key'     => '_stubli_filed',
			'compare' => 'EXISTS',
		),
	);
}

/**
 * Tax query that keeps journal entries (status format) out.
 *
 * @return array
 */
function stubli_photo_tax_query() {
	// No journal entry has ever been written here, so there is nothing to keep
	// out. (WordPress drops a "not in" clause whose term doesn't exist, which
	// would leave only the filed-entries clause below and hide every photo.)
	// Once a journal entry exists, it stays known for the rest of the page (0.2.153: asked once, not on every query).
	static $has_entries = false;
	if ( ! $has_entries && ! term_exists( 'post-format-status', 'post_format' ) ) {
		return array();
	}
	$has_entries = true;

	$q = array(
		array(
			'taxonomy' => 'post_format',
			'field'    => 'slug',
			'terms'    => array( 'post-format-status' ),
			'operator' => 'NOT IN',
		),
	);
	// Journal entries the owner filed into a collection belong there too (Stubli plugin 0.41.0+).
	// The OR group sits inside an outer array, so a collection filter ('cat')
	// that WordPress adds next to it is ANDed, not ORed.
	if ( taxonomy_exists( 'stubli_shelf' ) ) {
		$q['relation'] = 'OR';
		$q[]           = array(
			'taxonomy' => 'stubli_shelf',
			'operator' => 'EXISTS',
		);
		$q = array( $q );
	}
	return $q;
}

/**
 * Is this post a journal entry filed into a collection?
 *
 * @param int $post_id Post ID.
 * @return bool
 */
function stubli_is_filed_entry( $post_id ) {
	return stubli_has_plugin() && class_exists( '\\Stubli\\Journal' ) && method_exists( '\\Stubli\\Journal', 'is_filed' ) && \Stubli\Journal::is_filed( $post_id );
}

/**
 * The photos a post shows as its tile in a collection.
 *
 * @param int $post_id Post ID.
 * @return int[]
 */
function stubli_tile_ids( $post_id ) {
	if ( stubli_is_filed_entry( $post_id ) ) {
		$id = \Stubli\Journal::tile_photo( $post_id );
		return $id ? array( (int) $id ) : array();
	}
	return stubli_photo_ids( $post_id );
}

/**
 * The collections: categories that hold at least one photo post, biggest
 * first. The default category is called "Photos".
 *
 * @return WP_Term[]
 */
function stubli_collections() {
	static $cache = null;
	if ( null !== $cache ) {
		return $cache;
	}
	$out    = array();
	$terms  = get_categories( array( 'hide_empty' => true ) );
	$counts = stubli_collection_counts( $terms );
	foreach ( $terms as $term ) {
		if ( stubli_is_unsorted( $term ) ) {
			continue; // No collection: these photos show in All.
		}
		if ( null !== $counts ) {
			if ( ! empty( $counts[ (int) $term->term_id ] ) ) {
				$term->stubli_count = (int) $counts[ (int) $term->term_id ];
				$out[]              = $term;
			}
			continue;
		}
		$q = new WP_Query(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'has_password'   => false, // Behind its password (0.2.155).
				'cat'            => $term->term_id,
				'posts_per_page' => 1,
				'fields'         => 'ids',
				'no_found_rows'  => false,
				'tax_query'      => stubli_photo_tax_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
				'meta_query'     => stubli_has_photos_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
			)
		);
		if ( $q->found_posts > 0 ) {
			$term->stubli_count = (int) $q->found_posts;
			$out[]              = $term;
		}
	}
	// The owner's order (Arrange in the app) first, the rest biggest first.
	$order = array_map( 'intval', (array) get_option( 'stubli_coll_order', array() ) );
	usort(
		$out,
		static function ( $a, $b ) use ( $order ) {
			$ia = array_search( (int) $a->term_id, $order, true );
			$ib = array_search( (int) $b->term_id, $order, true );
			if ( false !== $ia && false !== $ib ) {
				return $ia - $ib;
			}
			if ( false !== $ia || false !== $ib ) {
				return false !== $ia ? -1 : 1;
			}
			return $b->stubli_count - $a->stubli_count;
		}
	);
	$cache = $out;
	return $out;
}

/**
 * How many photo posts each collection holds, worked out with two database lookups for all of them (0.2.153,
 * code audit 20 Dec; it took two per collection). Null when a collection sits inside another, where WordPress
 * counts the inner one's posts too: then each is counted the old way.
 *
 * @param WP_Term[] $terms Categories.
 * @return array<int,int>|null Term ID => number of photo posts.
 */
function stubli_collection_counts( $terms ) {
	global $wpdb;
	foreach ( (array) $terms as $term ) {
		if ( ! empty( $term->parent ) ) {
			return null;
		}
	}
	$ids = get_posts(
		array(
			'post_type'              => 'post',
			'post_status'            => 'publish',
			'has_password'           => false, // Behind its password (0.2.155).
			'posts_per_page'         => -1,
			'fields'                 => 'ids',
			'no_found_rows'          => true,
			'update_post_meta_cache' => false,
			'update_post_term_cache' => false,
			'tax_query'              => stubli_photo_tax_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
			'meta_query'             => stubli_has_photos_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
		)
	);
	$ids = array_map( 'intval', $ids );
	if ( ! $ids ) {
		return array();
	}
	$marks = implode( ',', array_fill( 0, count( $ids ), '%d' ) );
	// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching,WordPress.DB.PreparedSQL.InterpolatedNotPrepared,WordPress.DB.PreparedSQLPlaceholders.UnfinishedPrepare -- one count per collection; $marks is only %d placeholders.
	$rows = $wpdb->get_results( $wpdb->prepare( "SELECT tt.term_id, COUNT(DISTINCT tr.object_id) AS n FROM {$wpdb->term_relationships} tr INNER JOIN {$wpdb->term_taxonomy} tt ON tt.term_taxonomy_id = tr.term_taxonomy_id WHERE tt.taxonomy = 'category' AND tr.object_id IN ({$marks}) GROUP BY tt.term_id", $ids ) );
	$out  = array();
	foreach ( (array) $rows as $row ) {
		$out[ (int) $row->term_id ] = (int) $row->n;
	}
	return $out;
}

/**
 * WordPress's untouched "Uncategorized": photos there have no collection.
 *
 * @param WP_Term|mixed $term Category.
 * @return bool
 */
function stubli_is_unsorted( $term ) {
	return $term instanceof WP_Term && (int) $term->term_id === (int) get_option( 'default_category' ) && in_array( strtolower( $term->name ), array( 'uncategorized', 'uncategorised' ), true );
}

/**
 * Whether this Stubli has public photos without a collection, or more collections than show as tabs. Then the
 * page gets an "All" tab first, showing every photo (Celestine, 29 Oct 2026; and 10 Nov 2026).
 *
 * @return bool
 */
function stubli_has_all() {
	static $has = null;
	if ( null !== $has ) {
		return $has;
	}
	// Collections beyond the first five: their posts show in All.
	if ( count( stubli_collections() ) > STUBLI_MAX_TABS ) {
		return ( $has = true );
	}
	$def = get_term( (int) get_option( 'default_category' ), 'category' );
	if ( ! stubli_is_unsorted( $def ) ) {
		return ( $has = false );
	}
	$q   = new WP_Query(
		array(
			'post_type'      => 'post',
			'post_status'    => 'publish',
			'has_password'   => false, // Behind its password (0.2.155).
			'cat'            => (int) $def->term_id,
			'posts_per_page' => 1,
			'fields'         => 'ids',
			'no_found_rows'  => true,
			'tax_query'      => stubli_photo_tax_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
			// Only posts with a photo: WordPress's sample "Hello world!" doesn't count.
			'meta_query'     => stubli_has_photos_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
		)
	);
	$has = (bool) $q->posts;
	return $has;
}

/**
 * The display name of a collection.
 *
 * @param WP_Term $term Category.
 * @return string
 */
function stubli_collection_name( $term ) {
	if ( (int) $term->term_id === (int) get_option( 'default_category' ) && in_array( strtolower( $term->name ), array( 'uncategorized', 'uncategorised' ), true ) ) {
		return __( 'Photos', 'stubli' );
	}
	return $term->name;
}

/**
 * Whether the owner has put a Library on their page (Stubli plugin 0.46.0+).
 *
 * @return bool
 */
function stubli_library_on() {
	return class_exists( '\\Stubli\\Library' ) && \Stubli\Library::is_on();
}

/**
 * At most this many collections show as tabs (Celestine 10 Nov 2026); posts in the others show in All.
 */
const STUBLI_MAX_TABS = 5;

/**
 * The collections that show as tabs: the first five in the owner's order.
 *
 * @return WP_Term[]
 */
function stubli_tab_collections() {
	return array_slice( stubli_collections(), 0, STUBLI_MAX_TABS );
}

/**
 * Cut text to a number of characters, counting an emoji (even one made of several parts) as one.
 *
 * @param string $text Text.
 * @param int    $max  Characters.
 * @return string
 */
function stubli_chars( $text, $max ) {
	if ( preg_match_all( '/\X/u', (string) $text, $m ) ) {
		return implode( '', array_slice( $m[0], 0, $max ) );
	}
	return mb_substr( (string) $text, 0, $max );
}

/**
 * A collection tab's label is at most this many characters, an emoji counting as one (10 since 0.2.146, Celestine
 * 18 Dec; it was 5). Phones show the same label as computers: the tab row slides sideways when it doesn't fit.
 */
const STUBLI_TAB_CHARS = 10;

/**
 * What a collection's tab says: its short label (set in the app), or else the start of its name, up to
 * STUBLI_TAB_CHARS characters.
 *
 * @param WP_Term $term Collection.
 * @return string
 */
function stubli_tab_label( $term ) {
	$label = trim( (string) get_term_meta( (int) $term->term_id, 'stubli_tab_label', true ) );
	return stubli_chars( '' !== $label ? $label : stubli_collection_name( $term ), STUBLI_TAB_CHARS );
}

/**
 * Photo posts in a collection (or all), newest first. A page shows every
 * one of them, no cut-off (Celestine, 29 Oct); images load lazily as they
 * scroll into view. Pass $per to take only the newest few.
 *
 * @param int $cat   Category ID, 0 for all.
 * @param int $paged Unused; kept so old callers still work.
 * @param int $per   How many, -1 for all.
 * @return WP_Query
 */
function stubli_photos( $cat = 0, $paged = 1, $per = -1 ) {
	unset( $paged );
	$per  = (int) $per;
	$args = array(
		'post_type'      => 'post',
		'post_status'    => 'publish',
		'has_password'   => false, // Behind its password (0.2.155).
		'posts_per_page' => $per > 0 ? $per : -1,
		'no_found_rows'  => true,
		'tax_query'      => stubli_photo_tax_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
		'meta_query'     => stubli_has_photos_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
	);
	if ( $cat ) {
		$args['cat'] = (int) $cat;
	}
	// A collection arranged by hand follows its owner's order; pins rest.
	$hand = $cat ? stubli_hand_ids( (int) $cat ) : null;
	if ( null !== $hand ) {
		$ids = $per > 0 ? array_slice( $hand, 0, $per ) : $hand;
		return new WP_Query(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'has_password'   => false, // Behind its password (0.2.155).
				'post__in'       => $ids ? $ids : array( 0 ),
				'orderby'        => 'post__in',
				'posts_per_page' => -1,
				'no_found_rows'  => true,
			)
		);
	}
	$pins = $cat ? stubli_pins( (int) $cat ) : array();
	if ( ! $pins ) {
		return new WP_Query( $args );
	}
	// Pinned posts lead the collection; the rest follow newest first.
	$args['post__not_in'] = $pins;
	$q                    = new WP_Query( $args );
	$top                  = get_posts(
		array(
			'post__in'       => $pins,
			'orderby'        => 'post__in',
			'post_status'    => 'publish',
			'has_password'   => false, // Behind its password (0.2.155).
			'posts_per_page' => count( $pins ),
		)
	);
	foreach ( $top as $t ) {
		$t->stubli_pinned = true;
	}
	$q->posts = array_merge( $top, $q->posts );
	if ( $per > 0 ) {
		$q->posts = array_slice( $q->posts, 0, $per );
	}
	$q->post_count = count( $q->posts );
	return $q;
}

/**
 * A collection arranged by hand (in the app): every post in the owner's
 * order, posts added since first (newest first). Null when the collection
 * isn't arranged by hand.
 *
 * @param int $cat Category ID.
 * @return int[]|null
 */
function stubli_hand_ids( $cat ) {
	$all = (array) get_option( 'stubli_hand', array() );
	if ( ! array_key_exists( (int) $cat, $all ) ) {
		return null;
	}
	$q    = new WP_Query(
		array(
			'post_type'      => 'post',
			'post_status'    => 'publish',
			'has_password'   => false, // Behind its password (0.2.155).
			'cat'            => (int) $cat,
			'posts_per_page' => 500,
			'fields'         => 'ids',
			'no_found_rows'  => true,
			'tax_query'      => stubli_photo_tax_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
			'meta_query'     => stubli_has_photos_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
		)
	);
	$ids  = array_map( 'intval', $q->posts );
	$kept = array_values( array_intersect( array_map( 'intval', (array) $all[ (int) $cat ] ), $ids ) );
	return array_merge( array_values( array_diff( $ids, $kept ) ), $kept );
}

/**
 * Posts pinned to the top of a collection (Arrange in the app), still there.
 *
 * @param int $cat Category ID.
 * @return int[]
 */
function stubli_pins( $cat ) {
	$all  = (array) get_option( 'stubli_pins', array() );
	$keep = array();
	foreach ( (array) ( $all[ $cat ] ?? array() ) as $id ) {
		$p = get_post( (int) $id );
		if ( $p && 'publish' === $p->post_status && '' === $p->post_password && has_category( (int) $cat, $p ) ) {
			$keep[] = (int) $id;
		}
	}
	return array_slice( $keep, 0, 3 );
}

/**
 * The newest photo post.
 *
 * @return WP_Post|null
 */
function stubli_latest_photo() {
	$l = stubli_latest_photos( 1 );
	return $l ? $l[0] : null;
}

/**
 * The newest few photo posts, for the Latest card.
 *
 * @param int $n How many.
 * @return WP_Post[]
 */
function stubli_latest_photos( $n = 3 ) {
	// The newest by date, whatever order the site lists its posts in: a post kept at the top (sticky) isn't the latest.
	$q = new WP_Query(
		array(
			'post_type'           => 'post',
			'post_status'         => 'publish',
			'has_password'        => false, // Behind its password (0.2.155).
			'posts_per_page'      => max( 1, (int) $n ),
			'no_found_rows'       => true,
			'ignore_sticky_posts' => true,
			'orderby'             => 'date',
			'order'               => 'DESC',
			'tax_query'           => stubli_photo_tax_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
			'meta_query'          => stubli_has_photos_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
		)
	);
	return $q->posts;
}

/**
 * The rest of this week's posts, for "and 4 more this week" under the Latest
 * card on a phone and the "This week" panel it opens (Celestine, 2 Nov 2026).
 *
 * @param WP_Post $first The post the Latest card shows.
 * @return array{count:int,posts:WP_Post[]}
 */
function stubli_latest_more( $first ) {
	$q      = new WP_Query(
		array(
			'post_type'      => 'post',
			'post_status'    => 'publish',
			'has_password'   => false, // Behind its password (0.2.155).
			'posts_per_page' => 50,
			'no_found_rows'  => true,
			'post__not_in'   => array( (int) $first->ID ), // phpcs:ignore WordPressVIPMinimum.Performance.WPQueryParams.PostNotIn_post__not_in -- one post.
			'date_query'     => array( array( 'after' => '7 days ago', 'inclusive' => true ) ),
			'tax_query'      => stubli_photo_tax_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
			'meta_query'     => stubli_has_photos_query(), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_query
		)
	);
	return array(
		'count' => count( $q->posts ),
		'posts' => $q->posts,
	);
}

/**
 * Photo attachment IDs of a post, in order.
 *
 * @param int $post_id Post ID.
 * @return int[]
 */
function stubli_photo_ids( $post_id ) {
	if ( stubli_has_plugin() ) {
		return \Stubli\Posts::photo_ids( $post_id );
	}
	$id = get_post_thumbnail_id( $post_id );
	return $id ? array( (int) $id ) : array();
}

/**
 * Fetch the photos of many posts, with their details, in one go before they are drawn (0.2.153, code audit
 * 20 Dec). Without it, each tile asks the database for its photo and the photo's details one at a time.
 *
 * @param WP_Post[]|int[] $posts Posts about to be drawn.
 */
function stubli_prime_photos( $posts ) {
	$ids = array();
	foreach ( (array) $posts as $post ) {
		$post_id = $post instanceof WP_Post ? (int) $post->ID : (int) $post;
		$ids     = array_merge( $ids, stubli_tile_ids( $post_id ) );
	}
	$ids = array_values( array_unique( array_filter( array_map( 'intval', $ids ) ) ) );
	if ( $ids ) {
		_prime_post_caches( $ids, false, true );
	}
}

/**
 * The post's collection.
 *
 * @param int $post_id Post ID.
 * @return WP_Term|null
 */
function stubli_post_collection( $post_id ) {
	foreach ( get_the_category( $post_id ) as $cat ) {
		if ( ! stubli_is_unsorted( $cat ) ) {
			return $cat;
		}
	}
	return null;
}

/**
 * "Dec 2024" on tiles.
 *
 * @param WP_Post $post Post.
 * @return string
 */
function stubli_short_date( $post ) {
	return wp_date( 'M Y', get_post_timestamp( $post ) );
}

/**
 * "today", "3 days ago" for two weeks, then the month (design §7.1: a quiet
 * spell never reads as "inactive for 94 days").
 *
 * @param WP_Post $post Post.
 * @return string
 */
function stubli_gentle_date( $post ) {
	$ts   = get_post_timestamp( $post );
	$days = (int) floor( ( time() - $ts ) / DAY_IN_SECONDS );
	if ( $days < 1 ) {
		return __( 'today', 'stubli' );
	}
	if ( 1 === $days ) {
		return __( 'yesterday', 'stubli' );
	}
	if ( $days < 14 ) {
		/* translators: %d: number of days */
		return sprintf( __( '%d days ago', 'stubli' ), $days );
	}
	return wp_date( 'M Y', $ts );
}

/**
 * A short label for a photo post.
 *
 * @param WP_Post $post Post.
 * @return string
 */
function stubli_post_label( $post ) {
	$title = trim( wp_strip_all_tags( get_the_title( $post ) ) );
	if ( '' !== $title ) {
		return $title;
	}
	$ids = stubli_photo_ids( $post->ID );
	$alt = $ids ? (string) get_post_meta( $ids[0], '_wp_attachment_image_alt', true ) : '';
	return '' !== $alt ? $alt : __( 'A photo', 'stubli' );
}

/**
 * Link to the "from your own Stubli" step.
 *
 * @param string $do  follow | comment | sign.
 * @param string $url The page it's about.
 * @return string
 */
function stubli_remote_url( $do, $url ) {
	return add_query_arg(
		array(
			'do'  => $do,
			'url' => rawurlencode( $url ),
		),
		home_url( '/from-your-stubli/' )
	);
}

/**
 * The HTML Stubli's own pieces may print: WordPress's post HTML plus the
 * SVG used by the logo, the app icon and the icons, buttons and images
 * with srcset. Data and aria attributes are allowed on every tag by WordPress.
 *
 * @return array For wp_kses().
 */
function stubli_allowed_html() {
	static $allowed = null;
	if ( null !== $allowed ) {
		return $allowed;
	}
	$shape   = array(
		'class'           => true,
		'style'           => true,
		'fill'            => true,
		'opacity'         => true,
		'stroke'          => true,
		'stroke-width'    => true,
		'stroke-linecap'  => true,
		'stroke-linejoin' => true,
		'transform'       => true,
		'mask'            => true,
	);
	$allowed = wp_kses_allowed_html( 'post' );
	$allowed['svg']     = $shape + array(
		'width'               => true,
		'height'              => true,
		'viewbox'             => true,
		'role'                => true,
		'focusable'           => true,
		'preserveaspectratio' => true,
		'xmlns'               => true,
	);
	$allowed['g']        = $shape;
	$allowed['defs']     = array();
	$allowed['mask']     = array( 'id' => true, 'x' => true, 'y' => true, 'width' => true, 'height' => true, 'maskunits' => true );
	$allowed['path']     = $shape + array( 'd' => true );
	$allowed['circle']   = $shape + array( 'cx' => true, 'cy' => true, 'r' => true );
	$allowed['ellipse']  = $shape + array( 'cx' => true, 'cy' => true, 'rx' => true, 'ry' => true );
	$allowed['rect']     = $shape + array( 'x' => true, 'y' => true, 'width' => true, 'height' => true, 'rx' => true, 'ry' => true );
	$allowed['line']     = $shape + array( 'x1' => true, 'y1' => true, 'x2' => true, 'y2' => true );
	$allowed['polyline'] = $shape + array( 'points' => true );
	$allowed['polygon']  = $shape + array( 'points' => true );
	$allowed['button']   = array( 'type' => true, 'disabled' => true );
	$allowed['time']     = array( 'datetime' => true );
	// The players of WordPress's [video] and [audio] shortcodes.
	$allowed['source']   = array( 'src' => true, 'type' => true );
	$allowed['img']      = array_merge(
		isset( $allowed['img'] ) ? $allowed['img'] : array(),
		array( 'srcset' => true, 'sizes' => true, 'loading' => true, 'decoding' => true, 'fetchpriority' => true )
	);
	// The attributes WordPress allows on all of its own tags, for the ones added here too.
	$global = array(
		'aria-describedby' => true,
		'aria-hidden'      => true,
		'aria-label'       => true,
		'aria-labelledby'  => true,
		'aria-live'        => true,
		'class'            => true,
		'data-*'           => true,
		'hidden'           => true,
		'id'               => true,
		'role'             => true,
		'style'            => true,
		'title'            => true,
	);
	foreach ( array( 'svg', 'g', 'defs', 'mask', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'button', 'time' ) as $tag ) {
		$allowed[ $tag ] += $global;
	}
	return $allowed;
}

/**
 * Inline SVG icons on a 24px grid, 1.7–1.8 stroke, round caps (design §18).
 *
 * @param string $name Icon name.
 * @param int    $size Pixel size.
 * @return string
 */
function stubli_icon( $name, $size = 18 ) {
	$paths = array(
		'book'    => '<path d="M12 6.5C10.3 5.2 7.9 4.5 4 4.5v14c3.9 0 6.3.7 8 2 1.7-1.3 4.1-2 8-2v-14c-3.9 0-6.3.7-8 2z"/><path d="M12 6.5v14"/>',
		'pen'     => '<path d="M15.5 4.5l4 4L9 19l-5 1 1-5z"/><path d="M13 7l4 4"/>',
		'mark'    => '<path d="M6.5 3.5h11v17L12 16.5l-5.5 4z"/>',
		'shelf'   => '<path d="M5 4v16M9 4v16M13.5 5l4 15M3 20h18"/>',
		'heart'   => '<path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/>',
		'place'   => '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
		'back'    => '<path d="M15 5l-7 7 7 7"/>',
		'chev'    => '<path d="M9 6l6 6-6 6"/>',
		'close'   => '<path d="M6 6l12 12M18 6L6 18"/>',
		'mail'    => '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7.5l7.5 6 7.5-6"/>',
		'stack'   => '<rect x="7" y="7" width="13" height="13" rx="3"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',
		'page'    => '<path d="M6 3.5h8l4 4v13H6z"/><path d="M9 11h6M9 15h4"/>',
		'link'    => '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
		'search'  => '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
		'pin'     => '<path d="M12 17v5"/><path d="M8 3h8l-1 6 3 4H6l3-4z"/>',
		'play'    => '<path d="M8 5v14l11-7z" fill="currentColor"/>',
		'eye'     => '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
		'expand'  => '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
	);
	if ( ! isset( $paths[ $name ] ) ) {
		return '';
	}
	return sprintf( '<svg class="st-icon" width="%1$d" height="%1$d" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">%2$s</svg>', (int) $size, $paths[ $name ] );
}

/**
 * The video behind a photo (a video's poster), or 0.
 *
 * @param int $photo_id Attachment ID.
 * @return int
 */
function stubli_video_for( $photo_id ) {
	return ( stubli_has_plugin() && method_exists( '\Stubli\Posts', 'video_for' ) ) ? \Stubli\Posts::video_for( $photo_id ) : 0;
}

/**
 * The smiling ü glyph (u = smile, umlaut = eyes).
 *
 * @param bool $wink Wink the right eye once.
 * @return string SVG inner markup.
 */
function stubli_glyph( $wink = false ) {
	return '<path d="M10.5 35.5V52a19.5 19.5 0 0 0 39 0V35.5" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/><circle cx="19" cy="15" r="6.2" fill="currentColor"/><circle' . ( $wink ? ' class="st-wink"' : '' ) . ' cx="41" cy="15" r="6.2" fill="currentColor"/>';
}

/**
 * The wordmark "stübli", one colour.
 *
 * @param bool $wink Wink once.
 * @return string
 */
function stubli_wordmark( $wink = false ) {
	// The logo at the top (the winking one) plays along on special days.
	if ( $wink && class_exists( '\\Stubli\\Seasonal' ) ) {
		$logo = \Stubli\Seasonal::logo();
		if ( $logo && '' !== $logo['html'] ) {
			return '<span class="st-wordmark stw stw-' . esc_attr( $logo['key'] ) . '" role="img" aria-label="Stubli" title="' . esc_attr( $logo['title'] ) . '">' . $logo['html'] . '</span>'; // Built from fixed parts in Seasonal::letters().
		}
	}
	$glyph = stubli_glyph( $wink );
	$title = '';
	return '<span class="st-wordmark" role="img" aria-label="Stubli"' . $title . '><span aria-hidden="true">st</span><svg class="st-wordmark-u" viewBox="0 0 60 80" aria-hidden="true" focusable="false">' . $glyph . '</svg><span aria-hidden="true">bli</span></span>';
}

/**
 * The app icon: the smiling ü cut out of a rounded square.
 *
 * @param int  $size Pixels.
 * @param bool $wink Wink once.
 * @return string
 */
function stubli_app_icon( $size = 40, $wink = false ) {
	static $n = 0;
	++$n;
	$id = 'st-icon-mask-' . $n;
	return sprintf(
		'<svg class="st-app-icon" width="%1$d" height="%1$d" viewBox="0 0 100 100" role="img" aria-label="Stubli"><defs><mask id="%2$s"><rect width="100" height="100" fill="#fff"/><g transform="translate(24.2 12.25) scale(0.86)" style="color:#000">%3$s</g></mask></defs><rect width="100" height="100" rx="24" fill="currentColor" mask="url(#%2$s)"/></svg>',
		(int) $size,
		esc_attr( $id ),
		stubli_glyph( $wink )
	);
}

/**
 * An escaped image address that also allows the local stand-in avatar
 * (an inline SVG data URI), which esc_url would drop.
 *
 * @param string $src Image URL.
 * @return string
 */
function stubli_img_src( $src ) {
	$src = (string) $src;
	if ( '' === $src || false !== strpos( $src, 'gravatar.com' ) ) {
		$src = 'data:image/svg+xml,' . rawurlencode( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#e6e1d8"/><circle cx="20" cy="16" r="7" fill="#c9c1b4"/><path d="M6 38c2-8 8-12 14-12s12 4 14 12z" fill="#c9c1b4"/></svg>' );
	}
	return $src;
}


/**
 * The owner's first name from the page's name, as the app's greeting reads it:
 * "Ana Keller" → "Ana", "Zoë's Café" → "Zoë". A longer name is likely a club or
 * shop ("Pink Pony Social Club"): then the whole name (found by the every-screen
 * check, 1 Nov: "Zoë's is still choosing the good ones").
 *
 * @param string $name Page name; defaults to the site's.
 * @return string
 */
function stubli_first_name( $name = null ) {
	$full = trim( wp_specialchars_decode( (string) ( null === $name ? get_bloginfo( 'name' ) : $name ), ENT_QUOTES ) );
	$d    = trim( (string) preg_replace( "/['’]s\\b.*$/u", '', $full ) );
	if ( '' === $d || count( preg_split( '/\\s+/u', $d ) ) > 2 ) {
		return $full;
	}
	return (string) strtok( $d, ' ' );
}

/**
 * A friendly empty state in Stubli's voice: the smiling ü (with a wink), one
 * line that changes each day, and for the owner a way to fill it.
 *
 * @param string $where journal | photos.
 * @return string
 */
function stubli_empty( $where ) {
	$name  = stubli_first_name();
	$name  = '' !== $name ? $name : __( 'They', 'stubli' );
	$owner = function_exists( 'stubli_is_owner' ) && stubli_is_owner();
	if ( 'journal' === $where ) {
		$lines = $owner ? array(
			__( 'Your journal is a blank page. One line about today is a fine start.', 'stubli' ),
			__( 'Nothing written yet. The best entries begin with an ordinary day.', 'stubli' ),
			__( 'Your first entry can be short. Future you will be glad you wrote it.', 'stubli' ),
		) : array(
			/* translators: %s: first name */
			sprintf( __( '%s\'s journal is still a blank page. Good stories take their time.', 'stubli' ), $name ),
			/* translators: %s: first name */
			sprintf( __( 'Nothing written yet. %s is probably out living the first entry.', 'stubli' ), $name ),
			/* translators: %s: first name */
			sprintf( __( 'The ink on %s\'s first entry is still drying. Come back soon.', 'stubli' ), $name ),
		);
		$cta = $owner ? array( home_url( '/app/#journal' ), __( 'Write your first entry', 'stubli' ) ) : null;
	} else {
		$lines = $owner ? array(
			__( 'Nothing in here yet. A photo from today would look lovely.', 'stubli' ),
			__( 'An empty shelf, waiting for its first photo.', 'stubli' ),
		) : array(
			/* translators: %s: first name */
			sprintf( __( 'No photos here yet. %s is still choosing the good ones.', 'stubli' ), $name ),
			/* translators: %s: first name */
			sprintf( __( 'This spot is saved for %s\'s next favourite photo.', 'stubli' ), $name ),
		);
		$cta = $owner ? array( home_url( '/app/#new' ), __( 'Post a photo', 'stubli' ) ) : null;
	}
	$line = $lines[ (int) wp_date( 'z' ) % count( $lines ) ];
	$out  = '<div class="st-empty"><svg class="st-empty-mark" viewBox="0 0 60 80" width="30" height="40" aria-hidden="true" focusable="false">' . stubli_glyph( true ) . '</svg><p>' . esc_html( $line ) . '</p>';
	if ( $cta ) {
		$out .= stubli_pill( $cta[0], $cta[1], 'quiet' );
	}
	return $out . '</div>';
}

/**
 * Whether this Stubli shows "Made with Stubli". Off unless the owner said
 * yes in setup or in Settings → Stubli (WordPress.org guideline 10).
 *
 * @return bool
 */
function stubli_credit_on() {
	return (bool) get_option( 'stubli_credit', 0 );
}

/**
 * A quiet invitation below the photos, for visitors: "Made with Stubli ·
 * Make your own". Never for the owner, never on stubli.app itself, and
 * only when the owner shows the credit.
 */
function stubli_make_your_own() {
	if ( ! stubli_credit_on() || stubli_is_owner() || ( class_exists( '\\Stubli\\Feedback' ) && \Stubli\Feedback::is_hub() ) ) {
		return;
	}
	$GLOBALS['stubli_own_shown'] = true; // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- own prefix.
	echo wp_kses( '<p class="st-own"><span>' . esc_html__( 'Made with', 'stubli' ) . ' ' . stubli_wordmark() . '</span> <span aria-hidden="true">·</span> <a href="https://stubli.app/welcome/?from=profile">' . esc_html__( 'Make your own', 'stubli' ) . '</a></p>', stubli_allowed_html() );
}

/**
 * Favourites as sections for the Favourites tab: ungrouped ones first, then
 * each group. Without the plugin, the old "Name | address" lines.
 *
 * @return array[] { group, items: { label, url, note, map } }
 */
function stubli_favourite_sections() {
	if ( class_exists( '\\Stubli\\Links' ) && method_exists( '\\Stubli\\Links', 'sections' ) ) {
		$out = \Stubli\Links::sections();
		foreach ( $out as &$sec ) {
			foreach ( $sec['items'] as &$i ) {
				$i['map'] = '' !== $i['url'] && \Stubli\Links::is_map( $i['url'] );
			}
			unset( $i );
		}
		unset( $sec );
		return $out;
	}
	$items = array();
	foreach ( preg_split( '/\r?\n/', (string) get_option( 'stubli_links', '' ) ) as $line ) {
		$parts = array_map( 'trim', explode( '|', $line, 2 ) );
		if ( 2 === count( $parts ) && '' !== $parts[0] && in_array( wp_parse_url( $parts[1], PHP_URL_SCHEME ), array( 'http', 'https' ), true ) ) {
			$items[] = array(
				'label' => $parts[0],
				'url'   => $parts[1],
				'note'  => '',
				'map'   => false,
			);
		}
	}
	return $items ? array(
		array(
			'group' => '',
			'items' => $items,
		),
	) : array();
}

/**
 * First letter of someone's name, shown in place of their picture when it no longer
 * loads (another site changed or took it down; theme 0.2.142, 2 Dec).
 *
 * @param string $name Name or address.
 * @return string
 */
function stubli_face_initial( $name ) {
	$name = preg_replace( '/^(https?:\/\/)?(www\.)?/i', '', trim( wp_strip_all_tags( (string) $name ) ) );
	return '' === $name ? '' : mb_strtoupper( mb_substr( $name, 0, 1 ) );
}

