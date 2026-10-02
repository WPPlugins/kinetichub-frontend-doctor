/**
 * Floating UI Inspector: the rule.
 *
 *   floating.collision   two independent floating components occupy the same
 *                        spot, and one takes more than `floatingCoveredShare`
 *                        of the other's surface: over that share of it, the
 *                        browser says a click lands on the other one.
 *                        Warning, Confirmed - the browser was asked at every
 *                        point, and floating components stay where they are
 *                        while the page scrolls, so no scroll position helps.
 *
 * A component that keeps most of its surface is not a collision, however the
 * boxes overlap: a badge on a corner, a menu button over a header, two
 * launchers whose shadows touch. A component nothing is looking at - opacity 0
 * - is never the one covered. A component behind a modal, an opened drawer or a
 * loader is the foreground's business.
 *
 * Findings are grouped by place, not by pair. Components that overlap one
 * another materially form one cluster - a cookie bar over three launchers, three
 * widgets stacked in one corner - and a cluster is one card: one crowded spot,
 * one thing to rearrange. The component that has lost the most owns the card;
 * the others are listed on it with their own measurements and their own Show
 * button. Two collisions in two different places are two cards.
 */

import { floatingAnalysis } from './analysis.js';
import { coverCss, coveredCss, recommendationFor } from './evidence.js';
import { FRAMES } from './components.js';
import { px, named, plainItems, pageFacts } from '../../model/evidence.js';

const GROUPS_KEY = 'floating.groups';

/**
 * The element whose CSS describes a component: its root when the root itself
 * takes the pointer, otherwise the part of it that does.
 *
 * @param {Object} component Component.
 * @return {Element} Element.
 */
function styled( component ) {
	return component.parts.some( ( part ) => part.element === component.root ) ? component.root : component.face;
}

/**
 * Groups material overlaps into clusters of components, once per scan.
 *
 * @param {Object} scan Scan context.
 * @return {Array<Object>} Clusters: covered components, each with its overlaps.
 */
function clustersFor( scan ) {
	if ( scan.memo && scan.memo.has( GROUPS_KEY ) ) {
		return scan.memo.get( GROUPS_KEY );
	}

	const { overlaps } = floatingAnalysis( scan );
	const parent = new Map();

	/**
	 * The representative of a component's cluster.
	 *
	 * @param {Object} component Component.
	 * @return {Object} Representative.
	 */
	const find = ( component ) => {
		let node = component;

		while ( parent.has( node ) && parent.get( node ) !== node ) {
			node = parent.get( node );
		}

		return node;
	};

	for ( const overlap of overlaps ) {
		for ( const component of [ overlap.covered, overlap.by ] ) {
			if ( ! parent.has( component ) ) {
				parent.set( component, component );
			}
		}

		parent.set( find( overlap.covered ), find( overlap.by ) );
	}

	const clusters = new Map();

	for ( const overlap of overlaps ) {
		const key = find( overlap.covered );

		if ( ! clusters.has( key ) ) {
			clusters.set( key, { covered: new Map(), members: new Set() } );
		}

		const cluster = clusters.get( key );

		cluster.members.add( overlap.covered );
		cluster.members.add( overlap.by );

		if ( ! cluster.covered.has( overlap.covered ) ) {
			cluster.covered.set( overlap.covered, [] );
		}

		cluster.covered.get( overlap.covered ).push( overlap );
	}

	const order = ( a, b ) => ( a.root.compareDocumentPosition( b.root ) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1 );
	const list = [ ...clusters.values() ].map( ( cluster ) => {
		const covered = [ ...cluster.covered ].map( ( [ component, list ] ) => ( {
			component,
			overlaps: list.sort( ( a, b ) => b.share - a.share || order( a.by, b.by ) ),
		} ) );

		// The component that has lost the most owns the card.
		covered.sort( ( a, b ) => b.overlaps[ 0 ].share - a.overlaps[ 0 ].share || order( a.component, b.component ) );

		return { covered, members: [ ...cluster.members ].sort( order ) };
	} );

	scan.instruments.count( 'floating.reported', list.length );

	if ( scan.memo ) {
		scan.memo.set( GROUPS_KEY, list );
	}

	return list;
}

/**
 * One covered component, as a contributor.
 *
 * Points are stored relative to the component's face, so Show Elements can
 * draw them wherever it has moved to since, and so can the one fresh hit test
 * that checks the drawing still describes the page.
 *
 * @param {Object} scan  Scan context.
 * @param {Object} entry A covered component and its overlaps.
 * @return {Object} Contributor.
 */
