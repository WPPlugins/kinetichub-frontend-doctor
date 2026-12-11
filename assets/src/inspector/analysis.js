/**
 * Inspect element: one element, measured.
 *
 * Read-only, like every Doctor: tests/run.js holds this file to the same
 * no-write, no-event, no-listener rule. It composes the runtime's shared
 * services and Click Doctor's own sampling, handed in as `engine`, and adds no
 * measurement of its own that a Doctor already makes.
 *
 * **A fresh measurement context each time.** Every inspection asks the engine
 * for new services - new style, ancestor, identity and hit-test caches and a
 * newly measured viewport - so nothing is carried over from an earlier
 * inspection or from the scan. What comes back is a snapshot of this moment.
 *
 * **What it will not claim.** Sampling says where a pointer lands, not whether
 * a script answers it. The stack under a picked point is the browser's own
 * hit-test order, quoted as that and nothing more: no paint-order reasoning,
 * no z-index arithmetic, and nothing is called decorative. An element that is
 * hidden, cut off or off screen is said to be so, with its cause, and is not
 * sampled; nothing it cannot measure is reported as fine.
 *
 * **Verdict order.** Gone, not shown, invisible, fully cut off, off screen,
 * inside a frame or a closed component, behind a modal, disabled,
 * unreachable, partly covered, partly cut off, fine. Only the two that Click
 * Doctor itself reports - a control no sampled point reaches, and a control
 * with pointer-events: none - get the warning tone and Confirmed, and only
 * when Scan would report it too: Click Doctor's own `quietReason` is asked,
 * and a control that is only scrolled under a fixed or sticky layer, behind a
 * dialog marked aria-modal, or marked as meant to take no pointer is said to
 * be so in the Context voice (1.1.0 M4b). The Inspector never makes a fault
 * out of something Scan would stay silent on.
 *
 * **Observed and inferred, kept apart.** Where a click lands is the browser's
 * hit test: observed, Confirmed. Why the layer that takes it paints on top is
 * inferred from computed CSS (stacking.js), shown only where that model holds
 * and agrees with the hit test, and never called more than Likely.
 *
 * **Open shadow roots** are hit tested through (shadow.js), so an element
 * inside one is picked, sampled and named as itself; frames and closed
 * components are named as out of reach, never inspected as if they were their
 * contents.
 */

import { createStacking } from './stacking.js';
import { composed, insideLabel, unreachable } from './shadow.js';

/**
 * Computed properties worth quoting, when they are not at their initial value
 * (DEFAULT). display is always quoted: it has no single initial value worth
 * hiding.
 */
const QUOTED = 'display position z-index opacity visibility pointer-events overflow transform filter clip-path contain will-change content-visibility'.split( ' ' );
const DEFAULT = /^(static|auto|1|visible|none|visible visible)$/;

/**
 * Each verdict's tone; everything else is a fact, in the notice tone. The two
 * Click Doctor reports are warnings, a clean pass is clean, and only those and
 * a removed element are Confirmed - the rest are Context.
 */
const TONE = { blocked: 'warning', noPointer: 'warning', ok: 'clean', okPlain: 'clean', gone: 'text-subtle' };

/** Elements and roles whose accessible name comes from their content. */
const NAMED_BY_CONTENT = /^(a|button|summary|label|legend|caption|h\d|option|t[hd]|li|link|tab|menuitem)$/;

/** How many ancestors the Ancestors section lists. A reading limit. */
const ANCESTORS = 6;

/** How long an accessible name may be on screen. */
const NAME_LENGTH = 80;

/** How many elements the point's stack lists. A reading limit. */
const STACK_DEPTH = 6;

/**
 * Whether an element is one the stack or Select parent should offer.
 *
 * @param {Element} node Element.
 * @return {boolean} Whether it is.
 */
const listed = ( node ) => node !== document.body && node !== document.documentElement;

/**
 * The verdict object.
 *
 * @param {string} key  Verdict key.
 * @param {...*}   args Placeholder values for its sentence.
 * @return {Object} { key, tone, confidence, args }.
 */
