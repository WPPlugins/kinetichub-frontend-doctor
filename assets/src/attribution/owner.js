/**
 * Who ships a stylesheet, and how that was found.
 *
 * Ownership answers "where was this CSS found", never "who did something
 * wrong", and every answer carries its basis:
 *
 *   location  the file's place: plugins/<slug>/, themes/<slug>/, wp-includes/,
 *             uploads/<builder>/, an optimizer's cache folder
 *   id        a style element id WordPress itself prints: global-styles,
 *             wp-custom-css, core-block-supports
 *   handle    inline CSS WordPress printed for a style handle. The handle is
 *             shown with what the page associates with it (the file enqueued
 *             under the same handle). It is not proof of who added the CSS:
 *             any plugin may add inline CSS to any handle, and Astra, for
 *             one, adds its own to WooCommerce's (docs/attribution-1.1.0.md §6)
 *   folder    a folder name alone: an optimizer's cache folder other than
 *             Autoptimize's, or a folder under uploads/ other than Elementor's.
 *             The folder is shown; no product is named from it
 *   none      not identifiable: a <style> without a known id, a stylesheet a
 *             script constructed, the style attribute
 *
 * Decisions (docs/decisions.md, 2026-12-08):
 * - D2: Google Fonts and Bunny Fonts stylesheets are recognised and explained,
 *   but they stay unreadable sheets: they cap confidence like any other.
 * - D5: no plugin is named from a handle's prefix.
 * - D6: Autoptimize's own unoptimized view is offered as text, verified for
 *   Autoptimize only. Other optimizers' and builders' folders were not
 *   verified (docs/attribution-1.1.0.md §6), so they are recognised as an
 *   optimized file or a file in uploads/<folder>, without a product name.
 *
 * `site` is the boot data (includes/class-khfd-assets.php): the content,
 * plugins and includes URLs, the template and stylesheet slugs, and whether
 * the theme is a block theme.
 *
 * Addresses are reduced to a place inside the site (plugins/<slug>/<file>,
 * never a query string) or to another site's host.
 */

import { clean, safeName } from './safe.js';

/** Autoptimize's cache folder: verified (M4c §6). */
const AUTOPTIMIZE = /\/cache\/autoptimize\//;

/**
 * Optimizer and cache folders by convention, directly under wp-content or
 * uploads (WP Rocket, LiteSpeed, W3 Total Cache, SiteGround, Divi...): not
 * verified. A cache/ folder deeper down belongs to whoever owns its parent
 * (Beaver Builder keeps uploads/bb-plugin/cache/).
 */
const CACHES = /^(cache|litespeed|et-cache|siteground-optimizer-assets)$/;

/** Font services whose CSS API serves @font-face rules (D2). */
const FONTS = { 'fonts.googleapis.com': 'Google Fonts', 'fonts.bunny.net': 'Bunny Fonts' };

/** Handles WordPress core registers and prints inline. */
const CORE_HANDLES = /^(classic-theme-styles|wp-emoji-styles|wp-block-library|wp-block-library-theme|wp-img-auto-sizes-contain|global-styles|core-block-supports)$/;

/**
 * Where a URL lies inside the site, as "plugins/<slug>/<file>" and its parts.
 *
 * @param {URL}    url  The address.
 * @param {Object} site Boot data.
 * @return {Object|null} { area, slug, rest } or null when outside the site.
 */
function placeOf( url, site ) {
	const here = url.origin + url.pathname;
	const content = ( site.content || location.origin + '/wp-content' ).replace( /\/$/, '' );
	const bases = [
		[ site.plugins || content + '/plugins', 'plugins' ],
		[ content + '/mu-plugins', 'mu-plugins' ],
		[ content + '/themes', 'themes' ],
		[ content + '/uploads', 'uploads' ],
		[ content, 'content' ],
		[ site.includes || content.replace( /[^/]*$/, 'wp-includes' ), 'wp-includes' ],
	];

	for ( const [ base, area ] of bases ) {
		const root = new URL( base, location.href );
		const prefix = root.origin + root.pathname.replace( /\/?$/, '/' );

		if ( here.startsWith( prefix ) ) {
			let rest = here.slice( prefix.length );

			try {
				rest = decodeURIComponent( rest );
			} catch {
				// Unreadable or invalid here: left as it is.
			}

			rest = rest.split( '/' );

			return { area, slug: 'content' === area || 'wp-includes' === area ? '' : rest.shift(), rest: rest.join( '/' ) };
		}
	}

	return null;
}

