/**
 * Floating UI Inspector: the measurement.
 *
 *   snapshot -> fixed, viewport-pinned roots -> surfaces -> components and layers
 *            -> surfaces that touch -> bounded hit tests -> shares
 *
 * and never "every element, hit tested", nor every pair of elements compared.
 * Pairs are formed only between component roots - a handful on a real page -
 * and a component is only hit tested when another one's surface touches its
 * own.
 *
 * A component that is behind a layer anywhere on its surface is set aside:
 * while a modal, a drawer or a loader owns the screen, what is under it is the
 * foreground's business. A component that is invisible can still take clicks
 * over another one, and is measured as the one on top, but is never measured
 * as the one underneath - nobody is looking at it.
 */

import { threshold } from '../../config/thresholds.js';
import { discover } from './components.js';
import { touching, measure } from './overlap.js';

const MEMO_KEY = 'floating.analysis';

/**
 * The analysis for this scan, computed once.
 *
 * @param {Object} scan Scan context.
 * @return {Object} The analysis.
 */
export function floatingAnalysis( scan ) {
	const memo = scan.memo;

	if ( memo && memo.has( MEMO_KEY ) ) {
		const cached = memo.get( MEMO_KEY );

		if ( cached.error ) {
			throw cached.error;
		}

		return cached.value;
	}

	try {
		const value = analyse( scan );

		if ( memo ) {
			memo.set( MEMO_KEY, { value } );
		}

		return value;
	} catch ( error ) {
		if ( memo ) {
			memo.set( MEMO_KEY, { error } );
		}

		throw error;
	}
}

/**
 * Does the work.
 *
 * @param {Object} scan Scan context.
 * @return {Object} Components, material overlaps and counts.
 */
function analyse( scan ) {
	const { instruments } = scan;
	const share = threshold( 'floatingCoveredShare' );

	instruments.start( 'floating:analysis' );

	const counts = {
		fixed: 0,
		nested: 0,
		contained: 0,
		roots: 0,
		inert: 0,
		noSurface: 0,
		layers: 0,
		components: 0,
		transparent: 0,
		surfaceSteps: 0,
		pairs: 0,
		touching: 0,
		measured: 0,
		decidedEarly: 0,
		behindLayer: 0,
		noMeasurableSurface: 0,
		belowShare: 0,
		material: 0,
	};

	const found = discover( scan, counts );
	const { components } = found;
	const partners = new Map( components.map( ( component ) => [ component, [] ] ) );

	for ( let i = 0; i < components.length; i++ ) {
		for ( let j = i + 1; j < components.length; j++ ) {
			counts.pairs++;

			if ( touching( scan, components[ i ], components[ j ] ) ) {
				counts.touching++;
				partners.get( components[ i ] ).push( components[ j ] );
				partners.get( components[ j ] ).push( components[ i ] );
			}
		}
	}

	const overlaps = [];

	for ( const component of components ) {
		const around = partners.get( component );

		if ( ! around.length || component.transparent ) {
			continue;
		}

		counts.measured++;

		const result = measure( scan, found, component, around );

		instruments.note( 'floating component measured', {
			label: scan.identity.of( component.root ).label,
			partners: around.length,
			sampled: result.sampled,
			early: result.early,
		} );

		if ( result.early ) {
			counts.decidedEarly++;
		}

		if ( result.underLayer ) {
			counts.behindLayer++;
			continue;
		}

		if ( ! result.surface ) {
			counts.noMeasurableSurface++;
			continue;
		}

		for ( const [ partner, taken ] of result.by ) {
			const fraction = taken.area / result.area;

			// More than half, not half: past it, more of the component
			// belongs to the other one than to itself.
			if ( fraction <= share ) {
				counts.belowShare++;
				continue;
			}

			counts.material++;
			overlaps.push( { covered: component, by: partner, share: fraction, taken, result } );
		}
	}

	for ( const [ name, value ] of Object.entries( counts ) ) {
		instruments.count( 'floating.' + name, value );
	}

	instruments.stop( 'floating:analysis' );

	return { components, layers: found.layers, overlaps, counts };
}
