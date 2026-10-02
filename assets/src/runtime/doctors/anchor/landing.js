/**
 * Anchor Doctor: the landing the browser has already made.
 *
 * Nothing here predicts where a click would take a visitor. Fragment scrolling
 * is not `offsetTop - headerHeight`: it aligns the destination's scroll-margin
 * edge with the scroll-padding line of every scrolling area around it, scrolls
 * `overflow: hidden` areas too, stops short at the end of the page, and can be
 * moved again by scroll snapping (AN-LANDING-TT). Rather than re-implement
 * that, this reads the result - the address the page is at now, the element
 * the browser made `:target`, and where that element is.
 *
 * **The destination** is the element the active fragment resolves to, and the
 * browser has to agree: it must also be the element matching `:target`. The
 * two part company when a script changed the address with history.pushState,
 * which moves neither `:target` nor the page; when a text fragment put
 * `:target` on the text it found; and when the element only arrived after the
 * navigation. In each, the page is not showing a fragment landing.
 *
 * **The landing** is checked, not assumed. For the page and every scrolling
 * area around the destination that can scroll vertically, the destination's
 * scroll-margin edge is on that area's scroll-padding line - or short of it
 * because the area is scrolled as far as it goes. Otherwise the visitor has
 * scrolled on, or the page has moved underneath, and there is no landing to
 * diagnose. A page at the very top has not been moved by anything: whatever
 * covers the top of a page covers it on every visit.
 *
 * Which edge that is depends on the engine when the destination is an inline
 * one: Chromium aligns the destination's own inline box, Gecko and WebKit the
 * line box it sits on, and on a legacy `<a name>` beside an inline-block those
 * are 13px apart. Both are landings that engine made, so both are tried
 * (lineTopOf, A-17, AN-39).
 *
 * **The first line** is what a visitor reads when they arrive: the first line
 * of text at the destination, laid out as the browser laid it out. A section
 * whose padding is under the header but whose heading is not has nothing
 * hidden. An empty anchor - `<a id>` or `<a name>` placed before a heading -
 * is a point, and what a visitor lands on is the text that follows it.
 *
 * Horizontal writing modes only: in a vertical one the block axis is
 * horizontal and headers do not work this way. Such a page is not diagnosed.
 */

import { threshold } from '../../config/thresholds.js';
import { layerOf } from './cover.js';

/** How many text nodes are looked at to find the first line. A work bound. */
const TEXT_BUDGET = 256;

/** How many nodes either side of an inline destination share its line. A work bound. */
const LINE_BUDGET = 32;

/**
 * A computed scroll-padding in pixels, or NaN when it cannot be read.
 *
 * The computed value keeps a percentage, and a calc() of one, as written; both
 * resolve against the scrollport's height. Anything else is left unread
 * rather than guessed at.
 *
 * @param {string} value Computed value.
 * @param {number} basis The scrollport's height.
 * @return {number} Pixels.
 */
function paddingPx( value, basis ) {
	if ( ! value || 'auto' === value ) {
		return 0;
	}

	const plain = /^(-?[\d.]+)(px|%)$/.exec( value );

	if ( plain ) {
		return parseFloat( plain[ 1 ] ) * ( '%' === plain[ 2 ] ? basis / 100 : 1 );
	}

	const calc = /^calc\((-?[\d.]+)% ([+-]) ([\d.]+)px\)$/.exec( value );

	return calc ? ( parseFloat( calc[ 1 ] ) * basis ) / 100 + ( '-' === calc[ 2 ] ? -1 : 1 ) * parseFloat( calc[ 3 ] ) : NaN;
}

/**
 * The element the active fragment names, when the browser agrees.
 *
 * @param {Object} scan     Scan context.
 * @param {Object} found    resolve() of the active fragment.
 * @param {Object} counts   Counters.
 * @return {Element|null} The destination.
 */
export function destinationOf( scan, found, counts ) {
	const target = found.element;

	// The browser's own record of the last fragment navigation.
	if ( ! target.matches( ':target' ) ) {
		counts.notTarget++;
		return null;
	}

	const entry = scan.snapshot.for( target );

	// display:none, display:contents, content-visibility:hidden, and anything
	// inside those, are not scrolled to at all (AN-RESOLVE-TT).
	if ( ! entry || entry.chrome || 'none' === entry.display || 'contents' === entry.display || scan.visibility.hiddenByAncestor( target ) ) {
		counts.notRendered++;
		return null;
	}

	// Nor is anything inside a fixed or sticky layer: it is already on screen.
	if ( layerOf( scan, target ) ) {
		counts.pinned++;
		return null;
	}

	return target;
}

/**
 * One node's box, when it has one worth putting on a line.
 *
 * @param {Object} scan Scan context.
 * @param {Node}   node Element or text node.
 * @return {Object|null} Plain rectangle.
 */
