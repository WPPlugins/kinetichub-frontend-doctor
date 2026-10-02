/**
 * Computed style access, counted and cached.
 *
 * getComputedStyle() returns a live declaration, so the expensive part is not
 * calling it but reading a property off it while the style tree is dirty. A
 * scan never writes to the page, which means one resolution serves every read
 * for the whole session - provided we hold on to the declaration rather than
 * asking for it again per property, which is what this does.
 */

/**
 * Creates a style cache.
 *
 * @param {Object} instruments Development instruments.
 * @return {Object} The cache.
 */
export function createStyleCache( instruments ) {
	const cache = new WeakMap();

	return {
		/**
		 * The computed style for an element.
		 *
		 * @param {Element} element The element.
		 * @return {CSSStyleDeclaration} Its computed style.
		 */
		of( element ) {
			let style = cache.get( element );

			if ( ! style ) {
				instruments.count( 'styleReads' );
				style = window.getComputedStyle( element );
				cache.set( element, style );
			}

			return style;
		},

		/**
		 * One property, by name.
		 *
		 * @param {Element} element  The element.
		 * @param {string}  property CSS property name.
		 * @return {string} The computed value.
		 */
		prop( element, property ) {
			instruments.count( 'styleProps' );

			return this.of( element ).getPropertyValue( property );
		},

		/**
		 * Adopts a declaration obtained elsewhere, so the snapshot's own reads
		 * are not repeated by the first service that asks for them.
		 *
		 * @param {Element}              element The element.
		 * @param {CSSStyleDeclaration}  style   Its computed style.
		 */
		adopt( element, style ) {
			cache.set( element, style );
		},
	};
}
