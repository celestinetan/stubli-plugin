<?php
/**
 * A new WordPress.com site stays behind WordPress.com's "Coming soon" page until its owner launches it (0.88.0).
 *
 * The app works all the same, so an owner can post for days without knowing that visitors see nothing. While the
 * site is hidden, a card on Home says so, and it goes by itself once the site is launched.
 *
 * Launching at WordPress.com also lets search engines in. Someone who chose "Keep out of search engines" in Stubli
 * keeps that choice.
 *
 * @package Stubli
 */

namespace Stubli;

defined( 'ABSPATH' ) || exit;

/**
 * Hidden until launched.
 */
class Launch {

	/** WordPress.com's own switch: 1 while visitors see its Coming soon page. */
	const SWITCH = 'wpcom_public_coming_soon';

	/** Set while the site is hidden and its owner chose to stay out of search engines. */
	const KEEP = 'stubli_launch_keep_out';

	/**
	 * Hooks.
	 */
	public static function init() {
		// WordPress.com may change its two settings in either order, so both are listened to.
		add_action( 'update_option_' . self::SWITCH, array( self::class, 'settle' ), 20, 0 );
		add_action( 'update_option_blog_public', array( self::class, 'settle' ), 20, 0 );
	}

	/**
	 * Whether visitors see WordPress.com's Coming soon page instead of the site.
	 *
	 * @return bool
	 */
	public static function is_hidden() {
		return 1 === (int) get_option( self::SWITCH, 0 );
	}

	/**
	 * For the app, each time it opens or comes back into view: is the site hidden? Notes the search choice while it is.
	 *
	 * @return bool
	 */
	public static function check() {
		if ( ! self::is_hidden() ) {
			self::settle();
			// The site was launched and nothing touched the choice: from here on it's the owner's to change anywhere.
			if ( get_option( self::KEEP ) ) {
				delete_option( self::KEEP );
			}
			return false;
		}
		self::note();
		return true;
	}

	/**
	 * Remember "Keep out of search engines" while the site is hidden. Before setup is finished it isn't a choice yet.
	 */
	public static function note() {
		if ( self::is_hidden() && get_option( 'stubli_setup_done' ) && ! (int) get_option( 'blog_public', 1 ) && ! get_option( self::KEEP ) ) {
			update_option( self::KEEP, 1, true );
		}
	}

	/**
	 * The owner let search engines in, in Stubli: nothing to keep.
	 */
	public static function forget() {
		delete_option( self::KEEP );
	}

	/**
	 * Just launched: if launching let search engines in against the owner's choice, put the choice back. Once.
	 */
	public static function settle() {
		if ( self::is_hidden() || ! get_option( self::KEEP ) || 1 !== (int) get_option( 'blog_public', 1 ) ) {
			return;
		}
		delete_option( self::KEEP );
		update_option( 'blog_public', 0 );
	}
}
