/**
 * Open modal dialogs: one definition, for every Doctor that defers to one.
 *
 * A native modal dialog is the browser's own, and `:modal` reports it. A custom
 * modal declares the same thing to assistive technology - a dialog role, its
 * own or a <dialog>'s, and aria-modal="true" - and the attribute alone proves
 * nothing, so it counts only while it is open: not withdrawn with aria-hidden
 * or inert on it or an ancestor, and shown - not display:none, not
 * visibility:hidden, not content-skipped, not hidden by an ancestor, and not
 * opacity 0, which is a leftover the browser still hit tests rather than a
 * modal anybody can see.
 *
 * What each Doctor does with one is its own: Click Doctor decides point by
 * point whether an open modal takes a control's clicks (doctors/click/modal.js),
 * Floating UI sets aside a component with one around it or inside it, and
 * Anchor Doctor sets a landing aside while one is open. What an open modal *is*
 * is decided here, once. Before it was, Anchor knew only the native kind and
 * called an open custom modal along the top of the screen the header a landing
 * opened under, while Click and Floating UI deferred to it (INT-E-04).
 */

/** What marks a custom modal. */
export const MODAL = '[aria-modal="true"]';

/** Roles aria-modal applies to. */
const DIALOGS = [ 'dialog', 'alertdialog' ];

/**
 * The open native modal dialog, if there is one.
 *
 * @return {Element|null} The dialog.
 */
export function nativeModal() {
	try {
		return document.querySelector( ':modal' );
	} catch {
		// A browser without :modal has no way to report one.
		return null;
	}
}

/**
 * Whether an element marked aria-modal="true" is an open dialog.
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} element An element matching MODAL.
 * @param {Object}  [rect]  Its rectangle, if already measured.
 * @return {boolean} Whether it is.
 */
export function openDialog( scan, element, rect ) {
	const role = ( element.getAttribute( 'role' ) || ( 'DIALOG' === element.tagName ? 'dialog' : '' ) ).trim().split( /\s+/ )[ 0 ];

	if ( DIALOGS.indexOf( role ) === -1 || element.closest( '[aria-hidden="true"], [inert]' ) ) {
		return false;
	}

	const { visibility } = scan;
	const facts = visibility.facts( element, rect );

	return ! facts.displayNone && ! facts.visibilityHidden && ! facts.contentSkipped && ! visibility.hiddenByAncestor( element ) && ! visibility.transparentBy( element );
}

/**
 * The open modal the page is showing, native or custom, if there is one.
 *
 * @param {Object} scan Scan context.
 * @return {Element|null} The modal.
 */
export function openModal( scan ) {
	return nativeModal() || Array.from( document.querySelectorAll( MODAL ) ).find( ( element ) => openDialog( scan, element ) ) || null;
}
