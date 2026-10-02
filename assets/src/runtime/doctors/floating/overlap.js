/**
 * Floating UI Inspector: how much of one floating component another one takes.
 *
 * Two boxes that overlap on paper prove nothing. A round launcher's box has
 * corners the launcher does not have; a see-through container's box is mostly
 * nothing; the part of a widget that overlaps another may be the part with
 * `pointer-events: none`. So geometry only decides where to look, and the
 * browser decides what is there:
 *
 *   cheap     every component's surface against every other's, as rectangles.
 *             Only components whose surfaces touch are measured at all.
 *   measured  a grid across the covered component's surface, asking the
 *             browser at each point what is on top.
 *
 * Reading one point, topmost first:
 *
 *   the WordPress admin bar         skipped. Visitors never see it, so what
 *                                   is underneath it is what they would get.
 *   the component itself            it takes the click here: its own surface.
 *   nothing of it in the stack      not on its surface - a rounded corner, a
 *                                   gap between two parts - and discarded.
 *   a layer above it                behind the page's foreground here - an
 *                                   open modal, a drawer, a loader. A component
 *                                   that is anywhere behind one is the
 *                                   foreground's business, not a collision.
 *   another component on top        taken by that component.
 *   page content on top             its surface, lost to something that is not
 *                                   floating. Counted, and not a collision.
 *
 * The share one component takes of another is the area its points stand for
 * over the area of the other's surface, on a grid cut at the other components'
 * edges (see cells()).
 *
 * Most pairs that touch are not collisions, and they are decided in a point or
 * two. A floating component is one stacking context, so the first point where
 * a partner is in the stack below it settles that partner for the whole
 * surface (FL-ORDER-TT) - each partner is probed first, where the two overlap
 * most. Then the points no partner can reach, so that a large component with a
 * small one on its edge has enough of its own surface counted early. Sampling
 * stops as soon as even taking every remaining point could not give any partner
 * its share, and at the first point behind a layer. Only a real collision is
 * measured across its whole grid - and there the share is the finding.
 *
 * Nothing here scrolls, hides, moves or restyles anything to test a theory.
 */

import { threshold } from '../../config/thresholds.js';

/** Grid positions per axis, a work bound: beyond it points spread further apart, and the finding says how far. */
const MAX_POSITIONS = 12;

/** The CSS pixel a hit test resolves, right of and below its point (CK-COORD-TT). A unit, not a threshold. */
const PIXEL = 1;

/**
 * Sample cells along one axis, each with the length it stands for.
 *
 * A share counted on a grid is only as good as the cells that straddle an
 * edge, and each of those counts whole. Most of the edges that matter are
 * already known exactly: they are the edges of the other components' parts.
 * So the axis is first cut at every one of them that falls across this
 * component, and the cells are laid out inside those intervals - no cell
 * straddles a known edge, and each point is weighted by the length of its
 * cell. What is left for the grid to resolve is only what geometry cannot
 * know: the rim of a rounded or clipped shape, and who is on top.
 *
 * Measured in FL-SHARE-TT, the alternatives were each wrong somewhere: points
 * on the edges, as Click Doctor places them, counted a frame 77% covered as
 * 67%; equal cells straddling a badge inside a button counted 45% as 56%.
 *
 * Each point is placed half a pixel before its cell's centre. A hit test
 * resolves the pixel right of and below its point, and counts an element as
 * soon as that pixel overlaps it (CK-COORD-TT, remeasured for fractional
 * edges), so the pixel is then centred on the place the point stands for.
 *
 * @param {number}        start   Start.
 * @param {number}        size    Extent.
 * @param {Array<number>} cuts    Known edges inside the extent.
 * @param {number}        spacing Largest cell.
 * @return {Array<Object>} { at, weight }, in order.
 */
