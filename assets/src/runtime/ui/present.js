/**
 * Findings, in words.
 *
 * Doctors reason logically: an overflow is at the inline-end edge, and which
 * physical side that is depends on the page's direction. This is where that
 * becomes "the right edge" - once, from the physical edge the Doctor recorded
 * alongside the logical one - so the panel and the copied details can never
 * describe the same finding two different ways.
 *
 * Everything returned is a plain string or a plain object of strings. The panel
 * puts them in the page with textContent and the clipboard receives them as
 * text; nothing here is markup, and nothing taken from the page (a label, a
 * selector, a class name) is ever interpreted as anything but text.
 */

import { DOCTOR_STATE } from '../session/registry.js';
import { SESSION_STATE } from '../session/scan-session.js';
import { suggestion } from './suggest.js';

/** Query parameter names whose values are not copied out of the page. */
const SENSITIVE_PARAMETER = /nonce|token|key|secret|pass|pwd|auth|session|sid|code|sig|hash|otp|jwt|ticket|state|mail|user|login|phone/i;

/**
 * Values that are not copied out of the page whatever their name: an e-mail
 * address, or a long opaque string with both letters and digits in it - the
 * shape of a token, a signature or a session id under a name nobody guessed.
 */
const SENSITIVE_VALUE = /@|^(?=.*\d)(?=.*[a-z])[\w~.+/=%-]{24,}$/i;

/**
 * The text that names an element: its verified selector, or its label.
 *
 * @param {Object|null} identity Identity.
 * @return {string} Text.
 */
export function identityText( identity ) {
	if ( ! identity ) {
		return '';
	}

	return identity.selector || identity.label;
}

/**
 * The page URL with anything credential-shaped removed.
 *
 * Copied text ends up in tickets, chats and AI assistants, so the address is
 * reduced to what helps someone find the page: user name and password are
 * dropped, a query value is replaced when its name or its shape suggests a
 * secret or a person, and a fragment that carries parameters (an OAuth
 * implicit-flow token arrives as #access_token=...) or looks like a token is
 * replaced too. Path and harmless parameters such as ?page=2 stay.
 *
 * @param {string} href URL.
 * @return {string} Safe URL.
 */
export function safeUrl( href ) {
	try {
		const url = new URL( href );

		url.username = '';
		url.password = '';

		for ( const name of [ ...new Set( url.searchParams.keys() ) ] ) {
			if ( SENSITIVE_PARAMETER.test( name ) || url.searchParams.getAll( name ).some( ( value ) => SENSITIVE_VALUE.test( value ) ) ) {
				url.searchParams.set( name, 'redacted' );
			}
		}

		const fragment = url.hash.slice( 1 );

		if ( /[=&]/.test( fragment ) || SENSITIVE_VALUE.test( fragment ) ) {
			url.hash = 'redacted';
		}

		return url.href;
	} catch {
		return '';
	}
}

/**
 * "Extends 38px past the right edge of the viewport (inline-end)".
 *
 * @param {Object} contributor Contributor.
 * @param {Object} strings     Strings.
 * @return {string} Sentence.
 */
function extendsText( contributor, strings ) {
	const evidence = contributor.evidence;

	return strings.t(
		'tech.extends',
		strings.px( evidence.overhang ),
		strings.t( 'edge.' + evidence.physicalEdge ),
		strings.t( 'logical.' + evidence.logicalEdge )
	);
}

/**
 * What the page does with the overflow, in words.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {string} Text.
 */
function behaviorText( finding, strings ) {
	const page = finding.evidence.page;
	const primary = finding.contributors[ 0 ];

	if ( 'scroll' === finding.evidence.outcome || ! primary ) {
		return strings.t( 'tech.behavior.scrolls' );
	}

	const outcome = primary.evidence.outcome;

	if ( 'hidden' === outcome ) {
		return strings.t( 'tech.behavior.hidden', page.overflow.computedX, page.overflow.source );
	}

	return strings.t( 'body' === outcome ? 'tech.behavior.body' : 'tech.behavior.unreachable' );
}

/**
 * The technical sections for a Viewport finding.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Array<Object>} Sections.
 */
