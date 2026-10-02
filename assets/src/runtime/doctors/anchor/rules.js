/**
 * Anchor Doctor: the rules.
 *
 *   anchor.obscured     the page is at a native fragment landing, and more than
 *                       half of the first line there is underneath a fixed or
 *                       sticky header that paints over it. Warning, Confirmed:
 *                       the browser made the navigation, the browser put the
 *                       destination where it is, and the browser was asked at
 *                       every point along the line. One active fragment, so at
 *                       most one card.
 *
 *   anchor.unresolved   a same-page link whose fragment finds no element - no
 *                       id, no `a` with that name - in a list where at least
 *                       `anchorGroupEvidence` other links find theirs. Notice,
 *                       Context: a script loaded before the scanner may take
 *                       the link over, and nothing here can see that. One card
 *                       per fragment, however many links share it.
 *
 * Deliberately not rules: duplicate ids (the browser uses the first, and that
 * is reported as a fact when it matters), destinations that are hidden (a
 * script revealing them on the click is the ordinary way tabs work), text
 * fragments, hash routes, `href="#"`, and any prediction of where a link would
 * land if somebody followed it.
 */

import { landingAnalysis, linkAnalysis } from './analysis.js';
import { px, named, pageFacts } from '../../model/evidence.js';

/**
 * The destination's identity. A legacy named anchor has no id to be called
 * by, so it is called by its name - never by a prettier element around it.
 *
 * @param {Object}  scan   Scan context.
 * @param {Element} target Destination.
 * @param {string}  via    'id' or 'name'.
 * @return {Object} Identity.
 */
function destinationIdentity( scan, target, via ) {
	const identity = scan.identity.of( target );

	if ( 'name' !== via || identity.id ) {
		return identity;
	}

	// Its own name, as written - the fragment may have matched it before or
	// after decoding.
	const selector = 'a[name="' + CSS.escape( target.getAttribute( 'name' ) ) + '"]';
	const matches = document.querySelectorAll( selector );

	return { ...identity, label: selector, selector: 1 === matches.length && matches[ 0 ] === target ? selector : identity.selector };
}

/**
 * The CSS of the layer on top worth quoting: where it is held, as context.
 *
 * @param {Object}  scan  Scan context.
 * @param {Element} layer The fixed or sticky element.
 * @return {Array<Object>} Items.
 */
function layerCss( scan, layer ) {
	const style = scan.styles.of( layer );
	const items = [ { property: 'position', value: style.position } ];

	if ( 'auto' !== style.top ) {
		items.push( { property: 'top', value: style.top } );
	}

	if ( 'auto' !== style.zIndex ) {
		items.push( { property: 'z-index', value: style.zIndex } );
	}

	return items;
}

/**
 * anchor.obscured, for the one hidden landing there can be.
 *
 * @param {Object} scan    Scan context.
 * @param {Object} strings Strings.
 * @param {Object} found   The hidden landing.
 * @return {Object} Raw finding.
 */
