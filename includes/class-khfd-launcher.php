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

		// The icon is for WordPress's phone-width admin bar, where every item is
		// a 52px icon and its label is hidden visually (core's .ab-label) but
		// still names the link. On a wider screen the icon is hidden and the
		// item reads as text, as it always has.
		$bar->add_node(
			array(
				'id'    => self::NODE_ID,
				'title' => '<span class="ab-icon" aria-hidden="true"></span><span class="ab-label">' . esc_html__( 'Scan This Page', 'kinetichub-frontend-doctor' ) . '</span>',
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

		// Attached to core's own admin-bar stylesheet: printed only where that
		// is, after it in the cascade, and without a request of its own.
		wp_add_inline_style( 'admin-bar', self::css() );
	}

	/**
	 * The admin-bar rules for the node.
	 *
	 * At 782px and below WordPress hides every top-level item it does not know
	 * (`#wp-toolbar > ul > li { display: none }`), which in 1.0.0 took Scan This
	 * Page off every phone. This brings the item back as one more 52px icon,
	 * drawn as a mask in the bar's own text colour so it follows the admin
	 * colour scheme and the hover state like core's icons do.
	 *
	 * @return string CSS.
	 */
	public static function css() {
		$id   = '#wpadminbar #wp-admin-bar-' . self::NODE_ID;
		$mark = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cmask id='m'%3E%3Crect width='48' height='48' fill='%23fff'/%3E%3Ccircle cx='32' cy='31.5' r='12.7'/%3E%3C/mask%3E%3Cg fill='none' stroke='%23000' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cg mask='url(%23m)'%3E%3Crect x='3.5' y='5.5' width='28' height='26' rx='4.8'/%3E%3Cpath d='M1.5 23.5h6.1l2.9-6.8 3.6 13.8 3.1-9.4 2.3 2.4h2.4'/%3E%3C/g%3E%3Ccircle cx='32' cy='31.5' r='10'/%3E%3Cpath d='M32 17v2.7M32 43.3V46M17.5 31.5h2.7M43.8 31.5h2.7'/%3E%3C/g%3E%3Ccircle cx='32' cy='31.5' r='3.4'/%3E%3C/svg%3E\") center/contain no-repeat";

		return $id . ' .ab-icon{display:none}'
			. '@media screen and (max-width:782px){'
			. '#wpadminbar li#wp-admin-bar-' . self::NODE_ID . '{display:block}'
			. $id . '>.ab-item{width:52px;padding:0}'
			. $id . ' .ab-icon{display:block;width:52px;height:46px;margin:0}'
			. $id . ' .ab-icon:before{content:"";display:block;width:30px;height:30px;margin:8px auto 0;background-color:currentColor;-webkit-mask:' . $mark . ';mask:' . $mark . '}'
			. '}';
	}
}
