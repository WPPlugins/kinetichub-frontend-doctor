/**
 * Compare (1.1.0 M4e and M4f): the fifth lazy bundle, khfd-compare.js.
 *
 * Loaded by the runtime the first time somebody presses Compare, or when
 * Frontend Doctor opens in a tab that kept a Before - and never otherwise.
 * It scans nothing: it keeps one completed scan as a reference and compares
 * a later scan with it, through one core (core.js), for one of two purposes:
 *
 * - **Screen widths** (M4e): the administrator changes the width (resize the
 *   window, device mode, a rotated phone) and Rescans.
 * - **Verify a fix** (M4f): the reference is Before; the administrator fixes
 *   something by hand, anywhere, then Rescans, or reloads the page. Only the
 *   width may not change. Before can be kept through a reload in this tab's
 *   sessionStorage, if the administrator asks for it. What only a
 *   verification needs - that store and its sentences - is a bundle of its
 *   own, khfd-verify.js, loaded from here when it is chosen (verify.js).
 *
 * Why the current tab and not a frame. The M4e gate measured a same-origin
 * frame that loads the page again at a chosen width, and it worked; but a
 * second authenticated page load can have effects on the server (a view
 * counted, a cart or checkout recalculated), so it is not shipped
 * (docs/responsive-1.1.0.md §14). Nothing here loads a page or sends a
 * request; a reload is always the administrator's own.
 *
 * Nothing rescans by itself. Resizing marks the current scan stale (the
 * runtime's own rule), and the comparison waits for an explicit Rescan.
 */

import css from './compare.css';
import { STRINGS } from './strings.js';
import { observe, keep, compare, index, prepare, job, hash, kindOf, nameOf, STATUS } from './core.js';

/** Verification statuses, in the order they are presented. */
const VSTATUS = [ 'still', 'changed', 'contributor', 'gone', 'new', 'not-rendered', 'unmatched', 'incomparable' ];

/** A verification status's sentence: the last three are the shared ones. */
const VKEY = { 'not-rendered': 'cmp.s.not-rendered', unmatched: 'cmp.s.unmatched', incomparable: 'cmp.s.incomparable' };

/** How long a kept Before lasts, for the sentence that says until when. */
const TTL = 60 * 60 * 1000;

/**
 * A row's status, as a verification says it. A matched row is "changed
 * measurement" when the check's assessment (severity, confidence) or what it
 * measured (the overflow, the rule's measure) moved; "changed contributor"
 * when only the elements involved did; "still detected" otherwise.
 *
 * @param {Object} row Row.
 * @return {string} Status.
 */
function vstatus( row ) {
	const c = row.changes;

	if ( 'both' === row.status ) {
		if ( c.severity || c.confidence || c.excess || c.measure ) {
			return 'changed';
		}

		return c.partner || ( c.contributors && ( c.contributors.gone.length || c.contributors.added.length ) ) ? 'contributor' : 'still';
	}

	return { 'not-detected': 'gone', 'only-current': 'new' }[ row.status ] || row.status;
}

/**
 * A time of day, hours and minutes. Not toLocaleTimeString(): its first call
 * initialises Intl, which cost 22-24 ms of the capture in two engines.
 *
 * @param {number} at Time.
 * @return {string} Text.
 */
function clock( at ) {
	const date = new Date( at );

	return date.getHours() + ':' + ( '0' + date.getMinutes() ).slice( -2 );
}

/**
 * Creates the comparison.
 *
 * @param {Object} options { host, panel, strings, version, marker, kept, engine, rescan, show, inspect }.
 * @return {Object} The controller.
 */
