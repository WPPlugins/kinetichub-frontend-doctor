/**
 * The finding arbiter.
 *
 * It runs once, after every Doctor has finished and normalised its output, and
 * it is the only thing in the runtime allowed to decide that one finding
 * supersedes another. That ordering is the whole point: the arbiter never calls
 * a Doctor, never asks one to reconsider, and cannot be reached from inside a
 * rule - so a Doctor that throws cannot take another Doctor's findings down
 * with it through some shared arbitration path.
 *
 * In Foundation it passed everything through and sorted: precedence rules
 * invented before the overlapping cases existed would have been guesses that
 * later Doctors had to be written around. What was fixed then is the contract -
 * normalised findings in, a decision and a reason out - and the fact that
 * dropped findings are recorded rather than deleted, so the reason a finding
 * did not appear is always answerable.
 *
 * The first real overlap arrived with Floating UI Inspector: a floating
 * component covering another one is also, seen from each control inside the
 * covered one, a blocked click. A Doctor declares its policies alongside its
 * rules, and the session registers them here.
 */

import { compareFindings } from './finding.js';

/**
 * Creates the arbiter.
 *
 * @param {Object} instruments Development instruments.
 * @return {Object} The arbiter.
 */
export function createArbiter( instruments ) {
	/** @type {Array<Function>} Registered precedence rules. */
	const policies = [];

	return {
		/**
		 * Registers a precedence policy.
		 *
		 * A policy receives the full set and returns the ids it wants dropped,
		 * with a reason each, and optionally the id of the finding that now
		 * carries the problem. It cannot add findings, cannot change one, and
		 * cannot reach a Doctor.
		 *
		 * @param {string}   name   Policy name, used in the reason.
		 * @param {Function} decide Returns [{ id, reason, by? }].
		 */
		policy( name, decide ) {
			policies.push( { name, decide } );
		},

		/**
		 * Arbitrates.
		 *
		 * @param {Array<Object>} findings Normalised findings from every Doctor.
		 * @return {Object} What survived, what did not, and why.
		 */
		arbitrate( findings ) {
			instruments.count( 'findingsBeforeArbitration', findings.length );
			instruments.start( 'arbitration' );

			const dropped = [];
			const removed = new Map();

			for ( const policy of policies ) {
				let decisions = [];

				try {
					decisions = policy.decide( findings ) || [];
				} catch ( error ) {
					// A broken policy must not lose findings. It loses only
					// its own opinion.
					instruments.note( 'arbiter policy failed', { policy: policy.name, error: String( error ) } );
					continue;
				}

				for ( const decision of decisions ) {
					if ( ! removed.has( decision.id ) ) {
						// `by` names the finding that now carries this one's
						// problem, so the panel can say where it went.
						removed.set( decision.id, { policy: policy.name, reason: decision.reason, by: decision.by || null } );
					}
				}
			}

			const kept = [];

			for ( const finding of findings ) {
				const decision = removed.get( finding.id );

				if ( decision ) {
					dropped.push( { finding, ...decision } );
					continue;
				}

				kept.push( finding );
			}

			kept.sort( compareFindings );

			instruments.stop( 'arbitration' );
			instruments.count( 'findingsAfterArbitration', kept.length );

			return { findings: kept, dropped };
		},
	};
}
