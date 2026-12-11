/**
 * Show Elements.
 *
 * Finds the live element a finding holds, brings it into view if - and only if -
 * none of it is visible, and draws the measurement over it. Three things it will
 * not do:
 *
 *   Pretend. A node that has left the document since the scan is reported as
 *   changed. Nothing is re-queried by selector to find "the same" element,
 *   because a different node that happens to match is not the same element.
 *
 *   Scroll sideways. The page may hide its horizontal overflow, and a
 *   programmatic horizontal scroll would reveal what the visitor cannot see and
 *   shift the whole page - exactly the kind of change a read-only tool must not
 *   make. Only the vertical position moves, and horizontal scroll is preserved.
 *
 *   Animate for somebody who asked the operating system not to. With reduced
 *   motion the scroll is instant; the information drawn is identical.
 *
 * Focus stays wherever the person left it.
 */

import { siteStack } from '../services/hit-test.js';
import { threshold } from '../config/thresholds.js';

/** Room kept between a located element and the edges of the visible band. Presentation spacing. */
const LOCATE_MARGIN = 24;

/** What Show Elements says when the page no longer matches the drawing. */
const CHANGED = 'show.pageChanged';

/**
 * Whether an element still measures what the scan measured, on both axes.
 *
 * @param {Element}     node Element.
 * @param {Object|null} size { width, height } as scanned, or null to skip.
 * @return {boolean} Whether it does.
 */
function sameSize( node, size ) {
	const rect = node.getBoundingClientRect();
	const tolerance = threshold( 'rectEpsilonPx' );

	return ! size || ( Math.abs( rect.width - size.width ) <= tolerance && Math.abs( rect.height - size.height ) <= tolerance );
}

/**
 * Whether the computed CSS a finding quotes is still what the browser computes.
 *
 * @param {Element}       node  Element.
 * @param {Array<Object>} items Quoted { property, value, note }; note holds the computed value where it differs.
 * @return {boolean} Whether every item still holds.
 */
function stillQuoted( node, items ) {
	const style = window.getComputedStyle( node );

	return items.every( ( item ) => style.getPropertyValue( item.property ) === ( item.note || item.value ) );
}

/**
 * The vertical band in which a located element is actually visible: below the
 * admin bar, and above the panel when the panel covers the element's column.
 *
 * @param {DOMRect}     rect  The element's rectangle.
 * @param {Element|null} avoid The panel.
 * @return {Object} Top and bottom, in viewport coordinates.
 */
function visibleBand( rect, avoid ) {
	const root = document.documentElement;
	let top = 0;
	let bottom = root.clientHeight;

	const bar = document.getElementById( 'wpadminbar' );

	if ( bar ) {
		const barRect = bar.getBoundingClientRect();

		if ( barRect.top <= 0 && barRect.bottom > top ) {
			top = barRect.bottom;
		}
	}

	if ( avoid ) {
		const panel = avoid.getBoundingClientRect();
		const overlapsColumn = panel.left < Math.min( rect.right, root.clientWidth ) && panel.right > Math.max( rect.left, 0 );

		if ( overlapsColumn && panel.top > top && panel.top < bottom ) {
			bottom = panel.top;
		}
	}

	return { top, bottom };
}

/**
 * Scrolls vertically so the element is in view, when none of it is.
 *
 * @param {DOMRect}      rect  The element's rectangle.
 * @param {Element|null} avoid The panel.
 * @return {boolean} Whether a scroll was started.
 */
export function scrollIfNeeded( rect, avoid ) {
	const band = visibleBand( rect, avoid );

	if ( Math.min( rect.bottom, band.bottom ) > Math.max( rect.top, band.top ) ) {
		return false;
	}

	const height = band.bottom - band.top;
	const offset = rect.height < height - LOCATE_MARGIN * 2 ? ( height - rect.height ) / 2 : LOCATE_MARGIN;
	const reduce = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

	window.scrollTo( {
		top: Math.max( 0, window.scrollY + rect.top - band.top - offset ),
		left: window.scrollX,
		behavior: reduce ? 'auto' : 'smooth',
	} );

	return true;
}

