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
 * The rule holds at every step of the walk, not only for the element itself.
 * A link inside a fixed navigation overlay inside an `overflow: hidden` Cover
 * block escapes the Cover's clipping because the *overlay* does: so whenever
 * the walk reaches a fixed or absolute box, it jumps straight to that box's
 * containing block and skips everything in between (1.1.0 M4b, CLIP-ESC-01
 * to 07).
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
	// Where each out-of-flow box on a walk jumps to, shared by every walk in
	// this scan: a fixed header is an ancestor of everything in it.
	const jumps = new Map();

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
			const chain = ancestors.chain( element );
			const clippers = [];
			const barriers = [];

			let visible = own;
			// Where the walk resumes after an out-of-flow box: its containing
			// block, or null for the viewport, above which nothing clips.
			let resume;

			/**
			 * Starts a jump when a box on the walk is positioned out of flow.
			 *
			 * @param {Element} node The element, or an ancestor on the walk.
			 */
			const leave = ( node ) => {
				if ( ! jumps.has( node ) ) {
					const position = styles.of( node ).position;

					jumps.set( node, 'fixed' === position ? containingBlocks.forFixed( node ).element : 'absolute' === position ? containingBlocks.forAbsolute( node ).element : undefined );
				}

				resume = jumps.get( node );
			};

			leave( element );

			for ( const ancestor of chain ) {
				if ( null === resume ) {
					break;
				}

				if ( resume ) {
					if ( ancestor !== resume ) {
						continue;
					}

					// The containing block itself clips, and so does everything
					// on its own walk upwards.
					resume = undefined;
				}

				const facts = scrollContainers.facts( ancestor );

				if ( facts.layoutContained ) {
					barriers.push( { element: ancestor, clips: facts.paintContained } );
				}

				if ( ! facts.clipsX && ! facts.clipsY ) {
					leave( ancestor );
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
				leave( ancestor );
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
			};
		},
	};
}
