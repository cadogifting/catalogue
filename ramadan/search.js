/* CADO catalogue search: what a client may type, and which gifts it should bring up.
   window.CADO_SEARCH.find(products, typed, collection) -> {hits, closest, people, budget}
     hits     the gifts that match everything that was typed
     closest  true when no gift matches it all; hits are then the gifts that match most of it
     people   a quantity written in the search ("for 100 people"), or 0
     budget   set when a bare number was read as a budget ("500"), so that the page can say so
   Rules:
   - Every match is read from the gift's own published facts (data.js), so a new gift is found without
     listing it here. Other words for a thing (CONCEPTS) only ever lead to gifts whose facts name that thing.
   - Themes and categories are not read as contents: "Coffee & tea" does not put tea in a coffee set.
   - "Leather-style" is not leather, and a thing named as not included is not found.
   - Nothing here is shown on the page.
   Tests: node catalogue/tools/test_search.js <data.js> */
(root => {
"use strict";

/* One spelling for everything: lower case, no accents, hyphens as spaces, one form of each Arabic letter. */
const plain = s => String(s ?? "").normalize("NFKD").replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u0640]/g, "").toLowerCase()
  .replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06f0-\u06f9]/g, d => d.charCodeAt(0) - 0x6f0)
  .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[’']/g, "").replace(/(\d)[,٬](?=\d{3})/g, "$1");
/* Singular and plural as one word. */
const stem = w => w.length < 4 || /\d|ss$/.test(w) ? w : w.replace(/ies$/, "y").replace(/(ss|x|ch|sh)es$/, "$1").replace(/([^s])s$/, "$1");
const words = s => plain(s).split(/[^a-z0-9\u0621-\u064a]+/).filter(Boolean).map(stem);
const line = s => ` ${words(s).join(" ")} `;

/* What a gift's page says, as one line of words. */
const clean = s => String(s ?? "")
  .replace(/([.;])\s+/g, "$1\n").split("\n").filter(x => !/\bnot (included|suitable)\b/i.test(x)).join(" ")
  .replace(/\b(leather|crystal|wood)-(style|tone|grain|finish|effect)\b/gi, " ")     // looks like it, is not stated to be it
  .replace(/\boud wood\b/gi, "oud").replace(/\bcompatible smartphone\b/gi, " ")
  .replace(/\b(frame|ring|flower)\b/gi, " ")            // a verb, a burner's rim and a saucer's shape: none is the gift
  .replace(/\bmetal bowl\b/gi, "metal").replace(/\bmother-of-pearl\b/gi, "pearlshell");        // so that "mother" does not find it
const indexes = new WeakMap();
function index(p){
  let x = indexes.get(p);
  if (!x){
    const s = p.spec || {};
    x = {
      name: line(clean(p.name)),
      text: line([p.name, p.line, ...(p.description || []), s.Contents, s.Finish, s.Presentation].map(clean).join(" ; ")),
      branding: plain(s.Branding), delivery: plain(s.Delivery), category: plain(p.category), tier: plain(p.tier),
      occasions: (p.occasions || []).map(plain).join(" ; "),
      days: Math.max(0, ...(p.lead || []).map(l => Math.max(...(String(l.days).match(/\d+/g) || [999]).map(Number)))) || 999
    };
    indexes.set(p, x);
  }
  return x;
}
const says = (p, ...terms) => terms.some(t => index(p).text.includes(line(t)));
const about = (...terms) => p => says(p, ...terms);
const inCategory = (re, ...terms) => p => re.test(index(p).category) || says(p, ...terms);
const band = re => p => re.test(index(p).tier);
const all = () => true;

/* [what a client may type, which gifts that means]. The longest match wins; plurals and small typing
   mistakes are handled for every word, so neither needs listing. */
const INCENSE = about("bakhoor", "incense", "mabkhara");
const CUPS = about("cup", "finjan");
const SWEET = ["date", "chocolate", "sweet", "honey", "dried fruit"];
const TOP = band(/boardroom|key-relationships/);
const CONCEPTS = [
  // Occasions
  ["ramadan, ramadhan, ramazan, ramzan, ramadam, ramdan, ramadan kareem, ramadan mubarak, ramadan karim, holy month, رمضان, رمضان كريم, رمضان مبارك, شهر رمضان, رمضانيه", (p, c) => c === "ramadan" || /ramadan/.test(index(p).occasions)],
  ["eid, eed, eid al fitr, eid ul fitr, eid fitr, eid mubarak, eidiya, eidiyah, عيد, عيد الفطر, عيد مبارك, عيديه", (p, c) => c === "ramadan" || /\beid\b(?! al etihad)/.test(index(p).occasions)],
  ["national day, uae national day, eid al etihad, union day, اليوم الوطني, عيد الاتحاد", p => /national day|etihad/.test(index(p).occasions)],
  ["iftar, futoor, ftoor, iftaar, suhoor, suhur, sohour, suhoor table, ghabga, إفطار, فطور, سحور, غبقه", about("iftar", "dallah", "finjan", "coffee", "tea", "date", "plate")],

  // Coffee and tea
  ["arabic coffee, gahwa, gahwah, qahwa, qahwah, kahwa, kahwah, arabic coffee set, قهوه عربيه, قهوه", about("arabic coffee", "dallah", "finjan")],
  ["turkish, turkey, turkiye, تركي, تركيه", about("turkish", "turkey")],
  ["coffee, coffe, cofee, cafe, بن", about("coffee", "dallah", "finjan")],
  ["v60, v 60, pour over, pourover, filter coffee, drip coffee, dripper, specialty coffee, قهوه مقطره", about("v60", "pour over")],
  ["tea, chai, shai, karak, شاي", about("tea")],
  ["dallah, dalla, dellah, della, دله, دلال", about("dallah")],
  ["coffee pot, pot, ركوه, cezve, ibrik", about("coffee pot", "dallah")],
  ["cup, finjan, finjaan, finjal, fenjan, fincan, demitasse, coffee cup, فنجان, فناجين, فنجال, كوب, اكواب", CUPS],
  ["tea glass, tea cup, teacup, istikan, istikana, estikana, estikan, استكان, استكانه", about("tea glass")],
  ["glass, glassware, زجاج", about("glass", "glassware")],

  ["coffee tea, tea coffee, coffee and tea, tea and coffee, شاي وقهوه, قهوه وشاي", about("coffee", "dallah", "finjan", "tea")],

  // Incense and fragrance
  ["oud bakhoor, oud and bakhoor, bakhoor and oud", INCENSE],
  ["bakhoor, bakhour, bakhur, bakhor, bukhoor, bukhour, bukhur, bukhor, bokhoor, bokhour, incense, insence, frankincense burner, بخور", INCENSE],
  ["mabkhara, mabkharah, mabkhra, mabkhar, mubkhara, mubkharah, mubkhar, mibkhara, mobkhar, medkhan, madkhan, midkhan, madkhana, incense burner, bakhoor burner, oud burner, burner, censer, مبخره, مباخر, مدخن", about("mabkhara", "incense burner", "bakhoor burner", "wooden burner")],
  ["oud, oudh, aoud, oode, ood, oudh wood, oud wood, agarwood, عود", about("oud")],
  ["perfume, parfum, room spray, home spray, air freshener, spray, عطر, عطور", about("spray", "perfume")],
  ["fragrance, home fragrance, scent, scented, aroma, aromatic, smell", inCategory(/fragrance/, "fragrance", "perfume", "spray")],
  ["candle, شمعه, شموع", about("candle")],

  // Things to eat
  ["date sweet, dates and sweets, dates and chocolates, date chocolate", about(...SWEET)],
  ["date, tamr, tamar, tamer, khajoor, khajur, تمر, تمور", about("date")],
  ["chocolate, choco, choc, شوكولاته, شوكولا, شوكلاته, شكولاته", about("chocolate")],
  ["sweet, treat, candy, dessert, confectionery, halwa, حلويات, حلوي", about(...SWEET)],
  ["food, edible, gourmet, snack, delicacy, nibble, اكل, طعام", about(...SWEET, "nut")],
  ["nut, dry fruit, dried fruit, مكسرات", about("nut", "dried fruit")],
  ["honey, عسل", about("honey")],

  // Other things
  ["keyring, key ring, keychain, key chain, key holder, key fob, ميداليه, ميداليات", about("keyring")],
  ["telescope, telescop, astronomy, stargazing, star, moon, hestia, تلسكوب", about("telescope")],
  ["tech, technology, gadget, electronic, electronics, device, smart gift, تقنيه", inCategory(/technology/, "telescope")],
  ["decor, home decor, decoration, decorative, home accessory, ornament, home, ديكور", p => /home decor/.test(index(p).category) || says(p, "home")],
  ["art heritage, art and heritage", about("art", "artwork", "artist", "heritage")],
  ["art, artwork, artistic, artist, painting, فن", about("art", "artwork", "artist", "painted")],
  ["horse, equestrian, equine, horse riding, stallion, خيل, حصان, خيول", about("horse", "equestrian")],
  ["khanjar, khanjer, dagger, خنجر", about("khanjar")],
  ["tray, catchall, valet tray, صينيه", about("tray", "catchall")],
  ["plate, dish, صحن, صحون", about("plate")],
  ["tableware, serveware, dinnerware, crockery, drinkware, hostess, host", about("plate", "cup", "finjan", "tea glass", "dallah")],
  ["book, كتاب", about("book")],
  ["hospitality, majlis, diwaniya, diwan, مجلس, ضيافه", about("hospitality", "majlis", "dallah", "finjan", "guest", "tea glass", "arabic coffee")],
  ["hamper, gift basket, basket, gift hamper, gift chest, chest, trunk, سله, صندوق", p => says(p, "chest") || (/gift sets/.test(index(p).category)) || (says(p, "dallah", "mabkhara", "arabic coffee") && says(p, "date", "coffee bean"))],
  ["desk, desk accessory, office, office gift, desktop, مكتب", p => band(/every-desk/)(p) || says(p, "desk", "office")],

  // Look and material
  ["wood, wooden, timber, خشب, خشبي", about("wood", "wooden", "walnut")],
  ["leather, جلد", about("leather")],
  ["pearl, mother of pearl, mop, nacre, صدف", about("pearlshell", "pearl")],
  ["velvet, velvety, مخمل", about("velvet", "velvety")],
  ["porcelain, china, fine china, بورسلان", about("porcelain")],
  ["ceramic, pottery, سيراميك", about("ceramic", "porcelain")],
  ["silk, silky, حرير", about("silk")],
  ["metallic", about("metallic", "metal")],
  ["gold, golden, 24k, 24k gold, gold plated, ذهب, ذهبي", about("gold")],
  ["silver, فضه, فضي", about("silver")],
  ["blue, ازرق", about("blue", "navy", "teal")],
  ["green, اخضر", about("green", "olive", "teal")],
  ["red, احمر", about("red", "raspberry", "burgundy")],
  ["burgundy, maroon, عنابي", about("burgundy")],
  ["pink, وردي", about("pink", "blush", "rose")],
  ["yellow, اصفر", about("yellow", "mustard")],
  ["purple, violet, lilac, بنفسجي", about("purple")],
  ["brown, tan, بني", about("brown", "tan", "camel brown")],
  ["beige, cream, creme, ivory, off white, neutral, بيج", about("beige", "cream", "sand", "ivory")],
  ["grey, gray, رمادي", about("grey", "smoke")],
  ["black, اسود", about("black")],
  ["white, ابيض", about("white")],
  ["colourful, colorful, multicolour, multicolor", about("multicolour")],
  ["handmade, hand made, handcrafted, hand crafted, artisan, artisanal, craft, craftsmanship, يدوي", about("handmade")],
  ["heritage, traditional, tradition, cultural, culture, arabian, arabic, arab, khaleeji, gulf, local, تراث, تراثي, تقليدي, خليجي", inCategory(/traditional|cultural/, "heritage", "traditional", "dallah", "mabkhara", "khoos", "arabic")],
  ["emirati, uae, emirates, united arab emirates, u a e, dubai, abu dhabi, الامارات, امارات, اماراتي, دبي", about("emirati", "emirates", "uae")],
  ["khoos, khous, khoos weaving, al khoos, palm weaving, خوص", about("khoos")],
  ["talli, tali, تلي", about("talli")],
  ["sadu, al sadu, sado, سدو", about("sadu")],
  ["woven, weaving, weave", about("woven", "weaving")],

  // Who it is for
  ["vip, vvip, vip client, vip guest, royal family, executive, ceo, chairman, chairwoman, board, board member, boardroom, director, minister, ministry, leadership, senior management, management, boss, manager, high end, luxury, luxurious, premium, exclusive, prestige, prestigious, high level, كبار الشخصيات, فاخر, فاخره, فخم, فخمه, مدير", p => TOP(p) || says(p, "premium")],
  ["key relationship", band(/key-relationships/)],
  ["client, customer, partner, business partner, عميل, عملاء, شريك, شركاء", band(/clients-and-partners|key-relationships|boardroom/)],
  ["employee, staff, team, colleague, every desk, coworker, workforce, worker, موظف, موظفين, فريق", band(/every-desk/)],
  ["cheap, cheapest, affordable, economical, budget friendly, low budget, inexpensive, small gift, رخيص", band(/every-desk/)],
  ["couple, pair, duo, his and hers, his hers, him and her", about("duo", "pair", "his hers")],
  ["him, her, his, hers, woman, women, lady, ladies, man, men, gents, gentleman, gentlemen, wife, husband, نساء, رجال", about("his hers")],

  // Branding, packing and timing
  ["logo, branded, branding, custom branding, custom logo, company logo, with our logo, company name, custom, customised, customized, customise, customize, customisation, customization, customizable, customisable, bespoke, شعار, لوجو, مخصص", p => /logo|brand|custom/.test(index(p).branding)],
  ["personalised, personalized, personalise, personalize, personalisation, personalization, with name, شخصي", p => /personalis|card|engrav|custom|your (logo|design)/.test(index(p).branding)],
  ["engraved, engraving, engrave, laser, laser engraving, نقش, حفر", p => /engrav/.test(index(p).branding)],
  ["card, message card, greeting card, gift card, message, بطاقه", p => /card/.test(index(p).branding) || says(p, "card")],
  ["free delivery, delivery included, delivery, free shipping, shipping, توصيل", p => /included/.test(index(p).delivery)],
  ["urgent, urgently, quick, fast, fast delivery, quick delivery, express, rush, last minute, مستعجل", p => index(p).days <= 10]
];
/* Words that say "a gift from this catalogue" or nothing at all: alone they bring up everything, beside
   other words they are left out. */
const ANY = `gift, gifting, present, giveaway, give away, corporate, corporate gift, business, company, souvenir, collection, catalogue, catalog,
  product, item, option, idea, selection, price, all, everything, anything, any, something, thing, list, range, gift set, set, kit, pack, box, gift box, package, piece,
  hadiya, hadaya, هديه, هدايا, هدايا شركات, شركات, طقم, اطقم, علبه, مجموعه, 2026, 2027, 1448`;
const FILLER = `a, an, the, and, or, of, for, with, without branding, in, on, to, by, from, at, per, my, our, your, me, us, we, i, is, are, have, has, do, you, it, its, some, need, want,
  looking, look, find, show, search, please, buy, order, nice, best, good, great, beautiful, elegant, unique, special, style, type, colour, color, coloured, colored, made, inside, include, including, year, month, season,
  budget, aed, dhs, dh, dirham, each, about, around, under, below, over, above, than, less, more, only, between, people, person, hi, hello, مع, من, في, علي, او, و, درهم, ل, عن, اريد, سعر, لون`;

const TABLE = new Map();      // the words typed, as one key -> the gifts they mean
const LONGEST = 4;
const keyOf = t => words(t).join(" ");
const put = (list, test) => list.split(",").map(keyOf).filter(Boolean).forEach(k => { if (!TABLE.has(k)) TABLE.set(k, test); });
CONCEPTS.forEach(([list, test]) => put(list, {test}));
put(ANY, {any: true}); put(FILLER, {filler: true});
const KNOWN = [...new Set([...TABLE.keys()].flatMap(k => k.split(" ")))].filter(w => w.length >= 5);

/* One typing mistake in a word of five letters or more, two in a longer one; the first letter must be right. */
function near(a, b){
  const max = a.length >= 8 ? 2 : 1;
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > max) return 9;
  let before = [], row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++){
    const next = [i];
    for (let j = 1; j <= b.length; j++){
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    before = row; row = next;
  }
  return row[b.length] <= max ? row[b.length] : 9;
}
function correct(w, vocabulary){
  if (w.length < 5 || /\d/.test(w)) return "";
  let best = "", d = 9;
  for (const v of vocabulary){ const n = near(w, v); if (n < d){ d = n; best = v; } }
  return best;
}

