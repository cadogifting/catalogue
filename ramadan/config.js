/* CADO catalogue settings (version 3). Everything that may change on publication lives here.
   One copy serves every collection in ../collections.json. Locally, choose one by adding ?c=<key> to
   the address (for example v3/?c=ramadan); tools/publish.py writes each published folder's own copy,
   with its key, data folder, title and PDF fixed (the lines marked "publish.py"). */
(function () {
  var collection = "ramadan";   // publish.py

  window.CADO_CONFIG = {
    // Requests are addressed here, and only here.
    email: "info@cadogifting.com",

    // One number for calls and WhatsApp, as clients read it (Yana, 30 December 2026). The call and
    // WhatsApp links are made from its digits. Empty hides it everywhere, on the page and in the PDF.
    phone: "+971 50 554 9770",

    // Google Apps Script web app URL that writes to the "Catalogue requests" tab of the sales pipeline file.
    // Authorised by Yana on 22 December 2026 (yana@cadogifting.com, Execute as me, access Anyone).
    // Requests are posted here first; if it fails, "Send request" opens an email to the address above.
    requestEndpoint: "https://script.google.com/macros/s/AKfycbzalwdkoq_X6yFZ6iITI8OdW1QbtarRVCS12eAbmqbrAbbqIiR4NP2eBXrrVAT6WAZ9vQ/exec",

    // The collection, and its generated data and photographs (written by tools/build_data.py).
    collection: collection,
    data: "data/",   // publish.py
    catalogueTitle: "CADO Ramadan Collection",   // publish.py

    // The collection as a PDF (generated from print.html), named in collections.json. Empty hides
    // the link; locally it stays empty.
    pdf: "data/pdf/cado-ramadan-collection.pdf",   // publish.py

    // The cover at the top of a collection: "dark" (coal) or "light" (creme with coal type).
    cover: "light",

    // The confirmed custom branding quantities for these Ramadan gifts.
    ramadanBrandingMinimums: {
      "CAD-00037": 50, "CAD-00038": 50, "CAD-00039": 50, "CAD-00040": 50,
      "CAD-00045": 50, "CAD-00046": 50, "CAD-00047": 50, "CAD-00048": 50,
      "CAD-00049": 50, "CAD-00050": 50, "CAD-00051": 50,
      "CAD-00055": 50, "CAD-00056": 50, "CAD-00057": 50,
      "CAD-00058": 50, "CAD-00059": 50, "CAD-00060": 50,
      "CAD-00068": 50, "CAD-00069": 50, "CAD-00070": 50,
      "CAD-00071": 50, "CAD-00072": 50, "CAD-00073": 50
    },

    // Ramadan gifts that take this many working days or more also show when their artwork must be approved,
    // on the product page and in the PDF (Yana, 25 December 2026). It goes with the first of the
    // two "Order dates" in the sheet's Catalogue Settings: 21 working days from 5 January 2027 is 3 February,
    // from 15 January it would be 15 February.
    artworkBy: collection !== "ramadan" ? null : {leadDays: 21, date: "5 January 2027"},

    // "How we work", shown before the closing section of the page and as the PDF's last page but one.
    // Wording from Yana, 24 December 2026. Name no client here.
    howWeWork: collection !== "ramadan" ? [] : [
      ["Quality", "We work with local and international partners to select gifts that meet your requirements for materials, finish and presentation."],
      ["Custom design", "The photographs show the standard designs. Once you confirm your order, our designers will work with you to finalise the colours, logo placement and packaging."],
      ["VIP service", "A senior gifting specialist will be your point of contact throughout the project, coordinating each stage and keeping you informed of progress."],
      ["Delivery", "We can arrange bulk or individual deliveries to the location you confirm. Delivery is quoted separately unless it is shown as included."]
    ],

    // Free analytics, off while empty (see catalogue/README.md, "Analytics"). umami: the website id from
    // Umami Cloud (Settings > Websites > Edit > Website ID). clarity: the project id from Microsoft
    // Clarity (Settings > Overview > Project ID). Created on CADO's own accounts only.
    analytics: {umami: "8b104c17-d24b-4b55-811a-8e4d4ba782a1", clarity: ""},

    // Shows the "Design preview" tag. Set to false only when Yana approves publication.
    preview: false
  };
})();
