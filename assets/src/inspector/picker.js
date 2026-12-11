/**
 * Picking an element without using it.
 *
 * **The catcher.** While picking, a transparent layer inside our own shadow
 * root covers the screen and takes the pointer. The page's elements never
 * receive the press, the click, the hover or the context menu: nothing
 * navigates, submits, opens or closes. What is under the pointer is asked of
 * the browser with elementsFromPoint, our own interface removed, exactly as
 * Click Doctor asks. Events stop at the catcher, so the page's bubbling
 * listeners do not see them either. One honest limit: a listener the page
 * registered on window or document in the capture phase runs before any
 * listener of ours can, and sees that something was pressed - on our layer,
 * never on one of its elements.
 *
 * **Scrolling still works.** A wheel over the catcher scrolls the page, as it
 * would over any fixed layer, and a wheel over an inner scroll area is handed
 * to that area, in the direction it can still move, so scrolling a menu or a
 * chat window while picking behaves as it does without us. Touch scrolling
 * pans the page. Nothing else about the page is touched.
 *
 * **One choice, then off.** The first click or tap chooses and picking stops,
 * so the page is never left in a mode somebody forgot about. Esc, Done (in the
 * panel), switching to Scan page and closing the panel all stop it too, and
 * stopping removes the layer and every listener it added.
 *
 * **Keyboard.** While picking, Tab moves through the page as usual and the
 * focused element is outlined as a pointer would outline it; Enter or Space
 * inspects it instead of activating it, and the keyup that follows is kept
 * from the page too.
 *
 * **Open shadow roots** are looked into, for the pointer and for focus, so a
 * button inside a web component is picked as itself (shadow.js). A frame or a
 * closed component is picked as the box it is, and the card says that its
 * contents are out of reach.
 *
 * **The hover tag** names what would be picked: its approximate name, its
 * selector and size, and, when a control lies under it at that point,
 * "Covered here" with that control. The name is page text and stays on
 * screen; nothing about hovering is ever copied.
 */

import { composed, insideLabel } from './shadow.js';

/** Events the page must not receive while picking, cancelled as well as stopped. */
const CANCELLED = 'pointerdown mousedown pointerup mouseup click dblclick auxclick contextmenu'.split( ' ' );

/** Events the page must not receive, left uncancelled so touch scrolling still works. */
const STOPPED = 'pointermove mousemove pointerover pointerout mouseover mouseout touchstart touchmove touchend'.split( ' ' );

/**
 * Creates the picker.
 *
 * @param {Object}   ctx  host, engine, exclusion, strings, overlay and panel.ui.
 * @param {Function} pick Called with the element chosen and the point it was
 *                        chosen at (null from the keyboard).
 * @param {Function} accessibleName The approximate name, for the hover tag.
 * @return {Object} The picker.
 */
