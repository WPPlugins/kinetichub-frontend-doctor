/**
 * Viewport Doctor.
 *
 * Why is this page wider than the viewport, scrolling sideways, or silently
 * cutting content off at the edge? Two rules answer it from one shared
 * measurement - see analysis.js for how the page is measured, attribution.js
 * for how the elements behind it are narrowed down, and rules.js for what is
 * reported and at what severity. A third, lock.js, asks the other question
 * about the page's scrolling: is it turned off with no dialog open?
 */

import { createScrollRule, createClippedRule } from './rules.js';
import { createLockRule } from './lock.js';
import { viewportAnalysis, OUTCOME } from './analysis.js';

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
		rules: [ createScrollRule( strings ), createClippedRule( strings ), createLockRule( strings ) ],

		/**
		 * Hidden sideways overflow, as a page fact rather than a finding
		 * (1.1.0 M4e, R8): how far content reaches past the edge where the
		 * page hides it, and where the page hides it. The same memoised
		 * analysis the rules read, so it costs nothing more. Whether anything
		 * is actually cut is viewport.clipped's question, not this one.
		 *
		 * @param {Object} scan Scan context.
		 * @return {Object} { excess, reach, count, source, scrollable }.
		 */
		facts( scan ) {
			const { page, clipped } = viewportAnalysis( scan );
			const hidden = clipped.candidates.filter( ( item ) => OUTCOME.UNREACHABLE !== item.outcome );

			return {
				excess: page.excess,
				reach: Math.round( Math.max( 0, ...hidden.map( ( item ) => item.overhang ) ) ),
				count: hidden.length,
				source: page.overflow.source,
				scrollable: page.overflow.scrollable,
			};
		},
	};
}
