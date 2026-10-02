/**
 * Scroll containers, clipping, and what that means for a sticky descendant.
 *
 * The measured correction this service exists to encode: what breaks a sticky
 * element is not whether an ancestor is "user scrollable". It is whether the
 * ancestor is a *scroll container at all* - which decides where the sticky
 * element's scrollport is - and then whether that scrollport has any travel.
 *
 * Two consequences follow, and both are counter-intuitive enough that the truth
 * table fixtures exist to keep them honest:
 *
 *   overflow-x: hidden makes the element a scroll container on both axes,
 *   because a computed `visible` beside a non-visible value becomes `auto`.
 *   A header inside it sticks to a scrollport that cannot scroll, so it never
 *   moves, and nothing about the header itself is wrong.
 *
 *   overflow-x: clip does not, because `clip` is the one value `visible` is
 *   allowed to sit beside. It clips without scrolling, the scrollport stays the
 *   viewport, and sticky keeps working. This is why it is the fix.
 *
 * `contain: paint` clips too, and is not a scroll container either - but it is
 * a containing block for fixed descendants, which is a different service's
 * problem.
 *
 * The root and body are the exception to reading computed values at face
 * value. Their overflow is applied to the viewport rather than to themselves -
 * from body when html is visible on both axes and neither carries containment,
 * otherwise from html - and the element it came from is left with a used value
 * of `visible` while getComputedStyle() still reports what the author wrote.
 * Measured in VP-OVERFLOW-TT: `body { overflow-x: hidden }` hides the page's
 * horizontal overflow and does not make body a scroll container or clip
 * anything at body's own edge.
 */

import { threshold } from '../config/thresholds.js';

/** Overflow values that make an element a scroll container. */
const SCROLLING = [ 'auto', 'scroll', 'hidden', 'overlay' ];

/** Values of `contain` that imply paint containment. */
const PAINT_CONTAINMENT = [ 'paint', 'strict', 'content' ];

/** Values of `contain` that imply layout containment. */
const LAYOUT_CONTAINMENT = [ 'layout', 'strict', 'content' ];

/**
 * Whether a `contain` value includes any of the given keywords.
 *
 * @param {string}        contain  Computed contain value.
 * @param {Array<string>} keywords Keywords to look for.
 * @return {boolean} Whether one is present.
 */
function containsAny( contain, keywords ) {
	if ( ! contain || 'none' === contain ) {
		return false;
	}

	const parts = contain.split( /\s+/ );

	return keywords.some( ( value ) => parts.indexOf( value ) !== -1 );
}

/**
 * Whether content-visibility implies layout and paint containment.
 *
 * @param {string} value Computed content-visibility.
 * @return {boolean} Whether it contains.
 */
function contentVisibilityContains( value ) {
	return 'auto' === value || 'hidden' === value;
}

/**
 * The value the viewport uses for one axis of a propagated overflow.
 *
 * @param {string} value Computed overflow of the propagating element.
 * @return {string} auto, scroll or hidden.
 */
function viewportValue( value ) {
	if ( 'visible' === value ) {
		return 'auto';
	}

	if ( 'clip' === value ) {
		return 'hidden';
	}

	return value;
}

/**
 * Creates the scroll container service.
 *
 * @param {Object} styles      Style cache.
 * @param {Object} geometry    Geometry service.
 * @param {Object} ancestors   Ancestor service.
 * @param {Object} instruments Development instruments.
 * @return {Object} The service.
 */
