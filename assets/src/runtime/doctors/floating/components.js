/**
 * Floating UI Inspector: which parts of the page are floating components.
 *
 * Not every `position: fixed` element. Three questions, answered in order from
 * the shared snapshot - there is no second traversal of the document.
 *
 * **Is it pinned to the viewport?** Computed `position: fixed` is a claim, not
 * a fact. A fixed element inside a transformed, filtered or layout-contained
 * ancestor is positioned against that ancestor and scrolls with it, so it is
 * not floating over anything. The containing-block service reads the ancestor
 * properties, and the FIXEDCB truth table holds it to where the browser
 * actually puts the element.
 *
 * **Which independent unit is it?** A floating widget is rarely one element: a
 * button with an SVG in it, a wrapper around an iframe, a zero-size anchor
 * with the launcher hanging off it, a see-through container with a toast
 * inside. So the component is the **outermost viewport-fixed element** and
 * everything inside it. A fixed element inside another is part of it - a
 * header's own fixed dropdown is the header's - and two fixed elements side by
 * side are two components, whoever rendered them. The root is never climbed
 * past: a wrapper above it holds page content as well, and naming `body` would
 * name nothing. No class names, no framework knowledge, no scoring.
 *
 * **What of it could anybody see and press?** Its surface is the part of the
 * component that takes the pointer: every element in it that is painted, not
 * `pointer-events: none`, at least a usable surface on each axis, and on
 * screen. A see-through container with `pointer-events: none` contributes
 * nothing; the toast inside it that turns pointer events back on is the
 * surface. An iframe and a shadow host are one element each, and their insides
 * are never looked at.
 *
 * Some fixed layers are not floating components at all. A modal and its
 * backdrop, an opened drawer or menu, a loader, a full-screen background, an
 * opened chat panel: each owns the screen for as long as it is there, and a
 * floating control underneath it is behind the page's current foreground, not
 * colliding with anything. These are **layers**, told apart without guessing:
 *
 *   top layer        the browser's own: an open modal <dialog>, an open popover
 *   an open modal    a dialog role with aria-modal="true", open by the product's
 *                    one definition (services/dialogs.js): not withdrawn, not
 *                    hidden, not transparent
 *   the middle       any part of its surface covers the centre of the viewport.
 *                    Floating controls sit along the edges and in the corners
 *                    and leave the middle of the screen to the page; a layer
 *                    over the middle of the screen is what the page is showing
 *
 * Layers are remembered, because a point on a component with a layer above it
 * is behind the page's foreground, and is nobody's collision.
 */

import { threshold } from '../../config/thresholds.js';
import { MODAL, openDialog } from '../../services/dialogs.js';

/** Elements whose contents live in another document, reported whole. */
export const FRAMES = [ 'IFRAME', 'FRAME', 'OBJECT', 'EMBED' ];

/**
 * Whether an element is in the browser's top layer as opened UI.
 *
 * @param {Element} element Element.
 * @return {boolean} Whether it is an open modal dialog or popover.
 */
function topLayer( element ) {
	try {
		return element.matches( ':modal' ) || element.matches( ':popover-open' );
	} catch {
		// A browser without these pseudo-classes has no way to report either.
		return false;
	}
}

/**
 * Why a component is a layer rather than a floating component, if it is.
 *
 * @param {Object}        scan   Scan context.
 * @param {Element}       root   The component root.
 * @param {Array<Object>} parts  Its surface.
 * @param {Object}        centre The viewport's centre point.
 * @return {string|null} topLayer, modal, centre, or null.
 */
function layerReason( scan, root, parts, centre ) {
	if ( parts.some( ( part ) => topLayer( part.element ) ) ) {
		return 'topLayer';
	}

	const around = root.closest( MODAL );
	const marked = around ? [ around, ...root.querySelectorAll( MODAL ) ] : root.querySelectorAll( MODAL );

	for ( const element of marked ) {
		if ( openDialog( scan, element ) ) {
			return 'modal';
		}
	}

	const middle = parts.some( ( part ) => part.rect.left <= centre.x && part.rect.right >= centre.x && part.rect.top <= centre.y && part.rect.bottom >= centre.y );

	return middle ? 'centre' : null;
}

