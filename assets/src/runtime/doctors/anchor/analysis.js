/**
 * Anchor Doctor: the measurement - two of them, independent of each other.
 *
 *   landing   the address -> native resolution -> the browser agrees (:target)
 *             -> rendered, not pinned -> the page is at the landing -> the
 *             first line -> hit tests along it -> the page's foreground
 *
 *   links     snapshot links -> same document, by the URL parser -> native
 *             resolution, once per fragment -> the ones with nowhere to go ->
 *             visible, not scripted -> the company they keep
 *
 * Only the active destination is ever hit tested, and only along one line of
 * it: one fragment navigation has happened, and it is the only one there is
 * evidence for. No link is hit tested, and no link is compared against a
 * header: a link that would land badly if somebody followed it is a
 * prediction, and this Doctor does not predict.
 */

import { threshold } from '../../config/thresholds.js';
import { resolve, decode, fragmentOf, documentBase, sameDocumentHash } from './fragment.js';
import { destinationOf, landingOf, firstLine } from './landing.js';
import { coverOf, foregroundOf } from './cover.js';

/** Attributes that say a script has taken a link over. */
const SCRIPTED = [ 'aria-controls', 'aria-expanded', 'aria-haspopup', 'onclick' ];

/**
 * Runs an analysis once per scan, remembering a failure as well as a result.
 *
 * @param {Object}   scan    Scan context.
 * @param {string}   key     Memo key.
 * @param {Function} analyse The analysis.
 * @return {Object} Its result.
 */
function once( scan, key, analyse ) {
	const memo = scan.memo;

	if ( memo && memo.has( key ) ) {
		const cached = memo.get( key );

		if ( cached.error ) {
			throw cached.error;
		}

		return cached.value;
	}

	try {
		const value = analyse( scan );

		if ( memo ) {
			memo.set( key, { value } );
		}

		return value;
	} catch ( error ) {
		if ( memo ) {
			memo.set( key, { error } );
		}

		throw error;
	}
}

/**
 * Hands counters to the instruments.
 *
 * @param {Object} scan   Scan context.
 * @param {string} prefix Counter prefix.
 * @param {Object} counts Counters.
 */
function report( scan, prefix, counts ) {
	for ( const [ name, value ] of Object.entries( counts ) ) {
		scan.instruments.count( prefix + name, value );
	}
}

/**
 * The landing on the active fragment, and whether its first line is hidden.
 *
 * @param {Object} scan Scan context.
 * @return {Object} { landing, counts }: landing is null unless it is hidden.
 */
export function landingAnalysis( scan ) {
	return once( scan, 'anchor.landing', ( context ) => {
		const counts = {
			active: 0,
			directive: 0,
			vertical: 0,
			none: 0,
			top: 0,
			resolved: 0,
			notTarget: 0,
			notRendered: 0,
			pinned: 0,
			nested: 0,
			unreadPadding: 0,
			moved: 0,
			lineAligned: 0,
			atTop: 0,
			noLine: 0,
			points: 0,
			visible: 0,
			foreground: 0,
			obscured: 0,
		};

		context.instruments.start( 'anchor:landing' );

		const landing = measure( context, counts );

		report( context, 'anchor.', counts );
		context.instruments.stop( 'anchor:landing' );

		return { landing, counts };
	} );
}

/**
 * Does the landing work.
 *
 * @param {Object} scan   Scan context.
 * @param {Object} counts Counters.
 * @return {Object|null} The hidden landing, or null.
 */
function measure( scan, counts ) {
	const { fragment, directive } = fragmentOf( scan.context.hash );

	if ( ! fragment ) {
		counts.directive += directive ? 1 : 0;
		return null;
	}

	counts.active = 1;

	if ( 'vertical' !== scan.axes.blockAxis ) {
		counts.vertical++;
		return null;
	}

	const found = resolve( fragment );

	if ( ! found || found.top ) {
		counts[ found ? 'top' : 'none' ]++;
		return null;
	}

	counts.resolved++;

	const target = destinationOf( scan, found, counts );

	if ( ! target ) {
		return null;
	}

	const rect = scan.snapshot.for( target ).rect;
	const where = landingOf( scan, target, rect, counts );

	if ( ! where ) {
		return null;
	}

	const line = firstLine( scan, target, rect );

	if ( ! line ) {
		counts.noLine++;
		return null;
	}

	const cover = coverOf( scan, target, line, counts );

	if ( ! cover.hidden ) {
		counts.visible++;
		scan.instruments.note( 'anchor destination not hidden', { fragment, reason: cover.reason } );
		return null;
	}

	const foreground = foregroundOf( scan, target );

	if ( foreground ) {
		counts.foreground++;
		scan.instruments.note( 'anchor destination behind the foreground', { fragment, reason: foreground } );
		return null;
	}

	counts.obscured = 1;

	return { fragment, display: decode( fragment ), via: found.via, target, rect, where, line, cover };
}

/**
 * Whether a script has visibly taken a link over.
 *
 * @param {Element} link Link.
 * @return {boolean} Whether it has.
 */
function scripted( link ) {
	const role = ( link.getAttribute( 'role' ) || '' ).trim().split( /\s+/ )[ 0 ] || 'link';

	return 'link' !== role || SCRIPTED.some( ( name ) => link.hasAttribute( name ) );
}

