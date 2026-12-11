/**
 * Where one property of one element is set.
 *
 * Four answers, kept apart (docs/attribution-1.1.0.md §2):
 *
 *   1. the observed value: the browser's, from getComputedStyle. For sizes,
 *      insets, margins and paddings of a rendered box that is the *used*
 *      value after layout, and it is labelled so;
 *   2. the declaration: the one the cascade model ranks first among the CSS
 *      the page lets it read, with a confidence;
 *   3. the owner: who ships the stylesheet it is in, with the basis (owner.js);
 *   4. the contribution to a diagnosis: decided by the caller, never here.
 *
 * **Confidence.**
 *   confirmed    every active stylesheet was read, nothing it depends on was
 *                left unevaluated, and the declaration's value agrees with the
 *                browser's. Agreement is a consistency check on the model, not
 *                proof on its own: two declarations can carry the same value.
 *   likely       the values cannot be compared (relative units, calc(),
 *                keywords); the used size after layout differs from the
 *                declared one (D3); or some stylesheet could not be read.
 *                Then the declaration is the strongest *readable* candidate,
 *                never an established winner: an unreadable rule with the same
 *                value can override it, and nothing on the page can tell (the
 *                negative control, N1). Font-service stylesheets count as
 *                unreadable too (D2).
 *   unknown      the browser's value differs from the strongest readable
 *                declaration, or nothing readable sets it while some CSS could
 *                not be read or evaluated (@container, @scope), or the
 *                writing mode is vertical.
 *   unavailable  the element is in a shadow root or another document.
 *
 * **Read-only.** It reads getComputedStyle, the rules' declarations,
 * getAnimations() and the element's attributes. The value check parses a
 * value through a declaration block that belongs to no element in the page
 * (`probe`), and colours through a canvas context that is never attached.
 */

import { beats, compare, reason, specificity } from './cascade.js';
import { yieldTask, SLICE } from './collect.js';

/** Properties that inherit by default, among those the product asks about. */
const INHERITED = /^(color|visibility|pointer-events|cursor|font(-.+)?|line-height|letter-spacing|word-spacing|text-(align|transform|indent|shadow)|white-space|direction|writing-mode|list-style-type|overflow-wrap|word-break|quotes|user-select|caret-color)$/;

/** Shorthands whose longhands a `var()` can leave empty in the CSSOM. */
const SHORTHANDS = 'all margin margin-block margin-inline padding padding-block padding-inline inset inset-block inset-inline border border-top border-right border-bottom border-left border-width border-style border-color border-radius border-block border-inline background font flex flex-flow grid grid-area grid-template grid-row grid-column gap overflow place-items place-content place-self transition animation outline list-style text-decoration columns mask container contain-intrinsic-size scroll-margin scroll-padding'.split( ' ' );

/** Selectors whose match depends on the moment. */
const STATE = /:(hover|focus|focus-within|focus-visible|active|target|checked|open|popover-open)\b/i;

/** Properties getComputedStyle reports as the used value after layout. */
const USED = /^(width|height|inline-size|block-size|top|right|bottom|left|inset-.+|margin-.+|padding-.+)$/;

/** longhand -> the shorthands that set it, measured in this engine. */
let longhands = null;

/**
 * A declaration block of an element that is never attached to the page:
 * values are parsed in it, never in the page.
 *
 * @return {CSSStyleDeclaration} An empty block.
 */
const detached = () => document.createElement( 'div' ).style;

/**
 * The shorthands that set each longhand, as this engine expands them.
 *
 * @return {Map<string, Array<string>>} Map.
 */
function shorthandMap() {
	if ( ! longhands ) {
		longhands = new Map();

		for ( const shorthand of SHORTHANDS ) {
			const d = detached();

			d.setProperty( shorthand, 'inherit' );

			for ( let k = 0; k < d.length; k++ ) {
				( longhands.get( d[ k ] ) || longhands.set( d[ k ], [] ).get( d[ k ] ) ).push( shorthand );
			}
		}
	}

	return longhands;
}

