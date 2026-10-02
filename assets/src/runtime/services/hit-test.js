/**
 * Hit testing.
 *
 * Where a visitor's click actually lands is a question only the browser can
 * answer, so this asks it - `document.elementsFromPoint()` - and does nothing
 * clever on top. No z-index arithmetic, no stacking-context reasoning, no DOM
 * order: those are how a tool ends up confidently wrong about the page.
 *
 * Two properties are worth naming.
 *
 * Our own interface never appears in a result. That is achieved by
 * construction rather than by filtering - the overlay layer is
 * `pointer-events: none`, so the browser does not return it in the first
 * place - and then the filter runs anyway, because a guarantee with two
 * independent reasons to hold is the one worth relying on. The panel does take
 * pointer input, and the browser reports it as our host; removing it leaves
 * exactly what the page has under the panel. Nothing is hidden for a frame.
 *
 * A scan is a photograph, so within one scan the same point always has the
 * same answer, and asking twice is only cost. Results are cached per session
 * by coordinate. Show Elements, which runs later against a page that may have
 * changed, uses `siteStack()` directly and never the cache.
 */

/**
 * Everything the browser reports at a point, with our interface removed.
 *
 * @param {Object} exclusion Exclusion service.
 * @param {number} x         Viewport x.
 * @param {number} y         Viewport y.
 * @return {Object} The site's stack, topmost first, and what was dropped.
 */
export function siteStack( exclusion, x, y ) {
	const ours = [];
	const site = [];

	for ( const element of document.elementsFromPoint( x, y ) ) {
		( exclusion.isScannerNode( element ) ? ours : site ).push( element );
	}

	return { point: { x, y }, stack: site, top: site.length ? site[ 0 ] : null, scannerNodes: ours };
}

/**
 * Creates the hit test service.
 *
 * @param {Object} exclusion   Exclusion service.
 * @param {Object} instruments Development instruments.
 * @return {Object} The service.
 */
export function createHitTest( exclusion, instruments ) {
	const cache = new Map();

	return {
		/**
		 * Everything the browser reports at a point, with our interface removed.
		 *
		 * @param {number} x Viewport x.
		 * @param {number} y Viewport y.
		 * @return {Object} The filtered stack, the top element, and what was dropped.
		 */
		at( x, y ) {
			const key = x + ',' + y;
			const cached = cache.get( key );

			if ( cached ) {
				instruments.count( 'hitTestCacheHits' );

				return cached;
			}

			instruments.count( 'hitTests' );

			const result = siteStack( exclusion, x, y );

			cache.set( key, result );

			return result;
		},

		/**
		 * The topmost site element at a point.
		 *
		 * @param {number} x Viewport x.
		 * @param {number} y Viewport y.
		 * @return {Element|null} The element.
		 */
		topAt( x, y ) {
			return this.at( x, y ).top;
		},
	};
}
