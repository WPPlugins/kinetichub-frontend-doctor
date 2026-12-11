/**
 * Click Doctor: the measurement.
 *
 *   snapshot -> candidates -> eligibility -> visible surfaces -> bounded hit tests
 *
 * and never "every element, hit tested". Candidates come out of the shared
 * snapshot (candidates.js), each is sampled until the browser says a click
 * reaches it (reach.js), and only a control that no sampled point reaches is
 * examined further: whether an open modal has taken it out of the page
 * (modal.js), who is covering it, and whether scrolling would uncover it
 * (scroll.js).
 *
 * Both rules read one result, built once per scan, so a control can only ever
 * be one of: reached, behind a modal, covered, taking no pointer input, or not
 * sampled at all.
 *
 * Nothing here clicks, focuses, dispatches, scrolls or changes a style. The
 * browser is asked where a click *would* land; no click is ever made.
 */

import { discover } from './candidates.js';
import { sample, blockersOf } from './reach.js';
import { coverage } from './scroll.js';
import { modalScope } from './modal.js';

const MEMO_KEY = 'click.analysis';

/**
 * A class name that says the control is disabled on purpose: `disabled`,
 * `is-disabled`, `button--disabled`. Only consulted for pointer-events: none,
 * where it is the author's intent written down.
 */
const DISABLED_CLASS = /(^|[\s_-])disabled(?=$|[\s_-])/i;

/**
 * The analysis for this scan, computed once.
 *
 * A failure is remembered as well as a result, so the second rule to ask gets
 * the same error rather than a second attempt at something that already threw.
 *
 * @param {Object} scan Scan context.
 * @return {Object} The analysis.
 */
export function clickAnalysis( scan ) {
	const memo = scan.memo;

	if ( memo && memo.has( MEMO_KEY ) ) {
		const cached = memo.get( MEMO_KEY );

		if ( cached.error ) {
			throw cached.error;
		}

		return cached.value;
	}

	try {
		const value = analyse( scan );

		if ( memo ) {
			memo.set( MEMO_KEY, { value } );
		}

		return value;
	} catch ( error ) {
		if ( memo ) {
			memo.set( MEMO_KEY, { error } );
		}

		throw error;
	}
}

/**
 * Whether a control that takes no pointer input says it is meant not to.
 *
 * The current page's own link in a menu, and a control whose class says it is
 * disabled, are the two ways authors commonly write that down.
 *
 * @param {Object} candidate The control.
 * @return {boolean} Whether it is marked intentional.
 */
function intentional( candidate ) {
	const current = candidate.element.getAttribute( 'aria-current' );

	if ( current && 'false' !== current ) {
		return true;
	}

	return [ candidate.element, candidate.pointerSource ].some( ( node ) => DISABLED_CLASS.test( node.getAttribute( 'class' ) || '' ) );
}

/**
 * Why Scan stays silent about a control none of whose sampled points reach
 * it, if it does: Inspect element asks, so that it never makes a fault out of
 * something Scan leaves out on purpose (1.1.0 M4b).
 *
 * @param {Object} scan      Scan context.
 * @param {Object} candidate The control: element, entry.rect, clip.visibleRect,
 *                           noPointer and pointerSource.
 * @param {Object} result    Its sampling.
 * @return {string|null} 'intended', 'modal', 'scroll', or null when Scan reports it.
 */
export function quietReason( scan, candidate, result ) {
	if ( candidate.noPointer ) {
		return intentional( candidate ) ? 'intended' : null;
	}

	if ( modalScope( scan ).behind( candidate, result ) ) {
		return 'modal';
	}

	return coverage( scan, candidate, result, new Map() ).permanent ? null : 'scroll';
}

/**
 * Does the work.
 *
 * @param {Object} scan Scan context.
 * @return {Object} Verdicts and counts.
 */
function analyse( scan ) {
	const { snapshot, geometry, instruments } = scan;

	instruments.start( 'click:analysis' );

	const counts = {
		discovered: 0,
		disabled: 0,
		inert: 0,
		behindModal: 0,
		behindAriaModal: 0,
		hidden: 0,
		transparent: 0,
		offscreen: 0,
		tooSmall: 0,
		eligible: 0,
		reached: 0,
		partial: 0,
		offSurface: 0,
		covered: 0,
		scrolledUnder: 0,
		noPointer: 0,
		intentional: 0,
	};

	const candidates = discover( scan, counts );
	const modals = modalScope( scan );
	const pins = new Map();
	const verdicts = [];

	/**
	 * A snapshot rectangle where there is one.
	 *
	 * @param {Element} element Element.
	 * @return {Object} Rectangle.
	 */
	const rectOf = ( element ) => {
		const found = snapshot.for( element );

		return found ? found.rect : geometry.rect( element );
	};

	for ( const candidate of candidates ) {
		const result = sample( scan, candidate );

		if ( result.reached ) {
			counts.reached++;

			if ( result.blocked.length ) {
				counts.partial++;
			}

			continue;
		}

		if ( result.blocked.length ) {
			// Behind an open custom modal, which takes its clicks on purpose.
			if ( modals.behind( candidate, result ) ) {
				counts.behindAriaModal++;
				continue;
			}

			const cover = coverage( scan, candidate, result, pins );

			if ( ! cover.permanent ) {
				counts.scrolledUnder++;
				instruments.note( 'click control is only scrolled under a layer', { label: scan.identity.of( candidate.element ).label } );
				continue;
			}

			counts.covered++;
			verdicts.push( { rule: 'click.blocked', candidate, result, cover, blockers: blockersOf( scan, result, candidate.element, rectOf ) } );
			continue;
		}

		if ( candidate.noPointer && result.passed.length ) {
			if ( intentional( candidate ) ) {
				counts.intentional++;
				continue;
			}

			counts.noPointer++;
			verdicts.push( { rule: 'click.no-pointer', candidate, result } );
			continue;
		}

		// No sampled point was on the control at all: clipped to nothing that
		// hit testing can find, or hit-testable nowhere that was visible.
		counts.offSurface++;
	}

	for ( const [ name, value ] of Object.entries( counts ) ) {
		instruments.count( 'click.' + name, value );
	}

	instruments.stop( 'click:analysis' );

	return { verdicts, counts, pins };
}
