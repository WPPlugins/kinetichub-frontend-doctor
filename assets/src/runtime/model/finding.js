/**
 * The normalised finding.
 *
 * Every Doctor produces these and nothing else, which is what lets the panel,
 * the overlay and the arbiter be written once. The shape is frozen during
 * Foundation deliberately: the five Doctors are going to be built one at a
 * time, and a model that drifts while that happens is a model that ends up
 * describing whichever check was written last.
 *
 * Two properties are worth naming.
 *
 * A finding holds a live DOM node, because during one scan session that node is
 * the authority - it is what gets highlighted and re-measured, and no selector
 * round-trip can be as correct. It follows that a finding must never be
 * serialised whole. `toExport()` is the copy-safe projection, and it is the
 * only thing that should ever reach a clipboard, a log or a text file.
 *
 * A finding carries two explanations. The simple one is for the person who
 * knows their site is broken and does not know CSS; the technical one is for
 * the person who will fix it. Writing one and hoping it serves both is how
 * diagnostic tools end up patronising one reader and useless to the other.
 *
 * Severity and confidence use the product's own words. Confidence describes the
 * page-level condition; the elements believed to be involved carry a confidence
 * of their own in `contributors`, because "this page scrolls sideways" can be
 * Confirmed while "this element is why" is only ever Likely. The Foundation
 * names (major, minor, info; high, medium, low) are still accepted and are
 * normalised on the way in.
 */

import { assert } from '../core/assert.js';

/** Severity, most serious first. */
export const SEVERITY = [ 'critical', 'warning', 'notice' ];

/**
 * How sure the rule is about the condition it reports. Precision before recall:
 * `context` is information the reader may want, not a claim that something is
 * wrong.
 */
export const CONFIDENCE = [ 'confirmed', 'likely', 'context' ];

/** Foundation vocabulary, accepted and normalised. */
const SEVERITY_ALIASES = { major: 'warning', minor: 'notice', info: 'notice' };

/** Foundation vocabulary, accepted and normalised. */
const CONFIDENCE_ALIASES = { high: 'confirmed', medium: 'likely', low: 'context' };

/** How the overlay should draw the finding. */
export const VISUALIZATION = [ 'none', 'outline', 'rect', 'point', 'chain', 'boundary' ];

/**
 * The product's Doctors, in the order it presents them. Findings that nothing
 * else separates are presented in this order, never in the order the Doctors
 * happened to run in.
 */
export const DOCTORS = [ 'viewport', 'sticky', 'click', 'floating', 'anchor' ];

let sequence = 0;

/**
 * A severity in the current vocabulary.
 *
 * @param {string} value Severity as given.
 * @return {string} Normalised severity.
 */
export function normaliseSeverity( value ) {
	return SEVERITY_ALIASES[ value ] || value;
}

/**
 * A confidence in the current vocabulary.
 *
 * @param {string} value Confidence as given.
 * @return {string} Normalised confidence.
 */
export function normaliseConfidence( value ) {
	return CONFIDENCE_ALIASES[ value ] || value;
}

/**
 * A plain identity, safe to export.
 *
 * @param {Object|null} identity Identity from the identity service.
 * @return {Object|null} Label and selector.
 */
function exportIdentity( identity ) {
	return identity ? { label: identity.label, selector: identity.selector } : null;
}

/**
 * Builds a normalised finding.
 *
 * @param {Object} input Raw finding from a rule.
 * @return {Object} The finding.
 */
