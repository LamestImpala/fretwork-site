#!/usr/bin/env node
/*
 * Discogs → records.js pricing pipeline.
 *
 * Reads your Discogs collection, pulls Discogs' suggested price for each
 * record's condition grade plus current market stats, and rewrites the
 * RECORDS list in records.js (SELLER_INFO is left untouched).
 *
 * Usage:
 *   DISCOGS_TOKEN=xxxx node scripts/discogs-pricing.js [--discount 0.85] [--dry-run]
 *
 *   --discount  multiply Discogs' suggested price (e.g. 0.85 to undercut
 *               Discogs by 15% for Reddit sales). Default 1.0.
 *   --dry-run   print the generated RECORDS block instead of writing records.js
 *
 * The token is read ONLY from the DISCOGS_TOKEN environment variable —
 * never hardcode it in this file or records.js.
 *
 * Media/sleeve grades come from the Media Condition / Sleeve Condition
 * fields on your Discogs collection items when set; otherwise VG+ is
 * assumed and flagged in the notes for review.
 */

const fs = require("fs");
const path = require("path");

const API = "https://api.discogs.com";
const UA = "FretworkRecordPricer/0.1 +https://github.com/LamestImpala/fretwork-site";
const TOKEN = process.env.DISCOGS_TOKEN;

const GRADE_SHORT = {
  "Mint (M)": "M",
  "Near Mint (NM or M-)": "NM",
  "Very Good Plus (VG+)": "VG+",
  "Very Good (VG)": "VG",
  "Good Plus (G+)": "G+",
  "Good (G)": "G",
  "Fair (F)": "F",
  "Poor (P)": "P",
};
const GRADE_LONG = Object.fromEntries(Object.entries(GRADE_SHORT).map(([l, s]) => [s, l]));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ~55 requests/min keeps us under Discogs' 60/min authenticated limit.
let lastRequest = 0;
async function discogs(pathname, { okStatuses = [200] } = {}) {
  const wait = lastRequest + 1100 - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequest = Date.now();

  const res = await fetch(API + pathname, {
    headers: { "Authorization": `Discogs token=${TOKEN}`, "User-Agent": UA },
  });
  if (res.status === 429) {
    await sleep(15000);
    return discogs(pathname, { okStatuses });
  }
  if (okStatuses.includes(res.status)) {
    return res.status === 200 ? res.json() : null;
  }
  throw new Error(`Discogs ${pathname} -> HTTP ${res.status}`);
}

function shortGrade(long) {
  if (!long) return null;
  return GRADE_SHORT[long] || (Object.values(GRADE_SHORT).includes(long) ? long : null);
}

function pressingString(info) {
  const label = info.labels?.[0];
  const parts = [
    info.year && info.year !== 0 ? String(info.year) : null,
    label ? `${label.name}${label.catno && label.catno !== "none" ? " " + label.catno : ""}` : null,
    info.formats?.[0]?.descriptions?.filter((d) => !["LP", "Album", "Stereo", "Mono"].includes(d)).join(", ") || null,
  ];
  return parts.filter(Boolean).join(" · ");
}

async function fetchCollection(username) {
  const items = [];
  for (let page = 1; ; page++) {
    const data = await discogs(
      `/users/${encodeURIComponent(username)}/collection/folders/0/releases?per_page=100&page=${page}`
    );
    items.push(...data.releases);
    if (page >= data.pagination.pages) break;
  }
  return items;
}

