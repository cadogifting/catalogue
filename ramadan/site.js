/* CADO catalogue, version 3. Same engine as version 2: reads window.CADO (data.js, written by
   tools/build_data.py) and window.CADO_CONFIG (config.js); every product fact comes from data.js.
   Routes: #/ and #/c/<collection>[/<section>]   collection home
           #/p/<CAD-id>                           product page
           #/selection                            selection and request
           #/bespoke                              Ramadan gifting brief
           #/s/<code>                             shared selection, loaded then shown
   Photographs fill their frames. fit() crops each one from the box round the piece in data.js, and
   the rows are laid out so that every frame has a shape its photo can fill without cutting the piece. */
(() => {
"use strict";
const CFG = window.CADO_CONFIG || {}, D = window.CADO, DATA = CFG.data || "data/";
const EMAIL = CFG.email || "info@cadogifting.com";
/* One number for calls and WhatsApp (config.js): the number itself calls, the word opens a chat. */
const PHONE = CFG.phone || "", DIGITS = PHONE.replace(/\D/g, "");
const phoneHTML = !PHONE ? "" : `<a class="num" href="tel:+${DIGITS}" aria-label="Call CADO on ${PHONE}">${PHONE}</a> <a href="https://wa.me/${DIGITS}" target="_blank" rel="noopener" aria-label="Message CADO on WhatsApp">WhatsApp</a>`;
const app = document.getElementById("app");
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const fmt = n => Number(n).toLocaleString("en-GB");
const aed = n => "AED " + fmt(n);
const full = c => [c.title, c.year].filter(Boolean).join(" ");
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = n => WORDS[n] || fmt(n);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const fold = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* Collections. Each published folder holds one (its key comes from collections.json, through data.js);
   a later build can write D.collections with the same shape. */
const COLLECTIONS = (D.collections || [{
  key: slug(full(D.collection)), ...D.collection,
  cover: D.cover, tiers: D.tiers, themes: D.themes, products: D.products
}]);
COLLECTIONS.forEach(c => c.products.forEach(p => { p._c = c; }));
const ALL = COLLECTIONS.flatMap(c => c.products);
const RAMADAN = COLLECTIONS[0].key === "ramadan";
if (RAMADAN) document.body.classList.add("ramadan");
/* The look (collections.json "theme", through data.js): none is CADO's standard look; "ivory" and "coal"
   are the quieter gallery looks, coal on velvet coal. Locally, ?theme=ivory|coal|standard tries one. */
const THEME = (new URLSearchParams(location.search).get("theme") ?? COLLECTIONS[0].theme ?? "").replace("standard", "");
const LUX = THEME === "ivory" || THEME === "coal", DARK = THEME === "coal";
if (LUX) document.body.classList.add("lux", "lux-" + THEME);
if (DARK){ const w = document.querySelector(".bar-logo img"); if (w) w.src = "assets/wordmark-creme.svg"; }
const LIGHT_COVER = CFG.cover === "light" && !DARK;

/* Analytics (config.js "analytics"; nothing loads while its ids are empty). Umami counts visits and the
   named events below; Microsoft Clarity adds heatmaps and anonymised session replays. A client's own
   link (?ref=<code>, for example ?ref=adnoc) is kept for the visit and goes with every event and request,
   so CADO can see which client opened the catalogue and what they looked at. Request contents (name,
   email, phone) never go to either tool. */
const AN = CFG.preview ? {} : CFG.analytics || {};
const CLIENT = (() => {
  const q = (new URLSearchParams(location.search).get("ref") || "").replace(/[^\w-]/g, "").slice(0, 40);
  try { if (q) sessionStorage.setItem("cado.ref", q); return q || sessionStorage.getItem("cado.ref") || ""; } catch (e) { return q; }
})();
/* CADO's own visits stay out of the numbers: opening ?ref=team once stops Umami counting that browser
   (Umami's own "umami.disabled" switch), and ?ref=team-off starts it again. */
try {
  if (CLIENT === "team") localStorage.setItem("umami.disabled", "1");
  if (CLIENT === "team-off") localStorage.removeItem("umami.disabled");
} catch (e) { /* storage blocked: the visit is counted */ }
function track(name, data = {}){
  try {
    const d = {collection: COLLECTIONS[0].key, ...(CLIENT ? {client: CLIENT} : {}), ...data};
    if (window.umami?.track) window.umami.track(name, d);
    if (typeof window.clarity === "function") window.clarity("event", name);
  } catch (e) { /* analytics must never stop the catalogue */ }
}
if (AN.umami){
  const s = document.createElement("script");
  s.defer = true; s.src = AN.umamiScript || "https://cloud.umami.is/script.js"; s.dataset.websiteId = AN.umami;
  s.onload = () => track("catalogue-opened", {theme: THEME || "standard"});
  document.head.appendChild(s);
}
if (AN.clarity){
  (function (c, l, a, r, i){ c[a] = c[a] || function (){ (c[a].q = c[a].q || []).push(arguments); };
    const t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i; l.head.appendChild(t); })(window, document, "clarity", "script", AN.clarity);
  window.clarity("set", "collection", COLLECTIONS[0].key);
  if (CLIENT) window.clarity("set", "client", CLIENT);
}
const byId = id => ALL.find(p => p.id === id);
const tierOf = p => p._c.tiers.find(t => t.key === p.tier);
const themeOf = p => p._c.themes.find(t => t.key === p.theme);
const hasPrice = p => Array.isArray(p.tiers) && p.tiers.length > 0 && p.price != null;
const unitFor = (p, q) => { if (!hasPrice(p)) return null; let u = p.tiers[0].price; for (const t of p.tiers) if (q >= t.min) u = t.price; return u; };
const topPrice = p => hasPrice(p) ? Math.max(...p.tiers.map(t => t.price)) : null;
const minOf = p => Math.max(p.min || 1, 1);
const hasBrandingMinimum = p => RAMADAN && CFG.ramadanBrandingMinimums?.[p.id] === minOf(p);
const span = t => t.max ? `${fmt(t.min)} to ${fmt(t.max)} pieces` : `${fmt(t.min)} pieces or more`;
const pcs = n => `${fmt(n)} ${n === 1 ? "piece" : "pieces"}`;
// True when the sheet's Branding Options for the gift start with "Branding included".
const brandingIncluded = p => /^branding included\b/i.test(p.spec?.Branding || "");
const gifts = n => `${fmt(n)} ${n === 1 ? "gift" : "gifts"}`;
// Every minimum has one structure, "Min. 50 gifts · For custom branding": the quantity, then what it means
// for branding. print.html uses the same words.
const brandingNote = p => hasBrandingMinimum(p) ? "For custom branding" : brandingIncluded(p) ? "Branding included"
  : /^branding on request\b/i.test(p.spec?.Branding || "") ? "Branding on request" : "";
const minimumLabel = p => [`Min. ${gifts(minOf(p))}`, brandingNote(p)].filter(Boolean).join(" · ");
const minimumText = p => `${gifts(minOf(p))}${hasBrandingMinimum(p) ? " for custom branding" : ""}`;
const minimumNotice = p => `The minimum is ${minimumText(p)}.`;
/* Product number: shown on the product page, in the selection and in requests; never on cards. */
const no = p => `Prod. # ${p.ref}`;
/* Lead time from the sheet's Delivery Time (working days), per quantity tier where they differ. */
const leadText = p => (p.lead || []).map(l => `About ${l.days} working days${l.min != null ? ` for ${span(l)}` : ""}`).join("\n");
// The slower gifts also say when their artwork must be approved (artworkBy in config.js).
const artworkBy = p => CFG.artworkBy && (p.lead || []).some(l => Math.max(...(String(l.days).match(/\d+/g) || [0]).map(Number)) >= CFG.artworkBy.leadDays)
  ? `Artwork approved by ${CFG.artworkBy.date}` : "";
// Ramadan photos all come from the build in one shape (editorial.json "frame"), so the card, its hover
// and the product page show the same picture in the same frame.
const fullFramePhoto = p => RAMADAN && !!p.img;
const PHOTO_VERSION = "20270102-chocolate-boxes";   // raise when a Ramadan photo changes
const img = (id, view = 1) => `${DATA}images/${id}${view === 1 ? "" : `-${view}`}.jpg${RAMADAN ? `?v=${PHOTO_VERSION}` : ""}`;
/* Ramadan cards and thumbnails load a lighter copy of the same photo (tools/light_photos.py). */
const cardImg = (id, view = 1) => RAMADAN ? img(id, view).replace("images/", "images/card/").replace(".jpg", ".webp") : img(id, view);
const campaign = `${DATA}campaign/`;
const colourGroups = [
  {title:"Bakhoor Set", selected:"CAD-00038", colours:{
    "CAD-00037": ["Brick", "#B96A43"],
    "CAD-00038": ["Sand", "#D6BD96"],
    "CAD-00039": ["Teal", "#537878"],
    "CAD-00040": ["Olive", "#626947"],
    "CAD-00055": ["Gold", "#BA984D"],
    "CAD-00056": ["Copper", "#AD725C"],
    "CAD-00057": ["Smoke", "#67615E"],
    "CAD-00068": ["Royal Blue", "#0262D7"],
    "CAD-00069": ["Mustard", "#F7A302"],
    "CAD-00070": ["Raspberry", "#FC2B2C"]
  }},
  {title:"Fragrance Ritual Set", selected:"CAD-00058", colours:{
    "CAD-00058": ["Aura (dark purple)", "#4C4260"],
    "CAD-00059": ["Camel Brown", "#B9762B"]
  }},
  {title:"Majlis Tea Station", selected:"CAD-00048", colours:{
    "CAD-00048": ["Sky Blue", "#93B4B8"],
    "CAD-00049": ["Navy", "#26304F"],
    "CAD-00050": ["Beige", "#C9B5A1"]
  }}
];
const colourGroup = p => RAMADAN && colourGroups.find(group => Object.hasOwn(group.colours, p?.id));
const occLabel = o => o.replace(/\bGifting\b/, "gifting");
/* Display order within a collection: by tier, then by price, then by product number. */
const byPrice = (a, b) => (a.price ?? 1e9) - (b.price ?? 1e9) || a.ref.localeCompare(b.ref);
const ordered = c => c.tiers.flatMap(t => c.products.filter(p => p.tier === t.key).sort(byPrice))
  .concat(c.products.filter(p => !c.tiers.some(t => t.key === p.tier)));
function tierRange(c, t){
  const i = c.tiers.indexOf(t), prev = i > 0 ? c.tiers[i - 1].below : null;
  if (t.below == null) return prev == null ? "All budgets" : `AED ${fmt(prev)} and above`;
  return prev == null ? `Under AED ${fmt(t.below)}` : `AED ${fmt(prev)} to ${fmt(t.below)}`;
}

/* Photographs. The shapes a photo can fill without cutting the piece: from lo (narrowest) to hi
   (widest), worked out from the photo's own shape and the box round the piece. */
function shape(p){
  const i = p.img || {}, P = i.w && i.h ? i.w / i.h : 4 / 3, b = i.box || [0, 0, 1, 1];
  const lo = P * (b[2] - b[0]), hi = P / (b[3] - b[1]);
  return {P, b, lo: clamp(lo, .5, P), hi: clamp(hi, P, 3.2)};
}
const prefer = (p, r) => { const s = shape(p); return clamp(r, s.lo, s.hi); };
function photo(p, attrs = ""){
  if (!p.img) return `<span class="no-photo">Photograph to follow</span>`;
  if (RAMADAN) attrs += ` data-fallback="${img(p.id)}"`;
  if (fullFramePhoto(p)) return `<img src="${cardImg(p.id)}" width="${p.img.w}" height="${p.img.h}" style="object-fit:contain" ${attrs}>`;
  const s = shape(p);
  return `<img src="${cardImg(p.id)}" data-p="${s.P.toFixed(4)}" data-box="${s.b.join(",")}" data-bg="${p.img.bg || ""}" width="${p.img.w}" height="${p.img.h}" ${attrs}>`;
}
/* Crop a photo to its frame: keep the box round the piece whole, and centre it where possible. */
function fit(im){
  const P = +im.dataset.p, b = (im.dataset.box || "0,0,1,1").split(",").map(Number);
  const w = im.clientWidth, h = im.clientHeight;
  if (!P || !w || !h) return;
  const r = w / h, frame = im.parentElement;
  const keep = r < P ? Math.min(1, (r / P) / (b[2] - b[0])) : r > P ? Math.min(1, (P / r) / (b[3] - b[1])) : 1;
  const bg = im.dataset.bg || "", rgb = /^#[0-9a-f]{6}$/i.test(bg) ? [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16)) : null;
  if (keep < .9 && rgb && .299 * rgb[0] + .587 * rgb[1] + .114 * rgb[2] > 205){
    im.style.objectFit = "contain"; im.style.objectPosition = "50% 50%"; frame.style.background = bg; return;
  }
  im.style.objectFit = ""; frame.style.background = "";
  const axis = (size, a, z) => {
    if (size >= 1) return 50;
    const lo = Math.max(0, z - size), hi = Math.min(a, 1 - size), c = (a + z) / 2 - size / 2;
    const start = lo <= hi ? clamp(c, lo, hi) : clamp(c, 0, 1 - size);
    return start / (1 - size) * 100;
  };
  const x = r < P ? axis(r / P, b[0], b[2]) : 50, y = r > P ? axis(P / r, b[1], b[3]) : 50;
  im.style.objectPosition = `${x.toFixed(1)}% ${y.toFixed(1)}%`;
}
const fitAll = (root = document) => $$("img[data-box]", root).forEach(fit);

/* Grid: every card the same size and shape, two across on a phone, three on a tablet, four on a
   desktop. When a single card would be left alone in the last row, the piece with the widest photo
   takes two columns instead. */
function mode(){
  const w = window.innerWidth;
  return {max: w < 720 ? 2 : w < 1024 ? (LUX ? 2 : 3) : (LUX ? 3 : 4)};
}
function cardGroups(list){
  const shown = new Set(), cards = [];
  for (const p of list){
    const group = colourGroup(p);
    if (!group){ cards.push({product:p, variants:[]}); continue; }
    if (shown.has(group)) continue;
    shown.add(group);
    const variants = list.filter(v => colourGroup(v) === group);
    const selected = variants.find(v => v.id === group.selected) || p;
    cards.push({product:selected, variants});
  }
  return cards;
}
function gridHTML(cards, qty){
  const n = cards.length, cols = mode().max;
  const wide = !RAMADAN && cols > 1 && n > 1 && n % cols === 1
    ? cards.reduce((a, b) => shape(b.product).lo > shape(a.product).lo ? b : a)
    : null;
  return `<div class="grid" style="--cols:${cols}">${cards.map(card => cardHTML(card.product, qty, card === wide, card.variants)).join("")}</div>`;
}
/* Shapes for one row of photos (used by the desktop cover collage): each photo gets a shape it can
   fill without cutting the piece, and together they fill the row. */
function rowFit(items, S){
  const sh = items.map(p => shape(p)), pref = sh.map(s => clamp(1.3, s.lo, s.hi));
  const lo = sh.reduce((a, s) => a + s.lo, 0), hi = sh.reduce((a, s) => a + s.hi, 0), sp = pref.reduce((a, b) => a + b, 0);
  const T = clamp(S, lo, hi);
  const r = sh.map((s, k) => T >= sp ? pref[k] + (s.hi - pref[k]) * (hi > sp ? (T - sp) / (hi - sp) : 0)
                                     : pref[k] - (pref[k] - s.lo) * (sp > lo ? (sp - T) / (sp - lo) : 0));
  return {T, r};
}

/* Selection: id -> {q, logo, pack}, kept in this browser. Request details are never stored. */
// Each collection keeps its own selection in the browser, so opening one never clears another's.
// Emirati Heritage keeps the name it had before there were several, so selections already saved survive.
const KEY = "cado.selection.v3" + (COLLECTIONS[0].key === "emirati-heritage" ? "" : "." + COLLECTIONS[0].key);
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: keep in memory */ } },
  drop(k){ try { localStorage.removeItem(k); } catch (e) { /* nothing to remove */ } }
};
store.drop("cado.request.v1");   // request details an earlier version kept; no longer stored
store.drop("cado.finder.v1");    // the finder now lives in the shop bar and is not stored
// Both options start unticked, so custom branding is the client's own choice (Yana, 25 December 2026).
const item = (q, logo = false, pack = false) => ({q, logo, pack});
let sel = new Map((store.get(KEY, []) || []).filter(([id, q]) => byId(id) && q > 0).map(([id, q, f = ""]) => [id, item(q, f.includes("l"), f.includes("p"))]));
const flags = it => (it.logo ? "l" : "") + (it.pack ? "p" : "");
function saveSel(){ store.set(KEY, [...sel].map(([id, it]) => [id, it.q, flags(it)])); updCount(); }
function updCount(){
  const n = sel.size;
  $("#count").textContent = n;
  $(".bar-sel").setAttribute("aria-label", `Your selection, ${n} ${n === 1 ? "gift" : "gifts"}`);
}
// Selections saved before then had branding ticked for every gift without the client choosing it: untick them once.
const BRANDING_KEY = KEY + ".branding-by-choice";
if (!store.get(BRANDING_KEY, false)){
  sel.forEach(it => { it.logo = false; });
  saveSel(); store.set(BRANDING_KEY, true);
}
const shareCode = () => [...sel].map(([id, it]) => `${parseInt(id.slice(4), 10)}x${it.q}${flags(it)}`).join(".");
const shareUrl = () => `${location.origin}${location.pathname}#/s/${shareCode()}`;
function importCode(code){
  const m = new Map();
  code.split(".").forEach(part => {
    const g = part.match(/^(\d+)x(\d+)([lp]*)$/); if (!g) return;
    const id = "CAD-" + g[1].padStart(5, "0"), q = parseInt(g[2], 10);
    if (byId(id) && q > 0) m.set(id, item(Math.min(q, 100000), g[3].includes("l"), g[3].includes("p")));
  });
  return m;
}
const selTotal = () => [...sel].reduce((s, [id, it]) => s + (unitFor(byId(id), it.q) || 0) * it.q, 0);
const optText = it => `${it.logo ? "custom branding" : "no branding"}, ${it.pack ? "custom packaging" : "standard packaging"}`;