function viewportSections( finding, strings ) {
	const { t, px } = strings;
	const evidence = finding.evidence;
	const page = evidence.page;
	const primary = finding.contributors[ 0 ] || null;
	const sections = [];

	const pageRows = [
		{ label: t( 'tech.viewportWidth' ), value: px( page.viewportWidth ) },
		{ label: t( 'tech.documentWidth' ), value: px( page.documentWidth ) },
	];

	if ( page.excess > 0 ) {
		pageRows.push( { label: t( 'tech.excess' ), value: px( page.excess ) } );
	}

	pageRows.push(
		{ label: t( 'tech.behavior' ), value: behaviorText( finding, strings ) },
		{ label: t( 'tech.direction' ), value: t( 'rtl' === page.direction ? 'tech.direction.rtl' : 'tech.direction.ltr' ) }
	);

	sections.push( { key: 'page', title: t( 'tech.page' ), rows: pageRows } );

	if ( primary ) {
		const facts = primary.evidence;
		const rows = [ { label: t( 'tech.selector' ), value: identityText( primary.identity ), mono: true } ];
		const notes = [];

		if ( primary.containerIdentity ) {
			rows.push( { label: t( 'tech.container' ), value: identityText( primary.containerIdentity ), mono: true } );
		}

		if ( ! facts.painted && facts.paintReason ) {
			notes.push( t( 'tech.notPainted', facts.paintReason ) );
		}

		if ( facts.siblings > 0 ) {
			notes.push( t( 'tech.siblings', strings.number( facts.siblings ) ) );
		}

		if ( facts.cut && facts.cut.carousel ) {
			notes.push( t( 'tech.carousel' ) );
		}

		sections.push( {
			key: 'contributor',
			title: t( 'tech.contributor' ) + ' · ' + t( 'confidence.' + primary.confidence ),
			rows,
			paragraphs: notes,
		} );

		const geometry = [ extendsText( primary, strings ) ];

		if ( 'partial' === evidence.attribution ) {
			geometry.push( t( 'tech.partial', px( facts.reach ), px( page.excess ) ) );
		}

		sections.push( { key: 'geometry', title: t( 'tech.geometry' ), paragraphs: geometry } );

		const also = facts.also.map(
			( item ) => t( 'tech.also' ) + ': ' + item.label + ' - ' + item.items.map( ( entry ) => entry.property + ': ' + entry.value ).join( '; ' )
		);

		sections.push( {
			key: 'css',
			title: t( 'tech.css' ),
			code: facts.items.map( ( item ) => item.property + ': ' + item.value ),
			paragraphs: facts.items.length ? also : [ t( 'tech.cssNone' ), ...also ],
		} );

		if ( facts.cut ) {
			const cut = [];

			if ( facts.cut.text ) {
				cut.push( t( 'tech.cut.text' ) );
			}

			if ( facts.cut.interactive ) {
				cut.push( t( 'tech.cut.interactive' ) );
			}

			if ( facts.cut.media ) {
				cut.push( t( 'tech.cut.media' ) );
			}

			if ( cut.length ) {
				sections.push( { key: 'cut', title: t( 'tech.cut' ), paragraphs: [ cut.join( ', ' ) ] } );
			}
		}
	} else {
		sections.push( { key: 'contributor', title: t( 'tech.contributor' ), paragraphs: [ t( 'tech.unattributed' ) ] } );
	}

	sections.push(
		{ key: 'why', title: t( 'tech.why' ), paragraphs: [ t( 'scroll' === evidence.outcome ? 'tech.why.scroll' : 'tech.why.clipped' ) ] },
		{ key: 'next', title: t( 'tech.next' ), paragraphs: [ finding.recommendation ] }
	);

	const others = finding.contributors.slice( 1 );

	if ( others.length ) {
		sections.push( {
			key: 'others',
			title: t( 'tech.others' ),
			contributors: others.map( ( contributor, offset ) => ( {
				index: offset + 1,
				label: identityText( contributor.identity ),
				text: extendsText( contributor, strings ),
			} ) ),
		} );
	}

	sections.push( {
		key: 'measured',
		title: '',
		paragraphs: [ t( 'tech.measured', px( page.viewportWidth ), px( page.viewportHeight ), strings.number( page.devicePixelRatio ) ) ],
	} );

	return sections;
}

/**
 * The technical sections for a page whose scrolling is turned off.
 *
 * Where the lock is, what it is made of, how much of the page it keeps out of
 * reach, and that no open dialog was found to explain it - the inference the
 * finding rests on, stated rather than implied.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Array<Object>} Sections.
 */
function lockSections( finding, strings ) {
	const { t, px, number } = strings;
	const evidence = finding.evidence;
	const primary = finding.contributors[ 0 ];
	const notes = [];

	for ( const item of evidence.inline ) {
		notes.push( t( 'tech.lockInline', item.property, item.on ) );
	}

	if ( evidence.classes.length ) {
		notes.push( t( 'tech.lockClasses', evidence.classes.map( ( item ) => item.on + '.' + item.name ).join( ', ' ) ) );
	}

	if ( evidence.closedDialog ) {
		notes.push( t( 'tech.lockClosed', identityText( evidence.closedDialog ) ) );
	}

	return [
		{
			key: 'lock',
			title: t( 'tech.lock' ),
			rows: [ { label: t( 'tech.selector' ), value: identityText( primary.identity ), mono: true } ],
			code: primary.evidence.items.map( cssLine ),
			paragraphs: notes,
		},
		{
			key: 'page',
			title: t( 'tech.page' ),
			rows: [
				{ label: t( 'tech.lockHidden' ), value: px( evidence.hidden ) },
				{ label: t( 'tech.lockExtent' ), value: px( evidence.extent ) },
				{ label: t( 'tech.lockVisible' ), value: px( evidence.visible ) },
				{ label: t( 'tech.lockModal' ), value: t( 'tech.lockNoModal' ) },
			],
		},
		{ key: 'why', title: t( 'tech.why' ), paragraphs: [ t( 'tech.why.lock' ) ] },
		{ key: 'next', title: t( 'tech.next' ), paragraphs: [ finding.recommendation ] },
		{
			key: 'measured',
			title: '',
			paragraphs: [ t( 'tech.measured', px( evidence.viewport.width ), px( evidence.viewport.height ), number( evidence.devicePixelRatio ) ), t( 'tech.lockCurrent' ) ],
		},
	];
}

