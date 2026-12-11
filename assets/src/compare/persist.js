/**
 * One Before that survives a reload of this tab (1.1.0 M4f), in
 * khfd-verify.js.
 *
 * Off unless the administrator ticks "Keep Before if this page reloads", every
 * time. One slot in this tab's sessionStorage - never localStorage, never the
 * server - holding one record:
 *
 * - each finding as the comparison needs it: its rule, our own title, the
 *   severity and confidence, its measure, and its subject: a structural path
 *   (tags and positions, no names) as it is; an id or class selector as
 *   hashes only - its tag, and one hash per class or the hashed id. After a
 *   reload the element is found again by hashing the live page's own ids
 *   and classes, and named from the live page; one that is not found there
 *   is shown by its tag alone;
 * - the related element and the contributors of each finding, and the
 *   findings the arbiter folded into another, as hashes only: they can be
 *   matched after a reload, never read;
 * - per element of the page, a hashed position-and-attributes key and four
 *   bits (seen, box, visible, on screen); ids only as hashes;
 * - the html and body classes as hashes, the open dialog count;
 * - the address (without its fragment) as a hash; the window and layout
 *   sizes, the scroll position, the pixel ratio and the input;
 * - which Doctors finished;
 * - an opaque marker of the WordPress sign-in session it was saved in.
 *
 * No page text, form value, address, query, cookie, nonce, user name or id,
 * stylesheet or HTML. Hashes are not secrecy: they keep the record from
 * reading as a description of the page, nothing more.
 *
 * **Untrusted input.** Every script of this origin can read and write this
 * slot. A record is parsed and validated - every field, its type, length,
 * enumeration and numeric range, every nested list and the whole size -
 * before anything of it is used, and a record that fails is removed and said.
 * Nothing in it is ever rendered as markup.
 *
 * **Expiry on access.** There is no timer: the 60 minutes are checked every
 * time the record is read, and an expired one is removed then.
 *
 * **Sign-in session.** The marker comes from the authenticated boot data: an
 * HMAC of the user id and the session token, keyed with a site secret
 * (KHFD_Assets::session_marker()). It names nothing and authenticates
 * nothing. A record from another sign-in - another administrator, or the
 * same one after logging out and in again - is removed without being shown.
 */

// The comparison core's identity helpers, handed over by khfd-compare.js
// (createStore()): this bundle carries no copy of the core.
let hash;
let kindOf;
let nameOf;

/**
 * The store of one kept Before.
 *
 * @param {Object} core { hash, kindOf, nameOf } from the comparison core.
 * @return {Object} { save, load, forget, pack, unpack }.
 */
export function createStore( core ) {
	( { hash, kindOf, nameOf } = core );

	return { save, load, forget, pack, unpack };
}

const SLOT = 'khfd-verify';
const VERSION = 2;
const TTL = 60 * 60 * 1000;

/** The cap of one record, in characters; beyond it the element index is dropped. */
export const MAX = 256 * 1024;

/** Enumerations: what a record can name. */
const RULES = [ 'viewport.scroll', 'viewport.clipped', 'viewport.scroll-lock', 'sticky.no-inset', 'sticky.scroll-constraint', 'sticky.no-travel', 'anchor.unresolved', 'anchor.obscured', 'click.blocked', 'click.no-pointer', 'floating.collision' ];
const DOCTORS = [ 'viewport', 'sticky', 'click', 'floating', 'anchor' ];
const STATES = [ 'pending', 'running', 'complete', 'partial', 'failed', 'skipped' ];
const SEVERITY = [ 'critical', 'warning', 'notice' ];
const CONFIDENCE = [ 'confirmed', 'likely', 'context' ];

/*
 * The selectors the identity service produces, and nothing else: a unique
 * id, a tag with one to three classes, or a structural path of tags. Escapes
 * are CSS.escape()'s own (a code point and a space, or one character), so
 * the pattern cannot backtrack.
 */
const NAME = '(?:\\\\[0-9a-fA-F]{1,6} |\\\\[^0-9a-fA-F\\n\\r\\f]|[\\w\\u00a0-\\uffff-])+';
const TAG = '[a-z][a-z0-9-]*';
const STEP = TAG + ':nth-of-type\\(\\d{1,5}\\)';
const PATH = '(?:html|body|' + STEP + ')(?: > ' + STEP + '){0,6}';
const SELECTOR = new RegExp( '^(?:#' + NAME + '|' + TAG + '(?:\\.' + NAME + '){1,3}|' + PATH + ')$' );
const STRUCTURE = new RegExp( '^' + PATH + '$' );
const CLASSES = new RegExp( '\\.' + NAME, 'g' );
const TAGNAME = new RegExp( '^' + TAG + '$' );
const HASH = /^[0-9a-z]{1,11}$/;
const MARKER = /^[0-9a-f]{32}$/;
const PART = /^[0-9a-z]{1,11}:\d{1,2}$/;