/* Request reference: one per request, shown to the buyer and written into the request. */
const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newRef(){
  const a = new Uint32Array(6); (window.crypto || {getRandomValues: x => x.map(() => Math.random() * 4e9)}).getRandomValues(a);
  return "CADO-" + [...a].map(v => REF_CHARS[v % REF_CHARS.length]).join("");
}
let reqRef = newRef();

/* Shared markup */
function priceHTML(p, big){
  if (!hasPrice(p)) return `<p class="pr"><b>Price on request</b></p>`;
  if (p.tiers.length === 1 || !big) return `<p class="pr num"><b>${p.tiers.length > 1 ? "From " : ""}${aed(p.price)}</b><span>per gift</span></p>`;
  return `<ul class="pr-tiers num">${p.tiers.map(t => `<li><b>${aed(t.price)}</b><span>${span(t)}</span></li>`).join("")}</ul>`;
}
const addLabel = id => sel.has(id) ? "In your selection" : "Add to selection";
function addBtn(p, q){ return `<button type="button" class="tbtn add${sel.has(p.id) ? " is-in" : ""}" data-add="${p.id}" data-qty="${q}">${addLabel(p.id)}</button>`; }
function addDot(p, q){
  const on = sel.has(p.id);
  return `<button type="button" class="add-dot${on ? " is-in" : ""}" data-add="${p.id}" data-qty="${q}" aria-label="${on ? "In your selection" : "Add to selection"}: ${esc(p.name)}" title="${on ? "In your selection" : "Add to selection"}">${on ? "✓" : "+"}</button>`;
}
function colourChoices(p, variants, onCard = false){
  if (!variants.length) return "";
  const group = colourGroup(p), [current] = group.colours[p.id];
  const swatches = variants.map(v => {
    const [name, colour] = group.colours[v.id], selected = v.id === p.id;
    const attrs = `class="colour-swatch" style="--swatch:${colour}" aria-label="${name}" title="${name}"`;
    return onCard
      ? `<button type="button" ${attrs} data-colour="${v.id}" aria-pressed="${selected}"></button>`
      : `<a ${attrs} href="#/p/${v.id}"${selected ? ' aria-current="true"' : ""}></a>`;
  }).join("");
  return `<div class="colour-choice">
    <p class="colour-caption">Colour <strong>${current}</strong></p>
    <div class="colour-swatches" role="group" aria-label="${esc(group.title)} colours">${swatches}</div>
  </div>`;
}
function cardHTML(p, qty, wide, variants = []){
  const q = Math.max(qty || 0, minOf(p)), u = unitFor(p, q);
  const est = qty && u ? `<p class="card-est num">${fmt(q)} × ${aed(u)} = <b>${aed(q * u)}</b></p>` : "";
  const price = !hasPrice(p) ? "Price on request" : qty ? aed(u) : `${p.tiers.length > 1 ? "From " : ""}${aed(p.price)}`;
  const group = colourGroup(p);
  const fullFrame = fullFramePhoto(p);
  const alternate = RAMADAN && p.gallery?.[0];
  const attrs = 'alt="" loading="lazy"';
  const picture = photo(p, attrs);
  const background = fullFrame && p.img?.bg ? ` style="background-color:${esc(p.img.bg)}"` : "";
  const alternateBackground = fullFrame && alternate?.bg ? ` style="background-color:${esc(alternate.bg)}"` : "";
  const hoverPhoto = alternate ? `<span class="card-photo-alt"${alternateBackground}><img src="${cardImg(p.id, 2)}" data-fallback="${img(p.id, 2)}" width="${alternate.w}" height="${alternate.h}" fetchpriority="low" ${attrs}></span>` : "";
  return `<article class="card${wide ? " wide" : ""}"${group ? ` data-colour-qty="${qty || 0}"` : ""}>
    <a class="ph${fullFrame ? " card-photo-original" : ""}${alternate ? " card-photo-lifestyle" : ""}"${background} href="#/p/${p.id}" tabindex="-1" aria-hidden="true">${picture}${hoverPhoto}</a>
    ${addDot(p, q)}
    <div class="card-body">
      <h3 class="card-name"><a href="#/p/${p.id}">${esc(group?.title || p.name)}</a></h3>
      <p class="card-meta num">${RAMADAN
        ? `<b class="card-price">${price}${hasPrice(p) ? ' <span>per gift</span>' : ""}</b><span class="card-min">${minimumLabel(p)}</span>`
        : `<span class="card-min">Min. ${fmt(minOf(p))}</span><b class="card-price">${price}</b>`}</p>
      ${colourChoices(p, variants, true)}
      ${est}
    </div>
  </article>`;
}
function stepHTML(id, q, min, small){
  return `<div class="step${small ? " small" : ""}">
    <button type="button" data-step="-1" data-for="${id}" aria-label="Fewer">−</button>
    <input class="num" type="number" inputmode="numeric" min="${min}" step="1" value="${q}" data-qty-for="${id}" aria-label="Quantity">
    <button type="button" data-step="1" data-for="${id}" aria-label="More">+</button>
  </div>`;
}
function optsHTML(id, it){
  return `<div class="checks" role="group" aria-label="Options for this gift">
    <label class="check"><input type="checkbox" data-opt="logo" data-for="${id}"${it.logo ? " checked" : ""}>Custom branding${brandingIncluded(byId(id)) ? " (included)" : ""}</label>
    <label class="check"><input type="checkbox" data-opt="pack" data-for="${id}"${it.pack ? " checked" : ""}>Custom packaging</label>
  </div>`;
}
const select = (name, label, opts, val) => `<label class="field"><span>${label}</span><select class="select" name="${name}">
  ${opts.map(([v, t]) => `<option value="${esc(v)}"${String(val) === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;

/* Header navigation */
function renderNav(c, active){
  $("#bar-nav").innerHTML = [["collection", "The collection"], ["finder", "Gifts for your list"]]
    .map(([k, t]) => `<a href="#/c/${c.key}/${k}"${active === k ? ' aria-current="true"' : ""}>${t}</a>`).join("")
    + (CFG.pdf ? `<a href="${esc(CFG.pdf)}" target="_blank" rel="noopener">PDF</a>` : "");
}

/* Opening collage: the first photo across the top, the others in one full row beneath. Every
   frame takes a shape its photo allows, so no piece is cut. */
function collageHTML(c, cov){
  const pics = (c.cover.collage || []).map(byId).filter(Boolean);
  if (pics.length < 2) return `<a class="ph" href="#/p/${cov.id}" aria-label="${esc(cov.name)}" style="aspect-ratio:${prefer(cov, 1.25).toFixed(4)}">${photo(cov, `alt="${esc(cov.alt)}" fetchpriority="high"`)}</a>`;
  const [top, ...rest] = pics, {T, r} = rowFit(rest, 3.4), n = rest.length;
  const link = (p, style) => `<a class="ph" href="#/p/${p.id}" aria-label="${esc(p.name)}" style="${style}">${photo(p, `alt="${esc(p.alt)}"${p === top ? ' fetchpriority="high"' : ""}`)}</a>`;
  return link(top, `aspect-ratio:${prefer(top, 2.2).toFixed(4)}`)
    + `<div class="collage-row">${rest.map((p, k) => link(p, `flex:0 0 calc((100% - var(--cg) * ${n - 1}) * ${(r[k] / T).toFixed(5)});aspect-ratio:${r[k].toFixed(4)}`)).join("")}</div>`;
}

/* Ordering terms of a collection (Catalogue Settings rows of kind Term, such as preorder payment or an
   order-by date), as written in the sheet. */
const termsHTML = c => c.terms?.length ? `<dl class="terms-list">${c.terms.map(t => `<dt>${esc(t.title)}</dt><dd>${esc(t.text)}</dd>`).join("")}</dl>` : "";

const howWeWork = () => CFG.howWeWork?.length ? `<section class="wrap how" id="how-we-work" aria-labelledby="how-h">
    <h2 id="how-h">How we work</h2>
    <dl>${CFG.howWeWork.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>
  </section>` : "";

const bespokeLink = '<a class="arrow" href="#/bespoke">Discuss a bespoke gift</a>';

function ramadanOpening(c, cov, orderBy){
  const year = c.year || orderBy?.text.match(/\b20\d{2}\b/)?.[0];
  return `<section class="ramadan-hero" aria-labelledby="cover-h">
    <div class="ramadan-hero-photo campaign-photo">
      <img src="${campaign}woven-2000.webp" srcset="${[1200, 2000, 2800].map(w => `${campaign}woven-${w}.webp ${w}w`).join(", ")}" sizes="(max-width:700px) 140vw, 105vw" alt="" fetchpriority="high" data-fallback="${esc(img(cov.id))}">
    </div>
    <div class="wrap ramadan-hero-in">
    <div class="ramadan-hero-copy">
      <p class="ramadan-kicker">Corporate gifting · Ramadan${year ? ` ${esc(year)}` : ""}</p>
      <h1 id="cover-h">Ramadan<span>at the table.</span></h1>
      <p>Gifts inspired by Emirati hospitality.</p>
      ${orderBy ? `<p class="ramadan-deadline">${esc(orderBy.text)}</p>` : ""}
      <div class="ramadan-actions">
        <a class="btn" href="#/c/${c.key}/collection">Explore the gifts</a>
        ${bespokeLink}
      </div>
    </div>
  </div></section>
  <section class="wrap ramadan-bespoke" aria-labelledby="ramadan-bespoke-h">
    <div><h2 id="ramadan-bespoke-h">Make it personal.</h2>
    <p>Tell us who you’re gifting, your quantity, budget and delivery date. We’ll help you choose a gift and discuss the logo and message you’d like to include.</p>
    <a class="btn" href="#/bespoke">Share your gifting brief</a></div>
    <figure><div class="bespoke-hamper"><img src="${esc(campaign)}bespoke-ramadan-hamper.webp" alt="Open navy Ramadan hamper with its contents and ribbon-tied gift box" width="1440" height="1076" loading="lazy"></div>
    <figcaption>An example of bespoke Ramadan packaging.</figcaption></figure>
  </section>`;
}

/* Collection home: a short cover, one shop bar, then the products. The finder (number of people)
   lives in the shop bar; on a phone the filters open in a sheet. */
let browse = {q: "", people: "", tier: "", occ: "", theme: "", sort: ""};
function renderHome(c){
  const cov = byId(c.cover.opening) || byId(c.cover.image) || c.products[0];
  const prices = c.products.filter(hasPrice), lo = Math.min(...prices.map(p => p.price)), hi = Math.max(...prices.map(topPrice));
  // An occasion that every gift shares narrows nothing, so it is not offered; with none left there is no Occasion menu.
  const occs = [...new Set(c.products.flatMap(p => p.occasions || []))].filter(o => !c.products.every(p => (p.occasions || []).includes(o)));
  const delivIncl = c.products.some(p => /included/i.test(p.spec?.Delivery || ""));
  const orderBy = (c.terms || []).find(t => /order by|orders close|deadline/i.test(t.title + " " + t.text));
  /* The gallery looks: the words on the left, and on the right the gift itself standing on the page
     (editorial.json cover "cutout": the studio photo with its backdrop removed), or else the cover photo. */
  const cut = c.cover.cutout;
  const luxCover = `
  <section class="hero" aria-labelledby="cover-h"><div class="hero-grid">
    <div class="hero-text">
      ${c.eyebrow ? `<p class="hero-eyebrow">${esc(c.eyebrow)}</p>` : ""}
      <h1 id="cover-h">${esc(c.title)}${c.year ? ` <span class="thin">${esc(c.year)}</span>` : ""}</h1>
      <p class="lede">${esc(c.line)}</p>
      <p class="facts-line num">AED ${fmt(lo)} to ${fmt(hi)} per gift, excluding VAT<br>Custom branding available${orderBy ? `<br>${esc(orderBy.text.replace(/\.$/, ""))}` : ""}</p>
      <p class="hero-acts"><a class="btn" href="#collection" data-scroll-shop>See the gifts</a>${CFG.pdf ? `<a class="arrow" href="${esc(CFG.pdf)}" target="_blank" rel="noopener">Download the PDF</a>` : ""}</p>
    </div>
    ${cut ? `<a class="hero-cut" href="#/p/${cov.id}" aria-label="${esc(cov.name)}"><img src="${DATA}images/cutout.webp" width="${cut.w}" height="${cut.h}" alt="${esc(cov.alt)}" fetchpriority="high"></a>`
          : `<a class="hero-ph" href="#/p/${cov.id}" aria-label="${esc(cov.name)}">${photo(cov, `alt="${esc(cov.alt)}" fetchpriority="high"`)}</a>`}
  </div></section>`;
  app.innerHTML = (RAMADAN ? ramadanOpening(c, cov, orderBy) : LUX ? luxCover : `
  <section class="cover${LIGHT_COVER ? " light" : ""}" aria-labelledby="cover-h"><div class="cover-grid">
    <div class="cover-text">
      <p class="run"><span>CADO corporate gifts</span><span>${esc(c.eyebrow || "")}</span></p>
      <div class="cover-title"><img class="cover-mono" src="assets/monogram-${LIGHT_COVER ? "coal" : "creme"}.svg" alt="" width="40" height="52">
        <h1 id="cover-h">${esc(c.title)} <span class="thin">${esc(c.year)}</span></h1></div>
      <p class="lede">${esc(c.line)}</p>
      <p class="facts-line num">AED ${fmt(lo)} to ${fmt(hi)} per gift, excluding VAT · Custom branding available</p>
    </div>
    <div class="cover-collage">${collageHTML(c, cov)}</div>
  </div></section>`) + `

  <div class="shop" id="collection"><div class="wrap">
    <form class="tools" id="tools" role="search" onsubmit="return false">
      <label class="field search"><span>Search</span><input class="input" type="search" name="q" placeholder="Name or product number" value="${esc(browse.q)}" autocomplete="off"></label>
      <button type="button" class="filters-btn" id="filters-btn" aria-expanded="false" aria-controls="sheet">${LUX ? "Refine" : "Filters"} <span class="num" id="filters-n"></span></button>
      <div class="sheet" id="sheet" role="group" aria-label="Filters">
        <div class="sheet-head"><b>Filters</b><button type="button" class="tbtn" data-sheet-close>Done</button></div>
        <label class="field people"><span>Number of people</span><input class="input num" name="people" type="number" inputmode="numeric" min="1" placeholder="Number of people" value="${esc(browse.people)}"></label>
        ${select("tier", "Budget per gift", [["", "Any budget"]].concat(c.tiers.map(t => [t.key, tierRange(c, t)])), browse.tier)}
        ${occs.length ? select("occ", "Occasion", [["", "All occasions"]].concat(occs.map(o => [o, occLabel(o)])), browse.occ) : ""}
        ${select("theme", "Theme", [["", "All themes"]].concat(c.themes.filter(t => c.products.some(p => p.theme === t.key)).map(t => [t.key, t.title])), browse.theme)}
        ${select("sort", "Order", [["", "By budget"], ["asc", "Price, low to high"], ["desc", "Price, high to low"]], browse.sort)}
        <button type="button" class="btn wide sheet-show" data-sheet-close>Show gifts</button>
      </div>
    </form>
  </div></div>
  <div class="wrap">
    <div class="tools-sum" id="tools-sum" aria-live="polite"></div>
  </div>
  <div id="tiers"></div>

  ${howWeWork()}
  <section class="closing" aria-labelledby="closing-h"><div class="wrap closing-in">
    <div><h2 id="closing-h">Your selection, <b>quoted</b></h2>
      <p>Send CADO the pieces and quantities you have in mind. We reply with a quotation for branding, packaging, delivery and timing. Nothing is ordered until you approve it.</p>
      <p class="muted">Prices are per gift, in AED, excluding VAT. Minimum quantities are shown on each piece. Delivery is ${delivIncl ? "included within the UAE where shown, otherwise quoted with your order" : "quoted with your order"}.</p>
      ${termsHTML(c)}</div>
    <div class="closing-acts">
      <a class="btn" href="#/selection">View your selection</a>
      ${CFG.pdf ? `<a class="arrow" href="${esc(CFG.pdf)}" target="_blank" rel="noopener">The collection as a PDF</a>` : ""}
      ${PHONE ? `<div class="talk"><span>Call or message us</span><p>${phoneHTML}</p></div>` : ""}
    </div>
  </div></section>`;
  renderBrowse(c);
}

/* Search, number of people, budget, occasion, theme and order */
// The words a client may use, and what they mean, are in search.js. Without it, a search reads the names only.
const find = (c, q) => window.CADO_SEARCH ? window.CADO_SEARCH.find(c.products, q, c.key)
  : {hits: c.products.filter(p => fold([p.name, p.line, p.id].join(" ")).includes(fold(q))), closest: false, people: 0, budget: 0};
function renderBrowse(c){
  const box = $("#tiers"); if (!box) return;
  const q = browse.q.trim(), found = find(c, q), people = parseInt(browse.people, 10) || found.people;
  const filtered = !!(q || people || browse.tier || browse.occ || browse.theme);
  const base = found.hits.filter(p => (!browse.tier || p.tier === browse.tier) && (!browse.occ || (p.occasions || []).includes(browse.occ)) && (!browse.theme || p.theme === browse.theme));
  const shown = base.filter(p => !people || minOf(p) <= people);
  const dir = browse.sort === "desc" ? -1 : 1, tiers = browse.sort === "desc" ? [...c.tiers].reverse() : c.tiers;
  let displayed = 0, larger = 0;
  const parts = tiers.map(t => {
    const cards = cardGroups(shown.filter(p => p.tier === t.key).sort((a, b) => dir * byPrice(a, b)));
    displayed += cards.length;
    larger += cardGroups(base.filter(p => p.tier === t.key)).length - cards.length;
    if (!cards.length) return "";
    return `<section class="tier" id="tier-${t.key}" aria-labelledby="tier-${t.key}-h">
      <header class="band-tier"><div class="wrap band-in"><h2 id="tier-${t.key}-h">${esc(t.title)}</h2><p class="num">${tierRange(c, t)}</p></div></header>
      <div class="wrap">${gridHTML(cards, people)}</div>
    </section>`;
  }).join("");
  box.innerHTML = parts || `<div class="wrap none"><p>Nothing matches ${q ? `“${esc(q)}”` : "this choice"}.</p><div class="acts"><button type="button" class="tbtn" data-clear-browse>Show the whole collection</button>${RAMADAN ? bespokeLink : ""}</div></div>`;
  const t = c.tiers.find(x => x.key === browse.tier), th = c.themes.find(x => x.key === browse.theme);
  const what = [q ? `“${q}”` : "", found.budget ? `up to ${aed(found.budget)}` : "", people ? `for ${fmt(people)} people` : "", t ? tierRange(c, t) : "", browse.occ ? occLabel(browse.occ) : "", th ? th.title : ""].filter(Boolean);
  const quantityNote = RAMADAN && base.some(hasBrandingMinimum)
    ? `Catalogue pricing for ${word(larger)} more ${larger === 1 ? "gift" : "gifts"} starts at a higher quantity.`
    : `${cap(word(larger))} more ${larger === 1 ? "needs" : "need"} a larger order.`;
  $("#tools-sum").dataset.closest = found.closest ? "1" : "";
  $("#tools-sum").innerHTML = found.closest && displayed
    ? `<p>No exact match for ${esc(what.join(", "))}. <b class="num">${cap(word(displayed))} ${displayed === 1 ? "gift comes" : "gifts come"}</b> closest.</p><button type="button" class="tbtn" data-clear-browse>Clear</button>`
    : filtered
    ? `<p><b class="num">${displayed ? cap(word(displayed)) : "No"} ${displayed === 1 ? "gift" : "gifts"}</b>: ${esc(what.join(", "))}.${larger ? ` ${quantityNote}` : ""}${people ? " Totals are shown on each piece." : ""}</p><button type="button" class="tbtn" data-clear-browse>Clear</button>`
    : "";
  const active = [people, browse.tier, browse.occ, browse.theme, browse.sort].filter(Boolean).length;
  $("#filters-n").textContent = active ? `(${active})` : "";
  requestAnimationFrame(() => fitAll(box));
}
function sheet(open){
  document.body.classList.toggle("sheet-open", open);
  const b = $("#filters-btn"); if (b) b.setAttribute("aria-expanded", String(open));
}

/* Product page photos. One photo as before; where editorial.json chose more (p.gallery), a strip
   that swipes on a phone, with thumbnails beneath. Every photo is shown whole, in a frame the shape
   of the main photo; a photo of another shape sits on the sand colour. */
function figPhotos(p){
  if (!p.gallery?.length){
    return `<img src="${img(p.id)}" alt="${esc(p.alt)}" width="${p.img.w}" height="${p.img.h}">`;
  }
  const all = [{src: img(p.id), w: p.img.w, h: p.img.h, bg: p.img.bg, alt: p.alt}]
    .concat(p.gallery.map((g, k) => ({src: img(p.id, k + 2), w: g.w, h: g.h, detail: g.detail, alt: g.detail ? `Detail of ${g.detail}` : `${p.name}, photo ${k + 2}`})));
  const n = all.length;
  return `<div class="gal" style="aspect-ratio:${(p.img.w / p.img.h).toFixed(4)}" tabindex="0" role="region" aria-label="Photos of ${esc(p.name)}, ${n} in all">
      ${all.map((g, k) => `<img src="${g.src}" alt="${esc(g.alt)}" width="${g.w}" height="${g.h}"${k ? ' loading="lazy"' : ""}>`).join("")}
    </div>
    <div class="gal-thumbs">${all.map((g, k) => `<button type="button" data-gal="${k}" aria-label="${g.detail ? `Show detail of ${esc(g.detail)}` : `Show photo ${k + 1} of ${n}`}"${k ? "" : ' aria-current="true"'}><img src="${cardImg(p.id, k + 1)}" data-fallback="${g.src}" alt="" loading="lazy"></button>`).join("")}</div>`;
}
/* Clicking a card opens the product page on the picture the card was showing: the hover picture when
   the pointer is on it, otherwise the main one. Changing colour keeps the same view. */
let openView = 0;
function galOpen(k){
  const g = $(".gal"); if (!g || !k) return;
  g.scrollLeft = Math.min(k, g.children.length - 1) * g.clientWidth;
}
const galShow = k => { const g = $(".gal"); if (g) g.scrollTo({left: k * g.clientWidth, behavior: "smooth"}); };
document.addEventListener("scroll", e => {
  if (!e.target.classList?.contains("gal")) return;
  const g = e.target, k = Math.round(g.scrollLeft / g.clientWidth);
  $$(".gal-thumbs button").forEach((b, i) => {
    if (i === k) b.setAttribute("aria-current", "true");
    else b.removeAttribute("aria-current");
  });
}, true);

/* Product page */
function renderProduct(p){
  const c = p._c, t = tierOf(p), th = themeOf(p);
  const group = colourGroup(p), colours = group ? c.products.filter(v => colourGroup(v) === group) : [];
  const groups = cardGroups(ordered(c));
  const list = groups.map(card => card.variants.includes(p) ? p : card.product), i = list.indexOf(p);
  const prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
  const it = sel.get(p.id) || item(minOf(p));
  const spec = Object.assign({}, p.spec);
  const lead = leadText(p);
  const rows = [["Contents", spec.Contents], ["Box size", spec["Box size"]], ["Size", spec.Size],
    ["Finish", spec.Finish], ["Presentation", spec.Presentation], ["Branding", spec.Branding || "Custom branding available"],
    ["Lead time", lead && {text: [lead, artworkBy(p)].filter(Boolean).join("\n"), small: "Counted from when you confirm your order and artwork."}], ["Delivery", spec.Delivery]].filter(([, v]) => v);
  const dd = v => typeof v === "object" ? `${esc(v.text).replace(/\n/g, "<br>")}<small>${esc(v.small)}</small>` : esc(v).replace(/\n/g, "<br>");
  const also = groups.filter(card => card.product.tier === p.tier && card.product !== p && !card.variants.includes(p)).slice(0, mode().max);
  app.innerHTML = `<div class="wrap">
    <nav class="crumb" aria-label="Breadcrumb"><a href="#/c/${c.key}">${esc(full(c))}</a>${t ? `<a href="#/c/${c.key}/tier-${t.key}">${esc(t.title)}</a>` : ""}</nav>
    <article class="pp">
      <figure class="pp-fig">
        ${p.img ? figPhotos(p) : photo(p)}
        <figcaption>Images show the standard design, before any custom branding.${p.gallery?.some(g => g.detail) ? " Close-ups are details from the main photograph." : ""}</figcaption>
      </figure>
      <div class="pp-info">
        <p class="pp-no num">${no(p)}${th ? ` · ${esc(th.title)}` : ""}</p>
        <h1>${esc(p.name)}</h1>
        <p class="lede">${esc(p.line)}</p>
        ${colourChoices(p, colours)}
        <div class="pp-price">${priceHTML(p, true)}</div>
        <p class="pp-terms num">Per gift, in AED, excluding VAT.<br>${minimumLabel(p)}</p>
        ${hasBrandingMinimum(p) ? '<p class="pp-terms"><a class="arrow" href="#/bespoke">Enquire about a smaller unbranded order</a></p>' : ""}
        ${p.note ? `<p class="pp-note">${esc(p.note)}</p>` : ""}
        <div class="qty-row">${stepHTML(p.id, it.q, minOf(p))}
          <button type="button" class="btn" data-add="${p.id}" data-from="pp">${sel.has(p.id) ? "Update your selection" : "Add to selection"}</button></div>
        <div class="pp-opts">${optsHTML(p.id, it)}</div>
        <p class="total num" id="pp-total" aria-live="polite"></p>
        <dl class="spec">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${dd(v)}</dd>`).join("")}</dl>
        ${p.description?.length ? `<div class="about"><h2>About this piece</h2>${p.description.map(x => `<p>${esc(x)}</p>`).join("")}</div>` : ""}
      </div>
    </article>
    <nav class="pp-nav" aria-label="More pieces">
      <a href="#/p/${prev.id}"><span>Previous</span><b>${esc(prev.name)}</b></a>
      <a href="#/p/${next.id}"><span>Next</span><b>${esc(next.name)}</b></a>
    </nav>
    ${also.length ? `<section class="also"><h2>Also ${t ? esc(t.title.charAt(0).toLowerCase() + t.title.slice(1)) : "in this collection"}</h2>${gridHTML(also)}</section>` : ""}
  </div>`;
  updPPTotal();
  galOpen(openView); openView = 0;
  requestAnimationFrame(() => fitAll(app));
}
function updPPTotal(){
  const inp = $("[data-qty-for]", $(".qty-row") || document), out = $("#pp-total");
  if (!inp || !out) return;
  const p = byId(inp.dataset.qtyFor), n = parseInt(inp.value, 10) || 0, u = unitFor(p, n);
  if (n < minOf(p)) { out.innerHTML = `<span class="warn">${minimumNotice(p)}</span>`; return; }
  if (u == null) { out.textContent = `${pcs(n)}. Price on request.`; return; }
  const better = p.tiers.find(t => t.min > n && t.price < u);
  out.innerHTML = `${fmt(n)} × ${aed(u)} = <b>${aed(n * u)}</b>, excluding VAT.${better ? ` From ${fmt(better.min)} pieces, ${aed(better.price)} each.` : ""}`;
}

/* Selection and request. What the buyer types is held only while the page is open. */
let notice = "", formMem = {}, briefMem = "";
const ABROAD = "Outside the UAE";
const isBrief = form => form?.dataset.kind === "bespoke";
let briefRef = newRef();
const requestRef = form => isBrief(form) ? briefRef : reqRef;
const sending = new Set();

function renderRequestForm(brief, enabled){
  const saved = brief ? briefMem : formMem, v = k => esc(saved[k] || "");
  const emirates = ["Abu Dhabi", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah", "More than one emirate", ABROAD];
  const disabled = enabled ? "" : " disabled";
  const hasDetails = saved.phone || saved.quantity || saved.emirate || saved.date || (!brief && saved.notes);
  return `<form class="request" id="request" data-kind="${brief ? "bespoke" : "quotation"}" novalidate autocomplete="on">
    ${brief ? "" : '<h2>Request a quotation</h2><p>Your selection is attached. CADO replies by email.</p>'}
    ${brief ? `<label class="field"><span>Budget and currency</span><input class="input" name="budget" required maxlength="120" placeholder="e.g. AED 400 per gift" value="${v("budget")}"></label>
    <label class="field"><span>What do you have in mind?</span><textarea class="input" name="notes" required maxlength="1600" rows="3" placeholder="Who the gifts are for, any ideas and what you’d like us to customise">${v("notes")}</textarea></label>` : ""}
    <div class="two">
      <label class="field"><span>Company</span><input class="input" name="company" autocomplete="organization" required maxlength="160" value="${v("company")}"></label>
      <label class="field"><span>Your name</span><input class="input" name="name" autocomplete="name" required maxlength="120" value="${v("name")}"></label>
    </div>
    <label class="field"><span>Email</span><input class="input" name="email" type="email" autocomplete="email" required maxlength="160" value="${v("email")}"></label>
    <details class="request-details"${hasDetails ? " open" : ""}>
      <summary>${brief ? "Add quantity, delivery or date" : "Add delivery, phone or notes"}</summary>
      <div class="request-details-fields">
        ${brief ? `<label class="field"><span>Number of gifts</span><input class="input num" name="quantity" type="number" inputmode="numeric" min="1" value="${v("quantity")}"></label>`
                : `<label class="field"><span>Phone</span><input class="input" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="40" value="${v("phone")}"></label>`}
        <div class="two">
          <label class="field"><span>Delivery to</span><select class="select" name="emirate"><option value="">Choose a destination</option>
            ${emirates.map(e => `<option${saved.emirate === e ? " selected" : ""}>${e}</option>`).join("")}</select></label>
          <label class="field"><span>Date needed</span><input class="input" name="date" type="date" value="${v("date")}"></label>
        </div>
        <label class="field" id="country-field"${saved.emirate === ABROAD ? "" : " hidden"}><span>Country</span><input class="input" name="country" autocomplete="country-name" maxlength="80" value="${v("country")}"${saved.emirate === ABROAD ? " required" : ""}>
          <small class="hint">Delivery outside the UAE is quoted with your order.</small></label>
        ${brief ? "" : `<label class="field"><span>Notes</span><textarea class="input" name="notes" maxlength="2000" rows="3" placeholder="Anything CADO should know, such as a message card or a mix of pieces">${v("notes")}</textarea></label>`}
      </div>
    </details>
    <button type="submit" class="btn wide"${disabled}>${brief ? "Send my gifting brief" : CFG.requestEndpoint ? "Request a quote" : "Send with your email app"}</button>
    <div id="req-done" aria-live="polite"></div>
    <details class="req-alternatives"><summary>Other ways to send</summary>
      <div class="acts">
        <button type="button" class="tbtn" id="gmail-req"${disabled}>Open in Gmail</button>
        <button type="button" class="tbtn" id="copy-req"${disabled}>Copy for email</button>
      </div>
    </details>
    <p class="req-small">${CFG.preview ? "Preview only. Your details stay on this page." : brief ? "CADO will reply by email to discuss your brief." : "Your order is confirmed after you approve a quotation."}</p>
    ${PHONE ? `<div class="talk"><span>Prefer to talk?</span><p>${phoneHTML}</p></div>` : ""}
  </form>`;
}

function renderBespoke(){
  app.innerHTML = `<section class="sec"><div class="wrap bespoke-layout">
    <div class="bespoke-intro">
      <a class="arrow" href="#/c/ramadan/collection">Back to the Ramadan collection</a>
      <h1>Bespoke Ramadan gifting</h1>
      <p>Tell us your budget and who you’re gifting. We can help source the right gifts, create a presentation around your brand and plan delivery.</p>
    </div>
    ${renderRequestForm(true, true)}
  </div></section>`;
}

function renderSelection(){
  const n = sel.size;
  const lines = [...sel].map(([id, it]) => {
    const p = byId(id), u = unitFor(p, it.q), low = it.q < minOf(p);
    return `<li class="line">
      <a class="ph" href="#/p/${p.id}" tabindex="-1" aria-hidden="true">${photo(p, 'alt=""')}</a>
      <div><p class="line-name"><a href="#/p/${p.id}">${esc(p.name)}</a></p>
        <p class="line-meta num">${no(p)} · ${u != null ? `${aed(u)} per gift` : "Price on request"}<br>${minimumLabel(p)}</p></div>
      <p class="line-total num">${u != null ? aed(u * it.q) : "On request"}</p>
      <div class="line-ctl">${stepHTML(p.id, it.q, minOf(p), true)}<button type="button" class="tbtn" data-rm="${p.id}">Remove</button></div>
      <div class="line-opts">${optsHTML(p.id, it)}</div>
      ${low ? `<p class="line-warn warn">${minimumNotice(p)}</p>` : ""}
    </li>`;
  }).join("");
  const pieces = [...sel.values()].reduce((a, it) => a + it.q, 0);
  const por = [...sel.keys()].some(id => !hasPrice(byId(id)));
  app.innerHTML = `<section class="sec"><div class="wrap">
    <div class="sec-head"><div><h1>Your selection</h1>
      <p>Set quantities and options for each gift, then send the selection to CADO for a quotation.</p></div></div>
    ${notice ? `<p class="notice" role="status">${esc(notice)}</p>` : ""}
    ${RAMADAN && n ? '<a class="btn selection-jump" href="#/selection/request">Go to quote form</a>' : ""}
    <div class="sel-grid">
      <div>
        ${n ? `<ul class="lines">${lines}</ul>
        <div class="sum"><span>Indicative total</span><b class="num">${aed(selTotal())}</b></div>
        <p class="sum-note num">${cap(word(n))} ${n === 1 ? "gift" : "gifts"}, ${pcs(pieces)}. AED, excluding VAT${por ? ", plus pieces priced on request" : ""}. Your quotation confirms prices and adds delivery, and any branding or packaging not already included.</p>
        <div class="sel-acts">
          <button type="button" class="tbtn" id="share">Copy a link to this selection</button>
          <button type="button" class="tbtn" id="print">Print a summary</button>
          <button type="button" class="tbtn muted" id="clear">Clear the selection</button>
        </div>
        <div class="share-box" id="share-box" hidden><input class="input" id="share-url" readonly aria-label="Link to this selection"></div>`
        : `<div class="empty"><p>Nothing chosen yet. Add pieces from the collection, or tell us how many people in the filters, then come back here to send your request.</p>
          <div class="acts"><a class="btn" href="#/c/${COLLECTIONS[0].key}/collection">See the collection</a>${RAMADAN ? bespokeLink : ""}</div></div>`}
      </div>
      ${renderRequestForm(false, n > 0)}
    </div>
  </div></section>`;
  notice = "";
  requestAnimationFrame(() => fitAll(app));
}
function formData(form = $("#request")){ return form ? Object.fromEntries(new FormData(form)) : formMem; }
function rememberRequest(form){
  if (isBrief(form)) briefMem = formData(form);
  else formMem = formData(form);
}
function requestText(f, ref, brief){
  const cols = brief ? full(COLLECTIONS[0]) : [...new Set([...sel.keys()].map(id => full(byId(id)._c)))].join(", ");
  const lines = brief ? [
    `Budget: ${f.budget}`, `Number of gifts: ${f.quantity || "-"}`, "",
    `Gifting brief: ${f.notes}`
  ] : [
    "Pieces:", ...[...sel].map(([id, it]) => {
      const p = byId(id), u = unitFor(p, it.q);
      return `- ${no(p)} ${p.name} (${p.id}): ${fmt(it.q)} × ${u != null ? `${aed(u)} = ${aed(u * it.q)}` : "price on request"}; ${optText(it)}`;
    }), "", `Indicative total: ${aed(selTotal())}, excluding VAT`, "",
    `Notes: ${f.notes || "-"}`, "", `Selection link: ${shareUrl()}`
  ];
  return [
    `${brief ? "Bespoke gifting enquiry" : "Request for a quotation"}, reference ${ref}`, `Collection: ${cols}`, "",
    `Company: ${f.company || ""}`, `Name: ${f.name || ""}`, `Email: ${f.email || ""}`, `Phone: ${f.phone || "-"}`,
    f.emirate === ABROAD ? `Delivery to: ${f.country || "-"} (outside the UAE; delivery to be quoted)` : `Delivery to: ${f.emirate || "-"}`,
    `Date needed: ${f.date ? new Date(f.date + "T12:00").toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric"}) : "-"}`, "",
    ...lines
  ].concat(CLIENT ? [`Catalogue link code: ${CLIENT}`] : []).join("\n");
}
async function copyText(t){
  try { await navigator.clipboard.writeText(t); return true; }
  catch (e) {
    const ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (x) { ok = false; }
    ta.remove(); return ok;
  }
}
function reqDone(form, html){
  const status = $("#req-done", form);
  status.innerHTML = `<div class="req-done">${html}</div>`;
  if (form.isConnected) status.scrollIntoView({block: "nearest"});
}
/* Every piece at or above its minimum? If not, says which one and puts the cursor on its quantity.
   Used before every way of sending (email app, Gmail, copy) and before printing a summary. */
