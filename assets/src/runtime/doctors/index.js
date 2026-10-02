/**
 * The five Doctors.
 *
 * All five are implemented: Viewport, Sticky, Click, Floating UI and Anchor.
 * The registry still understands `available: false` - it renders such a Doctor
 * as not available, never as a check that ran and found nothing - because a
 * Doctor with no rules would complete successfully with zero findings, and the
 * panel would truthfully report a clean result for a check that had never
 * examined anything. No Doctor in this version needs it.
 */

import { createViewportDoctor } from './viewport/index.js';
import { createStickyDoctor } from './sticky/index.js';
import { createClickDoctor } from './click/index.js';
import { createFloatingDoctor } from './floating/index.js';
import { createAnchorDoctor } from './anchor/index.js';

/**
 * The registered Doctors, in the order they are presented.
 *
 * @param {Object} strings Strings.
 * @return {Array<Object>} Doctor definitions.
 */
export function coreDoctors( strings ) {
	return [ createViewportDoctor( strings ), createStickyDoctor( strings ), createClickDoctor( strings ), createFloatingDoctor( strings ), createAnchorDoctor( strings ) ];
}
