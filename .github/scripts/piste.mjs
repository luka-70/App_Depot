// Raccoglie impianti e piste aperte nelle stazioni sciistiche di Lazio e Abruzzo
// e li salva in piste/piste.json, letto dall'app "Piste aperte".
// Gira su GitHub Actions.
//
// Fonti, dalla più precisa alla più generica:
//  1. siti dei gestori (Roccaraso, Ovindoli, Campo Felice): elenco di ogni impianto e pista
//  2. abruzzoparchi.it: riepilogo di tutte le stazioni abruzzesi
//  3. dovesciare.it: riepilogo di riserva, usato quando ha una data più recente
//  4. skiinfo.it: stazioni del Lazio e date di apertura previste
// Se una fonte non risponde, per quella parte restano i dati precedenti con la loro data.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const OUT = "piste/piste.json";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export const URLS = {
  parchi: "https://www.abruzzoparchi.it/BollettinoNeveAbruzzo.aspx",
  dsAbruzzo: "https://www.dovesciare.it/bollettinoneve/regione/abruzzo",
  dsLazio: "https://www.dovesciare.it/bollettinoneve/regione/lazio",
  skAbruzzo: "https://www.skiinfo.it/abruzzo/bollettino-neve",
  skLazio: "https://www.skiinfo.it/lazio/bollettino-neve",
  cfImpianti: "https://www.campofelice.it/ita/impianti.php",
  cfPiste: "https://www.campofelice.it/ita/piste.php",
  roccaraso: "https://roccaraso.net/impianti-e-piste/index.html",
  ovindoli: "https://ovindolimagnola.it/live/",
};

