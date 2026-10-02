/**
 * Containing blocks, established by explicit ancestor properties.
 *
 * `offsetParent` is not the contract. It is null for a fixed element in some
 * engines, it is null inside a display:none subtree, and what it reports for a
 * transformed ancestor is a browser behaviour rather than a CSS guarantee. So
 * the chain is walked and the properties are read: transform, the individual
 * translate/rotate/scale properties, perspective, filter, backdrop-filter,
 * will-change naming any of those, layout or paint containment, and a 3D
 * rendering context. Each is a row in the FIXEDCB truth table, which also
 * holds the ones that look as if they should and do not.
 *
 * offsetParent is still recorded, as corroboration. When the two disagree that
 * is worth knowing, and it is the sort of disagreement that shows up first on
 * an engine we have not tested yet.
 */

/** Values of `contain` that make an element a containing block for fixed descendants. */
const CONTAINING_CONTAINMENT = [ 'layout', 'paint', 'strict', 'content' ];

/** will-change values that create a containing block by promising one of the above. */
const CONTAINING_WILL_CHANGE = [ 'transform', 'perspective', 'filter', 'backdrop-filter', 'contain', 'translate', 'rotate', 'scale' ];

/**
 * Display values whose element generates no box a descendant can be positioned
 * against, so the search for a containing block passes straight through them.
 *
 * `contents` generates no box at all. `inline` generates line boxes rather than
 * a block container, and a sticky child inside one is positioned against the
 * block container further up - measured in ST-CB-TT.
 */
const NO_CONTAINING_BOX = [ 'contents', 'inline', 'ruby', 'ruby-text' ];

/**
 * Creates the containing block service.
 *
 * @param {Object} styles           Style cache.
 * @param {Object} ancestors        Ancestor service.
 * @param {Object} geometry         Geometry service.
 * @param {Object} scrollContainers Scroll container service.
 * @param {Object} instruments      Development instruments.
 * @return {Object} The service.
 */
