/**
 * Viewport Doctor: viewport.scroll-lock.
 *
 * The page is longer than the screen and the page itself cannot be scrolled:
 * the viewport's overflow in the block direction resolves to hidden (from
 * `overflow: hidden` or `clip` on html or body), or body is taken out of flow
 * with `position: fixed`, the iOS lock. Both are read from computed style and
 * the scroll extent; nothing is scrolled and no event is dispatched. A lock
 * made by a script cancelling wheel and touch events is not detectable this way
 * and is not looked for: finding it would mean firing synthetic events into the
 * site's own listeners (M1, deferred).
 *
 * A lock is what a dialog is supposed to do while it is open. With an open
 * modal - native `:modal`, or an open `role="dialog"` with aria-modal="true"
 * (services/dialogs.js) - the lock is intentional and nothing is reported. With
 * none, it is the classic leftover: a popup, menu or lightbox closed without
 * releasing the page. The condition is measured; that nothing should be
 * holding it is inferred from the absence of an open dialog, so it is Likely,
 * and Critical because whatever lies below the screen cannot be reached.
 *
 * Measured in M1 across Chrome, Firefox and WebKit: body hidden (reported),
 * body hidden + open aria-modal (intentional), html hidden + leftover
 * `modal-open` class (reported), fixed body (reported unless a modal is open),
 * native showModal (intentional), overflow: clip (reported).
 */

import { threshold } from '../../config/thresholds.js';
import { MODAL, openDialog, openModal } from '../../services/dialogs.js';
import { px, named, plainItems, pageFacts } from '../../model/evidence.js';

/** Class names that look like a page-lock or open-overlay state. */
const LOCK_CLASS = /modal|popup|lightbox|lock|scroll|overflow|menu|drawer|canvas|dialog|overlay|open/i;

/** How many such classes are quoted. A reading limit. */
const MAX_CLASSES = 4;

/** The properties a script sets to lock the page. */
const INLINE = [ 'overflow', 'overflow-y', 'overflow-x', 'position' ];

/**
 * The lock properties declared in the element's style attribute.
 *
 * Popup and menu scripts lock the page by writing to element.style, so an
 * inline declaration points at a script rather than at a stylesheet. Read as
 * the attribute's text: the scan does not touch the style object at all.
 *
 * @param {Element} element html or body.
 * @return {Array<string>} The inline properties present.
 */
function inlineLocks( element ) {
	const declared = ( element.getAttribute( 'style' ) || '' )
		.split( ';' )
		.map( ( declaration ) => declaration.split( ':' )[ 0 ].trim().toLowerCase() );

	return INLINE.filter( ( property ) => declared.indexOf( property ) !== -1 );
}

/**
 * The lock-shaped classes on html and body.
 *
 * @param {Element}      html html.
 * @param {Element|null} body body.
 * @return {Array<Object>} { on, name }.
 */
function lockClasses( html, body ) {
	const found = [];

	for ( const element of [ html, body ] ) {
		if ( ! element ) {
			continue;
		}

		for ( const name of ( element.getAttribute( 'class' ) || '' ).split( /\s+/ ) ) {
			if ( name && LOCK_CLASS.test( name ) ) {
				found.push( { on: element.tagName.toLowerCase(), name } );
			}
		}
	}

	return found.slice( 0, MAX_CLASSES );
}

/**
 * A dialog on the page that is closed, which is often the one that locked it.
 *
 * @param {Object} scan Scan context.
 * @return {Element|null} The first closed dialog.
 */
function closedDialog( scan ) {
	for ( const element of document.querySelectorAll( MODAL + ', dialog' ) ) {
		if ( scan.exclusion.isScannerNode( element ) ) {
			continue;
		}

		const open = 'DIALOG' === element.tagName ? element.open && openDialog( scan, element ) : openDialog( scan, element );

		if ( ! open ) {
			return element;
		}
	}

	return null;
}

/**
 * Measures the lock, once per scan.
 *
 * @param {Object} scan Scan context.
 * @return {Object|null} The lock, or null when the page can scroll or fits.
 */
