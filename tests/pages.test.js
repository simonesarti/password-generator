// Run with: node --test tests/*.test.js
// Checks that the HTML pages stay consistent with each other, the sitemap
// and the service worker. The generator markup is copied into every page
// (there is no build step), so these tests catch copies drifting apart.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const BASE = 'https://simonesarti.github.io/password-generator/';
const PAGES = [
  { file: 'index.html', url: BASE, mode: null },
  { file: 'passphrase-generator/index.html', url: BASE + 'passphrase-generator/', mode: 'passphrase' },
  { file: 'pin-generator/index.html', url: BASE + 'pin-generator/', mode: 'pin' },
];
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
for (const p of PAGES) p.html = read(p.file);

const one = (html, re) => {
  const m = html.match(re);
  assert.ok(m, `no match for ${re}`);
  return m[1];
};

// Generator section with the per-page initial tab/panel state removed.
function generatorMarkup(html) {
  return one(html, /(<section class="card generator"[\s\S]*?<\/section>)/)
    .replace(/ aria-selected="(true|false)"/g, '')
    .replace(/ tabindex="-1"/g, '')
    .replace(/ hidden(?=[\s>])/g, '');
}

test('every page has the same generator markup', () => {
  const [home, ...others] = PAGES;
  for (const p of others) {
    assert.equal(generatorMarkup(p.html), generatorMarkup(home.html), `${p.file} differs from index.html`);
  }
});

test('each page opens on its own mode, in markup and in data-page-mode', () => {
  for (const p of PAGES) {
    const bodyMode = (p.html.match(/<body data-page-mode="([a-z]+)">/) || [])[1] || null;
    assert.equal(bodyMode, p.mode, p.file);
    const shown = p.mode || 'password';
    const selected = [...p.html.matchAll(/data-mode="([a-z]+)"[^>]*aria-selected="true"/g)].map((m) => m[1]);
    assert.deepEqual(selected, [shown], `${p.file}: selected tab`);
    const visible = [...p.html.matchAll(/<div class="panel" id="panel-([a-z]+)"[^>]*?(?<!hidden)>/g)].map((m) => m[1]);
    assert.deepEqual(visible, [shown], `${p.file}: visible panel`);
  }
});

test('titles, descriptions and canonical URLs are unique and match the page', () => {
  const seen = { title: new Set(), description: new Set() };
  for (const p of PAGES) {
    const title = one(p.html, /<title>([^<]+)<\/title>/);
    const description = one(p.html, /<meta name="description" content="([^"]+)">/);
    assert.ok(!seen.title.has(title), `duplicate title: ${title}`);
    assert.ok(!seen.description.has(description), `duplicate description: ${description}`);
    seen.title.add(title);
    seen.description.add(description);
    assert.equal(one(p.html, /<link rel="canonical" href="([^"]+)">/), p.url, p.file);
    assert.equal(one(p.html, /<meta property="og:url" content="([^"]+)">/), p.url, p.file);
    const ld = JSON.parse(one(p.html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/));
    assert.equal(ld.url, p.url, `${p.file}: structured data url`);
    assert.equal((p.html.match(/<h1>/g) || []).length, 1, `${p.file}: one h1`);
  }
});

test('every local link and asset resolves to a file', () => {
  for (const p of PAGES) {
    const dir = path.dirname(path.join(ROOT, p.file));
    for (const [, ref] of p.html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
      if (/^[a-z]+:/i.test(ref)) continue; // absolute URL
      let target = path.resolve(dir, ref);
      if (ref.endsWith('/')) target = path.join(target, 'index.html');
      assert.ok(target.startsWith(ROOT), `${p.file}: ${ref} points outside the site`);
      assert.ok(fs.existsSync(target), `${p.file}: ${ref} does not exist`);
    }
  }
});

test('sitemap lists exactly the pages', () => {
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs.sort(), PAGES.map((p) => p.url).sort());
});

test('service worker precaches every page, and every precached file exists', () => {
  const precache = JSON.parse(
    one(read('sw.js'), /const PRECACHE = (\[[\s\S]*?\]);/).replace(/'/g, '"').replace(/,\s*\]/, ']')
  );
  for (const p of PAGES) {
    const dir = path.dirname(p.file);
    const entry = dir === '.' ? './' : dir + '/';
    assert.ok(precache.includes(entry), `sw.js PRECACHE is missing ${entry}`);
  }
  for (const entry of precache) {
    const file = entry.endsWith('/') ? path.join(entry, 'index.html') : entry;
    assert.ok(fs.existsSync(path.join(ROOT, file)), `sw.js PRECACHE lists missing file ${entry}`);
  }
});