/**
 * The property names that share one cascade slot with `prop`: the physical
 * property and its logical twin, in a horizontal writing mode.
 *
 * @param {string}              prop Property.
 * @param {CSSStyleDeclaration} cs   Computed style.
 * @return {Array<string>|null} Names, or null where the mapping is not modelled.
 */
function slot( prop, cs ) {
	if ( 'horizontal-tb' !== cs.writingMode ) {
		return null;
	}

	const rtl = 'rtl' === cs.direction;
	const side = { top: 'block-start', bottom: 'block-end', left: rtl ? 'inline-end' : 'inline-start', right: rtl ? 'inline-start' : 'inline-end' };
	const size = { width: 'inline-size', height: 'block-size', 'min-width': 'min-inline-size', 'min-height': 'min-block-size', 'max-width': 'max-inline-size', 'max-height': 'max-block-size' };
	let m;

	if ( ( m = /^(margin|padding|scroll-margin|scroll-padding)-(top|right|bottom|left)$/.exec( prop ) ) ) {
		return [ prop, m[ 1 ] + '-' + side[ m[ 2 ] ] ];
	}

	if ( ( m = /^(top|right|bottom|left)$/.exec( prop ) ) ) {
		return [ prop, 'inset-' + side[ m[ 1 ] ] ];
	}

	if ( ( m = /^border-(top|right|bottom|left)-(width|style|color)$/.exec( prop ) ) ) {
		return [ prop, 'border-' + side[ m[ 1 ] ] + '-' + m[ 2 ] ];
	}

	return size[ prop ] ? [ prop, size[ prop ] ] : [ prop ];
}

/**
 * The effective declaration of any of `names` in one declaration block: the
 * last one, unless an earlier one is !important.
 *
 * `memo` holds, for one explanation, the names each block declares, so a
 * block that sets none of `names` costs one lookup after its first visit.
 *
 * @param {CSSStyleDeclaration} style Block.
 * @param {Array<string>}       names Property names of one slot.
 * @param {WeakMap}             memo  Block to its declared names.
 * @return {Object|null} { name, value, important, via }.
 */
function declared( style, names, memo ) {
	let set = memo.get( style );

	if ( ! set ) {
		set = new Set();

		for ( let k = 0; k < style.length; k++ ) {
			set.add( style[ k ] );
		}

		memo.set( style, set );
	}

	if ( ! names.some( ( name ) => set.has( name ) ) ) {
		return style.getPropertyValue( 'all' ) ? { name: 'all', value: style.getPropertyValue( 'all' ), important: 'important' === style.getPropertyPriority( 'all' ), via: 'all' } : null;
	}

	let best = null;

	for ( let k = style.length - 1; k >= 0; k-- ) {
		const name = style[ k ];

		if ( ! names.includes( name ) ) {
			continue;
		}

		const important = 'important' === style.getPropertyPriority( name );

		if ( best && ( best.important || ! important ) ) {
			continue;
		}

		let value = style.getPropertyValue( name );
		let via = null;

		if ( ! value ) {
			// Pending substitution: a shorthand with var() leaves its longhands empty.
			for ( const shorthand of shorthandMap().get( name ) || [] ) {
				const text = style.getPropertyValue( shorthand );

				if ( text ) {
					via = shorthand;
					value = text;
					break;
				}
			}
		}

		best = { name, value, important, via };
	}

	if ( ! best && style.getPropertyValue( 'all' ) ) {
		best = { name: 'all', value: style.getPropertyValue( 'all' ), important: 'important' === style.getPropertyPriority( 'all' ), via: 'all' };
	}

	return best;
}

/**
 * The index keys an element's rules are filed under.
 *
 * @param {Element} el Element.
 * @return {Array<string>} Keys.
 */
const keysOf = ( el ) => [ '*', 'tag:' + el.localName, ...( el.id ? [ 'id:' + el.id ] : [] ), ...[ ...el.classList ].map( ( name ) => 'class:' + name ) ];

