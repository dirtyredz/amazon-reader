# Decisions

- 2026-12-09: Signed-out browsing only (owner ask: safest way to get Amazon info). The profile never logs in; the tool never adds to cart, clicks buy or submits forms.
- 2026-12-09: Block means stop. Captcha / robot check / sign-in wall / 503 aborts with exit 3; no solving, no retry, no bypass.
- 2026-12-09: Real Chrome via puppeteer-core (not plain HTTP) for a genuine TLS/JS fingerprint, same approach as the Reddit reader. Stealth limited to UA and webdriver.
- 2026-12-09: Prototype mode: no proxies, no retries, no hardening beyond pacing and the page cap.
