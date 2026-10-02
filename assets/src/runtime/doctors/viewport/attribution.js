/**
 * Viewport Doctor: from elements past an edge to the few worth naming.
 *
 * One broken card inside a flex row inside a stretched column produces a whole
 * chain of boxes that all end at the same edge. Reporting each of them would be
 * accurate and useless. So the elements are arranged the way the overflow
 * travels, using nothing but geometry the snapshot already holds:
 *
 *   root         no ancestor of it reaches past the edge; it is where overflow
 *                leaves a box that fits
 *   protruding   it reaches past the edge further than its nearest overflowing
 *                ancestor - a separate escape inside the same component
 *   coterminal   it ends exactly where its parent's content box ends, so it
 *                either filled the parent or stretched it
 *   contained    it overflows the page but not its overflowing ancestor, which
 *                already accounts for more than it does
 *
 * Roots and protruding elements start a group. Within a group the coterminal
 * chain is followed down - the "spine" - and the element named is chosen by a
 * fixed order rather than a score:
 *
 *   1. the outermost element whose box is moved (transform, offset, margin),
 *      because moving a box moves everything inside it;
 *   2. otherwise the deepest element whose width is forced (min-width, a block
 *      wider than its container, an item that will not shrink), because the
 *      boxes above it are only stretched around it;
 *   3. otherwise the deepest element with content that cannot shrink;
 *   4. otherwise the deepest element on the spine.
 *
 * Groups that escape from the same container are one component, and the rule
 * that asked decides which of them represents it: the one reaching furthest
 * when the page scrolls, the one with something meaningful actually cut when
 * the page clips. Groups escaping different containers are independent and are
 * all kept.
 */

import { threshold } from '../../config/thresholds.js';
import { collectEvidence, stopsDescent, px } from './evidence.js';

/**
 * Attributes candidates, one edge at a time.
 *
 * @param {Object}        scan       Scan context.
 * @param {Object}        analysis   Viewport analysis.
 * @param {Array<Object>} candidates Surviving elements past an edge.
 * @return {Array<Object>} Contributors, unranked.
 */
export function attribute( scan, analysis, candidates ) {
	scan.instruments.start( 'viewport:attribution' );

	const contributors = [];

	for ( const side of [ 'end', 'start' ] ) {
		const list = candidates.filter( ( candidate ) => candidate.side === side );

		if ( list.length ) {
			contributors.push( ...attributeSide( scan, analysis, list, side ) );
		}
	}

	scan.instruments.count( 'viewport.contributorsBeforeRanking', contributors.length );
	scan.instruments.stop( 'viewport:attribution' );

	return contributors;
}

/**
 * Attributes candidates on one edge.
 *
 * @param {Object}        scan     Scan context.
 * @param {Object}        analysis Viewport analysis.
 * @param {Array<Object>} list     Candidates on this edge, in document order.
 * @param {string}        side     'start' or 'end'.
 * @return {Array<Object>} Contributors.
 */
