/**
 * The launcher.
 *
 * This is the only KineticHub Frontend Doctor code an administrator's browser
 * runs while they are simply looking at their site, so the whole of its job is
 * to be small and to do nothing. It finds the admin-bar control, waits, and on
 * the first activation fetches the runtime - once - and hands over.
 *
 * The control is a real link to the dashboard in the markup WordPress printed.
 * Intercepting the click here is what turns it into an in-page action, which
 * means the keyboard path, the focus ring and the accessible name are the admin
 * bar's own rather than something we had to reinvent.
 */

/** The admin-bar node id, matching KHFD_Launcher::NODE_ID. */
const NODE_ID = 'wp-admin-bar-khfd-scan';

/** The fragment the dashboard's Scan Homepage button arrives with. */
const AUTO_HASH = '#khfd-scan';

/** The runtime module promise, created at most once per page. */
let loading = null;

/** The mounted runtime session, while one is open. */
let mounted = null;

/**
 * The boot data PHP printed, or a usable empty shape if it is missing.
 *
 * @return {Object} Boot data.
 */
function boot() {
	return window.KHFD_BOOT || {};
}

/**
 * Loads the runtime chunk, once.
 *
 * A dynamic import rather than an injected script element: it gives us one
 * request, a promise to attach the failure path to, and a module scope, without
 * WordPress needing to know the runtime exists.
 *
 * @return {Promise<Object>} The runtime module.
 */
function runtime() {
	if ( ! loading ) {
		const url = boot().runtime;

		loading = url
			? import( url )
			: Promise.reject( new Error( 'khfd: no runtime url' ) );
	}

	return loading;
}

/**
 * The admin-bar anchor, or null when the bar is not on the page.
 *
 * @return {HTMLElement|null} The control.
 */
function control() {
	const item = document.getElementById( NODE_ID );

	return item ? item.querySelector( 'a' ) : null;
}

/**
 * Opens the scanner.
 *
 * @param {HTMLElement|null} trigger The element focus should return to.
 */
function open( trigger ) {
	if ( mounted ) {
		return;
	}

	if ( trigger ) {
		trigger.setAttribute( 'aria-expanded', 'true' );
	}

	runtime()
		.then( ( module ) => {
			mounted = module.mount( {
				boot: boot(),
				trigger,
				onClose: () => {
					mounted = null;

					if ( trigger ) {
						trigger.setAttribute( 'aria-expanded', 'false' );
						trigger.focus();
					}
				},
			} );
		} )
		.catch( ( error ) => {
			// A runtime that will not load leaves nothing on screen to put a
			// message in, so the control says so and the real error is
			// rethrown where an administrator's console will show it. There is
			// no alert and no injected banner: this is a development tool and
			// its failure belongs in the developer's own instrument.
			if ( trigger ) {
				trigger.setAttribute( 'aria-expanded', 'false' );
				trigger.setAttribute( 'data-khfd-error', '1' );

				const message = boot().i18n && boot().i18n.failed;

				if ( message ) {
					trigger.setAttribute( 'title', message );
				}
			}

			window.setTimeout( () => {
				throw error;
			} );
		} );
}

/**
 * Wires the control.
 */
function start() {
	const trigger = control();

	if ( trigger ) {
		trigger.setAttribute( 'aria-haspopup', 'dialog' );
		trigger.setAttribute( 'aria-expanded', 'false' );

		trigger.addEventListener( 'click', ( event ) => {
			// A modified click still goes to the dashboard, which is what the
			// href says it does, and is the only way to reach that screen from
			// the frontend in one action.
			if ( event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || 1 === event.button ) {
				return;
			}

			event.preventDefault();
			open( trigger );
		} );
	}

	// Arriving from the dashboard's Scan Homepage button. The fragment is
	// removed before anything mounts, so a reload or a bookmark of this page
	// is an ordinary page view again.
	if ( window.location.hash === AUTO_HASH ) {
		if ( window.history && window.history.replaceState ) {
			window.history.replaceState( null, '', window.location.pathname + window.location.search );
		}

		open( trigger );
	}
}

if ( 'loading' === document.readyState ) {
	document.addEventListener( 'DOMContentLoaded', start, { once: true } );
} else {
	start();
}
