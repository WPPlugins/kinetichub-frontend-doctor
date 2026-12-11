/**
 * How components interact: the analysis (1.1.0 M4d).
 *
 * It starts from what the Inspector already measured (inspector/analysis.js)
 * and climbs a ladder that never skips a rung (docs/conflict-1.1.0.md §2):
 *
 *   symptom -> mechanism -> declarations -> attribution confidence ->
 *   components -> contribution -> interaction or possible conflict
 *
 * **Mechanisms** (the supported ones, §10): stacking order and stacking traps,
 * read from the card's own stacking explanation; a fixed box held by a
 * containing block; a sticky box in a scrollport that cannot scroll, with the
 * body/html overflow propagation; a responsive display: none that loses; a
 * clip by an ancestor's overflow; and, through a Scan finding on the element,
 * a scroll lock or a box wider than the screen. Anything else is
 * `no-mechanism`, and the stacking model's own refusals (3D, the top layer,
 * normal flow) stay refusals.
 *
 * **Declarations** are asked of the attribution engine (handed in, never
 * imported) with their role: intent (what a component declared it wants),
 * constraint (what defeats or limits it), enabler (what the constraint needs),
 * winner and loser (competition on one property).
 *
 * **The rule** (v2.1, decision E2, unchanged): a possible conflict is only a
 * structural defeat of one component's declared intent by CSS from another,
 * both shipped by a plugin, a theme or WordPress core. Competition (a higher
 * z-index, a losing display: none) is an interaction; the site's own CSS is
 * site design; anything unreadable, merged, ambiguous or undeclared ends the
 * analysis at `not-established` and no component is named as taking part.
 * Intent is never read from names, comments or reputation: only from a
 * declared value the browser measured not taking effect.
 *
 * **Order check** (§11.3): where a z-index decides the order, whether the
 * winner would still paint on top without it. Inferred from the same model,
 * never by removing anything.
 *
 * **Read-only.** getComputedStyle, getAnimations() and the attribution
 * engine's reads. Nothing on the page is changed, and nothing is tested: a
 * counterfactual exists only in the test harness (tests/lib/interaction-oracle.js).
 *
 * **Sliced.** One declaration is explained at a time, and the analysis
 * yields to the page whenever a slice has run long, so no step of it is a
 * long task; it stops at the next yield once it is superseded.
 */

/** Stacking reasons that name no property. */
const NOT_A_PROPERTY = /^(root|flex\/grid item)$/;

/** Owners whose component is shipped by a plugin, a theme or WordPress core. */
const SHIPPED = /^(plugin|theme|core)$/;

/** Thrown when a run is superseded. */
export const STOPPED = {};

/**
 * The ancestors of a node, through open shadow roots.
 *
 * @param {Element} node Element.
 * @return {Array<Element>} Ancestors, innermost first.
 */
function chain( node ) {
	const out = [];
	let n = node;

	while ( ( n = n.parentElement || ( n.parentNode && n.parentNode.host ) || null ) ) {
		out.push( n );
	}

	return out;
}

const style = ( node ) => getComputedStyle( node );
const zOf = ( s ) => ( 'auto' === s.zIndex ? null : parseInt( s.zIndex, 10 ) );
const positioned = ( s ) => 'static' !== s.position;

/**
 * The properties a stacking step's reasons name.
 *
 * @param {Array<string>} reasons From the stacking model: "position: relative + z-index: 1".
 * @return {Array<string>} Property names.
 */
const named = ( reasons ) =>
	reasons
		.flatMap( ( text ) => text.split( ' + ' ) )
		.map( ( text ) => text.split( ':' )[ 0 ].trim() )
		.filter( ( name ) => ! NOT_A_PROPERTY.test( name ) );

/**
 * The component an attribution owner belongs to.
 *
 *   plugin, theme, core  shipped by a plugin, a theme or WordPress core
 *   site                 the site's own design: Additional CSS, a child theme,
 *                        block settings, CSS a builder generated from this
 *                        page's settings
 *   merged               an optimized file or Global Styles: the original
 *                        component cannot be told
 *   ambiguous            inline CSS on a style handle: associated, not proven
 *   unknown              not identifiable: the style attribute, a <style>
 *                        without a known id, a constructed sheet, another site
 *
 * @param {Object|null} owner From owner.js.
 * @return {Object} { id, party, owner }: id is null where no component can be named.
 */
