"use strict";
/* AnimeDB — UI database animasi-db (81.491 video, 23 channel resmi).
   Data: data-1..3.js hasil scripts/build_ui_data.py dari raw/*.videos.jsonl.
   Video = [video_id, channel_index, title, duration_sec, view_count, pos] */
const CHANNELS = window.__ANIMASI_CHANNELS__;
const VIDEOS = window.__ANIMASI_DB_PARTS__.flat(); // shard 1 saja (6.000 video)
const byId = new Map(VIDEOS.map((v, i) => [v[0], i]));
let fullDataReady = false;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("animedb:" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("animedb:" + k, JSON.stringify(v)); } catch {} },
};

/* ---------- ikon SVG ---------- */
const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10.5L12 3l9 7.5V21h-6v-6H9v6H3z" stroke-linejoin="round"/></svg>',
  shorts: '<svg viewBox="0 0 24 24"><path fill="#ff0033" d="M17.8 3.2c.5-.3 1.1-.1 1.4.4l2 3.6c.3.5.1 1.1-.4 1.4l-3.6 2c-.5.3-1.1.1-1.4-.4l-2-3.6c-.3-.5-.1-1.1.4-1.4zM6.2 20.8c-.5.3-1.1.1-1.4-.4l-2-3.6c-.3-.5-.1-1.1.4-1.4l3.6-2c.5-.3 1.1-.1 1.4.4l2 3.6c.3.5.1 1.1-.4 1.4z"/><path fill="currentColor" d="M10 8.5v7l6-3.5z"/></svg>',
  subs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M7 3h10M10 11l5 3-5 3z" fill="currentColor" stroke="none"/></svg>',
  history: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3.5 12a8.5 8.5 0 1 1 2.5 6M3.5 12H7M3.5 12l-.5-3.5M12 8v4.5l3 2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12v18l-6-4.5L6 21z" stroke-linejoin="round"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  like: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 21V10M7 10l4.5-7c1.6 0 2.5 1 2.5 2.6L13.4 9H20a1 1 0 0 1 1 1.2l-1.2 8A2 2 0 0 1 17.8 20H7M3 10h4v11H3z" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 5l7 6-7 6v-4C7 13 4.5 15.5 3 19c0-7 4-11 11-11z" stroke-linejoin="round"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.5 4.5l1.5 1.5m12 12l1.5 1.5m0-15L18.5 6M6 18l-1.5 1.5" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z" stroke-linejoin="round"/></svg>',
  external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M20 4L11 13M9 5H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

/* ---------- format ---------- */
function fmtViews(n) {
  if (n == null) return "Penayangan belum tercatat";
  if (n >= 1e9) return trimNum(n / 1e9) + " M x ditonton";
  if (n >= 1e6) return trimNum(n / 1e6) + " jt x ditonton";
  if (n >= 1e3) return trimNum(n / 1e3) + " rb x ditonton";
  return n + " x ditonton";
}
const trimNum = (x) => (x >= 100 ? Math.round(x) : x.toFixed(1).replace(".", ",").replace(",0", ""));
const fmtCount = (n) => n.toLocaleString("id-ID");
function fmtDur(s) {
  if (s == null) return "";
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), d = s % 60;
  const mm = h ? String(m).padStart(2, "0") : m, dd = String(d).padStart(2, "0");
  return h ? `${h}:${mm}:${dd}` : `${mm}:${dd}`;
}
const PALETTE = ["#c2185b", "#7b1fa2", "#303f9f", "#00796b", "#e65100", "#5d4037",
  "#455a64", "#ad1457", "#00695c", "#283593", "#6a1b9a", "#2e7d32"];