/**
 * Draws a sticky finding: the element, what holds it, and what that leaves.
 *
 * Two boxes and a number. The sticky element is outlined solid and labelled;
 * the thing constraining it - the scroll context where there is one, otherwise
 * the box it is held inside - is outlined dashed and labelled with what it is,
 * so the relationship reads without the panel open and without relying on which
 * box is which colour.
 *
 * Nothing is drawn for a threshold that does not exist. A missing-inset finding
 * gets the element and the words "no travel", not an invented line showing
 * where it would have stuck if it had been told to.
 *
 * Then, as for every other Doctor, the drawing is checked against the page
 * rather than trusted: the element still computes the position and offsets the
 * finding quotes, it and the box holding it still measure what the scan
 * measured, and a scroll context still has the CSS and the scroll range that
 * made it one. A wrapper that stopped clipping, a holder that grew, an offset
 * that was added - the reader is told the page changed (INT-STALE-STICKY).
 *
 * @param {Object}  overlay     The overlay.
 * @param {Object}  strings     Strings.
 * @param {Element} element     The sticky element.
 * @param {Object}  finding     The finding.
 * @param {Object}  contributor Its contributor entry.
 * @return {string|null} A strings key when the page has changed, or null.
 */
function showSticky( overlay, strings, element, finding, contributor ) {
	const evidence = finding.evidence;
	const best = evidence.best;

	overlay.highlight( element, 'primary', strings.t( 'sticky.viz.element' ) );

	const context = evidence.scrollContext;
	const related = finding.related && finding.related.length ? finding.related[ 0 ] : null;
	const isScrollContext = 'element' === context.kind;

	if ( related && related.isConnected ) {
		overlay.highlight( related, 'secondary', strings.t( isScrollContext ? 'sticky.viz.constraint' : 'sticky.viz.holder' ) );
	}

	overlay.marker( element, best && best.capacity > 0 ? strings.t( 'sticky.viz.travel', strings.px( best.capacity ) ) : strings.t( 'sticky.viz.noTravel' ) );

	const measured = contributor.measured || {};

	if ( ! stillQuoted( element, contributor.evidence.items ) || ! sameSize( element, measured.element ) ) {
		return CHANGED;
	}

	if ( ! related ) {
		return null;
	}

	if ( ! related.isConnected || ! sameSize( related, measured.holder ) ) {
		return CHANGED;
	}

	const range = ( scrolled, client ) => Math.max( 0, scrolled - client );
	const tolerance = threshold( 'rectEpsilonPx' );

	return isScrollContext &&
		( ! stillQuoted( related, contributor.evidence.constraintItems ) ||
			Math.abs( range( related.scrollWidth, related.clientWidth ) - context.scrollRangeX ) > tolerance ||
			Math.abs( range( related.scrollHeight, related.clientHeight ) - context.scrollRangeY ) > tolerance )
		? CHANGED
		: null;
}

/**
 * Draws a scroll lock: the element scrolling is turned off on, labelled, with
 * how much of the page is out of reach. The page is not scrolled to it - the
 * element is html or body, and the lock is about the page as it stands.
 *
 * A lock that has since been released (each quoted declaration read again on
 * the element it was quoted from) is the page changing.
 *
 * @param {Object}  overlay     The overlay.
 * @param {Object}  strings     Strings.
 * @param {Element} element     html or body.
 * @param {Object}  finding     The finding.
 * @param {Object}  contributor Its contributor entry.
 * @return {string|null} A strings key when the page has changed, or null.
 */
function showLock( overlay, strings, element, finding, contributor ) {
	overlay.highlight( element, 'primary', strings.t( 'lock.viz.element' ) );
	overlay.marker( element, strings.t( 'lock.viz.hidden', strings.px( finding.evidence.hidden ) ) );

	const held = contributor.evidence.items.every( ( item ) => {
		const node = 'body' === item.note ? document.body : document.documentElement;

		return !! node && window.getComputedStyle( node ).getPropertyValue( item.property ) === item.value;
	} );

	return held ? null : CHANGED;
}

