# Decisions

- 2026-12-09: Signed-out browsing only (owner ask: safest way to get Amazon info). The profile never logs in; the tool never adds to cart, clicks buy or submits forms.
- 2026-12-09: Block means stop. Captcha / robot check / sign-in wall / 503 aborts with exit 3; no solving, no retry, no bypass.
- 2026-12-09: Real Chrome via puppeteer-core (not plain HTTP) for a genuine TLS/JS fingerprint, same approach as the Reddit reader. Stealth limited to UA and webdriver.
- 2026-12-09: Prototype mode: no proxies, no retries, no hardening beyond pacing and the page cap.
- 2026-12-09: `--via-pia` egress. The reader's own Chrome for Testing build (pinned 160.0.8195.19, SHA256-pinned, `scripts/chrome/fetch-chrome.ps1`) lives at `C:\Tools\amazon-reader-chrome\chrome.exe`, a stable path for PIA's split-tunnel rule; the owner's Chrome stays off the VPN and `--via-pia` refuses it. Separate profile `.cache/amazon-profile-pia` so home-IP cookies do not carry over.
- 2026-12-09: One PIA region per run, `us-chicago` by default. `src/egress.js` refuses (exit 4) unless connectionstate is Connected, region matches and the dedicated Chrome's public IP differs from the home IP. Checked before launch and before every page load. Code only runs `piactl get`; never connects, logs in or sets a region (a test greps for it). On a block or egress loss: stop, never hop servers.
- 2026-12-29: The region is configurable with `AMAZON_PIA_REGION`. The PIA split-tunnel rule is added by hand once; the script that wrote it depended on a private repo and was removed.
- 2026-12-09: Home IP is learned by Node (not on the VPN rule) from api.ipify.org, cached a day in `.cache/home-ip`, and never printed; reasons never contain an IP.
