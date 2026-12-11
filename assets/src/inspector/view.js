/**
 * Inspect element, in words.
 *
 * One view of the model, read by the card and by Copy Element Report alike,
 * so the panel and the copied text can never describe the element two ways -
 * the arrangement present.js has for findings.
 *
 * Every CSS value passes through cssValue() on its way here. Computed values
 * can carry the page's own data: a background image's address (a signed URL,
 * a token in a query string) or a quoted string. Those are reduced to their
 * shape, `url(…)` and `"…"`, which is what Copy Report's privacy contract
 * already promises: measurements, CSS values and selectors, never page text.
 * Selectors are the identity service's, built from ids, classes and structure.
 */

/** The longest CSS value quoted. A reading limit as much as a privacy one. */
const VALUE_LENGTH = 100;

/**
 * A computed CSS value, safe to show and to copy.
 *
 * @param {string} value Computed value.
 * @return {string} The value with addresses and strings reduced to their shape.
 */
export function cssValue( value ) {
	const safe = String( value )
		.replace( /url\((?:[^()]|\([^)]*\))*\)/gi, 'url(…)' )
		.replace( /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '"…"' );

	return safe.length > VALUE_LENGTH ? safe.slice( 0, VALUE_LENGTH - 1 ) + '…' : safe;
}

/**
 * A CSS item as a line.
 *
 * @param {Object} item { property, value, note }.
 * @return {string} Line.
 */
const cssLine = ( item ) => item.property + ': ' + cssValue( item.value ) + ( item.note ? ' (' + item.note + ')' : '' );

/**
 * A share as a percentage.
 *
 * @param {number} share Fraction.
 * @return {string} e.g. "72%".
 */
const percent = ( share ) => Math.round( share * 100 ) + '%';

/**
 * What a clipper took, in words.
 *
 * @param {Array<Object>} sides From analysis: { side, px, beyond }.
 * @param {Object}        s     Strings.
 * @return {string} e.g. "120px from the right, 8px from the bottom".
 */
const sidesText = ( sides, s ) => sides.map( ( side ) => s.t( ( side.beyond ? 'clip.beyond.' : 'clip.side.' ) + side.side, s.px( side.px ) ) ).join( ', ' );

/**
 * A stacking level in words.
 *
 * @param {Object} step { level }.
 * @param {Object} s    Strings.
 * @return {string} "999", or "normal flow".
 */
const levelText = ( step, s ) => ( null === step.level ? s.t( 'why.flow' ) : s.t( 'why.level', String( step.level ) ) );

/**
 * The four checks: visible, clickable, cut off, scroll context.
 *
 * A check's state is the colour token it is drawn in: clean, warning,
 * critical, notice or text-subtle (not measured). Only a control no sampled
 * point reaches, and that Scan would report, is critical; nothing unmeasured
 * is clean: a check that could not run says so rather than passing.
 *
 * @param {Object} m Model.
 * @param {Object} s Strings.
 * @return {Array<Object>} { state, mark, title, text }: mark is the state as a shape.
 */
function checks( m, s ) {
	const { t } = s;
	const reach = m.reach;
	const reached = reach ? t( 'check.reached', reach.hits, reach.total ) : t( 'check.nothing' );
	const check = ( state, key, text ) => ( { state, mark: { clean: '✓', warning: '!', critical: '!', 'text-subtle': '–' }[ state ] || 'i', title: t( 'check.' + key ), text: text || '' } );
	let visible = check( 'clean', 'visible', t( 'check.share', percent( m.share ) ) );
	let clickable = check( 'notice', 'notControl', reached );
	let cut = check( 'clean', 'cutNone' );
	let scroll = check( 'notice', 'page' );

	if ( m.hidden || m.empty || m.transparent || m.clip.fullyClipped ) {
		visible = check( m.empty ? 'text-subtle' : 'warning', 'notVisible', m.hidden ? m.hidden.css : m.verdict.args[ 0 ] );
	} else if ( m.clip.outsideViewport ) {
		visible = check( 'notice', 'offscreen', t( 'check.share', '0%' ) );
	}

	if ( m.kind && m.disabled ) {
		clickable = check( 'notice', 'disabled', m.disabled );
	} else if ( m.kind && ! reach ) {
		clickable = check( 'text-subtle', 'notChecked', m.inert ? t( 'verdict.modal' ) : reached );
	} else if ( m.kind && m.quiet ) {
		// Scan stays silent about it, and says why: so does this.
		clickable = check( 'notice', 'quiet.' + m.quiet, reached );
	} else if ( m.kind ) {
		const all = reach.hits === reach.total;

		clickable = check( all ? 'clean' : reach.hits ? 'warning' : 'critical', all ? 'clickable' : reach.hits ? 'partly' : 'notClickable', reached );
	}

	if ( m.hidden || m.empty ) {
		cut = check( 'text-subtle', 'notChecked' );
	} else if ( m.cutter ) {
		cut = check( 'warning', m.clip.fullyClipped ? 'cutFull' : 'cutPart', t( 'check.by', m.cutter.label ) + ( m.cutter.sides.length ? ': ' + sidesText( m.cutter.sides, s ) : '' ) );
	}

	if ( 'fixed' === m.position ) {
		scroll = m.viewportFixed ? check( 'notice', 'fixed' ) : check( 'notice', 'notFixed', t( 'check.fixedTo', m.holder ) );
	} else if ( 'sticky' === m.position ) {
		scroll = check( 'notice', 'sticky', m.scrollport || t( 'tech.scrollContextPage' ) );
	} else if ( m.scrollport ) {
		scroll = check( 'notice', 'scroller', m.scrollport );
	}

	return [ visible, clickable, cut, scroll ];
}