export function createCompare( options ) {
	const { host, panel, strings, engine } = options;
	const { t, px, number } = strings;
	const { make, button } = panel.ui;
	const marker = options.marker || '';

	strings.extend( STRINGS );

	const style = host.append( make( 'style', '', css ) );
	const section = make( 'section', 'khfd-cmp' );
	const head = make( 'div', 'khfd-cmp__head' );
	const title = make( 'h3', 'khfd-cmp__title', t( 'cmp.title' ) );
	const end = button( 'khfd-button khfd-cmp__end', t( 'cmp.end' ) );
	const purposes = make( 'div', 'khfd-modebar khfd-cmp__purpose' );
	const content = make( 'div', 'khfd-cmp__content' );
	const manual = document.createElement( 'textarea' );

	title.id = 'khfd-cmp-title';
	title.tabIndex = -1;
	section.setAttribute( 'aria-labelledby', title.id );
	end.setAttribute( 'data-do', 'end' );
	purposes.setAttribute( 'role', 'group' );
	purposes.setAttribute( 'aria-label', t( 'cmp.purpose' ) );

	// The panel's own segmented control (Scan page | Inspect element), so
	// the pressed purpose reads the same way the pressed mode does.
	for ( const key of [ 'widths', 'verify' ] ) {
		const node = purposes.appendChild( button( 'khfd-mode', t( 'cmp.p.' + key ) ) );

		node.setAttribute( 'data-do', 'purpose' );
		node.setAttribute( 'data-purpose', key );
	}

	manual.className = 'khfd-copy-manual khfd-mono';
	manual.readOnly = true;
	manual.hidden = true;
	head.appendChild( title );
	head.appendChild( end );
	section.appendChild( head );
	section.appendChild( purposes );
	section.appendChild( content );
	section.appendChild( manual );

	let opened = false;
	let state = null;
	let session = null;
	let reference = null;
	let referenceSession = null;
	let current = null;
	let result = null;
	let purpose = 'widths';
	// "Keep Before if this page reloads": off until ticked.
	let keeping = false;
	// What became of keeping it: a vfy.saved.* key, or ''.
	let saved = '';
	// Whether the slot holds this comparison's Before (and not another page's).
	let mine = false;
	// A sentence about a kept Before that is not shown here, or ''.
	let notice = '';
	// The identity work in progress (indexing, resolving), cancellable.
	let work = null;
	// While Before is being indexed to be kept: saves it without the index.
	let finishSaving = null;
	let comparing = false;
	// khfd-verify.js: its loading, its store and its sentences, once loaded.
	let verifyLoad = null;
	let store = null;
	let vstrings = {};
	let failed = false;
	const expanded = new Set();

	const verify = () => 'verify' === purpose;
	// The verification's own sentence where it has one, else the shared one.
	const v = ( key ) => ( verify() && vstrings[ 'vfy' + key.slice( 3 ) ] ? 'vfy' + key.slice( 3 ) : key );
	const label = ( row ) => ( verify() ? vstatus( row ) : row.status );
	const statusText = ( status ) => t( verify() ? VKEY[ status ] || 'vfy.s.' + status : 'cmp.s.' + status );

	/**
	 * Loads Verify a fix (khfd-verify.js), once, from beside this file, and
	 * hands it the core's identity helpers.
	 *
	 * @return {Promise<Object>} The store.
	 */
	function loadVerify() {
		if ( ! verifyLoad ) {
			const url = new URL( 'khfd-verify.js', import.meta.url );

			url.search = new URL( import.meta.url ).search;
			verifyLoad = import( url.href ).then( ( module ) => {
				vstrings = module.VSTRINGS;
				strings.extend( vstrings );
				store = module.createStore( { hash, kindOf, nameOf } );

				return store;
			} );
			verifyLoad.catch( () => {
				verifyLoad = null;
			} );
		}

		return verifyLoad;
	}

	/**
	 * Reads the Before this tab kept, once: for this page it becomes the
	 * reference, and the comparison opens on Verify a fix; for another page
	 * it stays where it is, and its evidence is not read here. Anything
	 * unusable is removed, and said when Verify a fix is shown.
	 */
	function restore() {
		const stored = store.load( window.location.href, Date.now(), marker );

		if ( stored.ref ) {
			purpose = 'verify';
			reference = stored.ref;
			keeping = mine = true;
			saved = reference.indexed ? 'saved' : 'reduced';

			// The scan may have finished while this bundle loaded.
			if ( state && 'complete' === state.state ) {
				run();
			}
		} else if ( stored.error ) {
			notice = t( 'vfy.lost.' + stored.error );
		} else if ( stored.other ) {
			notice = t( 'vfy.lost.other', clock( stored.other ) );
		}
	}

	// The runtime found a kept Before in this tab.
	const ready = options.kept ? loadVerify().then( restore, () => {} ) : Promise.resolve();

	/**
	 * Stops the identity work in progress, if any.
	 */
	function stop() {
		if ( work ) {
			work.cancel();
			work = null;
		}

		finishSaving = null;
		comparing = false;
	}

	/**
	 * Drops the reference and everything compared with it. The stored Before
	 * goes too, when it is this comparison's.
	 */
	function drop() {
		stop();
		reference = referenceSession = current = result = null;
		expanded.clear();

		if ( mine ) {
			store.forget();
		}

		mine = false;
		saved = '';
	}

	/** What the controls do, by data-do. */
	const actions = {
		end: () => finish(),
		capture,
		clear() {
			drop();
			render();
			panel.announce( t( v( 'cmp.cleared' ) ) );
		},
		rescan: () => options.rescan(),
		copy,
		keep() {
			keeping = ! keeping;

			if ( ! keeping ) {
				stop();

				if ( mine ) {
					store.forget();
				}

				mine = false;
				saved = '';
			} else if ( reference ) {
				// The scan Before came from is still the current one: its
				// snapshot can be indexed now. After a Rescan it cannot, and
				// Before is kept without the index.
				persist( session === referenceSession && state && state.snapshot ? observe( state ) : null );
			}

			render();
		},
		purpose( which ) {
			if ( which === purpose ) {
				return Promise.resolve();
			}

			// One reference serves one purpose: switching starts over.
			drop();
			keeping = failed = false;

			return ( 'verify' === which ? loadVerify() : Promise.resolve() ).then(
				() => {
					purpose = which;
					render();
				},
				() => {
					failed = true;
					render();
				}
			);
		},
		more( i ) {
			if ( ! expanded.delete( i ) ) {
				expanded.add( i );
			}

			render();
		},
		show: ( i ) => options.show( result.rows[ i ].cur.finding ),
		inspect: ( i ) => options.inspect( target( result.rows[ i ] ) ),
	};

	// One listener, on a node of our own: it goes when the section goes.
	section.addEventListener( 'click', ( event ) => {
		const trigger = event.target.closest( '[data-do]' );

		if ( trigger && section.contains( trigger ) && 'true' !== trigger.getAttribute( 'aria-disabled' ) ) {
			actions[ trigger.getAttribute( 'data-do' ) ]( trigger.getAttribute( 'data-purpose' ) || parseInt( trigger.getAttribute( 'data-index' ), 10 ) );
		}
	} );

	/**
	 * The element a row's Inspect element opens: the current finding's, or
	 * the element the reference's finding was found on in this scan. Never
	 * one that is only known from the reference.
	 *
	 * @param {Object} row Row.
	 * @return {Element|null} Element.
	 */
	function target( row ) {
		const element = row.cur ? row.cur.element : row.element;

		return element && element.isConnected ? element : null;
	}

	/**
	 * Whether the current scan can be the reference, or why not.
	 *
	 * @return {string} '' when it can, else a string key.
	 */
	function notCapturable() {
		if ( ! state || 'failed' === state.state ) {
			return 'cmp.failed';
		}

		if ( 'complete' !== state.state ) {
			return 'cmp.notReady';
		}

		return state.stale ? 'cmp.staleScan' : '';
	}

	/**
	 * Keeps the current scan as the reference: what its snapshot measured, as
	 * it measured it. Kept through a reload too, when that was asked for.
	 */
	function capture() {
		if ( notCapturable() ) {
			return;
		}

		const side = observe( state );

		stop();
		expanded.clear();
		reference = keep( side );
		referenceSession = session;
		current = result = null;
		notice = saved = '';

		if ( verify() && keeping ) {
			persist( side );
		}

		render();
		panel.announce( t( v( 'cmp.captured' ), verify() ? clock( reference.at ) : size( reference ) ) );
	}

	/**
	 * Keeps Before in this tab's storage. A Before in memory is first indexed
	 * by position and attributes, in slices, from its scan's snapshot (`side`)
	 * when that snapshot is still there.
	 *
	 * @param {Object|null} side The observed scan Before came from, or null.
	 */
	function persist( side ) {
		const ref = reference;
		const keepIt = () => {
			saved = store.save( ref, marker );
			mine = 'saved' === saved || 'reduced' === saved;
		};

		if ( ref.restored || ref.indexed || ! side ) {
			keepIt();

			return;
		}

		stop();
		saved = 'saving';
		work = job();
		// Cut short (a Rescan before the index was done): kept without it.
		finishSaving = keepIt;
		index( side, work ).then( ( done ) => {
			if ( done && ref === reference ) {
				ref.keys = side.keys;
				ref.indexed = true;

				// The kept findings are copies: they take their keys from
				// the same elements.
				const stamp = ( x ) => ( x.key = ( x.element && side.keyOf.get( x.element ) ) || null );

				for ( const item of ref.findings ) {
					[ item, item.partner, ...item.contributors ].forEach( stamp );
				}

				ref.arbitrated.forEach( stamp );

				work = null;
				keepIt();
				render();
			}
		} );
	}

	/**
	 * Leaves the comparison: the reference is dropped, from storage too, and
	 * the entry control comes back.
	 */
	function finish() {
		drop();
		keeping = opened = false;
		purpose = 'widths';
		section.remove();
		panel.compareSlot.appendChild( panel.compareOpen );
		panel.compareOpen.focus( { preventScroll: true } );
	}

	/**
	 * Copies the report.
	 */
	async function copy() {
		const text = reportText();
		const fallback = 'manual' === ( await engine.copy( text ) );

		manual.value = fallback ? text : '';
		manual.hidden = ! fallback;
		manual.setAttribute( 'aria-label', t( v( 'cmp.field' ) ) );
		panel.announce( t( fallback ? 'report.manual' : v( 'cmp.copied' ) ) );
	}

	/**
	 * A side's size, as CSS pixels.
	 *
	 * @param {Object} side Side, or the scan context.
	 * @return {string} Text.
	 */
	function size( side ) {
		return t( 'cmp.size', number( side.viewport.width ), number( side.viewport.height ) );
	}

	/**
	 * A side's input, in words.
	 *
	 * @param {Object} side { ratio, input }.
	 * @return {string} Text.
	 */
	function input( side ) {
		const i = side.input || {};

		return [ t( 'cmp.ratio', number( side.ratio || 1 ) ), t( i.coarse ? 'cmp.coarse' : 'cmp.fine' ), t( i.hover ? 'cmp.hover' : 'cmp.noHover' ) ].join( ' · ' );
	}

	/**
	 * A side's measured viewport and input, in one line.
	 *
	 * @param {Object} side { viewport, ratio, input }.
	 * @return {string} Text.
	 */
	function facts( side ) {
		return size( side ) + ' · ' + input( side );
	}

	/**
	 * The hidden-overflow page fact of a side (R8): context, never a finding.
	 *
	 * @param {Object} side Side.
	 * @return {string} Text, or ''.
	 */
	function hidden( side ) {
		const fact = side.hidden;

		return fact && fact.count && fact.reach > 0 ? t( 'cmp.hidden', px( fact.reach ), fact.source || 'body' ) : '';
	}

	/**
	 * The current scan as a side, for display only.
	 *
	 * @return {Object|null} { viewport, ratio, input, hidden }.
	 */
	function here() {
		const context = state && state.context;

		return context ? { viewport: context.viewport, ratio: context.devicePixelRatio, input: context.input, hidden: ( state.facts || {} ).viewport } : null;
	}

	/**
	 * A check's name. A Before restored after a reload keeps the Doctor, not
	 * its name, which this scan has.
	 *
	 * @param {Object} item Item.
	 * @return {string} Name.
	 */
	function check( item ) {
		const doctor = state && state.doctors.find( ( d ) => d.id === item.doctor );

		return item.check || ( doctor ? doctor.title : item.doctor );
	}

	/**
	 * What one side says about a row.
	 *
	 * @param {Object|null} item Item.
	 * @return {string} Text.
	 */
	function verdict( item ) {
		return item ? t( 'severity.' + item.severity ) + ' · ' + t( 'confidence.' + item.confidence ) : t( 'cmp.none' );
	}

	/**
	 * Why a row has its status, in one line: the line a row always shows.
	 *
	 * @param {Object} row Row.
	 * @return {string} Text, or ''.
	 */
	function why( row ) {
		const item = row.cur || row.ref;

		switch ( row.status ) {
			case 'not-detected':
				return t( 'cmp.r.nd.' + row.reason, check( item ) );
			case 'only-current':
				return t( 'cmp.r.only.' + row.reason, check( item ) );
			case 'not-rendered':
				return t( 'cmp.r.' + row.reason + ( row.ref ? '.cur' : '.ref' ) );
			case 'both': {
				if ( ! verify() ) {
					return '';
				}

				// A changed assessment is not a changed measurement: the line
				// says which of the two moved.
				const status = vstatus( row );
				const lines = changes( row );
				const measured = lines.filter( ( line ) => line[ 0 ] ).map( ( line ) => line[ 1 ] );

				if ( 'changed' === status ) {
					return measured.length ? t( 'vfy.r.measured', measured.join( '; ' ) ) : t( 'vfy.r.assessed', lines.filter( ( line ) => 'a' === line[ 2 ] ).map( ( line ) => line[ 1 ] ).join( '; ' ) );
				}

				return t( 'vfy.r.' + status );
			}
		}

		if ( 'arbitrated' === row.reason ) {
			const there = row.ref ? current : reference;
			const by = there && there.findings.find( ( other ) => other.rule === row.by );

			return t( 'cmp.r.arbitrated', by ? by.title : row.by || '-' );
		}

		return t( 'cmp.r.' + row.reason, check( item ) );
	}

	/**
	 * A row's technical evidence: how it was matched, what each side found,
	 * and what changed. Behind the row's Technical details; the report says
	 * the same lines in full.
	 *
	 * @param {Object} entry Row.
	 * @return {Array<string>} Lines.
	 */
	function details( entry ) {
		return [
			entry.match && 'page' !== entry.match && t( 'cmp.m.' + entry.match ),
			t( 'cmp.at', t( v( 'cmp.reference' ) ), verdict( entry.ref ) ),
			t( 'cmp.at', t( v( 'cmp.here' ) ), verdict( entry.cur ) ),
			...changes( entry ).map( ( line ) => line[ 1 ] ),
		].filter( Boolean );
	}

	/**
	 * What differs in a matched row, as [measured, text, kind]: measured is
	 * true for a value the check measured, kind 'a' marks the assessment.
	 *
	 * @param {Object} row Row.
	 * @return {Array<Array>} Lines.
	 */
	function changes( row ) {
		const c = row.changes;
		const lines = [];
		const names = ( list ) => {
			const unnamed = list.filter( ( name ) => '' === name ).length;

			return list
				.filter( Boolean )
				.concat( unnamed ? [ t( 'cmp.c.unnamed', number( unnamed ) ) ] : [] )
				.join( ', ' );
		};

		if ( ! c ) {
			return lines;
		}

		if ( c.measure ) {
			const rule = row.ref.rule.split( '.' )[ 0 ];
			const unit = ( value ) => ( 'floating' === rule ? number( value ) + '%' : px( value ) );

			lines.push( [ true, t( 'cmp.c.' + rule, unit( c.measure[ 0 ] ), unit( c.measure[ 1 ] ) ) ] );
		}

		if ( c.excess ) {
			lines.push( [ true, t( 'cmp.c.excess', px( c.excess[ 0 ] ), px( c.excess[ 1 ] ) ) ] );
		}

		if ( c.severity ) {
			lines.push( [ false, t( 'cmp.c.severity', t( 'severity.' + c.severity[ 0 ] ), t( 'severity.' + c.severity[ 1 ] ) ), 'a' ] );
		}

		if ( c.confidence ) {
			lines.push( [ false, t( 'cmp.c.confidence', t( 'confidence.' + c.confidence[ 0 ] ), t( 'confidence.' + c.confidence[ 1 ] ) ), 'a' ] );
		}

		if ( c.partner ) {
			lines.push( [ false, t( 'cmp.c.partner', names( [ c.partner[ 0 ] ] ) || '-', names( [ c.partner[ 1 ] ] ) || '-' ) ] );
		}

		for ( const key of [ 'same', 'gone', 'added' ] ) {
			if ( c.contributors && c.contributors[ key ].length ) {
				lines.push( [ false, t( 'cmp.c.' + key, names( c.contributors[ key ] ) ) ] );
			}
		}

		return lines;
	}

	/**
	 * The page-state notes, as lines.
	 *
	 * @return {Array<string>} Lines.
	 */
	function notes() {
		const n = result.notes;
		const lines = [];
		const add = ( key, ...args ) => lines.push( t( key, ...args ) );

		if ( n.reloaded ) {
			add( 'vfy.n.reloaded', clock( reference.at ) );
		}

		if ( n.sameWidth && ! verify() ) {
			add( 'cmp.n.same', px( reference.viewport.width ) );
		}

		if ( n.scrollbar ) {
			add( 'vfy.n.scrollbar', px( n.scrollbar[ 0 ] ), px( n.scrollbar[ 1 ] ) );
		}

		if ( n.height ) {
			add( 'vfy.n.height', px( n.height[ 0 ] ), px( n.height[ 1 ] ) );
		}

		if ( n.scroll ) {
			add( 'vfy.n.scroll', px( n.scroll[ 0 ] ), px( n.scroll[ 1 ] ) );
		}

		if ( n.input ) {
			add( 'vfy.n.input', input( reference ), input( current ) );
		}

		if ( n.classes.length ) {
			add( 'cmp.n.classes', n.classes.join( ' ' ) );
		}

		if ( n.removed ) {
			add( 'vfy.n.removed', number( n.removed ) );
		}

		if ( n.dialogs ) {
			add( 'cmp.n.dialogs', number( n.dialogs[ 0 ] ), number( n.dialogs[ 1 ] ) );
		}

		if ( n.rebuilt >= 10 ) {
			add( 'cmp.n.rebuilt', number( n.rebuilt ) + '%' );
		}

		for ( const side of [ 'ref', 'cur' ] ) {
			if ( n[ side ] ) {
				add( 'cmp.n.' + side, n[ side ] );
			}
		}

		return lines;
	}

	/**
	 * Where the workflow is, as one sentence.
	 *
	 * @return {string} Text.
	 */
	function guide() {
		if ( ! reference ) {
			return t( notCapturable() || v( 'cmp.step1' ) );
		}

		if ( ! state || 'checking' === state.state || 'waiting' === state.state ) {
			return t( 'cmp.checking' );
		}

		if ( 'failed' === state.state ) {
			return t( 'cmp.failed' );
		}

		if ( state.stale ) {
			return t( v( 'cmp.resized' ), px( state.stale.to ), px( reference.viewport.width ) );
		}

		if ( comparing ) {
			return t( 'vfy.comparing' );
		}

		if ( session === referenceSession ) {
			return t( v( 'cmp.step2' ) );
		}

		return result && ! result.comparable ? t( { address: 'cmp.address', width: 'vfy.width' }[ result.reason ] ) : '';
	}

	/**
	 * Whether there is a comparison to show now.
	 *
	 * @return {boolean} Whether.
	 */
	function showing() {
		return !! result && result.comparable && !! state && ! state.stale && 'complete' === state.state && session === current.session;
	}

	/**
	 * Builds the section's content again from the state.
	 *
	 * Small, and only while the section is open. A control that had focus is
	 * focused again by what it does, so a rebuild does not drop the reader.
	 *
	 * The order puts the results first once there are any: the sides, the
	 * guide and the one action that moves the workflow on, then the counts,
	 * notes and rows, then everything else in one row.
	 */
	function render() {
		if ( ! opened ) {
			return;
		}

		const focused = host.root.activeElement;
		const was = focused && content.contains( focused ) ? focused.getAttribute( 'data-do' ) + ( focused.getAttribute( 'data-index' ) || '' ) : null;
		const add = ( parent, tag, className, text ) => parent.appendChild( make( tag, className, text ) );
		const control = ( parent, key, text, primary, i ) => {
			const node = parent.appendChild( button( 'khfd-button' + ( primary ? ' khfd-button--primary' : '' ), text ) );

			node.setAttribute( 'data-do', key );

			if ( undefined !== i ) {
				node.setAttribute( 'data-index', String( i ) );
			}

			return node;
		};
		const keepBox = ( parent ) => {
			// Kept through a reload only when asked, every time: off by default.
			const box = control( parent, 'keep', t( 'vfy.keep' ) );

			box.setAttribute( 'role', 'checkbox' );
			box.setAttribute( 'aria-checked', String( keeping ) );
		};

		content.textContent = '';

		for ( const node of purposes.children ) {
			node.setAttribute( 'aria-pressed', String( node.getAttribute( 'data-purpose' ) === purpose ) );
		}

		if ( ! reference ) {
			add( content, 'p', 'khfd-cmp__lead', t( v( 'cmp.lead' ) ) );
		}

		if ( verify() && notice && ! reference ) {
			add( content, 'p', 'khfd-cmp__notice', notice );
		}

		if ( failed ) {
			add( content, 'p', 'khfd-cmp__notice', t( 'cmp.verifyFailed' ) );
		}

		const sides = add( content, 'dl', 'khfd-rows khfd-cmp__sides' );
		const now = here();

		for ( const [ key, side ] of [ [ 'cmp.reference', reference ], [ 'cmp.here', now ] ] ) {
			if ( side ) {
				add( sides, 'dt', 'khfd-rows__label', t( v( key ) ) );
				add( sides, 'dd', 'khfd-rows__value', ( side === reference && verify() ? t( 'vfy.time', clock( side.at ) ) + ' · ' : '' ) + facts( side ) + ( hidden( side ) ? '. ' + hidden( side ) : '' ) );
			}
		}

		if ( reference && verify() ) {
			add( content, 'p', 'khfd-cmp__kept', t( 'vfy.saved.' + ( saved || 'memory' ), clock( reference.at + TTL ) ) );
		}

		const text = guide();

		if ( text ) {
			add( content, 'p', 'khfd-cmp__guide', text );
		}

		const first = add( content, 'div', 'khfd-actions' );

		if ( ! reference ) {
			control( first, 'capture', t( v( 'cmp.capture' ) ), true ).setAttribute( 'aria-disabled', String( !! notCapturable() ) );

			if ( verify() ) {
				keepBox( first );
			}
		} else if ( state && state.stale ) {
			control( first, 'rescan', t( 'panel.rescan' ), true );
		}

		if ( showing() ) {
			results( content, add, control );
		}

		if ( reference ) {
			const rest = add( content, 'div', 'khfd-actions' );

			if ( showing() ) {
				control( rest, 'copy', t( v( 'cmp.copy' ) ), true );
			}

			if ( session !== referenceSession ) {
				control( rest, 'capture', t( v( 'cmp.replace' ) ) ).setAttribute( 'aria-disabled', String( !! notCapturable() ) );
			}

			if ( verify() ) {
				keepBox( rest );
			}

			control( rest, 'clear', t( v( 'cmp.clear' ) ) );
		}

		if ( ! first.firstChild ) {
			first.remove();
		}

		add( content, 'p', 'khfd-cmp__note', t( v( 'cmp.scripts' ) ) );

		if ( was ) {
			const again = [ ...section.querySelectorAll( '[data-do]' ) ].find( ( node ) => node.getAttribute( 'data-do' ) + ( node.getAttribute( 'data-index' ) || '' ) === was );

			( again || title ).focus( { preventScroll: true } );
		}
	}

	/**
	 * The comparison itself: how many of each status, the page-state notes,
	 * one row per finding, and the standing limitation.
	 *
	 * @param {HTMLElement} parent  Where.
	 * @param {Function}    add     Adds an element.
	 * @param {Function}    control Adds a control.
	 */
	function results( parent, add, control ) {
		const counts = [];

		for ( const status of verify() ? VSTATUS : STATUS ) {
			const n = result.rows.filter( ( row ) => label( row ) === status ).length;

			if ( n ) {
				counts.push( statusText( status ) + ': ' + number( n ) );
			}
		}

		// One line, so that on a phone the rows start near the top.
		if ( counts.length ) {
			add( parent, 'p', 'khfd-cmp__counts', counts.join( ' · ' ) );
		}

		const lines = notes();

		if ( lines.length ) {
			const list = add( parent, 'ul', 'khfd-cmp__notes' );

			for ( const line of lines ) {
				add( list, 'li', '', line );
			}
		}

		if ( ! result.rows.length ) {
			add( parent, 'p', 'khfd-cmp__guide', t( 'cmp.empty' ) );
		}

		const list = add( parent, 'ol', 'khfd-cmp__rows' );

		result.rows.forEach( ( entry, i ) => {
			const item = entry.cur || entry.ref;
			const li = add( list, 'li', 'khfd-finding' );
			const reason = why( entry );

			li.setAttribute( 'data-severity', item.severity );
			li.setAttribute( 'data-status', label( entry ) );
			li.setAttribute( 'data-rule', item.rule );
			li.setAttribute( 'data-match', entry.match || '' );
			add( li, 'p', 'khfd-cmp__status', statusText( label( entry ) ) );
			add( li, 'h4', 'khfd-finding__title', item.title );

			if ( item.label ) {
				add( li, 'code', 'khfd-mono khfd-finding__element', item.label );
			}

			if ( reason ) {
				add( li, 'p', 'khfd-cmp__why', reason );
			}

			const row = add( li, 'div', 'khfd-actions' );

			// Show Elements for a current finding; Inspect element for an
			// element this scan measured.
			if ( entry.cur && entry.cur.finding && 'none' !== entry.cur.finding.visualization ) {
				control( row, 'show', t( 'card.show' ), false, i );
			}

			if ( target( entry ) ) {
				control( row, 'inspect', t( 'mode.inspect' ), false, i );
			}

			// The technical evidence, behind the row's own toggle.
			const toggle = control( li, 'more', t( 'card.details' ), false, i );
			const open = expanded.has( i );

			toggle.className = 'khfd-details-toggle';
			toggle.setAttribute( 'aria-expanded', String( open ) );

			if ( open ) {
				const box = add( li, 'div', 'khfd-details' );

				for ( const line of details( entry ) ) {
					add( box, 'p', '', line );
				}
			}
		} );

		add( parent, 'p', 'khfd-cmp__note', t( v( 'cmp.limit' ) ) );
	}

	/**
	 * The report, as Markdown: the Responsive Comparison Report, or the
	 * Verification Report.
	 *
	 * The same privacy contract as Copy Report: the address through safeUrl(),
	 * elements as selectors, measurements and our own sentences; no page
	 * text, no form value. Each row is fenced, because selectors are the
	 * page's own identifiers.
	 *
	 * @return {string} Markdown.
	 */
	function reportText() {
		const now = here();
		const lines = [
			'# ' + t( v( 'cmp.report' ) ),
			'',
			'- ' + t( 'report.page' ) + ': ' + engine.safeUrl( window.location.href ),
			'- ' + t( 'cmp.at', t( v( 'cmp.reference' ) ), ( verify() ? t( 'vfy.time', clock( reference.at ) ) + ' · ' : '' ) + facts( reference ) ),
			'- ' + t( 'cmp.at', t( v( 'cmp.here' ) ), facts( now ) ),
		];

		if ( verify() ) {
			lines.push( '- ' + t( 'vfy.saved.' + ( saved || 'memory' ), clock( reference.at + TTL ) ) );
		}

		for ( const side of [ reference, now ] ) {
			if ( hidden( side ) ) {
				lines.push( '- ' + hidden( side ) );
			}
		}

		lines.push(
			'- ' + t( 'copy.product', options.version || '' ).trim(),
			'- ' + t( 'panel.adminNote' ),
			'',
			'## ' + t( 'cmp.report.read' ),
			'',
			'- ' + t( 'cmp.report.statuses', ( verify() ? VSTATUS : STATUS ).map( statusText ).join( '; ' ) ),
			'- ' + t( v( 'cmp.report.match' ) ),
			'- ' + t( v( 'cmp.limit' ) ),
			'- ' + t( v( 'cmp.scripts' ) ),
			'',
			'## ' + t( 'cmp.report.state' ),
			''
		);

		const state_ = notes();

		lines.push( ...( state_.length ? state_.map( ( line ) => '- ' + line ) : [ t( 'cmp.report.noState' ) ] ), '', '## ' + t( 'cmp.report.rows', number( result.rows.length ) ), '' );

		if ( ! result.rows.length ) {
			lines.push( t( 'cmp.empty' ), '' );
		}

		result.rows.forEach( ( entry, i ) => {
			const item = entry.cur || entry.ref;
			const body = [ why( entry ), ...details( entry ) ];

			lines.push( '### ' + number( i + 1 ) + '. ' + statusText( label( entry ) ) + ': ' + item.title, '', check( item ) + ' · `' + item.rule + '`', '', engine.fenced( [ item.label || '' ].concat( body ).join( '\n' ).trim() ), '' );
		} );

		lines.push( '---', '', t( 'report.privacy' ), '', t( 'report.share' ) );

		return lines.join( '\n' );
	}

	/**
	 * Compares the current scan with the reference. A reference restored
	 * after a reload first needs this scan indexed and its own selectors
	 * resolved here: that runs in cancellable slices, and the comparison
	 * follows.
	 */
	function run() {
		const saving = 'saving' === saved && finishSaving;

		stop();

		if ( saving ) {
			saving();
		}

		current = observe( state );
		current.session = session;

		if ( ! reference.restored ) {
			result = compare( reference, current, verify() );

			return;
		}

		const cur = current;
		const task = ( work = job() );

		result = null;
		comparing = true;
		index( cur, task )
			.then( ( done ) => done && prepare( reference, cur, task ) )
			.then( ( done ) => {
				if ( done && cur === current ) {
					work = null;
					comparing = false;
					result = compare( reference, cur, true );
					render();
				}
			} );
	}

	return {
		/** Opens the section in place of the entry control. */
		open() {
			if ( ! opened ) {
				opened = true;
				panel.compareOpen.remove();
				panel.compareSlot.appendChild( section );
				render();
			}

			title.focus( { preventScroll: true } );
		},

		/**
		 * After a reload, with a Before kept for this page: opens on Verify a
		 * fix. Otherwise nothing opens: another page's Before is not shown.
		 */
		resume() {
			return ready.then( () => reference && reference.restored && this.open() );
		},

		/**
		 * Follows the runtime's sessions. A scan that completes after the
		 * reference was captured is observed now, at the moment it finished,
		 * and compared once.
		 *
		 * @param {Object} next        Session state.
		 * @param {Object} nextSession The session it belongs to.
		 */
		update( next, nextSession ) {
			state = next;
			session = nextSession;

			if ( reference && session !== referenceSession && 'complete' === state.state && ( ! current || current.session !== session ) ) {
				run();
			}

			render();
		},

		/** The comparison now. For tests. */
		result: () => result,

		/** The rows as the verification labels them. For tests. */
		labels: () => ( result && result.comparable ? result.rows.map( label ) : null ),

		/** The reference. For tests. */
		reference: () => reference,

		/** Whether identity work is in progress. For tests. */
		busy: () => !! work,

		/** Chooses a purpose, 'widths' or 'verify'. Resolves when it is shown. For tests. */
		purpose: ( which ) => actions.purpose( which ),

		/** Ticks or unticks Keep Before if this page reloads. For tests. */
		keep: () => actions.keep(),

		capture,
		reportText,

		/** Takes everything down. Called when the scanner closes; a kept Before stays for the reload. */
		dispose() {
			stop();
			reference = referenceSession = current = result = state = session = null;
			opened = false;
			section.remove();
			style.remove();
		},
	};
}
