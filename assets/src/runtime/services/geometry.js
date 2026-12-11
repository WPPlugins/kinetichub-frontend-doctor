/**
 * Geometry, in the coordinate system the page is actually laid out in.
 *
 * Two decisions in here are release-critical and neither is negotiable per
 * Doctor, which is why they are a service rather than a convention.
 *
 * The first is the viewport basis. `window.innerWidth` includes the classic
 * scrollbar gutter; `document.documentElement.clientWidth` does not, and
 * getBoundingClientRect() is measured in the same space as the latter. A
 * `width: 100%` block on a page with a 15px gutter is 1265 wide against a 1280
 * innerWidth, and a Doctor comparing the two reports every full-width element
 * on the site as overflowing. Every comparison here uses clientWidth.
 *
 * The second is that overflow is reported logically. `rect.right - width` is a
 * physical fact about a left-to-right page and a wrong answer about a
 * right-to-left one, where the inline axis runs the other way and the same
 * physical overhang is an overflow at the *start* of the line rather than the
 * end. Doctors ask for inline-start and inline-end; translating those back into
 * "left" and "right" is a presentation decision, made once, in the panel.
 */

import { threshold } from '../config/thresholds.js';

/**
 * Which physical edge each logical edge sits on.
 *
 * Covers horizontal-tb and both vertical writing modes. Sideways modes resolve
 * to the same axes as their upright counterparts for this purpose.
 *
 * @param {string} writingMode Computed writing-mode.
 * @param {string} direction   Computed direction.
 * @return {Object} Logical edge to physical edge mapping.
 */
export function resolveAxes( writingMode, direction ) {
	const vertical = writingMode.indexOf( 'vertical' ) === 0 || writingMode.indexOf( 'sideways' ) === 0;
	const rtl = 'rtl' === direction;

	if ( ! vertical ) {
		return {
			inlineAxis: 'horizontal',
			blockAxis: 'vertical',
			inlineStart: rtl ? 'right' : 'left',
			inlineEnd: rtl ? 'left' : 'right',
			blockStart: 'top',
			blockEnd: 'bottom',
		};
	}

	// vertical-rl and sideways-rl put block-start on the right; vertical-lr on
	// the left. The inline axis is vertical in both, and rtl flips it.
	const blockStart = 'vertical-lr' === writingMode || 'sideways-lr' === writingMode ? 'left' : 'right';

	return {
		inlineAxis: 'vertical',
		blockAxis: 'horizontal',
		inlineStart: rtl ? 'bottom' : 'top',
		inlineEnd: rtl ? 'top' : 'bottom',
		blockStart,
		blockEnd: 'left' === blockStart ? 'right' : 'left',
	};
}

/**
 * Creates the geometry service.
 *
 * @param {Object} instruments Development instruments.
 * @param {Object} axes        Resolved logical axes for the document.
 * @return {Object} The service.
 */
