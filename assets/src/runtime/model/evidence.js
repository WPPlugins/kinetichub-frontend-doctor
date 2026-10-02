/**
 * What a finding's evidence is made of.
 *
 * Evidence travels further than the panel: `toExport()` passes it through as it
 * is, so whatever a Doctor puts in it is what leaves the browser when somebody
 * copies a finding. These are the pieces every Doctor builds it from, written
 * once, so the five cannot drift apart on what an element's name, a quoted
 * declaration or the page's own facts look like.
 *
 * The one that matters most is `named()`. The identity service knows more about
 * an element than its name, and evidence carries the name alone. Sticky Doctor
 * once put whole identities into its evidence, and with them a line of the
 * page's own text (INT-A-02, INT-C-03).
 */

/**
 * A rounded pixel figure.
 *
 * @param {number} value Pixels.
 * @return {number} Rounded to two decimal places.
 */
export function px( value ) {
	return Math.round( value * 100 ) / 100;
}

/**
 * An identity reduced to what names an element: its label and selector.
 *
 * @param {Object|null} identity Identity.
 * @return {Object|null} { label, selector }.
 */
export function named( identity ) {
	return identity ? { label: identity.label, selector: identity.selector } : null;
}

/**
 * Quoted declarations, as plain copies.
 *
 * @param {Array<Object>} items { property, value, note }.
 * @return {Array<Object>} Copies.
 */
export function plainItems( items ) {
	return items.map( ( item ) => ( { property: item.property, value: item.value, note: item.note || null } ) );
}

/**
 * The page facts a finding measured at this moment carries.
 *
 * @param {Object} scan Scan context.
 * @return {Object} Viewport, scroll position and rendering.
 */
export function pageFacts( scan ) {
	const context = scan.context;

	return {
		viewport: { width: context.viewport.width, height: context.viewport.height },
		scroll: { x: px( context.viewport.scrollX ), y: px( context.viewport.scrollY ) },
		devicePixelRatio: context.devicePixelRatio,
		direction: context.direction,
		adminBar: context.adminBar.present,
	};
}
