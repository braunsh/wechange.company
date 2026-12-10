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

## Refresh content from the live site

```bash
python3 -I scripts/capture.py
```

Design: `docs/superpowers/specs/2026-12-10-facelift-design.md`