/* Validators: each takes a value and says whether it is acceptable. */
const is = ( list ) => ( x ) => list.indexOf( x ) > -1;
const num = ( lo, hi ) => ( x ) => 'number' === typeof x && x >= lo && x <= hi;
const int = ( lo, hi ) => ( x ) => Number.isInteger( x ) && x >= lo && x <= hi;
const bool = ( x ) => 'boolean' === typeof x;
const nil = ( f ) => ( x ) => null === x || f( x );
const re = ( pattern, max ) => ( x ) => 'string' === typeof x && x.length <= max && pattern.test( x );
const list = ( f, max, min = 0 ) => ( x ) => Array.isArray( x ) && x.length >= min && x.length <= max && x.every( f );
const tuple = ( ...fs ) => ( x ) => Array.isArray( x ) && x.length === fs.length && fs.every( ( f, i ) => f( x[ i ] ) );
const own = ( o, k ) => Object.prototype.hasOwnProperty.call( o, k );
const shape = ( spec ) => ( x ) => !! x && 'object' === typeof x && ! Array.isArray( x ) && Object.keys( x ).every( ( k ) => own( spec, k ) ) &&Object.keys( spec ).every( ( k ) => spec[ k ]( x[ k ] ) );
const map = ( keys, f ) => ( x ) => !! x && 'object' === typeof x && ! Array.isArray( x ) && Object.keys( x ).every( ( k ) => keys.indexOf( k ) > -1 && f( x[ k ] ) );

const hashed = nil( re( HASH, 11 ) );
// An id or class selector, hashed: [ '#', hash ] or [ tag, a hash per class ].
const named = ( x ) => Array.isArray( x ) && x.length > 1 && x.length < 5 && ( '#' === x[ 0 ] ? 2 === x.length : re( TAGNAME, 64 )( x[ 0 ] ) ) && x.slice( 1 ).every( re( HASH, 11 ) );
const PX = 1e7;
const other = shape( { k: hashed, h: hashed } );
const FINDING = shape( {
	r: is( RULES ),
	t: ( x ) => 'string' === typeof x && x.length > 0 && x.length <= 200,
	v: is( SEVERITY ),
	c: is( CONFIDENCE ),
	s: nil( re( STRUCTURE, 512 ) ),
	q: nil( named ),
	n: hashed,
	u: bool,
	k: hashed,
	p: nil( other ),
	o: list( other, 50 ),
	x: nil( num( -PX, PX ) ),
	m: nil( int( 0, PX ) ),
} );
const RECORD = shape( {
	v: () => true,
	t: () => true,
	who: () => true,
	url: re( HASH, 11 ),
	w: tuple( int( 0, 1e5 ), int( 0, 1e5 ) ),
	win: tuple( int( 0, 1e5 ), int( 0, 1e5 ) ),
	s: tuple( int( -PX, PX ), int( -PX, PX ) ),
	r: num( 0.01, 20 ),
	in: tuple( bool, bool ),
	html: list( re( HASH, 11 ), 200 ),
	body: list( re( HASH, 11 ), 200 ),
	d: int( 0, 1e4 ),
	n: int( 0, PX ),
	doc: map( DOCTORS, tuple( is( STATES ), list( is( RULES ), 20 ) ) ),
	hid: nil( tuple( int( 0, PX ), num( 0, PX ), is( [ 'html', 'body' ] ) ) ),
	f: list( FINDING, 2000 ),
	a: list( shape( { r: is( RULES ), b: nil( is( RULES ) ), k: hashed, h: hashed } ), 2000 ),
	ids: list( tuple( re( HASH, 11 ), int( 0, 15 ) ), 1e5 ),
	// The element index, checked part by part rather than by one pattern over
	// a quarter of a megabyte.
	k: ( x ) => 'string' === typeof x && ( '' === x || x.split( ',' ).every( ( part ) => PART.test( part ) ) ),
} );

/**
 * A kept reference as a record.
 *
 * @param {Object}  ref    Kept (indexed or not) or restored reference.
 * @param {string}  marker This sign-in's marker.
 * @param {boolean} full   Whether to keep the element index.
 * @return {Object} Record.
 */
