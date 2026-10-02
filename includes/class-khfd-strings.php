<?php
/**
 * The diagnostic runtime's strings, translatable.
 *
 * The runtime carries these same sentences in English, in
 * assets/src/runtime/i18n/strings.js, so an English site sends none of them
 * to the browser. When a translation for this plugin is loaded, KHFD_Assets
 * adds this table to the boot payload and the runtime uses it instead.
 * tests/run.js checks the two tables agree key for key and word for word.
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Translatable runtime strings.
 */
final class KHFD_Strings {

	/**
	 * Every runtime string, translated, by key.
	 *
	 * @return array<string, string>
	 */
	public static function runtime() {
		return array(
			'panel.title' => __( 'KineticHub Frontend Doctor', 'kinetichub-frontend-doctor' ),
			'panel.close' => __( 'Close Frontend Doctor', 'kinetichub-frontend-doctor' ),
			'panel.rescan' => __( 'Rescan', 'kinetichub-frontend-doctor' ),
			'panel.checks' => __( 'Checks', 'kinetichub-frontend-doctor' ),
			'panel.findings' => __( 'Findings', 'kinetichub-frontend-doctor' ),
			'panel.adminNote' => __( 'You are viewing this page as a logged-in administrator. The rendering can differ from what a visitor sees.', 'kinetichub-frontend-doctor' ),

			'status.waiting' => __( 'Preparing the scan…', 'kinetichub-frontend-doctor' ),
			'status.checking' => __( 'Checking the page…', 'kinetichub-frontend-doctor' ),
			/* translators: %s: Number of findings in this scan. */
			'status.issues' => __( 'Scan complete. Findings: %s.', 'kinetichub-frontend-doctor' ),
			'status.noIssues' => __( 'Scan complete. No issues detected in this scan.', 'kinetichub-frontend-doctor' ),
			'status.incomplete' => __( 'Scan complete, but some checks could not run.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: Number of findings in this scan. */
			'status.issuesIncomplete' => __( 'Findings: %s. Some checks could not run.', 'kinetichub-frontend-doctor' ),
			'status.failed' => __( 'The scan could not run on this page.', 'kinetichub-frontend-doctor' ),

			'doctor.viewport' => __( 'Viewport Doctor', 'kinetichub-frontend-doctor' ),
			'doctor.sticky' => __( 'Sticky Doctor', 'kinetichub-frontend-doctor' ),
			'doctor.click' => __( 'Click Doctor', 'kinetichub-frontend-doctor' ),
			'doctor.floating' => __( 'Floating UI Inspector', 'kinetichub-frontend-doctor' ),
			'doctor.anchor' => __( 'Anchor Doctor', 'kinetichub-frontend-doctor' ),

			'state.waiting' => __( 'Waiting', 'kinetichub-frontend-doctor' ),
			'state.checking' => __( 'Checking', 'kinetichub-frontend-doctor' ),
			'state.issues' => __( 'Issues', 'kinetichub-frontend-doctor' ),
			'state.noIssues' => __( 'No issues detected', 'kinetichub-frontend-doctor' ),
			'state.incomplete' => __( 'Incomplete', 'kinetichub-frontend-doctor' ),
			'state.failed' => __( 'Scan failed', 'kinetichub-frontend-doctor' ),
			'state.unavailable' => __( 'Not available', 'kinetichub-frontend-doctor' ),

			'empty.noIssuesTitle' => __( 'No issues detected in this scan.', 'kinetichub-frontend-doctor' ),
			'empty.noIssuesText' => __( 'Frontend Doctor did not find a reportable issue for the current page and viewport.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A comma-separated list of the checks that ran, for example Viewport Doctor, Sticky Doctor. */
			'empty.ranChecks' => __( 'Checks that ran: %s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A comma-separated list of the names of checks that did not run because they are not available, for example Click Doctor. */
			'empty.notRun' => __( 'Not available in this version: %s.', 'kinetichub-frontend-doctor' ),
			'empty.incomplete' => __( 'Some checks could not run on this page, so this scan cannot say whether the page has issues.', 'kinetichub-frontend-doctor' ),
			'empty.failed' => __( 'The scan could not run on this page. Nothing was checked.', 'kinetichub-frontend-doctor' ),
			'empty.noChecks' => __( 'No checks are available.', 'kinetichub-frontend-doctor' ),

			'stale.viewport' => __( 'Viewport changed — Rescan recommended.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: Viewport width when the scan ran, for example 390px. 2: Current viewport width, for example 1024px. */
			'stale.viewportDetail' => __( 'These results were measured at %1$s wide. The viewport is now %2$s wide.', 'kinetichub-frontend-doctor' ),

			'severity.critical' => __( 'Critical', 'kinetichub-frontend-doctor' ),
			'severity.warning' => __( 'Warning', 'kinetichub-frontend-doctor' ),
			'severity.notice' => __( 'Notice', 'kinetichub-frontend-doctor' ),

			'confidence.confirmed' => __( 'Confirmed', 'kinetichub-frontend-doctor' ),
			'confidence.likely' => __( 'Likely', 'kinetichub-frontend-doctor' ),
			'confidence.context' => __( 'Context', 'kinetichub-frontend-doctor' ),

			/* translators: %s: A confidence label, for example Confirmed. */
			'card.pageCondition' => __( 'Page condition: %s', 'kinetichub-frontend-doctor' ),
			'card.likelyContributor' => __( 'Likely contributor', 'kinetichub-frontend-doctor' ),
			'card.noContributor' => __( 'No specific element identified', 'kinetichub-frontend-doctor' ),
			'card.show' => __( 'Show Elements', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. Keep the words of the Show Elements button at the start, so the name contains the visible label. */
			'card.showNamed' => __( 'Show Elements for %s', 'kinetichub-frontend-doctor' ),
			'card.copy' => __( 'Copy Details', 'kinetichub-frontend-doctor' ),
			'card.details' => __( 'Technical details', 'kinetichub-frontend-doctor' ),

			/* translators: 1: CSS selector or label of an element on the page. 2: A distance in pixels, for example 38px. 3: A side of the screen, left or right. */
			'show.shown' => __( 'Showing %1$s. It extends %2$s past the %3$s edge of the viewport.', 'kinetichub-frontend-doctor' ),
			'show.hidden' => __( 'Highlight removed.', 'kinetichub-frontend-doctor' ),
			'show.staleTarget' => __( 'Element changed since this scan. Rescan recommended.', 'kinetichub-frontend-doctor' ),
			'show.notRendered' => __( 'This element is no longer displayed. Rescan recommended.', 'kinetichub-frontend-doctor' ),
			'show.staleViewport' => __( 'The viewport changed since this scan. Rescan to show current measurements.', 'kinetichub-frontend-doctor' ),
			'show.pageChanged' => __( 'Page changed since this scan. Rescan recommended.', 'kinetichub-frontend-doctor' ),

			'copy.done' => __( 'Details copied to the clipboard.', 'kinetichub-frontend-doctor' ),
			'copy.manual' => __( 'Copying is not available here. The details are shown below: select them and copy.', 'kinetichub-frontend-doctor' ),
			'copy.field' => __( 'Finding details', 'kinetichub-frontend-doctor' ),

			'viz.edge' => __( 'Viewport edge', 'kinetichub-frontend-doctor' ),

			'viewport.scroll.title' => __( 'Horizontal overflow detected', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A distance in pixels, for example 38px. */
			'viewport.scroll.explanation' => __( 'Something on this page is wider than the screen, so the page can be scrolled sideways by %s.', 'kinetichub-frontend-doctor' ),
			'viewport.clipped.title' => __( 'Content cut off at the edge of the screen', 'kinetichub-frontend-doctor' ),
			'viewport.clipped.explanation' => __( 'Part of this page extends past the edge of the screen and is cut off, so visitors cannot see or reach it.', 'kinetichub-frontend-doctor' ),
			'viewport.clipped.explanationNotice' => __( 'Some content extends past the edge of the screen and is cut off. This may be intentional.', 'kinetichub-frontend-doctor' ),
			'viewport.attribution.element' => __( 'Frontend Doctor found a likely element involved.', 'kinetichub-frontend-doctor' ),
			'viewport.attribution.partial' => __( 'Frontend Doctor found a likely element involved, but something else may also be adding width.', 'kinetichub-frontend-doctor' ),
			'viewport.attribution.none' => __( 'Frontend Doctor could not identify the element involved.', 'kinetichub-frontend-doctor' ),

			'sticky.noInset.title' => __( 'Sticky element has no sticky offset', 'kinetichub-frontend-doctor' ),
			'sticky.noInset.explanation' => __( 'This element is set to stick, but no offset tells the browser where to hold it. Without a top, bottom, left or right offset there is no point at which it can stop.', 'kinetichub-frontend-doctor' ),
			'sticky.constraint.title' => __( 'Sticky element is held by another scrolling area', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of the scrolling ancestor element. */
			'sticky.constraint.explanation' => __( 'This element is set to stick, but it follows %s rather than the page. That area does not scroll at the moment, so the element cannot move while the page does.', 'kinetichub-frontend-doctor' ),
			'sticky.noTravel.title' => __( 'Sticky element has no room to move', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A distance in pixels, for example 6px. */
			'sticky.noTravel.explanation' => __( 'This element is set to stick, but the area that holds it only leaves it %s to move, which is too little to notice.', 'kinetichub-frontend-doctor' ),
			'sticky.noTravel.explanationZero' => __( 'This element is set to stick, but the area that holds it leaves no room for it to move at all.', 'kinetichub-frontend-doctor' ),

			'click.title.button' => __( 'Button is blocked by another element', 'kinetichub-frontend-doctor' ),
			'click.title.link' => __( 'Link is blocked by another element', 'kinetichub-frontend-doctor' ),
			'click.title.field' => __( 'Form field is blocked by another element', 'kinetichub-frontend-doctor' ),
			'click.title.control' => __( 'Control is blocked by another element', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'click.blocked.explanation' => __( 'Another element sits on top of this control, so clicks on it land on %s instead.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'click.blocked.explanationInvisible' => __( 'An invisible element sits on top of this control, so clicks on it land on %s instead, even though the control looks clickable.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'click.blocked.explanationMany' => __( 'Other elements sit on top of this control, so clicks on it land on them instead, mostly on %s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A number, for example 3. */
			'click.blocked.others' => __( 'Other controls blocked the same way: %s.', 'kinetichub-frontend-doctor' ),
			'click.noPointer.title' => __( 'Control does not receive clicks', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'click.noPointer.explanation' => __( 'The browser does not send clicks to this control, so they pass through to %s. This may be intentional.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A number, for example 3. */
			'click.noPointer.others' => __( 'Other controls affected the same way: %s.', 'kinetichub-frontend-doctor' ),

			'floating.title' => __( 'Floating elements overlap', 'kinetichub-frontend-doctor' ),
			/* translators: 1: The CSS selector or label of the floating element on top. 2: The CSS selector or label of the floating element it covers. 3: A percentage, for example 72%. */
			'floating.explanation' => __( 'Two floating elements overlap here. %1$s sits on top of %2$s and takes about %3$s of it, so clicks on that part land on %1$s.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: The CSS selector or label of the floating element on top. 2: The CSS selector or label of the floating element it covers. */
			'floating.explanationAll' => __( 'Two floating elements overlap here. %1$s sits on top of %2$s and covers all of it, so no click reaches it.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: The CSS selector or label of the floating element on top. 2: The CSS selector or label of the floating element it covers. 3: A percentage, for example 72%. */
			'floating.explanationInvisible' => __( 'Two floating elements overlap here. An invisible one, %1$s, sits on top of %2$s and takes about %3$s of it, so clicks there land on it even though %2$s looks clickable.', 'kinetichub-frontend-doctor' ),
			/* translators: A number, for example 3. */
			'floating.others' => __( 'In all, %s floating elements share this spot.', 'kinetichub-frontend-doctor' ),

			'anchor.obscured.title' => __( 'Linked section opens under the header', 'kinetichub-frontend-doctor' ),
			/* translators: 1: The element covering the section, for example header.site-header. 2: The part of the address after #, for example pricing. 3: The section, for example h2#pricing. */
			'anchor.obscured.explanation' => __( 'This section opens underneath %1$s. Following the link to #%2$s brought %3$s to the top of the screen, but %1$s covers more than half of the first line of text there, so visitors cannot see where they have landed.', 'kinetichub-frontend-doctor' ),
			'anchor.unresolved.title' => __( 'In-page link has no destination', 'kinetichub-frontend-doctor' ),
			/* translators: The part of the address after the page, for example #pricing. */
			'anchor.unresolved.explanation' => __( 'This same-page link goes to %s, but nothing on the page has that name, so following it does not take visitors anywhere. JavaScript may still handle it.', 'kinetichub-frontend-doctor' ),
			/* translators: A number, for example 3. */
			'anchor.unresolved.evidence' => __( 'Other links in the same list do go to %s places on this page.', 'kinetichub-frontend-doctor' ),
			/* translators: A number, for example 2. */
			'anchor.unresolved.links' => __( '%s links on the page point here.', 'kinetichub-frontend-doctor' ),

			'recommend.minWidth' => __( 'Review the minimum width applied to this element at the current breakpoint.', 'kinetichub-frontend-doctor' ),
			'recommend.width' => __( 'Review the width applied to this element at the current breakpoint. It is wider than the space its container provides.', 'kinetichub-frontend-doctor' ),
			'recommend.viewportWidth' => __( 'Check whether this element is sized to the full window width (100vw). That width includes the scrollbar, so it is wider than the page.', 'kinetichub-frontend-doctor' ),
			'recommend.flexShrink' => __( 'Review why this item is not allowed to shrink inside its row at the current breakpoint.', 'kinetichub-frontend-doctor' ),
			'recommend.transform' => __( 'Check whether this translated element is intended to extend beyond the viewport.', 'kinetichub-frontend-doctor' ),
			'recommend.position' => __( 'Review the horizontal position of this element at the current breakpoint.', 'kinetichub-frontend-doctor' ),
			'recommend.margin' => __( 'Review the negative horizontal margin on this element.', 'kinetichub-frontend-doctor' ),
			'recommend.nowrap' => __( 'Check whether this text is allowed to wrap at the current breakpoint.', 'kinetichub-frontend-doctor' ),
			'recommend.text' => __( 'Check whether this element contains a long word, link or piece of code that cannot wrap.', 'kinetichub-frontend-doctor' ),
			'recommend.table' => __( 'Review how this table behaves on narrow screens.', 'kinetichub-frontend-doctor' ),
			'recommend.media' => __( 'Review the width of this media element at the current breakpoint.', 'kinetichub-frontend-doctor' ),
			'recommend.inspect' => __( 'Inspect what this element contains: something inside it does not shrink to the available width.', 'kinetichub-frontend-doctor' ),
			'recommend.unattributed' => __( 'Look for ::before or ::after pseudo-elements, or text that cannot wrap, near the edge of the page.', 'kinetichub-frontend-doctor' ),
			'recommend.stickyInset' => __( 'Add the offset that matches the direction this element is meant to stick in.', 'kinetichub-frontend-doctor' ),
			'recommend.stickyScrollContext' => __( 'Review whether this container is meant to be the area this element sticks within.', 'kinetichub-frontend-doctor' ),
			'recommend.stickyRoom' => __( 'Check whether the area that holds this element needs more room for it to move through.', 'kinetichub-frontend-doctor' ),
			'recommend.stickySize' => __( 'Check whether this element needs to be this large relative to the area it sticks within.', 'kinetichub-frontend-doctor' ),
			'recommend.clickOverlay' => __( 'Review whether this element is meant to cover the control at the current viewport.', 'kinetichub-frontend-doctor' ),
			'recommend.clickInvisible' => __( 'Check why this element still receives clicks while it is invisible.', 'kinetichub-frontend-doctor' ),
			'recommend.clickPointer' => __( 'Review whether pointer input is meant to be turned off for this control.', 'kinetichub-frontend-doctor' ),
			'recommend.floatingPlacement' => __( 'Review the placement or spacing of these floating elements at this viewport.', 'kinetichub-frontend-doctor' ),
			'recommend.floatingInvisible' => __( 'Check why this invisible floating element still takes clicks over the one beneath it.', 'kinetichub-frontend-doctor' ),
			'recommend.floatingFrame' => __( 'Check how much of the screen this embedded frame takes up at this viewport, including parts of it that look empty.', 'kinetichub-frontend-doctor' ),

			'recommend.anchorSpacing' => __( 'Review the anchor spacing or the header’s relationship to this section at this viewport.', 'kinetichub-frontend-doctor' ),
			'recommend.anchorNative' => __( 'Check whether this link is meant to use native in-page navigation or is handled by JavaScript.', 'kinetichub-frontend-doctor' ),

			'tech.page' => __( 'Page', 'kinetichub-frontend-doctor' ),
			'tech.viewportWidth' => __( 'Viewport width', 'kinetichub-frontend-doctor' ),
			'tech.documentWidth' => __( 'Document width', 'kinetichub-frontend-doctor' ),
			'tech.excess' => __( 'Horizontal excess', 'kinetichub-frontend-doctor' ),
			'tech.behavior' => __( 'Overflow behavior', 'kinetichub-frontend-doctor' ),
			'tech.behavior.scrolls' => __( 'Scrollable', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A CSS overflow-x value, for example hidden. 2: An HTML element name, html or body. */
			'tech.behavior.hidden' => __( 'Hidden by the viewport (overflow-x: %1$s on %2$s)', 'kinetichub-frontend-doctor' ),
			'tech.behavior.body' => __( 'Clipped by the body element', 'kinetichub-frontend-doctor' ),
			'tech.behavior.unreachable' => __( 'Out of reach: no scrolling can bring it into view', 'kinetichub-frontend-doctor' ),
			'tech.direction' => __( 'Writing direction', 'kinetichub-frontend-doctor' ),
			'tech.direction.ltr' => __( 'Left to right', 'kinetichub-frontend-doctor' ),
			'tech.direction.rtl' => __( 'Right to left', 'kinetichub-frontend-doctor' ),
			'tech.contributor' => __( 'Likely contributor', 'kinetichub-frontend-doctor' ),
			'tech.selector' => __( 'Selector', 'kinetichub-frontend-doctor' ),
			'tech.container' => __( 'Inside', 'kinetichub-frontend-doctor' ),
			/* translators: %s: Number of elements. */
			'tech.siblings' => __( 'Other elements in the same container also extend past the edge: %s', 'kinetichub-frontend-doctor' ),
			'tech.geometry' => __( 'Geometry', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A distance in pixels, for example 38px. 2: A side of the screen, left or right. 3: A CSS logical edge name, for example inline-end. */
			'tech.extends' => __( 'Extends %1$s past the %2$s edge of the viewport (%3$s)', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A CSS declaration, for example visibility: hidden. */
			'tech.notPainted' => __( 'Not painted (%s), but it still takes up space.', 'kinetichub-frontend-doctor' ),
			'tech.css' => __( 'Relevant computed CSS', 'kinetichub-frontend-doctor' ),
			'tech.cssNone' => __( 'No single property explains the width. Something inside this element may not be able to shrink.', 'kinetichub-frontend-doctor' ),
			'tech.cut' => __( 'What is cut off', 'kinetichub-frontend-doctor' ),
			'tech.cut.text' => __( 'Text', 'kinetichub-frontend-doctor' ),
			'tech.cut.interactive' => __( 'A link, button or form control', 'kinetichub-frontend-doctor' ),
			'tech.cut.media' => __( 'An image or other media', 'kinetichub-frontend-doctor' ),
			'tech.carousel' => __( 'This element is marked up as a carousel or slider, which often extends past the edge on purpose.', 'kinetichub-frontend-doctor' ),
			'tech.also' => __( 'Also involved', 'kinetichub-frontend-doctor' ),
			'tech.others' => __( 'Other likely contributors', 'kinetichub-frontend-doctor' ),
			'tech.why' => __( 'Why this matters', 'kinetichub-frontend-doctor' ),
			'tech.why.scroll' => __( 'A page that scrolls sideways moves content out of place on phones and makes the layout feel broken.', 'kinetichub-frontend-doctor' ),
			'tech.why.clipped' => __( 'Content past the edge of the screen cannot be seen or reached. The overflow is hidden, not fixed: the element is still wider than the page.', 'kinetichub-frontend-doctor' ),
			'tech.next' => __( 'Recommended next step', 'kinetichub-frontend-doctor' ),
			/* translators: 1: Viewport width in pixels. 2: Viewport height in pixels. 3: Device pixel ratio, for example 2. */
			'tech.measured' => __( 'Measured at %1$s × %2$s, device pixel ratio %3$s.', 'kinetichub-frontend-doctor' ),
			'tech.unattributed' => __( 'The page is wider than the viewport, but no element’s box reaches that far. The extra width may come from a ::before or ::after pseudo-element, or from text.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A distance in pixels, for example 12px. 2: A distance in pixels, for example 38px. */
			'tech.partial' => __( 'The elements found extend %1$s past the edge, but the page is %2$s wider than the viewport. Something else may also be adding width.', 'kinetichub-frontend-doctor' ),

			'tech.sticky' => __( 'Sticky element', 'kinetichub-frontend-doctor' ),
			'tech.position' => __( 'Position', 'kinetichub-frontend-doctor' ),
			'tech.stickyInset' => __( 'Sticky offset', 'kinetichub-frontend-doctor' ),
			'tech.stickyInsetNone' => __( 'None on any edge', 'kinetichub-frontend-doctor' ),
			'tech.scrollContext' => __( 'Scroll context', 'kinetichub-frontend-doctor' ),
			'tech.scrollContextPage' => __( 'The page', 'kinetichub-frontend-doctor' ),
			'tech.scrollRange' => __( 'Available scroll range', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A horizontal distance in pixels, for example 0px. 2: A vertical distance in pixels, for example 240px. */
			'tech.scrollRangeAxis' => __( '%1$s across, %2$s down', 'kinetichub-frontend-doctor' ),
			'tech.constraintCss' => __( 'Scroll context CSS', 'kinetichub-frontend-doctor' ),
			'tech.holder' => __( 'Held inside', 'kinetichub-frontend-doctor' ),
			'tech.travel' => __( 'Available sticky travel', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A distance in pixels, for example 6px. 2: The CSS selector or label of the element holding it. 3: A distance in pixels, for example 240px. */
			'tech.travelBreakdown' => __( '%1$s of room inside %2$s, and %3$s of scroll to move through. The smaller of the two is what the element can use.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A distance in pixels, for example 64px. 2: The CSS selector or label of the element holding it. */
			'tech.travelSize' => __( 'The element measures %1$s on this axis inside %2$s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: An axis name, horizontal or vertical. */
			'tech.travelAxis' => __( 'Measured on the %s axis, which is the one the offset is on.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an outer scrolling element. */
			'tech.nested' => __( 'This sits inside another scrolling area, %s. That is normal, and is noted because two scrolling areas are often why movement is not where it is expected.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A comma-separated list of element labels. */
			'tech.alsoSticky' => __( 'Also sticky inside the same container: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A height in pixels, for example 32px. */
			'tech.adminBarNote' => __( 'The WordPress admin bar adds %s at the top of your view. Visitors do not see it, and it is not counted as a fault.', 'kinetichub-frontend-doctor' ),
			'tech.why.stickyNoInset' => __( 'A sticky element is held in place against an offset from the edge of the area it scrolls within. With no offset on any edge, there is no line for the browser to hold it at, so it stays where it was laid out.', 'kinetichub-frontend-doctor' ),
			'tech.why.stickyConstraint' => __( 'A sticky element is held relative to the nearest ancestor that scrolls, not to the page. When that ancestor has no scroll range, there is nothing for the element to move within, and it travels with the page instead of holding its place.', 'kinetichub-frontend-doctor' ),
			'tech.why.stickyNoTravel' => __( 'A sticky element is held inside the box it belongs to and stops at its edge. When that box is barely larger than the element, there is almost nothing to move through.', 'kinetichub-frontend-doctor' ),
			'tech.currentViewport' => __( 'Measured at the current viewport and layout. A different screen width may place this element differently.', 'kinetichub-frontend-doctor' ),

			'tech.control' => __( 'Intended control', 'kinetichub-frontend-doctor' ),
			'tech.blocker' => __( 'Receives the click', 'kinetichub-frontend-doctor' ),
			'tech.reach' => __( 'Reachability', 'kinetichub-frontend-doctor' ),
			/* translators: 1: How many sample points reached the control, for example 0. 2: How many points were sampled, for example 9. */
			'tech.reachValue' => __( '%1$s of %2$s sampled points reached the control', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A distance in pixels, for example 24px. */
			'tech.pitch' => __( 'Sampled across the visible part of the control, at most %s apart.', 'kinetichub-frontend-doctor' ),
			'tech.blockers' => __( 'Blocking evidence', 'kinetichub-frontend-doctor' ),
			/* translators: 1: How many points this element received, for example 9. 2: How many points on the control were covered, for example 9. 3: The CSS selector or label of an element on the page. */
			'tech.blockerHits' => __( '%1$s of %2$s points on the control hit %3$s', 'kinetichub-frontend-doctor' ),
			'tech.blockerCss' => __( 'Blocking element CSS', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'tech.hitLeaf' => __( 'The browser returned %s, which is part of it.', 'kinetichub-frontend-doctor' ),
			'tech.frame' => __( 'It is an embedded frame. Frontend Doctor does not look inside it.', 'kinetichub-frontend-doctor' ),
			'tech.shadow' => __( 'It hosts its own shadow tree. Frontend Doctor does not look inside it.', 'kinetichub-frontend-doctor' ),
			'tech.contains' => __( 'It contains the control, so what covers the control is its own content, such as a ::before or ::after pseudo-element.', 'kinetichub-frontend-doctor' ),
			'tech.outside' => __( 'These points are outside its own box, so what covers them is most likely its ::before or ::after pseudo-element, or content overflowing it.', 'kinetichub-frontend-doctor' ),
			'tech.pinned' => __( 'It stays in place on screen, and no scroll position moves the control out from under it.', 'kinetichub-frontend-doctor' ),
			'tech.movingOver' => __( 'The control stays in place on screen while the element covering it scrolls with the page, so this depends on the scroll position.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A number, for example 3. */
			'tech.adminBarPoints' => __( 'The WordPress admin bar was ignored at %s points, because visitors do not see it.', 'kinetichub-frontend-doctor' ),
			'tech.pointerSource' => __( 'pointer-events: none set on', 'kinetichub-frontend-doctor' ),
			'tech.pointerSelf' => __( 'The control itself', 'kinetichub-frontend-doctor' ),
			'tech.passesTo' => __( 'Clicks go to', 'kinetichub-frontend-doctor' ),
			'tech.alsoBlocked' => __( 'Other controls affected the same way', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A number, for example 3. */
			'tech.alsoMore' => __( 'And %s more.', 'kinetichub-frontend-doctor' ),
			'tech.why.clickBlocked' => __( 'A click goes to the topmost element under the pointer that accepts pointer input. When another element sits over a control, that element receives the click and the control never does, even if it cannot be seen. Keyboard access may still work: this is about mouse and touch.', 'kinetichub-frontend-doctor' ),
			'tech.why.clickPointer' => __( 'The browser skips an element with pointer-events: none when it decides where a click lands, so the click goes to whatever is underneath. Keyboard access is not affected.', 'kinetichub-frontend-doctor' ),
			'tech.currentScroll' => __( 'Measured at the current viewport, scroll position and page state. A different screen width, scroll position or open menu can change this.', 'kinetichub-frontend-doctor' ),

			'click.viz.control' => __( 'Control', 'kinetichub-frontend-doctor' ),
			'click.viz.blocker' => __( 'Receives the click', 'kinetichub-frontend-doctor' ),
			/* translators: %s: How many points were sampled, for example 9. */
			'click.viz.reach' => __( '0 of %s points reach it', 'kinetichub-frontend-doctor' ),
			'click.viz.noPointer' => __( 'Takes no clicks', 'kinetichub-frontend-doctor' ),

			/* translators: 1: The CSS selector or label of the control. 2: The CSS selector or label of the element receiving its clicks. */
			'show.clickShown' => __( 'Showing %1$s and %2$s, which receives its clicks.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'show.clickNoPointer' => __( 'Showing %s. It does not receive clicks.', 'kinetichub-frontend-doctor' ),

			'tech.floatingCovered' => __( 'Covered element', 'kinetichub-frontend-doctor' ),
			'tech.floatingOnTop' => __( 'On top', 'kinetichub-frontend-doctor' ),
			'tech.floatingOnTopCss' => __( 'CSS of the element on top', 'kinetichub-frontend-doctor' ),
			'tech.floatingOverlap' => __( 'Overlap', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A number of points, for example 34. 2: The number of points sampled, for example 49. 3: The CSS selector or label of an element on the page. 4: A percentage, for example 69%. */
			'tech.floatingShare' => __( '%1$s of %2$s sampled points on it land on %3$s: weighted by the area each point stands for, about %4$s of it.', 'kinetichub-frontend-doctor' ),
			/* translators: A distance in pixels, for example 6px. */
			'tech.floatingPitch' => __( 'Sampled across the covered element, at most %s apart.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A width in pixels, for example 44px. 2: A height in pixels, for example 38px. */
			'tech.floatingBoxes' => __( 'Their boxes overlap by %1$s × %2$s.', 'kinetichub-frontend-doctor' ),
			/* translators: The CSS selector or label of an element on the page. */
			'tech.floatingFace' => __( 'Measured on %s, the part of it on screen.', 'kinetichub-frontend-doctor' ),
			/* translators: A comma-separated list of CSS selectors or labels of controls on the page. */
			'tech.floatingClick' => __( 'Click Doctor measured this too: no click reaches %s. It is reported once, here.', 'kinetichub-frontend-doctor' ),
			'tech.floatingAlso' => __( 'Other floating elements covered in the same spot', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A percentage, for example 72%. 2: The CSS selector or label of an element on the page. */
			'tech.floatingOtherShare' => __( '%1$s of it taken by %2$s', 'kinetichub-frontend-doctor' ),
			'tech.why.floating' => __( 'Floating elements stay in the same place on the screen while the page scrolls, so when two of them share a spot, the one underneath stays covered at every scroll position. Visitors cannot reach the covered part with a mouse or a finger. Keyboard access may still work.', 'kinetichub-frontend-doctor' ),
			'tech.floatingCurrent' => __( 'Measured at the current viewport, scroll position and page state. A different screen width, or a widget opening or closing, can change this.', 'kinetichub-frontend-doctor' ),

			'floating.viz.covered' => __( 'Covered', 'kinetichub-frontend-doctor' ),
			'floating.viz.onTop' => __( 'On top', 'kinetichub-frontend-doctor' ),
			'floating.viz.overlap' => __( 'Overlap', 'kinetichub-frontend-doctor' ),
			/* translators: A percentage, for example 72%. */
			'floating.viz.share' => __( '%s covered', 'kinetichub-frontend-doctor' ),

			/* translators: 1: The CSS selector or label of the covered floating element. 2: The CSS selector or label of the floating element on top of it. */
			'show.floatingShown' => __( 'Showing %1$s and %2$s, which sits on top of it.', 'kinetichub-frontend-doctor' ),

			'tech.anchorTarget' => __( 'Destination', 'kinetichub-frontend-doctor' ),
			'tech.anchorFragment' => __( 'Fragment', 'kinetichub-frontend-doctor' ),
			/* translators: The fragment as the address writes it, for example #caf%C3%A9. */
			'tech.anchorRaw' => __( 'Written %s in the address.', 'kinetichub-frontend-doctor' ),
			'tech.anchorName' => __( 'Found by its name attribute, as a legacy named anchor: no element has this id.', 'kinetichub-frontend-doctor' ),
			/* translators: A number, for example 2. */
			'tech.anchorDuplicates' => __( '%s elements share this id. The browser goes to the first of them in the page.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A distance, for example 0px. 2: A width, for example 1024px. 3: A height, for example 40px. */
			'tech.anchorBox' => __( 'Its box: top at %1$s on screen, %2$s × %3$s.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A height, for example 37px. 2: A distance, for example 1px. */
			'tech.anchorLine' => __( 'First line of text: %1$s tall, starting %2$s from the top of the screen.', 'kinetichub-frontend-doctor' ),
			/* translators: An element, for example span.title. */
			'tech.anchorLineIn' => __( 'The first line of text is in %s.', 'kinetichub-frontend-doctor' ),
			/* translators: An element, for example h2. */
			'tech.anchorLineAfter' => __( 'The destination itself is empty, so what a visitor lands on is the text after it, in %s.', 'kinetichub-frontend-doctor' ),
			'tech.anchorCover' => __( 'Covers the destination', 'kinetichub-frontend-doctor' ),
			/* translators: An element, for example div.header-wrap. */
			'tech.anchorLayer' => __( 'It is part of %s, the fixed or sticky element that holds it in place.', 'kinetichub-frontend-doctor' ),
			/* translators: A comma-separated list of elements. */
			'tech.anchorAlso' => __( 'Also over the line: %s', 'kinetichub-frontend-doctor' ),
			'tech.anchorHidden' => __( 'What is hidden', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A height, for example 30px. 2: A height, for example 37px. 3: A distance, for example 80px. */
			'tech.anchorHiddenValue' => __( '%1$s of the first line’s %2$s is underneath it: it reaches %3$s down the screen.', 'kinetichub-frontend-doctor' ),
			/* translators: A number, for example 8. */
			'tech.anchorPoints' => __( 'Every one of %s points along the middle of the line landed on it.', 'kinetichub-frontend-doctor' ),
			'tech.anchorScroll' => __( 'Where the page is', 'kinetichub-frontend-doctor' ),
			/* translators: A distance, for example 1400px. */
			'tech.anchorScrollValue' => __( 'Scrolled %s down.', 'kinetichub-frontend-doctor' ),
			'tech.anchorAligned' => __( 'This is where the browser put the destination: its top on the scroll-padding line, allowing for its own scroll-margin.', 'kinetichub-frontend-doctor' ),
			'tech.anchorClamped' => __( 'The page could not scroll any further, so the destination sits lower than the top of the screen.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: An element, for example div.panel. 2: A distance, for example 600px. 3: A CSS value, for example auto. */
			'tech.anchorArea' => __( 'Inside %1$s, a scrolling area the browser scrolled too: %2$s down, scroll-padding-top %3$s.', 'kinetichub-frontend-doctor' ),
			'tech.anchorOnTarget' => __( 'on the destination', 'kinetichub-frontend-doctor' ),
			'tech.anchorOnPage' => __( 'on the page', 'kinetichub-frontend-doctor' ),
			'tech.why.anchor' => __( 'Following a same-page link, the browser scrolls the destination to the top of the screen. A header that stays fixed or sticky there is drawn over that spot, so the start of the section ends up underneath it unless the page leaves room for the header.', 'kinetichub-frontend-doctor' ),
			'tech.anchorCurrent' => __( 'Measured at the address, viewport and scroll position of this scan. Following another link, scrolling or resizing changes it.', 'kinetichub-frontend-doctor' ),
			'tech.anchorLink' => __( 'Link', 'kinetichub-frontend-doctor' ),
			/* translators: The part of the address after #, for example pricing. */
			'tech.anchorNone' => __( 'None. No element has the id %s, and no a element has it as its name.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A number, for example 3. 2: The list, for example nav.toc. 3: A comma-separated list of fragments, for example #intro, #faq. */
			'tech.anchorWorking' => __( '%1$s other links in %2$s go to elements on this page, such as %3$s.', 'kinetichub-frontend-doctor' ),
			'tech.anchorScript' => __( 'A script can take a link like this over, and Frontend Doctor cannot see scripts, so this is context rather than a confirmed fault.', 'kinetichub-frontend-doctor' ),
			'tech.why.anchorUnresolved' => __( 'The browser follows a same-page link by looking for the element whose id matches the part after #, or an a element with that name. When there is none, the address changes and the page stays where it is.', 'kinetichub-frontend-doctor' ),
			'tech.anchorLinksAlso' => __( 'Other links to the same place', 'kinetichub-frontend-doctor' ),
			'anchor.viz.target' => __( 'Anchor target', 'kinetichub-frontend-doctor' ),
			'anchor.viz.cover' => __( 'Covers destination', 'kinetichub-frontend-doctor' ),
			'anchor.viz.hidden' => __( 'Hidden start', 'kinetichub-frontend-doctor' ),
			/* translators: A height, for example 30px. */
			'anchor.viz.share' => __( '%s hidden', 'kinetichub-frontend-doctor' ),
			'anchor.viz.link' => __( 'Link', 'kinetichub-frontend-doctor' ),
			'anchor.viz.none' => __( 'No destination', 'kinetichub-frontend-doctor' ),
			/* translators: 1: The section, for example h2#pricing. 2: The element covering it, for example header.site-header. */
			'show.anchorShown' => __( 'Showing %1$s and %2$s, which covers the start of it.', 'kinetichub-frontend-doctor' ),
			/* translators: A link, for example a.toc-link. */
			'show.anchorLink' => __( 'Showing %s. It has no destination on this page.', 'kinetichub-frontend-doctor' ),

			'sticky.viz.element' => __( 'Sticky element', 'kinetichub-frontend-doctor' ),
			'sticky.viz.constraint' => __( 'Scroll context', 'kinetichub-frontend-doctor' ),
			'sticky.viz.holder' => __( 'Held inside', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A distance in pixels, for example 6px. */
			'sticky.viz.travel' => __( '%s travel', 'kinetichub-frontend-doctor' ),
			'sticky.viz.noTravel' => __( 'no travel', 'kinetichub-frontend-doctor' ),

			/* translators: 1: CSS selector or label of an element on the page. 2: A sentence describing how much room it has to move. */
			'show.stickyShown' => __( 'Showing %1$s. %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A distance in pixels, for example 6px. */
			'show.stickyTravel' => __( 'It has %s of room to move.', 'kinetichub-frontend-doctor' ),
			'show.stickyNoTravel' => __( 'It has no room to move.', 'kinetichub-frontend-doctor' ),
			'show.stickyNoInset' => __( 'It has no sticky offset set.', 'kinetichub-frontend-doctor' ),

			'axis.horizontal' => __( 'horizontal', 'kinetichub-frontend-doctor' ),
			'axis.vertical' => __( 'vertical', 'kinetichub-frontend-doctor' ),

			'edge.left' => __( 'left', 'kinetichub-frontend-doctor' ),
			'edge.right' => __( 'right', 'kinetichub-frontend-doctor' ),
			'edge.top' => __( 'top', 'kinetichub-frontend-doctor' ),
			'edge.bottom' => __( 'bottom', 'kinetichub-frontend-doctor' ),

			'logical.inlineStart' => __( 'inline-start', 'kinetichub-frontend-doctor' ),
			'logical.inlineEnd' => __( 'inline-end', 'kinetichub-frontend-doctor' ),
			'logical.blockStart' => __( 'block-start', 'kinetichub-frontend-doctor' ),
			'logical.blockEnd' => __( 'block-end', 'kinetichub-frontend-doctor' ),

			/* translators: %s: Plugin version number. */
			'copy.product' => __( 'KineticHub Frontend Doctor %s', 'kinetichub-frontend-doctor' ),
			'copy.finding' => __( 'Finding', 'kinetichub-frontend-doctor' ),
			'copy.severity' => __( 'Severity', 'kinetichub-frontend-doctor' ),
			'copy.pageCondition' => __( 'Page condition', 'kinetichub-frontend-doctor' ),
			'copy.rule' => __( 'Rule', 'kinetichub-frontend-doctor' ),
			'copy.url' => __( 'URL', 'kinetichub-frontend-doctor' ),
			'copy.doctor' => __( 'Check', 'kinetichub-frontend-doctor' ),
		);
	}
}
