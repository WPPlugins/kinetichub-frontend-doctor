/**
 * Open shadow roots, frames and closed components.
 *
 * The page's hit test stops at a shadow host: `document.elementsFromPoint`
 * returns the host, never what is drawn inside it. An *open* shadow root can
 * be asked the same question, so the stack is composed by asking each open
 * root in turn and putting what it returns above its host. A *closed* root
 * cannot be asked, and a frame is another document: both are named as what
 * they are, and nothing claims to have looked inside them.
 *
 * Read-only: elementsFromPoint and querySelectorAll, nothing else.
 */

/** Elements whose content is another document. */
const FRAMES = /^(iframe|frame|object|embed)$/;

/**
 * The elements drawn at a point inside one open shadow root, innermost roots
 * first, top first.
 *
 * @param {ShadowRoot} root Open shadow root.
 * @param {number}     x    Viewport x.
 * @param {number}     y    Viewport y.
 * @param {number}     [depth] Nesting depth, bounded.
 * @return {Array<Element>} Elements inside it.
 */
function within( root, x, y, depth = 0 ) {
	const out = [];

	for ( const node of root.elementsFromPoint ? root.elementsFromPoint( x, y ) : [] ) {
		if ( node.getRootNode() === root ) {
			if ( node.shadowRoot && depth < 8 ) {
				out.push( ...within( node.shadowRoot, x, y, depth + 1 ) );
			}

			out.push( node );
		}
	}

	return out;
}

/**
 * The page's stack at a point with every open shadow root opened: what each
 * root draws goes directly above its host.
 *
 * @param {Array<Element>} stack The document's stack, top first.
 * @param {number}         x     Viewport x.
 * @param {number}         y     Viewport y.
 * @return {Array<Element>} The composed stack.
 */
export function composed( stack, x, y ) {
	const out = [];

	for ( const node of stack ) {
		if ( node.shadowRoot ) {
			out.push( ...within( node.shadowRoot, x, y ) );
		}

		out.push( node );
	}

	return out;
}

/**
 * Whether the element's own content is out of reach, and how.
 *
 * @param {Element} element The element.
 * @return {string|null} 'frame', 'closed' (a custom element with no open
 *                        shadow root), or null.
 */
export function unreachable( element ) {
	const tag = element.tagName.toLowerCase();

	if ( FRAMES.test( tag ) ) {
		return 'frame';
	}

	return tag.indexOf( '-' ) > 0 && ! element.shadowRoot ? 'closed' : null;
}

/**
 * A selector for an element inside a shadow root, unique inside that root,
 * prefixed with its host's: `host ▸ #shadow-root ▸ inner`. It is not one CSS
 * selector, and is written so that nobody mistakes it for one.
 *
 * @param {Element}  element Element.
 * @param {Function} label   Labels a light-DOM element (the host).
 * @return {string|null} The selector, or null outside any shadow root.
 */
export function insideLabel( element, label ) {
	const root = element.getRootNode();

	if ( ! root.host ) {
		return null;
	}

	const one = ( selector ) => {
		try {
			return 1 === root.querySelectorAll( selector ).length;
		} catch {
			return false;
		}
	};
	const escape = ( value ) => window.CSS.escape( value );
	const tag = element.tagName.toLowerCase();
	const id = element.getAttribute( 'id' );
	const first = ( element.getAttribute( 'class' ) || '' ).split( /\s+/ ).filter( Boolean )[ 0 ];
	let inner = [ id && '#' + escape( id ), first && tag + '.' + escape( first ), tag ].find( ( selector ) => selector && one( selector ) );

	if ( ! inner ) {
		const parts = [];

		for ( let node = element; node; node = node.parentElement ) {
			let index = 1;

			for ( let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling ) {
				index += sibling.tagName === node.tagName ? 1 : 0;
			}

			parts.unshift( node.tagName.toLowerCase() + ':nth-of-type(' + index + ')' );
		}

		inner = parts.join( ' > ' );
	}

	return ( root.host.getRootNode().host ? insideLabel( root.host, label ) : label( root.host ) ) + ' ▸ #shadow-root ▸ ' + inner;
}
