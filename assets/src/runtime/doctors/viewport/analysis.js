/**
 * Viewport Doctor: the measurement.
 *
 * The page comes first. The browser already knows whether the document is wider
 * than the layout viewport - `scrollWidth` against `clientWidth` - and it knows
 * which overflow value the viewport actually uses, once html and body have
 * finished propagating theirs. Those two facts decide whether there is a
 * page-level condition at all, and nothing about any individual element is
 * consulted to decide it.
 *
 * Elements come second, and only as evidence. Every one whose box reaches past
 * a horizontal edge of the page is followed up its clip chain, because a raw
 * rectangle outside the viewport proves nothing: a carousel track, a parked
 * off-canvas menu and a clipped decoration all have one. What survives is
 * sorted by what the page does with it:
 *
 *   scrolls       the viewport lets it be scrolled to
 *   hidden        the viewport's own overflow value hides it
 *   body          body (or the root's paint containment) clips it
 *   unreachable   it sits where no scroll can reach - past the edge the scroll
 *                 origin is on, or outside every layout-contained ancestor
 *
 * The edge the scroll origin sits on is the logical start of the horizontal
 * axis: the left in a left-to-right page, the right in a right-to-left one.
 * Overflow there is never scrollable, in either direction, which is measured
 * rather than assumed (VP-DIR-TT).
 *
 * The page facts also carry the severity floor - how much excess it takes for a
 * scrollable overflow to be material rather than merely real. That is a product
 * judgement about impact, measured here because it is a property of the page and
 * its viewport, and kept well away from whether the condition exists at all.
 *
 * Nothing here writes to the page, scrolls it, or asks it to reconsider. The
 * analysis runs once per scan and both Viewport rules read the same result.
 */

import { threshold } from '../../config/thresholds.js';
import { hasOwnText } from './evidence.js';

/** What the page does with an element that reaches past one of its edges. */
export const OUTCOME = {
	SCROLLS: 'scrolls',
	HIDDEN: 'hidden',
	BODY: 'body',
	UNREACHABLE: 'unreachable',
};

/** Marks a snapshot entry as inside a box that cannot extend the page. */
const INSIDE_FIXED = 1;
const INSIDE_SVG = 2;

/** Display values that produce no box of their own. */
const NO_BOX = [ 'none', 'contents' ];

/** How many boxes at the page's edge are asked whether their text runs past it. A work bound. */
const MAX_TEXT_CANDIDATES = 200;

const MEMO_KEY = 'viewport.analysis';

/**
 * The analysis for this scan, computed once.
 *
 * A failure is remembered as well as a result, so the second rule to ask gets
 * the same error rather than a second attempt at something that already threw.
 *
 * @param {Object} scan The scan context: services, context, snapshot, memo.
 * @return {Object} The analysis.
 */
