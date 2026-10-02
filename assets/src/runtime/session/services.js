/**
 * The services one scan reads the page through.
 *
 * Built once per mount and shared by every Doctor, which is what makes their
 * caches worth having: the style declaration the snapshot resolved is the one
 * the clip chain reads, which is the one the containing-block walk reads. Build
 * them per Doctor and each cache starts cold five times over.
 *
 * The logical axes are resolved here, once, from the document's own computed
 * writing mode and direction - not per service and not per Doctor, so there is
 * no way for two Doctors to disagree about which edge is the start of a line.
 */

import { createStyleCache } from '../services/style-cache.js';
import { createGeometry, resolveAxes } from '../services/geometry.js';
import { createAncestors } from '../services/ancestors.js';
import { createVisibility } from '../services/visibility.js';
import { createScrollContainers } from '../services/scroll-container.js';
import { createContainingBlocks } from '../services/containing-block.js';
import { createClipChain } from '../services/clip-chain.js';
import { createIdentity } from '../services/identity.js';
import { createHitTest } from '../services/hit-test.js';
import { createSnapshot } from '../services/snapshot.js';

/**
 * Builds the service bundle.
 *
 * @param {Object} options Instruments and the exclusion service.
 * @return {Object} The services.
 */
export function createScanServices( options ) {
	const { instruments, exclusion } = options;

	const documentStyle = window.getComputedStyle( document.documentElement );
	const axes = resolveAxes( documentStyle.writingMode || 'horizontal-tb', documentStyle.direction || 'ltr' );

	const styles = createStyleCache( instruments );
	const geometry = createGeometry( instruments, axes );
	const ancestors = createAncestors( instruments );
	const visibility = createVisibility( styles, geometry, ancestors, instruments );
	const scrollContainers = createScrollContainers( styles, geometry, ancestors, instruments );
	const containingBlocks = createContainingBlocks( styles, ancestors, geometry, scrollContainers, instruments );
	const clipChain = createClipChain( styles, geometry, ancestors, scrollContainers, containingBlocks, instruments );
	const identity = createIdentity( exclusion, instruments );
	const hitTest = createHitTest( exclusion, instruments );

	const services = {
		axes,
		styles,
		geometry,
		ancestors,
		visibility,
		scrollContainers,
		containingBlocks,
		clipChain,
		identity,
		hitTest,
		exclusion,
		instruments,
	};

	services.snapshot = createSnapshot( services );

	return services;
}