/* Budgets and quantities written in the search; what is read is taken out of the text. (No look-behind in
   these patterns: iPhones before iOS 16.4 cannot read it.) */
function numbers(typed){
  let s = ` ${plain(typed).replace(/[\u2010-\u2015\u2212]/g, "-").replace(/\bv ?60\b/g, "pourover")} `, min = 0, max = Infinity, people = 0;
  const N = "(\\d+(?:\\.\\d+)?)\\s*(k(?![a-z]))?", CUR = "(?:aed|dhs?|dirhams?|درهم)", C = `(?:${CUR}\\.?\\s*)?`, E = `(?:\\s*${CUR}\\b\\.?)?`;
  const val = (n, k) => Number(n) * (k ? 1000 : 1);
  const take = (re, fn) => { s = s.replace(new RegExp(re), (...m) => ` ${fn(...m) || ""} `); };
  take(`(\\d+)\\s*(?:\\+\\s*)?(?:people|persons?|pax|guests?|employees?|staff|colleagues?|clients?|customers?|pcs|pieces?|units?|gifts?|sets?|boxes|شخص|موظف|قطعه|هديه)(?![a-z])`, (m, n) => {
    people = Number(n); const who = m.match(/employees?|staff|colleagues?|clients?|customers?|موظف/); return who ? who[0] : ""; });
  take("(?:moq|minimum(?: order)?(?: quantity)?|min\\.?(?: order| qty| quantity)|qty|quantity)\\s*(?:of\\s*)?(\\d+)", (m, n) => { people = people || Number(n); });
  take("min(?:imum)?\\.?\\s*(\\d{1,2})(?!\\d)", (m, n) => { people = people || Number(n); });
  take(`(?:between\\s+|from\\s+)?${C}${N}${E}\\s*(?:-|to|and|الي)\\s*${C}${N}${E}(?!\\s*(?:cm|ml|days?))`, (m, a, ak, b, bk) => {
    if (val(b, bk) < 100) return m;      // "5 to 10" is no budget
    min = val(a, ak || (bk && Number(a) < Number(b) ? bk : "")); max = val(b, bk); });
  take(`(?:under|below|less than|up to|upto|max(?:imum)?|within|not more than|cheaper than|until|<=?|اقل من|تحت|حتي)\\s*${C}${N}${E}`, (m, n, k) => { max = val(n, k); });
  take(`(?:over|above|more than|at least|starting(?: from| at)?|from|>=?|اكثر من|فوق)\\s*${C}${N}${E}`, (m, n, k) => { min = val(n, k); });
  take(`(?:around|about|approx(?:imately)?|circa|~|حوالي)\\s*${C}${N}${E}`, (m, n, k) => { min = val(n, k) * .75; max = val(n, k) * 1.25; });
  take(`(?:${CUR}\\.?\\s*${N}|${N}\\s*${CUR}(?![a-z]))`, (m, a, ak, b, bk) => { max = a ? val(a, ak) : val(b, bk); });
  take(`budget\\s*(?:of|is|:)?\\s*${N}`, (m, n, k) => { max = val(n, k); });
  take("(\\d+(?:\\.\\d+)?)k(?![a-z])", (m, n) => { if (/^(18|21|22|24)$/.test(n)) return m; max = val(n, "k"); });   // 24k is gold
  return {rest: s, min, max, people};
}

