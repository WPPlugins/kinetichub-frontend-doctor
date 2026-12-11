<?php
/**
 * The diagnostic runtime's strings, translatable.
 *
 * The runtime carries these same sentences in English, in
 * assets/src/runtime/i18n/strings.js; Inspect element carries its own in
 * assets/src/inspector/strings.js, and Where the CSS comes from in
 * assets/src/attribution/strings.js, and How components interact in
 * assets/src/interaction/strings.js, so an English site sends none of them to
 * the browser. When a translation for this plugin is loaded, KHFD_Assets adds
 * this table to the boot payload and the runtime uses it instead, for all four.
 * tests/run.js checks the tables agree key for key and word for word.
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
			'panel.titleShort' => __( 'Frontend Doctor', 'kinetichub-frontend-doctor' ),
			'panel.minimise' => __( 'Minimise panel', 'kinetichub-frontend-doctor' ),
			'panel.minimised' => __( 'Panel minimised. Nothing in it was lost.', 'kinetichub-frontend-doctor' ),
			'panel.restored' => __( 'Panel restored.', 'kinetichub-frontend-doctor' ),
			'panel.close' => __( 'Close Frontend Doctor', 'kinetichub-frontend-doctor' ),
			'panel.rescan' => __( 'Rescan', 'kinetichub-frontend-doctor' ),
			'panel.checks' => __( 'Checks', 'kinetichub-frontend-doctor' ),
			'panel.findings' => __( 'Findings', 'kinetichub-frontend-doctor' ),
			'panel.adminNote' => __( 'You are viewing this page as a logged-in administrator. The rendering can differ from what a visitor sees.', 'kinetichub-frontend-doctor' ),
			'panel.copyReport' => __( 'Copy Report', 'kinetichub-frontend-doctor' ),
			'panel.reportHint' => __( 'The whole scan as Markdown, for a ticket or an AI assistant. Nothing is sent anywhere.', 'kinetichub-frontend-doctor' ),
			'mode.label' => __( 'Mode', 'kinetichub-frontend-doctor' ),
			'mode.scan' => __( 'Scan page', 'kinetichub-frontend-doctor' ),
			'mode.inspect' => __( 'Inspect element', 'kinetichub-frontend-doctor' ),
			'mode.failed' => __( 'Inspect element could not load. Scan page still works.', 'kinetichub-frontend-doctor' ),
			'mode.move' => __( 'Move panel', 'kinetichub-frontend-doctor' ),
			'compare.open' => __( 'Compare', 'kinetichub-frontend-doctor' ),
			'compare.failed' => __( 'Compare could not load. Scan page still works.', 'kinetichub-frontend-doctor' ),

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
			'symptom.viewport' => __( 'Sideways or locked scrolling', 'kinetichub-frontend-doctor' ),
			'symptom.sticky' => __( 'Sticky elements not sticking', 'kinetichub-frontend-doctor' ),
			'symptom.click' => __( 'Unclickable buttons and links', 'kinetichub-frontend-doctor' ),
			'symptom.floating' => __( 'Overlapping floating widgets', 'kinetichub-frontend-doctor' ),
			'symptom.anchor' => __( 'Jump links that miss', 'kinetichub-frontend-doctor' ),

			'state.waiting' => __( 'Waiting', 'kinetichub-frontend-doctor' ),
			'state.checking' => __( 'Checking', 'kinetichub-frontend-doctor' ),
			'state.issues' => __( 'Issues', 'kinetichub-frontend-doctor' ),
			'state.noIssues' => __( 'No issues detected', 'kinetichub-frontend-doctor' ),
			'state.incomplete' => __( 'Incomplete', 'kinetichub-frontend-doctor' ),
			'state.failed' => __( 'Scan failed', 'kinetichub-frontend-doctor' ),
			'state.unavailable' => __( 'Not available', 'kinetichub-frontend-doctor' ),

			'empty.noIssuesTitle' => __( 'No issues detected in this scan.', 'kinetichub-frontend-doctor' ),
			'empty.noIssuesText' => __( 'Frontend Doctor found nothing to report on this page at the current width.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A comma-separated list of the checks that ran, for example Viewport Doctor, Sticky Doctor. */
			'empty.ranChecks' => __( 'Checks that ran: %s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A comma-separated list of the names of checks that did not run because they are not available, for example Click Doctor. */
			'empty.notRun' => __( 'Not available in this version: %s.', 'kinetichub-frontend-doctor' ),
			'empty.incomplete' => __( 'Some checks could not run on this page, so this scan cannot say whether the page has issues.', 'kinetichub-frontend-doctor' ),
			'empty.failed' => __( 'The scan could not run on this page. Nothing was checked.', 'kinetichub-frontend-doctor' ),
			'empty.noChecks' => __( 'No checks are available.', 'kinetichub-frontend-doctor' ),
			'empty.nextTitle' => __( 'A scan measures the page as it is right now:', 'kinetichub-frontend-doctor' ),
			'empty.nextWidth' => __( 'Other screen widths can break differently. Resize the window, or open this page on a phone, and scan again.', 'kinetichub-frontend-doctor' ),
			'empty.nextState' => __( 'Menus, pop-ups and cart drawers are only checked while open. Open one, then Rescan.', 'kinetichub-frontend-doctor' ),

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
			/* translators: 1: CSS selector. 2: Distance in pixels. */
			'show.lockShown' => __( 'Showing %1$s, where scrolling is turned off. %2$s of the page is below the screen.', 'kinetichub-frontend-doctor' ),
			'show.hidden' => __( 'Highlight removed.', 'kinetichub-frontend-doctor' ),
			'show.staleTarget' => __( 'Element changed since this scan. Rescan recommended.', 'kinetichub-frontend-doctor' ),
			'show.notRendered' => __( 'This element is no longer displayed. Rescan recommended.', 'kinetichub-frontend-doctor' ),
			'show.staleViewport' => __( 'The viewport changed since this scan. Rescan to show current measurements.', 'kinetichub-frontend-doctor' ),
			'show.pageChanged' => __( 'Page changed since this scan. Rescan recommended.', 'kinetichub-frontend-doctor' ),

			'copy.done' => __( 'Details copied to the clipboard.', 'kinetichub-frontend-doctor' ),
			'copy.manual' => __( 'Copying is not available here. The details are shown below: select them and copy.', 'kinetichub-frontend-doctor' ),
			'copy.field' => __( 'Finding details', 'kinetichub-frontend-doctor' ),

			'viz.edge' => __( 'Viewport edge', 'kinetichub-frontend-doctor' ),

			'viewport.scroll.title' => __( 'Page scrolls sideways', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A distance in pixels, for example 38px. */
			'viewport.scroll.explanation' => __( 'Something on this page is wider than the screen, so the page can be scrolled sideways by %s.', 'kinetichub-frontend-doctor' ),
			'viewport.clipped.title' => __( 'Content cut off at the edge of the screen', 'kinetichub-frontend-doctor' ),
			'viewport.clipped.explanation' => __( 'Part of this page extends past the edge of the screen and is cut off, so visitors cannot see or reach it.', 'kinetichub-frontend-doctor' ),
			'viewport.clipped.explanationNotice' => __( 'Some content extends past the edge of the screen and is cut off. This may be intentional.', 'kinetichub-frontend-doctor' ),
			'viewport.attribution.element' => __( 'Frontend Doctor found a likely element involved.', 'kinetichub-frontend-doctor' ),
			'viewport.attribution.partial' => __( 'Frontend Doctor found a likely element involved, but something else may also be adding width.', 'kinetichub-frontend-doctor' ),
			'viewport.attribution.none' => __( 'Frontend Doctor could not identify the element involved.', 'kinetichub-frontend-doctor' ),
			'viewport.lock.title' => __( 'Page cannot be scrolled', 'kinetichub-frontend-doctor' ),
			/* translators: %s: How much of the page is below the screen, e.g. 1,240px. */
			'viewport.lock.explanation' => __( 'Scrolling is turned off on this page, so %s of it below the screen cannot be reached. No open dialog or menu was found that would explain it.', 'kinetichub-frontend-doctor' ),

			'sticky.noInset.title' => __( 'Sticky element will not stick: no offset is set', 'kinetichub-frontend-doctor' ),
			'sticky.noInset.explanation' => __( 'This element is set to stick, but no offset tells the browser where to hold it. Without a top, bottom, left or right offset there is no point at which it can stop.', 'kinetichub-frontend-doctor' ),
			'sticky.constraint.title' => __( 'Sticky element will not stick: another scrolling area holds it', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of the scrolling ancestor element. */
			'sticky.constraint.explanation' => __( 'This element is set to stick, but it follows %s rather than the page. That area does not scroll at the moment, so the element cannot move while the page does.', 'kinetichub-frontend-doctor' ),
			'sticky.noTravel.title' => __( 'Sticky element has no room to move', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A distance in pixels, for example 6px. */
			'sticky.noTravel.explanation' => __( 'This element is set to stick, but the area that holds it only leaves it %s to move, which is too little to notice.', 'kinetichub-frontend-doctor' ),
			'sticky.noTravel.explanationZero' => __( 'This element is set to stick, but the area that holds it leaves no room for it to move at all.', 'kinetichub-frontend-doctor' ),

			'click.title.button' => __( 'Button cannot be clicked: another element covers it', 'kinetichub-frontend-doctor' ),
			'click.title.link' => __( 'Link cannot be clicked: another element covers it', 'kinetichub-frontend-doctor' ),
			'click.title.field' => __( 'Form field cannot be clicked: another element covers it', 'kinetichub-frontend-doctor' ),
			'click.title.control' => __( 'Control cannot be clicked: another element covers it', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'click.blocked.explanation' => __( 'Another element sits on top of this control, so clicks on it land on %s instead.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'click.blocked.explanationInvisible' => __( 'An invisible element sits on top of this control, so clicks on it land on %s instead, even though the control looks clickable.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'click.blocked.explanationMany' => __( 'Other elements sit on top of this control, so clicks on it land on them instead, mostly on %s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A number, for example 3. */
			'click.blocked.others' => __( 'Other controls blocked the same way: %s.', 'kinetichub-frontend-doctor' ),
			'click.noPointer.title' => __( 'Clicks pass through this control', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The CSS selector or label of an element on the page. */
			'click.noPointer.explanation' => __( 'The browser does not send clicks to this control, so they pass through to %s. This may be intentional.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A number, for example 3. */
			'click.noPointer.others' => __( 'Other controls affected the same way: %s.', 'kinetichub-frontend-doctor' ),

			'floating.title' => __( 'Floating element covered by another one', 'kinetichub-frontend-doctor' ),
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

			'recommend.minWidth' => __( 'This element has a minimum width wider than the space available at this screen width. Find the rule that sets it (browser developer tools, Styles panel) and check whether it needs to apply on small screens.', 'kinetichub-frontend-doctor' ),
			'recommend.width' => __( 'This element is wider than the container it sits in. Find the rule that sets its width and check whether it should be limited to its container on small screens.', 'kinetichub-frontend-doctor' ),
			'recommend.viewportWidth' => __( 'This element is as wide as the browser window (100vw), which includes the scrollbar, so it is wider than the page. Check whether it needs the window width or only the width of its container.', 'kinetichub-frontend-doctor' ),
			'recommend.flexShrink' => __( 'This item is not allowed to shrink inside its row (flex-shrink: 0). Check whether it must keep this width at this screen size, or whether the row should be allowed to wrap.', 'kinetichub-frontend-doctor' ),
			'recommend.transform' => __( 'This element is moved past the edge by a transform. If it is a menu or panel that slides in, check that its closed state does not widen the page.', 'kinetichub-frontend-doctor' ),
			'recommend.position' => __( 'This element is positioned past the edge. Check its left or right offset at this screen width.', 'kinetichub-frontend-doctor' ),
			'recommend.margin' => __( 'A negative side margin pulls this element past the edge. Check whether the margin matches the padding of the container it is meant to break out of.', 'kinetichub-frontend-doctor' ),
			'recommend.nowrap' => __( 'This text is not allowed to wrap. Check whether it must stay on one line at this screen width.', 'kinetichub-frontend-doctor' ),
			'recommend.text' => __( 'A long word, address or piece of code in this element cannot break, so it pushes past the edge. Check whether long words may break, or whether the text can be shorter.', 'kinetichub-frontend-doctor' ),
			'recommend.table' => __( 'This table is wider than the screen. Check whether it can scroll inside its own wrapper instead of widening the page, or show fewer columns on small screens.', 'kinetichub-frontend-doctor' ),
			'recommend.media' => __( 'This image, video or embed is wider than the screen. Check that it is allowed to shrink to the width available.', 'kinetichub-frontend-doctor' ),
			'recommend.inspect' => __( 'Inspect what this element contains: something inside it does not shrink to the available width.', 'kinetichub-frontend-doctor' ),
			'recommend.unattributed' => __( 'Look for ::before or ::after pseudo-elements, or text that cannot wrap, near the edge of the page.', 'kinetichub-frontend-doctor' ),
			'recommend.stickyInset' => __( 'Add the offset that matches the direction this element is meant to stick in.', 'kinetichub-frontend-doctor' ),
			'recommend.stickyScrollContext' => __( 'The container named here hides or scrolls its overflow, which makes it the area this element sticks within, and it cannot scroll. Check why it sets overflow, and whether it is meant to.', 'kinetichub-frontend-doctor' ),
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
			'recommend.stickyAncestor' => __( 'The box holding this element is barely bigger than the element, so it has no room to move. Applying sticky positioning to an ancestor with room to move may resolve this: one was measured, see Something to try.', 'kinetichub-frontend-doctor' ),
			'recommend.scrollLock' => __( 'Check what turns scrolling off while no popup or menu is open. It is usually a class or inline style that popup, menu or lightbox code added when it opened and did not remove when it closed.', 'kinetichub-frontend-doctor' ),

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
			'tech.why.lock' => __( 'A page that cannot scroll hides everything below the screen. Popups and menus lock the page while they are open and must release it when they close; with no dialog open, nothing should be holding it.', 'kinetichub-frontend-doctor' ),
			'tech.next' => __( 'Recommended next step', 'kinetichub-frontend-doctor' ),
			'tech.try' => __( 'Something to try', 'kinetichub-frontend-doctor' ),
			'try.untested' => __( 'Derived from the measurements above; Frontend Doctor has not tested it.', 'kinetichub-frontend-doctor' ),
			'try.caveat' => __( 'Not a verified fix: Frontend Doctor changed nothing. Try it in your browser’s developer tools or on a staging copy first.', 'kinetichub-frontend-doctor' ),
			'try.scope' => __( 'This selector matched only this element on this page. Check that it does not match other elements elsewhere on the site.', 'kinetichub-frontend-doctor' ),
			'try.noSelector' => __( 'Apply it to the element named above with your theme’s own class for it: its generated selector depends on the page structure.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The element's computed min-width, e.g. 420px. */
			'try.minWidth' => __( 'If it may be narrower on small screens, keep the minimum (%s) but cap it at the space available:', 'kinetichub-frontend-doctor' ),
			'try.width' => __( 'If it should never be wider than its container, cap it:', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The scrollbar width, e.g. 15px. */
			'try.viewportWidth' => __( '100vw includes the scrollbar, %s here. If it is meant to fill its container, 100% does that without the scrollbar. A full-width section may need the theme’s full-width alignment instead:', 'kinetichub-frontend-doctor' ),
			'try.flexShrink' => __( 'If it may shrink at this screen width, allow it to:', 'kinetichub-frontend-doctor' ),
			'try.media' => __( 'Let it shrink to the width available and keep its proportions:', 'kinetichub-frontend-doctor' ),
			'try.frame' => __( 'Let it shrink to the width available:', 'kinetichub-frontend-doctor' ),
			'try.nowrap' => __( 'If this text may wrap at this screen width:', 'kinetichub-frontend-doctor' ),
			'try.pre' => __( 'Preformatted text keeps its own line breaks. Let the block scroll inside itself instead of widening the page:', 'kinetichub-frontend-doctor' ),
			'try.text' => __( 'Let long words, addresses and code break when they do not fit:', 'kinetichub-frontend-doctor' ),
			/* translators: %s: CSS selector of the container. */
			'try.transform' => __( 'If it is meant to stay off-screen until it is opened, clip %s sideways. clip, unlike hidden, does not make a scrolling area, so sticky elements inside keep working:', 'kinetichub-frontend-doctor' ),
			'try.stickyInset' => __( 'If it is meant to stick to the top of the screen:', 'kinetichub-frontend-doctor' ),
			/* translators: %s: CSS selector of the container. */
			'try.stickyClip' => __( '%s hides overflow, and that makes it a scrolling area. If it only needs to hide overflow, clip does that without making a scrolling area, so the element can stick to the page. Check that it does not need to scroll at other screen widths:', 'kinetichub-frontend-doctor' ),
			/* translators: 1: CSS selector of the ancestor. 2: Distance in pixels. 3: CSS selector of the box that holds the ancestor. */
			'try.stickyAncestor' => __( 'Measured: %1$s, which holds this element, would have up to %2$s to move through inside %3$s if it were sticky with the same offset. Moving the sticky positioning to it may resolve this; the inner element’s own position: sticky can then be removed:', 'kinetichub-frontend-doctor' ),
			/* translators: %s: The measured sticky offset, which equals the admin bar height, e.g. 32px. */
			'try.stickyAdminBar' => __( '%s is also the height of the WordPress admin bar showing now. If the offset is only there to clear the admin bar, visitors, who do not see the bar, would get a gap of that size above the element. Check the page logged out before keeping the value. WordPress sets --wp-admin--admin-bar--height only while the bar shows, so top: var(--wp-admin--admin-bar--height, 0px) follows the bar instead.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: Distance in pixels from the top of the screen. 2: CSS selector of the covering element. */
			'try.anchorMargin' => __( '%2$s ends %1$s from the top of the screen at this width. A scroll margin on the target lands it below:', 'kinetichub-frontend-doctor' ),
			'try.anchorAdminBar' => __( 'Measured while logged in, with the admin bar showing. Check the value with the admin bar hidden as well.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: CSS selector of the element that sets pointer-events: none. */
			'try.clickPointer' => __( 'It inherits pointer-events: none from %s. If the container is meant to let clicks through but this control is not, turn pointer input back on for the control:', 'kinetichub-frontend-doctor' ),
			'try.clickTransparent' => __( 'The covering element is see-through. If it has nothing clickable of its own, let clicks pass through it. Links inside it would then need pointer-events: auto:', 'kinetichub-frontend-doctor' ),
			'try.invisible' => __( 'While it is invisible it should not take clicks: in the state that sets its opacity to 0, also set visibility: hidden or pointer-events: none.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A class name. 2: html or body. */
			'try.lockClass' => __( 'In your browser’s developer tools, remove the class %1$s from %2$s. If the page scrolls again, that class holds the lock: find the script that adds it and check that it removes it on close.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: html or body. */
			'try.lockInline' => __( 'The lock is in the style attribute of %s, which is normally written by a script (popup, menu or lightbox code). Find the script and check that it clears the style on close.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: CSS selector of the dialog. */
			'try.lockDialog' => __( 'A dialog on this page, %s, is closed. If it locked the page when it opened, it may not have released it when it closed.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: html or body. */
			'try.lockStylesheet' => __( 'The lock comes from a stylesheet rule on %s. In developer tools (Styles panel), find the rule and check which page state it belongs to.', 'kinetichub-frontend-doctor' ),
			'try.lockModal' => __( 'If a popup or menu is meant to be open, mark it as a dialog (role="dialog" with aria-modal="true"). Assistive technology, and Frontend Doctor, then treat the lock as intended.', 'kinetichub-frontend-doctor' ),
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
			'tech.lockOn' => __( 'Scrolling turned off on', 'kinetichub-frontend-doctor' ),
			'tech.lock' => __( 'Where scrolling is turned off', 'kinetichub-frontend-doctor' ),
			/* translators: 1: A CSS property name. 2: html or body. */
			'tech.lockInline' => __( '%1$s is set in the style attribute of %2$s, usually by a script.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: A comma-separated list of class names. */
			'tech.lockClasses' => __( 'Classes that look like an open popup or menu: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: CSS selector of the dialog. */
			'tech.lockClosed' => __( 'Closed dialog on this page: %s', 'kinetichub-frontend-doctor' ),
			'tech.lockHidden' => __( 'Below the screen', 'kinetichub-frontend-doctor' ),
			'tech.lockExtent' => __( 'Page length', 'kinetichub-frontend-doctor' ),
			'tech.lockVisible' => __( 'Screen height', 'kinetichub-frontend-doctor' ),
			'tech.lockModal' => __( 'Open dialog', 'kinetichub-frontend-doctor' ),
			'tech.lockNoModal' => __( 'None found', 'kinetichub-frontend-doctor' ),
			'tech.lockCurrent' => __( 'Measured at the current viewport and page state. Opening or closing a popup or menu changes this.', 'kinetichub-frontend-doctor' ),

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
			'lock.viz.element' => __( 'Scrolling turned off', 'kinetichub-frontend-doctor' ),
			/* translators: %s: Distance in pixels. */
			'lock.viz.hidden' => __( '%s below the screen', 'kinetichub-frontend-doctor' ),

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
			'report.done' => __( 'Report copied to the clipboard. Read it before you share it.', 'kinetichub-frontend-doctor' ),
			'report.manual' => __( 'Copying is not available here. The report is shown below: select it and copy.', 'kinetichub-frontend-doctor' ),
			'report.field' => __( 'Full report', 'kinetichub-frontend-doctor' ),
			'report.title' => __( 'Frontend Doctor report', 'kinetichub-frontend-doctor' ),
			'report.page' => __( 'Page', 'kinetichub-frontend-doctor' ),
			'report.result' => __( 'Result', 'kinetichub-frontend-doctor' ),
			'report.read' => __( 'How to read this report', 'kinetichub-frontend-doctor' ),
			'report.readSeverity' => __( 'Severity is how much the problem affects visitors: Critical, Warning or Notice.', 'kinetichub-frontend-doctor' ),
			'report.readConfidence' => __( 'Page condition is how strong the evidence is. Confirmed: measured directly in the browser. Likely: measured, with one step inferred. Context: measured, but it may be intentional or handled by a script, so review it before treating it as a fault.', 'kinetichub-frontend-doctor' ),
			'report.readContributor' => __( 'The element named as the cause has its own rating: a problem can be Confirmed while the element behind it is only Likely.', 'kinetichub-frontend-doctor' ),
			'report.readMeasure' => __( 'Sizes are CSS pixels at the viewport above. Elements are named by a CSS selector generated during the scan: the element’s id, otherwise its tag with up to three of its classes, otherwise its position in the page structure (tag:nth-of-type). An id or class selector is used only when it matched that one element on this page.', 'kinetichub-frontend-doctor' ),
			'report.readScope' => __( 'Frontend Doctor only measured the page and changed nothing. Recommended next steps are things to check. Something to try is derived from the measurements, but it has not been applied or tested.', 'kinetichub-frontend-doctor' ),
			'report.checks' => __( 'Checks', 'kinetichub-frontend-doctor' ),
			'report.check' => __( 'Check', 'kinetichub-frontend-doctor' ),
			'report.looksFor' => __( 'Looks for', 'kinetichub-frontend-doctor' ),
			/* translators: Number of findings in the report. */
			'report.findings' => __( 'Findings (%s)', 'kinetichub-frontend-doctor' ),
			'report.noFindings' => __( 'No findings.', 'kinetichub-frontend-doctor' ),
			'report.privacy' => __( 'Privacy: credentials, sensitive query values and token-like address fragments were removed. The report holds measurements, CSS values and selectors, not page text, form input or cookies.', 'kinetichub-frontend-doctor' ),
			'report.share' => __( 'Read the report before sharing it outside your team: the page address, selectors and class names describe how your site is built.', 'kinetichub-frontend-doctor' ),

			// Inspect element: assets/src/inspector/strings.js.
			'inspect.pickTitle' => __( 'Click or tap an element to inspect it.', 'kinetichub-frontend-doctor' ),
			'inspect.pickText' => __( 'See whether it can be seen and clicked, and what limits it.', 'kinetichub-frontend-doctor' ),
			'inspect.safe' => __( 'Links and buttons are not pressed while you pick.', 'kinetichub-frontend-doctor' ),
			'inspect.pickKeys' => __( 'Esc stops. Keyboard: Tab to an element, then Enter.', 'kinetichub-frontend-doctor' ),
			'inspect.done' => __( 'Done', 'kinetichub-frontend-doctor' ),
			'inspect.stopped' => __( 'Picking stopped.', 'kinetichub-frontend-doctor' ),
			'inspect.noName' => __( 'No name found', 'kinetichub-frontend-doctor' ),
			'inspect.kind.link' => __( 'Link', 'kinetichub-frontend-doctor' ),
			'inspect.kind.button' => __( 'Button', 'kinetichub-frontend-doctor' ),
			'inspect.kind.field' => __( 'Form field', 'kinetichub-frontend-doctor' ),
			'inspect.kind.control' => __( 'Control', 'kinetichub-frontend-doctor' ),
			'inspect.show' => __( 'Show on page', 'kinetichub-frontend-doctor' ),
			'inspect.again' => __( 'Pick another', 'kinetichub-frontend-doctor' ),
			'inspect.parent' => __( 'Select parent', 'kinetichub-frontend-doctor' ),
			'inspect.more' => __( 'Details', 'kinetichub-frontend-doctor' ),
			'inspect.recheck' => __( 'Measure again', 'kinetichub-frontend-doctor' ),
			'inspect.moved' => __( 'The page has moved or resized since this snapshot.', 'kinetichub-frontend-doctor' ),
			'inspect.stack' => __( 'Under the point, top first (hit-test order):', 'kinetichub-frontend-doctor' ),
			'inspect.copy' => __( 'Copy Element Report', 'kinetichub-frontend-doctor' ),
			'inspect.copyHint' => __( 'As Markdown, for a ticket or an AI assistant. Nothing is sent.', 'kinetichub-frontend-doctor' ),
			'inspect.field' => __( 'Element report', 'kinetichub-frontend-doctor' ),
			'inspect.inScan' => __( 'In the current scan', 'kinetichub-frontend-doctor' ),
			'inspect.pointerNote' => __( 'Where a click lands, not whether a script answers it.', 'kinetichub-frontend-doctor' ),
			'inspect.sources' => __( 'Where is this CSS set?', 'kinetichub-frontend-doctor' ),
			'inspect.sourcesFailed' => __( 'Where the CSS comes from could not be loaded on this page.', 'kinetichub-frontend-doctor' ),
			'inspect.interact' => __( 'How do components interact here?', 'kinetichub-frontend-doctor' ),
			'inspect.interactFailed' => __( 'How components interact could not be loaded on this page.', 'kinetichub-frontend-doctor' ),
			'verdict.gone' => __( 'No longer on the page.', 'kinetichub-frontend-doctor' ),
			'verdict.gone.text' => __( 'It was removed or replaced. Pick it again.', 'kinetichub-frontend-doctor' ),
			'verdict.hidden' => __( 'Not shown.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a CSS declaration such as "display: none". 2: the element it is on. */
			'verdict.hidden.text' => __( '%1$s on %2$s. Often intentional, as in a closed menu.', 'kinetichub-frontend-doctor' ),
			'verdict.empty' => __( 'No area of its own.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: its size, such as "0 × 0px". */
			'verdict.empty.text' => __( '%s: nothing of its own to see or click.', 'kinetichub-frontend-doctor' ),
			'verdict.transparent' => __( 'Invisible.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element with opacity: 0. */
			'verdict.transparent.text' => __( 'opacity: 0 on %s. It still takes clicks.', 'kinetichub-frontend-doctor' ),
			'verdict.clipped' => __( 'Fully cut off.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element that clips it. */
			'verdict.clipped.text' => __( '%s clips it away completely.', 'kinetichub-frontend-doctor' ),
			'verdict.offscreen' => __( 'Off screen.', 'kinetichub-frontend-doctor' ),
			'verdict.offscreen.text' => __( 'None of it is in the viewport. Show on page scrolls to it.', 'kinetichub-frontend-doctor' ),
			'verdict.modal' => __( 'Behind an open dialog.', 'kinetichub-frontend-doctor' ),
			'verdict.modal.text' => __( 'An open modal dialog makes the rest of the page inert.', 'kinetichub-frontend-doctor' ),
			'verdict.disabled' => __( 'Disabled.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: "disabled" or "inert". */
			'verdict.disabled.text' => __( 'The page marks it %s.', 'kinetichub-frontend-doctor' ),
			'verdict.noPointer' => __( 'Can be seen, but does not take the pointer.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: where pointer-events: none is set. 2: where clicks go instead. */
			'verdict.noPointer.text' => __( 'pointer-events: none on %1$s; clicks go to %2$s.', 'kinetichub-frontend-doctor' ),
			'verdict.blocked' => __( 'Can be seen, but the pointer cannot reach it.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: number of points. 2: number of points. 3: the element that takes the clicks. */
			'verdict.blocked.text' => __( 'At %1$s of %2$s sampled points a click lands on %3$s instead.', 'kinetichub-frontend-doctor' ),
			'verdict.covered' => __( 'Covered.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: number of sampled points. 2: the element that takes the clicks. */
			'verdict.covered.text' => __( 'None of the %1$s sampled points reach it; clicks land on %2$s.', 'kinetichub-frontend-doctor' ),
			'verdict.partly' => __( 'Partly covered.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: points that reach it. 2: points sampled. 3: what the others land on. */
			'verdict.partly.text' => __( 'Reached at %1$s of %2$s sampled points; the rest land on %3$s.', 'kinetichub-frontend-doctor' ),
			'verdict.partlyClipped' => __( 'Partly cut off.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the element that clips it. 2: a percentage. */
			'verdict.partlyClipped.text' => __( '%1$s hides %2$s of it.', 'kinetichub-frontend-doctor' ),
			'verdict.small' => __( 'Too small to sample.', 'kinetichub-frontend-doctor' ),
			'verdict.small.text' => __( 'Too little of it is on screen to sample.', 'kinetichub-frontend-doctor' ),
			'verdict.ok' => __( 'Can be seen and reached.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: number of sampled points. */
			'verdict.ok.text' => __( 'A click lands on it at all %s sampled points.', 'kinetichub-frontend-doctor' ),
			'verdict.okPlain' => __( 'Can be seen.', 'kinetichub-frontend-doctor' ),
			'verdict.okPlain.text' => __( 'On screen and not cut off.', 'kinetichub-frontend-doctor' ),
			'check.visible' => __( 'Visible', 'kinetichub-frontend-doctor' ),
			'check.notVisible' => __( 'Not visible', 'kinetichub-frontend-doctor' ),
			'check.offscreen' => __( 'Off screen', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a percentage. */
			'check.share' => __( '%s on screen', 'kinetichub-frontend-doctor' ),
			'check.clickable' => __( 'Clickable', 'kinetichub-frontend-doctor' ),
			'check.notClickable' => __( 'Not clickable', 'kinetichub-frontend-doctor' ),
			'check.partly' => __( 'Partly covered', 'kinetichub-frontend-doctor' ),
			'check.notControl' => __( 'Not a control', 'kinetichub-frontend-doctor' ),
			'check.disabled' => __( 'Disabled', 'kinetichub-frontend-doctor' ),
			'check.notChecked' => __( 'Not checked', 'kinetichub-frontend-doctor' ),
			/* translators: 1: points that reach it. 2: points sampled. */
			'check.reached' => __( 'Reached at %1$s of %2$s points', 'kinetichub-frontend-doctor' ),
			'check.nothing' => __( 'Nothing on screen to sample', 'kinetichub-frontend-doctor' ),
			'check.cutNone' => __( 'Not cut off', 'kinetichub-frontend-doctor' ),
			'check.cutPart' => __( 'Partly cut off', 'kinetichub-frontend-doctor' ),
			'check.cutFull' => __( 'Fully cut off', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element that clips it. */
			'check.by' => __( 'By %s', 'kinetichub-frontend-doctor' ),
			'check.page' => __( 'Scrolls with page', 'kinetichub-frontend-doctor' ),
			'check.scroller' => __( 'In a scroll area', 'kinetichub-frontend-doctor' ),
			'check.fixed' => __( 'Fixed to the screen', 'kinetichub-frontend-doctor' ),
			'check.sticky' => __( 'Sticky', 'kinetichub-frontend-doctor' ),
			'tech.reached' => __( 'Reached', 'kinetichub-frontend-doctor' ),
			/* translators: 1: points that reach it. 2: points sampled. */
			'tech.points' => __( '%1$s of %2$s points', 'kinetichub-frontend-doctor' ),
			'tech.size' => __( 'Size', 'kinetichub-frontend-doctor' ),
			'tech.cb' => __( 'Positioned against', 'kinetichub-frontend-doctor' ),
			'tech.viewport' => __( 'The viewport', 'kinetichub-frontend-doctor' ),
			'draw.inspected' => __( 'Inspected', 'kinetichub-frontend-doctor' ),
			'draw.takes' => __( 'Takes the clicks', 'kinetichub-frontend-doctor' ),
			'draw.cuts' => __( 'Cuts it off', 'kinetichub-frontend-doctor' ),
			'ireport.title' => __( 'Frontend Doctor element report', 'kinetichub-frontend-doctor' ),
			'inspect.nameNote' => __( 'approximate name', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the control under the hovered element. */
			'inspect.covers' => __( 'Covered here: %s. A click lands on this instead.', 'kinetichub-frontend-doctor' ),
			'inspect.changed' => __( 'The page has changed since this snapshot.', 'kinetichub-frontend-doctor' ),
			'inspect.removed' => __( 'The element has been removed from the page since this snapshot.', 'kinetichub-frontend-doctor' ),
			'inspect.kind.frame' => __( 'Frame', 'kinetichub-frontend-doctor' ),
			'inspect.kind.closed' => __( 'Component', 'kinetichub-frontend-doctor' ),
			'verdict.frame' => __( 'Inside a frame.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the frame element. */
			'verdict.frame.text' => __( '%s shows another document. What is inside it cannot be inspected from this page; the checks below describe the frame’s own box.', 'kinetichub-frontend-doctor' ),
			'verdict.closed' => __( 'Inside a component that cannot be inspected.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the custom element. */
			'verdict.closed.text' => __( '%s is a custom element with no open shadow root and no child elements. Whether it draws anything of its own, and how, cannot be established from the page; the checks below describe its own box.', 'kinetichub-frontend-doctor' ),
			'verdict.scrolledUnder' => __( 'Covered at this scroll position.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the fixed or sticky layer that takes the clicks. */
			'verdict.scrolledUnder.text' => __( 'Clicks land on %s here. It stays in place while the page scrolls, and scrolling uncovers this control, so Scan does not report it.', 'kinetichub-frontend-doctor' ),
			'verdict.behindDialog' => __( 'Behind an open dialog.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element that takes the clicks. */
			'verdict.behindDialog.text' => __( 'Clicks land on %s, part of an open dialog marked aria-modal. Scan does not report controls behind an open dialog.', 'kinetichub-frontend-doctor' ),
			'verdict.noPointerMeant' => __( 'Does not take the pointer, as marked.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: where pointer-events: none is set. 2: where clicks go instead. */
			'verdict.noPointerMeant.text' => __( 'pointer-events: none on %1$s; clicks go to %2$s. It is marked as the current page or as disabled, so Scan does not report it.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the titles of the scan findings about this element. */
			'verdict.scanSays' => __( 'Scan page reports: %s.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the element that cuts it off. 2: the ancestor it is positioned against, with the CSS that makes it so. */
			'verdict.cutterHolder' => __( '%1$s is position: fixed, but positioned against %2$s, not the viewport.', 'kinetichub-frontend-doctor' ),
			'check.quiet.scroll' => __( 'Covered here', 'kinetichub-frontend-doctor' ),
			'check.quiet.modal' => __( 'Behind a dialog', 'kinetichub-frontend-doctor' ),
			'check.quiet.intended' => __( 'No pointer, as marked', 'kinetichub-frontend-doctor' ),
			'check.notFixed' => __( 'Not fixed to the screen', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the ancestor a fixed element is positioned against, with the CSS that makes it so. */
			'check.fixedTo' => __( 'Fixed to %s, not to the viewport', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a length in px. */
			'clip.side.top' => __( '%s from the top', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a length in px. */
			'clip.side.bottom' => __( '%s from the bottom', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a length in px. */
			'clip.side.left' => __( '%s from the left', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a length in px. */
			'clip.side.right' => __( '%s from the right', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a length in px. */
			'clip.beyond.top' => __( 'all of it %s above its top edge', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a length in px. */
			'clip.beyond.bottom' => __( 'all of it %s below its bottom edge', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a length in px. */
			'clip.beyond.left' => __( 'all of it %s left of its left edge', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a length in px. */
			'clip.beyond.right' => __( 'all of it %s right of its right edge', 'kinetichub-frontend-doctor' ),
			'why.title' => __( 'Why it is on top', 'kinetichub-frontend-doctor' ),
			'why.ladder' => __( 'The boxes that decide it', 'kinetichub-frontend-doctor' ),
			'why.inferred' => __( 'Inferred from computed CSS (stacking contexts) and consistent with where the browser’s hit test lands the clicks. The hit test is the observation; this is an explanation of it, not a fix.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the box on top. 2: its stacking level. 3: the box holding this element. 4: its level. 5: the stacking context both are compared in. */
			'why.byLevel' => __( 'Inside %5$s, %1$s is at %2$s and %3$s at %4$s, so %1$s and everything in it paints above.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the box on top. 2: their stacking level. 3: the box holding this element. 5: the stacking context both are compared in. */
			'why.byOrder' => __( 'Inside %5$s, %1$s and %3$s are both at %2$s, so %1$s, later in the page, paints above.', 'kinetichub-frontend-doctor' ),
			/* translators: %1$s: the stacking context that holds the inspected element. */
			'why.trapped' => __( 'This element is inside the stacking context of %1$s, so a z-index on this element only orders it within %1$s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a stacking level: a z-index value, or "normal flow". */
			'why.level' => __( 'level %s', 'kinetichub-frontend-doctor' ),
			'why.flow' => __( 'the normal-flow level, below level 0', 'kinetichub-frontend-doctor' ),
			'why.positioned' => __( 'positioned, z-index: auto', 'kinetichub-frontend-doctor' ),
			'why.compared' => __( 'both are compared here', 'kinetichub-frontend-doctor' ),
			'why.onTop' => __( 'paints on top', 'kinetichub-frontend-doctor' ),
			'why.this' => __( 'this element', 'kinetichub-frontend-doctor' ),
			'why.hit' => __( 'the hit test lands here', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a stacking level. */
			'draw.context' => __( 'Compared for stacking · %s', 'kinetichub-frontend-doctor' ),
			'tech.clipping' => __( 'Clipping', 'kinetichub-frontend-doctor' ),
			'tech.cutterHolder' => __( 'Cutting box positioned against', 'kinetichub-frontend-doctor' ),
			'tech.scrolling' => __( 'Scrolling', 'kinetichub-frontend-doctor' ),
			'tech.overflow' => __( 'Overflow', 'kinetichub-frontend-doctor' ),
			'tech.rangeY' => __( 'Vertical scroll range', 'kinetichub-frontend-doctor' ),
			'tech.rangeX' => __( 'Horizontal scroll range', 'kinetichub-frontend-doctor' ),
			/* translators: 1: how far it can scroll. 2: where it is scrolled to. */
			'tech.range' => __( '%1$s, now at %2$s', 'kinetichub-frontend-doctor' ),
			'tech.ancestors' => __( 'Ancestors that bear on it', 'kinetichub-frontend-doctor' ),
			/* translators: %s: overflow values. */
			'anc.clips' => __( 'clips it (overflow: %s)', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the CSS that makes it the containing block. */
			'anc.holds' => __( 'positions it (%s)', 'kinetichub-frontend-doctor' ),
			'anc.scrolls' => __( 'its scroll area', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the CSS that makes it a stacking context. */
			'anc.stacks' => __( 'stacking context (%s)', 'kinetichub-frontend-doctor' ),

			// Where the CSS comes from: assets/src/attribution/strings.js.
			'attr.title' => __( 'Where the CSS comes from', 'kinetichub-frontend-doctor' ),
			'attr.reading' => __( 'Reading stylesheets…', 'kinetichub-frontend-doctor' ),
			'attr.stop' => __( 'Stop', 'kinetichub-frontend-doctor' ),
			'attr.stopped' => __( 'Stopped.', 'kinetichub-frontend-doctor' ),
			'attr.failed' => __( 'The stylesheets could not be read here.', 'kinetichub-frontend-doctor' ),
			'attr.retry' => __( 'Try again', 'kinetichub-frontend-doctor' ),
			'attr.changed' => __( 'The stylesheets changed while they were read.', 'kinetichub-frontend-doctor' ),
			'attr.nothing' => __( 'This card measured no CSS to trace.', 'kinetichub-frontend-doctor' ),
			'attr.evidence' => __( 'Evidence', 'kinetichub-frontend-doctor' ),
			'attr.notProof' => __( 'Where the CSS was found: not proof that a plugin or theme is at fault, or of a conflict.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: how many rules were read. 2: how long it took, such as "120 ms". */
			'attr.scope' => __( 'Read %1$s rules in %2$s, as this administrator sees the page, at this width and in this state.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: how many CSS properties. */
			'attr.self' => __( 'This element’s Relevant CSS (%s)', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element that takes the clicks. */
			'attr.group.blocker' => __( 'Takes the clicks: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a box the stacking explanation compares. */
			'attr.group.stack' => __( 'Why it is on top: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element whose CSS hides it. */
			'attr.group.hidden' => __( 'Not shown: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element with opacity: 0. */
			'attr.group.transparent' => __( 'Invisible: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element that clips it. */
			'attr.group.clip' => __( 'Cuts it off: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the inspected element. */
			'attr.group.self' => __( 'This element: %s', 'kinetichub-frontend-doctor' ),
			'attr.role.sets' => __( 'Sets the value the card reports.', 'kinetichub-frontend-doctor' ),
			'attr.role.explains' => __( 'Part of the stacking explanation, which is inferred: Likely at most.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: who ships the CSS, such as "plugin elementor". */
			'attr.set' => __( 'Set by %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: who ships the CSS. */
			'attr.candidate' => __( 'Strongest readable candidate: %s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the ancestor it inherits from. 2: who ships the CSS. */
			'attr.inherited' => __( 'Inherited from %1$s, set there by %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the ancestor it inherits from. 2: who ships the CSS. */
			'attr.inheritedCandidate' => __( 'Inherited from %1$s; strongest readable candidate there: %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the ancestor it inherits from. */
			'attr.inheritedDefault' => __( 'Inherited from %s', 'kinetichub-frontend-doctor' ),
			'attr.default' => __( 'No readable declaration sets it: the initial value, an inherited default, the browser’s own stylesheet, or the browser adjusting it for other properties.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the initial value. */
			'attr.registered' => __( 'The initial value %s, registered with @property', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the animation's name. */
			'attr.animation' => __( 'The animation “%s”, running or filling now', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the property being transitioned. */
			'attr.transition' => __( 'A transition of %s, running now', 'kinetichub-frontend-doctor' ),
			'attr.script' => __( 'An animation started by a script, running now', 'kinetichub-frontend-doctor' ),
			'attr.hint.hidden' => __( 'The hidden attribute, through the browser’s own stylesheet', 'kinetichub-frontend-doctor' ),
			/* translators: %s: width or height. */
			'attr.hint.size' => __( 'The %s attribute on the element (a presentational hint)', 'kinetichub-frontend-doctor' ),
			'attr.unknown' => __( 'Not established', 'kinetichub-frontend-doctor' ),
			'attr.unavailable' => __( 'Not available', 'kinetichub-frontend-doctor' ),
			'attr.conf.unknown' => __( 'Unknown', 'kinetichub-frontend-doctor' ),
			'attr.conf.unavailable' => __( 'Unavailable', 'kinetichub-frontend-doctor' ),
			'attr.conf.confirmed' => __( 'Every stylesheet was read and ranked; the browser’s value agrees.', 'kinetichub-frontend-doctor' ),
			'attr.ev.computed' => __( 'Browser value (computed)', 'kinetichub-frontend-doctor' ),
			'attr.ev.used' => __( 'Browser value (used, after layout)', 'kinetichub-frontend-doctor' ),
			'attr.ev.declared' => __( 'Declaration', 'kinetichub-frontend-doctor' ),
			'attr.ev.selector' => __( 'Selector', 'kinetichub-frontend-doctor' ),
			/* translators: %s: how many selectors the rule lists. */
			'attr.ev.list' => __( 'One of %s selectors in the rule; this one matches.', 'kinetichub-frontend-doctor' ),
			'attr.ev.applies' => __( 'Applies here', 'kinetichub-frontend-doctor' ),
			'attr.ev.source' => __( 'Source', 'kinetichub-frontend-doctor' ),
			'attr.ev.basis' => __( 'Found by', 'kinetichub-frontend-doctor' ),
			'attr.ev.assoc' => __( 'Associated file', 'kinetichub-frontend-doctor' ),
			'attr.ev.beats' => __( 'Wins over', 'kinetichub-frontend-doctor' ),
			/* translators: %s: how many more declarations lose. */
			'attr.ev.more' => __( 'and %s more', 'kinetichub-frontend-doctor' ),
			'attr.ev.inactive' => __( 'Not active now', 'kinetichub-frontend-doctor' ),
			'attr.ev.variable' => __( 'Variable', 'kinetichub-frontend-doctor' ),
			'attr.ev.limits' => __( 'Limits', 'kinetichub-frontend-doctor' ),
			'attr.ev.layer' => __( 'Cascade layer', 'kinetichub-frontend-doctor' ),
			'attr.ev.inline' => __( 'The style attribute', 'kinetichub-frontend-doctor' ),
			'attr.why.important' => __( '!important', 'kinetichub-frontend-doctor' ),
			'attr.why.inline' => __( 'style attribute', 'kinetichub-frontend-doctor' ),
			'attr.why.layer' => __( 'cascade layer order', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the winner's specificity, such as "0,2,1". 2: the loser's. */
			'attr.why.spec' => __( 'specificity %1$s > %2$s', 'kinetichub-frontend-doctor' ),
			'attr.why.order' => __( 'later in the page', 'kinetichub-frontend-doctor' ),
			'attr.basis.location' => __( 'file location', 'kinetichub-frontend-doctor' ),
			'attr.basis.id' => __( 'WordPress style id', 'kinetichub-frontend-doctor' ),
			'attr.basis.handle' => __( 'WordPress style handle', 'kinetichub-frontend-doctor' ),
			'attr.basis.folder' => __( 'folder name only', 'kinetichub-frontend-doctor' ),
			'attr.basis.none' => __( 'not identifiable', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a plugin's folder name. */
			'attr.own.plugin' => __( 'plugin %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a theme's folder name. */
			'attr.own.theme' => __( 'theme %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a theme's folder name. */
			'attr.own.parent' => __( 'parent theme %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a theme's folder name. */
			'attr.own.child' => __( 'child theme %s', 'kinetichub-frontend-doctor' ),
			'attr.own.core' => __( 'WordPress', 'kinetichub-frontend-doctor' ),
			'attr.own.blocks' => __( 'WordPress block styles', 'kinetichub-frontend-doctor' ),
			'attr.own.supports' => __( 'WordPress block supports, generated per block', 'kinetichub-frontend-doctor' ),
			'attr.own.global' => __( 'Global Styles: theme.json and Site Editor styles, merged by WordPress', 'kinetichub-frontend-doctor' ),
			'attr.own.globalBlock' => __( 'Global Styles: theme.json, Site Editor styles and Additional CSS, merged by WordPress', 'kinetichub-frontend-doctor' ),
			'attr.own.custom' => __( 'Additional CSS (Customizer)', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a page builder, such as "Elementor". */
			'attr.own.generated' => __( 'CSS generated by %s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a page builder. 2: a post id. */
			'attr.own.generatedPost' => __( 'CSS generated by %1$s for post %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a folder under uploads. */
			'attr.own.uploads' => __( 'a file in uploads/%s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: an optimizer, such as "Autoptimize". */
			'attr.own.bundle' => __( 'an optimized file (%s)', 'kinetichub-frontend-doctor' ),
			'attr.own.cache' => __( 'an optimized or cached file', 'kinetichub-frontend-doctor' ),
			'attr.own.bundleNote' => __( 'It combines CSS from several sources, so the original plugin or theme cannot be told from it.', 'kinetichub-frontend-doctor' ),
			'attr.own.bundleHint' => __( 'Autoptimize can show this page unoptimized: add ?ao_noptimize=1 to the address, then inspect again.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: another site's host name. */
			'attr.own.external' => __( 'a stylesheet from %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a font service, such as "Google Fonts". */
			'attr.own.font' => __( '%s (font service)', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a WordPress style handle. */
			'attr.own.handle' => __( 'inline CSS added to the handle “%s”', 'kinetichub-frontend-doctor' ),
			'attr.own.handleCore' => __( 'WordPress core registers this handle.', 'kinetichub-frontend-doctor' ),
			'attr.own.handleNone' => __( 'No stylesheet file uses this handle on this page.', 'kinetichub-frontend-doctor' ),
			'attr.own.handleNote' => __( 'WordPress does not record which plugin or theme added inline CSS to a handle.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a style element's id. */
			'attr.own.style' => __( 'a <style> element with the id “%s”', 'kinetichub-frontend-doctor' ),
			'attr.own.styleNone' => __( 'a <style> element without an id', 'kinetichub-frontend-doctor' ),
			'attr.own.constructed' => __( 'a stylesheet created by a script', 'kinetichub-frontend-doctor' ),
			'attr.own.inline' => __( 'the element’s style attribute, from the markup or a script', 'kinetichub-frontend-doctor' ),
			'attr.own.site' => __( 'a file on this site', 'kinetichub-frontend-doctor' ),
			/* translators: %s: how many stylesheets. */
			'attr.lim.unreadable' => __( 'Stylesheets the page cannot read (another site, no CORS): %s. One of them could override this, even with the same value.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: how many of them. 2: the font services. */
			'attr.lim.font' => __( '%1$s of them from %2$s, a font service: usually font definitions only, but the page cannot check, so they still limit the confidence.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: how many declarations. */
			'attr.lim.cond' => __( 'Declarations under @container or @scope, not evaluated: %s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the declared value. */
			'attr.lim.used' => __( 'Declared %s. The browser reports the used value after layout; the difference alone does not say which layout constraint changed it.', 'kinetichub-frontend-doctor' ),
			'attr.lim.mismatch' => __( 'The browser’s value differs: something not visible here sets it, such as unreadable CSS, a script or a CSS feature not evaluated.', 'kinetichub-frontend-doctor' ),
			'attr.lim.uncomparable' => __( 'The declared value cannot be compared with the browser’s (relative units, calc(), keywords).', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a state selector, such as ":hover". */
			'attr.lim.state' => __( 'The selector depends on the state %s, as it is at this moment.', 'kinetichub-frontend-doctor' ),
			'attr.lim.writing' => __( 'Vertical writing modes are not modelled.', 'kinetichub-frontend-doctor' ),
			'attr.lim.shadow' => __( 'Inside a component (shadow root): its styles are not traced.', 'kinetichub-frontend-doctor' ),
			'attr.lim.frame' => __( 'In another document (a frame).', 'kinetichub-frontend-doctor' ),

			// How components interact: assets/src/interaction/strings.js.
			'ix.title' => __( 'How components interact', 'kinetichub-frontend-doctor' ),
			'ix.h.suspected-conflict' => __( 'Possible conflict between components', 'kinetichub-frontend-doctor' ),
			'ix.h.interaction' => __( 'Component interaction, not a conflict', 'kinetichub-frontend-doctor' ),
			'ix.h.single-component' => __( 'One component’s CSS decides this', 'kinetichub-frontend-doctor' ),
			'ix.h.site-design' => __( 'Your site’s own CSS decides this', 'kinetichub-frontend-doctor' ),
			'ix.h.not-established' => __( 'Which components take part cannot be established', 'kinetichub-frontend-doctor' ),
			'ix.h.transient' => __( 'Measured during an animation', 'kinetichub-frontend-doctor' ),
			'ix.h.intended-layer' => __( 'This layer appears intended', 'kinetichub-frontend-doctor' ),
			'ix.h.no-conflict-evidence' => __( 'Hidden by one declaration, with nothing competing', 'kinetichub-frontend-doctor' ),
			'ix.h.no-mechanism' => __( 'No component interaction to explain here', 'kinetichub-frontend-doctor' ),
			'ix.lead.suspected-conflict' => __( 'One component declares how this box should behave, and CSS from another component keeps that from taking effect.', 'kinetichub-frontend-doctor' ),
			'ix.lead.interaction' => __( 'CSS from more than one component decides what you see here. That is how CSS is meant to combine; it does not mean anything is wrong.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a component, such as "plugin elementor". */
			'ix.lead.single-component' => __( 'Every declaration involved comes from %s.', 'kinetichub-frontend-doctor' ),
			'ix.lead.site-design' => __( 'The deciding declaration is your site’s own CSS, so this is a design choice made on this site.', 'kinetichub-frontend-doctor' ),
			'ix.lead.not-established' => __( 'At least one declaration involved cannot be tied to a component, so no component is named as taking part.', 'kinetichub-frontend-doctor' ),
			'ix.lead.transient' => __( 'An animation is running on this element or around it, so what is measured now may not last. Check again when it has finished.', 'kinetichub-frontend-doctor' ),
			'ix.lead.intended-layer' => __( 'The layer on top is an open dialog, which covers the page on purpose.', 'kinetichub-frontend-doctor' ),
			'ix.lead.no-conflict-evidence' => __( 'One declaration hides it, and no other component’s declaration competes with it.', 'kinetichub-frontend-doctor' ),
			'ix.lead.no-mechanism' => __( 'Checked here: stacking order, fixed and sticky positioning, a rule that hides it at this width, clipping, and a scroll lock or overflow that Scan reports on this element.', 'kinetichub-frontend-doctor' ),
			'ix.lead.omitted' => __( 'The stacking model does not cover this arrangement (3D, the top layer or boxes in normal flow), so nothing is inferred.', 'kinetichub-frontend-doctor' ),
			'ix.k.measured' => __( 'Measured', 'kinetichub-frontend-doctor' ),
			'ix.k.inferred' => __( 'Inferred from the CSS', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the box that declares the z-index. 2: its z-index. 3: the stacking context that holds it. 4: that context’s level. 5: the box on top. 6: its level. */
			'ix.m.trap' => __( '%1$s declares z-index %2$s, but it is inside %3$s, a stacking context at level %4$s, so it cannot rise above %5$s (level %6$s).', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the box on top. 2: its stacking level. 3: the box under it. 4: its level. */
			'ix.m.level' => __( '%1$s (level %2$s) paints above %3$s (level %4$s).', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the box on top. 2: the box under it. */
			'ix.m.order' => __( '%1$s and %2$s are on the same level; %1$s comes later in the page, so it paints on top.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the box on top. */
			'ix.m.holds.later' => __( 'Without its z-index, %s would still paint on top, because it comes later in the page. The z-index is not what decides this.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the box on top. */
			'ix.m.holds.flow' => __( 'Without its z-index, %s would still paint on top, because a positioned box paints above boxes in normal flow. The z-index is not what decides this.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the box on top. */
			'ix.m.holds.negative' => __( 'Without its z-index, %s would still paint on top, above a negative level. The z-index is not what decides this.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the fixed element. 2: CSS properties, such as transform. 3: the box that holds it. */
			'ix.m.fixed' => __( '%1$s is position: fixed, but %2$s on %3$s makes that box its containing block, so it is fixed to %3$s, not to the screen.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the sticky element. 2: the box it sticks in. */
			'ix.m.sticky' => __( '%1$s is position: sticky, but %2$s is a scroll container that does not scroll, so it has nowhere to stick.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the scroll container. 2: a component. 3: a declaration, such as html { overflow-x: hidden }. */
			'ix.m.enabler' => __( '%1$s is a scroll container only because %2$s also sets %3$s.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the rule that hides it. 2: the rule that shows it. */
			'ix.m.hide' => __( 'A rule that hides this at this width (%1$s) loses to %2$s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a declaration, such as nav { display: none }. */
			'ix.m.hidden' => __( '%s hides it.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the element. 2: the box that clips it. */
			'ix.m.clip' => __( '%1$s is cut off by the overflow of %2$s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the declarations that stop the page scrolling. */
			'ix.m.lock' => __( 'The page cannot scroll: %s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the element. */
			'ix.m.overflow' => __( 'Scan reports %s wider than the screen; these are the declarations it measured.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a declaration. 2: the element. 3: the other component. */
			'ix.m.redundant' => __( '%1$s on %2$s is also set, with the same value, by %3$s. On this page as measured, removing either one alone would likely change nothing; that was not tested.', 'kinetichub-frontend-doctor' ),
			'ix.r.intent' => __( 'declares the intended behaviour', 'kinetichub-frontend-doctor' ),
			'ix.r.constraint' => __( 'works against it', 'kinetichub-frontend-doctor' ),
			'ix.r.enabler' => __( 'makes that possible', 'kinetichub-frontend-doctor' ),
			'ix.r.winner' => __( 'paints on top', 'kinetichub-frontend-doctor' ),
			'ix.r.wins' => __( 'wins at this width', 'kinetichub-frontend-doctor' ),
			'ix.r.loser' => __( 'loses', 'kinetichub-frontend-doctor' ),
			'ix.r.below' => __( 'paints below', 'kinetichub-frontend-doctor' ),
			'ix.r.trap' => __( 'holds it in a lower stacking context', 'kinetichub-frontend-doctor' ),
			'ix.r.raise' => __( 'asks for a higher level', 'kinetichub-frontend-doctor' ),
			'ix.r.holder' => __( 'becomes what it is fixed to', 'kinetichub-frontend-doctor' ),
			'ix.r.port' => __( 'leaves it nowhere to stick', 'kinetichub-frontend-doctor' ),
			'ix.r.hides' => __( 'hides it', 'kinetichub-frontend-doctor' ),
			'ix.r.cuts' => __( 'cuts it off', 'kinetichub-frontend-doctor' ),
			'ix.r.locks' => __( 'stops the page scrolling', 'kinetichub-frontend-doctor' ),
			'ix.r.measured' => __( 'sets what Scan measured', 'kinetichub-frontend-doctor' ),
			'ix.components' => __( 'Components taking part', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a confidence word, such as "Confirmed". */
			'ix.src' => __( 'Source: %s', 'kinetichub-frontend-doctor' ),
			'ix.ev.role' => __( 'Role', 'kinetichub-frontend-doctor' ),
			'ix.ev.confidence' => __( 'Confidence', 'kinetichub-frontend-doctor' ),
			'ix.core' => __( 'WordPress core, not a plugin or a theme', 'kinetichub-frontend-doctor' ),
			'ix.site' => __( 'your site’s own CSS', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a declaration. 2: where it comes from, such as an optimized file. */
			'ix.miss.merged' => __( '%1$s comes from %2$s: the original plugin or theme cannot be told.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a declaration. 2: where it comes from, such as inline CSS added to a handle. */
			'ix.miss.ambiguous' => __( '%1$s is %2$s. WordPress does not record which plugin or theme added it.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a declaration. 2: where it comes from. */
			'ix.miss.unknown' => __( '%1$s comes from %2$s, which cannot be tied to a component.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: an element and a CSS property. */
			'ix.miss.default' => __( '%1$s is a CSS default: nothing on the page declares it.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a declaration. 2: a confidence level, such as Unknown. */
			'ix.miss.unread' => __( '%1$s cannot be traced with confidence (%2$s).', 'kinetichub-frontend-doctor' ),
			'ix.c.nothing' => __( 'Frontend Doctor changed nothing on this page and tested nothing. Removing a declaration may fix this, or break something else.', 'kinetichub-frontend-doctor' ),
			'ix.c.fault' => __( 'Taking part is not being at fault. Which side should change is a design decision.', 'kinetichub-frontend-doctor' ),
			'ix.c.partial' => __( 'These declarations make the mechanism; they may not be all that is involved.', 'kinetichub-frontend-doctor' ),
			'ix.c.intent' => __( 'Whether this is intended cannot be told from the page.', 'kinetichub-frontend-doctor' ),
			'ix.c.state' => __( 'Measured at this moment, as this administrator sees the page: hover, open menus and animations can change it.', 'kinetichub-frontend-doctor' ),

			// Compare (Screen widths and Verify a fix): assets/src/compare/strings.js.
			'cmp.title' => __( 'Compare', 'kinetichub-frontend-doctor' ),
			'cmp.end' => __( 'End comparison', 'kinetichub-frontend-doctor' ),
			'cmp.lead' => __( 'Compare this scan with one at another width, in this tab. Nothing is loaded again or stored: the reference stays in memory until you clear it, close Frontend Doctor or leave the page.', 'kinetichub-frontend-doctor' ),
			'cmp.scripts' => __( 'Resizing can make the site’s own scripts rebuild menus, sliders and other parts of the page. Frontend Doctor only compares; it changes nothing.', 'kinetichub-frontend-doctor' ),
			'cmp.limit' => __( 'A narrower window is a narrower CSS width, not a phone: touch, the user agent and the pixel ratio stay as they are unless device mode changes them.', 'kinetichub-frontend-doctor' ),
			'cmp.here' => __( 'This scan', 'kinetichub-frontend-doctor' ),
			'cmp.reference' => __( 'Reference', 'kinetichub-frontend-doctor' ),
			/* translators: 1: width. 2: height, both numbers of CSS pixels. */
			'cmp.size' => __( '%1$s × %2$s CSS px', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a number such as 2. */
			'cmp.ratio' => __( 'pixel ratio %s', 'kinetichub-frontend-doctor' ),
			'cmp.coarse' => __( 'coarse pointer (touch)', 'kinetichub-frontend-doctor' ),
			'cmp.fine' => __( 'fine pointer', 'kinetichub-frontend-doctor' ),
			'cmp.hover' => __( 'hover', 'kinetichub-frontend-doctor' ),
			'cmp.noHover' => __( 'no hover', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a distance such as 100px. 2: html or body. */
			'cmp.hidden' => __( 'Content reaches %1$s past the edge, and the page hides sideways overflow (set on %2$s). Viewport Doctor reports it only when text or a control is cut.', 'kinetichub-frontend-doctor' ),
			'cmp.capture' => __( 'Use this scan as the reference', 'kinetichub-frontend-doctor' ),
			'cmp.replace' => __( 'Replace the reference with this scan', 'kinetichub-frontend-doctor' ),
			'cmp.clear' => __( 'Clear the reference', 'kinetichub-frontend-doctor' ),
			'cmp.copy' => __( 'Copy Comparison Report', 'kinetichub-frontend-doctor' ),
			'cmp.field' => __( 'Comparison report', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a size such as 1280 × 900 CSS px. */
			'cmp.captured' => __( 'Reference captured at %s.', 'kinetichub-frontend-doctor' ),
			'cmp.cleared' => __( 'Reference cleared.', 'kinetichub-frontend-doctor' ),
			'cmp.copied' => __( 'Comparison report copied to the clipboard. Read it before you share it.', 'kinetichub-frontend-doctor' ),
			'cmp.step1' => __( 'Use this scan as the reference, then change the width: resize the window, turn on device mode in the browser’s developer tools, or rotate a phone or tablet. Then Rescan.', 'kinetichub-frontend-doctor' ),
			'cmp.step2' => __( 'Reference kept. Now change the width and Rescan. At the same width, a rescan compares two states of the page.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the window width now. 2: the reference width. */
			'cmp.resized' => __( 'The window is now %1$s wide; the reference is %2$s. Rescan to compare.', 'kinetichub-frontend-doctor' ),
			'cmp.checking' => __( 'Scanning. The comparison follows when the scan finishes.', 'kinetichub-frontend-doctor' ),
			'cmp.notReady' => __( 'Only a complete scan can be the reference.', 'kinetichub-frontend-doctor' ),
			'cmp.staleScan' => __( 'The window changed since this scan. Rescan first, then use it as the reference.', 'kinetichub-frontend-doctor' ),
			'cmp.failed' => __( 'This scan could not run, so there is nothing to compare.', 'kinetichub-frontend-doctor' ),
			'cmp.address' => __( 'The page address changed since the reference was captured, so the two scans are not comparable.', 'kinetichub-frontend-doctor' ),
			'cmp.empty' => __( 'Neither scan has a finding.', 'kinetichub-frontend-doctor' ),
			'cmp.s.both' => __( 'Detected at both widths', 'kinetichub-frontend-doctor' ),
			'cmp.s.only-current' => __( 'Only detected at the current width', 'kinetichub-frontend-doctor' ),
			'cmp.s.not-detected' => __( 'Not detected at the current width', 'kinetichub-frontend-doctor' ),
			'cmp.s.not-rendered' => __( 'Element not rendered', 'kinetichub-frontend-doctor' ),
			'cmp.s.unmatched' => __( 'Cannot be matched', 'kinetichub-frontend-doctor' ),
			'cmp.s.incomparable' => __( 'Not comparable', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a check, such as Click Doctor. */
			'cmp.r.nd.page' => __( '%s finished in this scan without this finding. Not detected is not fixed.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a check, such as Click Doctor. */
			'cmp.r.nd.box' => __( 'The element is rendered in this scan and %s finished without this finding. Not detected is not fixed.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a check, such as Click Doctor. */
			'cmp.r.nd.view' => __( 'The element is on screen in this scan and %s finished without this finding. Not detected is not fixed.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a check, such as Click Doctor. */
			'cmp.r.only.page' => __( 'In the reference, %s finished without this finding.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a check, such as Click Doctor. */
			'cmp.r.only.box' => __( 'In the reference, the element was rendered and %s finished without this finding.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a check, such as Click Doctor. */
			'cmp.r.only.view' => __( 'In the reference, the element was on screen and %s finished without this finding.', 'kinetichub-frontend-doctor' ),
			'cmp.r.box.cur' => __( 'No layout box in this scan (display: none here or on a parent), so nothing was measured on it. Not rendered is not fixed.', 'kinetichub-frontend-doctor' ),
			'cmp.r.box.ref' => __( 'No layout box in the reference, so nothing was measured on it there.', 'kinetichub-frontend-doctor' ),
			'cmp.r.hidden.cur' => __( 'Hidden in this scan (visibility), so nothing was measured on it. Hidden is not fixed.', 'kinetichub-frontend-doctor' ),
			'cmp.r.hidden.ref' => __( 'Hidden in the reference (visibility), so nothing was measured on it there.', 'kinetichub-frontend-doctor' ),
			'cmp.r.duplicate' => __( 'Several findings share this identity, so they are not paired by guesswork.', 'kinetichub-frontend-doctor' ),
			'cmp.r.ambiguous' => __( 'Its selector matches more than one element, so it cannot be identified in the other scan.', 'kinetichub-frontend-doctor' ),
			'cmp.r.gone' => __( 'No element with this identity is in this scan: it was removed, or rebuilt by a script.', 'kinetichub-frontend-doctor' ),
			'cmp.r.new' => __( 'This element cannot be tied to one the reference measured.', 'kinetichub-frontend-doctor' ),
			'cmp.r.position' => __( 'A different element may occupy this position in the other scan.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a check, such as Click Doctor. */
			'cmp.r.incomplete' => __( '%s did not finish in the other scan, so its silence there means nothing.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a check, such as Click Doctor. */
			'cmp.r.view' => __( '%s checks only what is on screen, and the element was off screen in the other scan.', 'kinetichub-frontend-doctor' ),
			'cmp.r.landing' => __( 'A jump-link landing is checked where the page landed, and neither a width change nor a reload reliably lands again. Open the link again to check it.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: the title of another finding. */
			'cmp.r.arbitrated' => __( 'The other scan found this too, and reported it as part of another finding there: %s.', 'kinetichub-frontend-doctor' ),
			'cmp.r.rule' => __( 'This check is not compared when only one scan has it.', 'kinetichub-frontend-doctor' ),
			'cmp.r.input' => __( 'The pointer, hover or pixel ratio changed between the scans, and that can change any layout: its absence in one scan proves nothing.', 'kinetichub-frontend-doctor' ),
			'cmp.r.height' => __( 'The window height changed between the scans, so this check saw a different area: its absence in one scan proves nothing.', 'kinetichub-frontend-doctor' ),
			'cmp.r.scroll' => __( 'The page was scrolled differently in the two scans, so this check saw a different area. Scroll back and Rescan.', 'kinetichub-frontend-doctor' ),
			'cmp.m.element' => __( 'Same element', 'kinetichub-frontend-doctor' ),
			'cmp.m.selector' => __( 'Matched by id or class', 'kinetichub-frontend-doctor' ),
			'cmp.m.key' => __( 'Matched by position and attributes: a weaker match', 'kinetichub-frontend-doctor' ),
			'cmp.m.position' => __( 'Matched by position only: a weaker match', 'kinetichub-frontend-doctor' ),
			/* translators: 1: severity at the reference. 2: severity now. */
			'cmp.c.severity' => __( 'Severity: %1$s → %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: page condition at the reference. 2: page condition now. */
			'cmp.c.confidence' => __( 'Page condition: %1$s → %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: an element at the reference. 2: an element now. */
			'cmp.c.partner' => __( 'Element involved: %1$s → %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a distance at the reference. 2: a distance now. */
			'cmp.c.excess' => __( 'Past the edge: %1$s → %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a covered share in the reference, such as 100%. 2: the same now. */
			'cmp.c.floating' => __( 'Covered share: %1$s → %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a distance in the reference, such as 120px. 2: the same now. */
			'cmp.c.viewport' => __( 'Content out of reach: %1$s → %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a distance in the reference, such as 40px. 2: the same now. */
			'cmp.c.anchor' => __( 'Target hidden: %1$s → %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a list of elements. */
			'cmp.c.same' => __( 'In both scans: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a list of elements. */
			'cmp.c.gone' => __( 'Only in the reference: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a list of elements. */
			'cmp.c.added' => __( 'Only in this scan: %s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a number of elements. */
			'cmp.c.unnamed' => __( '%s kept without names', 'kinetichub-frontend-doctor' ),
			'cmp.none' => __( 'no finding', 'kinetichub-frontend-doctor' ),
			/* translators: 1: Reference or This scan. 2: what it found. */
			'cmp.at' => __( '%1$s: %2$s', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a width such as 1280px. */
			'cmp.n.same' => __( 'Both scans are %s wide: any difference comes from the page’s state, not its width.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: class names, each marked + or -. */
			'cmp.n.classes' => __( 'Classes changed on html or body, often a sign of an open menu or another page state: %s.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a number at the reference. 2: a number now. */
			'cmp.n.dialogs' => __( 'Open dialogs: %1$s at the reference, %2$s now.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a percentage. */
			'cmp.n.rebuilt' => __( '%s of this page’s elements were not there when the reference was captured: a script may have rebuilt parts of it.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a list of checks. */
			'cmp.n.ref' => __( 'Did not finish at the reference: %s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a list of checks. */
			'cmp.n.cur' => __( 'Did not finish in this scan: %s.', 'kinetichub-frontend-doctor' ),
			'cmp.report' => __( 'Responsive comparison report', 'kinetichub-frontend-doctor' ),
			'cmp.report.read' => __( 'How to read this comparison', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a list of statuses. */
			'cmp.report.statuses' => __( 'Each finding of either scan has one status: %s. None of them means fixed.', 'kinetichub-frontend-doctor' ),
			'cmp.report.match' => __( 'Findings are matched by the same element, then by a unique id or class, then by position in the page structure, a weaker match that is labelled so. A page-level finding is matched by its check, and the elements behind it are compared as evidence.', 'kinetichub-frontend-doctor' ),
			'cmp.report.state' => __( 'Page state', 'kinetichub-frontend-doctor' ),
			'cmp.report.noState' => __( 'No difference in the address, the page classes or open dialogs was measured.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a number of findings. */
			'cmp.report.rows' => __( 'Comparison (%s)', 'kinetichub-frontend-doctor' ),
			'cmp.purpose' => __( 'What to compare', 'kinetichub-frontend-doctor' ),
			'cmp.p.widths' => __( 'Screen widths', 'kinetichub-frontend-doctor' ),
			'cmp.p.verify' => __( 'Verify a fix', 'kinetichub-frontend-doctor' ),
			'cmp.verifyFailed' => __( 'Verify a fix could not load. Screen widths still works.', 'kinetichub-frontend-doctor' ),
			'vfy.lead' => __( 'Save this scan as Before, make your change in WordPress (settings, Additional CSS), then Rescan, or reload this page. Frontend Doctor only compares: it changes nothing.', 'kinetichub-frontend-doctor' ),
			'vfy.scripts' => __( 'A reload starts the page’s scripts over: sliders, popups and cookie bars begin again. Open or close them as they were for Before.', 'kinetichub-frontend-doctor' ),
			'vfy.limit' => __( 'This shows what was measured on this page, at this width, in this state. It does not show that your change caused a difference, or that other pages, widths or devices are fine.', 'kinetichub-frontend-doctor' ),
			'vfy.here' => __( 'After', 'kinetichub-frontend-doctor' ),
			'vfy.reference' => __( 'Before', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a time of day, such as 14:05. */
			'vfy.time' => __( 'saved at %s', 'kinetichub-frontend-doctor' ),
			'vfy.capture' => __( 'Save this scan as Before', 'kinetichub-frontend-doctor' ),
			'vfy.replace' => __( 'Save this scan as Before instead', 'kinetichub-frontend-doctor' ),
			'vfy.clear' => __( 'Clear Before', 'kinetichub-frontend-doctor' ),
			'vfy.copy' => __( 'Copy Verification Report', 'kinetichub-frontend-doctor' ),
			'vfy.field' => __( 'Verification report', 'kinetichub-frontend-doctor' ),
			'vfy.keep' => __( 'Keep Before if this page reloads', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a time of day, such as 14:05. */
			'vfy.captured' => __( 'Before saved at %s.', 'kinetichub-frontend-doctor' ),
			'vfy.cleared' => __( 'Before cleared, here and in this tab’s storage.', 'kinetichub-frontend-doctor' ),
			'vfy.copied' => __( 'Verification report copied to the clipboard. Read it before you share it.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a time of day, such as 15:05. */
			'vfy.saved.saved' => __( 'Kept in this tab until %s, for a reload: findings and measurements, with element names only as hashes, no page text or address. Scripts of this site can read it. Clear Before removes it.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a time of day, such as 15:05. */
			'vfy.saved.reduced' => __( 'Kept in this tab until %s, without its index of page elements (a very large page, or Keep was ticked after a Rescan): after a reload, fewer findings can be matched.', 'kinetichub-frontend-doctor' ),
			'vfy.saved.saving' => __( 'Keeping Before in this tab…', 'kinetichub-frontend-doctor' ),
			'vfy.saved.memory' => __( 'In memory only: a reload or leaving the page loses it.', 'kinetichub-frontend-doctor' ),
			'vfy.saved.large' => __( 'Too large to keep through a reload, so Before stays in memory only.', 'kinetichub-frontend-doctor' ),
			'vfy.saved.quota' => __( 'This site’s storage in this tab is full, so Before stays in memory only.', 'kinetichub-frontend-doctor' ),
			'vfy.saved.unavailable' => __( 'This browser refuses storage for this site, so Before stays in memory only.', 'kinetichub-frontend-doctor' ),
			'vfy.saved.account' => __( 'This sign-in session cannot be recognised, so Before is not kept through a reload: it stays in memory only.', 'kinetichub-frontend-doctor' ),
			'vfy.lost.expired' => __( 'The kept Before was more than 60 minutes old and was removed.', 'kinetichub-frontend-doctor' ),
			'vfy.lost.version' => __( 'The kept Before was made by another version of Frontend Doctor and was removed.', 'kinetichub-frontend-doctor' ),
			'vfy.lost.malformed' => __( 'The kept Before could not be read and was removed.', 'kinetichub-frontend-doctor' ),
			'vfy.lost.account' => __( 'The kept Before was saved in another sign-in session and was removed without being shown.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a time of day, such as 14:05. */
			'vfy.lost.other' => __( 'A Before kept in this tab (saved at %s) belongs to another page of this site. It stays for that page; keeping a new Before here replaces it.', 'kinetichub-frontend-doctor' ),
			'vfy.step1' => __( 'Save this scan as Before. Then make your change, and Rescan or reload this page.', 'kinetichub-frontend-doctor' ),
			'vfy.step2' => __( 'Before saved. Make your change, then Rescan here, or reload the page and open Frontend Doctor again.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the window width now. 2: the width of Before. */
			'vfy.resized' => __( 'The window is now %1$s wide; Before is %2$s. Return to %2$s and Rescan: a verification compares the same width.', 'kinetichub-frontend-doctor' ),
			'vfy.width' => __( 'This scan is at another window width than Before, so nothing is verified. Return to the same width and Rescan, or compare Screen widths.', 'kinetichub-frontend-doctor' ),
			'vfy.comparing' => __( 'Comparing with Before…', 'kinetichub-frontend-doctor' ),
			'vfy.s.still' => __( 'Still detected', 'kinetichub-frontend-doctor' ),
			'vfy.s.changed' => __( 'Changed measurement', 'kinetichub-frontend-doctor' ),
			'vfy.s.contributor' => __( 'Changed contributor', 'kinetichub-frontend-doctor' ),
			'vfy.s.gone' => __( 'No longer detected', 'kinetichub-frontend-doctor' ),
			'vfy.s.new' => __( 'Newly detected', 'kinetichub-frontend-doctor' ),
			'vfy.r.still' => __( 'Detected in both scans, with the same measurements and elements.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: what changed, such as Covered share: 100% → 79%. */
			'vfy.r.measured' => __( 'Still detected, and what it measures changed: %s.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: what changed, such as Severity: Warning → Notice. */
			'vfy.r.assessed' => __( 'Still detected, rated differently: %s. The values this comparison reads did not change.', 'kinetichub-frontend-doctor' ),
			'vfy.r.contributor' => __( 'Still detected. Only the elements involved changed; what it measures did not.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a time of day, such as 14:05. */
			'vfy.n.reloaded' => __( 'Before was saved at %s and restored from this tab’s storage: findings are matched by a unique id or class found again on the page, then by position and attributes, never as the same element.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a height of Before, such as 844px. 2: the height now. */
			'vfy.n.height' => __( 'The window height changed: %1$s → %2$s. Checks of what is on screen saw a different area.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a distance of Before, such as 0px. 2: the distance now. */
			'vfy.n.scroll' => __( 'The page was scrolled differently: %1$s → %2$s from the top. Checks of what is on screen saw a different area.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: the pointer, hover and pixel ratio of Before. 2: the same now. */
			'vfy.n.input' => __( 'The input changed: %1$s → %2$s.', 'kinetichub-frontend-doctor' ),
			/* translators: 1: a width of Before, such as 1265px. 2: the width now. */
			'vfy.n.scrollbar' => __( 'The window is the same width, but the layout is %1$s → %2$s wide: a scrollbar appeared or went.', 'kinetichub-frontend-doctor' ),
			/* translators: %s: a number. */
			'vfy.n.removed' => __( 'Classes removed from html or body since Before: %s.', 'kinetichub-frontend-doctor' ),
			'vfy.report' => __( 'Fix verification report', 'kinetichub-frontend-doctor' ),
			'vfy.report.match' => __( 'Before is the reference and After is this scan. In the same page, findings are matched by the same element; after a reload, by a unique id or class, then by position and attributes in the page structure, a weaker match that is labelled so. A page-level finding is matched by its check.', 'kinetichub-frontend-doctor' ),
		);
	}
}
