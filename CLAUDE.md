# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A client-side password / passphrase / PIN generator. It's a static site with **no build step, no dependencies, no package.json**. It's served by GitHub Pages from the root of `main`, and every push to `main` deploys it live.

## Commands

```sh
python3 -m http.server 8000                                # serve locally (or open index.html directly)
node --test tests/*.test.js                                # run all tests (Node 18+, built-in runner)
node --test --test-name-pattern="passphrase" tests/*.test.js   # run tests whose name matches
```

There is no linter or formatter configured.

## Architecture

Scripts are plain IIFEs loaded with ordinary `<script>` tags, not ES modules. They talk to each other through globals, so **load order in `index.html` matters**:

1. `theme.js` (in `<head>`): applies the saved theme before first paint and adds the `preload` class, which suppresses CSS transitions until the UI has rendered.
2. `wordlist.js`: sets `globalThis.PWG_WORDLIST` (EFF Long Wordlist, 7,776 words).
3. `generator.js`: sets `globalThis.PWG` (frozen API object), and also exports it via `module.exports` so the Node tests can `require` it.
4. `app.js`: UI wiring. It reads `window.PWG`, and a declarative `BINDINGS` table maps each input to a `settings[mode][key]` field.

`generator.js` must stay DOM-free so it remains testable in Node. Rules for it:
- All randomness goes through `randomInt` (`crypto.getRandomValues` with rejection sampling). Never use `Math.random`.
- Options are normalized and clamped against `LIMITS` and `DEFAULTS`. `app.js` derives its defaults from `PWG.DEFAULTS`, so a new option is added in `DEFAULTS` first.
- Entropy is computed from how a value was generated (pool size, word count, random separators), not from the output string. A new generation feature must update the entropy calculation to match.

Settings persist in `localStorage` under `pwg:settings:v1`, and the theme under `pwg:theme`. `loadSettings` only accepts saved fields whose type matches the default. **Generated values must never be stored.** The copy history is kept in memory only.

## Constraints

- **CSP** (the meta tag in `index.html`): `default-src 'none'` with only `'self'` scripts and styles. No inline scripts or styles (the JSON-LD block is allowed because it is not executed), no external resources, no network requests. Keep the site free of third parties: no CDNs, fonts or analytics.
- **Service worker** (`sw.js`): when site files are added, removed or renamed, update `PRECACHE` **and** bump the `CACHE` version (`pwg-vN`), or the offline copy will be incomplete or stale.
- After significant content changes, update `<lastmod>` in `sitemap.xml`.
- Do not delete `google110ebfc67e1bc614.html` (Google Search Console verification) or `.nojekyll`.
- `assets/js/wordlist.js` is CC BY 3.0 US (EFF), not MIT. Keep its license header.