/**
 * The rectangle a component's own overflow clipping leaves, if it clips.
 *
 * Only the root's clipping is applied: a widget that hides its panel by
 * clipping it almost always does it there. Anything clipped deeper still only
 * widens the surface this reports, and the hit tests that follow find no
 * component on a point that is not really there.
 *
 * @param {Object}  scan Scan context.
 * @param {Element} root The component root.
 * @param {Object}  rect Its rectangle.
 * @return {Object|null} The clip, or null when it does not clip.
 */
function ownClip( scan, root, rect ) {
	const facts = scan.scrollContainers.facts( root );

	if ( ! facts.clipsX && ! facts.clipsY ) {
		return null;
	}

	return {
		left: facts.clipsX ? rect.left : -Infinity,
		right: facts.clipsX ? rect.right : Infinity,
		top: facts.clipsY ? rect.top : -Infinity,
		bottom: facts.clipsY ? rect.bottom : Infinity,
	};
}

/**
 * The parts of a component that take the pointer and are on screen.
 *
 * @param {Object} scan     Scan context.
 * @param {Object} entry    The root's snapshot entry.
 * @param {Object} viewport The viewport rectangle.
 * @return {Object} Parts, and how many elements were walked to find them.
 */
function surfaceOf( scan, entry, viewport ) {
	const { snapshot, styles, geometry } = scan;
	const min = threshold( 'clickMinSurfacePx' );
	const root = entry.element;
	const clip = ownClip( scan, root, entry.rect );
	const parts = [];
	let steps = 0;

	// The snapshot is in document order, so the root's subtree is the run of
	// entries after it that it contains.
	for ( let i = entry.index; i < snapshot.entries.length; i++ ) {
		const item = snapshot.entries[ i ];

		if ( i > entry.index && ! root.contains( item.element ) ) {
			break;
		}

		steps++;

		// `visibility` inherits, so a hidden root's visible child is still
		// here, and a visible root's hidden child is not.
		if ( 'visible' !== item.visibility || 'none' === styles.of( item.element ).pointerEvents || item.element.closest( '[inert]' ) ) {
			continue;
		}

		let box = geometry.intersect( item.rect, viewport );

		if ( box && clip && item.element !== root ) {
			box = geometry.intersect( box, {
				left: Math.max( box.left, clip.left ),
				right: Math.min( box.right, clip.right ),
				top: Math.max( box.top, clip.top ),
				bottom: Math.min( box.bottom, clip.bottom ),
			} );
		}

		if ( box && box.width >= min && box.height >= min ) {
			parts.push( { element: item.element, rect: box } );
		}
	}

	return { parts, steps };
}

/**
 * The element whose box stands for the whole component on screen: the
 * nearest one that holds every part. A button with an icon in it is the
 * button; a zero-size anchor with one launcher hanging off it is the launcher.
 *
 * @param {Element}       root  The component root.
 * @param {Array<Object>} parts Its surface.
 * @return {Element} The element to draw.
 */
function faceOf( root, parts ) {
	let face = parts[ 0 ].element;

	while ( face !== root && ! parts.every( ( part ) => face.contains( part.element ) ) ) {
		face = face.parentElement || root;
	}

	return face;
}

/**
 * Whether one rectangle is the whole of another, within layout rounding.
 *
 * @param {Object} rect The rectangle.
 * @param {Object} box  The one it should fill.
 * @return {boolean} Whether every edge agrees.
 */
function fills( rect, box ) {
	const epsilon = threshold( 'rectEpsilonPx' );

	return Math.abs( rect.left - box.left ) <= epsilon && Math.abs( rect.right - box.right ) <= epsilon && Math.abs( rect.top - box.top ) <= epsilon && Math.abs( rect.bottom - box.bottom ) <= epsilon;
}