/**
 * The inactive rules filed under any of `keys`, in their order in the page
 * (final polish: the whole list was walked at every ancestor).
 *
 * @param {Object}        data collect() result.
 * @param {Array<string>} keys Index keys.
 * @return {Array<Object>} { item, why, n }.
 */
const inactiveOf = ( data, keys ) => keys.flatMap( ( key ) => data.inactive.get( key ) || [] ).sort( ( a, b ) => a.n - b.n );

/**
 * Reads, in slices, every declaration block explain() can visit for an
 * element: its rules and its ancestors', active or not, into `memo`.
 *
 * The first read of a block is the browser's: it parses the declarations
 * on first access. On a large theme an inherited custom property visits a
 * few thousand blocks up the ancestors, and that one call was a task of
 * 90-130 ms on a mid phone (final polish). Read here first, explain() then
 * finds them in the memo: the same answer, and no long task.
 *
 * @param {Element}  el   Element.
 * @param {Object}   data collect() result.
 * @param {WeakMap}  memo The memo explain() will be given.
 * @param {Function} stop Says whether to give up (a newer request).
 * @return {Promise<boolean>} False when stopped.
 */
export async function prime( el, data, memo, stop ) {
	// A key asked again ('*', a tag) costs a memo lookup per block, no read.
	const keys = [];
	let slice = performance.now();

	for ( let node = el; node; node = node.parentElement ) {
		keys.push( ...keysOf( node ) );
	}

	for ( const item of keys.flatMap( ( key ) => data.index.get( key ) || [] ).concat( inactiveOf( data, keys ).map( ( x ) => x.item ) ) ) {
		declared( item.entry.rule.style, [], memo );

		if ( performance.now() - slice > SLICE ) {
			await yieldTask();

			if ( stop() ) {
				return false;
			}

			slice = performance.now();
		}
	}

	return true;
}

let context2d = null;

/**
 * A colour, normalised by a canvas that is never attached to the page.
 *
 * @param {string} text Colour.
 * @return {string|null} Normalised colour, or null when it is not one.
 */
function colour( text ) {
	context2d = context2d || document.createElement( 'canvas' ).getContext( '2d' );

	if ( ! context2d ) {
		return null;
	}

	context2d.fillStyle = '#010203';
	context2d.fillStyle = text;

	const a = context2d.fillStyle;

	context2d.fillStyle = '#030201';
	context2d.fillStyle = text;

	return a === context2d.fillStyle ? a : null;
}

/**
 * Substitutes var() with the element's computed custom properties.
 *
 * @param {string}              text Value.
 * @param {CSSStyleDeclaration} cs   The element's computed style.
 * @return {string|null} Value, or null when a variable is undefined.
 */
export function substitute( text, cs ) {
	for ( let guard = 0; guard < 8 && text.includes( 'var(' ); guard++ ) {
		let missing = false;

		text = text.replace( /var\(\s*(--[\w-]+)\s*(?:,\s*((?:[^()]|\((?:[^()]|\([^()]*\))*\))*))?\)/g, ( all, name, fallback ) => {
			const value = cs.getPropertyValue( name ).trim();

			missing = missing || ( ! value && undefined === fallback );

			return value || ( fallback || '' ).trim();
		} );

		if ( missing ) {
			return null;
		}
	}

	return text.includes( 'var(' ) ? null : text;
}

/**
 * Compares a declaration's value with the browser's.
 *
 * @param {Element}             el       Element.
 * @param {string}              prop     Property.
 * @param {Object}              decl     Declaration.
 * @param {string}              observed Browser value.
 * @param {CSSStyleDeclaration} cs       Computed style.
 * @return {string} 'match', 'mismatch', 'used' or 'uncomparable'.
 */
