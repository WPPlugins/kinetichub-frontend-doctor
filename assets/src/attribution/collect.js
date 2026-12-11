/**
 * Reading the page's stylesheets: once, in slices, cancellable.
 *
 * Every style rule is indexed by one key of its rightmost compound (an id, a
 * class, a type or '*'), with its order of appearance, cascade layer, the
 * conditions it sits under and its stylesheet's owner. Declarations are not
 * read here: a rule's `style` is only touched when explain() asks about an
 * element the rule matches, which is most of why this costs about what the
 * browser's own walk of the same rules costs (docs/attribution-1.1.0.md §7).
 *
 * **Read-only.** Only the CSSOM, matchMedia() and CSS.supports() are read.
 * Nothing is fetched, inserted, enabled or disabled: a stylesheet the page
 * cannot read stays unread, and is counted.
 *
 * **Sliced.** The walk yields to the page every few milliseconds, so it does
 * not hold the main thread for a long task; one step it cannot divide (the
 * browser building one very large stylesheet's rule list on first access) is
 * the browser's own cost. It stops at the next slice when the signal aborts.
 *
 * **What changes it.** The result describes the stylesheets and the media
 * conditions at the time it was read. signature() and current() tell whether
 * it still does: a stylesheet added, removed, enabled, disabled or given a
 * different number of top-level rules, or a media condition that now
 * evaluates differently (a resize, a rotation, a colour scheme). Blind spots,
 * documented in docs/attribution-1.1.0.md: a rule inserted or deleted inside
 * a group rule, a selector or media text changed in place, and a constructed
 * stylesheet replaced with the same number of rules. Declarations changed in
 * place are read fresh by explain() and are not a blind spot.
 */

import { keyOf, nest, splitList } from './cascade.js';
import { ownerOf } from './owner.js';

/** How long one slice may run before yielding, in ms. */
export const SLICE = 8;

/** How many rules are read between two clock checks. 32 let one slice run to
 * 17-29 ms on the mid-phone profile against its 8 ms (final polish). */
const STRIDE = 4;

/**
 * Yields to the page: the scheduler where there is one, a message otherwise
 * (a timeout would be clamped to 4ms after a few nested calls).
 *
 * @return {Promise<void>} Resolves on the next task.
 */
export function yieldTask() {
	if ( window.scheduler && window.scheduler.yield ) {
		return window.scheduler.yield();
	}

	return new Promise( ( resolve ) => {
		const channel = new MessageChannel();

		// Setting onmessage starts the port.
		channel.port1.onmessage = () => resolve();
		channel.port2.postMessage( 0 );
	} );
}

/**
 * Whether a constructor exists and the rule is one of it.
 *
 * @param {CSSRule} rule Rule.
 * @param {string}  name Constructor name.
 * @return {boolean} Whether it is.
 */
const is = ( rule, name ) => 'function' === typeof window[ name ] && rule instanceof window[ name ];

/**
 * The stylesheets that make up the page's author CSS, without our own.
 *
 * @param {Document} doc       Document.
 * @param {Object}   exclusion The runtime's exclusion service, if any.
 * @return {Array<CSSStyleSheet>} Sheets in cascade order.
 */
function sheetsOf( doc, exclusion ) {
	return [ ...doc.styleSheets, ...( doc.adoptedStyleSheets || [] ) ].filter( ( sheet ) => ! ( sheet.ownerNode && exclusion && exclusion.isScannerNode( sheet.ownerNode ) ) );
}

/** A number per stylesheet object, for signatures. */
const tokens = new WeakMap();
let counted = 0;

/**
 * What the set of stylesheets looks like now.
 *
 * @param {Document} doc       Document.
 * @param {Object}   exclusion Exclusion service.
 * @return {string} Signature.
 */