export function componentOf( owner ) {
	const kind = owner ? owner.kind : '';
	const c = ( id, party ) => ( { id, party, owner } );

	switch ( kind ) {
		case 'plugin':
			return c( 'plugin:' + owner.name, 'plugin' );
		case 'theme':
		case 'parent':
			return c( 'theme:' + owner.name, 'theme' );
		case 'blocks':
		case 'core':
			return c( 'core', 'core' );
		case 'child':
		case 'custom':
		case 'supports':
			return c( 'site:' + kind, 'site' );
		case 'generated':
			return c( 'site:generated:' + owner.name, 'site' );
		case 'handle':
			return owner.core ? c( 'core', 'core' ) : c( null, 'ambiguous' );
		case 'global':
		case 'globalBlock':
		case 'bundle':
		case 'cache':
			return c( null, 'merged' );
	}

	return c( null, 'unknown' );
}

/**
 * A box makes the containing block of its fixed descendants: the properties
 * that make it one.
 *
 * @param {CSSStyleDeclaration} s Computed style.
 * @return {Array<string>} Properties.
 */
function holds( s ) {
	const out = [ 'transform', 'translate', 'rotate', 'scale', 'perspective', 'filter', 'backdrop-filter' ].filter( ( p ) => {
		const v = s.getPropertyValue( p );

		return v && 'none' !== v;
	} );

	if ( /layout|paint|strict|content/.test( s.contain || '' ) ) {
		out.push( 'contain' );
	}

	if ( /transform|perspective|filter/.test( s.willChange || '' ) ) {
		out.push( 'will-change' );
	}

	if ( /size/.test( s.containerType || '' ) ) {
		out.push( 'container-type' );
	}

	return out;
}

/**
 * Whether a box is a scroll container. The body's overflow goes to the
 * viewport while the root's is visible.
 *
 * @param {Element} n Element.
 * @return {boolean} Whether it is.
 */
function scroller( n ) {
	const s = style( n );
	const clips = ( v ) => /hidden|auto|scroll/.test( v );

	if ( ! clips( s.overflowX ) && ! clips( s.overflowY ) ) {
		return false;
	}

	if ( n === document.body ) {
		const r = style( document.documentElement );

		return 'visible' !== r.overflowX || 'visible' !== r.overflowY;
	}

	return n !== document.documentElement;
}

/** The overflow longhands of a box that are not visible. */
const overflows = ( n ) => [ 'overflow-x', 'overflow-y' ].filter( ( p ) => 'visible' !== style( n ).getPropertyValue( p ) );

/**
 * Keeps a line unless it is a default the page could read in full: a derived
 * axis (overflow-x: hidden makes overflow-y compute to auto). A default at
 * Unknown may hide an unreadable rule, so it stays and ends the analysis
 * (v2.1, real RW11).
 *
 * @param {Object} l Line.
 * @return {boolean} Whether to keep it.
 */
const kept = ( l ) => 'default' !== l.status || 'unknown' === l.confidence;

/**
 * Whether an element or an ancestor has an animation running now.
 *
 * @param {Element} node Element.
 * @return {boolean} Whether it has.
 */
const animating = ( node ) => [ node, ...chain( node ) ].some( ( n ) => n.getAnimations && n.getAnimations().some( ( a ) => 'running' === a.playState && a.effect && a.effect.getComputedTiming().progress < 1 ) );

/**
 * Analyses one inspected element.
 *
 * @param {Object} m The Inspector's model.
 * @param {Object} x { explain, prime, data, label, yieldTask, slice, alive }:
 *                   the attribution engine's reader, its sliced first read,
 *                   the index it read, labels for elements, the scheduler,
 *                   and whether the run still stands.
 * @return {Promise<Object>} { mech, verdict }.
 */