function obscuredFinding( scan, strings, found ) {
	const { t } = strings;
	const { identity, snapshot } = scan;
	const { target, rect, where, line, cover, display } = found;
	const main = [ ...cover.layers.values() ].sort( ( a, b ) => b.points - a.points )[ 0 ];
	const face = main.face;
	const faceRect = snapshot.for( face ) ? snapshot.for( face ).rect : scan.geometry.rect( face );
	const hidden = Math.min( line.rect.height, Math.max( faceRect.bottom - line.rect.top, line.rect.height / 2 ) );
	const owner = snapshot.for( line.element ).rect;
	const middle = cover.points[ Math.floor( cover.points.length / 2 ) ];
	const targetIdentity = destinationIdentity( scan, target, found.via );
	const faceIdentity = identity.of( face );
	const page = where.areas[ where.areas.length - 1 ];
	// An empty destination - `<a id>`, `<a name>` - is a point: what is drawn
	// for it is the text it brings to the top.
	const drawn = rect.width > 0 && rect.height > 0 ? target : line.element;
	const id = target.getAttribute( 'id' );
	const duplicates = 'id' === found.via && id ? document.querySelectorAll( '#' + CSS.escape( id ) ).length : 1;

	const evidence = {
		rule: 'anchor.obscured',
		hash: scan.context.hash,
		fragment: '#' + display,
		raw: found.fragment,
		via: found.via,
		duplicates,
		target: named( targetIdentity ),
		targetRect: { top: px( rect.top ), left: px( rect.left ), width: px( rect.width ), height: px( rect.height ) },
		line: { top: px( line.rect.top ), height: px( line.rect.height ), width: px( line.rect.width ), within: line.within },
		lineElement: line.within && line.element === target ? null : named( identity.of( line.element ) ),
		hidden: px( hidden ),
		share: px( hidden / line.rect.height ),
		points: cover.points.length,
		adminBarPoints: cover.adminPoints,
		cover: named( faceIdentity ),
		layer: main.layer === face ? null : named( identity.of( main.layer ) ),
		hit: main.hit === face ? null : named( identity.of( main.hit ) ),
		also: [ ...cover.layers.values() ].filter( ( entry ) => entry !== main ).map( ( entry ) => named( identity.of( entry.face ) ) ),
		coverBottom: px( faceRect.bottom ),
		items: layerCss( scan, main.layer ),
		landing: where.state,
		margin: where.marginValue,
		padding: page.padding,
		areas: where.areas.slice( 0, -1 ).map( ( area ) => ( { identity: named( identity.of( area.element ) ), offset: px( area.offset ), padding: area.padding, state: area.state } ) ),
		// Where to draw, relative to the element that holds the first line, so
		// Show Elements follows it wherever it has moved to since.
		region: { dx: px( line.rect.left - owner.left ), dy: px( line.rect.top - owner.top ), width: px( line.rect.width ), height: px( hidden ) },
		point: { dx: px( middle - owner.left ), dy: px( cover.y - owner.top ) },
	};

	return {
		title: t( 'anchor.obscured.title' ),
		severity: 'warning',
		confidence: 'confirmed',
		element: drawn,
		identity: targetIdentity,
		related: [ face ],
		relatedIdentities: [ faceIdentity ],
		contributors: [
			{
				element: drawn,
				identity: targetIdentity,
				confidence: 'confirmed',
				// Live, for Show Elements. Never exported.
				target,
				lineElement: line.element,
				face,
				layer: main.layer,
				evidence,
			},
		],
		explanation: t( 'anchor.obscured.explanation', faceIdentity.label, display, targetIdentity.label ),
		recommendation: t( 'recommend.anchorSpacing' ),
		evidence: { rule: 'anchor.obscured', fragment: evidence.fragment, hidden: evidence.hidden, landing: where.state, ...pageFacts( scan ) },
		css: { 'scroll-margin-top': where.marginValue, 'scroll-padding-top': page.padding },
		visualization: 'rect',
	};
}

/**
 * anchor.unresolved, for one fragment and every link that goes to it.
 *
 * @param {Object} scan    Scan context.
 * @param {Object} strings Strings.
 * @param {Object} item    The fragment, its links, and their list.
 * @return {Object} Raw finding.
 */
function unresolvedFinding( scan, strings, item ) {
	const { t } = strings;
	const { identity } = scan;
	const fragment = '#' + item.display;
	const neighbours = item.neighbours.map( ( element ) => '#' + ( element.getAttribute( 'id' ) || element.getAttribute( 'name' ) ) );
	const list = item.list ? named( identity.of( item.list ) ) : null;

	let explanation = t( 'anchor.unresolved.explanation', fragment ) + ' ' + t( 'anchor.unresolved.evidence', strings.number( neighbours.length ) );

	if ( item.links.length > 1 ) {
		explanation += ' ' + t( 'anchor.unresolved.links', strings.number( item.links.length ) );
	}

	return {
		title: t( 'anchor.unresolved.title' ),
		severity: 'notice',
		confidence: 'context',
		element: item.links[ 0 ],
		identity: identity.of( item.links[ 0 ] ),
		contributors: item.links.map( ( link ) => ( {
			element: link,
			identity: identity.of( link ),
			confidence: 'context',
			evidence: { rule: 'anchor.unresolved', fragment, raw: item.fragment, list, neighbours: neighbours.slice( 0, 3 ), working: neighbours.length },
		} ) ),
		explanation,
		recommendation: t( 'recommend.anchorNative' ),
		evidence: { rule: 'anchor.unresolved', fragment, links: item.links.length, working: neighbours.length, ...pageFacts( scan ) },
		visualization: 'outline',
	};
}

/**
 * anchor.obscured
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createObscuredRule( strings ) {
	return {
		id: 'anchor.obscured',

		run( scan ) {
			const { landing } = landingAnalysis( scan );

			return landing ? [ obscuredFinding( scan, strings, landing ) ] : [];
		},
	};
}

/**
 * anchor.unresolved
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createUnresolvedRule( strings ) {
	return {
		id: 'anchor.unresolved',

		run( scan ) {
			return linkAnalysis( scan ).missing.map( ( item ) => unresolvedFinding( scan, strings, item ) );
		},
	};
}
