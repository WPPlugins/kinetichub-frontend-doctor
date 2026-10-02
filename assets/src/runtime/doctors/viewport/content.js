/**
 * Viewport Doctor: whether clipped content is worth a warning.
 *
 * The browser can prove that part of an element lies past an edge nobody can
 * scroll to. It cannot prove that anybody minds. A theme that sets
 * `overflow-x: hidden` on body is very often doing it on purpose - to hide a
 * decorative shape, a slider that peeks at its next slide, a menu parked off to
 * the side - and a scanner that warns about every one of those is a scanner
 * people learn to ignore.
 *
 * So clipping is judged by what is actually cut, looked at element by element
 * rather than inferred from sizes:
 *
 *   warning   a visible element straddles the edge and text, or something a
 *             visitor could use, is on the far side of it
 *   notice    the same, but only media is cut, or the element is marked up as
 *             a carousel, which commonly extends past the edge by design
 *   nothing   the element is entirely past the edge (parked), unpainted,
 *             marked decorative, or nothing meaningful is on the far side
 *
 * Text is measured with Range rectangles, which reads layout and changes
 * nothing. The work is bounded per element, and running out of budget before
 * finding anything counts as finding nothing.
 */

import { threshold } from '../../config/thresholds.js';

/** Things a visitor could press, type into or focus. */
const INTERACTIVE = 'a[href],button,input:not([type="hidden"]),select,textarea,summary,[tabindex]:not([tabindex="-1"]),[contenteditable=""],[contenteditable="true"]';

/** Media whose box being cut is visible but not necessarily meaningful. */
const MEDIA = 'img,video,canvas,iframe,picture,object,embed';

/**
 * Markup that declares a carousel: the ARIA carousel pattern, and the root and
 * slide classes of the slider libraries WordPress sites load most. A peeking
 * next slide is the design, not the defect.
 */
const CAROUSEL = '[aria-roledescription],.swiper,.swiper-slide,.slick-slider,.slick-slide,.splide,.splide__slide,.flickity-enabled,.owl-carousel,.glide,.keen-slider';

/** Markup that declares an element decorative or absent from the page's meaning. */
const DECORATIVE = '[aria-hidden="true"],[role="presentation"],[role="none"]';

/** How many descendants of one element are examined before giving up. A work bound, not a diagnostic one. */
const MAX_PROBES = 200;

/**
 * Assesses one clipped contributor.
 *
 * @param {Object} scan        Scan context.
 * @param {Object} analysis    Viewport analysis.
 * @param {Object} contributor Contributor from attribution.
 * @return {Object} What is cut, and the level that justifies.
 */
export function assessClipped( scan, analysis, contributor ) {
	const { snapshot, geometry, scrollContainers, instruments } = scan;
	const epsilon = threshold( 'overflowEpsilonPx' );
	const frame = analysis.frame;
	const logical = contributor.logicalEdge;
	const physical = contributor.physicalEdge;
	const element = contributor.element;
	const html = document.documentElement;

	instruments.start( 'viewport:content' );

	/**
	 * Whether a rectangle reaches past the contributor's edge.
	 *
	 * @param {Object} rect Rectangle.
	 * @return {boolean} Whether it does.
	 */
	const past = ( rect ) => geometry.logicalOverflow( rect, frame )[ logical ] > 0;

	const visible = contributor.visibleRect;
	const inside = !! visible && ( 'right' === physical ? visible.left < frame.right - epsilon : visible.right > frame.left + epsilon );

	const paint = paintState( scan, contributor.entry );
	const decorative = !! element.closest( DECORATIVE );
	const carousel = !! element.closest( CAROUSEL );

	/**
	 * Whether a descendant is hidden by a clipping box between it and the contributor.
	 *
	 * @param {Node} node Descendant.
	 * @return {boolean} Whether something inside the contributor clips it.
	 */
	const clippedWithin = ( node ) => {
		for ( let ancestor = node.parentElement; ancestor && ancestor !== element && ancestor !== html; ancestor = ancestor.parentElement ) {
			if ( scrollContainers.facts( ancestor ).clipsX ) {
				return true;
			}
		}

		return false;
	};

	/**
	 * Whether any element matching a selector, within the contributor, is cut.
	 *
	 * @param {string} selector Selector.
	 * @return {boolean} Whether one reaches past the edge.
	 */
	const cut = ( selector ) => {
		const nodes = element.matches( selector ) ? [ element ] : [];

		for ( const node of element.querySelectorAll( selector ) ) {
			if ( nodes.length >= MAX_PROBES ) {
				break;
			}

			nodes.push( node );
		}

		instruments.count( 'viewport.contentProbes', nodes.length );

		return nodes.some( ( node ) => {
			const entry = snapshot.for( node );

			return (
				!! entry &&
				'visible' === entry.visibility &&
				( entry.rect.width > 0 || entry.rect.height > 0 ) &&
				past( entry.rect ) &&
				! node.closest( DECORATIVE ) &&
				! clippedWithin( node )
			);
		} );
	};

	const meaningful = inside && paint.painted && ! decorative;
	const interactive = meaningful && cut( INTERACTIVE );
	const text = meaningful && cutText( scan, element, past, clippedWithin );
	const media = meaningful && ! text && ! interactive && cut( MEDIA );

	let level = 'none';

	if ( text || interactive ) {
		level = carousel ? 'notice' : 'warning';
	} else if ( media ) {
		level = 'notice';
	}

	instruments.stop( 'viewport:content' );

	return { level, inside, painted: paint.painted, paintReason: paint.reason, decorative, carousel, text, interactive, media };
}