function cells( start, size, cuts, spacing ) {
	const end = start + size;
	const edges = [ start, ...cuts.filter( ( cut ) => cut > start && cut < end ), end ].sort( ( a, b ) => a - b );
	const intervals = [];

	for ( let i = 1; i < edges.length; i++ ) {
		if ( edges[ i ] > edges[ i - 1 ] ) {
			intervals.push( { from: edges[ i - 1 ], length: edges[ i ] - edges[ i - 1 ] } );
		}
	}

	// As many cells as the spacing asks for, scaled down to the work bound
	// when the axis is long, and never fewer than one per interval.
	const wanted = intervals.map( ( interval ) => Math.ceil( interval.length / spacing ) );
	const total = wanted.reduce( ( sum, count ) => sum + count, 0 );
	const scale = Math.min( 1, MAX_POSITIONS / total );
	const out = [];

	intervals.forEach( ( interval, index ) => {
		const count = Math.max( 1, Math.round( wanted[ index ] * scale ) );
		const length = interval.length / count;

		for ( let i = 0; i < count; i++ ) {
			out.push( { at: interval.from + length * ( i + 0.5 ) - PIXEL / 2, weight: length } );
		}
	} );

	return out;
}

/**
 * Whether a rectangle holds a point.
 *
 * @param {Object} box   Rectangle.
 * @param {Object} point Point.
 * @return {boolean} Whether it does.
 */
function holds( box, point ) {
	return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
}

/**
 * Whether two components' surfaces touch anywhere.
 *
 * @param {Object} scan Scan context.
 * @param {Object} a    Component.
 * @param {Object} b    Component.
 * @return {boolean} Whether any part of one overlaps any part of the other.
 */
export function touching( scan, a, b ) {
	if ( ! scan.geometry.intersect( a.box, b.box ) ) {
		return false;
	}

	return a.parts.some( ( part ) => b.parts.some( ( other ) => !! scan.geometry.intersect( part.rect, other.rect ) ) );
}

/**
 * Reads one point's stack for one component.
 *
 * @param {Object}         scan      Scan context.
 * @param {Object}         found     The discovered components and layers.
 * @param {Object}         component The component being measured.
 * @param {Array<Element>} stack     The site's stack, topmost first.
 * @return {Object} { state: reached | covered | content | layer | off, by, hit, beneath }.
 */
function read( scan, found, component, stack ) {
	const above = [];
	let chrome = false;

	for ( let i = 0; i < stack.length; i++ ) {
		const element = stack[ i ];

		if ( scan.exclusion.isWordPressChrome( element ) ) {
			chrome = true;
			continue;
		}

		if ( component.root.contains( element ) ) {
			// Every other component painted below this one here is painted
			// below it everywhere (FL-ORDER-TT).
			const beneath = new Set();

			for ( let j = i + 1; j < stack.length; j++ ) {
				const owner = found.owner( stack[ j ] );

				if ( owner && owner !== component && ! owner.layer ) {
					beneath.add( owner );
				}
			}

			if ( ! above.length ) {
				return { state: 'reached', chrome, beneath };
			}

			const owners = above.map( ( hit ) => found.owner( hit ) );

			if ( owners.some( ( owner ) => owner && owner.layer ) ) {
				return { state: 'layer', chrome, beneath };
			}

			return owners[ 0 ] ? { state: 'covered', by: owners[ 0 ], hit: above[ 0 ], chrome, beneath } : { state: 'content', hit: above[ 0 ], chrome, beneath };
		}

		above.push( element );
	}

	return { state: 'off', chrome };
}

/**
 * Measures how much of one component each of its partners takes.
 *
 * @param {Object}        scan      Scan context.
 * @param {Object}        found     The discovered components and layers.
 * @param {Object}        component The component being measured.
 * @param {Array<Object>} partners  Components whose surfaces touch its surface.
 * @return {Object} What happened on its surface, and who took what.
 */
