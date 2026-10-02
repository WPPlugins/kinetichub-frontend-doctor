<?php
/**
 * Asset registration.
 *
 * Two files exist and only one of them is ever requested by a page:
 *
 *   assets/js/khfd-launcher.js   a few hundred bytes, enqueued for an
 *                                administrator who is browsing the frontend
 *   assets/js/khfd-runtime.js    the whole diagnostic engine, fetched by the
 *                                launcher's dynamic import on the first click
 *
 * The runtime is not registered with WordPress at all. It is not a dependency
 * of anything, nothing enqueues it, and its URL travels to the browser as one
 * string inside the launcher's boot data. That is what keeps "an administrator
 * browsing normally pays for nothing" a property of the code rather than a
 * promise in a readme.
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers and enqueues the plugin's assets.
 */
class KHFD_Assets {

	/** Handle of the frontend launcher script. */
	const LAUNCHER_HANDLE = 'khfd-launcher';

	/** Handle of the wp-admin dashboard stylesheet. */
	const ADMIN_STYLE_HANDLE = 'khfd-admin';

	/**
	 * The URL of the diagnostic runtime chunk.
	 *
	 * @return string
	 */
	public function runtime_url() {
		return add_query_arg( 'ver', KHFD_VERSION, KHFD_URL . 'assets/js/khfd-runtime.js' );
	}

	/**
	 * Enqueues the frontend launcher and the data it needs.
	 *
	 * Called only from the launcher controller, which has already established
	 * that there is an admin bar to hang the control off.
	 */
	public function enqueue_launcher() {
		wp_enqueue_script(
			self::LAUNCHER_HANDLE,
			KHFD_URL . 'assets/js/khfd-launcher.js',
			array(),
			KHFD_VERSION,
			true
		);

		wp_add_inline_script(
			self::LAUNCHER_HANDLE,
			'window.KHFD_BOOT=' . wp_json_encode( $this->boot_data() ) . ';',
			'before'
		);
	}

	/**
	 * Enqueues the dashboard stylesheet.
	 */
	public function enqueue_admin_style() {
		wp_enqueue_style(
			self::ADMIN_STYLE_HANDLE,
			KHFD_URL . 'admin/css/khfd-admin.css',
			array(),
			KHFD_VERSION
		);
	}

	/**
	 * Everything the launcher needs to know, and nothing it does not.
	 *
	 * There is no nonce here because there is no server-side action to
	 * authorise: the scanner never talks to WordPress. The capability check
	 * that decided to print this data at all is the whole of the access
	 * control, and it happened before a byte of this reached the page.
	 *
	 * This payload is printed on every frontend page an administrator views,
	 * whether or not they scan, so it carries the one sentence the launcher
	 * itself can show and nothing else. The runtime has its own English. The
	 * translated runtime strings are added only when a translation for this
	 * plugin is actually loaded - which the translation call just above it has
	 * already given WordPress the chance to do.
	 *
	 * @return array<string, mixed>
	 */
	public function boot_data() {
		$i18n = array(
			'failed' => __( 'Frontend Doctor could not start on this page.', 'kinetichub-frontend-doctor' ),
		);

		if ( is_textdomain_loaded( 'kinetichub-frontend-doctor' ) ) {
			require_once KHFD_PATH . 'includes/class-khfd-strings.php';
			$i18n = array_merge( $i18n, KHFD_Strings::runtime() );
		}

		return array(
			'runtime' => $this->runtime_url(),
			'version' => KHFD_VERSION,
			'i18n'    => $i18n,
		);
	}
}