/**
 * Whether visible text inside an element runs past the edge.
 *
 * @param {Object}   scan          Scan context.
 * @param {Element}  element       The contributor.
 * @param {Function} past          Whether a rectangle reaches past the edge.
 * @param {Function} clippedWithin Whether a node is clipped inside the contributor.
 * @return {boolean} Whether text is cut.
 */
function cutText( scan, element, past, clippedWithin ) {
	const { snapshot, instruments } = scan;
	const walker = document.createTreeWalker( element, NodeFilter.SHOW_TEXT );
	const range = document.createRange();
	let probes = 0;

	for ( let node = walker.nextNode(); node && probes < MAX_PROBES; node = walker.nextNode() ) {
		if ( ! /\S/.test( node.nodeValue ) ) {
			continue;
		}

		const parent = node.parentElement;
		const entry = parent ? snapshot.for( parent ) : null;

		if ( ! entry || 'visible' !== entry.visibility || ! past( entry.rect ) || parent.closest( DECORATIVE ) || clippedWithin( node ) ) {
			continue;
		}

		probes++;
		range.selectNodeContents( node );
		instruments.count( 'viewport.textRanges' );

		for ( const rect of range.getClientRects() ) {
			if ( rect.width > 0 && past( rect ) ) {
				return true;
			}
		}
	}

	return false;
}

/**
 * Whether an element is painted at all, and if not, why.
 *
 * `visibility` inherits, so the snapshot's value already accounts for
 * ancestors. `opacity` does not, so the chain is walked for it. This is a fact
 * for explanation and ranking - an unpainted box still widens a page - and
 * never a reason on its own to drop an element from Viewport Doctor.
 *
 * @param {Object} scan  Scan context.
 * @param {Object} entry Snapshot entry.
 * @return {Object} { painted, reason } where reason names the property.
 */
export function paintState( scan, entry ) {
	const { styles, snapshot, instruments } = scan;

	if ( 'visible' !== entry.visibility ) {
		return { painted: false, reason: 'visibility: ' + entry.visibility };
	}

	instruments.count( 'viewport.styleProps' );

	const clipPath = styles.of( entry.element ).clipPath;

	if ( clipPath && 'none' !== clipPath ) {
		return { painted: false, reason: 'clip-path: ' + clipPath };
	}

	for ( let current = entry; current; current = -1 === current.parent ? null : snapshot.entries[ current.parent ] ) {
		instruments.count( 'viewport.styleProps' );

		if ( parseFloat( styles.of( current.element ).opacity ) <= 0 ) {
			return { painted: false, reason: 'opacity: 0' };
		}
	}

	return { painted: true, reason: null };
}
