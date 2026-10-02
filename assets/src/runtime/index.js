/**
 * The runtime entry point.
 *
 * Everything the scanner is arrives in this chunk, on the first click, and
 * nothing before it. `mount()` is the only export the launcher uses, and the
 * controller it returns is the only way back out - which is what makes the
 * mount/unmount cycle testable and, more to the point, makes it complete.
 *
 * The mount is deliberately ordered. The host exists before the exclusion
 * service is told about it, and the exclusion service knows about it before any
 * traversal is possible, so there is no window in which a sweep of the document
 * could see our own interface. The scan itself starts a frame later, after the
 * panel has painted.
 *
 * Each scan is a session of its own. Rescan does not refresh the last one: it
 * builds new services - a new style cache, new ancestor and identity caches, a
 * newly measured viewport - and a new session, and disposes everything the old
 * one registered before the new one registers anything. What survives across
 * scans is only what belongs to the mount: the host, the panel shell and the
 * overlay layer.
 */

import { createLifecycle } from './core/lifecycle.js';
import { createInstruments } from './dev/instrumentation.js';
import { createExclusion } from './services/exclusion.js';
import { createShadowHost } from './ui/shadow-host.js';
import { createPanel } from './ui/panel.js';
import { createOverlay } from './ui/overlay.js';
import { createLocator } from './ui/locate.js';
import { copyText } from './ui/copy-text.js';
import { detailsText, supersededBy } from './ui/present.js';
import { createRegistry } from './session/registry.js';
import { createScanSession, SESSION_STATE } from './session/scan-session.js';
import { createScanServices } from './session/services.js';
import { coreDoctors } from './doctors/index.js';
import { createStrings } from './i18n/strings.js';
import { DEV } from './core/assert.js';

import css from './ui/styles.css';

/** The mounted scanner, if there is one. A page has at most one. */
let current = null;

/**
 * Mounts the scanner.
 *
 * @param {Object} options Boot data, optional Doctors and a close callback.
 * @return {Object} A controller.
 */
export function mount( options = {} ) {
	if ( current ) {
		return current;
	}

	const boot = options.boot || {};
	const strings = createStrings( boot.i18n );
	const lifecycle = createLifecycle();
	const exclusion = createExclusion();

	const host = createShadowHost( lifecycle, css );

	// Before anything can traverse the document.
	exclusion.setHost( host.element );

	const overlay = createOverlay( host, lifecycle );
	const locator = createLocator( { overlay, strings, exclusion } );
	const doctors = options.doctors || coreDoctors( strings );

	let closed = false;
	let session = null;
	let services = null;
	let instruments = null;
	let scope = null;
	let scan = null;

	// One teardown for whichever session is current, registered once, so that
	// a hundred rescans leave the mount's own books exactly as they were.
	lifecycle.own( () => {
		if ( scope ) {
			scope.dispose();
			scope = null;
		}
	} );

	/**
	 * Takes the scanner down and gives the page back exactly as it was.
	 */
	function close() {
		if ( closed ) {
			return;
		}

		closed = true;
		current = null;

		overlay.clear();
		lifecycle.dispose();

		if ( options.onClose ) {
			options.onClose();
		}
	}

	/**
	 * Marks the scan stale when the layout viewport's width changes.
	 *
	 * Only width: horizontal overflow is measured against it, while a height
	 * change - a mobile browser's address bar sliding away - changes nothing the
	 * results say. Nothing is re-measured; the results just stop claiming to
	 * describe the page.
	 *
	 * @param {Object} own        The session's lifecycle scope.
	 * @param {Object} forSession The session.
	 * @param {Object} state      Its completed state.
	 */
	function watchViewport( own, forSession, state ) {
		const measured = state.context.viewport.width;

		own.on(
			window,
			'resize',
			() => {
				const now = document.documentElement.clientWidth;

				if ( now !== measured && forSession.invalidate( 'viewport', { from: measured, to: now } ) ) {
					locator.hide();
				}
			},
			{ passive: true }
		);
	}

	/**
	 * Starts a fresh session.
	 *
	 * @return {Promise<Object>} Resolves with the final state.
	 */
	function startSession() {
		if ( scope ) {
			scope.dispose();
		}

		locator.hide();

		const own = createLifecycle();

		scope = own;
		instruments = createInstruments();
		services = createScanServices( { instruments, exclusion } );

		const registry = createRegistry( instruments );

		for ( const doctor of doctors ) {
			registry.register( doctor );
		}

		const started = createScanSession( { registry, services, instruments, boot } );

		session = started;
		own.own( started.subscribe( ( state ) => panel.render( state ) ) );
		panel.render( started.state() );

		scan = started.run().then( ( state ) => {
			if ( own === scope && SESSION_STATE.COMPLETE === state.state ) {
				watchViewport( own, started, state );
			}

			return state;
		} );

		return scan;
	}

	/**
	 * Scans again, from nothing.
	 *
	 * @return {Promise<Object|null>} The new scan.
	 */
	function rescan() {
		if ( closed ) {
			return Promise.resolve( null );
		}

		if ( session && SESSION_STATE.CHECKING === session.state().state ) {
			return scan;
		}

		return startSession();
	}

	/**
	 * Shows one contributor of one finding.
	 *
	 * @param {Object} finding Finding.
	 * @param {number} index   Contributor index.
	 * @return {Object} The locator's result.
	 */
	function show( finding, index ) {
		if ( session.state().stale ) {
			return { status: 'stale-viewport' };
		}

		const contributor = finding.contributors[ index ];

		if ( ! contributor ) {
			return { status: 'stale-target' };
		}

		const result = locator.show( contributor, panel.element, finding );

		// What was drawn, so the panel can decide whether it is sitting on it.
		return 'shown' === result.status ? { ...result, bounds: overlay.bounds() } : result;
	}

	/**
	 * Copies one finding's details.
	 *
	 * @param {Object} finding Finding.
	 * @return {Promise<Object>} { method, text }.
	 */
	async function copy( finding ) {
		const doctor = doctors.find( ( entry ) => entry.id === finding.doctor );
		const text = detailsText( finding, strings, {
			version: boot.version,
			url: window.location.href,
			doctorTitle: doctor ? doctor.title : finding.doctor,
			superseded: supersededBy( session.state(), finding ),
		} );

		return { method: await copyText( text, host.root ), text };
	}

	const panel = createPanel( {
		host,
		lifecycle,
		strings,
		direction: window.getComputedStyle( document.documentElement ).direction,
		onClose: close,
		onRescan: rescan,
		onShow: show,
		onHide: () => locator.hide(),
		onCopy: copy,
	} );

	startSession();

	// Focus moves into the panel so that opening the scanner from the keyboard
	// lands somewhere, and so a screen reader announces what just appeared.
	panel.focus();

	current = {
		close,
		rescan,
		show,
		copy,
		panel,
		overlay,
		host,
		lifecycle,
		exclusion,
		strings,
		/** The current session. Replaced by every rescan. */
		get session() {
			return session;
		},
		/** The current session's services. */
		get services() {
			return services;
		},
		/** The current session's instruments. */
		get instruments() {
			return instruments;
		},
		/** Resolves when the current scan has finished. Tests await it. */
		get scan() {
			return scan;
		},
		/** The development report, empty in a production build. */
		report: () => session.report(),
		/** What the mount and the current session have registered. */
		stats: () => ( { mount: lifecycle.stats(), session: scope ? scope.stats() : null } ),
		dev: DEV,
	};

	return current;
}

/**
 * The mounted scanner, if any. For the launcher and for tests.
 *
 * @return {Object|null} The controller.
 */
export function mounted() {
	return current;
}