function avatarHTML(ch, cls = "") {
  const words = ch.name.replace(/[\[\]()]/g, "").split(/\s+/).filter(Boolean);
  const init = ((words[0]?.[0] || "?") + (words[1]?.[0] || "")).toUpperCase();
  const color = PALETTE[[...ch.slug].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length];
  return `<span class="avatar ${cls}" style="background:${color}" aria-hidden="true">${esc(init)}</span>`;
}
const thumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const thumbSet = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg 320w`;

/* ---------- klasifikasi kasar (dari judul + durasi) ---------- */
const EP_RE = /(episode|eps?\b|ep\.|#\s?\d|第\s?\d+\s?[話话回]|s\d+e\d+|season\s?\d)/i;
function kindOf(v) {
  const t = v[2].toLowerCase(), d = v[3];
  if ((d != null && d <= 60) || t.includes("#shorts")) return "shorts";
  if (/\b(movie|film)\b|劇場版|the movie/.test(t) || (d != null && d >= 5400)) return "film";
  if (/\b(trailer|teaser|preview|pv|cm)\b|予告|特報/.test(t)) return "trailer";
  if (/opening|ending|non-credit|op theme|ed theme|主題歌/.test(t)) return "oped";
  if (EP_RE.test(v[2])) return "episode";
  return "lainnya";
}
const KINDS = [];
function kindAt(i) { return KINDS[i] ?? (KINDS[i] = kindOf(VIDEOS[i])); }

/* ---------- state ---------- */
let chip = "semua";           // filter kategori di beranda
let homeList = [];            // indeks video yang sedang ditampilkan
let rendered = 0;             // sudah dirender berapa
const PAGE = 24;
let listState = null;         // untuk view-list / channel (batch render generik)

const CHIPS = [
  ["semua", "Semua"], ["episode", "Episode"], ["shorts", "Shorts"],
  ["film", "Film"], ["trailer", "Trailer & PV"], ["oped", "OP / ED"],
  ["populer", "Terpopuler"], ["panjang", "20 menit+"],
];

/* ---------- kartu video ---------- */
function cardHTML(i, pos = 99) {
  const v = VIDEOS[i], ch = CHANNELS[v[1]];
  const prio = pos < 4 ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<article class="card">
    <a class="thumb" href="#/watch/${v[0]}" aria-label="${esc(v[2])}">
      <img ${prio} decoding="async" width="320" height="180" src="${thumb(v[0])}"
        srcset="${thumbSet(v[0])}" sizes="(max-width:900px) 100vw, 400px" alt="" onerror="this.style.opacity=0">
      ${v[3] != null ? `<span class="dur">${fmtDur(v[3])}</span>` : ""}
    </a>
    <div class="card-meta">
      <a href="#/channel/${ch.slug}" aria-label="${esc(ch.name)}">${avatarHTML(ch)}</a>
      <div class="card-text">
        <a href="#/watch/${v[0]}"><h3 class="card-title">${esc(v[2])}</h3></a>
        <p class="card-sub"><a href="#/channel/${ch.slug}">${esc(ch.name)}</a><br>${fmtViews(v[4])}</p>
      </div>
    </div></article>`;
}
function shortCardHTML(i) {
  const v = VIDEOS[i];
  return `<article class="short-card">
    <a class="short-thumb" href="#/watch/${v[0]}" aria-label="${esc(v[2])}">
      <img loading="lazy" decoding="async" width="270" height="480" src="${thumb(v[0])}" alt="" onerror="this.style.opacity=0"></a>
    <a href="#/watch/${v[0]}"><h3 class="short-title">${esc(v[2])}</h3></a>
    <p class="short-sub">${fmtViews(v[4])}</p></article>`;
}
function relatedHTML(i) {
  const v = VIDEOS[i], ch = CHANNELS[v[1]];
  return `<a class="related-card" href="#/watch/${v[0]}">
    <span class="related-thumb"><img loading="lazy" decoding="async" width="168" height="94" src="${thumb(v[0])}" alt="" onerror="this.style.opacity=0">
    ${v[3] != null ? `<span class="dur">${fmtDur(v[3])}</span>` : ""}</span>
    <span class="related-text"><span class="related-title">${esc(v[2])}</span>
    <span class="related-sub">${esc(ch.name)}<br>${fmtViews(v[4])}</span></span></a>`;
}