export function signature( doc, exclusion ) {
	return sheetsOf( doc, exclusion )
		.map( ( sheet ) => {
			if ( ! tokens.has( sheet ) ) {
				tokens.set( sheet, ++counted );
			}

			let length = '-';

			try {
				length = sheet.cssRules.length;
			} catch {
				// Unreadable or invalid here: left as it is.
			}

			return tokens.get( sheet ) + ':' + ( sheet.disabled ? 'd' : '' ) + ( sheet.media ? sheet.media.mediaText : '' ) + ':' + length;
		} )
		.join( '|' );
}

/**
 * Whether a collected result still describes the page.
 *
 * @param {Object}   data      collect() result.
 * @param {Document} doc       Document.
 * @param {Object}   exclusion Exclusion service.
 * @return {boolean} Whether it does.
 */
export function current( data, doc, exclusion ) {
	for ( const [ text, matched ] of data.media ) {
		if ( window.matchMedia( text ).matches !== matched ) {
			return false;
		}
	}

	return data.signature === signature( doc, exclusion );
}

/**
 * Reads every stylesheet.
 *
 * @param {Document} doc     Document.
 * @param {Object}   options { site, exclusion, signal, progress(rules) }.
 * @return {Promise<Object|null>} The index, or null when aborted.
 */