function attributeSide( scan, analysis, list, side ) {
	const { snapshot, styles, instruments } = scan;
	const tolerance = threshold( 'rectEpsilonPx' );
	const physical = analysis.page.edges[ side ].physical;
	const Side = 'right' === physical ? 'Right' : 'Left';
	const entries = snapshot.entries;

	/**
	 * How far a rectangle reaches toward this edge; bigger is further out.
	 *
	 * @param {Object} rect Rectangle.
	 * @return {number} Reach.
	 */
	const reach = ( rect ) => ( 'right' === physical ? rect.right : -rect.left );

	const byIndex = new Map( list.map( ( candidate ) => [ candidate.entry.index, { ...candidate } ] ) );
	const nodes = [ ...byIndex.values() ];

	for ( const node of nodes ) {
		let parent = node.entry.parent;

		while ( -1 !== parent && ! byIndex.has( parent ) ) {
			parent = entries[ parent ].parent;
		}

		node.candidateParent = -1 === parent ? null : byIndex.get( parent );

		let box = node.entry.parent;

		while ( -1 !== box && 'contents' === entries[ box ].display ) {
			box = entries[ box ].parent;
		}

		node.boxParent = -1 === box ? null : entries[ box ];
	}

	const coterminal = new Map();
	const groups = [];

	for ( const node of nodes ) {
		const parent = node.candidateParent;

		if ( ! parent ) {
			node.relation = 'root';
			node.container = node.boxParent ? node.boxParent.element : null;
			groups.push( node );
			continue;
		}

		if ( reach( node.entry.rect ) > reach( parent.entry.rect ) + tolerance ) {
			node.relation = 'protruding';
			node.container = parent.entry.element;
			groups.push( node );
			continue;
		}

		// Only a direct box child can share its parent's content edge.
		if ( node.boxParent === parent.entry ) {
			const own = styles.of( node.entry.element );
			const outer = styles.of( parent.entry.element );

			instruments.count( 'viewport.styleProps', 3 );

			const childEdge = reach( node.entry.rect ) + px( own[ 'margin' + Side ] );
			const parentContentEdge = reach( parent.entry.rect ) - px( outer[ 'border' + Side + 'Width' ] ) - px( outer[ 'padding' + Side ] );

			if ( Math.abs( childEdge - parentContentEdge ) <= tolerance ) {
				node.relation = 'coterminal';

				if ( ! coterminal.has( parent ) ) {
					coterminal.set( parent, [] );
				}

				coterminal.get( parent ).push( node );
				continue;
			}
		}

		node.relation = 'contained';
	}

	instruments.count( 'viewport.groups', groups.length );

	return groups.map( ( group ) => {
		const best = resolveGroup( scan, analysis, group, coterminal, physical, tolerance );
		const culprit = best.culprit;

		return {
			element: culprit.entry.element,
			entry: culprit.entry,
			entryIndex: culprit.entry.index,
			side,
			logicalEdge: analysis.page.edges[ side ].logical,
			physicalEdge: physical,
			outcome: culprit.outcome,
			// How far this element's own box goes past the edge, which is what
			// gets drawn, and how far the component around it reaches, which is
			// what the page's own measurement has to be reconciled against: a
			// card inside two padded wrappers ends before they do.
			overhang: culprit.overhang,
			reach: group.overhang,
			visibleRect: culprit.visibleRect,
			evidence: best.evidence[ best.culpritIndex ],
			// Other elements on this spine with structural evidence of their
			// own. The bare text properties are left out: every element
			// containing words has them, and they explain nothing on their own.
			also: best.evidence
				.map( ( evidence, index ) => ( { evidence, node: best.spine[ index ] } ) )
				.filter(
					( item, index ) =>
						index !== best.culpritIndex &&
						item.evidence.items.length &&
						! ( 'content' === item.evidence.kind && 'text' === item.evidence.items[ 0 ].note )
				),
			groupRoot: best.group.entry.element,
			container: best.group.container,
			siblings: 0,
		};
	} );
}

/**
 * Reduces the escapes from each container to the one that represents it.
 *
 * @param {Array<Object>} contributors Contributors from attribute().
 * @param {Function}      better       (candidate, current) => whether candidate should represent.
 * @return {Array<Object>} One contributor per container, carrying its sibling count.
 */
export function clusterContributors( contributors, better ) {
	const clusters = new Map();

	for ( const contributor of contributors ) {
		const key = contributor.container || contributor.element;

		if ( ! clusters.has( key ) ) {
			clusters.set( key, [] );
		}

		clusters.get( key ).push( contributor );
	}

	const chosen = [];

	for ( const members of clusters.values() ) {
		let best = members[ 0 ];

		for ( const member of members ) {
			if ( member !== best && better( member, best ) ) {
				best = member;
			}
		}

		best.siblings = members.length - 1;
		chosen.push( best );
	}

	return chosen;
}

/**
 * Follows one group's shared edge down and chooses the element to name.
 *
 * @param {Object} scan       Scan context.
 * @param {Object} analysis   Viewport analysis.
 * @param {Object} group      The group's first node.
 * @param {Map}    coterminal Parent node to coterminal child nodes.
 * @param {string} physical   'left' or 'right'.
 * @param {number} tolerance  Shared-edge tolerance.
 * @return {Object} The spine, its evidence and the chosen element.
 */
function resolveGroup( scan, analysis, group, coterminal, physical, tolerance ) {
	const spine = [ group ];
	let current = group;

	while ( ! stopsDescent( scan, current.entry ) ) {
		const children = coterminal.get( current );

		if ( ! children ) {
			break;
		}

		let next = children[ 0 ];

		for ( const child of children ) {
			if ( child.overhang > next.overhang + tolerance ) {
				next = child;
			}
		}

		spine.push( next );
		current = next;
	}

	scan.instruments.count( 'viewport.spineNodes', spine.length );

	const evidence = spine.map( ( node, depth ) => collectEvidence( scan, analysis, node, { physical, isEscape: 0 === depth } ) );

	let culpritIndex = evidence.findIndex( ( item ) => 'placement' === item.kind );

	for ( const kind of [ 'size', 'content' ] ) {
		if ( -1 !== culpritIndex ) {
			break;
		}

		for ( let index = evidence.length - 1; index >= 0; index-- ) {
			if ( kind === evidence[ index ].kind ) {
				culpritIndex = index;
				break;
			}
		}
	}

	if ( -1 === culpritIndex ) {
		culpritIndex = spine.length - 1;
	}

	return { group, spine, evidence, culpritIndex, culprit: spine[ culpritIndex ] };
}
