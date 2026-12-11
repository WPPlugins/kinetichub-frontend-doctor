/**
 * Stylesheet text is untrusted.
 *
 * Selectors, values, ids, layer and animation names come from whatever CSS the
 * page loads: a plugin, a theme, another site, a script. They are shown with
 * textContent only (never as markup) and they are copied into reports, so
 * everything taken from a stylesheet passes through here first:
 *
 * - control and bidirectional-override characters are removed, so a value
 *   cannot reorder or hide the text around it;
 * - addresses, quoted strings and token-like runs are reduced to their shape:
 *   `url(…)`, `"…"`, `…`. Stylesheets carry signed image addresses, data URIs
 *   and content strings;
 * - attribute values in selectors are redacted, `[href*="…"]`: a selector can
 *   quote a URL, an email address or a user's name;
 * - long text is shortened and says so. A shortened declaration is never
 *   written as `selector { … }`, so it cannot be pasted back as if it were
 *   the rule.
 */

/** Control, zero-width and bidirectional formatting characters. */
// eslint-disable-next-line no-control-regex -- removing control characters is the point.
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

/** A run that looks like a key, a hash or a token rather than a word. */
const TOKEN = /[A-Za-z0-9+/_=]{24,}/g;

/**
 * Plain, single-line text of at most `max` characters.
 *
 * @param {*}      text Text.
 * @param {number} max  Longest length kept.
 * @return {string} Text; shortened text ends with "…".
 */
export function clean( text, max ) {
	const flat = String( null === text || undefined === text ? '' : text )
		.replace( HIDDEN, ' ' )
		.replace( /\s+/g, ' ' )
		.trim();

	return flat.length > max ? flat.slice( 0, max - 1 ) + '…' : flat;
}

/**
 * Reduces addresses, strings and token-like runs to their shape.
 *
 * @param {string} text Text.
 * @return {string} Text.
 */
const shapes = ( text ) =>
	text
		.replace( /url\((?:[^()]|\([^)]*\))*\)/gi, 'url(…)' )
		.replace( /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '"…"' )
		.replace( TOKEN, ( run ) => ( /\d/.test( run ) && /[a-z]/i.test( run ) ? '…' : run ) );

/**
 * A CSS value from a stylesheet or from the browser, safe to show and copy.
 *
 * @param {string} value Value.
 * @param {number} [max] Longest length kept.
 * @return {string} Value.
 */
export const safeValue = ( value, max = 160 ) => clean( shapes( clean( value, 4000 ) ), max );

/**
 * A selector from a stylesheet, safe to show and copy: attribute values
 * redacted, nothing else changed, so the selector still says what it matches.
 *
 * @param {string} selector Selector.
 * @param {number} [max]    Longest length kept.
 * @return {string} Selector.
 */
export const safeSelector = ( selector, max = 600 ) =>
	clean(
		shapes(
			clean( selector, 8000 ).replace( /\[\s*([^\]=~|^$*\s]+)\s*([~|^$*]?=)\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^\]\s]+)(\s+[is])?\s*\]/gi, ( all, name, op, flag ) => '[' + name + op + '"…"' + ( flag || '' ) + ']' )
		),
		max
	);

/**
 * An identifier from the page (a style id, a handle, a layer or animation
 * name): name characters only.
 *
 * @param {string} name Name.
 * @return {string} Name.
 */
export const safeName = ( name ) => clean( String( name || '' ).replace( /[^\w.-]/g, '' ), 64 );
