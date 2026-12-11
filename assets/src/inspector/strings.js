/**
 * Inspect element's own sentences, in English.
 *
 * They travel in the Inspector bundle, not the runtime, so a scan does not pay
 * for them. The runtime's strings.extend() adds them to the one lookup, and
 * puts a translation in place of each when the boot payload carries one. PHP
 * offers every key in includes/class-khfd-strings.php, and tests/run.js checks
 * the two tables agree word for word, as it does for the runtime's.
 *
 * Where the runtime already has the sentence (the confidence words, "Technical
 * details", the measured-at line, the copy messages, the privacy lines), it is
 * used from there rather than repeated here.
 */

export const STRINGS = {
	// ------------------------------------------------------------- picking
	'inspect.pickTitle': 'Click or tap an element to inspect it.',
	'inspect.pickText': 'See whether it can be seen and clicked, and what limits it.',
	'inspect.safe': 'Links and buttons are not pressed while you pick.',
	'inspect.pickKeys': 'Esc stops. Keyboard: Tab to an element, then Enter.',
	'inspect.done': 'Done',
	'inspect.stopped': 'Picking stopped.',

	// ---------------------------------------------------------------- card
	'inspect.noName': 'No name found',
	'inspect.kind.link': 'Link',
	'inspect.kind.button': 'Button',
	'inspect.kind.field': 'Form field',
	'inspect.kind.control': 'Control',
	'inspect.show': 'Show on page',
	'inspect.again': 'Pick another',
	'inspect.parent': 'Select parent',
	'inspect.more': 'Details',
	'inspect.recheck': 'Measure again',
	'inspect.moved': 'The page has moved or resized since this snapshot.',
	'inspect.stack': 'Under the point, top first (hit-test order):',
	'inspect.copy': 'Copy Element Report',
	'inspect.copyHint': 'As Markdown, for a ticket or an AI assistant. Nothing is sent.',
	'inspect.field': 'Element report',
	'inspect.inScan': 'In the current scan',
	'inspect.pointerNote': 'Where a click lands, not whether a script answers it.',
	'inspect.sources': 'Where is this CSS set?',
	'inspect.sourcesFailed': 'Where the CSS comes from could not be loaded on this page.',
	'inspect.interact': 'How do components interact here?',
	'inspect.interactFailed': 'How components interact could not be loaded on this page.',

	// ------------------------------------------------------------ verdicts
	'verdict.gone': 'No longer on the page.',
	'verdict.gone.text': 'It was removed or replaced. Pick it again.',
	'verdict.hidden': 'Not shown.',
	/* translators: 1: a CSS declaration such as "display: none". 2: the element it is on. */
	'verdict.hidden.text': '%1$s on %2$s. Often intentional, as in a closed menu.',
	'verdict.empty': 'No area of its own.',
	/* translators: %s: its size, such as "0 × 0px". */
	'verdict.empty.text': '%s: nothing of its own to see or click.',
	'verdict.transparent': 'Invisible.',
	/* translators: %s: the element with opacity: 0. */
	'verdict.transparent.text': 'opacity: 0 on %s. It still takes clicks.',
	'verdict.clipped': 'Fully cut off.',
	/* translators: %s: the element that clips it. */
	'verdict.clipped.text': '%s clips it away completely.',
	'verdict.offscreen': 'Off screen.',
	'verdict.offscreen.text': 'None of it is in the viewport. Show on page scrolls to it.',
	'verdict.modal': 'Behind an open dialog.',
	'verdict.modal.text': 'An open modal dialog makes the rest of the page inert.',
	'verdict.disabled': 'Disabled.',
	/* translators: %s: "disabled" or "inert". */
	'verdict.disabled.text': 'The page marks it %s.',
	'verdict.noPointer': 'Can be seen, but does not take the pointer.',
	/* translators: 1: where pointer-events: none is set. 2: where clicks go instead. */
	'verdict.noPointer.text': 'pointer-events: none on %1$s; clicks go to %2$s.',
	'verdict.blocked': 'Can be seen, but the pointer cannot reach it.',
	/* translators: 1: number of points. 2: number of points. 3: the element that takes the clicks. */
	'verdict.blocked.text': 'At %1$s of %2$s sampled points a click lands on %3$s instead.',
	'verdict.covered': 'Covered.',
	/* translators: 1: number of sampled points. 2: the element that takes the clicks. */
	'verdict.covered.text': 'None of the %1$s sampled points reach it; clicks land on %2$s.',
	'verdict.partly': 'Partly covered.',
	/* translators: 1: points that reach it. 2: points sampled. 3: what the others land on. */
	'verdict.partly.text': 'Reached at %1$s of %2$s sampled points; the rest land on %3$s.',
	'verdict.partlyClipped': 'Partly cut off.',
	/* translators: 1: the element that clips it. 2: a percentage. */
	'verdict.partlyClipped.text': '%1$s hides %2$s of it.',
	'verdict.small': 'Too small to sample.',
	'verdict.small.text': 'Too little of it is on screen to sample.',
	'verdict.ok': 'Can be seen and reached.',
	/* translators: %s: number of sampled points. */
	'verdict.ok.text': 'A click lands on it at all %s sampled points.',
	'verdict.okPlain': 'Can be seen.',
	'verdict.okPlain.text': 'On screen and not cut off.',

	// --------------------------------------------------------------- checks
	'check.visible': 'Visible',
	'check.notVisible': 'Not visible',
	'check.offscreen': 'Off screen',
	/* translators: %s: a percentage. */
	'check.share': '%s on screen',
	'check.clickable': 'Clickable',
	'check.notClickable': 'Not clickable',
	'check.partly': 'Partly covered',
	'check.notControl': 'Not a control',
	'check.disabled': 'Disabled',
	'check.notChecked': 'Not checked',
	/* translators: 1: points that reach it. 2: points sampled. */
	'check.reached': 'Reached at %1$s of %2$s points',
	'check.nothing': 'Nothing on screen to sample',
	'check.cutNone': 'Not cut off',
	'check.cutPart': 'Partly cut off',
	'check.cutFull': 'Fully cut off',
	/* translators: %s: the element that clips it. */
	'check.by': 'By %s',
	'check.page': 'Scrolls with page',
	'check.scroller': 'In a scroll area',
	'check.fixed': 'Fixed to the screen',
	'check.sticky': 'Sticky',

	// ---------------------------------------------------- technical details
	'tech.reached': 'Reached',
	/* translators: 1: points that reach it. 2: points sampled. */
	'tech.points': '%1$s of %2$s points',
	'tech.size': 'Size',
	'tech.cb': 'Positioned against',
	'tech.viewport': 'The viewport',

	// ----------------------------------------------------- drawing, report
	'draw.inspected': 'Inspected',
	'draw.takes': 'Takes the clicks',
	'draw.cuts': 'Cuts it off',
	'ireport.title': 'Frontend Doctor element report',

	// ------------------------------------------------- 1.1.0 M4b accuracy
	'inspect.nameNote': 'approximate name',
	/* translators: %s: the control under the hovered element. */
	'inspect.covers': 'Covered here: %s. A click lands on this instead.',
	'inspect.changed': 'The page has changed since this snapshot.',
	'inspect.removed': 'The element has been removed from the page since this snapshot.',
	'inspect.kind.frame': 'Frame',
	'inspect.kind.closed': 'Component',
	'verdict.frame': 'Inside a frame.',
	/* translators: %s: the frame element. */
	'verdict.frame.text': '%s shows another document. What is inside it cannot be inspected from this page; the checks below describe the frame’s own box.',
	'verdict.closed': 'Inside a component that cannot be inspected.',
	/* translators: %s: the custom element. */
	'verdict.closed.text': '%s is a custom element with no open shadow root and no child elements. Whether it draws anything of its own, and how, cannot be established from the page; the checks below describe its own box.',
	'verdict.scrolledUnder': 'Covered at this scroll position.',
	/* translators: %s: the fixed or sticky layer that takes the clicks. */
	'verdict.scrolledUnder.text': 'Clicks land on %s here. It stays in place while the page scrolls, and scrolling uncovers this control, so Scan does not report it.',
	'verdict.behindDialog': 'Behind an open dialog.',
	/* translators: %s: the element that takes the clicks. */
	'verdict.behindDialog.text': 'Clicks land on %s, part of an open dialog marked aria-modal. Scan does not report controls behind an open dialog.',
	'verdict.noPointerMeant': 'Does not take the pointer, as marked.',
	/* translators: 1: where pointer-events: none is set. 2: where clicks go instead. */
	'verdict.noPointerMeant.text': 'pointer-events: none on %1$s; clicks go to %2$s. It is marked as the current page or as disabled, so Scan does not report it.',
	/* translators: %s: the titles of the scan findings about this element. */
	'verdict.scanSays': 'Scan page reports: %s.',
	/* translators: 1: the element that cuts it off. 2: the ancestor it is positioned against, with the CSS that makes it so. */
	'verdict.cutterHolder': '%1$s is position: fixed, but positioned against %2$s, not the viewport.',
	'check.quiet.scroll': 'Covered here',
	'check.quiet.modal': 'Behind a dialog',
	'check.quiet.intended': 'No pointer, as marked',
	'check.notFixed': 'Not fixed to the screen',
	/* translators: %s: the ancestor a fixed element is positioned against, with the CSS that makes it so. */
	'check.fixedTo': 'Fixed to %s, not to the viewport',
	/* translators: %s: a length in px. */
	'clip.side.top': '%s from the top',
	/* translators: %s: a length in px. */
	'clip.side.bottom': '%s from the bottom',
	/* translators: %s: a length in px. */
	'clip.side.left': '%s from the left',
	/* translators: %s: a length in px. */
	'clip.side.right': '%s from the right',
	/* translators: %s: a length in px. */
	'clip.beyond.top': 'all of it %s above its top edge',
	/* translators: %s: a length in px. */
	'clip.beyond.bottom': 'all of it %s below its bottom edge',
	/* translators: %s: a length in px. */
	'clip.beyond.left': 'all of it %s left of its left edge',
	/* translators: %s: a length in px. */
	'clip.beyond.right': 'all of it %s right of its right edge',
	'why.title': 'Why it is on top',
	'why.ladder': 'The boxes that decide it',
	'why.inferred': 'Inferred from computed CSS (stacking contexts) and consistent with where the browser’s hit test lands the clicks. The hit test is the observation; this is an explanation of it, not a fix.',
	/* translators: 1: the box on top. 2: its stacking level. 3: the box holding this element. 4: its level. 5: the stacking context both are compared in. */
	'why.byLevel': 'Inside %5$s, %1$s is at %2$s and %3$s at %4$s, so %1$s and everything in it paints above.',
	/* translators: 1: the box on top. 2: their stacking level. 3: the box holding this element. 5: the stacking context both are compared in. */
	'why.byOrder': 'Inside %5$s, %1$s and %3$s are both at %2$s, so %1$s, later in the page, paints above.',
	/* translators: %1$s: the stacking context that holds the inspected element. */
	'why.trapped': 'This element is inside the stacking context of %1$s, so a z-index on this element only orders it within %1$s.',
	/* translators: %s: a stacking level: a z-index value, or "normal flow". */
	'why.level': 'level %s',
	'why.flow': 'the normal-flow level, below level 0',
	'why.positioned': 'positioned, z-index: auto',
	'why.compared': 'both are compared here',
	'why.onTop': 'paints on top',
	'why.this': 'this element',
	'why.hit': 'the hit test lands here',
	/* translators: %s: a stacking level. */
	'draw.context': 'Compared for stacking · %s',
	'tech.clipping': 'Clipping',
	'tech.cutterHolder': 'Cutting box positioned against',
	'tech.scrolling': 'Scrolling',
	'tech.overflow': 'Overflow',
	'tech.rangeY': 'Vertical scroll range',
	'tech.rangeX': 'Horizontal scroll range',
	/* translators: 1: how far it can scroll. 2: where it is scrolled to. */
	'tech.range': '%1$s, now at %2$s',
	'tech.ancestors': 'Ancestors that bear on it',
	/* translators: %s: overflow values. */
	'anc.clips': 'clips it (overflow: %s)',
	/* translators: %s: the CSS that makes it the containing block. */
	'anc.holds': 'positions it (%s)',
	'anc.scrolls': 'its scroll area',
	/* translators: %s: the CSS that makes it a stacking context. */
	'anc.stacks': 'stacking context (%s)',
};
