/**
 * The comparison core: two completed scans compared finding by finding
 * (1.1.0 M4e, shared with M4f).
 *
 * Screen widths (M4e) compares two widths at one sitting; Verify a fix (M4f)
 * compares one width at two moments, in the same document or across a
 * reload. Both need the same three things, and they live here once: what a
 * scan is reduced to when it is kept (observe), how a finding on one side is
 * found on the other (identity), and what may honestly be said when it is not
 * (the statuses).
 *
 * **Observed, never reconstructed.** A side is built from the scan's own
 * snapshot, at the moment the scan finished, and keeps what the snapshot
 * measured about every element: whether it had a box, whether it was visible,
 * whether it was inside the viewport. A reference is never re-measured from
 * the page as it is later; what the page looked like then is only what was
 * written down then.
 *
 * **Silence is not a pass.** A finding missing on one side means "not
 * detected" only when the rule could have seen its subject there: the Doctor
 * finished, the subject was inside the rule's scope - the page, a box, or the
 * viewport for the rules that only examine what is on screen - and, for a
 * verification, nothing that decides what those rules see changed between
 * the scans. Anything else is said as what it is: not rendered, cannot be
 * matched, not comparable. Nothing is ever called fixed or resolved.
 *
 * **Identity, strongest first.** The same element node (the document is the
 * same one); then the same id or class selector, each unique on its own side;
 * after a reload, the same position and attributes (a hashed key); then the
 * same structural path. The last two are only positions and are always
 * labelled as the weaker match. They can pair two findings, never stand for
 * one: a finding in one scan only is said to be not detected, only here, not
 * rendered or off screen only when its element is the same node or is named
 * by its unique id or class; found only by position, it cannot be matched.
 * Duplicates are never merged: when one key
 * holds more than one finding on a side, the related element is tried, and
 * after that the findings are left unmatched.
 *
 * **Arbitration.** The arbiter folds some findings into another one (a
 * blocked button inside a covered chat widget is reported as the collision).
 * Such a finding is kept with its side, and the other scan's silence about it
 * is not "not detected": it was found, and reported under another finding.
 *
 * Page-level findings (the page scrolls, cuts or is locked) are keyed by
 * their rule alone; the elements behind them and the measured overflow are
 * compared as evidence, apart from the identity.
 */

/** Statuses, in the order they are presented. */
export const STATUS = [ 'both', 'only-current', 'not-detected', 'not-rendered', 'unmatched', 'incomparable' ];

/** Whether a rule's finding is about the page rather than an element. */
const PAGE = /^viewport\.(scroll|clipped|scroll-lock)$/;

/**
 * What a rule must have been able to see for its silence to mean anything:
 * 'page' - the page itself; 'box' - an element with a box; 'view' - an
 * element on screen (Click Doctor and Floating UI sample only what is in the
 * viewport); 'landing' - a fragment landing, which a width change or a reload
 * does not reliably repeat. A rule missing from this table is never compared
 * one-sided.
 */
const SCOPE = {
	'sticky.no-inset': 'box',
	'sticky.scroll-constraint': 'box',
	'sticky.no-travel': 'box',
	'anchor.unresolved': 'box',
	'anchor.obscured': 'landing',
	'click.blocked': 'view',
	'click.no-pointer': 'view',
	'floating.collision': 'view',
};

/** Element facts, as bits: seen in the snapshot, has a box, visible, in the viewport. */
const SEEN = 1;
const BOX = 2;
const VISIBLE = 4;
const VIEW = 8;

/** How long one slice of identity work may run before it yields, in ms. */
const SLICE = 8;

/**
 * A 53-bit string hash (cyrb53), as base 36. Stored identities are hashes: a
 * kept reference holds no class name, id or address in the clear. Hashes are
 * not secrecy - a guessable name can be recovered by guessing - only a way
 * to keep the stored record from reading as a description of the page.
 *
 * @param {string} text Text.
 * @return {string} Hash, at most 11 characters.
 */
export function hash( text ) {
	let h1 = 0xdeadbeef;
	let h2 = 0x41c6ce57;

	for ( let i = 0; i < text.length; i++ ) {
		const c = text.charCodeAt( i );

		h1 = Math.imul( h1 ^ c, 2654435761 );
		h2 = Math.imul( h2 ^ c, 1597334677 );
	}

	h1 = Math.imul( h1 ^ ( h1 >>> 16 ), 2246822507 ) ^ Math.imul( h2 ^ ( h2 >>> 13 ), 3266489909 );
	h2 = Math.imul( h2 ^ ( h2 >>> 16 ), 2246822507 ) ^ Math.imul( h1 ^ ( h1 >>> 13 ), 3266489909 );

	return ( 4294967296 * ( 2097151 & h2 ) + ( h1 >>> 0 ) ).toString( 36 );
}

