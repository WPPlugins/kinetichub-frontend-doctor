/**
 * Why one element paints over another: the stacking contexts that decide it.
 *
 * The hit test says *what* takes a click: that is an observation, Confirmed.
 * This says *why* it paints on top, and that is an inference from computed
 * CSS, so it is never more than Likely and it is labelled as inferred. The
 * model is the paint order of CSS 2.1 Appendix E as it stands today:
 *
 *   - Two boxes are compared inside the deepest stacking context that holds
 *     both. Inside it, each side is represented by the outermost stacking
 *     context that holds it (atomic: nothing inside can get out), or else by
 *     its nearest positioned box, or else by itself, in normal flow.
 *   - Negative z-index paints below normal flow, normal flow below level 0,
 *     and level 0 below positive levels. On the same level, the later box in
 *     the page paints on top.
 *
 * It answers only where the model is known to hold, and stays silent
 * otherwise (`omitted` says why, for the tests): one box inside the other, the
 * top layer (modal dialogs, popovers, full screen), 3D rendering contexts,
 * properties whose stacking behaviour has differed between engines, two boxes
 * both in normal flow (whose paint order depends on block, float and inline
 * phases this does not model), and two boxes in different shadow trees that
 * would need tree order. Where it does answer, the prediction must also agree
 * with the hit test, or the explanation is dropped. Agreement is a check, not
 * a proof: the words say "inferred", and the advice is never "set z-index to N".
 */

/** Properties that make a stacking context when they are not `none`. */
const PAINTS = [ 'transform', 'translate', 'rotate', 'scale', 'filter', 'backdropFilter', 'perspective', 'clipPath', 'maskImage' ];

/** will-change values that make a stacking context. */
const WILL = /^(opacity|transform|translate|rotate|scale|filter|backdrop-filter|perspective|clip-path|mask|mask-image|isolation|mix-blend-mode)$/;

/** will-change values whose stacking behaviour is not settled across engines. */
const WILL_UNSURE = /^(position|z-index|contain|content-visibility)$/;

/** Kebab case, for the reasons shown. */
const kebab = ( name ) => name.replace( /[A-Z]/g, ( letter ) => '-' + letter.toLowerCase() );

/**
 * Whether an element is in the top layer.
 *
 * @param {Element} node Element.
 * @return {boolean} Whether it is.
 */
function topLayer( node ) {
	for ( const selector of [ ':modal', ':popover-open', ':fullscreen' ] ) {
		try {
			if ( node.matches( selector ) ) {
				return true;
			}
		} catch {
			// Not supported here; nothing of that kind can be open either.
		}
	}

	return false;
}

/**
 * Creates the stacking reader for one measurement.
 *
 * @param {Object} scan Fresh services: styles and ancestors.
 * @return {Object} { facts, order }.
 */