function minimumsMet(){
  const low = [...sel].filter(([id, it]) => it.q < minOf(byId(id)));
  if (!low.length) return true;
  const p = byId(low[0][0]);
  toast(`Please raise ${esc(p.name)} to its minimum of ${minimumText(p)}.`);
  $(`[data-qty-for="${p.id}"]`)?.focus();
  return false;
}
/* The same checks before every way of sending: the form's required fields and each piece's minimum.
   Returns the form data, or null with the problem shown. */
function readyRequest(form){
  const brief = isBrief(form);
  if (!brief && !sel.size) return null;
  const invalidDetails = $(":invalid", form)?.closest("details");
  if (invalidDetails) invalidDetails.open = true;
  if (!form.reportValidity()) return null;
  const f = formData(form);
  for (const field of brief ? ["company", "name", "budget", "notes"] : ["company", "name"]){
    if (!f[field].trim()){
      form.elements[field].value = "";
      form.reportValidity();
      return null;
    }
  }
  return brief || minimumsMet() ? f : null;
}
const subjectOf = (f, ref, brief) => `${brief ? "Bespoke Ramadan gifting" : "Quotation request"} ${ref}: ${f.company}`;
const refHTML = ref => `<p>Your request reference</p><p class="req-ref">${ref}</p>`;
const previewResult = form => reqDone(form, "<p>Preview complete. Your enquiry has not been sent.</p>");
async function postRequest(payload){
  const r = await fetch(CFG.requestEndpoint, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(payload)});
  return r.ok ? r.json() : null;
}
async function sendRequest(form){
  const kind = form.dataset.kind;
  if (sending.has(kind)) return;
  const f = readyRequest(form); if (!f) return;
  if (CFG.preview) return previewResult(form);

  const brief = isBrief(form), ref = requestRef(form);
  const text = requestText(f, ref, brief), subject = subjectOf(f, ref, brief);
  const email = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  if (!CFG.requestEndpoint){
    location.href = email;
    reqDone(form, `<p>Please send the enquiry in your email app.</p>${refHTML(ref)}`);
    return;
  }

  const items = brief ? [] : [...sel].map(([id, it]) => {
    const p = byId(id);
    return {id, ref: p.ref, name: p.name, qty: it.q, logo: it.logo, packaging: it.pack, unit: unitFor(p, it.q)};
  });
  const total = brief ? null : selTotal(), link = brief ? "" : shareUrl();
  const payload = {...f, kind, ref, items, total, link, collection: COLLECTIONS[0].key, client: CLIENT};
  const button = $("button[type=submit]", form), label = button.textContent;
  sending.add(kind);
  button.disabled = true; button.textContent = "Sending…";
  try {
    let receipt = await postRequest(payload);
    if (brief && receipt?.ok === false && receipt.error === "no pieces") {
      // The December 2026 deployment requires a request line. It represents the brief itself,
      // while its gift quantity and budget stay in Notes, outside the quotation totals.
      const service = {id: "BESPOKE", ref: "BRIEF", name: "Bespoke Ramadan gifting enquiry", qty: 1};
      const notes = [`Budget: ${f.budget}`, `Number of gifts: ${f.quantity || "To discuss"}`, `Gifting brief: ${f.notes}`].join(" | ");
      receipt = await postRequest({...payload, items: [service], notes});
    }
    if (receipt?.ok !== true || receipt.ref !== ref) throw new Error("No request receipt");
    track("request-sent", {via: "form", kind, ref, items: items.length, total});
    const visible = $("#request");
    if (brief) { briefMem = {}; briefRef = newRef(); }
    else { formMem = {}; reqRef = newRef(); }
    if (visible?.dataset.kind === kind) {
      visible.reset();
      for (const input of visible.elements) {
        if (input.type === "select-one") input.selectedIndex = 0;
        else if (input.matches("input, textarea")) input.value = "";
      }
      $("#country-field", visible).hidden = true;
      $("input[name=country]", visible).required = false;
      reqDone(visible, `<p>Thank you. Your enquiry has reached CADO. We’ll reply to ${esc(f.email)}.</p>${refHTML(ref)}`);
    }
  } catch {
    const visible = $("#request");
    if (visible?.dataset.kind === kind) reqDone(visible, `<p>We couldn’t confirm receipt. Try again or <a href="${esc(email)}">open an email to CADO</a> with your enquiry.</p>${refHTML(ref)}`);
  } finally {
    sending.delete(kind);
    button.disabled = false; button.textContent = label;
  }
}
/* Gmail's own compose page, for devices without an email app: addressed, with subject and body. */
const gmailUrl = (subject, body) => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
function gmailRequest(form){
  const f = readyRequest(form); if (!f) return;
  if (CFG.preview) return previewResult(form);
  const brief = isBrief(form), ref = requestRef(form);
  window.open(gmailUrl(subjectOf(f, ref, brief), requestText(f, ref, brief)), "_blank", "noopener");
  reqDone(form, `<p>Please send the enquiry in Gmail. You can also use “Copy for email” below.</p>${refHTML(ref)}`);
}
async function copyRequest(form){
  const f = readyRequest(form); if (!f) return;
  if (CFG.preview) return previewResult(form);
  const ref = requestRef(form), ok = await copyText(requestText(f, ref, isBrief(form)));
  reqDone(form, ok ? `<p>Enquiry copied. Paste it into an email to ${esc(EMAIL)} and send it.</p>${refHTML(ref)}`
                  : `<p>Your browser blocked copying. Please email ${esc(EMAIL)} with your enquiry.</p>${refHTML(ref)}`);
}

