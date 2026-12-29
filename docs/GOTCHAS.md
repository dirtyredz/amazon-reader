# Gotchas

- Amazon markup shifts; extractors in `src/parse.js` are selector-based and may need updating. Results mix sponsored items (flagged).
- `#availability` embeds a JSON blob inside its text; the extractor strips it.
- `.cache/` holds the Chrome profile; a stale lock from a killed run can block launch (delete `.cache/amazon-profile/Singleton*`).
- Item-page text is cached for an hour by default; use `--refresh` after changing extractors.
- Never provoke a real CAPTCHA when testing; the blocked path is covered by fixtures.
- Chrome for Testing outside Program Files needs read/execute for the AppContainer SIDs (`S-1-15-2-1`, `S-1-15-2-2`) or the sandbox cannot read chrome.exe, the network service crashes and puppeteer times out waiting for the WS endpoint. `fetch-chrome.ps1` grants them. CfT binaries are not Authenticode-signed; the pinned SHA256 is the integrity check.
- PIA flaps every 2-5 min on this machine and is kept Disconnected; `--via-pia` exits 4 when it is down (Only-VPN rule = no network for the dedicated Chrome, the safe failure). Connect PIA yourself before a `--via-pia` run.
- `--via-pia` needs a one-time manual rule: add `C:\Tools\amazon-reader-chrome\chrome.exe` to PIA's split tunnel as "Only VPN" (PIA settings, Split Tunnel). Without it the dedicated Chrome shows the home IP and the run exits 4.
