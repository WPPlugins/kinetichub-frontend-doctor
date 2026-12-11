/**
 * Inspect element.
 *
 * The lazily loaded half of the panel's second mode. The runtime fetches this
 * bundle the first time somebody chooses Inspect element and hands it what it
 * needs: the shadow host, the panel and its building blocks, the overlay, the
 * strings and an `engine` of the runtime's own measuring functions. Nothing
 * here imports the runtime (the unit suite checks), so the bundle carries no
 * second copy of any of it: one engine, one overlay, one copy path.
 *
 * Desktop: choosing the mode starts picking; one click chooses; the card shows
 * a verdict, four checks, the stack under the picked point (to choose what is
 * underneath when elements overlap), Select parent and
 * the technical details, and the page shows the element (cyan, "Inspected"),
 * whatever takes its clicks (orange, dashed, "Takes the clicks"), the sampled
 * points that missed and the box that cuts it off.
 *
 * Phone (<= 600px, where the panel is a bottom sheet): picking shrinks the
 * panel to a bar with Done; a tap chooses; the sheet comes back short with the
 * verdict and Details, Select parent and Pick another; Details opens the rest.
 *
 * Every inspection is measured afresh. The card is a snapshot: when the page
 * scrolls or resizes, when the document changes in a way that changes the
 * element (watch.js), or when the element is removed, the card says so and
 * offers to measure again rather than quietly describing a page that has
 * moved on.
 *
 * When something else takes the element's clicks and the stacking model can
 * say why (stacking.js), the card shows it under the verdict, labelled as
 * inferred: the shared stacking context, the two boxes that decide it and
 * their levels, as a ladder, and the page outlines those two boxes too.
 *
 * "Where is this CSS set?" (1.1.0 M4c) loads a third bundle,
 * khfd-attribution.js, on that request and never before, and hands it the
 * card's model: it answers where each value the card shows is set. A new
 * card, picking, leaving the mode or closing the panel stops a read in
 * progress.
 *
 * "How do components interact here?" (1.1.0 M4d) loads a fourth bundle,
 * khfd-interaction.js, after the attribution bundle and only on that
 * request, and hands it the card's model and the attribution controller:
 * it says which components' CSS takes part in what the card measured, and
 * how. It is cancelled with the card, like a read.
 */

import { STRINGS } from './strings.js';
import { accessibleName, inspectElement } from './analysis.js';
import { view } from './view.js';
import { elementReport } from './report.js';
import { createPicker } from './picker.js';
import { createWatch } from './watch.js';
import { composed } from './shadow.js';

import css from './inspector.css';

/**
 * Creates Inspect element inside a mounted panel.
 *
 * @param {Object} ctx From the runtime: host, panel, overlay, strings, exclusion,
 *                     version, engine, findings() and openFinding().
 * @return {Object} The controller.
 */
