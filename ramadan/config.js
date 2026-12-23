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
    // Authorised by Yana on 22 December 2026 (yana@cadogifting.com, Execute as me, access Anyone).
    // Requests are posted here first; if it fails, "Send request" opens an email to the address above.
    requestEndpoint: "https://script.google.com/macros/s/AKfycbzalwdkoq_X6yFZ6iITI8OdW1QbtarRVCS12eAbmqbrAbbqIiR4NP2eBXrrVAT6WAZ9vQ/exec",

    // The collection, and its generated data and photographs (written by tools/build_data.py).
    collection: collection,
    data: "data/",   // publish.py

    // The collection as a PDF (generated from print.html), named in collections.json. Empty hides
    // the link; locally it stays empty.
    pdf: "data/pdf/2026-12-23_cado-ramadan-collection_v6.pdf",   // publish.py

    // The cover at the top of a collection: "dark" (coal) or "light" (creme with coal type).
    cover: "light",

    // The three featured Ramadan gifts, in order: teams, clients and partners, VIPs.
    // Recheck availability and lead times before publishing a seasonal update.
    ramadanFeatures: ["CAD-00030", "CAD-00011", "CAD-00024"],

    // Free analytics, off while empty (see catalogue/README.md, "Analytics"). umami: the website id from
    // Umami Cloud (Settings > Websites > Edit > Website ID). clarity: the project id from Microsoft
    // Clarity (Settings > Overview > Project ID). Created on CADO's own accounts only.
    analytics: {umami: "8b104c17-d24b-4b55-811a-8e4d4ba782a1", clarity: ""},

    // Shows the "Design preview" tag. Set to false only when Yana approves publication.
    preview: false
  };
})();
