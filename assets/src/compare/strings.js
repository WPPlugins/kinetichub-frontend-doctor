/**
 * Compare: its sentences, in English (1.1.0 M4e and M4f).
 *
 * Added to the runtime's table when the bundle loads (extend()); translated
 * through includes/class-khfd-strings.php like the rest (tests/run.js checks
 * the two agree).
 *
 * Wording:
 * - "Responsive comparison" and "width", never "mobile test" or "phone test":
 *   a narrower window is a narrower CSS width, not a phone.
 * - A finding that is missing is "not detected", "no longer detected", "not
 *   rendered", "cannot be matched" or "not comparable". Never fixed,
 *   resolved, gone or passed; "fixed" appears only to deny it.
 * - What was measured at the reference was measured then; nothing here
 *   describes the reference from the page as it is now.
 * - The reasons are shared by both purposes and neutral: "this scan" and
 *   "the reference" (decision V4). Verify a fix names the reference Before.
 * - A verification describes this page, at this width, in this state. It
 *   never says the administrator's change caused a difference, and never
 *   speaks for the rest of the site.
 */
export const STRINGS = {
	'cmp.title': 'Compare',
	'cmp.end': 'End comparison',
	'cmp.lead': 'Compare this scan with one at another width, in this tab. Nothing is loaded again or stored: the reference stays in memory until you clear it, close Frontend Doctor or leave the page.',
	'cmp.scripts': 'Resizing can make the site’s own scripts rebuild menus, sliders and other parts of the page. Frontend Doctor only compares; it changes nothing.',
	'cmp.limit': 'A narrower window is a narrower CSS width, not a phone: touch, the user agent and the pixel ratio stay as they are unless device mode changes them.',

	'cmp.here': 'This scan',
	'cmp.reference': 'Reference',
	'cmp.size': '%1$s × %2$s CSS px',
	/* %s: a number such as 2. */
	'cmp.ratio': 'pixel ratio %s',
	'cmp.coarse': 'coarse pointer (touch)',
	'cmp.fine': 'fine pointer',
	'cmp.hover': 'hover',
	'cmp.noHover': 'no hover',
	'cmp.hidden': 'Content reaches %1$s past the edge, and the page hides sideways overflow (set on %2$s). Viewport Doctor reports it only when text or a control is cut.',

	'cmp.capture': 'Use this scan as the reference',
	'cmp.replace': 'Replace the reference with this scan',
	'cmp.clear': 'Clear the reference',
	'cmp.copy': 'Copy Comparison Report',
	'cmp.field': 'Comparison report',
	'cmp.captured': 'Reference captured at %s.',
	'cmp.cleared': 'Reference cleared.',
	'cmp.copied': 'Comparison report copied to the clipboard. Read it before you share it.',

	'cmp.step1': 'Use this scan as the reference, then change the width: resize the window, turn on device mode in the browser’s developer tools, or rotate a phone or tablet. Then Rescan.',
	'cmp.step2': 'Reference kept. Now change the width and Rescan. At the same width, a rescan compares two states of the page.',
	'cmp.resized': 'The window is now %1$s wide; the reference is %2$s. Rescan to compare.',
	'cmp.checking': 'Scanning. The comparison follows when the scan finishes.',
	'cmp.notReady': 'Only a complete scan can be the reference.',
	'cmp.staleScan': 'The window changed since this scan. Rescan first, then use it as the reference.',
	'cmp.failed': 'This scan could not run, so there is nothing to compare.',
	'cmp.address': 'The page address changed since the reference was captured, so the two scans are not comparable.',
	'cmp.empty': 'Neither scan has a finding.',

	'cmp.s.both': 'Detected at both widths',
	'cmp.s.only-current': 'Only detected at the current width',
	'cmp.s.not-detected': 'Not detected at the current width',
	'cmp.s.not-rendered': 'Element not rendered',
	'cmp.s.unmatched': 'Cannot be matched',
	'cmp.s.incomparable': 'Not comparable',

	/* %s: a check, such as Click Doctor. */
	'cmp.r.nd.page': '%s finished in this scan without this finding. Not detected is not fixed.',
	'cmp.r.nd.box': 'The element is rendered in this scan and %s finished without this finding. Not detected is not fixed.',
	'cmp.r.nd.view': 'The element is on screen in this scan and %s finished without this finding. Not detected is not fixed.',
	'cmp.r.only.page': 'In the reference, %s finished without this finding.',
	'cmp.r.only.box': 'In the reference, the element was rendered and %s finished without this finding.',
	'cmp.r.only.view': 'In the reference, the element was on screen and %s finished without this finding.',
	'cmp.r.box.cur': 'No layout box in this scan (display: none here or on a parent), so nothing was measured on it. Not rendered is not fixed.',
	'cmp.r.box.ref': 'No layout box in the reference, so nothing was measured on it there.',
	'cmp.r.hidden.cur': 'Hidden in this scan (visibility), so nothing was measured on it. Hidden is not fixed.',
	'cmp.r.hidden.ref': 'Hidden in the reference (visibility), so nothing was measured on it there.',
	'cmp.r.duplicate': 'Several findings share this identity, so they are not paired by guesswork.',
	'cmp.r.ambiguous': 'Its selector matches more than one element, so it cannot be identified in the other scan.',
	'cmp.r.gone': 'No element with this identity is in this scan: it was removed, or rebuilt by a script.',
	'cmp.r.new': 'This element cannot be tied to one the reference measured.',
	'cmp.r.position': 'A different element may occupy this position in the other scan.',
	'cmp.r.incomplete': '%s did not finish in the other scan, so its silence there means nothing.',
	'cmp.r.view': '%s checks only what is on screen, and the element was off screen in the other scan.',
	'cmp.r.landing': 'A jump-link landing is checked where the page landed, and neither a width change nor a reload reliably lands again. Open the link again to check it.',
	/* %s: the title of another finding. */
	'cmp.r.arbitrated': 'The other scan found this too, and reported it as part of another finding there: %s.',
	'cmp.r.rule': 'This check is not compared when only one scan has it.',
	'cmp.r.input': 'The pointer, hover or pixel ratio changed between the scans, and that can change any layout: its absence in one scan proves nothing.',
	'cmp.r.height': 'The window height changed between the scans, so this check saw a different area: its absence in one scan proves nothing.',
	'cmp.r.scroll': 'The page was scrolled differently in the two scans, so this check saw a different area. Scroll back and Rescan.',

	'cmp.m.element': 'Same element',
	'cmp.m.selector': 'Matched by id or class',
	'cmp.m.key': 'Matched by position and attributes: a weaker match',
	'cmp.m.position': 'Matched by position only: a weaker match',

	'cmp.c.severity': 'Severity: %1$s → %2$s',
	'cmp.c.confidence': 'Page condition: %1$s → %2$s',
	'cmp.c.partner': 'Element involved: %1$s → %2$s',
	'cmp.c.excess': 'Past the edge: %1$s → %2$s',
	'cmp.c.floating': 'Covered share: %1$s → %2$s',
	'cmp.c.viewport': 'Content out of reach: %1$s → %2$s',
	'cmp.c.anchor': 'Target hidden: %1$s → %2$s',
	'cmp.c.same': 'In both scans: %s',
	'cmp.c.gone': 'Only in the reference: %s',
	'cmp.c.added': 'Only in this scan: %s',
	/* %s: a number of elements. */
	'cmp.c.unnamed': '%s kept without names',
	'cmp.none': 'no finding',
	'cmp.at': '%1$s: %2$s',

	'cmp.n.same': 'Both scans are %s wide: any difference comes from the page’s state, not its width.',
	'cmp.n.classes': 'Classes changed on html or body, often a sign of an open menu or another page state: %s.',
	'cmp.n.dialogs': 'Open dialogs: %1$s at the reference, %2$s now.',
	'cmp.n.rebuilt': '%s of this page’s elements were not there when the reference was captured: a script may have rebuilt parts of it.',
	'cmp.n.ref': 'Did not finish at the reference: %s.',
	'cmp.n.cur': 'Did not finish in this scan: %s.',

	'cmp.report': 'Responsive comparison report',
	'cmp.report.read': 'How to read this comparison',
	'cmp.report.statuses': 'Each finding of either scan has one status: %s. None of them means fixed.',
	'cmp.report.match': 'Findings are matched by the same element, then by a unique id or class, then by position in the page structure, a weaker match that is labelled so. A page-level finding is matched by its check, and the elements behind it are compared as evidence.',
	'cmp.report.state': 'Page state',
	'cmp.report.noState': 'No difference in the address, the page classes or open dialogs was measured.',
	'cmp.report.rows': 'Comparison (%s)',

	'cmp.purpose': 'What to compare',
	'cmp.p.widths': 'Screen widths',
	'cmp.p.verify': 'Verify a fix',
	'cmp.verifyFailed': 'Verify a fix could not load. Screen widths still works.',
};
