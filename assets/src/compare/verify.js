/**
 * Verify a fix (1.1.0 M4f): the sixth lazy bundle, khfd-verify.js.
 *
 * Loaded by khfd-compare.js when somebody chooses Verify a fix, or when
 * Frontend Doctor opens in a tab that kept a Before - never otherwise, so
 * that Screen widths does not carry it. It holds what only a verification
 * needs: the store of one kept Before (persist.js) and the verification's
 * sentences (vstrings.js). The comparison core stays in khfd-compare.js and
 * is handed to the store (createStore()), never copied here (decision V3).
 */

export { VSTRINGS } from './vstrings.js';
export { createStore } from './persist.js';
