/**
 * Click Doctor: the two rules.
 *
 *   click.blocked      a visible, enabled control that no sampled point on its
 *                      visible surface reaches, because other rendered elements
 *                      take the click there - at every scroll position, or at
 *                      this one when the control is the thing meant to stay on
 *                      top. Warning, Confirmed: the browser was asked at every
 *                      point and said so every time.
 *
 *   click.no-pointer   a visible, enabled control that takes no pointer input
 *                      itself (`pointer-events: none`) and has nothing inside it
 *                      that does, so clicks pass through to what is underneath.
 *                      Notice, Context: the browser proves the click goes
 *                      elsewhere, and cannot prove anybody minds - disabled
 *                      states, the current page's own menu link and delegation
 *                      to a child all look like this on purpose.
 *
 * A partly covered control is not a rule. A corner badge, an icon over the
 * centre, a sticky header over the top half: each leaves a usable part of the
 * control, and a report about it would be a report about a design.
 *
 * Findings belong to controls, and are grouped by what is covering them. One
 * overlay over ten buttons is one problem with one fix, so it is one card: the
 * first button in document order owns it, and the other nine are listed on it
 * with their own measurements and their own Show button (C-10). Two overlays
 * over two buttons are two cards (C-07). The same holds for pointer-events:
 * a menu wrapper that switches it off for eight links is one card naming the
 * wrapper.
 */

import { clickAnalysis } from './analysis.js';
import { pinOf } from './scroll.js';
import { holds } from './reach.js';
import { blockerCss, controlCss, recommendationFor } from './evidence.js';
import { px, named, plainItems, pageFacts } from '../../model/evidence.js';

const GROUPS_KEY = 'click.groups';

/**
 * Groups verdicts by rule and by what they share, once per scan.
 *
 * @param {Object} scan Scan context.
 * @return {Array<Object>} Groups: rule, items.
 */
function groupsFor( scan ) {
	if ( scan.memo && scan.memo.has( GROUPS_KEY ) ) {
		return scan.memo.get( GROUPS_KEY );
	}

	const { verdicts } = clickAnalysis( scan );
	const ids = new Map();
	const groups = new Map();

	/**
	 * A stable number for an element within this scan.
	 *
	 * @param {Element} element Element.
	 * @return {number} Its number.
	 */
	const id = ( element ) => {
		if ( ! ids.has( element ) ) {
			ids.set( element, ids.size );
		}

		return ids.get( element );
	};

	for ( const verdict of verdicts ) {
		const key =
			'click.blocked' === verdict.rule
				? 'b:' + verdict.blockers.map( ( blocker ) => id( blocker.element ) ).sort( ( a, b ) => a - b ).join( ',' )
				: 'p:' + id( verdict.candidate.pointerSource );

		if ( ! groups.has( key ) ) {
			groups.set( key, { rule: verdict.rule, items: [] } );
		}

		groups.get( key ).items.push( verdict );
	}

	const list = [ ...groups.values() ];

	scan.instruments.count( 'click.reported', list.length );
	scan.instruments.count( 'click.grouped', verdicts.length - list.length );

	if ( scan.memo ) {
		scan.memo.set( GROUPS_KEY, list );
	}

	return list;
}

/**
 * One control's own measurements, as a contributor.
 *
 * Points are stored relative to the control's box, so Show Elements can draw
 * them wherever the control has scrolled to since.
 *
 * @param {Object} scan    Scan context.
 * @param {Object} verdict The control's verdict.
 * @return {Object} Contributor.
 */
function contributor( scan, verdict ) {
	const { candidate, result } = verdict;
	const rect = candidate.entry.rect;
	const relative = ( point ) => ( { dx: px( point.x - rect.left ), dy: px( point.y - rect.top ) } );
	const points = ( 'click.blocked' === verdict.rule ? result.blocked : result.passed ).map( relative );

	// The point to verify and to label: the one nearest the middle.
	const middle = { dx: rect.width / 2, dy: rect.height / 2 };
	const distance = ( point ) => Math.abs( point.dx - middle.dx ) + Math.abs( point.dy - middle.dy );
	const point = points.slice().sort( ( a, b ) => distance( a ) - distance( b ) )[ 0 ] || null;

	return {
		element: candidate.element,
		identity: scan.identity.of( candidate.element ),
		confidence: 'click.blocked' === verdict.rule ? 'confirmed' : 'context',
		css: {},
		evidence: {
			rule: verdict.rule,
			kind: candidate.kind,
			sampled: result.sampled,
			hits: points.length,
			pitch: px( result.pitch ),
			point,
			points,
			blockers: verdict.blockers ? verdict.blockers.map( ( blocker ) => ( { label: scan.identity.of( blocker.element ).label, points: blocker.points.length } ) ) : [],
			items: plainItems( controlCss( scan, candidate ) ),
		},
	};
}

/**
 * The finding for controls that nothing reaches.
 *
 * @param {Object} scan    Scan context.
 * @param {Object} strings Strings.
 * @param {Object} group   Verdicts sharing the same blockers.
 * @return {Object} Raw finding.
 */
