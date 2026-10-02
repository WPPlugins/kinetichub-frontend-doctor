/**
 * Development instrumentation.
 *
 * Counters and timings for the engineer working on Frontend Doctor: how long a
 * scan took, how much of that was the snapshot, how many computed styles and
 * rectangles were read to produce it, which rules failed, and how many findings
 * survived arbitration.
 *
 * This is not telemetry. Nothing here is sent anywhere and nothing is
 * persisted. In a production build the whole implementation is unreferenced -
 * `createInstruments` resolves to the inert set below - and esbuild removes it,
 * which is verified by the build lint rather than assumed.
 *
 * The call sites stay in the services either way. An inert method call costs
 * nothing worth measuring and keeps the services free of build-mode branches.
 */

/** What every instrument method does in production. */
const INERT = {
	count() {},
	start() {},
	stop() {
		return 0;
	},
	note() {},
	report() {
		return { dev: false };
	},
};

/**
 * The inert instrument set.
 *
 * @return {Object} Instruments that record nothing.
 */
function inertInstruments() {
	return INERT;
}

/**
 * Creates a recording instrument set for one scan session.
 *
 * @return {Object} The instruments.
 */
function recordingInstruments() {
	const counters = Object.create( null );
	const timings = Object.create( null );
	const marks = Object.create( null );
	const notes = [];

	return {
		/**
		 * Adds to a counter.
		 *
		 * @param {string} name Counter name.
		 * @param {number} [by] Increment, default 1.
		 */
		count( name, by ) {
			counters[ name ] = ( counters[ name ] || 0 ) + ( undefined === by ? 1 : by );
		},

		/**
		 * Starts a timer.
		 *
		 * @param {string} name Timer name.
		 */
		start( name ) {
			marks[ name ] = performance.now();
		},

		/**
		 * Stops a timer and records the elapsed milliseconds.
		 *
		 * @param {string} name Timer name.
		 * @return {number} Elapsed ms.
		 */
		stop( name ) {
			const started = marks[ name ];

			if ( undefined === started ) {
				return 0;
			}

			const elapsed = performance.now() - started;

			delete marks[ name ];
			timings[ name ] = ( timings[ name ] || 0 ) + elapsed;

			return elapsed;
		},

		/**
		 * Records something worth reading later that is not a number.
		 *
		 * @param {string} label  What happened.
		 * @param {*}      [data] Context.
		 */
		note( label, data ) {
			notes.push( { label, data } );
		},

		/**
		 * The whole record, as a plain object.
		 *
		 * @return {Object} Counters, timings and notes.
		 */
		report() {
			return {
				dev: true,
				counters: { ...counters },
				timings: { ...timings },
				notes: notes.slice(),
			};
		},
	};
}

export const createInstruments = __KHFD_DEV__ ? recordingInstruments : inertInstruments;
