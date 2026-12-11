/**
 * The visualization layer.
 *
 * Its job is to draw on top of the page without becoming part of the page it is
 * drawing on. Three properties make that true.
 *
 * It never touches the target. No outline, no class, no inline style is applied
 * to the element being shown, because doing so changes the layout of the thing
 * we are in the middle of measuring - and for an element that is overflowing by
 * two pixels, a 2px outline is the whole finding.
 *
 * Marks are `position: fixed` and carry viewport coordinates, re-read on scroll
 * and resize. Absolute positioning in document coordinates would be cheaper and
 * would drift the moment the target sits inside a transformed or scrolled
 * ancestor, which on a page builder site is most of them. Being fixed inside a
 * host that establishes no containing block, they also add nothing to the page's
 * scroll extent, which VP-CONTRIB-TT measures.
 *
 * Nothing here accepts pointer events, so the layer is invisible to hit testing
 * and there is never a reason to hide it for a frame.
 *
 * What is drawn tracks the element live; what it says - "+38px" - is the scan's
 * measurement, handed in by the caller. Scrolling moves the drawing, never the
 * diagnosis.
 */

/** Space between a badge and the edge it points at, and the screen's sides. Presentation spacing. */
const BADGE_GAP = 8;

/**
 * Below this, a box has no corner to spare for a label.
 *
 * A label inside a button, a link or a 44px chat launcher sits on the very
 * text it is pointing at, and a floating collision is routinely two labelled
 * boxes and a hatched region inside two thousand square pixels. Under these
 * measurements the label goes outside its box - above it, below it or beside
 * it, wherever the screen has room - and only a box too big to need that, or
 * one with no room around it, keeps its label inside. Presentation only: what
 * is measured, and what the label says, are the same either way.
 */
const ROOMY_WIDTH = 240;
const ROOMY_HEIGHT = 96;

/** The height of one line of label, with its ring. */
const LINE = 18;

/**
 * Where the WordPress admin bar ends on the screen, or 0 when it is not there.
 *
 * Measurement labels are not placed over it. On a phone the page's html starts
 * right below the bar, so "just above the element" is the toolbar, and a
 * number printed across its icons reads as part of the toolbar.
 *
 * @return {number} The bar's bottom edge in viewport pixels.
 */
function chromeBottom() {
	const bar = document.getElementById( 'wpadminbar' );

	if ( ! bar ) {
		return 0;
	}

	const rect = bar.getBoundingClientRect();

	return rect.height > 0 && rect.bottom > 0 ? rect.bottom : 0;
}

/** How much room a label needs beside a box before it is put there. */
const LABEL_ROOM = 120;

/**
 * Creates the overlay.
 *
 * @param {Object} host      Shadow host.
 * @param {Object} lifecycle Cleanup registry.
 * @return {Object} The overlay.
 */
