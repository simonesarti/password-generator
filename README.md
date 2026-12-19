# Password Generator

A fast, private generator for passwords, passphrases and PINs that runs entirely in the browser. It's a static site with no build step and no dependencies, hosted on GitHub Pages.

- **Live site:** [simonesarti.github.io/password-generator](https://simonesarti.github.io/password-generator/), with dedicated pages for the [passphrase generator](https://simonesarti.github.io/password-generator/passphrase-generator/) and the [PIN generator](https://simonesarti.github.io/password-generator/pin-generator/)
- **Repository:** [github.com/simonesarti/password-generator](https://github.com/simonesarti/password-generator)

## Features

The options follow what Bitwarden, 1Password and LastPass offer.

**Password**
- Length 8–128 (slider or typed)
- Uppercase, lowercase, numbers, symbols
- Avoid ambiguous characters (`0 O 1 l I |`)
- Minimum numbers and minimum symbols
- Custom symbol set, for sites that only accept certain symbols
- Characters to never use

**Passphrase** (EFF Long Wordlist, 7,776 words)
- 3–20 words
- Separator: hyphen, space, period, comma, underscore, none, random numbers, or random numbers and symbols
- Capitalize words
- Include a number

**PIN**: 4–12 digits

**Also**
- A page for each generator, with its own questions section. Every page has all three tabs; the passphrase and PIN pages open on their own tab, and the home page opens on the tab you used last
- Strength meter with entropy in bits and an estimated crack time
- Numbers and symbols are colour-coded so similar-looking characters are easy to tell apart
- One-click copy, plus a list of values copied this session (kept in memory only)
- Light and dark themes, responsive layout, keyboard-accessible tabs and toggles
- Works offline and can be installed as an app (web app manifest + service worker)
- Your settings are remembered in `localStorage`. Generated values are never stored.

## Security

- Randomness comes from `crypto.getRandomValues` (Web Crypto CSPRNG). Rejection sampling removes modulo bias.
- Every enabled character type is guaranteed to appear at least once, and the characters are then shuffled with Fisher–Yates.
- Entropy is calculated from how the value was generated (pool size, word count, random separators), not from how it looks.
- A strict Content Security Policy is set: only same-origin scripts, styles, manifest and service worker, and no network connections from the page.
- The service worker only caches the site's own files, network-first, so online visitors always get the latest version.
- No analytics, cookies, fonts, CDNs or other third-party requests.

## Run locally

Clone the repository, then open `index.html` directly or serve the folder:

```sh
git clone git@github.com:simonesarti/password-generator.git
cd password-generator
python3 -m http.server 8000
# then open http://localhost:8000 (and /passphrase-generator/, /pin-generator/)
```

## Tests

Tests use Node's built-in test runner (Node 18+), with no dependencies:

```sh
node --test tests/*.test.js
```

- `tests/generator.test.js` covers the generator logic (`assets/js/generator.js`), which has no DOM dependencies.
- `tests/pages.test.js` checks that the three pages have identical generator markup and valid local links, and that the sitemap and the service worker's precache list match the pages.

## Deployment

The site is served by GitHub Pages from the root of the `main` branch, at [simonesarti.github.io/password-generator](https://simonesarti.github.io/password-generator/). Every push to `main` redeploys it automatically, usually within a minute or two.

To set this up again (for example on a fork), go to **Settings → Pages → Build and deployment** in the repository, set **Source** to "Deploy from a branch", select `main` and `/ (root)`, and click **Save**.

The empty `.nojekyll` file tells GitHub Pages to serve the files as they are, without running Jekyll.

## Maintenance notes

- When site files are added, removed or renamed, update `PRECACHE` in `sw.js` and bump its `CACHE` version, or the offline copy will be incomplete.
- The generator markup is copied into all three pages (there is no build step). Change it in every page; `tests/pages.test.js` fails if the copies differ. Pages in subfolders reference shared files with `../`.
- A new page also needs a `<url>` in `sitemap.xml`, an entry in `PRECACHE`, a link in each page's footer navigation, and an entry in `PAGES` in `tests/pages.test.js`.
- After significant content changes, update `<lastmod>` in `sitemap.xml`.
- Keep `google110ebfc67e1bc614.html`: it verifies the site in Google Search Console, and removing it un-verifies the site.
- Don't add a `robots.txt` here: on a GitHub Pages project site, crawlers only read it at the host root (`simonesarti.github.io/robots.txt`, a different repository). The sitemap is submitted in Search Console instead.

## Project structure

```
LICENSE                  MIT license (code)
index.html               password generator page: markup, SEO and link-preview tags, structured data
passphrase-generator/    passphrase generator page (opens on the Passphrase tab)
pin-generator/           PIN generator page (opens on the PIN tab)
favicon.svg
manifest.webmanifest     web app manifest (installable app)
sw.js                    service worker (offline support)
sitemap.xml              sitemap for search engines
google110ebfc67e1bc614.html  Google Search Console verification (keep)
assets/og-image.png      1200×630 link-preview image
assets/icons/            app icons (192, 512, maskable, Apple touch)
assets/css/style.css     styles (light/dark themes)
assets/js/theme.js       applies the saved theme before first paint
assets/js/wordlist.js    EFF Long Wordlist
assets/js/generator.js   generation, entropy and strength logic (pure, testable)
assets/js/app.js         UI wiring
tests/                   Node tests: generator.js logic, and consistency between pages
```

## License

The code is released under the [MIT License](LICENSE).

The passphrase word list in `assets/js/wordlist.js` is **not** covered by the MIT License. It is the [EFF Long Wordlist](https://www.eff.org/dice) by the Electronic Frontier Foundation, licensed under [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/). Changes from the original: the dice numbers were removed and the words were converted to a JavaScript array.