function check( el, prop, decl, observed, cs ) {
	let value = substitute( decl.value, cs );

	if ( null === value ) {
		return 'uncomparable';
	}

	if ( decl.via ) {
		const d = detached();

		d.setProperty( decl.via, value );
		value = d.getPropertyValue( decl.name );

		if ( ! value ) {
			return 'uncomparable';
		}
	}

	const a = value.trim().toLowerCase().replace( /\s+/g, ' ' );
	const b = observed.trim().toLowerCase();

	if ( a === b ) {
		return 'match';
	}

	if ( /^(inherit|initial|unset|revert|revert-layer)$/.test( a ) || /%|calc\(|min\(|max\(|clamp\(|\bem\b|ch\b|ex\b|lh\b|cq|currentcolor|auto/.test( a ) ) {
		return 'uncomparable';
	}

	if ( /color|^fill$|^stroke$/.test( prop ) ) {
		const x = colour( a );

		return x && x === colour( b ) ? 'match' : x ? 'mismatch' : 'uncomparable';
	}

	if ( 'transform' === prop && 'none' !== a && 'none' !== b ) {
		try {
			const p = new DOMMatrix( a ).toFloat64Array();
			const q = new DOMMatrix( b ).toFloat64Array();

			return p.every( ( v, k ) => Math.abs( v - q[ k ] ) < 0.01 ) ? 'match' : 'mismatch';
		} catch {
			return 'uncomparable';
		}
	}

	const length = ( text ) => {
		const m = /^(-?[\d.]+)(px|rem|vw|vh|vmin|vmax|)$/.exec( text );

		if ( ! m ) {
			return null;
		}

		const w = window.innerWidth / 100;
		const h = window.innerHeight / 100;

		return parseFloat( m[ 1 ] ) * { px: 1, '': 1, rem: parseFloat( getComputedStyle( document.documentElement ).fontSize ), vw: w, vh: h, vmin: Math.min( w, h ), vmax: Math.max( w, h ) }[ m[ 2 ] ];
	};
	const x = length( a );
	const y = length( b );

	if ( null !== x && null !== y ) {
		if ( Math.abs( x - y ) < 0.6 ) {
			return 'match';
		}

		// getComputedStyle resolves these to the used value after layout. A
		// difference says layout changed the size, not which constraint did.
		return USED.test( prop ) && el.getClientRects().length ? 'used' : 'mismatch';
	}

	return /^[a-z-]+$/.test( a ) && /^[a-z-]+$/.test( b ) ? 'mismatch' : 'uncomparable';
}

const camel = ( prop ) => prop.replace( /-([a-z])/g, ( all, c ) => c.toUpperCase() );

/**
 * The animation or transition setting `prop` now, read from getAnimations().
 *
 * @param {Element}       el    Element.
 * @param {string}        prop  Property.
 * @param {Array<string>} names Its slot's names.
 * @param {Object}        data  collect() result.
 * @return {Object|null} { type, name, owner }.
 */
function animating( el, prop, names, data ) {
	let found = null;

	for ( const animation of el.getAnimations ? el.getAnimations() : [] ) {
		const effect = animation.effect;
		const timing = effect && effect.getComputedTiming();

		if ( ! timing || null === timing.progress ) {
			continue;
		}

		const keys = effect.getKeyframes ? effect.getKeyframes().flatMap( ( frame ) => Object.keys( frame ) ) : [];
		const transition = animation.transitionProperty;

		if ( keys.includes( camel( prop ) ) || keys.includes( prop ) || ( transition && names.includes( transition ) ) ) {
			found = {
				type: transition ? 'transition' : animation.animationName ? 'animation' : 'script',
				name: transition || animation.animationName || '',
				owner: animation.animationName ? data.keyframes.get( animation.animationName ) || null : null,
			};

			if ( transition ) {
				break;
			}
		}
	}

	return found;
}

/**
 * A CSS attribute or browser rule that sets the value instead of a stylesheet.
 *
 * @param {Element} el   Element.
 * @param {string}  prop Property.
 * @return {string|null} 'hidden', 'width' or 'height'.
 */
function presentational( el, prop ) {
	if ( 'display' === prop && el.hasAttribute( 'hidden' ) ) {
		return 'hidden';
	}

	return /^(width|height)$/.test( prop ) && el.hasAttribute( prop ) ? prop : null;
}

/**
 * Explains one property of one element.
 *
 * @param {Element} el      Element.
 * @param {string}  prop    A longhand or custom property.
 * @param {Object}  data    collect() result.
 * @param {Object}  [o]     { label(element), depth, memo }. One memo may be
 *                          shared by the explanations of one card.
 * @return {Object} The answer (see the file comment).
 */
export function explain( el, prop, data, o = {} ) {
	if ( ! o.memo ) {
		o = { ...o, memo: new WeakMap() };
	}

	const depth = o.depth || 0;
	const limits = [];
	const result = ( status, confidence, extra ) => ( { property: prop, observed, observedKind, status, confidence, established, limits, ...extra } );

	if ( el.ownerDocument !== document || el.getRootNode() !== document ) {
		return { property: prop, observed: null, status: 'unavailable', confidence: 'unavailable', established: false, limits: [ [ el.ownerDocument === document ? 'shadow' : 'frame' ] ] };
	}

	const cs = getComputedStyle( el );
	const observed = cs.getPropertyValue( prop ).trim();
	const observedKind = USED.test( prop ) && el.getClientRects().length ? 'used' : 'computed';
	const blind = data.sheets.filter( ( sheet ) => ! sheet.readable && sheet.active );
	const fonts = blind.filter( ( sheet ) => 'font' === sheet.owner.kind );
	const custom = prop.startsWith( '--' );
	const names = custom ? [ prop ] : slot( prop, cs );
	let established = ! blind.length;

	if ( blind.length ) {
		limits.push( [ 'unreadable', blind.length ] );

		if ( fonts.length ) {
			limits.push( [ 'font', fonts.length, [ ...new Set( fonts.map( ( sheet ) => sheet.owner.name ) ) ].join( ', ' ) ] );
		}
	}

	if ( ! names ) {
		limits.push( [ 'writing' ] );

		return result( 'unknown', 'unknown', { established: false } );
	}

	// Candidates: the indexed rules that match, then the style attribute.
	const keys = keysOf( el );

	const byRule = new Map();

	for ( const key of keys ) {
		for ( const item of data.index.get( key ) || [] ) {
			const d = declared( item.entry.rule.style, names, o.memo );

			if ( ! d ) {
				continue;
			}

			let hit = false;

			try {
				hit = el.matches( item.part );
			} catch {
				// Unreadable or invalid here: left as it is.
			}

			if ( ! hit ) {
				continue;
			}

			item.spec = item.spec || specificity( item.part );

			const prev = byRule.get( item.entry );

			if ( ! prev || compare( item.spec, prev.spec ) > 0 ) {
				const entry = item.entry;

				byRule.set( entry, { ...d, spec: item.spec, part: item.part, count: entry.count, order: entry.order, layer: entry.layer, owner: entry.owner, cond: entry.cond, at: entry.at, state: STATE.test( item.part ), rule: entry.rule } );
			}
		}
	}

	const candidates = [ ...byRule.values() ];
	const inline = el.getAttribute( 'style' ) ? declared( el.style, names, new WeakMap() ) : null;

	if ( inline ) {
		candidates.push( { ...inline, inline: true, spec: [ 0, 0, 0 ], order: Infinity, layer: null, owner: { kind: 'inline', basis: 'none' } } );
	}

	candidates.sort( ( a, b ) => beats( b, a ) );

	const unsure = candidates.filter( ( c ) => c.cond );
	const ranked = candidates.filter( ( c ) => ! c.cond );
	const top = ranked[ 0 ];
	const losers = ranked.slice( 1 ).map( ( d ) => ( { ...d, reason: reason( top, d ) } ) );
	const inactive = [];

	for ( const x of inactiveOf( data, keys ) ) {
		if ( inactive.length < 5 ) {
			const d = declared( x.item.entry.rule.style, names, o.memo );
			let hit = false;

			try {
				hit = !! d && el.matches( x.item.part );
			} catch {
				// Unreadable or invalid here: left as it is.
			}

			if ( hit ) {
				inactive.push( { part: x.item.part, value: d.value, owner: x.item.entry.owner, why: x.why } );
			}
		}
	}

	if ( unsure.length ) {
		limits.push( [ 'cond', unsure.length ] );
		established = false;
	}

	const extra = { losers, inactive, names, own: byRule.size };

	// Transitions and animations (Web Animations, read-only). An !important
	// declaration beats an animation; nothing beats a transition.
	const animation = animating( el, prop, names, data );

	if ( animation && ( 'transition' === animation.type || ! top || ! top.important ) ) {
		return result( animation.type, 'animation' === animation.type && animation.owner && ! blind.length ? 'confirmed' : 'likely', { ...extra, animation, winner: top } );
	}

	const value = top && ! custom ? top.value.trim() : '';

	if ( ! top || 'inherit' === value || ( 'unset' === value && INHERITED.test( prop ) ) ) {
		const registered = custom && data.registered.get( prop );

		if ( registered && ! registered.inherits && ! top ) {
			return result( 'registered', blind.length ? 'likely' : 'confirmed', { ...extra, registered } );
		}

		if ( ( custom || INHERITED.test( prop ) || top ) && el.parentElement && depth < 40 ) {
			const up = explain( el.parentElement, prop, data, { ...o, depth: depth + 1 } );
			const own = limits.filter( ( limit ) => 'unreadable' !== limit[ 0 ] && 'font' !== limit[ 0 ] );
			const found = /^(inherited|set|registered|animation)$/.test( up.status );

			return {
				...up,
				...extra,
				property: prop,
				observed,
				observedKind,
				established: up.established && established,
				confidence: own.length && 'confirmed' === up.confidence ? 'likely' : up.confidence,
				limits: up.limits.concat( own ),
				...( found ? { status: 'inherited', from: 'inherited' === up.status ? up.from : o.label ? o.label( el.parentElement ) : el.parentElement.localName, own: top } : {} ),
			};
		}

		const hint = presentational( el, prop );

		if ( hint ) {
			return result( 'presentational', blind.length || unsure.length ? 'unknown' : 'likely', { ...extra, hint } );
		}

		return result( 'default', blind.length || unsure.length ? 'unknown' : 'likely', extra );
	}

	const verdict = check( el, prop, top, observed, cs );
	let confidence = 'likely';

	if ( top.state ) {
		limits.push( [ 'state', STATE.exec( top.part )[ 0 ] ] );
	}

	if ( 'mismatch' === verdict ) {
		limits.push( [ 'mismatch' ] );
		confidence = 'unknown';
		established = false;
	} else if ( 'used' === verdict ) {
		limits.push( [ 'used', top.value ] );
	} else if ( 'uncomparable' === verdict ) {
		limits.push( [ 'uncomparable' ] );
	} else if ( established ) {
		confidence = 'confirmed';
	}

	// The variables the declaration reads, each traced the same way.
	const vars = custom
		? []
		: [ ...new Set( ( top.value.match( /var\(\s*--[\w-]+/g ) || [] ).map( ( v ) => v.replace( /var\(\s*/, '' ) ) ) ].slice( 0, 3 ).map( ( name ) => {
				const r = explain( el, name, data, { ...o, depth: depth + 1 } );

				return { name, status: r.status, confidence: r.confidence, value: r.winner ? r.winner.value : r.registered ? r.registered.initial : null, owner: r.winner ? r.winner.owner : r.registered ? r.registered.owner : null, from: r.from || null };
		  } );

	return result( 'set', confidence, { ...extra, winner: top, check: verdict, vars } );
}
