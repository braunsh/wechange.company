# WeChange website — facelift preview

Static preview of the redesigned wechange.company homepage and blog index.
No build step: plain HTML, CSS and JavaScript.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/

## Tests

```bash
python3 -m unittest discover -s tests -v
node tests/blog-core.test.mjs
```

## Refresh the blog after editing it in WordPress

The blog reads a saved copy of the posts (`data/posts.json`), not WordPress itself.
After changing titles, categories or adding posts, run this from this folder:

```bash
python3 -I scripts/capture.py --blog
```

It updates titles, dates and categories, and downloads pictures only for new posts.
Then check and publish:

```bash
python3 -m unittest discover -s tests
```

```bash
git add -A && git commit -m "Refresh blog from WordPress" && git push
```

The preview updates a minute or two after the push.

A full re-capture (`python3 -I scripts/capture.py`, no flag) downloads every image again;
use it only if images themselves changed.

Design: `docs/superpowers/specs/2026-12-10-facelift-design.md`

## After changing CSS or JS

Bump the `?v=` date in the stylesheet and script links in `index.html` and `blog/index.html` (for example `?v=20261211a`), so browsers fetch the new files instead of an old cached copy.
