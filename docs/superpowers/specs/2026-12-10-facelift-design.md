# WeChange website facelift: design

Date: 2026-12-10
Storyboard (approved direction): https://claude.ai/artifact/3y4t9q39w8xeyzgAdioe79

## Intent

wechange.company (WordPress + Elementor) looks dated. The goal is a modern redesign
inspired by cohere.com, keeping the brand colors and every word of the current text.
This round is a **preview only**: a static copy hosted on GitHub Pages at
`https://braunsh.github.io/wechange.company`, used to review the new look. The live
WordPress site is untouched.

## Goals

- Rebuild the homepage and the blog index with the design shown in the storyboard.
- Keep all existing copy exactly as it is on the live site today (headings, paragraphs,
  testimonials, names, roles, button labels, form labels).
- Keep the brand colors: green `#7FC241`, orange `#E75F25`, black text, grays
  `#F9F9F9` / `#E9E9E9`.
- Look right on phone, tablet and laptop.

## Non-goals (this round)

- Rewriting copy.
- Migrating blog posts off WordPress (cards link to the live posts).
- A real form backend, analytics, Hebrew/RTL, CMS.
- New photography or illustrations (the service cards use abstract brand shapes).

## Anti-goals

- Any text drift from the live site (paraphrasing, "improved" wording, invented stats or
  testimonials).
- Colors outside the brand palette (other than near-black/white neutrals and the
  dark green-black `#0f1a0b` for the closing band and footer).
- A build toolchain the owner can't maintain by editing HTML.

## Constraints

- GitHub Pages project site: everything served under `/wechange.company/`, so **all links
  and asset paths must be relative**.
- New public repo `braunsh/wechange.company`. **Nothing is committed or pushed until the
  owner approves the local build.**
- Static only: no server, no forms backend.

## Approaches considered

1. **Plain static HTML/CSS/vanilla JS, no build step** (chosen, my call). Two HTML pages,
   one stylesheet, one small script. Easiest to host on Pages and for the owner to edit.
2. Jekyll (native to Pages): templating for header/footer, but adds Ruby/Liquid for a
   two-page site.
3. Astro/Vite: nicest DX, but needs a build + Actions deploy; overkill for a preview.

For the storyboard itself, we chose an annotated storyboard page over a clickable draft;
for Our services, the owner chose **Story cards** over Story rows.

## Design (as approved in the storyboard)

**Look.** Headings in Manrope 800, tight tracking (-0.03em), line-height ~1.05. Body in
Montserrat 400, 15–16px. Mostly white pages; green for buttons/highlights/active states
(green buttons use black text for contrast); orange only for small accents (category
tags, quote marks, link underlines). Rounded image panels (~18–20px radius), pill-shaped
nav and buttons, light gray `#F9F9F9` card surfaces with `#E9E9E9` borders. Fonts load
from Google Fonts.

**Homepage sections, in order** (anchors kept: `#services`, `#team`, `#testimonials`,
`#contact`):

1. **Header**: sticky, slight blur on scroll. The current logo image unchanged (circle
   mark with "WECHANGE."), left, menu in a single pill (Home,
   Services, Team, Testimonials, Blog), "Contact" as a green button on the right.
   Hamburger menu on phones. Phone number moves out of the header.
2. **Hero: Option A, Stacked** (owner's choice, replacing the first side-by-side
   draft, which looked uneven): kicker (the existing subheading, small, green),
   headline (max ~19ch), paragraph (max ~64ch) and buttons ("Let's Talk", "about us")
   all on one left edge; then a full-width rounded hero image (2.4:1 desktop, 4:3 phone).
3. **Client logos**: moved up from the bottom to right under the hero. Grayscale,
   full color on hover, slow infinite marquee; static when prefers-reduced-motion.
4. **What we do**: "What we do" kicker, "We Work Where Change Happens" left, two intro
   paragraphs right; the three steps (Understand / Work Together / Make It Last) on a
   horizontal timeline (vertical on phone); "Let's Talk" button.
