/**
 * The one host, and the boundary everything else lives behind.
 *
 * Mode is `open`, and the reasoning is recorded in docs/decisions.md because it
 * was an open question at the start of Foundation. The short version: every
 * isolation property this plugin needs - style containment, the document sweep
 * not seeing our nodes, hit testing not returning them - comes from the
 * boundary existing, not from the mode. Closed additionally hides the tree from
 * our own tests, from the browser devtools inspector an administrator would use
 * while reading a finding, and from any future accessibility audit run against
 * the page. It would cost real capability to buy isolation we already have.
 *
 * The host's inline styles are set before it is inserted and are not left to
 * the stylesheet, because the one frame between insertion and the stylesheet
 * applying is a frame in which an unstyled host could change the page's layout
 * - which is the single thing this interface is not allowed to do.
 */

import { HOST_ATTRIBUTE, HOST_TAG } from '../services/exclusion.js';

/**
 * The host's own geometry.
 *
 * Zero by zero, fixed at the origin, painting nothing and catching nothing.
 * Descendants position themselves against the viewport, which they can do
 * precisely because this element establishes no containing block: no transform,
 * no filter, no containment.
 */
const HOST_STYLE = [
	'position:fixed',
	'top:0',
	'left:0',
	'width:0',
	'height:0',
	'margin:0',
	'padding:0',
	'border:0',
	'pointer-events:none',
	'z-index:2147483000',
].join( ';' );

/**
 * Mounts the shadow host.
 *
 * @param {Object} lifecycle Cleanup registry.
 * @param {string} css       The stylesheet text.
 * @return {Object} The host.
 */
export function createShadowHost( lifecycle, css ) {
	const element = document.createElement( HOST_TAG );

	element.setAttribute( HOST_ATTRIBUTE, '1' );
	element.setAttribute( 'style', HOST_STYLE );
	// The host is presentational scaffolding; everything meaningful inside it
	// carries its own role.
	element.setAttribute( 'role', 'presentation' );

	const root = element.attachShadow( { mode: 'open' } );
	const style = document.createElement( 'style' );

	style.textContent = css;
	root.appendChild( style );

	document.body.appendChild( element );
	lifecycle.node( element );

	return {
		element,
		root,
		mode: 'open',

		/**
		 * Adds a layer to the shadow tree.
		 *
		 * @param {Element} node The layer.
		 * @return {Element} The same node.
		 */
		append( node ) {
			root.appendChild( node );

			return node;
		},
	};
}
