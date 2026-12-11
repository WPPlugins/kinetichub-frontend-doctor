/**
 * Builds the seven bundles.
 *
 *   assets/js/khfd-launcher.js   what an administrator's browser carries while
 *                                they are just looking at their site
 *   assets/js/khfd-runtime.js    the diagnostic engine, fetched by the
 *                                launcher's dynamic import on the first click
 *   assets/js/khfd-inspector.js  Inspect element, fetched by the runtime's
 *                                dynamic import the first time that mode is
 *                                chosen; it imports nothing from the runtime
 *                                and is handed the runtime's services instead
 *   assets/js/khfd-attribution.js  Where the CSS comes from, fetched by the
 *                                Inspector's dynamic import the first time
 *                                somebody asks "Where is this CSS set?"
 *   assets/js/khfd-interaction.js  How components interact, fetched by the
 *                                Inspector (after the attribution bundle,
 *                                whose engine it borrows) the first time
 *                                somebody asks "How do components interact here?"
 *   assets/js/khfd-compare.js    Compare, fetched by the runtime the first
 *                                time somebody presses Compare (1.1.0 M4e),
 *                                or when a tab kept a Before (M4f)
 *   assets/js/khfd-verify.js     Verify a fix (1.1.0 M4f), fetched by Compare
 *                                when that purpose is chosen; handed the
 *                                comparison core rather than copying it
 *
 * They share no code, which is the property that makes the idle footprint
 * argument a fact rather than an intention. The launcher knows one URL and one
 * element id; everything else is in the runtime.
 *
 * The runtime is an ES module because it is loaded with import(), which gives
 * one request, a module scope and a promise to hang the failure path on
 * without WordPress needing to know the file exists.
 *
 * `__KHFD_DEV__` is replaced here. In a production build it becomes `false`,
 * every instrument body and internal assertion becomes unreachable, and
 * esbuild removes them.
 *
 * The scanner's stylesheet is imported as text, so it travels inside the
 * runtime bundle as a string - and esbuild's minifier does not look inside a
 * string. Left alone, every comment and every tab in styles.css would be
 * shipped to every administrator who opens the panel, which taxes the one
 * thing a stylesheet that mounts on somebody else's site should be free to
 * have: an explanation of why each rule is there. So the CSS is minified on
 * its way into a production bundle and left exactly as written in a
 * development one, where the browser's inspector is the point.
 *
 * Usage:
 *   node scripts/build.js [--production]
 *
 * @package KineticHub_Frontend_Doctor
 */

'use strict';

const esbuild = require( 'esbuild' );
const fs = require( 'fs' );
const path = require( 'path' );
const zlib = require( 'zlib' );

/**
 * The plugin root, and the one place the version is defined.
 *
 * Deliberately self-contained. This is the only script in the distribution
 * package - `.distignore` keeps the rest of scripts/ out, including
 * scripts/lib - so it may not reach for anything that does not ship with it,
 * or `npm run build` fails inside the package with MODULE_NOT_FOUND and the
 * sources it sits beside cannot be rebuilt. scripts/lib/tools.js takes ROOT
 * and version() from here rather than keeping a second copy of them.
 */
const ROOT = path.resolve( __dirname, '..' );
const SLUG = 'kinetichub-frontend-doctor';

/**
 * The plugin version, from the one place that defines it.
 *
 * @return {string} Version string.
 */
