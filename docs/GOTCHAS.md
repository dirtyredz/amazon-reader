# Gotchas

- Amazon markup shifts; extractors in `src/parse.js` are selector-based and may need updating. Results mix sponsored items (flagged).
- `#availability` embeds a JSON blob inside its text; the extractor strips it.
- `.cache/` holds the Chrome profile; a stale lock from a killed run can block launch (delete `.cache/amazon-profile/Singleton*`).
- Item-page text is cached for an hour by default; use `--refresh` after changing extractors.
- Never provoke a real CAPTCHA when testing; the blocked path is covered by fixtures.
