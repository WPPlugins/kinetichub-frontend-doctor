/**
 * Sticky Doctor: the three rules, and the single decision behind them.
 *
 *   sticky.no-inset            the browser was given no threshold to hold the
 *                              element at, on either axis. Confirmed, because
 *                              the prerequisite is observably absent and an
 *                              element in that state was measured never moving.
 *
 *   sticky.scroll-constraint   the element sticks to an ancestor rather than to
 *                              the page, and that ancestor cannot scroll. This
 *                              is the finding this Doctor exists for: it is the
 *                              common WordPress failure, it names the element
 *                              responsible, and it is Confirmed because the
 *                              browser reports the scroll range itself.
 *
 *   sticky.no-travel           the element sticks to something that does move,
 *                              and has a threshold, but the box holding it
 *                              leaves too little room to go anywhere.
 *
 * They are written as three rules because they are three different things to
 * tell somebody, and they run as one decision because an element has only one
 * reason it is not sticking. `classify()` picks the first that applies, in that
 * order, and the rules report what it picked. A wrapper with no scroll range
 * containing an element with no room would otherwise produce two cards saying
 * the same thing in different words, and the reader would have to work out that
 * it was one problem.
 *
 * What is deliberately not a rule: an ancestor with `transform`, an ancestor
 * with `overflow: clip`, an ancestor with `contain: paint`, a nested scroll
 * container that works, an element that has not reached its threshold yet, and
 * an element that is merely large. Each was measured sticking correctly, and
 * each is a diagnosis this Doctor could plausibly have shipped and would have
 * been wrong about. See docs/sticky-doctor.md.
 */

import { threshold } from '../../config/thresholds.js';
import { stickyAnalysis } from './analysis.js';
import { stickyCss, constraintCss, recommendationFor } from './evidence.js';
import { stickyAncestor } from './ancestor.js';
import { px, named, plainItems } from '../../model/evidence.js';

/** How many other sticky elements sharing one constraint are named on a card. A reading limit. */
const MAX_ALSO = 3;

/**
 * Which rule owns this candidate, if any.
 *
 * @param {Object} candidate The analysed candidate.
 * @return {Object|null} The verdict, or null when nothing is wrong.
 */
export function classify( candidate ) {
	// -------------------------------------------------------- no threshold
	if ( ! candidate.hasInset ) {
		return { rule: 'sticky.no-inset', severity: 'warning', confidence: 'confirmed' };
	}

	const best = candidate.travel.best;

	if ( ! best ) {
		return null;
	}

	const minRange = threshold( 'minScrollRangePx' );

	// ------------------------------------------------- the scroll context
	// Asked per axis the author actually used, so a sticky column with a
	// horizontal offset is judged on horizontal scrolling and is not faulted
	// for a container that happens not to scroll vertically.
	if ( candidate.travel.axes.every( ( axis ) => axis.scrollRange < minRange ) ) {
		// Which element cannot move decides whether this is worth saying at
		// all. An ancestor that turned out to be the scroll context is a
		// surprise worth reporting, and naming it is the finding. The viewport
		// is not: a page that is one screen tall does not scroll, every sticky
		// element on it stays where it is, and none of that is a fault in the
		// element or something its author should be told to fix.
		if ( 'element' === candidate.scrollport.kind ) {
			return { rule: 'sticky.scroll-constraint', severity: 'warning', confidence: 'confirmed' };
		}

		return null;
	}

	// ------------------------------------------------------------- no room
	if ( best.capacity < minRange ) {
		// The two bounds are both measured and neither can be exceeded, so a
		// capacity that rounds to nothing is a geometric impossibility rather
		// than an opinion about what a visitor would notice.
		return { rule: 'sticky.no-travel', severity: 'warning', confidence: 'confirmed', zero: true };
	}

	if ( best.capacity < threshold( 'stickyTravelPx' ) ) {
		// It does move. The claim is only that nobody can tell, and that is a
		// judgement about people rather than a measurement of the browser.
		return { rule: 'sticky.no-travel', severity: 'warning', confidence: 'likely', zero: false };
	}

	return null;
}

/**
 * Groups candidates by the rule that owns them, deduplicating as it goes.
 *
 * Two sticky elements can be two separate problems - a header and a sidebar
 * with nothing to do with each other - and must both be reported. A wrapper and
 * the control inside it, both sticky, both held by the same ancestor, are one
 * problem described twice. The difference is deterministic: same rule, same
 * constraining element, and one contains the other. The outer one is kept,
 * because it is the component the reader recognises, and the inner one is
 * carried on its card rather than discarded silently.
 *
 * @param {Object} scan       Scan context.
 * @param {Array}  reported   Candidates with a verdict.
 * @return {Array<Object>} Owners, each with the candidates it absorbed.
 */