export function measure( scan, found, component, partners ) {
	const spacing = threshold( 'floatingSampleSpacingPx' );
	const share = threshold( 'floatingCoveredShare' );
	const box = component.box;
	const known = [ ...component.parts, ...partners.flatMap( ( partner ) => partner.parts ) ].map( ( part ) => part.rect );
	const columns = cells( box.left, box.width, known.flatMap( ( rect ) => [ rect.left, rect.right ] ), spacing );
	const rows = cells( box.top, box.height, known.flatMap( ( rect ) => [ rect.top, rect.bottom ] ), spacing );
	const points = [];

	for ( const row of rows ) {
		for ( const column of columns ) {
			// Membership is decided at the cell's centre; the hit test is asked
			// half a pixel before it.
			const centre = { x: column.at + PIXEL / 2, y: row.at + PIXEL / 2 };

			// On the component's own surface, not merely inside the union of it.
			if ( component.parts.some( ( part ) => holds( part.rect, centre ) ) ) {
				points.push( {
					x: column.at,
					y: row.at,
					weight: column.weight * row.weight,
					under: partners.filter( ( partner ) => partner.parts.some( ( part ) => holds( part.rect, centre ) ) ),
				} );
			}
		}
	}

	// One probe per partner first, at the middle of where the two overlap,
	// where both are most likely in the stack: a partner found painted below
	// is settled there and then. Then the points no partner can reach, then
	// the rest. Sorting is stable, so each group keeps its grid order.
	const probes = new Set();

	for ( const partner of partners ) {
		const overlap = scan.geometry.intersect( box, partner.box );

		if ( overlap ) {
			const middle = { x: overlap.left + overlap.width / 2, y: overlap.top + overlap.height / 2 };
			const distance = ( point ) => Math.abs( point.x - middle.x ) + Math.abs( point.y - middle.y );
			const probe = points.filter( ( point ) => point.under.indexOf( partner ) !== -1 ).sort( ( a, b ) => distance( a ) - distance( b ) )[ 0 ];

			if ( probe ) {
				probes.add( probe );
			}
		}
	}

	points.sort( ( a, b ) => ( probes.has( b ) ? 1 : 0 ) - ( probes.has( a ) ? 1 : 0 ) || a.under.length - b.under.length );

	const left = new Map( partners.map( ( partner ) => [ partner, points.reduce( ( sum, point ) => sum + ( point.under.indexOf( partner ) !== -1 ? point.weight : 0 ), 0 ) ] ) );
	const result = {
		sampled: 0,
		surface: 0,
		area: 0,
		reached: 0,
		content: 0,
		outside: 0,
		offSurface: 0,
		underLayer: 0,
		chrome: 0,
		early: false,
		// The largest cell, which is what the finding states.
		pitch: Math.max( ...columns.map( ( column ) => column.weight ), ...rows.map( ( row ) => row.weight ) ),
		by: new Map(),
	};

	/**
	 * How much surface a component has taken so far.
	 *
	 * @param {Object} partner Component.
	 * @return {number} Weighted area.
	 */
	const taken = ( partner ) => ( result.by.has( partner ) ? result.by.get( partner ).area : 0 );

	for ( const point of points ) {
		// Decided silent: even if all the remaining surface a partner could
		// reach were taken by it, none would take more than its share.
		if ( [ ...left ].every( ( [ partner, remaining ] ) => taken( partner ) + remaining <= share * ( result.area + remaining ) ) ) {
			result.early = true;
			break;
		}

		result.sampled++;

		const reading = read( scan, found, component, scan.hitTest.at( point.x, point.y ).stack );

		for ( const partner of point.under ) {
			left.set( partner, Math.max( 0, left.get( partner ) - point.weight ) );
		}

		// A floating component is one stacking context - position: fixed
		// always makes one - so a partner painted below this component at one
		// point is below it everywhere, and can take none of it (FL-ORDER-TT).
		// This is what lets the component on top of a pair be decided after a
		// point or two instead of half its grid.
		for ( const partner of reading.beneath || [] ) {
			if ( left.has( partner ) ) {
				left.set( partner, 0 );
			}
		}

		if ( reading.chrome ) {
			result.chrome++;
		}

		if ( 'off' === reading.state ) {
			result.offSurface++;
			continue;
		}

		// Behind a layer anywhere is behind the page's foreground, and the
		// component is set aside whatever the rest of its surface holds.
		if ( 'layer' === reading.state ) {
			result.underLayer++;
			break;
		}

		result.surface++;
		result.area += point.weight;

		if ( 'reached' === reading.state ) {
			result.reached++;
		} else if ( 'content' === reading.state ) {
			result.content++;
		} else if ( point.under.indexOf( reading.by ) === -1 ) {
			// The browser names a component whose parts geometry says are not
			// here: the pixel it resolved straddles a known edge thinner than
			// a pixel, or it is that component's ::before or ::after. Neither
			// is counted as taken - precision before recall.
			result.outside++;
		} else {
			if ( ! result.by.has( reading.by ) ) {
				result.by.set( reading.by, { points: [], hits: [], area: 0 } );
			}

			const entry = result.by.get( reading.by );

			entry.points.push( { x: point.x, y: point.y } );
			entry.hits.push( reading.hit );
			entry.area += point.weight;
		}
	}

	scan.instruments.count( 'floating.points', result.sampled );

	return result;
}
