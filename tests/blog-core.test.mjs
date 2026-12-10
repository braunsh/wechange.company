// Run: node tests/blog-core.test.mjs  (Node 16+, no dependencies)
import assert from "node:assert/strict";
import {
  categoriesOf, primaryCategory, filterPosts, pickFeatured, formatDate, paginate,
} from "../js/blog-core.js";

const P = (title, date, categories) => ({ title, date, categories, link: `https://wechange.company/${title}/`, image: null });
const posts = [
  P("a", "2026-12-01", ["Agile"]),
  P("b", "2026-11-15", ["AI Transformation"]),
  P("c", "2024-04-04", ["Uncategorized", "Agile", "Scrum"]),
  P("d", "2022-01-01", ["scrum", "Agile"]),
  P("e", "2021-01-01", ["Uncategorized"]),
];

const tests = {
  categoriesOf_drops_uncategorized_and_orders_by_count() {
    assert.deepEqual(categoriesOf(posts), ["Agile", "Scrum", "AI Transformation"]);
  },
  categoriesOf_merges_case_variants() {
    const cats = categoriesOf(posts).map((c) => c.toLowerCase());
    assert.equal(cats.filter((c) => c === "scrum").length, 1);
  },
  categoriesOf_prefers_capitalised_spelling() {
    const ps = [P("x", "2020-01-01", ["scrum"]), P("y", "2020-01-01", ["scrum"]), P("z", "2020-01-01", ["Scrum"])];
    assert.deepEqual(categoriesOf(ps), ["Scrum"]);
  },
  primaryCategory_skips_uncategorized() {
    assert.equal(primaryCategory({ categories: ["Uncategorized", "Agile"] }), "Agile");
    assert.equal(primaryCategory({ categories: ["Uncategorized"] }), "");
  },
  filterPosts_null_returns_all_in_order() {
    assert.deepEqual(filterPosts(posts, null).map((p) => p.title), ["a", "b", "c", "d", "e"]);
  },
  filterPosts_is_case_insensitive() {
    assert.deepEqual(filterPosts(posts, "Scrum").map((p) => p.title), ["c", "d"]);
  },
  single_post_category_is_featured_with_empty_rest() {
    const only = filterPosts(posts, "AI Transformation");
    assert.equal(only.length, 1);
    assert.deepEqual(pickFeatured(only), { featured: only[0], rest: [] });
  },
  pickFeatured_empty() {
    assert.deepEqual(pickFeatured([]), { featured: null, rest: [] });
  },
  formatDate_is_timezone_safe() {
    assert.equal(formatDate("2026-12-01"), "Dec 1, 2026");
    assert.equal(formatDate("2020-01-31"), "Jan 31, 2020");
  },
  paginate_slices_and_counts_pages() {
    const items = Array.from({ length: 25 }, (_, i) => i);
    assert.deepEqual(paginate(items, 1, 12), { items: items.slice(0, 12), page: 1, pages: 3 });
    assert.deepEqual(paginate(items, 3, 12), { items: [24], page: 3, pages: 3 });
  },
  paginate_clamps_out_of_range() {
    assert.equal(paginate([1, 2], 9, 12).page, 1);
    assert.deepEqual(paginate([], 1, 12), { items: [], page: 1, pages: 1 });
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
  try { fn(); } catch (e) { failed++; console.error(`FAIL ${name}: ${e.message}`); }
}
if (failed) { console.error(`${failed} failed`); process.exit(1); }
console.log(`blog-core ok (${Object.keys(tests).length} tests)`);
