// Scarica la programmazione dei cinema vicini a Tivoli da comingsoon.it
// e la salva in cinema/cinema.json, letto dall'app "Cinema vicino".
// Gira su GitHub Actions: lato server il blocco CORS dei browser non esiste.
//
// Per ogni cinema:
//  1. pagina del cinema -> elenco film (id, titolo, genere, durata) e sale/prezzi di oggi
//  2. pagina "ticket" di ogni film -> orari dei prossimi giorni
//  3. se manca la durata, la si legge dalla scheda del film
// Il parser lavora sul testo della pagina, non sulle classi CSS, così regge meglio ai ritocchi grafici.
import { writeFile, readFile, mkdir } from "node:fs/promises";

const BASE = "https://www.comingsoon.it";
const OUT = "cinema/cinema.json";

// Per aggiungere un cinema basta copiare l'indirizzo della sua pagina su comingsoon.it
const CINEMA = [
  { id: "giuseppetti", nome: "Cinema Giuseppetti", luogo: "Tivoli", indirizzo: "Vicolo Inversata 5, Tivoli", tel: "0774 335087", sito: "https://www.teatrogiuseppetti.it/", path: "/cinema/roma/giuseppetti-tivoli/567/" },
  { id: "space-guidonia", nome: "The Space Guidonia", luogo: "Guidonia", indirizzo: "Via Antonio De Curtis, Guidonia Montecelio", tel: "", sito: "https://www.thespacecinema.it/cinema/guidonia/al-cinema", theSpaceId: "1007", path: "/cinema/roma/the-space-cinema-guidonia-guidonia-montecelio/441/" },
  { id: "uci-roma-est", nome: "UCI Roma Est", luogo: "Roma Est (Lunghezza)", indirizzo: "Via Collatina 858, Roma – C.C. Roma Est", tel: "", sito: "https://www.ucicinemas.it/cinema/lazio/roma/uci-cinemas-romaest-roma/", path: "/cinema/roma/uci-cinemas-roma-est/4916/" },
];

// Durate da inserire a mano quando comingsoon.it non le riporta (titolo in minuscolo -> minuti)
const DURATE = {
  "nella gioia e nel dolore": 134,
};

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA, "accept-language": "it-IT,it;q=0.9", accept: "text/html" } });
      if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
      return await r.text();
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(2000 * i);
    }
  }
}

const ENT = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", egrave: "è", eacute: "é", agrave: "à", igrave: "ì", ograve: "ò", ugrave: "ù", Egrave: "È", euro: "€", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…" };
const decode = (s) =>
  s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
   .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
   .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m);