export function createOverlay( host, lifecycle ) {
	const layer = document.createElement( 'div' );

	layer.className = 'khfd-layer';
	// The overlay repeats information the panel states in words. Announcing the
	// marks as well would be noise.
	layer.setAttribute( 'aria-hidden', 'true' );

	host.append( layer );

	/** @type {Array<{node: HTMLElement, measure: Function, apply: Function}>} */
	let marks = [];
	let frame = 0;

	/**
	 * The live layout viewport.
	 *
	 * @return {Object} Width, height and horizontal scroll.
	 */
	function viewportBox() {
		const root = document.documentElement;

		return { width: root.clientWidth, height: root.clientHeight, scrollX: window.scrollX, bar: chromeBottom() };
	}

	/**
	 * Where a physical side of the page's natural width currently is on screen.
	 *
	 * @param {string} side 'left' or 'right'.
	 * @param {Object} box  Viewport box.
	 * @return {number} x in viewport coordinates.
	 */
	function edgeX( side, box ) {
		return 'right' === side ? box.width - box.scrollX : -box.scrollX;
	}

	/**
	 * Re-reads every mark and repositions it.
	 *
	 * Every measurement is taken before any style is written. Interleaving the
	 * two would force a layout per mark, and the overlay is the one part of this
	 * plugin that writes to the DOM at all - so it is also the only place where
	 * that mistake is available to make.
	 */
	function reposition() {
		frame = 0;

		const box = viewportBox();
		const measured = marks.map( ( mark ) => mark.measure( box ) );

		marks.forEach( ( mark, index ) => mark.apply( mark.node, measured[ index ], box ) );
	}

	/**
	 * Asks for a repositioning on the next frame.
	 */
	function schedule() {
		if ( frame ) {
			return;
		}

		frame = window.requestAnimationFrame( reposition );
	}

	lifecycle.on( window, 'scroll', schedule, { passive: true, capture: true } );
	lifecycle.on( window, 'resize', schedule, { passive: true } );

	lifecycle.own( () => {
		if ( frame ) {
			window.cancelAnimationFrame( frame );
			frame = 0;
		}
	} );

	/**
	 * Adds a mark and positions it immediately.
	 *
	 * @param {HTMLElement} node    The mark's node.
	 * @param {Function}    measure Reads layout; returns what apply needs, or null.
	 * @param {Function}    apply   Writes styles.
	 * @return {HTMLElement} The node.
	 */
	function add( node, measure, apply ) {
		layer.appendChild( node );
		marks.push( { node, measure, apply } );
		reposition();

		return node;
	}

	/**
	 * Creates a mark node.
	 *
	 * @param {string} className Class.
	 * @return {HTMLElement} Node.
	 */
	function node( className ) {
		const element = document.createElement( 'div' );

		element.className = className;

		return element;
	}

	/**
	 * Places a box, or hides it when there is nothing to place.
	 *
	 * @param {HTMLElement} target Mark node.
	 * @param {Object|null} rect   Rectangle.
	 */
	function place( target, rect ) {
		if ( ! rect ) {
			target.style.display = 'none';
			return;
		}

		target.style.display = '';
		target.style.left = rect.left + 'px';
		target.style.top = rect.top + 'px';
		target.style.width = Math.max( 0, rect.width ) + 'px';
		target.style.height = Math.max( 0, rect.height ) + 'px';
	}

	/**
	 * The element's live rectangle, or null when it is gone.
	 *
	 * @param {Element} element Element.
	 * @return {DOMRect|null} Rectangle.
	 */
	function live( element ) {
		return element.isConnected ? element.getBoundingClientRect() : null;
	}

	return {
		layer,

		/**
		 * Draws a box around an element.
		 *
		 * The two kinds differ by line pattern as well as by colour - solid for
		 * the element the finding is about, dashed for whatever is doing
		 * something to it - and carry a written label when one is given. Two
		 * boxes that can only be told apart by hue are two boxes that cannot be
		 * told apart at all by a good share of the people looking at them.
		 *
		 * @param {Element} element The element to outline.
		 * @param {string}  [kind]  'primary', 'secondary', or 'blocker' - a
		 *                          secondary box labelled in the opposite corner.
		 * @param {string}  [label] Visible text naming what this box is.
		 * @return {HTMLElement} The box.
		 */
		highlight( element, kind, label ) {
			const box = node( 'khfd-highlight' + ( 'secondary' === kind || 'blocker' === kind ? ' khfd-highlight--secondary' : '' ) + ( 'blocker' === kind ? ' khfd-highlight--blocker' : '' ) );

			if ( ! label ) {
				return add( box, () => live( element ), place );
			}

			const tag = document.createElement( 'span' );

			tag.className = 'khfd-highlight__label';
			tag.textContent = label;
			box.appendChild( tag );

			const lines = label.split( '\n' ).length * LINE;

			return add( box, () => live( element ), ( target, rect, viewport ) => {
				place( target, rect );

				if ( ! rect ) {
					return;
				}

				// Where the label goes, read from the live rectangle so a widget
				// that grows as the page scrolls takes its label back. A box
				// with a corner to spare keeps it inside. Otherwise outside:
				// the element's own label above it, the label of whatever acts
				// on it below - so the two never stack on one control - then
				// beside it, then the other way; inside only when the screen
				// has no room around it at all (a heading the width of the
				// page, right under the admin bar).
				const up = rect.top - viewport.bar >= lines;
				const down = viewport.height - rect.bottom >= lines;
				const start = rect.left >= LABEL_ROOM;
				const end = viewport.width - rect.right >= LABEL_ROOM;
				const beside = ( start || end ) && 'side';
				const roomy = rect.width >= ROOMY_WIDTH && rect.height >= ROOMY_HEIGHT;
				const at = roomy ? '' : 'primary' === ( kind || 'primary' ) ? ( up && 'above' ) || ( down && 'below' ) || beside : ( down && 'below' ) || beside || ( up && 'above' );

				if ( at ) {
					target.setAttribute( 'data-label', at );
				} else {
					target.removeAttribute( 'data-label' );
				}

				target.classList.toggle( 'khfd-highlight--flip', ! start && end );
				// Above or below, a box in the right half of the screen hangs
				// its label from its right edge, so a long one stays on screen.
				target.classList.toggle( 'khfd-highlight--end', rect.left + rect.width / 2 > viewport.width / 2 );
			} );
		},

		/**
		 * A measurement label pinned to an element rather than to a page edge.
		 *
		 * The viewport badge points at the side of the screen, because that is
		 * what its number is measured against. A sticky measurement is about the
		 * element and the box holding it, so it belongs on the element.
		 *
		 * @param {Element} element The element.
		 * @param {string}  text    The measurement, e.g. "6px travel".
		 * @return {HTMLElement} The marker.
		 */
		marker( element, text ) {
			const marker = node( 'khfd-badge khfd-badge--marker' );

			marker.textContent = text;

			return add(
				marker,
				( box ) => {
					const rect = live( element );

					if ( ! rect ) {
						return null;
					}

					// A measurement pinned to an element that has scrolled off
					// the screen would otherwise clamp to the edge of it and sit
					// there labelling nothing. Partly visible still counts: the
					// number belongs to the element, and some of it is there.
					if ( rect.bottom <= 0 || rect.top >= box.height || rect.right <= 0 || rect.left >= box.width ) {
						return null;
					}

					const width = marker.offsetWidth;
					const height = marker.offsetHeight;
					const ceiling = chromeBottom() + BADGE_GAP;

					// Just outside the element's top edge where there is room
					// below the admin bar, just outside its bottom edge where
					// there is not, and only inside it when neither fits - then
					// in the top-right corner, because the top-left corner
					// already belongs to the element's own label, and a
					// measurement printed across a label is neither.
					const above = rect.top - height - BADGE_GAP;
					const below = rect.bottom + BADGE_GAP;
					let top = above;
					let left = rect.left;

					if ( above < ceiling ) {
						if ( below + height <= box.height - BADGE_GAP ) {
							top = below;
						} else {
							top = Math.max( rect.top + BADGE_GAP, ceiling );
							left = Math.min( rect.right, box.width ) - width - BADGE_GAP;
						}
					}

					return {
						left: Math.min( Math.max( left, BADGE_GAP ), Math.max( BADGE_GAP, box.width - width - BADGE_GAP ) ),
						top: Math.min( Math.max( top, ceiling ), Math.max( ceiling, box.height - height - BADGE_GAP ) ),
					};
				},
				( target, position ) => {
					if ( ! position ) {
						target.style.display = 'none';
						return;
					}

					target.style.display = '';
					target.style.left = position.left + 'px';
					target.style.top = position.top + 'px';
				}
			);
		},

		/**
		 * A point on an element, where the scan found a click landing elsewhere.
		 *
		 * The point is held relative to the element's box rather than to the
		 * screen, so it stays on the element as the page scrolls. It is a
		 * round mark rather than a box, which is how it differs from both
		 * outlines without relying on colour.
		 *
		 * @param {Element} element The element.
		 * @param {number}  dx      Offset from its left edge, as scanned.
		 * @param {number}  dy      Offset from its top edge, as scanned.
		 * @param {boolean} [probe] Whether this is the point the scan re-tests.
		 * @return {HTMLElement} The mark.
		 */
		point( element, dx, dy, probe ) {
			return add(
				node( 'khfd-point' + ( probe ? ' khfd-point--probe' : '' ) ),
				() => {
					const rect = live( element );

					return rect ? { left: rect.left + dx, top: rect.top + dy } : null;
				},
				( target, position ) => {
					target.style.display = position ? '' : 'none';

					if ( position ) {
						target.style.left = position.left + 'px';
						target.style.top = position.top + 'px';
					}
				}
			);
		},

		/**
		 * An area of an element, where the scan found something else on top.
		 *
		 * Held relative to the element's box, like a point, so it stays on the
		 * element as the page scrolls. Hatched and outlined dotted, so it reads
		 * as an area rather than as a third box - two outlines and a pattern,
		 * none of them told apart by colour.
		 *
		 * @param {Element} element The element.
		 * @param {Object}  area    { dx, dy, width, height }, as scanned.
		 * @param {string}  label   Visible text naming what the area is.
		 * @return {HTMLElement} The region.
		 */
		region( element, area, label ) {
			const box = node( 'khfd-region' );
			const tag = document.createElement( 'span' );

			tag.className = 'khfd-region__label';
			tag.textContent = label;
			box.appendChild( tag );

			return add(
				box,
				() => {
					const rect = live( element );

					return rect ? { left: rect.left + area.dx, top: rect.top + area.dy, width: area.width, height: area.height } : null;
				},
				place
			);
		},

		/**
		 * Draws the page's natural edge on one physical side.
		 *
		 * @param {string} side  'left' or 'right'.
		 * @param {string} label Visible label.
		 * @return {HTMLElement} The line.
		 */
		edge( side, label ) {
			const line = node( 'khfd-edge khfd-edge--' + side );
			const tag = document.createElement( 'span' );

			tag.className = 'khfd-edge__label';
			tag.textContent = label;
			line.appendChild( tag );

			return add(
				line,
				( box ) => edgeX( side, box ),
				( target, x, box ) => {
					target.style.display = x >= 0 && x <= box.width ? '' : 'none';
					target.style.left = x + 'px';
				}
			);
		},

		/**
		 * Shades the part of an element that lies past the edge.
		 *
		 * @param {Element} element The element.
		 * @param {string}  side    'left' or 'right'.
		 * @return {HTMLElement} The segment.
		 */
		segment( element, side ) {
			return add(
				node( 'khfd-segment' ),
				( box ) => {
					const rect = live( element );

					if ( ! rect ) {
						return null;
					}

					const x = edgeX( side, box );
					const left = 'right' === side ? Math.max( x, rect.left ) : rect.left;
					const right = 'right' === side ? rect.right : Math.min( x, rect.right );

					return right > left ? { left, top: rect.top, width: right - left, height: rect.height } : null;
				},
				place
			);
		},

		/**
		 * A measurement label beside the edge, level with the element.
		 *
		 * @param {Element} element The element.
		 * @param {string}  side    'left' or 'right'.
		 * @param {string}  text    The measurement, e.g. "+38px".
		 * @return {HTMLElement} The badge.
		 */
		badge( element, side, text ) {
			const badge = node( 'khfd-badge khfd-badge--' + side );

			badge.textContent = text;

			return add(
				badge,
				( box ) => {
					const rect = live( element );

					if ( ! rect ) {
						return null;
					}

					const x = edgeX( side, box );
					const width = badge.offsetWidth;
					const height = badge.offsetHeight;
					const top = Math.max( rect.top, 0 );
					const bottom = Math.min( rect.bottom, box.height );
					const middle = top + ( bottom - top ) / 2 - height / 2;
					const toward = 'right' === side ? x - BADGE_GAP - width : x + BADGE_GAP;

					return {
						left: Math.min( Math.max( toward, BADGE_GAP ), box.width - width - BADGE_GAP ),
						top: Math.min( Math.max( middle, BADGE_GAP ), box.height - height - BADGE_GAP ),
					};
				},
				( target, position ) => {
					if ( ! position ) {
						target.style.display = 'none';
						return;
					}

					target.style.display = '';
					target.style.left = position.left + 'px';
					target.style.top = position.top + 'px';
				}
			);
		},

		/**
		 * The box every mark currently drawn fits inside, in viewport
		 * coordinates, or null when nothing is drawn.
		 *
		 * The panel asks for this so that it can get out of the way of its own
		 * drawing. It reads the marks rather than the target, because what has
		 * to be visible is the whole explanation - the outlines, the hatching,
		 * the labels and the measurement - and not only the element.
		 *
		 * @return {Object|null} { left, top, right, bottom }.
		 */
		bounds() {
			let box = null;

			for ( const mark of marks ) {
				if ( 'none' === mark.node.style.display ) {
					continue;
				}

				const rect = mark.node.getBoundingClientRect();

				if ( ! rect.width && ! rect.height ) {
					continue;
				}

				box = box
					? {
							left: Math.min( box.left, rect.left ),
							top: Math.min( box.top, rect.top ),
							right: Math.max( box.right, rect.right ),
							bottom: Math.max( box.bottom, rect.bottom ),
					  }
					: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
			}

			return box;
		},

		/**
		 * Removes every mark.
		 */
		clear() {
			for ( const mark of marks ) {
				mark.node.remove();
			}

			marks = [];
		},

		/**
		 * How many marks are drawn. For tests and the development report.
		 *
		 * @return {number} Mark count.
		 */
		count() {
			return marks.length;
		},
	};
}