export function createContainingBlocks( styles, ancestors, geometry, scrollContainers, instruments ) {
	/**
	 * Why this element would be a containing block for a fixed descendant.
	 *
	 * @param {Element} element The candidate ancestor.
	 * @return {Array<string>} Reasons, empty when it is not one.
	 */
	function fixedReasons( element ) {
		const style = styles.of( element );
		const reasons = [];

		if ( style.transform && 'none' !== style.transform ) {
			reasons.push( 'transform' );
		}

		for ( const property of [ 'translate', 'rotate', 'scale' ] ) {
			const value = style[ property ];

			if ( value && 'none' !== value ) {
				reasons.push( property );
			}
		}

		if ( style.perspective && 'none' !== style.perspective ) {
			reasons.push( 'perspective' );
		}

		if ( style.filter && 'none' !== style.filter ) {
			reasons.push( 'filter' );
		}

		const backdrop = style.backdropFilter || style.webkitBackdropFilter;

		if ( backdrop && 'none' !== backdrop ) {
			reasons.push( 'backdrop-filter' );
		}

		const willChange = style.willChange;

		if ( willChange && 'auto' !== willChange ) {
			const named = willChange.split( ',' ).map( ( part ) => part.trim() );

			for ( const value of named ) {
				if ( CONTAINING_WILL_CHANGE.indexOf( value ) !== -1 ) {
					reasons.push( 'will-change:' + value );
				}
			}
		}

		const contain = style.contain;

		if ( contain && 'none' !== contain ) {
			const parts = contain.split( /\s+/ );

			for ( const value of CONTAINING_CONTAINMENT ) {
				if ( parts.indexOf( value ) !== -1 ) {
					reasons.push( 'contain:' + value );
				}
			}
		}

		if ( 'auto' === style.contentVisibility || 'hidden' === style.contentVisibility ) {
			reasons.push( 'content-visibility:' + style.contentVisibility );
		}

		// A 3D rendering context positions fixed descendants against itself,
		// like a transform does (FIXEDCB-11).
		if ( 'preserve-3d' === style.transformStyle ) {
			reasons.push( 'transform-style:preserve-3d' );
		}

		// `container-type` is deliberately not a reason. It once implied layout
		// containment and no longer does: a fixed child of a query container
		// stays on the viewport (FIXEDCB-09, FIXEDCB-10, measured in Chrome 153).

		return reasons;
	}

	return {
		fixedReasons,

		/**
		 * The containing block a fixed element is actually positioned against.
		 *
		 * @param {Element} element A position:fixed element.
		 * @return {Object} The containing block, with the evidence behind it.
		 */
		forFixed( element ) {
			instruments.count( 'containingBlockWalks' );

			for ( const ancestor of ancestors.chain( element ) ) {
				const reasons = fixedReasons( ancestor );

				if ( reasons.length ) {
					return {
						kind: 'element',
						element: ancestor,
						reasons,
						offsetParent: element.offsetParent,
						viewportRelative: false,
					};
				}
			}

			return {
				kind: 'viewport',
				element: null,
				reasons: [],
				offsetParent: element.offsetParent,
				viewportRelative: true,
			};
		},

		/**
		 * The containing block an absolutely positioned element resolves against.
		 *
		 * The nearest positioned ancestor, or any ancestor that would be a
		 * containing block for a fixed element - those qualify for absolute
		 * descendants too.
		 *
		 * @param {Element} element A position:absolute element.
		 * @return {Object} The containing block.
		 */
		forAbsolute( element ) {
			instruments.count( 'containingBlockWalks' );

			for ( const ancestor of ancestors.chain( element ) ) {
				const style = styles.of( ancestor );

				if ( 'static' !== style.position ) {
					return { kind: 'element', element: ancestor, reasons: [ 'position:' + style.position ], offsetParent: element.offsetParent, viewportRelative: false };
				}

				const reasons = fixedReasons( ancestor );

				if ( reasons.length ) {
					return { kind: 'element', element: ancestor, reasons, offsetParent: element.offsetParent, viewportRelative: false };
				}
			}

			return { kind: 'initial', element: document.documentElement, reasons: [], offsetParent: element.offsetParent, viewportRelative: false };
		},

		/**
		 * The containing block a sticky element is held inside.
		 *
		 * A sticky box is offset to hold its threshold against the scrollport,
		 * but never so far that it leaves its containing block - and that clamp
		 * is the whole of how much it can move. The containing block is the
		 * nearest ancestor that generates a box to be positioned against, which
		 * is not always the parent element: `display: contents` generates none,
		 * and an inline parent is not a block container. Both are measured in
		 * ST-CB-TT, along with flex, grid and table-row parents, which do
		 * qualify and behave identically to a block.
		 *
		 * The extent returned is the *content* box, which ST-CONSTRAINT-TT
		 * measured directly: a containing block with 50px of padding and a 20px
		 * border holds the sticky element 70px short of its border box edge.
		 *
		 * Reading that extent has one trap in it. A containing block that is
		 * itself a scroll container lays its children out across the whole
		 * scrollable area, while its rectangle only reports the part on screen -
		 * so a sticky panel inside a 90px scroller with 2000px of content has
		 * 1950px of room and a rectangle that claims 50. The scrollable extent
		 * is used for those, and the rectangle for everything else.
		 *
		 * @param {Element} element   A position:sticky element.
		 * @param {Object}  [options] `rectOf`, to reuse a rectangle already measured.
		 * @return {Object} The containing block and its content box extents.
		 */
		forSticky( element, options ) {
			instruments.count( 'containingBlockWalks' );

			let block = null;

			for ( const ancestor of ancestors.chain( element ) ) {
				if ( NO_CONTAINING_BOX.indexOf( styles.of( ancestor ).display ) === -1 ) {
					block = ancestor;
					break;
				}
			}

			if ( ! block ) {
				return { element: null, rect: null, scrollable: false, extent: () => 0 };
			}

			const style = styles.of( block );
			const facts = scrollContainers.facts( block );
			// The snapshot has already measured most elements on the page; a
			// caller that can supply the rectangle saves a layout read.
			const rect = options && options.rectOf ? options.rectOf( block ) : geometry.rect( block );
			const measured = {};

			return {
				element: block,
				rect,
				scrollable: facts.isScrollContainer,

				/**
				 * The content box extent along one physical axis.
				 *
				 * Measured on demand and remembered, because a sticky element
				 * with only a `top` offset gives the other axis nothing to be
				 * wrong about, and reading scrollWidth to answer a question
				 * nobody asked forces a layout for nothing.
				 *
				 * @param {string} axis 'horizontal' or 'vertical'.
				 * @return {number} Extent in px.
				 */
				extent( axis ) {
					if ( undefined !== measured[ axis ] ) {
						return measured[ axis ];
					}

					const horizontal = 'horizontal' === axis;
					const padding =
						parseFloat( horizontal ? style.paddingLeft : style.paddingTop ) + parseFloat( horizontal ? style.paddingRight : style.paddingBottom );
					const pad = isNaN( padding ) ? 0 : padding;

					let value;

					if ( facts.isScrollContainer ) {
						instruments.count( 'stickyScrollExtentReads' );

						value = Math.max( 0, ( horizontal ? block.scrollWidth : block.scrollHeight ) - pad );
					} else {
						const border =
							parseFloat( horizontal ? style.borderLeftWidth : style.borderTopWidth ) +
							parseFloat( horizontal ? style.borderRightWidth : style.borderBottomWidth );

						value = Math.max( 0, ( horizontal ? rect.width : rect.height ) - ( isNaN( border ) ? 0 : border ) - pad );
					}

					measured[ axis ] = value;

					return value;
				},
			};
		},

		/**
		 * The containing block for whatever this element's position is.
		 *
		 * @param {Element} element The element.
		 * @return {Object|null} The containing block, or null for in-flow elements.
		 */
		forElement( element ) {
			const position = styles.of( element ).position;

			if ( 'fixed' === position ) {
				return this.forFixed( element );
			}

			if ( 'absolute' === position ) {
				return this.forAbsolute( element );
			}

			return null;
		},
	};
}
