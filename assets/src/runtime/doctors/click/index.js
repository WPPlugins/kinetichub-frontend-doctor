/**
 * Click Doctor.
 *
 * Why can I see this button, link or control, but clicking it does not work?
 * Answered from the browser's own hit testing and nothing else: which controls
 * are there to be pressed (candidates.js), where a click on each actually lands
 * (reach.js), whether an open modal is taking it on purpose (modal.js), whether
 * scrolling would change that (scroll.js), and which of the two rules owns the
 * answer (rules.js).
 *
 * It diagnoses pointer reachability, not event wiring. It never clicks,
 * dispatches, focuses or changes anything, never instruments a listener, and
 * never claims to know whether a handler exists.
 */

import { createBlockedRule, createNoPointerRule } from './rules.js';

/**
 * Creates the Doctor.
 *
 * @param {Object} strings Strings.
 * @return {Object} The Doctor definition.
 */
export function createClickDoctor( strings ) {
	return {
		id: 'click',
		title: strings.t( 'doctor.click' ),
		available: true,
		rules: [ createBlockedRule( strings ), createNoPointerRule( strings ) ],
	};
}
