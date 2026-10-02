/**
 * Click Doctor: controls behind an open custom modal.
 *
 * A native modal dialog needs nothing from here. The browser makes the page
 * behind it inert and stops hit testing it, so candidates.js drops every
 * control outside `:modal` before a point is sampled (CK-MODAL-TT).
 *
 * A custom modal - `role="dialog"` or `"alertdialog"` with `aria-modal="true"`
 * - makes the same promise to assistive technology, and the browser does not
 * keep it for the pointer. The page behind stays hit-testable, and a click on
 * it lands on whatever the author put on top: the dialog itself, something
 * inside it, a layer wrapped around it, or a backdrop beside it
 * (CK-ARIA-MODAL-TT). That hit is real, and "blocked by another element" is
 * still the wrong thing to say about it. The page is behind a modal on purpose.
 *
 * The attribute alone proves nothing, so a modal counts only while it is open:
 *
 *   declared        a dialog role, its own or a <dialog>'s, and aria-modal="true"
 *   not withdrawn   no aria-hidden="true" or inert on it or an ancestor
 *   shown           not display:none, visibility:hidden or content-skipped, and
 *                   no ancestor hiding it; not opacity 0, which is a leftover
 *                   the browser still hit tests, not a modal anybody can see
 *   on top          the browser returns it, or something inside it: either as
 *                   the very element that takes the click, or somewhere on its
 *                   own visible box, sampled the way a control is - a modal
 *                   counts when a click on it would reach it
 *
 * A modal that is offscreen, clipped to nothing, pointer-events:none or inert
 * is never returned by a hit test, so it never gets that far.
 *
 * Then the browser decides, point by point. The element that takes the click
 * at a sampled point is part of an open modal when it is the modal or inside
 * it, or when it shares a container with the modal that the control is not in:
 * the overlay wrapped around the dialog, a backdrop beside it in the same
 * wrapper, the wrapper itself. A backdrop that shares nothing with the dialog
 * but <body> is not provably the dialog's, and stays a blocker.
 *
 * And the modal has to account for the control. Either it is the only thing
 * over the control at one of those points, or it takes every click on it. What
 * is left is a control that unrelated elements would cover with the modal
 * closed and that already take some of its clicks with it open, which is
 * reported as ever.
 *
 * Nothing here is keyed to "there is a modal somewhere". A modal that does not
 * take a control's clicks changes nothing about that control, and a control
 * inside a modal is ordinary page to it.
 */

import { MODAL, openDialog } from '../../services/dialogs.js';
import { samplePoints } from './reach.js';

/**
 * Creates the modal scope for one analysis.
 *
 * @param {Object} scan Scan context.
 * @return {Object} { behind( candidate, result ) }.
 */
export function modalScope( scan ) {
	const { snapshot, geometry, ancestors, hitTest, exclusion } = scan;
	const opened = new Map();
	const onTop = new Map();
	const within = new Map();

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

	/**
	 * Whether an element marked as a modal is declared, not withdrawn, and
	 * shown - the product's one definition (services/dialogs.js), remembered.
	 *
	 * @param {Element} element An element matching MODAL.
	 * @return {boolean} Whether it is.
	 */
	const open = ( element ) => {
		if ( ! opened.has( element ) ) {
			opened.set( element, openDialog( scan, element, rectOf( element ) ) );
		}

		return opened.get( element );
	};

	/**
	 * Whether a click somewhere on an open modal's visible box reaches it.
	 *
	 * @param {Element} element An open modal.
	 * @return {boolean} Whether the browser returns it at a sampled point.
	 */
	const presented = ( element ) => {
		if ( onTop.has( element ) ) {
			return onTop.get( element );
		}

		const box = geometry.intersect( rectOf( element ), geometry.viewportRect() );
		const result =
			!! box &&
			samplePoints( [ box ] ).points.some( ( point ) => {
				const top = hitTest.at( point.x, point.y ).stack.find( ( hit ) => ! exclusion.isWordPressChrome( hit ) );

				return !! top && element.contains( top );
			} );

		onTop.set( element, result );

		return result;
	};

	/**
	 * The open modals presented inside a container, itself included.
	 *
	 * @param {Element} container Container.
	 * @return {Array<Element>} Modals.
	 */
	const modalsIn = ( container ) => {
		if ( ! within.has( container ) ) {
			const marked = Array.from( container.querySelectorAll( MODAL ) );

			if ( container.matches( MODAL ) ) {
				marked.unshift( container );
			}

			within.set( container, marked.filter( ( element ) => open( element ) && presented( element ) ) );
		}

		return within.get( container );
	};

	/**
	 * Whether a hit element is part of an open modal the control is outside.
	 *
	 * @param {Element} element A hit element.
	 * @param {Element} control The control.
	 * @return {boolean} Whether it is.
	 */
	const held = ( element, control ) => {
		if ( element.contains( control ) ) {
			return false;
		}

		// Inside an open modal: the hit itself shows the modal is there.
		for ( let node = element.closest( MODAL ); node && ! node.contains( control ); node = node.parentElement ? node.parentElement.closest( MODAL ) : null ) {
			if ( open( node ) ) {
				return true;
			}
		}

		// The largest container of the hit that the control is not in.
		let outer = element;

		for ( const ancestor of ancestors.chain( element ) ) {
			if ( ancestor.contains( control ) ) {
				break;
			}

			outer = ancestor;
		}

		return modalsIn( outer ).length > 0;
	};

	return {
		/**
		 * Whether a control no point reaches is behind an open modal.
		 *
		 * @param {Object} candidate The control.
		 * @param {Object} result    Its sampling, with at least one blocked point.
		 * @return {boolean} Whether it is.
		 */
		behind( candidate, result ) {
			const control = candidate.element;
			const taken = result.blocked.filter( ( point ) => held( point.cover[ 0 ], control ) );

			// Every click on it, or at least one where nothing else is in the way.
			return taken.length > 0 && ( taken.length === result.blocked.length || taken.some( ( point ) => point.cover.every( ( element ) => held( element, control ) ) ) );
		},
	};
}