export function lockAnalysis( scan ) {
	const { styles, scrollContainers, geometry, instruments, context } = scan;
	const html = document.documentElement;
	const body = document.body && 'BODY' === document.body.tagName ? document.body : null;
	const vertical = 0 === String( context.writingMode ).indexOf( 'vertical' );
	const viewport = geometry.viewport();
	const visible = vertical ? viewport.width : viewport.height;

	const overflow = scrollContainers.viewportOverflow();
	const clipped = vertical ? overflow.clipsX : overflow.clipsY;
	const fixed = !! body && 'fixed' === styles.of( body ).position;

	if ( ! clipped && ! fixed ) {
		return null;
	}

	// How much of the page lies past the screen. A fixed body has taken the
	// content out of the document's flow, so the body's own box is the page.
	const scroller = document.scrollingElement || html;
	let extent = vertical ? scroller.scrollWidth : scroller.scrollHeight;

	if ( fixed ) {
		const rect = geometry.rect( body );

		extent = Math.max( extent, vertical ? rect.width : rect.height, vertical ? body.scrollWidth : body.scrollHeight );
	}

	const hidden = Math.max( 0, extent - visible );

	instruments.note( 'viewport.scroll-lock measured', { clipped, fixed, hidden } );

	// A full-height layout plus some slack is not a page anybody is kept
	// from: an app shell that scrolls inside itself measures about zero here.
	if ( hidden < threshold( 'scrollLockRangePx' ) ) {
		return null;
	}

	const source = fixed && ! clipped ? body : overflow.source;
	const style = styles.of( source );
	const items = [];

	if ( clipped ) {
		const property = vertical ? 'overflow-x' : 'overflow-y';

		items.push( { property, value: vertical ? overflow.computedX : overflow.computedY, note: overflow.sourceName } );
	}

	if ( fixed ) {
		const bodyStyle = styles.of( body );

		items.push( { property: 'position', value: 'fixed', note: 'body' } );

		// The scroll position the lock froze the page at, when a script kept it.
		if ( 'auto' !== bodyStyle.top && parseFloat( bodyStyle.top ) ) {
			items.push( { property: 'top', value: bodyStyle.top, note: 'body' } );
		}
	}

	return {
		source,
		style,
		vertical,
		clipped,
		fixed,
		hidden,
		extent,
		visible,
		items,
		inline: [ html, body ].filter( Boolean ).flatMap( ( element ) => inlineLocks( element ).map( ( property ) => ( { on: element.tagName.toLowerCase(), property } ) ) ),
		classes: lockClasses( html, body ),
		modal: openModal( scan ),
	};
}

/**
 * viewport.scroll-lock
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createLockRule( strings ) {
	return {
		id: 'viewport.scroll-lock',

		run( scan ) {
			const lock = lockAnalysis( scan );

			if ( ! lock ) {
				return [];
			}

			const { identity } = scan;

			if ( lock.modal ) {
				// What a modal is meant to do. Recorded, not reported.
				scan.instruments.note( 'viewport.scroll-lock intentional', { modal: identity.of( lock.modal ).label } );

				return [];
			}

			const closed = closedDialog( scan );
			const who = identity.of( lock.source );

			return [
				{
					title: strings.t( 'viewport.lock.title' ),
					severity: 'critical',
					confidence: 'likely',
					element: lock.source,
					identity: who,
					related: [],
					relatedIdentities: [],
					contributors: [
						{
							element: lock.source,
							identity: who,
							// Where the lock is set is read from computed style:
							// that part is not an inference.
							confidence: 'confirmed',
							css: Object.fromEntries( lock.items.map( ( item ) => [ item.property, item.value ] ) ),
							evidence: {
								lock: true,
								items: plainItems( lock.items ),
								recommendation: 'scrollLock',
							},
						},
					],
					explanation: strings.t( 'viewport.lock.explanation', strings.px( lock.hidden ) ),
					recommendation: strings.t( 'recommend.scrollLock' ),
					evidence: {
						outcome: 'lock',
						source: lock.source === document.body ? 'body' : 'html',
						axis: lock.vertical ? 'horizontal' : 'vertical',
						overflow: lock.clipped,
						fixed: lock.fixed,
						hidden: px( lock.hidden ),
						extent: px( lock.extent ),
						visible: px( lock.visible ),
						inline: lock.inline,
						classes: lock.classes,
						closedDialog: closed ? named( identity.of( closed ) ) : null,
						modal: null,
						...pageFacts( scan ),
					},
					css: Object.fromEntries( lock.items.map( ( item ) => [ item.property, item.value ] ) ),
					visualization: 'outline',
				},
			];
		},
	};
}
