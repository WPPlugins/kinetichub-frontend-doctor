/**
 * What is left of an element after its ancestors have finished clipping it.
 *
 * Supporting infrastructure, not a diagnosis. Nothing here decides that
 * anything is wrong; it answers "how much of this element is actually painted,
 * and who decided that", which is the evidence Viewport needs to stop reporting
 * elements that overflow into a hidden container, Click needs to know whether a
 * button is really there to be pressed, and Anchor needs to know whether a
 * target landed somewhere visible.
 *
 * The subtlety worth stating: an ancestor only clips a descendant that is
 * inside its containing-block chain. An `overflow: hidden` div does not clip a
 * `position: fixed` child at all unless that div is the child's containing
 * block - which is exactly the case the fixed containing-block service exists
 * to identify. Walking blindly up the parent chain and intersecting everything
 * produces confident, wrong answers about precisely the elements a diagnostic
 * tool is asked about most.
 *
 * Layout containment is recorded along the way without clipping anything: a
 * layout-contained ancestor paints its overflowing descendants but keeps them
 * out of every scroll extent above it, which is a fact Viewport cannot get from
 * rectangles alone.
 */

/**
 * Creates the clip chain service.
 *
 * @param {Object} styles           Style cache.
 * @param {Object} geometry         Geometry service.
 * @param {Object} ancestors        Ancestor service.
 * @param {Object} scrollContainers Scroll container service.
 * @param {Object} containingBlocks Containing block service.
 * @param {Object} instruments      Development instruments.
 * @return {Object} The service.
 */
export function createClipChain( styles, geometry, ancestors, scrollContainers, containingBlocks, instruments ) {
	return {
		/**
		 * The clip chain for one element.
		 *
		 * @param {Element}  element           The element.
		 * @param {Object}   [rect]            Its rectangle, if already measured.
		 * @param {Object}   [options]         Options.
		 * @param {Function} [options.rectOf]  Rectangle source for ancestors, so a
		 *                                     caller holding a snapshot does not
		 *                                     re-measure what it already has.
		 * @return {Object} The chain, the surviving rectangle and who clipped it.
		 */
		of( element, rect, options ) {
			instruments.count( 'clipChains' );

			const rectOf = options && options.rectOf ? options.rectOf : ( node ) => geometry.rect( node );
			const own = rect || geometry.rect( element );
			const position = styles.of( element ).position;
			const chain = ancestors.chain( element );
			const clippers = [];
			const barriers = [];

			let visible = own;
			let escaping = false;
			let boundary = null;

			// A positioned element escapes the clipping of everything below its
			// containing block. Work out where that is before walking.
			if ( 'fixed' === position ) {
				const containingBlock = containingBlocks.forFixed( element );

				boundary = containingBlock.element;
				escaping = true;
			} else if ( 'absolute' === position ) {
				const containingBlock = containingBlocks.forAbsolute( element );

				boundary = containingBlock.element;
				escaping = true;
			}

			for ( const ancestor of chain ) {
				if ( escaping ) {
					if ( ancestor !== boundary ) {
						continue;
					}

					// The containing block itself clips, and so does everything
					// above it.
					escaping = false;
				}

				const facts = scrollContainers.facts( ancestor );

				if ( facts.layoutContained ) {
					barriers.push( { element: ancestor, clips: facts.paintContained } );
				}

				if ( ! facts.clipsX && ! facts.clipsY ) {
					continue;
				}

				const box = rectOf( ancestor );

				// An axis that is not clipped must not be narrowed, so the
				// unclipped side of the box is opened out to the element's own
				// extent rather than being intersected.
				const limit = {
					top: facts.clipsY ? box.top : Math.min( box.top, visible.top ),
					bottom: facts.clipsY ? box.bottom : Math.max( box.bottom, visible.bottom ),
					left: facts.clipsX ? box.left : Math.min( box.left, visible.left ),
					right: facts.clipsX ? box.right : Math.max( box.right, visible.right ),
				};

				limit.width = limit.right - limit.left;
				limit.height = limit.bottom - limit.top;

				const next = geometry.intersect( visible, limit );

				clippers.push( {
					element: ancestor,
					rect: box,
					axes: { x: facts.clipsX, y: facts.clipsY },
					reason: facts.paintContained ? 'containment' : 'overflow',
					overflowX: facts.overflowX,
					overflowY: facts.overflowY,
					scrolls: facts.isScrollContainer,
					removedEverything: null === next,
					/** What survives once this clipper, and every one before it, has clipped. */
					visibleRect: next,
				} );

				if ( ! next ) {
					visible = null;
					break;
				}

				visible = next;
			}

			const inViewport = visible ? geometry.intersect( visible, geometry.viewportRect() ) : null;

			return {
				element,
				rect: own,
				/** What survives ancestor clipping, before the viewport is considered. */
				visibleRect: visible,
				/** What survives once the viewport is considered too. */
				visibleInViewportRect: inViewport,
				clippers,
				/** Layout-contained ancestors, nearest first, that keep this element out of outer scroll extents. */
				barriers,
				fullyClipped: null === visible,
				outsideViewport: null === inViewport,
				escapedClippingOf: boundary,
			};
		},
	};
}
