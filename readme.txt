=== KineticHub Frontend Doctor – Layout Debugger ===
Contributors: kinetichub
Tags: debug, css, layout, troubleshooting, inspector
Requires at least: 6.2
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.1.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Find what's breaking your WordPress layout: the element behind sideways scrolling, broken sticky headers, unclickable buttons and hidden jump links.

== Description ==

Your page scrolls sideways on a phone. The sticky header stopped sticking after an update. A button can't be clicked, and `z-index: 9999` changed nothing. Frontend Doctor scans the page you are looking at, as your browser laid it out, and shows you the element involved, the CSS behind it and where that CSS came from.

**Find what's breaking your WordPress layout.** Detect layout problems. Inspect affected elements. Trace CSS sources. Understand component interactions. Check your fixes.

= What it finds =

Choose **Scan This Page** in the admin bar. Five checks run in your browser:

* **The page scrolls sideways** (Viewport Doctor): the element that makes the page wider than the screen, and by how much. It also notices a page that won't scroll at all.
* **A sticky header or sidebar won't stick** (Sticky Doctor): the wrapper that stops it, such as an `overflow: hidden` ancestor or a box with no room to move.
* **A button or link can't be clicked** (Click Doctor): the invisible layer that takes the click.
* **Floating widgets cover each other** (Floating UI Inspector): chat bubbles, back-to-top buttons, cookie bars and cart buttons in the same corner.
* **Jump links land under the header** (Anchor Doctor): how much of the destination is hidden, and the offset that would clear it.

Each finding says how sure it is: **Confirmed** (measured directly), **Likely** (measured, with one step inferred) or **Context** (measured, but it may be intentional). Show Elements outlines the elements on the page.

= Then it explains =

* **Inspect element.** Pick any element and see what is happening to it: covered, cut off, off screen, not displayed, or fine. Whatever takes its clicks or cuts it off is outlined on the page.
* **Why it is on top.** When raising `z-index` does nothing, it shows the boxes that decide which layer wins: usually a parent that makes its own stacking context.
* **Where is this CSS set?** The declaration behind a value it measured, what it wins over and why (`!important`, specificity, order), and where the stylesheet was found: a plugin, the theme or child theme, WordPress core and block styles, Global Styles, Additional CSS, builder output or an optimized file. Where the CSS was found is not proof that a plugin or theme is at fault.
* **How do components interact here?** The declarations each plugin, theme and WordPress style contributes to a measured problem. When one component's CSS keeps another's sticky or fixed element from working, it says "possible conflict", always at Context: it shows how the CSS meets, not which plugin should change.

= Check your fix =

* **Compare › Screen widths.** Scan at one window width, make the window narrower or wider, and see which findings appear, disappear or change. A narrower window is a narrower CSS width, not a phone: touch and the browser stay the same.
* **Compare › Verify a fix.** Save a scan as Before, make your change by hand (in settings, Additional CSS or your theme), then Rescan. Each finding is listed as still detected, changed, no longer detected or newly detected. It shows what changed in the measurements on this page, at this width. It does not show that your change caused it, or that the rest of the site is fine.

= Share it =

**Copy Report** puts the whole scan, or one element, on your clipboard as Markdown: ready for a support ticket, a message to your developer, or an AI assistant. Nothing is sent anywhere; you decide where to paste it. Reports describe how your site is built (the page address, selectors and class names), so read a report before you share it.

= Practical workflows =

* **The page scrolls sideways on phones.** Scan at the width where it happens, choose Show Elements on the sideways-scrolling finding, and read Technical details for the element's width and something to try. No need to delete sections one by one.
* **Your custom CSS is ignored.** Inspect the element, then Where is this CSS set? It names the rule that wins over yours, and why.
* **A plugin's widget broke after another plugin was installed.** Inspect it, then How do components interact here? It lists which component's CSS does what, without deactivating anything.
* **Support asks for details.** Scan the broken page and paste the Copy Report output into the ticket, instead of a screenshot.
* **Before you tell the client it's fixed.** Save a Before, make the change, Rescan: check that the measurement moved.

= Safe on a live site =

* **Read-only.** It never changes your content, settings or CSS, and never applies a fix. It draws its highlights and panel in its own layer above the page.
* **Administrators only.** It runs for users who can `manage_options`.
* **Nothing for visitors.** A logged-out visitor loads no script, no style and no markup from it. An administrator browsing the frontend loads a launcher of about 0.7 KB (gzip); the diagnostic engine is fetched only when they scan.
* **Nothing sent.** No analytics, no account, no external service, no AI service. Its only requests are for its own script files, from your own site.
* **No database storage.** No options, transients, user meta or tables.

= What it does not do =

* It does not fix anything. You make the change; it shows you what changed.
* It checks the page you are on, as your browser shows it to you as an administrator, at that moment and width. Visitors can see a different page (caching, the admin bar, logged-in content).
* It measures CSS layout. It does not judge JavaScript behaviour, and it cannot read stylesheets from another site that refuses access; it says so when that happens.
* It is not a device simulator, an accessibility audit or a performance audit.
* "No issues detected" means none of its checks fired, not that the page is fine.

Tested with Elementor, Astra, WooCommerce and block themes such as Twenty Twenty-Five.

= Links =