const verdictOf = ( key, ...args ) => {
	const tone = TONE[ key ] || 'notice';

	return { key, tone, confidence: 'notice' === tone ? 'context' : 'confirmed', args };
};

/**
 * The area of a rectangle, or 0.
 *
 * @param {Object|null} box Rectangle.
 * @return {number} Area.
 */
const area = ( box ) => ( box ? box.width * box.height : 0 );

/**
 * Collapsed, shortened text.
 *
 * @param {string} text Text.
 * @return {string} At most NAME_LENGTH characters.
 */
function short( text ) {
	const flat = ( text || '' ).replace( /\s+/g, ' ' ).trim();

	return flat.length > NAME_LENGTH ? flat.slice( 0, NAME_LENGTH - 1 ) + '…' : flat;
}

/**
 * The element's name, for the screen only: an approximation of the accessible
 * name, not the accessible name computation. It reads aria-labelledby,
 * aria-label, alt, a label, the content of elements named by their content,
 * an input button's value and title, in that order, and nothing else (no
 * hidden-content rules, no CSS-generated text, no embedded controls). The card
 * says "name (approximate)" for that reason.
 *
 * Shown so a person can tell which "Read more" they picked. It is page text,
 * so it never goes into a copied report (report.js leaves it out, and the
 * unit suite checks that it does).
 *
 * @param {Element} element The element.
 * @return {string} The name, or ''.
 */
export function accessibleName( element ) {
	const attr = ( name ) => element.getAttribute( name );
	const by = ( attr( 'aria-labelledby' ) || '' ).split( ' ' ).map( ( id ) => ( document.getElementById( id ) || '' ).textContent );
	const content = NAMED_BY_CONTENT.test( element.tagName.toLowerCase() ) || NAMED_BY_CONTENT.test( attr( 'role' ) );

	return short(
		by.join( ' ' ) ||
			attr( 'aria-label' ) ||
			attr( 'alt' ) ||
			( element.labels && element.labels[ 0 ] ? element.labels[ 0 ].textContent : '' ) ||
			( content ? element.textContent : '' ) ||
			( /^(button|submit|reset)$/.test( element.type ) && 'INPUT' === element.tagName ? element.value : '' ) ||
			attr( 'title' )
	);
}

/**
 * The computed CSS that bears on seeing, clicking and scrolling, and only
 * where it differs from the initial value.
 *
 * @param {CSSStyleDeclaration} style Computed style.
 * @return {Array<Object>} { property, value }.
 */
function relevantCss( style ) {
	return QUOTED.map( ( property ) => ( { property, value: style.getPropertyValue( property ) } ) ).filter( ( item ) => item.value && ( 'display' === item.property || ! DEFAULT.test( item.value ) ) );
}

/**
 * Why the element is not shown, when it is not: its own display, then the
 * nearest ancestor the visibility service finds hiding it, then its own
 * visibility. An ancestor's visibility is only blamed while the element
 * inherits it: one that sets visibility: visible inside it is shown.
 *
 * @param {Object}  visibility The visibility service.
 * @param {Element} element    The element.
 * @param {Object}  facts      Its visibility facts.
 * @return {Object|null} { css, on }.
 */
function hiddenCause( visibility, element, facts ) {
	const by = ! facts.displayNone && visibility.hiddenByAncestor( element );

	if ( facts.displayNone ) {
		return { css: 'display: none', on: element };
	}

	if ( by && ( facts.visibilityHidden || 'v' !== by.reason[ 0 ] ) ) {
		return { css: by.reason, on: by.element };
	}

	return facts.visibilityHidden ? { css: 'visibility: ' + facts.visibility, on: element } : null;
}

/**
 * What one clipper took away, side by side, in px. When it took everything,
 * the side of the clipping box the element lies beyond, and how far.
 *
 * @param {Object}      before What was left before this clipper.
 * @param {Object|null} after  What is left after it.
 * @param {Object}      box    The clipping box.
 * @return {Array<Object>} { side, px, beyond }.
 */
