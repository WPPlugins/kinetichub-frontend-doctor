<?php
/**
 * The Frontend Doctor dashboard.
 *
 * Rendered by KHFD_Admin::render(), which has already checked the capability
 * and prepared everything below.
 *
 * This screen is orientation, not diagnosis. It says what the five checks look
 * for, how to run one, and what a scan does and does not touch - and it says
 * nothing that would have to be a number, because the plugin stores no
 * options, keeps no history and has no statistics to report.
 *
 * It takes the whole width of the admin's content column rather than a
 * measure-limited column with a field of grey beside it, and paints that
 * column in the product's navy. That is a departure from the wp-admin card
 * conventions this file used to follow, and it is deliberate: the approved
 * design is a dark instrument panel, and half a screen of empty grey was the
 * thing that made the old one look unfinished.
 *
 * @package KineticHub_Frontend_Doctor
 *
 * A template body is global scope, so any variable this file introduces itself
 * carries the plugin prefix - $khfd_module and friends below. The rest are the
 * caller's locals, passed in by the require, and are named as it named them.
 *
 * @var array<int, array<string, mixed>>  $modules     The five checks.
 * @var array<int, array<string, string>> $traits      What is true of every scan.
 * @var array<int, array<string, string>> $steps       Detect, explain, highlight.
 * @var array<int, array<string, mixed>>  $resources   Documentation and the product page.
 * @var array<string, string>             $link_atts   Attributes an external link carries.
 * @var string                            $mark_url    The product mark, at 1x.
 * @var string                            $mark_srcset The same mark, offered at both densities.
 * @var string                            $home_url    Homepage URL carrying the scan fragment.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require KHFD_PATH . 'includes/views/icons.php';
?>
<div class="wrap khfd-wrap">

	<section class="khfd-hero">

		<div class="khfd-hero__copy">

			<div class="khfd-lockup">
				<img class="khfd-lockup__mark" src="<?php echo esc_url( $mark_url ); ?>" srcset="<?php echo esc_attr( $mark_srcset ); ?>" alt="" width="64" height="54" />
				<h1 class="khfd-hero__title">
					<span class="khfd-hero__title-line">KineticHub</span>
					<span class="khfd-hero__title-line khfd-hero__title-line--signal">Frontend Doctor</span>
				</h1>
			</div>

			<p class="khfd-hero__lede">
				<?php esc_html_e( 'A page that scrolls sideways on mobile, a sticky header that will not stick, a button nobody can click: find the exact element behind it, on the page itself.', 'kinetichub-frontend-doctor' ); ?>
			</p>

			<p class="khfd-hero__actions">
				<a class="khfd-cta" href="<?php echo esc_url( $home_url ); ?>">
					<svg class="khfd-cta__glyph" aria-hidden="true" focusable="false"><use href="#khfd-i-scan" /></svg>
					<span class="khfd-cta__label"><?php esc_html_e( 'Scan Homepage', 'kinetichub-frontend-doctor' ); ?></span>
					<svg class="khfd-cta__arrow" aria-hidden="true" focusable="false"><use href="#khfd-i-arrow" /></svg>
				</a>
			</p>

			<?php
			/*
			 * The first run, in three steps. The plugin stores nothing, so it
			 * cannot know whether this is anybody's first visit: the steps are
			 * simply always here, under the one button that starts a scan.
			 */
			?>
			<p class="khfd-hero__hint" id="khfd-start-title"><?php esc_html_e( 'To check any other page:', 'kinetichub-frontend-doctor' ); ?></p>
			<ol class="khfd-start" aria-labelledby="khfd-start-title">
				<li><?php esc_html_e( 'Open the page on your site while signed in.', 'kinetichub-frontend-doctor' ); ?></li>
				<li><?php esc_html_e( 'Choose Scan This Page in the admin bar. On a phone it is the Frontend Doctor icon.', 'kinetichub-frontend-doctor' ); ?></li>
				<li><?php esc_html_e( 'Use Show Elements to see a problem on the page, and Copy Report to share the whole scan.', 'kinetichub-frontend-doctor' ); ?></li>
			</ol>

		</div>

		<?php
		/*
		 * The illustration is drawn rather than photographed, so that it scales
		 * with the screen, costs no request, and carries text a translator can
		 * reach. What it shows is the one relationship every check in this
		 * plugin is about: an element, and the other element sitting on top of
		 * it. The two callouts are an example of a finding, not a finding -
		 * which is what the title says, because with role="img" that title is
		 * the whole of what a screen reader is given.
		 */
		?>
		<div class="khfd-hero__figure">
			<svg class="khfd-scene" viewBox="0 0 620 360" role="img" preserveAspectRatio="xMidYMid meet">
				<title><?php esc_html_e( 'An illustration of a page being inspected: one element outlined as a possible problem, and another outlined as the floating element sitting on top of it.', 'kinetichub-frontend-doctor' ); ?></title>

				<g class="khfd-scene__radar">
					<circle cx="6" cy="190" r="26" />
					<circle cx="6" cy="190" r="48" />
					<circle cx="6" cy="190" r="72" />
					<circle cx="6" cy="190" r="98" />
					<circle cx="6" cy="190" r="126" />
					<circle cx="6" cy="190" r="156" />
				</g>

				<rect class="khfd-scene__chrome" x="58" y="12" width="330" height="336" rx="11" />
				<path class="khfd-scene__rule" d="M58 50h330" />

				<circle class="khfd-scene__light khfd-scene__light--a" cx="84" cy="31" r="5.5" />
				<circle class="khfd-scene__light khfd-scene__light--b" cx="102" cy="31" r="5.5" />
				<circle class="khfd-scene__light khfd-scene__light--c" cx="120" cy="31" r="5.5" />

				<rect class="khfd-scene__bar" x="76" y="60" width="294" height="30" rx="7" />
				<text class="khfd-scene__url" x="92" y="80"><?php esc_html_e( 'Your Website', 'kinetichub-frontend-doctor' ); ?></text>

				<g class="khfd-scene__skeleton">
					<rect x="90" y="108" width="170" height="11" rx="5.5" />
					<rect x="90" y="128" width="118" height="11" rx="5.5" />
					<rect x="282" y="176" width="96" height="10" rx="5" />
					<rect x="282" y="194" width="74" height="10" rx="5" />
					<rect x="282" y="212" width="86" height="10" rx="5" />
					<rect x="90" y="296" width="176" height="11" rx="5.5" />
					<rect x="90" y="318" width="132" height="11" rx="5.5" />
				</g>

				<g class="khfd-scene__plate">
					<rect x="90" y="176" width="176" height="96" rx="7" />
					<path d="M112 250l30-32 22 22 16-16 28 26z" />
					<circle cx="196" cy="202" r="10" />
				</g>

				<g class="khfd-scene__plate">
					<rect x="290" y="258" width="96" height="62" rx="6" />
					<path d="M300 310l18-20 13 13 10-10 16 17z" />
				</g>

				<rect class="khfd-scene__target" x="90" y="176" width="176" height="96" rx="7" />

				<rect class="khfd-scene__blocker-fill" x="70" y="96" width="216" height="58" rx="7" />
				<rect class="khfd-scene__blocker" x="70" y="96" width="216" height="58" rx="7" />

				<circle class="khfd-scene__halo khfd-scene__halo--warn" cx="272" cy="125" r="14" />
				<circle class="khfd-scene__pin" cx="272" cy="125" r="7" />
				<circle class="khfd-scene__core" cx="272" cy="125" r="2.6" />
				<path class="khfd-scene__leader khfd-scene__leader--warn" d="M279 125h27l14-9" />

				<rect class="khfd-scene__card khfd-scene__card--warn" x="320" y="74" width="222" height="92" rx="10" />
				<text class="khfd-scene__card-title khfd-scene__card-title--warn" x="340" y="104"><?php esc_html_e( 'Potential issue', 'kinetichub-frontend-doctor' ); ?></text>
				<text class="khfd-scene__card-line" x="340" y="126"><?php esc_html_e( 'Sticky element may', 'kinetichub-frontend-doctor' ); ?></text>
				<text class="khfd-scene__card-line" x="340" y="146"><?php esc_html_e( 'be overlapping content.', 'kinetichub-frontend-doctor' ); ?></text>

				<rect class="khfd-scene__target" x="282" y="250" width="112" height="92" rx="7" />

				<circle class="khfd-scene__halo" cx="338" cy="292" r="26" />
				<circle class="khfd-scene__ring" cx="338" cy="292" r="16" />
				<circle class="khfd-scene__core" cx="338" cy="292" r="4.5" />
				<path class="khfd-scene__leader" d="M354 292h34l14 10" />

				<rect class="khfd-scene__card khfd-scene__card--signal" x="404" y="258" width="210" height="92" rx="10" />
				<text class="khfd-scene__card-title khfd-scene__card-title--signal" x="424" y="288"><?php esc_html_e( 'Element detected', 'kinetichub-frontend-doctor' ); ?></text>
				<text class="khfd-scene__card-line" x="424" y="310"><?php esc_html_e( 'Floating UI element', 'kinetichub-frontend-doctor' ); ?></text>
				<text class="khfd-scene__card-line" x="424" y="330"><?php esc_html_e( 'on top of content.', 'kinetichub-frontend-doctor' ); ?></text>
			</svg>
		</div>

	</section>

	<?php
	/*
	 * Where WordPress puts admin notices. Without this marker it puts them
	 * after the first heading it finds inside .wrap - which is the h1 in the
	 * middle of the hero, and a plugin's update notice landing inside the
	 * product lockup is not a hypothetical.
	 */
	?>
	<hr class="wp-header-end" />

	<ul class="khfd-traits">
		<?php foreach ( $traits as $khfd_trait ) : ?>
			<li class="khfd-trait">
				<svg class="khfd-trait__glyph" aria-hidden="true" focusable="false"><use href="#khfd-i-<?php echo esc_attr( $khfd_trait['icon'] ); ?>" /></svg>
				<span class="khfd-trait__name"><?php echo esc_html( $khfd_trait['name'] ); ?></span>
				<span class="khfd-trait__what"><?php echo esc_html( $khfd_trait['what'] ); ?></span>
			</li>
		<?php endforeach; ?>
	</ul>

	<div class="khfd-section-head">
		<p class="khfd-eyebrow"><?php esc_html_e( 'Checks', 'kinetichub-frontend-doctor' ); ?></p>
		<h2 class="khfd-section-title"><?php esc_html_e( 'Frontend Checks', 'kinetichub-frontend-doctor' ); ?></h2>
		<p class="khfd-section-lede"><?php esc_html_e( 'Start from what you see. Each check names the element involved and says what is acting on it.', 'kinetichub-frontend-doctor' ); ?></p>
	</div>

	<?php
	/*
	 * Five cards and a sixth cell. The sixth is the product's own line rather
	 * than a sixth check or a gap: five items in a three-column grid leave a
	 * hole that reads as a card which failed to load, and there is no sixth
	 * check to put there.
	 *
	 * No card carries an arrow. The approved design has one, and an arrow is a
	 * promise that there is somewhere to go - there is not: every check runs
	 * on the frontend, from the panel, and a control here that scrolled the
	 * page or did nothing would be worse than the space it saved.
	 */
	?>
	<ul class="khfd-modules">
		<?php foreach ( $modules as $khfd_module ) : ?>
			<li class="khfd-module" data-available="<?php echo esc_attr( $khfd_module['available'] ? '1' : '0' ); ?>">
				<span class="khfd-module__tile">
					<svg class="khfd-module__glyph" aria-hidden="true" focusable="false"><use href="#khfd-i-<?php echo esc_attr( $khfd_module['motif'] ); ?>" /></svg>
				</span>
				<span class="khfd-module__doctor"><?php echo esc_html( $khfd_module['name'] ); ?></span>
				<span class="khfd-module__name"><?php echo esc_html( $khfd_module['symptom'] ); ?></span>
				<span class="khfd-module__what"><?php echo esc_html( $khfd_module['what'] ); ?></span>
				<?php if ( ! $khfd_module['available'] ) : ?>
					<span class="khfd-module__status"><?php echo esc_html( $khfd_module['status'] ); ?></span>
				<?php endif; ?>
			</li>
		<?php endforeach; ?>

		<li class="khfd-brand">
			<svg class="khfd-brand__wave" aria-hidden="true" focusable="false" viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
				<path d="M-40 96C40 96 88 18 175 14C230 11 270 40 320 46" />
				<path d="M-40 104C40 104 88 26 175 22C230 19 270 48 320 54" />
				<path d="M-40 112C40 112 88 34 175 30C230 27 270 56 320 62" />
				<path d="M-40 120C40 120 88 42 175 38C230 35 270 64 320 70" />
				<path d="M-40 128C40 128 88 50 175 46C230 43 270 72 320 78" />
				<path d="M-40 136C40 136 88 58 175 54C230 51 270 80 320 86" />
				<path d="M-40 144C40 144 88 66 175 62C230 59 270 88 320 94" />
				<path d="M-40 152C40 152 88 74 175 70C230 67 270 96 320 102" />
				<path d="M-40 160C40 160 88 82 175 78C230 75 270 104 320 110" />
				<path d="M-40 168C40 168 88 90 175 86C230 83 270 112 320 118" />
			</svg>
			<span class="khfd-brand__eyebrow">KineticHub</span>
			<span class="khfd-brand__line"><?php esc_html_e( 'A smoother web for everyone.', 'kinetichub-frontend-doctor' ); ?></span>
			<span class="khfd-brand__rule" aria-hidden="true"></span>
		</li>
	</ul>

	<section class="khfd-process">

		<div class="khfd-process__head">
			<p class="khfd-eyebrow"><?php esc_html_e( 'How it works', 'kinetichub-frontend-doctor' ); ?></p>
			<h2 class="khfd-section-title khfd-process__title">
				<?php esc_html_e( 'Detect', 'kinetichub-frontend-doctor' ); ?>
				<span class="khfd-process__arrow" aria-hidden="true">&#8594;</span>
				<?php esc_html_e( 'Explain', 'kinetichub-frontend-doctor' ); ?>
				<span class="khfd-process__arrow" aria-hidden="true">&#8594;</span>
				<?php esc_html_e( 'Highlight', 'kinetichub-frontend-doctor' ); ?>
			</h2>
			<p class="khfd-section-lede"><?php esc_html_e( 'One scan, in your own browser, and the three things it gives you.', 'kinetichub-frontend-doctor' ); ?></p>
		</div>

		<ol class="khfd-steps">
			<?php $khfd_step_number = 0; ?>
			<?php foreach ( $steps as $khfd_step ) : ?>
				<?php $khfd_step_number++; ?>
				<li class="khfd-step">
					<span class="khfd-step__number"><?php echo esc_html( number_format_i18n( $khfd_step_number ) ); ?></span>
					<svg class="khfd-step__glyph" aria-hidden="true" focusable="false"><use href="#khfd-i-<?php echo esc_attr( $khfd_step['icon'] ); ?>" /></svg>
					<span class="khfd-step__name"><?php echo esc_html( $khfd_step['name'] ); ?></span>
					<span class="khfd-step__what"><?php echo esc_html( $khfd_step['what'] ); ?></span>
				</li>
			<?php endforeach; ?>
		</ol>

	</section>

	<?php
	/*
	 * Resources. Both pages are published, so both cards are links. A card
	 * whose destination does not exist says so instead, in the place the link
	 * would occupy, and KHFD_Links is the single switch that decides which a
	 * card is.
	 */
	?>
	<section class="khfd-resources">
		<p class="khfd-eyebrow"><?php esc_html_e( 'Resources', 'kinetichub-frontend-doctor' ); ?></p>

		<ul class="khfd-links">
			<?php foreach ( $resources as $khfd_resource ) : ?>
				<li class="khfd-links__item">
					<?php if ( $khfd_resource['published'] ) : ?>
						<a class="khfd-link" href="<?php echo esc_url( $khfd_resource['url'] ); ?>" target="<?php echo esc_attr( $link_atts['target'] ); ?>" rel="<?php echo esc_attr( $link_atts['rel'] ); ?>">
							<svg class="khfd-link__glyph" aria-hidden="true" focusable="false"><use href="#khfd-i-<?php echo esc_attr( $khfd_resource['icon'] ); ?>" /></svg>
							<span class="khfd-link__name">
								<?php echo esc_html( $khfd_resource['name'] ); ?>
								<svg class="khfd-link__external" aria-hidden="true" focusable="false"><use href="#khfd-i-external" /></svg>
								<span class="screen-reader-text"><?php esc_html_e( '(opens in a new tab)', 'kinetichub-frontend-doctor' ); ?></span>
							</span>
							<span class="khfd-link__what"><?php echo esc_html( $khfd_resource['what'] ); ?></span>
						</a>
					<?php else : ?>
						<div class="khfd-link khfd-link--pending">
							<svg class="khfd-link__glyph" aria-hidden="true" focusable="false"><use href="#khfd-i-<?php echo esc_attr( $khfd_resource['icon'] ); ?>" /></svg>
							<span class="khfd-link__name"><?php echo esc_html( $khfd_resource['name'] ); ?></span>
							<span class="khfd-link__what"><?php echo esc_html( $khfd_resource['what'] ); ?></span>
							<span class="khfd-link__state"><?php esc_html_e( 'Not published yet', 'kinetichub-frontend-doctor' ); ?></span>
						</div>
					<?php endif; ?>
				</li>
			<?php endforeach; ?>
		</ul>
	</section>

	<div class="khfd-notes">
		<p class="khfd-note">
			<?php esc_html_e( 'A scan runs entirely in your browser, on demand. Nothing is uploaded, stored or sent anywhere, and the page is only measured - never changed.', 'kinetichub-frontend-doctor' ); ?>
		</p>

		<p class="khfd-note">
			<?php esc_html_e( 'A scan looks at the page as it is rendered for you, signed in as an administrator. Some things - an admin bar, a caching layer, or content that only appears for logged-in users - can make that differ from what a visitor sees.', 'kinetichub-frontend-doctor' ); ?>
		</p>
	</div>

</div>