/* ---------- batch render dengan IntersectionObserver ---------- */
function batchRender(container, list, renderItem, sentinel, onDone) {
  let n = 0;
  const step = () => {
    const slice = list.slice(n, n + PAGE);
    container.insertAdjacentHTML("beforeend",
      slice.map((item, k) => renderItem(item, n + k)).join(""));
    n += slice.length;
    if (n >= list.length) { obs.disconnect(); onDone && onDone(); }
  };
  const obs = new IntersectionObserver((e) => { if (e[0].isIntersecting) step(); },
    { rootMargin: "800px" });
  obs.observe(sentinel);
  step();
  return obs;
}
let activeObs = [];
function stopObservers() { activeObs.forEach((o) => o.disconnect()); activeObs = []; }

/* ---------- beranda ---------- */
function buildHomeList() {
  if (chip === "semua") return VIDEOS.map((_, i) => i);
  if (chip === "populer")
    return VIDEOS.map((_, i) => i).sort((a, b) => (VIDEOS[b][4] || 0) - (VIDEOS[a][4] || 0));
  if (chip === "panjang") return VIDEOS.map((_, i) => i).filter((i) => (VIDEOS[i][3] || 0) >= 1200);
  return VIDEOS.map((_, i) => i).filter((i) => kindAt(i) === chip);
}
function renderChips() {
  $("#chips").innerHTML = CHIPS.map(([k, label]) =>
    `<button class="chip ${k === chip ? "active" : ""}" data-chip="${k}" role="tab"
      aria-selected="${k === chip}">${label}</button>`).join("");
}
function shortsShelfHTML() {
  const shorts = [];
  for (let i = 0; i < VIDEOS.length && shorts.length < 16; i++)
    if (kindAt(i) === "shorts" && (VIDEOS[i][4] || 0) > 50000) shorts.push(i);
  if (!shorts.length) return "";
  return `<div class="shorts-shelf">
    <div class="shorts-shelf-head">${I.shorts}<h2>Shorts</h2></div>
    <div class="shorts-row">${shorts.map(shortCardHTML).join("")}</div></div>`;
}
function showHome(list, headHTML = "") {
  stopObservers();
  showView("home");
  renderChips();
  const head = $("#home-head");
  head.hidden = !headHTML; head.innerHTML = headHTML;
  $("#empty").hidden = list.length > 0;
  if (!list.length) $("#empty").innerHTML =
    `<h2>Tidak ada hasil</h2><p>Coba kata kunci atau filter lain.</p>`;
  const grid = $("#grid"); grid.innerHTML = "";
  $("#grid-end").hidden = true;
  let first = true;
  activeObs.push(batchRender(grid, list, cardHTML, $("#sentinel"), () => {
    const end = $("#grid-end");
    end.hidden = false;
    end.textContent = list.length > PAGE
      ? `Sudah menampilkan semua ${fmtCount(list.length)} video.` : "";
  }));
  // sisipkan rak Shorts setelah baris pertama (hanya beranda "Semua")
  if (chip === "semua" && !headHTML) {
    const shelf = document.createElement("div");
    shelf.innerHTML = shortsShelfHTML();
    const node = shelf.firstElementChild;
    if (node) grid.insertBefore(node, grid.children[8] || null);
  }
  window.scrollTo(0, 0);
}

/* ---------- pencarian (ranking: diawali query paling atas) ---------- */
function searchVideos(q) {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  const wordRe = new RegExp("(^|[^\\p{L}\\p{N}])" +
    needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "u");
  const scored = [];
  for (let i = 0; i < VIDEOS.length; i++) {
    const t = VIDEOS[i][2].toLowerCase();
    let score = -1;
    if (t.startsWith(needle)) score = 0;
    else if (wordRe.test(t)) score = 1;
    else if (t.includes(needle)) score = 2;
    else if (CHANNELS[VIDEOS[i][1]].name.toLowerCase().includes(needle)) score = 3;
    if (score >= 0) scored.push([score, -(VIDEOS[i][4] || 0), i]);
  }
  scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return scored.map((s) => s[2]);
}
function showSearch(q) {
  chip = "semua";
  const list = searchVideos(q);
  showHome(list, `<h1>Hasil untuk “${esc(q)}”</h1>
    <p>${fmtCount(list.length)} video ditemukan dari ${CHANNELS.length} channel resmi.</p>`);
}

