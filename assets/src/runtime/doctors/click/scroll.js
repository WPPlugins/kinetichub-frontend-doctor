/**
 * Click Doctor: whether a covered control is covered, or only scrolled under.
 *
 * This is the precision problem that decides whether Click Doctor can be
 * trusted on a real site. A page with a sticky header has, at almost every
 * scroll position, some link sitting underneath that header. The browser is
 * right that a click there lands on the header - and reporting it would be
 * reporting the design. The visitor sees a header over the content and
 * scrolls; that is what a sticky header is.
 *
 * So a covered point is sorted by whether scrolling can change it:
 *
 *   permanent   something covers it that moves with the control. An overlay
 *               in the same content, a pseudo-element of a sibling, a fixed
 *               widget over a fixed button. No scroll position helps.
 *
 *   detached    everything covering it stays put while the control moves: a
 *               fixed or sticky layer the control is not part of, or content
 *               outside a scroll container the control scrolls inside.
 *
 * A control covered only by detached layers is reported only when no scroll
 * position would uncover a usable part of it. A fixed header over the first
 * line of a page that has no room above it, a cookie banner over the last link
 * of a page that cannot scroll any further, a promotion fixed over a page one
 * screen tall - those are real. The same header over a link halfway down the
 * page is not.
 *
 * The reverse - content scrolling *over* a control that is itself fixed - is
 * not suppressed. A header that is meant to stay on top and does not is the
 * defect, even though it depends on where the page is scrolled to.
 *
 * Where the arithmetic cannot be done honestly - a control inside a sticky
 * element, a sticky layer in a nested scroller whose target does not scroll
 * with it - the control is treated as escapable and stays silent. That is
 * recall given up for precision, on purpose.
 */

import { threshold } from '../../config/thresholds.js';

/**
 * The fixed or sticky layer an element belongs to, if any.
 *
 * A `position: fixed` element inside a transformed ancestor is positioned
 * against that ancestor and scrolls with it, so it is not pinned to anything.
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} element The element.
 * @param {Map}     memo    Per-analysis cache.
 * @return {Object|null} { element, kind: 'fixed' | 'sticky' }, or null.
 */
export function pinOf( scan, element, memo ) {
	if ( memo.has( element ) ) {
		return memo.get( element );
	}

	let pin = null;

	for ( const node of [ element, ...scan.ancestors.chain( element ) ] ) {
		const position = scan.styles.of( node ).position;

		if ( 'sticky' === position ) {
			pin = { element: node, kind: 'sticky' };
			break;
		}

		if ( 'fixed' === position ) {
			pin = scan.containingBlocks.forFixed( node ).viewportRelative ? { element: node, kind: 'fixed' } : null;
			break;
		}
	}

	memo.set( element, pin );

	return pin;
}

/**
 * How a covering element can move relative to the control, if it can.
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} cover   A covering element.
 * @param {Element} control The control.
 * @param {Map}     memo    Per-analysis cache.
 * @return {Object|null} { scrollport, band }, or null when they move together.
 */
function detachment( scan, cover, control, memo ) {
	const pin = pinOf( scan, cover, memo );

	if ( pin && ! pin.element.contains( control ) ) {
		const scrollport = 'fixed' === pin.kind ? null : scan.scrollContainers.nearestScrollport( pin.element ).element;

		return { scrollport, band: scan.geometry.rect( pin.element ) };
	}

	// The control scrolls inside a container the cover is not part of.
	for ( const ancestor of scan.ancestors.chain( control ) ) {
		if ( ancestor.contains( cover ) ) {
			break;
		}

		const facts = scan.scrollContainers.facts( ancestor );

		if ( facts.isScrollContainer && ( facts.hasScrollRangeX || facts.hasScrollRangeY ) ) {
			return { scrollport: ancestor, band: scan.geometry.rect( cover ) };
		}
	}

	return null;
}

/**
 * One scrollport's frame on one axis: where it shows content, and how far the
 * content can move.
 *
 * @param {Object}       scan       Scan context.
 * @param {Element|null} scrollport Scroll container, or null for the viewport.
 * @param {boolean}      vertical   Which axis.
 * @return {Object} { start, end, low, high } - shifts are how far content can move.
 */