// parchi = come riconoscere la stazione su abruzzoparchi.it; ds / sk = nome nell'indirizzo di dovesciare.it / skiinfo.it
export const STAZIONI = [
  { id: "roccaraso", nome: "Roccaraso – Rivisondoli", luogo: "Aremogna, Monte Pratello, Pizzalto (AQ)", regione: "Abruzzo", parchi: /roccaraso/i, ds: "roccaraso", sk: "roccaraso-rivisondoli", sito: URLS.roccaraso, webcam: "https://roccaraso.net/webcam-live/", tel: "0864 62336" },
  { id: "campo-felice", nome: "Campo Felice", luogo: "Rocca di Cambio (AQ)", regione: "Abruzzo", parchi: /campo felice/i, ds: "campo_felice", sk: "campo-felice", sito: URLS.cfImpianti, webcam: "https://campofelice.it/ita/webcam.html", tel: "0862 914507" },
  { id: "ovindoli", nome: "Ovindoli Monte Magnola", luogo: "Ovindoli (AQ)", regione: "Abruzzo", parchi: /ovindoli/i, ds: "ovindoli", sk: "ovindoli", sito: URLS.ovindoli, webcam: "https://ovindolimagnola.it/live/#webcam", tel: "0863 705058" },
  { id: "campo-imperatore", nome: "Campo Imperatore", luogo: "L'Aquila", regione: "Abruzzo", parchi: /campo imperatore/i, ds: "campo_imperatore", sk: "campo-imperatore", sito: "https://www.ilgransasso.it/piste-e-impianti/", tel: "0862 606143" },
  { id: "pescasseroli", nome: "Pescasseroli", luogo: "Pescasseroli (AQ)", regione: "Abruzzo", parchi: /pescasseroli/i, ds: "pescasseroli", sk: "pescasseroli", sito: "https://www.sciareapescasseroli.it/impianti-piste.html", webcam: "https://www.skylinewebcams.com/it/webcam/italia/abruzzo/laquila/pescasseroli.html", tel: "0863 910725" },
  { id: "majelletta", nome: "Majelletta – Mammarosa", luogo: "Pretoro, Rapino (CH)", regione: "Abruzzo", parchi: /mammarosa/i, ds: "majelletta", sk: "passo-lanciano-majelletta", sito: "https://www.majellettawe.it/", tel: "0871 896160" },
  { id: "passo-lanciano", nome: "Passo Lanciano", luogo: "Pretoro (CH)", regione: "Abruzzo", parchi: /marcantonio|passo lanciano/i, sito: "https://www.passolanciano.ski", webcam: "https://www.skylinewebcams.com/it/webcam/italia/abruzzo/pescara/passalanciano.html", tel: "0871 896200" },
  { id: "campo-di-giove", nome: "Campo di Giove", luogo: "Campo di Giove (AQ)", regione: "Abruzzo", parchi: /campo di giove/i, ds: "campo_di_giove", sk: "campo-di-giove-maiella", sito: "https://www.maiellaparkexperience.com", tel: "348 018 7350" },
  { id: "pescocostanzo", nome: "Pescocostanzo – Vallefura", luogo: "Pescocostanzo (AQ)", regione: "Abruzzo", parchi: /vallefura/i, ds: "pescocostanzo", sk: "pescocostanzo", sito: "https://vallefura.it", tel: "351 810 0985" },
  { id: "passo-godi", nome: "Scanno – Passo Godi", luogo: "Scanno (AQ)", regione: "Abruzzo", parchi: /passo godi/i, ds: "scanno", sk: "scanno-passo-godi" },
  { id: "monte-rotondo", nome: "Scanno – Monte Rotondo", luogo: "Scanno (AQ)", regione: "Abruzzo", sk: "scanno-monte-rotondo" },
  { id: "camporotondo", nome: "Camporotondo", luogo: "Cappadocia (AQ)", regione: "Abruzzo", parchi: /camporotondo/i, ds: "campo_rotondo", sk: "cappadocia-campo-rotondo" },
  { id: "marsia", nome: "Marsia", luogo: "Tagliacozzo (AQ)", regione: "Abruzzo", parchi: /marsia/i },
  { id: "prati-di-tivo", nome: "Prati di Tivo", luogo: "Pietracamela (TE)", regione: "Abruzzo", parchi: /prati di tivo/i, ds: "prati_tivo", sk: "prati-di-tivo", sito: "https://www.pratiditivo.it", tel: "0861 959605" },
  { id: "prato-selva", nome: "Prato Selva", luogo: "Fano Adriano (TE)", regione: "Abruzzo", parchi: /prato selva/i, ds: "prato_selva" },
  { id: "monte-piselli", nome: "Monte Piselli – San Giacomo", luogo: "Valle Castellana (TE)", regione: "Abruzzo", parchi: /monte piselli/i, ds: "monte_piselli" },
  { id: "pizzoferrato", nome: "Pizzoferrato – Gamberale", luogo: "Pizzoferrato (CH)", regione: "Abruzzo", parchi: /pizzoferrato/i },
  { id: "terminillo", nome: "Terminillo", luogo: "Pian de' Valli (RI)", regione: "Lazio", ds: "terminillo", sk: "terminillo", sito: "https://www.funiviaterminillo.it/", tel: "0746 261129" },
  { id: "campo-stella", nome: "Campo Stella", luogo: "Leonessa (RI)", regione: "Lazio", ds: "leonessa", sk: "campo-stella-leonessa" },
  { id: "campocatino", nome: "Campocatino", luogo: "Guarcino (FR)", regione: "Lazio", ds: "campocatino", sk: "campocatino" },
  { id: "campo-staffi", nome: "Campo Staffi", luogo: "Filettino (FR)", regione: "Lazio", ds: "campo_staffi", sk: "campo-staffi" },
  { id: "livata", nome: "Monte Livata", luogo: "Subiaco (RM)", regione: "Lazio", ds: "livata", sk: "monte-livata" },
  { id: "selvarotonda", nome: "Selvarotonda", luogo: "Cittareale (RI)", regione: "Lazio", ds: "selvarotonda" },
];