export function viewportAnalysis( scan ) {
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
 * Text that runs past the page's edge out of a box that does not.
 *
 * A long URL, a line of code or anything else that cannot wrap overflows its
 * own box without widening it, so no rectangle in the snapshot is ever past the
 * edge - while the document is demonstrably wider. The browser knows: an
 * element's scrollWidth includes content that overflows it. This is asked only
 * of boxes that already reach the page's edge, only when the page's extent has
 * not otherwise been explained, and only of as many as the work bound allows.
 *
 * Only the end edge is asked: it is the one the browser reports a number for,
 * and that number is what makes an answer here checkable.
 *
 * @param {Object} scan     Scan context.
 * @param {Object} analysis The analysis.
 * @param {string} side     'end'.
 * @param {string} outcome  The outcome to record for what is found.
 * @return {Array<Object>} Candidates, in the shape survivors have.
 */
export function findTextOverflow( scan, analysis, side, outcome ) {
	const { snapshot, geometry, scrollContainers, clipChain, instruments } = scan;
	const tolerance = threshold( 'rectEpsilonPx' );
	const epsilon = analysis.epsilon;
	const physical = analysis.page.edges[ side ].physical;
	const frame = analysis.frame;
	const reachOf = ( rect ) => ( 'right' === physical ? rect.right : -rect.left );
	const frameReach = 'right' === physical ? frame.right : -frame.left;
	const documentReach = frameReach + analysis.page.excess;

	const rectOf = ( element ) => {
		const entry = snapshot.for( element );

		return entry ? entry.rect : geometry.rect( element );
	};

	const found = [];
	let probes = 0;

	for ( const entry of snapshot.entries ) {
		if ( probes >= MAX_TEXT_CANDIDATES ) {
			break;
		}

		if ( entry.chrome || NO_BOX.indexOf( entry.display ) !== -1 || entry.rect.width <= 0 ) {
			continue;
		}

		// Text of its own is the only thing that can overflow a box without
		// widening it. Where the box sits is not a filter: a code block inside a
		// padded footer ends well short of the edge, and its line does not.
		if ( ! hasOwnText( entry.element ) ) {
			continue;
		}

		// A box that clips its own overflow keeps its text to itself.
		if ( scrollContainers.facts( entry.element ).clipsX ) {
			continue;
		}

		probes++;
		instruments.count( 'viewport.textProbes' );

		const overflow = entry.element.scrollWidth - entry.element.clientWidth;

		if ( overflow <= epsilon ) {
			continue;
		}

		const reach = reachOf( entry.rect ) + overflow;

		// Only content that explains where the document actually ends.
		if ( reach < documentReach - epsilon ) {
			continue;
		}

		const chain = clipChain.of( entry.element, entry.rect, { rectOf } );
		const clipped = chain.clippers.some( ( clipper ) => clipper.axes.x && reachOf( clipper.rect ) < reach - tolerance );
		const contained = chain.barriers.some( ( barrier ) => reachOf( rectOf( barrier.element ) ) < reach - tolerance );

		if ( clipped || contained ) {
			continue;
		}

		found.push( {
			entry,
			side,
			overhang: reach - frameReach,
			outcome,
			visibleRect: chain.visibleRect,
			textOverflow: overflow,
		} );
	}

	instruments.count( 'viewport.textOverflowFound', found.length );

	return found;
}

/**
 * Does the work.
 *
 * @param {Object} scan The scan context.
 * @return {Object} The analysis.
 */
function analyse( scan ) {
	const { snapshot, geometry, scrollContainers, containingBlocks, clipChain, instruments, context } = scan;

	instruments.start( 'viewport:analysis' );

	const epsilon = threshold( 'overflowEpsilonPx' );
	const tolerance = threshold( 'rectEpsilonPx' );
	const viewport = context.viewport;
	const axes = context.axes;
	const html = document.documentElement;
	const body = document.body;

	instruments.count( 'viewport.layoutReads' );

	const scrollWidth = ( document.scrollingElement || html ).scrollWidth;
	const excess = Math.max( 0, scrollWidth - viewport.width );
	const overflow = scrollContainers.viewportOverflow();
	const rootClipsX = scrollContainers.facts( html ).clipsX || ( !! body && scrollContainers.facts( body ).clipsX );

	// How much excess it takes before a real horizontal scroll is material -
	// whichever is larger, an absolute number of pixels or a share of this
	// viewport's width. This decides severity and nothing else: whether the
	// condition exists at all is `reportable`, and that is the browser's answer.
	const materialFloor = Math.max( threshold( 'materialOverflowPx' ), viewport.width * threshold( 'materialOverflowRatio' ) );

	const horizontal = 'horizontal' === axes.inlineAxis;
	const edges = {
		start: { logical: horizontal ? 'inlineStart' : 'blockStart', physical: horizontal ? axes.inlineStart : axes.blockStart },
		end: { logical: horizontal ? 'inlineEnd' : 'blockEnd', physical: horizontal ? axes.inlineEnd : axes.blockEnd },
	};

	// The page's natural horizontal extent - the initial containing block - in
	// the viewport coordinates the snapshot was measured in. Horizontal overflow
	// does not care where on the page an element sits vertically.
	const frame = {
		top: -Infinity,
		bottom: Infinity,
		left: -viewport.scrollX,
		right: viewport.width - viewport.scrollX,
	};

	/**
	 * How far a rectangle reaches past one side of the page, or 0.
	 *
	 * @param {Object} rect Rectangle.
	 * @param {string} side 'start' or 'end'.
	 * @return {number} Overhang in px, 0 at or below the epsilon.
	 */
	const overhang = ( rect, side ) => geometry.logicalOverflow( rect, frame )[ edges[ side ].logical ];

	/**
	 * A snapshot rectangle where there is one, so ancestors are not re-measured.
	 *
	 * @param {Element} element Element.
	 * @return {Object} Rectangle.
	 */
	const rectOf = ( element ) => {
		const entry = snapshot.for( element );

		return entry ? entry.rect : geometry.rect( element );
	};

	const counts = {
		entries: snapshot.entries.length,
		beyond: 0,
		fixed: 0,
		svg: 0,
		clipped: 0,
		limited: 0,
		inconsistent: 0,
		survivors: 0,
	};

	// The end edge only matters when the browser reports an excess or the root
	// clips. A healthy page with a carousel parked past the end edge is not asked
	// to explain every slide.
	const endMatters = excess > epsilon || rootClipsX;

	// ------------------------------------------------------- beyond an edge
	const entries = snapshot.entries;
	const outside = new Uint8Array( entries.length );
	const beyond = [];

	for ( let i = 0; i < entries.length; i++ ) {
		const entry = entries[ i ];
		let inside = -1 === entry.parent ? 0 : outside[ entry.parent ];

		// A viewport-contained fixed box, and everything inside it, adds nothing
		// to the page's scroll extent (FIXEDCB-01, VP-CONTRIB-TT). A fixed box
		// whose containing block is an element is not excluded here: it moves
		// with that element and is judged like anything else.
		if ( ! inside && 'fixed' === entry.position && containingBlocks.forFixed( entry.element ).viewportRelative ) {
			inside = INSIDE_FIXED;
		}

		outside[ i ] = inside || ( 'svg' === entry.tag ? INSIDE_SVG : 0 );

		if ( entry.chrome || NO_BOX.indexOf( entry.display ) !== -1 || ( 0 === entry.rect.width && 0 === entry.rect.height ) ) {
			continue;
		}

		const start = overhang( entry.rect, 'start' );
		const end = endMatters ? overhang( entry.rect, 'end' ) : 0;

		if ( ! start && ! end ) {
			continue;
		}

		if ( INSIDE_FIXED === inside ) {
			counts.fixed++;
			continue;
		}

		// SVG content is painted past its svg box but never extends the page;
		// the svg element's own box is what counts.
		if ( INSIDE_SVG === inside ) {
			counts.svg++;
			continue;
		}

		if ( start ) {
			beyond.push( { entry, side: 'start', overhang: start } );
		}

		if ( end ) {
			beyond.push( { entry, side: 'end', overhang: end } );
		}
	}

	counts.beyond = beyond.length;

	// ------------------------------------------------------------ survival
	const survivors = [];

	for ( const item of beyond ) {
		instruments.count( 'viewport.clipChains' );

		const chain = clipChain.of( item.entry.element, item.entry.rect, { rectOf } );
		let fate = null;
		let clippedByRoot = false;
		let unreachable = false;

		for ( const clipper of chain.clippers ) {
			if ( clipper.removedEverything ) {
				fate = 'clipped';
				break;
			}

			if ( ! clipper.axes.x ) {
				continue;
			}

			const remaining = overhang( clipper.visibleRect, item.side );
			const root = clipper.element === html || clipper.element === body;

			if ( root ) {
				// html and body are the outermost clippers there are. If the
				// overhang survives them, body is itself wider than the page and
				// is the candidate; this element only shares its edge.
				if ( remaining ) {
					fate = 'limited';
				} else {
					clippedByRoot = true;
				}

				break;
			}

			if ( ! remaining ) {
				fate = 'clipped';
				break;
			}

			if ( remaining < item.overhang - tolerance ) {
				// A clipper that itself reaches past the edge limits this element
				// to its own box, and is judged in its own right.
				fate = 'limited';
				break;
			}
		}

		if ( ! fate && ! clippedByRoot ) {
			for ( const barrier of chain.barriers ) {
				const reach = overhang( rectOf( barrier.element ), item.side );

				if ( ! reach ) {
					unreachable = true;
					break;
				}

				if ( reach < item.overhang - tolerance ) {
					fate = 'limited';
					break;
				}
			}
		}

		if ( fate ) {
			counts[ fate ]++;
			continue;
		}

		let outcome = OUTCOME.UNREACHABLE;

		if ( clippedByRoot ) {
			outcome = OUTCOME.BODY;
		} else if ( 'end' === item.side && ! unreachable ) {
			outcome = overflow.scrollableX ? OUTCOME.SCROLLS : OUTCOME.HIDDEN;
		}

		// The browser's own number bounds what any element can be adding to it.
		// An element reaching further than the page's scroll extent is being
		// limited by something this analysis did not model, so it is not
		// offered as evidence for that extent.
		if ( ( OUTCOME.SCROLLS === outcome || OUTCOME.HIDDEN === outcome ) && item.overhang > excess + epsilon ) {
			counts.inconsistent++;
			continue;
		}

		survivors.push( { ...item, outcome, visibleRect: chain.visibleRect } );
	}

	counts.survivors = survivors.length;

	instruments.count( 'viewport.beyond', counts.beyond );
	instruments.count( 'viewport.survivors', counts.survivors );
	instruments.stop( 'viewport:analysis' );

	return {
		epsilon,
		frame,
		page: {
			viewportWidth: viewport.width,
			viewportHeight: viewport.height,
			documentWidth: scrollWidth,
			excess,
			innerWidth: viewport.innerWidth,
			scrollbarGutter: viewport.scrollbarGutterX,
			devicePixelRatio: viewport.devicePixelRatio,
			scrollX: viewport.scrollX,
			direction: context.direction,
			writingMode: context.writingMode,
			overflow: {
				x: overflow.x,
				computedX: overflow.computedX,
				source: overflow.sourceName,
				scrollable: overflow.scrollableX,
				rootClipsX,
			},
			edges,
		},
		scroll: {
			reportable: overflow.scrollableX && excess > epsilon,
			material: excess >= materialFloor,
			materialFloor,
			candidates: survivors.filter( ( item ) => OUTCOME.SCROLLS === item.outcome ),
		},
		clipped: {
			candidates: survivors.filter( ( item ) => OUTCOME.SCROLLS !== item.outcome ),
		},
		counts,
	};
}