export function createInspector( ctx ) {
	const { host, panel, overlay, strings, engine } = ctx;
	const { t, px, number } = strings;
	const { make, button, confidence, toggle, section } = panel.ui;
	const own = engine.lifecycle();
	const root = panel.element;

	strings.extend( STRINGS );

	/**
	 * An element with a class and children (nodes or text).
	 *
	 * @param {string}           tag       Tag name.
	 * @param {string}           className Class.
	 * @param {...(Node|string)} kids      Children.
	 * @return {HTMLElement} The element.
	 */
	const h = ( tag, className, ...kids ) => {
		const node = make( tag, className );

		node.append( ...kids );

		return node;
	};

	/**
	 * Colours a verdict or a check with one of the panel's colour tokens.
	 *
	 * @param {HTMLElement} node  Element.
	 * @param {string}      token Token: clean, warning, critical, notice, text-subtle or accent.
	 */
	const tone = ( node, token ) => {
		node.style.setProperty( '--khfd-tone', 'var(--khfd-' + token + ')' );
	};

	/**
	 * A button that one delegated listener acts on.
	 *
	 * @param {string} className Class.
	 * @param {string} text      Label.
	 * @param {string} action    Action, a key of `actions`.
	 * @param {number} [index]   Which entry of a list it acts on.
	 * @return {HTMLButtonElement} The button.
	 */
	const act = ( className, text, action, index ) => {
		const node = button( className, text );

		node.setAttribute( 'data-do', action );
		node.setAttribute( 'data-index', index );

		return node;
	};

	const status = make( 'p', 'khfd-status' );
	const body = make( 'div', 'khfd-body' );

	// Done stops picking; Move panel clears what the panel covers. Both show
	// only while picking (inspector.css). On a phone, while picking, this
	// status bar is all that is left of the panel: the bar the picking
	// happens under.
	const done = act( 'khfd-button', t( 'inspect.done' ), 'stop' );

	status.setAttribute( 'role', 'status' );
	own.node( host.append( make( 'style', '', css ) ) );
	panel.slot.textContent = '';
	panel.slot.append( h( 'div', 'khfd-statusbar', status, act( 'khfd-button', t( 'mode.move' ), 'move' ), done ), body );

	let model = null;
	let related = [];
	let choices = [];
	let moved = false;
	let settling = null;
	let fingerprint = '';
	let attribution = null;
	let attributionLoad = null;
	let sources = null;
	let interaction = null;
	let interactionLoad = null;
	let together = null;

	const picker = createPicker(
		ctx,
		( element, point ) => {
			stopPicking();
			choose( element, point );
		},
		accessibleName
	);

	// What is on top at a point, through open shadow roots, without our interface.
	const stackTop = ( x, y ) => composed( engine.siteStack( ctx.exclusion, x, y ).stack, x, y )[ 0 ] || null;
	const watch = createWatch( engine, ctx.exclusion, stackTop, ( why ) => stale( why ) );

	own.own( () => picker.dispose() );
	own.own( () => watch.stop() );
	own.own( () => settling && settling.dispose() );
	own.own( () => interaction && interaction.dispose() );
	own.own( () => attribution && attribution.dispose() );

	/**
	 * Loads Where the CSS comes from, once, from beside this file, with the
	 * same ?ver= so a plugin update replaces all three.
	 *
	 * @return {Promise<Object>} The attribution controller.
	 */
	function loadAttribution() {
		if ( ! attributionLoad ) {
			const url = new URL( 'khfd-attribution.js', import.meta.url );

			url.search = new URL( import.meta.url ).search;
			attributionLoad = import( url.href ).then( ( module ) => ( attribution = module.createAttribution( { strings, ui: panel.ui, host, site: ctx.site, exclusion: ctx.exclusion } ) ) );
			attributionLoad.catch( () => {
				attributionLoad = null;
			} );
		}

		return attributionLoad;
	}

	/**
	 * Loads How components interact, once, after the attribution bundle it
	 * borrows from, with the same ?ver=.
	 *
	 * @return {Promise<Object>} The interaction controller.
	 */
	function loadInteraction() {
		if ( ! interactionLoad ) {
			const url = new URL( 'khfd-interaction.js', import.meta.url );

			url.search = new URL( import.meta.url ).search;
			interactionLoad = loadAttribution().then( ( controller ) => import( url.href ).then( ( module ) => ( interaction = module.createInteraction( { strings, ui: panel.ui, attribution: controller } ) ) ) );
			interactionLoad.catch( () => {
				interactionLoad = null;
			} );
		}

		return interactionLoad;
	}

	/** Stops a read of the stylesheets, or an analysis, in progress. */
	const quiet = () => {
		if ( attribution ) {
			attribution.cancel();
		}

		if ( interaction ) {
			interaction.cancel();
		}
	};

	/**
	 * Replaces the body.
	 *
	 * @param {...Node} parts Its new content.
	 */
	function fill( ...parts ) {
		body.textContent = '';
		body.append( ...parts );
		body.scrollTop = 0;
	}

	/**
	 * Takes the panel's foot for Copy Element Report, ready to copy or not.
	 *
	 * @param {boolean} ready Whether there is an inspection to copy.
	 */
	function lend( ready ) {
		panel.useFoot( {
			label: t( 'inspect.copy' ),
			hint: t( 'inspect.copyHint' ),
			field: t( 'inspect.field' ),
			copy:
				ready &&
				( async () => {
					const text = report();

					return { method: await engine.copy( text ), text };
				} ),
		} );
	}

	/**
	 * Picking: instructions in the panel, the catcher over the page.
	 */
	function startPicking() {
		quiet();

		const how = h( 'div', 'khfd-verdict', h( 'p', '', t( 'inspect.pickText' ) ), h( 'p', '', t( 'inspect.pickKeys' ) ) );

		watch.stop();
		overlay.clear();
		root.setAttribute( 'data-picking', '' );
		status.textContent = '';
		status.append( h( 'b', '', t( 'inspect.pickTitle' ) ), ' ' + t( 'inspect.safe' ) );
		tone( how, 'accent' );
		fill( h( 'div', 'khfd-element', how ) );
		lend( false );
		picker.start();

		// On a phone the panel shrinks to the bar; focus goes to its Done.
		if ( window.matchMedia( '(max-width: 600px)' ).matches && host.root.activeElement ) {
			done.focus();
		}
	}

	/**
	 * Stops picking.
	 *
	 * @param {boolean} [said] Whether to say so and show the card (or the way back to picking).
	 */
	function stopPicking( said ) {
		const was = picker.active;

		// Done and Move panel are going away, and focus is not to go with them.
		if ( host.root.activeElement && host.root.activeElement.parentNode === done.parentNode ) {
			panel.focus();
		}

		picker.stop();
		root.removeAttribute( 'data-picking' );

		if ( said && was ) {
			if ( model ) {
				render();
				follow();
			} else {
				fill( act( 'khfd-button khfd-button--primary', t( 'mode.inspect' ), 'again' ) );
			}

			status.textContent = t( 'inspect.stopped' );
			panel.announce( t( 'inspect.stopped' ) );
		}
	}

	/**
	 * Inspects an element: measures it afresh, renders the card, draws it.
	 *
	 * @param {Element}     element The element.
	 * @param {Object|null} point   Where it was picked, if it was.
	 */
	function choose( element, point ) {
		if ( settling ) {
			settling.dispose();
			settling = null;
		}

		quiet();
		model = inspectElement( element, engine, point );
		fingerprint = watch.print( element );
		model.point = point;
		moved = false;
		related = ctx.findings().filter( ( finding ) => finding.element === element || finding.contributors.some( ( contributor ) => contributor.element === element ) );
		model.related = related;
		root.setAttribute( 'data-sheet', 'short' );
		panel.unfold();
		const v = render().verdict;

		draw();
		follow();
		panel.announce( v.title + ' ' + v.text );
	}

	/**
	 * Watches the page under the card until it changes, for as long as the
	 * card is shown and still current.
	 */
	function follow() {
		if ( model && ! moved && model.element.isConnected ) {
			watch.start( model.element, fingerprint );
		}
	}

	/**
	 * Draws the inspection with the overlay's own marks.
	 */
	function draw() {
		overlay.clear();

		if ( ! model.facts || model.hidden || model.empty ) {
			return;
		}

		overlay.highlight( model.element, 'primary', t( 'draw.inspected' ) );

		if ( model.cutter ) {
			overlay.highlight( model.cutter.element, 'secondary', t( 'draw.cuts' ) );
		}

		for ( const blocker of model.reach ? model.reach.blockers : [] ) {
			overlay.highlight( blocker.element, 'blocker', t( 'draw.takes' ) );
		}

		// The two boxes the stacking explanation compares, where they are not
		// already drawn.
		for ( const side of model.why && model.why.sides ? model.why.sides : [] ) {
			const box = side.rep.element;

			if ( box !== model.element && box !== side.element && ! model.reach.blockers.some( ( blocker ) => blocker.element === box ) ) {
				overlay.highlight( box, 'secondary', t( 'draw.context', null === side.rep.level ? t( 'why.flow' ) : t( 'why.level', side.rep.level ) ) );
			}
		}

		for ( const spot of model.reach ? model.reach.points : [] ) {
			overlay.point( model.element, spot.dx, spot.dy );
		}

		panel.avoid( overlay.bounds() );
	}

	/**
	 * Renders the card for the current model.
	 *
	 * @return {Object} Its view.
	 */
	function render() {
		const v = view( model, strings );
		const verdict = h( 'div', 'khfd-verdict', h( 'b', '', v.verdict.title ), ' ' + v.verdict.text + ' ', confidence( v.verdict.confidence, t( 'confidence.' + v.verdict.confidence ) ), ...v.verdict.notes.map( ( note ) => h( 'p', 'khfd-verdict__note', note ) ) );
		const stale = h( 'div', 'khfd-stale', h( 'p', 'khfd-stale__detail', t( 'inspect.' + ( moved || 'moved' ) ) ), act( 'khfd-button', t( 'inspect.recheck' ), 'recheck' ) );
		const checks = h( 'ul', 'khfd-checks' );
		const actions = h( 'div', 'khfd-actions', act( 'khfd-button khfd-more', t( 'inspect.more' ), 'more' ) );

		sources = h( 'div', 'khfd-sources', ...( model.facts ? [ act( 'khfd-button', t( 'inspect.sources' ), 'sources' ) ] : [] ) );
		together = h( 'div', 'khfd-sources', ...( model.facts ? [ act( 'khfd-button', t( 'inspect.interact' ), 'interact' ) ] : [] ) );
		const card = h(
			'div',
			'khfd-element',
			h( 'span', 'khfd-contributor__label', v.kind ),
			h( 'h3', 'khfd-finding__title', model.name ? '“' + model.name + '” ' : t( 'inspect.noName' ) + ' ', h( 'small', '', t( 'inspect.nameNote' ) ) ),
			h( 'code', 'khfd-mono', v.selector ),
			stale,
			verdict,
			...( v.why ? [ whyBox( v.why ) ] : [] ),
			checks,
			sources,
			together,
			actions
		);

		choices = [];
		stale.hidden = ! moved;
		tone( verdict, v.verdict.tone );
		status.textContent = t( 'tech.measured', px( model.viewport.width ), px( model.viewport.height ), number( model.viewport.devicePixelRatio ) );

		for ( const check of v.checks ) {
			const mark = make( 'i', '', check.mark );
			const item = h( 'li', 'khfd-check', mark, h( 'span', '', h( 'b', '', check.title ), check.text ) );

			mark.setAttribute( 'aria-hidden', 'true' );
			tone( item, check.state );
			checks.append( item );
		}

		if ( model.facts ) {
			actions.append( act( 'khfd-button khfd-button--primary', t( 'inspect.show' ), 'show' ) );
		}

		if ( model.parent ) {
			actions.append( act( 'khfd-button', t( 'inspect.parent' ), 'box', choices.push( model.parent ) - 1 ) );
		}

		actions.append( act( 'khfd-button', t( 'inspect.again' ), 'again' ) );

		if ( model.stack && model.stack.length > 1 ) {
			const list = h( 'div', 'khfd-boxes', h( 'p', '', t( 'inspect.stack' ) ) );

			for ( const entry of model.stack ) {
				const choice = act( 'khfd-button', entry.label, 'box', choices.push( entry ) - 1 );

				if ( entry.element === model.element ) {
					choice.setAttribute( 'aria-current', 'true' );
				}

				list.append( choice );
			}

			card.append( list );
		}

		// Findings of the current scan this element is part of: each opens its
		// card in Scan page.
		if ( related.length ) {
			card.append( h( 'div', 'khfd-boxes', h( 'p', '', t( 'inspect.inScan' ) ), ...related.map( ( finding, index ) => act( 'khfd-button', finding.title, 'finding', index ) ) ) );
		}

		if ( v.sections.length ) {
			const opener = act( 'khfd-details-toggle', t( 'card.details' ), 'details' );
			// The stacking explanation is on the card already, as the ladder.
			const details = h( 'div', 'khfd-details', ...v.sections.filter( ( entry ) => 'stacking' !== entry.key ).map( section ) );

			details.id = 'khfd-inspect-details';
			details.hidden = true;
			opener.setAttribute( 'aria-expanded', 'false' );
			opener.setAttribute( 'aria-controls', details.id );
			card.append( opener, details );
		}

		fill( card );
		lend( true );

		if ( attribution ) {
			attribution.show( model, sources );
		}

		if ( interaction ) {
			interaction.show( model, together );
		}

		return v;
	}

	/**
	 * Why the layer that takes the clicks paints on top: the summary, the
	 * label that says it is inferred, and the ladder of boxes that decide it.
	 *
	 * @param {Object} why From view(): summary, trapped, ladder.
	 * @return {HTMLElement} The box.
	 */
	function whyBox( why ) {
		const ladder = h( 'ol', 'khfd-ladder' );
		// The summary first; the ladder, its evidence, one toggle away. Open
		// where there is room for it, folded on a phone. The note that it is
		// inferred stays in view either way.
		const opener = act( 'khfd-details-toggle khfd-why__toggle', t( 'why.ladder' ), 'ladder' );
		const open = ! window.matchMedia( '(max-width: 600px)' ).matches;

		ladder.id = 'khfd-why-ladder';
		ladder.hidden = ! open;
		opener.setAttribute( 'aria-expanded', String( open ) );
		opener.setAttribute( 'aria-controls', ladder.id );

		for ( const step of why.ladder ) {
			const item = h( 'li', 'khfd-ladder__step', h( 'code', 'khfd-mono', step.label ), h( 'span', '', step.note ) );

			item.style.setProperty( '--khfd-depth', step.depth );
			item.setAttribute( 'data-role', step.role );
			ladder.append( item );
		}

		return h(
			'div',
			'khfd-why',
			h( 'p', '', h( 'b', '', t( 'why.title' ) ), ' ', confidence( 'likely', t( 'confidence.likely' ) ) ),
			h( 'p', '', why.summary ),
			...( why.trapped ? [ h( 'p', '', why.trapped ) ] : [] ),
			opener,
			ladder,
			h( 'p', 'khfd-why__note', t( 'why.inferred' ) )
		);
	}

	/**
	 * The report for the current model.
	 *
	 * @return {string} Markdown.
	 */
	const report = () => elementReport( model, strings, engine, { version: ctx.version, url: window.location.href, related, moved: moved && t( 'inspect.' + moved ), sources: attribution && attribution.section( model ), interaction: interaction && interaction.section( model ) } );

	/**
	 * Marks the card as describing a page that has since moved on.
	 *
	 * @param {string} [why] 'moved' (scrolled or resized), 'changed' or 'removed'.
	 */
	function stale( why ) {
		if ( model && ! moved && ! settling && ! picker.active ) {
			moved = 'string' === typeof why ? why : 'moved';
			watch.stop();

			const note = body.querySelector( '.khfd-stale' );

			if ( note ) {
				note.hidden = false;
				note.firstChild.textContent = t( 'inspect.' + moved );
			}
		}
	}

	const actions = {
		again: startPicking,

		stop: () => stopPicking( true ),
		move: panel.nudge,

		box: ( index ) => choose( choices[ index ].element, model.point ),

		recheck: () => choose( model.element, null ),

		finding: ( index ) => ctx.openFinding( related[ index ] ),

		/** Where is this CSS set?, on request. */
		sources() {
			const node = sources;
			const shown = model;

			loadAttribution().then(
				( controller ) => shown === model && controller.open( model, node ),
				() => {
					node.textContent = t( 'inspect.sourcesFailed' );
				}
			);
		},

		/**
		 * How do components interact here?, on request.
		 *
		 * @return {Promise<void>} Resolves when answered, stopped or failed.
		 */
		interact() {
			const node = together;
			const shown = model;

			return loadInteraction().then(
				( controller ) => shown === model && controller.open( model, node ),
				() => {
					node.textContent = t( 'inspect.interactFailed' );
				}
			);
		},

		/**
		 * Show on page: measures again and draws. Scrolls first, and only
		 * vertically, when none of the element is on screen, and measures once
		 * the page has stopped moving.
		 */
		show() {
			const element = model.element;

			if ( ! element.isConnected || ! engine.reveal( element.getBoundingClientRect(), root ) ) {
				choose( element, model.point );
				return;
			}

			let timer = 0;
			const settle = () => {
				window.clearTimeout( timer );
				timer = window.setTimeout( () => choose( element, null ), 160 );
			};

			settling = engine.lifecycle();
			settling.on( window, 'scroll', settle, { passive: true, capture: true } );
			settling.own( () => window.clearTimeout( timer ) );
			settle();
		},

		/**
		 * Details (phone) opens the sheet and the technical details; the
		 * toggle opens or closes them.
		 *
		 * @param {number}  index Unused.
		 * @param {boolean} more  Whether this is Details rather than the toggle.
		 */
		details( index, more ) {
			const control = body.querySelector( '[data-do="details"]' );

			root.setAttribute( 'data-sheet', 'full' );

			if ( ! more || 'true' !== control.getAttribute( 'aria-expanded' ) ) {
				toggle( control );
			}
		},

		more: () => actions.details( 0, true ),

		ladder: () => toggle( body.querySelector( '.khfd-why__toggle' ) ),
	};

	own.on( window, 'scroll', stale, { passive: true, capture: true } );
	own.on( window, 'resize', stale, { passive: true } );
	own.on( panel.slot, 'click', ( event ) => {
		const trigger = event.target.closest( '[data-do]' );

		if ( trigger ) {
			actions[ trigger.getAttribute( 'data-do' ) ]( parseInt( trigger.getAttribute( 'data-index' ), 10 ) );
		}
	} );

	return {
		/** Entering the mode: pick, unless there is already a card to show. */
		activate() {
			if ( model ) {
				render();
				draw();
				follow();
			} else {
				startPicking();
			}
		},

		/** Leaving the mode: stop picking and take the drawing down. The card stays. */
		deactivate() {
			quiet();
			stopPicking();
			watch.stop();
			overlay.clear();
			panel.useFoot( null );
		},

		/**
		 * Escape, from the panel.
		 *
		 * @return {boolean} Whether it stopped picking.
		 */
		escape() {
			const was = picker.active;

			stopPicking( true );

			return was;
		},

		/** Inspects an element directly. For tests. */
		inspect: choose,

		/** The current model. For tests. */
		model: () => model,

		/** Where the CSS comes from, once loaded. For tests. */
		attribution: () => attribution,

		/** How components interact, once loaded. For tests. */
		interaction: () => interaction,

		/** Asks "How do components interact here?" on the current card. For tests. */
		interact: () => actions.interact(),

		/** Whether the page under the card is watched, and what that has cost. For tests. */
		watching: () => ( { active: watch.active, ...watch.cost } ),

		/** Whether picking is on. */
		get picking() {
			return picker.active;
		},

		report,

		dispose() {
			root.removeAttribute( 'data-picking' );
			own.dispose();
		},
	};
}
