"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { evaluateEgress, piaRegion, DEFAULT_PIA_REGION } = require("../src/egress");
const { piaChrome } = require("../src/browser");

const ROOT = path.join(__dirname, "..");
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "egress-cases.json")));

for (const c of cases) {
  test(`egress: ${c.name}`, () => {
    const reason = evaluateEgress(c.facts);
    if (c.ok) assert.strictEqual(reason, null);
    else {
      assert.ok(reason, "expected a refusal");
      for (const ip of [c.facts.publicIp, c.facts.homeIp].filter(Boolean)) {
        assert.ok(!reason.includes(ip), "reason must never contain an IP");
      }
    }
  });
}

test("PIA region defaults to us-chicago and AMAZON_PIA_REGION overrides it", () => {
  assert.strictEqual(DEFAULT_PIA_REGION, "us-chicago");
  assert.strictEqual(piaRegion({}), "us-chicago");
  assert.strictEqual(piaRegion({ AMAZON_PIA_REGION: "us-texas" }), "us-texas");
});

test("--via-pia refuses the owner's Chrome", () => {
  const owner = "C:/Program Files/Google/Chrome/Application/chrome.exe";
  assert.throws(() => piaChrome({ AMAZON_CHROME_PATH: owner }), /refuses the owner's Chrome/);
  assert.throws(() => piaChrome({ AMAZON_CHROME_PATH: "C:/nope/chrome.exe" }), /not found/);
});

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(p);
    return /\.(js|mjs|ps1)$/.test(e.name) ? [p] : [];
  });
}

test("no code changes the PIA region or connection", () => {
  const forbidden = [
    /piactl\S*["']?\s+(set|connect|disconnect|login)\b/i,
    /\bset\s+region\b/i,
    /\[\s*["'](set|connect|disconnect|login)["']/i,
  ];
  for (const dir of ["src", "bin", "scripts"]) {
    for (const file of sourceFiles(path.join(ROOT, dir))) {
      const text = fs.readFileSync(file, "utf8");
      for (const re of forbidden) {
        assert.ok(!re.test(text), `${path.relative(ROOT, file)} matches ${re}`);
      }
    }
  }
});
