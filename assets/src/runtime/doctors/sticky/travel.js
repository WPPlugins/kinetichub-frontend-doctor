/**
 * How far a sticky element can actually move.
 *
 * The obvious formula is wrong, and it is wrong in the direction that produces
 * false accusations, so it is worth writing down what was measured.
 *
 * `containerHeight - stickyHeight` assumes the element starts at the top of the
 * box that holds it. ST-TRAVEL-TT measures a 40px sticky header sitting 600px
 * down inside a 1000px containing block: the naive formula says 960px of
 * travel, the browser gives 360. The real bound is the room between the
 * element's own far edge and the containing block's far edge - the element is
 * offset to hold its threshold, and stops when its margin box reaches the end
 * of the box it lives in.
 *
 * Which edge is "far" depends on which inset the author set. A `top` inset
 * pushes the element down and is stopped by the bottom of the containing block;
 * a `bottom` inset pulls it up and is stopped by the top. ST-TRAVEL-TT measures
 * both, and a sticky footer at the end of its container has exactly the room
 * above it and no more.
 *
 * There is a second bound, and it is independent. A sticky element cannot be
 * offset further than its scrollport can scroll, however much room the
 * containing block leaves: ST-TRAVEL-TT measures 460px of geometric room inside
 * a scrollport with 200px of range producing 200px of movement. This is the
 * bound that explains the common WordPress failure, where a wrapper with
 * `overflow-x: hidden` becomes a scroll container with no vertical range at all
 * and every sticky element inside it silently stops working.
 *
 * So travel capacity is the smaller of the two, and it is deliberately an upper
 * bound rather than an exact figure. Measuring the element's *current* offset
 * would need either its unshifted position - which Chrome does not expose,
 * since offsetTop already includes the sticky offset (ST-OFFSET-TT) - or a
 * scroll of the page, which a read-only scan will not do. An upper bound is the
 * honest thing to reason from: when it is small the element demonstrably cannot
 * move, which is a claim worth making, and when it is large this says nothing
 * at all.
 */

/**
 * The margin box extent of an element along one physical axis.
 *
 * The containing block clamps the margin box, not the border box: a sticky
 * element with a 100px bottom margin has 100px less room than its height
 * suggests. Measured in ST-TRAVEL-TT.
 *
 * @param {Object}              rect     The element's rectangle.
 * @param {CSSStyleDeclaration} computed Its computed style.
 * @param {string}              axis     'horizontal' or 'vertical'.
 * @return {number} Extent in px.
 */
function marginExtent( rect, computed, axis ) {
	const horizontal = 'horizontal' === axis;
	const before = parseFloat( horizontal ? computed.marginLeft : computed.marginTop );
	const after = parseFloat( horizontal ? computed.marginRight : computed.marginBottom );

	return ( horizontal ? rect.width : rect.height ) + ( isNaN( before ) ? 0 : before ) + ( isNaN( after ) ? 0 : after );
}

/**
 * Measures travel on every axis the author gave a threshold to.
 *
 * @param {Object} input Entry, computed style, resolved axes, scrollport and containing block.
 * @return {Object} Per-axis measurements and the best of them.
 */
export function stickyTravel( input ) {
	const { entry, computed, axes, scrollport, containingBlock } = input;
	const measured = [];

	for ( const axis of [ axes.block, axes.inline ] ) {
		if ( ! axis.active ) {
			continue;
		}

		const horizontal = 'horizontal' === axis.physical;
		const scrollRange = horizontal ? scrollport.scrollRangeX : scrollport.scrollRangeY;
		const containerExtent = containingBlock.extent( axis.physical );
		const elementExtent = marginExtent( entry.rect, computed, axis.physical );
		const room = Math.max( 0, containerExtent - elementExtent );

		measured.push( {
			axis: axis.name,
			physical: axis.physical,
			startEdge: axis.startEdge,
			endEdge: axis.endEdge,
			inset: axis.hasStart ? axis.start : axis.end,
			insetEdge: axis.hasStart ? axis.startEdge : axis.endEdge,
			/** The element's margin box, which is what the containing block clamps. */
			elementExtent,
			/** The containing block's content box, which is what does the clamping. */
			containerExtent,
			/** Room inside the containing block, beyond the element's own margin box. */
			room,
			/** How far the scroll context this element sticks to can move. */
			scrollRange,
			/** Neither bound can be exceeded, so the capacity is the smaller. */
			capacity: Math.min( room, scrollRange ),
		} );
	}

	// An element that can travel usefully on one axis is sticking, whatever the
	// other axis does. A sticky table column with a horizontal threshold has no
	// vertical travel and is not supposed to have any.
	let best = null;

	for ( const item of measured ) {
		if ( ! best || item.capacity > best.capacity ) {
			best = item;
		}
	}

	return { axes: measured, best };
}