function blockedFinding( scan, strings, group ) {
	const { identity } = scan;
	const { t } = strings;
	const primary = group.items[ 0 ];
	const control = primary.candidate.element;
	const pins = clickAnalysis( scan ).pins;
	const controlPin = pinOf( scan, control, pins );

	const blockers = primary.blockers.map( ( blocker ) => {
		const hit = blocker.hits[ 0 ];
		const css = blockerCss( scan, blocker.element );
		const pin = pinOf( scan, blocker.element, pins );
		const contains = blocker.element.contains( control );

		return {
			element: blocker.element,
			invisible: css.invisible,
			evidence: {
				identity: named( identity.of( blocker.element ) ),
				points: blocker.points.length,
				// The element the browser actually returned, when the blocker
				// was named after a component around it.
				hit: hit === blocker.element ? null : named( identity.of( hit ) ),
				frame: blocker.frame,
				shadow: !! hit.shadowRoot,
				contains,
				// Hit at points outside its own box: its ::before or ::after,
				// or content overflowing it, is what is in the way.
				outside: ! contains && hit === blocker.element && blocker.points.some( ( point ) => ! holds( scan.geometry.rect( hit ), point ) ),
				pinned: pin && ! pin.element.contains( control ) ? pin.kind : null,
				invisible: css.invisible,
				items: plainItems( css.items ),
			},
		};
	} );

	const main = blockers[ 0 ];
	const label = main.evidence.identity.label;
	let explanation;

	if ( blockers.length > 1 ) {
		explanation = t( 'click.blocked.explanationMany', label );
	} else {
		explanation = t( main.invisible ? 'click.blocked.explanationInvisible' : 'click.blocked.explanation', label );
	}

	if ( group.items.length > 1 ) {
		explanation += ' ' + t( 'click.blocked.others', strings.number( group.items.length - 1 ) );
	}

	return {
		title: t( 'click.title.' + primary.candidate.kind ),
		severity: 'warning',
		confidence: 'confirmed',
		element: control,
		identity: identity.of( control ),
		related: blockers.map( ( blocker ) => blocker.element ),
		relatedIdentities: blockers.map( ( blocker ) => blocker.evidence.identity ),
		contributors: group.items.map( ( verdict ) => contributor( scan, verdict ) ),
		explanation,
		recommendation: t( 'recommend.' + recommendationFor( 'click.blocked', main.invisible ) ),
		evidence: {
			rule: 'click.blocked',
			kind: primary.candidate.kind,
			sampled: primary.result.sampled,
			hits: primary.result.blocked.length,
			pitch: px( primary.result.pitch ),
			blockers: blockers.map( ( blocker ) => blocker.evidence ),
			// Covered by a layer that stays on screen, with no scroll position
			// that would uncover it - or a control meant to stay on screen,
			// covered by content moving past it.
			pinned: !! primary.cover.pinned,
			movingOver: !! controlPin && blockers.every( ( blocker ) => ! blocker.evidence.pinned && ! controlPin.element.contains( blocker.element ) ),
			adminBarPoints: primary.result.chrome,
			controls: group.items.length,
			...pageFacts( scan ),
		},
		css: Object.fromEntries( main.evidence.items.map( ( entry ) => [ entry.property, entry.value ] ) ),
		visualization: 'point',
	};
}

/**
 * The finding for controls that take no pointer input.
 *
 * @param {Object} scan    Scan context.
 * @param {Object} strings Strings.
 * @param {Object} group   Verdicts sharing one pointer-events: none source.
 * @return {Object} Raw finding.
 */
function noPointerFinding( scan, strings, group ) {
	const { identity } = scan;
	const primary = group.items[ 0 ];
	const control = primary.candidate.element;
	const source = primary.candidate.pointerSource;
	const passes = primary.result.passed[ 0 ].top;
	const related = source === control ? [] : [ source ];

	let explanation = strings.t( 'click.noPointer.explanation', identity.of( passes ).label );

	if ( group.items.length > 1 ) {
		explanation += ' ' + strings.t( 'click.noPointer.others', strings.number( group.items.length - 1 ) );
	}

	return {
		title: strings.t( 'click.noPointer.title' ),
		severity: 'notice',
		confidence: 'context',
		element: control,
		identity: identity.of( control ),
		related,
		relatedIdentities: related.map( ( element ) => identity.of( element ) ),
		contributors: group.items.map( ( verdict ) => contributor( scan, verdict ) ),
		explanation,
		recommendation: strings.t( 'recommend.' + recommendationFor( 'click.no-pointer', false ) ),
		evidence: {
			rule: 'click.no-pointer',
			kind: primary.candidate.kind,
			sampled: primary.result.sampled,
			hits: 0,
			source: named( identity.of( source ) ),
			inherited: source !== control,
			passesTo: named( identity.of( passes ) ),
			controls: group.items.length,
			...pageFacts( scan ),
		},
		css: { 'pointer-events': 'none' },
		visualization: 'outline',
	};
}

/**
 * Builds one rule.
 *
 * @param {string} id      Rule id.
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
function createRule( id, strings ) {
	return {
		id,

		run( scan ) {
			const build = 'click.blocked' === id ? blockedFinding : noPointerFinding;

			return groupsFor( scan )
				.filter( ( group ) => group.rule === id )
				.map( ( group ) => build( scan, strings, group ) );
		},
	};
}

/**
 * click.blocked
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createBlockedRule( strings ) {
	return createRule( 'click.blocked', strings );
}

/**
 * click.no-pointer
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createNoPointerRule( strings ) {
	return createRule( 'click.no-pointer', strings );
}