export function createPicker( ctx, pick, accessibleName ) {
	const { host, engine, exclusion, strings, overlay } = ctx;
	const base = engine.lifecycle();

	let scope = null;
	let ids = null;
	let swallow = null;
	let frame = 0;

	/**
	 * Whether a node is part of the page someone is inspecting.
	 *
	 * @param {Element|null} node Node.
	 * @return {boolean} Whether it is.
	 */
	const onPage = ( node ) => !! node && node !== document.body && node !== document.documentElement && ! exclusion.isScannerNode( node ) && ! exclusion.isWordPressChrome( node );

	/**
	 * What the pointer is over, or null for nothing worth inspecting.
	 *
	 * @param {number} x Viewport x.
	 * @param {number} y Viewport y.
	 * @return {Element|null} The element.
	 */
	const stackAt = ( x, y ) => composed( engine.siteStack( exclusion, x, y ).stack, x, y );
	const under = ( x, y ) => {
		const top = stackAt( x, y )[ 0 ];

		return onPage( top ) ? top : null;
	};

	/**
	 * The focused element, inside open shadow roots too.
	 *
	 * @return {Element|null} The element.
	 */
	const focused = () => {
		let node = document.activeElement;

		while ( node && node.shadowRoot && node.shadowRoot.activeElement ) {
			node = node.shadowRoot.activeElement;
		}

		return node;
	};

	/**
	 * A label for the hover tag.
	 *
	 * @param {Element} node Element.
	 * @return {string} Its selector, through shadow roots.
	 */
	const label = ( node ) => insideLabel( node, ( host ) => ids.of( host ).label ) || ids.of( node ).label;

	/**
	 * Outlines what would be inspected: the overlay's own box, labelled with
	 * the element's name, selector and size, and with the control it covers
	 * at the pointer, if it covers one.
	 *
	 * @param {Element|null} element The element, or null for nothing.
	 * @param {Array}        [stack] The stack under the pointer, top first.
	 */
	function preview( element, stack ) {
		frame = 0;
		overlay.clear();

		if ( element ) {
			const rect = element.getBoundingClientRect();
			const name = accessibleName( element );
			const covered = ( stack || [] ).slice( 1 ).find( ( node ) => onPage( node ) && ! node.contains( element ) && engine.kindOf( node, node.tagName.toLowerCase() ) );
			const text = ( name ? '“' + name + '” · ' : '' ) + label( element ) + ' · ' + strings.px( rect.width ) + ' × ' + strings.px( rect.height );

			overlay.highlight( element, 'primary', text + ( covered ? '\n' + strings.t( 'inspect.covers', label( covered ) ) : '' ) );
		}
	}

	// The keyup that follows a keyboard pick belongs to the pick, not to the
	// control that had focus.
	base.on(
		window,
		'keyup',
		( event ) => {
			if ( swallow === event.key ) {
				swallow = null;
				event.preventDefault();
				event.stopPropagation();
			}
		},
		true
	);

	/**
	 * Hands a wheel to the inner scroll area under the pointer, if one can move.
	 *
	 * @param {WheelEvent} event Wheel.
	 */
	function wheel( event ) {
		const unit = 1 === event.deltaMode ? 16 : 2 === event.deltaMode ? window.innerHeight : 1;
		const dx = event.deltaX * unit;
		const dy = event.deltaY * unit;

		for ( let node = under( event.clientX, event.clientY ); onPage( node ); node = node.parentElement ) {
			const style = window.getComputedStyle( node );
			const y = dy && /auto|scroll/.test( style.overflowY ) && ( dy > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 0 );
			const x = dx && /auto|scroll/.test( style.overflowX ) && ( dx > 0 ? node.scrollLeft + node.clientWidth < node.scrollWidth - 1 : node.scrollLeft > 0 );

			if ( y || x ) {
				event.preventDefault();
				node.scrollBy( dx, dy );
				return;
			}
		}
	}

	/**
	 * Stops picking and removes everything picking added.
	 */
	function stop() {
		if ( scope ) {
			scope.dispose();
			scope = null;
		}
	}

	/**
	 * Starts picking.
	 */
	function start() {
		stop();

		const own = ( scope = engine.lifecycle() );
		const catcher = own.node( host.append( ctx.panel.ui.make( 'div', 'khfd-catcher' ) ) );

		ids = engine.measure().identity;
		catcher.setAttribute( 'aria-hidden', 'true' );
		overlay.layer.setAttribute( 'data-picking', '' );
		own.own( () => {
			window.cancelAnimationFrame( frame );
			frame = 0;
			overlay.layer.removeAttribute( 'data-picking' );
			overlay.clear();
		} );

		for ( const type of CANCELLED ) {
			own.on( catcher, type, ( event ) => {
				event.preventDefault();
				event.stopPropagation();

				const found = 'click' === type && under( event.clientX, event.clientY );

				if ( found ) {
					pick( found, { x: event.clientX, y: event.clientY, scrollX: window.scrollX, scrollY: window.scrollY } );
				}
			} );
		}

		for ( const type of STOPPED ) {
			own.on(
				catcher,
				type,
				( event ) => {
					event.stopPropagation();

					if ( 'pointermove' === type && 'touch' !== event.pointerType && ! frame ) {
						frame = window.requestAnimationFrame( () => {
							const stack = stackAt( event.clientX, event.clientY );

							preview( onPage( stack[ 0 ] ) ? stack[ 0 ] : null, stack );
						} );
					}
				},
				{ passive: true }
			);
		}

		own.on( catcher, 'wheel', wheel, { passive: false } );
		own.on( document, 'focusin', () => onPage( focused() ) && preview( focused() ), true );

		// Enter or Space on a focused page element picks it instead of
		// pressing it. On window, in the capture phase: the earliest a
		// listener can be.
		own.on(
			window,
			'keydown',
			( event ) => {
				const node = focused();

				if ( ( 'Enter' === event.key || ' ' === event.key ) && onPage( node ) ) {
					event.preventDefault();
					event.stopPropagation();
					swallow = event.key;
					pick( node, null );
				}
			},
			true
		);
	}

	return {
		start,
		stop,

		/** Whether picking is on. */
		get active() {
			return !! scope;
		},

		dispose() {
			stop();
			base.dispose();
		},
	};
}