function deduplicate( scan, reported ) {
	const owners = [];

	for ( const item of reported ) {
		const twin = owners.find(
			( owner ) =>
				owner.verdict.rule === item.verdict.rule &&
				constraintOf( owner.candidate ) === constraintOf( item.candidate ) &&
				( scan.ancestors.contains( owner.candidate.element, item.candidate.element ) ||
					scan.ancestors.contains( item.candidate.element, owner.candidate.element ) )
		);

		if ( ! twin ) {
			owners.push( { ...item, also: [] } );
			continue;
		}

		scan.instruments.count( 'sticky.deduplicated' );

		// Whichever is nearer the constraint owns the finding.
		if ( scan.ancestors.contains( item.candidate.element, twin.candidate.element ) ) {
			twin.also.push( twin.candidate );
			twin.candidate = item.candidate;
			twin.verdict = item.verdict;
		} else {
			twin.also.push( item.candidate );
		}
	}

	return owners;
}

/**
 * The element a candidate is constrained by, if any. The dedup key.
 *
 * @param {Object} candidate The analysed candidate.
 * @return {Element|null} The constraining element.
 */
function constraintOf( candidate ) {
	return 'element' === candidate.scrollport.kind ? candidate.scrollport.element : null;
}

/**
 * Assembles one finding for one sticky element.
 *
 * @param {Object} scan    Scan context.
 * @param {Object} strings Strings.
 * @param {Object} owner   The candidate, its verdict and anything it absorbed.
 * @return {Object} Raw finding.
 */
function stickyFinding( scan, strings, owner ) {
	const { candidate, verdict } = owner;
	const { identity } = scan;
	const rule = verdict.rule;
	const best = candidate.travel.best;
	const constraint = constraintOf( candidate );
	const css = stickyCss( candidate, rule );
	const constraintItems = constraintCss( candidate );
	const ancestor = 'sticky.no-travel' === rule ? stickyAncestor( scan, candidate ) : null;
	const recommendation = ancestor ? 'stickyAncestor' : recommendationFor( candidate, rule );

	// Which sentence the reader sees first. It says what is happening, in the
	// words somebody would use about their own site, and never names a CSS
	// property: the property is two clicks away in Technical details, where the
	// person who wants it will look for it.
	let explanation;

	if ( 'sticky.no-inset' === rule ) {
		explanation = strings.t( 'sticky.noInset.explanation' );
	} else if ( 'sticky.scroll-constraint' === rule ) {
		explanation = strings.t( 'sticky.constraint.explanation', identity.of( constraint ).label );
	} else {
		explanation = strings.t( verdict.zero ? 'sticky.noTravel.explanationZero' : 'sticky.noTravel.explanation', strings.px( best.capacity ) );
	}

	const related = [];
	const relatedIdentities = [];

	if ( constraint ) {
		related.push( constraint );
		relatedIdentities.push( identity.of( constraint ) );
	} else if ( candidate.containingBlock.element && 'sticky.no-travel' === rule ) {
		// With no constraining scroll container, the box that holds the element
		// is the thing worth showing beside it.
		related.push( candidate.containingBlock.element );
		relatedIdentities.push( identity.of( candidate.containingBlock.element ) );
	}

	const size = ( rect ) => ( { width: rect.width, height: rect.height } );
	const holder = related.length ? ( scan.snapshot.for( related[ 0 ] ) || { rect: scan.geometry.rect( related[ 0 ] ) } ).rect : null;

	return {
		title: strings.t( 'sticky.' + titleKey( rule ) + '.title' ),
		severity: verdict.severity,
		confidence: verdict.confidence,
		element: candidate.element,
		identity: identity.of( candidate.element ),
		related,
		relatedIdentities,
		// One sticky element, one reason. The contributor list exists so the
		// panel and the overlay can be written once for every Doctor; here it
		// always holds exactly the element the finding is about.
		contributors: [
			{
				element: candidate.element,
				// Live, for Show Elements: the sizes the scan measured, so a
				// drawing can be checked against the page. Never exported.
				measured: { element: size( candidate.entry.rect ), holder: holder ? size( holder ) : null },
				identity: identity.of( candidate.element ),
				confidence: verdict.confidence,
				containerIdentity: related.length ? relatedIdentities[ 0 ] : null,
				css: Object.fromEntries( css.map( ( item ) => [ item.property, item.value ] ) ),
				evidence: {
					rule,
					items: plainItems( css ),
					constraintItems: plainItems( constraintItems ),
					recommendation,
				},
			},
		],
		explanation,
		recommendation: strings.t( 'recommend.' + recommendation ),
		evidence: {
			rule,
			insets: { ...candidate.insets },
			axes: candidate.travel.axes.map( ( axis ) => ( {
				axis: axis.axis,
				physical: axis.physical,
				inset: axis.inset,
				insetEdge: axis.insetEdge,
				elementExtent: px( axis.elementExtent ),
				containerExtent: px( axis.containerExtent ),
				room: px( axis.room ),
				scrollRange: px( axis.scrollRange ),
				capacity: px( axis.capacity ),
			} ) ),
			best: best
				? { axis: best.axis, physical: best.physical, capacity: px( best.capacity ), room: px( best.room ), scrollRange: px( best.scrollRange ) }
				: null,
			// Names only: evidence is what the export carries (model/evidence.js).
			scrollContext: {
				kind: candidate.scrollport.kind,
				identity: constraint ? named( identity.of( constraint ) ) : null,
				scrollRangeX: px( candidate.scrollport.scrollRangeX ),
				scrollRangeY: px( candidate.scrollport.scrollRangeY ),
				items: plainItems( constraintItems ),
			},
			containingBlock: candidate.containingBlock.element
				? { identity: named( identity.of( candidate.containingBlock.element ) ), scrollable: candidate.containingBlock.scrollable }
				: null,
			// Context, never a defect. A sticky element inside a panel that
			// genuinely scrolls is a design; it is recorded because when
			// something else is wrong, knowing there are two scroll contexts in
			// play is usually the thing that explains it.
			nested: candidate.nested ? { identity: named( identity.of( candidate.nested.element ) ) } : null,
			// Measured, offered as something to test: the nearest box above the
			// element that would have room if it carried the offset instead.
			ancestor: ancestor
				? {
						identity: named( identity.of( ancestor.element ) ),
						holder: ancestor.holder ? named( identity.of( ancestor.holder ) ) : null,
						capacity: px( ancestor.capacity ),
						edge: best.insetEdge,
						inset: best.inset,
				  }
				: null,
			also: owner.also.slice( 0, MAX_ALSO ).map( ( item ) => ( { label: identity.of( item.element ).label } ) ),
			adminBar: scan.context.adminBar.present ? { offset: px( scan.context.adminBar.offset ) } : null,
			viewport: { width: scan.context.viewport.width, height: scan.context.viewport.height },
			direction: scan.context.direction,
			writingMode: scan.context.writingMode,
			devicePixelRatio: scan.context.devicePixelRatio,
		},
		css: Object.fromEntries( css.map( ( item ) => [ item.property, item.value ] ) ),
		visualization: 'chain',
	};
}