/**
 * The technical sections for a Sticky finding.
 *
 * The order is the order somebody debugging would ask the questions in: which
 * element, what it was told to do, what it is actually held by, how much room
 * that leaves, and only then why any of it matters.
 *
 * Every measurement is stated with the axis it was taken on, because a sticky
 * element with a horizontal offset having no vertical travel is not a fault and
 * a table of numbers that does not say which way it was measured reads as if it
 * were.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Array<Object>} Sections.
 */
function stickySections( finding, strings ) {
	const { t, px } = strings;
	const evidence = finding.evidence;
	const primary = finding.contributors[ 0 ] || null;
	const best = evidence.best;
	const context = evidence.scrollContext;
	const sections = [];

	const insetEdges = [ 'top', 'right', 'bottom', 'left' ].filter( ( edge ) => 'auto' !== evidence.insets[ edge ] );

	sections.push( {
		key: 'element',
		title: t( 'tech.sticky' ),
		rows: [
			{ label: t( 'tech.selector' ), value: primary ? identityText( primary.identity ) : '', mono: true },
			{ label: t( 'tech.position' ), value: 'sticky', mono: true },
			{
				label: t( 'tech.stickyInset' ),
				value: insetEdges.length ? insetEdges.map( ( edge ) => t( 'edge.' + edge ) + ': ' + evidence.insets[ edge ] ).join( ', ' ) : t( 'tech.stickyInsetNone' ),
				mono: insetEdges.length > 0,
			},
		],
	} );

	// What the element is actually held by, which is the part people are
	// usually wrong about. The page is named as "the page" rather than left
	// blank, because "no scroll context" would read as a fault.
	const contextRows = [
		{ label: t( 'tech.scrollContext' ), value: context.identity ? identityText( context.identity ) : t( 'tech.scrollContextPage' ), mono: !! context.identity },
		{ label: t( 'tech.scrollRange' ), value: t( 'tech.scrollRangeAxis', px( context.scrollRangeX ), px( context.scrollRangeY ) ) },
	];

	// The box holding the element is often the scroll context as well. Naming
	// the same element twice under two labels reads as two elements.
	const holder = evidence.containingBlock;
	const sameAsContext = holder && context.identity && holder.identity.label === context.identity.label;

	if ( holder && ! sameAsContext ) {
		contextRows.push( { label: t( 'tech.holder' ), value: identityText( holder.identity ), mono: true } );
	}

	const contextNotes = [];

	if ( evidence.nested ) {
		contextNotes.push( t( 'tech.nested', identityText( evidence.nested.identity ) ) );
	}

	if ( evidence.also.length ) {
		contextNotes.push( t( 'tech.alsoSticky', evidence.also.map( ( item ) => item.label ).join( ', ' ) ) );
	}

	sections.push( { key: 'context', title: t( 'tech.scrollContext' ), rows: contextRows, paragraphs: contextNotes } );

	if ( context.items.length ) {
		sections.push( { key: 'constraintCss', title: t( 'tech.constraintCss' ), code: context.items.map( ( item ) => item.property + ': ' + item.value ) } );
	}

	// The travel arithmetic, shown rather than asserted, so the reader can
	// check it against their own page.
	if ( best ) {
		const holder = evidence.containingBlock ? identityText( evidence.containingBlock.identity ) : '';

		sections.push( {
			key: 'travel',
			title: t( 'tech.travel' ),
			rows: [ { label: t( 'tech.travel' ), value: px( best.capacity ) } ],
			paragraphs: [
				t( 'tech.travelBreakdown', px( best.room ), holder, px( best.scrollRange ) ),
				t( 'tech.travelSize', px( best.physical === 'horizontal' ? widthOf( evidence ) : heightOf( evidence ) ), holder ),
				t( 'tech.travelAxis', t( 'axis.' + best.physical ) ),
			],
		} );
	}

	if ( primary && primary.evidence.items.length ) {
		sections.push( { key: 'css', title: t( 'tech.css' ), code: primary.evidence.items.map( ( item ) => item.property + ': ' + item.value ) } );
	}

	const why = [ t( 'tech.why.' + whyKey( evidence.rule ) ) ];

	if ( evidence.adminBar ) {
		why.push( t( 'tech.adminBarNote', px( evidence.adminBar.offset ) ) );
	}

	sections.push(
		{ key: 'why', title: t( 'tech.why' ), paragraphs: why },
		{ key: 'next', title: t( 'tech.next' ), paragraphs: [ finding.recommendation ] },
		{
			key: 'measured',
			title: '',
			paragraphs: [ t( 'tech.measured', px( evidence.viewport.width ), px( evidence.viewport.height ), strings.number( evidence.devicePixelRatio ) ), t( 'tech.currentViewport' ) ],
		}
	);

	return sections;
}

/**
 * The element's own extent on the axis the finding was measured on.
 *
 * @param {Object} evidence Finding evidence.
 * @return {number} Extent in px.
 */
function widthOf( evidence ) {
	const axis = evidence.axes.find( ( item ) => 'horizontal' === item.physical );

	return axis ? axis.elementExtent : 0;
}

/**
 * The element's own extent on the block axis.
 *
 * @param {Object} evidence Finding evidence.
 * @return {number} Extent in px.
 */
function heightOf( evidence ) {
	const axis = evidence.axes.find( ( item ) => 'vertical' === item.physical );

	return axis ? axis.elementExtent : 0;
}

