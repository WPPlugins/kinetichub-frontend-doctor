/**
 * Viewport Doctor: what an element's computed style says about its width.
 *
 * Only the properties that bear on horizontal extent are read, and only for the
 * handful of elements attribution has already narrowed things down to. The
 * result is evidence, sorted by how directly it explains an edge:
 *
 *   placement   something moves the box: a transform, a positioned offset, a
 *               negative margin
 *   size        something forces the width regardless of content: a minimum
 *               width, an item that refuses to shrink, a block wider than the
 *               container it sits in, a width taken from the whole window
 *   content     something inside cannot shrink: unwrapped text, a table, media
 *               at its natural size
 *
 * None of it is a claim of cause. A computed `min-width: 420px` on an element
 * that extends 38px past a 390px viewport is a strong reason to look at that
 * element; it is not proof that removing the declaration would fix the page,
 * and the finding never says it is.
 */

import { threshold } from '../../config/thresholds.js';

/** Elements that are sized by what they contain rather than by their parent. */
const REPLACED = [ 'img', 'video', 'canvas', 'iframe', 'embed', 'object', 'svg', 'input', 'textarea', 'select' ];

/** Display values whose box is a block container for its children. */
const BLOCK_CONTAINERS = [ 'block', 'flow-root', 'list-item', 'inline-block', 'table-cell' ];

/** Display values that make an element block-level in normal flow. */
const BLOCK_LEVEL = [ 'block', 'flow-root', 'list-item', 'flex', 'grid' ];

/** white-space values that stop text wrapping. */
const NO_WRAP = [ 'nowrap', 'pre' ];

/**
 * Parses a computed length.
 *
 * @param {string} value Computed value in px.
 * @return {number} Pixels, 0 when not a number.
 */
export function px( value ) {
	return parseFloat( value ) || 0;
}

/**
 * Whether descent along a shared edge should stop at this element.
 *
 * Past a table, a replaced element or the element that switched wrapping off,
 * every descendant that shares the edge is only its contents - the cell at the
 * end of the row, the word at the end of the line - and naming one of those
 * would be less useful than naming the thing that contains them.
 *
 * @param {Object} scan  Scan context.
 * @param {Object} entry Snapshot entry.
 * @return {boolean} Whether to stop.
 */
export function stopsDescent( scan, entry ) {
	if ( 'table' === entry.display || 'inline-table' === entry.display || REPLACED.indexOf( entry.tag ) !== -1 ) {
		return true;
	}

	return introducesNoWrap( scan, entry );
}

/**
 * Whether this element is where text stopped wrapping, rather than inheriting it.
 *
 * @param {Object} scan  Scan context.
 * @param {Object} entry Snapshot entry.
 * @return {boolean} Whether it introduces nowrap.
 */
function introducesNoWrap( scan, entry ) {
	const { styles, snapshot, instruments } = scan;

	instruments.count( 'viewport.styleProps' );

	const own = styles.of( entry.element ).whiteSpace;

	if ( NO_WRAP.indexOf( own ) === -1 ) {
		return false;
	}

	const parent = -1 === entry.parent ? null : snapshot.entries[ entry.parent ];

	instruments.count( 'viewport.styleProps' );

	return ! parent || styles.of( parent.element ).whiteSpace !== own;
}

/**
 * The width a box's content area offers its children.
 *
 * @param {Object} scan  Scan context.
 * @param {Object} entry Snapshot entry of the container.
 * @return {number} Content-box width in px.
 */
function contentWidth( scan, entry ) {
	const style = scan.styles.of( entry.element );

	scan.instruments.count( 'viewport.styleProps', 4 );

	return entry.rect.width - px( style.borderLeftWidth ) - px( style.borderRightWidth ) - px( style.paddingLeft ) - px( style.paddingRight );
}

/**
 * Whether an element has text of its own, as opposed to only child elements.
 *
 * @param {Element} element Element.
 * @return {boolean} Whether a direct text node carries non-whitespace.
 */
export function hasOwnText( element ) {
	for ( const node of element.childNodes ) {
		if ( Node.TEXT_NODE === node.nodeType && /\S/.test( node.nodeValue ) ) {
			return true;
		}
	}

	return false;
}

/**
 * The evidence for one element on an overflowing edge.
 *
 * @param {Object}  scan              Scan context.
 * @param {Object}  analysis          Viewport analysis.
 * @param {Object}  node              Attribution node: entry, boxParent.
 * @param {Object}  options           Where the element stands.
 * @param {string}  options.physical  'left' or 'right': the edge it overflows.
 * @param {boolean} options.isEscape  Whether it is where overflow leaves a box that fits.
 * @return {Object} Evidence, grouped, with the strongest kind.
 */