/**
 * The strings key stem for a rule.
 *
 * @param {string} rule Rule id.
 * @return {string} Key stem.
 */
function titleKey( rule ) {
	if ( 'sticky.no-inset' === rule ) {
		return 'noInset';
	}

	return 'sticky.scroll-constraint' === rule ? 'constraint' : 'noTravel';
}

/**
 * Builds one rule.
 *
 * Each rule runs the shared analysis, takes the candidates the shared
 * classification assigned to it, and reports those. The analysis and the
 * classification happen once per scan however many rules ask for them.
 *
 * @param {string} id      Rule id.
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
function createRule( id, strings ) {
	return {
		id,

		run( scan ) {
			const owners = ownersFor( scan );

			return owners.filter( ( owner ) => owner.verdict.rule === id ).map( ( owner ) => stickyFinding( scan, strings, owner ) );
		},
	};
}

const OWNERS_KEY = 'sticky.owners';

/**
 * Every candidate that has a verdict, classified and deduplicated, once.
 *
 * @param {Object} scan Scan context.
 * @return {Array<Object>} Owners.
 */
function ownersFor( scan ) {
	if ( scan.memo && scan.memo.has( OWNERS_KEY ) ) {
		return scan.memo.get( OWNERS_KEY );
	}

	const analysis = stickyAnalysis( scan );
	const reported = [];

	for ( const candidate of analysis.candidates ) {
		const verdict = classify( candidate );

		if ( ! verdict ) {
			scan.instruments.note( 'sticky candidate is fine', {
				label: scan.identity.of( candidate.element ).label,
				scrollport: candidate.scrollport.kind,
				capacity: candidate.travel.best ? px( candidate.travel.best.capacity ) : null,
			} );
			continue;
		}

		reported.push( { candidate, verdict } );
	}

	const owners = deduplicate( scan, reported );

	scan.instruments.count( 'sticky.reported', owners.length );

	if ( scan.memo ) {
		scan.memo.set( OWNERS_KEY, owners );
	}

	return owners;
}

/**
 * sticky.no-inset
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createNoInsetRule( strings ) {
	return createRule( 'sticky.no-inset', strings );
}

/**
 * sticky.scroll-constraint
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createScrollConstraintRule( strings ) {
	return createRule( 'sticky.scroll-constraint', strings );
}

/**
 * sticky.no-travel
 *
 * @param {Object} strings Strings.
 * @return {Object} The rule.
 */
export function createNoTravelRule( strings ) {
	return createRule( 'sticky.no-travel', strings );
}