/**
 * Whether a viewport finding still describes the page: the element still runs
 * across the page where it did, and the page is still as much wider than the
 * viewport as it was. An element that was narrowed, moved or given room, and a
 * page that no longer scrolls sideways, are the page changing (INT-STALE-VIEWPORT).
 *
 * @param {Element} element     The element shown.
 * @param {Object}  finding     The finding.
 * @param {Object}  contributor Its contributor entry.
 * @return {string|null} A strings key when the page has changed, or null.
 */
function viewportChanged( element, finding, contributor ) {
	const epsilon = threshold( 'overflowEpsilonPx' );
	const rect = element.getBoundingClientRect();
	const root = document.documentElement;
	const extent = contributor.extent;
	const page = finding.evidence.page;
	const excess = Math.max( 0, ( document.scrollingElement || root ).scrollWidth - root.clientWidth );
	const moved = !! extent && ( Math.abs( rect.left + window.scrollX - extent.left ) > epsilon || Math.abs( rect.right + window.scrollX - extent.right ) > epsilon );

	return moved || ( !! page && Math.abs( excess - page.excess ) > epsilon ) ? CHANGED : null;
}

/**
 * Draws a click finding: the control, what receives its clicks, and where.
 *
 * The control is outlined solid and labelled; each blocker dashed and labelled
 * in the opposite corner; each point where the scan found a click landing
 * elsewhere gets a round mark on the control; and a badge says how many points
 * were tried. Four different shapes for four different things, so none of it
 * depends on colour.
 *
 * Then the drawing is checked against the page rather than trusted. A blocker
 * that has left the document is not drawn, and a blocker still in the document
 * is asked about once more - one hit test at the point nearest the middle of
 * the control. If what the browser returns there is no longer the blocker,
 * the page has changed since the scan and the reader is told so. Nothing is
 * re-found by selector: a different node that matches is not the same element.
 *
 * @param {Object}  overlay     The overlay.
 * @param {Object}  strings     Strings.
 * @param {Object}  exclusion   Exclusion service.
 * @param {Element} element     The control being shown.
 * @param {Object}  finding     The finding.
 * @param {Object}  contributor The control's contributor entry.
 * @return {string|null} A strings key when the page has changed, or null.
 */
function showClick( overlay, strings, exclusion, element, finding, contributor ) {
	const evidence = contributor.evidence;

	overlay.highlight( element, 'primary', strings.t( 'click.viz.control' ) );

	if ( 'click.blocked' !== finding.ruleId ) {
		overlay.marker( element, strings.t( 'click.viz.noPointer' ) );

		return null;
	}

	const blockers = finding.related.filter( ( blocker ) => blocker.isConnected );

	for ( const blocker of blockers ) {
		overlay.highlight( blocker, 'blocker', strings.t( 'click.viz.blocker' ) );
	}

	// Every sampled point that landed on something else, and a ring around the
	// one the scan singled out - the point nearest the middle, which is the one
	// its sentence is about and the one re-tested a few lines below. The ring
	// is not a second measurement: it marks which of these points that is.
	for ( const point of evidence.points ) {
		overlay.point( element, point.dx, point.dy, point === evidence.point );
	}

	overlay.marker( element, strings.t( 'click.viz.reach', strings.number( evidence.sampled ) ) );

	if ( blockers.length < finding.related.length ) {
		return 'show.pageChanged';
	}

	const rect = element.getBoundingClientRect();
	const root = document.documentElement;
	const x = rect.left + evidence.point.dx;
	const y = rect.top + evidence.point.dy;

	// Only a point on screen can be asked about.
	if ( x < 0 || y < 0 || x >= root.clientWidth || y >= root.clientHeight ) {
		return null;
	}

	const top = siteStack( exclusion, x, y ).stack.find( ( node ) => ! exclusion.isWordPressChrome( node ) );

	return top && blockers.some( ( blocker ) => blocker.contains( top ) ) ? null : 'show.pageChanged';
}

