"""One-off capture of blog post data and images from the live wechange.company site.

Run from the repo root:  python3 -I scripts/capture.py
Standard library only. Re-running overwrites data/posts.json and the images.
"""
import html
import json
import re
import subprocess
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://wechange.company"
UPLOADS = SITE + "/wp-content/uploads/"
UA = {"User-Agent": "Mozilla/5.0"}

# Team photos are hand-cropped to a shared 4:5 framing from the full-size originals;
# they are not re-captured here.
FIXED = {
    "assets/img/logo.png": "2023/07/TRANSPARENT.png",
    "assets/img/favicon.png": "2023/07/cropped-TRANSPARENT-small_320-192x192.png",
    "assets/img/team-group.jpg": "2023/09/weChangeTeam-scaled.jpg",
    "assets/img/effective-web.png": "2023/07/Effective_Web_Logo_Oneliner_20px.png",
    "assets/img/quotes/refinitiv.png": "2026/11/refinitiv-logo-square-1-300x300.png",
    "assets/img/quotes/amdocs.webp": "2023/09/amdocs-logo-300x163.webp",
    "assets/img/quotes/playtika.webp": "2023/09/playtika-logo.webp",
    "assets/img/quotes/playwize.png": "2026/11/playwize-logo-square-1.png",
    "assets/img/quotes/avante.webp": "2023/09/avante-logo.webp",
    "assets/img/quotes/payoneer.png": "2026/11/payoneer-logo-square-1-300x300.png",
}


def get(url):
    # curl uses the system trust store; python.org builds of Python often lack CA certs.
    return subprocess.run(
        ["curl", "-sSfL", "--max-time", "60", "-A", UA["User-Agent"], url],
        check=True, capture_output=True,
    ).stdout


def save(rel, url):
    dest = ROOT / rel
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(get(url))


def capture_fixed():
    for rel, path in FIXED.items():
        save(rel, UPLOADS + path)


def capture_clients():
    page = get(SITE + "/").decode("utf-8")
    thumbs = sorted(set(re.findall(r"wp-content/uploads/elementor/thumbs/([A-Za-z0-9_.-]+\.(?:webp|png|jpg))", page)))
    names = []
    for t in thumbs:
        name = re.split(r"[-_](?:logo|Logo)", t)[0].lower()
        ext = t.rsplit(".", 1)[1]
        save(f"assets/img/clients/{name}.{ext}", UPLOADS + "elementor/thumbs/" + t)
        names.append(f"{name}.{ext}")
    return names


def capture_posts():
    raw, page = [], 1
    while True:
        url = SITE + f"/wp-json/wp/v2/posts?per_page=100&page={page}&_embed=wp:featuredmedia,wp:term"
        batch = json.loads(get(url))
        raw += batch
        if len(batch) < 100:
            break
        page += 1
    posts = []
    for p in raw:
        emb = p.get("_embedded", {})
        cats = [t["name"] for group in emb.get("wp:term", []) for t in group if t.get("taxonomy") == "category"]
        cats = list(dict.fromkeys(html.unescape(c) for c in cats))
        media = (emb.get("wp:featuredmedia") or [{}])[0]
        src = media.get("source_url")
        image = None
        if src:
            ext = src.rsplit(".", 1)[1].lower()
            image = f"assets/img/blog/{urllib.parse.unquote(p['slug'])}.{ext}"
            save(image, src)
        posts.append({
            "title": html.unescape(p["title"]["rendered"]),
            "date": p["date"][:10],
            "categories": cats,
            "link": p["link"],
            "image": image,
        })
    posts.sort(key=lambda x: x["date"], reverse=True)
    out = ROOT / "data/posts.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(posts, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return posts


if __name__ == "__main__":
    capture_fixed()
    clients = capture_clients()
    posts = capture_posts()
    print(f"posts: {len(posts)}  clients: {len(clients)}  fixed: {len(FIXED)}")
    print("clients:", ", ".join(clients))