/* ---------- channel ---------- */
let channelSort = "terbaru";
function showChannel(slug) {
  stopObservers();
  const idx = CHANNELS.findIndex((c) => c.slug === slug);
  if (idx < 0) return showHome(buildHomeList());
  const ch = CHANNELS[idx];
  showView("channel");
  const subs = new Set(store.get("subs", []));
  $("#channel-head").innerHTML = `
    <div class="channel-banner"></div>
    <div class="channel-info">${avatarHTML(ch)}
      <div><h1>${esc(ch.name)}</h1>
        <p class="handle">${esc(ch.handle)}</p>
        <p class="stats">${fmtCount(ch.count)} video di database · total ${fmtViews(ch.views).replace(" x ditonton", "")} penayangan tercatat</p>
        <button class="btn-sub ${subs.has(slug) ? "subbed" : ""}" data-sub="${slug}">
          ${subs.has(slug) ? "Disubscribe" : "Subscribe"}</button>
        <a class="btn-sub" style="display:inline-grid;place-items:center;margin-left:8px;background:var(--chip);color:var(--text)"
           href="${esc(ch.url)}" target="_blank" rel="noopener">Buka di YouTube</a>
      </div></div>`;
  $("#channel-tabs").innerHTML = `<span class="tab active">Video</span>
    <a class="tab" href="#/channels">Semua channel</a>
    <div class="sort-wrap">${[["terbaru", "Terbaru"], ["populer", "Terpopuler"], ["terlama", "Terlama"]]
      .map(([k, l]) => `<button class="sort-chip ${k === channelSort ? "active" : ""}" data-sort="${k}">${l}</button>`).join("")}
    </div>`;
  let list = VIDEOS.map((v, i) => i).filter((i) => VIDEOS[i][1] === idx);
  if (channelSort === "populer") list.sort((a, b) => (VIDEOS[b][4] || 0) - (VIDEOS[a][4] || 0));
  if (channelSort === "terlama") list.sort((a, b) => VIDEOS[b][5] - VIDEOS[a][5]);
  if (channelSort === "terbaru") list.sort((a, b) => VIDEOS[a][5] - VIDEOS[b][5]);
  const grid = $("#channel-grid"); grid.innerHTML = "";
  activeObs.push(batchRender(grid, list, cardHTML, $("#channel-sentinel")));
  $("#channel-tabs").querySelectorAll("[data-sort]").forEach((b) =>
    b.onclick = () => { channelSort = b.dataset.sort; showChannel(slug); });
  bindSubButtons();
  window.scrollTo(0, 0);
}

