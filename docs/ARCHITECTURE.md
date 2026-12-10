# Architecture

`bin/amazon-read.js` parses args and calls `src/commands.js`. Each command checks the TTL cache
(`sha1(key)` JSON in `.cache/amazon-cache`); on a miss it opens one `Session` (`src/browser.js`):
installed Chrome, headless, dedicated signed-out profile, UA stripped of "HeadlessChrome", webdriver
flag hidden. `Session.load` paces page loads 3-6 s apart, caps at 20 pages, navigates, runs
`detectBlock` (URL, status, HTML) and throws `BlockedError` on a challenge, otherwise evaluates an
extractor from `src/parse.js` in the page. Results are cached (never block pages, since they throw
first) and rendered by `src/render.js`. A `BlockedError` becomes `amazon-read: BLOCKED (<reason>)` on
stderr and exit code 3. Modeled on `~/.claude/scripts/reddit-read.js` / `reddit-browser.js`.