5. **Our services: Story cards**: 3×2 grid (2 columns tablet, 1 phone) of rounded
   cards: image (4:3) on top — **abstract brand-color shapes** (green and orange circles
   on soft gradients, as in the storyboard), a different arrangement per card, drawn
   in CSS/SVG (owner's choice) — title, optional subtitle (Product Management only), body,
   "Let's Talk" link. Cards lift slightly on hover. Followed by the "We bring more than
   three decades…" paragraph as a dark rounded statement block.
6. **Team**: "The people who work with your teams"; four 4:5 rounded portrait cards
   with name and role (2×2 on phone).
7. **Testimonials**: "Testimonials" kicker + "Here’s what some of our customers say
   about us"; all 8 quotes as large cards in a horizontal scroll-snap row; orange
   quote mark; name, role and company logo in the card footer; prev/next buttons and
   arrow keys; no autoplay.
8. **Closing band**: dark `#0f1a0b` band, "Got more questions?" + "Let's Talk", the phone
   number `+972-54-4868614`, team photo. *(Builder call: the storyboard note says the
   phone moves to the band and footer; the mockup omitted it.)*
9. **Contact pop-up**: same text and fields as today ("Accelerate your business",
   "Fill out the form to get started today!", Full Name / Phone / Email / Message,
   "Send"). Opens from every "Let's Talk"/"Contact". In the preview the form doesn't
   send anything: **Send opens the live site's contact form
   (`https://wechange.company/#contact`) in a new tab** (owner's choice). No email
   address appears in the preview.
10. **Footer**: dark; logo (on a white rounded tile, since its gray letters vanish on
    dark), phone `+972-54-4868614`, menu, social links (LinkedIn,
    Facebook, Instagram), "© 2026 All Rights Reserved", "Site by" Effective Web.

**Blog index** (`blog/index.html`): "WeChange Thoughts" + existing subtitle; category
pills (All + the existing WordPress categories) that filter client-side; newest post
featured large (16:9 image, orange category, title, date, "Read more"); remaining posts
in a 3-column grid (2 tablet, 1 phone) of cards: 16:9 image, category, title, date.
Every card links to the live WordPress post URL. **No pagination** (my call): with ~20
posts all cards show on one page, which avoids adding pager text; the storyboard's
"1 2 →" pager is dropped. Posts with several categories show the first non-"Uncategorized"
one on the card and appear under every pill they belong to. When a pill is active, the
newest matching post is featured.

**New text, flagged to the owner:** "Our services" heading (placeholder; no title today),
"All" pill, footer labels "Site" and "Follow", blog "Read more".

## Which document wins

Where this doc and the storyboard differ, **this doc wins**. The storyboard shows the
direction; this doc is the spec.

## Revision 2026-12-10 (owner feedback on the built preview)

These supersede the matching items above.

- **Hero:** no photo. A soft off-white-to-white background with the logo's ring (gray, orange,
  gray and green arcs) drawn large on the right, turning slowly (90s), a smaller inner ring
  turning the other way, and blurred green and orange glows drifting behind. Everything is
  still under "reduce motion".
- **What we do + services are one section** (`#services`, the header's "Services" link): the
  intro, the three steps and "Let's Talk", followed directly by the six services. The
  placeholder heading "Our services" is gone.
- **Services are story rows** in the style of Cohere's "Purpose-built AI solutions": six
  full-width rounded panels (dark green, light gray, light green, repeated), text left with a
  "Let's Talk" button, brand-shape art right. On laptops each panel pins near the top and
  the next slides over it; covered panels shrink slightly and dim; text rises in as a panel
  arrives. On phones (under 760px) the panels simply stack.
- **Bridge into the services:** after the three steps, a thin green line, the line "Here's
  how we put it into practice" (new copy, approved by the owner) and a
  round green arrow that scrolls to the first service. It replaces the intro's own "Let's Talk"
  button, since every service row has one.
- **Team photos** share one framing: 4:5, cropped from the full-size originals so each face
  starts 20% from the top and fills about 39% of the height.
- **Team cards are clickable,** like Cohere's founder cards: each opens a pop-up with the
  photo, name, role and a dashed placeholder box reading "Personal text about <first name>
  will go here." Each pop-up has a LinkedIn button linking to the profile the live site uses.

## Content and assets

- Copy is taken verbatim from the live homepage and blog page.
- Images downloaded from the live site into `assets/`: logo, favicon, hero image, team
  photos, testimonial company logos, client logos, team group photo, blog featured
  images.
- Blog post data (title, date, categories, link, featured image) captured once from the
  WordPress REST API into a static JSON file.

## Left to the builder

- File layout, CSS organisation, exact breakpoints and spacing.
- Image optimisation (resize/compress to sensible widths).

## Revision 2026-12-10 (design critique fixes 3, 4, 5, 6, 9, 12)

- Services follow the three steps: each card carries a step tag (1 · Understand, 2 · Work Together, 3 · Make It Last). The assessment ("Find where AI is helping delivery") comes first and is the lead card; the other five are smaller.
- Service headings use one pattern, sentence-case verb phrases with no full stop. "Product Management" is gone; its sub-line became the heading. Approved by the owner as a critique fix.
- Each service has its own line drawing in the brand colours instead of the sphere art. The per-card Let's Talk buttons are replaced by one at the end of the section, in the statement block.
- Client logos: single-colour transparent PNGs, trimmed, sized by optical area. All 26 kept; which clients to drop is the owner's call.
- One contact label everywhere ("Let's Talk"); the hero's secondary button reads "See how we work".
- Testimonial arrows disable at either end of the carousel.