/**
 * Which explanation belongs to which sticky rule.
 *
 * @param {string} rule Rule id.
 * @return {string} Key stem.
 */
function whyKey( rule ) {
	if ( 'sticky.no-inset' === rule ) {
		return 'stickyNoInset';
	}

	return 'sticky.scroll-constraint' === rule ? 'stickyConstraint' : 'stickyNoTravel';
}

/** How many other controls a Click card lists with their own Show button. A reading limit. */
const MAX_OTHERS = 5;

/**
 * An evidence item as a line of CSS.
 *
 * @param {Object} item Evidence item.
 * @return {string} Line.
 */
function cssLine( item ) {
	return item.property + ': ' + item.value + ( item.note ? ' (' + item.note + ')' : '' );
}

/**
 * The technical sections for a Click finding.
 *
 * In the order somebody debugging would ask: which control, what is receiving
 * its clicks instead, how sure that is, and what about the page makes it so.
 * The CSS quoted is only what bears on where a click lands.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Array<Object>} Sections.
 */
function clickSections( finding, strings ) {
	const { t, px, number } = strings;
	const evidence = finding.evidence;
	const primary = finding.contributors[ 0 ] || null;
	const blocked = 'click.blocked' === evidence.rule;
	const sections = [];

	sections.push( {
		key: 'control',
		title: t( 'tech.control' ),
		rows: [ { label: t( 'tech.selector' ), value: primary ? identityText( primary.identity ) : '', mono: true } ],
		code: primary ? primary.evidence.items.map( cssLine ) : [],
	} );

	const reach = [ t( 'tech.reachValue', '0', number( evidence.sampled ) ) ];

	if ( blocked ) {
		const main = evidence.blockers[ 0 ];
		const notes = [];

		if ( main.hit ) {
			notes.push( t( 'tech.hitLeaf', identityText( main.hit ) ) );
		}

		for ( const fact of [ 'frame', 'shadow', 'contains', 'outside' ] ) {
			if ( main[ fact ] ) {
				notes.push( t( 'tech.' + fact ) );
			}
		}

		sections.push(
			{
				key: 'blocker',
				title: t( 'tech.blocker' ),
				rows: evidence.blockers.map( ( blocker ) => ( { label: t( 'tech.selector' ), value: identityText( blocker.identity ), mono: true } ) ),
				paragraphs: notes,
			},
			{ key: 'blockerCss', title: t( 'tech.blockerCss' ), code: main.items.map( cssLine ) }
		);

		reach.push( t( 'tech.pitch', px( evidence.pitch ) ) );

		const hits = evidence.blockers.map( ( blocker ) => t( 'tech.blockerHits', number( blocker.points ), number( evidence.hits ), identityText( blocker.identity ) ) );

		if ( evidence.pinned ) {
			hits.push( t( 'tech.pinned' ) );
		}

		if ( evidence.movingOver ) {
			hits.push( t( 'tech.movingOver' ) );
		}

		if ( evidence.adminBarPoints ) {
			hits.push( t( 'tech.adminBarPoints', number( evidence.adminBarPoints ) ) );
		}

		sections.push( { key: 'reach', title: t( 'tech.reach' ), paragraphs: reach }, { key: 'evidence', title: t( 'tech.blockers' ), paragraphs: hits } );
	} else {
		sections.push( {
			key: 'reach',
			title: t( 'tech.reach' ),
			rows: [
				{ label: t( 'tech.pointerSource' ), value: evidence.inherited ? identityText( evidence.source ) : t( 'tech.pointerSelf' ), mono: evidence.inherited },
				{ label: t( 'tech.passesTo' ), value: identityText( evidence.passesTo ), mono: true },
			],
			paragraphs: reach,
		} );
	}

	sections.push(
		{ key: 'why', title: t( 'tech.why' ), paragraphs: [ t( blocked ? 'tech.why.clickBlocked' : 'tech.why.clickPointer' ) ] },
		{ key: 'next', title: t( 'tech.next' ), paragraphs: [ finding.recommendation ] }
	);

	const others = finding.contributors.slice( 1 );

	if ( others.length ) {
		sections.push( {
			key: 'others',
			title: t( 'tech.alsoBlocked' ),
			contributors: others.slice( 0, MAX_OTHERS ).map( ( contributor, offset ) => ( {
				index: offset + 1,
				label: identityText( contributor.identity ),
				text: t( 'tech.reachValue', '0', number( contributor.evidence.sampled ) ),
			} ) ),
		} );

		if ( others.length > MAX_OTHERS ) {
			sections.push( { key: 'more', title: '', paragraphs: [ t( 'tech.alsoMore', number( others.length - MAX_OTHERS ) ) ] } );
		}
	}

	sections.push( {
		key: 'measured',
		title: '',
		paragraphs: [ t( 'tech.measured', px( evidence.viewport.width ), px( evidence.viewport.height ), number( evidence.devicePixelRatio ) ), t( 'tech.currentScroll' ) ],
	} );

	return sections;
}

/**
 * A share as a percentage.
 *
 * @param {number} share Fraction.
 * @return {string} e.g. "72%".
 */
function percent( share ) {
	return Math.round( share * 100 ) + '%';
}