export async function collect( doc, options ) {
	const { site = {}, exclusion = null, signal = null, progress = null } = options;
	const started = performance.now();
	const index = new Map();
	// The rules under a condition false now, by index key, each with its
	// place in the page (explain() and prime() ask by key, in that order).
	const inactive = new Map();
	const sheets = [];
	const keyframes = new Map();
	const registered = new Map();
	const layers = new Map();
	const media = new Map();
	const supports = new Map();
	const stack = [];
	const sig = signature( doc, exclusion );
	let order = 0;
	let rules = 0;
	let anonymous = 0;
	let slice = performance.now();
	let busy = 0;

	const matches = ( text ) => {
		if ( ! text || 'all' === text ) {
			return true;
		}

		if ( ! media.has( text ) ) {
			media.set( text, window.matchMedia( text ).matches );
		}

		return media.get( text );
	};
	const supported = ( text ) => {
		if ( ! supports.has( text ) ) {
			supports.set( text, CSS.supports( text ) );
		}

		return supports.get( text );
	};
	const declare = ( parent, name ) => {
		const full = ( parent ? parent.name + '.' : '' ) + ( name || '#' + ++anonymous );

		if ( ! layers.has( full ) ) {
			layers.set( full, layers.size );
		}

		return { name: full, path: ( parent ? parent.path : [] ).concat( layers.get( full ) ) };
	};
	// A context: { owner, active, why, at, layer, parent, cond }.
	const within = ( ctx, ok, label ) => ( { ...ctx, active: ctx.active && ok, why: ok || ! ctx.active ? ctx.why : label, at: label ? ( ctx.at || [] ).concat( label ) : ctx.at } );

	const style = ( rule, selector, ctx ) => {
		const parts = splitList( selector );
		const entry = { rule, selector, count: parts.length, layer: ctx.layer, order: ++order, owner: ctx.owner, cond: ctx.cond, at: ctx.at };

		rules++;

		for ( const part of parts ) {
			const key = keyOf( part );

			if ( null === key ) {
				continue;
			}

			const item = { entry, part, spec: null };

			if ( ctx.active ) {
				const list = index.get( key );

				if ( list ) {
					list.push( item );
				} else {
					index.set( key, [ item ] );
				}
			} else {
				( inactive.get( key ) || inactive.set( key, [] ).get( key ) ).push( { item, why: ctx.why, n: order } );
			}
		}
	};

	const sheet = ( s, ctx ) => {
		const owner = ownerOf( s, site );
		const text = s.media && s.media.mediaText;
		const ok = matches( text ) && ! s.disabled;
		let list;

		try {
			list = s.cssRules;
		} catch {
			sheets.push( { owner, readable: false, active: ctx.active && ok } );

			return;
		}

		sheets.push( { owner, readable: true, active: ctx.active && ok, rules: list.length } );

		if ( ! s.disabled ) {
			stack.push( { list, i: 0, n: list.length, ctx: within( { ...ctx, owner }, matches( text ), text && 'all' !== text ? 'media="' + text + '"' : null ) } );
		}
	};

	const rule = ( r, ctx ) => {
		switch ( r.type ) {
			case 1: {
				const selector = ctx.parent ? nest( ctx.parent, r.selectorText ) : r.selectorText;

				const kids = r.cssRules;

				style( r, selector, ctx );

				if ( kids && kids.length ) {
					stack.push( { list: kids, i: 0, n: kids.length, ctx: { ...ctx, parent: selector } } );
				}

				return;
			}

			case 3: {
				const ok = matches( r.media.mediaText ) && ( ! r.supportsText || supported( r.supportsText ) );
				const layer = null === r.layerName || undefined === r.layerName ? ctx.layer : declare( ctx.layer, r.layerName );

				if ( r.styleSheet ) {
					sheet( r.styleSheet, within( { ...ctx, layer }, ok, ok ? null : '@import ' + r.media.mediaText ) );
				}

				return;
			}

			case 4:
				stack.push( { list: r.cssRules, i: 0, n: r.cssRules.length, ctx: within( ctx, matches( r.media.mediaText ), '@media ' + r.media.mediaText ) } );

				return;

			case 7:
				keyframes.set( r.name, ctx.owner );

				return;

			case 12:
				stack.push( { list: r.cssRules, i: 0, n: r.cssRules.length, ctx: within( ctx, supported( r.conditionText ), '@supports ' + r.conditionText ) } );

				return;
		}

		if ( is( r, 'CSSNestedDeclarations' ) ) {
			style( r, ctx.parent, ctx );
		} else if ( is( r, 'CSSLayerBlockRule' ) ) {
			const layer = declare( ctx.layer, r.name );

			stack.push( { list: r.cssRules, i: 0, n: r.cssRules.length, ctx: { ...ctx, layer, at: ( ctx.at || [] ).concat( '@layer ' + layer.name ) } } );
		} else if ( is( r, 'CSSLayerStatementRule' ) ) {
			r.nameList.forEach( ( name ) => declare( ctx.layer, name ) );
		} else if ( is( r, 'CSSContainerRule' ) || is( r, 'CSSScopeRule' ) ) {
			// Not evaluated: the element's container or scope root would be
			// needed. Candidates under them make an answer uncertain.
			const head = r.cssText.slice( 0, r.cssText.indexOf( '{' ) ).trim();

			stack.push( { list: r.cssRules, i: 0, n: r.cssRules.length, ctx: { ...ctx, cond: ( ctx.cond || [] ).concat( head ), at: ( ctx.at || [] ).concat( head ) } } );
		} else if ( is( r, 'CSSPropertyRule' ) ) {
			registered.set( r.name, { inherits: r.inherits, initial: r.initialValue, owner: ctx.owner } );
		}
		// Everything else (@font-face, @page, @starting-style, @counter-style...)
		// sets nothing on an element now.
	};

	for ( const s of sheetsOf( doc, exclusion ) ) {
		sheet( s, { active: true, layer: null, why: null, at: null, parent: null, cond: null } );

		while ( stack.length ) {
			const frame = stack[ stack.length - 1 ];

			if ( frame.i >= frame.n ) {
				stack.pop();
				continue;
			}

			rule( frame.list[ frame.i++ ], frame.ctx );

			if ( ++busy % STRIDE === 0 && performance.now() - slice > SLICE ) {
				if ( progress ) {
					progress( rules );
				}

				await yieldTask();

				if ( signal && signal.aborted ) {
					return null;
				}

				slice = performance.now();
			}
		}
	}

	return { index, inactive, sheets, keyframes, registered, media, rules, signature: sig, changed: sig !== signature( doc, exclusion ), ms: performance.now() - started };
}