function frame( scan, scrollport, vertical ) {
	const rtl = ! vertical && 'right' === scan.context.axes.inlineStart;

	let start;
	let end;
	let offset;
	let range;

	if ( ! scrollport ) {
		const viewport = scan.context.viewport;
		const overflow = scan.scrollContainers.viewportOverflow();
		const root = document.documentElement;

		start = 0;
		end = vertical ? viewport.height : viewport.width;
		offset = vertical ? window.scrollY : window.scrollX;
		// A viewport whose overflow is hidden cannot be scrolled by a visitor.
		range = ( vertical ? overflow.scrollableY : overflow.scrollableX ) ? ( vertical ? root.scrollHeight - viewport.height : root.scrollWidth - viewport.width ) : 0;
	} else {
		const box = scan.geometry.rect( scrollport );

		start = vertical ? box.top + scrollport.clientTop : box.left + scrollport.clientLeft;
		end = start + ( vertical ? scrollport.clientHeight : scrollport.clientWidth );
		offset = vertical ? scrollport.scrollTop : scrollport.scrollLeft;
		range = vertical ? scrollport.scrollHeight - scrollport.clientHeight : scrollport.scrollWidth - scrollport.clientWidth;
	}

	range = Math.max( 0, range );

	// Content moves opposite to the scroll offset. A right-to-left scroller
	// runs from -range to 0.
	const min = rtl ? -range : 0;
	const max = rtl ? 0 : range;

	return { start, end, low: offset - max, high: offset - min, range };
}

/**
 * Whether some scroll position shows a usable part of the control clear of
 * every detached layer, on either axis of one scrollport.
 *
 * @param {Object}        scan       Scan context.
 * @param {Element|null}  scrollport Scroll container, or null for the viewport.
 * @param {Object}        extent     The control's visible rectangle.
 * @param {Array<Object>} bands      Rectangles of the layers that stay put.
 * @return {boolean} Whether it can be uncovered.
 */
function uncoverable( scan, scrollport, extent, bands ) {
	const usable = threshold( 'clickMinSurfacePx' );

	for ( const vertical of [ true, false ] ) {
		const axis = frame( scan, scrollport, vertical );

		if ( axis.range < threshold( 'minScrollRangePx' ) ) {
			continue;
		}

		const a = vertical ? extent.top : extent.left;
		const b = vertical ? extent.bottom : extent.right;

		// The parts of the scrollport no detached layer covers.
		const covered = bands
			.map( ( band ) => ( vertical ? [ band.top, band.bottom ] : [ band.left, band.right ] ) )
			.sort( ( x, y ) => x[ 0 ] - y[ 0 ] );

		let cursor = axis.start;
		const free = [];

		for ( const [ from, to ] of covered ) {
			if ( from > cursor ) {
				free.push( [ cursor, Math.min( from, axis.end ) ] );
			}

			cursor = Math.max( cursor, to );
		}

		free.push( [ cursor, axis.end ] );

		for ( const [ from, to ] of free ) {
			// Shifts that put at least a usable strip of the control inside
			// this free interval, and that the scroll range allows.
			const low = Math.max( axis.low, from + usable - b );
			const high = Math.min( axis.high, to - usable - a );

			if ( to - from >= usable && low <= high ) {
				return true;
			}
		}
	}

	return false;
}

/**
 * Whether a fully covered control is covered at every scroll position.
 *
 * @param {Object} scan      Scan context.
 * @param {Object} candidate The control.
 * @param {Object} result    Its sampling: every valid point blocked.
 * @param {Map}    memo      Per-analysis cache for pins.
 * @return {Object} { permanent, pinned } - pinned when a layer that stays on screen covers it for good.
 */
export function coverage( scan, candidate, result, memo ) {
	const control = candidate.element;
	const controlPin = pinOf( scan, control, memo );
	const layers = new Map();
	let permanent = true;

	for ( const point of result.blocked ) {
		const moves = point.cover.map( ( cover ) => detachment( scan, cover, control, memo ) );

		if ( moves.some( ( move ) => ! move ) ) {
			// Something covering this point moves with the control.
			continue;
		}

		permanent = false;

		for ( const move of moves ) {
			if ( ! layers.has( move.scrollport ) ) {
				layers.set( move.scrollport, [] );
			}

			layers.get( move.scrollport ).push( move.band );
		}
	}

	if ( permanent ) {
		return { permanent: true };
	}

	// A control inside a sticky element may or may not move when scrolled,
	// depending on whether it is stuck. That cannot be told read-only.
	if ( controlPin && 'sticky' === controlPin.kind ) {
		return { permanent: false };
	}

	const bar = scan.context.adminBar;

	for ( const [ scrollport, bands ] of layers ) {
		// A fixed control does not move when the page scrolls, and nothing
		// moves when a scroller it is not inside scrolls.
		const moves = scrollport ? scrollport.contains( control ) : ! controlPin;

		// The strip under the admin bar is not somewhere a control can be
		// scrolled to and used: for a visitor it is where the fixed layer
		// itself sits, pushed down here only because somebody is signed in.
		if ( ! scrollport && bar.present && 'fixed' === bar.position ) {
			bands.push( bar.rect );
		}

		if ( moves && uncoverable( scan, scrollport, scrollport ? candidate.entry.rect : candidate.clip.visibleRect, bands ) ) {
			return { permanent: false };
		}
	}

	return { permanent: true, pinned: true };
}
