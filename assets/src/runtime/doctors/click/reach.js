/**
 * Click Doctor: asking the browser where a click on a control lands.
 *
 * **Sample points.** A single centre point is not enough: an icon can cover
 * the centre of a perfectly usable button, and a badge can cover a corner. So
 * each visible surface gets a small grid - two pixels in from every edge, no
 * more than 24px between neighbours, the centre first because that is where
 * most controls answer at once. The first point that reaches the control ends
 * the sampling; a control nobody has covered costs one hit test.
 *
 * **Reading one point.** `elementsFromPoint()` returns everything under the
 * point, topmost first - not only the element that would receive the click.
 * That is what makes the diagnosis precise. Walking down the stack:
 *
 *   the control, or anything inside it       reached. An icon, a text span or
 *                                            an SVG path is the control's own
 *                                            surface, never its blocker.
 *   a label that activates this control      reached. A click on it toggles
 *                                            the control (CK-LABEL-TT).
 *   the WordPress admin bar                  skipped. Visitors do not see it.
 *   anything else                            the cover, in order.
 *
 * If the stack never contains the control at all, the point is not on the
 * control: the gap between two lines of a wrapped link, the corner outside a
 * rounded or rotated button, a part clipped away by an ancestor. Such a point
 * is discarded rather than counted as blocked, which is what keeps the empty
 * space inside a union rectangle from becoming a false blocker (CK-GEOM-TT).
 *
 * A control with `pointer-events: none` is never in the stack, so for those the
 * question is narrower: does anything inside it still take the click? A child
 * with `pointer-events: auto` does, and a click on it activates the control
 * (CK-PE-TT).
 */

import { threshold } from '../../config/thresholds.js';

/** Grid sizes per surface, a work bound: beyond them points spread further apart, and the finding says how far. */
const MAX_COLUMNS = 11;
const MAX_ROWS = 5;

/** Elements whose contents live in another document, reported whole. */
const FRAMES = [ 'IFRAME', 'FRAME', 'OBJECT', 'EMBED' ];

/** Controls nested inside a label that do not activate the label's control. */
const INTERACTIVE = 'a[href],button,input,select,textarea,summary';

/**
 * Sample positions along one axis of one surface.
 *
 * Both edges, inset, and the middle; then as many more as it takes to keep
 * neighbours within the spacing, up to the work bound.
 *
 * @param {number} start   Surface start.
 * @param {number} size    Surface size.
 * @param {number} inset   Distance in from each edge.
 * @param {number} spacing Largest gap between neighbours.
 * @param {number} cap     Most positions.
 * @return {Array<number>} Positions.
 */
function positions( start, size, inset, spacing, cap ) {
	const span = size - inset * 2;

	if ( span < 1 ) {
		return [ start + size / 2 ];
	}

	const count = Math.min( cap, Math.max( 3, Math.ceil( span / spacing ) + 1 ) );
	const step = span / ( count - 1 );
	const out = [];

	for ( let i = 0; i < count; i++ ) {
		out.push( start + inset + step * i );
	}

	return out;
}

/**
 * The sample grid for a control, centres first, without duplicates.
 *
 * @param {Array<Object>} surfaces Visible surfaces.
 * @return {Object} Points, and the widest gap between two of them.
 */
export function samplePoints( surfaces ) {
	const inset = threshold( 'clickSampleInsetPx' );
	const spacing = threshold( 'clickSampleSpacingPx' );
	const seen = new Set();
	const points = [];
	let pitch = 0;

	/**
	 * Adds a point once.
	 *
	 * @param {number} x Viewport x.
	 * @param {number} y Viewport y.
	 */
	const add = ( x, y ) => {
		const key = x + ',' + y;

		if ( ! seen.has( key ) ) {
			seen.add( key );
			points.push( { x, y } );
		}
	};

	for ( const surface of surfaces ) {
		add( surface.left + surface.width / 2, surface.top + surface.height / 2 );
	}

	for ( const surface of surfaces ) {
		const xs = positions( surface.left, surface.width, inset, spacing, MAX_COLUMNS );
		const ys = positions( surface.top, surface.height, inset, spacing, MAX_ROWS );

		pitch = Math.max( pitch, xs.length > 1 ? xs[ 1 ] - xs[ 0 ] : 0, ys.length > 1 ? ys[ 1 ] - ys[ 0 ] : 0 );

		for ( const y of ys ) {
			for ( const x of xs ) {
				add( x, y );
			}
		}
	}

	return { points, pitch };
}

