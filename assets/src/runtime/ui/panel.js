/**
 * The panel.
 *
 * Three things it is careful about.
 *
 * It overlays. It never docks, never sets a body margin, never narrows the
 * content and never adds scroll width. A diagnostic that reflows the page in
 * order to show you what is wrong with the layout has changed the thing it was
 * asked to measure.
 *
 * It builds every node with createElement and writes every string with
 * textContent. Element labels, class names and selectors all come from the site
 * being scanned, which means they are untrusted input, and the one place a
 * scanner must never introduce a script is the page it is inspecting.
 *
 * It renders incrementally. A status change updates a line of text; the finding
 * cards are only rebuilt when a new scan produces a new set of findings. So a
 * person who has expanded Technical details, or is sitting on a Show Elements
 * button, keeps their place while the rest of the panel updates around them.
 * Card controls are handled by one delegated listener, which is also what
 * keeps repeated scans from accumulating listeners.
 */

import { SESSION_STATE } from '../session/scan-session.js';
import { doctorStateText, present, showAnnouncement, statusText, summarize, supersededBy, symptomText } from './present.js';

/**
 * Creates the panel.
 *
 * @param {Object} options Host, lifecycle, strings and the actions it can ask for.
 * @return {Object} The panel.
 */
export function createPanel( options ) {
	const { host, lifecycle, strings, direction, onClose, onRescan, onShow, onHide, onCopy, onCopyReport, onMode, onEscape, onCompare } = options;
	const { t } = strings;

	let sequence = 0;

	/**
	 * An element with a class and optional text.
	 *
	 * @param {string} tag       Tag name.
	 * @param {string} className Class name.
	 * @param {string} [text]    Text content.
	 * @return {HTMLElement} The element.
	 */
	function make( tag, className, text ) {
		const node = document.createElement( tag );

		if ( className ) {
			node.className = className;
		}

		if ( undefined !== text ) {
			node.textContent = text;
		}

		return node;
	}

	/**
	 * A button.
	 *
	 * @param {string} className Class name.
	 * @param {string} text      Label.
	 * @return {HTMLButtonElement} The button.
	 */
	function button( className, text ) {
		const node = make( 'button', className, text );

		node.type = 'button';

		return node;
	}

	/**
	 * Sets text only when it differs, so a live region is not re-announced.
	 *
	 * @param {HTMLElement} node Node.
	 * @param {string}      text Text.
	 */
	function setText( node, text ) {
		if ( node.textContent !== text ) {
			node.textContent = text;
		}
	}

	const panel = make( 'section', 'khfd-panel' );

	// A dialog that does not take the page hostage: the panel is announced and
	// reachable, and Tab still walks into the page behind it, because an
	// administrator inspecting their own site needs to get to it.
	panel.setAttribute( 'role', 'dialog' );
	panel.setAttribute( 'aria-modal', 'false' );
	panel.setAttribute( 'tabindex', '-1' );
	panel.setAttribute( 'dir', 'rtl' === direction ? 'rtl' : 'ltr' );

	const head = make( 'div', 'khfd-head' );
	const title = make( 'h2', 'khfd-title' );

	// The full name, and a short one that the stylesheet swaps in where the
	// full one would wrap (a 360px phone). Only one is ever displayed, so only
	// one is in the panel's accessible name.
	title.append( make( 'span', 'khfd-title__full', t( 'panel.title' ) ), make( 'span', 'khfd-title__short', t( 'panel.titleShort' ) ) );
	title.id = 'khfd-panel-title';
	panel.setAttribute( 'aria-labelledby', title.id );

	// The product mark, which is also the scan indicator: the stylesheet sweeps
	// it while data-scan says the Doctors are working. Presentational, and the
	// status line beside it says the same thing in words.
	const mark = make( 'span', 'khfd-mark' );

	mark.setAttribute( 'aria-hidden', 'true' );

	const rescan = button( 'khfd-button khfd-rescan', t( 'panel.rescan' ) );
	const close = button( 'khfd-close', '×' );

	// Move and Minimise, in Inspect element (where Rescan is not shown), clear
	// the panel off the page without losing anything in it: the inspection,
	// its answers and what is drawn all stay. Move takes it to the next
	// corner (desktop); Minimise folds it to this head and back.
	const move = button( 'khfd-close khfd-move', '⇆' );
	const min = button( 'khfd-close khfd-min', '–' );

	close.setAttribute( 'aria-label', t( 'panel.close' ) );
	move.setAttribute( 'aria-label', t( 'mode.move' ) );
	min.setAttribute( 'aria-label', t( 'panel.minimise' ) );
	min.setAttribute( 'aria-pressed', 'false' );
	move.title = t( 'mode.move' );
	min.title = t( 'panel.minimise' );

	head.appendChild( mark );
	head.appendChild( title );
	head.appendChild( rescan );
	head.appendChild( move );
	head.appendChild( min );
	head.appendChild( close );

	// Scan page | Inspect element. A pair of toggle buttons rather than tabs:
	// each mode keeps its own state, and switching never rescans. Each icon is
	// the stylesheet's, drawn from data-mode.
	const modebar = make( 'div', 'khfd-modebar' );
	const modes = {};

	modebar.setAttribute( 'role', 'group' );
	modebar.setAttribute( 'aria-label', t( 'mode.label' ) );

	for ( const key of [ 'scan', 'inspect' ] ) {
		const control = button( 'khfd-mode', t( 'mode.' + key ) );

		control.setAttribute( 'data-mode', key );
		control.setAttribute( 'aria-pressed', String( 'scan' === key ) );
		modebar.appendChild( control );
		modes[ key ] = control;
		lifecycle.on( control, 'click', () => setMode( key ) );
	}

	// Progress is announced politely, so a screen reader hears the scan finish
	// without being interrupted mid-sentence.
	const statusbar = make( 'div', 'khfd-statusbar' );
	const status = make( 'p', 'khfd-status', t( 'status.waiting' ) );

	status.setAttribute( 'role', 'status' );
	status.setAttribute( 'aria-live', 'polite' );

	// Every measurement in the panel was taken against this viewport, so it is
	// worth having on screen while reading them. It is hidden from assistive
	// technology because Technical Details states it properly, with a label -
	// here it would be two unexplained numbers read out after the status.
	const viewport = make( 'span', 'khfd-viewport' );

	viewport.setAttribute( 'aria-hidden', 'true' );

	statusbar.appendChild( status );
	statusbar.appendChild( viewport );

	// Responses to the person's own actions - shown, copied, changed - go to a
	// second, visually hidden region so they do not overwrite the scan status.
	const announcer = make( 'p', 'khfd-announce' );

	announcer.setAttribute( 'role', 'status' );
	announcer.setAttribute( 'aria-live', 'polite' );

	const stale = make( 'div', 'khfd-stale' );
	const staleTitle = make( 'p', 'khfd-stale__title', t( 'stale.viewport' ) );
	const staleDetail = make( 'p', 'khfd-stale__detail' );
	const staleRescan = button( 'khfd-button khfd-button--primary khfd-stale__rescan', t( 'panel.rescan' ) );

	stale.hidden = true;
	stale.appendChild( staleTitle );
	stale.appendChild( staleDetail );
	stale.appendChild( staleRescan );

	const body = make( 'div', 'khfd-body' );
	const doctors = make( 'ul', 'khfd-doctors' );
	const findings = make( 'ul', 'khfd-findings' );
	const empty = make( 'div', 'khfd-empty' );
	const note = make( 'p', 'khfd-note', t( 'panel.adminNote' ) );

	doctors.setAttribute( 'aria-label', t( 'panel.checks' ) );
	findings.setAttribute( 'aria-label', t( 'panel.findings' ) );

	// Where the responsive comparison puts itself once loaded (khfd-compare.js).
	// Until it is asked for, one control and nothing else: no module, no
	// listener on the window, no measurement.
	const compareSlot = make( 'div', 'khfd-compare' );
	const compareOpen = button( 'khfd-button khfd-compare__open', t( 'compare.open' ) );

	compareSlot.appendChild( compareOpen );
	lifecycle.on( compareOpen, 'click', () => onCompare && onCompare() );

	body.appendChild( compareSlot );
	body.appendChild( doctors );
	body.appendChild( findings );
	body.appendChild( empty );
	body.appendChild( note );

	// The foot stays put while the body scrolls: the whole scan, copied in one
	// action, is the thing to do once the findings have been read, and on a
	// phone the last card is a long way down. The hint says what the copy is
	// for and that it goes nowhere on its own.
	const foot = make( 'div', 'khfd-foot' );
	const reportManual = document.createElement( 'textarea' );
	const reportLine = make( 'p', 'khfd-foot__message' );
	const reportRow = make( 'div', 'khfd-foot__row' );
	const reportHint = make( 'p', 'khfd-foot__hint', t( 'panel.reportHint' ) );
	const reportButton = button( 'khfd-button khfd-report', t( 'panel.copyReport' ) );

	reportManual.className = 'khfd-copy-manual khfd-mono';
	reportManual.readOnly = true;
	reportManual.hidden = true;
	reportManual.setAttribute( 'aria-label', t( 'report.field' ) );
	reportLine.hidden = true;
	reportHint.id = 'khfd-report-hint';
	reportButton.setAttribute( 'aria-describedby', reportHint.id );
	reportButton.setAttribute( 'aria-disabled', 'true' );

	reportRow.appendChild( reportHint );
	reportRow.appendChild( reportButton );
	foot.appendChild( reportManual );
	foot.appendChild( reportLine );
	foot.appendChild( reportRow );

	// Where Inspect element puts its own interface, once it has loaded.
	const slot = make( 'div', 'khfd-inspect' );

	panel.appendChild( head );
	panel.appendChild( modebar );
	panel.appendChild( statusbar );
	panel.appendChild( announcer );
	panel.appendChild( stale );
	panel.appendChild( body );
	panel.appendChild( foot );
	panel.appendChild( slot );
	panel.setAttribute( 'data-mode', 'scan' );

	host.append( panel );

	/** Doctor list items, by id. */
	const doctorItems = new Map();

	/** The findings currently rendered, by id. */
	const byId = new Map();

	let renderedFindings = null;
	let current = null;
	let active = null;

	/** Inspect element, while it has the foot (useFoot). */
	let lender = null;

	/** A report needs a finished scan to describe. */
	const reportReady = () => !! current && ( SESSION_STATE.COMPLETE === current.state || SESSION_STATE.FAILED === current.state );

	/**
	 * Keeps the panel on the part of the page that is actually on screen.
	 *
	 * A fixed element is placed in the layout viewport. On a phone, a page that
	 * already overflows sideways makes the layout viewport wider than the
	 * screen (Chrome: 408px of layout on a 390px screen), so a panel inset 8px
	 * from its right edge starts 18px past the screen's. The visual viewport is
	 * the screen, so the insets grow by the gap between the two.
	 *
	 * The box the panel is placed in is read off the panel itself - its edges
	 * plus its used insets - because nothing else reports it: Chrome gives
	 * documentElement.clientWidth as 390 there, and innerWidth counts a
	 * desktop's classic scrollbar.
	 *
	 * Only at a page scale of 1 or less. A person who has pinched in has asked
	 * to see part of the page larger, the panel included, and a panel that
	 * followed them around the zoomed page would cover what they zoomed into.
	 * Nothing in the page is touched: these are custom properties on our own
	 * element, read by our own stylesheet.
	 */
	function fit() {
		const visual = window.visualViewport;
		const gap = { t: 0, r: 0, b: 0, l: 0 };

		if ( visual && visual.scale <= 1.01 ) {
			const rect = panel.getBoundingClientRect();
			const used = window.getComputedStyle( panel );
			const box = {
				top: rect.top - parseFloat( used.top ),
				right: rect.right + parseFloat( used.right ),
				bottom: rect.bottom + parseFloat( used.bottom ),
				left: rect.left - parseFloat( used.left ),
			};

			gap.t = visual.offsetTop - box.top;
			gap.l = visual.offsetLeft - box.left;
			gap.r = box.right - visual.offsetLeft - visual.width;
			gap.b = box.bottom - visual.offsetTop - visual.height;
		}

		for ( const side of Object.keys( gap ) ) {
			panel.style.setProperty( '--khfd-fit-' + side, Math.max( 0, Math.round( gap[ side ] ) ) + 'px' );
		}
	}

	fit();

	// Measured again once the arrival animation (a 6px translate) has ended,
	// so the vertical gap is not read off a moving panel.
	lifecycle.on( panel, 'animationend', ( event ) => event.target === panel && fit() );

	if ( window.visualViewport ) {
		lifecycle.on( window.visualViewport, 'resize', fit, { passive: true } );
		lifecycle.on( window.visualViewport, 'scroll', fit, { passive: true } );
	}

	lifecycle.on( close, 'click', () => onClose() );
	lifecycle.on( move, 'click', () => nudge() );
	lifecycle.on( min, 'click', () => fold( 'true' !== min.getAttribute( 'aria-pressed' ) ) );

	lifecycle.on( rescan, 'click', () => {
		if ( 'true' !== rescan.getAttribute( 'aria-disabled' ) ) {
			onRescan();
		}
	} );

	lifecycle.on( staleRescan, 'click', () => {
		// The banner disappears once the new scan starts; focus goes to the
		// Rescan control that stays.
		rescan.focus();
		onRescan();
	} );

	// Escape closes, from anywhere - the panel, the overlay, or the page - which
	// is what a person expects from something floating over their site. The
	// listener is on the document rather than the panel so it still works when
	// focus has wandered back into the page.
	//
	// It only *consumes* the key when focus is inside the panel. A scanner that
	// swallowed every Escape would break the site's own dialogs and menus for
	// as long as it was open, which is a change to the page - and this plugin
	// does not change the page it is inspecting.
	lifecycle.on(
		document,
		'keydown',
		( event ) => {
			if ( 'Escape' !== event.key ) {
				return;
			}

			// Picking an element is the innermost thing that can be going on,
			// so Escape stops that first - and that is all it does: the page's
			// own dialogs and menus do not also take it as theirs to close.
			if ( onEscape && onEscape() ) {
				event.preventDefault();
				event.stopPropagation();
				return;
			}

			if ( host.root.activeElement ) {
				event.stopPropagation();
			}

			onClose();
		},
		true
	);

	lifecycle.on( reportButton, 'click', async () => {
		if ( 'true' === reportButton.getAttribute( 'aria-disabled' ) ) {
			return;
		}

		const result = await ( lender ? lender.copy() : onCopyReport() );

		reportButton.focus( { preventScroll: true } );

		const text = t( 'manual' === result.method ? 'report.manual' : 'report.done' );

		reportManual.value = 'manual' === result.method ? result.text : '';
		reportManual.hidden = 'manual' !== result.method;
		reportLine.textContent = text;
		reportLine.hidden = false;
		announce( text );
	} );

	lifecycle.on( findings, 'click', ( event ) => {
		const trigger = event.target.closest( 'button[data-action]' );

		if ( ! trigger || ! findings.contains( trigger ) ) {
			return;
		}

		const finding = byId.get( trigger.getAttribute( 'data-finding' ) );
		const action = trigger.getAttribute( 'data-action' );

		// Show Elements is unavailable once the measurements are stale, but a
		// control that does nothing and says nothing is its own small mystery.
		if ( 'true' === trigger.getAttribute( 'aria-disabled' ) ) {
			if ( 'show' === action ) {
				const text = t( 'show.staleViewport' );

				message( trigger.closest( '.khfd-finding' ), text );
				announce( text );
			}

			return;
		}

		if ( 'details' === action ) {
			toggleDetails( trigger );
		} else if ( finding && 'show' === action ) {
			toggleShow( finding, parseInt( trigger.getAttribute( 'data-contributor' ), 10 ), trigger );
		} else if ( finding && 'copy' === action ) {
			copyFinding( finding, trigger );
		}
	} );

	/**
	 * Says something to assistive technology about what just happened.
	 *
	 * @param {string} text Message.
	 */
	function announce( text ) {
		// Clearing first makes a repeated message announce again.
		announcer.textContent = '';
		announcer.textContent = text;
	}

	/**
	 * The visible message line on a card.
	 *
	 * @param {HTMLElement} card Card.
	 * @param {string}      text Message, or '' to clear.
	 */
	function message( card, text ) {
		const line = card.querySelector( '.khfd-finding__message' );

		line.textContent = text;
		line.hidden = ! text;
	}

	/**
	 * Marks a Show control pressed or not.
	 *
	 * @param {HTMLElement} trigger Button.
	 * @param {boolean}     pressed State.
	 */
	function setPressed( trigger, pressed ) {
		trigger.setAttribute( 'aria-pressed', pressed ? 'true' : 'false' );
	}

	/**
	 * Moves the panel out of the way of what Show Elements has drawn.
	 *
	 * The panel sits in the bottom corner, and so does a chat launcher, a
	 * back-to-top button and most of the other things Floating UI Inspector
	 * reports - so for those findings the panel was reliably covering the one
	 * thing it had just been asked to point at. The locator cannot help: a
	 * component pinned to the viewport does not come out from under the panel
	 * by scrolling, and a hidden landing is about where the page already is.
	 *
	 * So the panel moves instead. Four corners are tried in order and the first
	 * one that covers none of the drawing wins; if all four cover some of it,
	 * nothing moves, because a corner that is no better is a corner not worth
	 * the jump. Only insets change - the panel keeps its size, adds no scroll
	 * extent and touches nothing in the page either way.
	 *
	 * @param {Object|null} box What is drawn, in viewport coordinates, or null.
	 */
	function avoid( box ) {
		panel.removeAttribute( 'data-side' );

		if ( ! box ) {
			return;
		}

		for ( const side of [ '', 'start', 'top', 'top-start' ] ) {
			if ( side ) {
				panel.setAttribute( 'data-side', side );
			}

			const rect = panel.getBoundingClientRect();

			if ( rect.right <= box.left || rect.left >= box.right || rect.bottom <= box.top || rect.top >= box.bottom ) {
				return;
			}
		}

		panel.removeAttribute( 'data-side' );
	}

	/**
	 * Moves the panel to its next corner, when the person asks.
	 *
	 * While Inspect element is picking, nothing is drawn yet for avoid() to
	 * steer by, and a chat launcher or a cookie bar pinned under the panel
	 * cannot be scrolled out from under it - so Move panel lets the person
	 * clear it. On a phone the panel spans the width, so there are two places:
	 * the bottom and, while picking, the top (styles.css).
	 */
	function nudge() {
		const sides = window.matchMedia( '(max-width: 600px)' ).matches ? [ '', 'top' ] : [ '', 'start', 'top', 'top-start' ];
		const next = sides[ ( sides.indexOf( panel.getAttribute( 'data-side' ) || '' ) + 1 ) % sides.length ];

		if ( next ) {
			panel.setAttribute( 'data-side', next );
		} else {
			panel.removeAttribute( 'data-side' );
		}
	}

	/**
	 * Folds the panel down to its head, or opens it again. Nothing is reset:
	 * only what is displayed changes, and focus stays on the control.
	 *
	 * @param {boolean} folded Whether to fold.
	 */
	function fold( folded ) {
		if ( folded === panel.hasAttribute( 'data-min' ) ) {
			return;
		}

		min.setAttribute( 'aria-pressed', String( folded ) );
		setText( min, folded ? '+' : '–' );

		if ( folded ) {
			panel.setAttribute( 'data-min', '' );
		} else {
			panel.removeAttribute( 'data-min' );
		}

		announce( t( folded ? 'panel.minimised' : 'panel.restored' ) );
	}

	/**
	 * Switches between Scan page and Inspect element.
	 *
	 * Only what is shown changes. The scan, its findings and the stale banner
	 * stay as they are underneath, so coming back is coming back to the same
	 * scan; whatever either mode has drawn on the page is cleared on the way.
	 *
	 * @param {string} next 'scan' or 'inspect'.
	 */
	function setMode( next ) {
		if ( panel.getAttribute( 'data-mode' ) === next ) {
			return;
		}

		releaseActive();
		fold( false );
		panel.setAttribute( 'data-mode', next );

		for ( const key in modes ) {
			modes[ key ].setAttribute( 'aria-pressed', String( key === next ) );
		}

		onMode( next );
	}

	/**
	 * Lends the foot - Copy Report, its hint, its message and its fallback -
	 * to Inspect element, or takes it back (null). The message and fallback
	 * described the other mode's copy, so they go either way.
	 *
	 * @param {Object|null} owner { label, hint, field, copy } where copy() resolves to
	 *                            { method, text }, or is null while there is
	 *                            nothing to copy.
	 */
	function useFoot( owner ) {
		lender = owner;
		setText( reportButton, owner ? owner.label : t( 'panel.copyReport' ) );
		setText( reportHint, owner ? owner.hint : t( 'panel.reportHint' ) );
		reportManual.setAttribute( 'aria-label', owner ? owner.field : t( 'report.field' ) );
		reportLine.hidden = reportManual.hidden = true;
		reportButton.setAttribute( 'aria-disabled', String( owner ? ! owner.copy : ! reportReady() ) );
		// Inspect element with nothing inspected - picking, or stopped before
		// a pick - has no report to offer, so it shows none rather than a
		// control that does nothing.
		foot.hidden = !! owner && ! owner.copy;
	}

	/**
	 * Clears whatever Show Elements is currently drawing.
	 */
	function releaseActive() {
		if ( active ) {
			setPressed( active, false );
			active = null;
		}

		avoid( null );
		onHide();
	}

	/**
	 * Shows or hides one contributor.
	 *
	 * @param {Object}      finding Finding.
	 * @param {number}      index   Contributor index.
	 * @param {HTMLElement} trigger The button pressed.
	 */
	function toggleShow( finding, index, trigger ) {
		const card = trigger.closest( '.khfd-finding' );

		if ( active === trigger ) {
			releaseActive();
			message( card, '' );
			announce( t( 'show.hidden' ) );
			return;
		}

		releaseActive();

		const result = onShow( finding, index );

		if ( 'shown' === result.status ) {
			active = trigger;
			setPressed( trigger, true );
			avoid( result.bounds );

			// Drawn, but what was drawn is no longer what the scan measured -
			// a blocker that moved or went away. Said, not hidden.
			const note = result.note ? t( result.note ) : '';

			message( card, note );
			announce( showAnnouncement( finding, index, strings ) + ( note ? ' ' + note : '' ) );
			return;
		}

		const keys = { 'stale-target': 'show.staleTarget', 'not-rendered': 'show.notRendered', 'stale-viewport': 'show.staleViewport' };
		const text = t( keys[ result.status ] || 'show.staleTarget' );

		message( card, text );
		announce( text );
	}

	/**
	 * Copies one finding's details.
	 *
	 * @param {Object}      finding Finding.
	 * @param {HTMLElement} trigger The button pressed.
	 */
	async function copyFinding( finding, trigger ) {
		const card = trigger.closest( '.khfd-finding' );
		const result = await onCopy( finding );

		// The fallback copy path briefly focuses a buffer; focus comes back here.
		trigger.focus( { preventScroll: true } );

		const manual = card.querySelector( '.khfd-copy-manual' );

		if ( 'manual' === result.method ) {
			manual.value = result.text;
			manual.hidden = false;
			message( card, t( 'copy.manual' ) );
			announce( t( 'copy.manual' ) );
			return;
		}

		manual.hidden = true;
		message( card, t( 'copy.done' ) );
		announce( t( 'copy.done' ) );
	}

	/**
	 * Expands or collapses Technical details.
	 *
	 * @param {HTMLElement} trigger The toggle.
	 */
	function toggleDetails( trigger ) {
		const region = host.root.getElementById( trigger.getAttribute( 'aria-controls' ) );
		const expanded = 'true' === trigger.getAttribute( 'aria-expanded' );

		trigger.setAttribute( 'aria-expanded', expanded ? 'false' : 'true' );
		region.hidden = expanded;
	}

	/**
	 * A confidence, as the word and a three-step meter.
	 *
	 * Severity says how serious the finding is; confidence says how strong the
	 * evidence behind it is. They are different questions, so they are given
	 * different shapes - severity a filled, capped badge, confidence this: no
	 * fill, no border, the word, and three steps of which one, two or three are
	 * lit. The vocabulary already has exactly three levels, so the meter shows a
	 * scale the engine keeps rather than inventing one, and the word is always
	 * present, so the meter never has to be read on its own.
	 *
	 * @param {string} level Confidence key: confirmed, likely or context.
	 * @param {string} text  The word, already translated.
	 * @return {HTMLElement} The read-out.
	 */
	function confidence( level, text ) {
		const node = make( 'span', 'khfd-confidence' );
		const meter = make( 'span', 'khfd-confidence__meter' );

		node.setAttribute( 'data-level', level );
		node.appendChild( make( 'span', '', text ) );

		meter.setAttribute( 'aria-hidden', 'true' );
		meter.appendChild( make( 'i' ) );
		meter.appendChild( make( 'i' ) );
		meter.appendChild( make( 'i' ) );
		node.appendChild( meter );

		return node;
	}

	/**
	 * Renders one technical section.
	 *
	 * @param {Object} finding Finding.
	 * @param {Object} section Section from the presenter.
	 * @return {HTMLElement} The section.
	 */
	function renderSection( finding, section ) {
		const node = make( 'section', 'khfd-section khfd-section--' + section.key );

		if ( section.title ) {
			node.appendChild( make( 'h4', 'khfd-section__title', section.title ) );
		}

		for ( const paragraph of section.intro || [] ) {
			node.appendChild( make( 'p', 'khfd-section__text', paragraph ) );
		}

		if ( section.rows && section.rows.length ) {
			const list = make( 'dl', 'khfd-rows' );

			for ( const row of section.rows ) {
				list.appendChild( make( 'dt', 'khfd-rows__label', row.label ) );
				list.appendChild( make( 'dd', 'khfd-rows__value' + ( row.mono ? ' khfd-mono' : '' ), row.value ) );
			}

			node.appendChild( list );
		}

		if ( section.code && section.code.length ) {
			const list = make( 'ul', 'khfd-code-list' );

			for ( const line of section.code ) {
				const item = make( 'li' );

				item.appendChild( make( 'code', 'khfd-mono', line ) );
				list.appendChild( item );
			}

			node.appendChild( list );
		}

		for ( const paragraph of section.paragraphs || [] ) {
			node.appendChild( make( 'p', 'khfd-section__text', paragraph ) );
		}

		if ( section.contributors && section.contributors.length ) {
			const list = make( 'ul', 'khfd-others' );

			for ( const contributor of section.contributors ) {
				const item = make( 'li', 'khfd-others__item' );
				const show = button( 'khfd-button khfd-show', t( 'card.show' ) );

				show.setAttribute( 'data-action', 'show' );
				show.setAttribute( 'data-finding', finding.id );
				show.setAttribute( 'data-contributor', String( contributor.index ) );
				show.setAttribute( 'aria-pressed', 'false' );
				show.setAttribute( 'aria-label', t( 'card.showNamed', contributor.label ) );

				// Selector, then its control, then the sentence about it across
				// the full width - the same shape as the card's own element row.
				item.appendChild( make( 'code', 'khfd-mono khfd-others__label', contributor.label ) );
				item.appendChild( show );
				item.appendChild( make( 'span', 'khfd-others__text', contributor.text ) );
				list.appendChild( item );
			}

			node.appendChild( list );
		}

		return node;
	}

	/**
	 * Renders one finding card.
	 *
	 * @param {Object}        finding    Finding.
	 * @param {Array<Object>} superseded Findings the arbiter dropped in favour of it.
	 * @return {HTMLElement} The card.
	 */
	function renderFinding( finding, superseded ) {
		const view = present( finding, strings, superseded );
		const item = make( 'li', 'khfd-finding' );
		const heading = make( 'h3', 'khfd-finding__title', view.title );

		// Five cards carry five buttons called Show Elements. Each one is
		// described by its own card's title, so a screen reader listing the
		// buttons can tell them apart without the visible label changing.
		heading.id = 'khfd-finding-' + finding.id + '-' + ++sequence;

		item.setAttribute( 'data-rule', finding.ruleId );
		item.setAttribute( 'data-severity', finding.severity );

		// Severity first, then the title: a reader going down the panel meets
		// how serious it is before what it is, which is the order they asked.
		const labels = make( 'p', 'khfd-finding__labels' );

		labels.appendChild( make( 'span', 'khfd-severity khfd-severity--' + finding.severity, view.severity ) );
		labels.appendChild( confidence( finding.confidence, view.condition ) );
		item.appendChild( labels );
		item.appendChild( heading );

		if ( view.summary ) {
			item.appendChild( make( 'p', 'khfd-finding__text', view.summary ) );
		}

		if ( view.primary ) {
			const who = make( 'p', 'khfd-contributor' );

			who.appendChild( make( 'span', 'khfd-contributor__label', view.primaryLabel ) );

			if ( view.primary.confidence ) {
				who.appendChild( confidence( view.primary.level, view.primary.confidence ) );
			}

			// Last in the markup and first in the grid's second row, so a
			// selector a page builder wrote gets the full width to wrap in
			// rather than a column beside its own label.
			who.appendChild( make( 'code', 'khfd-finding__element khfd-mono', view.primary.label ) );
			item.appendChild( who );
		} else if ( 'viewport' === finding.doctor ) {
			item.appendChild( make( 'p', 'khfd-contributor khfd-contributor--none', t( 'card.noContributor' ) ) );
		}

		const actions = make( 'div', 'khfd-actions' );

		if ( view.canShow ) {
			const show = button( 'khfd-button khfd-button--primary khfd-show', t( 'card.show' ) );

			show.setAttribute( 'data-action', 'show' );
			show.setAttribute( 'data-finding', finding.id );
			show.setAttribute( 'data-contributor', '0' );
			show.setAttribute( 'aria-pressed', 'false' );
			actions.appendChild( show );
		}

		const copy = button( 'khfd-button khfd-copy', t( 'card.copy' ) );

		copy.setAttribute( 'data-action', 'copy' );
		copy.setAttribute( 'data-finding', finding.id );
		actions.appendChild( copy );
		item.appendChild( actions );

		for ( const control of actions.children ) {
			control.setAttribute( 'aria-describedby', heading.id );
		}

		const line = make( 'p', 'khfd-finding__message' );

		line.hidden = true;
		item.appendChild( line );

		const manual = document.createElement( 'textarea' );

		manual.className = 'khfd-copy-manual khfd-mono';
		manual.readOnly = true;
		manual.hidden = true;
		manual.setAttribute( 'aria-label', t( 'copy.field' ) );
		item.appendChild( manual );

		if ( view.sections.length ) {
			const id = 'khfd-details-' + finding.id + '-' + ++sequence;
			const toggle = button( 'khfd-details-toggle', t( 'card.details' ) );
			const details = make( 'div', 'khfd-details' );

			toggle.setAttribute( 'data-action', 'details' );
			toggle.setAttribute( 'aria-expanded', 'false' );
			toggle.setAttribute( 'aria-controls', id );
			toggle.setAttribute( 'aria-describedby', heading.id );

			details.id = id;
			details.hidden = true;

			for ( const section of view.sections ) {
				details.appendChild( renderSection( finding, section ) );
			}

			item.appendChild( toggle );
			item.appendChild( details );
		}

		return item;
	}

	/**
	 * The empty state.
	 *
	 * This is the one place a diagnostic can quietly lie. It may only say
	 * "no issues detected" about checks that actually ran and actually
	 * finished; anything else - a skipped check, a failed one, a partial one -
	 * has to say so instead, and it never says anything about the checks that
	 * did not run.
	 *
	 * @param {Object} state   Session state.
	 * @param {Object} summary Which Doctors ran and finished.
	 */
	function renderEmpty( state, summary ) {
		const lines = [];

		if ( SESSION_STATE.FAILED === state.state ) {
			lines.push( [ 'khfd-empty__text', t( 'empty.failed' ) ] );
		} else if ( SESSION_STATE.COMPLETE === state.state && ! state.findings.length ) {
			if ( summary.unfinished.length ) {
				lines.push( [ 'khfd-empty__text', t( 'empty.incomplete' ) ] );
			} else if ( summary.ran.length ) {
				// Naming the checks that ran, and any that did not, is what
				// stops a clean result from reading as a clean bill of health
				// for more than was examined. Both lists come from the
				// registry, so neither goes stale as Doctors ship.
				const titles = ( list ) => list.map( ( doctor ) => doctor.title ).join( ', ' );

				lines.push( [ 'khfd-empty__title', t( 'empty.noIssuesTitle' ) ], [ 'khfd-empty__text', t( 'empty.noIssuesText' ) ], [ 'khfd-empty__text', t( 'empty.ranChecks', titles( summary.ran ) ) ] );

				if ( summary.skipped.length ) {
					lines.push( [ 'khfd-empty__text', t( 'empty.notRun', titles( summary.skipped ) ) ] );
				}

				// What a clean result does not cover, as the two things to do
				// next: a scan is one width and one state of the page, and the
				// usual "but it breaks on my phone" is a different width or a
				// menu that was closed.
				lines.push( [ 'khfd-empty__next', t( 'empty.nextTitle' ) ], [ 'khfd-empty__tip', t( 'empty.nextWidth' ) ], [ 'khfd-empty__tip', t( 'empty.nextState' ) ] );
			} else {
				lines.push( [ 'khfd-empty__text', t( 'empty.noChecks' ) ] );
			}
		}

		const signature = lines.map( ( line ) => line[ 1 ] ).join( '\n' );

		if ( empty.getAttribute( 'data-signature' ) === signature ) {
			return;
		}

		empty.setAttribute( 'data-signature', signature );
		empty.textContent = '';

		for ( const [ className, text ] of lines ) {
			empty.appendChild( make( 'p', className, text ) );
		}
	}

	/**
	 * What the panel as a whole is doing, for the stylesheet.
	 *
	 * The word in the status line is the statement; this is the same fact as an
	 * attribute, so that the mark can sweep while a scan is running and the
	 * status line can be coloured by its own meaning. Nothing is said here that
	 * statusText() does not already say in words.
	 *
	 * @param {Object} state   Session state.
	 * @param {Object} summary Which Doctors ran and finished.
	 * @return {string} A scan state.
	 */
	function scanState( state, summary ) {
		if ( SESSION_STATE.CHECKING === state.state ) {
			return 'checking';
		}

		if ( SESSION_STATE.FAILED === state.state ) {
			return 'failed';
		}

		if ( SESSION_STATE.COMPLETE !== state.state ) {
			return 'waiting';
		}

		if ( state.stale ) {
			return 'stale';
		}

		if ( summary.unfinished.length ) {
			return 'incomplete';
		}

		return state.findings.length ? 'issues' : 'clean';
	}

	/**
	 * Enables or disables every Show control, for a stale scan.
	 *
	 * @param {boolean} disabled Whether to disable.
	 */
	function setShowDisabled( disabled ) {
		for ( const control of findings.querySelectorAll( 'button[data-action="show"]' ) ) {
			control.setAttribute( 'aria-disabled', disabled ? 'true' : 'false' );
		}
	}

	return {
		element: panel,

		/**
		 * Moves focus into the panel.
		 */
		focus() {
			panel.focus();
		},

		announce,
		avoid,
		nudge,

		/** Opens a folded panel: a new inspection is shown, not hidden. */
		unfold: () => fold( false ),
		setMode,
		slot,
		useFoot,

		compareSlot,
		compareOpen,

		/**
		 * Presses a finding card's Show on page, for the comparison: the same
		 * control, so the same highlight, message and announcement.
		 *
		 * @param {string} id Finding id.
		 * @return {boolean} Whether the card has one.
		 */
		showFinding( id ) {
			const trigger = findings.querySelector( '.khfd-actions [data-action="show"][data-finding="' + id + '"]' );

			if ( trigger ) {
				trigger.click();
			}

			return !! trigger;
		},

		/** The panel's own building blocks, for Inspect element. */
		ui: { make, button, confidence, toggle: toggleDetails, section: ( view ) => renderSection( null, view ) },

		/**
		 * Brings one finding's card into view inside the panel and focuses it.
		 *
		 * @param {string} id Finding id.
		 */
		focusFinding( id ) {
			const trigger = findings.querySelector( '[data-action="copy"][data-finding="' + id + '"]' );

			if ( trigger ) {
				body.scrollTop += trigger.closest( '.khfd-finding' ).getBoundingClientRect().top - body.getBoundingClientRect().top;
				trigger.focus( { preventScroll: true } );
			}
		},

		/**
		 * Renders a session state.
		 *
		 * @param {Object} state Session state.
		 */
		render( state ) {
			current = state;

			const summary = summarize( state );
			const checking = SESSION_STATE.CHECKING === state.state;

			setText( status, statusText( state, summary, strings ) );
			panel.setAttribute( 'data-scan', scanState( state, summary ) );
			rescan.setAttribute( 'aria-disabled', checking ? 'true' : 'false' );

			// A report needs a finished scan to describe. A new scan clears the
			// last copy's message and fallback, which described the last scan.
			if ( checking && ! lender && 'false' === reportButton.getAttribute( 'aria-disabled' ) ) {
				reportLine.hidden = true;
				reportManual.hidden = true;
				reportManual.value = '';
			}

			if ( ! lender ) {
				reportButton.setAttribute( 'aria-disabled', String( ! reportReady() ) );
			}

			const measured = state.context && state.context.viewport;

			setText( viewport, measured ? strings.px( measured.width ) + ' × ' + strings.px( measured.height ) : '' );

			for ( const doctor of state.doctors ) {
				let item = doctorItems.get( doctor.id );

				if ( ! item ) {
					const spot = make( 'span', 'khfd-doctor__mark' );
					const symptom = symptomText( doctor, strings );
					const name = make( 'span', 'khfd-doctor__name' );

					spot.setAttribute( 'aria-hidden', 'true' );

					// Symptom first, in the words a site owner would use, and
					// the Doctor's name under it: the name is how the docs and
					// the copied details refer to the check.
					if ( symptom ) {
						name.appendChild( make( 'span', 'khfd-doctor__symptom', symptom ) );
						name.appendChild( document.createTextNode( ' ' ) );
						name.appendChild( make( 'span', 'khfd-doctor__id', doctor.title ) );
					} else {
						name.textContent = doctor.title;
					}

					item = make( 'li', 'khfd-doctor' );
					item.setAttribute( 'data-doctor', doctor.id );
					item.appendChild( spot );
					item.appendChild( name );
					item.appendChild( make( 'span', 'khfd-doctor__state' ) );
					doctors.appendChild( item );
					doctorItems.set( doctor.id, item );
				}

				item.setAttribute( 'data-state', doctor.state );
				// A finished check that found something and one that did not are
				// the same state to the session and two different marks here, so
				// the stylesheet is told which of the two this is.
				item.setAttribute( 'data-issues', doctor.findings.length ? '1' : '0' );
				setText( item.querySelector( '.khfd-doctor__state' ), doctorStateText( doctor, strings ) );
			}

			if ( state.findings !== renderedFindings ) {
				renderedFindings = state.findings;
				active = null;
				byId.clear();
				findings.textContent = '';

				for ( const finding of state.findings ) {
					byId.set( finding.id, finding );
					findings.appendChild( renderFinding( finding, supersededBy( state, finding ) ) );
				}
			}

			stale.hidden = ! state.stale;

			if ( state.stale ) {
				setText(
					staleDetail,
					t( 'stale.viewportDetail', strings.px( state.stale.from ), strings.px( state.stale.to ) )
				);

				if ( active ) {
					setPressed( active, false );
					active = null;
				}
			}

			setShowDisabled( !! state.stale );
			renderEmpty( state, summary );
		},

		/**
		 * The last state rendered. For tests.
		 *
		 * @return {Object|null} State.
		 */
		state() {
			return current;
		},
	};
}
