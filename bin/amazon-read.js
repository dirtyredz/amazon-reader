#!/usr/bin/env node
"use strict";
/**
 * amazon-read - read-only, signed-out Amazon lookups through installed Chrome.
 *
 *   amazon-read search "<query>" [--max N]
 *   amazon-read item <ASIN|url>
 *   amazon-read list <public wishlist url>
 *
 * Flags: --json  --cache-ttl N (default 3600)  --refresh  --no-cache
 *        --dump-html: write each live page's raw HTML to .tmp/dump-<command>-<ts>.html
 *        --via-pia (or AMAZON_VIA_PIA=1): dedicated Chrome through PIA, egress-checked per page
 *        (region AMAZON_PIA_REGION, default us-chicago)
 * Exit codes: 0 ok, 1 error, 2 usage, 3 BLOCKED (captcha / sign-in wall / search page with no result nodes; never retried),
 *             4 not on PIA (--via-pia egress check failed; never reconnected or re-routed).
 */

const commands = require("../src/commands");
const render = require("../src/render");
const { BlockedError } = require("../src/detect");
const { EgressError } = require("../src/egress");

function parseArgs(argv) {
  const opts = {
    max: 10,
    cacheTtl: 3600,
    json: false,
    refresh: false,
    noCache: false,
    dumpHtml: false,
    viaPia: process.env.AMAZON_VIA_PIA === "1",
  };
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") opts.json = true;
    else if (a === "--refresh") opts.refresh = true;
    else if (a === "--no-cache") opts.noCache = true;
    else if (a === "--dump-html") opts.dumpHtml = true;
    else if (a === "--via-pia") opts.viaPia = true;
    else if (a === "--max") opts.max = Number(argv[++i]);
    else if (a === "--cache-ttl") opts.cacheTtl = Number(argv[++i]);
    else if (a.startsWith("--")) usage(`unknown flag ${a}`);
    else pos.push(a);
  }
  if (!Number.isFinite(opts.max) || !Number.isFinite(opts.cacheTtl)) usage("bad number");
  return { cmd: pos[0], arg: pos.slice(1).join(" "), opts };
}

function usage(msg) {
  console.error(
    `amazon-read: ${msg}\nusage: amazon-read search "<q>" [--max N] | item <ASIN|url> | list <url>`,
  );
  process.exit(2);
}

async function main() {
  const { cmd, arg, opts } = parseArgs(process.argv.slice(2));
  if (!["search", "item", "list"].includes(cmd) || !arg) usage("need a command and argument");
  const data = await commands[cmd](arg, opts);
  if (opts.json) console.log(JSON.stringify(data, null, 2));
  else if (cmd === "search") console.log(render.renderSearch(arg, data));
  else if (cmd === "item") console.log(render.renderItem(data));
  else console.log(render.renderList(arg, data));
}

main().catch((e) => {
  if (e instanceof BlockedError) {
    console.error(`amazon-read: BLOCKED (${e.reason})`);
    process.exit(3);
  }
  if (e instanceof EgressError) {
    console.error(`amazon-read: ${e.message}`);
    process.exit(4);
  }
  console.error(`amazon-read: ${e.message}`);
  process.exit(1);
});
