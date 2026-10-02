/**
 * Every sentence the runtime shows, in English, and the one way to look them up.
 *
 * The runtime carries its own English so that an administrator on an English
 * site downloads nothing extra on every page view: PHP sends translations in the
 * boot payload only when a translation for this plugin is actually loaded, and
 * only for the keys listed here. tests/run.js checks that PHP and this table
 * agree, key for key and word for word, so the translation template is always a
 * true copy of what English users see.
 *
 * Placeholders follow PHP's sprintf: `%s`, or `%1$s` when a sentence has more
 * than one, so a translator can reorder them.
 */

import { assert } from '../core/assert.js';

export const STRINGS = {
	// --------------------------------------------------------------- panel
	'panel.title': 'KineticHub Frontend Doctor',
	'panel.close': 'Close Frontend Doctor',
	'panel.rescan': 'Rescan',
	'panel.checks': 'Checks',
	'panel.findings': 'Findings',
	'panel.adminNote': 'You are viewing this page as a logged-in administrator. The rendering can differ from what a visitor sees.',

	// ------------------------------------------------------ status (announced)
	'status.waiting': 'Preparing the scan…',
	'status.checking': 'Checking the page…',
	'status.issues': 'Scan complete. Findings: %s.',
	'status.noIssues': 'Scan complete. No issues detected in this scan.',
	'status.incomplete': 'Scan complete, but some checks could not run.',
	'status.issuesIncomplete': 'Findings: %s. Some checks could not run.',
	'status.failed': 'The scan could not run on this page.',

	// ------------------------------------------------------------- doctors
	'doctor.viewport': 'Viewport Doctor',
	'doctor.sticky': 'Sticky Doctor',
	'doctor.click': 'Click Doctor',
	'doctor.floating': 'Floating UI Inspector',
	'doctor.anchor': 'Anchor Doctor',

	'state.waiting': 'Waiting',
	'state.checking': 'Checking',
	'state.issues': 'Issues',
	'state.noIssues': 'No issues detected',
	'state.incomplete': 'Incomplete',
	'state.failed': 'Scan failed',
	'state.unavailable': 'Not available',

	// -------------------------------------------------------------- results
	'empty.noIssuesTitle': 'No issues detected in this scan.',
	'empty.noIssuesText': 'Frontend Doctor did not find a reportable issue for the current page and viewport.',
	'empty.ranChecks': 'Checks that ran: %s.',
	'empty.notRun': 'Not available in this version: %s.',
	'empty.incomplete': 'Some checks could not run on this page, so this scan cannot say whether the page has issues.',
	'empty.failed': 'The scan could not run on this page. Nothing was checked.',
	'empty.noChecks': 'No checks are available.',

	'stale.viewport': 'Viewport changed — Rescan recommended.',
	'stale.viewportDetail': 'These results were measured at %1$s wide. The viewport is now %2$s wide.',

	// ----------------------------------------------------------------- card
	'severity.critical': 'Critical',
	'severity.warning': 'Warning',
	'severity.notice': 'Notice',
	'confidence.confirmed': 'Confirmed',
	'confidence.likely': 'Likely',
	'confidence.context': 'Context',
	'card.pageCondition': 'Page condition: %s',
	'card.likelyContributor': 'Likely contributor',
	'card.noContributor': 'No specific element identified',
	'card.show': 'Show Elements',
	'card.showNamed': 'Show Elements for %s',
	'card.copy': 'Copy Details',
	'card.details': 'Technical details',

	'show.shown': 'Showing %1$s. It extends %2$s past the %3$s edge of the viewport.',
	'show.hidden': 'Highlight removed.',
	'show.staleTarget': 'Element changed since this scan. Rescan recommended.',
	'show.notRendered': 'This element is no longer displayed. Rescan recommended.',
	'show.staleViewport': 'The viewport changed since this scan. Rescan to show current measurements.',
	'show.pageChanged': 'Page changed since this scan. Rescan recommended.',

	'copy.done': 'Details copied to the clipboard.',
	'copy.manual': 'Copying is not available here. The details are shown below: select them and copy.',
	'copy.field': 'Finding details',

	'viz.edge': 'Viewport edge',

	// ---------------------------------------------------------------- rules
	'viewport.scroll.title': 'Horizontal overflow detected',
	'viewport.scroll.explanation': 'Something on this page is wider than the screen, so the page can be scrolled sideways by %s.',
	'viewport.clipped.title': 'Content cut off at the edge of the screen',
	'viewport.clipped.explanation': 'Part of this page extends past the edge of the screen and is cut off, so visitors cannot see or reach it.',
	'viewport.clipped.explanationNotice': 'Some content extends past the edge of the screen and is cut off. This may be intentional.',
	'viewport.attribution.element': 'Frontend Doctor found a likely element involved.',
	'viewport.attribution.partial': 'Frontend Doctor found a likely element involved, but something else may also be adding width.',
	'viewport.attribution.none': 'Frontend Doctor could not identify the element involved.',

	'sticky.noInset.title': 'Sticky element has no sticky offset',
	'sticky.noInset.explanation':
		'This element is set to stick, but no offset tells the browser where to hold it. Without a top, bottom, left or right offset there is no point at which it can stop.',
	'sticky.constraint.title': 'Sticky element is held by another scrolling area',
	'sticky.constraint.explanation':
		'This element is set to stick, but it follows %s rather than the page. That area does not scroll at the moment, so the element cannot move while the page does.',
	'sticky.noTravel.title': 'Sticky element has no room to move',
	'sticky.noTravel.explanation': 'This element is set to stick, but the area that holds it only leaves it %s to move, which is too little to notice.',
	'sticky.noTravel.explanationZero': 'This element is set to stick, but the area that holds it leaves no room for it to move at all.',

	'click.title.button': 'Button is blocked by another element',
	'click.title.link': 'Link is blocked by another element',
	'click.title.field': 'Form field is blocked by another element',
	'click.title.control': 'Control is blocked by another element',
	'click.blocked.explanation': 'Another element sits on top of this control, so clicks on it land on %s instead.',
	'click.blocked.explanationInvisible': 'An invisible element sits on top of this control, so clicks on it land on %s instead, even though the control looks clickable.',
	'click.blocked.explanationMany': 'Other elements sit on top of this control, so clicks on it land on them instead, mostly on %s.',
	'click.blocked.others': 'Other controls blocked the same way: %s.',
	'click.noPointer.title': 'Control does not receive clicks',
	'click.noPointer.explanation': 'The browser does not send clicks to this control, so they pass through to %s. This may be intentional.',
	'click.noPointer.others': 'Other controls affected the same way: %s.',

	'floating.title': 'Floating elements overlap',
	'floating.explanation': 'Two floating elements overlap here. %1$s sits on top of %2$s and takes about %3$s of it, so clicks on that part land on %1$s.',
	'floating.explanationAll': 'Two floating elements overlap here. %1$s sits on top of %2$s and covers all of it, so no click reaches it.',
	'floating.explanationInvisible': 'Two floating elements overlap here. An invisible one, %1$s, sits on top of %2$s and takes about %3$s of it, so clicks there land on it even though %2$s looks clickable.',
	'floating.others': 'In all, %s floating elements share this spot.',

	'anchor.obscured.title': 'Linked section opens under the header',
	'anchor.obscured.explanation':
		'This section opens underneath %1$s. Following the link to #%2$s brought %3$s to the top of the screen, but %1$s covers more than half of the first line of text there, so visitors cannot see where they have landed.',
	'anchor.unresolved.title': 'In-page link has no destination',
	'anchor.unresolved.explanation': 'This same-page link goes to %s, but nothing on the page has that name, so following it does not take visitors anywhere. JavaScript may still handle it.',
	'anchor.unresolved.evidence': 'Other links in the same list do go to %s places on this page.',
	'anchor.unresolved.links': '%s links on the page point here.',

	'recommend.minWidth': 'Review the minimum width applied to this element at the current breakpoint.',
	'recommend.width': 'Review the width applied to this element at the current breakpoint. It is wider than the space its container provides.',
	'recommend.viewportWidth': 'Check whether this element is sized to the full window width (100vw). That width includes the scrollbar, so it is wider than the page.',
	'recommend.flexShrink': 'Review why this item is not allowed to shrink inside its row at the current breakpoint.',
	'recommend.transform': 'Check whether this translated element is intended to extend beyond the viewport.',
	'recommend.position': 'Review the horizontal position of this element at the current breakpoint.',
	'recommend.margin': 'Review the negative horizontal margin on this element.',
	'recommend.nowrap': 'Check whether this text is allowed to wrap at the current breakpoint.',
	'recommend.text': 'Check whether this element contains a long word, link or piece of code that cannot wrap.',
	'recommend.table': 'Review how this table behaves on narrow screens.',
	'recommend.media': 'Review the width of this media element at the current breakpoint.',
	'recommend.inspect': 'Inspect what this element contains: something inside it does not shrink to the available width.',
	'recommend.unattributed': 'Look for ::before or ::after pseudo-elements, or text that cannot wrap, near the edge of the page.',
	'recommend.stickyInset': 'Add the offset that matches the direction this element is meant to stick in.',
	'recommend.stickyScrollContext': 'Review whether this container is meant to be the area this element sticks within.',
	'recommend.stickyRoom': 'Check whether the area that holds this element needs more room for it to move through.',
	'recommend.stickySize': 'Check whether this element needs to be this large relative to the area it sticks within.',
	'recommend.clickOverlay': 'Review whether this element is meant to cover the control at the current viewport.',
	'recommend.clickInvisible': 'Check why this element still receives clicks while it is invisible.',
	'recommend.clickPointer': 'Review whether pointer input is meant to be turned off for this control.',
	'recommend.floatingPlacement': 'Review the placement or spacing of these floating elements at this viewport.',
	'recommend.floatingInvisible': 'Check why this invisible floating element still takes clicks over the one beneath it.',
	'recommend.floatingFrame': 'Check how much of the screen this embedded frame takes up at this viewport, including parts of it that look empty.',
	'recommend.anchorSpacing': 'Review the anchor spacing or the header’s relationship to this section at this viewport.',
	'recommend.anchorNative': 'Check whether this link is meant to use native in-page navigation or is handled by JavaScript.',

	// ---------------------------------------------------- technical details
	'tech.page': 'Page',
	'tech.viewportWidth': 'Viewport width',
	'tech.documentWidth': 'Document width',
	'tech.excess': 'Horizontal excess',
	'tech.behavior': 'Overflow behavior',
	'tech.behavior.scrolls': 'Scrollable',
	'tech.behavior.hidden': 'Hidden by the viewport (overflow-x: %1$s on %2$s)',
	'tech.behavior.body': 'Clipped by the body element',
	'tech.behavior.unreachable': 'Out of reach: no scrolling can bring it into view',
	'tech.direction': 'Writing direction',
	'tech.direction.ltr': 'Left to right',
	'tech.direction.rtl': 'Right to left',
	'tech.contributor': 'Likely contributor',
	'tech.selector': 'Selector',
	'tech.container': 'Inside',
	'tech.siblings': 'Other elements in the same container also extend past the edge: %s',
	'tech.geometry': 'Geometry',
	'tech.extends': 'Extends %1$s past the %2$s edge of the viewport (%3$s)',
	'tech.notPainted': 'Not painted (%s), but it still takes up space.',
	'tech.css': 'Relevant computed CSS',
	'tech.cssNone': 'No single property explains the width. Something inside this element may not be able to shrink.',
	'tech.cut': 'What is cut off',
	'tech.cut.text': 'Text',
	'tech.cut.interactive': 'A link, button or form control',
	'tech.cut.media': 'An image or other media',
	'tech.carousel': 'This element is marked up as a carousel or slider, which often extends past the edge on purpose.',
	'tech.also': 'Also involved',
	'tech.others': 'Other likely contributors',
	'tech.why': 'Why this matters',
	'tech.why.scroll': 'A page that scrolls sideways moves content out of place on phones and makes the layout feel broken.',
	'tech.why.clipped': 'Content past the edge of the screen cannot be seen or reached. The overflow is hidden, not fixed: the element is still wider than the page.',
	'tech.next': 'Recommended next step',
	'tech.measured': 'Measured at %1$s × %2$s, device pixel ratio %3$s.',
	'tech.unattributed': 'The page is wider than the viewport, but no element’s box reaches that far. The extra width may come from a ::before or ::after pseudo-element, or from text.',
	'tech.partial': 'The elements found extend %1$s past the edge, but the page is %2$s wider than the viewport. Something else may also be adding width.',

	'tech.sticky': 'Sticky element',
	'tech.position': 'Position',
	'tech.stickyInset': 'Sticky offset',
	'tech.stickyInsetNone': 'None on any edge',
	'tech.scrollContext': 'Scroll context',
	'tech.scrollContextPage': 'The page',
	'tech.scrollRange': 'Available scroll range',
	'tech.scrollRangeAxis': '%1$s across, %2$s down',
	'tech.constraintCss': 'Scroll context CSS',
	'tech.holder': 'Held inside',
	'tech.travel': 'Available sticky travel',
	'tech.travelBreakdown': '%1$s of room inside %2$s, and %3$s of scroll to move through. The smaller of the two is what the element can use.',
	'tech.travelSize': 'The element measures %1$s on this axis inside %2$s.',
	'tech.travelAxis': 'Measured on the %s axis, which is the one the offset is on.',
	'tech.nested': 'This sits inside another scrolling area, %s. That is normal, and is noted because two scrolling areas are often why movement is not where it is expected.',
	'tech.alsoSticky': 'Also sticky inside the same container: %s',
	'tech.adminBarNote': 'The WordPress admin bar adds %s at the top of your view. Visitors do not see it, and it is not counted as a fault.',
	'tech.why.stickyNoInset': 'A sticky element is held in place against an offset from the edge of the area it scrolls within. With no offset on any edge, there is no line for the browser to hold it at, so it stays where it was laid out.',
	'tech.why.stickyConstraint':
		'A sticky element is held relative to the nearest ancestor that scrolls, not to the page. When that ancestor has no scroll range, there is nothing for the element to move within, and it travels with the page instead of holding its place.',
	'tech.why.stickyNoTravel': 'A sticky element is held inside the box it belongs to and stops at its edge. When that box is barely larger than the element, there is almost nothing to move through.',
	'tech.currentViewport': 'Measured at the current viewport and layout. A different screen width may place this element differently.',

	'tech.control': 'Intended control',
	'tech.blocker': 'Receives the click',
	'tech.reach': 'Reachability',
	'tech.reachValue': '%1$s of %2$s sampled points reached the control',
	'tech.pitch': 'Sampled across the visible part of the control, at most %s apart.',
	'tech.blockers': 'Blocking evidence',
	'tech.blockerHits': '%1$s of %2$s points on the control hit %3$s',
	'tech.blockerCss': 'Blocking element CSS',
	'tech.hitLeaf': 'The browser returned %s, which is part of it.',
	'tech.frame': 'It is an embedded frame. Frontend Doctor does not look inside it.',
	'tech.shadow': 'It hosts its own shadow tree. Frontend Doctor does not look inside it.',
	'tech.contains': 'It contains the control, so what covers the control is its own content, such as a ::before or ::after pseudo-element.',
	'tech.outside': 'These points are outside its own box, so what covers them is most likely its ::before or ::after pseudo-element, or content overflowing it.',
	'tech.pinned': 'It stays in place on screen, and no scroll position moves the control out from under it.',
	'tech.movingOver': 'The control stays in place on screen while the element covering it scrolls with the page, so this depends on the scroll position.',
	'tech.adminBarPoints': 'The WordPress admin bar was ignored at %s points, because visitors do not see it.',
	'tech.pointerSource': 'pointer-events: none set on',
	'tech.pointerSelf': 'The control itself',
	'tech.passesTo': 'Clicks go to',
	'tech.alsoBlocked': 'Other controls affected the same way',
	'tech.alsoMore': 'And %s more.',
	'tech.why.clickBlocked':
		'A click goes to the topmost element under the pointer that accepts pointer input. When another element sits over a control, that element receives the click and the control never does, even if it cannot be seen. Keyboard access may still work: this is about mouse and touch.',
	'tech.why.clickPointer': 'The browser skips an element with pointer-events: none when it decides where a click lands, so the click goes to whatever is underneath. Keyboard access is not affected.',
	'tech.currentScroll': 'Measured at the current viewport, scroll position and page state. A different screen width, scroll position or open menu can change this.',

	'click.viz.control': 'Control',
	'click.viz.blocker': 'Receives the click',
	'click.viz.reach': '0 of %s points reach it',
	'click.viz.noPointer': 'Takes no clicks',

	'show.clickShown': 'Showing %1$s and %2$s, which receives its clicks.',
	'show.clickNoPointer': 'Showing %s. It does not receive clicks.',

	'tech.floatingCovered': 'Covered element',
	'tech.floatingOnTop': 'On top',
	'tech.floatingOnTopCss': 'CSS of the element on top',
	'tech.floatingOverlap': 'Overlap',
	'tech.floatingShare': '%1$s of %2$s sampled points on it land on %3$s: weighted by the area each point stands for, about %4$s of it.',
	'tech.floatingPitch': 'Sampled across the covered element, at most %s apart.',
	'tech.floatingBoxes': 'Their boxes overlap by %1$s × %2$s.',
	'tech.floatingFace': 'Measured on %s, the part of it on screen.',
	'tech.floatingClick': 'Click Doctor measured this too: no click reaches %s. It is reported once, here.',
	'tech.floatingAlso': 'Other floating elements covered in the same spot',
	'tech.floatingOtherShare': '%1$s of it taken by %2$s',
	'tech.why.floating':
		'Floating elements stay in the same place on the screen while the page scrolls, so when two of them share a spot, the one underneath stays covered at every scroll position. Visitors cannot reach the covered part with a mouse or a finger. Keyboard access may still work.',
	'tech.floatingCurrent': 'Measured at the current viewport, scroll position and page state. A different screen width, or a widget opening or closing, can change this.',

	'floating.viz.covered': 'Covered',
	'floating.viz.onTop': 'On top',
	'floating.viz.overlap': 'Overlap',
	'floating.viz.share': '%s covered',

	'show.floatingShown': 'Showing %1$s and %2$s, which sits on top of it.',

	'tech.anchorTarget': 'Destination',
	'tech.anchorFragment': 'Fragment',
	'tech.anchorRaw': 'Written %s in the address.',
	'tech.anchorName': 'Found by its name attribute, as a legacy named anchor: no element has this id.',
	'tech.anchorDuplicates': '%s elements share this id. The browser goes to the first of them in the page.',
	'tech.anchorBox': 'Its box: top at %1$s on screen, %2$s × %3$s.',
	'tech.anchorLine': 'First line of text: %1$s tall, starting %2$s from the top of the screen.',
	'tech.anchorLineIn': 'The first line of text is in %s.',
	'tech.anchorLineAfter': 'The destination itself is empty, so what a visitor lands on is the text after it, in %s.',
	'tech.anchorCover': 'Covers the destination',
	'tech.anchorLayer': 'It is part of %s, the fixed or sticky element that holds it in place.',
	'tech.anchorAlso': 'Also over the line: %s',
	'tech.anchorHidden': 'What is hidden',
	'tech.anchorHiddenValue': '%1$s of the first line’s %2$s is underneath it: it reaches %3$s down the screen.',
	'tech.anchorPoints': 'Every one of %s points along the middle of the line landed on it.',
	'tech.anchorScroll': 'Where the page is',
	'tech.anchorScrollValue': 'Scrolled %s down.',
	'tech.anchorAligned': 'This is where the browser put the destination: its top on the scroll-padding line, allowing for its own scroll-margin.',
	'tech.anchorClamped': 'The page could not scroll any further, so the destination sits lower than the top of the screen.',
	'tech.anchorArea': 'Inside %1$s, a scrolling area the browser scrolled too: %2$s down, scroll-padding-top %3$s.',
	'tech.anchorOnTarget': 'on the destination',
	'tech.anchorOnPage': 'on the page',
	'tech.why.anchor':
		'Following a same-page link, the browser scrolls the destination to the top of the screen. A header that stays fixed or sticky there is drawn over that spot, so the start of the section ends up underneath it unless the page leaves room for the header.',
	'tech.anchorCurrent': 'Measured at the address, viewport and scroll position of this scan. Following another link, scrolling or resizing changes it.',
	'tech.anchorLink': 'Link',
	'tech.anchorNone': 'None. No element has the id %s, and no a element has it as its name.',
	'tech.anchorWorking': '%1$s other links in %2$s go to elements on this page, such as %3$s.',
	'tech.anchorScript': 'A script can take a link like this over, and Frontend Doctor cannot see scripts, so this is context rather than a confirmed fault.',
	'tech.why.anchorUnresolved': 'The browser follows a same-page link by looking for the element whose id matches the part after #, or an a element with that name. When there is none, the address changes and the page stays where it is.',
	'tech.anchorLinksAlso': 'Other links to the same place',

	'anchor.viz.target': 'Anchor target',
	'anchor.viz.cover': 'Covers destination',
	'anchor.viz.hidden': 'Hidden start',
	'anchor.viz.share': '%s hidden',
	'anchor.viz.link': 'Link',
	'anchor.viz.none': 'No destination',

	'show.anchorShown': 'Showing %1$s and %2$s, which covers the start of it.',
	'show.anchorLink': 'Showing %s. It has no destination on this page.',

	'sticky.viz.element': 'Sticky element',
	'sticky.viz.constraint': 'Scroll context',
	'sticky.viz.holder': 'Held inside',
	'sticky.viz.travel': '%s travel',
	'sticky.viz.noTravel': 'no travel',

	'show.stickyShown': 'Showing %1$s. %2$s',
	'show.stickyTravel': 'It has %s of room to move.',
	'show.stickyNoTravel': 'It has no room to move.',
	'show.stickyNoInset': 'It has no sticky offset set.',

	'axis.horizontal': 'horizontal',
	'axis.vertical': 'vertical',

	'edge.left': 'left',
	'edge.right': 'right',
	'edge.top': 'top',
	'edge.bottom': 'bottom',
	'logical.inlineStart': 'inline-start',
	'logical.inlineEnd': 'inline-end',
	'logical.blockStart': 'block-start',
	'logical.blockEnd': 'block-end',

	// ------------------------------------------------------- copied details
	'copy.product': 'KineticHub Frontend Doctor %s',
	'copy.finding': 'Finding',
	'copy.severity': 'Severity',
	'copy.pageCondition': 'Page condition',
	'copy.rule': 'Rule',
	'copy.url': 'URL',
	'copy.doctor': 'Check',
};

