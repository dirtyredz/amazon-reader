"use strict";
/** Block detection: pure, so it can be tested against fixtures without Amazon. */

const SIGNALS = [
  [/\/errors\/validateCaptcha/i, "captcha form"],
  [/Enter the characters you see below/i, "robot check (enter the characters)"],
  [/Type the characters you see in this image/i, "robot check (type the characters)"],
  [/Sorry, we just need to make sure you're not a robot/i, "robot check"],
  [/api-services-support@amazon\.com/i, "automated access notice"],
  [/To discuss automated access to Amazon data/i, "automated access notice"],
  [/Sorry! Something went wrong on our end/i, "503 dog page"],
];

/** Returns a reason string when the page is a challenge / sign-in wall / error page, else null. */
function detectBlock({ url = "", status = 200, html = "" }) {
  if (/\/ap\/signin|\/ap\/challenge|\/ap\/cvf/i.test(url)) return "sign-in wall";
  if (status === 503) return "HTTP 503";
  for (const [re, reason] of SIGNALS) if (re.test(html)) return reason;
  return null;
}

const NO_RESULTS = /did not match any products|No results for/i;

/** A search that parsed zero items is only legitimate on Amazon's own no-results page. */
function assertSearchResults(items, html) {
  if (items.length === 0 && !NO_RESULTS.test(html)) {
    throw new BlockedError("unparseable: no result nodes");
  }
}

class BlockedError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

module.exports = { detectBlock, assertSearchResults, BlockedError };
