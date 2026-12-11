/**
 * How components interact (1.1.0 M4d).
 *
 * The fourth lazy bundle. Inspect element fetches it the first time somebody
 * asks "How do components interact here?" on a card, after the attribution
 * bundle, and never before: a scan, an inspection, "Where is this CSS set?"
 * and a visitor's page load cost exactly what they did.
 *
 * **It borrows, it does not copy.** The stylesheet index, the explanation of
 * one value, owners in words, the sanitiser and the scheduler come from the
 * attribution controller's `engine`; the stacking explanation and every
 * other measurement come from the Inspector's model. Nothing here imports
 * the runtime, the Inspector or the attribution modules (tests/run.js).
 *
 * **Progressive.** A heading with the level and its confidence, one plain
 * sentence, what was measured and what is inferred, the components taking
 * part and how; then the declarations behind one toggle; the caveats always
 * shown; the same words in Copy Element Report.
 *
 * **Read-only.** analyze.js reads computed styles and the CSSOM. There is no
 * counterfactual here: nothing is removed, framed, deactivated or switched
 * (decision E3). The experiments live in tests/lib/interaction-oracle.js.
 *
 * **Lifecycle.** A new card, picking, leaving the mode or closing the panel
 * stops a run (the Inspector calls cancel); a run that is superseded stops
 * at its next slice and shows nothing; the answer belongs to the card's
 * model, and the report only carries it for that model.
 */

import { STRINGS } from './strings.js';
import { analyze, STOPPED } from './analyze.js';

/** How long reading may take before it says so, in ms. */
const QUIET = 150;

/** Levels at which the components are named as taking part. */
const NAMED = /^(suspected-conflict|interaction|single-component|site-design|transient)$/;

/**
 * Creates the controller.
 *
 * @param {Object} ctx { strings, ui (the panel's builders), attribution (its controller) }.
 * @return {Object} { open, cancel, section, show, dispose }.
 */
