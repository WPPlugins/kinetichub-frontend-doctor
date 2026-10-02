/**
 * Sticky Doctor: the measurement.
 *
 * Every rule reads one object per sticky element, built once here. That is not
 * only a performance decision - though it is that, since the scroll context,
 * the containing block and the travel all come from the same short walk up the
 * same cached ancestor chain - it is what makes the rules mutually exclusive.
 * Three rules reasoning independently about the same element is how a single
 * CSS relationship turns into three cards.
 *
 * What is measured, in the order the browser makes it available:
 *
 *   insets       which axes the author gave the browser a threshold on. Chrome
 *                reports `auto` for an unset inset on a sticky element and
 *                `0px` on a relative one, so computed style tells an absent
 *                threshold from a zero one. Measured in ST-INSET-TT, and the
 *                missing-inset rule rests entirely on it.
 *
 *   scrollport   the nearest scroll container ancestor, or the viewport. This
 *                is what the element sticks *to*, and when it is an element
 *                that cannot move, the element cannot move either.
 *
 *   containing   the box the element is held inside, which is what bounds how
 *   block        far it can be offset once it does stick.
 *
 *   travel       the two bounds together. See travel.js.
 *
 * Nothing here writes to the page, scrolls it, or moves a container to see what
 * would happen. Every number is read from the page as it stands.
 */

import { stickyTravel } from './travel.js';

/** Display values that produce no box of their own. */
const NO_BOX = [ 'none', 'contents' ];

const MEMO_KEY = 'sticky.analysis';

/**
 * The analysis for this scan, computed once.
 *
 * A failure is remembered as well as a result, so the second rule to ask gets
 * the same error rather than a second attempt at something that already threw.
 *
 * @param {Object} scan The scan context: services, context, snapshot, memo.
 * @return {Object} The analysis.
 */
export function stickyAnalysis( scan ) {
	const memo = scan.memo;

	if ( memo && memo.has( MEMO_KEY ) ) {
		const cached = memo.get( MEMO_KEY );

		if ( cached.error ) {
			throw cached.error;
		}

		return cached.value;
	}

	try {
		const value = analyse( scan );

		if ( memo ) {
			memo.set( MEMO_KEY, { value } );
		}

		return value;
	} catch ( error ) {
		if ( memo ) {
			memo.set( MEMO_KEY, { error } );
		}

		throw error;
	}
}

/**
 * Which logical axes carry a usable sticky threshold, and on which edges.
 *
 * Axis correctness is the whole of this function. A column stuck with `left: 0`
 * and a footer stuck with `bottom: 0` are both complete, correct sticky
 * elements, and a check that expects `top` reports every one of them as broken.
 * The insets are read physically, because that is what computed style offers -
 * `inset-inline-start: 16px` on a right-to-left page is reported as
 * `right: 16px`, measured in ST-INSET-TT - and are then grouped by the logical
 * axis the document's writing mode puts them on.
 *
 * @param {CSSStyleDeclaration} computed Computed style of the sticky element.
 * @param {Object}              axes     Resolved logical axes.
 * @return {Object} Both axes, each with its insets and whether it is active.
 */
function resolveAxes( computed, axes ) {
	const insets = { top: computed.top, right: computed.right, bottom: computed.bottom, left: computed.left };

	/**
	 * One logical axis.
	 *
	 * @param {string} name  'block' or 'inline'.
	 * @return {Object} The axis.
	 */
	const axis = ( name ) => {
		const startEdge = axes[ name + 'Start' ];
		const endEdge = axes[ name + 'End' ];
		const start = insets[ startEdge ];
		const end = insets[ endEdge ];

		return {
			name,
			physical: axes[ name + 'Axis' ],
			startEdge,
			endEdge,
			start,
			end,
			hasStart: 'auto' !== start,
			hasEnd: 'auto' !== end,
			active: 'auto' !== start || 'auto' !== end,
		};
	};

	return { insets, block: axis( 'block' ), inline: axis( 'inline' ) };
}

/**
 * Does the work.
 *
 * @param {Object} scan The scan context.
 * @return {Object} The analysis.
 */
function analyse( scan ) {
	const { snapshot, styles, geometry, ancestors, scrollContainers, containingBlocks, instruments, context } = scan;

	instruments.start( 'sticky:analysis' );

	const counts = { entries: snapshot.entries.length, sticky: 0, chrome: 0, notRendered: 0, candidates: 0 };
	const candidates = [];

	/**
	 * A snapshot rectangle where there is one, so a containing block that was
	 * already measured is not measured again.
	 *
	 * @param {Element} element Element.
	 * @return {Object} Rectangle.
	 */
	const rectOf = ( element ) => {
		const found = snapshot.for( element );

		return found ? found.rect : geometry.rect( element );
	};

	// The shared snapshot already holds every element's computed position, read
	// once for the whole document before any Doctor ran. Sticky candidates are
	// a filter over it, not a second traversal.
	for ( const entry of snapshot.entries ) {
		if ( 'sticky' !== entry.position ) {
			continue;
		}

		counts.sticky++;

		// The admin bar is WordPress chrome an administrator is looking through,
		// not part of the site being diagnosed.
		if ( entry.chrome ) {
			counts.chrome++;
			continue;
		}

		// A responsive variant that is not laid out at this viewport has no
		// sticky behaviour to be wrong about.
		if ( NO_BOX.indexOf( entry.display ) !== -1 || ( 0 === entry.rect.width && 0 === entry.rect.height ) ) {
			counts.notRendered++;
			continue;
		}

		counts.candidates++;

		const element = entry.element;
		const computed = styles.of( element );
		const resolved = resolveAxes( computed, context.axes );
		const scrollport = scrollContainers.nearestScrollport( element );
		const containingBlock = containingBlocks.forSticky( element, { rectOf } );

		candidates.push( {
			entry,
			element,
			computed,
			insets: resolved.insets,
			axes: { block: resolved.block, inline: resolved.inline },
			hasInset: resolved.block.active || resolved.inline.active,
			scrollport,
			containingBlock,
			travel: stickyTravel( { entry, computed, axes: resolved, scrollport, containingBlock } ),
			// A scroll container above the one the element sticks to is useful
			// context when something else is wrong, and is never a defect on its
			// own: a sidebar inside a deliberately scrollable panel is a design,
			// not a bug.
			nested: nestedScrollContext( scrollport, ancestors, scrollContainers, element ),
		} );
	}

	instruments.count( 'sticky.candidates', counts.candidates );
	instruments.stop( 'sticky:analysis' );

	return { candidates, counts };
}

/**
 * Whether another scroll container sits above the one this element sticks to.
 *
 * @param {Object}  scrollport       The nearest scrollport.
 * @param {Object}  ancestors        Ancestor service.
 * @param {Object}  scrollContainers Scroll container service.
 * @param {Element} element          The sticky element.
 * @return {Object|null} The outer scroll container, if there is one.
 */
function nestedScrollContext( scrollport, ancestors, scrollContainers, element ) {
	if ( 'element' !== scrollport.kind ) {
		return null;
	}

	const chain = ancestors.chain( element );

	for ( let i = chain.indexOf( scrollport.element ) + 1; i > 0 && i < chain.length; i++ ) {
		const facts = scrollContainers.facts( chain[ i ] );

		if ( facts.isScrollContainer ) {
			return { element: chain[ i ], facts };
		}
	}

	return null;
}
