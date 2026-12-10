import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

FIXED_ASSETS = [
    "assets/img/logo.png",
    "assets/img/favicon.png",
    "assets/img/team/shirly.jpg",
    "assets/img/team/tommy.jpg",
    "assets/img/team/sharon.jpg",
    "assets/img/team/naama.jpg",
    "assets/img/team-group.jpg",
]


def load_posts():
    return json.loads((ROOT / "data/posts.json").read_text(encoding="utf-8"))


class _Text(HTMLParser):
    SKIP = {"script", "style", "noscript"}

    def __init__(self):
        super().__init__()
        self.parts, self.attrs, self._skip = [], [], 0

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self._skip += 1
        self.attrs.append((tag, dict(attrs)))

    def handle_endtag(self, tag):
        if tag in self.SKIP and self._skip:
            self._skip -= 1

    def handle_data(self, data):
        if not self._skip:
            self.parts.append(data)


def parse(path):
    p = _Text()
    p.feed((ROOT / path).read_text(encoding="utf-8"))
    text = re.sub(r"\s+", " ", " ".join(p.parts))
    return text, p.attrs


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


class Content(unittest.TestCase):
    def test_posts_shape(self):
        posts = load_posts()
        self.assertGreaterEqual(len(posts), 20)
        for p in posts:
            self.assertEqual(set(p), {"title", "date", "categories", "link", "image"})
            self.assertTrue(p["link"].startswith("https://wechange.company/"))
            self.assertRegex(p["date"], r"^\d{4}-\d{2}-\d{2}$")
        dates = [p["date"] for p in posts]
        self.assertEqual(dates, sorted(dates, reverse=True))

    def test_titles_decoded(self):
        posts = load_posts()
        for p in posts:
            self.assertNotIn("&#", p["title"])
            self.assertNotIn("&amp;", p["title"])
        by_link = {p["link"]: p for p in posts}
        post = by_link["https://wechange.company/its-not-the-strongest-who-survive-today-its-the-ones-who-know-how-to-change/"]
        self.assertEqual(post["title"], "It’s not the strongest who survive today. It’s the ones who know how to change.")

    def test_image_paths_are_url_safe(self):
        # A literal "%" in a file name 404s on real web servers (they decode it first).
        for p in load_posts():
            if p["image"]:
                self.assertNotIn("%", p["image"])

    def test_posts_fall_back_to_social_image(self):
        # These posts' featured media is private or deleted in WordPress, but the
        # page's og:image still points to a real picture.
        by_link = {p["link"].rstrip("/").rsplit("/", 1)[-1]: p for p in load_posts()}
        self.assertIsNotNone(by_link["ai-open-office"]["image"], "AI Open Office lost its picture")
        with_image = sum(1 for p in by_link.values() if p["image"])
        self.assertGreaterEqual(with_image, 30)

    def test_images_exist(self):
        for p in load_posts():
            if p["image"]:
                self.assertTrue((ROOT / p["image"]).is_file(), p["image"])
        for a in FIXED_ASSETS:
            self.assertTrue((ROOT / a).is_file(), a)
        self.assertGreaterEqual(len(list((ROOT / "assets/img/clients").iterdir())), 26)
        self.assertGreaterEqual(len(list((ROOT / "assets/img/quotes").iterdir())), 6)


COPY = json.loads((ROOT / "tests/copy.json").read_text(encoding="utf-8"))
ALLOWED_ABS = ("https://wechange.company", "https://www.linkedin.com/", "https://www.facebook.com/",
               "https://www.instagram.com/", "https://fonts.googleapis.com", "https://fonts.gstatic.com", "https://wa.me/", "#", "mailto:")
SHELL_COPY = [
    "AI-era organizational transformation for software companies",
    "Your developers use AI. Are customers getting features sooner?",
    COPY["home"][2],
    "See how we work", "Let's Talk", "© 2026 All Rights Reserved", "WhatsApp",
]


def html_files():
    return [p.relative_to(ROOT).as_posix() for p in ROOT.glob("**/*.html")
            if "docs" not in p.parts and ".superpowers" not in p.parts]


