<?php
/**
 * The one answer to "who may run a diagnostic".
 *
 * `manage_options` is the capability, and it is deliberately not filterable in
 * 1.0. A frontend scanner mounts a debugging interface over a live site and
 * reads every element on the page; widening that to editors or shop managers is
 * a decision that wants evidence behind it, not a filter that a theme can flip
 * without anybody noticing.
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Capability gate.
 */
final class KHFD_Capability {

	/**
	 * Whether the current user may use Frontend Doctor.
	 *
	 * @return bool
	 */
	public static function allowed() {
		return is_user_logged_in() && current_user_can( KHFD_CAPABILITY );
	}
}