/**
 * The technical sections for a Floating UI finding.
 *
 * In the order somebody debugging would ask: which element is covered, what
 * is on top of it and what that element's CSS is, how much it takes and how
 * that was measured, and only then why it matters. Where Click Doctor found
 * the same thing from a control's side, that is said here rather than on a
 * second card.
 *
 * @param {Object}        finding    Finding.
 * @param {Object}        strings    Strings.
 * @param {Array<Object>} superseded Findings this one was chosen over.
 * @return {Array<Object>} Sections.
 */
function floatingSections( finding, strings, superseded ) {
	const { t, px, number } = strings;
	const primary = finding.contributors[ 0 ];
	const facts = primary.evidence;
	const main = facts.coveredBy[ 0 ];
	const sections = [];
	const coveredNotes = [];

	if ( facts.face ) {
		coveredNotes.push( t( 'tech.floatingFace', identityText( facts.face ) ) );
	}

	for ( const fact of [ 'frame', 'shadow' ] ) {
		if ( facts[ fact ] ) {
			coveredNotes.push( t( 'tech.' + fact ) );
		}
	}

	sections.push( {
		key: 'covered',
		title: t( 'tech.floatingCovered' ),
		rows: [ { label: t( 'tech.selector' ), value: identityText( facts.identity ), mono: true } ],
		code: facts.items.map( cssLine ),
		paragraphs: coveredNotes,
	} );

	const topNotes = [];

	if ( main.hit ) {
		topNotes.push( t( 'tech.hitLeaf', identityText( main.hit ) ) );
	}

	for ( const fact of [ 'frame', 'shadow' ] ) {
		if ( main[ fact ] ) {
			topNotes.push( t( 'tech.' + fact ) );
		}
	}

	sections.push(
		{
			key: 'onTop',
			title: t( 'tech.floatingOnTop' ),
			rows: facts.coveredBy.map( ( cover ) => ( { label: t( 'tech.selector' ), value: identityText( cover.identity ), mono: true } ) ),
			paragraphs: topNotes,
		},
		{ key: 'onTopCss', title: t( 'tech.floatingOnTopCss' ), code: main.items.map( cssLine ) }
	);

	const overlap = facts.coveredBy.map( ( cover ) => t( 'tech.floatingShare', number( cover.points ), number( facts.surface ), identityText( cover.identity ), percent( cover.share ) ) );

	overlap.push( t( 'tech.floatingPitch', px( facts.pitch ) ) );

	if ( facts.overlapBox ) {
		overlap.push( t( 'tech.floatingBoxes', px( facts.overlapBox.width ), px( facts.overlapBox.height ) ) );
	}

	if ( facts.adminBarPoints ) {
		overlap.push( t( 'tech.adminBarPoints', number( facts.adminBarPoints ) ) );
	}

	sections.push( { key: 'overlap', title: t( 'tech.floatingOverlap' ), paragraphs: overlap } );

	const why = [ t( 'tech.why.floating' ) ];

	if ( superseded.length ) {
		const controls = superseded.flatMap( ( other ) => other.contributors.map( ( control ) => identityText( control.identity ) ) );

		why.push( t( 'tech.floatingClick', controls.join( ', ' ) ) );
	}

	sections.push( { key: 'why', title: t( 'tech.why' ), paragraphs: why }, { key: 'next', title: t( 'tech.next' ), paragraphs: [ finding.recommendation ] } );

	const others = finding.contributors.slice( 1 );

	if ( others.length ) {
		sections.push( {
			key: 'others',
			title: t( 'tech.floatingAlso' ),
			contributors: others.map( ( contributor, offset ) => ( {
				index: offset + 1,
				label: identityText( contributor.identity ),
				text: t( 'tech.floatingOtherShare', percent( contributor.evidence.share ), identityText( contributor.evidence.coveredBy[ 0 ].identity ) ),
			} ) ),
		} );
	}

	sections.push( {
		key: 'measured',
		title: '',
		paragraphs: [ t( 'tech.measured', px( finding.evidence.viewport.width ), px( finding.evidence.viewport.height ), number( finding.evidence.devicePixelRatio ) ), t( 'tech.floatingCurrent' ) ],
	} );

	return sections;
}

/**
 * The technical sections for an Anchor finding.
 *
 * For a hidden landing, in the order somebody debugging would ask: which
 * fragment and which element it went to, what is over it, how much of the
 * first line that hides, and where the page is - with the scroll-margin and
 * scroll-padding that decided it quoted as the browser computed them. For a
 * link with no destination: the link, what the browser found (nothing), why it
 * is still worth a look, and what cannot be known from here.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Array<Object>} Sections.
 */
