<?php
/**
 * The frontend launcher.
 *
 * One admin-bar item and one small script. The item is a real link to the
 * dashboard, which is what it does when JavaScript has not loaded or has
 * failed; when the launcher script is running it intercepts the click and
 * mounts the scanner in place instead. That ordering matters - the control is
 * keyboard reachable and meaningful before any of our code runs, rather than
 * being an empty element waiting to be brought to life.
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Adds the "Scan This Page" control to the frontend admin bar.
 */
class KHFD_Launcher {

	/** The admin-bar node id, which is also the launcher's DOM hook. */
	const NODE_ID = 'khfd-scan';

	/**
	 * Shared asset service.
	 *
	 * @var KHFD_Assets
	 */
	private $assets;

	/**
	 * Wires the admin-bar node and the script that gives it behaviour.
	 *
	 * @param KHFD_Assets $assets Asset service.
	 */
	public function __construct( KHFD_Assets $assets ) {
		$this->assets = $assets;

		add_action( 'admin_bar_menu', array( $this, 'add_node' ), 100 );
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue' ) );
	}

	/**
	 * Adds the admin-bar node.
	 *
	 * @param WP_Admin_Bar $bar The admin bar.
	 */
	public function add_node( $bar ) {
		if ( is_admin() ) {
			return;
		}

		$bar->add_node(
			array(
				'id'    => self::NODE_ID,
				'title' => esc_html__( 'Scan This Page', 'kinetichub-frontend-doctor' ),
				'href'  => admin_url( 'tools.php?page=' . KHFD_MENU_SLUG ),
				'meta'  => array(
					'title' => esc_attr__( 'Run KineticHub Frontend Doctor on this page', 'kinetichub-frontend-doctor' ),
					'class' => 'khfd-launcher',
				),
			)
		);
	}

	/**
	 * Enqueues the launcher, but only where there is an admin bar to attach to.
	 *
	 * With the admin bar hidden there is no control to enhance, so the script
	 * would be bytes with nothing to do. An administrator who has turned the
	 * bar off runs a scan from the dashboard's Scan Homepage button instead.
	 */
	public function enqueue() {
		if ( ! is_admin_bar_showing() ) {
			return;
		}

		$this->assets->enqueue_launcher();
	}
}