function sidesOf( before, after, box ) {
	const sides = after
		? [
				[ 'top', after.top - before.top ],
				[ 'bottom', before.bottom - after.bottom ],
				[ 'left', after.left - before.left ],
				[ 'right', before.right - after.right ],
		  ]
		: [
				[ 'bottom', before.top - box.bottom ],
				[ 'top', box.top - before.bottom ],
				[ 'right', before.left - box.right ],
				[ 'left', box.left - before.right ],
		  ].filter( ( entry ) => entry[ 1 ] >= 0 ).slice( 0, 1 );

	return sides.filter( ( entry ) => ! after || entry[ 1 ] >= 0.5 ).map( ( [ side, px ] ) => ( { side, px: Math.round( px ), beyond: ! after } ) );
}

/**
 * Inspects one element.
 *
 * @param {Element} element The element.
 * @param {Object}  engine  The runtime's measuring functions.
 * @param {Object}  [point] The viewport point it was picked at, with the scroll
 *                          position then, so the stack is only read again while
 *                          the page has not moved.
 * @return {Object} The model the card and the report are written from.
 */
export function inspectElement( element, engine, point ) {
	const scan = engine.measure();
	const { styles, geometry, visibility, clipChain, scrollContainers, containingBlocks, identity, ancestors } = scan;
	const viewport = geometry.viewport();
	const plain = ( node ) => engine.identityText( identity.of( node ) );
	const id = ( node ) => insideLabel( node, plain ) || plain( node );
	const model = { element, identity: identity.of( element ), viewport, labelOf: id };

	if ( ! element.isConnected ) {
		// A selector cannot be verified against a document the node has left;
		// its plain label (tag, id, classes) still says which one it was.
		return { ...model, labelOf: ( node ) => identity.of( node ).label, verdict: verdictOf( 'gone' ), css: [] };
	}

	// Inside an open shadow root the page's hit test stops at the host, so
	// sampling asks through every open root. Outside one it is left exactly
	// as Scan has it, so the two can never disagree about a light-DOM control.
	if ( element.getRootNode().host ) {
		const base = scan.hitTest;

		scan.hitTest = {
			at( x, y ) {
				const found = base.at( x, y );

				return { ...found, stack: composed( found.stack, x, y ) };
			},
		};
	}

	const style = styles.of( element );
	const rect = geometry.rect( element );
	const facts = visibility.facts( element, rect );
	const hidden = hiddenCause( visibility, element, facts );
	const transparent = hidden ? null : visibility.transparentBy( element );
	const clip = clipChain.of( element, rect );
	const kind = engine.kindOf( element, element.tagName.toLowerCase() );
	const disabled = kind ? engine.unavailable( element ) : null;
	const modal = engine.nativeModal();
	const inert = !! modal && ! modal.contains( element );
	const away = unreachable( element );
	const closed = 'closed' === away && ! element.childElementCount;
	const stacking = createStacking( scan );

	// Every clipper that took something away, with how much from which side;
	// the nearest is the one that cuts it off.
	const cuts = [];
	let before = rect;

	for ( const clipper of clip.clippers ) {
		const after = clipper.visibleRect;

		if ( area( after ) < area( before ) - 1 ) {
			cuts.push( { element: clipper.element, label: id( clipper.element ), overflow: clipper.overflowX + ' ' + clipper.overflowY, sides: sidesOf( before, after, clipper.rect ) } );
		}

		if ( ! after ) {
			break;
		}

		before = after;
	}

	const cutter = cuts[ 0 ] || null;

	// A fixed box that cuts it off and is itself positioned against an
	// ancestor rather than the viewport: the backdrop-filter header whose
	// fixed menu is only as big as the header.
	if ( cutter && 'fixed' === styles.of( cutter.element ).position ) {
		const block = containingBlocks.forFixed( cutter.element );

		cutter.holder = block.element ? id( block.element ) + ' (' + block.reasons.join( ', ' ) + ')' : null;
	}

	// A box with no area of its own - display: contents, or a wrapper whose
	// floated children give it no height - is shown and is not off screen;
	// it just has nothing of its own to see or click.
	const empty = ! hidden && ! area( rect );
	const cut = hidden || empty ? 0 : 1 - area( clip.visibleRect ) / area( rect );
	const share = hidden || empty ? 0 : area( clip.visibleInViewportRect ) / area( rect );

	// Where a click lands, sampled exactly as Click Doctor samples a control,
	// over every point rather than stopping at the first that reaches it.
	let reach = null;
	let quiet = null;
	const surfaces = hidden || empty || ! clip.visibleInViewportRect ? [] : engine.surfacesOf( scan, { element, rect, display: style.display }, clip.visibleInViewportRect );

	if ( surfaces.length && ! inert && ! disabled ) {
		const noPointer = 'none' === style.pointerEvents;
		const source = noPointer ? engine.pointerSource( scan, element ) : null;
		const candidate = { element, entry: { rect }, clip, surfaces, noPointer, pointerSource: source };
		const result = engine.sample( scan, candidate, true );
		const blockers = result.blocked.length ? engine.blockersOf( scan, result, element, ( node ) => geometry.rect( node ) ) : [];
		const total = result.hits + result.blocked.length + result.passed.length;

		if ( kind && ! result.hits && ( result.blocked.length || noPointer ) ) {
			quiet = engine.quietReason( scan, candidate, result );
		}

		if ( total ) {
			reach = {
				total,
				hits: result.hits,
				noPointer,
				source: source && id( source ),
				passesTo: result.passed.length ? id( result.passed[ 0 ].top ) : null,
				blockers: blockers.slice( 0, 3 ).map( ( blocker ) => ( {
					element: blocker.element,
					// What the hit test itself found on top, which the
					// stacking explanation is about.
					hit: blocker.hits ? blocker.hits[ 0 ] : blocker.element,
					label: id( blocker.element ),
					points: blocker.points.length,
					css: engine.blockerCss( scan, blocker.element ).items,
				} ) ),
				points: result.blocked.map( ( spot ) => ( { dx: spot.x - rect.left, dy: spot.y - rect.top } ) ),
			};
		}
	}

	const takes = reach && ( reach.blockers.length ? reach.blockers[ 0 ].label : reach.passesTo );

	// The verdict, in the order the file comment gives.
	let verdict;

	if ( hidden ) {
		verdict = verdictOf( 'hidden', hidden.css, id( hidden.on ) );
	} else if ( empty ) {
		verdict = verdictOf( 'empty', Math.round( rect.width ) + ' × ' + Math.round( rect.height ) + 'px' );
	} else if ( transparent ) {
		verdict = verdictOf( 'transparent', id( transparent ) );
	} else if ( clip.fullyClipped ) {
		verdict = verdictOf( 'clipped', cutter ? cutter.label : '' );
	} else if ( clip.outsideViewport ) {
		verdict = verdictOf( 'offscreen' );
	} else if ( 'frame' === away || closed ) {
		verdict = verdictOf( away, id( element ) );
	} else if ( inert ) {
		verdict = verdictOf( 'modal' );
	} else if ( disabled ) {
		verdict = verdictOf( 'disabled', disabled );
	} else if ( reach && ! reach.hits ) {
		if ( ! kind ) {
			verdict = verdictOf( 'covered', reach.total, takes );
		} else if ( reach.noPointer ) {
			verdict = verdictOf( 'intended' === quiet ? 'noPointerMeant' : 'noPointer', reach.source, takes );
		} else {
			verdict = quiet ? verdictOf( 'scroll' === quiet ? 'scrolledUnder' : 'behindDialog', takes ) : verdictOf( 'blocked', reach.blockers[ 0 ].points, reach.total, takes );
		}
	} else if ( reach && reach.hits < reach.total ) {
		verdict = verdictOf( 'partly', reach.hits, reach.total, takes );
	} else if ( cutter ) {
		verdict = verdictOf( 'partlyClipped', cutter.label, Math.round( cut * 100 ) + '%' );
	} else if ( ! kind ) {
		verdict = verdictOf( 'okPlain' );
	} else {
		verdict = reach ? verdictOf( 'ok', reach.total ) : verdictOf( 'small' );
	}

	// Why the layer that takes the clicks paints on top: inferred, and only
	// kept where the inference agrees with what the hit test observed.
	let why = null;
	const top = reach && reach.blockers.length ? reach.blockers[ 0 ].hit : null;

	if ( top ) {
		const order = stacking.order( element, top );
		const step = ( entry ) => ( { element: entry.element, label: id( entry.element ), reasons: entry.reasons, level: entry.level } );

		why =
			order.top === top
				? {
						by: order.by,
						shared: step( order.shared ),
						sides: order.sides.map( ( side ) => ( { element: side.element, label: id( side.element ), rep: step( side.rep ), inner: side.inner.map( step ) } ) ),
				  }
				: { omitted: order.omitted || 'disagrees' };
	}

	// What it is positioned against, with the reasons the shared service
	// gives for an ancestor taking that role (a transform, a filter...).
	const holder = 'sticky' === style.position ? containingBlocks.forSticky( element ) : containingBlocks.forElement( element );
	const scrollport = scrollContainers.nearestScrollport( element );
	const port = scrollport.element;
	const pageScroller = document.scrollingElement || document.documentElement;
	const scroller = port || pageScroller;
	let stack = null;

	if ( point && point.scrollX === viewport.scrollX && point.scrollY === viewport.scrollY ) {
		stack = composed( engine.siteStack( scan.exclusion, point.x, point.y ).stack, point.x, point.y ).filter( listed ).slice( 0, STACK_DEPTH );
	}

	// The ancestors that bear on it: what clips it, positions it, scrolls it,
	// or makes a stacking context around it.
	const notable = [];

	for ( const node of ancestors.chain( element ) ) {
		if ( ! listed( node ) || notable.length === ANCESTORS ) {
			break;
		}

		const clipper = clip.clippers.find( ( entry ) => entry.element === node );
		const context = stacking.facts( node );
		const notes = [
			...( clipper ? [ [ 'clips', clipper.overflowX + ' ' + clipper.overflowY ] ] : [] ),
			...( holder && holder.element === node ? [ [ 'holds', ( holder.reasons || [] ).join( ', ' ) || style.position ] ] : [] ),
			...( port === node ? [ [ 'scrolls' ] ] : [] ),
			...( context.context ? [ [ 'stacks', context.reasons.join( ', ' ) ] ] : [] ),
		];

		if ( notes.length ) {
			notable.push( { element: node, label: id( node ), notes } );
		}
	}

	const boxes = ( list ) => list.map( ( node ) => ( { element: node, label: id( node ) } ) );

	return {
		...model,
		kind,
		away: 'frame' === away || closed ? away : null,
		name: accessibleName( element ),
		rect,
		facts,
		hidden,
		empty,
		transparent: !! transparent,
		transparentOn: transparent,
		clip,
		cuts,
		cutter,
		share,
		reach,
		quiet,
		why,
		disabled,
		inert,
		verdict,
		position: style.position,
		holder: holder && holder.element ? id( holder.element ) + ( holder.reasons && holder.reasons.length ? ' (' + holder.reasons.join( ', ' ) + ')' : '' ) : null,
		viewportFixed: !! holder && !! holder.viewportRelative,
		scrollport: port ? id( port ) : null,
		scroll: {
			overflow: port ? scrollContainers.facts( port ).overflowX + ' ' + scrollContainers.facts( port ).overflowY : null,
			x: [ Math.max( 0, scroller.scrollWidth - scroller.clientWidth ), Math.abs( port ? port.scrollLeft : viewport.scrollX ) ],
			y: [ Math.max( 0, scroller.scrollHeight - scroller.clientHeight ), port ? port.scrollTop : viewport.scrollY ],
		},
		ancestors: notable,
		css: relevantCss( style ),
		parent: boxes( ancestors.chain( element ).filter( listed ) )[ 0 ],
		stack: stack && boxes( stack ),
	};
}
