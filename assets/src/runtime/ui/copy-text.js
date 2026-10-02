/**
 * Copying text, locally.
 *
 * The asynchronous Clipboard API only exists in a secure context, and a great
 * many development WordPress sites are plain http on a .local domain. So there
 * are three ways out, in order, and the caller is told which one worked:
 *
 *   clipboard   navigator.clipboard.writeText
 *   command     a read-only textarea inside our own shadow root, selected and
 *               copied with execCommand - never a node in the page
 *   manual      neither worked; the caller shows the text for the person to
 *               select themselves, which always works
 *
 * Nothing leaves the browser in any of them.
 *
 * The file is not called clipboard.js because WordPress core ships a script by
 * that name, and Plugin Check reads a matching filename as a bundled copy of it.
 */

/**
 * Copies text.
 *
 * @param {string}     text Text to copy.
 * @param {ShadowRoot} root Our shadow root, for the fallback buffer.
 * @return {Promise<string>} 'clipboard', 'command' or 'manual'.
 */
export async function copyText( text, root ) {
	if ( window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText ) {
		try {
			await navigator.clipboard.writeText( text );

			return 'clipboard';
		} catch {
			// Permission refused or no user activation: try the next way.
		}
	}

	const buffer = document.createElement( 'textarea' );

	buffer.className = 'khfd-copy-buffer';
	buffer.value = text;
	buffer.readOnly = true;
	buffer.setAttribute( 'aria-hidden', 'true' );
	buffer.tabIndex = -1;
	root.appendChild( buffer );

	let copied = false;

	try {
		buffer.focus( { preventScroll: true } );
		buffer.setSelectionRange( 0, text.length );
		copied = document.execCommand( 'copy' );
	} catch {
		copied = false;
	}

	buffer.remove();

	return copied ? 'command' : 'manual';
}