// HTML -> righe di testo
function lines(html) {
  const t = html
    .replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|li|ul|ol|h\d|span|a|td|tr|section|article|header|footer|button|label|strong|b|small|time)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return decode(t).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
}
const strip = (h) => decode(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const hm = (h, m) => `${String(+h).padStart(2, "0")}:${m}`;

// Data di oggi in Italia, AAAA-MM-GG
const oggi = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
const [Y0, M0] = oggi.split("-").map(Number);
const MESI = { GEN: 1, FEB: 2, MAR: 3, APR: 4, MAG: 5, GIU: 6, LUG: 7, AGO: 8, SET: 9, OTT: 10, NOV: 11, DIC: 12 };
function dataDa(g, mese) {
  const m = MESI[mese.toUpperCase().slice(0, 3)];
  if (!m) return null;
  let y = Y0;
  if (m < M0 - 6) y++; // dicembre -> gennaio dell'anno dopo
  return `${y}-${String(m).padStart(2, "0")}-${String(+g).padStart(2, "0")}`;
}

const tagDa = (t) => [
  /3D/i.test(t) && "3D",
  /V\.?\s?O\b|originale/i.test(t) && "V.O.",
  /IMAX/i.test(t) && "IMAX",
  /ATMOS/i.test(t) && "Atmos",
].filter(Boolean);

// 1. Pagina del cinema
// Ogni film ha più link "?idf=NUMERO" (titolo, biglietti, altri cinema): il blocco di un film
// va dal suo primo link fino al primo link di un film diverso.
function parseCinema(html) {
  const film = [];
  const link = [...html.matchAll(/href="[^"]*\?idf=(\d+)[^"]*"/g)];
  const blocchi = [];
  for (const m of link) {
    const ult = blocchi[blocchi.length - 1];
    if (ult && ult.id === m[1]) continue;
    if (ult) ult.fine = m.index;
    blocchi.push({ id: m[1], inizio: m.index, fine: html.length });
  }
  // l'ultimo blocco si chiude dove finisce l'elenco dei film
  if (blocchi.length) {
    const u = blocchi[blocchi.length - 1];
    const stop = html.slice(u.inizio).search(/Informazioni su Cinema|Dove acquistare i biglietti/);
    if (stop > 0) u.fine = u.inizio + stop;
  }
  const seen = new Set();
  for (const b of blocchi) {
    const id = b.id;
    if (seen.has(id)) continue;
    seen.add(id);
    // si parte dall'<a> che contiene il primo link del film
    const a = html.lastIndexOf("<a", b.inizio);
    const chunk = html.slice(a >= 0 ? a : b.inizio, b.fine);
    const ticket = (chunk.match(new RegExp(`href="([^"]*\\/ticket\\/\\?idf=${id})"`)) || [])[1] || "";

    // titolo: il primo link al film con del testo dentro
    let titolo = "";
    const rt = new RegExp(`<a[^>]*\\?idf=${id}[^>]*>([\\s\\S]*?)<\\/a>`, "gi");
    let t;
    while ((t = rt.exec(chunk))) { const s = strip(t[1]); if (s) { titolo = s; break; } }

    const L = lines(chunk);
    const val = (k) => { const l = L.find((x) => x.startsWith(k + ":")); return l ? l.slice(k.length + 1).trim() : ""; };
    const orig = (L.find((x) => /^\(.*\)$/.test(x)) || "").replace(/^\(\s*|\s*\)$/g, "");
    const durata = parseInt(val("Durata")) || null;
    const scheda = (chunk.match(/href="([^"]*\/film\/[^"]+\/scheda\/)"/) || [])[1] || "";

    // sale e orari di oggi: "Sala 1 | Posti 134 | (3D)" seguita da "11.00 / 10,20€ - 14.50 / 10,20€"
    const oggiSp = [];
    let sala = null;
    for (const l of L) {
      const s = l.match(/^Sala\s+(.+?)(?:\s*\|(.*))?$/i);
      if (s) {
        sala = { sala: s[1].trim(), tags: tagDa(s[2] || "") };
        continue;
      }
      if (!sala) continue;
      // "3D", "V.O." ecc. possono stare su una riga a parte subito dopo la sala
      if (l.length < 25 && !/\d[.:]\d{2}/.test(l)) { sala.tags.push(...tagDa(l)); sala.tags = [...new Set(sala.tags)]; continue; }
      const rx = /(\d{1,2})[.:](\d{2})\s*\/\s*(\d+(?:,\d{1,2})?)\s*€/g;
      let o;
      while ((o = rx.exec(l))) oggiSp.push({ ora: hm(o[1], o[2]), sala: sala.sala, tags: sala.tags, prezzo: o[3].replace(",", ".") * 1 });
    }

    film.push({
      id,
      titolo: titolo || orig || `Film ${id}`,
      originale: orig && orig.toLowerCase() !== titolo.toLowerCase() ? orig : "",
      genere: val("Genere"),
      durata,
      uscita: val("Uscita al cinema"),
      scheda: scheda ? new URL(scheda, BASE).href : "",
      ticketPath: ticket,
      oggi: oggiSp,
    });
  }
  return film;
}

// 2. Pagina "ticket": giorni e orari
function parseTicket(html) {
  let L = lines(html);
  const i = L.findIndex((l) => /Scegli una data/i.test(l));
  if (i < 0) return [];
  L = L.slice(i + 1);
  const end = L.findIndex((l) => /^(Trova Cinema|Trova Streaming|Guida TV|Piattaforme Streaming|Ora nelle sale)$/i.test(l));
  if (end >= 0) L = L.slice(0, end);
  const txt = L.join(" ");
  const giorni = [...txt.matchAll(/(luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)\s+(\d{1,2})\s+([A-Za-z]{3})/gi)];
  const out = [];
  giorni.forEach((g, k) => {
    const data = dataDa(g[2], g[3]);
    const da = g.index + g[0].length;
    const a = k + 1 < giorni.length ? giorni[k + 1].index : txt.length;
    const orari = [...txt.slice(da, a).matchAll(/\b(\d{1,2}):(\d{2})\b/g)].map((o) => hm(o[1], o[2]));
    if (data && orari.length) out.push({ data, orari: [...new Set(orari)] });
  });
  return out;
}

// 3. Durata dalla scheda del film
async function durataDaScheda(url) {
  try {
    const L = lines(await get(url));
    for (let i = 0; i < L.length; i++) {
      const m = L[i].match(/^Durata:?\s*(\d+)?/i);
      if (m) return parseInt(m[1] || L[i + 1]) || null;
    }
  } catch (e) { console.warn("scheda:", e.message); }
  return null;
}

// The Space: il sito ufficiale ha un'API JSON completa (comingsoon ne riporta solo una parte)
const TS = "https://www.thespacecinema.it";
const titolo = (t) => t.toLowerCase().replace(/(^|[:\-–.!?]\s+|^\s*)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/^./, (c) => c.toUpperCase());
function piuGiorni(iso, n) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
async function theSpace(c) {
  const film = new Map();
  for (let i = 0; i < 14; i++) {
    const data = piuGiorni(oggi, i);
    let j;
    try {
      const r = await fetch(`${TS}/api/microservice/showings/cinemas/${c.theSpaceId}/films?showingDate=${data}T00:00:00&minEmbargoLevel=3&includesSession=true&includeSessionAttributes=true`,
        { headers: { "user-agent": UA, accept: "application/json", "accept-language": "it-IT" } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      j = await r.json();
    } catch (e) { console.warn(`${c.nome} ${data}: ${e.message}`); if (i === 0) throw e; continue; }
    for (const f of j.result || []) {
      if (!film.has(f.filmId)) film.set(f.filmId, {
        id: f.filmId,
        titolo: titolo(f.filmTitle || ""),
        originale: f.originalTitle || "",
        genere: (f.genres || []).map((g) => g[0].toUpperCase() + g.slice(1)).join(", "),
        durata: f.isDurationUnknown ? null : (f.runningTime || null),
        uscita: (f.releaseDate || "").slice(0, 10).split("-").reverse().join("/"),
        scheda: f.filmUrl || "",
        ticket: f.filmUrl || c.sito,
        soloOggi: false,
        spettacoli: [],
      });
      const F = film.get(f.filmId);
      for (const g of f.showingGroups || []) for (const x of g.sessions || []) {
        const [d, t] = (x.startTime || "").split("T");
        if (!d || !t) continue;
        const attr = (x.attributes || []).map((a) => a.value || a.name || "").join(" ");
        F.spettacoli.push({
          data: d, ora: t.slice(0, 5),
          sala: (x.screenName || "").replace(/^Sala\s*/i, ""),
          tags: tagDa(attr),
          prezzo: parseFloat((x.formattedPrice || "").replace(",", ".")) || undefined,
          ...(x.bookingUrl ? { link: TS + x.bookingUrl } : {}),
        });
      }
    }
    await sleep(300);
  }
  return [...film.values()].filter((f) => f.spettacoli.length);
}

let old = null;
try { old = JSON.parse(await readFile(OUT, "utf8")); } catch {}

const risultato = [];
for (const c of CINEMA) {
  const url = BASE + c.path;
  let film = [];
  let ufficiale = false;
  if (c.theSpaceId) {
    try { film = await theSpace(c); ufficiale = film.length > 0; } catch (e) { console.warn(`${c.nome} (sito ufficiale): ${e.message}`); }
  }
  if (!ufficiale) try {
    film = parseCinema(await get(url));
  } catch (e) {
    console.warn(`${c.nome}: ${e.message}`);
  }

  for (const f of ufficiale ? [] : film) {
    await sleep(400);
    let giorni = [];
    // alcuni cinema (es. il Giuseppetti) non vendono online: niente pagina ticket, solo gli orari di oggi
    const ticket = f.ticketPath ? new URL(f.ticketPath, BASE).href : "";
    if (ticket) {
      try { giorni = parseTicket(await get(ticket)); } catch (e) { console.warn(`${c.nome} / ${f.titolo}: ${e.message}`); }
    }
    // se la pagina ticket non dà nulla, si usano almeno gli orari di oggi
    if (!giorni.length && f.oggi.length) giorni = [{ data: oggi, orari: f.oggi.map((o) => o.ora) }];

    if (!f.durata && f.scheda) { await sleep(400); f.durata = await durataDaScheda(f.scheda); }
    if (!f.durata) f.durata = DURATE[f.titolo.toLowerCase()] || null;

    // sala, prezzo e tag: si abbinano per orario a quelli di oggi (di solito restano uguali nei giorni)
    const perOra = new Map(f.oggi.map((o) => [o.ora, o]));
    f.spettacoli = [];
    for (const g of giorni) for (const ora of g.orari) {
      const o = perOra.get(ora);
      f.spettacoli.push({ data: g.data, ora, ...(o ? { sala: o.sala, tags: o.tags, prezzo: o.prezzo } : {}) });
    }
    f.ticket = ticket || f.scheda || url;
    f.soloOggi = !ticket;
    delete f.oggi; delete f.ticketPath;
  }

  film = film.filter((f) => f.spettacoli.length);
  // se il sito non ha risposto, si tiene la programmazione precedente ancora valida
  if (!film.length) {
    const prima = old?.cinema?.find((x) => x.id === c.id);
    if (prima) {
      film = prima.film
        .map((f) => ({ ...f, spettacoli: f.spettacoli.filter((s) => s.data >= oggi) }))
        .filter((f) => f.spettacoli.length);
      if (film.length) console.warn(`${c.nome}: uso i dati precedenti`);
    }
  }
  console.log(`${c.nome}${ufficiale ? " (sito ufficiale)" : ""}: ${film.length} film, ${film.reduce((n, f) => n + f.spettacoli.length, 0)} spettacoli`);
  risultato.push({ ...c, url: ufficiale ? c.sito : url, fonte: ufficiale ? "sito ufficiale" : "comingsoon.it", film });
}

if (!risultato.some((c) => c.film.length)) throw new Error("Nessuna programmazione ricevuta: file non aggiornato");

if (old && JSON.stringify(old.cinema) === JSON.stringify(risultato)) {
  console.log("Nessuna variazione");
} else {
  await mkdir("cinema", { recursive: true });
  await writeFile(OUT, JSON.stringify({ aggiornato: new Date().toISOString(), fonte: BASE, cinema: risultato }, null, 1) + "\n");
  console.log("Salvato", OUT);
}