function contributor( scan, entry ) {
	const { identity, snapshot, geometry } = scan;
	const { component, overlaps } = entry;
	const main = overlaps[ 0 ];
	const face = snapshot.for( component.face ) ? snapshot.for( component.face ).rect : geometry.rect( component.face );
	const relative = ( point ) => ( { dx: px( point.x - face.left ), dy: px( point.y - face.top ) } );
	const points = main.taken.points.map( relative );
	const pitch = main.result.pitch;

	// Where the scan found the other component on top, as a region: the
	// points it took, widened by half a pitch, and kept on the face.
	const xs = points.map( ( point ) => point.dx );
	const ys = points.map( ( point ) => point.dy );
	const left = Math.max( 0, Math.min( ...xs ) - pitch / 2 );
	const top = Math.max( 0, Math.min( ...ys ) - pitch / 2 );
	const region = {
		dx: px( left ),
		dy: px( top ),
		width: px( Math.min( face.width, Math.max( ...xs ) + pitch / 2 ) - left ),
		height: px( Math.min( face.height, Math.max( ...ys ) + pitch / 2 ) - top ),
	};

	// The point to verify: the taken one nearest the middle of the region.
	const middle = { dx: region.dx + region.width / 2, dy: region.dy + region.height / 2 };
	const distance = ( point ) => Math.abs( point.dx - middle.dx ) + Math.abs( point.dy - middle.dy );
	const point = points.slice().sort( ( a, b ) => distance( a ) - distance( b ) )[ 0 ];

	const boxes = geometry.intersect( component.box, main.by.box );

	return {
		element: component.face,
		identity: identity.of( component.root ),
		confidence: 'confirmed',
		css: {},
		// Live, for Show Elements and the precedence policy. Never exported.
		root: component.root,
		coverers: overlaps.map( ( overlap ) => ( { root: overlap.by.root, face: overlap.by.face } ) ),
		evidence: {
			rule: 'floating.collision',
			identity: named( identity.of( component.root ) ),
			face: component.face === component.root ? null : named( identity.of( component.face ) ),
			frame: component.frame,
			shadow: component.shadow,
			share: px( main.share ),
			taken: main.taken.points.length,
			surface: main.result.surface,
			sampled: main.result.sampled,
			pitch: px( pitch ),
			adminBarPoints: main.result.chrome,
			rect: { left: px( component.box.left ), top: px( component.box.top ), width: px( component.box.width ), height: px( component.box.height ) },
			overlapBox: boxes ? { width: px( boxes.width ), height: px( boxes.height ) } : null,
			point,
			region,
			coveredBy: overlaps.map( ( overlap ) => {
				const hit = overlap.taken.hits[ 0 ];
				const css = coverCss( scan, styled( overlap.by ) );

				return {
					identity: named( identity.of( overlap.by.root ) ),
					points: overlap.taken.points.length,
					share: px( overlap.share ),
					// The element the browser actually returned, when the
					// component was named after something around it.
					hit: hit === overlap.by.root ? null : named( identity.of( hit ) ),
					frame: overlap.by.frame || FRAMES.indexOf( hit.tagName ) !== -1,
					shadow: overlap.by.shadow,
					invisible: overlap.by.transparent,
					items: plainItems( css.items ),
				};
			} ),
			items: coveredCss( scan, component.root ),
		},
	};
}

/**
 * The finding for one cluster.
 *
 * @param {Object} scan    Scan context.
 * @param {Object} strings Strings.
 * @param {Object} cluster Covered components and every member.
 * @return {Object} Raw finding.
 */
function collisionFinding( scan, strings, cluster ) {
	const { t } = strings;
	const contributors = cluster.covered.map( ( entry ) => contributor( scan, entry ) );
	const primary = cluster.covered[ 0 ];
	const main = primary.overlaps[ 0 ];
	const cover = main.by;
	const coverLabel = scan.identity.of( cover.root ).label;
	const coveredLabel = scan.identity.of( primary.component.root ).label;
	const percent = Math.round( main.share * 100 ) + '%';

	let explanation;

	if ( cover.transparent ) {
		explanation = t( 'floating.explanationInvisible', coverLabel, coveredLabel, percent );
	} else if ( main.share >= 1 ) {
		explanation = t( 'floating.explanationAll', coverLabel, coveredLabel );
	} else {
		explanation = t( 'floating.explanation', coverLabel, coveredLabel, percent );
	}

	const others = cluster.members.filter( ( member ) => member !== primary.component );

	// More than the one pair shares this spot.
	if ( others.length > 1 ) {
		explanation += ' ' + t( 'floating.others', strings.number( cluster.members.length ) );
	}

	return {
		title: t( 'floating.title' ),
		severity: 'warning',
		confidence: 'confirmed',
		element: primary.component.face,
		identity: scan.identity.of( primary.component.root ),
		related: others.map( ( member ) => member.face ),
		relatedIdentities: others.map( ( member ) => scan.identity.of( member.root ) ),
		contributors,
		explanation,
		recommendation: t( 'recommend.' + recommendationFor( cover ) ),
		evidence: {
			rule: 'floating.collision',
			share: px( main.share ),
			components: cluster.members.length,
			covered: contributors.length,
			...pageFacts( scan ),
		},
		css: Object.fromEntries( contributors[ 0 ].evidence.coveredBy[ 0 ].items.map( ( item ) => [ item.property, item.value ] ) ),
		visualization: 'rect',
	};
}

/**
 * floating.collision
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createCollisionRule( strings ) {
	return {
		id: 'floating.collision',

		run( scan ) {
			return clustersFor( scan ).map( ( cluster ) => collisionFinding( scan, strings, cluster ) );
		},
	};
}
