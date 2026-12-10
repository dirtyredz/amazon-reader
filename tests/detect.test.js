"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { detectBlock } = require("../src/detect");

const fx = (n) => fs.readFileSync(path.join(__dirname, "fixtures", n), "utf8");

test("captcha page is blocked", () => {
  assert.ok(detectBlock({ html: fx("captcha.html") }));
});

test("normal results page is not blocked", () => {
  assert.strictEqual(
    detectBlock({ html: fx("ok.html"), url: "https://www.amazon.com/s?k=x" }),
    null,
  );
});

test("sign-in redirect and 503 are blocked", () => {
  assert.ok(detectBlock({ url: "https://www.amazon.com/ap/signin?x=1" }));
  assert.ok(detectBlock({ status: 503 }));
});

test("CLI exits 2 on bad usage", () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, "..", "bin", "amazon-read.js")]);
  assert.strictEqual(r.status, 2);
});

test("blocked run exits 3 with BLOCKED message", () => {
  const stub = `
    const { BlockedError } = require(${JSON.stringify(path.join(__dirname, "..", "src", "detect.js"))});
    require(${JSON.stringify(path.join(__dirname, "..", "src", "commands.js"))}).search = async () => { throw new BlockedError("captcha form"); };
    process.argv.push("amazon-read", "search", "x");
    require(${JSON.stringify(path.join(__dirname, "..", "bin", "amazon-read.js"))});
  `;
  const r = spawnSync(process.execPath, ["-e", stub], { encoding: "utf8" });
  assert.strictEqual(r.status, 3);
  assert.match(r.stderr, /amazon-read: BLOCKED \(captcha form\)/);
});
