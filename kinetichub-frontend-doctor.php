<?php
/**
 * Plugin Name:       KineticHub Frontend Doctor – Layout Debugger
 * Plugin URI:        https://getkinetichub.com/plugins/kinetichub-frontend-doctor/
 * Description:       Find what's breaking your WordPress layout: the element, the CSS behind it and where it came from. Read-only; nothing loads for visitors.
 * Version:           1.1.0
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * Author:            KineticHub
 * Author URI:        https://getkinetichub.com/
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       kinetichub-frontend-doctor
 * Domain Path:       /languages
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'KHFD_VERSION', '1.1.0' );
define( 'KHFD_FILE', __FILE__ );
define( 'KHFD_PATH', plugin_dir_path( __FILE__ ) );
define( 'KHFD_URL', plugin_dir_url( __FILE__ ) );
define( 'KHFD_BASENAME', plugin_basename( __FILE__ ) );

/**
 * The capability that gates every part of this plugin.
 *
 * Declared once, as a constant, so that the launcher, the asset registration,
 * the dashboard and the tests all read the same value rather than four
 * copies of the same string that can drift apart.
 */
define( 'KHFD_CAPABILITY', 'manage_options' );

/** The wp-admin screen slug. */
define( 'KHFD_MENU_SLUG', 'kinetichub-frontend-doctor' );

require_once KHFD_PATH . 'includes/class-khfd-plugin.php';

add_action( 'plugins_loaded', array( 'KHFD_Plugin', 'instance' ) );