function anchorSections( finding, strings ) {
	const { t, px, number } = strings;
	const facts = finding.contributors[ 0 ].evidence;
	const sections = [];

	if ( 'anchor.unresolved' === facts.rule ) {
		sections.push(
			{
				key: 'link',
				title: t( 'tech.anchorLink' ),
				rows: [
					{ label: t( 'tech.selector' ), value: identityText( finding.contributors[ 0 ].identity ), mono: true },
					{ label: t( 'tech.anchorFragment' ), value: facts.fragment, mono: true },
				],
			},
			{ key: 'destination', title: t( 'tech.anchorTarget' ), paragraphs: [ t( 'tech.anchorNone', facts.fragment.slice( 1 ) ) ] },
			{
				key: 'evidence',
				title: t( 'tech.why' ),
				paragraphs: [ t( 'tech.anchorWorking', number( facts.working ), facts.list ? identityText( facts.list ) : '', facts.neighbours.join( ', ' ) ), t( 'tech.anchorScript' ), t( 'tech.why.anchorUnresolved' ) ],
			},
			{ key: 'next', title: t( 'tech.next' ), paragraphs: [ finding.recommendation ] }
		);

		const others = finding.contributors.slice( 1 );

		if ( others.length ) {
			sections.push( {
				key: 'others',
				title: t( 'tech.anchorLinksAlso' ),
				contributors: others.slice( 0, MAX_OTHERS ).map( ( contributor, offset ) => ( { index: offset + 1, label: identityText( contributor.identity ), text: facts.fragment } ) ),
			} );
		}
	} else {
		const box = facts.targetRect;
		const destination = [];

		if ( facts.raw !== facts.fragment.slice( 1 ) ) {
			destination.push( t( 'tech.anchorRaw', '#' + facts.raw ) );
		}

		if ( 'name' === facts.via ) {
			destination.push( t( 'tech.anchorName' ) );
		}

		if ( facts.duplicates > 1 ) {
			destination.push( t( 'tech.anchorDuplicates', number( facts.duplicates ) ) );
		}

		destination.push( t( 'tech.anchorBox', px( box.top ), px( box.width ), px( box.height ) ), t( 'tech.anchorLine', px( facts.line.height ), px( facts.line.top ) ) );

		if ( facts.lineElement ) {
			destination.push( t( facts.line.within ? 'tech.anchorLineIn' : 'tech.anchorLineAfter', identityText( facts.lineElement ) ) );
		}

		const cover = [];

		if ( facts.layer ) {
			cover.push( t( 'tech.anchorLayer', identityText( facts.layer ) ) );
		}

		if ( facts.hit ) {
			cover.push( t( 'tech.hitLeaf', identityText( facts.hit ) ) );
		}

		if ( facts.also.length ) {
			cover.push( t( 'tech.anchorAlso', facts.also.map( identityText ).join( ', ' ) ) );
		}

		const hidden = [ t( 'tech.anchorHiddenValue', px( facts.hidden ), px( facts.line.height ), px( facts.coverBottom ) ), t( 'tech.anchorPoints', number( facts.points ) ) ];

		if ( facts.adminBarPoints ) {
			hidden.push( t( 'tech.adminBarPoints', number( facts.adminBarPoints ) ) );
		}

		const scroll = [ t( 'tech.anchorScrollValue', px( finding.evidence.scroll.y ) ) ];

		for ( const area of facts.areas ) {
			scroll.push( t( 'tech.anchorArea', identityText( area.identity ), px( area.offset ), area.padding ) );
		}

		scroll.push( t( 'aligned' === facts.landing ? 'tech.anchorAligned' : 'tech.anchorClamped' ) );

		sections.push(
			{
				key: 'destination',
				title: t( 'tech.anchorTarget' ),
				rows: [
					{ label: t( 'tech.anchorFragment' ), value: facts.fragment, mono: true },
					{ label: t( 'tech.selector' ), value: identityText( facts.target ), mono: true },
				],
				paragraphs: destination,
			},
			{ key: 'cover', title: t( 'tech.anchorCover' ), rows: [ { label: t( 'tech.selector' ), value: identityText( facts.cover ), mono: true } ], code: facts.items.map( cssLine ), paragraphs: cover },
			{ key: 'hidden', title: t( 'tech.anchorHidden' ), paragraphs: hidden },
			{
				key: 'scroll',
				title: t( 'tech.anchorScroll' ),
				code: [ cssLine( { property: 'scroll-margin-top', value: facts.margin, note: t( 'tech.anchorOnTarget' ) } ), cssLine( { property: 'scroll-padding-top', value: facts.padding, note: t( 'tech.anchorOnPage' ) } ) ],
				paragraphs: scroll,
			},
			{ key: 'why', title: t( 'tech.why' ), paragraphs: [ t( 'tech.why.anchor' ) ] },
			{ key: 'next', title: t( 'tech.next' ), paragraphs: [ finding.recommendation ] }
		);
	}

	sections.push( {
		key: 'measured',
		title: '',
		paragraphs: [ t( 'tech.measured', px( finding.evidence.viewport.width ), px( finding.evidence.viewport.height ), number( finding.evidence.devicePixelRatio ) ), t( 'tech.anchorCurrent' ) ],
	} );

	return sections;
}

/**
 * What is announced when Show Elements draws a finding.
 *
 * Each Doctor measures a different thing, so each says a different sentence.
 * Assembling them here rather than in the panel keeps the panel free of any
 * knowledge of what a particular Doctor put in its evidence.
 *
 * @param {Object} finding Finding.
 * @param {number} index   Contributor index.
 * @param {Object} strings Strings.
 * @return {string} The announcement.
 */
