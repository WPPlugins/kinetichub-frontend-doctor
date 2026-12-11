/**
 * Where the CSS comes from (1.1.0 M4c).
 *
 * The third lazy bundle. Inspect element fetches it the first time somebody
 * asks "Where is this CSS set?" on a card, and never before: a scan, an
 * inspection and a visitor's page load cost exactly what they did.
 *
 * **It answers the card's own questions.** Attribution starts from what the
 * Inspector already measured (inspector/analysis.js) and asks, for each value
 * the card shows, where it is set:
 *
 *   stack        the two boxes "Why it is on top" compares: their position,
 *                z-index and whatever makes them a stacking context. Part of
 *                an inferred explanation, so Likely at most as a connection
 *   blocker      the CSS the card quotes for what takes the clicks
 *   hidden       the display, visibility or content-visibility that hides it
 *   transparent  the opacity: 0 that makes it invisible
 *   clip         the overflow of the box that cuts it off
 *   self         the element's own Relevant CSS, only when asked
 *
 * It never searches the page for suspects, and it never says cause, fault or
 * conflict: the connection to the card is "sets the value the card reports"
 * or "part of the stacking explanation", and the not-proof line is always
 * shown.
 *
 * **Progressive.** The answer first, one line per value with its confidence;
 * the evidence (selector, conditions, source and basis, what it wins over,
 * limits) behind one toggle; the same facts in Copy Element Report.
 *
 * **Cost.** The stylesheets are read once, in slices (collect.js), with a
 * "Reading stylesheets…" state and a Stop button once reading takes longer
 * than a moment, and reused while they and the media conditions are
 * unchanged. A new card, picking, leaving the mode or closing the panel stops
 * a read in progress.
 */

import { STRINGS } from './strings.js';
import { collect, current, yieldTask, SLICE } from './collect.js';
import { explain, prime } from './explain.js';
import { clean, safeName, safeSelector, safeValue } from './safe.js';

import css from './attribution.css';

/** How long reading may take before it says so, in ms. */
const QUIET = 150;

/** Stacking reasons that name no property. */
const NOT_A_PROPERTY = /^(root|flex\/grid item)$/;

/**
 * The questions a card asks, grouped by the element they are about.
 *
 * @param {Object}  m    The Inspector's model.
 * @param {boolean} self Whether to include the element's Relevant CSS.
 * @return {Array<Object>} { key, element, label, role, props }.
 */
function questions( m, self ) {
	const groups = [];
	const add = ( key, element, props, role ) => {
		const earlier = groups.find( ( group ) => group.element === element );
		const list = [ ...new Set( props ) ].filter( ( prop ) => prop && ! ( earlier && earlier.props.includes( prop ) ) );

		// A box already asked about (the layer that takes the clicks is
		// usually one of the two the stacking explanation compares) keeps
		// one group, with both connections.
		if ( earlier && ! earlier.roles.includes( role ) ) {
			earlier.roles.push( role );
		}

		if ( earlier ) {
			earlier.props.push( ...list );
		} else if ( element && list.length ) {
			groups.push( { key, element, label: m.labelOf( element ), roles: [ role ], props: list } );
		}
	};
	const style = ( node ) => getComputedStyle( node );

	for ( const blocker of m.reach ? m.reach.blockers : [] ) {
		// An item measured on an ancestor carries a note naming it: it is
		// asked about there, by the group of the element that set it, or not at all.
		add( 'blocker', blocker.element, blocker.css.filter( ( item ) => ! item.note ).map( ( item ) => item.property ), 'sets' );
	}

	for ( const side of m.why && m.why.sides ? m.why.sides : [] ) {
		const rep = side.rep;
		const props = rep.reasons.flatMap( ( text ) => text.split( ' + ' ) ).map( ( text ) => text.split( ':' )[ 0 ].trim() ).filter( ( name ) => ! NOT_A_PROPERTY.test( name ) );
		const s = style( rep.element );

		add( 'stack', rep.element, [ ...( 'static' === s.position ? [] : [ 'position' ] ), ...( 'auto' === s.zIndex ? [] : [ 'z-index' ] ), ...props ], 'explains' );
	}

	if ( m.hidden ) {
		add( 'hidden', m.hidden.on, [ m.hidden.css.split( ':' )[ 0 ].trim() ], 'sets' );
	}

	if ( m.transparentOn ) {
		add( 'transparent', m.transparentOn, [ 'opacity' ], 'sets' );
	}

	if ( m.cutter ) {
		const s = style( m.cutter.element );

		add( 'clip', m.cutter.element, [ 'visible' === s.overflowX ? '' : 'overflow-x', 'visible' === s.overflowY ? '' : 'overflow-y' ], 'sets' );
	}

	if ( self ) {
		add( 'self', m.element, ( m.css || [] ).map( ( item ) => item.property ), 'sets' );
	}

	return groups;
}

