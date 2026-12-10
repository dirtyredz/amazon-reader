# Structure

Read-only, signed-out Amazon reader CLI (Node, puppeteer-core, installed Chrome).

## Layout

- `bin/` - CLI entry (`amazon-read.js`): arg parsing, exit codes, output.
- `src/` - tool code: `commands.js` (search/item/list + cache wrapper), `browser.js` (Chrome launch, pacing, page cap, cache files), `detect.js` (pure block detector), `egress.js` (`--via-pia` guard: piactl state, fixed region, public IP vs home IP), `parse.js` (in-page DOM extractors), `render.js` (markdown output).
- `src/script-run/` - `script-run.mjs` 1.1.0 from `~/.claude/templates/scripts` (verbatim, logs/final-status helper for Node scripts) and its test.
- `scripts/owner/` - PowerShell owner-step plumbing (`owner-run.ps1` 1.0.0, example step, test), copied from the template.
- `scripts/chrome/` - `fetch-chrome.ps1`: installs the pinned, SHA256-checked Chrome for Testing to `C:\Tools\amazon-reader-chrome`.
- `scripts/vpn/` - `add-pia-rule.ps1`: unions that exe into PIA's split-tunnel rules via work-project's `apply-pia-settings.ps1` (one UAC).
- `scripts/compare/` - `block-rate.ps1`: home vs PIA block-rate table from a few real searches.
- `tests/` - `node --test` suites; `tests/fixtures/` holds captcha / normal HTML for the detector and egress-guard cases.
- `docs/` - living docs; `docs/plans/` plans; `docs/items/` Docket (via `dk` only).
- `.cache/` (gitignored) - `amazon-profile/` signed-out Chrome profile, `amazon-profile-pia/` the same for `--via-pia`, `amazon-cache/` TTL JSON cache, `home-ip` (egress guard, never printed).
