/**
 * The full report: the whole scan as one Markdown document.
 *
 * Written to be pasted somewhere else - a ticket, a message to a developer, an
 * AI assistant - and read there without the panel. So it carries what the
 * panel shows around the findings as well as the findings: the page, the
 * viewport the measurements belong to, which checks ran and what each one
 * concluded, and how to read severity and confidence, stated once at the top
 * rather than left for the reader (or the model) to guess.
 *
 * Every finding's body is detailsText(), the same text Copy Details gives, so
 * the two can never describe one finding two different ways. It goes inside a
 * fenced block: selectors and CSS values are the page's own identifiers, and a
 * fence is what stops one of them being read as Markdown. The fence is longer
 * than any run of backticks inside it.
 *
 * Privacy is the same contract as Copy Details, reviewed for the whole
 * document: the address goes through safeUrl(); identities are selectors built
 * from an id, a tag with classes, or a structural nth-of-type path, never text
 * (identity.js); evidence is geometry and computed CSS. The closing lines say
 * so, and ask the reader to look the report over before it leaves their team. No title, no page text, no form value, no cookie, no user name,
 * no user agent. Nothing here sends anything: the caller copies the string.
 */

import { detailsText, doctorStateText, present, safeUrl, statusText, summarize, supersededBy, symptomText } from './present.js';

/**
 * A fenced block that its content cannot close.
 *
 * @param {string} text Content.
 * @return {string} Markdown.
 */
export function fenced( text ) {
	const longest = Math.max( 2, ...( text.match( /`+/g ) || [] ).map( ( run ) => run.length ) );
	const fence = '`'.repeat( longest + 1 );

	return fence + 'text\n' + text + '\n' + fence;
}

/**
 * Builds the report.
 *
 * @param {Object} state   Session state.
 * @param {Object} strings Strings.
 * @param {Object} meta    { version, url }.
 * @return {string} Markdown.
 */
export function reportText( state, strings, meta ) {
	const { t, px, number } = strings;
	const summary = summarize( state );
	const context = state.context || {};
	const lines = [ '# ' + t( 'report.title' ), '', '- ' + t( 'report.page' ) + ': ' + safeUrl( meta.url ) ];

	if ( context.viewport ) {
		lines.push( '- ' + t( 'tech.measured', px( context.viewport.width ), px( context.viewport.height ), number( context.devicePixelRatio || 1 ) ) );
	}

	lines.push( '- ' + t( 'report.result' ) + ': ' + statusText( state, summary, strings ) );

	if ( state.stale ) {
		lines.push( '- ' + t( 'stale.viewportDetail', px( state.stale.from ), px( state.stale.to ) ) );
	}

	lines.push(
		'- ' + t( 'copy.product', meta.version || '' ).trim(),
		'- ' + t( 'panel.adminNote' ),
		'',
		'## ' + t( 'report.read' ),
		'',
		'- ' + t( 'report.readSeverity' ),
		'- ' + t( 'report.readConfidence' ),
		'- ' + t( 'report.readContributor' ),
		'- ' + t( 'report.readMeasure' ),
		'- ' + t( 'report.readScope' ),
		'',
		'## ' + t( 'report.checks' ),
		'',
		'| ' + t( 'report.check' ) + ' | ' + t( 'report.looksFor' ) + ' | ' + t( 'report.result' ) + ' |',
		'| --- | --- | --- |'
	);

	for ( const doctor of state.doctors ) {
		const cells = [ doctor.title, symptomText( doctor, strings ) || '', doctorStateText( doctor, strings ) ];

		lines.push( '| ' + cells.map( ( cell ) => String( cell ).replace( /\|/g, '\\|' ) ).join( ' | ' ) + ' |' );
	}

	lines.push( '', '## ' + t( 'report.findings', number( state.findings.length ) ), '' );

	if ( ! state.findings.length ) {
		lines.push( t( 'report.noFindings' ), '' );
	}

	state.findings.forEach( ( finding, index ) => {
		const superseded = supersededBy( state, finding );
		const view = present( finding, strings, superseded );
		const doctor = state.doctors.find( ( entry ) => entry.id === finding.doctor );

		lines.push(
			'### ' + number( index + 1 ) + '. ' + finding.title,
			'',
			[ view.severity, view.condition, doctor ? doctor.title : finding.doctor, '`' + finding.ruleId + '`' ].join( ' · ' ),
			'',
			fenced( detailsText( finding, strings, { superseded, bare: true } ) ),
			''
		);
	} );

	lines.push( '---', '', t( 'report.privacy' ), '', t( 'report.share' ) );

	return lines.join( '\n' );
}
