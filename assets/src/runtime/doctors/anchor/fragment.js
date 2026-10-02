/**
 * Anchor Doctor: what a fragment points at, the way the browser decides it.
 *
 * Not `querySelector( '#' + fragment )`. CSS selector syntax is not URL
 * fragment resolution: `#1section`, `#a.b:c` and `#100%25` are all fragments
 * the browser follows and all selectors that throw or match the wrong thing.
 * What Chrome does was measured in AN-RESOLVE-TT, and it is the HTML
 * standard's "select the indicated part", step for step:
 *
 *   1. the fragment as written, against ids - the first element in tree order
 *      with that id, whether or not it is rendered
 *   2. the fragment as written, against the name of an `a` element - and only
 *      an `a`; an id anywhere in the tree wins over a name before it
 *   3. both again with the fragment percent-decoded as UTF-8, invalid bytes
 *      becoming U+FFFD - no Unicode normalisation, so a decomposed é does not
 *      find a composed one
 *   4. `top`, in any ASCII case, is the top of the document; so is an empty
 *      fragment (`href="#"`)
 *
 * Only the document tree is searched: an id inside a shadow root, open or
 * closed, a template or a frame is never a fragment destination, and a shadow
 * host is one like any other element.
 *
 * A fragment directive - `#:~:text=...` - is not part of the fragment. A text
 * fragment has no element destination by design and is never followed here.
 *
 * Whether a link is a same-document link is decided by the URL parser against
 * the document's own URL, fragment removed: scheme, host, port, path and query
 * all have to match. A link to another page with `#section` in it, a link
 * whose query differs, and an `href="#x"` that a `<base>` element points at
 * another page are navigations to another document and not Anchor Doctor's.
 */

/** Where a fragment directive begins. */
const DIRECTIVE = ':~:';

/**
 * Percent-decodes a fragment and decodes the bytes as UTF-8 without BOM, as
 * the standard does before its second lookup. Never throws: an escape that is
 * not one stays as written, and bytes that are not UTF-8 become U+FFFD - which
 * is where decodeURIComponent() gives up instead.
 *
 * @param {string} fragment Fragment, as serialised in a URL.
 * @return {string} Decoded.
 */
export function decode( fragment ) {
	const bytes = [];
	const encoder = new TextEncoder();

	for ( let i = 0; i < fragment.length; i++ ) {
		const hex = fragment.slice( i + 1, i + 3 );

		if ( '%' === fragment[ i ] && /^[\da-f]{2}$/i.test( hex ) ) {
			bytes.push( parseInt( hex, 16 ) );
			i += 2;
		} else {
			bytes.push( ...encoder.encode( fragment[ i ] ) );
		}
	}

	return new TextDecoder( 'utf-8', { ignoreBOM: true } ).decode( new Uint8Array( bytes ) );
}

/**
 * The first element with this id, or failing that the first `a` with this
 * name, in the document tree.
 *
 * @param {string} value Candidate fragment.
 * @return {Object|null} { element, via }.
 */
function potential( value ) {
	const byId = document.getElementById( value );

	if ( byId ) {
		return { element: byId, via: 'id' };
	}

	for ( const named of document.getElementsByName( value ) ) {
		if ( 'A' === named.tagName ) {
			return { element: named, via: 'name' };
		}
	}

	return null;
}

/**
 * The part of the document a fragment indicates.
 *
 * @param {string} fragment Fragment, as serialised in a URL, without `#`.
 * @return {Object|null} { element, via, decoded } for an element, { top: true }
 *                       for the top of the document, or null for nothing.
 */
export function resolve( fragment ) {
	if ( '' === fragment ) {
		return { top: true };
	}

	const raw = potential( fragment );

	if ( raw ) {
		return raw;
	}

	const decoded = decode( fragment );
	const found = decoded === fragment ? null : potential( decoded );

	if ( found ) {
		return { ...found, decoded: true };
	}

	return 'top' === decoded.toLowerCase() ? { top: true } : null;
}

/**
 * The fragment of a URL's hash, and whether a fragment directive followed it.
 *
 * @param {string} hash `#...`, or empty.
 * @return {Object} { fragment, directive }.
 */
export function fragmentOf( hash ) {
	const value = hash.slice( 1 );
	const at = value.indexOf( DIRECTIVE );

	return at === -1 ? { fragment: value, directive: false } : { fragment: value.slice( 0, at ), directive: true };
}

/**
 * This document's URL with no fragment, as the parser serialises it.
 *
 * @return {string} URL.
 */
export function documentBase() {
	const url = new URL( document.URL );

	url.hash = '';

	return url.href;
}

/**
 * The hash a link navigates to within this document, or null when following
 * it would load another document or has no fragment at all.
 *
 * @param {string} href The link's resolved href.
 * @param {string} base documentBase().
 * @return {string|null} `#...`, or '' for an empty fragment, or null.
 */
export function sameDocumentHash( href, base ) {
	let url;

	try {
		url = new URL( href );
	} catch {
		return null;
	}

	const hash = url.hash;

	// `hash` is empty both for no fragment and for an empty one; only the
	// second is a fragment navigation - to the top of the document.
	if ( ! hash && '#' !== url.href.slice( -1 ) ) {
		return null;
	}

	url.hash = '';

	return url.href === base ? hash : null;
}
