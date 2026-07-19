# fretwork-site

Static pages for Fret by Fret, plus a records-for-sale marketplace.

## Records for sale (`records.html`)

A self-contained listing page for selling vinyl (e.g. on r/VinylCollectors).
All listings live in **`records.js`** — that file is the only thing you edit:

1. Open `records.js` and add/edit entries in the `RECORDS` list
   (artist, title, pressing, media/sleeve grades, price, notes, photo link).
2. Mark a record `sold: true` when it sells — it stays on the page with a
   SOLD badge and is dropped from the generated Reddit table.
3. Update `SELLER_INFO` at the top with your Reddit username and your
   payment/shipping terms.
4. Commit and push (or re-upload the file) — the live page updates on its own.

The page has search, sorting, and a **"Copy Reddit table"** button that
generates a ready-to-paste Reddit markdown post (terms + table of available
records + link back to the page), so sale posts never need hand-built tables.

## Auto-pricing from Discogs (`scripts/discogs-pricing.js`)

Instead of editing `records.js` by hand, you can generate it from your
Discogs collection with market pricing filled in:

```
DISCOGS_TOKEN=your-token node scripts/discogs-pricing.js --discount 0.85
```

For each record in your collection it pulls Discogs' suggested price for
your graded condition (requires seller settings enabled on your Discogs
account), plus the current lowest listing, applies the optional discount,
and rewrites the `RECORDS` list (leaving `SELLER_INFO` alone). Records
without pricing data or condition grades get `TODO` notes to review.
Add `--dry-run` to preview without writing.

Keep the token out of the repo — pass it via the environment variable only.