/* ---------- testo ---------- */
const ENT = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", egrave: "è", eacute: "é", agrave: "à", igrave: "ì", ograve: "ò", ugrave: "ù", rsquo: "’", ndash: "–", mdash: "—", middot: "·" };
const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m);
export const strip = (h) => decode(h.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const righeTab = (html) => [...html.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)].map((m) => ({
  html: m[0], celle: [...m[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => strip(c[1])),
}));
const coppia = (s, rx) => { const m = (s || "").match(rx); return m ? [+m[1].replace(",", "."), +m[2].replace(",", ".")] : null; };
const metri = (s) => { const m = (s || "").match(/\d[\d.]*/); return m ? +m[0].replace(/\./g, "") : null; };
const fase = (s) => /prepara|battitura/i.test(s) ? "preparazione" : /apert/i.test(s) ? "aperto" : "chiuso";
const RX_STATO = /^(apert[oa]|chius[oa]|in preparazione|in battitura)$/i;

// Data e ora locali italiane, "AAAA-MM-GGTHH:MM"
export const adesso = (d = new Date()) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};
const dataIt = (s) => { const m = (s || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s*(?:ore|alle)?\s*(\d{1,2})[.:](\d{2}))?/); return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` + (m[4] ? `T${m[4].padStart(2, "0")}:${m[5]}` : "") : null; };
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
function dataBreve(s, oggi) { // "26 dic" -> data più vicina a oggi
  const m = (s || "").match(/\b(\d{1,2})\s+(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)/i);
  if (!m) return null;
  const mm = MESI.indexOf(m[2].toLowerCase()) + 1, [y, mo] = oggi.split("-").map(Number);
  const anno = mm - mo > 6 ? y - 1 : mo - mm > 6 ? y + 1 : y;
  return `${anno}-${String(mm).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

/* ---------- riepiloghi ---------- */
export function leggiParchi(html) {
  const out = {};
  for (const b of strip(html).split(/Stazione:\s*/i).slice(1)) {
    const m = b.match(/^(.{3,90}?)\s*Stato:\s*(.{3,40}?)\s*-\s*Neve:\s*(.{0,30}?)\s*-/i);
    if (!m) continue;
    const st = STAZIONI.find((s) => s.parchi?.test(m[1]));
    if (!st || out[st.id]) continue;
    const testa = b.slice(0, 900), cm = (k) => { const x = m[3].match(new RegExp(k + "\\s*(\\d+)", "i")); return x ? +x[1] : null; };
    out[st.id] = {
      testo: m[2], neve: [cm("min"), cm("max")],
      impianti: coppia(testa, /impianti aperti:\s*(\d+)\s*\/\s*(\d+)/i), piste: coppia(testa, /piste aperte:\s*(\d+)\s*\/\s*(\d+)/i),
      data: dataIt((testa.match(/Ultimo aggiornamento:\s*(.{0,30})/i) || [])[1]), fonte: "Abruzzo Parchi", url: URLS.parchi,
    };
  }
  if (Object.keys(out).length < 5) throw new Error("pagina cambiata: stazioni non riconosciute");
  return out;
}
export function leggiDovesciare(html) {
  const out = {};
  for (const r of righeTab(html)) {
    const slug = (r.html.match(/\/bollettinoneve\/([a-z_]+)["'?#]/) || [])[1];
    const st = slug && STAZIONI.find((s) => s.ds === slug);
    const data = dataIt(r.celle.join(" "));
    if (!st || !data || out[st.id]) continue;
    const su = r.celle.map((c) => coppia(c, /([\d.,]+)\s*su\s*([\d.,]+)/)).filter(Boolean);
    const n = r.celle.slice(1, 3).map((c) => /^\d+$/.test(c) ? +c : null);
    out[st.id] = { testo: su[0]?.[0] > 0 ? "Aperto" : "Chiuso", neve: n, impianti: su[0] || null, km: su[1] || null, piste: null, data, fonte: "Dove Sciare", url: `https://www.dovesciare.it/bollettinoneve/${slug}` };
  }
  return out;
}
export function leggiSkiinfo(html, regione, oggi) {
  const out = {}, rx = new RegExp(`/${regione}/([a-z-]+)/(?:bollettino-neve|stazione-sciistica)["'?#]`, "g");
  const link = [...html.matchAll(rx)];
  link.forEach((m, i) => {
    const st = STAZIONI.find((s) => s.sk === m[1]);
    if (!st) return;
    let k = i + 1; while (link[k]?.[1] === m[1]) k++;
    const t = strip("<a " + html.slice(m.index, link[k]?.index ?? m.index + 3000)).slice(0, 400);
    const n = [...t.matchAll(/(\d+)\s*\/\s*(\d+)/g)].map((x) => [+x[1], +x[2]]);
    const o = (out[st.id] ??= {});
    if (n.length && !o.impianti) { o.impianti = n[0]; o.piste = n[1] || null; }
    else if (!n.length && !o.apertura) o.apertura = dataBreve(t, oggi);
  });
  return out;
}

/* ---------- siti dei gestori ---------- */
export function leggiCampoFelice(htmlImp, htmlPiste, ora) {
  const elenco = (html) => {
    let iL = -1; const v = [];
    for (const { celle } of righeTab(html)) {
      if (celle.some((c) => /^lunghezza/i.test(c))) { iL = celle.findIndex((c) => /^lunghezza/i.test(c)); continue; }
      const stato = celle.find((c) => RX_STATO.test(c)), nome = celle.find((c) => /[a-z]{3}/i.test(c) && !RX_STATO.test(c));
      if (stato && nome) v.push({ nome, stato: fase(stato), ...(iL >= 0 && metri(celle[iL]) ? { m: metri(celle[iL]) } : {}) });
    }
    return v;
  };
  const t = strip(htmlImp), impianti = coppia(t, /Impianti aperti\s*:\s*(\d+)\s*\/\s*(\d+)/i), piste = coppia(t, /Piste aperte\s*:\s*(\d+)\s*\/\s*(\d+)/i);
  if (!impianti || !piste) throw new Error("riepilogo non trovato");
  const neve = coppia(t, /Neve \(min\/max\)\s*:\s*(\d+)\s*\/\s*(\d+)/i);
  const eImp = elenco(htmlImp).map((x) => { const m = x.nome.match(/^(Seggiovia|Skilift|Tappeto|Telecabina)\s+(.+)$/i); return m ? { ...x, nome: m[2], tipo: m[1] } : x; });
  return { testo: (t.match(/Stato\s*:\s*([A-Za-z]+)/) || [])[1] || "", impianti, piste, neve: neve?.[1] ? neve : [null, null], elencoImpianti: eImp, elencoPiste: elenco(htmlPiste), data: ora, fonte: "campofelice.it", url: URLS.cfImpianti };
}

// Le schede di Roccaraso sono righe di testo che finiscono con lo stato: "A5 |", "Gravare Dx", "07:30-16:30", "APERTO"
export function schedeRoccaraso(testo) {
  let L = testo.split("\n").map((l) => l.trim()).filter(Boolean);
  L = L.slice(L.map((l) => /^impianti$/i.test(l)).lastIndexOf(true) + 1);
  const v = []; let buf = [], zona = "";
  for (const l of L) {
    if (/^(Pizzalto|Aremogna.*Montepratello|Aremogna|Montepratello)$/i.test(l) && !buf.length) { zona = l; continue; }
    if (!RX_STATO.test(l)) { buf.push(l); continue; }
    const orario = buf.find((x) => /^\d\d:\d\d\s*-\s*\d\d:\d\d$/.test(x)), tipo = buf.find((x) => /^(Seggiovia|Cabinovia|Skilift|Sciovia|Tapis roulant|Telecabina)$/i.test(x));
    const nome = buf.filter((x) => x !== orario && x !== tipo).join(" ").replace(/\s*\|\s*/g, " ").replace(/"/g, "").replace(/\s+/g, " ").trim();
    if (nome) v.push({ nome, stato: fase(l), ...(tipo ? { tipo } : {}), ...(orario ? { orario } : {}), zona });
    buf = [];
  }
  return v;
}
export function leggiRoccaraso({ piste: tp, impianti: ti }, ora) {
  const t = tp.replace(/\s+/g, " ");
  const piste = coppia(t, /Piste\s*(\d+)\s*\/\s*(\d+)\s*\d+\s*%/i), impianti = coppia(t, /Impianti\s*(\d+)\s*\/\s*(\d+)/i);
  if (!piste?.[1] || !impianti?.[1]) throw new Error("dati non ancora caricati");
  const avviso = (tp.split("\n").find((l) => l.includes(" — ")) || "").split(/\s—(?:\s|$)/).map((s) => s.trim()).filter(Boolean);
  return { testo: impianti[0] ? "Aperto" : "Chiuso", impianti, piste, km: coppia(t, /([\d.,]+)\s*km\s*\/\s*([\d.,]+)\s*km/i), avviso: [...new Set(avviso)].join(". "), elencoImpianti: schedeRoccaraso(ti), elencoPiste: schedeRoccaraso(tp), data: ora, fonte: "roccaraso.net", url: URLS.roccaraso };
}
export function leggiOvindoli({ testo, impianti: ri, piste: rp }, ora) {
  const t = testo.replace(/\s+/g, " ");
  const impianti = coppia(t, /(\d+)\s*\/\s*(\d+)\s*Impianti aperti/i), piste = coppia(t, /(\d+)\s*\/\s*(\d+)\s*Piste aperte/i);
  if (!impianti || !piste) throw new Error("riepilogo non trovato");
  const el = (rr) => rr.map((r) => {
    const stato = r.celle.find((c) => RX_STATO.test(c.trim())), l = r.celle.join(" ").match(/Lunghezza\s*([\d.]+)\s*m/i);
    return stato && r.nome ? { nome: [r.sigla, r.nome].filter(Boolean).join(" "), tipo: r.tipo, stato: fase(stato), ...(l ? { m: metri(l[1]) } : {}) } : null;
  }).filter(Boolean);
  return { testo: impianti[0] ? "Aperto" : "Chiuso", impianti, piste, neve: coppia(t, /(\d+)\s*[–-]\s*(\d+)\s*cm/) || [null, null], km: coppia(t, /([\d,]+)\s*\/\s*([\d,]+)\s*km/i), elencoImpianti: el(ri), elencoPiste: el(rp), data: ora, fonte: "ovindolimagnola.it", url: URLS.ovindoli };
}

/* ---------- unione ---------- */
export function unisci(f, prima, ora) {
  const oggi = ora.slice(0, 10);
  return STAZIONI.map(({ parchi, ds, sk, ...st }) => {
    const vecchia = prima?.stazioni?.find((s) => s.id === st.id);
    const riepiloghi = [f.parchi?.[st.id], f.dsAbruzzo?.[st.id], f.dsLazio?.[st.id]].filter((x) => x?.data);
    // a parità di giorno vince la prima fonte dell'elenco
    let r = riepiloghi.reduce((a, b) => !a || b.data.slice(0, 10) > a.data.slice(0, 10) ? b : a, null);
    // "chiuso per la stagione" resta valido finché un'altra fonte non segnala impianti aperti
    if (/stagione/i.test(f.parchi?.[st.id]?.testo || "") && !r.impianti?.[0]) r = f.parchi[st.id];
    if (f.gestori?.[st.id]) r = f.gestori[st.id].neve ? f.gestori[st.id] : { ...f.gestori[st.id], neve: r?.neve, neveFonte: r?.neve?.some((x) => x != null) ? r.fonte : "" };
    // gestore irraggiungibile: se oggi l'avevamo già letto, vale ancora
    else if (vecchia?.elencoImpianti && vecchia.data?.slice(0, 10) === oggi) r = vecchia;
    const sci = f.skAbruzzo?.[st.id] || f.skLazio?.[st.id] || {};
    if (!r && sci.impianti) r = { testo: "Aperto", impianti: sci.impianti, piste: sci.piste, data: ora, fonte: "Skiinfo", url: `https://www.skiinfo.it/${st.regione.toLowerCase()}/${sk}/bollettino-neve` };
    if (!r && sci.apertura) r = { testo: "Chiuso", data: ora, fonte: "Skiinfo", url: `https://www.skiinfo.it/${st.regione.toLowerCase()}/${sk}/bollettino-neve` };
    if (!r && vecchia) r = vecchia;
    r = r || {};
    const imp = r.impianti?.[0], pis = r.piste?.[0] ?? r.km?.[0];
    const stato = !r.data ? "nd"
      : /stagione/i.test(r.testo || "") ? "stagione"
      : imp > 0 && pis > 0 ? "sciabile"
      : imp > 0 ? "impianti"
      : /^apert/i.test(r.testo || "") && imp == null ? "sciabile" : "chiusa";
    const apertura = ["chiusa", "nd"].includes(stato) && sci.apertura >= oggi ? sci.apertura : null;
    return { ...st, stato, testo: r.testo || "", impianti: r.impianti || null, piste: r.piste || null, km: r.km || null, neve: r.neve || [null, null], neveFonte: r.neveFonte || "", avviso: r.avviso || "", apertura, elencoImpianti: r.elencoImpianti, elencoPiste: r.elencoPiste, data: r.data || null, fonte: r.fonte || "", url: r.url || "" };
  });
}

/* ---------- rete ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, n = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "it-IT,it;q=0.9", accept: "text/html" }, signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) { if (i >= n) throw e; await sleep(2000 * i); }
  }
}
async function conBrowser(fn) {
  const { default: pp } = await import("puppeteer-core");
  const b = await pp.launch({ channel: "chrome", headless: true, args: ["--no-sandbox"] });
  try { const p = await b.newPage(); await p.setUserAgent(UA); await p.setViewport({ width: 1200, height: 900 }); return await fn(p); } finally { await b.close(); }
}
const clicca = (p, nome) => p.evaluate((n) => { const e = [...document.querySelectorAll("button,[role=tab]")].find((x) => x.textContent.trim().toLowerCase() === n); if (!e) throw new Error("scheda " + n + " non trovata"); e.click(); }, nome);
export const paginaRoccaraso = (p) => (async () => {
  await p.goto(URLS.roccaraso, { waitUntil: "domcontentloaded", timeout: 40000 });
  await p.waitForFunction(() => /\d+\s*\/\s*[1-9]\d*/.test(document.body.innerText) && /\n\s*(APERTO|CHIUSO)\s*\n/i.test(document.body.innerText.replace(/^[\s\S]*\nImpianti\n/i, "\n")), { timeout: 40000 });
  const piste = await p.evaluate(() => document.body.innerText);
  await clicca(p, "impianti"); await sleep(1500);
  return { piste, impianti: await p.evaluate(() => document.body.innerText) };
})();
export const paginaOvindoli = (p) => (async () => {
  await p.goto(URLS.ovindoli, { waitUntil: "domcontentloaded", timeout: 40000 });
  await p.waitForFunction(() => /Impianti aperti/i.test(document.body.innerText) && document.querySelector("table tr"), { timeout: 40000 });
  const righe = () => p.evaluate(() => [...document.querySelectorAll("table tr")].filter((r) => r.offsetParent).map((r) => {
    const h = r.querySelector("th") || r.cells[0], s = h.querySelector("strong"), nome = (s || h).textContent.trim();
    return { nome, sigla: (h.textContent.trim().match(/^\d{2}(?=\D)/) || [""])[0], tipo: s?.nextElementSibling?.textContent.trim() || "", celle: [...r.cells].map((c) => c.innerText.replace(/\s+/g, " ").trim()) };
  }));
  const testo = await p.evaluate(() => document.body.innerText), impianti = await righe();
  await clicca(p, "piste"); await sleep(2500);
  return { testo, impianti, piste: await righe() };
})();

export async function raccogli(rete, prima, ora = adesso()) {
  const oggi = ora.slice(0, 10), f = { gestori: {} }, fonti = {};
  const prova = async (nome, fn) => {
    try { await fn(); fonti[nome] = { ok: true, data: ora }; }
    catch (e) { fonti[nome] = { ok: false, data: prima?.fonti?.[nome]?.data || null, errore: String(e.message).slice(0, 120) }; console.warn(`! ${nome}: ${e.message}`); }
  };
  await prova("Abruzzo Parchi", async () => { f.parchi = leggiParchi(await rete.get(URLS.parchi)); });
  await prova("Dove Sciare", async () => { f.dsAbruzzo = leggiDovesciare(await rete.get(URLS.dsAbruzzo)); f.dsLazio = leggiDovesciare(await rete.get(URLS.dsLazio)); });
  await prova("Skiinfo", async () => {
    f.skLazio = leggiSkiinfo(await rete.get(URLS.skLazio), "lazio", oggi); f.skAbruzzo = leggiSkiinfo(await rete.get(URLS.skAbruzzo), "abruzzo", oggi);
    if (!Object.keys(f.skLazio).length) throw new Error("pagina cambiata: stazioni del Lazio non riconosciute");
  });
  await prova("campofelice.it", async () => { f.gestori["campo-felice"] = leggiCampoFelice(await rete.get(URLS.cfImpianti), await rete.get(URLS.cfPiste), ora); });
  await prova("roccaraso.net", async () => { f.gestori.roccaraso = leggiRoccaraso(await rete.roccaraso(), ora); });
  await prova("ovindolimagnola.it", async () => { f.gestori.ovindoli = leggiOvindoli(await rete.ovindoli(), ora); });
  if (!Object.values(fonti).some((x) => x.ok)) throw new Error("Nessuna fonte raggiungibile");
  return { aggiornato: ora, fonti, stazioni: unisci(f, prima, ora) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const prima = await readFile(OUT, "utf8").then(JSON.parse).catch(() => null);
  const dati = await raccogli({ get, roccaraso: () => conBrowser(paginaRoccaraso), ovindoli: () => conBrowser(paginaOvindoli) }, prima);
  await mkdir("piste", { recursive: true });
  await writeFile(OUT, JSON.stringify(dati, null, 1) + "\n");
  for (const s of dati.stazioni) console.log(s.id.padEnd(18), s.stato.padEnd(9), "impianti", s.impianti?.join("/") ?? "–", "piste", s.piste?.join("/") ?? "–", s.data, s.fonte);
}
