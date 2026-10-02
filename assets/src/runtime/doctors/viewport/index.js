/**
 * Viewport Doctor.
 *
 * Why is this page wider than the viewport, scrolling sideways, or silently
 * cutting content off at the edge? Two rules answer it from one shared
 * measurement - see analysis.js for how the page is measured, attribution.js
 * for how the elements behind it are narrowed down, and rules.js for what is
 * reported and at what severity.
 */

import { createScrollRule, createClippedRule } from './rules.js';

/**
 * Creates the Doctor.
 *
 * @param {Object} strings Strings.
 * @return {Object} The Doctor definition.
 */
export function createViewportDoctor( strings ) {
	return {
		id: 'viewport',
		title: strings.t( 'doctor.viewport' ),
		available: true,
		rules: [ createScrollRule( strings ), createClippedRule( strings ) ],
	};
}