/**
 * Whether a hit on this element activates the control through a label.
 *
 * @param {Element} element A hit element.
 * @param {Element} control The control.
 * @return {boolean} Whether it does.
 */
function activatesByLabel( element, control ) {
	const labels = control.labels;

	if ( ! labels || ! labels.length ) {
		return false;
	}

	for ( const label of labels ) {
		if ( label === element || label.contains( element ) ) {
			// A link or button inside the label takes the click itself.
			const own = element.closest( INTERACTIVE );

			return ! own || own === control || ! label.contains( own );
		}
	}

	return false;
}

/**
 * Reads one point's stack for one control.
 *
 * @param {Object}         scan      Scan context.
 * @param {Object}         candidate The control.
 * @param {Array<Element>} stack     The site's stack, topmost first.
 * @return {Object} { state: reached | blocked | off | passed, cover, chrome }.
 */
function read( scan, candidate, stack ) {
	const control = candidate.element;
	const cover = [];
	let chrome = false;

	for ( const element of stack ) {
		if ( element === control || control.contains( element ) || activatesByLabel( element, control ) ) {
			return { state: cover.length ? 'blocked' : 'reached', cover, chrome };
		}

		if ( scan.exclusion.isWordPressChrome( element ) ) {
			chrome = true;
			continue;
		}

		cover.push( element );
	}

	// Not on the control's surface - unless the control takes no pointer
	// input at all, in which case this is simply where the click goes.
	return { state: candidate.noPointer ? 'passed' : 'off', cover, chrome };
}

/**
 * Samples one control.
 *
 * A scan stops at the first point that reaches the control. Inspect element
 * asks about one element and wants the whole picture, so it passes `every`
 * and gets a count of the points that reached it as well.
 *
 * @param {Object}  scan      Scan context.
 * @param {Object}  candidate The control.
 * @param {boolean} [every]   Sample every point rather than stopping at the first reach.
 * @return {Object} What happened at each point that was not reached.
 */
export function sample( scan, candidate, every ) {
	const { points, pitch } = samplePoints( candidate.surfaces );
	const result = { sampled: 0, reached: false, hits: 0, blocked: [], passed: [], chrome: 0, pitch };

	for ( const point of points ) {
		result.sampled++;

		const reading = read( scan, candidate, scan.hitTest.at( point.x, point.y ).stack );

		if ( reading.chrome ) {
			result.chrome++;
		}

		if ( 'reached' === reading.state ) {
			result.reached = true;
			result.hits++;

			if ( ! every ) {
				break;
			}
		} else if ( 'blocked' === reading.state ) {
			result.blocked.push( { x: point.x, y: point.y, cover: reading.cover } );
		} else if ( 'passed' === reading.state && reading.cover.length ) {
			result.passed.push( { x: point.x, y: point.y, top: reading.cover[ 0 ] } );
		}
	}

	scan.instruments.count( 'click.points', result.sampled );

	return result;
}

/**
 * Whether a rectangle holds a point.
 *
 * @param {Object} box   Rectangle.
 * @param {Object} point Point.
 * @return {boolean} Whether it does.
 */
export function holds( box, point ) {
	return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
}