export function createFinding( input ) {
	assert( input && input.doctor, 'finding: doctor is required' );
	assert( input && input.ruleId, 'finding: ruleId is required' );
	assert( input && input.title, 'finding: title is required' );

	const severity = normaliseSeverity( input.severity );
	const confidence = normaliseConfidence( input.confidence );

	assert( SEVERITY.indexOf( severity ) !== -1, 'finding: unknown severity ' + input.severity );
	assert( CONFIDENCE.indexOf( confidence ) !== -1, 'finding: unknown confidence ' + input.confidence );

	const contributors = ( input.contributors || [] ).map( ( contributor ) => {
		const normalised = { ...contributor, confidence: normaliseConfidence( contributor.confidence ) };

		assert( CONFIDENCE.indexOf( normalised.confidence ) !== -1, 'finding: unknown contributor confidence ' + contributor.confidence );

		return normalised;
	} );

	sequence++;

	const finding = {
		id: 'khfd-' + sequence,
		doctor: input.doctor,
		ruleId: input.ruleId,
		title: input.title,
		severity,
		confidence,

		/** The live element this finding is about. Never serialised. */
		element: input.element || null,
		/** Other live elements involved - a clipping ancestor, an obstruction. */
		related: input.related ? input.related.slice() : [],
		/** Readable identity, produced by the identity service. */
		identity: input.identity || null,
		/** Identities for the related elements, in the same order. */
		relatedIdentities: input.relatedIdentities ? input.relatedIdentities.slice() : [],

		/**
		 * The elements believed to be involved, ranked, each with its own
		 * confidence and evidence. `element` is the first of them when there is
		 * one. Live nodes inside; never serialised.
		 */
		contributors,

		/** For the reader who wants to know what is wrong. */
		explanation: input.explanation || '',
		/** For the reader who is going to fix it. */
		technical: input.technical || '',
		/** What to do about it. */
		recommendation: input.recommendation || '',

		/** Structured measurements the rule based its decision on. */
		evidence: input.evidence || {},
		/** The computed values that matter here, as strings, for quoting back. */
		css: input.css || {},

		visualization: input.visualization || 'outline',

		/**
		 * The copy-safe projection.
		 *
		 * @return {Object} A plain object with no DOM references in it.
		 */
		toExport() {
			return {
				id: this.id,
				doctor: this.doctor,
				ruleId: this.ruleId,
				title: this.title,
				severity: this.severity,
				confidence: this.confidence,
				element: exportIdentity( this.identity ),
				related: this.relatedIdentities.map( exportIdentity ),
				contributors: this.contributors.map( ( contributor ) => ( {
					element: exportIdentity( contributor.identity ),
					confidence: contributor.confidence,
					evidence: contributor.evidence || {},
					container: exportIdentity( contributor.containerIdentity || null ),
				} ) ),
				explanation: this.explanation,
				technical: this.technical,
				recommendation: this.recommendation,
				evidence: this.evidence,
				css: this.css,
			};
		},
	};

	assert( VISUALIZATION.indexOf( finding.visualization ) !== -1, 'finding: unknown visualization ' + finding.visualization );

	return finding;
}

/**
 * Resets the id sequence. Tests only; a session never needs it.
 */
export function resetFindingIds() {
	sequence = 0;
}

/**
 * Sort order: most serious first, then most confident, then document order -
 * and then, for findings that share an element or have none, the product's
 * Doctor order and the rule.
 *
 * Every step is a key the findings themselves carry, so the order is total and
 * does not depend on which Doctor ran first. A page-level finding with no
 * element - an overflow only a pseudo-element explains - comes after the ones
 * that name something on the page: comparing it as "equal" to every one of
 * them left its place to the order the Doctors ran in (INT-ORDER-02).
 *
 * @param {Object} a First finding.
 * @param {Object} b Second finding.
 * @return {number} Comparison result.
 */
export function compareFindings( a, b ) {
	const severity = SEVERITY.indexOf( a.severity ) - SEVERITY.indexOf( b.severity );

	if ( severity ) {
		return severity;
	}

	const confidence = CONFIDENCE.indexOf( a.confidence ) - CONFIDENCE.indexOf( b.confidence );

	if ( confidence ) {
		return confidence;
	}

	if ( !! a.element !== !! b.element ) {
		return a.element ? -1 : 1;
	}

	if ( a.element && a.element !== b.element && a.element.compareDocumentPosition ) {
		return a.element.compareDocumentPosition( b.element ) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
	}

	const rank = ( finding ) => DOCTORS.indexOf( finding.doctor ) + 1 || DOCTORS.length + 1;

	return rank( a ) - rank( b ) || ( a.ruleId < b.ruleId ? -1 : Number( a.ruleId > b.ruleId ) );
}
