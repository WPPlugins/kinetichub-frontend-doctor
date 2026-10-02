/**
 * Element identity.
 *
 * During a scan the live DOM node is the authority: it is what gets
 * highlighted, measured and re-measured, and it never goes through a selector
 * to be found again. Selectors exist here for one purpose - so that a person
 * reading a finding can tell which element on their page it means, and paste
 * something into their editor's search box.
 *
 * That makes selector generation an escaping problem before it is anything
 * else. WordPress ids and classes come from post titles, from block attributes
 * and from page builders, and they routinely contain characters that are not
 * valid in a selector. CSS.escape() is not optional, and a generated selector
 * is verified against the document before it is offered, because a selector
 * that silently matches the wrong element is worse than no selector at all.
 *
 * An identity is a name and nothing else. It used to carry a short excerpt of
 * the element's text as well, which nothing read, which cost a walk of every
 * text node under a large container, and which travelled into Sticky Doctor's
 * export with the page's own words in it (INT-A-02).
 */

/** How many ancestors a structural path will climb before giving up. */
const MAX_PATH_DEPTH = 6;

/**
 * Creates the identity service.
 *
 * @param {Object} exclusion   Exclusion service.
 * @param {Object} instruments Development instruments.
 * @return {Object} The service.
 */
export function createIdentity( exclusion, instruments ) {
	const cache = new WeakMap();

	/**
	 * Escapes an identifier for use in a selector.
	 *
	 * @param {string} value The raw identifier.
	 * @return {string} The escaped identifier.
	 */
	function escape( value ) {
		if ( window.CSS && window.CSS.escape ) {
			return window.CSS.escape( value );
		}

		// No unescaped fallback: a selector we cannot escape is one we do not
		// offer. Every browser this plugin supports has CSS.escape.
		return null;
	}

	/**
	 * The element's class list, minus the empty and the unusable.
	 *
	 * @param {Element} element The element.
	 * @return {Array<string>} Class names.
	 */
	function classes( element ) {
		const list = element.getAttribute( 'class' );

		if ( ! list ) {
			return [];
		}

		return list.split( /\s+/ ).filter( Boolean );
	}

	/**
	 * Whether a selector matches this element and nothing else.
	 *
	 * @param {string}  selector The candidate.
	 * @param {Element} element  The element it should match.
	 * @return {boolean} Whether it is unique and correct.
	 */
	function unique( selector, element ) {
		try {
			instruments.count( 'selectorProbes' );

			const found = document.querySelectorAll( selector );

			return 1 === found.length && found[ 0 ] === element;
		} catch {
			return false;
		}
	}

	/**
	 * This element's position among its same-tag siblings.
	 *
	 * @param {Element} element The element.
	 * @return {number} A 1-based index.
	 */
	function nthOfType( element ) {
		let index = 1;
		let sibling = element.previousElementSibling;

		while ( sibling ) {
			if ( sibling.tagName === element.tagName ) {
				index++;
			}

			sibling = sibling.previousElementSibling;
		}

		return index;
	}

	/**
	 * A structural path, used when nothing about the element is distinctive.
	 *
	 * @param {Element} element The element.
	 * @return {string|null} A selector, or null when one cannot be built.
	 */
	function path( element ) {
		const parts = [];
		let node = element;
		let depth = 0;

		while ( node && node.nodeType === 1 && depth < MAX_PATH_DEPTH ) {
			const tag = node.tagName.toLowerCase();

			if ( 'html' === tag || 'body' === tag ) {
				parts.unshift( tag );
				break;
			}

			parts.unshift( tag + ':nth-of-type(' + nthOfType( node ) + ')' );

			node = node.parentElement;
			depth++;
		}

		return parts.length ? parts.join( ' > ' ) : null;
	}

	/**
	 * The best selector available for an element.
	 *
	 * @param {Element} element The element.
	 * @return {string|null} A selector, or null.
	 */
	function selectorFor( element ) {
		const tag = element.tagName.toLowerCase();
		const id = element.getAttribute( 'id' );

		if ( id ) {
			const escaped = escape( id );

			if ( escaped && unique( '#' + escaped, element ) ) {
				return '#' + escaped;
			}
		}

		const names = classes( element );
		const escapedNames = names.map( escape ).filter( Boolean );

		for ( let take = 1; take <= Math.min( 3, escapedNames.length ); take++ ) {
			const candidate = tag + '.' + escapedNames.slice( 0, take ).join( '.' );

			if ( unique( candidate, element ) ) {
				return candidate;
			}
		}

		const structural = path( element );

		if ( structural && unique( structural, element ) ) {
			return structural;
		}

		return structural;
	}

	return {
		/**
		 * A readable identity for one element.
		 *
		 * @param {Element} element The element.
		 * @return {Object} Identity.
		 */
		of( element ) {
			const cached = cache.get( element );

			if ( cached ) {
				return cached;
			}

			instruments.count( 'identities' );

			const tag = element.tagName.toLowerCase();
			const id = element.getAttribute( 'id' ) || null;
			const names = classes( element );

			const label =
				tag +
				( id ? '#' + id : '' ) +
				( names.length ? '.' + names.slice( 0, 2 ).join( '.' ) : '' );

			const identity = {
				tag,
				id,
				classes: names,
				label,
				selector: exclusion.isScannerNode( element ) ? null : selectorFor( element ),
				/** Whether the selector is known to match this element alone. */
				selectorIsUnique: false,
			};

			if ( identity.selector ) {
				identity.selectorIsUnique = unique( identity.selector, element );
			}

			cache.set( element, identity );

			return identity;
		},
	};
}
