/* CADO catalogue settings (version 3). Everything that may change on publication lives here.
   One copy serves every collection in ../collections.json. Locally, choose one by adding ?c=<key> to
   the address (for example v3/?c=ramadan); tools/publish.py writes each published folder's own copy,
   with its key, data folder and PDF fixed (the three lines marked "publish.py"). */
(function () {
  var collection = "ramadan";   // publish.py

  window.CADO_CONFIG = {
    // Requests are addressed here, and only here.
    email: "info@cadogifting.com",

    // Google Apps Script web app URL that writes to the "CADO Requests" sheet on CADO's Workspace.
    // Leave empty until Yana authorises it. While empty, "Send request" opens an email to the
    // address above, and "Copy request" is the fallback. Once set, requests are posted here first.
    requestEndpoint: "",

    // The collection, and its generated data and photographs (written by tools/build_data.py).
    collection: collection,
    data: "data/",   // publish.py

    // The collection as a PDF (generated from print.html), named in collections.json. Empty hides
    // the link; locally it stays empty.
    pdf: "data/pdf/2026-12-22_cado-ramadan-collection_v1.pdf",   // publish.py

    // The cover at the top of a collection: "dark" (coal) or "light" (creme with coal type).
    cover: "light",

    // Free analytics, off while empty (see catalogue/README.md, "Analytics"). umami: the website id from
    // Umami Cloud (Settings > Websites > Edit > Website ID). clarity: the project id from Microsoft
    // Clarity (Settings > Overview > Project ID). Created on CADO's own accounts only.
    analytics: {umami: "8b104c17-d24b-4b55-811a-8e4d4ba782a1", clarity: ""},

    // Shows the "Design preview" tag. Set to false only when Yana approves publication.
    preview: false
  };
})();
