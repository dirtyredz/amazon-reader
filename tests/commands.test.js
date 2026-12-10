"use strict";
const test = require("node:test");
const assert = require("node:assert");
const browser = require("../src/browser");
const egress = require("../src/egress");
const commands = require("../src/commands");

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