class Pages(unittest.TestCase):
    def assertCopy(self, path, strings):
        text, _ = parse(path)
        missing = [s for s in strings if norm(s) not in text]
        self.assertEqual(missing, [], f"missing in {path}")

    def test_shell_copy(self):
        self.assertCopy("index.html", SHELL_COPY)

    def test_sections_copy(self):
        home = COPY["home"]
        start = home.index("What we do")
        end = home.index("Testimonials")
        self.assertCopy("index.html", home[start:end])

    def section(self, cls):
        src = (ROOT / "index.html").read_text(encoding="utf-8")
        m = re.search(r'<section class="[^"]*\b%s\b[^"]*".*?</section>' % cls, src, re.S)
        self.assertIsNotNone(m, f"section .{cls} missing")
        return m.group(0)

    def test_hero_has_no_image_but_animated_background(self):
        hero = self.section("hero")
        self.assertNotIn("<img", hero)
        self.assertIn('class="hero-art"', hero)

    def test_services_intro_and_story_rows_share_one_section(self):
        sec = self.section("what")
        self.assertIn('id="services"', sec)
        self.assertIn("We Work Where Change Happens", sec)
        self.assertEqual(sec.count('class="story-card'), 6)
        self.assertNotIn("Our services", (ROOT / "index.html").read_text(encoding="utf-8"))

    def test_bridge_leads_from_intro_into_story_rows(self):
        sec = self.section("what")
        steps, bridge, stack = (sec.index('class="steps"'), sec.find('class="bridge"'),
                                sec.index('id="story-stack"'))
        self.assertTrue(steps < bridge < stack, "bridge must sit between the steps and the service rows")
        self.assertIn('href="#story-stack"', sec[bridge:stack])

    def stack(self):
        sec = self.section("what")
        return sec[sec.index('id="story-stack"'):sec.index('class="statement')]

    def cards(self):
        return re.findall(r'<article class="story-card.*?</article>', self.stack(), re.S)

    def test_services_follow_the_three_steps(self):
        order = ["Understand", "Work Together", "Make It Last"]
        tags = [re.search(r'class="step-tag">([^<]+)<', c).group(1).split("·")[-1].strip() for c in self.cards()]
        self.assertEqual(tags, sorted(tags, key=order.index), "cards must follow the step order")
        self.assertEqual(set(tags), set(order))
        self.assertIn("Find where AI is helping delivery", self.cards()[0])

    def test_one_service_leads(self):
        cards = self.cards()
        self.assertIn("story-card--lead", cards[0])
        self.assertEqual(sum("story-card--lead" in c for c in cards), 1)

    def test_service_headings_share_one_pattern(self):
        for c in self.cards():
            h = re.search(r"<h3>(.*?)</h3>", c).group(1)
            self.assertFalse(h.endswith("."), h)
            words = h.split()[1:]
            self.assertEqual([w for w in words if w[0].isupper() and w != "AI"], [], h)
            self.assertNotIn('class="sub"', c)

    def test_services_have_one_call_to_action(self):
        sec = self.section("what")
        self.assertEqual(self.stack().count("data-open-contact"), 0)
        self.assertEqual(sec.count("data-open-contact"), 1)
        self.assertGreater(sec.index("data-open-contact"), sec.index('id="story-stack"'))

    def test_service_art_is_specific(self):
        srcs = [re.search(r'<div class="story-art"[^>]*>\s*<img src="([^"]+)"', c) for c in self.cards()]
        self.assertTrue(all(srcs), "every service needs its own picture")
        srcs = [m.group(1) for m in srcs]
        self.assertEqual(len(set(srcs)), 6)
        for src in srcs:
            self.assertTrue((ROOT / src).is_file(), src)
            self.assertLess((ROOT / src).stat().st_size, 250_000, src)
        self.assertNotIn("shape-", self.stack())

    def test_client_logos_are_single_colour_and_sized(self):
        logos = self.section("logos")
        imgs = re.findall(r'<img src="assets/img/clients/([a-z-]+)\.png" alt="[^"]+" loading="lazy" width="(\d+)" height="(\d+)">', logos)
        self.assertEqual(len(imgs), logos.count("<img"))
        self.assertEqual(len(imgs), 26)
        for name, w, h in imgs:
            self.assertLessEqual(int(w), 132, name)
            self.assertLessEqual(int(h), 46, name)
            self.assertGreater(int(w) * int(h), 1600, name)
        try:
            from PIL import Image
        except ImportError:
            return
        for name, _, _ in imgs:
            im = Image.open(ROOT / f"assets/img/clients/{name}.png").convert("RGBA")
            colours = {px[:3] for px in im.getdata() if px[3] > 0}
            self.assertEqual(len(colours), 1, name)

    def test_contact_label_is_consistent(self):
        for f in ("index.html", "blog/index.html"):
            src = (ROOT / f).read_text(encoding="utf-8")
            labels = set(re.findall(r"data-open-contact>([^<]+)<", src))
            self.assertEqual(labels, {"Let's Talk"}, f)
        hero = self.section("hero")
        self.assertIn('href="#services">See how we work<', hero)

    def test_team_cards_open_a_bio_dialog(self):
        src = (ROOT / "index.html").read_text(encoding="utf-8")
        team = self.section("team")
        self.assertEqual(team.count("data-open-bio="), 4)
        for key in ("shirly", "tommy", "sharon", "naama"):
            self.assertIn(f'data-open-bio="{key}"', team)
            self.assertIn(f'id="bio-{key}"', src)
        self.assertEqual(src.count('class="bio-placeholder"'), 4)

    def test_team_linkedin_links(self):
        # Profile links as listed on the live site's team section.
        src = (ROOT / "index.html").read_text(encoding="utf-8")
        for key, slug in (("shirly", "shirlyr"), ("tommy", "tommyq"),
                          ("sharon", "sharon-braun"), ("naama", "naama-gafni-lifshitz")):
            dialog = re.search(r'<dialog class="bio-modal" id="bio-%s".*?</dialog>' % key, src, re.S).group(0)
            self.assertIn(f'href="https://www.linkedin.com/in/{slug}/"', dialog)

    def test_home_copy(self):
        self.assertCopy("index.html", COPY["home"])

    def test_blog_copy(self):
        self.assertCopy("blog/index.html", COPY["blog"] + ["All"])
        src = (ROOT / "blog/index.html").read_text(encoding="utf-8")
        for needle in ('id="pills"', 'id="featured"', 'id="posts"', 'id="pager"', '../js/blog.js'):
            self.assertTrue(needle in src, f"blog page lacks {needle}")

    def test_dialog_on_every_page(self):
        for f in html_files():
            src = (ROOT / f).read_text(encoding="utf-8")
            if "data-open-contact" in src:
                self.assertTrue('id="contact-modal"' in src, f"{f} lacks the contact dialog")

    def test_local_css_and_js_are_versioned(self):
        # Browsers keep old copies of these files; a version in the link forces the new one after each change.
        for f in ("index.html", "blog/index.html"):
            src = (ROOT / f).read_text(encoding="utf-8")
            links = re.findall(r'(?:href|src)="((?:\.\./)?(?:css|js)/[^"]+)"', src)
            self.assertTrue(links, f)
            for link in links:
                self.assertRegex(link, r"\?v=\d{8}[a-z]?$", f"{f}: {link}")

    def test_whatsapp_replaces_the_phone_number(self):
        for f, count in (("index.html", 3), ("blog/index.html", 2)):
            src = (ROOT / f).read_text(encoding="utf-8")
            self.assertNotIn("tel:", src, f)
            self.assertNotIn("4868614<", src, f)
            links = re.findall(r'<a class="whatsapp[^"]*" href="https://wa.me/972544868614"[^>]*>.*?</a>', src, re.S)
            self.assertEqual(len(links), count, f)
            for a in links:
                self.assertIn("<svg", a)
                self.assertIn('target="_blank"', a)
                self.assertIn('rel="noopener"', a)

    def test_header_has_a_whatsapp_link(self):
        for f in ("index.html", "blog/index.html"):
            src = (ROOT / f).read_text(encoding="utf-8")
            header = re.search(r'<header class="site-header">.*?</header>', src, re.S).group(0)
            self.assertIn('class="whatsapp header-wa"', header, f)
            self.assertIn('href="https://wa.me/972544868614"', header, f)
            self.assertIn('aria-label="Chat with WeChange on WhatsApp"', header, f)

    def test_testimonials_slide_as_a_row_of_cards(self):
        sec = self.section("testimonials")
        self.assertRegex(sec, r'<div class="tq" id="tq" tabindex="0"')
        cards = re.findall(r'<figure class="tq-card".*?</figure>', sec, re.S)
        self.assertEqual(len(cards), 8)
        for c in cards:
            self.assertIn('class="tq-art"', c)
            self.assertIn('class="tq-panel"', c)
            self.assertRegex(c, r'<img class="tq-logo" src="assets/img/clients/[a-z-]+\.png" alt="[^"]+"')
            self.assertIn("<blockquote>", c)
            self.assertIn("<figcaption>", c)
            self.assertNotRegex(c.split(">")[0], r"\shidden\b")
        for i in ("tq-prev", "tq-next"):
            self.assertIn(f'id="{i}"', sec)

    def test_menu_toggle_precedes_nav(self):
        # Keyboard users must reach the menu links right after opening the mobile menu.
        for f in ("index.html", "blog/index.html"):
            src = (ROOT / f).read_text(encoding="utf-8")
            self.assertLess(src.index('id="nav-toggle"'), src.index('id="nav"'), f)

    def test_small_green_text_contrast(self):
        css = (ROOT / "css/site.css").read_text(encoding="utf-8")
        hexval = re.search(r"--green-text:\s*(#[0-9a-fA-F]{6})", css)
        self.assertIsNotNone(hexval, "--green-text token missing")
        kicker = re.search(r"\.kicker\s*{[^}]*}", css).group(0)
        self.assertIn("var(--green-text)", kicker)

        def lum(h):
            c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
            c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
        self.assertGreaterEqual((1.05) / (lum(hexval.group(1)) + 0.05), 4.5)

    def test_anchors(self):
        src = (ROOT / "index.html").read_text(encoding="utf-8")
        for a in ("services", "team", "testimonials", "contact"):
            self.assertTrue(f'id="{a}"' in src, f"missing anchor #{a}")

    def test_blog_motion_respects_reduced_motion(self):
        css = (ROOT / "css/site.css").read_text()
        js = (ROOT / "js/blog.js").read_text()
        self.assertIn("@keyframes rise", css)
        self.assertIn('"roll"', js)
        block = css[css.index("/* ---------- blog motion"):]
        reduce = block[block.index("prefers-reduced-motion"):]
        for sel in (".rise", ".roll", ".ph img"):
            self.assertIn(sel, reduce, f"{sel} must be stilled under reduced motion")

    def test_paths_relative(self):
        files = html_files()
        self.assertIn("index.html", files)
        for f in files:
            _, attrs = parse(f)
            base = (ROOT / f).parent
            for tag, a in attrs:
                for key in ("href", "src"):
                    v = a.get(key)
                    if v is None:
                        continue
                    self.assertFalse(v.startswith("/"), f"{f}: absolute path {v}")
                    if v.startswith(("http:", "https:")):
                        self.assertTrue(v.startswith(ALLOWED_ABS), f"{f}: unexpected URL {v}")
                        continue
                    if v.startswith(ALLOWED_ABS) or v == "":
                        continue
                    target = v.split("#")[0].split("?")[0]
                    if target:
                        resolved = (base / target)
                        if target.endswith("/"):
                            resolved = resolved / "index.html"
                        self.assertTrue(resolved.exists(), f"{f}: missing {v}")


if __name__ == "__main__":
    unittest.main()
