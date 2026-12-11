/**
 * "Where the CSS comes from": its sentences, in English.
 *
 * They travel in the attribution bundle, so neither a scan nor an inspection
 * pays for them until somebody asks. strings.extend() adds them to the one
 * lookup and puts a translation in place of each when the boot payload
 * carries one; includes/class-khfd-strings.php offers every key, and
 * tests/run.js checks the two tables agree word for word.
 *
 * The words keep four things apart: the browser's value, the declaration,
 * who ships it and what it has to do with the card. "Set by" is said only
 * when every stylesheet was read; otherwise the declaration is the
 * "strongest readable candidate". Nothing here says cause, fault or conflict.
 */

export const STRINGS = {
	// ------------------------------------------------------------ section
	'attr.title': 'Where the CSS comes from',
	'attr.reading': 'Reading stylesheets…',
	'attr.stop': 'Stop',
	'attr.stopped': 'Stopped.',
	'attr.failed': 'The stylesheets could not be read here.',
	'attr.retry': 'Try again',
	'attr.changed': 'The stylesheets changed while they were read.',
	'attr.nothing': 'This card measured no CSS to trace.',
	'attr.evidence': 'Evidence',
	'attr.notProof': 'Where the CSS was found: not proof that a plugin or theme is at fault, or of a conflict.',
	/* translators: 1: how many rules were read. 2: how long it took, such as "120 ms". */
	'attr.scope': 'Read %1$s rules in %2$s, as this administrator sees the page, at this width and in this state.',
	/* translators: %s: how many CSS properties. */
	'attr.self': 'This element’s Relevant CSS (%s)',

	// -------------------------------------------------------------- groups
	/* translators: %s: the element that takes the clicks. */
	'attr.group.blocker': 'Takes the clicks: %s',
	/* translators: %s: a box the stacking explanation compares. */
	'attr.group.stack': 'Why it is on top: %s',
	/* translators: %s: the element whose CSS hides it. */
	'attr.group.hidden': 'Not shown: %s',
	/* translators: %s: the element with opacity: 0. */
	'attr.group.transparent': 'Invisible: %s',
	/* translators: %s: the element that clips it. */
	'attr.group.clip': 'Cuts it off: %s',
	/* translators: %s: the inspected element. */
	'attr.group.self': 'This element: %s',

	// ------------------------------------------------ connection to the card
	'attr.role.sets': 'Sets the value the card reports.',
	'attr.role.explains': 'Part of the stacking explanation, which is inferred: Likely at most.',

	// -------------------------------------------------------------- answers
	/* translators: %s: who ships the CSS, such as "plugin elementor". */
	'attr.set': 'Set by %s',
	/* translators: %s: who ships the CSS. */
	'attr.candidate': 'Strongest readable candidate: %s',
	/* translators: 1: the ancestor it inherits from. 2: who ships the CSS. */
	'attr.inherited': 'Inherited from %1$s, set there by %2$s',
	/* translators: 1: the ancestor it inherits from. 2: who ships the CSS. */
	'attr.inheritedCandidate': 'Inherited from %1$s; strongest readable candidate there: %2$s',
	/* translators: %s: the ancestor it inherits from. */
	'attr.inheritedDefault': 'Inherited from %s',
	'attr.default': 'No readable declaration sets it: the initial value, an inherited default, the browser’s own stylesheet, or the browser adjusting it for other properties.',
	/* translators: %s: the initial value. */
	'attr.registered': 'The initial value %s, registered with @property',
	/* translators: %s: the animation's name. */
	'attr.animation': 'The animation “%s”, running or filling now',
	/* translators: %s: the property being transitioned. */
	'attr.transition': 'A transition of %s, running now',
	'attr.script': 'An animation started by a script, running now',
	'attr.hint.hidden': 'The hidden attribute, through the browser’s own stylesheet',
	/* translators: %s: width or height. */
	'attr.hint.size': 'The %s attribute on the element (a presentational hint)',
	'attr.unknown': 'Not established',
	'attr.unavailable': 'Not available',

	'attr.conf.unknown': 'Unknown',
	'attr.conf.unavailable': 'Unavailable',
	'attr.conf.confirmed': 'Every stylesheet was read and ranked; the browser’s value agrees.',

	// -------------------------------------------------------------- evidence
	'attr.ev.computed': 'Browser value (computed)',
	'attr.ev.used': 'Browser value (used, after layout)',
	'attr.ev.declared': 'Declaration',
	'attr.ev.selector': 'Selector',
	/* translators: %s: how many selectors the rule lists. */
	'attr.ev.list': 'One of %s selectors in the rule; this one matches.',
	'attr.ev.applies': 'Applies here',
	'attr.ev.source': 'Source',
	'attr.ev.basis': 'Found by',
	'attr.ev.assoc': 'Associated file',
	'attr.ev.beats': 'Wins over',
	/* translators: %s: how many more declarations lose. */
	'attr.ev.more': 'and %s more',
	'attr.ev.inactive': 'Not active now',
	'attr.ev.variable': 'Variable',
	'attr.ev.limits': 'Limits',
	'attr.ev.layer': 'Cascade layer',
	'attr.ev.inline': 'The style attribute',

	'attr.why.important': '!important',
	'attr.why.inline': 'style attribute',
	'attr.why.layer': 'cascade layer order',
	/* translators: 1: the winner's specificity, such as "0,2,1". 2: the loser's. */
	'attr.why.spec': 'specificity %1$s > %2$s',
	'attr.why.order': 'later in the page',

	'attr.basis.location': 'file location',
	'attr.basis.id': 'WordPress style id',
	'attr.basis.handle': 'WordPress style handle',
	'attr.basis.folder': 'folder name only',
	'attr.basis.none': 'not identifiable',

	// ---------------------------------------------------------------- owners
	/* translators: %s: a plugin's folder name. */
	'attr.own.plugin': 'plugin %s',
	/* translators: %s: a theme's folder name. */
	'attr.own.theme': 'theme %s',
	/* translators: %s: a theme's folder name. */
	'attr.own.parent': 'parent theme %s',
	/* translators: %s: a theme's folder name. */
	'attr.own.child': 'child theme %s',
	'attr.own.core': 'WordPress',
	'attr.own.blocks': 'WordPress block styles',
	'attr.own.supports': 'WordPress block supports, generated per block',
	'attr.own.global': 'Global Styles: theme.json and Site Editor styles, merged by WordPress',
	'attr.own.globalBlock': 'Global Styles: theme.json, Site Editor styles and Additional CSS, merged by WordPress',
	'attr.own.custom': 'Additional CSS (Customizer)',
	/* translators: %s: a page builder, such as "Elementor". */
	'attr.own.generated': 'CSS generated by %s',
	/* translators: 1: a page builder. 2: a post id. */
	'attr.own.generatedPost': 'CSS generated by %1$s for post %2$s',
	/* translators: %s: a folder under uploads. */
	'attr.own.uploads': 'a file in uploads/%s',
	/* translators: %s: an optimizer, such as "Autoptimize". */
	'attr.own.bundle': 'an optimized file (%s)',
	'attr.own.cache': 'an optimized or cached file',
	'attr.own.bundleNote': 'It combines CSS from several sources, so the original plugin or theme cannot be told from it.',
	'attr.own.bundleHint': 'Autoptimize can show this page unoptimized: add ?ao_noptimize=1 to the address, then inspect again.',
	/* translators: %s: another site's host name. */
	'attr.own.external': 'a stylesheet from %s',
	/* translators: %s: a font service, such as "Google Fonts". */
	'attr.own.font': '%s (font service)',
	/* translators: %s: a WordPress style handle. */
	'attr.own.handle': 'inline CSS added to the handle “%s”',
	'attr.own.handleCore': 'WordPress core registers this handle.',
	'attr.own.handleNone': 'No stylesheet file uses this handle on this page.',
	'attr.own.handleNote': 'WordPress does not record which plugin or theme added inline CSS to a handle.',
	/* translators: %s: a style element's id. */
	'attr.own.style': 'a <style> element with the id “%s”',
	'attr.own.styleNone': 'a <style> element without an id',
	'attr.own.constructed': 'a stylesheet created by a script',
	'attr.own.inline': 'the element’s style attribute, from the markup or a script',
	'attr.own.site': 'a file on this site',

	// ---------------------------------------------------------------- limits
	/* translators: %s: how many stylesheets. */
	'attr.lim.unreadable': 'Stylesheets the page cannot read (another site, no CORS): %s. One of them could override this, even with the same value.',
	/* translators: 1: how many of them. 2: the font services. */
	'attr.lim.font': '%1$s of them from %2$s, a font service: usually font definitions only, but the page cannot check, so they still limit the confidence.',
	/* translators: %s: how many declarations. */
	'attr.lim.cond': 'Declarations under @container or @scope, not evaluated: %s.',
	/* translators: %s: the declared value. */
	'attr.lim.used': 'Declared %s. The browser reports the used value after layout; the difference alone does not say which layout constraint changed it.',
	'attr.lim.mismatch': 'The browser’s value differs: something not visible here sets it, such as unreadable CSS, a script or a CSS feature not evaluated.',
	'attr.lim.uncomparable': 'The declared value cannot be compared with the browser’s (relative units, calc(), keywords).',
	/* translators: %s: a state selector, such as ":hover". */
	'attr.lim.state': 'The selector depends on the state %s, as it is at this moment.',
	'attr.lim.writing': 'Vertical writing modes are not modelled.',
	'attr.lim.shadow': 'Inside a component (shadow root): its styles are not traced.',
	'attr.lim.frame': 'In another document (a frame).',
};
