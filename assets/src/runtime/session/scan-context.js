/**
 * What was true about the page when the scan started.
 *
 * Enough context that a finding can be understood later, and no more. There is
 * no user agent string, no screen size, no language list and no timezone in
 * here: none of them would change a diagnosis, and collecting them would make
 * an object that never leaves the browser look like one that was built to.
 *
 * The admin bar is recorded because it is real and it is in the way. It is
 * ~32px of fixed WordPress chrome that a visitor never sees, it offsets every
 * sticky header on the site while an administrator is signed in, and a
 * diagnostic that does not know about it will eventually blame the theme for
 * it.
 */

/**
 * Reads the scan context.
 *
 * The writing mode and direction come from the services rather than being
 * resolved again here: two answers to "which way does this page run" is one
 * answer too many, and the services already have one.
 *
 * @param {Object} services Scan services.
 * @param {Object} boot     Boot data from PHP.
 * @return {Object} The context.
 */
export function createScanContext( services, boot ) {
	const { geometry, styles, axes } = services;
	const style = styles.of( document.documentElement );
	const direction = style.direction || 'ltr';
	const writingMode = style.writingMode || 'horizontal-tb';

	const bar = document.getElementById( 'wpadminbar' );
	const barRect = bar ? geometry.rect( bar ) : null;

	return {
		startedAt: Date.now(),

		/** Where this is. */
		url: window.location.href,
		hash: window.location.hash,

		/** How the page is laid out, resolved once for every service to share. */
		direction,
		writingMode,
		axes,

		/** The canonical viewport. Never window.innerWidth. */
		viewport: geometry.viewport(),

		/**
		 * WordPress chrome. `offset` is what a sticky element is pushed down by
		 * and what an in-page anchor lands underneath.
		 */
		adminBar: {
			present: !! bar,
			rect: barRect,
			offset: barRect ? barRect.height : 0,
			position: bar ? styles.of( bar ).position : null,
		},

		/**
		 * The scan is of an administrator's rendering of the page. Saying so is
		 * a product requirement, not a note to ourselves: logged-in output can
		 * differ from what a visitor gets, and a finding that only exists for
		 * administrators is a different thing from a broken site.
		 */
		diagnostic: {
			authenticatedAdmin: true,
			pluginVersion: boot && boot.version ? boot.version : null,
		},

		/** Layout-relevant rounding behaviour. */
		devicePixelRatio: window.devicePixelRatio,

		/**
		 * Page-state signals, so that two scans of one document can say when
		 * they did not see the same state (khfd-compare.js): class names and
		 * a count, never text.
		 */
		page: {
			html: document.documentElement.className,
			body: document.body ? document.body.className : '',
			dialogs: document.querySelectorAll( 'dialog[open],[aria-modal="true"]' ).length,
		},

		/** The primary input, as the page's own media queries see it. */
		input: {
			coarse: window.matchMedia( '(pointer: coarse)' ).matches,
			hover: window.matchMedia( '(hover: hover)' ).matches,
		},

		/** Whether the visitor has asked for less movement. */
		reducedMotion: window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches,
	};
}
