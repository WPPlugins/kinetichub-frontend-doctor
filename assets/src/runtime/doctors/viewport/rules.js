/**
 * Viewport Doctor: the two rules.
 *
 *   viewport.scroll    the document is wider than the layout viewport and the
 *                      viewport lets it be scrolled. Always Confirmed: both
 *                      facts come from the browser itself. Critical once the
 *                      excess is material, Warning below that - a page that
 *                      scrolls sideways by 3px is genuinely broken and is
 *                      genuinely reported, but it is not the same thing as a
 *                      component hanging half a screen off the side, and saying
 *                      so in the same word costs the word its meaning.
 *
 *   viewport.clipped   content reaches past a horizontal edge of the page and is
 *                      hidden rather than scrollable. Warning at most, and only
 *                      when something meaningful is actually cut; a Notice with
 *                      Context confidence when only media is cut or the markup
 *                      declares a carousel; nothing at all otherwise.
 *
 * Each rule produces one page-level finding. The elements behind it are
 * evidence inside that finding - ranked, each marked Likely - and never a card
 * of their own: a min-width, a margin and a transform on the same broken
 * component are three reasons for one condition, not three conditions.
 */

import { threshold } from '../../config/thresholds.js';
import { viewportAnalysis, findTextOverflow, OUTCOME } from './analysis.js';
import { attribute, clusterContributors } from './attribution.js';
import { assessClipped, paintState } from './content.js';
import { recommendationFor } from './evidence.js';
import { plainItems } from '../../model/evidence.js';

/** How many ranked contributors one finding carries. A reading limit, not a diagnostic one. */
const MAX_CONTRIBUTORS = 5;

/** How many other elements on the same edge are quoted as also involved. A reading limit. */
const MAX_ALSO = 2;

/** Clipped levels, most serious first. */
const LEVELS = [ 'warning', 'notice', 'none' ];

/**
 * The deterministic ranking.
 *
 *   1. reaches the page's scroll extent (viewport.scroll only)
 *   2. clipped level, warning before notice (viewport.clipped only)
 *   3. how far past the edge, beyond the shared-edge tolerance
 *   4. painted before unpainted
 *   5. document order
 *
 * @param {Object} a         Contributor.
 * @param {Object} b         Contributor.
 * @param {number} tolerance Distances closer than this are equal.
 * @return {number} Sort order.
 */
function rank( a, b, tolerance ) {
	if ( a.reachesExtent !== b.reachesExtent ) {
		return a.reachesExtent ? -1 : 1;
	}

	const level = LEVELS.indexOf( a.level ) - LEVELS.indexOf( b.level );

	if ( level ) {
		return level;
	}

	if ( Math.abs( a.reach - b.reach ) > tolerance ) {
		return b.reach - a.reach;
	}

	if ( a.painted !== b.painted ) {
		return a.painted ? -1 : 1;
	}

	return a.entryIndex - b.entryIndex;
}

/**
 * A contributor as the finding carries it.
 *
 * @param {Object} scan        Scan context.
 * @param {Object} contributor Ranked contributor from attribution.
 * @return {Object} Contributor with identity, confidence and plain evidence.
 */