/**
 * The union of a component's parts.
 *
 * @param {Array<Object>} parts Parts.
 * @return {Object} Rectangle.
 */
function unionOf( parts ) {
	const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };

	for ( const part of parts ) {
		box.left = Math.min( box.left, part.rect.left );
		box.top = Math.min( box.top, part.rect.top );
		box.right = Math.max( box.right, part.rect.right );
		box.bottom = Math.max( box.bottom, part.rect.bottom );
	}

	box.width = box.right - box.left;
	box.height = box.bottom - box.top;

	return box;
}

/**
 * Every floating component and every layer on the page, from the snapshot.
 *
 * @param {Object} scan   Scan context.
 * @param {Object} counts Counters, filled in as elements are set aside.
 * @return {Object} { components, layers, owner( element ) }.
 */
export function discover( scan, counts ) {
	const { snapshot, geometry, containingBlocks, ancestors, instruments } = scan;
	const viewport = geometry.viewportRect();
	const centre = { x: viewport.width / 2, y: viewport.height / 2 };
	const roots = new Map();
	const components = [];
	const layers = [];

	for ( const entry of snapshot.entries ) {
		// The admin bar is WordPress chrome the administrator is looking
		// through, not part of the site.
		if ( 'fixed' !== entry.position || entry.chrome ) {
			continue;
		}

		counts.fixed++;

		// Inside a component already found: part of it.
		if ( ancestors.chain( entry.element ).some( ( ancestor ) => roots.has( ancestor ) ) ) {
			counts.nested++;
			continue;
		}

		if ( ! containingBlocks.forFixed( entry.element ).viewportRelative ) {
			counts.contained++;
			continue;
		}

		const root = entry.element;
		const record = { root, entry, parts: [], layer: null };

		roots.set( root, record );
		counts.roots++;

		if ( root.closest( '[inert]' ) ) {
			counts.inert++;
			continue;
		}

		const surface = surfaceOf( scan, entry, viewport );

		counts.surfaceSteps += surface.steps;

		if ( ! surface.parts.length ) {
			counts.noSurface++;
			continue;
		}

		record.parts = surface.parts;
		record.box = unionOf( surface.parts );
		record.face = faceOf( root, surface.parts );
		record.layer = layerReason( scan, root, surface.parts, centre );

		if ( record.layer ) {
			counts.layers++;
			layers.push( record );
			instruments.note( 'floating layer, not a component', { label: scan.identity.of( root ).label, reason: record.layer } );
			continue;
		}

		// An invisible component can still take clicks over another one - the
		// flagship obstruction - but nobody is looking at it to be obstructed.
		record.transparent = !! scan.visibility.transparentBy( record.face );
		// A frame, or a wrapper the frame fills exactly - the usual way a chat
		// widget is shipped - is a frame widget, looked at whole.
		record.frame = FRAMES.indexOf( record.face.tagName ) !== -1 || surface.parts.some( ( part ) => FRAMES.indexOf( part.element.tagName ) !== -1 && fills( part.rect, record.box ) );
		// Only an open shadow root can be seen from here. A closed one is
		// indistinguishable from an element with nothing in it, and nothing
		// is claimed about it either way.
		record.shadow = !! record.face.shadowRoot;

		if ( record.transparent ) {
			counts.transparent++;
		}

		counts.components++;
		components.push( record );
	}

	const owners = new Map();

	return {
		components,
		layers,

		/**
		 * The component or layer an element belongs to, if any.
		 *
		 * @param {Element} element An element from a hit test.
		 * @return {Object|null} Its record.
		 */
		owner( element ) {
			if ( owners.has( element ) ) {
				return owners.get( element );
			}

			let found = roots.get( element ) || null;

			if ( ! found ) {
				for ( const ancestor of ancestors.chain( element ) ) {
					if ( roots.has( ancestor ) ) {
						found = roots.get( ancestor );
						break;
					}
				}
			}

			// Only components with a surface, and layers, own anything.
			found = found && found.parts.length ? found : null;
			owners.set( element, found );

			return found;
		},
	};
}
