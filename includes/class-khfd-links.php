<?php
/**
 * Every URL this plugin points a human at.
 *
 * One file, because a destination that is written down in three templates is
 * three destinations the day one of them is corrected. The dashboard asks this
 * class for a link; it does not know a domain.
 *
 * Where a page lives and whether it is there are two questions, which is why
 * this class has a second method: `url()` answers the first and `published()`
 * the second. The dashboard renders a resource as a real link only when both
 * agree, so a page that is not live is presented as what it is rather than as
 * a link into a 404.
 *
 * The documentation page and the product page are both live. A page written
 * down here before it goes up stays out of PUBLISHED until it does; that is
 * the entire change, and nothing else in the plugin knows the difference.
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The plugin's external destinations.
 */
class KHFD_Links {

	/**
	 * Where each page lives.
	 *
	 * @var array<string, string>
	 */
	const URLS = array(
		'home'    => 'https://getkinetichub.com/',
		'docs'    => 'https://getkinetichub.com/docs/kinetichub-frontend-doctor/',
		'product' => 'https://getkinetichub.com/plugins/kinetichub-frontend-doctor/',
	);

	/**
	 * The keys whose pages are actually live.
	 *
	 * All three are. A key missing from this list renders on the dashboard as
	 * a card that says the page is not published yet, rather than as a link
	 * that would land on nothing.
	 *
	 * @var array<int, string>
	 */
	const PUBLISHED = array( 'home', 'docs', 'product' );

	/**
	 * The URL for a key.
	 *
	 * @param string $key One of the keys in URLS.
	 * @return string The URL, or an empty string for a key that has none.
	 */
	public static function url( $key ) {
		return isset( self::URLS[ $key ] ) ? self::URLS[ $key ] : '';
	}

	/**
	 * Whether the page behind a key exists today.
	 *
	 * @param string $key One of the keys in URLS.
	 * @return bool
	 */
	public static function published( $key ) {
		return in_array( $key, self::PUBLISHED, true );
	}

	/**
	 * The attributes an external link needs, ready to print.
	 *
	 * `noopener` because the link opens a new tab; `external` so that a screen
	 * reader's link list distinguishes it; the title attribute is deliberately
	 * absent, because the visible text already says where it goes.
	 *
	 * @return array<string, string>
	 */
	public static function target_attributes() {
		return array(
			'target' => '_blank',
			'rel'    => 'noopener noreferrer external',
		);
	}
}