/**
 * Fills sprintf-style placeholders.
 *
 * @param {string}        template The sentence.
 * @param {Array<string>} args     Values, in order.
 * @return {string} The filled sentence.
 */
function format( template, args ) {
	let next = 0;

	return template.replace( /%(?:(\d+)\$)?([sd%])/g, ( match, position, type ) => {
		if ( '%' === type ) {
			return '%';
		}

		const index = position ? parseInt( position, 10 ) - 1 : next++;

		return undefined === args[ index ] ? '' : String( args[ index ] );
	} );
}

/**
 * A number as the panel shows it: at most one decimal place, no trailing zero.
 *
 * @param {number} value The number.
 * @return {string} Formatted.
 */
function formatNumber( value ) {
	return String( Math.round( value * 10 ) / 10 );
}

/**
 * Builds the lookup for one mount.
 *
 * @param {Object} [overrides] Translations from the boot payload, by key.
 * @return {Object} t(), px() and number().
 */
export function createStrings( overrides ) {
	const table = { ...STRINGS };

	if ( overrides && 'object' === typeof overrides ) {
		for ( const key of Object.keys( STRINGS ) ) {
			if ( 'string' === typeof overrides[ key ] && overrides[ key ] ) {
				table[ key ] = overrides[ key ];
			}
		}
	}

	return {
		/**
		 * A sentence, filled.
		 *
		 * @param {string} key     String key.
		 * @param {...*}   args    Placeholder values.
		 * @return {string} The sentence.
		 */
		t( key, ...args ) {
			const template = table[ key ];

			assert( undefined !== template, 'strings: unknown key ' + key );

			if ( undefined === template ) {
				return key;
			}

			return args.length ? format( template, args ) : template;
		},

		/**
		 * A pixel measurement.
		 *
		 * @param {number} value Pixels.
		 * @return {string} e.g. "38px".
		 */
		px( value ) {
			return formatNumber( value ) + 'px';
		},

		number: formatNumber,
	};
}
