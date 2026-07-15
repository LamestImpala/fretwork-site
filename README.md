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
