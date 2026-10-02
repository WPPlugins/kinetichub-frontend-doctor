/**
 * Ancestor walking.
 *
 * One traversal, cached per session, because four services want the same chain
 * for the same element and a page with a deep Elementor tree makes that
 * repetition measurable.
 *
 * The walk crosses shadow boundaries upward through the host, because a site's
 * own web components are part of the page being diagnosed. It never crosses
 * *our* boundary: the scanner's shadow root is not reachable from any element
 * in the document, which is one of the reasons the UI lives behind one.
 */

/**
 * Creates the ancestor service.
 *
 * @param {Object} instruments Development instruments.
 * @return {Object} The service.
 */
export function createAncestors( instruments ) {
	const cache = new WeakMap();

	return {
		/**
		 * Every ancestor element, nearest first, up to and including <html>.
		 *
		 * @param {Element} element The element.
		 * @return {Array<Element>} The chain.
		 */
		chain( element ) {
			const cached = cache.get( element );

			if ( cached ) {
				return cached;
			}

			instruments.count( 'ancestorWalks' );

			const chain = [];
			let node = element;

			for ( ; ; ) {
				let parent = node.parentElement;

				if ( ! parent ) {
					const root = node.parentNode;

					// A shadow root's host is the next element up the page.
					parent = root && root.host ? root.host : null;
				}

				if ( ! parent ) {
					break;
				}

				chain.push( parent );
				node = parent;
			}

			cache.set( element, chain );

			return chain;
		},

		/**
		 * Whether one element contains another, across shadow boundaries.
		 *
		 * @param {Element} ancestor  The possible ancestor.
		 * @param {Element} candidate The possible descendant.
		 * @return {boolean} Whether it is contained.
		 */
		contains( ancestor, candidate ) {
			if ( ancestor === candidate ) {
				return true;
			}

			if ( ancestor.contains( candidate ) ) {
				return true;
			}

			return this.chain( candidate ).indexOf( ancestor ) !== -1;
		},
	};
}
