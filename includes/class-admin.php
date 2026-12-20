<?php
/**
 * A simple Settings → Stubli screen in wp-admin, until the app's own
 * Settings screen exists.
 *
 * @package Stubli
 */

namespace Stubli;

defined( 'ABSPATH' ) || exit;

/**
 * Lets the owner change Stubli's privacy and comment settings from the
 * dashboard. Uses the same Settings class as the REST API.
 */
class Admin {

	const PAGE = 'stubli';

	/**
	 * Register hooks.
	 */
	public static function init() {
		add_action( 'admin_menu', array( self::class, 'menu' ) );
		add_action( 'admin_post_stubli_save_settings', array( self::class, 'save' ) );
		add_action( 'admin_post_stubli_auto_updates', array( self::class, 'auto_updates_answer' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( STUBLI_PLUGIN_FILE ), array( self::class, 'action_link' ) );
	}

	/**
	 * Add the menu item.
	 */
	public static function menu() {
		add_options_page( __( 'Stubli', 'stubli' ), __( 'Stubli', 'stubli' ), 'manage_options', self::PAGE, array( self::class, 'render' ) );
	}

	/**
	 * "Settings" link on the Plugins screen.
	 *
	 * @param string[] $links Links.
	 * @return string[]
	 */
	public static function action_link( $links ) {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=' . self::PAGE ) ) . '">' . esc_html__( 'Settings', 'stubli' ) . '</a>' );
		return $links;
	}

	/** User meta: until when the owner said "Not now" to the auto-update reminder (a timestamp). */
	const AUTO_LATER = 'stubli_auto_updates_later';

	/** How long "Not now" hides the reminder: 90 days. */
	const AUTO_LATER_FOR = 7776000;

	/**
	 * Whether WordPress updates Stubli by itself (0.63.2, Celestine 18 Dec).
	 *
	 * 'on'  : automatic updates are on for Stubli, by the owner or forced on by the host.
	 * 'off' : they are off, and the owner could turn them on here.
	 * 'n/a' : not ours to suggest: WordPress.com manages updates itself (on there by default for
	 *         plugins from the directory), the host has turned automatic updates off or hidden them,
	 *         or this user can't update plugins.
	 *
	 * @return string
	 */
	public static function auto_updates() {
		if ( ! current_user_can( 'update_plugins' ) ) {
			return 'n/a';
		}
		if ( ( defined( 'IS_ATOMIC' ) && IS_ATOMIC ) || defined( 'WPCOMSH_VERSION' ) ) {
			return 'n/a';
		}
		if ( ! function_exists( 'wp_is_auto_update_enabled_for_type' ) ) {
			require_once ABSPATH . 'wp-admin/includes/update.php';
		}
		if ( ! wp_is_auto_update_enabled_for_type( 'plugin' ) ) {
			return 'n/a';
		}
		$file   = plugin_basename( STUBLI_PLUGIN_FILE );
		$forced = wp_is_auto_update_forced_for_item(
			'plugin',
			null,
			(object) array(
				'plugin' => $file,
				'slug'   => 'stubli',
			)
		);
		if ( null !== $forced ) {
			return $forced ? 'on' : 'n/a';
		}
		return in_array( $file, (array) get_site_option( 'auto_update_plugins', array() ), true ) ? 'on' : 'off';
	}

	/**
	 * Whether to show the reminder: automatic updates off and no recent "Not now".
	 *
	 * @return bool
	 */
	public static function show_auto_reminder() {
		return 'off' === self::auto_updates() && (int) get_user_meta( get_current_user_id(), self::AUTO_LATER, true ) < time();
	}

	/**
	 * The owner's answer to the reminder: turn automatic updates on for Stubli, the same way
	 * Plugins → Enable auto-updates does, or hide the reminder for 90 days. Stubli never turns
	 * them on without this tap.
	 */
	public static function auto_updates_answer() {
		if ( ! current_user_can( 'update_plugins' ) ) {
			wp_die( esc_html__( 'Only the site owner can change this.', 'stubli' ), '', array( 'response' => 403 ) );
		}
		check_admin_referer( 'stubli_auto_updates' );
		$answer = isset( $_POST['answer'] ) ? sanitize_key( wp_unslash( $_POST['answer'] ) ) : '';
		$back   = admin_url( 'options-general.php?page=' . self::PAGE );
		if ( 'on' === $answer && 'off' === self::auto_updates() ) {
			$file   = plugin_basename( STUBLI_PLUGIN_FILE );
			$list   = (array) get_site_option( 'auto_update_plugins', array() );
			$list[] = $file;
			update_site_option( 'auto_update_plugins', array_values( array_unique( $list ) ) );
			$back = add_query_arg( 'autoupdates', 'on', $back );
		} elseif ( 'later' === $answer ) {
			update_user_meta( get_current_user_id(), self::AUTO_LATER, time() + self::AUTO_LATER_FOR );
		}
		wp_safe_redirect( $back );
		exit;
	}

	/**
	 * The reminder itself, at the top of Settings → Stubli.
	 */
	private static function auto_reminder() {
		if ( isset( $_GET['autoupdates'] ) && 'on' === self::auto_updates() ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			echo '<div class="notice notice-success is-dismissible"><p>' . esc_html__( 'Automatic updates are on for Stubli.', 'stubli' ) . '</p></div>';
			return;
		}
		if ( ! self::show_auto_reminder() ) {
			return;
		}
		?>
		<div class="notice notice-info stubli-auto-updates">
			<p><?php esc_html_e( 'Stubli can update itself, so you always have the newest fixes.', 'stubli' ); ?></p>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="margin:0 0 10px">
				<input type="hidden" name="action" value="stubli_auto_updates">
				<?php wp_nonce_field( 'stubli_auto_updates' ); ?>
				<button type="submit" name="answer" value="on" class="button button-primary"><?php esc_html_e( 'Turn on automatic updates', 'stubli' ); ?></button>
				<button type="submit" name="answer" value="later" class="button"><?php esc_html_e( 'Not now', 'stubli' ); ?></button>
			</form>
		</div>
		<?php
	}

	/**
	 * Render the screen.
	 */
	public static function render() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$s     = Settings::get();
		$saved = isset( $_GET['saved'] ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$row   = static function ( $name, $label, $help, $checked ) {
			printf(
				'<tr><th scope="row">%2$s</th><td><label><input type="checkbox" name="%1$s" value="1" %4$s> %3$s</label></td></tr>',
				esc_attr( $name ),
				esc_html( $label ),
				esc_html( $help ),
				checked( $checked, true, false )
			);
		};
		?>
		<div class="wrap">
			<h1><?php esc_html_e( 'Stubli', 'stubli' ); ?></h1>
			<?php if ( $saved ) : ?>
				<div class="notice notice-success is-dismissible"><p><?php esc_html_e( 'Saved.', 'stubli' ); ?></p></div>
			<?php endif; ?>
			<?php self::auto_reminder(); ?>
			<?php
			$helper = isset( $_GET['helper'] ) ? sanitize_key( wp_unslash( $_GET['helper'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			if ( 'ok' === $helper && Helper::active() ) :
				?>
				<div class="notice notice-success is-dismissible"><p><?php esc_html_e( 'Webmention is on. Comments can now travel between sites.', 'stubli' ); ?></p></div>
			<?php elseif ( ! Helper::active() ) : ?>
				<div class="notice notice-warning">
					<p><strong><?php esc_html_e( 'One piece is missing', 'stubli' ); ?></strong> · <?php esc_html_e( 'Comments and guest book entries travel between sites with the free Webmention plugin from WordPress.org.', 'stubli' ); ?></p>
					<?php if ( $helper ) : ?>
						<p><?php /* translators: %s: link to the Plugins screen */ printf( esc_html__( 'That didn\'t work here. You can add it yourself: %s.', 'stubli' ), '<a href="' . esc_url( Helper::manual_url() ) . '">' . esc_html__( 'open Webmention in Plugins', 'stubli' ) . '</a>' ); ?></p>
					<?php endif; ?>
					<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>" style="margin:0 0 10px">
						<input type="hidden" name="action" value="stubli_add_webmention">
						<?php wp_nonce_field( 'stubli_add_webmention' ); ?>
						<button type="submit" class="button button-primary"><?php echo esc_html( 'installed' === Helper::state() ? __( 'Switch on Webmention', 'stubli' ) : __( 'Add Webmention', 'stubli' ) ); ?></button>
					</form>
				</div>
			<?php endif; ?>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="stubli_save_settings">
				<?php wp_nonce_field( 'stubli_save_settings' ); ?>
				<h2><?php esc_html_e( 'Look', 'stubli' ); ?></h2>
				<table class="form-table" role="presentation">
					<?php
					if ( 'stubli' === get_option( 'stylesheet' ) ) {
						echo '<tr><th scope="row">' . esc_html__( 'Stubli look', 'stubli' ) . '</th><td>' . esc_html__( 'Your site uses the Stubli theme.', 'stubli' ) . '</td></tr>';
					} else {
						$row( 'look', __( 'Stubli look', 'stubli' ), __( 'Show your site in the Stubli design (recommended). Turn off to keep your current theme.', 'stubli' ), $s['look'] );
					}
					$row( 'credit', __( 'Made with Stubli', 'stubli' ), __( 'Show a small "Made with Stubli · Make your own" line below your photos and in your footer, so visitors can find out how to get their own. Off unless you turn it on.', 'stubli' ), $s['credit'] );
					$row( 'news', __( 'News from Stubli', 'stubli' ), __( 'A short note now and then about new features and safety updates. Your Stubli checks stubli.app once a day and sends nothing about you or your visitors.', 'stubli' ), $s['news'] );
					$row( 'counts', __( 'Anonymous counts', 'stubli' ), __( 'Help make Stubli better. Once a week, your site tells stubli.app which versions it runs and which parts of Stubli are on, with rough counts like "1-5 posts this week". Nothing that says who you are, who your people are or what you share. Off unless you turn it on.', 'stubli' ), $s['counts'] );
					?>
				</table>
				<h2><?php esc_html_e( 'Privacy', 'stubli' ); ?></h2>
				<table class="form-table" role="presentation">
					<?php
					$row( 'search_engines', __( 'Search engines', 'stubli' ), __( 'Let Google and other search engines find this site', 'stubli' ), $s['search_engines'] );
					$row( 'block_ai', __( 'AI crawlers', 'stubli' ), __( 'Ask AI crawlers to stay away (a request respectable bots honour)', 'stubli' ), $s['block_ai'] );
					?>
				</table>
				<h2><?php esc_html_e( 'Comments and guest book', 'stubli' ); ?></h2>
				<table class="form-table" role="presentation">
					<?php $row( 'on_break', __( 'Take a break', 'stubli' ), __( 'Pause comments and the guest book. Nothing is deleted.', 'stubli' ), $s['on_break'] ); ?>
					<tr>
						<th scope="row"><?php esc_html_e( 'Who can comment and sign', 'stubli' ); ?></th>
						<td>
							<label><input type="radio" name="who_can_comment" value="friends_of_friends" <?php checked( $s['who_can_comment'], 'friends_of_friends' ); ?>> <?php esc_html_e( 'People you follow and people they follow show straight away; everyone else waits for your OK', 'stubli' ); ?></label><br>
							<label><input type="radio" name="who_can_comment" value="following" <?php checked( $s['who_can_comment'], 'following' ); ?>> <?php esc_html_e( 'Only people you follow show straight away', 'stubli' ); ?></label>
						</td>
					</tr>
					<?php $row( 'guest_sign', __( 'Visitors without a Stubli', 'stubli' ), __( 'Let them sign your guest book with a name and a message. Each entry waits for your OK.', 'stubli' ), $s['guest_sign'] ); ?>
				</table>
				<h2><?php esc_html_e( 'Your profile', 'stubli' ); ?></h2>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="og-pronouns"><?php esc_html_e( 'Pronouns', 'stubli' ); ?></label></th>
						<td><input id="og-pronouns" type="text" name="pronouns" value="<?php echo esc_attr( $s['pronouns'] ); ?>" maxlength="30" class="regular-text"><p class="description"><?php esc_html_e( 'Optional, shown next to your name. Leave empty to show nothing.', 'stubli' ); ?></p></td>
					</tr>
					<tr>
						<th scope="row"><label for="og-bio"><?php esc_html_e( 'Bio', 'stubli' ); ?></label></th>
						<td><textarea id="og-bio" name="bio" rows="3" maxlength="160" class="large-text"><?php echo esc_textarea( (string) get_option( 'stubli_bio', '' ) ); ?></textarea><p class="description"><?php esc_html_e( 'A few lines about you, shown on your profile card. Links and places go in your Favourites.', 'stubli' ); ?></p></td>
					</tr>
					<tr>
						<th scope="row"><?php esc_html_e( 'Favourites', 'stubli' ); ?></th>
						<td><p><a href="<?php echo esc_url( home_url( '/app/#links' ) ); ?>"><?php esc_html_e( 'Edit your favourites in the Stubli app', 'stubli' ); ?></a></p><p class="description"><?php esc_html_e( 'Places, shops, websites: with an optional note and groups. They show in the Favourites tab on your page.', 'stubli' ); ?></p></td>
					</tr>
				</table>
				<?php if ( Feedback::is_hub() ) : ?>
					<h2><?php esc_html_e( 'Feedback', 'stubli' ); ?></h2>
					<table class="form-table" role="presentation">
						<tr>
							<th scope="row"><label for="og-fb-inbox"><?php esc_html_e( 'Email copies to', 'stubli' ); ?></label></th>
							<td>
								<input id="og-fb-inbox" type="email" name="feedback_inbox" value="<?php echo esc_attr( (string) get_option( Feedback::INBOX_OPTION, '' ) ); ?>" placeholder="hello@stubli.app" class="regular-text">
								<p class="description"><?php esc_html_e( 'Every feedback note is kept under Feedback and a copy is emailed here. Empty: hello@stubli.app.', 'stubli' ); ?></p>
								<?php
								$last = Feedback::last_copy();
								if ( $last ) {
									$when = wp_date( get_option( 'date_format' ) . ' ' . get_option( 'time_format' ), (int) $last['at'] );
									echo '<p class="description">' . esc_html(
										! empty( $last['ok'] )
											/* translators: 1: date and time, 2: email address */
											? sprintf( __( 'Last copy: handed to the mail server %1$s, to %2$s.', 'stubli' ), $when, (string) $last['to'] )
											/* translators: 1: date and time, 2: email address, 3: error */
											: sprintf( __( 'Last copy: not sent %1$s, to %2$s: %3$s', 'stubli' ), $when, (string) $last['to'], (string) $last['error'] )
									) . '</p>';
								}
								?>
							</td>
						</tr>
					</table>
				<?php endif; ?>
				<?php submit_button( __( 'Save settings', 'stubli' ) ); ?>
			</form>
			<hr>
			<?php HostCheck::render(); ?>
		</div>
		<?php
	}

	/**
	 * Save the form.
	 */
	public static function save() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Only the site owner can change these settings.', 'stubli' ), '', array( 'response' => 403 ) );
		}
		check_admin_referer( 'stubli_save_settings' );
		// phpcs:disable WordPress.Security.NonceVerification.Missing -- checked above.
		$changes = array(
				'search_engines'  => ! empty( $_POST['search_engines'] ),
				'credit'          => ! empty( $_POST['credit'] ),
				'news'            => ! empty( $_POST['news'] ),
				'counts'          => ! empty( $_POST['counts'] ),
				'block_ai'        => ! empty( $_POST['block_ai'] ),
				'on_break'        => ! empty( $_POST['on_break'] ),
				'guest_sign'      => ! empty( $_POST['guest_sign'] ),
				'who_can_comment' => isset( $_POST['who_can_comment'] ) ? sanitize_key( wp_unslash( $_POST['who_can_comment'] ) ) : 'friends_of_friends',
				'pronouns'        => isset( $_POST['pronouns'] ) ? sanitize_text_field( wp_unslash( $_POST['pronouns'] ) ) : '',
		);
		if ( 'stubli' !== get_option( 'stylesheet' ) ) {
			$changes['look'] = ! empty( $_POST['look'] );
		}
		Settings::update( $changes );
		if ( Feedback::is_hub() && isset( $_POST['feedback_inbox'] ) ) {
			$inbox = sanitize_email( wp_unslash( $_POST['feedback_inbox'] ) );
			update_option( Feedback::INBOX_OPTION, is_email( $inbox ) ? $inbox : '', false );
		}
		update_option( 'stubli_bio', isset( $_POST['bio'] ) ? mb_substr( sanitize_textarea_field( wp_unslash( $_POST['bio'] ) ), 0, 160 ) : '' );
		// phpcs:enable
		wp_safe_redirect( admin_url( 'options-general.php?page=' . self::PAGE . '&saved=1' ) );
		exit;
	}
}