export function createScrollContainers( styles, geometry, ancestors, instruments ) {
	const cache = new WeakMap();
	let viewportOverflow = null;

	/**
	 * Whether an element's own styles stop body's overflow reaching the viewport.
	 *
	 * @param {CSSStyleDeclaration} style Computed style of html or body.
	 * @return {boolean} Whether propagation is blocked.
	 */
	function blocksPropagation( style ) {
		return containsAny( style.contain, [ 'layout', 'paint', 'strict', 'content' ] ) || contentVisibilityContains( style.contentVisibility );
	}

	/**
	 * Which element's overflow the viewport uses, and what it resolves to.
	 *
	 * @return {Object} The effective viewport overflow.
	 */
	function resolveViewportOverflow() {
		if ( viewportOverflow ) {
			return viewportOverflow;
		}

		const html = document.documentElement;
		const body = document.body && 'BODY' === document.body.tagName && document.body.parentElement === html ? document.body : null;
		const htmlStyle = styles.of( html );
		const bodyStyle = body ? styles.of( body ) : null;

		const htmlVisible = 'visible' === htmlStyle.overflowX && 'visible' === htmlStyle.overflowY;
		const fromBody =
			htmlVisible && !! bodyStyle && 'none' !== bodyStyle.display && ! blocksPropagation( htmlStyle ) && ! blocksPropagation( bodyStyle );

		const source = fromBody ? body : html;
		const sourceStyle = fromBody ? bodyStyle : htmlStyle;
		const x = viewportValue( sourceStyle.overflowX );
		const y = viewportValue( sourceStyle.overflowY );

		viewportOverflow = {
			source,
			sourceName: fromBody ? 'body' : 'html',
			computedX: sourceStyle.overflowX,
			computedY: sourceStyle.overflowY,
			x,
			y,
			scrollableX: 'auto' === x || 'scroll' === x,
			scrollableY: 'auto' === y || 'scroll' === y,
			clipsX: 'hidden' === x,
			clipsY: 'hidden' === y,
		};

		return viewportOverflow;
	}

	return {
		/**
		 * Everything worth knowing about one element's overflow behaviour.
		 *
		 * @param {Element} element The element.
		 * @return {Object} Scroll and clip facts.
		 */
		facts( element ) {
			const cached = cache.get( element );

			if ( cached ) {
				return cached;
			}

			instruments.count( 'scrollFacts' );

			const style = styles.of( element );
			const contain = style.contain;
			const paintContained = containsAny( contain, PAINT_CONTAINMENT ) || contentVisibilityContains( style.contentVisibility );
			const layoutContained = containsAny( contain, LAYOUT_CONTAINMENT ) || contentVisibilityContains( style.contentVisibility );

			// The root always hands its overflow to the viewport, and so does the
			// body when it is the element the viewport took its value from. Both
			// are left with a used value of visible, whatever was computed.
			const propagatedToViewport =
				element === document.documentElement || element === resolveViewportOverflow().source;

			const overflowX = propagatedToViewport ? 'visible' : style.overflowX;
			const overflowY = propagatedToViewport ? 'visible' : style.overflowY;

			const scrollsX = SCROLLING.indexOf( overflowX ) !== -1;
			const scrollsY = SCROLLING.indexOf( overflowY ) !== -1;
			const isScrollContainer = scrollsX || scrollsY;

			// scrollWidth/scrollHeight are layout reads like any other, and are
			// only meaningful on something that scrolls.
			let scrollRangeX = 0;
			let scrollRangeY = 0;

			if ( isScrollContainer ) {
				instruments.count( 'scrollRangeReads' );
				scrollRangeX = Math.max( 0, element.scrollWidth - element.clientWidth );
				scrollRangeY = Math.max( 0, element.scrollHeight - element.clientHeight );
			}

			const minRange = threshold( 'minScrollRangePx' );

			const facts = {
				element,
				overflowX,
				overflowY,
				computedOverflowX: style.overflowX,
				computedOverflowY: style.overflowY,
				propagatedToViewport,
				contain,
				isScrollContainer,
				scrollsX,
				scrollsY,
				scrollRangeX,
				scrollRangeY,
				hasScrollRangeX: scrollRangeX >= minRange,
				hasScrollRangeY: scrollRangeY >= minRange,
				// `clip` and `hidden` both clip; `clip` is the one that does it
				// without becoming a scroll container. Paint containment clips
				// regardless of the overflow value.
				clipsX: 'visible' !== overflowX || paintContained,
				clipsY: 'visible' !== overflowY || paintContained,
				clipsWithoutScrolling: ( 'clip' === overflowX || 'clip' === overflowY || paintContained ) && ! isScrollContainer,
				paintContained,
				// Layout containment turns overflowing descendants into ink
				// overflow: still painted, never added to an ancestor's scroll
				// extent. Measured in VP-CONTRIB-TT.
				layoutContained,
			};

			cache.set( element, facts );

			return facts;
		},

		/**
		 * The overflow behaviour the viewport actually has.
		 *
		 * @return {Object} Source element, computed and resolved values per axis.
		 */
		viewportOverflow() {
			return resolveViewportOverflow();
		},

		/**
		 * The scrollport a sticky descendant of this element would stick to.
		 *
		 * @param {Element} element The element.
		 * @return {Object} The nearest scroll container, or the viewport.
		 */
		nearestScrollport( element ) {
			for ( const ancestor of ancestors.chain( element ) ) {
				const facts = this.facts( ancestor );

				if ( facts.isScrollContainer ) {
					return {
						kind: 'element',
						element: ancestor,
						facts,
						scrollRangeY: facts.scrollRangeY,
						scrollRangeX: facts.scrollRangeX,
						canTravelY: facts.hasScrollRangeY,
						canTravelX: facts.hasScrollRangeX,
					};
				}
			}

			const documentElement = document.documentElement;
			const rangeY = Math.max( 0, documentElement.scrollHeight - geometry.viewport().height );
			const rangeX = Math.max( 0, documentElement.scrollWidth - geometry.viewport().width );
			const minRange = threshold( 'minScrollRangePx' );

			return {
				kind: 'viewport',
				element: null,
				facts: null,
				scrollRangeY: rangeY,
				scrollRangeX: rangeX,
				canTravelY: rangeY >= minRange,
				canTravelX: rangeX >= minRange,
			};
		},

		/**
		 * The evidence a sticky diagnosis will be built from.
		 *
		 * This reports what is true. It does not decide whether it is a defect:
		 * that judgement, and the thresholds behind it, belong to Sticky Doctor.
		 *
		 * @param {Element} element A position:sticky element.
		 * @return {Object} Sticky context evidence.
		 */
		stickyEvidence( element ) {
			const scrollport = this.nearestScrollport( element );
			const style = styles.of( element );

			return {
				position: style.position,
				scrollport,
				// A sticky element with no inset in the block axis has nothing
				// to stick to, which is a different failure from a scrollport
				// that cannot move.
				insets: {
					top: style.top,
					right: style.right,
					bottom: style.bottom,
					left: style.left,
				},
				scrollportCanTravel: scrollport.canTravelY || scrollport.canTravelX,
			};
		},
	};
}
