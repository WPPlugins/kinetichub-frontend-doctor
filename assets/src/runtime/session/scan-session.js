/**
 * A scan.
 *
 * One session, one snapshot, one pass over the registered Doctors, one
 * arbitration, one set of results. It is handed the services the Doctors read
 * through, which is what makes "every check reasoned about the same moment"
 * true rather than hoped for.
 *
 * The session always finishes. `failed` is a state it can reach - if the
 * snapshot itself throws there is nothing to diagnose - but a Doctor's failure
 * is not the session's failure, and the difference is visible in the result
 * rather than inferred from an empty list.
 *
 * A finished session can go stale. It never re-measures itself - a scan is a
 * photograph - but when something it measured is known to have changed, it says
 * so, and the results stop being presented as current.
 */

import { createScanContext } from './scan-context.js';
import { createArbiter } from '../model/arbiter.js';

/** Every state a session can be in. */
export const SESSION_STATE = {
	WAITING: 'waiting',
	CHECKING: 'checking',
	COMPLETE: 'complete',
	FAILED: 'failed',
};

/**
 * Creates a scan session.
 *
 * @param {Object} options Registry, services, instruments and boot data.
 * @return {Object} The session.
 */
export function createScanSession( options ) {
	const { registry, services, instruments, boot } = options;

	const listeners = new Set();
	const phases = {};

	let state = SESSION_STATE.WAITING;
	let doctorStates = registry.initialStates();
	let outcome = null;
	let stale = null;

	/**
	 * Tells everybody watching that something changed.
	 */
	function emit() {
		for ( const listener of listeners ) {
			listener( snapshotOfState() );
		}
	}

	/**
	 * The development counters at this moment, for attributing work to a phase.
	 *
	 * @return {Object|null} Counters, or null in a production build.
	 */
	function counters() {
		const report = instruments.report();

		return report.counters ? { ...report.counters } : null;
	}

	/**
	 * The session's current state, as a plain object.
	 *
	 * @return {Object} State.
	 */
	function snapshotOfState() {
		return {
			state,
			doctors: doctorStates.map( ( entry ) => ( { ...entry } ) ),
			findings: outcome ? outcome.findings : [],
			dropped: outcome ? outcome.dropped : [],
			context: outcome ? outcome.context : null,
			// What the scan measured every element at, and the page facts the
			// Doctors offered: a comparison reads these, never the page as it
			// is later (khfd-compare.js).
			snapshot: outcome ? outcome.snapshot || null : null,
			facts: outcome ? outcome.facts || {} : {},
			error: outcome ? outcome.error || null : null,
			stale,
		};
	}

	return {
		/**
		 * Subscribes to state changes.
		 *
		 * @param {Function} listener Called with the state.
		 * @return {Function} Unsubscribes.
		 */
		subscribe( listener ) {
			listeners.add( listener );

			return () => listeners.delete( listener );
		},

		/**
		 * The current state.
		 *
		 * @return {Object} State.
		 */
		state() {
			return snapshotOfState();
		},

		/**
		 * Runs the scan.
		 *
		 * @return {Promise<Object>} The final state.
		 */
		async run() {
			state = SESSION_STATE.CHECKING;
			doctorStates = registry.initialStates();
			outcome = null;
			stale = null;
			emit();

			// One frame, so the panel has painted its checking state before the
			// synchronous sweep begins. This is a rendering courtesy, not a
			// scheduler: the sweep itself is one pass and is not chunked.
			await new Promise( ( resolve ) => window.requestAnimationFrame( () => resolve() ) );

			instruments.start( 'session' );

			try {
				// The viewport is measured now, at the moment of the photograph,
				// rather than whenever the services happened to be built.
				services.geometry.remeasure();

				const context = createScanContext( services, boot );
				const snapshot = services.snapshot.take();

				phases.snapshot = counters();

				// `memo` lets the rules of one Doctor share an expensive analysis
				// for this scan and no other.
				const scanContext = { ...services, context, snapshot, memo: new Map() };

				const { results, findings } = registry.run( scanContext, ( result ) => {
					const index = doctorStates.findIndex( ( entry ) => entry.id === result.id );

					if ( index !== -1 ) {
						doctorStates[ index ] = { ...result };
					}

					emit();
				} );

				phases.doctors = counters();

				doctorStates = results.map( ( result ) => ( { ...result } ) );

				const arbiter = createArbiter( instruments );

				// Only a Doctor that ran declares precedence. One that failed
				// has no findings for its policy to explain anything with.
				for ( const doctor of registry.all() ) {
					if ( false !== doctor.available ) {
						for ( const policy of doctor.policies || [] ) {
							arbiter.policy( policy.name, policy.decide );
						}
					}
				}

				const arbitrated = arbiter.arbitrate( findings );
				const facts = {};

				// Facts are context, never findings: one that throws is left out
				// and takes nothing else with it.
				for ( const doctor of registry.all() ) {
					if ( doctor.facts && false !== doctor.available ) {
						try {
							facts[ doctor.id ] = doctor.facts( scanContext );
						} catch {
							instruments.note( 'facts failed', { doctor: doctor.id } );
						}
					}
				}

				outcome = {
					context,
					snapshot,
					facts,
					snapshotCount: snapshot.count,
					snapshotDuration: snapshot.duration,
					findings: arbitrated.findings,
					dropped: arbitrated.dropped,
				};

				state = SESSION_STATE.COMPLETE;
			} catch ( error ) {
				// The snapshot or the context failed. There is no page state to
				// reason about, so there is nothing honest to report but this.
				outcome = {
					context: null,
					findings: [],
					dropped: [],
					error: error instanceof Error ? error.message : String( error ),
				};

				state = SESSION_STATE.FAILED;

				instruments.note( 'session failed', { error: String( error ) } );
			}

			instruments.stop( 'session' );
			emit();

			return snapshotOfState();
		},

		/**
		 * Marks a finished scan as no longer describing the page.
		 *
		 * @param {string} reason Why, e.g. 'viewport'.
		 * @param {Object} detail What changed.
		 * @return {boolean} Whether the session became stale just now.
		 */
		invalidate( reason, detail ) {
			if ( SESSION_STATE.COMPLETE !== state || stale ) {
				return false;
			}

			stale = { reason, ...detail };
			emit();

			return true;
		},

		/**
		 * The development report for this session.
		 *
		 * @return {Object} Instrument report.
		 */
		report() {
			return {
				...instruments.report(),
				phases: { ...phases },
				snapshotCount: outcome ? outcome.snapshotCount : 0,
				snapshotDuration: outcome ? outcome.snapshotDuration : 0,
			};
		},
	};
}
