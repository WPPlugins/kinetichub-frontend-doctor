/**
 * Anchor Doctor: what is drawn over the first line a visitor lands on.
 *
 * Asked of the browser, point by point along the middle of the line - half a
 * pixel past it, because the question is whether more than half of the line is
 * hidden - and nothing reasoned out of z-index or DOM order. A point counts
 * against the destination only when all of this holds:
 *
 *   on top       the topmost element the browser returns there, WordPress
 *                chrome aside, is not the destination's own content
 *   pinned       it belongs to a fixed or sticky layer: a header that stays at
 *                the top while the page scrolls under it. Content that simply
 *                overlaps the heading is a layout question, not a landing one.
 *                A fixed element inside a transformed ancestor scrolls with it
 *                and is not pinned to anything (FIXEDCB).
 *   at the top   the covering part of it lies wholly above the middle of the
 *                screen: a header, a notice bar. A cookie bar along the bottom
 *                is not what fragment navigation scrolls a heading under, and
 *                a layer over the middle of the screen is the page's
 *                foreground - an open menu, a modal - and is set aside whole.
 *   painted      something of it is painted at that point: a background colour
 *                at any opacity, a background image, a backdrop filter, an image
 *                or frame. A header with nothing painted behind its links shows
 *                the heading through it.
 *
 * The WordPress admin bar is skipped, not subtracted. Only an administrator
 * sees it, so a point where it is the only thing over the line is not the
 * site's; a point where the site's own header sits beneath it is exactly what
 * a visitor would have over the line. (WordPress's own admin-bar CSS gives the
 * page `scroll-padding-top` the bar's height, so a real landing already starts
 * below it.)
 *
 * What cannot be seen: a layer with pointer-events: none is never returned by
 * a hit test, so an opaque header that ignores the pointer is not found. That
 * is recall given up for a hit test that never guesses at paint order.
 */

import { threshold } from '../../config/thresholds.js';
import { openModal } from '../../services/dialogs.js';

/** Elements that paint their whole box. */
const REPLACED = [ 'IMG', 'svg', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED' ];

/**
 * The outermost fixed or sticky element an element belongs to.
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} element Element.
 * @return {Element|null} The layer.
 */
export function layerOf( scan, element ) {
	let layer = null;

	for ( const node of [ element, ...scan.ancestors.chain( element ) ] ) {
		const position = scan.styles.of( node ).position;

		if ( 'sticky' === position || ( 'fixed' === position && scan.containingBlocks.forFixed( node ).viewportRelative ) ) {
			layer = node;
		}
	}

	return layer;
}

/**
 * A computed colour's alpha.
 *
 * @param {string} color Computed colour.
 * @return {number} Alpha, 0 to 1.
 */
function alpha( color ) {
	if ( ! color || 'transparent' === color ) {
		return 0;
	}

	const slash = /\/\s*([\d.]+)(%?)\s*\)$/.exec( color );

	if ( slash ) {
		return parseFloat( slash[ 1 ] ) / ( slash[ 2 ] ? 100 : 1 );
	}

	const rgba = /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\s*\)$/.exec( color );

	return rgba ? parseFloat( rgba[ 1 ] ) : 1;
}

/**
 * Whether an element paints anything across its box.
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} element Element.
 * @return {boolean} Whether it does.
 */
function paints( scan, element ) {
	const style = scan.styles.of( element );

	return (
		'visible' === style.visibility &&
		( REPLACED.indexOf( element.tagName ) !== -1 || 'none' !== style.backgroundImage || alpha( style.backgroundColor ) > 0 || ( !! style.backdropFilter && 'none' !== style.backdropFilter ) )
	);
}

/**
 * Whether a point lies in a rectangle.
 *
 * @param {Object} rect Rectangle.
 * @param {number} x    Viewport x.
 * @param {number} y    Viewport y.
 * @return {boolean} Whether it does.
 */
function holds( rect, x, y ) {
	return rect.left <= x && x < rect.right && rect.top <= y && y < rect.bottom;
}

/**
 * What covers one point of the line.
 *
 * @param {Object}  scan   Scan context.
 * @param {Element} target The destination.
 * @param {Object}  line   The first line.
 * @param {number}  x      Viewport x.
 * @param {number}  y      Viewport y.
 * @return {Object} { kind, hit, layer, face, admin }.
 */
