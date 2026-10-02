/**
 * The shared document snapshot.
 *
 * One traversal per scan, taken before any Doctor runs, so that five checks do
 * not walk the same tree five times and so that every one of them is reasoning
 * about the same moment. A scan is a photograph, not a subscription: nothing
 * here observes, re-reads or re-renders, and the page is never written to.
 *
 * What is collected is what a Doctor cannot cheaply get later. A rectangle and
 * a computed style are layout and style reads; taking them all in one pass,
 * with no interleaved writes, costs a single style resolution and a single
 * layout for the whole document. Taking them one at a time from five different
 * places, after something has touched the DOM, is what turns a diagnostic into
 * a page freeze.
 *
 * What is not collected is anything with no plausible diagnostic use. There is
 * no text, no attribute map and no serialised markup in here.
 */

/**
 * Creates the snapshot service.
 *
 * @param {Object} services Scan services.
 * @return {Object} The service.
 */
export function createSnapshot( services ) {
	const { styles, geometry, exclusion, instruments } = services;

	return {
		/**
		 * Takes the snapshot.
		 *
		 * @return {Object} Entries, an index, and what it cost.
		 */
		take() {
			instruments.start( 'snapshot' );

			const elements = document.querySelectorAll( '*' );
			const entries = [];
			const index = new WeakMap();

			let skipped = 0;

			for ( let i = 0; i < elements.length; i++ ) {
				const element = elements[ i ];

				// Our own host, and anything that somehow sits under it. The
				// shadow tree is unreachable from here by construction; this
				// covers the one node that is reachable.
				if ( exclusion.isScannerNode( element ) ) {
					skipped++;
					continue;
				}

				const style = window.getComputedStyle( element );

				instruments.count( 'styleReads' );
				instruments.count( 'rectReads' );

				const box = element.getBoundingClientRect();

				const entry = {
					index: entries.length,
					element,
					tag: element.tagName.toLowerCase(),
					// The three properties every Doctor reads about every
					// element. Anything rarer is a lazy read through the style
					// cache, which already holds this declaration.
					position: style.position,
					display: style.display,
					visibility: style.visibility,
					rect: geometry.plain( box ),
					parent: -1,
					chrome: false,
				};

				// The declaration is handed to the cache rather than thrown
				// away, so the first service to ask for this element's style
				// does not pay for it a second time.
				styles.adopt( element, style );

				const parentEntry = element.parentElement ? index.get( element.parentElement ) : undefined;

				if ( undefined !== parentEntry ) {
					entry.parent = parentEntry.index;
					entry.chrome = parentEntry.chrome;
				}

				if ( ! entry.chrome && 'wpadminbar' === element.id ) {
					entry.chrome = true;
				}

				entries.push( entry );
				index.set( element, entry );
			}

			const duration = instruments.stop( 'snapshot' );

			instruments.count( 'snapshotElements', entries.length );

			return {
				entries,
				count: entries.length,
				duration,
				skipped,

				/**
				 * The entry for an element, if it was captured.
				 *
				 * @param {Element} element The element.
				 * @return {Object|undefined} Its entry.
				 */
				for( element ) {
					return index.get( element );
				},
			};
		},
	};
}