export function showAnnouncement( finding, index, strings ) {
	const contributor = finding.contributors[ index ];

	if ( ! contributor ) {
		return '';
	}

	const label = identityText( contributor.identity );

	if ( 'anchor' === finding.doctor ) {
		return 'anchor.obscured' === finding.ruleId ? strings.t( 'show.anchorShown', label, identityText( finding.relatedIdentities[ 0 ] ) ) : strings.t( 'show.anchorLink', label );
	}

	if ( 'floating' === finding.doctor ) {
		return strings.t( 'show.floatingShown', label, identityText( contributor.evidence.coveredBy[ 0 ].identity ) );
	}

	if ( 'click' === finding.doctor ) {
		return finding.relatedIdentities.length && 'click.blocked' === finding.ruleId
			? strings.t( 'show.clickShown', label, identityText( finding.relatedIdentities[ 0 ] ) )
			: strings.t( 'show.clickNoPointer', label );
	}

	if ( contributor.evidence && contributor.evidence.lock ) {
		return strings.t( 'show.lockShown', label, strings.px( finding.evidence.hidden ) );
	}

	if ( 'sticky' === finding.doctor ) {
		const best = finding.evidence.best;

		let detail = strings.t( 'show.stickyNoInset' );

		if ( best ) {
			detail = best.capacity > 0 ? strings.t( 'show.stickyTravel', strings.px( best.capacity ) ) : strings.t( 'show.stickyNoTravel' );
		}

		return strings.t( 'show.stickyShown', label, detail );
	}

	return strings.t( 'show.shown', label, strings.px( contributor.evidence.overhang ), strings.t( 'edge.' + contributor.evidence.physicalEdge ) );
}

/**
 * The findings the arbiter dropped because this one carries their problem.
 *
 * @param {Object} state   Session state.
 * @param {Object} finding Finding.
 * @return {Array<Object>} Dropped findings.
 */
export function supersededBy( state, finding ) {
	return ( state.dropped || [] ).filter( ( entry ) => entry.by === finding.id ).map( ( entry ) => entry.finding );
}

/**
 * Everything the panel shows about one finding.
 *
 * @param {Object}        finding      Finding.
 * @param {Object}        strings      Strings.
 * @param {Array<Object>} [superseded] Findings the arbiter dropped in favour of this one.
 * @return {Object} The finding, in words.
 */
export function present( finding, strings, superseded ) {
	const primary = finding.contributors[ 0 ] || null;
	const sticky = 'sticky' === finding.doctor && finding.evidence && finding.evidence.scrollContext;
	const click = 'click' === finding.doctor && finding.evidence && finding.evidence.viewport;
	const floating = 'floating' === finding.doctor && !! primary && !! primary.evidence.coveredBy;
	const anchor = 'anchor' === finding.doctor && !! primary && !! finding.evidence.viewport;
	const obscured = anchor && 'anchor.obscured' === finding.ruleId;
	const lock = 'viewport' === finding.doctor && !! finding.evidence && 'lock' === finding.evidence.outcome;

	let who = null;

	if ( primary ) {
		// `level` is the key, for the panel's confidence meter; `confidence` is
		// the word, which is what the reader and the clipboard both get.
		who = { label: identityText( primary.identity ), level: primary.confidence, confidence: strings.t( 'confidence.' + primary.confidence ) };
	} else if ( finding.identity ) {
		who = { label: identityText( finding.identity ), level: null, confidence: null };
	}

	let sections = [];

	if ( lock ) {
		sections = lockSections( finding, strings );
	} else if ( 'viewport' === finding.doctor && finding.evidence && finding.evidence.page ) {
		sections = viewportSections( finding, strings );
	} else if ( sticky ) {
		sections = stickySections( finding, strings );
	} else if ( click ) {
		sections = clickSections( finding, strings );
	} else if ( floating ) {
		sections = floatingSections( finding, strings, superseded || [] );
	} else if ( anchor ) {
		sections = anchorSections( finding, strings );
	} else if ( finding.recommendation || finding.technical ) {
		sections = [ { key: 'next', title: strings.t( 'tech.next' ), paragraphs: [ finding.technical, finding.recommendation ].filter( Boolean ) } ];
	}

	// Something to try goes straight after what to check, so the two read as
	// one answer: the condition to look at, then a measured change to test.
	const next = sections.findIndex( ( section ) => 'next' === section.key );
	const extra = next === -1 ? null : suggestion( finding, strings );

	if ( extra ) {
		sections.splice( next + 1, 0, extra );
	}

	return {
		title: finding.title,
		severity: strings.t( 'severity.' + finding.severity ),
		condition: strings.t( 'card.pageCondition', strings.t( 'confidence.' + finding.confidence ) ),
		summary: finding.explanation,
		primary: who,
		// A Click finding is about a control, a Floating one about the component
		// that is covered, and an Anchor one about a destination or a link -
		// none of them is a culprit.
		primaryLabel: strings.t(
			click ? 'tech.control' : floating ? 'tech.floatingCovered' : anchor ? ( obscured ? 'tech.anchorTarget' : 'tech.anchorLink' ) : lock ? 'tech.lockOn' : 'card.likelyContributor'
		),
		// Sticky, Click, Floating and Anchor findings are always about named
		// elements, so there is always something to show; Viewport findings
		// need an edge. Every Doctor's is the same action, Show Elements: what
		// it draws is always the element and what its finding measured around it.
		canShow: !! primary && ( sticky || click || floating || anchor || lock || ( !! primary.evidence && !! primary.evidence.physicalEdge ) ),
		sections,
	};
}

/**
 * Which Doctors finished, could not finish, or did not run.
 *
 * @param {Object} state Session state.
 * @return {Object} { ran, unfinished, skipped }.
 */