/**
 * A cancellable piece of work that yields to the page between slices.
 *
 * @return {Object} { off, timer, cancel() }.
 */
export function job() {
	const self = {
		off: false,
		timer: 0,
		cancel() {
			self.off = true;
			clearTimeout( self.timer );
		},
	};

	return self;
}

/**
 * Runs `step` over a list in slices of about 8 ms, yielding to the page in
 * between. A cancelled job stops at the next yield and never resumes.
 *
 * @param {Array}    list  Items.
 * @param {Function} step  Called with each item.
 * @param {Object}   work  The job.
 * @return {Promise<boolean>} Resolves true when every item was done.
 */
export async function each( list, step, work ) {
	let start = performance.now();

	for ( let i = 0; i < list.length; i++ ) {
		step( list[ i ] );

		if ( 0 === i % 32 && performance.now() - start > SLICE ) {
			await new Promise( ( resume ) => {
				work.timer = setTimeout( () => ! work.off && resume() );
			} );
			start = performance.now();
		}
	}

	return ! work.off;
}

/**
 * The one number a rule's finding is measured by, when it has one. Click
 * Doctor has none: a control is reported only when no sampled point reaches
 * it, so its share would always be 100%.
 *
 * @param {Object} finding Finding.
 * @return {number|null} Measure: a covered share in percent, or hidden pixels.
 */
function measureOf( finding ) {
	const e = finding.evidence || {};
	const value = 'floating.collision' === finding.ruleId ? e.share * 100 : /^(viewport\.scroll-lock|anchor\.obscured)$/.test( finding.ruleId ) ? e.hidden : null;

	return 'number' === typeof value && isFinite( value ) ? Math.round( value ) : null;
}

/**
 * What a snapshot entry says about its element.
 *
 * @param {Object} entry    Snapshot entry.
 * @param {Object} viewport { width, height }.
 * @return {number} Bits.
 */
function bitsOf( entry, viewport ) {
	const r = entry.rect;

	if ( 'none' === entry.display || 'contents' === entry.display || ! ( r.width > 0 || r.height > 0 ) ) {
		return SEEN;
	}

	return SEEN | BOX | ( 'visible' === entry.visibility ? VISIBLE : 0 ) | ( r.right > 0 && r.bottom > 0 && r.left < viewport.width && r.top < viewport.height ? VIEW : 0 );
}

/**
 * The kind of selector the identity service produced.
 *
 * @param {string|null} selector Selector.
 * @return {string|null} 'id', 'class', 'path' or null.
 */
