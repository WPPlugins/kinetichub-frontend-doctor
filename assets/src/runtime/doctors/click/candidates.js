/**
 * Click Doctor: which elements are controls, and which are there to be pressed.
 *
 * Two questions, answered in that order, from the shared snapshot - there is no
 * second traversal of the document.
 *
 * **Is it a control?** Only markup that says so. A link with an href, a
 * button, an enabled form control, the summary that opens a details element,
 * an element whose role names an operable control, and an element carrying an
 * inline `onclick` - the one click handler a read-only scan can observe
 * directly, as an attribute, without instrumenting anything. What is
 * deliberately not a signal: `cursor: pointer`, which is styling; `tabindex`,
 * which makes something focusable rather than clickable; and any guess about
 * handlers attached from script, which the scanner loads too late to see.
 *
 * **Could a visitor press it?** Click Doctor composes its own predicate from
 * the Foundation's visibility facts rather than borrowing Viewport's, because
 * the two answer different questions. A `visibility: hidden` box widens a page
 * and is Viewport's business; it cannot be clicked and is not Click's. An
 * `opacity: 0` element is the sharpest case: as a *target* it is invisible,
 * so nobody expects to press it and it is not a candidate - but as a *blocker*
 * it is the flagship finding, because the browser still sends it clicks. That
 * asymmetry is why transparency is judged here and nowhere near the blocker.
 *
 * Disabled, inert and aria-disabled controls are unavailable by the author's
 * explicit intent, and a native modal dialog makes everything outside it inert
 * - the browser stops hit testing it entirely (CK-MODAL-TT). None of those is a
 * control a visitor is being prevented from using. A custom aria-modal dialog
 * leaves the page hit-testable, so it can only be decided once the page has been
 * sampled (modal.js).
 */

import { threshold } from '../../config/thresholds.js';
import { nativeModal } from '../../services/dialogs.js';

/** Input types that behave as buttons. */
const BUTTON_INPUTS = [ 'submit', 'button', 'reset', 'image' ];

/** Roles that declare an element operable, and the kind of control each is. */
const ROLES = {
	button: 'button',
	link: 'link',
	checkbox: 'field',
	radio: 'field',
	switch: 'field',
	tab: 'control',
	menuitem: 'control',
	menuitemcheckbox: 'control',
	menuitemradio: 'control',
};

/**
 * What kind of control an element is, or null when it is not one.
 *
 * @param {Element} element The element.
 * @param {string}  tag     Its lower-case tag name.
 * @return {string|null} button, link, field, control, or null.
 */
export function kindOf( element, tag ) {
	const role = ( element.getAttribute( 'role' ) || '' ).trim().split( /\s+/ )[ 0 ];

	// A role is a declaration to assistive technology, and inside
	// aria-hidden="true" it is declared to nobody. Measured on the local
	// install: a lightbox had given a preloader's logo role="button" inside the
	// preloader's aria-hidden, pointer-events:none layer. Native controls below
	// do not depend on ARIA and stay candidates wherever they are.
	if ( ROLES[ role ] && ! element.closest( '[aria-hidden="true"]' ) ) {
		return ROLES[ role ];
	}

	if ( 'a' === tag && element.hasAttribute( 'href' ) ) {
		return 'link';
	}

	if ( 'button' === tag ) {
		return 'button';
	}

	if ( 'input' === tag ) {
		if ( 'hidden' === element.type ) {
			return null;
		}

		return BUTTON_INPUTS.indexOf( element.type ) !== -1 ? 'button' : 'field';
	}

	if ( 'select' === tag || 'textarea' === tag ) {
		return 'field';
	}

	// Only the first summary of a details element opens it.
	if ( 'summary' === tag ) {
		const parent = element.parentElement;

		if ( parent && 'DETAILS' === parent.tagName && parent.querySelector( ':scope > summary' ) === element ) {
			return 'control';
		}
	}

	if ( 'html' !== tag && 'body' !== tag && element.hasAttribute( 'onclick' ) ) {
		return 'control';
	}

	return null;
}

/**
 * Why a control is unavailable by the author's own intent, if it is.
 *
 * @param {Element} element The control.
 * @return {string|null} disabled, inert, or null.
 */
export function unavailable( element ) {
	// `:disabled` covers the attribute and a disabled fieldset around it.
	if ( element.matches( ':disabled' ) || element.closest( '[aria-disabled="true"]' ) ) {
		return 'disabled';
	}

	return element.closest( '[inert]' ) ? 'inert' : null;
}

