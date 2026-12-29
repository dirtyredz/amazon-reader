"use strict";
/**
 * PIA egress guard for `--via-pia`: the dedicated Chrome must leave through PIA on the one configured
 * region (AMAZON_PIA_REGION), or the run stops (exit 4). Read-only towards PIA: it only runs `piactl get`; it never
 * connects, logs in or changes the region. The home IP is cached in .cache and never printed.
 */

const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");

const DEFAULT_PIA_REGION = "us-chicago";
const PIACTL = "C:/Program Files/Private Internet Access/piactl.exe";
const IP_ECHO = "https://api.ipify.org/?format=text";
const HOME_IP_FILE = path.join(__dirname, "..", ".cache", "home-ip");
const HOME_IP_MAX_AGE_MS = 24 * 3600 * 1000;

class EgressError extends Error {
  constructor(reason) {
    super(`not on PIA: ${reason}`);
    this.reason = reason;
  }
}

/** `expectedRegion` is a `piactl get regions` id; unset means the default. */
function piaReason({ connectionState, region, expectedRegion }) {
  if (connectionState !== "Connected")
    return `PIA connectionstate is ${connectionState || "unknown"}`;
  const expected = expectedRegion || DEFAULT_PIA_REGION;
  if (region !== expected) return `PIA region is ${region || "unknown"}, expected ${expected}`;
  return null;
}

/** Pure decision: null when egress is on PIA, else a reason that never contains an IP. */
function evaluateEgress({ connectionState, region, expectedRegion, publicIp, homeIp }) {
  const pia = piaReason({ connectionState, region, expectedRegion });
  if (pia) return pia;
  if (!publicIp) return "no public IP from the dedicated Chrome";
  if (!homeIp) return "home IP unknown";
  if (publicIp === homeIp) return "Chrome egress equals the home IP";
  return null;
}

function piactlGet(key) {
  try {
    return execFileSync(PIACTL, ["get", key], { encoding: "utf8", timeout: 10000 }).trim();
  } catch {
    return "";
  }
}

const piaState = () => ({
  connectionState: piactlGet("connectionstate"),
  region: piactlGet("region"),
  expectedRegion: process.env.AMAZON_PIA_REGION,
});

/** Home IP via Node (not on the VPN rule), cached for a day in .cache/home-ip. */
async function homeIp() {
  try {
    if (Date.now() - fs.statSync(HOME_IP_FILE).mtimeMs < HOME_IP_MAX_AGE_MS) {
      return fs.readFileSync(HOME_IP_FILE, "utf8").trim();
    }
  } catch {
    /* no cache yet */
  }
  try {
    const ip = (await (await fetch(IP_ECHO)).text()).trim();
    fs.mkdirSync(path.dirname(HOME_IP_FILE), { recursive: true });
    fs.writeFileSync(HOME_IP_FILE, ip);
    return ip;
  } catch {
    return "";
  }
}

async function chromeIp(browser) {
  const page = await browser.newPage();
  try {
    await page.goto(IP_ECHO, { waitUntil: "domcontentloaded", timeout: 20000 });
    return (await page.evaluate(() => document.body.innerText)).trim();
  } catch {
    return "";
  } finally {
    await page.close();
  }
}

function throwIf(reason) {
  if (reason) throw new EgressError(reason);
}

/** Before launching Chrome: PIA connected on the configured region. */
function checkPiaState() {
  throwIf(piaReason(piaState()));
}

/** Before each page load: PIA state plus the dedicated Chrome's public IP differs from home. */
async function checkEgress(browser) {
  const state = piaState();
  throwIf(piaReason(state));
  throwIf(evaluateEgress({ ...state, publicIp: await chromeIp(browser), homeIp: await homeIp() }));
}

module.exports = {
  EgressError,
  evaluateEgress,
  checkPiaState,
  checkEgress,
};
