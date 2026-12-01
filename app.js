/* NewsWave — static version (no server). Works on GitHub Pages. */
'use strict';

/* ════════════════ CONFIG ════════════════ */

const RSS_FEEDS = [
  { url: 'https://feeds.feedburner.com/ndtvkhabar-latest',       name: 'NDTV खबर' },
  { url: 'https://www.amarujala.com/rss/india-news.xml',         name: 'अमर उजाला' },
  { url: 'https://www.bhaskar.com/rss-feed/1061/',               name: 'दैनिक भास्कर' },
  { url: 'https://www.tv9hindi.com/feed',                        name: 'TV9 भारतवर्ष' },
  { url: 'https://www.patrika.com/rss/india-news.xml',           name: 'पत्रिका' },
  { url: 'https://zeenews.india.com/rss/india-national-news.xml',name: 'ज़ी न्यूज़' },
  { url: 'https://www.abplive.com/india/feed',                   name: 'ABP लाइव' },
];
const MAX_HEADLINES        = 25;
const SIMILARITY_THRESHOLD = 0.45;
const NEWS_CACHE_MS        = 20 * 60 * 1000;

/* Radio stations are looked up by name on Radio Browser (a free, community
   directory with CORS enabled). Only streams that passed its last health
   check and use HTTPS are tried, in order, until one plays. Nothing here
   is a hard-coded stream URL, so dead links fix themselves. */
const RADIO_API = [
  'https://de1.api.radio-browser.info',
  'https://de2.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

const STATIONS = [
  /* ── news ── */
  { id:'air-news',  group:'news',  name:'आकाशवाणी समाचार', tag:'देश-विदेश की खबरें, 24 घंटे', freq:'AIR',
    from:'#b94a24', to:'#7a2c10', queries:['AIR News 24x7','Akashvani News','All India Radio News','AIR News'],
    fallbacks:[{ url_resolved:'https://d3r9rhourdc02u.cloudfront.net/assets/radio/airdelhi01/air001_Auto.m3u8', hls:1 }],
    directUrl:'https://akashvani.gov.in/radio/live.php' },
  { id:'vividh',    group:'news',  name:'विविध भारती',     tag:'गाने, समाचार और कार्यक्रम', freq:'Vividh Bharati',
    from:'#c2410c', to:'#7c2d12', queries:['Vividh Bharati','Vividh Bharti','AIR Vividh Bharati'] },
  { id:'fm-gold',   group:'news',  name:'एफ़एम गोल्ड',     tag:'आकाशवाणी · पुराने सदाबहार गाने', freq:'FM Gold',
    from:'#a16207', to:'#713f12', queries:['FM Gold','AIR FM Gold','Akashvani FM Gold'] },
  { id:'rainbow',   group:'news',  name:'एफ़एम रेनबो',     tag:'आकाशवाणी · गाने और बातें', freq:'FM Rainbow',
    from:'#0f766e', to:'#134e4a', queries:['FM Rainbow','AIR FM Rainbow','Akashvani Rainbow'] },

  /* ── songs / entertainment ── */
  { id:'mirchi',    group:'songs', name:'रेडियो मिर्ची',   tag:'हिंदी हिट गाने', freq:'Mirchi',
    from:'#dc2626', to:'#7f1d1d', queries:['Radio Mirchi','Mirchi Hindi','Mirchi Top 20'] },
  { id:'city',      group:'songs', name:'रेडियो सिटी हिंदी', tag:'बॉलीवुड गाने', freq:'Radio City',
    from:'#2563eb', to:'#1e3a8a', queries:['Radio City Hindi','Radio City','Planet Radio City'] },
  { id:'red',       group:'songs', name:'रेड एफ़एम',       tag:'गाने और मस्ती', freq:'Red FM',
    from:'#e11d48', to:'#881337', queries:['Red FM','RED FM India','Red FM Hindi'] },
  { id:'big',       group:'songs', name:'बिग एफ़एम',       tag:'बॉलीवुड हिट', freq:'Big FM',
    from:'#7c3aed', to:'#4c1d95', queries:['Big FM','BIG FM India','Big FM Hindi'] },
  { id:'hungama',   group:'songs', name:'हंगामा बॉलीवुड',  tag:'नए-पुराने फ़िल्मी गाने', freq:'Hungama',
    from:'#ea580c', to:'#9a3412', queries:['Hungama','Bollywood Hungama','Hungama Bollywood'] },
  { id:'old',       group:'songs', name:'पुराने हिंदी गाने', tag:'रफ़ी, किशोर, लता के गीत', freq:'Retro',
    from:'#92400e', to:'#451a03', queries:['Old Hindi','Purane Gaane','Hindi Retro','Hindi Old Songs','Bollywood Retro'] },
  { id:'bhajan',    group:'songs', name:'भजन और भक्ति',    tag:'सुबह-शाम भजन', freq:'Bhakti',
    from:'#d97706', to:'#78350f', queries:['Bhajan','Bhakti','Hindi Bhajan','Radio Bhakti'] },
  { id:'ghazal',    group:'songs', name:'ग़ज़ल और सुकून',   tag:'ग़ज़लें और धीमे गीत', freq:'Ghazal',
    from:'#475569', to:'#1e293b', queries:['Ghazal','Hindi Ghazal','Hindi Soft','Hindi Melody'] },
];

const TV_CHANNELS = [
  { id:'zee-news', hindiName:'ज़ी न्यूज़', tagline:'देश का सबसे विश्वसनीय', colorFrom:'#1a56db', colorTo:'#1e3a5f',
    embedUrl:'https://zeenews.india.com/live-tv/embed?autoplay=1', directUrl:'https://zeenews.india.com/live-tv' },
  { id:'abp-news', hindiName:'ABP न्यूज़', tagline:'सबसे सटीक खबर', colorFrom:'#e05000', colorTo:'#7c2d12',
    embedUrl:'https://cdn.abplive.com/LiveStreams/abp_live_tv/hindi/live-tv.html', directUrl:'https://news.abplive.com/live-tv' },
  { id:'india-tv', hindiName:'इंडिया टीवी', tagline:'आप की अदालत', colorFrom:'#16a34a', colorTo:'#14532d',
    embedUrl:'https://www.indiatvnews.com/livetv', directUrl:'https://www.indiatvnews.com/livetv' },
];

/* ════════════════ HELPERS ════════════════ */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, ms));

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k === 'style') n.style.cssText = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  kids.forEach(c => n.append(c));
  return n;
}