export function createInteraction( ctx ) {
	const { strings, ui } = ctx;
	const { t } = strings;
	const { make, button, confidence } = ui;
	const x = ctx.attribution.engine;
	let run = null;
	let last = null;

	strings.extend( STRINGS );

	const h = ( tag, className, ...kids ) => {
		const node = make( tag, className );

		node.append( ...kids.filter( ( kid ) => null !== kid && undefined !== kid && '' !== kid ) );

		return node;
	};

	// ------------------------------------------------------------ words

	/**
	 * Everything the section says, as text, from one analysis: the card and
	 * the report both read this.
	 *
	 * @param {Object} last { model, result }.
	 * @return {Object} The words.
	 */
	function words( { model, result } ) {
		const { mech, verdict } = result;
		const el = ( node ) => x.clean( model.labelOf( node ), 120 );
		const decl = ( l ) => l.prop + ': ' + x.safeValue( l.value, 60 ) + ( l.decl && l.decl.important ? ' !important' : '' );
		const where = ( l ) => el( l.el ) + ' { ' + decl( l ) + ' }';
		const who = ( c ) => ( c.owner ? x.ownerText( c.owner ) : '' );
		const word = ( level ) => t( ( /^(confirmed|likely|context)$/.test( level ) ? 'confidence.' : 'attr.conf.' ) + level );
		const level = ( step ) => ( null === step.level ? t( 'why.flow' ) : String( step.level ) );
		const lines = mech && mech.lines ? mech.lines : [];
		const inferred = [];
		const missing = [];
		const level0 = verdict.level;

		if ( mech && ! mech.omitted && ! mech.ok ) {
			const role = ( name ) => lines.find( ( l ) => name === l.role );

			switch ( mech.kind ) {
				case 'stacking':
					if ( mech.intent ) {
						inferred.push( t( 'ix.m.trap', el( mech.intent.element ), String( mech.intent.z ), el( mech.loser.element ), level( mech.loser ), el( mech.winner.element ), level( mech.winner ) ) );
					} else if ( 'order' === mech.by ) {
						inferred.push( t( 'ix.m.order', el( mech.winner.element ), el( mech.loser.element ) ) );
					} else {
						inferred.push( t( 'ix.m.level', el( mech.winner.element ), level( mech.winner ), el( mech.loser.element ), level( mech.loser ) ) );
					}

					if ( /^(later|flow|negative)$/.test( mech.order ) ) {
						inferred.push( t( 'ix.m.holds.' + mech.order, el( mech.winner.element ) ) );
					}

					break;
				case 'containing':
					inferred.push( t( 'ix.m.fixed', el( model.element ), lines.filter( ( l ) => 'constraint' === l.role ).map( ( l ) => l.prop ).join( ', ' ), el( mech.holder ) ) );
					break;
				case 'sticky': {
					inferred.push( t( 'ix.m.sticky', el( model.element ), el( mech.port ) ) );

					// One sentence per component and element, naming all of its
					// declarations: overflow-x and overflow-y on one box are one
					// reason, not two.
					const by = new Map();

					for ( const l of lines.filter( ( e ) => 'enabler' === e.role && e.component.owner ) ) {
						const of = by.get( who( l.component ) ) || new Map();

						by.set( who( l.component ), of.set( l.el, [ ...( of.get( l.el ) || [] ), decl( l ) ] ) );
					}

					for ( const [ component, of ] of by ) {
						inferred.push( t( 'ix.m.enabler', el( mech.port ), component, [ ...of ].map( ( [ node, d ] ) => el( node ) + ' { ' + d.join( '; ' ) + ' }' ).join( '; ' ) ) );
					}

					break;
				}
				case 'visibility': {
					const hide = role( 'intent' );
					const win = role( 'winner' );

					inferred.push( t( 'ix.m.hide', x.safeSelector( hide.decl.part, 120 ) + ' { display: none }', ( win.decl ? x.safeSelector( win.decl.part, 120 ) : el( win.el ) ) + ' { ' + decl( win ) + ' }' ) );
					break;
				}
				case 'hidden':
					inferred.push( t( 'ix.m.hidden', where( lines[ 0 ] ) ) );
					break;
				case 'clip':
					inferred.push( t( 'ix.m.clip', el( model.element ), el( mech.cutter ) ) );
					break;
				case 'lock':
					inferred.push( t( 'ix.m.lock', lines.map( where ).join( '; ' ) ) );
					break;
				case 'overflow':
					inferred.push( t( 'ix.m.overflow', el( model.element ) ) );
			}
		}

		for ( const { line, loser } of verdict.redundant || [] ) {
			inferred.push( t( 'ix.m.redundant', decl( line ), el( line.el ), x.ownerText( loser.owner ) ) );
		}

		for ( const l of verdict.missing || [] ) {
			if ( ! l.usable && 'default' === l.status && 'unknown' !== l.confidence ) {
				missing.push( t( 'ix.miss.default', el( l.el ) + ' ' + l.prop ) );
			} else if ( ! l.usable ) {
				missing.push( t( 'ix.miss.unread', where( l ), word( l.confidence ) ), ...l.r.limits.map( ( limit ) => t( 'attr.lim.' + limit[ 0 ], ...limit.slice( 1 ).map( ( arg ) => x.safeValue( String( arg ), 80 ) ) ) ) );
			} else {
				missing.push( t( 'ix.miss.' + ( /^(merged|ambiguous)$/.test( l.component.party ) ? l.component.party : 'unknown' ), where( l ), who( l.component ) ) );
			}
		}

		// What a declaration does, in the words of its mechanism: the losing
		// side of a plain stacking competition paints below, it does not
		// "limit" anything; a context that traps a declared level holds it.
		const kind = mech && mech.kind;
		const ROLES = {
			'visibility.winner': 'wins',
			'stacking.constraint': mech && mech.intent ? 'trap' : 'below',
			'stacking.intent': 'raise',
			'containing.constraint': 'holder',
			'sticky.constraint': 'port',
			'hidden.constraint': 'hides',
			'clip.constraint': 'cuts',
			'lock.constraint': 'locks',
			'overflow.constraint': 'measured',
		};
		const roleWord = ( l ) => t( 'ix.r.' + ( ROLES[ kind + '.' + l.role ] || l.role ) );
		const components = NAMED.test( level0 )
			? verdict.components.map( ( c ) => ( {
					name: who( c ),
					note: 'core' === c.party ? t( 'ix.core' ) : 'site' === c.party ? t( 'ix.site' ) : '',
					roles: [ ...new Set( c.lines.map( roleWord ) ) ].join( ', ' ),
					confidence: c.lines.every( ( l ) => 'confirmed' === l.confidence ) ? 'confirmed' : 'likely',
			  } ) )
			: [];

		for ( const c of components ) {
			c.source = t( 'ix.src', word( c.confidence ) );
		}

		const caveats = [ t( 'ix.c.nothing' ), t( 'ix.c.fault' ) ];

		if ( lines.length && 'no-mechanism' !== level0 ) {
			caveats.push( t( 'ix.c.partial' ) );
		}

		if ( /^(interaction|suspected-conflict)$/.test( level0 ) ) {
			caveats.push( t( 'ix.c.intent' ) );
		}

		caveats.push( t( 'ix.c.state' ) );

		return {
			head: t( 'ix.h.' + level0 ),
			confidence: verdict.confidence || 'context',
			lead: verdict.omitted ? t( 'ix.lead.omitted' ) : t( 'ix.lead.' + level0, components[ 0 ] ? components[ 0 ].name : '' ),
			measured: t( 'verdict.' + model.verdict.key + '.text', ...model.verdict.args ),
			inferred: [ ...new Set( inferred ) ],
			missing: [ ...new Set( missing ) ],
			components,
			caveats,
			lines: lines.map( ( l ) => ( {
				text: roleWord( l ) + ' · ' + where( l ),
				rows: [
					[ t( 'attr.ev.selector' ), l.decl ? ( l.decl.inline ? t( 'attr.ev.inline' ) : x.safeSelector( l.decl.part, 200 ) ) : '' ],
					[ t( 'attr.ev.applies' ), l.decl && l.decl.at ? l.decl.at.map( ( at ) => x.safeSelector( at, 200 ) ).join( ' · ' ) : '' ],
					[ t( 'attr.ev.source' ), l.component.owner ? who( l.component ) + ( l.component.owner.file ? ' · ' + l.component.owner.file : '' ) : '' ],
					[ t( 'ix.ev.confidence' ), word( l.confidence ) ],
				].filter( ( row ) => row[ 1 ] ),
			} ) ),
			word,
		};
	}

	// ------------------------------------------------------------ the card

	/**
	 * Replaces a container's content.
	 *
	 * @param {HTMLElement} container Container.
	 * @param {...Node}     parts     Its new content.
	 */
	function fill( container, ...parts ) {
		container.textContent = '';
		container.append( ...parts.filter( Boolean ) );
	}

	/**
	 * A state with one action.
	 *
	 * @param {HTMLElement} container Container.
	 * @param {string}      text      What happened.
	 * @param {string}      action    'stop' or 'retry'.
	 */
	function state( container, text, action ) {
		const control = button( 'khfd-button', t( 'attr.' + action ) );
		const status = h( 'p', '', text );

		status.setAttribute( 'role', 'status' );
		control.setAttribute( 'data-ix', action );
		fill( container, h( 'h4', 'khfd-section__title', t( 'ix.title' ) ), status, control );
	}

	/**
	 * One listener per container, which goes when the card is replaced.
	 *
	 * @param {Object}      model     The card's model.
	 * @param {HTMLElement} container Container.
	 */
	function bind( model, container ) {
		if ( ! container.hasAttribute( 'data-ix-ready' ) ) {
			container.setAttribute( 'data-ix-ready', '' );
			container.addEventListener( 'click', ( event ) => {
				const trigger = event.target.closest( '[data-ix]' );
				const action = trigger && trigger.getAttribute( 'data-ix' );

				if ( 'evidence' === action ) {
					ui.toggle( trigger );
				} else if ( 'stop' === action ) {
					cancel( true );
				} else if ( 'retry' === action ) {
					open( model, container );
				}
			} );
		}
	}

	/**
	 * Renders a finished answer.
	 *
	 * @param {Object} answer { model, result, container }.
	 */
	function render( answer ) {
		const w = words( answer );
		const proof = h( 'div', 'khfd-details' );
		const toggle = button( 'khfd-details-toggle', t( 'attr.evidence' ) );
		const list = h( 'ul', 'khfd-src__list' );

		proof.id = 'khfd-ix-evidence';
		proof.hidden = true;
		toggle.setAttribute( 'aria-expanded', 'false' );
		toggle.setAttribute( 'aria-controls', proof.id );
		toggle.setAttribute( 'data-ix', 'evidence' );

		// Each component's chip rates where its CSS was traced from, and says
		// so, so a Confirmed source never reads as a confirmed conflict.
		for ( const c of w.components ) {
			list.append( h( 'li', '', h( 'span', 'khfd-src__head', h( 'b', '', c.name ), ' ', confidence( c.confidence, c.source ) ), h( 'span', '', c.roles + ( c.note ? ' · ' + c.note : '' ) ) ) );
		}

		for ( const l of w.lines ) {
			const rows = h( 'dl', 'khfd-rows' );

			for ( const [ name, value ] of l.rows ) {
				rows.append( make( 'dt', 'khfd-rows__label', name ), make( 'dd', 'khfd-rows__value khfd-mono', value ) );
			}

			proof.append( h( 'p', 'khfd-section__text', h( 'code', 'khfd-mono', l.text ) ), rows );
		}

		fill(
			answer.container,
			h( 'h4', 'khfd-section__title', t( 'ix.title' ) ),
			h(
				'div',
				'khfd-why',
				h( 'p', '', h( 'b', '', w.head ), ' ', confidence( w.confidence, w.word( w.confidence ) ) ),
				h( 'p', '', w.lead ),
				h( 'p', '', h( 'b', '', t( 'ix.k.measured' ) ), ' ' + w.measured ),
				...( w.inferred.length ? [ h( 'p', '', h( 'b', '', t( 'ix.k.inferred' ) ), ' ' + w.inferred.join( ' ' ) ) ] : [] ),
				...w.missing.map( ( text ) => h( 'p', '', text ) )
			),
			w.components.length ? h( 'p', 'khfd-src__group', t( 'ix.components' ) ) : null,
			w.components.length ? list : null,
			// Every caveat, as one note rather than five.
			h( 'p', 'khfd-why__note', w.caveats.join( ' ' ) ),
			w.lines.length ? toggle : null,
			w.lines.length ? proof : null
		);
	}

	// ------------------------------------------------------------ running

	/**
	 * Stops a run in progress.
	 *
	 * @param {boolean} [said] Whether to say so in its container.
	 */
	function cancel( said ) {
		if ( run ) {
			run.abort.abort();
			window.clearTimeout( run.timer );

			if ( said ) {
				state( run.container, t( 'attr.stopped' ), 'retry' );
			}

			run = null;
		}
	}

	/**
	 * Answers a card: the stylesheet index (read if needed), then the analysis.
	 *
	 * @param {Object}      model     The Inspector's model.
	 * @param {HTMLElement} container Where the answer goes.
	 * @return {Promise<void>} Resolves when answered, stopped or failed.
	 */
	async function open( model, container ) {
		cancel();

		const mine = { model, container, abort: new AbortController(), timer: 0 };

		run = mine;
		last = null;
		bind( model, container );

		try {
			mine.timer = window.setTimeout( () => state( container, t( 'attr.reading' ), 'stop' ), QUIET );

			const data = await x.index( mine.abort.signal );

			if ( ! data || run !== mine ) {
				return;
			}

			if ( data.changed ) {
				window.clearTimeout( mine.timer );
				run = null;
				state( container, t( 'attr.changed' ), 'retry' );

				return;
			}

			const result = await analyze( model, { explain: x.explain, prime: x.prime, data, label: ( node ) => x.clean( model.labelOf( node ), 200 ), yieldTask: x.yieldTask, slice: x.slice, alive: () => run === mine } );

			window.clearTimeout( mine.timer );
			run = null;
			last = { model, result, container };
			render( last );
		} catch ( error ) {
			window.clearTimeout( mine.timer );

			if ( STOPPED !== error && run === mine ) {
				run = null;
				state( container, t( 'attr.failed' ), 'retry' );
			}
		}
	}

	/**
	 * The answer as a technical section for Copy Element Report.
	 *
	 * @param {Object} model The model the report is for.
	 * @return {Object|null} Section, in present.js's shape.
	 */
	function section( model ) {
		if ( ! last || last.model !== model ) {
			return null;
		}

		const w = words( last );
		const code = w.components.map( ( c ) => c.name + ' — ' + c.roles + ( c.note ? ' (' + c.note + ')' : '' ) + ' · ' + c.source );

		for ( const l of w.lines ) {
			code.push( '- ' + l.text, ...l.rows.map( ( [ name, value ] ) => '    ' + name + ': ' + value ) );
		}

		return {
			key: 'interaction',
			title: t( 'ix.title' ),
			// The answer first, then the components and the declarations, then
			// the caveats: sections print intro, code, paragraphs in that order.
			intro: [ w.head + ' (' + w.word( w.confidence ) + '). ' + w.lead, t( 'ix.k.measured' ) + ': ' + w.measured, ...( w.inferred.length ? [ t( 'ix.k.inferred' ) + ': ' + w.inferred.join( ' ' ) ] : [] ), ...w.missing ],
			code,
			paragraphs: w.caveats,
		};
	}

	return {
		open,
		cancel,
		section,

		/**
		 * Shows the answer again in a card rendered anew for the same model.
		 *
		 * @param {Object}      model     The model.
		 * @param {HTMLElement} container The new card's container.
		 */
		show( model, container ) {
			if ( last && last.model === model && last.container !== container ) {
				last.container = container;
				bind( model, container );
				render( last );
			}
		},

		/** The last answer. For tests. */
		result: () => last && last.result,

		/** Whether a run is in progress. For tests. */
		get busy() {
			return !! run;
		},

		dispose() {
			cancel();
			last = null;
		},
	};
}