/**
 * A place as a short, safe path.
 *
 * @param {Object} place From placeOf().
 * @return {string} e.g. "plugins/elementor/assets/css/frontend.min.css".
 */
const pathOf = ( place ) => clean( [ place.area, place.slug, place.rest ].filter( Boolean ).join( '/' ), 160 );

/**
 * The owner of a stylesheet.
 *
 * @param {CSSStyleSheet} sheet The stylesheet.
 * @param {Object}        site  Boot data.
 * @return {Object} { kind, name, file, basis, post, hint, handle, assoc }.
 */
export function ownerOf( sheet, site ) {
	const node = sheet.ownerNode;
	const id = ( node && node.id ) || '';
	const owner = ( kind, basis, extra ) => ( { kind, basis, name: '', file: '', ...extra } );

	if ( ! sheet.href ) {
		if ( ! node ) {
			return owner( 'constructed', 'none' );
		}

		if ( 'global-styles-inline-css' === id ) {
			return owner( site.blockTheme ? 'globalBlock' : 'global', 'id' );
		}

		if ( 'wp-custom-css' === id ) {
			return owner( 'custom', 'id' );
		}

		if ( /^core-block-supports(-duotone)?-inline-css$/.test( id ) ) {
			return owner( 'supports', 'id' );
		}

		const handle = /^(.+)-inline-css$/.exec( id );

		if ( handle ) {
			// The file enqueued under the same handle, as the page shows it.
			const link = document.getElementById( handle[ 1 ] + '-css' );
			const assoc = link && link.sheet && link.sheet.href ? ownerOf( link.sheet, site ) : null;

			return owner( 'handle', 'handle', { handle: safeName( handle[ 1 ] ), assoc, core: CORE_HANDLES.test( handle[ 1 ] ) } );
		}

		return owner( 'style', 'none', { name: safeName( id ) } );
	}

	let url;

	try {
		url = new URL( sheet.href, location.href );
	} catch {
		return owner( 'site', 'none' );
	}

	if ( FONTS[ url.host ] ) {
		return owner( 'font', 'location', { name: FONTS[ url.host ] } );
	}

	const place = placeOf( url, site );

	if ( ! place ) {
		return url.origin === location.origin ? owner( 'site', 'location', { file: clean( url.pathname.slice( 1 ), 160 ) } ) : owner( 'external', 'location', { name: clean( url.host, 80 ) } );
	}

	const file = pathOf( place );

	if ( AUTOPTIMIZE.test( url.pathname ) ) {
		return owner( 'bundle', 'location', { name: 'Autoptimize', file, hint: true } );
	}

	const slug = safeName( place.slug );

	if ( CACHES.test( 'content' === place.area ? place.rest.split( '/' )[ 0 ] : 'uploads' === place.area ? slug : '' ) ) {
		return owner( 'cache', 'folder', { file } );
	}

	if ( 'plugins' === place.area || 'mu-plugins' === place.area ) {
		return owner( 'plugin', 'location', { name: slug, file } );
	}

	if ( 'themes' === place.area ) {
		const child = site.stylesheet && site.template && site.stylesheet !== site.template;

		return owner( child && slug === site.stylesheet ? 'child' : child && slug === site.template ? 'parent' : 'theme', 'location', { name: slug, file } );
	}

	if ( 'uploads' === place.area ) {
		const post = /post-(\d+)\.css$/.exec( place.rest );

		return 'elementor' === slug ? owner( 'generated', 'location', { name: 'Elementor', file, post: post && post[ 1 ] } ) : owner( 'uploads', 'folder', { name: slug, file } );
	}

	if ( 'wp-includes' === place.area ) {
		return owner( /block-library|\/blocks\//.test( place.rest ) ? 'blocks' : 'core', 'location', { file } );
	}

	return owner( 'site', 'location', { file } );
}
