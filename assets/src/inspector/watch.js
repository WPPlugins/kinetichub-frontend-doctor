/**
 * Whether the page has changed under a card.
 *
 * A card is a snapshot. Scrolling and resizing already mark it stale (index.js);
 * this notices the other ways a page moves on: a popup opening over the
 * element, a menu closing, the element being removed or restyled.
 *
 * **No continuous measurement.** Nothing runs while the page is quiet. A
 * MutationObserver hears that the document changed; at most once a frame, just
 * after the frame is drawn, the
 * element's fingerprint - its box, the computed values that decide whether it
 * is seen and clicked, whether the browser still renders it visibly, and what
 * is on top at its centre - is read again and compared with the one taken
 * when the card was measured. A carousel changing classes elsewhere costs one
 * fingerprint a frame and changes nothing.
 *
 * **Only while a card is shown.** The observer and its listeners exist from
 * the moment a card is drawn until it goes stale, picking starts, the mode
 * changes or the panel closes; the listener audit in the browser suite holds
 * it to that.
 *
 * **Blind spots, by design.** A CSS animation or transition changes nothing
 * the observer hears; its end is heard (animationend, transitionend), its
 * middle is not. Changes made through the CSSOM (insertRule, adoptedStyleSheets),
 * :hover and :focus states, and anything inside a frame or a closed shadow
 * root are not heard either. That is why every card still says "snapshot".
 */

/** Events that end a change the observer cannot hear. */
const ENDS = [ 'animationend', 'transitionend', 'load' ];

/**
 * Creates the watcher.
 *
 * @param {Object}   engine   lifecycle().
 * @param {Object}   exclusion The runtime's exclusion service.
 * @param {Function} stackTop (x, y) => the page's element on top there,
 *                            without our interface: the slow, full answer.
 * @param {Function} changed  Called once, with 'changed', 'removed', or
 *                            'moved' when the page was scrolled meanwhile.
 * @return {Object} { print, start, stop, cost }.
 */
export function createWatch( engine, exclusion, stackTop, changed ) {
	let scope = null;
	let frame = 0;
	let timer = 0;
	let element = null;
	let was = null;
	const cost = { checks: 0, ms: 0 };
	// A number per element, so the fingerprint can say which one is on top.
	const tokens = new WeakMap();
	let counted = 0;
	const token = ( node ) => {
		if ( ! tokens.has( node ) ) {
			tokens.set( node, ++counted );
		}

		return tokens.get( node );
	};

	/**
	 * What is on top at a point: the single-element hit test, which is all a
	 * fingerprint needs and a tenth of the cost of the full stack, followed
	 * into open shadow roots. Where our own panel is on top, the full stack
	 * without our interface is asked instead.
	 *
	 * @param {number} x Viewport x.
	 * @param {number} y Viewport y.
	 * @return {Element|null} The element.
	 */
	function topAt( x, y ) {
		let top = document.elementFromPoint( x, y );

		if ( top && exclusion.isScannerNode( top ) ) {
			return stackTop( x, y );
		}

		for ( let inner = top && top.shadowRoot && top.shadowRoot.elementFromPoint( x, y ); inner && inner !== top && inner.getRootNode() === top.shadowRoot; inner = top.shadowRoot && top.shadowRoot.elementFromPoint( x, y ) ) {
			top = inner;
		}

		return top;
	}

	/**
	 * The element's fingerprint now.
	 *
	 * @param {Element} node Element.
	 * @return {string} A string to compare; 'gone' once it has left the page.
	 */
	function print( node ) {
		if ( ! node.isConnected ) {
			return 'gone';
		}

		const box = node.getBoundingClientRect();
		const style = window.getComputedStyle( node );
		const x = box.left + box.width / 2;
		const y = box.top + box.height / 2;
		const inside = x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight;
		const top = inside ? topAt( x, y ) : null;

		return [
			// The scroll position first, so a check can tell moved from changed.
			Math.round( window.scrollX ) + ',' + Math.round( window.scrollY ),
			Math.round( box.left ),
			Math.round( box.top ),
			Math.round( box.width ),
			Math.round( box.height ),
			style.display,
			style.visibility,
			style.opacity,
			style.pointerEvents,
			node.checkVisibility ? node.checkVisibility( { opacityProperty: true, visibilityProperty: true } ) : '',
			top === node || ( top && node.contains( top ) ) ? 'self' : top ? token( top ) : '',
		].join( '|' );
	}

	/**
	 * Compares the fingerprint, once the frame is drawn.
	 */
	function check() {
		frame = 0;
		timer = 0;

		const started = performance.now();
		const now = print( element );

		cost.checks++;
		cost.ms += performance.now() - started;

		if ( now !== was ) {
			stop();
			changed( 'gone' === now ? 'removed' : now.split( '|' )[ 0 ] !== was.split( '|' )[ 0 ] ? 'moved' : 'changed' );
		}
	}

	/**
	 * Schedules a check, at most one a frame, for just after that frame is
	 * drawn: the page's own layout is done by then, so reading the box costs a
	 * read, not a layout the frame was about to do anyway.
	 */
	function soon() {
		if ( ! frame && ! timer ) {
			frame = window.requestAnimationFrame( () => {
				frame = 0;
				timer = window.setTimeout( check, 0 );
			} );
		}
	}

	/**
	 * Stops watching.
	 */
	function stop() {
		if ( scope ) {
			scope.dispose();
			scope = null;
		}
	}

	/**
	 * Starts watching an element against a fingerprint.
	 *
	 * @param {Element} node        The element.
	 * @param {string}  fingerprint Its fingerprint when it was measured.
	 */
	function start( node, fingerprint ) {
		stop();

		if ( 'gone' === fingerprint ) {
			return;
		}

		element = node;
		was = fingerprint;
		scope = engine.lifecycle();

		const observer = new window.MutationObserver( ( records ) => {
			const started = performance.now();

			// Our own host coming and going, or changing, is not the page changing.
			const page = ( record ) => ! exclusion.isScannerNode( record.target ) && ( 'childList' !== record.type || [ ...record.addedNodes, ...record.removedNodes ].some( ( node ) => ! exclusion.isScannerNode( node ) ) );

			if ( records.some( page ) ) {
				soon();
			}

			cost.ms += performance.now() - started;
		} );

		observer.observe( document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true } );
		scope.own( () => {
			observer.disconnect();
			// Our own ids only, each with its own cancel: never one of the page's.
			window.cancelAnimationFrame( frame );
			window.clearTimeout( timer );
			frame = 0;
			timer = 0;
		} );

		for ( const type of ENDS ) {
			scope.on( window, type, soon, true );
		}

		// Whatever happened while nothing was watching.
		soon();
	}

	return {
		print,
		start,
		stop,
		cost,

		/** Whether it is watching. */
		get active() {
			return !! scope;
		},
	};
}
