"use strict";
/** The three read commands: cache lookup, one browser session, extraction. */

const { openSession, readCache, writeCache } = require("./browser");
const { extractSearch, extractItem, extractList } = require("./parse");

const BASE = "https://www.amazon.com";

async function cached(key, opts, fetcher) {
  const ttl = Math.max(0, opts.cacheTtl);
  if (!opts.noCache && !opts.refresh && ttl > 0) {
    const hit = readCache(key, ttl);
    if (hit) return hit.data;
  }
  const session = await openSession({ viaPia: opts.viaPia });
  try {
    const data = await fetcher(session);
    if (!opts.noCache) writeCache(key, data);
    return data;
  } finally {
    await session.close();
  }
}

const search = (q, opts) =>
  cached(`search|${q}|${opts.max}`, opts, (s) =>
    s.load(`${BASE}/s?k=${encodeURIComponent(q)}`, extractSearch, opts.max),
  );

function itemUrl(target) {
  if (/^[A-Z0-9]{10}$/i.test(target)) return `${BASE}/dp/${target.toUpperCase()}`;
  if (/^https:\/\/([a-z.]*\.)?amazon\.[a-z.]+\//i.test(target)) return target;
  throw new Error(`not an ASIN or Amazon URL: ${target}`);
}

const item = (target, opts) =>
  cached(`item|${itemUrl(target)}`, opts, (s) => s.load(itemUrl(target), extractItem));

const list = (url, opts) => cached(`list|${url}`, opts, (s) => s.load(itemUrl(url), extractList));

module.exports = { search, item, list };
