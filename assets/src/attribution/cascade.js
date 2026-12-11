/**
 * The cascade model: selectors, specificity and ranking.
 *
 * Promoted from the M4c feasibility prototype (docs/attribution-1.1.0.md §3).
 * Its specificity agreed with the browser on 1,406 of 1,406 ordered selector
 * pairs in Chromium, Firefox and WebKit; tests/suites/attribution.js keeps that
 * oracle as a permanent fixture.
 *
 * Pure functions over strings and plain objects: nothing here reads or writes
 * the page.
 */

/** Characters an identifier may contain (CSS Syntax: name code points). */
const NAME = /[\w\-\u00a0-\uffff]/;

/**
 * Skips a quoted string.
 *
 * @param {string} text Text.
 * @param {number} i    Index of the opening quote.
 * @return {number} Index of the closing quote.
 */
function skipString( text, i ) {
	const quote = text[ i ];

	for ( i++; i < text.length && text[ i ] !== quote; i++ ) {
		if ( '\\' === text[ i ] ) {
			i++;
		}
	}

	return i;
}

/**
 * Splits a selector list at its top-level commas.
 *
 * @param {string} text Selector list.
 * @return {Array<string>} Complex selectors.
 */
export function splitList( text ) {
	if ( ! /[(["'\\]/.test( text ) ) {
		return text.split( ',' ).map( ( part ) => part.trim() ).filter( Boolean );
	}

	const out = [];
	let depth = 0;
	let start = 0;

	for ( let i = 0; i < text.length; i++ ) {
		const ch = text[ i ];

		if ( '\\' === ch ) {
			i++;
		} else if ( '"' === ch || "'" === ch ) {
			i = skipString( text, i );
		} else if ( '(' === ch || '[' === ch ) {
			depth++;
		} else if ( ')' === ch || ']' === ch ) {
			depth--;
		} else if ( ',' === ch && ! depth ) {
			out.push( text.slice( start, i ).trim() );
			start = i + 1;
		}
	}

	out.push( text.slice( start ).trim() );

	return out.filter( Boolean );
}

/**
 * Compares two specificities.
 *
 * @param {Array<number>} p [a, b, c].
 * @param {Array<number>} q [a, b, c].
 * @return {number} Positive when p is higher.
 */
export const compare = ( p, q ) => p[ 0 ] - q[ 0 ] || p[ 1 ] - q[ 1 ] || p[ 2 ] - q[ 2 ];

const add = ( s, t ) => {
	s[ 0 ] += t[ 0 ];
	s[ 1 ] += t[ 1 ];
	s[ 2 ] += t[ 2 ];
};

const highest = ( list ) => splitList( list || '' ).map( specificity ).reduce( ( m, x ) => ( compare( x, m ) > 0 ? x : m ), [ 0, 0, 0 ] );

/**
 * Specificity of one complex selector (Selectors Level 4): :is(), :not() and
 * :has() take their most specific argument, :where() counts nothing,
 * :nth-child(An+B of S) adds S.
 *
 * @param {string} sel Complex selector.
 * @return {Array<number>} [ids, classes, types].
 */
export function specificity( sel ) {
	const s = [ 0, 0, 0 ];
	const n = sel.length;
	let i = 0;
	const ident = () => {
		const start = i;

		while ( i < n ) {
			if ( '\\' === sel[ i ] ) {
				i += 2;
			} else if ( NAME.test( sel[ i ] ) ) {
				i++;
			} else {
				break;
			}
		}

		return sel.slice( start, i ).toLowerCase();
	};
	const group = () => {
		let depth = 0;
		const start = i + 1;

		for ( ; i < n; i++ ) {
			const ch = sel[ i ];

			if ( '\\' === ch ) {
				i++;
			} else if ( '"' === ch || "'" === ch ) {
				i = skipString( sel, i );
			} else if ( '(' === ch ) {
				depth++;
			} else if ( ')' === ch && ! --depth ) {
				i++;

				return sel.slice( start, i - 1 );
			}
		}

		return sel.slice( start );
	};

	while ( i < n ) {
		const ch = sel[ i ];

		if ( '#' === ch ) {
			i++;
			ident();
			s[ 0 ]++;
		} else if ( '.' === ch ) {
			i++;
			ident();
			s[ 1 ]++;
		} else if ( '[' === ch ) {
			for ( ; i < n && ']' !== sel[ i ]; i++ ) {
				if ( '"' === sel[ i ] || "'" === sel[ i ] ) {
					i = skipString( sel, i );
				} else if ( '\\' === sel[ i ] ) {
					i++;
				}
			}

			i++;
			s[ 1 ]++;
		} else if ( ':' === ch && ':' === sel[ i + 1 ] ) {
			i += 2;
			ident();

			if ( '(' === sel[ i ] ) {
				group();
			}

			s[ 2 ]++;
		} else if ( ':' === ch ) {
			i++;

			const name = ident();
			const arg = '(' === sel[ i ] ? group() : null;

			if ( /^(before|after|first-line|first-letter)$/.test( name ) ) {
				s[ 2 ]++;
			} else if ( /^(is|not|has|matches|-webkit-any|-moz-any)$/.test( name ) ) {
				add( s, highest( arg ) );
			} else if ( /^nth-(last-)?child$/.test( name ) ) {
				const of = /\sof\s([\s\S]*)$/i.exec( arg || '' );

				s[ 1 ]++;

				if ( of ) {
					add( s, highest( of[ 1 ] ) );
				}
			} else if ( 'where' !== name ) {
				s[ 1 ]++;

				if ( /^host(-context)?$/.test( name ) && arg ) {
					add( s, highest( arg ) );
				}
			}
		} else if ( /[a-zA-Z_\\\u00a0-\uffff-]/.test( ch ) ) {
			ident();

			// A namespace prefix: the type follows.
			if ( '|' === sel[ i ] && '=' !== sel[ i + 1 ] ) {
				continue;
			}

			s[ 2 ]++;
		} else {
			// Combinators, whitespace, '*', '|', '&'.
			i++;
		}
	}

	return s;
}

/**
 * Decodes CSS escapes in an identifier.
 *
 * @param {string} text Escaped identifier.
 * @return {string} Identifier.
 */
const unescape = ( text ) => text.replace( /\\([0-9a-fA-F]{1,6})\s?/g, ( all, hex ) => String.fromCodePoint( parseInt( hex, 16 ) ) ).replace( /\\(.)/g, '$1' );

/**
 * The index key of a complex selector: one id, class or type of its rightmost
 * compound, '*' when it has none, and null when it targets a pseudo-element
 * (never the element itself).
 *
 * @param {string} sel Complex selector.
 * @return {string|null} Key.
 */
export function keyOf( sel ) {
	let m;

	if ( ! /[(["'\\:]/.test( sel ) ) {
		const last = sel.slice( Math.max( sel.lastIndexOf( ' ' ), sel.lastIndexOf( '>' ), sel.lastIndexOf( '+' ), sel.lastIndexOf( '~' ) ) + 1 );

		if ( ( m = /#([\w-]+)/.exec( last ) ) ) {
			return 'id:' + m[ 1 ];
		}

		if ( ( m = /\.([\w-]+)/.exec( last ) ) ) {
			return 'class:' + m[ 1 ];
		}

		m = /^([a-zA-Z][\w-]*)/.exec( last );

		return m ? 'tag:' + m[ 1 ].toLowerCase() : '*';
	}

	let depth = 0;
	let start = 0;

	for ( let i = 0; i < sel.length; i++ ) {
		const ch = sel[ i ];

		if ( '\\' === ch ) {
			// A hex escape ends with one optional space, which is not a combinator.
			i += ( /^[0-9a-fA-F]{1,6}\s?/.exec( sel.slice( i + 1, i + 8 ) ) || [ ' ' ] )[ 0 ].length;
		} else if ( '"' === ch || "'" === ch ) {
			i = skipString( sel, i );
		} else if ( '(' === ch || '[' === ch ) {
			depth++;
		} else if ( ')' === ch || ']' === ch ) {
			depth--;
		} else if ( ! depth && /[\s>+~]/.test( ch ) ) {
			start = i + 1;
		}
	}

	const last = sel.slice( start );

	if ( /::|:(before|after|first-line|first-letter)\b/i.test( last.replace( /\([^)]*\)/g, '' ) ) ) {
		return null;
	}

	const top = last.replace( /\((?:[^()]|\([^()]*\))*\)/g, '' ).replace( /\[[^\]]*\]/g, '' );

	if ( ( m = /#((?:\\[0-9a-fA-F]{1,6}\s?|\\.|[\w\-\u00a0-\uffff])+)/.exec( top ) ) ) {
		return 'id:' + unescape( m[ 1 ] );
	}

	if ( ( m = /\.((?:\\[0-9a-fA-F]{1,6}\s?|\\.|[\w\-\u00a0-\uffff])+)/.exec( top ) ) ) {
		return 'class:' + unescape( m[ 1 ] );
	}

	m = /^([a-zA-Z][\w-]*)/.exec( top );

	return m ? 'tag:' + m[ 1 ].toLowerCase() : '*';
}

/**
 * A nested rule's selector, made absolute (CSS Nesting).
 *
 * @param {string} parent The parent's absolute selector.
 * @param {string} child  The nested selector.
 * @return {string} Absolute selector list.
 */
export const nest = ( parent, child ) =>
	splitList( child )
		.map( ( part ) => ( part.includes( '&' ) ? part.replace( /&/g, ':is(' + parent + ')' ) : ':is(' + parent + ') ' + part ) )
		.join( ', ' );

/**
 * Compares the cascade layers of two declarations. Later layers win for
 * normal declarations, earlier ones for !important; unlayered rules count as
 * the last layer.
 *
 * @param {Object} a Candidate.
 * @param {Object} b Candidate.
 * @return {number} Positive when a's layer wins.
 */
function layerCompare( a, b ) {
	const p = ( a.layer ? a.layer.path : [] ).concat( Infinity );
	const q = ( b.layer ? b.layer.path : [] ).concat( Infinity );

	for ( let k = 0; k < Math.max( p.length, q.length ); k++ ) {
		const x = undefined === p[ k ] ? -Infinity : p[ k ];
		const y = undefined === q[ k ] ? -Infinity : q[ k ];

		if ( x !== y ) {
			return ( x > y ? 1 : -1 ) * ( a.important ? -1 : 1 );
		}
	}

	return 0;
}

/**
 * Whether one author declaration beats another.
 *
 * @param {Object} a Candidate.
 * @param {Object} b Candidate.
 * @return {number} Positive when a wins.
 */
export function beats( a, b ) {
	if ( a.important !== b.important ) {
		return a.important ? 1 : -1;
	}

	if ( a.inline !== b.inline ) {
		return a.inline ? 1 : -1;
	}

	return layerCompare( a, b ) || compare( a.spec, b.spec ) || a.order - b.order;
}

/**
 * Why `a` beats `b`: the first cascade criterion that differs.
 *
 * @param {Object} a Winner.
 * @param {Object} b Loser.
 * @return {Array} [key, ...args] for the strings.
 */
export function reason( a, b ) {
	if ( a.important !== b.important ) {
		return [ 'important' ];
	}

	if ( a.inline !== b.inline ) {
		return [ 'inline' ];
	}

	if ( layerCompare( a, b ) ) {
		return [ 'layer' ];
	}

	if ( compare( a.spec, b.spec ) ) {
		return [ 'spec', a.spec.join( ',' ), b.spec.join( ',' ) ];
	}

	return [ 'order' ];
}