/* ---------- tonton ---------- */
function showWatch(id) {
  stopObservers();
  const i = byId.get(id);
  if (i == null) return showHome(buildHomeList());
  const v = VIDEOS[i], ch = CHANNELS[v[1]];
  showView("watch");
  const subs = new Set(store.get("subs", []));
  const saved = new Set(store.get("saved", []));
  const liked = new Set(store.get("liked", []));
  // riwayat
  const hist = store.get("history", []).filter((x) => x !== id);
  hist.unshift(id); store.set("history", hist.slice(0, 200));

  $("#watch-main").innerHTML = `
    <div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${v[0]}?autoplay=1&rel=0"
      title="${esc(v[2])}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
      allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <div class="watch-pad">
      <h1 class="watch-title">${esc(v[2])}</h1>
      <div class="watch-row">
        <div class="watch-channel">
          <a href="#/channel/${ch.slug}">${avatarHTML(ch)}</a>
          <div><a class="name" href="#/channel/${ch.slug}">${esc(ch.name)}</a>
          <div class="handle">${esc(ch.handle)} · ${fmtCount(ch.count)} video</div></div>
        </div>
        <button class="btn-sub ${subs.has(ch.slug) ? "subbed" : ""}" data-sub="${ch.slug}">
          ${subs.has(ch.slug) ? "Disubscribe" : "Subscribe"}</button>
        <div class="watch-actions">
          <div class="pill-group">
            <button class="pill ${liked.has(id) ? "on" : ""}" id="btn-like">${I.like}Suka</button>
            <span class="pill-sep"></span>
            <button class="pill" id="btn-save">${I.bookmark}${saved.has(id) ? "Tersimpan" : "Simpan"}</button>
          </div>
          <div class="pill-group"><button class="pill" id="btn-share">${I.share}Bagikan</button></div>
        </div>
      </div>
      <div class="watch-desc">
        <span class="desc-stats">${fmtViews(v[4])}${v[3] != null ? " · durasi " + fmtDur(v[3]) : ""}</span>
        <p>Dari channel resmi <a href="${esc(ch.url)}" target="_blank" rel="noopener">${esc(ch.name)}</a>,
        diputar lewat embed YouTube. Kalau embed dimatikan pemilik channel,
        <a href="https://www.youtube.com/watch?v=${v[0]}" target="_blank" rel="noopener">tonton langsung di YouTube</a>.</p>
        <p style="color:var(--muted)">Tercatat di database animasi-db (panen 16 Des 2026) · ID video ${v[0]}</p>
      </div>
    </div>`;
  // terkait: channel sama (dekat posisinya) + judul mirip
  const related = [];
  for (let j = 0; j < VIDEOS.length && related.length < 30; j++) {
    if (j !== i && VIDEOS[j][1] === v[1] && Math.abs(VIDEOS[j][5] - v[5]) <= 40) related.push(j);
  }
  related.sort((a, b) => Math.abs(VIDEOS[a][5] - v[5]) - Math.abs(VIDEOS[b][5] - v[5]));
  if (related.length < 20) {
    const words = new Set(v[2].toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3));
    for (let j = 0; j < VIDEOS.length && related.length < 24; j++) {
      if (j === i || related.includes(j)) continue;
      const t = VIDEOS[j][2].toLowerCase();
      let hit = 0; words.forEach((w) => { if (t.includes(w)) hit++; });
      if (hit >= 2) related.push(j);
    }
  }
  $("#related").innerHTML = related.map(relatedHTML).join("");
  bindSubButtons();
  $("#btn-like").onclick = (e) => {
    const s = new Set(store.get("liked", []));
    s.has(id) ? s.delete(id) : s.add(id);
    store.set("liked", [...s]); e.currentTarget.classList.toggle("on", s.has(id));
  };
  $("#btn-save").onclick = (e) => {
    const s = new Set(store.get("saved", []));
    const on = !s.has(id); on ? s.add(id) : s.delete(id);
    store.set("saved", [...s]);
    e.currentTarget.innerHTML = I.bookmark + (on ? "Tersimpan" : "Simpan");
    toast(on ? "Disimpan ke Tonton nanti" : "Dihapus dari Tonton nanti");
  };
  $("#btn-share").onclick = async () => {
    const url = "https://www.youtube.com/watch?v=" + id;
    try { await navigator.clipboard.writeText(url); toast("Link YouTube disalin"); }
    catch { toast(url); }
  };
  window.scrollTo(0, 0);
}

/* ---------- list views ---------- */
function showList(kind) {
  stopObservers();
  showView("list");
  const head = $("#list-head"), body = $("#list-body");
  body.innerHTML = "";
  if (kind === "shorts") {
    const list = VIDEOS.map((_, i) => i).filter((i) => kindAt(i) === "shorts")
      .sort((a, b) => (VIDEOS[b][4] || 0) - (VIDEOS[a][4] || 0));
    head.innerHTML = `<h1>${I.shorts}Shorts</h1><p>${fmtCount(list.length)} video pendek dari semua channel, diurutkan dari yang terpopuler.</p>`;
    body.className = "shorts-grid";
    activeObs.push(batchRender(body, list, shortCardHTML, $("#list-sentinel")));
  } else if (kind === "channels") {
    head.innerHTML = `<h1>${I.subs}Channel resmi</h1>
      <p>${CHANNELS.length} channel sumber database ini · total ${fmtCount(VIDEOS.length)} video.</p>`;
    body.className = "channel-grid";
    body.innerHTML = [...CHANNELS].sort((a, b) => b.count - a.count).map((ch) => `
      <a class="channel-card" href="#/channel/${ch.slug}">${avatarHTML(ch)}
        <h3>${esc(ch.name)}</h3><p>${esc(ch.handle)}<br>${fmtCount(ch.count)} video</p></a>`).join("");
  } else {
    const isHist = kind === "history";
    const ids = store.get(isHist ? "history" : "saved", []);
    const list = ids.map((id) => byId.get(id)).filter((i) => i != null);
    head.innerHTML = `<h1>${isHist ? I.history + "Riwayat tontonan" : I.bookmark + "Tonton nanti"}</h1>
      <p>${list.length ? fmtCount(list.length) + " video, tersimpan di perangkat ini." :
        (isHist ? "Video yang kamu tonton akan muncul di sini." : "Tekan Simpan di halaman video untuk menambahkannya ke sini.")}</p>`;
    body.className = "video-grid";
    activeObs.push(batchRender(body, list, cardHTML, $("#list-sentinel")));
  }
  window.scrollTo(0, 0);
}

