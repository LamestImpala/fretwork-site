/*
 * ============================================================
 *  YOUR RECORDS FOR SALE — edit this file to manage listings
 * ============================================================
 *
 * To add a record: copy one of the blocks below, paste it into the
 * RECORDS list, and fill in your details. To mark something sold,
 * change `sold: false` to `sold: true` (it stays visible with a
 * SOLD badge until you delete it). Save, commit, and the site and
 * the Reddit table both update automatically.
 *
 * Condition grades follow Goldmine: M, NM, VG+, VG, G+, G, F, P
 *
 * Fields:
 *   artist   – artist or band name
 *   title    – album title
 *   pressing – year / label / pressing details (e.g. "1977 Columbia, 1st press")
 *   media    – vinyl condition grade
 *   sleeve   – jacket condition grade
 *   price    – asking price in dollars (number only, no $)
 *   notes    – anything a buyer should know (optional, can be "")
 *   photos   – link to an Imgur album or photo (optional, can be "")
 *   sold     – true or false
 */

const SELLER_INFO = {
  pageTitle: "Records for Sale",
  redditUsername: "",            // e.g. "YourRedditName" — shown on the page if filled in
  contact: "PM me on Reddit to claim. First come, first served.",
  payment: "PayPal G&S (invoice sent after claim).",
  shipping: "$6 media mail (USA), records shipped outside the jacket in a proper LP mailer. Combined shipping on multiple records.",
};

const RECORDS = [
  {
    artist: "Fleetwood Mac",
    title: "Rumours",
    pressing: "1977 Warner Bros. BSK 3010",
    media: "VG+",
    sleeve: "VG",
    price: 25,
    notes: "Light surface noise on intro of side A, plays clean throughout. Example listing — replace me!",
    photos: "",
    sold: false,
  },
  {
    artist: "Miles Davis",
    title: "Kind of Blue",
    pressing: "2015 Columbia reissue",
    media: "NM",
    sleeve: "NM",
    price: 22,
    notes: "Played twice. Example listing — replace me!",
    photos: "",
    sold: false,
  },
  {
    artist: "Talking Heads",
    title: "Remain in Light",
    pressing: "1980 Sire SRK 6095",
    media: "VG",
    sleeve: "VG+",
    price: 18,
    notes: "Example listing — replace me! (marked sold to show the badge)",
    photos: "",
    sold: true,
  },
];
