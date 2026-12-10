# Structure

Read-only, signed-out Amazon reader CLI (Node, puppeteer-core, installed Chrome).

## Layout

- `bin/` - CLI entry (`amazon-read.js`): arg parsing, exit codes, output.
- `src/` - tool code: `commands.js` (search/item/list + cache wrapper), `browser.js` (Chrome launch, pacing, page cap, cache files), `detect.js` (pure block detector), `parse.js` (in-page DOM extractors), `render.js` (markdown output).
- `src/script-run/` - `script-run.mjs` 1.1.0 from `~/.claude/templates/scripts` (verbatim, logs/final-status helper for Node scripts) and its test.
- `scripts/owner/` - PowerShell owner-step plumbing (`owner-run.ps1` 1.0.0, example step, test), copied from the template.
- `tests/` - `node --test` suites; `tests/fixtures/` holds captcha / normal HTML for the detector.
- `docs/` - living docs; `docs/plans/` plans; `docs/items/` Docket (via `dk` only).
- `.cache/` (gitignored) - `amazon-profile/` signed-out Chrome profile, `amazon-cache/` TTL JSON cache.