function version() {
	const main = fs.readFileSync( path.join( ROOT, SLUG + '.php' ), 'utf8' );
	const header = main.match( /^\s*\*\s*Version:\s*(.+)$/m );
	const constant = main.match( /KHFD_VERSION',\s*'([^']+)'/ );

	if ( ! header || ! constant ) {
		throw new Error( 'could not read the plugin version' );
	}

	const declared = header[ 1 ].trim();

	if ( declared !== constant[ 1 ] ) {
		throw new Error( 'version mismatch: header says ' + declared + ', KHFD_VERSION says ' + constant[ 1 ] );
	}

	return declared;
}

const production = process.argv.includes( '--production' );

/**
 * The attribution banner every bundle carries.
 *
 * legalComments is `none`, which strips every comment esbuild finds; this puts
 * one accurate notice back rather than none at all.
 *
 * @param {string} name Bundle name.
 * @return {string} Banner comment.
 */
function banner( name ) {
	return [
		'/*!',
		' * KineticHub Frontend Doctor ' + version() + ' - ' + name,
		' * https://getkinetichub.com/',
		' * Licensed GPLv2 or later.',
		' */',
	].join( '\n' );
}

const targets = [
	{
		name: 'launcher',
		entry: 'assets/src/launcher/index.js',
		out: 'assets/js/khfd-launcher.js',
		format: 'iife',
	},
	{
		name: 'runtime',
		entry: 'assets/src/runtime/index.js',
		out: 'assets/js/khfd-runtime.js',
		format: 'esm',
	},
	{
		name: 'inspector',
		entry: 'assets/src/inspector/index.js',
		out: 'assets/js/khfd-inspector.js',
		format: 'esm',
	},
	{
		name: 'attribution',
		entry: 'assets/src/attribution/index.js',
		out: 'assets/js/khfd-attribution.js',
		format: 'esm',
		// Its sentences carry typographic punctuation, kept as UTF-8 rather
		// than escape sequences: a module fetched by import() is always
		// decoded as UTF-8.
		charset: 'utf8',
	},
	{
		name: 'interaction',
		entry: 'assets/src/interaction/index.js',
		out: 'assets/js/khfd-interaction.js',
		format: 'esm',
		charset: 'utf8',
	},
	{
		name: 'compare',
		entry: 'assets/src/compare/index.js',
		out: 'assets/js/khfd-compare.js',
		format: 'esm',
		charset: 'utf8',
	},
	{
		name: 'verify',
		entry: 'assets/src/compare/verify.js',
		out: 'assets/js/khfd-verify.js',
		format: 'esm',
		charset: 'utf8',
	},
];

/**
 * Formats a byte count.
 *
 * @param {number} bytes Size in bytes.
 * @return {string} Human readable size.
 */
function kb( bytes ) {
	return ( bytes / 1024 ).toFixed( 2 ) + ' KB';
}

/**
 * An esbuild plugin that hands `.css` imports over as a minified string.
 *
 * It replaces the `text` loader for production builds only. Nothing about the
 * rules changes - esbuild's CSS minifier removes comments and whitespace and
 * collapses values; it does not rename a class, drop a declaration it does not
 * recognise, or reorder a cascade.
 *
 * @return {Object} The plugin.
 */
function minifiedCss() {
	return {
		name: 'khfd-css-text',
		setup( pluginBuild ) {
			pluginBuild.onLoad( { filter: /\.css$/ }, async ( args ) => {
				const source = await fs.promises.readFile( args.path, 'utf8' );
				const result = await esbuild.transform( source, { loader: 'css', minify: true } );

				return { contents: result.code, loader: 'text' };
			} );
		},
	};
}

/**
 * Builds one target.
 *
 * @param {Object}  target      Target description.
 * @param {boolean} isProduction Whether this is a production build.
 * @param {string}  [outfile]   Override output path.
 * @return {Promise<Object>} Size report.
 */
async function build( target, isProduction, outfile ) {
	const file = outfile || path.join( ROOT, target.out );

	await esbuild.build( {
		plugins: isProduction ? [ minifiedCss() ] : [],
		entryPoints: [ path.join( ROOT, target.entry ) ],
		outfile: file,
		bundle: true,
		format: target.format,
		platform: 'browser',
		// Old enough for every browser WordPress 6.2 supports, new enough that
		// optional chaining and object spread are not transpiled into helpers.
		target: [ 'es2020' ],
		minify: isProduction,
		// No map file and no sourceMappingURL, in either mode: a map is a
		// development convenience with no business in a plugin package.
		sourcemap: false,
		legalComments: 'none',
		banner: { js: banner( target.name ) },
		loader: { '.css': 'text' },
		charset: target.charset || 'ascii',
		define: { __KHFD_DEV__: isProduction ? 'false' : 'true' },
		logLevel: 'warning',
	} );

	const raw = fs.readFileSync( file );

	return {
		name: target.name,
		file: path.relative( ROOT, file ).split( path.sep ).join( '/' ),
		raw: raw.length,
		gzip: zlib.gzipSync( raw, { level: 9 } ).length,
	};
}

module.exports = { targets, build, ROOT, SLUG, version };

if ( require.main === module ) {
	( async () => {
		const report = [];

		for ( const target of targets ) {
			report.push( await build( target, production ) );
		}

		console.log( '\nKineticHub Frontend Doctor - build ' + ( production ? '(production)' : '(development)' ) + '\n' );

		for ( const entry of report ) {
			console.log(
				'  ' + entry.name.padEnd( 10 ) + entry.file.padEnd( 32 ) + kb( entry.raw ).padStart( 11 ) + kb( entry.gzip ).padStart( 13 ) + ' gzip'
			);
		}

		const reportDir = path.join( ROOT, 'build' );

		fs.mkdirSync( reportDir, { recursive: true } );
		fs.writeFileSync(
			path.join( reportDir, 'report.json' ),
			JSON.stringify( { version: version(), production, bundles: report }, null, '\t' )
		);

		console.log( '' );
	} )().catch( ( error ) => {
		console.error( error );
		process.exit( 1 );
	} );
}
