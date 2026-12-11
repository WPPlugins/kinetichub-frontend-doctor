<?php
/**
 * The wp-admin screen.
 *
 * One page under Tools, because this is a diagnostic instrument rather than a
 * feature with settings. There is nothing here to configure: the plugin stores
 * no options, keeps no history and writes nothing to the database, so the page
 * exists to say what the five checks are, which of them can run today, and how
 * to run them.
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers and renders the Frontend Doctor dashboard.
 */
class KHFD_Admin {

	/**
	 * The page hook returned by add_submenu_page.
	 *
	 * @var string|false
	 */
	private $hook = false;

	/**
	 * Wires the menu entry and the screen's stylesheet.
	 */
	public function __construct() {
		add_action( 'admin_menu', array( $this, 'add_page' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue' ) );
		add_filter( 'plugin_action_links_' . KHFD_BASENAME, array( $this, 'action_links' ) );
	}

	/**
	 * Puts the first step on the Plugins screen, where a new install is.
	 *
	 * After activation the plugin row is all a new user is looking at, and the
	 * dashboard is two menus away under Tools. One link to it, ahead of
	 * Deactivate; nothing is redirected and nothing is stored.
	 *
	 * @param array<string, string> $links The row's action links.
	 * @return array<string, string>
	 */
	public function action_links( $links ) {
		$start = sprintf(
			'<a href="%s">%s</a>',
			esc_url( admin_url( 'tools.php?page=' . KHFD_MENU_SLUG ) ),
			esc_html__( 'Get started', 'kinetichub-frontend-doctor' )
		);

		return array_merge( array( 'khfd-start' => $start ), (array) $links );
	}

	/**
	 * Adds the Tools submenu entry.
	 *
	 * The menu title carries the product mark, because Tools is where a site
	 * keeps the things it did not choose - importers, exporters, site health -
	 * and a diagnostic instrument that looks like one more of them is one more
	 * of them. WordPress prints a submenu title as markup, so this is the
	 * supported way in; the image is the small variant of the approved symbol,
	 * drawn as flat strokes for exactly this size, and its dimensions are on
	 * the tag so that nothing has to load a stylesheet on every admin screen
	 * to place sixteen pixels.
	 */
	public function add_page() {
		$mark = sprintf(
			'<img src="%s" alt="" width="16" height="16" style="width:16px;height:16px;vertical-align:text-bottom;margin-right:7px" />',
			esc_url( KHFD_URL . 'assets/img/khfd-mark.svg' )
		);

		$this->hook = add_submenu_page(
			'tools.php',
			__( 'KineticHub Frontend Doctor', 'kinetichub-frontend-doctor' ),
			$mark . esc_html__( 'Frontend Doctor', 'kinetichub-frontend-doctor' ),
			KHFD_CAPABILITY,
			KHFD_MENU_SLUG,
			array( $this, 'render' )
		);
	}

	/**
	 * Enqueues the dashboard stylesheet on the dashboard only.
	 *
	 * @param string $hook_suffix Current admin page.
	 */
	public function enqueue( $hook_suffix ) {
		if ( $hook_suffix !== $this->hook ) {
			return;
		}

		require_once KHFD_PATH . 'includes/class-khfd-assets.php';
		$assets = new KHFD_Assets();
		$assets->enqueue_admin_style();

		// The screen paints its own canvas, and the canvas is the admin's
		// content column rather than a card floating in the middle of it. That
		// needs a hook on the body, and this is the one place that already
		// knows the current screen is ours - admin_enqueue_scripts fires from
		// admin-header.php with the hook suffix in hand, and the body tag it
		// filters is printed a few lines further down the same file.
		add_filter( 'admin_body_class', array( $this, 'body_class' ) );
	}

	/**
	 * Marks the document as this screen, so the stylesheet may claim it.
	 *
	 * @param string $classes Space separated classes.
	 * @return string
	 */
	public function body_class( $classes ) {
		return trim( $classes . ' khfd-screen' );
	}

	/**
	 * The five checks, in the order they are presented.
	 *
	 * Each one says whether it can actually run. All five can in this version;
	 * the flag stays so that a check with no diagnostic behind it would say so
	 * rather than borrowing a word like Ready, which reads like a check that is
	 * about to tell you something. Because all five are available, the screen
	 * prints the word only for one that is not - five identical labels down the
	 * side of a list is noise that says nothing.
	 *
	 * `motif` names the shape the stylesheet draws beside the check. It is a
	 * picture of what the check looks at - a frame, a pin, a target, two
	 * stacked panes, a marker - and is not a logo, a status or a severity.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	private function modules() {
		$available = __( 'Available', 'kinetichub-frontend-doctor' );

		return array(
			array(
				'name'      => __( 'Viewport Doctor', 'kinetichub-frontend-doctor' ),
				'symptom'   => __( 'Page scrolls sideways, or will not scroll', 'kinetichub-frontend-doctor' ),
				'motif'     => 'viewport',
				'what'      => __( 'Finds the element that is making the page scroll sideways, and scrolling left turned off when no popup is open.', 'kinetichub-frontend-doctor' ),
				'status'    => $available,
				'available' => true,
			),
			array(
				'name'      => __( 'Sticky Doctor', 'kinetichub-frontend-doctor' ),
				'symptom'   => __( 'Sticky header or sidebar not sticking', 'kinetichub-frontend-doctor' ),
				'motif'     => 'sticky',
				'what'      => __( 'Explains why a sticky header or sidebar is not sticking.', 'kinetichub-frontend-doctor' ),
				'status'    => $available,
				'available' => true,
			),
			array(
				'name'      => __( 'Click Doctor', 'kinetichub-frontend-doctor' ),
				'symptom'   => __( 'Button or link cannot be clicked', 'kinetichub-frontend-doctor' ),
				'motif'     => 'click',
				'what'      => __( 'Finds what is sitting on top of a button or link and swallowing the click.', 'kinetichub-frontend-doctor' ),
				'status'    => $available,
				'available' => true,
			),
			array(
				'name'      => __( 'Floating UI Inspector', 'kinetichub-frontend-doctor' ),
				'symptom'   => __( 'Floating widgets covering each other', 'kinetichub-frontend-doctor' ),
				'motif'     => 'floating',
				'what'      => __( 'Finds floating buttons, bars and widgets sitting on top of each other.', 'kinetichub-frontend-doctor' ),
				'status'    => $available,
				'available' => true,
			),
			array(
				'name'      => __( 'Anchor Doctor', 'kinetichub-frontend-doctor' ),
				'symptom'   => __( 'Jump link lands under the header', 'kinetichub-frontend-doctor' ),
				'motif'     => 'anchor',
				'what'      => __( 'Checks in-page links and where they actually land.', 'kinetichub-frontend-doctor' ),
				'status'    => $available,
				'available' => true,
			),
		);
	}

	/**
	 * What the product does, in three steps.
	 *
	 * The three words are the product's own sentence and they are the same
	 * three the panel uses; the sentences under them describe what the code
	 * actually does, not what a marketing page would prefer it did.
	 *
	 * @return array<int, array<string, string>>
	 */
	private function steps() {
		return array(
			array(
				'icon' => 'search',
				'name' => __( 'Detect', 'kinetichub-frontend-doctor' ),
				'what' => __( 'The five checks measure the page as the browser has actually laid it out.', 'kinetichub-frontend-doctor' ),
			),
			array(
				'icon' => 'document',
				'name' => __( 'Explain', 'kinetichub-frontend-doctor' ),
				'what' => __( 'Each finding says what is wrong in plain language, how serious it is, and how sure the evidence is.', 'kinetichub-frontend-doctor' ),
			),
			array(
				'icon' => 'target',
				'name' => __( 'Highlight', 'kinetichub-frontend-doctor' ),
				'what' => __( 'Show Elements draws the element involved, and whatever is acting on it, on the page itself.', 'kinetichub-frontend-doctor' ),
			),
		);
	}

	/**
	 * The four things worth knowing before running a scan.
	 *
	 * Every one of these is a property of the code rather than a claim about
	 * it: five Doctors are registered, a scan happens when it is asked for,
	 * nothing is written anywhere, and an administrator who never opens the
	 * panel carries the launcher and nothing else.
	 *
	 * @return array<int, array<string, string>>
	 */
	private function traits() {
		return array(
			array(
				'icon' => 'grid',
				'name' => __( '5 Doctors', 'kinetichub-frontend-doctor' ),
				'what' => __( 'Specialized checks for common issues', 'kinetichub-frontend-doctor' ),
			),
			array(
				'icon' => 'bolt',
				'name' => __( 'Scan on demand', 'kinetichub-frontend-doctor' ),
				'what' => __( 'Check any page, anytime', 'kinetichub-frontend-doctor' ),
			),
			array(
				'icon' => 'shield',
				'name' => __( 'Read-only diagnostics', 'kinetichub-frontend-doctor' ),
				'what' => __( 'Safe and non-destructive', 'kinetichub-frontend-doctor' ),
			),
			array(
				'icon' => 'leaf',
				'name' => __( 'No front-end impact when idle', 'kinetichub-frontend-doctor' ),
				'what' => __( 'Runs only when you scan', 'kinetichub-frontend-doctor' ),
			),
		);
	}

	/**
	 * The two places to read more, and whether each of them exists.
	 *
	 * Both pages are published, so both render as links. A card whose page is
	 * not there would render as a card instead, not as a link, and say which
	 * it is: never a link into a 404. KHFD_Links is the one place that decides
	 * that, so nothing here changes on the day a page goes up or comes down,
	 * and this list never has to know which pages are live today.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	private function resources() {
		$resources = array(
			array(
				'key'  => 'docs',
				'icon' => 'book',
				'name' => __( 'Documentation', 'kinetichub-frontend-doctor' ),
				'what' => __( 'What each check looks for, and what to do about what it finds.', 'kinetichub-frontend-doctor' ),
			),
			array(
				'key'  => 'product',
				'icon' => 'window',
				'name' => __( 'View Plugin Page', 'kinetichub-frontend-doctor' ),
				'what' => __( 'Frontend Doctor on getkinetichub.com.', 'kinetichub-frontend-doctor' ),
			),
		);

		foreach ( $resources as $index => $resource ) {
			$resources[ $index ]['url']       = KHFD_Links::url( $resource['key'] );
			$resources[ $index ]['published'] = KHFD_Links::published( $resource['key'] );
		}

		return $resources;
	}

	/**
	 * Renders the screen.
	 *
	 * The hero carries the approved symbol itself - the neon render, trimmed
	 * to its own edges and resampled to the size the lockup gives it by
	 * scripts/make-icons.js. The Tools menu keeps the drawn SVG, because at
	 * sixteen pixels this render has nothing left in it but its glow. Two
	 * densities are offered and the browser takes one: at 64 CSS pixels each
	 * is an exact match for a screen, so neither is resampled on arrival.
	 */
	public function render() {
		if ( ! KHFD_Capability::allowed() ) {
			wp_die( esc_html__( 'You do not have permission to view this page.', 'kinetichub-frontend-doctor' ) );
		}

		require_once KHFD_PATH . 'includes/class-khfd-links.php';

		$modules     = $this->modules();
		$traits      = $this->traits();
		$steps       = $this->steps();
		$resources   = $this->resources();
		$link_atts   = KHFD_Links::target_attributes();
		$mark_url    = KHFD_URL . 'assets/img/khfd-symbol.png';
		$mark_srcset = $mark_url . ' 1x, ' . KHFD_URL . 'assets/img/khfd-symbol-2x.png 2x';
		$home_url    = home_url( '/#khfd-scan' );

		require KHFD_PATH . 'includes/views/dashboard.php';
	}
}
