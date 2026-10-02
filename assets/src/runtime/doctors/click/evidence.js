/**
 * Click Doctor: the computed CSS worth quoting back.
 *
 * Only what bears on where a click lands, and only when it says something. The
 * blocker's `pointer-events` is always quoted, because `auto` is the fact that
 * it takes the click. Its opacity is quoted when it is less than fully opaque,
 * and its background when it is completely see-through, because those are why
 * the reader cannot see what is in the way. Its position and z-index are quoted
 * as context for where it sits - never as the cause, and never with a
 * suggestion to change them: a high z-index is not a defect, and raising the
 * control's own is not a fix anybody should be told to make.
 *
 * Nothing else. Dumping the computed style of an overlay is how the one line
 * that matters gets lost.
 */

/**
 * One evidence item.
 *
 * @param {string} property CSS property.
 * @param {string} value    Computed value.
 * @param {string} [note]   Why it matters, when not obvious.
 * @return {Object} Item.
 */
function item( property, value, note ) {
	return { property, value, note: note || null };
}

/**
 * Whether a computed colour is fully transparent.
 *
 * @param {string} color Computed colour.
 * @return {boolean} Whether its alpha is zero.
 */
function clear( color ) {
	return 'transparent' === color || /rgba\([^)]*,\s*0\)$/.test( color );
}

/**
 * What the blocker's CSS says about it.
 *
 * @param {Object}  scan    Scan context.
 * @param {Element} blocker The blocker.
 * @return {Object} Items, and whether it is invisible.
 */
export function blockerCss( scan, blocker ) {
	const style = scan.styles.of( blocker );
	const items = [ item( 'position', style.position ) ];

	if ( 'auto' !== style.zIndex ) {
		items.push( item( 'z-index', style.zIndex ) );
	}

	items.push( item( 'pointer-events', style.pointerEvents ) );

	const transparent = scan.visibility.transparentBy( blocker );

	if ( transparent ) {
		items.push( item( 'opacity', scan.styles.of( transparent ).opacity, transparent === blocker ? null : scan.identity.of( transparent ).label ) );
	} else if ( parseFloat( style.opacity ) < 1 ) {
		items.push( item( 'opacity', style.opacity ) );
	}

	if ( clear( style.backgroundColor ) && 'none' === style.backgroundImage ) {
		items.push( item( 'background-color', style.backgroundColor ) );
	}

	return { items, invisible: !! transparent };
}

/**
 * What the control's own CSS says, which is usually nothing.
 *
 * @param {Object} scan      Scan context.
 * @param {Object} candidate The control.
 * @return {Array<Object>} Items.
 */
export function controlCss( scan, candidate ) {
	const style = scan.styles.of( candidate.element );
	const items = [];

	if ( 'static' !== style.position ) {
		items.push( item( 'position', style.position ) );
	}

	if ( candidate.noPointer ) {
		const source = candidate.pointerSource;

		items.push( item( 'pointer-events', 'none', source === candidate.element ? null : scan.identity.of( source ).label ) );
	}

	return items;
}

/**
 * Which recommendation fits.
 *
 * @param {string}  rule      Rule id.
 * @param {boolean} invisible Whether the main blocker cannot be seen.
 * @return {string} Recommendation key stem.
 */
export function recommendationFor( rule, invisible ) {
	if ( 'click.no-pointer' === rule ) {
		return 'clickPointer';
	}

	return invisible ? 'clickInvisible' : 'clickOverlay';
}