/**
 * Where pointer-events: none is actually declared.
 *
 * The property inherits, so a control can compute `none` because a wrapper
 * three levels up said so. The highest ancestor in the unbroken run of `none`
 * is where the author wrote it.
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} element A control that computes pointer-events: none.
 * @return {Element} The element it comes from.
 */
export function pointerSource( scan, element ) {
	let source = element;

	for ( const ancestor of scan.ancestors.chain( element ) ) {
		if ( 'none' !== scan.styles.of( ancestor ).pointerEvents ) {
			break;
		}

		source = ancestor;
	}

	return source;
}

/**
 * The parts of a control a visitor can see, in viewport coordinates.
 *
 * A wrapped inline link is two or more line boxes, and its bounding rectangle
 * is their union - which on the probe page has a centre that is not on the link
 * at all (CK-GEOM-TT). So an inline control is sampled per fragment. Every
 * surface is then cut to what survives ancestor clipping and the viewport, and
 * anything smaller than a usable surface is dropped.
 *
 * @param {Object} scan    Scan context.
 * @param {Object} entry   Snapshot entry.
 * @param {Object} visible The clip-chain rectangle that survives in the viewport.
 * @return {Array<Object>} Surfaces.
 */
export function surfacesOf( scan, entry, visible ) {
	const min = threshold( 'clickMinSurfacePx' );
	let boxes = [ entry.rect ];

	if ( 'inline' === entry.display ) {
		scan.instruments.count( 'rectReads' );

		const fragments = entry.element.getClientRects();

		if ( fragments.length > 1 ) {
			boxes = Array.from( fragments, ( fragment ) => scan.geometry.plain( fragment ) );
		}
	}

	const surfaces = [];

	for ( const box of boxes ) {
		const part = scan.geometry.intersect( box, visible );

		if ( part && part.width >= min && part.height >= min ) {
			surfaces.push( part );
		}
	}

	return surfaces;
}

/**
 * Every control on the page a visitor could press, from the snapshot.
 *
 * @param {Object} scan   Scan context.
 * @param {Object} counts Counters, filled in as candidates are discarded.
 * @return {Array<Object>} Candidates, in document order.
 */
export function discover( scan, counts ) {
	const { snapshot, styles, clipChain, geometry } = scan;
	const modal = nativeModal();
	const viewport = geometry.viewportRect();
	const candidates = [];

	/**
	 * A snapshot rectangle where there is one.
	 *
	 * @param {Element} element Element.
	 * @return {Object} Rectangle.
	 */
	const rectOf = ( element ) => {
		const found = snapshot.for( element );

		return found ? found.rect : geometry.rect( element );
	};

	for ( const entry of snapshot.entries ) {
		// The admin bar is WordPress chrome the administrator is looking
		// through, not part of the site being diagnosed.
		if ( entry.chrome ) {
			continue;
		}

		const element = entry.element;
		const kind = kindOf( element, entry.tag );

		if ( ! kind ) {
			continue;
		}

		counts.discovered++;

		const reason = unavailable( element ) || ( modal && ! modal.contains( element ) ? 'behindModal' : null );

		if ( reason ) {
			counts[ reason ]++;
			continue;
		}

		// Not laid out, or laid out and not painted. `visibility` inherits, so
		// the entry's own value already says whether an ancestor hid it.
		if ( 'visible' !== entry.visibility || ( 0 === entry.rect.width && 0 === entry.rect.height ) ) {
			counts.hidden++;
			continue;
		}

		// Clipping only ever takes away, so a box that misses the viewport
		// cannot be on screen. Most controls on a long page are below the fold,
		// and this is what keeps them from costing an ancestor walk each.
		if ( ! geometry.intersect( entry.rect, viewport ) ) {
			counts.offscreen++;
			continue;
		}

		if ( scan.visibility.transparentBy( element ) ) {
			counts.transparent++;
			continue;
		}

		const clip = clipChain.of( element, entry.rect, { rectOf } );
		const surfaces = clip.visibleInViewportRect ? surfacesOf( scan, entry, clip.visibleInViewportRect ) : [];

		if ( ! surfaces.length ) {
			counts[ clip.visibleInViewportRect ? 'tooSmall' : 'offscreen' ]++;
			continue;
		}

		const noPointer = 'none' === styles.of( element ).pointerEvents;

		counts.eligible++;

		candidates.push( {
			element,
			entry,
			kind,
			clip,
			surfaces,
			noPointer,
			pointerSource: noPointer ? pointerSource( scan, element ) : null,
		} );
	}

	return candidates;
}