/* One-page print summary of the selection */
function buildPrintSummary(){
  const f = formMem;
  // Printing with the browser's own command (Ctrl+P) cannot be stopped, so a piece below its
  // minimum is marked on the summary itself.
  const rows = [...sel].map(([id, it]) => { const p = byId(id), u = unitFor(p, it.q), low = it.q < minOf(p);
    return `<tr><td><img src="${img(p.id)}" alt=""></td><td>${no(p)}</td><td>${esc(p.name)}<div class="o">${cap(optText(it))}</div>${low ? `<div class="o warn">Below the minimum of ${minimumText(p)}</div>` : ""}</td><td class="r">${fmt(it.q)}</td><td class="r">${u != null ? aed(u) : "On request"}</td><td class="r">${u != null ? aed(u * it.q) : ""}</td></tr>`; }).join("");
  $("#print-summary").innerHTML = `
    <div class="ps-head"><div><img src="assets/wordmark-coal.svg" alt="CADO"><h1>Selection summary</h1></div>
      <p>Reference ${reqRef}${f.company ? "<br>" + esc(f.company) : ""}${f.name ? "<br>" + esc(f.name) : ""}</p></div>
    <table class="ps-table num"><thead><tr><th></th><th>Prod. #</th><th>Piece</th><th class="r">Qty</th><th class="r">Per gift</th><th class="r">Total</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="ps-total num"><span>Indicative total, excluding VAT</span><b>${aed(selTotal())}</b></div>
    <p class="ps-note">Prices are per gift, in AED, excluding VAT, and indicative until CADO sends a quotation. The quotation adds delivery, and any branding or packaging not already included. Images show the standard design, before any custom branding.</p>
    <div class="ps-foot"><span>CADO · ${esc(EMAIL)}${PHONE ? ` · ${esc(PHONE)} (phone and WhatsApp)` : ""}</span><span>${esc(shareUrl())}</span></div>`;
}
window.addEventListener("beforeprint", () => {
  const on = document.body.dataset.route === "selection" && sel.size > 0;
  document.body.classList.toggle("print-sel", on);
  if (on) buildPrintSummary();
});
window.addEventListener("afterprint", () => document.body.classList.remove("print-sel"));

