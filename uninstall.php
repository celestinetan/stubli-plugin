<?php
/**
 * Uninstall: remove Stubli's own tables, settings and comment pages. The
 * site's posts, journal, guest book page and photos are standard WordPress
 * content and are deliberately kept. Covers names from before 0.17 (og_) too.
 *
 * @package Stubli
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

global $wpdb;

foreach ( array( 'stubli_', 'og_' ) as $stubli_prefix ) {
	$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $wpdb->prefix . $stubli_prefix . 'items' ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.SchemaChange,WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- removes this plugin's own tables.
	$wpdb->query( $wpdb->prepare( 'DROP TABLE IF EXISTS %i', $wpdb->prefix . $stubli_prefix . 'follows' ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery.SchemaChange,WordPress.DB.DirectDatabaseQuery.DirectQuery,WordPress.DB.DirectDatabaseQuery.NoCaching -- removes this plugin's own tables.
	foreach ( array( 'accent', 'accent_hex', 'bio', 'bio_link', 'block_ai', 'blocked', 'break', 'defaults_applied', 'digest_email', 'digest_sent', 'digest_time', 'guestbook_page', 'invites', 'last_cron', 'links', 'look', 'mode', 'pronouns', 'push_subs', 'schema_version', 'setup_done', 'setup_open', 'setup_step', 'vapid', 'who_can_comment', 'migrating', 'flush_rules', 'tables_migrated', 'credit', 'legacy_api', 'archive', 'move_out', 'move_in', 'moved_to', 'moved_from', 'friends', 'friend_keys', 'their_bios', 'prompts', 'skills', 'skills_area', 'note_blocked', 'avatar', 'cover', 'coll_order', 'pins', 'firstday', 'support_note', 'invited', 'seasonal', 'demo', 'favourites', 'hello', 'hello_tries', 'library', 'lib_in', 'lib_borrowed', 'journal_topics', 'journal_topic_next', 'journal_pins', 'news', 'news_items', 'news_gone', 'news_pushed', 'feedback_inbox', 'feedback_last_copy', 'key_watch', 'letters_trusted', 'joined', 'ask_push', 'counts', 'counts_id', 'counts_last', 'counts_table', 'sync_running', 'friends_tidied', 'letters_read_marked', 'guest_sign', 'hand' ) as $stubli_option ) {
		delete_option( $stubli_prefix . $stubli_option );
	}
	wp_clear_scheduled_hook( $stubli_prefix . 'poll_follows' );
	wp_clear_scheduled_hook( $stubli_prefix . 'purge_removed' );
	wp_clear_scheduled_hook( $stubli_prefix . 'say_hello' );
	wp_clear_scheduled_hook( $stubli_prefix . 'news_fetch' );
	wp_clear_scheduled_hook( $stubli_prefix . 'counts_send' );
	wp_unschedule_hook( $stubli_prefix . 'comment_push' );
	$stubli_replies = get_posts(
		array(
			'post_type'   => array( $stubli_prefix . 'reply', $stubli_prefix . 'like', $stubli_prefix . 'note' ),
			'post_status' => 'any',
			'numberposts' => -1,
			'fields'      => 'ids',
		)
	);
	foreach ( $stubli_replies as $stubli_reply ) {
		wp_delete_post( $stubli_reply, true );
	}
}

// Tab colours (0.45.23 only) and short tab labels (0.45.24) of collections.
delete_metadata( 'term', 0, 'stubli_tab_colour', '', true );
delete_metadata( 'term', 0, 'stubli_tab_label', '', true );

// "Not now" on the automatic-updates reminder (0.63.2). Stubli's place in WordPress's own
// auto-update list is left to WordPress, which tidies it when the plugin is deleted.
delete_metadata( 'user', 0, 'stubli_auto_updates_later', '', true );

// Archives made with "Download everything".
$stubli_up = wp_upload_dir( null, false );
foreach ( (array) glob( trailingslashit( $stubli_up['basedir'] ) . 'stubli-export/*' ) as $stubli_file ) {
	wp_delete_file( $stubli_file );
}