function boxOf( scan, node ) {
	if ( Node.ELEMENT_NODE === node.nodeType ) {
		const style = scan.styles.of( node );

		// Out of flow: an absolutely positioned or floated box is not on the
		// line, whatever part of the destination's box it draws over.
		if ( 'absolute' === style.position || 'fixed' === style.position || 'none' !== scan.styles.prop( node, 'float' ) ) {
			return null;
		}

		const entry = scan.snapshot.for( node );

		return entry ? entry.rect : scan.geometry.rect( node );
	}

	if ( Node.TEXT_NODE !== node.nodeType || ! node.data.trim() ) {
		return null;
	}

	const range = document.createRange();

	range.selectNodeContents( node );
	scan.instruments.count( 'rectReads' );

	return scan.geometry.plain( range.getBoundingClientRect() );
}

/**
 * The top of the line box an inline destination shares with its neighbours.
 *
 * Engines do not agree on which box a fragment scroll aligns when the
 * destination is inline. Measured on a legacy `<a name="plans"></a>` placed
 * before a 44px inline-block, four engines, the same layout to half a pixel:
 *
 *   Chrome 153, Edge 153     the anchor's own inline box on the padding line
 *   Firefox 155, WebKit 26   the top of the line box, 12.8px higher
 *
 * Each engine's `scrollIntoView`, its second same-document navigation and a
 * real link click all land on that engine's own offset, and the page then
 * does not move - so all four are at a native landing and only the box
 * differs. The same anchor before a block element, where the line box is the
 * anchor's own zero-height box, lands identically in all four.
 *
 * A destination whose own box is empty has no line to share, and a block one
 * does not sit on a line at all: both return null and are measured against
 * their own box, exactly as before.
 *
 * @param {Object}  scan   Scan context.
 * @param {Element} target The destination.
 * @param {Object}  rect   Its rectangle.
 * @return {number|null} The line box's top, when it is above the destination's.
 */
function lineTopOf( scan, target, rect ) {
	const entry = scan.snapshot.for( target );
	const display = entry ? entry.display : scan.styles.of( target ).display;

	if ( 0 !== display.indexOf( 'inline' ) || rect.height < 1 ) {
		return null;
	}

	let top = rect.top;

	// Outwards from the destination, stopping at the first box clear of it:
	// that box is on another line, and so is everything past it.
	for ( const step of [ 'previousSibling', 'nextSibling' ] ) {
		let node = target[ step ];

		for ( let examined = 0; node && examined < LINE_BUDGET; examined++, node = node[ step ] ) {
			const box = boxOf( scan, node );

			// Collapsed whitespace and anything with no box of its own is not
			// an occupant of the line and does not end it either.
			if ( ! box || box.width < 1 || box.height < 1 ) {
				continue;
			}

			if ( box.bottom <= rect.top || box.top >= rect.bottom ) {
				break;
			}

			top = Math.min( top, box.top );
		}
	}

	return top < rect.top ? top : null;
}

/**
 * Whether every scrolling area is settled with one box on its padding line.
 *
 * The areas are annotated only when they all are: a rejected alignment leaves
 * nothing behind for the evidence to pick up.
 *
 * @param {Array<Object>} areas   The scrolling areas.
 * @param {number}        top     The candidate box's top.
 * @param {number}        margin  The destination's scroll-margin.
 * @param {number}        epsilon The landing tolerance.
 * @return {Object|null} { clamped }, or null.
 */
function settledAt( areas, top, margin, epsilon ) {
	const settled = [];
	let clamped = false;

	for ( const area of areas ) {
		const distance = top - margin - ( area.top + area.px );

		if ( Math.abs( distance ) <= epsilon ) {
			settled.push( { distance, state: 'aligned' } );
		} else if ( distance > 0 && area.offset >= area.max - epsilon ) {
			settled.push( { distance, state: 'end' } );
			clamped = true;
		} else if ( distance < 0 && area.offset <= epsilon ) {
			settled.push( { distance, state: 'start' } );
			clamped = true;
		} else {
			return null;
		}
	}

	areas.forEach( ( area, index ) => Object.assign( area, settled[ index ] ) );

	return { clamped };
}

/**
 * Whether the page is where native navigation to this destination put it.
 *
 * @param {Object}  scan   Scan context.
 * @param {Element} target The destination.
 * @param {Object}  rect   Its rectangle.
 * @param {Object}  counts Counters.
 * @return {Object|null} The landing, or null when the page is not at one.
 */
