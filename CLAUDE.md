# amazon-reader

Node CLI (`bin/amazon-read.js`). Layout in `STRUCTURE.md`; traps in `docs/GOTCHAS.md`.

- Fast gate: `npm run lint`, `npm run format:check`, `npm run check:unused`, `npm test`.
- Read-only and signed-out: never log in, add to cart or submit forms. On a block, stop (exit 3); never retry or solve.
- Do not provoke real captchas to test; use `tests/fixtures`.
- `--via-pia`: exit 4 = not on PIA; stop. Code never runs `piactl set/connect/login` (a test enforces it); PIA settings are shared with ~/projects/work-project.
- Work items: Docket (see `AGENTS.md`).
