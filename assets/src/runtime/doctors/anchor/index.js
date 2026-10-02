/**
 * Anchor Doctor.
 *
 * Why did this in-page link not take me where I expected? It answers from what
 * the browser has already done rather than from what it might do: the address
 * the page is at, the element the browser made `:target`, where that element
 * landed, and what is drawn over the first line there (landing.js, cover.js).
 * And, for every same-page link, whether the page has anywhere native for it
 * to go at all (fragment.js, analysis.js). Two rules, one card each at most
 * per destination (rules.js).
 *
 * It diagnoses native same-document fragment navigation and nothing around it.
 * Viewport Doctor owns the page's width; Sticky Doctor whether a header sticks;
 * Click Doctor whether a link can be clicked; Floating UI whether floating
 * widgets sit on each other. A header that sticks, over a link that clicks,
 * can still hide the section the link opens - that is this Doctor's alone. It
 * declares no precedence over the others: none of their findings is a
 * destination hidden under a header, so none is explained by one.
 *
 * It reads and never writes: no click, no hash, no history entry, no scroll,
 * no focus, no details opened. The scan is a photograph of a landing that has
 * already happened.
 */

import { createObscuredRule, createUnresolvedRule } from './rules.js';

/**
 * Creates the Doctor.
 *
 * @param {Object} strings Strings.
 * @return {Object} The Doctor definition.
 */
export function createAnchorDoctor( strings ) {
	return {
		id: 'anchor',
		title: strings.t( 'doctor.anchor' ),
		available: true,
		rules: [ createObscuredRule( strings ), createUnresolvedRule( strings ) ],
	};
}
