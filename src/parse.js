"use strict";
/**
 * In-page DOM extractors. Each is serialised into the page by puppeteer, so it must be
 * fully self-contained (no closures over module scope).
 */

function extractSearch(max) {
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
  const out = [];
  for (const el of document.querySelectorAll(
    'div[data-component-type="s-search-result"][data-asin]',
  )) {
    const asin = el.getAttribute("data-asin");
    if (!asin) continue;
    const title =
      txt(el.querySelector("h2 span")) || el.querySelector("h2")?.getAttribute("aria-label") || "";
    const sponsored = /sponsored/i.test(
      txt(el.querySelector(".puis-sponsored-label-text, [aria-label='Sponsored']")),
    );
    const rating = txt(
      el.querySelector("[aria-label*='out of 5'] .a-icon-alt, .a-icon-star-small .a-icon-alt"),
    );
    const reviews = txt(
      el.querySelector(
        "a[href*='customerReviews'] span, [aria-label$='ratings'], [aria-label$='rating']",
      ),
    );
    out.push({
      asin,
      title,
      price: txt(el.querySelector(".a-price:not(.a-text-price) .a-offscreen")),
      rating: rating.replace(/ out of 5 stars?/i, ""),
      reviews: reviews.replace(/[()]/g, ""),
      prime: !!el.querySelector(".a-icon-prime, [aria-label*='Prime']"),
      delivery: txt(el.querySelector("[data-cy='delivery-recipe']"))
        .split(/Or fastest/)[0]
        .trim(),
      sponsored,
      url: `https://www.amazon.com/dp/${asin}`,
    });
    if (out.length >= max) break;
  }
  return out;
}

function extractItem() {
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
  const asin = (location.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i) || [])[1] || "";
  const bullets = [...document.querySelectorAll("#feature-bullets li span.a-list-item")]
    .map(txt)
    .filter(Boolean)
    .slice(0, 8);
  const variants = [
    ...document.querySelectorAll(
      "#twister [id^='variation_'] li[title], #twister .a-button-text img[alt]",
    ),
  ]
    .map((el) => el.getAttribute("title") || el.getAttribute("alt") || "")
    .map((s) => s.replace(/^Click to select\s*/i, "").trim())
    .filter(Boolean);
  const img = document.querySelector("#landingImage, #imgBlkFront");
  return {
    asin,
    title: txt(document.querySelector("#productTitle")),
    price: txt(
      document.querySelector(
        "#corePrice_feature_div .a-offscreen, #corePriceDisplay_desktop_feature_div .a-offscreen, .a-price .a-offscreen",
      ),
    ),
    availability: txt(document.querySelector("#availability")).replace(/{.*$/, "").trim(),
    delivery: txt(
      document.querySelector("#mir-layout-DELIVERY_BLOCK, #deliveryBlockMessage"),
    ).slice(0, 200),
    rating: txt(document.querySelector("#acrPopover .a-icon-alt")).replace(/ out of 5 stars?/i, ""),
    reviews: txt(document.querySelector("#acrCustomerReviewText")).replace(/[()]/g, ""),
    bullets,
    variants: [...new Set(variants)],
    image: img ? img.getAttribute("data-old-hires") || img.src : "",
    url: asin ? `https://www.amazon.com/dp/${asin}` : location.href,
  };
}

function extractList() {
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
  return [...document.querySelectorAll("li[data-itemid], li[data-id]")].map((el) => {
    const link = el.querySelector("a[id^='itemName_'], h2 a, a[href*='/dp/']");
    const href = link ? link.getAttribute("href") || "" : "";
    const asin = (href.match(/\/dp\/([A-Z0-9]{10})/i) || [])[1] || "";
    return {
      asin,
      title: txt(link),
      price: txt(el.querySelector("[id^='itemPrice_'] .a-offscreen, .a-price .a-offscreen")),
      url: asin ? `https://www.amazon.com/dp/${asin}` : href,
    };
  });
}

module.exports = { extractSearch, extractItem, extractList };
