/**
 * The Doctor registry, and the failure isolation around it.
 *
 * Five independent checks run over one page. The thing that must never happen
 * is the one that happens by default: a Doctor throws, the loop unwinds, and
 * the panel shows a scan that found nothing - which the reader will
 * reasonably take to mean their page is fine.
 *
 * So failure is contained at two levels and is always visible at the end. A
 * rule that throws is recorded and the Doctor carries on with its other rules,
 * finishing as `partial`. A Doctor that throws outside a rule finishes as
 * `failed`. Neither can stop the session, and neither can be mistaken for a
 * clean result: `partial` and `failed` are states the panel renders
 * differently from `complete`, and a Doctor with zero findings and a failed
 * rule never says "no issues detected".
 */

import { createFinding } from '../model/finding.js';

/** Every state a Doctor can be in during a scan. */
export const DOCTOR_STATE = {
	PENDING: 'pending',
	RUNNING: 'running',
	COMPLETE: 'complete',
	PARTIAL: 'partial',
	FAILED: 'failed',
	SKIPPED: 'skipped',
};

/**
 * Creates the registry.
 *
 * @param {Object} instruments Development instruments.
 * @return {Object} The registry.
 */
export function createRegistry( instruments ) {
	/** @type {Array<Object>} */
	const doctors = [];

	return {
		/**
		 * Registers a Doctor.
		 *
		 * @param {Object} doctor The Doctor: { id, title, rules }.
		 */
		register( doctor ) {
			doctors.push( doctor );
		},

		/**
		 * The registered Doctors, in registration order.
		 *
		 * @return {Array<Object>} The Doctors.
		 */
		all() {
			return doctors.slice();
		},

		/**
		 * The initial report, before anything has run.
		 *
		 * @return {Array<Object>} One entry per Doctor.
		 */
		initialStates() {
			return doctors.map( ( doctor ) => ( {
				id: doctor.id,
				title: doctor.title,
				state: false === doctor.available ? DOCTOR_STATE.SKIPPED : DOCTOR_STATE.PENDING,
				findings: [],
				failures: [],
				duration: 0,
			} ) );
		},

		/**
		 * Runs every Doctor.
		 *
		 * @param {Object}   context  The scan context and services.
		 * @param {Function} onUpdate Called with each Doctor's state as it changes.
		 * @return {Object} Findings from every Doctor, and per-Doctor results.
		 */
		run( context, onUpdate ) {
			const results = [];
			const findings = [];

			for ( const doctor of doctors ) {
				const result = {
					id: doctor.id,
					title: doctor.title,
					state: DOCTOR_STATE.RUNNING,
					findings: [],
					failures: [],
					duration: 0,
				};

				results.push( result );

				// A Doctor that declares itself unavailable is not run and is
				// not reported as having found nothing. There is no honest way
				// to report a check that did not happen as a clean result.
				if ( false === doctor.available ) {
					result.state = DOCTOR_STATE.SKIPPED;
					onUpdate( result );
					continue;
				}

				onUpdate( result );

				instruments.start( 'doctor:' + doctor.id );

				try {
					const ruleCount = runRules( doctor, context, result );

					// Every rule failing is not a partial result: there is no
					// rule whose silence could mean anything.
					if ( ruleCount && result.failures.length === ruleCount ) {
						result.state = DOCTOR_STATE.FAILED;
						result.findings = [];
					} else {
						result.state = result.failures.length ? DOCTOR_STATE.PARTIAL : DOCTOR_STATE.COMPLETE;
					}
				} catch ( error ) {
					// Thrown outside any rule: setup, teardown, or the Doctor's
					// own orchestration. Nothing it produced can be trusted.
					result.state = DOCTOR_STATE.FAILED;
					result.findings = [];
					result.failures.push( { ruleId: null, error: describe( error ) } );

					instruments.note( 'doctor failed', { doctor: doctor.id, error: describe( error ) } );
					instruments.count( 'doctorFailures' );
				}

				result.duration = instruments.stop( 'doctor:' + doctor.id );

				if ( DOCTOR_STATE.FAILED !== result.state ) {
					findings.push( ...result.findings );
				}

				onUpdate( result );
			}

			return { results, findings };
		},
	};

	/**
	 * Runs one Doctor's rules, isolating each.
	 *
	 * @param {Object} doctor  The Doctor.
	 * @param {Object} context Scan context and services.
	 * @param {Object} result  The result being filled in.
	 * @return {number} How many rules were run.
	 */
	function runRules( doctor, context, result ) {
		const rules = doctor.rules || [];

		for ( const rule of rules ) {
			try {
				const produced = rule.run( context ) || [];

				for ( const raw of produced ) {
					result.findings.push(
						createFinding( {
							...raw,
							doctor: doctor.id,
							ruleId: rule.id,
						} )
					);
				}
			} catch ( error ) {
				result.failures.push( { ruleId: rule.id, error: describe( error ) } );

				instruments.note( 'rule failed', { doctor: doctor.id, rule: rule.id, error: describe( error ) } );
				instruments.count( 'ruleFailures' );
			}
		}

		return rules.length;
	}

	/**
	 * A failure, reduced to something safe to hold on to.
	 *
	 * @param {*} error Whatever was thrown.
	 * @return {Object} Message and stack.
	 */
	function describe( error ) {
		if ( error instanceof Error ) {
			return { message: error.message, stack: error.stack || null };
		}

		return { message: String( error ), stack: null };
	}
}
