/**
 * Something to try: a measured, conditional next step for one finding.
 *
 * The recommendation says what to look at. This says what might change it,
 * and only where the finding's own evidence justifies it: a min-width quoted
 * back as `min(420px, 100%)` because 420px was measured, sticky moved to the
 * header part because the header part was measured to have room, a scroll
 * margin because the covering header was measured to end at 92px. Where the
 * evidence does not single out a change - a z-index stack, a negative margin
 * that may be a full-width alignment - there is no suggestion, rather than a
 * universal one.
 *
 * Every suggestion is conditional ("if it is meant to..."), names one element
 * by its own selector, and is labelled as untested: Frontend Doctor is
 * read-only and has applied none of it. Selectors built from the page's
 * structure (`div:nth-of-type(3) > ...`) are never put in a CSS rule, because a
 * rule written against them breaks with the next edit to the page; the
 * declarations are given on their own instead. A class selector was unique on
 * this page only, and the reader is told so.
 *
 * Plain strings out, like present.js: the panel, Copy Details and Copy Report
 * all receive the same section.
 */

/** Selectors safe to put in a CSS rule: an id, or a tag with classes. Never a structural path. */
const RULE_SAFE = /^(#|[a-z][a-z0-9-]*\.)[^\s>+~[]+$/i;

/** Replaced elements whose height follows their width when it is auto. */
const PROPORTIONAL = [ 'img', 'video', 'svg', 'canvas', 'picture' ];

/**
 * A suggestion as a section, or null.
 *
 * @param {Object} strings Strings.
 * @param {Object} target  { identity }: whom the CSS is for, or null for text only.
 * @param {Array}  lines   Declarations, e.g. [ 'max-width: 100%' ].
 * @param {Array}  text    Paragraphs before the code.
 * @return {Object} Section.
 */
function section( strings, target, lines, text ) {
	const { t } = strings;

	if ( ! lines.length ) {
		return { key: 'try', title: t( 'tech.try' ), intro: text, paragraphs: [ t( 'try.untested' ) ] };
	}

	const selector = target && target.selector && RULE_SAFE.test( target.selector ) ? target.selector : null;
	const body = lines.map( ( line ) => line + ';' ).join( ' ' );
	const paragraphs = [];

	if ( ! selector ) {
		paragraphs.push( t( 'try.noSelector' ) );
	} else if ( '#' !== selector[ 0 ] ) {
		paragraphs.push( t( 'try.scope' ) );
	}

	paragraphs.push( t( 'try.caveat' ) );

	return { key: 'try', title: t( 'tech.try' ), intro: text, code: [ selector ? selector + ' { ' + body + ' }' : body ], paragraphs };
}

/**
 * The quoted value of one property, or null.
 *
 * @param {Array<Object>} items Evidence items.
 * @param {string}        name  Property.
 * @return {string|null} Value.
 */
function valueOf( items, name ) {
	const found = ( items || [] ).find( ( item ) => item.property === name );

	return found ? found.value : null;
}

/**
 * Viewport Doctor: scroll and clipped findings.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Object|null} Section.
 */
function viewportTry( finding, strings ) {
	const { t } = strings;
	const primary = finding.contributors[ 0 ];

	if ( ! primary || ! primary.evidence ) {
		return null;
	}

	const facts = primary.evidence;
	const items = facts.items || [];
	const who = primary.identity;

	switch ( facts.recommendation ) {
		case 'minWidth': {
			const value = valueOf( items, 'min-width' );

			return section( strings, who, [ 'min-width: min(' + value + ', 100%)' ], [ t( 'try.minWidth', value ) ] );
		}

		case 'width':
			return section( strings, who, [ 'max-width: 100%' ], [ t( 'try.width' ) ] );

		case 'viewportWidth':
			return section( strings, who, [ 'width: 100%' ], [ t( 'try.viewportWidth', strings.px( finding.evidence.page.scrollbarGutter ) ) ] );

		case 'flexShrink':
			return section( strings, who, [ 'flex-shrink: 1' ], [ t( 'try.flexShrink' ) ] );

		case 'media': {
			if ( 'none' !== valueOf( items, 'max-width' ) ) {
				return null;
			}

			const proportional = PROPORTIONAL.indexOf( who.tag ) !== -1;

			return section( strings, who, proportional ? [ 'max-width: 100%', 'height: auto' ] : [ 'max-width: 100%' ], [ t( proportional ? 'try.media' : 'try.frame' ) ] );
		}

		case 'nowrap':
			return 'pre' === valueOf( items, 'white-space' )
				? section( strings, who, [ 'overflow-x: auto' ], [ t( 'try.pre' ) ] )
				: section( strings, who, [ 'white-space: normal' ], [ t( 'try.nowrap' ) ] );

		case 'text':
			return 'normal' === valueOf( items, 'overflow-wrap' ) ? section( strings, who, [ 'overflow-wrap: anywhere' ], [ t( 'try.text' ) ] ) : null;

		case 'transform': {
			// Only a sideways scroll is a reason, and only a container short of
			// the page itself is a target: clipping body is a site-wide change.
			const container = primary.containerIdentity;

			if ( 'scroll' !== finding.evidence.outcome || ! container || 'body' === container.tag || 'html' === container.tag ) {
				return null;
			}

			return section( strings, container, [ 'overflow-x: clip' ], [ t( 'try.transform', container.selector || container.label ) ] );
		}

		default:
			return null;
	}
}

/**
 * Viewport Doctor: a page with its scrolling turned off.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Object} Section.
 */
function lockTry( finding, strings ) {
	const { t } = strings;
	const evidence = finding.evidence;
	const steps = [];
	const inline = evidence.inline.find( ( item ) => item.on === evidence.source );

	if ( evidence.classes.length ) {
		steps.push( t( 'try.lockClass', evidence.classes[ 0 ].name, evidence.classes[ 0 ].on ) );
	}

	if ( inline ) {
		steps.push( t( 'try.lockInline', evidence.source ) );
	}

	if ( evidence.closedDialog ) {
		steps.push( t( 'try.lockDialog', evidence.closedDialog.selector || evidence.closedDialog.label ) );
	}

	if ( ! inline ) {
		steps.push( t( 'try.lockStylesheet', evidence.source ) );
	}

	steps.push( t( 'try.lockModal' ) );

	return section( strings, null, [], steps );
}

/**
 * Sticky Doctor.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Object|null} Section.
 */
function stickyTry( finding, strings ) {
	const { t } = strings;
	const evidence = finding.evidence;
	const primary = finding.contributors[ 0 ];

	if ( 'sticky.no-inset' === evidence.rule ) {
		return 'horizontal-tb' === evidence.writingMode ? section( strings, primary.identity, [ 'top: 0' ], [ t( 'try.stickyInset' ) ] ) : null;
	}

	if ( 'sticky.scroll-constraint' === evidence.rule ) {
		const context = evidence.scrollContext;
		const hidden = context.items.filter( ( item ) => /^overflow-/.test( item.property ) && 'hidden' === item.value );

		// Only overflow the author asked to hide. A container set to scroll
		// (auto, scroll) is a design to ask about, not one to undo.
		if ( ! hidden.length || context.items.some( ( item ) => 'contain' === item.property ) ) {
			return null;
		}

		const both = context.items.filter( ( item ) => /^overflow-/.test( item.property ) ).every( ( item ) => 'hidden' === item.value );
		const lines = both ? [ 'overflow: clip' ] : hidden.map( ( item ) => item.property + ': clip' );

		return section( strings, context.identity, lines, [ t( 'try.stickyClip', context.identity ? context.identity.selector || context.identity.label : '' ) ] );
	}

	const ancestor = evidence.ancestor;

	if ( ! ancestor ) {
		return null;
	}

	const text = [ t( 'try.stickyAncestor', ancestor.identity.selector || ancestor.identity.label, strings.px( ancestor.capacity ), ancestor.holder ? ancestor.holder.selector || ancestor.holder.label : '' ) ];
	const bar = evidence.adminBar;
	const inset = parseFloat( ancestor.inset ) || 0;

	// The offset is quoted as measured, never adjusted: an offset as tall as
	// the admin bar may be there to clear it (then visitors get a gap), or may
	// be the design. Only the reader can tell, so they are told how to check.
	if ( bar && 'top' === ancestor.edge && inset > 0 ) {
		text.push( /px$/.test( ancestor.inset ) && Math.abs( inset - bar.offset ) < 1 ? t( 'try.stickyAdminBar', ancestor.inset ) : t( 'try.anchorAdminBar' ) );
	}

	return section( strings, ancestor.identity, [ 'position: sticky', ancestor.edge + ': ' + ancestor.inset ], text );
}

/**
 * Click Doctor.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Object|null} Section.
 */
function clickTry( finding, strings ) {
	const { t } = strings;
	const evidence = finding.evidence;
	const primary = finding.contributors[ 0 ];

	if ( 'click.no-pointer' === evidence.rule ) {
		return evidence.inherited ? section( strings, primary.identity, [ 'pointer-events: auto' ], [ t( 'try.clickPointer', evidence.source.selector || evidence.source.label ) ] ) : null;
	}

	const main = evidence.blockers[ 0 ];

	if ( main.invisible ) {
		return section( strings, null, [], [ t( 'try.invisible' ) ] );
	}

	// A see-through layer with nothing of its own in the way. Not one that
	// contains the control, which would inherit the change, and not a frame,
	// whose content takes the clicks.
	return valueOf( main.items, 'background-color' ) && ! main.contains && ! main.frame
		? section( strings, main.identity, [ 'pointer-events: none' ], [ t( 'try.clickTransparent' ) ] )
		: null;
}

/**
 * Anchor Doctor: a landing under a fixed header.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Object|null} Section.
 */
function anchorTry( finding, strings ) {
	const { t } = strings;
	const facts = finding.contributors[ 0 ].evidence;

	// At the end of the page the browser could not align the target, and a
	// margin would not move it either.
	if ( 'anchor.obscured' !== facts.rule || 'aligned' !== facts.landing || facts.areas.length ) {
		return null;
	}

	const margin = parseFloat( facts.margin ) || 0;
	const needed = Math.ceil( margin + facts.coverBottom - facts.targetRect.top );

	if ( needed <= margin ) {
		return null;
	}

	const text = [ t( 'try.anchorMargin', strings.px( facts.coverBottom ), facts.cover.selector || facts.cover.label ) ];

	if ( finding.evidence.adminBar ) {
		text.push( t( 'try.anchorAdminBar' ) );
	}

	return section( strings, facts.target, [ 'scroll-margin-top: ' + needed + 'px' ], text );
}

/**
 * The suggestion for a finding, or null.
 *
 * @param {Object} finding Finding.
 * @param {Object} strings Strings.
 * @return {Object|null} A section: { key: 'try', title, paragraphs, code }.
 */
export function suggestion( finding, strings ) {
	const evidence = finding.evidence || {};

	switch ( finding.doctor ) {
		case 'viewport':
			if ( 'lock' === evidence.outcome ) {
				return lockTry( finding, strings );
			}

			return evidence.page ? viewportTry( finding, strings ) : null;

		case 'sticky':
			return evidence.scrollContext ? stickyTry( finding, strings ) : null;

		case 'click':
			return evidence.blockers || evidence.rule ? clickTry( finding, strings ) : null;

		case 'floating': {
			const primary = finding.contributors[ 0 ];

			return primary && primary.evidence.coveredBy && primary.evidence.coveredBy[ 0 ].invisible ? section( strings, null, [], [ strings.t( 'try.invisible' ) ] ) : null;
		}

		case 'anchor':
			return finding.contributors[ 0 ] && finding.contributors[ 0 ].evidence.coverBottom !== undefined ? anchorTry( finding, strings ) : null;

		default:
			return null;
	}
}
