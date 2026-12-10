# amazon-read (Mode: prototype)

## Owner asks (verbatim)

| #   | Ask                                                                                                                                 |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | "I prefer my agents to be able to search Amazon just on a signed out browser that seems like the safest way of getting information" |
| 2   | Like the Reddit reader, but for Amazon shopping                                                                                     |

## Plan

- Goal: CLI `amazon-read` (node, puppeteer-core, real installed Chrome, HIDDEN window, dedicated signed-out profile in `.cache/amazon-profile`, gitignored). Pattern copied from `~/.claude/scripts/reddit-read.js` + `reddit-browser.js` (read them first). Split: `src/browser.js` (launch/cache/pacing/block detect), `src/parse.js` (DOM extraction), `src/render.js`, `bin/amazon-read.js` (arg parsing).
- Commands: `search "<q>" [--max N]` -> ASIN, title, price, rating, review count, Prime/delivery text, URL. `item <ASIN|url>` -> title, price, availability, delivery, rating, key bullets, variants, main image URL. `list <public wishlist url>` -> items. Flags: `--json`, `--cache-ttl N` (default 3600), `--refresh`, `--no-cache`.
- Hard rules: read-only (never sign in, add to cart/list, click buy/forms); 3-6 s random delay between page loads; cap 20 pages/run; on CAPTCHA / robot check / sign-in wall (`/errors/validateCaptcha`, "Enter the characters", "Type the characters", `ap/signin` redirect, 503 dog page) stop immediately, print `amazon-read: BLOCKED (<reason>)` to stderr, exit code 3. Never solve/bypass; stealth only what reddit-browser does (strip HeadlessChrome UA, webdriver flag). Headless, no visible window.
- Cache: sha1(key) JSON files in `.cache/amazon-cache`, TTL like reddit-read, never cache block pages.
- Out of scope: login, cart, proxies, CAPTCHA handling, retries beyond one.
- Acceptance / Verification: `npm i puppeteer-core`; real `search "usb c cable"`, `item` on a returned ASIN, and a blocked-path test (detector fed a captcha HTML fixture -> exit code 3; do not try to provoke a real challenge). Report what came back and whether Amazon challenged. Fast gate: `node --check` + the fixture test.
- Validation: none (new tool; checked by the live run above).
- Commit locally on main; no push. Don't run /onboard.