export function pack( ref, marker, full ) {
	const restored = !! ref.restored;
	const classes = ( where ) => ( restored ? ref.page[ where ] : ( ref.page[ where ] || '' ).split( /\s+/ ).filter( Boolean ).map( hash ).slice( 0, 200 ) );
	const other_ = ( x ) => ( { k: x.key || null, h: nameOf( x ) } );
	// An id or class selector as hashes (a restored one is hashed already):
	// the hashed id, or the tag and one hash per class.
	const hashedName = ( x ) =>
		x.q ||
		( x.selector && 'path' !== x.kind && x.selector.length <= 512 && SELECTOR.test( x.selector )
			? '#' === x.selector[ 0 ]
				? [ '#', hash( x.selector ) ]
				: [ x.selector.slice( 0, x.selector.indexOf( '.' ) ), ...x.selector.match( CLASSES ).map( ( c ) => hash( c.slice( 1 ) ) ) ]
			: null );
	const hidden = ref.hidden && ref.hidden.count ? ref.hidden : null;
	const doctors = {};
	const index = [];

	for ( const id of Object.keys( ref.doctors ) ) {
		doctors[ id ] = [ ref.doctors[ id ].state, ref.doctors[ id ].failed ];
	}

	for ( const [ key, bits ] of full && ref.keys ? ref.keys : [] ) {
		index.push( key + ':' + bits );
	}

	return {
		v: VERSION,
		t: ref.at,
		who: marker,
		url: restored ? ref.url : hash( ref.url ),
		w: [ ref.viewport.width, ref.viewport.height ],
		win: ref.window,
		s: ref.scroll,
		r: ref.ratio,
		in: [ !! ref.input.coarse, !! ref.input.hover ],
		html: classes( 'html' ),
		body: classes( 'body' ),
		d: ref.page.dialogs || 0,
		n: ref.count,
		doc: doctors,
		hid: hidden ? [ hidden.count, hidden.reach, 'html' === hidden.source ? 'html' : 'body' ] : null,
		f: ref.findings.map( ( x ) => ( {
			r: x.rule,
			t: x.title,
			v: x.severity,
			c: x.confidence,
			s: x.selector && x.selector.length <= 512 && STRUCTURE.test( x.selector ) ? x.selector : null,
			q: hashedName( x ),
			n: hashedName( x ) ? x.hs || hash( x.selector ) : null,
			u: x.unique,
			k: x.key || null,
			p: x.partner.element || x.partner.key || null !== x.partner.label ? other_( x.partner ) : null,
			o: x.contributors.slice( 0, 50 ).map( other_ ),
			x: 'number' === typeof x.excess ? x.excess : null,
			m: x.measure,
		} ) ),
		a: ref.arbitrated.map( ( x ) => ( { r: x.rule, b: x.by, k: x.key || null, h: nameOf( x ) } ) ),
		ids: full ? [ ...ref.ids ].slice( 0, 1e5 ).map( ( [ id, bits ] ) => [ restored ? id : hash( id ), bits ] ) : [],
		k: index.join( ',' ),
	};
}

/**
 * A stored record back as a reference, or why not.
 *
 * @param {string} text   The stored text.
 * @param {number} now    Date.now().
 * @param {string} marker This sign-in's marker ('' when there is none).
 * @return {Object} { ref } or { error: 'malformed'|'version'|'account'|'expired' }.
 */
export function unpack( text, now, marker ) {
	try {
		return restore( text.length <= MAX ? JSON.parse( text ) : null, now, marker );
	} catch {
		// Not JSON, or anything else unexpected: never thrown, never shown.
		return { error: 'malformed' };
	}
}

/**
 * A parsed record back as a reference, or why not.
 *
 * @param {*}      data   Parsed record.
 * @param {number} now    Date.now().
 * @param {string} marker This sign-in's marker.
 * @return {Object} { ref } or { error }.
 */
