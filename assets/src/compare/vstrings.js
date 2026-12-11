/**
 * Verify a fix: its sentences, in English (1.1.0 M4f), in khfd-verify.js.
 *
 * Added to the runtime's table when the bundle loads, after the compare
 * table, whose shared reasons a verification also uses (strings.js). The
 * same wording rules: "No longer detected" is the most a row says; never
 * fixed, resolved or passed except to deny it; a result describes this page,
 * at this width, in this state, never the administrator's change as its
 * cause and never the rest of the site.
 */
export const VSTRINGS = {
	'vfy.lead': 'Save this scan as Before, make your change in WordPress (settings, Additional CSS), then Rescan, or reload this page. Frontend Doctor only compares: it changes nothing.',
	'vfy.scripts': 'A reload starts the page’s scripts over: sliders, popups and cookie bars begin again. Open or close them as they were for Before.',
	'vfy.limit': 'This shows what was measured on this page, at this width, in this state. It does not show that your change caused a difference, or that other pages, widths or devices are fine.',

	'vfy.here': 'After',
	'vfy.reference': 'Before',
	/* %s: a time of day, such as 14:05. */
	'vfy.time': 'saved at %s',
	'vfy.capture': 'Save this scan as Before',
	'vfy.replace': 'Save this scan as Before instead',
	'vfy.clear': 'Clear Before',
	'vfy.copy': 'Copy Verification Report',
	'vfy.field': 'Verification report',
	'vfy.keep': 'Keep Before if this page reloads',
	'vfy.captured': 'Before saved at %s.',
	'vfy.cleared': 'Before cleared, here and in this tab’s storage.',
	'vfy.copied': 'Verification report copied to the clipboard. Read it before you share it.',

	/* %s: a time of day, such as 15:05. */
	'vfy.saved.saved': 'Kept in this tab until %s, for a reload: findings and measurements, with element names only as hashes, no page text or address. Scripts of this site can read it. Clear Before removes it.',
	'vfy.saved.reduced': 'Kept in this tab until %s, without its index of page elements (a very large page, or Keep was ticked after a Rescan): after a reload, fewer findings can be matched.',
	'vfy.saved.saving': 'Keeping Before in this tab…',
	'vfy.saved.memory': 'In memory only: a reload or leaving the page loses it.',
	'vfy.saved.large': 'Too large to keep through a reload, so Before stays in memory only.',
	'vfy.saved.quota': 'This site’s storage in this tab is full, so Before stays in memory only.',
	'vfy.saved.unavailable': 'This browser refuses storage for this site, so Before stays in memory only.',
	'vfy.saved.account': 'This sign-in session cannot be recognised, so Before is not kept through a reload: it stays in memory only.',
	'vfy.lost.expired': 'The kept Before was more than 60 minutes old and was removed.',
	'vfy.lost.version': 'The kept Before was made by another version of Frontend Doctor and was removed.',
	'vfy.lost.malformed': 'The kept Before could not be read and was removed.',
	'vfy.lost.account': 'The kept Before was saved in another sign-in session and was removed without being shown.',
	/* %s: a time of day, such as 14:05. */
	'vfy.lost.other': 'A Before kept in this tab (saved at %s) belongs to another page of this site. It stays for that page; keeping a new Before here replaces it.',

	'vfy.step1': 'Save this scan as Before. Then make your change, and Rescan or reload this page.',
	'vfy.step2': 'Before saved. Make your change, then Rescan here, or reload the page and open Frontend Doctor again.',
	'vfy.resized': 'The window is now %1$s wide; Before is %2$s. Return to %2$s and Rescan: a verification compares the same width.',
	'vfy.width': 'This scan is at another window width than Before, so nothing is verified. Return to the same width and Rescan, or compare Screen widths.',
	'vfy.comparing': 'Comparing with Before…',

	'vfy.s.still': 'Still detected',
	'vfy.s.changed': 'Changed measurement',
	'vfy.s.contributor': 'Changed contributor',
	'vfy.s.gone': 'No longer detected',
	'vfy.s.new': 'Newly detected',

	'vfy.r.still': 'Detected in both scans, with the same measurements and elements.',
	/* %s: what changed, such as Covered share: 100% → 79%. */
	'vfy.r.measured': 'Still detected, and what it measures changed: %s.',
	/* %s: what changed, such as Severity: Warning → Notice. */
	'vfy.r.assessed': 'Still detected, rated differently: %s. The values this comparison reads did not change.',
	'vfy.r.contributor': 'Still detected. Only the elements involved changed; what it measures did not.',

	'vfy.n.reloaded': 'Before was saved at %s and restored from this tab’s storage: findings are matched by a unique id or class found again on the page, then by position and attributes, never as the same element.',
	'vfy.n.height': 'The window height changed: %1$s → %2$s. Checks of what is on screen saw a different area.',
	'vfy.n.scroll': 'The page was scrolled differently: %1$s → %2$s from the top. Checks of what is on screen saw a different area.',
	/* %1$s, %2$s: the pointer, hover and pixel ratio of each scan. */
	'vfy.n.input': 'The input changed: %1$s → %2$s.',
	'vfy.n.scrollbar': 'The window is the same width, but the layout is %1$s → %2$s wide: a scrollbar appeared or went.',
	/* %s: a number. */
	'vfy.n.removed': 'Classes removed from html or body since Before: %s.',

	'vfy.report': 'Fix verification report',
	'vfy.report.match': 'Before is the reference and After is this scan. In the same page, findings are matched by the same element; after a reload, by a unique id or class, then by position and attributes in the page structure, a weaker match that is labelled so. A page-level finding is matched by its check.',
};