/* ---------- navigasi ---------- */
const NAV = [
  ["#/", "Beranda", I.home], ["#/shorts", "Shorts", I.shorts],
  ["#/channels", "Channel", I.subs], ["#/history", "Riwayat", I.history],
  ["#/saved", "Tonton nanti", I.bookmark],
];
function renderNav(route) {
  $("#side-nav").innerHTML = NAV.map(([href, label, icon]) =>
    `<a class="side-item ${route === href ? "active" : ""}" href="${href}">${icon}<span class="side-label">${label}</span></a>`).join("");
  $("#bottom-nav").innerHTML = NAV.map(([href, label, icon]) =>
    `<a class="${route === href ? "active" : ""}" href="${href}">${icon}<span>${label === "Tonton nanti" ? "Simpanan" : label}</span></a>`).join("");
  $("#side-subs").innerHTML = CHANNELS.map((ch) =>
    `<a class="side-item" href="#/channel/${ch.slug}">${avatarHTML(ch)}<span class="side-label">${esc(ch.name)}</span></a>`).join("");
  $("#side-stats").textContent =
    `${fmtCount(VIDEOS.length)} video · ${CHANNELS.length} channel resmi`;
}
function showView(name) {
  for (const v of ["home", "channel", "watch", "list"])
    $("#view-" + v).hidden = v !== name;
  // tinggalkan halaman tonton = matikan player, jangan main di latar
  if (name !== "watch") {
    const frame = $("#watch-main iframe");
    if (frame) frame.remove();
  }
}
function router() {
  const hash = location.hash || "#/";
  const [path, query] = hash.slice(2).split("?");
  const parts = path.split("/").filter(Boolean);
  document.body.classList.remove("searching");
  if (!parts.length) { renderNav("#/"); showHome(buildHomeList()); }
  else if (parts[0] === "watch" && parts[1]) { renderNav(""); showWatch(parts[1]); }
  else if (parts[0] === "channel" && parts[1]) { renderNav(""); showChannel(parts[1]); }
  else if (parts[0] === "search") {
    renderNav("");
    const q = new URLSearchParams(query || "").get("q") || "";
    $("#search-input").value = q; toggleClear();
    showSearch(q);
  }
  else if (["shorts", "channels", "history", "saved"].includes(parts[0])) {
    renderNav("#/" + parts[0]); showList(parts[0]);
  }
  else { renderNav("#/"); showHome(buildHomeList()); }
}

/* ---------- subscribe / toast ---------- */
function bindSubButtons() {
  document.querySelectorAll("[data-sub]").forEach((b) => {
    b.onclick = () => {
      const s = new Set(store.get("subs", []));
      const slug = b.dataset.sub, on = !s.has(slug);
      on ? s.add(slug) : s.delete(slug);
      store.set("subs", [...s]);
      b.classList.toggle("subbed", on);
      b.textContent = on ? "Disubscribe" : "Subscribe";
      toast(on ? "Disubscribe (tersimpan di perangkat ini)" : "Subscription dihapus");
    };
  });
}
let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2600);
}

