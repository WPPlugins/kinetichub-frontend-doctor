/**
 * Internal assertions.
 *
 * These describe invariants of our own code - a lifecycle used after disposal,
 * a finding built without a severity - and they are for the person writing the
 * next Doctor, not for the person whose site is being scanned.
 *
 * The export is chosen at module scope rather than branched inside the
 * function, because that is what actually removes it: with `DEV` folded to
 * `false`, the real implementation becomes unreferenced and esbuild drops it,
 * message strings and all. A branch inside the function body would leave the
 * dead code in the bundle where it costs bytes and reads like a mistake.
 */

/** Whether this is a development build. Replaced at build time. */
export const DEV = __KHFD_DEV__;

/**
 * Throws when an internal invariant does not hold.
 *
 * @param {*}      condition Must be truthy.
 * @param {string} message   What was expected.
 */
function check( condition, message ) {
	if ( ! condition ) {
		throw new Error( 'KHFD assertion failed: ' + message );
	}
}

/** No-op stand-in for production builds. */
function ignore() {}

export const assert = __KHFD_DEV__ ? check : ignore;