* [Product page and live demo](https://getkinetichub.com/plugins/kinetichub-frontend-doctor/)
* [Documentation](https://getkinetichub.com/docs/kinetichub-frontend-doctor/)
* [Support forum](https://wordpress.org/support/plugin/kinetichub-frontend-doctor/)
* [Source code on GitHub](https://github.com/GetKineticHub/kinetichub-frontend-doctor)

== Rebuilding the compiled JavaScript ==

The seven files in `assets/js` are compiled. Everything they are compiled from ships beside them, in `assets/src`, along with `scripts/build.js`, which compiles them.

With Node.js 18 or newer, in the plugin directory:

1. `npm install` - installs one dependency, the esbuild bundler.
2. `npm run build`

That rewrites the seven files in `assets/js` from `assets/src`. The build is deterministic: on an unmodified copy of the plugin it reproduces the shipped files byte for byte. The same source is in the public GitHub repository.

== Installation ==

1. In your dashboard, go to **Plugins › Add New**, search for "Frontend Doctor", then install and activate it. Or upload the plugin folder to `/wp-content/plugins/` and activate it.
2. Open any page of your site while signed in as an administrator.
3. Choose **Scan This Page** in the admin bar. On a phone, use the Frontend Doctor icon in the admin bar.
4. **Tools › Frontend Doctor** explains the checks and links to the documentation.

There is nothing to configure.

== Frequently Asked Questions ==

= It found nothing. Is my page fine? =

Not necessarily. "No issues detected" means none of its checks fired on this page, at this width, in this state. Open the menu or popup that misbehaves and Rescan, try another window width, or Inspect the element you are worried about.

= Does it fix anything? =

No. It is read-only. It shows the element, the CSS and where the CSS came from, suggests something to try where it measured one, and lets you check the result with Verify a fix. You make the change.

= Can it tell me which plugin causes the problem? =

It shows where the CSS involved was found: a plugin, the theme, WordPress core, Global Styles or Additional CSS. That is evidence, not proof of fault. When you need to switch plugins off to be sure, use the Health Check & Troubleshooting plugin's troubleshooting mode.

= Does it work with Elementor, Astra, WooCommerce and block themes? =

Yes, it was tested with all four. It reads the page your browser renders, so it works with most themes and builders, but it cannot see inside closed web components or iframes from another site.

= How do I check my mobile layout? =

Open the page on your phone and scan it there, or make your desktop window narrower and use Compare › Screen widths. A narrower window is a narrower CSS width, not a phone.

= Can I send the results to my developer, support or an AI assistant? =

Yes. Copy Report puts a Markdown report on your clipboard. It holds measurements, CSS values and selectors, not page text, form input or cookies, and sensitive parts of addresses are removed. It is not anonymised, so read it before you share it.

= Does anything leave my site? =

No. It makes no request to any other site. Its only requests are for its own script files, from your own site. A copied report goes wherever you paste it.

= Does it store anything? =

Nothing in your database: no options, transients, user meta or tables. Verify a fix can keep a Before in your browser tab's session storage, only if you tick "Keep Before if this page reloads". It holds findings and measurements, with element names only as hashes and no page text or address. It belongs to your sign-in session, expires after 60 minutes, and Clear Before removes it. Scripts on your own site can read that storage.

= Will visitors notice anything? =

No. Visitors who are not signed in load nothing from it.

= Can editors use it? =

No. It requires the `manage_options` capability, which in practice means administrators.

= Why does it say "Likely" or "Context"? =

Confirmed means measured directly in the browser. Likely means measured, with one step inferred, for example the cause of a scroll lock. Context means measured, but possibly intentional, such as a cookie banner that covers a link on purpose or a possible conflict between components.

== Screenshots ==

1. The page scrolls sideways: the banner that widens it, outlined, with how far it runs past the edge.
2. A button nobody can click: the invisible layer that takes the clicks, outlined on the page.
3. Why it is on top: the menu's z-index only counts inside its header's stacking context.
4. Where is this CSS set? The rule that wins, what it wins over and why, and where the stylesheet was found.
5. How do components interact here? Two plugins meet: a possible conflict, at Context.
6. Compare › Screen widths: what appears only at the narrower window width.
7. Verify a fix: what changed in the measurements after your change.
8. On a phone: the scan with Copy Report for your support ticket, and Inspect element on a button.

== Changelog ==

= 1.1.0 =
* New: Inspect element. Pick any element to see what covers, cuts off or hides it.
* New: Why it is on top. The boxes that decide stacking, when z-index seems ignored.
* New: Where is this CSS set? The winning declaration, what it wins over and why, and the plugin, theme or WordPress styles it was found in (not proof of fault).
* New: How do components interact here? The declarations of each plugin and theme involved in a measured problem; possible conflicts are shown at Context.
* New: Compare › Screen widths. Scan at two window widths and see what changes.
* New: Compare › Verify a fix. Save a Before, make your change, Rescan and see what changed in the measurements. The Before can be kept in this browser tab for 60 minutes, if you choose.
* New: Copy Report and Copy Element Report as Markdown, for support, your developer or an AI assistant.
* New: a page that won't scroll (scroll lock) is reported.
* Improved: the panel works on phones, with a Frontend Doctor icon in the admin bar.
* Improved: plain names for every problem, and something to try where the measurement supports one.

= 1.0.0 =
* Initial release.