export function summarize( state ) {
	return {
		ran: state.doctors.filter( ( doctor ) => DOCTOR_STATE.COMPLETE === doctor.state ),
		unfinished: state.doctors.filter( ( doctor ) => DOCTOR_STATE.FAILED === doctor.state || DOCTOR_STATE.PARTIAL === doctor.state ),
		skipped: state.doctors.filter( ( doctor ) => DOCTOR_STATE.SKIPPED === doctor.state ),
	};
}

/**
 * The scan status line, shared by the panel and the full report.
 *
 * @param {Object} state   Session state.
 * @param {Object} summary From summarize().
 * @param {Object} strings Strings.
 * @return {string} Text.
 */
export function statusText( state, summary, strings ) {
	const { t } = strings;

	if ( SESSION_STATE.CHECKING === state.state ) {
		return t( 'status.checking' );
	}

	if ( SESSION_STATE.FAILED === state.state ) {
		return t( 'status.failed' );
	}

	if ( SESSION_STATE.COMPLETE !== state.state ) {
		return t( 'status.waiting' );
	}

	if ( state.stale ) {
		return t( 'stale.viewport' );
	}

	// A scan that found three things and could not finish two checks has not
	// completed, whatever the three things were. Saying "Scan complete" over
	// the top of two failed rows would make the failure look like a detail.
	if ( state.findings.length ) {
		return summary.unfinished.length
			? t( 'status.issuesIncomplete', strings.number( state.findings.length ) )
			: t( 'status.issues', strings.number( state.findings.length ) );
	}

	if ( summary.unfinished.length ) {
		return t( 'status.incomplete' );
	}

	return summary.ran.length ? t( 'status.noIssues' ) : t( 'empty.noChecks' );
}

/**
 * The word shown beside a Doctor.
 *
 * @param {Object} doctor  Doctor state.
 * @param {Object} strings Strings.
 * @return {string} Label.
 */
export function doctorStateText( doctor, strings ) {
	const { t } = strings;

	switch ( doctor.state ) {
		case DOCTOR_STATE.RUNNING:
			return t( 'state.checking' );
		case DOCTOR_STATE.COMPLETE:
			return t( doctor.findings.length ? 'state.issues' : 'state.noIssues' );
		case DOCTOR_STATE.PARTIAL:
			return t( 'state.incomplete' );
		case DOCTOR_STATE.FAILED:
			return t( 'state.failed' );
		case DOCTOR_STATE.SKIPPED:
			return t( 'state.unavailable' );
		default:
			return t( 'state.waiting' );
	}
}

/**
 * What a Doctor looks for, as the symptom a site owner sees, or null for a
 * Doctor that has none (a test Doctor, a future one). The Doctor's id and
 * name are unchanged; this is the line read first.
 *
 * @param {Object} doctor  Doctor, or its state.
 * @param {Object} strings Strings.
 * @return {string|null} Symptom.
 */
export function symptomText( doctor, strings ) {
	return strings.has( 'symptom.' + doctor.id ) ? strings.t( 'symptom.' + doctor.id ) : null;
}

/**
 * Technical details as indented plain text: Copy Details, the full report and
 * Copy Element Report all write sections this one way.
 *
 * @param {Array<Object>} sections Sections, in present()'s shape.
 * @return {Array<string>} Lines.
 */
export function sectionLines( sections ) {
	const lines = [];

	for ( const section of sections ) {
		lines.push( '' );

		if ( section.title ) {
			lines.push( section.title );
		}

		for ( const paragraph of section.intro || [] ) {
			lines.push( '  ' + paragraph );
		}

		for ( const row of section.rows || [] ) {
			lines.push( '  ' + row.label + ': ' + row.value );
		}

		for ( const code of section.code || [] ) {
			lines.push( '  ' + code );
		}

		for ( const paragraph of section.paragraphs || [] ) {
			lines.push( '  ' + paragraph );
		}

		for ( const contributor of section.contributors || [] ) {
			lines.push( '  ' + contributor.label + ' - ' + contributor.text );
		}
	}

	return lines;
}

/**
 * The plain-text details of one finding, for the clipboard.
 *
 * `meta.bare` leaves out the header and the closing note, for the full
 * report, which states both once for every finding.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @param {Object} meta    Plugin version, page URL, Doctor title, superseded findings, bare.
 * @return {string} Text.
 */
export function detailsText( finding, strings, meta ) {
	const { t } = strings;
	const view = present( finding, strings, meta.superseded );

	const lines = meta.bare
		? [ finding.explanation ]
		: [
				t( 'copy.product', meta.version || '' ).trim(),
				t( 'copy.doctor' ) + ': ' + ( meta.doctorTitle || finding.doctor ),
				t( 'copy.finding' ) + ': ' + finding.title,
				t( 'copy.severity' ) + ': ' + view.severity,
				t( 'copy.pageCondition' ) + ': ' + t( 'confidence.' + finding.confidence ),
				t( 'copy.rule' ) + ': ' + finding.ruleId,
				t( 'copy.url' ) + ': ' + safeUrl( meta.url ),
				'',
				finding.explanation,
		  ];

	if ( view.primary ) {
		lines.push( '', view.primaryLabel + ( view.primary.confidence ? ' (' + view.primary.confidence + ')' : '' ) + ': ' + view.primary.label );
	}

	lines.push( ...sectionLines( view.sections ) );

	if ( ! meta.bare ) {
		lines.push( '', t( 'panel.adminNote' ) );
	}

	return lines.join( '\n' );
}