/**
 * Creates the attribution controller.
 *
 * @param {Object} ctx { strings, ui (the panel's builders), host, site, exclusion }.
 * @return {Object} { open, cancel, section, cost, dispose }.
 */
export function createAttribution( ctx ) {
	const { strings, ui, site = {}, exclusion } = ctx;
	const { t } = strings;
	const { make, button, confidence } = ui;
	const cost = { reads: 0, ms: 0, rules: 0, explained: 0 };
	let data = null;
	let run = null;
	let last = null;

	strings.extend( STRINGS );

	const styleNode = make( 'style', '', css );

	ctx.host.append( styleNode );

	const h = ( tag, className, ...kids ) => {
		const node = make( tag, className );

		node.append( ...kids.filter( ( kid ) => null !== kid && undefined !== kid ) );

		return node;
	};

	// ------------------------------------------------------------ words

	/**
	 * Who ships a declaration, in words.
	 *
	 * @param {Object|null} owner From owner.js.
	 * @return {string} Owner.
	 */
	function ownerText( owner ) {
		if ( ! owner ) {
			return t( 'attr.own.site' );
		}

		if ( 'generated' === owner.kind && owner.post ) {
			return t( 'attr.own.generatedPost', owner.name, owner.post );
		}

		return t( 'attr.own.' + ( 'style' === owner.kind && ! owner.name ? 'styleNone' : owner.kind ), owner.handle || owner.name );
	}

	/**
	 * A declaration as text that cannot be mistaken for a rule.
	 *
	 * @param {Object} d Declaration.
	 * @return {string} "z-index: 50 !important"; a value set through a
	 *                  shorthand is quoted as that shorthand.
	 */
	const declText = ( d ) => ( d.via ? d.via : d.name ) + ': ' + safeValue( d.value ) + ( d.important ? ' !important' : '' );

	/**
	 * The one-line answer.
	 *
	 * @param {Object} r explain() result.
	 * @return {string} Answer.
	 */
	function answer( r ) {
		const by = ( w ) => ownerText( w.owner );

		switch ( r.status ) {
			case 'set':
				return r.established ? t( 'attr.set', by( r.winner ) ) : 'unknown' === r.confidence ? t( 'attr.unknown' ) : t( 'attr.candidate', by( r.winner ) );
			case 'inherited':
				if ( ! r.winner ) {
					return t( 'attr.inheritedDefault', safeSelector( r.from, 120 ) );
				}

				return t( r.established ? 'attr.inherited' : 'attr.inheritedCandidate', safeSelector( r.from, 120 ), by( r.winner ) );
			case 'registered':
				return t( 'attr.registered', safeValue( r.registered.initial, 60 ) );
			case 'animation':
				return t( 'attr.animation', safeName( r.animation.name ) );
			case 'transition':
				return t( 'attr.transition', safeName( r.animation.name ) );
			case 'script':
				return t( 'attr.script' );
			case 'presentational':
				return 'hidden' === r.hint ? t( 'attr.hint.hidden' ) : t( 'attr.hint.size', r.hint );
			case 'default':
				return t( 'attr.default' );
			case 'unavailable':
				return t( 'attr.unavailable' );
		}

		return t( 'attr.unknown' );
	}

	/**
	 * The evidence for one answer, as label and value rows.
	 *
	 * @param {Object} r explain() result.
	 * @return {Array<Array<string>>} [label, value].
	 */
	function evidence( r ) {
		const rows = [];
		const w = r.winner;
		const row = ( key, value ) => value && rows.push( [ t( key ), value ] );

		if ( null !== r.observed ) {
			row( 'used' === r.observedKind ? 'attr.ev.used' : 'attr.ev.computed', safeValue( r.observed ) || '""' );
		}

		if ( w ) {
			row( 'attr.ev.declared', declText( w ) );

			if ( w.inline ) {
				row( 'attr.ev.selector', t( 'attr.ev.inline' ) );
			} else {
				row( 'attr.ev.selector', safeSelector( w.part ) + ( w.count > 1 ? ' — ' + t( 'attr.ev.list', w.count ) : '' ) );
			}

			row( 'attr.ev.applies', ( w.at || [] ).map( ( at ) => safeSelector( at, 200 ) ).join( ' · ' ) );
			row( 'attr.ev.layer', w.layer && safeName( w.layer.name ) );
			source( w.owner, row );
		}

		if ( r.animation && r.animation.owner ) {
			source( r.animation.owner, row );
		}

		if ( r.registered && r.registered.owner ) {
			source( r.registered.owner, row );
		}

		for ( const v of r.vars || [] ) {
			row( 'attr.ev.variable', safeName( v.name ) + ' = ' + ( null === v.value ? '?' : safeValue( v.value, 80 ) ) + ( v.owner ? ' · ' + ownerText( v.owner ) : '' ) + ( v.from ? ' · ' + safeSelector( v.from, 80 ) : '' ) );
		}

		if ( r.losers && r.losers.length ) {
			const l = r.losers[ 0 ];

			row( 'attr.ev.beats', declText( l ) + ' · ' + ( l.inline ? t( 'attr.ev.inline' ) : safeSelector( l.part ) ) + ' · ' + ownerText( l.owner ) + ' · ' + t( 'attr.why.' + l.reason[ 0 ], ...l.reason.slice( 1 ) ) + ( r.losers.length > 1 ? ' · ' + t( 'attr.ev.more', r.losers.length - 1 ) : '' ) );
		}

		for ( const x of r.inactive || [] ) {
			row( 'attr.ev.inactive', x.part && safeSelector( x.part, 200 ) + ' · ' + safeValue( x.value, 60 ) + ' · ' + safeSelector( x.why || '', 120 ) );
		}

		for ( const limit of r.limits ) {
			row( 'attr.ev.limits', t( 'attr.lim.' + limit[ 0 ], ...limit.slice( 1 ).map( ( arg ) => safeValue( String( arg ), 80 ) ) ) );
		}

		if ( 'confirmed' === r.confidence ) {
			rows.push( [ word( r ), t( 'attr.conf.confirmed' ) ] );
		}

		return rows;
	}

	/**
	 * The source rows of an owner.
	 *
	 * @param {Object}   owner Owner.
	 * @param {Function} row   Adds a row.
	 */
	function source( owner, row ) {
		row( 'attr.ev.source', ownerText( owner ) + ( owner.file ? ' · ' + owner.file : '' ) );
		row( 'attr.ev.basis', t( 'attr.basis.' + owner.basis ) + ( 'handle' === owner.kind ? '. ' + t( 'attr.own.handleNote' ) : '' ) );

		if ( 'handle' === owner.kind ) {
			row( 'attr.ev.assoc', owner.assoc ? ownerText( owner.assoc ) + ( owner.assoc.file ? ' · ' + owner.assoc.file : '' ) : t( owner.core ? 'attr.own.handleCore' : 'attr.own.handleNone' ) );
		}

		if ( 'bundle' === owner.kind ) {
			row( 'attr.ev.limits', t( 'attr.own.bundleNote' ) + ( owner.hint ? ' ' + t( 'attr.own.bundleHint' ) : '' ) );
		}
	}

	const scope = ( result ) => t( 'attr.scope', strings.number( result.rules ), strings.number( Math.round( result.ms ) ) + ' ms' );
	const word = ( r ) => t( ( /^(confirmed|likely)$/.test( r.confidence ) ? 'confidence.' : 'attr.conf.' ) + r.confidence );
	const level = ( r ) => confidence( r.confidence, word( r ) );
	const head = ( r ) => r.property + ': ' + ( null === r.observed ? '—' : safeValue( r.observed, 60 ) );

	// ------------------------------------------------------------ running

	/**
	 * Answers the groups' questions from the collected stylesheets, yielding
	 * to the page between explanations so a long card is never one long task.
	 *
	 * @param {Object}        model The card's model.
	 * @param {Array<Object>} groups Groups.
	 * @param {Object}        mine   This run, to stop when it is superseded.
	 * @return {Promise<Array<Object>|null>} Groups with answers, or null when stopped.
	 */
	async function answerAll( model, groups, mine ) {
		const seen = new Map();
		const label = ( node ) => clean( model.labelOf( node ), 200 );
		// Shared by this card's explanations only: the next card reads the
		// declaration blocks again, so a rule edited in place is seen.
		const memo = new WeakMap();
		const out = [];
		let slice = performance.now();

		for ( const group of groups ) {
			// Each element's blocks read in slices first: explain() then
			// runs on the memo (final polish: one cold call was a long task).
			if ( ! seen.has( group.element ) && ! ( await prime( group.element, data, memo, () => run !== mine ) ) ) {
				return null;
			}

			const known = seen.get( group.element ) || seen.set( group.element, new Map() ).get( group.element );
			const answers = [];

			for ( const prop of group.props ) {
				if ( ! known.has( prop ) ) {
					if ( performance.now() - slice > SLICE ) {
						await yieldTask();
						slice = performance.now();

						if ( run !== mine ) {
							return null;
						}
					}

					cost.explained++;
					known.set( prop, explain( group.element, prop, data, { label, memo } ) );
				}

				answers.push( known.get( prop ) );
			}

			out.push( { ...group, label: clean( group.label, 200 ), answers } );
		}

		return out;
	}

	/**
	 * Renders a finished answer into the container.
	 *
	 * @param {Object} result { groups, rules, ms, self }.
	 */
	function render( result ) {
		const { container } = result;
		const list = h( 'div', '' );
		const proof = h( 'div', 'khfd-details' );
		const toggle = button( 'khfd-details-toggle', t( 'attr.evidence' ) );

		proof.id = 'khfd-src-evidence';
		proof.hidden = true;
		toggle.setAttribute( 'aria-expanded', 'false' );
		toggle.setAttribute( 'aria-controls', proof.id );
		toggle.setAttribute( 'data-attr', 'evidence' );

		for ( const group of result.groups ) {
			const items = h( 'ul', 'khfd-src__list' );
			const facts = h( 'section', 'khfd-section', h( 'h4', 'khfd-section__title', t( 'attr.group.' + group.key, group.label ) ) );

			for ( const r of group.answers ) {
				const rows = h( 'dl', 'khfd-rows' );

				items.append( h( 'li', '', h( 'span', 'khfd-src__head', h( 'code', 'khfd-mono', head( r ) ), ' ', level( r ) ), h( 'span', '', answer( r ) ) ) );

				for ( const [ name, value ] of evidence( r ) ) {
					rows.append( make( 'dt', 'khfd-rows__label', name ), make( 'dd', 'khfd-rows__value khfd-mono', value ) );
				}

				facts.append( h( 'p', 'khfd-section__text', h( 'code', 'khfd-mono', head( r ) ) ), rows );
			}

			list.append( h( 'div', 'khfd-why', h( 'p', 'khfd-src__group', t( 'attr.group.' + group.key, group.label ) ), items, ...group.roles.map( ( role ) => h( 'p', 'khfd-why__note', t( 'attr.role.' + role ) ) ) ) );
			proof.append( facts );
		}

		if ( ! result.groups.length ) {
			list.append( h( 'p', '', t( 'attr.nothing' ) ) );
		}

		const more = ! result.self && result.model.css && result.model.css.length ? button( 'khfd-button', t( 'attr.self', result.model.css.length ) ) : null;

		if ( more ) {
			more.setAttribute( 'data-attr', 'self' );
		}

		proof.append( h( 'p', 'khfd-section__text', scope( result ) ) );
		fill( container, h( 'h4', 'khfd-section__title', t( 'attr.title' ) ), list, more, h( 'p', 'khfd-why__note', t( 'attr.notProof' ) ), result.groups.length ? toggle : null, result.groups.length ? proof : null );
	}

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
		control.setAttribute( 'data-attr', action );
		fill( container, h( 'h4', 'khfd-section__title', t( 'attr.title' ) ), status, control );
	}

	/**
	 * Stops a read in progress.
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
	 * The stylesheet index: the one already read while it is current, or a
	 * fresh read. How components interact asks through here too (`engine`),
	 * so the stylesheets are read once for both.
	 *
	 * @param {AbortSignal} signal Stops the read.
	 * @return {Promise<Object|null>} The index; one with `changed` when the
	 *                                sheets changed while they were read; null when stopped.
	 */
	async function index( signal ) {
		if ( data && current( data, document, exclusion ) ) {
			return data;
		}

		data = null;

		const read = await collect( document, { site, exclusion, signal } );

		if ( read ) {
			cost.reads++;
			cost.ms = read.ms;
			cost.rules = read.rules;
			data = read.changed ? null : read;
		}

		return read;
	}

	/**
	 * Answers a card: reads the stylesheets if they are not read or have
	 * changed, then explains every value the card shows.
	 *
	 * @param {Object}      model     The Inspector's model.
	 * @param {HTMLElement} container Where the answer goes.
	 * @param {boolean}     [self]    Whether to include Relevant CSS.
	 * @return {Promise<void>} Resolves when answered, stopped or failed.
	 */
	async function open( model, container, self ) {
		cancel();

		const mine = { model, container, abort: new AbortController(), timer: 0 };

		run = mine;
		last = null;

		// One listener per container, which goes when the card is replaced.
		if ( ! container.hasAttribute( 'data-attr-ready' ) ) {
			container.setAttribute( 'data-attr-ready', '' );
			container.addEventListener( 'click', ( event ) => {
				const trigger = event.target.closest( '[data-attr]' );
				const action = trigger && trigger.getAttribute( 'data-attr' );

				if ( 'evidence' === action ) {
					ui.toggle( trigger );
				} else if ( 'stop' === action ) {
					cancel( true );
				} else if ( action ) {
					open( model, container, 'self' === action || ( 'retry' === action && self ) );
				}
			} );
		}

		try {
			mine.timer = window.setTimeout( () => state( container, t( 'attr.reading' ), 'stop' ), QUIET );

			const read = await index( mine.abort.signal );

			window.clearTimeout( mine.timer );

			if ( ! read || run !== mine ) {
				return;
			}

			if ( read.changed ) {
				run = null;
				state( container, t( 'attr.changed' ), 'retry' );

				return;
			}

			const groups = await answerAll( model, questions( model, !! self ), mine );

			if ( ! groups ) {
				return;
			}

			last = { model, groups, rules: data.rules, ms: data.ms, self: !! self, container };
			run = null;
			render( last );
		} catch {
			window.clearTimeout( mine.timer );

			if ( run === mine ) {
				run = null;
				last = null;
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
		if ( ! last || ! last.groups || last.model !== model ) {
			return null;
		}

		const code = [];

		for ( const group of last.groups ) {
			code.push( t( 'attr.group.' + group.key, group.label ) + ' — ' + group.roles.map( ( role ) => t( 'attr.role.' + role ) ).join( ' ' ) );

			for ( const r of group.answers ) {
				code.push( '- ' + head( r ) + ' · ' + word( r ) + ' · ' + answer( r ) );

				for ( const [ name, value ] of evidence( r ) ) {
					code.push( '    ' + name + ': ' + value );
				}
			}
		}

		return {
			key: 'sources',
			title: t( 'attr.title' ),
			code,
			paragraphs: [ scope( last ), t( 'attr.notProof' ) ],
		};
	}

	return {
		open,
		cancel,
		section,

		/**
		 * What How components interact (khfd-interaction.js) borrows, so it
		 * carries no second copy: the index, the explanation of one value,
		 * owners in words, the sanitiser and the scheduler.
		 */
		engine: { index, explain, prime, ownerText, yieldTask, slice: SLICE, clean, safeName, safeSelector, safeValue },

		/**
		 * Shows the answer again in a card rendered anew for the same model.
		 *
		 * @param {Object}      model     The model.
		 * @param {HTMLElement} container The new card's container.
		 */
		show( model, container ) {
			if ( last && last.groups && last.model === model && last.container !== container ) {
				open( model, container, last.self );
			}
		},

		/** What reading and answering has cost. For tests. */
		cost,

		/** Whether a read is in progress. For tests. */
		get busy() {
			return !! run;
		},

		dispose() {
			cancel();
			data = null;
			last = null;
			styleNode.remove();
		},
	};
}