export function createStacking( scan ) {
	const { styles, ancestors } = scan;
	const memo = new Map();

	/**
	 * What one box contributes to paint order.
	 *
	 * @param {Element} node Element.
	 * @return {Object} { element, reasons, context, positioned, level, unsure }.
	 */
	function facts( node ) {
		if ( memo.has( node ) ) {
			return memo.get( node );
		}

		const style = styles.of( node );
		const position = style.position;
		const parent = ancestors.chain( node )[ 0 ];
		const parentDisplay = parent ? styles.of( parent ).display : '';
		const item = /flex|grid/.test( parentDisplay );
		const z = 'auto' === style.zIndex ? null : parseInt( style.zIndex, 10 );
		const positioned = 'static' !== position;
		const reasons = [];
		let unsure = topLayer( node ) ? 'top-layer' : null;

		if ( node === document.documentElement ) {
			reasons.push( 'root' );
		}

		if ( null !== z && ( positioned || item ) ) {
			reasons.push( ( positioned ? 'position: ' + position : 'flex/grid item' ) + ' + z-index: ' + z );
		} else if ( 'fixed' === position || 'sticky' === position ) {
			reasons.push( 'position: ' + position );
		}

		if ( parseFloat( style.opacity ) < 1 ) {
			reasons.push( 'opacity: ' + style.opacity );
		}

		for ( const name of PAINTS ) {
			const value = style[ name ] || ( 'maskImage' === name ? style.webkitMaskImage : '' );

			if ( value && 'none' !== value ) {
				reasons.push( kebab( name ) );
			}
		}

		if ( 'isolate' === style.isolation ) {
			reasons.push( 'isolation: isolate' );
		}

		if ( style.mixBlendMode && 'normal' !== style.mixBlendMode ) {
			reasons.push( 'mix-blend-mode: ' + style.mixBlendMode );
		}

		if ( /layout|paint|strict|content/.test( style.contain || '' ) ) {
			reasons.push( 'contain: ' + style.contain );
		}

		if ( /auto|hidden/.test( style.contentVisibility || '' ) ) {
			reasons.push( 'content-visibility: ' + style.contentVisibility );
		}

		for ( const value of ( style.willChange || 'auto' ).split( /,\s*/ ) ) {
			if ( WILL.test( value ) ) {
				reasons.push( 'will-change: ' + value );
			} else if ( WILL_UNSURE.test( value ) ) {
				unsure = 'will-change';
			}
		}

		// Engines have disagreed about these, or they sort in 3D: no answer.
		if ( /size/.test( style.containerType || '' ) ) {
			unsure = 'container-type';
		}

		if ( 'preserve-3d' === style.transformStyle ) {
			unsure = '3d';
		}

		// A flex or grid parent that generates no box of its own.
		if ( 'contents' === parentDisplay && null !== z ) {
			unsure = 'contents';
		}

		const context = reasons.length > 0;
		const result = { element: node, reasons, context, positioned, level: null !== z && ( positioned || item ) ? z : context || positioned ? 0 : null, unsure };

		memo.set( node, result );

		return result;
	}

	/**
	 * The boxes on the way from an element to the root that take part in
	 * paint order, innermost first.
	 *
	 * @param {Element} node Element.
	 * @return {Object} { steps } or { unsure }.
	 */
	function path( node ) {
		const steps = [];

		for ( const box of [ node, ...ancestors.chain( node ) ] ) {
			const step = facts( box );

			if ( step.unsure ) {
				return { unsure: step.unsure };
			}

			if ( step.context || step.positioned || box === node ) {
				steps.push( step );
			}
		}

		return { steps };
	}

	/**
	 * Which of two boxes paints on top, and why.
	 *
	 * @param {Element} a One element.
	 * @param {Element} b Another, neither inside the other.
	 * @return {Object} { top, shared, sides, by } or { omitted }.
	 */
	function order( a, b ) {
		if ( ancestors.contains( a, b ) || ancestors.contains( b, a ) ) {
			return { omitted: 'nested' };
		}

		const pa = path( a );
		const pb = path( b );

		if ( pa.unsure || pb.unsure ) {
			return { omitted: pa.unsure || pb.unsure };
		}

		// The deepest stacking context that holds both.
		const shared = pa.steps.find( ( step ) => step.context && step.element !== a && ancestors.contains( step.element, b ) );

		/**
		 * One side: what represents it inside the shared context, and the
		 * stacking contexts between that and the element.
		 *
		 * @param {Element} node  The element.
		 * @param {Array}   steps Its path.
		 * @return {Object} { element, rep, inner }.
		 */
		const side = ( node, steps ) => {
			// Facts are remembered per element, so the shared context is the
			// same object on both paths.
			const below = steps.slice( 0, steps.indexOf( shared ) );
			const contexts = below.filter( ( step ) => step.context );
			const rep = contexts.length ? contexts[ contexts.length - 1 ] : below.find( ( step ) => step.positioned ) || below[ 0 ];

			return { element: node, rep, inner: contexts.slice( 0, -1 ).reverse() };
		};

		const sa = side( a, pa.steps );
		const sb = side( b, pb.steps );
		const rank = ( step ) => ( null === step.level ? -0.5 : step.level );

		if ( sa.rep.element === sb.rep.element || ( null === sa.rep.level && null === sb.rep.level ) ) {
			return { omitted: 'in-flow' };
		}

		let by = 'level';
		let aOnTop = rank( sa.rep ) > rank( sb.rep );

		if ( rank( sa.rep ) === rank( sb.rep ) ) {
			if ( sa.rep.element.getRootNode() !== sb.rep.element.getRootNode() ) {
				return { omitted: 'trees' };
			}

			by = 'order';
			aOnTop = !! ( sb.rep.element.compareDocumentPosition( sa.rep.element ) & Node.DOCUMENT_POSITION_FOLLOWING );
		}

		return { top: aOnTop ? a : b, shared, sides: aOnTop ? [ sa, sb ] : [ sb, sa ], by };
	}

	return { facts, order };
}

/**
 * Why `hit` paints over `element` at the sampled points, when the model can
 * say and agrees with the hit test.
 *
 * @param {Object}  scan    Fresh services.
 * @param {Element} element The inspected element.
 * @param {Element} hit     What the hit test found on top of it.
 * @return {Object|null} The explanation: the winning side first.
 */
export function explainStacking( scan, element, hit ) {
	const result = createStacking( scan ).order( element, hit );

	return result.top === hit ? result : null;
}