/**
 * Why the layer that takes the clicks paints on top, in words and as a
 * ladder of the boxes that decide it, when analysis kept an explanation.
 *
 * @param {Object} m Model.
 * @param {Object} s Strings.
 * @return {Object|null} { summary, trapped, ladder }: ladder rows are { depth, label, note, role }.
 */
function whyOf( m, s ) {
	const { t } = s;
	const why = m.why;

	if ( ! why || ! why.sides ) {
		return null;
	}

	const [ top, under ] = why.sides;
	const reasons = ( step ) => ( step.reasons.length ? step.reasons.join( ', ' ) : t( 'why.positioned' ) );
	const ladder = [ { depth: 0, label: why.shared.label, note: reasons( why.shared ) + ' · ' + t( 'why.compared' ), role: 'shared' } ];

	why.sides.forEach( ( side, index ) => {
		const role = index ? 'under' : 'top';

		ladder.push( { depth: 1, label: side.rep.label, note: ( side.rep.reasons.length || side.rep.level !== null ? reasons( side.rep ) + ' · ' : '' ) + levelText( side.rep, s ) + ( index ? '' : ' · ' + t( 'why.onTop' ) ), role } );
		side.inner.forEach( ( step, depth ) => ladder.push( { depth: depth + 2, label: step.label, note: reasons( step ), role } ) );

		if ( side.element !== side.rep.element ) {
			ladder.push( { depth: side.inner.length + 2, label: side.label, note: t( index ? 'why.this' : 'why.hit' ), role } );
		}
	} );

	return {
		summary: t( 'level' === why.by ? 'why.byLevel' : 'why.byOrder', top.rep.label, levelText( top.rep, s ), under.rep.label, levelText( under.rep, s ), why.shared.label ),
		// Only a stacking context holds what is inside it to its own level.
		trapped: under.rep.element !== m.element && under.rep.reasons.length ? t( 'why.trapped', under.rep.label ) : null,
		ladder,
	};
}

/**
 * The technical sections, in the order somebody debugging asks.
 *
 * @param {Object}      m   Model.
 * @param {Object}      s   Strings.
 * @param {Object|null} why The stacking explanation in words.
 * @return {Array<Object>} Sections, in present.js's shape.
 */
