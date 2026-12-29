# Features

- `--dump-html`: writes each live page's raw HTML to `.tmp/dump-<command>-<timestamp>.html` (path on stderr) so selectors can be checked against a real page.
- A search that parses zero results on a page that is not Amazon's own "no results" page exits 3 (`BLOCKED (unparseable: no result nodes)`), never "0 results" with exit 0.
- `amazon-read search "<q>" [--max N]` - ASIN, title, price, rating, review count, Prime, delivery, URL (sponsored flagged).
- `amazon-read item <ASIN|url>` - title, price, availability, delivery, rating, bullets, variants, main image.
- `amazon-read list <public wishlist url>` - items (selectors untested against a live list).
- Flags: `--json`, `--cache-ttl N` (default 3600), `--refresh`, `--no-cache`.
- Exit codes: 0 ok, 1 error, 2 usage, 3 blocked, 4 not on PIA (`--via-pia`).
- `--via-pia` (or `AMAZON_VIA_PIA=1`): runs the dedicated Chrome through PIA (region `us-chicago`, or `AMAZON_PIA_REGION`), egress-checked before every page; exit 4 "not on PIA" otherwise.
- `scripts/compare/block-rate.ps1`: up to 5 searches per leg (pia, home), each leg stops at its first block; prints a table.