/* Feedback */
let toastTimer;
function toast(html){
  const t = $("#toast"); t.innerHTML = html; t.classList.add("on");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 3600);
}
function bump(){ const b = $(".bar-sel"); b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); }
function refreshAddButtons(){
  $$(".add[data-add]").forEach(b => { const on = sel.has(b.dataset.add); b.classList.toggle("is-in", on); b.textContent = addLabel(b.dataset.add); });
  $$(".add-dot[data-add]").forEach(b => { const on = sel.has(b.dataset.add), n = byId(b.dataset.add).name;
    b.classList.toggle("is-in", on); b.textContent = on ? "✓" : "+"; b.title = on ? "In your selection" : "Add to selection"; b.setAttribute("aria-label", `${b.title}: ${n}`); });
}

/* Events */
document.addEventListener("click", async e => {
  const gb = e.target.closest("[data-gal]");
  if (gb){ galShow(+gb.dataset.gal); return; }
  const alt = e.target.closest(".card-photo-lifestyle") && $(".card-photo-alt", e.target.closest(".card"));
  openView = alt && getComputedStyle(alt).display !== "none" && alt.matches(".ph:hover > *") ? 1 : 0;
  const swatch = e.target.closest("[data-colour]");
  if (swatch){
    if (swatch.getAttribute("aria-pressed") === "true") return;
    const card = swatch.closest(".card");
    const variants = $$("[data-colour]", card).map(button => byId(button.dataset.colour));
    const selected = byId(swatch.dataset.colour);
    colourGroup(selected).selected = selected.id;
    const previous = card.previousElementSibling, grid = card.parentElement;
    card.outerHTML = cardHTML(selected, +card.dataset.colourQty, card.classList.contains("wide"), variants);
    const replacement = previous ? previous.nextElementSibling : grid.firstElementChild;
    $(`[data-colour="${selected.id}"]`, replacement)?.focus({preventScroll:true});
    return;
  }
  if (e.target.closest('a[href$=".pdf"]')) track("pdf-opened");
  const talk = e.target.closest('a[href^="tel:"], a[href^="https://wa.me/"]');
  if (talk) track(talk.protocol === "tel:" ? "phone-tapped" : "message-tapped");
  if (e.target.closest("[data-scroll-shop]")){ e.preventDefault(); $("#collection")?.scrollIntoView({behavior: "smooth"}); return; }
  const add = e.target.closest("[data-add]");
  if (add){
    const p = byId(add.dataset.add);
    if (!sel.has(p.id) || add.dataset.from === "pp") track("added-to-selection", {id: p.id, name: p.name, from: add.dataset.from || "card"});
    if (add.dataset.from === "pp"){
      const q = Math.max(parseInt($("[data-qty-for]", $(".qty-row")).value, 10) || minOf(p), minOf(p));
      const o = Object.fromEntries($$("[data-opt]", $(".pp-opts")).map(x => [x.dataset.opt, x.checked]));
      sel.set(p.id, item(q, o.logo, o.pack)); saveSel(); bump(); renderProduct(p);
      toast(`${esc(p.name)}: ${pcs(q)} in your selection. <a href="#/selection">View selection</a>`);
      return;
    }
    if (sel.has(p.id)){ location.hash = "#/selection"; return; }
    sel.set(p.id, item(Math.max(parseInt(add.dataset.qty, 10) || minOf(p), minOf(p)))); saveSel(); bump(); refreshAddButtons();
    toast(`${esc(p.name)} added. <a href="#/selection">View selection</a>`);
    return;
  }
  const st = e.target.closest("[data-step]");
  if (st){
    const inp = $(`[data-qty-for="${st.dataset.for}"]`, st.parentElement), min = +inp.min || 1;
    inp.value = Math.max((parseInt(inp.value, 10) || min) + +st.dataset.step, min);
    inp.dispatchEvent(new Event("change", {bubbles: true}));
    return;
  }
  const rm = e.target.closest("[data-rm]");
  if (rm){ track("removed-from-selection", {id: rm.dataset.rm}); sel.delete(rm.dataset.rm); saveSel(); renderSelection(); return; }
  if (e.target.closest("#filters-btn")){ if (!document.body.classList.contains("sheet-open")) track("filters-opened"); sheet(!document.body.classList.contains("sheet-open")); return; }
  if (e.target.closest("[data-sheet-close]")){ sheet(false); $("#tiers")?.scrollIntoView(); return; }
  if (e.target.closest("[data-clear-browse]")){ browse = {q: "", people: "", tier: "", occ: "", theme: "", sort: ""}; $$("#tools input, #tools select").forEach(x => { x.value = ""; }); renderBrowse(currentCollection()); return; }
  if (e.target.closest("#share")){
    track("selection-shared", {items: sel.size});
    const url = shareUrl(), ok = await copyText(url);
    const box = $("#share-box"); box.hidden = false; $("#share-url").value = url;
    toast(ok ? "Link copied. Anyone with it sees this selection." : "Copy the link below to share this selection.");
    return;
  }
  if (e.target.closest("#print")){ if (minimumsMet()){ track("selection-printed", {items: sel.size}); window.print(); } return; }
  if (e.target.closest("#clear")){ if (confirm("Clear every piece from your selection?")){ sel.clear(); saveSel(); reqRef = newRef(); renderSelection(); } return; }
  if (e.target.closest("#gmail-req")){ gmailRequest($("#request")); return; }
  if (e.target.closest("#copy-req")){ copyRequest($("#request")); return; }
});
document.addEventListener("change", e => {
  const inp = e.target.closest("[data-qty-for]");
  if (inp){
    const id = inp.dataset.qtyFor, q = Math.max(parseInt(inp.value, 10) || 0, 0);
    if (document.body.dataset.route === "selection"){
      if (q > 0){ sel.get(id).q = q; saveSel(); } renderSelection();
      const again = $(`[data-qty-for="${id}"]`); if (again) again.focus();
    } else updPPTotal();
    return;
  }
  const opt = e.target.closest("[data-opt]");
  if (opt){
    const it = sel.get(opt.dataset.for);
    if (it){ it[opt.dataset.opt] = opt.checked; saveSel(); }
    return;
  }
  if (e.target.closest("#tools")){
    if (e.target.name && e.target.value && e.target.name !== "q") track("filter-used", {filter: e.target.name, value: e.target.value});
    // Typed fields were already shown by the input event; showing them again on leaving the field would swallow a click on Clear.
    if (e.target.name === "q" || e.target.name === "people") return;
    const f = new FormData($("#tools")); browse = {q: f.get("q") || "", people: f.get("people") || "", tier: f.get("tier") || "", occ: f.get("occ") || "", theme: f.get("theme") || "", sort: f.get("sort") || ""};
    renderBrowse(currentCollection());
    return;
  }
  if (e.target.closest("#request")){
    if (e.target.name === "emirate"){   // a country field only for delivery outside the UAE
      const abroad = e.target.value === ABROAD, cf = $("#country-field");
      cf.hidden = !abroad; $("input", cf).required = abroad;
      if (abroad) $("input", cf).focus();
    }
    rememberRequest(e.target.closest("#request"));
  }
});
let searchTimer, trackTimer;
document.addEventListener("input", e => {
  if (e.target.closest(".qty-row [data-qty-for]")) updPPTotal();
  if (e.target.closest("#tools") && (e.target.name === "q" || e.target.name === "people")){
    clearTimeout(searchTimer); const name = e.target.name, val = e.target.value;
    searchTimer = setTimeout(() => { browse[name] = val; renderBrowse(currentCollection()); }, 160);
    if (name === "q"){ clearTimeout(trackTimer); if (val.trim().length > 2) trackTimer = setTimeout(() => {
      const n = $$("#tiers .card").length, closest = !!$("#tools-sum")?.dataset.closest;   // found: gifts that match everything typed
      track("searched", {q: val.trim().toLowerCase().slice(0, 60), found: closest ? 0 : n, ...(closest ? {closest: n} : {})});
    }, 1500); }
  }
  if (e.target.closest("#request")) rememberRequest(e.target.closest("#request"));
});
document.addEventListener("submit", e => { if (e.target.id === "request"){ e.preventDefault(); sendRequest(e.target); } });
window.addEventListener("storage", e => { if (e.key === KEY){ sel = new Map((store.get(KEY, []) || []).map(([id, q, f = ""]) => [id, item(q, f.includes("l"), f.includes("p"))])); updCount(); } });

