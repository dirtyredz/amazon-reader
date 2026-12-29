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

## Through a VPN (`--via-pia`)

Optional, Windows with Private Internet Access (PIA). The reader uses its own Chrome so your everyday Chrome stays off the VPN.

1. `powershell -File scripts/chrome/fetch-chrome.ps1` installs the pinned Chrome.
2. Once, add `C:\Tools\amazon-reader-chrome\chrome.exe` to PIA's split tunnel as "Only VPN" (PIA settings, Split Tunnel).
3. Connect PIA to the expected region, then run with `--via-pia` (or `AMAZON_VIA_PIA=1`).

The expected region is `us-chicago`; set `AMAZON_PIA_REGION` to another id from `piactl get regions`. The tool never connects PIA or changes its region: if PIA is down, on another region or the dedicated Chrome shows your home IP, it exits 4.

Gate: `npm run lint && npm run format:check && npm run check:unused && npm test`.