function toContributor( scan, contributor ) {
	const { identity } = scan;
	const evidence = contributor.evidence;
	const assessment = contributor.assessment || null;
	const rect = contributor.entry ? contributor.entry.rect : scan.geometry.rect( contributor.element );
	const scrollX = scan.context.viewport.scrollX;

	return {
		element: contributor.element,
		// Live, for Show Elements: where the element ran across the page when it
		// was measured, so a drawing can be checked against the page. Never exported.
		extent: { left: rect.left + scrollX, right: rect.right + scrollX },
		identity: identity.of( contributor.element ),
		// Never Confirmed. Geometry proves the element reaches past the edge;
		// only removing it could prove it is why, and a read-only scan does not
		// remove anything.
		confidence: 'likely',
		containerIdentity: contributor.container ? identity.of( contributor.container ) : null,
		css: Object.fromEntries( evidence.items.map( ( item ) => [ item.property, item.value ] ) ),
		evidence: {
			side: contributor.side,
			logicalEdge: contributor.logicalEdge,
			physicalEdge: contributor.physicalEdge,
			outcome: contributor.outcome,
			overhang: Math.round( contributor.overhang * 100 ) / 100,
			reach: Math.round( contributor.reach * 100 ) / 100,
			reachesExtent: !! contributor.reachesExtent,
			kind: evidence.kind,
			items: plainItems( evidence.items ),
			also: contributor.also.slice( 0, MAX_ALSO ).map( ( item ) => ( {
				label: identity.of( item.node.entry.element ).label,
				items: plainItems( item.evidence.items ),
			} ) ),
			siblings: contributor.siblings,
			painted: contributor.painted,
			paintReason: contributor.paintReason,
			recommendation: recommendationFor( evidence ),
			cut: assessment
				? { level: assessment.level, text: assessment.text, interactive: assessment.interactive, media: assessment.media, carousel: assessment.carousel }
				: null,
		},
	};
}

/**
 * A plain copy of the page evidence.
 *
 * @param {Object} page Analysis page facts.
 * @return {Object} Copy.
 */
function exportPage( page ) {
	return {
		...page,
		overflow: { ...page.overflow },
		edges: { start: { ...page.edges.start }, end: { ...page.edges.end } },
	};
}

/**
 * Assembles one page-level finding.
 *
 * @param {Object}        scan         Scan context.
 * @param {Object}        strings      Strings.
 * @param {Object}        analysis     Viewport analysis.
 * @param {string}        outcome      'scroll' or 'clipped'.
 * @param {Array<Object>} contributors Contributors, ranked and exported.
 * @param {Object}        details      Severity, confidence, explanation, attribution, and any extra evidence.
 * @return {Object} Raw finding.
 */
function pageFinding( scan, strings, analysis, outcome, contributors, details ) {
	const primary = contributors[ 0 ] || null;
	const recommendation = primary ? primary.evidence.recommendation : 'unattributed';

	return {
		title: strings.t( 'viewport.' + outcome + '.title' ),
		severity: details.severity,
		confidence: details.confidence,
		element: primary ? primary.element : null,
		identity: primary ? primary.identity : null,
		related: contributors.slice( 1 ).map( ( contributor ) => contributor.element ),
		relatedIdentities: contributors.slice( 1 ).map( ( contributor ) => contributor.identity ),
		contributors,
		explanation: details.explanation,
		recommendation: strings.t( 'recommend.' + recommendation ),
		evidence: {
			outcome,
			attribution: details.attribution,
			found: details.found,
			...( details.evidence || {} ),
			page: exportPage( analysis.page ),
			counts: { ...analysis.counts },
		},
		css: primary ? primary.css : {},
		visualization: primary ? 'boundary' : 'none',
	};
}

