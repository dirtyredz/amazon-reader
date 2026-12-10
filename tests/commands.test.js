"use strict";
const test = require("node:test");
const assert = require("node:assert");
const browser = require("../src/browser");
const egress = require("../src/egress");
const commands = require("../src/commands");
const { BlockedError } = require("../src/detect");

const OPTS = { max: 5, cacheTtl: 3600, noCache: false, refresh: false };

function stub(t, obj, name, fn) {
  const orig = obj[name];
  obj[name] = fn;
  t.after(() => (obj[name] = orig));
}

test("--via-pia with PIA disconnected refuses before any cache read", async (t) => {
  let reads = 0;
  stub(t, browser, "readCache", () => (reads++, { data: ["cached home result"] }));
  stub(t, browser, "openSession", () => assert.fail("must not open a browser"));
  stub(t, egress, "checkPiaState", () => {
    throw new egress.EgressError("PIA connectionstate is Disconnected");
  });
  await assert.rejects(
    commands.search("usb c cable", { ...OPTS, viaPia: true }),
    egress.EgressError,
  );
  assert.strictEqual(reads, 0);
});

test("cache keys differ between home and --via-pia", async (t) => {
  const keys = [];
  stub(t, browser, "readCache", (key) => (keys.push(key), { data: [] }));
  stub(t, egress, "checkPiaState", () => {});
  await commands.search("usb c cable", { ...OPTS, viaPia: false });
  await commands.search("usb c cable", { ...OPTS, viaPia: true });
  assert.strictEqual(keys.length, 2);
  assert.notStrictEqual(keys[0], keys[1]);
});

const fs = require("fs");
const path = require("path");
const fx = (n) => fs.readFileSync(path.join(__dirname, "fixtures", n), "utf8");

function fakeSession(html, items) {
  return { lastHtml: html, load: async () => items, close: async () => {} };
}

test("search with zero result nodes on an unrecognised page is BLOCKED", async (t) => {
  stub(t, browser, "openSession", async () => fakeSession(fx("no-nodes.html"), []));
  stub(t, browser, "writeCache", () => assert.fail("must not cache"));
  await assert.rejects(
    commands.search("q", { ...OPTS, noCache: true }),
    (e) => e instanceof BlockedError && e.reason === "unparseable: no result nodes",
  );
});

test("search on a genuine no-results page returns an empty list", async (t) => {
  stub(t, browser, "openSession", async () => fakeSession(fx("no-results.html"), []));
  assert.deepStrictEqual(await commands.search("q", { ...OPTS, noCache: true }), []);
});

test("--dump-html writes the page to .tmp and returns the path", (t) => {
  stub(t, console, "error", () => {});
  const file = browser.dumpHtml("search", "<html>x</html>");
  t.after(() => fs.rmSync(file, { force: true }));
  assert.match(path.basename(file), /^dump-search-\d+\.html$/);
  assert.strictEqual(fs.readFileSync(file, "utf8"), "<html>x</html>");
});
