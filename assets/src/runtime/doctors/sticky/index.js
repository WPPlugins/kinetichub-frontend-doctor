/**
 * Sticky Doctor.
 *
 * Why is this sticky element not sticking where I expected? Three rules answer
 * it from one shared measurement - see analysis.js for what is measured about
 * each sticky element, travel.js for how far one can actually move, and rules.js
 * for which of the three owns a given element and why only one of them ever
 * does.
 */

import { createNoInsetRule, createScrollConstraintRule, createNoTravelRule } from './rules.js';

/**
 * Creates the Doctor.
 *
 * @param {Object} strings Strings.
 * @return {Object} The Doctor definition.
 */
export function createStickyDoctor( strings ) {
	return {
		id: 'sticky',
		title: strings.t( 'doctor.sticky' ),
		available: true,
		rules: [ createNoInsetRule( strings ), createScrollConstraintRule( strings ), createNoTravelRule( strings ) ],
	};
}
