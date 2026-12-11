/**
 * How components interact: its sentences, in English.
 *
 * Added to the runtime's table when the bundle loads (extend()); translated
 * through includes/class-khfd-strings.php like the rest (tests/run.js checks
 * the two agree).
 *
 * Wording (decision E6):
 * - "Component interaction" whenever a possible conflict is not established;
 *   "Possible conflict between components" only for a structural defeat of a
 *   declared intent (E2), always at Context, never without the caveats.
 * - Never "conflict" alone, "caused by", "broken by", "incompatible" or
 *   "fault" as a finding; a plugin is never the subject of a fault. A
 *   component "declares", "sets", "limits", "takes part".
 * - WordPress core is named as WordPress, apart from plugins and themes.
 * - What was measured and what was inferred are said apart.
 */
export const STRINGS = {
	'ix.title': 'How components interact',

	'ix.h.suspected-conflict': 'Possible conflict between components',
	'ix.h.interaction': 'Component interaction, not a conflict',
	'ix.h.single-component': 'One component’s CSS decides this',
	'ix.h.site-design': 'Your site’s own CSS decides this',
	'ix.h.not-established': 'Which components take part cannot be established',
	'ix.h.transient': 'Measured during an animation',
	'ix.h.intended-layer': 'This layer appears intended',
	'ix.h.no-conflict-evidence': 'Hidden by one declaration, with nothing competing',
	'ix.h.no-mechanism': 'No component interaction to explain here',

	'ix.lead.suspected-conflict': 'One component declares how this box should behave, and CSS from another component keeps that from taking effect.',
	'ix.lead.interaction': 'CSS from more than one component decides what you see here. That is how CSS is meant to combine; it does not mean anything is wrong.',
	'ix.lead.single-component': 'Every declaration involved comes from %s.',
	'ix.lead.site-design': 'The deciding declaration is your site’s own CSS, so this is a design choice made on this site.',
	'ix.lead.not-established': 'At least one declaration involved cannot be tied to a component, so no component is named as taking part.',
	'ix.lead.transient': 'An animation is running on this element or around it, so what is measured now may not last. Check again when it has finished.',
	'ix.lead.intended-layer': 'The layer on top is an open dialog, which covers the page on purpose.',
	'ix.lead.no-conflict-evidence': 'One declaration hides it, and no other component’s declaration competes with it.',
	'ix.lead.no-mechanism': 'Checked here: stacking order, fixed and sticky positioning, a rule that hides it at this width, clipping, and a scroll lock or overflow that Scan reports on this element.',
	'ix.lead.omitted': 'The stacking model does not cover this arrangement (3D, the top layer or boxes in normal flow), so nothing is inferred.',

	'ix.k.measured': 'Measured',
	'ix.k.inferred': 'Inferred from the CSS',

	/* Mechanisms. %s are elements and declarations from the page. */
	'ix.m.trap': '%1$s declares z-index %2$s, but it is inside %3$s, a stacking context at level %4$s, so it cannot rise above %5$s (level %6$s).',
	'ix.m.level': '%1$s (level %2$s) paints above %3$s (level %4$s).',
	'ix.m.order': '%1$s and %2$s are on the same level; %1$s comes later in the page, so it paints on top.',
	'ix.m.holds.later': 'Without its z-index, %s would still paint on top, because it comes later in the page. The z-index is not what decides this.',
	'ix.m.holds.flow': 'Without its z-index, %s would still paint on top, because a positioned box paints above boxes in normal flow. The z-index is not what decides this.',
	'ix.m.holds.negative': 'Without its z-index, %s would still paint on top, above a negative level. The z-index is not what decides this.',
	'ix.m.fixed': '%1$s is position: fixed, but %2$s on %3$s makes that box its containing block, so it is fixed to %3$s, not to the screen.',
	'ix.m.sticky': '%1$s is position: sticky, but %2$s is a scroll container that does not scroll, so it has nowhere to stick.',
	'ix.m.enabler': '%1$s is a scroll container only because %2$s also sets %3$s.',
	'ix.m.hide': 'A rule that hides this at this width (%1$s) loses to %2$s.',
	'ix.m.hidden': '%s hides it.',
	'ix.m.clip': '%1$s is cut off by the overflow of %2$s.',
	'ix.m.lock': 'The page cannot scroll: %s.',
	'ix.m.overflow': 'Scan reports %s wider than the screen; these are the declarations it measured.',
	'ix.m.redundant': '%1$s on %2$s is also set, with the same value, by %3$s. On this page as measured, removing either one alone would likely change nothing; that was not tested.',

	/* Roles. */
	'ix.r.intent': 'declares the intended behaviour',
	'ix.r.constraint': 'works against it',
	'ix.r.enabler': 'makes that possible',
	'ix.r.winner': 'paints on top',
	'ix.r.wins': 'wins at this width',
	'ix.r.loser': 'loses',
	'ix.r.below': 'paints below',
	'ix.r.trap': 'holds it in a lower stacking context',
	'ix.r.raise': 'asks for a higher level',
	'ix.r.holder': 'becomes what it is fixed to',
	'ix.r.port': 'leaves it nowhere to stick',
	'ix.r.hides': 'hides it',
	'ix.r.cuts': 'cuts it off',
	'ix.r.locks': 'stops the page scrolling',
	'ix.r.measured': 'sets what Scan measured',
	'ix.components': 'Components taking part',
	/* translators: %s: a confidence word, such as "Confirmed". */
	'ix.src': 'Source: %s',
	'ix.ev.role': 'Role',
	'ix.ev.confidence': 'Confidence',
	'ix.core': 'WordPress core, not a plugin or a theme',
	'ix.site': 'your site’s own CSS',

	/* What keeps a declaration from being tied to a component. */
	'ix.miss.merged': '%1$s comes from %2$s: the original plugin or theme cannot be told.',
	'ix.miss.ambiguous': '%1$s is %2$s. WordPress does not record which plugin or theme added it.',
	'ix.miss.unknown': '%1$s comes from %2$s, which cannot be tied to a component.',
	'ix.miss.default': '%1$s is a CSS default: nothing on the page declares it.',
	'ix.miss.unread': '%1$s cannot be traced with confidence (%2$s).',

	/* Always shown. */
	'ix.c.nothing': 'Frontend Doctor changed nothing on this page and tested nothing. Removing a declaration may fix this, or break something else.',
	'ix.c.fault': 'Taking part is not being at fault. Which side should change is a design decision.',
	'ix.c.partial': 'These declarations make the mechanism; they may not be all that is involved.',
	'ix.c.intent': 'Whether this is intended cannot be told from the page.',
	'ix.c.state': 'Measured at this moment, as this administrator sees the page: hover, open menus and animations can change it.',
};
