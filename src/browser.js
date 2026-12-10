"use strict";
/**
 * Browser lifecycle, pacing, cache and page loading. Signed-out only: the dedicated
 * profile never holds an Amazon login and nothing here clicks or submits anything.
 */

const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const puppeteer = require("puppeteer-core");
const { detectBlock, BlockedError } = require("./detect");

const ROOT = path.join(__dirname, "..");
const PROFILE_DIR = path.join(ROOT, ".cache", "amazon-profile");
const CACHE_DIR = path.join(ROOT, ".cache", "amazon-cache");
const MAX_PAGES = 20;

const CHROME_CANDIDATES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe"),
];

function findChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  for (const c of CHROME_CANDIDATES) if (c && fs.existsSync(c)) return c;
  throw new Error("Could not find chrome.exe - set CHROME_PATH to your Chrome executable.");
}

async function launch() {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    userDataDir: PROFILE_DIR,
    headless: true,
    args: [
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-blink-features=AutomationControlled",
    ],
    defaultViewport: { width: 1280, height: 900 },
  });
  const page = (await browser.pages())[0] || (await browser.newPage());
  const ua = (await browser.userAgent()).replace(/HeadlessChrome/g, "Chrome");
  await page.setUserAgent(ua);
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => undefined });
  });
  return { browser, page };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jitter = () => 3000 + Math.floor(Math.random() * 3000);

/** A browsing session: paces page loads (3-6 s apart), caps pages, stops on any block. */
class Session {
  constructor({ browser, page }) {
    this.browser = browser;
    this.page = page;
    this.loads = 0;
  }

  /** Loads a URL and returns the page's HTML-derived extraction via `extract`. */
  async load(url, extract, ...args) {
    if (this.loads >= MAX_PAGES) throw new Error(`page cap (${MAX_PAGES}) reached`);
    if (this.loads > 0) await sleep(jitter());
    this.loads++;
    const res = await this.page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    const html = await this.page.content();
    const reason = detectBlock({ url: this.page.url(), status: res ? res.status() : 200, html });
    if (reason) throw new BlockedError(reason);
    return this.page.evaluate(extract, ...args);
  }

  close() {
    return this.browser.close();
  }
}

async function openSession() {
  return new Session(await launch());
}

// ----------------------------------------------------------------------- cache

function cacheFile(key) {
  const hash = crypto.createHash("sha1").update(String(key).trim().toLowerCase()).digest("hex");
  return path.join(CACHE_DIR, `${hash}.json`);
}

function readCache(key, ttlSec) {
  try {
    const c = JSON.parse(fs.readFileSync(cacheFile(key), "utf8"));
    const age = Date.now() - (c.fetched_at || 0);
    if (age <= ttlSec * 1000) return { data: c.data, ageMs: age };
  } catch {
    /* miss */
  }
  return null;
}

function writeCache(key, data) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(cacheFile(key), JSON.stringify({ fetched_at: Date.now(), data }));
  } catch {
    /* best-effort */
  }
}

module.exports = { openSession, readCache, writeCache };