async function priceRecord(item, discount) {
  const info = item.basic_information;
  const id = info.id;

  // Default collection note fields: 1 = Media Condition, 2 = Sleeve Condition.
  const notes = Object.fromEntries((item.notes || []).map((n) => [n.field_id, n.value]));
  const media = shortGrade(notes[1]) || "VG+";
  const sleeve = shortGrade(notes[2]) || "VG+";
  const gradesAssumed = !shortGrade(notes[1]);

  const suggestions = await discogs(`/marketplace/price_suggestions/${id}`, { okStatuses: [200, 404] });
  const stats = await discogs(`/marketplace/stats/${id}?curr_abbr=USD`, { okStatuses: [200, 404] });

  const suggested = suggestions?.[GRADE_LONG[media]]?.value ?? null;
  const lowest = stats?.lowest_price?.value ?? null;
  const forSale = stats?.num_for_sale ?? 0;

  let price = 0;
  const noteBits = [];
  if (suggested != null) {
    price = Math.max(1, Math.round(suggested * discount));
  } else if (lowest != null) {
    price = Math.max(1, Math.round(lowest * discount));
    noteBits.push("no sales history — priced from lowest current listing");
  } else {
    noteBits.push("TODO: no Discogs pricing data, set price manually");
  }
  if (gradesAssumed) noteBits.push("TODO: grades assumed VG+, verify");

  return {
    record: {
      artist: info.artists?.map((a) => a.name.replace(/ \(\d+\)$/, "")).join(", ") || "Unknown",
      title: info.title,
      pressing: pressingString(info),
      media,
      sleeve,
      price,
      notes: noteBits.join("; "),
      photos: "",
      sold: false,
    },
    market: { suggested, lowest, forSale, releaseId: id },
  };
}

function renderRecords(entries) {
  const body = entries
    .map(({ record, market }) => {
      const m = [
        market.suggested != null ? `Discogs suggests $${market.suggested.toFixed(0)} for ${record.media}` : "no price suggestion",
        market.lowest != null ? `lowest listing $${market.lowest.toFixed(0)}` : "none for sale",
        `${market.forSale} for sale`,
        `release ${market.releaseId}`,
      ].join(" · ");
      const fields = Object.entries(record)
        .map(([k, v]) => `    ${k}: ${JSON.stringify(v)},`)
        .join("\n");
      return `  // ${m}\n  {\n${fields}\n  },`;
    })
    .join("\n");
  return `const RECORDS = [\n${body}\n];\n`;
}

async function main() {
  if (!TOKEN) {
    console.error("Set DISCOGS_TOKEN first, e.g.  DISCOGS_TOKEN=xxxx node scripts/discogs-pricing.js");
    process.exit(1);
  }
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const discountIdx = args.indexOf("--discount");
  const discount = discountIdx >= 0 ? parseFloat(args[discountIdx + 1]) : 1.0;
  if (!(discount > 0 && discount <= 2)) throw new Error("--discount must be between 0 and 2");

  const me = await discogs("/oauth/identity");
  console.log(`Authenticated as ${me.username}`);

  const value = await discogs(`/users/${encodeURIComponent(me.username)}/collection/value`, { okStatuses: [200, 403, 404] });
  if (value) console.log(`Collection value: min ${value.minimum} · median ${value.median} · max ${value.maximum}`);

  const items = await fetchCollection(me.username);
  console.log(`${items.length} records in collection; pricing each (~${Math.ceil((items.length * 2) / 55)} min)…`);

  const entries = [];
  for (const [i, item] of items.entries()) {
    const entry = await priceRecord(item, discount);
    entries.push(entry);
    const r = entry.record;
    console.log(`  [${i + 1}/${items.length}] ${r.artist} — ${r.title} (${r.media}) → $${r.price}`);
  }

  entries.sort((a, b) => (a.record.artist + a.record.title).localeCompare(b.record.artist + b.record.title));
  const block = renderRecords(entries);

  if (dryRun) {
    console.log("\n" + block);
    return;
  }

  const recordsPath = path.join(__dirname, "..", "records.js");
  const current = fs.readFileSync(recordsPath, "utf8");
  const cut = current.indexOf("const RECORDS");
  if (cut === -1) throw new Error("records.js: couldn't find 'const RECORDS' to replace");
  fs.writeFileSync(recordsPath, current.slice(0, cut) + block);
  console.log(`\nWrote ${entries.length} records to records.js (SELLER_INFO untouched). Review the TODO notes, then commit.`);
}

if (require.main === module) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

module.exports = { priceRecord, renderRecords, fetchCollection, pressingString, shortGrade };