/**
 * Draws a floating finding: the covered component, what is on top of it, and
 * the area where the scan found it taking the clicks.
 *
 * The covered component is outlined solid and labelled; each component on top
 * of it dashed and labelled in the opposite corner; the area it takes is
 * hatched and labelled; and a badge says how much of it that was. An outline,
 * a dashed outline, a pattern and a number, so none of it depends on colour.
 *
 * Then, as for a click finding, the drawing is checked against the page
 * rather than trusted. A component on top that has left the document is not
 * drawn; one still present is asked about once more, with a single hit test at
 * the covered point nearest the middle of the area. If the browser no longer
 * returns it there, the page has changed since the scan - a widget opened,
 * closed or moved - and the reader is told so. Nothing is re-found by selector.
 *
 * @param {Object}  overlay     The overlay.
 * @param {Object}  strings     Strings.
 * @param {Object}  exclusion   Exclusion service.
 * @param {Element} element     The covered component's face.
 * @param {Object}  contributor The covered component's contributor entry.
 * @return {string|null} A strings key when the page has changed, or null.
 */
function showFloating( overlay, strings, exclusion, element, contributor ) {
	const evidence = contributor.evidence;
	const covers = contributor.coverers.filter( ( cover ) => cover.face.isConnected );

	overlay.highlight( element, 'primary', strings.t( 'floating.viz.covered' ) );

	for ( const cover of covers ) {
		overlay.highlight( cover.face, 'blocker', strings.t( 'floating.viz.onTop' ) );
	}

	overlay.region( element, evidence.region, strings.t( 'floating.viz.overlap' ) );
	overlay.marker( element, strings.t( 'floating.viz.share', Math.round( evidence.share * 100 ) + '%' ) );

	if ( covers.length < contributor.coverers.length ) {
		return 'show.pageChanged';
	}

	const rect = element.getBoundingClientRect();
	const root = document.documentElement;
	const x = rect.left + evidence.point.dx;
	const y = rect.top + evidence.point.dy;

	// Only a point on screen can be asked about.
	if ( x < 0 || y < 0 || x >= root.clientWidth || y >= root.clientHeight ) {
		return null;
	}

	const top = siteStack( exclusion, x, y ).stack.find( ( node ) => ! exclusion.isWordPressChrome( node ) );

	return top && contributor.coverers.some( ( cover ) => cover.root.contains( top ) ) ? null : 'show.pageChanged';
}

/**
 * Draws an anchor finding.
 *
 * For a hidden landing: the destination outlined solid and labelled, the
 * element covering it dashed and labelled, the hidden part of its first line
 * hatched and labelled, and a badge saying how much is hidden - an outline, a
 * dashed outline, a pattern and a number, so none of it depends on colour.
 * The page is never scrolled to do it: the finding is about where the page is,
 * and moving it would draw a different page.
 *
 * Then the drawing is checked rather than trusted. The address must still end
 * in the fragment the scan read, the destination must still be the browser's
 * `:target`, the covering element must still be in the document, and one
 * fresh hit test at the middle of the hidden line must still land on it. If
 * any of that has changed - another link followed, the page scrolled on, a
 * menu opened - the reader is told the page changed. Nothing is re-found by
 * selector.
 *
 * For a link with nowhere to go there is only the link to show.
 *
 * @param {Object}  overlay     The overlay.
 * @param {Object}  strings     Strings.
 * @param {Object}  exclusion   Exclusion service.
 * @param {Element} element     The element being shown.
 * @param {Object}  finding     The finding.
 * @param {Object}  contributor Its contributor entry.
 * @return {string|null} A strings key when the page has changed, or null.
 */
