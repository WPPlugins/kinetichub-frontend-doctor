/**
 * Self-exclusion, and knowing what is WordPress rather than the site.
 *
 * The primary defence is structural. Every piece of Frontend Doctor's own
 * interface lives inside one shadow root, so document.querySelectorAll('*')
 * cannot reach it - a full-document sweep returns the host element and stops
 * there, and that one element is excluded by identity. There is no list of
 * class names to keep up to date, and no way for a future panel component to
 * accidentally opt out of the exclusion by being named something new.
 *
 * The admin bar is a separate question. It is not ours and it is not the site's
 * either: it is WordPress chrome that only exists because the person scanning
 * is signed in. A visitor never sees it, so diagnosing it as a defect in the
 * frontend would be wrong. It is recorded, marked, and left alone.
 */

/** The attribute that marks our host element. */
export const HOST_ATTRIBUTE = 'data-khfd-host';

/** The custom element name used for the host. */
export const HOST_TAG = 'khfd-root';

/**
 * Creates the exclusion service.
 *
 * The host does not exist yet when this is built. The service is created first
 * so that nothing can traverse the document before there is something to
 * exclude, and is pointed at the host the moment it mounts.
 *
 * @return {Object} The service.
 */
export function createExclusion() {
	let hostElement = null;

	return {
		/**
		 * Points the service at the host, once it exists.
		 *
		 * @param {Element} element The host element.
		 */
		setHost( element ) {
			hostElement = element;
		},

		/**
		 * Whether a node belongs to Frontend Doctor's own interface.
		 *
		 * @param {Node} node Any node.
		 * @return {boolean} Whether it is ours.
		 */
		isScannerNode( node ) {
			if ( ! node || 1 !== node.nodeType ) {
				return false;
			}

			if ( hostElement && ( node === hostElement || hostElement.contains( node ) ) ) {
				return true;
			}

			// Belt and braces for a node that reached us from inside the shadow
			// tree, where containment against the host in the light DOM does
			// not hold.
			const root = node.getRootNode ? node.getRootNode() : null;

			if ( root && root.host && root.host === hostElement ) {
				return true;
			}

			return node.tagName === HOST_TAG.toUpperCase() || node.hasAttribute( HOST_ATTRIBUTE );
		},

		/**
		 * Whether a node is part of the WordPress admin bar.
		 *
		 * @param {Node} node Any node.
		 * @return {boolean} Whether it is admin chrome.
		 */
		isWordPressChrome( node ) {
			if ( ! node || 1 !== node.nodeType ) {
				return false;
			}

			const bar = document.getElementById( 'wpadminbar' );

			return !! bar && ( node === bar || bar.contains( node ) );
		},

		/**
		 * The host element, for services that need to compare against it.
		 *
		 * @return {Element|null} The host.
		 */
		host() {
			return hostElement;
		},
	};
}
