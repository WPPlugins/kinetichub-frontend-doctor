/**
 * Floating UI Inspector: the computed CSS worth quoting back.
 *
 * For the component on top, exactly what Click Doctor quotes about an element
 * taking a click - its position, its z-index as context, its pointer-events,
 * and its opacity or background when those are why it cannot be seen - from
 * Click's own function, so the two Doctors never describe one element two ways.
 * For the component underneath, its position and z-index, as context.
 *
 * A z-index is never the cause and never the fix. Two floating components on
 * the same spot are a placement problem; raising one above the other only
 * decides which of them is hidden.
 */

export { blockerCss as coverCss } from '../click/evidence.js';

/**
 * What the covered component's own CSS says.
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} element The component root.
 * @return {Array<Object>} Items.
 */
export function coveredCss( scan, element ) {
	const style = scan.styles.of( element );
	const items = [ { property: 'position', value: style.position, note: null } ];

	if ( 'auto' !== style.zIndex ) {
		items.push( { property: 'z-index', value: style.zIndex, note: null } );
	}

	return items;
}

/**
 * Which recommendation fits.
 *
 * @param {Object} cover The component on top.
 * @return {string} Recommendation key stem.
 */
export function recommendationFor( cover ) {
	if ( cover.transparent ) {
		return 'floatingInvisible';
	}

	return cover.frame ? 'floatingFrame' : 'floatingPlacement';
}