/**
 * The list a link belongs to: its navigation landmark, or failing that the
 * outermost list around it, so a nested table of contents is one list.
 *
 * @param {Object}  scan Scan context.
 * @param {Element} link Link.
 * @return {Element|null} The list.
 */
function listOf( scan, link ) {
	let list = null;

	for ( const ancestor of scan.ancestors.chain( link ) ) {
		if ( 'NAV' === ancestor.tagName || 'navigation' === ancestor.getAttribute( 'role' ) ) {
			return ancestor;
		}

		if ( 'UL' === ancestor.tagName || 'OL' === ancestor.tagName ) {
			list = ancestor;
		}
	}

	return list;
}

/**
 * Whether native navigation to this element goes anywhere: it is laid out,
 * and not inside anything hidden (AN-RESOLVE-TT).
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} element Element.
 * @return {boolean} Whether it does.
 */
function reachable( scan, element ) {
	const entry = scan.snapshot.for( element );

	return !! entry && 'none' !== entry.display && 'contents' !== entry.display && ! scan.visibility.hiddenByAncestor( element );
}

/**
 * Whether a visitor could follow a link now.
 *
 * @param {Object} scan  Scan context.
 * @param {Object} entry Its snapshot entry.
 * @return {boolean} Whether they could.
 */
function followable( scan, entry ) {
	const facts = scan.visibility.facts( entry.element, entry.rect );

	return 'a' === entry.tag && facts.hasGeometry && ! facts.visibilityHidden && ! scan.visibility.hiddenByAncestor( entry.element ) && ! scan.visibility.transparentBy( entry.element ) && ! entry.element.closest( '[inert]' );
}

/**
 * Every same-document link on the page, and those whose fragment has nowhere
 * native to go while the list they are in plainly does.
 *
 * @param {Object} scan Scan context.
 * @return {Object} { missing, counts }.
 */
export function linkAnalysis( scan ) {
	return once( scan, 'anchor.links', ( context ) => {
		const counts = { links: 0, otherDocument: 0, sameDocument: 0, directive: 0, top: 0, resolved: 0, unresolved: 0, scripted: 0, unfollowable: 0, noEvidence: 0, reported: 0 };

		context.instruments.start( 'anchor:links' );

		const missing = census( context, counts );

		report( context, 'anchor.link.', counts );
		context.instruments.stop( 'anchor:links' );

		return { missing, counts };
	} );
}

/**
 * Does the census.
 *
 * @param {Object} scan   Scan context.
 * @param {Object} counts Counters.
 * @return {Array<Object>} Fragments with nowhere to go, and their links.
 */
function census( scan, counts ) {
	const base = documentBase();
	const resolutions = new Map();
	const unresolved = new Map();
	const working = new Map();

	for ( const entry of scan.snapshot.entries ) {
		const link = entry.element;

		// HTML links only: an SVG link's href is not a URL string.
		if ( ( 'a' !== entry.tag && 'area' !== entry.tag ) || entry.chrome || 'string' !== typeof link.href || ! link.hasAttribute( 'href' ) ) {
			continue;
		}

		counts.links++;

		const hash = sameDocumentHash( link.href, base );

		if ( null === hash ) {
			counts.otherDocument++;
			continue;
		}

		counts.sameDocument++;

		const { fragment, directive } = fragmentOf( hash );

		if ( directive && ! fragment ) {
			counts.directive++;
			continue;
		}

		if ( ! resolutions.has( fragment ) ) {
			resolutions.set( fragment, resolve( fragment ) );
		}

		const found = resolutions.get( fragment );
		const list = listOf( scan, link );

		if ( found && found.top ) {
			counts.top++;
		} else if ( found ) {
			counts.resolved++;

			if ( list && reachable( scan, found.element ) ) {
				if ( ! working.has( list ) ) {
					working.set( list, new Set() );
				}

				working.get( list ).add( found.element );
			}
		} else {
			counts.unresolved++;

			if ( ! unresolved.has( fragment ) ) {
				unresolved.set( fragment, [] );
			}

			unresolved.get( fragment ).push( { entry, list } );
		}
	}

	const missing = [];

	for ( const [ fragment, sources ] of unresolved ) {
		const links = sources.filter( ( source ) => {
			if ( scripted( source.entry.element ) ) {
				counts.scripted++;
				return false;
			}

			if ( ! followable( scan, source.entry ) ) {
				counts.unfollowable++;
				return false;
			}

			return true;
		} );

		let best = null;

		for ( const source of links ) {
			const neighbours = source.list && working.has( source.list ) ? working.get( source.list ) : new Set();

			if ( ! best || neighbours.size > best.neighbours.size ) {
				best = { list: source.list, neighbours };
			}
		}

		if ( ! best || best.neighbours.size < threshold( 'anchorGroupEvidence' ) ) {
			counts.noEvidence += links.length ? 1 : 0;
			continue;
		}

		counts.reported++;
		missing.push( { fragment, display: decode( fragment ), links: links.map( ( source ) => source.entry.element ), list: best.list, neighbours: [ ...best.neighbours ] } );
	}

	return missing;
}