/* Layout follows the screen: rows are rebuilt when the screen crosses a breakpoint, photos refit always. */
let lastMax = mode().max, resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (mode().max !== lastMax){ lastMax = mode().max; const y = window.scrollY; document.body.dataset.route = ""; route(); window.scrollTo(0, y); }
    fitAll();
  }, 120);
});
window.addEventListener("load", () => fitAll());
document.addEventListener("load", e => { if (e.target.matches?.("img[data-box]")) fit(e.target); }, true);
document.addEventListener("error", e => {
  if (!e.target.matches?.("img[data-fallback]")) return;
  const image = e.target, fallback = image.dataset.fallback;
  delete image.dataset.fallback;
  image.removeAttribute("srcset");
  image.closest(".campaign-photo")?.classList.remove("campaign-photo");
  if (image.getAttribute("src") !== fallback) image.src = fallback;
}, true);
window.addEventListener("scroll", () => $("#bar").classList.toggle("scrolled", window.scrollY > 8), {passive: true});

/* Routing */
let homeKey = null;
function currentCollection(){ return COLLECTIONS.find(c => c.key === homeKey) || COLLECTIONS[0]; }
function route(){
  const h = decodeURIComponent(location.hash.slice(1)) || "/";
  sheet(false);   // the filters drawer never stays open over another page
  let m;
  if ((m = h.match(/^\/s\/([\dxlp.]+)/))){
    const shared = importCode(m[1]);
    if (shared.size){ sel = shared; saveSel(); notice = "This is a shared selection. It is now saved in this browser, and you can change it before sending."; }
    location.replace("#/selection"); return;
  }
  if ((m = h.match(/^\/p\/(CAD-\d+)/)) && byId(m[1])){
    const p = byId(m[1]);
    const group = colourGroup(p);
    const switchingColour = group && colourGroup(byId($(".pp [data-add]")?.dataset.add)) === group;
    const y = switchingColour ? window.scrollY : 0, gal = $(".gal");
    if (switchingColour && gal) openView = Math.round(gal.scrollLeft / gal.clientWidth);
    const focusColour = switchingColour && document.activeElement?.closest(".colour-choice");
    if (group) group.selected = p.id;
    document.body.dataset.route = "product"; homeKey = null; renderNav(p._c); renderProduct(p);
    if (focusColour) $(".pp .colour-swatch[aria-current]")?.focus({preventScroll:true});
    track("product-opened", {id: p.id, name: p.name, price: p.price ?? null});
    document.title = `${p.name} · CADO`; window.scrollTo(0, y); return;
  }
  if (h.startsWith("/selection")){
    document.body.dataset.route = "selection"; homeKey = null; renderNav(COLLECTIONS[0]); renderSelection();
    track("selection-viewed", {items: sel.size});
    document.title = "Your selection · CADO";
    if (h === "/selection/request") $("#request").scrollIntoView();
    else window.scrollTo(0, 0);
    return;
  }
  if (RAMADAN && h === "/bespoke"){
    document.body.dataset.route = "bespoke"; homeKey = null; renderNav(COLLECTIONS[0]); renderBespoke();
    document.title = "Bespoke Ramadan gifting · CADO"; window.scrollTo(0, 0); return;
  }
  m = h.match(/^\/c\/([^/]+)(?:\/([\w-]+))?/);
  const c = (m && COLLECTIONS.find(x => x.key === m[1])) || COLLECTIONS[0], sec = m && m[2];
  if (document.body.dataset.route !== "home" || homeKey !== c.key){ document.body.dataset.route = "home"; homeKey = c.key; renderHome(c); }
  renderNav(c, sec && !sec.startsWith("tier-") ? sec : (sec ? "collection" : ""));
  document.title = CFG.catalogueTitle || `CADO · ${full(c)} collection`;
  if (sec === "finder"){ $("#collection").scrollIntoView(); sheet(LUX || window.innerWidth < 720); setTimeout(() => $("#tools [name=people]")?.focus(), 50); requestAnimationFrame(() => fitAll()); return; }
  const target = sec && document.getElementById(sec);
  if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
  requestAnimationFrame(() => fitAll());
}
/* Back and Forward return to the place on the page the visitor left. Each step in the browser's history
   gets a number, kept in history.state, and its scroll position is remembered for the visit. A link
   opens a new step without a number, so it starts where route() puts it. */