export function createGeometry( instruments, axes ) {
	let viewport = measureViewport();

	/**
	 * The canonical viewport box.
	 *
	 * `width` and `height` are the layout viewport - the space rectangles are
	 * measured against. `innerWidth`/`innerHeight` and the gutters are recorded
	 * because the difference between them is real, useful evidence, not because
	 * anything compares against them.
	 *
	 * @return {Object} Viewport measurements.
	 */
	function measureViewport() {
		instruments.count( 'viewportReads' );

		const element = document.documentElement;
		const width = element.clientWidth;
		const height = element.clientHeight;
		// The window as media queries see it. Usually innerWidth; but a phone
		// browser widens its layout viewport (innerWidth) to a page's
		// overflowing content, and then it is the initial containing block.
		// Undefined when neither matches (a fractional zoom).
		const media = ( feature, values ) => values.find( ( value ) => window.matchMedia && window.matchMedia( '(' + feature + ':' + value + 'px)' ).matches );

		return {
			width,
			height,
			mediaWidth: media( 'width', [ window.innerWidth, width ] ),
			mediaHeight: media( 'height', [ window.innerHeight, height ] ),
			innerWidth: window.innerWidth,
			innerHeight: window.innerHeight,
			scrollbarGutterX: Math.max( 0, window.innerWidth - width ),
			scrollbarGutterY: Math.max( 0, window.innerHeight - height ),
			scrollX: window.scrollX,
			scrollY: window.scrollY,
			devicePixelRatio: window.devicePixelRatio,
		};
	}

	/**
	 * A plain, comparable rectangle. DOMRect is live-ish and not structurally
	 * comparable; everything downstream wants numbers.
	 *
	 * @param {DOMRect} rect Source rectangle.
	 * @return {Object} Plain rectangle.
	 */
	function plain( rect ) {
		return {
			top: rect.top,
			right: rect.right,
			bottom: rect.bottom,
			left: rect.left,
			width: rect.width,
			height: rect.height,
		};
	}

	return {
		axes,

		/**
		 * The current viewport box.
		 *
		 * @return {Object} Viewport measurements.
		 */
		viewport() {
			return viewport;
		},

		/**
		 * Re-measures the viewport, after a resize.
		 *
		 * @return {Object} Viewport measurements.
		 */
		remeasure() {
			viewport = measureViewport();

			return viewport;
		},

		/**
		 * An element's border box, in viewport coordinates.
		 *
		 * @param {Element} element The element.
		 * @return {Object} Plain rectangle.
		 */
		rect( element ) {
			instruments.count( 'rectReads' );

			return plain( element.getBoundingClientRect() );
		},

		plain,

		/**
		 * The viewport as a rectangle, for intersection maths.
		 *
		 * @return {Object} Plain rectangle.
		 */
		viewportRect() {
			return { top: 0, right: viewport.width, bottom: viewport.height, left: 0, width: viewport.width, height: viewport.height };
		},

		/**
		 * The overlap of two rectangles, or null when they do not overlap.
		 *
		 * @param {Object} a First rectangle.
		 * @param {Object} b Second rectangle.
		 * @return {Object|null} The intersection.
		 */
		intersect( a, b ) {
			const top = Math.max( a.top, b.top );
			const left = Math.max( a.left, b.left );
			const right = Math.min( a.right, b.right );
			const bottom = Math.min( a.bottom, b.bottom );

			if ( right <= left || bottom <= top ) {
				return null;
			}

			return { top, right, bottom, left, width: right - left, height: bottom - top };
		},

		/**
		 * How far a rectangle extends past each logical edge of a container.
		 *
		 * Values are non-negative: zero means "inside", and anything at or below
		 * the overflow epsilon is reported as zero because sub-pixel geometry is
		 * not a defect.
		 *
		 * @param {Object} rect        The element's rectangle.
		 * @param {Object} [container] Container rectangle; the viewport by default.
		 * @return {Object} Logical overflow amounts, plus the physical edges they sit on.
		 */
		logicalOverflow( rect, container ) {
			const box = container || this.viewportRect();
			const epsilon = threshold( 'overflowEpsilonPx' );

			const physical = {
				left: box.left - rect.left,
				right: rect.right - box.right,
				top: box.top - rect.top,
				bottom: rect.bottom - box.bottom,
			};

			/**
			 * Clamps one physical overhang.
			 *
			 * @param {string} edge Physical edge name.
			 * @return {number} Overflow in px, or 0.
			 */
			const at = ( edge ) => ( physical[ edge ] > epsilon ? physical[ edge ] : 0 );

			return {
				inlineStart: at( axes.inlineStart ),
				inlineEnd: at( axes.inlineEnd ),
				blockStart: at( axes.blockStart ),
				blockEnd: at( axes.blockEnd ),
				edges: {
					inlineStart: axes.inlineStart,
					inlineEnd: axes.inlineEnd,
					blockStart: axes.blockStart,
					blockEnd: axes.blockEnd,
				},
				physical,
			};
		},
	};
}