function restore( data, now, marker ) {
	if ( ! data || 'object' !== typeof data ) {
		return { error: 'malformed' };
	}

	if ( VERSION !== data.v ) {
		return { error: 'version' };
	}

	if ( ! MARKER.test( marker ) || marker !== data.who ) {
		return { error: 'account' };
	}

	if ( ! Number.isInteger( data.t ) || now - data.t > TTL || data.t - now > 60000 ) {
		return { error: 'expired' };
	}

	if ( ! RECORD( data ) ) {
		return { error: 'malformed' };
	}

	const keys = new Map();

	for ( const part of data.k ? data.k.split( ',' ) : [] ) {
		const at = part.indexOf( ':' );

		keys.set( part.slice( 0, at ), +part.slice( at + 1 ) );
	}

	const doctors = {};

	for ( const id of Object.keys( data.doc ) ) {
		doctors[ id ] = { title: id, state: data.doc[ id ][ 0 ], failed: data.doc[ id ][ 1 ] };
	}

	// A related element or contributor kept as a hash: '' is "an element
	// stored without its name", null is "none".
	const unnamed = ( x ) => ( { element: null, selector: null, label: x ? '' : null, kind: null, unique: false, key: x ? x.k : null, hs: x ? x.h : null } );

	return {
		ref: {
			restored: true,
			indexed: !! data.k,
			at: data.t,
			url: data.url,
			viewport: { width: data.w[ 0 ], height: data.w[ 1 ] },
			window: data.win,
			scroll: data.s,
			ratio: data.r,
			input: { coarse: data.in[ 0 ], hover: data.in[ 1 ] },
			page: { html: data.html, body: data.body, dialogs: data.d },
			count: data.n,
			doctors,
			hidden: data.hid ? { count: data.hid[ 0 ], reach: data.hid[ 1 ], source: data.hid[ 2 ] } : null,
			findings: data.f.map( ( x ) => ( {
				rule: x.r,
				doctor: x.r.split( '.' )[ 0 ],
				title: x.t,
				severity: x.v,
				confidence: x.c,
				page: /^viewport\.(scroll|clipped|scroll-lock)$/.test( x.r ),
				element: null,
				selector: x.s,
				// A hashed name is named again from the live page when the
				// element is found there (prepare()); until then, by its tag.
				label: x.s || ( x.q && ( '#' === x.q[ 0 ] ? '#…' : x.q[ 0 ] + '.…' ) ),
				kind: x.q ? ( '#' === x.q[ 0 ] ? 'id' : 'class' ) : kindOf( x.s ),
				q: x.q,
				hs: x.n,
				unique: x.u,
				key: x.k,
				partner: unnamed( x.p ),
				contributors: x.o.map( unnamed ),
				excess: x.x,
				measure: x.m,
				finding: null,
			} ) ),
			arbitrated: data.a.map( ( x ) => ( { ...unnamed( x ), rule: x.r, by: x.b } ) ),
			facts: new WeakMap(),
			ids: new Map( data.ids ),
			keys,
		},
	};
}

/**
 * The tab's storage, or null where the browser refuses it.
 *
 * @return {Storage|null} Storage.
 */
function area() {
	try {
		const store = window.sessionStorage;

		store.getItem( SLOT );

		return store;
	} catch {
		return null;
	}
}

/**
 * Saves the reference, replacing whatever the slot held. Without the element
 * index when the whole would pass the cap (or the reference has none); not at
 * all when even that does, or the storage refuses it - and then the slot is
 * emptied, so an older Before is never restored in place of this one.
 *
 * @param {Object} ref    Kept or restored reference.
 * @param {string} marker This sign-in's marker.
 * @return {string} 'saved', 'reduced', 'large', 'quota', 'unavailable' or 'account'.
 */
export function save( ref, marker ) {
	const store = area();

	if ( ! store ) {
		return 'unavailable';
	}

	if ( ! MARKER.test( marker ) ) {
		forget();

		return 'account';
	}

	let status = 'large';

	// More findings than a record may hold cannot be kept in part: a finding
	// left out would read as Newly detected after the reload.
	if ( ref.findings.length > 2000 || ref.arbitrated.length > 2000 ) {
		forget();

		return 'large';
	}

	for ( const full of ref.indexed ? [ true, false ] : [ false ] ) {
		const text = JSON.stringify( pack( ref, marker, full ) );

		if ( text.length <= MAX ) {
			try {
				store.setItem( SLOT, text );

				return full ? 'saved' : 'reduced';
			} catch {
				// Full: another script of this site may hold most of it.
				status = 'quota';
			}
		}
	}

	forget();

	return status;
}

/**
 * Reads the stored reference for this page. A record that is malformed, from
 * another version, from another sign-in or expired is removed; one for
 * another page of the site is left for it, and its evidence is not read here.
 *
 * @param {string} url    This page's address.
 * @param {number} now    Date.now().
 * @param {string} marker This sign-in's marker.
 * @return {Object} { ref } | { error } | { other: at } | {} when there is none.
 */
export function load( url, now, marker ) {
	const store = area();
	const text = store && store.getItem( SLOT );

	if ( ! text ) {
		return {};
	}

	const out = unpack( text, now, marker );

	if ( out.error ) {
		forget();

		return out;
	}

	return out.ref.url === hash( url.split( '#' )[ 0 ] ) ? out : { other: out.ref.at };
}

/** Removes the stored reference. */
export function forget() {
	const store = area();

	if ( store ) {
		store.removeItem( SLOT );
	}
}
