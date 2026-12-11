/**
 * Sticky Doctor: would an ancestor have room to stick?
 *
 * The usual sticky.no-travel on a WordPress block theme is an inner group made
 * sticky inside a template part that is exactly as tall as it is: the header
 * part holds the group, so the group has nowhere to go, while the header part
 * itself sits in a page-tall wrapper. The useful advice is not "review the
 * element's size" but "the sticky declaration is one level too deep".
 *
 * That is measured, not guessed. For each box up from the element's own
 * holder, the same travel arithmetic the rule used (travel.js) is run as if
 * that box carried the element's offset: its margin box against its own
 * containing block, bounded by the same scrollport. `position: sticky` does
 * not change a box's layout, so the box's current geometry is the geometry it
 * would have. The first one with visible travel is offered, as a suggestion to
 * test - its own children, stacking and offsets are the reader's to check.
 *
 * The climb stops rather than guess: at body or html, at a box that is already
 * positioned other than relatively (fixed, absolute or sticky boxes would
 * change behaviour, not just gain an offset), at a scroll container, and at a
 * box sticking to a different scrollport from the element's.
 */

import { threshold } from '../../config/thresholds.js';
import { stickyTravel } from './travel.js';

/** How many boxes above the element's holder are tried. A search limit. */
const MAX_CLIMB = 3;

/** Positions a box can have and still only gain an offset from becoming sticky. */
const IN_FLOW = [ 'static', 'relative' ];

/**
 * The nearest ancestor that would have room to stick, if there is one.
 *
 * @param {Object} scan      Scan context.
 * @param {Object} candidate The analysed sticky candidate.
 * @return {Object|null} { element, holder, capacity, axis }.
 */
export function stickyAncestor( scan, candidate ) {
	const best = candidate.travel.best;
	const floor = threshold( 'stickyTravelPx' );

	// Only where the box was the limit. A scrollport that cannot move far
	// enough limits every ancestor in it just the same.
	if ( ! best || best.room >= floor || best.scrollRange < floor ) {
		return null;
	}

	const { styles, scrollContainers, containingBlocks, snapshot, geometry, instruments } = scan;
	const rectOf = ( element ) => {
		const found = snapshot.for( element );

		return found ? found.rect : geometry.rect( element );
	};

	let box = candidate.containingBlock.element;

	for ( let depth = 0; box && depth < MAX_CLIMB; depth++ ) {
		if ( box === document.body || box === document.documentElement ) {
			return null;
		}

		const computed = styles.of( box );

		if ( IN_FLOW.indexOf( computed.position ) === -1 || scrollContainers.facts( box ).isScrollContainer ) {
			return null;
		}

		const scrollport = scrollContainers.nearestScrollport( box );

		if ( scrollport.element !== candidate.scrollport.element ) {
			return null;
		}

		const holder = containingBlocks.forSticky( box, { rectOf } );
		const travel = stickyTravel( { entry: { rect: rectOf( box ) }, computed, axes: candidate.axes, scrollport, containingBlock: holder } );
		const axis = travel.axes.find( ( item ) => item.axis === best.axis );

		instruments.count( 'sticky.ancestorProbes' );

		if ( axis && axis.capacity >= floor ) {
			return { element: box, holder: holder.element, capacity: axis.capacity, axis };
		}

		box = holder.element;
	}

	return null;
}