async function fetchTimeout(url, ms = 8000, opts = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctl.signal }); }
  finally { clearTimeout(t); }
}

/* ════════════════ TABS ════════════════ */

function showTab(name) {
  $$('.tab').forEach(b => {
    const on = b.dataset.tab === name;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on);
  });
  $$('.panel').forEach(p => {
    const on = p.id === 'panel-' + name;
    p.classList.toggle('active', on);
    p.hidden = !on;
  });
  window.scrollTo({ top: 0 });
}
$$('.tab').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));

$('#today').textContent = new Date().toLocaleDateString('hi-IN',
  { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/* ════════════════ NEWS: fetch, filter, dedupe ════════════════ */

const isHindi = t => t && t.length >= 4 &&
  ((t.match(/[\u0900-\u097F]/g) || []).length / t.length) >= 0.2;

function cleanTitle(s) {
  if (typeof s !== 'string') return '';
  const d = new DOMParser().parseFromString(s, 'text/html');
  return (d.documentElement.textContent || '').replace(/\s+/g, ' ').trim();
}

function toTime(s) {
  if (!s) return Date.now();
  let t = Date.parse(s);
  if (isNaN(t)) t = Date.parse(String(s).replace(' ', 'T') + 'Z');
  return isNaN(t) ? Date.now() : t;
}

/* Browsers can't read most RSS feeds directly (CORS), so we go through free
   public relays and fall back from one to the next. */
async function loadFeed(feed) {
  // 1) rss2json → JSON
  try {
    const r = await fetchTimeout('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(feed.url));
    if (r.ok) {
      const j = await r.json();
      if (j.status === 'ok' && Array.isArray(j.items)) {
        return j.items.map(i => ({ title: cleanTitle(i.title), pubDate: toTime(i.pubDate), link: i.link || '', source: feed.name }));
      }
    }
  } catch (_) {}
  // 2) allorigins raw → XML
  try {
    const r = await fetchTimeout('https://api.allorigins.win/raw?url=' + encodeURIComponent(feed.url));
    if (r.ok) {
      const xml = new DOMParser().parseFromString(await r.text(), 'text/xml');
      const items = [...xml.querySelectorAll('item, entry')].slice(0, 20);
      return items.map(i => ({
        title: cleanTitle(i.querySelector('title')?.textContent || ''),
        pubDate: toTime(i.querySelector('pubDate, published, updated')?.textContent),
        link: i.querySelector('link')?.textContent || i.querySelector('link')?.getAttribute('href') || '',
        source: feed.name,
      }));
    }
  } catch (_) {}
  return [];
}

const tokens = t => t.toLowerCase().replace(/[^\u0900-\u097fa-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 1);
function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let n = 0; a.forEach(x => b.has(x) && n++);
  return n / (a.size + b.size - n);
}
function dedupe(list) {
  const kept = [];
  for (const h of [...list].sort((a, b) => b.pubDate - a.pubDate)) {
    const tk = new Set(tokens(h.title));
    if (tk.size < 2) continue;
    if (kept.some(k => jaccard(tk, k.tk) >= SIMILARITY_THRESHOLD)) continue;
    kept.push({ h, tk });
  }
  return kept.map(k => k.h);
}

let headlines = [];

async function loadNews(force = false) {
  const meta = $('#newsMeta'), list = $('#newsList');
  if (!force) {
    try {
      const c = JSON.parse(localStorage.getItem('nw_news') || 'null');
      if (c && Date.now() - c.at < NEWS_CACHE_MS && c.items?.length) {
        headlines = c.items; renderNews(c.at, c.sources); return;
      }
    } catch (_) {}
  }
  list.replaceChildren(...Array.from({ length: 5 }, () => el('li', { class: 'skeleton' })));
  meta.textContent = 'खबरें लाई जा रही हैं…';

  const results = await Promise.all(RSS_FEEDS.map(loadFeed));
  const okSources = results.filter(r => r.length).length;
  const all = results.flat().filter(h => h.title && isHindi(h.title));
  headlines = dedupe(all).slice(0, MAX_HEADLINES);

  if (!headlines.length) {
    list.replaceChildren(el('li', { class: 'meta' }, 'अभी खबरें नहीं मिल पाईं। इंटरनेट जाँचिए और “नई खबरें” दबाइए।'));
    meta.textContent = '';
    return;
  }
  const at = Date.now();
  try { localStorage.setItem('nw_news', JSON.stringify({ at, items: headlines, sources: okSources })); } catch (_) {}
  renderNews(at, okSources);
}

function renderNews(at, sources) {
  const t = new Date(at).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' });
  $('#newsMeta').textContent = `${headlines.length} खबरें · ${sources} स्रोत · अपडेट: ${t}`;
  $('#newsList').replaceChildren(...headlines.map((h, i) =>
    el('li', {},
      el('button', { class: 'news-item', type: 'button', 'data-i': i, onclick: () => readNews(i) },
        el('span', { class: 'src' }, h.source),
        el('span', { class: 'ttl' }, h.title)))));
}

$('#refreshBtn').addEventListener('click', () => { stopNews(); loadNews(true); });

/* ════════════════ NEWS: read aloud ════════════════ */

const ttsAudio = $('#ttsAudio');
let newsRun = 0;            // cancel token
let newsPlaying = false;

function hindiVoice() {
  return (window.speechSynthesis?.getVoices() || []).find(v => /^hi([-_]|$)/i.test(v.lang));
}
async function waitForVoices() {
  if (!('speechSynthesis' in window)) return;
  for (let i = 0; i < 10 && !speechSynthesis.getVoices().length; i++) await sleep(150);
}

function speakNative(text, voice) {
  return new Promise((res, rej) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang || 'hi-IN'; u.rate = 0.88;
    u.onend = res;
    u.onerror = e => (e.error === 'canceled' || e.error === 'interrupted') ? res() : rej(e);
    speechSynthesis.speak(u);
  });
}

function speakGoogle(text) {
  return new Promise((res, rej) => {
    const t = text.length > 190 ? text.slice(0, text.lastIndexOf(' ', 190)) : text;
    ttsAudio.onended = res;
    ttsAudio.onerror = () => rej(new Error('tts'));
    ttsAudio.src = 'https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=hi&q=' + encodeURIComponent(t);
    ttsAudio.play().catch(rej);
  });
}

async function speak(text) {
  const v = hindiVoice();
  if (v) { try { return await speakNative(text, v); } catch (_) {} }
  return speakGoogle(text);
}

function setReadUI(on, sub) {
  $('#readBtn').classList.toggle('on', on);
  $('#readIc').textContent = on ? '⏹' : '▶';
  $('#readTx').textContent = on ? 'रोकिए' : 'आज की खबरें सुनिए';
  $('#readSub').textContent = sub || (on ? 'खबरें पढ़ी जा रही हैं…' : 'एक बटन दबाइए, खबरें बोलकर सुनाई जाएँगी');
}
function markNow(i) {
  $$('.news-item').forEach(b => b.classList.toggle('now', +b.dataset.i === i));
  if (i >= 0) $(`.news-item[data-i="${i}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function stopNews() {
  newsRun++; newsPlaying = false;
  try { speechSynthesis.cancel(); } catch (_) {}
  ttsAudio.pause(); ttsAudio.removeAttribute('src');
  markNow(-1); setReadUI(false);
}

async function readNews(from = -1) {
  if (!headlines.length) await loadNews();
  if (!headlines.length) return;
  stopRadio(true); closeTv();
  stopNews();
  const my = ++newsRun;
  newsPlaying = true;
  setReadUI(true, 'आवाज़ तैयार हो रही है…');
  await waitForVoices();
  if (my !== newsRun) return;

  const script = [];
  if (from < 0) script.push({ t: 'सुनिए आज की खबरें।', i: -1 });
  headlines.forEach((h, i) => { if (i >= Math.max(from, 0)) script.push({ t: h.title, i }); });
  script.push({ t: 'धन्यवाद।', i: -1 });

  let fails = 0;
  for (const s of script) {
    if (my !== newsRun) return;
    markNow(s.i); setReadUI(true);
    try { await speak(s.t); fails = 0; }
    catch (_) {
      if (++fails >= 3) {
        stopNews();
        $('#readSub').textContent = 'इस फ़ोन/ब्राउज़र में हिंदी आवाज़ नहीं चल पाई। Chrome में खोलिए।';
        return;
      }
    }
    await sleep(250);
  }
  if (my === newsRun) stopNews();
}

$('#readBtn').addEventListener('click', () => newsPlaying ? stopNews() : readNews(-1));

/* ════════════════ RADIO ════════════════ */

const radio = $('#radioAudio');
let radioRun = 0;
let current = null;         // { st, cards }
let hls = null;
const candCache = new Map();

async function rbFetch(path) {
  for (const base of RADIO_API) {
    try {
      const r = await fetchTimeout(base + path, 7000);
      if (r.ok) return await r.json();
    } catch (_) {}
  }
  return [];
}

function usable(list) {
  const seen = new Set();
  return list
    .filter(s => s.lastcheckok === 1 && /^https:\/\//i.test(s.url_resolved || ''))
    .filter(s => { if (seen.has(s.url_resolved)) return false; seen.add(s.url_resolved); return true; })
    .sort((a, b) => (b.clickcount || 0) - (a.clickcount || 0));
}

async function findCandidates(st) {
  if (candCache.has(st.id)) return candCache.get(st.id);
  let found = [];
  for (const q of st.queries) {
    const base = '/json/stations/search?hidebroken=true&order=clickcount&reverse=true&limit=25&name=' + encodeURIComponent(q);
    // prefer Indian stations, then anywhere
    found = usable(await rbFetch(base + '&countrycode=IN'));
    if (!found.length) found = usable(await rbFetch(base));
    if (found.length) break;
  }
  const out = found.slice(0, 8);
  if (out.length) candCache.set(st.id, out);
  return out;
}

function destroyHls() { if (hls) { hls.destroy(); hls = null; } }

function tryStream(c, run) {
  return new Promise(resolve => {
    destroyHls();
    let settled = false;
    const done = ok => {
      if (settled) return; settled = true;
      clearTimeout(timer);
      radio.removeEventListener('playing', onPlay);
      radio.removeEventListener('error', onErr);
      resolve(ok);
    };
    const onPlay = () => done(true);
    const onErr  = () => done(false);
    const timer = setTimeout(() => done(false), 12000);
    radio.addEventListener('playing', onPlay);
    radio.addEventListener('error', onErr);

    const isHls = c.hls === 1 || /\.m3u8(\?|$)/i.test(c.url_resolved);
    try {
      if (isHls && !radio.canPlayType('application/vnd.apple.mpegurl') && window.Hls && Hls.isSupported()) {
        hls = new Hls({ lowLatencyMode: false });
        hls.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) done(false); });
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (run !== radioRun) return done(false);
          radio.play().catch(() => done(false));
        });
        hls.loadSource(c.url_resolved);
        hls.attachMedia(radio);
      } else {
        radio.src = c.url_resolved;
        radio.play().catch(() => done(false));
      }
    } catch (_) { done(false); }
  });
}

function setMini(name, state, show = true) {
  $('#mini').hidden = !show;
  $('#miniDirect').hidden = true;
  document.body.classList.toggle('has-mini', show);
  if (name) $('#miniName').textContent = name;
  if (state) $('#miniState').textContent = state;
}

function setCards(st, cls) {
  $$('.card[data-st]').forEach(c => c.classList.remove('playing', 'loading'));
  if (!st) return;
  $$(`.card[data-st="${st.id}"]`).forEach(c => {
    c.classList.add(cls);
    const go = $('.go', c); if (go) go.textContent = cls === 'playing' ? '⏹' : '…';
  });
}
function resetGo() { $$('.card[data-st] .go').forEach(g => g.textContent = '▶'); }

async function playStation(st) {
  if (current && current.st.id === st.id) { stopRadio(); return; }   // tap again = stop
  stopNews(); closeTv();
  const run = ++radioRun;
  stopRadio(true);
  current = { st };
  resetGo(); setCards(st, 'loading');
  setMini(st.name, 'जुड़ रहे हैं…');

  const cands = [...(st.fallbacks || []), ...(st.candidates || await findCandidates(st))];
  if (run !== radioRun) return;
  if (!cands.length) return failStation(st, 'यह स्टेशन अभी नहीं मिल रहा। कोई दूसरा चुनिए।');

  const order = [...cands];
  for (let i = 0; i < order.length; i++) {
    if (run !== radioRun) return;
    if (await tryStream(order[i], run)) {
      if (run !== radioRun) return;
      current.url = order[i]; current.cands = order; current.idx = i;
      setCards(st, 'playing'); resetGoExcept(st);
      setMini(st.name, 'चल रहा है');
      mediaSession(st);
      watchdog(run);
      return;
    }
  }
  if (run === radioRun) failStation(st, 'यह स्टेशन अभी चल नहीं रहा। कोई दूसरा चुनिए।');
}
function resetGoExcept(st) { $$('.card[data-st]').forEach(c => { if (c.dataset.st !== st.id) $('.go', c).textContent = '▶'; }); }

function failStation(st, msg) {
  stopRadio(true);
  setMini(st.name, st.directUrl ? 'सीधे आकाशवाणी पर सुनने की कोशिश करें।' : msg, true);
  if (st.directUrl) {
    $('#miniDirect').href = st.directUrl;
    $('#miniDirect').hidden = false;
  }
  if (!st.directUrl) setTimeout(() => { if (!current) setMini(null, null, false); }, 6000);
}

/* 24/7: if the stream drops or stalls, reconnect on its own. */
function watchdog(run) {
  const retry = async () => {
    if (run !== radioRun || !current) return;
    setMini(null, 'दोबारा जुड़ रहे हैं…');
    const { cands, idx } = current;
    for (let k = 0; k < cands.length; k++) {
      const j = (idx + k) % cands.length;
      if (run !== radioRun) return;
      if (await tryStream(cands[j], run)) {
        if (run !== radioRun) return;
        current.idx = j; setMini(null, 'चल रहा है'); return;
      }
    }
    await sleep(5000);
    if (run === radioRun && current) retry();
  };
  radio.onerror = retry;
  radio.onended = retry;
  radio.onstalled = () => setTimeout(() => { if (run === radioRun && radio.paused) retry(); }, 8000);
}

function stopRadio(silent = false) {
  radioRun += silent ? 0 : 1;
  radio.onerror = radio.onended = radio.onstalled = null;
  destroyHls();
  radio.pause(); radio.removeAttribute('src'); radio.load();
  current = null;
  setCards(null); resetGo();
  if (!silent) setMini(null, null, false);
}
$('#miniStop').addEventListener('click', () => { stopRadio(); });

function mediaSession(st) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: st.name, artist: 'NewsWave', album: st.tag });
  navigator.mediaSession.setActionHandler('pause', () => stopRadio());
  navigator.mediaSession.setActionHandler('stop',  () => stopRadio());
}

/* ── build cards ── */

function stationCard(st) {
  return el('button', {
    class: 'card', type: 'button', 'data-st': st.id,
    style: `--from:${st.from};--to:${st.to}`,
    onclick: () => playStation(st),
  },
    el('span', { class: 'go', 'aria-hidden': 'true' }, '▶'),
    el('span', { class: 'freq' }, st.freq),
    el('span', { class: 'big' }, st.name),
    el('span', { class: 'tag' }, st.tag));
}
$('#gridNews').append(...STATIONS.filter(s => s.group === 'news').map(stationCard));
$('#gridSongs').append(...STATIONS.filter(s => s.group === 'songs').map(stationCard));

/* ── station search ── */

$('#searchForm').addEventListener('submit', async e => {
  e.preventDefault();
  const q = $('#searchInput').value.trim();
  if (!q) return;
  const msg = $('#searchMsg'), grid = $('#gridSearch');
  msg.textContent = 'खोज रहे हैं…'; grid.replaceChildren();
  const base = '/json/stations/search?hidebroken=true&order=clickcount&reverse=true&limit=40&name=' + encodeURIComponent(q);
  let list = usable(await rbFetch(base + '&countrycode=IN'));
  if (!list.length) list = usable(await rbFetch(base));
  if (!list.length) { msg.textContent = 'कोई चलने वाला स्टेशन नहीं मिला। दूसरा नाम आज़माइए।'; return; }
  msg.textContent = `${Math.min(list.length, 12)} स्टेशन मिले`;
  grid.append(...list.slice(0, 12).map((s, i) => stationCard({
    id: 'q' + i + '-' + (s.stationuuid || i).toString().slice(0, 8),
    name: s.name.trim(), tag: [s.state, s.language].filter(Boolean).join(' · ') || 'लाइव रेडियो',
    freq: (s.codec || 'LIVE').toUpperCase(), from: '#334155', to: '#0f172a',
    candidates: [s],
  })));
});

/* ════════════════ TV ════════════════ */

const overlay = $('#tvOverlay'), frame = $('#tvFrame');
function openTv(ch) {
  stopNews(); stopRadio();
  $('#tvTitle').textContent = ch.hindiName;
  $('#tvDirect').href = ch.directUrl;
  frame.src = ch.embedUrl;
  overlay.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeTv() {
  if (overlay.hidden) return;
  frame.src = 'about:blank';
  overlay.hidden = true;
  document.body.style.overflow = '';
}
$('#tvClose').addEventListener('click', closeTv);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeTv(); });

$('#gridTv').append(...TV_CHANNELS.map(ch =>
  el('button', { class: 'card', type: 'button', style: `--from:${ch.colorFrom};--to:${ch.colorTo}`, onclick: () => openTv(ch) },
    el('span', { class: 'go', 'aria-hidden': 'true' }, '▶'),
    el('span', { class: 'freq' }, 'LIVE'),
    el('span', { class: 'big' }, ch.hindiName),
    el('span', { class: 'tag' }, ch.tagline))));

/* ════════════════ START ════════════════ */

if ('speechSynthesis' in window) speechSynthesis.getVoices();   // warm up voice list
loadNews();