/**
 * The useful blocker behind the element the browser actually hit.
 *
 * `elementsFromPoint()` names the deepest thing under the point - the span of
 * text inside the paragraph inside the cookie banner. True, and no use to
 * anybody. So the hit is walked outward, to the outermost ancestor that is
 * still itself over every point this hit accounts for, and stops at:
 *
 *   an ancestor of the control      above it is the page the two share, and a
 *                                   blocker that contains the control is not
 *                                   a thing sitting on top of it
 *   pointer-events: none, or        that ancestor does not take the click
 *   visibility other than visible   its descendant does
 *   a box that misses a point       the hit was sticking out of it, which
 *                                   makes the one sticking out the blocker
 *
 * `display: contents` generates no box and is passed through. Nothing climbs to
 * body on its own: body contains the control.
 *
 * @param {Object}        scan    Scan context.
 * @param {Element}       hit     The element the browser returned.
 * @param {Element}       control The control.
 * @param {Array<Object>} points  Every blocked point this hit accounts for.
 * @param {Function}      rectOf  Rectangle source.
 * @return {Element} The blocker.
 */
export function normalise( scan, hit, control, points, rectOf ) {
	let blocker = hit;

	if ( hit.contains( control ) ) {
		return blocker;
	}

	for ( const ancestor of scan.ancestors.chain( hit ) ) {
		scan.instruments.count( 'click.normaliseSteps' );

		if ( ancestor.contains( control ) ) {
			break;
		}

		const style = scan.styles.of( ancestor );

		if ( 'contents' === style.display ) {
			continue;
		}

		if ( 'none' === style.pointerEvents || 'visible' !== style.visibility ) {
			break;
		}

		const box = rectOf( ancestor );

		if ( ! points.every( ( point ) => holds( box, point ) ) ) {
			break;
		}

		blocker = ancestor;
	}

	return blocker;
}

/**
 * The blockers of one fully covered control, ranked.
 *
 * Every blocked point is attributed to the element the browser hit there,
 * each hit is normalised over all the points it accounts for, and a blocker
 * that turns out to sit inside another is folded into it. What remains is
 * ranked by how many points each one took, then by document order - so two
 * separate overlays each covering half a button are both named, with their
 * share, rather than one of them being picked (C-13).
 *
 * @param {Object}   scan    Scan context.
 * @param {Object}   result  The control's sampling.
 * @param {Element}  control The control.
 * @param {Function} rectOf  Rectangle source.
 * @return {Array<Object>} Blockers: element, points, hits.
 */
export function blockersOf( scan, result, control, rectOf ) {
	const byHit = new Map();

	for ( const point of result.blocked ) {
		const hit = point.cover[ 0 ];

		if ( ! byHit.has( hit ) ) {
			byHit.set( hit, [] );
		}

		byHit.get( hit ).push( point );
	}

	let blockers = [];

	for ( const [ hit, points ] of byHit ) {
		const element = normalise( scan, hit, control, points, rectOf );
		const found = blockers.find( ( entry ) => entry.element === element );

		if ( found ) {
			found.points.push( ...points );
			found.hits.push( hit );
		} else {
			blockers.push( { element, points: points.slice(), hits: [ hit ] } );
		}
	}

	// A blocker inside another blocker is part of it.
	for ( const inner of blockers ) {
		const outer = blockers.find( ( entry ) => entry !== inner && entry.points.length && entry.element.contains( inner.element ) && ! inner.element.contains( control ) );

		if ( outer ) {
			outer.points.push( ...inner.points );
			outer.hits.push( ...inner.hits );
			inner.points = [];
		}
	}

	blockers = blockers.filter( ( entry ) => entry.points.length );

	blockers.sort( ( a, b ) => {
		if ( a.points.length !== b.points.length ) {
			return b.points.length - a.points.length;
		}

		return a.element.compareDocumentPosition( b.element ) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
	} );

	return blockers.map( ( entry ) => ( { ...entry, frame: FRAMES.indexOf( entry.hits[ 0 ].tagName ) !== -1 } ) );
}
