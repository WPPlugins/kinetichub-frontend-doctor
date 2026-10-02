/**
 * The cleanup registry.
 *
 * Every listener, observer and DOM node the runtime creates is created through
 * here, which makes "does the scanner clean up after itself" a question with a
 * countable answer rather than an article of faith. The browser
 * exposes no way to ask how many listeners a page has, so the runtime keeps its
 * own books - about its own work only, which is the part it is responsible for.
 *
 * A disposed lifecycle is dead. Registering against one after disposal is a
 * mistake worth noticing rather than tolerating, so it throws in development
 * and is ignored in production.
 */

import { assert } from './assert.js';

/**
 * Creates a lifecycle scope.
 *
 * @return {Object} The scope.
 */
export function createLifecycle() {
	/** @type {Array<{kind: string, dispose: Function}>} */
	let entries = [];
	let disposed = false;

	/**
	 * Registers a disposer.
	 *
	 * @param {string}   kind    What sort of thing this is, for the counters.
	 * @param {Function} dispose Undoes it.
	 * @return {Function} The same disposer, for convenience.
	 */
	function add( kind, dispose ) {
		assert( ! disposed, 'lifecycle: registered after dispose' );

		if ( disposed ) {
			dispose();
			return dispose;
		}

		entries.push( { kind, dispose } );

		return dispose;
	}

	return {
		/**
		 * Adds an event listener that will be removed on dispose.
		 *
		 * @param {EventTarget} target  Where to listen.
		 * @param {string}      type    Event name.
		 * @param {Function}    handler The handler.
		 * @param {Object}      options Listener options.
		 * @return {Function} Removes this one listener early.
		 */
		on( target, type, handler, options ) {
			target.addEventListener( type, handler, options );

			const dispose = () => target.removeEventListener( type, handler, options );

			return add( 'listener', dispose );
		},

		/**
		 * Adopts an observer, disconnecting it on dispose.
		 *
		 * @param {Object} observer Anything with disconnect().
		 * @return {Object} The observer.
		 */
		observe( observer ) {
			add( 'observer', () => observer.disconnect() );

			return observer;
		},

		/**
		 * Adopts a DOM node, removing it on dispose.
		 *
		 * @param {Node} node The node.
		 * @return {Node} The node.
		 */
		node( node ) {
			add( 'node', () => {
				if ( node.parentNode ) {
					node.parentNode.removeChild( node );
				}
			} );

			return node;
		},

		/**
		 * Adopts an arbitrary teardown.
		 *
		 * @param {Function} dispose Teardown.
		 * @return {Function} The teardown.
		 */
		own( dispose ) {
			return add( 'own', dispose );
		},

		/**
		 * What is currently registered, by kind.
		 *
		 * @return {Object} Counts, plus the total.
		 */
		stats() {
			const counts = { listener: 0, observer: 0, node: 0, own: 0 };

			for ( const entry of entries ) {
				counts[ entry.kind ] = ( counts[ entry.kind ] || 0 ) + 1;
			}

			return { ...counts, total: entries.length, disposed };
		},

		/**
		 * Undoes everything, in reverse order of registration.
		 *
		 * A disposer that throws must not strand the ones after it: this is the
		 * last code that will ever run for a session, and a half-finished
		 * cleanup is exactly the leak the registry exists to prevent.
		 *
		 * @return {Array<Error>} Whatever went wrong, for the caller to report.
		 */
		dispose() {
			const failures = [];

			for ( let i = entries.length - 1; i >= 0; i-- ) {
				try {
					entries[ i ].dispose();
				} catch ( error ) {
					failures.push( error );
				}
			}

			entries = [];
			disposed = true;

			return failures;
		},
	};
}