const PLACES = "cado-places-" + COLLECTIONS[0].key;
let places = {}, step = null;
try { places = JSON.parse(sessionStorage.getItem(PLACES)) || {}; } catch (e) { /* private browsing: remembered until the page closes */ }
const savePlace = () => {
  if (step == null) return;
  places[step] = window.scrollY;
  try { sessionStorage.setItem(PLACES, JSON.stringify(places)); } catch (e) { /* as above */ }
};
function arrive(){
  const known = history.state?.step, y = known != null ? places[known] : null;
  step = known ?? Object.keys(places).reduce((a, k) => Math.max(a, +k), 0) + 1;
  if (known == null) history.replaceState({step}, "");
  route();
  if (y != null){ window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); }
  savePlace();
}
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("hashchange", () => { savePlace(); arrive(); });
window.addEventListener("pagehide", savePlace);
document.addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("sheet-open")) sheet(false); });
$("#preview-tag").hidden = !CFG.preview;
$("#foot-mail").href = `mailto:${EMAIL}`; $("#foot-mail").textContent = EMAIL;
if (PHONE){ const t = $("#foot-tel"); t.innerHTML = phoneHTML; t.hidden = false; }
if (CFG.pdf){ const a = $("#foot-pdf"); a.href = CFG.pdf; a.hidden = false; }
updCount();
arrive();
})();
