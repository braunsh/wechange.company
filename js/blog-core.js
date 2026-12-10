// Pure blog logic (no DOM). Post = {title, date: "YYYY-MM-DD", categories: string[], link, image}.
const SKIP = "uncategorized";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const key = (c) => c.trim().toLowerCase();

// Unique categories (case-insensitive), most posts first, then by name.
// The label prefers a capitalised spelling, then the most common one.
export function categoriesOf(posts) {
  const groups = new Map();
  for (const p of posts) {
    for (const c of new Set(p.categories)) {
      const k = key(c);
      if (k === SKIP) continue;
      const g = groups.get(k) || { count: 0, spellings: new Map() };
      g.count++;
      g.spellings.set(c, (g.spellings.get(c) || 0) + 1);
      groups.set(k, g);
    }
  }
  const caps = (s) => (s[0] !== s[0].toLowerCase() ? 1 : 0);
  const label = (g) => [...g.spellings].sort((a, b) => caps(b[0]) - caps(a[0]) || b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  return [...groups.values()]
    .map((g) => ({ name: label(g), count: g.count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((g) => g.name);
}

export function primaryCategory(post) {
  return post.categories.find((c) => key(c) !== SKIP) || "";
}

export function filterPosts(posts, category) {
  if (category == null) return posts.slice();
  const k = key(category);
  return posts.filter((p) => p.categories.some((c) => key(c) === k));
}

export function pickFeatured(posts) {
  return { featured: posts[0] || null, rest: posts.slice(1) };
}

export function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function paginate(items, page, perPage) {
  const pages = Math.max(1, Math.ceil(items.length / perPage));
  const p = page >= 1 && page <= pages ? page : 1;
  return { items: items.slice((p - 1) * perPage, p * perPage), page: p, pages };
}
