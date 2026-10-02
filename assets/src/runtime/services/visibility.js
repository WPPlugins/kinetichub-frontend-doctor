/**
 * Visibility primitives.
 *
 * There is deliberately no isVisible(). The architecture review established
 * that a single shared answer would be wrong for at least two of the five
 * Doctors at once: Viewport has to consider a `visibility: hidden` element that
 * still has a layout box, because such an element contributes to the document's
 * scrollable width and can be the thing pushing the page sideways. Click and
 * Floating must not treat that same element as something a visitor could
 * interact with or be obstructed by.
 *
 * So this reports facts, one per question, and each Doctor composes the
 * predicate it actually needs out of them. A fact here never means "this
 * element matters"; it means "this is what the element is".
 */

/**
 * Creates the visibility service.
 *
 * @param {Object} styles      Style cache.
 * @param {Object} geometry    Geometry service.
 * @param {Object} ancestors   Ancestor service.
 * @param {Object} instruments Development instruments.
 * @return {Object} The service.
 */
export function createVisibility( styles, geometry, ancestors, instruments ) {
	return {
		/**
		 * The primitive facts for one element.
		 *
		 * @param {Element} element The element.
		 * @param {Object}  [rect]  Its rectangle, if already measured.
		 * @return {Object} Facts.
		 */
		facts( element, rect ) {
			instruments.count( 'visibilityFacts' );

			const style = styles.of( element );
			const box = rect || geometry.rect( element );

			const displayNone = 'none' === style.display;
			const visibilityHidden = 'visible' !== style.visibility;
			const opacity = parseFloat( style.opacity );

			return {
				/** Has a box in the layout tree at all. */
				rendered: ! displayNone && ( box.width > 0 || box.height > 0 || 'contents' === style.display ),
				/** Occupies space that other elements have to lay out around. */
				hasGeometry: box.width > 0 && box.height > 0,
				displayNone,
				/** `visibility: hidden` or `collapse`: laid out, not painted. */
				visibilityHidden,
				visibility: style.visibility,
				/** Painted at zero alpha: laid out, hit-testable, invisible. */
				zeroOpacity: ! isNaN( opacity ) && opacity <= 0,
				opacity: isNaN( opacity ) ? 1 : opacity,
				/** Skipped by rendering until it is needed. */
				contentVisibility: style.contentVisibility,
				contentSkipped: 'hidden' === style.contentVisibility,
				/** Cannot receive pointer events itself. */
				pointerEventsNone: 'none' === style.pointerEvents,
				pointerEvents: style.pointerEvents,
				/** Removed from the accessibility tree and from interaction. */
				ariaHidden: 'true' === element.getAttribute( 'aria-hidden' ),
				inert: element.hasAttribute( 'inert' ),
				/** Still in the document. */
				connected: element.isConnected,
				rect: box,
			};
		},

		/**
		 * Whether any ancestor hides this element outright.
		 *
		 * Reported separately from the element's own facts because "this
		 * element is fine but its parent is display:none" is a different
		 * diagnosis from "this element is display:none", and a Doctor that
		 * conflates them explains the wrong thing to the reader.
		 *
		 * @param {Element} element The element.
		 * @return {Object} The hiding ancestor and how it hides, if any.
		 */
		hiddenByAncestor( element ) {
			for ( const ancestor of ancestors.chain( element ) ) {
				const style = styles.of( ancestor );

				if ( 'none' === style.display ) {
					return { element: ancestor, reason: 'display:none' };
				}

				if ( 'visible' !== style.visibility ) {
					return { element: ancestor, reason: 'visibility:' + style.visibility };
				}

				if ( 'hidden' === style.contentVisibility ) {
					return { element: ancestor, reason: 'content-visibility:hidden' };
				}
			}

			return null;
		},

		/**
		 * The element that makes this one invisible by opacity, if any.
		 *
		 * Opacity multiplies down the tree, so an element inside a transparent
		 * wrapper is exactly as invisible as a transparent element - and still
		 * hit-testable, which is why Click, Floating UI and Anchor all ask.
		 *
		 * @param {Element} element The element.
		 * @return {Element|null} Itself, the transparent ancestor, or null.
		 */
		transparentBy( element ) {
			for ( const node of [ element, ...ancestors.chain( element ) ] ) {
				if ( parseFloat( styles.of( node ).opacity ) <= 0 ) {
					return node;
				}
			}

			return null;
		},
	};
}