function sections( m, s, why ) {
	const { t, px } = s;
	const reach = m.reach;
	const row = ( label, value ) => ( { label: t( label ), value, mono: true } );
	const out = [];

	if ( reach ) {
		out.push( {
			key: 'clicks',
			title: t( 'tech.reach' ),
			rows: [
				row( 'tech.reached', t( 'tech.points', reach.hits, reach.total ) ),
				...( reach.noPointer ? [ row( 'tech.pointerSource', reach.source ) ] : [] ),
				...( reach.passesTo ? [ row( 'tech.passesTo', reach.passesTo ) ] : [] ),
				...reach.blockers.map( ( blocker ) => row( 'tech.blocker', blocker.label + ' · ' + t( 'tech.points', blocker.points, reach.total ) ) ),
			],
			code: reach.blockers.map( ( blocker ) => blocker.label + ' { ' + blocker.css.map( cssLine ).join( '; ' ) + ' }' ),
			paragraphs: [ t( 'inspect.pointerNote' ) ],
		} );
	}

	if ( why ) {
		out.push( {
			key: 'stacking',
			title: t( 'why.title' ),
			paragraphs: [ why.summary, ...( why.trapped ? [ why.trapped ] : [] ), t( 'why.inferred' ) ],
			code: why.ladder.map( ( step ) => '  '.repeat( step.depth ) + ( step.depth ? '└ ' : '' ) + step.label + ' · ' + step.note ),
		} );
	}

	if ( m.cuts.length ) {
		out.push( {
			key: 'clip',
			title: t( 'tech.clipping' ),
			rows: [
				...m.cuts.map( ( entry ) => row( 'draw.cuts', entry.label + ' · overflow: ' + entry.overflow + ( entry.sides.length ? ' · ' + sidesText( entry.sides, s ) : '' ) ) ),
				...( m.cutter.holder ? [ row( 'tech.cutterHolder', m.cutter.holder ) ] : [] ),
			],
		} );
	}

	// display, visibility, opacity and position are in Relevant CSS below;
	// this is what the computed values do not say on their own.
	out.push( {
		key: 'layout',
		title: t( 'tech.position' ),
		rows: [ row( 'tech.size', px( m.rect.width ) + ' × ' + px( m.rect.height ) ), ...( 'static' === m.position || 'relative' === m.position ? [] : [ row( 'tech.cb', m.holder || t( m.viewportFixed ? 'tech.viewport' : 'tech.scrollContextPage' ) ) ] ) ],
	} );

	out.push( {
		key: 'scroll',
		title: t( 'tech.scrolling' ),
		rows: [
			row( 'tech.scrollContext', m.scrollport || t( 'tech.scrollContextPage' ) ),
			...( m.scroll.overflow ? [ row( 'tech.overflow', m.scroll.overflow ) ] : [] ),
			row( 'tech.rangeY', t( 'tech.range', px( m.scroll.y[ 0 ] ), px( m.scroll.y[ 1 ] ) ) ),
			...( m.scroll.x[ 0 ] ? [ row( 'tech.rangeX', t( 'tech.range', px( m.scroll.x[ 0 ] ), px( m.scroll.x[ 1 ] ) ) ) ] : [] ),
		],
	} );

	if ( m.ancestors.length ) {
		out.push( {
			key: 'ancestors',
			title: t( 'tech.ancestors' ),
			code: m.ancestors.map( ( entry ) => entry.label + ' · ' + entry.notes.map( ( note ) => t( 'anc.' + note[ 0 ], cssValue( note[ 1 ] || '' ) ) ).join( '; ' ) ),
		} );
	}

	out.push( { key: 'css', title: t( 'tech.css' ), code: m.css.map( cssLine ) } );

	return out;
}

/**
 * Sentences that go with the verdict: what Scan reports about this element,
 * and the containing block that explains a fixed box that is not fixed to the
 * screen.
 *
 * @param {Object} m Model.
 * @param {Object} s Strings.
 * @return {Array<string>} Sentences.
 */
function notes( m, s ) {
	const { t } = s;
	const own = ( m.related || [] ).filter( ( finding ) => finding.element === m.element );
	const out = [];

	if ( own.length ) {
		out.push( t( 'verdict.scanSays', own.map( ( finding ) => finding.title ).join( '; ' ) ) );
	}

	if ( m.cutter && m.cutter.holder ) {
		out.push( t( 'verdict.cutterHolder', m.cutter.label, m.cutter.holder ) );
	}

	if ( 'fixed' === m.position && ! m.viewportFixed && m.holder ) {
		out.push( t( 'check.fixedTo', m.holder ) + '.' );
	}

	return out;
}

/**
 * The view of one inspection.
 *
 * @param {Object} m Model.
 * @param {Object} s Strings.
 * @return {Object} Kind, selector, verdict, why, checks, sections.
 */
export function view( m, s ) {
	const { t } = s;
	const verdict = m.verdict;
	const why = m.facts ? whyOf( m, s ) : null;

	return {
		kind: m.away ? t( 'inspect.kind.' + m.away ) : m.kind ? t( 'inspect.kind.' + m.kind ) : m.identity.tag,
		selector: m.labelOf( m.element ),
		verdict: {
			tone: verdict.tone,
			confidence: verdict.confidence,
			title: t( 'verdict.' + verdict.key ),
			text: t( 'verdict.' + verdict.key + '.text', ...verdict.args ),
			notes: m.facts ? notes( m, s ) : [],
		},
		why,
		checks: m.facts ? checks( m, s ) : [],
		sections: m.facts ? sections( m, s, why ) : [],
	};
}
