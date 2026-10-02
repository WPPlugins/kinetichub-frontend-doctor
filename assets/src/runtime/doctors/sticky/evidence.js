/**
 * The computed CSS that bears on whether a sticky element sticks.
 *
 * Only what is relevant to the finding being made, and only what was actually
 * read. A card that quotes `transform: none` at somebody is telling them that
 * transform was considered, which invites exactly the folklore this Doctor is
 * built to avoid.
 *
 * Nothing here is a cause. `overflow-y: hidden` on an ancestor is quoted
 * because it is why the browser made that ancestor the element's scroll
 * context, not because removing it is the fix - it may well be load-bearing,
 * and what to do about it is the reader's decision on their own site.
 */

/**
 * The sticky element's own relevant declarations.
 *
 * @param {Object} candidate The analysed candidate.
 * @param {string} rule      Which rule is reporting.
 * @return {Array<Object>} Property/value pairs, in the order they are read.
 */
export function stickyCss( candidate, rule ) {
	const items = [ { property: 'position', value: candidate.computed.position } ];

	if ( 'sticky.no-inset' === rule ) {
		// All four, precisely because all four are `auto`. This is the one case
		// where the absent values are the evidence.
		for ( const edge of [ 'top', 'right', 'bottom', 'left' ] ) {
			items.push( { property: edge, value: candidate.insets[ edge ] } );
		}

		return items;
	}

	for ( const edge of [ 'top', 'right', 'bottom', 'left' ] ) {
		if ( 'auto' !== candidate.insets[ edge ] ) {
			items.push( { property: edge, value: candidate.insets[ edge ] } );
		}
	}

	if ( 'sticky.no-travel' === rule ) {
		const best = candidate.travel.best;
		const horizontal = best && 'horizontal' === best.physical;
		const size = candidate.computed[ horizontal ? 'width' : 'height' ];

		if ( size && 'auto' !== size ) {
			items.push( { property: horizontal ? 'width' : 'height', value: size } );
		}

		const max = candidate.computed[ horizontal ? 'maxWidth' : 'maxHeight' ];

		if ( max && 'none' !== max ) {
			items.push( { property: horizontal ? 'max-width' : 'max-height', value: max } );
		}
	}

	return items;
}

/**
 * The constraining ancestor's relevant declarations.
 *
 * @param {Object} candidate The analysed candidate.
 * @return {Array<Object>} Property/value pairs, empty when the scrollport is the viewport.
 */
export function constraintCss( candidate ) {
	const scrollport = candidate.scrollport;

	if ( 'element' !== scrollport.kind || ! scrollport.facts ) {
		return [];
	}

	const facts = scrollport.facts;
	const items = [];

	// The used values, which are what made this element a scroll container. The
	// computed value is quoted alongside only where the two differ, which is
	// the case worth explaining: `overflow-x: hidden` alone makes the other axis
	// compute to `auto`, and that is why a header stuck to it never moves.
	for ( const [ property, used, computed ] of [
		[ 'overflow-x', facts.overflowX, facts.computedOverflowX ],
		[ 'overflow-y', facts.overflowY, facts.computedOverflowY ],
	] ) {
		if ( 'visible' === used && 'visible' === computed ) {
			continue;
		}

		items.push( { property, value: used, note: used !== computed ? computed : null } );
	}

	if ( facts.contain && 'none' !== facts.contain ) {
		items.push( { property: 'contain', value: facts.contain, note: null } );
	}

	return items;
}

/**
 * Which recommendation fits this finding.
 *
 * @param {Object} candidate The analysed candidate.
 * @param {string} rule      Which rule is reporting.
 * @return {string} A recommendation key.
 */
export function recommendationFor( candidate, rule ) {
	if ( 'sticky.no-inset' === rule ) {
		return 'stickyInset';
	}

	if ( 'sticky.scroll-constraint' === rule ) {
		return 'stickyScrollContext';
	}

	const best = candidate.travel.best;

	// One measurement, two readings of it. When the element's own margin box
	// takes up more of the containing block than it leaves free, the useful
	// thing to look at is the element's size; otherwise it is the room around
	// it. This is the whole of what the separate "oversized" rule would have
	// said, and saying it here keeps it to one card.
	return best && best.elementExtent > best.room ? 'stickySize' : 'stickyRoom';
}