export async function analyze( m, x ) {
	const memo = new WeakMap();
	const primed = new Set();
	let started = performance.now();

	/**
	 * One declaration the mechanism needs, attributed.
	 *
	 * @param {Element} el   Element.
	 * @param {string}  prop Property.
	 * @param {string}  role intent, constraint, enabler, winner or loser.
	 * @return {Promise<Object>} The line.
	 */
	async function line( el, prop, role ) {
		if ( performance.now() - started > x.slice ) {
			await x.yieldTask();
			started = performance.now();
		}

		if ( ! x.alive() ) {
			throw STOPPED;
		}

		// The element's blocks, read in slices before the first explain().
		if ( ! primed.has( el ) ) {
			primed.add( el );

			if ( ! ( await x.prime( el, x.data, memo, () => ! x.alive() ) ) ) {
				throw STOPPED;
			}

			started = performance.now();
		}

		const r = x.explain( el, prop, x.data, { label: x.label, memo } );
		const moving = /^(animation|transition)$/.test( r.status ) && r.animation;
		const decl = moving ? null : r.winner || null;
		const owner = moving ? r.animation.owner : decl && decl.owner;

		return {
			role,
			el,
			prop,
			r,
			decl,
			value: decl ? decl.value : r.observed,
			status: r.status,
			confidence: r.confidence,
			usable: /^(set|inherited|animation|transition)$/.test( r.status ) && /^(confirmed|likely)$/.test( r.confidence ) && 'mismatch' !== r.check,
			component: owner ? componentOf( owner ) : { id: null, party: 'default' === r.status ? 'default' : 'unknown', owner: null },
		};
	}

	const lines = async ( el, props, role ) => {
		const out = [];

		for ( const prop of [ ...new Set( props ) ] ) {
			out.push( await line( el, prop, role ) );
		}

		return out;
	};

	/**
	 * Stacking, from the card's explanation: why the layer on top wins, and
	 * whether a box on the losing side declared a level that would beat it
	 * if a stacking context did not hold it down.
	 *
	 * @return {Promise<Object>} The mechanism.
	 */
	async function stacking() {
		const why = m.why;

		if ( ! why || ! why.sides ) {
			return { kind: 'stacking', omitted: true };
		}

		const [ win, lose ] = why.sides;
		const levels = ( el ) => [ ...( positioned( style( el ) ) ? [ 'position' ] : [] ), ...( null === zOf( style( el ) ) ? [] : [ 'z-index' ] ) ];
		const out = [ ...( await lines( win.rep.element, [ ...levels( win.rep.element ), ...named( win.rep.reasons ) ], 'winner' ) ), ...( await lines( lose.rep.element, [ ...levels( lose.rep.element ), ...named( lose.rep.reasons ) ], 'constraint' ) ) ];
		const beat = null === win.rep.level ? -0.5 : win.rep.level;
		const intent = [ lose.element, ...chain( lose.element ) ]
			.filter( ( n ) => n !== lose.rep.element && lose.rep.element.contains( n ) && positioned( style( n ) ) && null !== zOf( style( n ) ) && zOf( style( n ) ) > beat )
			.sort( ( a, b ) => zOf( style( b ) ) - zOf( style( a ) ) )[ 0 ];

		if ( intent ) {
			out.push( ...( await lines( intent, [ 'z-index', 'position' ], 'intent' ) ) );

			// Every stacking context between the intent and the shared one traps it.
			for ( const step of lose.inner.filter( ( s ) => s.element !== intent && s.element.contains( intent ) ) ) {
				const s = style( step.element );

				out.push( ...( await lines( step.element, [ ...( null !== zOf( s ) && positioned( s ) ? [ 'position', 'z-index' ] : [] ), ...named( step.reasons ) ], 'constraint' ) ) );
			}
		}

		// Would document order alone keep the winner on top (§11.3)? Only
		// where a positive z-index on a positioned box decides it: without
		// it the box paints at level 0, above normal flow and negative
		// levels, and above level 0 when it comes later in the page.
		let order = null;
		const loser = lose.rep.level;

		if ( 'level' === why.by && win.rep.level > 0 && positioned( style( win.rep.element ) ) ) {
			// A DOM position mask.
			const later = !! ( lose.rep.element.compareDocumentPosition( win.rep.element ) & Node.DOCUMENT_POSITION_FOLLOWING );

			order = null === loser ? 'flow' : loser < 0 ? 'negative' : 0 === loser && later ? 'later' : 'z-index';
		}

		// Is the layer on top an open dialog, and can it be seen at all?
		let opacity = 1;
		let hidden = false;

		for ( const n of [ win.element, ...chain( win.element ) ] ) {
			opacity *= parseFloat( style( n ).opacity );
			hidden = hidden || 'hidden' === style( n ).visibility;
		}

		return {
			kind: 'stacking',
			by: why.by,
			winner: win.rep,
			loser: lose.rep,
			intent: intent ? { element: intent, z: zOf( style( intent ) ) } : null,
			structural: !! intent,
			order,
			intended: opacity >= 0.5 && ! hidden && !! win.element.closest( '[role="dialog"],[role="alertdialog"],[aria-modal="true"],dialog[open]' ),
			lines: out,
		};
	}

	/**
	 * A fixed box whose containing block is not the viewport.
	 *
	 * @return {Promise<Object|null>} The mechanism.
	 */
	async function containing() {
		if ( 'fixed' !== m.position ) {
			return null;
		}

		for ( const n of chain( m.element ) ) {
			const props = holds( style( n ) );

			if ( props.length ) {
				const out = [ await line( m.element, 'position', 'intent' ), ...( await lines( n, props, 'constraint' ) ) ];
				const running = n.getAnimations().some( ( a ) => 'running' === a.playState );

				// A value an animation holds depends on the declarations that run
				// it; the fill mode matters only once it has ended (v2.1, RW6a).
				if ( out.some( ( l ) => 'animation' === l.status ) ) {
					out.push( ...( await lines( n, [ 'animation-name', ...( running ? [] : [ 'animation-fill-mode' ] ) ], 'enabler' ) ) );
				}

				return { kind: 'containing', structural: true, holder: n, transient: running, lines: out };
			}
		}

		return null;
	}

	/**
	 * A sticky box whose scrollport is a box that does not scroll.
	 *
	 * @return {Promise<Object|null>} The mechanism.
	 */
	async function sticky() {
		if ( 'sticky' !== m.position ) {
			return null;
		}

		const port = chain( m.element ).find( scroller );

		if ( ! port ) {
			return { kind: 'sticky', ok: true };
		}

		const travels = port.scrollHeight > port.clientHeight + 1 && 'hidden' !== style( port ).overflowY;
		const declared = await lines( port, overflows( port ), 'constraint' );
		const real = declared.filter( kept );
		const out = [ await line( m.element, 'position', 'intent' ), ...( real.length ? real : declared ) ];

		if ( port === document.body ) {
			out.push( ...( await lines( document.documentElement, overflows( document.documentElement ), 'enabler' ) ).filter( kept ) );
		}

		return { kind: 'sticky', structural: ! travels, port, lines: out };
	}

	/**
	 * Hidden by display: none, or shown although a rule that applies at this
	 * width hides it.
	 *
	 * @return {Promise<Object|null>} The mechanism.
	 */
	async function visibility() {
		const on = m.hidden && /^display/.test( m.hidden.css ) ? m.hidden.on : m.element;
		const d = await line( on, 'display', 'winner' );

		if ( 'none' === d.r.observed ) {
			return { kind: 'hidden', lines: [ { ...d, role: 'constraint' } ] };
		}

		const hide = ( d.r.losers || [] ).find( ( l ) => /^none(\s*!important)?$/.test( String( l.value ).trim() ) && ( l.at || [] ).some( ( at ) => /@media/.test( at ) ) );

		if ( ! hide ) {
			return null;
		}

		return { kind: 'visibility', competition: true, lines: [ d, { ...d, role: 'intent', decl: hide, value: hide.value, component: componentOf( hide.owner ) } ] };
	}

	/**
	 * Clipped by an ancestor's overflow.
	 *
	 * @return {Promise<Object>} The mechanism.
	 */
	async function clip() {
		const cutter = m.cutter.element;
		const out = ( await lines( cutter, overflows( cutter ), 'constraint' ) ).filter( kept );
		const own = [ m.element, ...chain( m.element ) ].find( ( n ) => n !== cutter && cutter.contains( n ) && 'absolute' === style( n ).position );

		if ( own ) {
			out.push( await line( own, 'position', 'intent' ) );
		}

		return { kind: 'clip', cutter, lines: out };
	}

	// A Scan finding about this very element brings its own mechanism.
	const finding = ( m.related || [] ).find( ( f ) => f.element === m.element && /^viewport\.scroll(-lock)?$/.test( f.ruleId ) );
	let mech = null;

	if ( finding && 'viewport.scroll-lock' === finding.ruleId ) {
		const out = [];

		for ( const n of [ document.documentElement, document.body ] ) {
			if ( /hidden|clip/.test( style( n ).overflowY ) ) {
				out.push( await line( n, 'overflow-y', 'constraint' ) );
			}
		}

		mech = out.length ? { kind: 'lock', lines: out } : null;
	} else if ( finding ) {
		mech = { kind: 'overflow', lines: await lines( m.element, Object.keys( finding.css || {} ).filter( ( p ) => ! /^(scroll|client)/.test( p ) ), 'constraint' ) };
	} else if ( m.reach && m.reach.blockers.length ) {
		mech = await stacking();
	} else if ( m.cutter ) {
		mech = await clip();
	} else {
		mech = ( await containing() ) || ( await sticky() ) || ( await visibility() );
	}

	return { mech, verdict: classify( mech, animating( m.element ) ) };
}

