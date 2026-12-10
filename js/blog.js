// Blog index rendering. All post text goes in through textContent.
import { categoriesOf, primaryCategory, filterPosts, pickFeatured, formatDate, paginate } from "./blog-core.js";

const PER_PAGE = 12;
const $ = (id) => document.getElementById(id);
const pillsEl = $("pills"), featuredEl = $("featured"), postsEl = $("posts"), pagerEl = $("pager");

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

function media(post, i) {
  // Real image when the post has one; brand shapes only as the fallback.
  const shape = `shape-${(i % 6) + 1}`;
  const box = el("div", post.image ? "ph" : `ph ${shape}`);
  if (post.image) {
    const img = el("img");
    img.src = "../" + post.image;
    img.alt = "";
    img.loading = "lazy";
    img.addEventListener("error", () => { img.remove(); box.classList.add(shape); });
    box.appendChild(img);
  }
  return box;
}

// Cohere-style rolling label: the text slides up and an identical copy rolls in from below.
function roll(btn) {
  const text = btn.textContent;
  const wrap = el("span", "roll");
  wrap.appendChild(el("span", null, text));
  const copy = el("span", null, text);
  copy.setAttribute("aria-hidden", "true");
  wrap.appendChild(copy);
  btn.replaceChildren(wrap);
}

// Cards rise in one after another each time the list is drawn.
function rise(node, i) {
  node.classList.add("rise");
  node.style.setProperty("--d", i);
  return node;
}

function meta(post) {
  const frag = document.createDocumentFragment();
  const cat = primaryCategory(post);
  if (cat) frag.appendChild(el("span", "tag", cat));
  return frag;
}

function featuredCard(post) {
  const a = el("a", "feat");
  a.href = post.link;
  a.appendChild(media(post, 0));
  const body = el("div", "feat-body");
  body.appendChild(meta(post));
  const h = el("h2", null, post.title);
  h.dir = "auto";
  body.appendChild(h);
  const d = el("time", "date", formatDate(post.date));
  d.dateTime = post.date;
  body.appendChild(d);
  const more = el("span", "lnk", "Read more");
  more.appendChild(el("span", "arr", "→")).setAttribute("aria-hidden", "true");
  body.appendChild(more);
  a.appendChild(body);
  return a;
}

function postCard(post, i) {
  const a = el("a", "post");
  a.href = post.link;
  a.appendChild(media(post, i + 1));
  a.appendChild(meta(post));
  const h = el("h3", null, post.title);
  h.dir = "auto";
  a.appendChild(h);
  const d = el("time", "date", formatDate(post.date));
  d.dateTime = post.date;
  a.appendChild(d);
  return a;
}

let posts = [], category = null, page = 1;

function render() {
  const { featured, rest } = pickFeatured(filterPosts(posts, category));
  const view = paginate(rest, page, PER_PAGE);
  page = view.page;
  featuredEl.replaceChildren(...(featured && page === 1 ? [rise(featuredCard(featured), 0)] : []));
  postsEl.replaceChildren(...view.items.map((p, i) => rise(postCard(p, i), i + 1)));
  pagerEl.replaceChildren();
  if (view.pages > 1) {
    const btn = (label, target, opts = {}) => {
      const b = el("button", "page", label);
      b.type = "button";
      if (opts.aria) b.setAttribute("aria-label", opts.aria);
      if (target === page && !opts.arrow) b.setAttribute("aria-current", "page");
      b.disabled = !!opts.disabled;
      b.addEventListener("click", () => {
        page = target;
        render();
        document.querySelector(".blog-body").scrollIntoView();
        // render() replaced the clicked button; keep keyboard focus on the pager.
        pagerEl.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
      });
      return b;
    };
    pagerEl.appendChild(btn("←", page - 1, { arrow: true, disabled: page === 1, aria: "Previous page" }));
    for (let i = 1; i <= view.pages; i++) pagerEl.appendChild(btn(String(i), i, { aria: `Page ${i}` }));
    pagerEl.appendChild(btn("→", page + 1, { arrow: true, disabled: page === view.pages, aria: "Next page" }));
  }
}

function renderPills() {
  for (const name of categoriesOf(posts)) {
    const b = el("button", "pill", name);
    b.type = "button";
    b.dataset.cat = name;
    b.setAttribute("aria-pressed", "false");
    pillsEl.appendChild(b);
  }
  pillsEl.querySelectorAll(".pill").forEach(roll);
  pillsEl.addEventListener("click", (e) => {
    const b = e.target.closest(".pill");
    if (!b) return;
    category = b.dataset.cat || null;
    page = 1;
    for (const p of pillsEl.querySelectorAll(".pill")) p.setAttribute("aria-pressed", String(p === b));
    render();
  });
}

fetch("../data/posts.json")
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((data) => { posts = data; renderPills(); render(); })
  .catch(() => {
    // Data failed to load: point people to the live blog rather than leaving an empty page.
    const a = el("a", "lnk", "WeChange Thoughts");
    a.href = "https://wechange.company/blog/";
    postsEl.replaceChildren(a);
  });