function pointAt( scan, target, line, x, y ) {
	const { exclusion, geometry } = scan;
	const { stack } = scan.hitTest.at( x, y );
	const index = stack.findIndex( ( element ) => ! exclusion.isWordPressChrome( element ) );
	const admin = stack.length > 0 && index !== 0;
	const hit = index === -1 ? null : stack[ index ];

	if ( ! hit || hit.contains( line.element ) || line.element.contains( hit ) ) {
		return { kind: admin ? 'admin' : 'visible', admin };
	}

	const layer = layerOf( scan, hit );

	if ( ! layer ) {
		return { kind: 'content', hit, admin };
	}

	if ( layer.contains( target ) || target.contains( layer ) ) {
		return { kind: 'inside', hit, admin };
	}

	const middle = scan.context.viewport.height / 2;
	const chain = [ hit ];

	// From the element hit up to the layer, and not a step past it: what is
	// above the layer is the page it is floating over.
	for ( const ancestor of hit === layer ? [] : scan.ancestors.chain( hit ) ) {
		chain.push( ancestor );

		if ( ancestor === layer ) {
			break;
		}
	}

	// The part of the layer that is doing the covering: the largest box
	// around the element hit that still sits wholly above the middle.
	let face = null;

	for ( const node of chain ) {
		const entry = scan.snapshot.for( node );
		const rect = entry ? entry.rect : geometry.rect( node );

		if ( rect.bottom > middle ) {
			break;
		}

		face = node;
	}

	if ( ! face ) {
		return { kind: 'low', hit, layer, admin };
	}

	// Painted here: anything of the layer the browser stacked at this point,
	// and any box around the element hit that holds the point, whether or not
	// it takes the pointer itself.
	const painted =
		! scan.visibility.transparentBy( hit ) &&
		( stack.some( ( element, i ) => i >= index && layer.contains( element ) && paints( scan, element ) ) ||
			chain.some( ( node ) => {
				const entry = scan.snapshot.for( node );

				return holds( entry ? entry.rect : geometry.rect( node ), x, y ) && paints( scan, node );
			} ) );

	return { kind: painted ? 'layer' : 'clear', hit, layer, face, admin };
}

/**
 * Whether the page's foreground is a layer: an open modal dialog, or anything
 * fixed or sticky at the middle of the screen.
 *
 * An open modal is the product's one definition of one (services/dialogs.js):
 * the native kind, or a declared custom one that is open. Click Doctor and
 * Floating UI defer to the same modal, so a modal sheet along the top of the
 * screen is never the header a landing opened under (INT-E-04).
 *
 * @param {Object}  scan   Scan context.
 * @param {Element} target The destination.
 * @return {string|null} Why, or null.
 */
export function foregroundOf( scan, target ) {
	if ( openModal( scan ) ) {
		return 'modal';
	}

	const viewport = scan.context.viewport;
	const { stack } = scan.hitTest.at( viewport.width / 2, viewport.height / 2 );
	const hit = stack.find( ( element ) => ! scan.exclusion.isWordPressChrome( element ) );
	const layer = hit ? layerOf( scan, hit ) : null;

	return layer && ! layer.contains( target ) && ! target.contains( layer ) ? 'centre' : null;
}

/**
 * Whether more than the threshold share of the first line is hidden under a
 * pinned layer, across its whole visible width.
 *
 * @param {Object}  scan   Scan context.
 * @param {Element} target The destination.
 * @param {Object}  line   The first line.
 * @param {Object}  counts Counters.
 * @return {Object} { hidden, points, layers, adminPoints, reason, y }.
 */
export function coverOf( scan, target, line, counts ) {
	const spacing = threshold( 'anchorLineSpacingPx' );
	const inset = threshold( 'clickSampleInsetPx' );
	const viewport = scan.context.viewport;
	const y = line.rect.top + line.rect.height * threshold( 'anchorHiddenLineShare' ) + 0.5;
	const left = Math.max( line.rect.left, 0 ) + inset;
	const right = Math.min( line.rect.right, viewport.width ) - inset;
	const result = { hidden: false, points: [], layers: new Map(), adminPoints: 0, reason: null, y };

	if ( y < 0 || y >= viewport.height ) {
		result.reason = 'offscreen';
		return result;
	}

	const steps = right > left ? Math.ceil( ( right - left ) / spacing ) : 0;

	for ( let i = 0; i <= steps; i++ ) {
		const x = steps ? left + ( ( right - left ) * i ) / steps : ( line.rect.left + line.rect.right ) / 2;
		const point = pointAt( scan, target, line, x, y );

		counts.points++;
		result.points.push( x );

		if ( point.admin ) {
			result.adminPoints++;
		}

		// One point where the line shows, or where something other than a
		// pinned header is on it, and the line is not hidden by a header.
		if ( 'layer' !== point.kind ) {
			result.reason = point.kind;
			return result;
		}

		if ( ! result.layers.has( point.layer ) ) {
			result.layers.set( point.layer, { layer: point.layer, face: point.face, hit: point.hit, points: 0 } );
		}

		const entry = result.layers.get( point.layer );

		entry.points++;

		// The widest covering part found for this layer names it.
		if ( entry.face !== point.face && point.face.contains( entry.face ) ) {
			entry.face = point.face;
		}
	}

	result.hidden = true;

	return result;
}
