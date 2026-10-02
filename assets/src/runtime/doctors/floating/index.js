/**
 * Floating UI Inspector.
 *
 * Why are these floating buttons, bars and widgets on top of each other? It
 * answers from the browser: which fixed elements are really pinned to the
 * viewport and which independent component each belongs to (components.js),
 * where their surfaces touch and how much of one the other takes at each point
 * (overlap.js, analysis.js), and one card per crowded spot (rules.js).
 *
 * It diagnoses floating components against each other. Page content under a
 * header, a cookie banner or a modal is how those are meant to work, and is
 * not reported; Viewport Doctor owns the page's width, Sticky Doctor whether
 * sticky works, and Click Doctor whether a single control can be clicked.
 *
 * One problem, one card. When a floating component covers another one, Click
 * Doctor also finds the controls inside it that no click reaches, naming the
 * component on top. That is the same collision seen from one control, so the
 * precedence policy below keeps the component-level card and records Click's
 * as explained by it. The policy runs in the arbiter, after every Doctor has
 * finished: if Floating UI fails, there is nothing for it to explain with, and
 * Click's finding stands.
 */

import { createCollisionRule } from './rules.js';

/**
 * Whether a floating collision fully explains a blocked-control finding.
 *
 * Every control in it is inside one covered component, and everything it
 * names as receiving the click is part of - or wrapped around - a component
 * the same finding says is on top of that one.
 *
 * @param {Object} collision A floating.collision finding.
 * @param {Object} blocked   A click.blocked finding.
 * @return {boolean} Whether it does.
 */
function explains( collision, blocked ) {
	return blocked.contributors.every( ( control ) =>
		collision.contributors.some(
			( covered ) =>
				covered.root.contains( control.element ) &&
				blocked.related.every( ( blocker ) => covered.coverers.some( ( coverer ) => coverer.root.contains( blocker ) || blocker.contains( coverer.root ) ) )
		)
	);
}

/**
 * The precedence policy: a blocked control inside a covered floating component
 * is reported once, as the collision.
 *
 * @param {Array<Object>} findings Every normalised finding.
 * @return {Array<Object>} { id, by, reason } for each finding to drop.
 */
export function floatingExplainsClick( findings ) {
	const collisions = findings.filter( ( finding ) => 'floating.collision' === finding.ruleId );
	const decisions = [];

	if ( ! collisions.length ) {
		return decisions;
	}

	for ( const finding of findings ) {
		if ( 'click.blocked' !== finding.ruleId ) {
			continue;
		}

		const by = collisions.find( ( collision ) => explains( collision, finding ) );

		if ( by ) {
			decisions.push( { id: finding.id, by: by.id, reason: 'explained by ' + by.id } );
		}
	}

	return decisions;
}

/**
 * Creates the Doctor.
 *
 * @param {Object} strings Strings.
 * @return {Object} The Doctor definition.
 */
export function createFloatingDoctor( strings ) {
	return {
		id: 'floating',
		title: strings.t( 'doctor.floating' ),
		available: true,
		rules: [ createCollisionRule( strings ) ],
		policies: [ { name: 'floating-explains-click', decide: floatingExplainsClick } ],
	};
}
