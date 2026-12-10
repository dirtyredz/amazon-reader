# Features

- `amazon-read search "<q>" [--max N]` - ASIN, title, price, rating, review count, Prime, delivery, URL (sponsored flagged).
- `amazon-read item <ASIN|url>` - title, price, availability, delivery, rating, bullets, variants, main image.
- `amazon-read list <public wishlist url>` - items (selectors untested against a live list).
- Flags: `--json`, `--cache-ttl N` (default 3600), `--refresh`, `--no-cache`.
- Exit codes: 0 ok, 1 error, 2 usage, 3 blocked.
