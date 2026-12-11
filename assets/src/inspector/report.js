/**
 * Copy Element Report: one inspection as Markdown.
 *
 * Built from view(), the same words the card shows, under the same privacy
 * contract as Copy Report and in its shape: the header lines the full report
 * opens with (the address through the runtime's safeUrl()), then the verdict
 * and the checks, then the technical details as the runtime writes them for
 * every finding, inside a fence their selectors and CSS cannot close. The
 * element's own selector opens that block, for the same reason. The stacking
 * explanation, when there is one, is a section of that block: it keeps its
 * "inferred from computed CSS, Likely" label there, apart from the hit test.
 * Elements are named by selectors from ids, classes and structure; CSS values
 * have addresses and quoted strings reduced to their shape (view.js). The
 * accessible name the card shows is page text, so it is not in here.
 *
 * When "Where is this CSS set?" has answered for this card, its section
 * (attribution/index.js) is the last of the technical details: selectors from
 * the page's stylesheets with attribute values redacted, values reduced the
 * same way, files as a place inside the site, never a full address. When
 * "How do components interact here?" has answered, its section follows, in
 * the same words as the card and through the same sanitiser.
 */

import { view } from './view.js';

/**
 * Builds the report.
 *
 * @param {Object} m      Model.
 * @param {Object} s      Strings.
 * @param {Object} engine The runtime's functions: safeUrl and details.
 * @param {Object} meta   version, url, related findings, moved, sources.
 * @return {string} Markdown.
 */
export function elementReport( m, s, engine, meta ) {
	const { t, px, number } = s;
	const v = view( m, s );
	const lines = [
		'# ' + t( 'ireport.title' ),
		'',
		'- ' + t( 'report.page' ) + ': ' + engine.safeUrl( meta.url ),
		'- ' + t( 'tech.measured', px( m.viewport.width ), px( m.viewport.height ), number( m.viewport.devicePixelRatio ) ),
		'- ' + t( 'copy.product', meta.version || '' ).trim(),
		'- ' + t( 'panel.adminNote' ),
		...( meta.moved ? [ '- ' + meta.moved ] : [] ),
		'',
		'**' + v.verdict.title + '** (' + t( 'confidence.' + v.verdict.confidence ) + ') ' + v.verdict.text,
		...v.verdict.notes,
	];

	if ( v.checks.length ) {
		lines.push( '', ...v.checks.map( ( check ) => '- ' + check.title + ( check.text && ': ' + check.text ) ) );
	}

	lines.push( '', engine.details( [ { rows: [ { label: t( 'tech.selector' ), value: v.selector } ] }, ...v.sections, ...( meta.sources ? [ meta.sources ] : [] ), ...( meta.interaction ? [ meta.interaction ] : [] ) ] ) );

	if ( meta.related.length ) {
		lines.push( '', '### ' + t( 'inspect.inScan' ), ...meta.related.map( ( finding ) => '- ' + finding.title + ' (' + t( 'severity.' + finding.severity ) + ', ' + t( 'confidence.' + finding.confidence ) + ')' ) );
	}

	lines.push( '', t( 'tech.currentScroll' ), '', t( 'report.privacy' ), t( 'report.share' ) );

	return lines.join( '\n' );
}
