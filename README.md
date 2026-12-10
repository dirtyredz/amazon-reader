# amazon-reader

Read-only, signed-out Amazon lookups for agents, driven through your installed Chrome (headless, dedicated profile, never logged in). Same idea as the Reddit reader in `~/.claude/scripts`.

## Quick start

```
npm install
node bin/amazon-read.js search "usb c cable" --max 5
node bin/amazon-read.js item B088NRLMPV
node bin/amazon-read.js list <public wishlist url>
```

Flags: `--json`, `--cache-ttl N` (default 3600), `--refresh`, `--no-cache`. Set `CHROME_PATH` if Chrome is not in a standard location.

If Amazon shows a captcha or sign-in wall the tool stops, prints `amazon-read: BLOCKED (<reason>)` to stderr and exits 3. It never retries or tries to get past it.

Gate: `npm run lint && npm run format:check && npm run check:unused && npm test`.