/**
 * viewport.scroll
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createScrollRule( strings ) {
	return {
		id: 'viewport.scroll',

		run( scan ) {
			const analysis = viewportAnalysis( scan );

			if ( ! analysis.scroll.reportable ) {
				return [];
			}

			const page = analysis.page;
			const tolerance = threshold( 'rectEpsilonPx' );

			/**
			 * Measures and ranks a set of escapes.
			 *
			 * @param {Array<Object>} escapes Contributors from attribution.
			 * @return {Array<Object>} Ranked contributors, one per container.
			 */
			const settle = ( escapes ) => {
				// Where several elements escape the same container, the one
				// reaching furthest is the one that defines the page's width.
				const clustered = clusterContributors( escapes, ( candidate, current ) => candidate.reach > current.reach + tolerance );

				for ( const contributor of clustered ) {
					const paint = paintState( scan, contributor.entry );

					contributor.reachesExtent = contributor.reach >= page.excess - analysis.epsilon;
					contributor.painted = paint.painted;
					contributor.paintReason = paint.reason;
				}

				return clustered.sort( ( a, b ) => rank( a, b, tolerance ) );
			};

			const escapes = attribute( scan, analysis, analysis.scroll.candidates );

			let found = settle( escapes );

			// Nothing whose box is past the edge accounts for where the document
			// actually ends. Text that cannot wrap overflows its box without
			// widening it, and is the usual answer.
			if ( ! found.length || ! found[ 0 ].reachesExtent ) {
				const text = findTextOverflow( scan, analysis, 'end', OUTCOME.SCROLLS );

				if ( text.length ) {
					found = settle( [ ...escapes, ...attribute( scan, analysis, text ) ] );
				}
			}

			let attribution = 'element';

			if ( ! found.length ) {
				attribution = 'none';
			} else if ( ! found[ 0 ].reachesExtent ) {
				attribution = 'partial';
			}

			const contributors = found.slice( 0, MAX_CONTRIBUTORS ).map( ( contributor ) => toContributor( scan, contributor ) );

			scan.instruments.count( 'viewport.contributors', contributors.length );

			return [
				pageFinding( scan, strings, analysis, 'scroll', contributors, {
					// The condition is Confirmed either way - the browser
					// measured both halves of it. Only how loudly it is stated
					// depends on how much of the page is actually out there.
					severity: analysis.scroll.material ? 'critical' : 'warning',
					confidence: 'confirmed',
					attribution,
					found: found.length,
					evidence: { material: analysis.scroll.material, materialFloor: Math.round( analysis.scroll.materialFloor * 100 ) / 100 },
					explanation:
						strings.t( 'viewport.scroll.explanation', strings.px( page.excess ) ) + ' ' + strings.t( 'viewport.attribution.' + attribution ),
				} ),
			];
		},
	};
}

/**
 * viewport.clipped
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createClippedRule( strings ) {
	return {
		id: 'viewport.clipped',

		run( scan ) {
			const analysis = viewportAnalysis( scan );

			if ( ! analysis.clipped.candidates.length ) {
				return [];
			}

			const tolerance = threshold( 'rectEpsilonPx' );
			const escapes = attribute( scan, analysis, analysis.clipped.candidates );

			for ( const contributor of escapes ) {
				const assessment = assessClipped( scan, analysis, contributor );

				contributor.assessment = assessment;
				contributor.level = assessment.level;
				contributor.painted = assessment.painted;
				contributor.paintReason = assessment.paintReason;
				contributor.reachesExtent = false;
			}

			// A container's representative is whichever of its elements has
			// something meaningful cut - not whichever reaches furthest, which
			// for hidden overflow is usually the one parked entirely offscreen
			// with nothing of it left to see.
			const found = clusterContributors( escapes, ( candidate, current ) => {
				const level = LEVELS.indexOf( candidate.level ) - LEVELS.indexOf( current.level );

				return level ? level < 0 : candidate.overhang > current.overhang + tolerance;
			} );

			const reportable = found.filter( ( contributor ) => 'none' !== contributor.level );

			scan.instruments.count( 'viewport.clippedSuppressed', found.length - reportable.length );

			for ( const contributor of found ) {
				if ( 'none' === contributor.level ) {
					scan.instruments.note( 'viewport.clipped suppressed', {
						label: scan.identity.of( contributor.element ).label,
						overhang: contributor.overhang,
						...contributor.assessment,
					} );
				}
			}

			if ( ! reportable.length ) {
				return [];
			}

			reportable.sort( ( a, b ) => rank( a, b, tolerance ) );

			const warning = 'warning' === reportable[ 0 ].level;
			const contributors = reportable.slice( 0, MAX_CONTRIBUTORS ).map( ( contributor ) => toContributor( scan, contributor ) );

			scan.instruments.count( 'viewport.contributors', contributors.length );

			return [
				pageFinding( scan, strings, analysis, 'clipped', contributors, {
					severity: warning ? 'warning' : 'notice',
					confidence: warning ? 'confirmed' : 'context',
					attribution: 'element',
					found: reportable.length,
					explanation:
						strings.t( warning ? 'viewport.clipped.explanation' : 'viewport.clipped.explanationNotice' ) +
						' ' +
						strings.t( 'viewport.attribution.element' ),
				} ),
			];
		},
	};
}
