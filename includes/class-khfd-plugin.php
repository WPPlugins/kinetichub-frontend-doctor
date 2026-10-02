<?php
/**
 * Plugin coordinator.
 *
 * There is one decision in this file and it is the important one: nothing at
 * all is wired up unless the current user can run diagnostics. A visitor's
 * request leaves this constructor having registered no hooks, so there is no
 * later opportunity for a stray filter or a theme's `wp_footer` to pull any
 * part of the scanner into a page it has no business being on.
 *
 * The capability is read through KHFD_Capability rather than by calling
 * current_user_can() in several places, so that "who may use this" has exactly
 * one answer and the tests can assert against it.
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Loads the plugin and hands off to the admin or frontend controller.
 */
final class KHFD_Plugin {

	/**
	 * The single instance.
	 *
	 * @var KHFD_Plugin|null
	 */
	private static $instance = null;

	/**
	 * Returns the single plugin instance, creating it on first call.
	 * Hooked to plugins_loaded from the main plugin file.
	 *
	 * @return KHFD_Plugin
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Wires the launcher and the dashboard, and only for a user who may use them.
	 *
	 * The capability test is deferred to `init`, because at plugins_loaded the
	 * current user is not resolved yet on every request. `init` is early enough
	 * that both admin_menu and wp_enqueue_scripts are still ahead of us.
	 */
	private function __construct() {
		add_action( 'init', array( $this, 'boot' ) );
	}

	/**
	 * Registers everything the plugin does, once the current user is known.
	 */
	public function boot() {
		require_once KHFD_PATH . 'includes/class-khfd-capability.php';

		if ( ! KHFD_Capability::allowed() ) {
			return;
		}

		require_once KHFD_PATH . 'includes/class-khfd-assets.php';
		$assets = new KHFD_Assets();

		if ( is_admin() ) {
			require_once KHFD_PATH . 'includes/class-khfd-admin.php';
			new KHFD_Admin();
		} else {
			require_once KHFD_PATH . 'includes/class-khfd-launcher.php';
			new KHFD_Launcher( $assets );
		}
	}

	/** Prevent cloning the singleton. */
	private function __clone() {}
}
