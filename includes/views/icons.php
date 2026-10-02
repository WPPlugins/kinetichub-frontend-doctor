<?php
/**
 * The dashboard's icon set, as one inline sprite.
 *
 * Sixteen small drawings, defined once and referenced with <use>. They are
 * here rather than in an icon font or a sprite file because this screen is
 * allowed no second request and no third-party dependency, and because a
 * <symbol> that is already in the document costs nothing to point at a second
 * time.
 *
 * Every glyph is drawn on the same 24x24 grid at the same stroke weight and
 * takes its colour from `currentColor`, so a tile, a trait and a step all
 * inherit the colour of whatever is around them and the set reads as one set.
 *
 * The five check motifs are pictures of what each check looks at - a frame, a
 * pinned plane, a pointer over a target, two stacked panes, a chain link - and
 * none of them is a logo, a status or a severity.
 *
 * The sprite is hidden by being zero-sized rather than by `display: none`,
 * which in some engines stops a <use> elsewhere on the page resolving at all.
 *
 * @package KineticHub_Frontend_Doctor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
?>
<svg class="khfd-sprite" width="0" height="0" aria-hidden="true" focusable="false"><defs>

	<symbol id="khfd-i-scan" viewBox="0 0 24 24">
		<path d="M3.2 8.6V5.4a2.2 2.2 0 0 1 2.2-2.2h3.2M15.4 3.2h3.2a2.2 2.2 0 0 1 2.2 2.2v3.2M20.8 15.4v3.2a2.2 2.2 0 0 1-2.2 2.2h-3.2M8.6 20.8H5.4a2.2 2.2 0 0 1-2.2-2.2v-3.2"/>
		<circle cx="12" cy="12" r="3.4"/>
		<path d="M12 12h.01"/>
	</symbol>

	<symbol id="khfd-i-arrow" viewBox="0 0 24 24">
		<path d="M4.5 12h14M13 6.5 18.5 12 13 17.5"/>
	</symbol>

	<symbol id="khfd-i-grid" viewBox="0 0 24 24">
		<g fill="currentColor" stroke="none">
			<rect x="3.4" y="3.4" width="7.6" height="7.6" rx="2"/>
			<rect x="13" y="3.4" width="7.6" height="7.6" rx="2"/>
			<rect x="3.4" y="13" width="7.6" height="7.6" rx="2"/>
			<rect x="13" y="13" width="7.6" height="7.6" rx="2"/>
		</g>
	</symbol>

	<symbol id="khfd-i-bolt" viewBox="0 0 24 24">
		<path d="M13.4 2.6 5 13.4h5.6L9.8 21.4 18.6 10.4H13z" fill="currentColor" stroke="none"/>
	</symbol>

	<symbol id="khfd-i-shield" viewBox="0 0 24 24">
		<path d="M12 2.8 19.6 5.8v5.7c0 4.3-3 7.5-7.6 8.8-4.6-1.3-7.6-4.5-7.6-8.8V5.8z"/>
		<path d="m8.9 11.9 2.2 2.2 4-4.2"/>
	</symbol>

	<symbol id="khfd-i-leaf" viewBox="0 0 24 24">
		<path d="M4.4 19.6c-1.4-7 2.6-13.4 11.2-14.6 1.6-.2 3.2-.2 4.4 0 .5 8.6-4.2 14.4-11.2 14.6-1.6 0-3.2-.2-4.4 0z"/>
		<path d="M4.4 19.6C7 14.7 10.7 11.3 15.4 9.2"/>
	</symbol>

	<symbol id="khfd-i-viewport" viewBox="0 0 24 24">
		<rect x="2.6" y="4.4" width="18.8" height="15.2" rx="2.6"/>
		<path d="M6.6 8.6v2.4M17.4 8.6v2.4"/>
		<path d="M9.4 15.4h5.2"/>
	</symbol>

	<symbol id="khfd-i-sticky" viewBox="0 0 24 24">
		<path d="M3.4 5.2h17.2"/>
		<rect x="5.6" y="9.4" width="12.8" height="10.2" rx="2.4"/>
	</symbol>

	<symbol id="khfd-i-click" viewBox="0 0 24 24">
		<circle cx="10.2" cy="10.2" r="6.4"/>
		<path d="m13.6 14.2 7 2.9-3.1 1.1-1.1 3.1z" fill="currentColor"/>
	</symbol>

	<symbol id="khfd-i-floating" viewBox="0 0 24 24">
		<rect x="3" y="3" width="12" height="12" rx="2.6"/>
		<rect x="9.4" y="9.4" width="11.6" height="11.6" rx="2.6"/>
	</symbol>

	<symbol id="khfd-i-anchor" viewBox="0 0 24 24">
		<path d="M10.2 13.8a4.3 4.3 0 0 1 0-6l2.4-2.4a4.3 4.3 0 0 1 6 6L17.4 12.6"/>
		<path d="M13.8 10.2a4.3 4.3 0 0 1 0 6l-2.4 2.4a4.3 4.3 0 0 1-6-6L6.6 11.4"/>
	</symbol>

	<symbol id="khfd-i-search" viewBox="0 0 24 24">
		<circle cx="10.8" cy="10.8" r="6.6"/>
		<path d="m15.6 15.6 4.8 4.8"/>
	</symbol>

	<symbol id="khfd-i-document" viewBox="0 0 24 24">
		<path d="M5.8 3.4h7.4l5 5v12.2H5.8z"/>
		<path d="M13.2 3.4v5h5"/>
		<path d="M8.8 12.6h6.4M8.8 16.2h6.4"/>
	</symbol>

	<symbol id="khfd-i-target" viewBox="0 0 24 24">
		<circle cx="12" cy="12" r="8.4"/>
		<circle cx="12" cy="12" r="3.2"/>
	</symbol>

	<symbol id="khfd-i-book" viewBox="0 0 24 24">
		<path d="M3.6 5.4A2.4 2.4 0 0 1 6 3h6v15.4H6a2.4 2.4 0 0 0-2.4 2.4z"/>
		<path d="M20.4 5.4A2.4 2.4 0 0 0 18 3h-6v15.4h6a2.4 2.4 0 0 1 2.4 2.4z"/>
	</symbol>

	<symbol id="khfd-i-window" viewBox="0 0 24 24">
		<rect x="3" y="4.2" width="18" height="15.6" rx="2.6"/>
		<path d="M3 9h18"/>
		<path d="M6.4 6.6h.01M9.2 6.6h.01M12 6.6h.01"/>
	</symbol>

	<symbol id="khfd-i-external" viewBox="0 0 24 24">
		<path d="M13.8 3.6h6.6v6.6M20.4 3.6l-8.2 8.2"/>
		<path d="M17.8 13.8v5.4a1.2 1.2 0 0 1-1.2 1.2H4.8a1.2 1.2 0 0 1-1.2-1.2V7.4a1.2 1.2 0 0 1 1.2-1.2h5.4"/>
	</symbol>

</defs></svg>