const COUNT = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const cache = new WeakMap();
function vocabularyOf(products){
  let v = cache.get(products);
  if (!v){
    const list = key => [...new Set(products.flatMap(p => index(p)[key].trim().split(" ")))];
    cache.set(products, v = {text: list("text"), name: list("name"), close: [...new Set([...KNOWN, ...list("text").filter(w => w.length >= 5)])]});
  }
  return v;
}
function literal(w, products, last){
  const v = vocabularyOf(products);
  if (v.text.includes(w)) return p => says(p, w);
  // Still typing: the start of a longer word counts, from three letters for a gift's name, from four elsewhere.
  if (last && w.length >= 3 && v.name.some(x => x.startsWith(w))) return p => index(p).name.includes(` ${w}`);
  if (w.length >= 4 && v.text.some(x => x.startsWith(w))) return p => index(p).text.includes(` ${w}`);
  return null;
}
/* Arabic joins "the", "and", "for" and "with" to the word. */
const arabicForms = w => /^[\u0621-\u064a]/.test(w) ? [w, ...["وال", "بال", "ال", "لل", "و", "ل", "ب"].filter(x => w.startsWith(x) && w.length - x.length >= 2).map(x => w.slice(x.length))] : [w];

function clausesOf(text, products, out){
  const tokens = words(text), clauses = [];
  for (let i = 0; i < tokens.length;){
    let hit = null, n = Math.min(LONGEST, tokens.length - i);
    for (; n > 0 && !hit; n--) for (const first of arabicForms(tokens[i])){
      const rest = tokens.slice(i + 1, i + n);
      hit = TABLE.get([first, ...rest].join(" ")) || TABLE.get([first, ...rest.map(w => w.replace(/^ال(?=..)/, ""))].join(" "));
      if (hit) break;
    }
    if (hit){ i += n + 1; clauses.push(hit); continue; }
    const w = tokens[i], last = i === tokens.length - 1; i++;
    const num = /^\d+$/.test(w) ? Number(w) : 0;
    if (num){
      if (num <= 12 && vocabularyOf(products).text.includes(COUNT[num])){ clauses.push({test: p => says(p, COUNT[num])}); continue; }
      if (num >= 100){ out.budget = num; continue; }
    }
    let test = literal(w, products, last);
    if (!test){
      // Still typing one of the words above: "rama", "perf". One or two letters say nothing yet.
      if (last && w.length < 3 && !num){ if (!clauses.length) clauses.push({any: true}); continue; }
      const starts = last && w.length >= 3 && [...TABLE.keys()].find(k => k.startsWith(w) && k[w.length] !== " " && k.length >= (w.length > 3 ? 0 : 6) && TABLE.get(k).test);
      const fixed = starts || correct(w, vocabularyOf(products).close);
      const t = fixed && TABLE.get(fixed);
      if (t) { clauses.push(t); continue; }
      if (fixed) test = literal(fixed, products, false);
    }
    clauses.push({test, unknown: !test});
  }
  return clauses;
}

