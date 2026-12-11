/**
 * The calibrated threshold contract.
 *
 * Every number a diagnostic uses to decide something lives here, once, with the
 * fixtures that justify it named alongside it. A threshold that no fixture
 * validates is a number somebody guessed, and the contract test refuses to let
 * one exist quietly.
 *
 * `status` is the honest part. `provisional` means the value is a reasonable
 * starting point that no rule has yet been calibrated against; `calibrated`
 * means fixtures measured the behaviour on both sides of the value and it is
 * the one they agree on. Saying which is more useful than a confident number
 * with nothing behind it.
 */

/**
 * Freezes the registry and checks its shape.
 *
 * @param {Object} table Threshold definitions.
 * @return {Object} The frozen registry.
 */
function define( table ) {
	for ( const [ name, entry ] of Object.entries( table ) ) {
		entry.name = name;
		Object.freeze( entry.fixtures );
		Object.freeze( entry );
	}

	return Object.freeze( table );
}

export const THRESHOLDS = define( {
	/**
	 * Below this, a measured overflow is layout noise rather than a defect.
	 *
	 * Sub-pixel geometry is normal: a rectangle that ends at 1280.4 against a
	 * 1280 wide viewport is a rounding artefact of a percentage width, not an
	 * element hanging off the side of the page. Reporting one as a finding is
	 * the fastest way to teach somebody that this plugin cries wolf.
	 *
	 * Calibrated against the browser's own rounding. documentElement.scrollWidth
	 * rounds an overhang to the nearest pixel, half up, identically at device
	 * pixel ratios 1, 1.1, 1.25, 1.5, 1.75, 2 and 3: an overhang of 0.5px to
	 * 1.49px reads as 1px of scroll, a genuine 1.5px overhang as 2px. So a page
	 * excess of 1px is indistinguishable from rounding and 2px is not, and an
	 * element overhang above 1px is what every reportable excess requires.
	 */
	overflowEpsilonPx: {
		value: 1,
		unit: 'px',
		status: 'calibrated',
		why: 'scrollWidth rounds overhangs of 0.5px to 1.49px up to 1px of scroll at every device pixel ratio measured; 1px of excess is rounding, 2px is a real overhang.',
		fixtures: [ 'GEO-LTR-INLINE-END', 'GEO-RTL-INLINE-START', 'GEO-CLIENTWIDTH-BASIS', 'VP-ROUND-TT', 'VN-02', 'V-11' ],
	},

	/**
	 * Tolerance when two rectangles are compared for equality or containment.
	 *
	 * Device pixel ratio, transforms and the browser's own rounding make exact
	 * equality between two independently measured rectangles unavailable.
	 *
	 * Calibrated for shared edges: a child that ends exactly where its parent's
	 * content box ends - a flex item stretched by its content, a block filling
	 * its container, a table's last cell - was measured doing so within 0.01px
	 * (layout units are 1/64px), while a child that genuinely sticks out of its
	 * parent does so by whole pixels.
	 */
	rectEpsilonPx: {
		value: 0.5,
		unit: 'px',
		status: 'calibrated',
		why: 'Boxes that share an edge agree within 0.01px; boxes that do not differ by whole pixels. Half a pixel separates the two without depending on either.',
		fixtures: [ 'CLIP-CHAIN-01', 'OVERLAY-ALIGN-01', 'VP-EDGE-TT', 'V-07', 'VR-04', 'F-04' ],
	},

	/**
	 * The smallest horizontal excess that is worth calling Critical, in pixels.
	 *
	 * This is a severity floor, not a reportability floor. A page that scrolls
	 * sideways by 3px is genuinely broken and is genuinely reported - the
	 * condition is Confirmed either way, because the browser measured it. What
	 * 3px is not is *Critical*: nothing has been pushed out of reach, no line of
	 * text has moved off the screen, and calling it the same word as a component
	 * hanging 200px off the side teaches people to stop reading the word.
	 *
	 * 16px is where the excess becomes something a visitor meets rather than
	 * something a developer measures: a body line's worth of inline space, and
	 * the smallest slip that can carry a whole word or a tap target past the
	 * edge. The paired fixtures measure both sides of it at a 390px viewport -
	 * 15px stays Warning, 16px promotes - so the boundary is pinned rather than
	 * described.
	 *
	 * It is a floor, not the whole rule: `materialOverflowRatio` takes over at
	 * widths where 16px is invisible.
	 */
	materialOverflowPx: {
		value: 16,
		unit: 'px',
		status: 'calibrated',
		why: 'A product severity floor with fixtures on both sides of it: at a 390px viewport 15px of real scroll is Warning and 16px is Critical.',
		fixtures: [ 'VS-01', 'VS-02', 'VS-03', 'VS-04', 'VS-07', 'VS-08', 'V-09' ],
	},

	/**
	 * The same severity floor as a share of the layout viewport width.
	 *
	 * 16px against a 390px phone is 4% of the screen and obvious. 16px against a
	 * 1440px desktop is a hairline nobody will ever see, and promoting it to
	 * Critical would make the most serious word in the product mean nothing at
	 * the width most sites are designed at. So the floor is whichever is larger:
	 * the absolute one, or this share of the current canonical layout viewport.
	 *
	 * 4% keeps the phone case exactly where the absolute floor already put it -
	 * 4% of 390px is 15.6px - so the two agree at the narrow end and the
	 * proportional one takes over as the viewport grows: ~51px at 1280,
	 * ~58px at 1440. The desktop pair measures both sides of that.
	 */
	materialOverflowRatio: {
		value: 0.04,
		unit: 'fraction of the layout viewport width',
		status: 'calibrated',
		why: 'The absolute floor is 4% of a 390px viewport, so this is the same judgement carried to wider screens: at 1280px it requires ~51px, and the fixtures measure 24px as Warning and 64px as Critical there.',
		fixtures: [ 'VS-05', 'VS-06', 'V-09' ],
	},

	/**
	 * The travel a scroll container needs before it counts as scrollable.
	 *
	 * This is the number that separates "an ancestor that scrolls" from "an
	 * ancestor that is technically a scroll container and cannot move", which
	 * is the whole of why a sticky element silently stops working. A container
	 * with a pixel of slack is the second thing, not the first.
	 *
	 * Calibrated against the browser's own reporting granularity, which turns
	 * out to leave no room for a judgement call. `scrollHeight - clientHeight`
	 * is an integer and rounds half up, exactly as scrollWidth does for the
	 * page: content overflowing its container by 0.49px reports a range of 0
	 * and `scrollTop` will not move off 0, while 0.5px reports 1 and scrolls by
	 * a whole pixel - and a sticky descendant travels that pixel with it.
	 * Measured identically at device pixel ratios 1, 1.25, 1.5, 2 and 3.
	 *
	 * So 1 is not a tolerance, it is the smallest range the browser can report
	 * at all, and "range >= 1" is precisely "this scrollport can move". Raising
	 * it would fold a question about usefulness into a question about
	 * capability; that question is `stickyTravelPx`, and it is kept separate
	 * because the two carry different confidence.
	 */
	minScrollRangePx: {
		value: 1,
		unit: 'px',
		status: 'calibrated',
		why: 'scrollHeight - clientHeight is an integer that rounds half up at every device pixel ratio measured: 0 means scrollTop cannot leave 0, and 1 means the scrollport moves a pixel and a sticky descendant moves with it.',
		fixtures: [ 'STICKY-TT-05', 'STICKY-TT-08', 'STICKY-TT-09', 'STICKY-RANGE-TT', 'ST-03', 'SN-03' ],
	},

	/**
	 * The sticky travel below which an element does not read as sticking.
	 *
	 * Separate from `minScrollRangePx` on purpose, because it answers a
	 * different kind of question. That one is about what the browser can do:
	 * below it, movement is impossible. This one is about what a visitor
	 * notices: above zero, the element genuinely does move, and the claim being
	 * made is only that nobody can tell.
	 *
	 * The difference is visible in the confidence the rule carries. Travel that
	 * measures zero is a geometric impossibility and is reported Confirmed;
	 * travel between 1px and this value is reported Likely, because a small
	 * deliberate nudge is a design somebody may have chosen.
	 *
	 * 16px is the same judgement `materialOverflowPx` already makes elsewhere
	 * in this product, carried across: a body line's worth of movement is the
	 * smallest displacement a visitor meets rather than a developer measures. A
	 * header that slides 15px and stops has, to the person looking at it, not
	 * stuck. The paired fixtures measure both sides of it - 15px of room
	 * reports, 16px is silent - so the boundary is pinned rather than argued.
	 */
	stickyTravelPx: {
		value: 16,
		unit: 'px',
		status: 'calibrated',
		why: 'A product usefulness floor with fixtures on both sides: 15px of available travel reads as not sticking and is reported, 16px is movement a visitor can see and is not.',
		fixtures: [ 'ST-TRAVEL-TT', 'ST-04', 'ST-05', 'SN-11', 'SN-12' ],
	},

	/**
	 * How much of a locked page must lie past the screen to be reported.
	 *
	 * A page whose own scrolling is turned off is only a problem if there is
	 * something past the screen to scroll to. Full-height layouts that scroll
	 * inside an app shell measure zero; the same layout with body's default
	 * 8px margins, or a 100vh child rounded up, measures up to 16px of slack
	 * that nobody is kept from. 32px is past that slack and under one line of
	 * body text with its spacing, so real content below the screen is never
	 * excused by it.
	 */
	scrollLockRangePx: {
		value: 32,
		unit: 'px',
		status: 'calibrated',
		why: 'Layout slack under a lock (body margins, rounded 100vh children) measures at most 16px and is not reported; one line of content below the screen is more than 32px and is.',
		fixtures: [ 'VP-LOCK-SLACK', 'VP-LOCK-01' ],
	},

	/**
	 * How far inside a control's visible edge a sample point sits.
	 *
	 * A point hit test is not a mathematical point. Chrome resolves it as the
	 * pixel to the right of and below the coordinate: 99.4px already lands on
	 * an element that starts at 100px, and a coordinate within half a pixel of
	 * the viewport's far edge returns nothing at all. Measured identically at
	 * device pixel ratios 1, 1.5 and 2 in CK-COORD-TT.
	 *
	 * So a point placed on an edge tests the neighbour, and a point placed one
	 * pixel in tests a pixel that is half the neighbour's. Two pixels keeps a
	 * whole pixel of the control between the footprint and whatever sits next
	 * to it, and still puts a point on a reachable strip as narrow as two
	 * pixels - which is what keeps an almost-covered control with a usable edge
	 * out of the report.
	 */
	clickSampleInsetPx: {
		value: 2,
		unit: 'px',
		status: 'calibrated',
		why: 'A hit test resolves the pixel right of and below the point, so 1px in from an edge half-tests the neighbour. 2px keeps a whole pixel of margin and still samples a 2px reachable edge strip.',
		fixtures: [ 'CK-COORD-TT', 'CP-04', 'C-12', 'CN-04' ],
	},

	/**
	 * The furthest apart two neighbouring sample points may be.
	 *
	 * This is what makes "no sampled point reached the control" mean something.
	 * With points no further apart than this, any reachable region at least
	 * this wide contains a point, and a control with one is not reported.
	 *
	 * 24px is the smallest pointer target WCAG 2.2 accepts (2.5.8, Target Size
	 * Minimum). A reachable gap narrower than that is not a way in that anybody
	 * can be expected to aim at, and one at least that wide always is. The
	 * paired fixtures put a 24px gap between two blockers - found, silent - and
	 * a 10px one between two sample columns - not found, reported.
	 *
	 * Controls wider or taller than the sample grid can span at this pitch are
	 * sampled at a coarser one, which the finding states.
	 */
	clickSampleSpacingPx: {
		value: 24,
		unit: 'px',
		status: 'calibrated',
		why: 'The WCAG 2.2 minimum target size. A reachable gap at least this wide always holds a sample point and keeps the control out of the report; a narrower one may not.',
		fixtures: [ 'CP-06', 'CP-07', 'CP-01', 'CP-03' ],
	},

	/**
	 * The smallest visible surface, on each axis, that Click Doctor diagnoses.
	 *
	 * Below it a hit test cannot tell the control from its neighbour: the
	 * measured one-pixel footprint needs a pixel of margin either side of it.
	 * It is also where the visually-hidden idiom lives - WordPress's
	 * `.screen-reader-text` skip link is a 1px box, and it sits under the site
	 * header on almost every theme. Reporting it as blocked would be reporting
	 * something no visitor can see, let alone press.
	 *
	 * 4px is the smallest square with a whole pixel either side of the
	 * footprint. A 3px visible strip of a covered control is silent, a 4px one
	 * is reported, and a 12px icon button is diagnosed like any other.
	 */
	clickMinSurfacePx: {
		value: 4,
		unit: 'px',
		status: 'calibrated',
		why: 'The smallest surface with a pixel of margin either side of the measured hit-test footprint. The 1px visually-hidden skip link and a 3px sliver are silent; a 4px strip and a 12px icon are diagnosed.',
		fixtures: [ 'CS-01', 'CS-02', 'CS-03', 'C-12', 'CK-COORD-TT' ],
	},

	/**
	 * The largest cell of the grid that measures how much of a floating
	 * component another one takes.
	 *
	 * Click Doctor asks a yes-or-no question - does any point reach the
	 * control? - and a 24px pitch answers it. Floating UI asks how much, and a
	 * share counted on a grid is only as good as the grid is fine, on the
	 * smallest components that matter: a 24px close button, a 40px back-to-top
	 * button, a 48px launcher.
	 *
	 * Calibrated in FL-SHARE-TT against 258 overlaps whose true share is known:
	 * side, corner and inside overlaps and round partners, on squares and
	 * circles from 24px to 320 x 100px. Measured, not assumed, in the order the
	 * grid was fixed:
	 *
	 *   points on the edges, 6px     a frame 77% covered counted as 67%
	 *   equal cells, 4px             a 24px button 42% covered counted as 50%
	 *   equal cells, 2px             a badge inside a 48px button, 45%
	 *                                covered, counted as 56%: every cell
	 *                                straddling an edge counts whole
	 *   cells cut at the other       within 3 points everywhere; every share
	 *   components' edges, 2px,      of 55% or more reported, none of 45% or
	 *   weighted by area             less; the 48px pair at 42% and 58% exactly
	 *
	 * The edges of the other components are known exactly, so the grid is cut
	 * at them and no cell straddles one; what is left for the hit tests to
	 * resolve is who is on top, and the rim of a rounded or clipped shape - a
	 * round launcher's edge above all. That rim is what the 2px is for.
	 *
	 * The grid is capped at 12 cells a side, a work bound measured on the same
	 * table: 16 was no more accurate, 10 was 5 points out, and 8 put a 45%
	 * cover at exactly half. Past 24px the cells grow, and the finding states
	 * the pitch.
	 */
	floatingSampleSpacingPx: {
		value: 2,
		unit: 'px',
		status: 'calibrated',
		why: 'Cells of at most 2px, cut at the other components’ edges, weighted by area and capped at 12 a side, count the share of 258 measured overlaps within 3 points; equal 2px, 4px and 6px grids were 11, 12 and 10 points out, and a cap of 10 was 5.',
		fixtures: [ 'FL-SHARE-TT', 'F-03', 'F-10', 'F-11', 'FN-10', 'FN-11' ],
	},

	/**
	 * The share of a floating component another one has to take before the two
	 * are reported as colliding.
	 *
	 * Two independent floating components always touch somewhere on a busy
	 * page, and a corner overlap, a badge's edge or a shadow's worth of shared
	 * box is not something a visitor meets. What a visitor meets is a component
	 * that is mostly behind another: the chat launcher parked on the back-to-top
	 * button, the cookie bar over the call to action.
	 *
	 * Half is where that happens, and the rule is *more than* half. Up to it,
	 * as much of the covered component is still its own as has been taken, and
	 * it reads as two things touching. Past it, more of it belongs to the other
	 * component than to itself. It is also where the typical floating control
	 * stops being a usable target: half of a 48px button is the 24px WCAG 2.2
	 * accepts as the smallest target (2.5.8), and the 40px buttons that are
	 * just as common are already below it.
	 *
	 * The paired fixtures measure both sides - 42% of a 48px button covered is
	 * silent, 58% is reported - on a square and on a circle, and FL-SHARE-TT
	 * holds it across sizes and shapes: nothing at 45% or below is reported,
	 * everything at 55% or above is.
	 */
	floatingCoveredShare: {
		value: 0.5,
		unit: 'fraction of the covered component’s surface area',
		status: 'calibrated',
		why: 'Past half, more of the component belongs to the one on top than to itself, and a typical 40px to 48px floating control keeps less than the 24px WCAG 2.2 minimum target. Strictly more than half: 42% is silent and 58% is reported, on squares and circles, and across 258 measured overlaps nothing at 45% or below is reported and everything at 55% or above is.',
		fixtures: [ 'F-10', 'F-11', 'FN-10', 'FN-11', 'FL-SHARE-TT' ],
	},

	/**
	 * How far a fragment destination may sit from where the browser aligns it
	 * and still be where the browser put it.
	 *
	 * Anchor Doctor never predicts where a click would land. It reads a landing
	 * that has already happened: the page is only diagnosed while the active
	 * fragment's destination is exactly where native navigation put it - its
	 * scroll-margin edge on the scrolling area's scroll-padding line, or held
	 * short of it because the page can scroll no further. Anything else means
	 * the visitor has scrolled on, or the page has moved underneath, and the
	 * photograph is no longer of a landing.
	 *
	 * Two measurements set it, and they disagree about how exact a landing is.
	 *
	 * On a page that has finished laying out, a landing is exact. AN-EPS-TT:
	 * 448 native landings at device pixel ratios from 1 to 3, two viewport
	 * heights, fractional layouts, scroll-padding in px, percent and em,
	 * fractional scroll-margin and a nested scroller - the browser scrolls by
	 * whole CSS pixels, so a landing is the alignment rounded to the nearest
	 * pixel, at most 0.503px out. On the real pages of the local install, all
	 * 48 landings made by following a link after the page had loaded were
	 * within 0.5px.
	 *
	 * A deep link - the fragment already in the address as the page loads - is
	 * scrolled to while the page is still settling, and the browser lets go of
	 * it when loading ends. Of 48 on the same real pages, 22 were within 1px,
	 * 38 within 4px and 2 more within 10px; the other 8 had moved by 83px to
	 * 418px as loaders and lazy content arrived. Those pages have moved; the
	 * few pixels are the page settling under a landing that is still the one
	 * the visitor got.
	 *
	 * The ceiling comes from what the rule judges. A first line the browser
	 * left wholly in view must not be pushed past half hidden by drift alone,
	 * so the tolerance stays below half of the smallest text box worth
	 * judging: 4px cannot do it to any line taller than 8px. The paired
	 * fixtures settle a landing by 3px (still diagnosed) and by 12px (moved).
	 *
	 * This is a tolerance, not a choice of box, and the two were once confused.
	 * Engines disagree about which box a fragment scroll aligns when the
	 * destination is an inline one - Chromium its own inline box, Gecko and
	 * WebKit the line box it sits on, 13px apart on a legacy `<a name>` beside
	 * an inline-block. That is not drift and no tolerance should absorb it:
	 * landingOf() offers both boxes and applies this same 4px to whichever one
	 * settled (A-17, AN-39, XB-26, docs/anchor-doctor.md).
	 */
	anchorLandingEpsilonPx: {
		value: 4,
		unit: 'px',
		status: 'calibrated',
		why: 'A settled landing is exact to 0.503px (448 fixture landings, 48 real link landings). A deep link settles after load: 38 of 48 real ones within 4px, 2 within 10px, 8 moved 83px or more. 4px holds settling, rejects a moved page, and cannot on its own push a fully visible line taller than 8px past half hidden. 3px of drift is diagnosed, 12px is not.',
		fixtures: [ 'AN-EPS-TT', 'AN-LANDING-TT', 'A-16', 'AN-38', 'AN-10', 'AN-11', 'A-17', 'AN-39' ],
	},

	/**
	 * How much of a destination's first line a header has to cover before the
	 * visitor cannot see where they landed.
	 *
	 * The line is the first line of text at the destination, measured as the
	 * browser lays out its text - a Range's box, the font's ascent to descent,
	 * not the line-height around it. Photographed under an opaque header, on a
	 * bold 32px sans-serif heading, a 28px serif heading and 16px body text:
	 *
	 *   40% covered    the tops of capitals and ascenders cut; reads
	 *   50%            the cut reaches the lowercase letters; still reads
	 *   60%            the cut runs through the lowercase letters; barely
	 *   75%            unreadable
	 *
	 * The bodies of lowercase letters sit in the lower half of the box, so past
	 * half the cut goes through what is read. The rule is strictly more than
	 * half, asked of the browser half a pixel past the middle of the line: the
	 * paired fixtures cover 40% (silent) and 60% (reported), and a header
	 * whose edge is exactly on the middle is silent.
	 */
	anchorHiddenLineShare: {
		value: 0.5,
		unit: 'fraction of the first line’s text height',
		status: 'calibrated',
		why: 'Photographed on three typefaces: 40% of the first line covered still reads, 50% cuts into the lowercase letters, 60% barely reads and 75% does not. Strictly more than half: 40% is silent and 60% is reported.',
		fixtures: [ 'AN-LINE-TT', 'A-06', 'AN-06' ],
	},

	/**
	 * The furthest apart two points along a destination's first line may be.
	 *
	 * The line is hidden only when every point along its middle lands on the
	 * covering element, so the question these points answer is whether any of
	 * the line shows. A window through the header at least this wide always
	 * holds a point and keeps the destination out of the report; a narrower
	 * one shows two or three characters of a heading at most. It is the same
	 * 24px Click Doctor samples a control at, for the same reason: it is the
	 * smallest stretch worth calling usable.
	 */
	anchorLineSpacingPx: {
		value: 24,
		unit: 'px',
		status: 'calibrated',
		why: 'Every point along the line has to land on the cover. A gap in it at least 24px wide always holds a point and is silent; a narrower one shows two or three characters at most.',
		fixtures: [ 'AN-07', 'A-01', 'AN-LINE-TT' ],
	},

	/**
	 * How many other links in the same list have to jump to this page before a
	 * link with no destination is worth mentioning.
	 *
	 * A same-page link with no element to go to cannot be called broken from
	 * here: a script the scanner loaded too late to see may take it over - a
	 * tab, an accordion, a search toggle, a router. What makes native
	 * navigation the likely intent is the company it keeps: a table of
	 * contents whose other entries all find their headings. One such neighbour
	 * can be a coincidence - a skip link sharing a list with a toggle; two in
	 * the same list are a list of in-page links. The paired fixtures put one
	 * missing entry beside one working one (silent) and beside two (reported).
	 */
	anchorGroupEvidence: {
		value: 2,
		unit: 'links',
		status: 'calibrated',
		why: 'Two other links in the same list that find their destination make it a list of in-page links; one can be a coincidence. One working neighbour is silent, two are reported.',
		fixtures: [ 'A-20', 'AN-21', 'AN-22' ],
	},
} );

/**
 * Reads a threshold value.
 *
 * Rules call this rather than importing the table, so that a comparison in rule
 * code always names the thing it is comparing against.
 *
 * @param {string} name Threshold name.
 * @return {number} The value.
 */
export function threshold( name ) {
	const entry = THRESHOLDS[ name ];

	if ( ! entry ) {
		throw new Error( 'khfd: unknown threshold ' + name );
	}

	return entry.value;
}