export function kindOf( selector ) {
	if ( ! selector ) {
		return null;
	}

	if ( '#' === selector[ 0 ] ) {
		return 'id';
	}

	return /:nth-of-type\(|^(html|body)( |$)/.test( selector ) ? 'path' : 'class';
}

/**
 * An identity reduced to what is kept.
 *
 * @param {Element|null} element  Element.
 * @param {Object|null}  identity Identity.
 * @return {Object} { element, selector, label, kind, unique, key }.
 */
function subject( element, identity ) {
	const selector = identity ? identity.selector || null : null;

	return {
		element: element || null,
		selector,
		label: identity ? identity.selector || identity.label : null,
		kind: kindOf( selector ),
		// The identity service tests this; a class selector is only ever
		// produced when it is unique, an id one when it is.
		unique: !! identity && ( false !== identity.selectorIsUnique || 'path' !== kindOf( selector ) ),
		// Position and attributes, set only when a side is indexed (index()).
		key: null,
	};
}

/**
 * A selector that names one element by its id or classes, as a hash: how a
 * related element or a contributor is told apart after a reload without
 * keeping its name. Structural paths are positions, not names, and are left
 * to the key.
 *
 * @param {Object} x Subject.
 * @return {string|null} Hash.
 */
export function nameOf( x ) {
	return x.hs || ( x.selector && x.unique && 'path' !== x.kind ? hash( x.selector ) : null );
}

/**
 * One finding, reduced to what a comparison needs. The finding itself stays
 * with the current side only, for Show on page and Inspect element.
 *
 * @param {Object}  finding Finding.
 * @param {boolean} live    Whether to keep the finding (the current side).
 * @return {Object} Item.
 */
function itemOf( finding, live ) {
	const evidence = finding.evidence || {};

	return {
		rule: finding.ruleId,
		doctor: finding.doctor,
		title: finding.title,
		severity: finding.severity,
		confidence: finding.confidence,
		page: PAGE.test( finding.ruleId ),
		...subject( finding.element, finding.identity ),
		partner: subject( ( finding.related || [] )[ 0 ], ( finding.relatedIdentities || [] )[ 0 ] ),
		contributors: finding.contributors.map( ( contributor ) => subject( contributor.element, contributor.identity ) ),
		excess: evidence.page ? evidence.page.excess : null,
		measure: measureOf( finding ),
		finding: live ? finding : null,
	};
}

/**
 * Observes a completed scan: everything a comparison will ever read of it.
 *
 * @param {Object} state Session state.
 * @return {Object|null} The side, or null when the scan did not complete.
 */
export function observe( state ) {
	if ( 'complete' !== state.state || ! state.snapshot ) {
		return null;
	}

	const context = state.context;
	const viewport = context.viewport;
	const facts = new WeakMap();
	const ids = new Map();
	const escape = window.CSS && window.CSS.escape;

	for ( const entry of state.snapshot.entries ) {
		const bits = bitsOf( entry, viewport );
		const id = entry.element.id;

		facts.set( entry.element, bits );

		// Ids are the one selector a kept side can still resolve once an
		// element has been replaced: cheap to index, exact, and duplicates are
		// marked rather than guessed between.
		if ( id && escape ) {
			const key = '#' + escape( id );

			ids.set( key, ids.has( key ) ? 0 : bits );
		}
	}

	const doctors = {};

	for ( const doctor of state.doctors ) {
		doctors[ doctor.id ] = { title: doctor.title, state: doctor.state, failed: doctor.failures.map( ( failure ) => failure.ruleId ) };
	}

	const items = state.findings.map( ( finding ) => ( { ...itemOf( finding, true ), check: ( doctors[ finding.doctor ] || {} ).title || finding.doctor } ) );

	return {
		viewport: { width: viewport.width, height: viewport.height },
		// The window, scrollbar included: removing a scroll lock brings a
		// classic scrollbar back and narrows the layout, not the window. As
		// media queries see it: a phone browser's innerWidth follows the
		// page's overflowing content, which a fix changes.
		window: [ viewport.mediaWidth || viewport.innerWidth || viewport.width, viewport.mediaHeight || viewport.innerHeight || viewport.height ],
		scroll: [ Math.round( viewport.scrollX || 0 ), Math.round( viewport.scrollY || 0 ) ],
		at: Date.now(),
		ratio: context.devicePixelRatio,
		input: context.input || {},
		url: context.url.split( '#' )[ 0 ],
		page: context.page || {},
		count: state.snapshot.count,
		doctors,
		findings: items,
		// Findings the arbiter folded into another one: their problem is
		// still reported, under the rule that carries it now.
		arbitrated: ( state.dropped || [] ).map( ( dropped ) => {
			const by = state.findings.find( ( finding ) => finding.id === dropped.by );

			return { rule: dropped.finding.ruleId, by: by ? by.ruleId : null, ...subject( dropped.finding.element, dropped.finding.identity ) };
		} ),
		hidden: ( state.facts || {} ).viewport || null,
		facts,
		ids,
		entries: state.snapshot.entries,
	};
}

/**
 * Keeps a side as a reference: the findings without their live objects, and
 * without the snapshot. What it knows about elements is the facts map, which
 * holds no element alive.
 *
 * @param {Object} side Observed side.
 * @return {Object} The reference.
 */
export function keep( side ) {
	return { ...side, entries: null, findings: side.findings.map( ( item ) => ( { ...item, finding: null } ) ) };
}

/**
 * Indexes a side by position and attributes: every snapshot element gets a
 * hashed key of its full structural path (tag and nth-of-type, to the root)
 * and its tag, id and class attribute. Equal keys mean the same place in the
 * same structure with the same attributes - the one identity a reference can
 * still use after a reload, and a weaker one, labelled so.
 *
 * Only when it is needed: a Before that is kept through a reload, and the
 * current scan compared with a restored one. The attributes are read in the
 * first task, as the scan left them; the hashing runs in cancellable slices.
 *
 * @param {Object} side Observed side, with its entries.
 * @param {Object} work The job.
 * @return {Promise<boolean>} Resolves true when done.
 */
export async function index( side, work ) {
	const entries = side.entries;
	const names = entries.map( ( entry ) => entry.tag + '#' + entry.element.id + '.' + ( entry.element.getAttribute( 'class' ) || '' ).trim().replace( /\s+/g, ' ' ) );
	const at = [];
	const nth = new Map();
	const keys = new Map();
	const keyOf = new WeakMap();
	const byKey = new Map();
	const done = await each(
		entries,
		( entry ) => {
			const slot = entry.parent + entry.tag;
			const n = ( nth.get( slot ) || 0 ) + 1;
			const bits = side.facts.get( entry.element );

			nth.set( slot, n );
			at[ entry.index ] = hash( ( entry.parent < 0 ? '' : at[ entry.parent ] ) + '>' + entry.tag + n );

			const key = hash( at[ entry.index ] + '|' + names[ entry.index ] );

			keyOf.set( entry.element, key );
			keys.set( key, keys.has( key ) ? 0 : bits );
			byKey.set( key, byKey.has( key ) ? null : entry.element );
		},
		work
	);

	if ( done ) {
		const stamp = ( x ) => ( x.key = ( x.element && keyOf.get( x.element ) ) || null );

		Object.assign( side, { keys, keyOf, byKey, indexed: true } );

		for ( const item of side.findings ) {
			[ item, item.partner, ...item.contributors ].forEach( stamp );
		}

		side.arbitrated.forEach( stamp );
	}

	return done;
}

/**
 * Resolves, in cancellable slices, every selector of a restored reference in
 * the current document: the selector work that was one long task on a large
 * page is done before the comparison, which then reads it from a map.
 *
 * @param {Object} ref  Restored reference.
 * @param {Object} cur  Current side.
 * @param {Object} work The job.
 * @return {Promise<boolean>} Resolves true when done.
 */
export function prepare( ref, cur, work ) {
	const seen = new Map();
	const escape = window.CSS.escape;

	cur.named = new Map();

	return each(
		ref.findings.filter( ( x ) => x.unique && ( x.q || x.selector ) ),
		( x ) => {
			// A name kept as hashes: the live page's own ids or classes are
			// hashed the same way (once per tag) and the one element they
			// name is named again from the page. Several are ambiguous, as a
			// selector matching several would be.
			if ( x.q ) {
				const tag = x.q[ 0 ];

				if ( ! seen.has( tag ) ) {
					seen.set(
						tag,
						[ ...( '#' === tag ? document.querySelectorAll( '[id]' ) : document.getElementsByTagName( tag ) ) ].map( ( element ) => new Map( ( '#' === tag ? [ '#' + escape( element.id ) ] : [ ...element.classList ].map( escape ) ).map( ( n ) => [ hash( n ), n ] ) ) )
					);
				}

				const hits = [];

				for ( const names of seen.get( tag ) ) {
					const pick = x.q.slice( 1 ).map( ( h ) => names.get( h ) );

					if ( pick.every( Boolean ) ) {
						hits.push( '#' === tag ? pick[ 0 ] : tag + '.' + pick.join( '.' ) );
					}
				}

				x.amb = hits.length > 1;
				x.selector = 1 === hits.length ? ( x.label = hits[ 0 ] ) : null;
			}

			if ( x.selector && ! cur.named.has( x.selector ) ) {
				cur.named.set( x.selector, named( cur, x.selector ) );
			}
		},
		work
	);
}

/**
 * Whether a side's Doctor finished the rule.
 *
 * @param {Object} side Side.
 * @param {Object} item Item.
 * @return {boolean} Whether it ran to completion.
 */
function ran( side, item ) {
	const doctor = side.doctors[ item.doctor ];

	return !! doctor && ( 'complete' === doctor.state || ( 'partial' === doctor.state && doctor.failed.indexOf( item.rule ) === -1 ) );
}

/**
 * Finds an item's subject on a side, from what that side observed.
 *
 * The node first. Then, on a kept reference, an id (or, restored after a
 * reload, the position-and-attributes key); on the current side, the
 * selector itself, resolved in the document the current scan just measured
 * and read back through that scan's facts - an element the scan did not see
 * is not found - and then the key.
 *
 * @param {Object}  side    Side.
 * @param {Object}  item    Item from the other side.
 * @param {boolean} current Whether the side is the current scan.
 * @return {Object} { bits, how, element } with how 'element', 'selector', 'position', 'key', 'none' or 'ambiguous'.
 */
function resolve( side, item, current ) {
	const node = item.element && side.facts.get( item.element );

	if ( node ) {
		return { bits: node, how: 'element', element: item.element };
	}

	const byKey = () => {
		if ( current ) {
			const element = item.key && side.byKey && side.byKey.get( item.key );

			return element ? { bits: side.facts.get( element ), how: 'key', element } : null;
		}

		const kept = item.key && side.keys ? side.keys.get( item.key ) : undefined;

		return undefined === kept ? null : { bits: kept, how: kept ? 'key' : 'ambiguous' };
	};

	if ( ! item.selector || ! item.unique ) {
		return byKey() || { bits: 0, how: item.selector || item.amb ? 'ambiguous' : 'none' };
	}

	if ( ! current ) {
		const bits = 'id' === item.kind ? side.ids.get( side.restored ? hash( item.selector ) : item.selector ) : undefined;

		if ( undefined !== bits ) {
			return { bits, how: bits ? 'selector' : 'ambiguous' };
		}

		return byKey() || { bits: 0, how: 'none' };
	}

	const found = named( side, item.selector );

	if ( ! found.element ) {
		return byKey() || { bits: 0, how: found.how };
	}

	return { bits: side.facts.get( found.element ), how: 'path' === item.kind ? 'position' : 'selector', element: found.element };
}

/**
 * The one element a selector names in the current document, if the current
 * scan measured it.
 *
 * @param {Object} side     The current side.
 * @param {string} selector Selector.
 * @return {Object} { element, how } with how 'none' or 'ambiguous' when there is none.
 */
function named( side, selector ) {
	if ( side.named && side.named.has( selector ) ) {
		return side.named.get( selector );
	}

	let found = [];

	try {
		found = document.querySelectorAll( selector );
	} catch {
		// A selector this browser cannot parse names nothing.
	}

	if ( found.length > 1 ) {
		return { element: null, how: 'ambiguous' };
	}

	return { element: found.length && side.facts.get( found[ 0 ] ) ? found[ 0 ] : null, how: 'none' };
}

/**
 * Pairs two lists of same-rule items, one identity tier at a time.
 *
 * @param {Array}    a     Reference items, unpaired.
 * @param {Array}    b     Current items, unpaired.
 * @param {Function} key   Item to a key, or null when the tier does not apply.
 * @param {string}   match The tier's name.
 * @param {Array}    pairs Pairs, appended to.
 * @param {Set}      dup   Items left ambiguous, appended to.
 * @param {Function} by    The related element's identity, to tell duplicates apart.
 * @param {Function} [keyB] The current items' key, when it differs.
 */
function pairBy( a, b, key, match, pairs, dup, by, keyB ) {
	const group = ( list, of ) => {
		const map = new Map();

		for ( const item of list ) {
			const k = of( item );

			if ( null !== k ) {
				map.set( k, ( map.get( k ) || [] ).concat( item ) );
			}
		}

		return map;
	};
	const left = group( a, key );
	const right = group( b, keyB || key );

	for ( const [ k, ra ] of left ) {
		const rb = right.get( k );

		if ( ! rb ) {
			continue;
		}

		if ( 1 === ra.length && 1 === rb.length ) {
			pairs.push( { a: ra[ 0 ], b: rb[ 0 ], match } );
			continue;
		}

		// One key, more than one finding: the element involved with each
		// (the blocker, the other component) is tried, and whatever it does
		// not tell apart stays unmatched rather than paired by guesswork.
		for ( const x of ra ) {
			const other = by( x );
			const ys = rb.filter( ( y ) => by( y ) === other );

			if ( null !== other && 1 === ys.length && 1 === ra.filter( ( y ) => by( y ) === other ).length ) {
				pairs.push( { a: x, b: ys[ 0 ], match } );
			} else {
				dup.add( x );
			}
		}

		for ( const y of rb ) {
			if ( ! pairs.some( ( p ) => p.b === y ) ) {
				dup.add( y );
			}
		}
	}
}

/**
 * Whether two subjects are the same element: the same node, the same
 * position-and-attributes key, or the same naming selector.
 *
 * @param {Object} x Subject.
 * @param {Object} y Subject.
 * @return {boolean} Whether.
 */
function same( x, y ) {
	return ( !! x.element && x.element === y.element ) || ( !! x.key && x.key === y.key ) || ( !! nameOf( x ) && nameOf( x ) === nameOf( y ) );
}

/**
 * The elements behind a finding, compared as evidence.
 *
 * @param {Array} a Reference subjects.
 * @param {Array} b Current subjects.
 * @return {Object} { same, gone, added } as labels; a stored reference keeps no names, so its labels can be null.
 */
function contributorsOf( a, b ) {
	const label = ( x ) => x.label;

	return {
		same: b.filter( ( y ) => a.some( ( x ) => same( x, y ) ) ).map( label ),
		gone: a.filter( ( x ) => ! b.some( ( y ) => same( x, y ) ) ).map( label ),
		added: b.filter( ( y ) => ! a.some( ( x ) => same( x, y ) ) ).map( label ),
	};
}

/**
 * What differs between two matched findings. Severity and confidence are
 * the check's assessment; the overflow past the edge and the rule's measure
 * are what it measured; the elements involved are its contributors. The
 * three are kept apart, so a row can say which of them moved.
 *
 * @param {Object} a Reference item.
 * @param {Object} b Current item.
 * @return {Object} Changes; a field is null when it did not change.
 */
function changesOf( a, b ) {
	const differ = ( x, y ) => ( x !== y ? [ x, y ] : null );
	return {
		severity: differ( a.severity, b.severity ),
		confidence: differ( a.confidence, b.confidence ),
		// A stored reference keeps a related element without its name: its
		// label is '' (unnamed), never null (none).
		partner: a.page || same( a.partner, b.partner ) || ( a.partner.label === b.partner.label && '' !== a.partner.label ) ? null : [ a.partner.label, b.partner.label ],
		excess: a.page && null !== a.excess && null !== b.excess ? differ( a.excess, b.excess ) : null,
		measure: null !== a.measure && null !== b.measure ? differ( a.measure, b.measure ) : null,
		contributors: a.page ? contributorsOf( a.contributors, b.contributors ) : null,
	};
}

/**
 * Says what one side's item is on the other side, when it has no match.
 *
 * @param {Object}      item    The item.
 * @param {Object}      there   The other side.
 * @param {boolean}     current Whether `there` is the current scan.
 * @param {boolean}     dup     Whether the item was left ambiguous.
 * @param {Object|null} held    For a verification, what changed between the scans that decides what a scope can see.
 * @return {Object} { status, reason, match, by, element }.
 */
function oneSided( item, there, current, dup, held ) {
	const scope = item.page ? 'page' : SCOPE[ item.rule ];
	const missing = current ? 'not-detected' : 'only-current';

	if ( dup ) {
		return { status: 'unmatched', reason: 'duplicate' };
	}

	// The other scan found this too, and the arbiter reported it under
	// another finding there: silence is not what happened.
	const folded = ( there.arbitrated || [] ).find( ( d ) => d.rule === item.rule && same( d, item ) );

	if ( folded ) {
		return { status: 'incomparable', reason: 'arbitrated', by: folded.by };
	}

	if ( ! ran( there, item ) ) {
		return { status: 'incomparable', reason: 'incomplete' };
	}

	if ( ! scope || 'landing' === scope ) {
		return { status: 'incomparable', reason: scope || 'rule' };
	}

	// A verification withholds a one-sided answer when something that
	// decides what the rule sees changed between the scans: the input (hover
	// and pointer media queries can change any layout), the window height
	// (what is on screen, and whether a locked page has content out of
	// reach), the scroll position (what is on screen, what a sticky header
	// covers).
	const reason = held && ( held.input || ( ( 'view' === scope || 'viewport.scroll-lock' === item.rule ) && held.height ) || ( 'view' === scope && held.scroll ) );

	if ( reason ) {
		return { status: 'incomparable', reason };
	}

	if ( 'page' === scope ) {
		return { status: missing, reason: 'page', match: 'page' };
	}

	const found = resolve( there, item, current );

	// The element is found, and the other scan has a finding of this rule on
	// it that was not paired: neither "not detected" nor "only here" is true.
	if ( found.element && there.findings.some( ( other ) => other.rule === item.rule && other.element === found.element ) ) {
		return { status: 'unmatched', reason: 'duplicate' };
	}

	// Found only by its position - a structural path, or after a reload
	// position and attributes. A different element can hold that place, so
	// nothing one-sided is said about it: no element-specific status rests on
	// a position (W3, 1.1.0 M6a: a menu rebuilt at a breakpoint put another
	// link at the covered link's path). After a reload, a current element
	// named by its unique id or class is checked against Before through the
	// key, which holds its id and class attribute (Before keeps no names):
	// there the key confirms the name, and is more than a position.
	const confirmed = 'key' === found.how && ! current && item.unique && ( 'id' === item.kind || 'class' === item.kind );

	if ( 'position' === found.how || ( 'key' === found.how && ! confirmed ) ) {
		return { status: 'unmatched', reason: 'position' };
	}

	if ( 'none' === found.how || 'ambiguous' === found.how ) {
		return { status: 'unmatched', reason: 'ambiguous' === found.how ? 'ambiguous' : current ? 'gone' : 'new' };
	}

	if ( ! ( found.bits & BOX ) || ! ( found.bits & VISIBLE ) ) {
		return { status: 'not-rendered', reason: found.bits & BOX ? 'hidden' : 'box', match: found.how };
	}

	if ( 'view' === scope && ! ( found.bits & VIEW ) ) {
		return { status: 'incomparable', reason: 'view', match: found.how };
	}

	// The element it was found on in this scan, for Inspect element.
	return { status: missing, reason: scope, match: found.how, element: current ? found.element : null };
}

/**
 * What changed between two scans of one window that decides what a check
 * can see, for a verification.
 *
 * @param {Object} ref Reference.
 * @param {Object} cur Current side.
 * @return {Object} { input, height, scroll }: the reason, or ''.
 */
function conditions( ref, cur ) {
	const input = ( side ) => [ !! side.input.coarse, !! side.input.hover, side.ratio ].join();

	return {
		input: input( ref ) !== input( cur ) ? 'input' : '',
		height: ref.window[ 1 ] !== cur.window[ 1 ] ? 'height' : '',
		scroll: Math.abs( ref.scroll[ 0 ] - cur.scroll[ 0 ] ) > 2 || Math.abs( ref.scroll[ 1 ] - cur.scroll[ 1 ] ) > 2 ? 'scroll' : '',
	};
}

/**
 * Compares a reference with the current scan.
 *
 * @param {Object}  ref    Kept or restored reference.
 * @param {Object}  cur    Observed current side (indexed and prepared when the reference was restored).
 * @param {boolean} verify Whether this is a verification: one window at two moments.
 * @return {Object} { comparable, reason, rows, notes }.
 */
export function compare( ref, cur, verify ) {
	if ( ref.url !== ( ref.restored ? hash( cur.url ) : cur.url ) ) {
		return { comparable: false, reason: 'address', rows: [], notes: {} };
	}

	// A verification compares one window at two moments: another width is
	// the responsive comparison, not a before and after.
	if ( verify && ref.window[ 0 ] !== cur.window[ 0 ] ) {
		return { comparable: false, reason: 'width', rows: [], notes: {} };
	}

	const rows = [];
	const pairs = [];
	const dup = new Set();
	const rules = new Set( ref.findings.concat( cur.findings ).map( ( item ) => item.rule ) );
	const keyed = ref.restored && ref.indexed;
	// What tells two findings of one key apart: the element involved with
	// each - by node in one document, by key or a hashed name after a reload.
	const by = ( item ) => ( ref.restored ? ( keyed && item.partner.key ) || nameOf( item.partner ) : item.partner.element || item.partner.selector ) || null;

	for ( const rule of rules ) {
		let a = ref.findings.filter( ( item ) => item.rule === rule );
		let b = cur.findings.filter( ( item ) => item.rule === rule );
		const taken = () => {
			a = a.filter( ( x ) => ! pairs.some( ( p ) => p.a === x ) && ! dup.has( x ) );
			b = b.filter( ( y ) => ! pairs.some( ( p ) => p.b === y ) && ! dup.has( y ) );
		};

		if ( PAGE.test( rule ) ) {
			pairBy( a, b, () => rule, 'page', pairs, dup, by );
			continue;
		}

		pairBy( a, b, ( x ) => x.element || null, 'element', pairs, dup, by );
		taken();
		// The reference's id or class names one element of the current scan:
		// the current finding on that element is its match, whatever
		// selector the current scan chose for it.
		pairBy( a, b, ( x ) => ( x.unique && ( 'id' === x.kind || 'class' === x.kind ) ? named( cur, x.selector ).element : null ), 'selector', pairs, dup, by, ( y ) => y.element );
		taken();

		// After a reload: the same position and attributes (a weaker match).
		if ( keyed ) {
			pairBy( a, b, ( x ) => x.key || null, 'key', pairs, dup, by );
			taken();
		}

		pairBy( a, b, ( x ) => ( x.unique && 'path' === x.kind ? x.selector : null ), 'position', pairs, dup, by );
	}

	for ( const pair of pairs ) {
		rows.push( { status: 'both', match: pair.match, ref: pair.a, cur: pair.b, changes: changesOf( pair.a, pair.b ) } );
	}

	const paired = ( item ) => pairs.some( ( p ) => p.a === item || p.b === item );
	const held = verify ? conditions( ref, cur ) : null;

	for ( const item of ref.findings ) {
		if ( ! paired( item ) ) {
			rows.push( { ref: item, cur: null, ...oneSided( item, cur, true, dup.has( item ), held ) } );
		}
	}

	for ( const item of cur.findings ) {
		if ( ! paired( item ) ) {
			rows.push( { ref: null, cur: item, ...oneSided( item, ref, false, dup.has( item ), held ) } );
		}
	}

	const rank = { critical: 0, warning: 1, notice: 2 };

	rows.sort( ( x, y ) => STATUS.indexOf( x.status ) - STATUS.indexOf( y.status ) || rank[ ( x.cur || x.ref ).severity ] - rank[ ( y.cur || y.ref ).severity ] );

	return { comparable: true, rows, notes: notesOf( ref, cur, held ) };
}

/**
 * What can be checked about whether the two scans saw the same page state.
 *
 * @param {Object}      ref  Reference.
 * @param {Object}      cur  Current side.
 * @param {Object|null} held The verification's conditions.
 * @return {Object} Notes; empty fields say nothing differed.
 */
function notesOf( ref, cur, held ) {
	const split = ( text ) => ( text || '' ).split( /\s+/ ).filter( Boolean );
	const classes = [];
	let removed = 0;

	for ( const where of [ 'html', 'body' ] ) {
		const b = split( cur.page[ where ] );

		// A stored reference keeps its page classes as hashes: a class added
		// since can be named from this page, a removed one only counted.
		if ( ref.restored ) {
			const a = ref.page[ where ];
			const hb = b.map( hash );

			classes.push( ...b.filter( ( name ) => a.indexOf( hash( name ) ) === -1 ).map( ( name ) => '+' + name ) );
			removed += a.filter( ( h ) => hb.indexOf( h ) === -1 ).length;
			continue;
		}

		const a = split( ref.page[ where ] );

		classes.push( ...b.filter( ( name ) => a.indexOf( name ) === -1 ).map( ( name ) => '+' + name ), ...a.filter( ( name ) => b.indexOf( name ) === -1 ).map( ( name ) => '-' + name ) );
	}

	// How much of the page the reference never saw: menus and sliders that a
	// script rebuilds at a breakpoint are new elements, not the same ones.
	// After a reload no element is the same one, so the key says it, when the
	// reference kept its index.
	const entries = cur.entries || [];
	const unknown = ref.restored ? ( ref.indexed && cur.keyOf ? entries.filter( ( entry ) => ! ref.keys.has( cur.keyOf.get( entry.element ) ) ).length : null ) : entries.filter( ( entry ) => ! ref.facts.get( entry.element ) ).length;

	// The checks that did not finish, by side, as their names.
	const unfinished = ( side ) =>
		Object.keys( side.doctors )
			.filter( ( id ) => [ 'complete', 'skipped' ].indexOf( side.doctors[ id ].state ) === -1 )
			.map( ( id ) => ( cur.doctors[ id ] || side.doctors[ id ] ).title )
			.join( ', ' );
	const differ = ( x, y ) => ( x !== y ? [ x, y ] : null );

	return {
		sameWidth: ref.viewport.width === cur.viewport.width,
		classes: classes.slice( 0, 8 ),
		removed,
		dialogs: differ( ref.page.dialogs || 0, cur.page.dialogs || 0 ),
		rebuilt: null !== unknown && cur.count ? Math.round( ( unknown / cur.count ) * 100 ) : 0,
		reloaded: !! ref.restored,
		// For a verification: the window is the same width, but the layout
		// width moved with a scrollbar.
		scrollbar: held && ref.viewport.width !== cur.viewport.width ? [ ref.viewport.width, cur.viewport.width ] : null,
		height: held && held.height ? [ ref.window[ 1 ], cur.window[ 1 ] ] : null,
		scroll: held && held.scroll ? [ ref.scroll[ 1 ], cur.scroll[ 1 ] ] : null,
		input: held && held.input ? true : null,
		ref: unfinished( ref ),
		cur: unfinished( cur ),
	};
}