const priceOf = p => p.price;
function find(products, typed, collection = ""){
  const q = String(typed ?? "").trim();
  if (!q) return {hits: products, closest: false, people: 0, budget: 0};
  // A product number, as it is written on the page or in the sheet.
  const n = q.match(/^(?:prod(?:uct)?\.?\s*(?:#|no\.?|number)?\s*|no\.?\s*|#\s*)?(?:cad-?)?0*(\d{1,5})$/i);
  if (n){
    const own = products.filter(p => parseInt(p.ref, 10) === parseInt(n[1], 10));
    if (own.length || !/^\d+$/.test(q) || Number(q) < 100) return {hits: own, closest: false, people: 0, budget: 0};
  }
  const {rest, min, max, people} = numbers(q), out = {budget: 0};
  const clauses = clausesOf(rest, products, out);
  const priced = min > 0 || max < Infinity || out.budget > 0, top = Math.min(max, out.budget || Infinity);
  const inBudget = p => !priced || (priceOf(p) != null && priceOf(p) >= min && priceOf(p) <= top);
  const real = clauses.filter(c => c.test || c.unknown);
  const passes = c => p => !!c.test && c.test(p, collection);
  const reply = (hits, closest = false) => ({hits, closest, people, budget: out.budget});
  if (!real.length){
    // Only general words, a budget or a quantity: everything that fits it.
    return clauses.some(c => c.any) || priced || people ? reply(products.filter(inBudget)) : reply([]);
  }
  const exact = products.filter(p => inBudget(p) && real.every(c => passes(c)(p)));
  if (exact.length) return reply(exact);
  // Nothing has it all: the gifts that have most of it, inside the budget where one was given.
  if (real.length + (priced ? 1 : 0) < 2) return reply([]);
  const score = p => real.filter(c => passes(c)(p)).length;
  const pool = products.filter(inBudget), best = Math.max(0, ...pool.map(score));
  return best ? reply(pool.filter(p => score(p) === best), true) : reply([]);
}

const api = {find};
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CADO_SEARCH = api;
})(typeof window === "undefined" ? globalThis : window);