/* ---------- search UI ---------- */
const input = $("#search-input"), suggest = $("#suggest");
function toggleClear() { $("#search-clear").hidden = !input.value; }
input.addEventListener("input", () => {
  toggleClear();
  const q = input.value.trim();
  if (q.length < 2) { suggest.hidden = true; return; }
  const hits = searchVideos(q).slice(0, 8);
  if (!hits.length) { suggest.hidden = true; return; }
  suggest.innerHTML = hits.map((i) => {
    const t = VIDEOS[i][2];
    const at = t.toLowerCase().indexOf(q.toLowerCase());
    const label = at >= 0
      ? esc(t.slice(0, at)) + "<b>" + esc(t.slice(at, at + q.length)) + "</b>" + esc(t.slice(at + q.length))
      : esc(t);
    return `<button type="button" class="suggest-item" data-id="${VIDEOS[i][0]}">${I.search}<span>${label}</span></button>`;
  }).join("");
  suggest.hidden = false;
  suggest.querySelectorAll(".suggest-item").forEach((b) =>
    b.onclick = () => { suggest.hidden = true; location.hash = "#/watch/" + b.dataset.id; });
});
input.addEventListener("blur", () => setTimeout(() => (suggest.hidden = true), 150));
$("#search-clear").onclick = () => { input.value = ""; toggleClear(); input.focus(); };
$("#search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  suggest.hidden = true;
  const q = input.value.trim();
  if (q) location.hash = "#/search?q=" + encodeURIComponent(q);
});
function closeSearch() {
  document.body.classList.remove("searching");
  suggest.hidden = true;
  input.blur();
}
$("#btn-search-mobile").onclick = () => {
  document.body.classList.add("searching");
  setTimeout(() => input.focus(), 50);
};
$("#btn-search-back").onclick = closeSearch;
input.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSearch(); });

/* ---------- chips, menu, tema ---------- */
$("#chips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-chip]");
  if (!b) return;
  chip = b.dataset.chip;
  if (location.hash && location.hash !== "#/") location.hash = "#/";
  else showHome(buildHomeList());
});
$("#btn-menu").onclick = () => document.body.classList.toggle("mini");
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  $("#btn-theme").innerHTML = t === "dark" ? I.sun : I.moon;
  store.set("theme", t);
}
$("#btn-theme").onclick = () =>
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
applyTheme(store.get("theme", "dark"));

window.addEventListener("hashchange", router);
router();

/* Shard 2-4 (75.491 video sisanya) dimuat belakangan supaya beranda
   tampil cepat; setelah lengkap, tampilan yang sedang dibuka disegarkan
   kalau pengguna belum scroll jauh. */
function loadRestData() {
  const parts = ["data-2.js?v=20261219d", "data-3.js?v=20261219d", "data-4.js?v=20261219d"];
  let idx = 0;
  const next = () => {
    if (idx >= parts.length) {
      fullDataReady = true;
      const y = window.scrollY;
      const hash = location.hash || "#/";
      // jangan segarkan tampilan saat pengguna sedang mengetik pencarian
      if (!document.body.classList.contains("searching") &&
          (hash !== "#/" || y < 1500)) { router(); window.scrollTo(0, y); }
      return;
    }
    const sc = document.createElement("script");
    sc.src = parts[idx++];
    sc.onload = () => {
      const fresh = window.__ANIMASI_DB_PARTS__.pop();
      const base = VIDEOS.length;
      fresh.forEach((v, k) => { VIDEOS.push(v); byId.set(v[0], base + k); });
      next();
    };
    sc.onerror = next;
    document.body.appendChild(sc);
  };
  next();
}
let restStarted = false;
function startRestData() { if (!restStarted) { restStarted = true; loadRestData(); } }
for (const ev of ["pointerdown", "keydown", "touchstart"])
  window.addEventListener(ev, startRestData, { once: true, passive: true });
window.addEventListener("load", () => {
  if ("requestIdleCallback" in window)
    requestIdleCallback(startRestData, { timeout: 4000 });
  else setTimeout(startRestData, 2500);
});