export function collectEvidence( scan, analysis, node, options ) {
	const { styles, instruments } = scan;
	const tolerance = threshold( 'rectEpsilonPx' );
	const entry = node.entry;
	const element = entry.element;
	const style = styles.of( element );
	const physical = options.physical;
	const opposite = 'right' === physical ? 'left' : 'right';
	const parent = node.boxParent;
	const parentDisplay = parent ? parent.display : '';
	const flexItem = 'flex' === parentDisplay || 'inline-flex' === parentDisplay;
	const gridItem = 'grid' === parentDisplay || 'inline-grid' === parentDisplay;

	/**
	 * Reads one computed property, counted.
	 *
	 * @param {string} property CSS property name.
	 * @return {string} Its computed value.
	 */
	const read = ( property ) => {
		instruments.count( 'viewport.styleProps' );

		return style.getPropertyValue( property );
	};

	const placement = [];
	const size = [];
	const content = [];

	// ------------------------------------------------------------- placement
	const transform = read( 'transform' );

	if ( transform && 'none' !== transform ) {
		placement.push( { property: 'transform', value: transform } );
	}

	for ( const property of [ 'translate', 'scale', 'rotate' ] ) {
		const value = read( property );

		if ( value && 'none' !== value ) {
			placement.push( { property, value } );
		}
	}

	if ( 'absolute' === entry.position || 'fixed' === entry.position || 'relative' === entry.position ) {
		// Insets resolve to used values for positioned boxes, so both sides
		// always read as lengths, and for a relatively positioned box they are
		// always mirrors of each other. Quote the one that reads as a distance
		// the author could have written: the positive one for a relative box,
		// and otherwise the negative inset on the overflowing side, which is
		// what pulled the box past it.
		const toward = read( physical );
		const away = read( opposite );
		const relative = 'relative' === entry.position;

		if ( relative && px( away ) > 0 ) {
			placement.push( { property: 'position', value: entry.position }, { property: opposite, value: away } );
		} else if ( 'auto' !== toward && px( toward ) < 0 ) {
			placement.push( { property: 'position', value: entry.position }, { property: physical, value: toward } );
		} else if ( 'auto' !== away && px( away ) > 0 && options.isEscape ) {
			placement.push( { property: 'position', value: entry.position }, { property: opposite, value: away } );
		}
	}

	const marginToward = read( 'margin-' + physical );

	if ( px( marginToward ) < 0 ) {
		placement.push( { property: 'margin-' + physical, value: marginToward } );
	}

	// ------------------------------------------------------------------ size
	const minWidth = read( 'min-width' );

	if ( minWidth && 'auto' !== minWidth && 'none' !== minWidth && px( minWidth ) !== 0 ) {
		size.push( { property: 'min-width', value: minWidth } );
	}

	if ( flexItem && '0' === read( 'flex-shrink' ) ) {
		size.push( { property: 'flex-shrink', value: '0' } );

		const basis = read( 'flex-basis' );

		size.push( 'auto' !== basis ? { property: 'flex-basis', value: basis } : { property: 'width', value: read( 'width' ) } );
	}

	const replaced = REPLACED.indexOf( entry.tag ) !== -1;

	const gutter = analysis.page.scrollbarGutter;
	const windowWide = gutter > 0 && Math.abs( entry.rect.width - analysis.page.innerWidth ) <= tolerance;

	if ( windowWide ) {
		size.push( { property: 'width', value: read( 'width' ), note: 'window-width' } );
	} else if (
		options.isEscape &&
		parent &&
		! flexItem &&
		! gridItem &&
		BLOCK_LEVEL.indexOf( entry.display ) !== -1 &&
		BLOCK_CONTAINERS.indexOf( parentDisplay ) !== -1 &&
		'static' === entry.position &&
		'none' === read( 'float' ) &&
		! placement.length &&
		entry.rect.width > contentWidth( scan, parent ) + tolerance
	) {
		// A block in normal flow never grows to fit its content, so a block
		// wider than the container it sits in has had a width put on it.
		size.push( { property: 'width', value: read( 'width' ), note: 'wider-than-container' } );
	}

	// An image or video at its own width is only unconstrained because nothing
	// caps it, which is the half of the story a width alone does not tell.
	if ( replaced && size.length && 'none' === read( 'max-width' ) ) {
		size.push( { property: 'max-width', value: 'none' } );
	}

	// --------------------------------------------------------------- content
	if ( 'table' === entry.display || 'inline-table' === entry.display ) {
		content.push( { property: 'display', value: entry.display, note: 'table' }, { property: 'table-layout', value: read( 'table-layout' ) } );
	} else if ( replaced ) {
		content.push( { property: 'width', value: read( 'width' ), note: 'media' }, { property: 'max-width', value: read( 'max-width' ) } );
	} else if ( introducesNoWrap( scan, entry ) ) {
		content.push( { property: 'white-space', value: read( 'white-space' ), note: 'nowrap' } );
	} else if ( hasOwnText( element ) ) {
		content.push( { property: 'overflow-wrap', value: read( 'overflow-wrap' ), note: 'text' }, { property: 'word-break', value: read( 'word-break' ) } );
	}

	let kind = 'none';
	let items = [];

	// Only the strongest kind is quoted back. A transformed panel that also
	// happens to contain text is explained by the transform; listing its
	// overflow-wrap alongside would bury the evidence that matters in evidence
	// that does not.
	if ( placement.length ) {
		kind = 'placement';
		items = placement;
	} else if ( size.length ) {
		kind = 'size';
		items = size;
	} else if ( content.length ) {
		kind = 'content';
		items = content;
	}

	return { kind, placement, size, content, items, replaced, tag: entry.tag };
}

/**
 * The recommendation that fits the strongest evidence.
 *
 * @param {Object} evidence Evidence from collectEvidence().
 * @return {string} A recommendation key.
 */
export function recommendationFor( evidence ) {
	if ( ! evidence ) {
		return 'unattributed';
	}

	const first = evidence.items[ 0 ];

	if ( 'placement' === evidence.kind ) {
		if ( [ 'transform', 'translate', 'scale', 'rotate' ].indexOf( first.property ) !== -1 ) {
			return 'transform';
		}

		return 'position' === first.property ? 'position' : 'margin';
	}

	if ( 'size' === evidence.kind ) {
		if ( 'min-width' === first.property ) {
			return 'minWidth';
		}

		if ( 'flex-shrink' === first.property ) {
			return 'flexShrink';
		}

		if ( 'window-width' === first.note ) {
			return 'viewportWidth';
		}

		return evidence.replaced ? 'media' : 'width';
	}

	if ( 'content' === evidence.kind ) {
		return { table: 'table', media: 'media', nowrap: 'nowrap', text: 'text' }[ first.note ] || 'inspect';
	}

	return 'inspect';
}