/**
 * The ladder. Each rung needs the one below; a missing rung ends the
 * analysis there, with what is missing.
 *
 * @param {Object|null} mech      The mechanism.
 * @param {boolean}     transient Whether an animation is running on the element or around it.
 * @return {Object} { level, confidence, components, missing, redundant, basis }.
 */
export function classify( mech, transient ) {
	if ( ! mech || mech.omitted || mech.ok ) {
		return { level: 'no-mechanism', omitted: !! ( mech && mech.omitted ) };
	}

	const needed = mech.lines;
	const components = [];

	for ( const l of needed ) {
		const key = l.component.id || l.component.party + ':' + components.length;
		const found = components.find( ( c ) => c.key === key );

		if ( found ) {
			found.lines.push( l );
		} else {
			components.push( { key, ...l.component, lines: [ l ] } );
		}
	}

	if ( 'hidden' === mech.kind ) {
		return { level: 'no-conflict-evidence', components };
	}

	if ( mech.intended ) {
		return { level: 'intended-layer', components };
	}

	// Every declaration the mechanism needs, the winner's included, must be
	// traced to a component before any component is named as taking part.
	const missing = needed.filter( ( l ) => ! l.usable || ! l.component.id );

	if ( missing.length ) {
		return { level: 'not-established', components, missing };
	}

	const ids = [ ...new Set( needed.map( ( l ) => l.component.id ) ) ];
	const shipped = ids.filter( ( id ) => SHIPPED.test( id.split( ':' )[ 0 ] ) );
	const intent = needed.filter( ( l ) => 'intent' === l.role );
	const against = needed.filter( ( l ) => /constraint|enabler/.test( l.role ) || ( 'winner' === l.role && mech.competition ) );
	// The declaration that would take over, with the same value, from another
	// component: removing the winner alone would change nothing (H8). Both
	// are named. Only the next in the cascade counts (losers are ranked): a
	// same-value declaration that also loses to something else would not
	// take over (K09, found by the oracle in M4d).
	const redundant = against.flatMap( ( l ) =>
		( l.r.losers || [] )
			.slice( 0, 1 )
			.filter( ( loser ) => String( loser.value ).trim() === String( l.decl && l.decl.value ).trim() && componentOf( loser.owner ).id !== l.component.id )
			.map( ( loser ) => ( { line: l, loser } ) )
	);
	const cross = intent.some( ( i ) => against.some( ( a ) => a.component.id !== i.component.id && SHIPPED.test( a.component.party ) && SHIPPED.test( i.component.party ) ) );
	const out = { components, redundant, confidence: needed.every( ( l ) => 'confirmed' === l.confidence ) ? 'likely' : 'context' };

	if ( transient || mech.transient ) {
		return { ...out, level: 'transient', confidence: 'context' };
	}

	if ( ids.length < 2 ) {
		return { ...out, level: 'single-component' };
	}

	if ( ! cross && against.some( ( l ) => 'site' === l.component.party ) ) {
		return { ...out, level: 'site-design' };
	}

	// v2 (after held-out H1): only a structural defeat of a declared intent
	// is a possible conflict. Competition is an interaction: the winner may
	// be deliberate, and intent cannot be read from the page.
	if ( cross && mech.structural && shipped.length >= 2 ) {
		return { ...out, level: 'suspected-conflict', confidence: 'context' };
	}

	return { ...out, level: 'interaction', basis: mech.competition ? 'competition' : 'order', confidence: 'context' };
}