export function landingOf( scan, target, rect, counts ) {
	const { styles, scrollContainers, geometry } = scan;
	const epsilon = threshold( 'anchorLandingEpsilonPx' );
	const margin = parseFloat( styles.of( target ).scrollMarginTop ) || 0;
	const root = document.scrollingElement || document.documentElement;
	const areas = [];

	for ( const ancestor of scan.ancestors.chain( target ) ) {
		const facts = scrollContainers.facts( ancestor );

		if ( facts.isScrollContainer && facts.hasScrollRangeY ) {
			const box = geometry.rect( ancestor );

			areas.push( {
				element: ancestor,
				top: box.top + ancestor.clientTop,
				basis: ancestor.clientHeight,
				padding: styles.of( ancestor ).scrollPaddingTop,
				offset: ancestor.scrollTop,
				max: ancestor.scrollHeight - ancestor.clientHeight,
			} );
		}
	}

	counts.nested = areas.length;

	// The page itself. Its scroll-padding is the root element's: body's is not
	// used for the viewport (AN-LANDING-TT).
	areas.push( {
		element: null,
		top: 0,
		basis: scan.context.viewport.height,
		padding: styles.of( document.documentElement ).scrollPaddingTop,
		offset: scan.context.viewport.scrollY,
		max: root.scrollHeight - root.clientHeight,
	} );

	// Scroll-padding belongs to the area, not to the box being aligned, so it
	// is resolved once and not again per candidate.
	for ( const area of areas ) {
		area.px = paddingPx( area.padding, area.basis );

		if ( isNaN( area.px ) ) {
			counts.unreadPadding++;
			return null;
		}
	}

	// The destination's own box is what Chromium aligns; the line box it sits
	// on is what Gecko and WebKit align. Both are native landings, so the page
	// is at one if it is settled on either.
	const line = lineTopOf( scan, target, rect );
	const candidates = [ { box: 'own', top: rect.top } ];

	if ( null !== line ) {
		candidates.push( { box: 'line', top: line } );
	}

	let landed = null;
	let aligned = null;

	for ( const candidate of candidates ) {
		landed = settledAt( areas, candidate.top, margin, epsilon );

		if ( landed ) {
			aligned = candidate.box;
			break;
		}
	}

	if ( ! landed ) {
		counts.moved++;
		return null;
	}

	counts.lineAligned += 'line' === aligned ? 1 : 0;

	if ( ! areas.some( ( area ) => area.offset > epsilon ) ) {
		counts.atTop++;
		return null;
	}

	return { margin, marginValue: styles.of( target ).scrollMarginTop, areas, aligned, state: landed.clamped ? 'clamped' : 'aligned' };
}

/**
 * The visible part of one text node's first line, if it has one.
 *
 * @param {Object} scan Scan context.
 * @param {Text}   node Text node.
 * @return {Object|null} { node, element, rect }.
 */
function lineOf( scan, node ) {
	const element = node.parentElement;
	const entry = element ? scan.snapshot.for( element ) : null;

	// Hidden, see-through, WordPress chrome, or pinned somewhere of its own:
	// none of it is what navigation brought to the top.
	if ( ! entry || entry.chrome || 'visible' !== entry.visibility || scan.visibility.transparentBy( element ) || layerOf( scan, element ) ) {
		return null;
	}

	const range = document.createRange();

	range.selectNodeContents( node );
	scan.instruments.count( 'rectReads' );

	const box = [ ...range.getClientRects() ].find( ( fragment ) => fragment.width >= 1 && fragment.height >= 1 );

	if ( ! box ) {
		return null;
	}

	const own = scan.geometry.plain( box );
	let visible = scan.clipChain.of( element, own ).visibleRect;
	const facts = scan.scrollContainers.facts( element );

	// The text's own element clipping it: the visually-hidden idiom is a 1px
	// box with its overflow hidden.
	if ( visible && ( facts.clipsX || facts.clipsY ) ) {
		visible = scan.geometry.intersect( visible, {
			left: facts.clipsX ? entry.rect.left : visible.left,
			right: facts.clipsX ? entry.rect.right : visible.right,
			top: facts.clipsY ? entry.rect.top : visible.top,
			bottom: facts.clipsY ? entry.rect.bottom : visible.bottom,
		} );
	}

	// A whole line, top to bottom; a sliver is not something anybody reads.
	if ( ! visible || visible.width < 1 || visible.height < own.height - threshold( 'rectEpsilonPx' ) ) {
		return null;
	}

	return { node, element, rect: visible };
}

/**
 * The first line of text a visitor reads at the destination.
 *
 * @param {Object}  scan   Scan context.
 * @param {Element} target The destination.
 * @param {Object}  rect   Its rectangle.
 * @return {Object|null} { node, element, rect, within }.
 */
export function firstLine( scan, target, rect ) {
	const walker = document.createTreeWalker( document.documentElement, NodeFilter.SHOW_TEXT );

	walker.currentNode = target;

	for ( let examined = 0; examined < TEXT_BUDGET; examined++ ) {
		const node = walker.nextNode();

		if ( ! node ) {
			break;
		}

		if ( ! node.data.trim() ) {
			continue;
		}

		const line = lineOf( scan, node );
		const within = target.contains( node );

		// After an empty destination, only what follows it on screen.
		if ( line && ( within || line.rect.bottom > rect.top ) ) {
			return { ...line, within };
		}
	}

	return null;
}
