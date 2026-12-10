"use strict";
/** The three read commands: cache lookup, one browser session, extraction. */

// Module objects (not destructured) so tests can stub piactl and the cache.
const browser = require("./browser");
const egress = require("./egress");
const { assertSearchResults } = require("./detect");
const { extractSearch, extractItem, extractList } = require("./parse");

const BASE = "https://www.amazon.com";

/** --via-pia refuses before the cache too, and home / pia results never share cache entries. */
async function cached(baseKey, opts, fetcher) {
  if (opts.viaPia) egress.checkPiaState();
  const key = `${opts.viaPia ? "pia" : "home"}|${baseKey}`;
  const ttl = Math.max(0, opts.cacheTtl);
  if (!opts.noCache && !opts.refresh && ttl > 0) {
    const hit = browser.readCache(key, ttl);
    if (hit) return hit.data;
  }
  const session = await browser.openSession({
    viaPia: opts.viaPia,
    dumpName: opts.dumpHtml ? baseKey.split("|")[0] : undefined,
  });
  try {
    const data = await fetcher(session);
    if (!opts.noCache) browser.writeCache(key, data);
    return data;
  } finally {
    await session.close();
  }
}

const search = (q, opts) =>
  cached(`search|${q}|${opts.max}`, opts, async (s) => {
    const items = await s.load(`${BASE}/s?k=${encodeURIComponent(q)}`, extractSearch, opts.max);
    assertSearchResults(items, s.lastHtml);
    return items;
  });

function itemUrl(target) {
  if (/^[A-Z0-9]{10}$/i.test(target)) return `${BASE}/dp/${target.toUpperCase()}`;
  if (/^https:\/\/([a-z.]*\.)?amazon\.[a-z.]+\//i.test(target)) return target;
  throw new Error(`not an ASIN or Amazon URL: ${target}`);
}

const item = (target, opts) =>
  cached(`item|${itemUrl(target)}`, opts, (s) => s.load(itemUrl(target), extractItem));

const list = (url, opts) => cached(`list|${url}`, opts, (s) => s.load(itemUrl(url), extractList));

module.exports = { search, item, list };
