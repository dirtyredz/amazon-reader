"use strict";
/** Markdown rendering for each command's result. */

const line = (...parts) => parts.filter(Boolean).join(" | ");

function renderSearch(q, items) {
  const L = [`# Amazon search: ${q} (${items.length} results)`, ""];
  items.forEach((it, i) => {
    L.push(`${i + 1}. ${it.title}${it.sponsored ? " [sponsored]" : ""}`);
    L.push(
      `   ${line(it.asin, it.price, it.rating && `${it.rating}/5`, it.reviews && `${it.reviews} reviews`, it.prime && "Prime", it.delivery)}`,
    );
    L.push(`   ${it.url}`);
  });
  return L.join("\n");
}

function renderItem(it) {
  const L = [`# ${it.title}`, ""];
  L.push(line(it.asin, it.price, it.availability, it.rating && `${it.rating}/5`, it.reviews));
  if (it.delivery) L.push(`Delivery: ${it.delivery}`);
  if (it.variants.length) L.push(`Variants: ${it.variants.join(", ")}`);
  if (it.bullets.length) L.push("", ...it.bullets.map((b) => `- ${b}`));
  if (it.image) L.push("", `Image: ${it.image}`);
  L.push("", it.url);
  return L.join("\n");
}

function renderList(url, items) {
  const L = [`# Amazon list: ${url} (${items.length} items)`, ""];
  items.forEach((it, i) =>
    L.push(`${i + 1}. ${line(it.title, it.asin, it.price)}`, `   ${it.url}`),
  );
  return L.join("\n");
}

module.exports = { renderSearch, renderItem, renderList };