function showAnchor( overlay, strings, exclusion, element, finding, contributor ) {
	const evidence = contributor.evidence;

	if ( 'anchor.obscured' !== finding.ruleId ) {
		overlay.highlight( element, 'primary', strings.t( 'anchor.viz.link' ) );
		overlay.marker( element, strings.t( 'anchor.viz.none' ) );

		return null;
	}

	const { face, lineElement, target } = contributor;

	overlay.highlight( element, 'primary', strings.t( 'anchor.viz.target' ) );

	if ( face.isConnected ) {
		overlay.highlight( face, 'blocker', strings.t( 'anchor.viz.cover' ) );
	}

	if ( lineElement.isConnected ) {
		overlay.region( lineElement, evidence.region, strings.t( 'anchor.viz.hidden' ) );
	}

	overlay.marker( element, strings.t( 'anchor.viz.share', strings.px( evidence.hidden ) ) );

	if ( window.location.hash !== evidence.hash || ! face.isConnected || ! lineElement.isConnected || ! target.matches( ':target' ) ) {
		return 'show.pageChanged';
	}

	const rect = lineElement.getBoundingClientRect();
	const root = document.documentElement;
	const x = rect.left + evidence.point.dx;
	const y = rect.top + evidence.point.dy;

	if ( x < 0 || y < 0 || x >= root.clientWidth || y >= root.clientHeight ) {
		return 'show.pageChanged';
	}

	const top = siteStack( exclusion, x, y ).stack.find( ( node ) => ! exclusion.isWordPressChrome( node ) );

	return top && contributor.layer.contains( top ) ? null : 'show.pageChanged';
}

/**
 * Creates the locator.
 *
 * @param {Object} options Overlay, strings and the exclusion service.
 * @return {Object} The locator.
 */
export function createLocator( options ) {
	const { overlay, strings, exclusion } = options;

	return {
		/**
		 * Shows one contributor.
		 *
		 * @param {Object}       contributor Contributor from a finding.
		 * @param {Element|null} avoid       The panel, which the element should not end up under.
		 * @return {Object} { status, scrolled }.
		 */
		show( contributor, avoid, finding ) {
			overlay.clear();

			const element = contributor.element;

			if ( ! element || ! element.isConnected ) {
				return { status: 'stale-target' };
			}

			const rect = element.getBoundingClientRect();

			if ( 0 === rect.width && 0 === rect.height ) {
				return { status: 'not-rendered' };
			}

			// A floating component is pinned to the viewport: scrolling cannot
			// bring it out from under the panel, it can only move the page. A
			// hidden landing is about where the page is: scrolling would move
			// the page away from the very state being shown.
			const lock = !! contributor.evidence && !! contributor.evidence.lock;
			const pinned = lock || ( finding && ( 'floating' === finding.doctor || 'anchor.obscured' === finding.ruleId ) );
			const scrolled = pinned ? false : scrollIfNeeded( rect, avoid );
			const evidence = contributor.evidence;

			if ( lock ) {
				return { status: 'shown', scrolled, note: showLock( overlay, strings, element, finding, contributor ) };
			}

			if ( finding && 'anchor' === finding.doctor ) {
				return { status: 'shown', scrolled, note: showAnchor( overlay, strings, exclusion, element, finding, contributor ) };
			}

			if ( finding && 'sticky' === finding.doctor ) {
				return { status: 'shown', scrolled, note: showSticky( overlay, strings, element, finding, contributor ) };
			}

			if ( finding && 'click' === finding.doctor ) {
				return { status: 'shown', scrolled, note: showClick( overlay, strings, exclusion, element, finding, contributor ) };
			}

			if ( finding && 'floating' === finding.doctor ) {
				return { status: 'shown', scrolled, note: showFloating( overlay, strings, exclusion, element, contributor ) };
			}

			overlay.highlight( element, 'primary' );

			if ( evidence && evidence.physicalEdge ) {
				overlay.segment( element, evidence.physicalEdge );
				overlay.edge( evidence.physicalEdge, strings.t( 'viz.edge' ) );
				overlay.badge( element, evidence.physicalEdge, '+' + strings.px( evidence.overhang ) );
			}

			return { status: 'shown', scrolled, note: finding && finding.evidence ? viewportChanged( element, finding, contributor ) : null };
		},

		/**
		 * Removes whatever is shown.
		 */
		hide() {
			overlay.clear();
		},
	};
}
