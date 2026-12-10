# Architecture

`bin/amazon-read.js` parses args and calls `src/commands.js`. Each command checks the TTL cache
(`sha1(key)` JSON in `.cache/amazon-cache`); on a miss it opens one `Session` (`src/browser.js`):
installed Chrome, headless, dedicated signed-out profile, UA stripped of "HeadlessChrome", webdriver
flag hidden. `Session.load` paces page loads 3-6 s apart, caps at 20 pages, navigates, runs
`detectBlock` (URL, status, HTML) and throws `BlockedError` on a challenge, otherwise evaluates an
extractor from `src/parse.js` in the page. Results are cached (never block pages, since they throw
first) and rendered by `src/render.js`. A `BlockedError` becomes `amazon-read: BLOCKED (<reason>)` on
stderr and exit code 3. Modeled on `~/.claude/scripts/reddit-read.js` / `reddit-browser.js`.

With `--via-pia`, `openSession` first checks `piactl get connectionstate/region` (`src/egress.js`),
then launches the dedicated Chrome (`C:\Tools\amazon-reader-chrome\chrome.exe`, matched by PIA's
Only-VPN split-tunnel rule) on its own profile. Before every page load the session opens a tab to an
IP echo and compares it with the home IP (learned by Node, which bypasses the VPN); any mismatch
throws `EgressError` -> exit 4. PIA settings are shared with ~/projects/work-project; this repo only
adds its exe to the rule list through work-project's `apply-pia-settings.ps1`.
