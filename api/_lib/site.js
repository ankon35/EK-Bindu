// সার্ভারে পাতা বানানো: Supabase থেকে ডেটা এনে index.html এর খালি জায়গাগুলো ভরে দেয়,
// যাতে সার্চ ইঞ্জিন আর ধীর ফোন জাভাস্ক্রিপ্ট চালানোর আগেই আসল লেখা পায়।
// মার্কআপ আসে assets/view.js থেকে, ব্রাউজারও ঠিক এটাই চালায়।
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

process.env.TZ = 'Asia/Dhaka'; // "আজ" এর তারিখ বাংলাদেশের সময়ে

const ROOT = process.cwd();
const read = (f) => readFileSync(join(ROOT, f), 'utf8');

// ব্রাউজারের স্ক্রিপ্টগুলো আলাদা ঘরে চালিয়ে ফাংশনগুলো নিই
const ctx = vm.createContext({ window: {}, console });
for (const f of ['assets/icons.js', 'assets/store.js', 'assets/view.js']) vm.runInContext(read(f), ctx, { filename: f });
export const { View, esc, bn, bnDate, safeImg, SEED } = vm.runInContext('({ View, esc, bn, bnDate, safeImg, SEED })', ctx);

const TEMPLATE = read('index.html');
// সাইটের দুই স্টাইলশিট HTML এর ভেতরেই: আলাদা ফাইলের জন্য অপেক্ষা না করে প্রথম পাতা আঁকা শুরু হয় (ফোনে ১-২ সেকেন্ড বাঁচে)
const mini = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}').trim();
const INLINE_CSS = mini(read('assets/base.css') + '\n' + read('assets/site.css')).replace(/url\(fonts\//g, 'url(/assets/fonts/');
const VERSION = (process.env.VERCEL_GIT_COMMIT_SHA || 'dev').slice(0, 8);

/* ---------- ডেটা ---------- */
// সার্ভার ডেটা আনে Supabase এর site_data ফাংশন দিয়ে, গোপন SITE_DATA_KEY সহ। পাঠকের ব্রাউজার বা বাইরের কেউ
// anon key দিয়ে আর সরাসরি সব সংবাদ টানতে পারে না (Supabase এর মাসিক ডেটা সীমা বাঁচাতে)।
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_ANON_KEY || '';
const DATA_KEY = process.env.SITE_DATA_KEY || '';

async function sbRpc(fn, args) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ p_key: DATA_KEY, ...args }),
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw new Error(`Supabase ${r.status} ${fn}`);
  return r.json();
}

// Supabase Storage এর ঠিকানা কোনো পাতায় যায় না: সব ছবি /media/... দিয়ে (Vercel এর CDN ক্যাশ থেকে)।
// বট বা অন্য কেউ ঠিকানা না জানলে Supabase থেকে ছবি নামানোর উপায় থাকে না
const SB_PUB_ALL = /https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/images\//g;
const hideStorage = (v) => JSON.parse(JSON.stringify(v).replace(SB_PUB_ALL, '/media/'));

// ডেটার ভার্সন (Supabase এর site_version): অ্যাডমিন কিছু পাবলিশ বা বদলালে বাড়ে। সার্ভার প্রতি ৫ সেকেন্ডে
// একবার শুধু এই ছোট সংখ্যাটা দেখে; বদলালে তবেই পুরো ডেটা আনে। তাই পাবলিশ প্রায় সাথে সাথে সাইটে আসে,
// আর কিছু না বদলালে Supabase থেকে বড় ডেটা আসেই না। ভার্সন দেখা না গেলে আগের মতো সময় ধরে চলে,
// আর Supabase একেবারে না পেলে এক দিন পর্যন্ত পুরোনো ডেটাতেই সাইট চলে
// Supabase এর মাসিক ডেটা সীমা ৯০% ছাড়ালে (site_data এর saver) ৫ সেকেন্ডের বদলে ৬০ সেকেন্ডে একবার দেখি
const CHECK = 5e3, SAVER_CHECK = 60e3, FALLBACK_FRESH = 60e3, KEEP = 24 * 3600e3;
let checkMs = CHECK;
let ver = { v: null, at: 0, pending: null };
export function siteVersion({ fresh = false } = {}) {
  if (!fresh && ver.v != null && Date.now() - ver.at < checkMs) return Promise.resolve(ver.v);
  if (!ver.pending) {
    ver.pending = sbRpc('site_version', {}).then((v) => { ver = { v, at: Date.now(), pending: null }; return v; },
      (e) => { ver.pending = null; throw e; });
  }
  return ver.pending;
}
const memos = new Map();
function load(key, v, fetcher) {
  const m = memos.get(key);
  if (m?.pending && m.pv === v) return m.pending;
  const pending = fetcher(v).then((data) => { memos.set(key, { v, at: Date.now(), data }); return data; },
    (e) => { if (m) memos.set(key, m); else memos.delete(key); if (m?.data && Date.now() - m.at < KEEP) return m.data; throw e; });
  memos.set(key, { ...(m || {}), pending, pv: v });
  return pending;
}
async function cached(key, fetcher) {
  let v;
  try { v = await siteVersion(); } catch (e) {
    console.error('site version', e.message);
    const m = memos.get(key);
    if (m?.data && Date.now() - m.at < FALLBACK_FRESH) return m.data;
    return load(key, null, fetcher);
  }
  const m = memos.get(key);
  if (m?.data && m.v === v) return m.data;
  return load(key, v, fetcher);
}

// সার্ভারের সব কপি (নতুন চালু হওয়া কপিও) একই ভার্সনের ডেটা Vercel এর CDN থেকে নেয় (/api/data?v=ভার্সন)।
// তাই প্রতিটা বদলের পর Supabase থেকে বড় ডেটা আসে একবারই, প্রতিটা সার্ভার কপির জন্য আলাদা করে নয়।
// CDN না পেলে (প্রিভিউ, লোকাল, সমস্যা) আগের মতো সরাসরি Supabase
const SHARE = process.env.VERCEL_ENV === 'production' && /^https:\/\/[a-z0-9.-]+\/?$/i.test(process.env.SITE_URL || '')
  ? process.env.SITE_URL.replace(/\/+$/, '') : '';
async function liteFromCdn(v) {
  if (!SHARE || v == null) return null;
  try {
    const r = await fetch(`${SHARE}/api/data?v=${encodeURIComponent(v)}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const d = await r.json();
    return d && String(d.v) === String(v) && Array.isArray(d.cards) ? d : null;
  } catch { return null; }
}

// bodies=false: সংবাদের বিস্তারিত লেখা ছাড়া (প্রায় ১৩ গুণ ছোট)। শুধু RSS/llms এ পুরো লেখা লাগে
// direct: CDN বাদ দিয়ে সরাসরি Supabase (শুধু /api/data নিজে এটা চায়)
export function loadData({ bodies = false, direct = false } = {}) {
  if (!SB_URL || !SB_KEY || !DATA_KEY) return Promise.reject(new Error('SUPABASE_URL / SUPABASE_ANON_KEY / SITE_DATA_KEY নেই'));
  return cached(bodies ? 'full' : direct ? 'lite!' : 'lite', async (v) => {
    const have = !bodies && memos.get('lite');
    if (have?.data && have.v === v) return have.data;
    const d = (!bodies && !direct && await liteFromCdn(v)) || hideStorage(await sbRpc('site_data', { p_bodies: bodies }));
    checkMs = d.saver ? SAVER_CHECK : CHECK;
    return { settings: d.settings || null, lead: d.lead || null, ticker: d.ticker || [], videos: d.videos || [], cards: d.cards || [], categories: d.categories || null,
      saver: !!d.saver };
  });
}

// পাঠকের পাতা Vercel এর CDN এ ৩০ মিনিট পর্যন্ত থাকে, ফাংশন আর Supabase কে না ডেকে। অ্যাডমিন কিছু সেভ করলে
// /api/purge সব পাতা (ট্যাগ "pages") নতুন করে বানাতে বলে, তাই নতুন সংবাদ কয়েক সেকেন্ডেই সাইটে আসে
export const PAGE_TAG = 'pages';
export function pageCache(res, status = 200) {
  res.setHeader('Cache-Control', status === 200 ? 'public, max-age=0, s-maxage=1800, stale-while-revalidate=300' : 'public, max-age=0, s-maxage=600');
  res.setHeader('Vercel-Cache-Tag', PAGE_TAG);
}

// একটা সংবাদের পুরো লেখা (সংবাদের পাতা আর ব্রাউজারে এক পাতা থেকে আরেক পাতায় গেলে)
const ID_OK = /^[a-z0-9_-]{1,64}$/i;
export async function cardBody(id) {
  if (!ID_OK.test(String(id || ''))) return null;
  if (memos.size > 600) for (const [k, v] of memos) if (/^[bc]:/.test(k) && (v.v !== ver.v || Date.now() - v.at > KEEP)) memos.delete(k);
  const body = await cached('b:' + id, async () => hideStorage({ b: await sbRpc('card_body', { p_id: id }) }).b);
  return typeof body === 'string' ? body : null;
}

// সংবাদের পাতার জন্য: হালকা ডেটার সাথে শুধু ওই সংবাদের লেখা জুড়ে দিই
// সার্ভারের তালিকায় নতুন ৫০০টা সংবাদ থাকে; তার চেয়ে পুরনো সংবাদের লিংকে এলে পুরো সংবাদটা আলাদা করে আনি (card_full)
export async function withBody(raw, id) {
  const i = raw.cards.findIndex((c) => c.id === id);
  if (i < 0) {
    if (!ID_OK.test(String(id || ''))) return raw;
    const c = await cached('c:' + id, async () => hideStorage({ c: await sbRpc('card_full', { p_id: id }) }).c).catch(() => null);
    return c && c.id ? { ...raw, cards: [...raw.cards, c] } : raw;
  }
  const body = await cardBody(id).catch(() => null);
  if (body == null) return raw;
  const cards = raw.cards.slice(); cards[i] = { ...cards[i], body };
  return { ...raw, cards };
}

// store.js এর sbApply এর মতো একই রূপ, View এর ফাংশনগুলো এটা চায়
export function toState(raw) {
  const l = raw.lead;
  return {
    settings: raw.settings ? { ...SEED.settings, ...raw.settings } : SEED.settings,
    lead: l ? { category: l.category, label: l.label, title: l.title, summary: l.summary, body: l.body, image: l.image, author: l.author, updated: l.updated_label, updated_at: l.updated_at } : null,
    ticker: raw.ticker.map((t) => t.text),
    categories: Array.isArray(raw.categories) ? raw.categories : null,
    videos: raw.videos.map((v) => ({ yt: v.yt_id, title: v.title, dur: v.duration })),
    cards: raw.cards,
  };
}

export function siteUrl(req) {
  const env = (process.env.SITE_URL || '').replace(/\/+$/, '');
  if (/^https?:\/\/[^/]+$/.test(env)) return env;
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost').split(',')[0].trim();
  const proto = String(req.headers['x-forwarded-proto'] || (host.startsWith('localhost') ? 'http' : 'https')).split(',')[0].trim();
  return `${proto}://${host}`;
}
// Supabase এর ছবি শেয়ারের ট্যাগে নিজের ডোমেইনের /media দিয়ে যায়: Vercel ক্যাশ থেকে দেয়,
// তাই Facebook এর বট বারবার নামালেও Supabase এর ব্যান্ডউইথ খরচ হয় না
const SB_PUB = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/images\//;
const abs = (base, u) => (SB_PUB.test(u) ? base + '/media/' + u.replace(SB_PUB, '') : /^https?:\/\//.test(u) ? u : base + (u.startsWith('/') ? u : '/' + u));
// শেয়ারের প্রিভিউয়ের ছবি: R2 এর WebP (img.ekbindu.com) বা /media/... এর বদলে আমাদের /media/og/... থেকে JPEG
// (সব অ্যাপ WebP প্রিভিউ দেখায় না)। Vercel এর CDN এ এক বছর থাকে, তাই বট বারবার নামালেও খরচ নেই
const R2_PUB = /^https:\/\/img\.ekbindu\.com\//;
const ogImg = (base, u) => (R2_PUB.test(u) ? base + '/media/og/' + u.replace(R2_PUB, '') : u.startsWith(base + '/media/') ? u.replace(base + '/media/', base + '/media/og/') : u);

/* ---------- HTML ভরাট ---------- */
// id দেওয়া খালি ট্যাগের ভেতরে লেখা বসায়: <ol id="x"></ol> → <ol id="x">…</ol>
function fill(html, id, inner) {
  const re = new RegExp(`(<([a-z0-9]+)\\b[^>]*\\bid="${id}"[^>]*>)(</\\2>)`);
  if (!re.test(html)) throw new Error('template: #' + id);
  return html.replace(re, (_, open, tag, close) => open + inner.replace(/\$/g, '$$$$') + close);
}
function hidden(html, id, on) {
  const re = new RegExp(`(<[a-z0-9]+\\b[^>]*\\bid="${id}")( hidden)?`);
  return html.replace(re, (_, a) => a + (on ? ' hidden' : ''));
}
const jsonScript = (o) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

function headTags({ title, description, canonical, robots, og, jsonld, preloadImg }) {
  const t = [`<meta name="description" content="${esc(description)}">`];
  t.push(`<meta name="robots" content="${robots}">`);
  if (canonical) t.push(`<link rel="canonical" href="${esc(canonical)}">`);
  if (og) {
    t.push(`<meta property="og:type" content="${og.type}">`, `<meta property="og:site_name" content="${esc(og.site)}">`,
      `<meta property="og:locale" content="bn_BD">`, `<meta property="og:title" content="${esc(title)}">`,
      `<meta property="og:description" content="${esc(description)}">`);
    if (canonical) t.push(`<meta property="og:url" content="${esc(canonical)}">`);
    t.push(`<meta property="og:image" content="${esc(og.image)}">`);
    if (og.w) t.push(`<meta property="og:image:width" content="${og.w}">`, `<meta property="og:image:height" content="${og.h}">`);
    if (og.published) t.push(`<meta property="article:published_time" content="${esc(og.published)}">`);
    if (og.modified) t.push(`<meta property="article:modified_time" content="${esc(og.modified)}">`);
    if (og.section) t.push(`<meta property="article:section" content="${esc(og.section)}">`);
    t.push(`<meta property="og:image:alt" content="${esc(og.alt || og.site)}">`, `<meta name="twitter:card" content="${og.card || 'summary_large_image'}">`);
  }
  t.push(`<link rel="alternate" type="application/rss+xml" title="${esc(og?.site || 'RSS')}" href="/feed.xml">`);
  if (preloadImg) t.push(preloadImg);
  for (const j of jsonld || []) t.push(`<script type="application/ld+json">${jsonScript(j)}</script>`);
  return t.join('\n');
}

// LCP ছবি আগেভাগে আনার জন্য, <picture>/<img> এর মতো একই srcset
function preloadFor(src, sizes) {
  if (!src) return '';
  const m = View.imgSet(src);
  if (!m.set) return `<link rel="preload" as="image" href="${esc(src)}" fetchpriority="high">`;
  // ঝাপসা পটভূমিও প্রথম পর্দার বড় অংশ জুড়ে থাকে, তাই সেটাও আগে
  const bg = View.backdropSrc(src);
  return `<link rel="preload" as="image"${m.type ? ` type="${m.type}"` : ''} imagesrcset="${esc(m.set)}" imagesizes="${sizes}" fetchpriority="high">`
    + (bg ? `\n<link rel="preload" as="image" href="${esc(bg)}" fetchpriority="high">` : '');
}

// প্রকাশের পুরো সময় (সময় অঞ্চলসহ), সার্চ ইঞ্জিন আর Google News এটাই চায়: পোস্ট করার সময়, না থাকলে তারিখের ঢাকার মাঝরাত
const pubTime = (d) => {
  const c = d.card;
  if (c && c.created_at && String(c.created_at).slice(0, 10) === d.date) return new Date(c.created_at).toISOString();
  return d.date ? d.date + 'T00:00:00+06:00' : undefined;
};

/* ---------- পাতা ---------- */
export function renderPage({ raw, page, arg, base, cat = '' }) {
  const st = toState(raw);
  const s = st.settings, brand = s.name + s.suffix;
  const m = View.meta(st, page, arg);
  const status = m.status || 200;
  const pageKind = status === 404 || page === 'info' ? 'news' : page;
  const pub = View.published(st.cards);
  const org = { '@type': 'NewsMediaOrganization', '@id': base + '/#org', name: brand, url: base + '/', logo: { '@type': 'ImageObject', url: View.logoSrc(s) ? abs(base, View.logoSrc(s)) : base + '/img/logo-512.png', width: 512, height: 512 },
    // ঠিকানা সাইট সেটিং থেকে, যা লেখা আছে হুবহু তাই
    ...(s.location ? { address: { '@type': 'PostalAddress', streetAddress: s.location, addressCountry: 'BD' } } : {}),
    // সাইটের নিজের সোশ্যাল পেজ, সার্চ ইঞ্জিন এগুলোকে একই প্রতিষ্ঠান বলে চেনে
    ...(View.socialList(s).length ? { sameAs: View.socialList(s).map((x) => x.url) } : {}) };
  const crumbs = (items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: base + url })) });

  // অ্যাডমিনের স্টাইল সাইটের পাতায় লাগে না, রেন্ডার আটকায়
  let h = TEMPLATE.replaceAll('__V__', VERSION).replace(/<link rel="stylesheet" href="\/assets\/admin\.css[^>]*>\n/, '')
    .replace(/<link rel="stylesheet" href="\/assets\/base\.css[^>]*>\n<link rel="stylesheet" href="\/assets\/site\.css[^>]*>/, () => `<style>${INLINE_CSS}</style>`);
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`);
  // অ্যাডমিন থেকে আপলোড করা লোগো: হেডার, ফুটার, ট্যাবের আইকন সব জায়গায়
  const logo = View.logoSrc(s);
  if (logo) {
    h = h.replace(/(<img class="(?:logo|brand)-mark" src=")[^"]*"/g, `$1${esc(logo)}"`)
      .replace(/<link rel="icon" href="\/favicon\.ico[^>]*>\n/, '')
      .replace(/(<link rel="icon" href=")[^"]*(" type=")image\/png(" sizes=")192x192"/, `$1${esc(logo)}$2image/png$3512x512"`)
      .replace(/(<link rel="apple-touch-icon" href=")[^"]*"/, `$1${esc(logo)}"`);
  }

  // সব পাতায় একই অংশ
  const [nm, suf] = View.brandParts(s);
  h = h.replaceAll('<span class="b-name"></span>', `<span class="b-name">${esc(nm)}</span>`)
    .replaceAll('<b class="b-suf"></b>', `<b class="b-suf">${esc(suf)}</b>`)
    .replaceAll('<span class="b-suf"></span>', `<span class="b-suf">${esc(suf)}</span>`);
  h = fill(h, 'today', esc(bnDate(null, true)));
  h = fill(h, 'brandAbout', esc(s.about));
  h = fill(h, 'headSocial', View.headSocial(s));
  h = fill(h, 'footAbout', esc(s.about));
  h = fill(h, 'footLoc', View.footAddr(s));
  h = fill(h, 'footCredits', View.credits(s));
  h = fill(h, 'footSocial', View.socials(s));
  h = hidden(h, 'footSocialBox', !View.socialList(s).length);
  h = fill(h, 'year', bn(new Date().getFullYear()));
  h = fill(h, 'ticker', View.ticker(st.ticker, View.published(st.cards)));
  h = h.replace('<main id="top">', '<main id="top" aria-busy="false">');
  // পাতায় একটাই h1 থাকে: লুকানো বিভাগ-পাতার শিরোনাম অন্য পাতায় সাধারণ heading
  const listPage = pageKind === 'section' || pageKind === 'search';
  if (!listPage) h = h.replace('<h1 class="page-title" id="secTitle"></h1>', '<div class="page-title" id="secTitle" role="heading" aria-level="1"></div>');
  h = hidden(h, 'pageHome', pageKind !== 'home');
  h = hidden(h, 'catStrip', pageKind !== 'home');
  h = hidden(h, 'pageSection', !listPage);
  h = hidden(h, 'pageNews', pageKind !== 'news');

  // শেয়ার করলে (WhatsApp, Facebook) যে ছবি দেখায়: অ্যাডমিনে আপলোড করা লোগো, না থাকলে সাইটের সাধারণ ছবি
  const ogDefault = logo ? { image: ogImg(base, abs(base, logo)), card: 'summary' } : { image: base + '/img/og-default.jpg?v=2', w: 1200, h: 630 };
  let jsonld = [], og = { type: 'website', site: brand, ...ogDefault }, preloadImg = '';
  if (status === 404) {
    h = fill(h, 'story', View.notFound(pub));
    og = null;
  } else if (page === 'home') {
    h = fill(h, 'homeH1', esc(`${brand}: ${s.about}`));
    const top = View.heroCard(pub);
    h = fill(h, 'leadStory', top ? View.hero(top, true) : View.lead(st.lead, true));
    h = fill(h, 'latestList', View.latest(pub, true, top && top.id));
    h = fill(h, 'heroMore', View.heroMore(pub, top && top.id, true));
    h = fill(h, 'videoGrid', View.videos(st.videos));
    h = hidden(h, 'videoSec', !st.videos.length); // ভিডিও না থাকলে পুরো অংশ লুকানো
    h = fill(h, 'adTop', View.ad('top', s));
    h = fill(h, 'adMid', View.ad('mid', s));
    // উপরের বিভাগ সারি, শীর্ষ ফটোকার্ড ৪টি, তারপর প্রতিটা বিভাগ আলাদা অংশে
    const hs = View.homeSections(st, pub);
    h = fill(h, 'catBar', View.catBar(View.liveCats(st, pub)));
    h = fill(h, 'ctGrid', View.catTiles(st, true));
    h = hidden(h, 'catTiles', !View.catTiles(st));
    h = fill(h, 'cardTitle', esc(hs.topName));
    h = fill(h, 'cardGrid', hs.top.map((c) => View.card(c, true)).join('') || View.empty('এখনো কোনো ফটোকার্ড প্রকাশ হয়নি'));
    h = fill(h, 'catSecs', View.catSecs(hs.secs, true));
    const heroImg = top ? safeImg(top.image) : st.lead && safeImg(st.lead.image);
    if (heroImg) preloadImg = preloadFor(heroImg, '(max-width: 820px) calc(100vw - 32px), 760px');
    jsonld = [
      { '@context': 'https://schema.org', '@type': 'WebSite', '@id': base + '/#website', name: brand, url: base + '/', inLanguage: 'bn', description: s.about, publisher: { '@id': base + '/#org' } },
      { '@context': 'https://schema.org', ...org },
    ];
  } else if (page === 'info') {
    h = fill(h, 'story', View.infoHTML(st, arg));
    jsonld = [{ '@context': 'https://schema.org', '@type': arg === 'about' ? 'AboutPage' : 'WebPage', name: View.INFO[arg], url: base + m.path,
      inLanguage: 'bn', description: m.description, isPartOf: { '@id': base + '/#website' }, publisher: { '@id': base + '/#org', ...org } },
      crumbs([['প্রচ্ছদ', '/'], [View.INFO[arg], m.path]])];
  } else if (page === 'search') {
    const list = View.search(pub, m.q);
    h = h.replace('id="searchQ"', `id="searchQ" value="${esc(m.q)}"`);
    h = fill(h, 'secCrumb', 'খোঁজ');
    h = fill(h, 'secTitle', m.q ? `“${esc(m.q)}” খোঁজার ফল` : 'সংবাদ খুঁজুন');
    h = fill(h, 'secCount', m.q ? bn(list.length) + 'টি সংবাদ' : '');
    h = fill(h, 'secGrid', m.q ? list.map((c) => View.card(c, true)).join('') || View.empty('এই শব্দে কোনো সংবাদ পাওয়া যায়নি') : View.empty('উপরের বক্সে কিছু লিখে খুঁজুন'));
    jsonld = [];
  } else if (page === 'section') {
    const cb = View.catBySlug(st, arg), cat = cb.name;
    const list = View.catCards(cb, pub);
    h = fill(h, 'secCrumb', esc(cat));
    h = fill(h, 'secTitle', esc(cat));
    h = fill(h, 'secCount', bn(list.length) + 'টি সংবাদ');
    h = fill(h, 'secGrid', list.slice(0, View.PAGE).map((c) => View.card(c, true)).join('') || View.empty('এই বিভাগে এখনো কোনো সংবাদ প্রকাশ হয়নি'));
    h = fill(h, 'secMore', View.moreBtn(list.length, View.PAGE));
    jsonld = [crumbs([['প্রচ্ছদ', '/'], [cat, m.path]])];
  } else {
    const d = m.story;
    h = fill(h, 'story', View.storyHTML(d, true, true, s));
    const img = d.img ? abs(base, d.img) : ogDefault.image;
    const im = d.img && View.imgMeta(d.img);
    // শেয়ারের প্রিভিউয়ে ছোট কপি (/media/og/...): বট বারবার নামালেও ব্যান্ডউইথ কম লাগে
    const small = d.img ? ogImg(base, img) : img;
    const k = small !== img && im?.w && im?.h ? Math.min(1, 1200 / im.w, 1200 / im.h) : 1;
    const ogSize = im?.w && im?.h ? { w: Math.round(im.w * k), h: Math.round(im.h * k) } : {};
    og = { type: 'article', site: brand, ...(d.img ? { image: small, ...ogSize, alt: d.title } : ogDefault), section: d.cat,
      published: pubTime(d), modified: d.updated || (d.id === 'lead' ? st.lead.updated_at : undefined) };
    if (d.img) preloadImg = preloadFor(d.img, '(max-width: 820px) calc(100vw - 32px), 720px');
    const article = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: d.title.slice(0, 110), inLanguage: 'bn',
      mainEntityOfPage: base + m.path, url: base + m.path, image: [img], articleSection: d.cat, description: m.description,
      author: { '@id': base + '/#org', ...org }, publisher: { '@id': base + '/#org', ...org } };
    if (og.published) article.datePublished = og.published;
    if (og.modified) article.dateModified = og.modified;
    jsonld = [article, crumbs([['প্রচ্ছদ', '/'], ...(d.slug ? [[d.cat, View.path.section(d.slug)]] : []), [d.title, m.path]])];
  }

  const robots = status === 404 || m.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large';
  h = h.replace('<!--seo-->', headTags({ title: m.title, description: m.description || s.about, canonical: m.path && base + m.path, robots, og, jsonld, preloadImg }));

  // ব্রাউজার যেন আবার না এনে এই ডেটা দিয়েই শুরু করে; সংবাদের বিস্তারিত শুধু এই পাতার জন্য
  const keepBody = page === 'news' && status === 200 ? arg : null;
  const boot = { ...raw, cards: raw.cards.map(({ body, ...c }) => (c.id === keepBody ? { ...c, body } : c)) };
  h = h.replace('<!--data-->', `<script>window.__NC_DATA__=${jsonScript(boot)}</script>`);
  h = h.replace('<!--ads-->', adsScript(s));
  return { status, html: h };
}

// অ্যাডসেন্সের স্ক্রিপ্ট, শুধু পাবলিশার আইডি দেওয়া থাকলে
export const adsScript = (s) => (s && s.ads_client
  ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(s.ads_client)}" crossorigin="anonymous"></script>`
  : '');

// /ads.txt: অ্যাডসেন্স এই ফাইল দেখে সাইটের মালিকানা মেলায়
export function adsTxt(raw) {
  const id = String(raw.settings?.ads_client || '').replace(/^ca-/, '');
  return id ? `google.com, ${id}, DIRECT, f08c47fec0942fa0\n` : '# no ad network yet\n';
}

// অ্যাডমিন আর ডেটা না পেলে: খালি কাঠামো, ব্রাউজার নিজে ডেটা আনে
export function shell({ title, robots = 'noindex, nofollow', admin = false }) {
  let h = TEMPLATE;
  // অ্যাডমিন: প্রথমেই শুধু লগইনের ফাঁকা পর্দা, সাইট বা ড্যাশবোর্ড এক মুহূর্তের জন্যও নয়
  if (admin) h = h.replace('<div class="site" id="site">', '<div class="site" id="site" hidden>').replace('<div class="shell" id="shell" hidden>', '<div class="shell gate" id="shell">');
  return h.replaceAll('__V__', VERSION)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace('<!--seo-->', `<meta name="robots" content="${robots}">`)
    .replace('<!--data-->', '')
    .replace('<!--ads-->', '');
}

export function sitemapXml(raw, base) {
  const st = toState(raw);
  const pub = View.published(st.cards);
  const day = (t) => (t ? String(t).slice(0, 10) : null);
  const newest = pub.reduce((a, c) => (day(c.updated_at) > a ? day(c.updated_at) : a), day(raw.lead?.updated_at) || '');
  const urls = [{ loc: '/', lastmod: newest }, { loc: '/about' }, { loc: '/policy' }];
  if (st.lead) urls.push({ loc: '/news/lead', lastmod: day(raw.lead.updated_at) });
  for (const cb of View.catList(st)) {
    const slug = cb.slug, list = View.catCards(cb, pub);
    if (list.length) urls.push({ loc: View.path.section(slug), lastmod: list.reduce((a, c) => (day(c.updated_at) > a ? day(c.updated_at) : a), '') });
  }
  // ছবি (Google ছবি খোঁজে আসে) আর গত দুই দিনের সংবাদের Google News তথ্য
  const brand = st.settings.name + st.settings.suffix;
  const recent = Date.now() - 2 * 864e5;
  for (const c of pub) {
    const img = safeImg(c.image);
    const when = c.created_at ? new Date(c.created_at) : new Date(c.date + 'T00:00:00+06:00');
    urls.push({ loc: View.path.news(c.id), lastmod: day(c.updated_at) || c.date,
      image: img ? abs(base, img) : '', news: when.getTime() >= recent ? { at: when.toISOString(), title: c.headline } : null });
  }
  const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${urls
    .map((u) => `  <url><loc>${x(base + u.loc)}</loc>${u.lastmod ? `<lastmod>${x(u.lastmod)}</lastmod>` : ''}`
      + (u.news ? `<news:news><news:publication><news:name>${x(brand)}</news:name><news:language>bn</news:language></news:publication><news:publication_date>${x(u.news.at)}</news:publication_date><news:title>${x(u.news.title)}</news:title></news:news>` : '')
      + (u.image ? `<image:image><image:loc>${x(u.image)}</image:loc></image:image>` : '') + '</url>').join('\n')}\n</urlset>\n`;
}

/* ---------- RSS আর AI এর জন্য পাঠ্য ---------- */
const xmlEsc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const firstPara = (c) => View.paras(c.body)[0] || c.tagline || c.headline;
const whenOf = (c) => (c.created_at ? new Date(c.created_at) : new Date(c.date + 'T00:00:00+06:00'));

// /feed.xml: সর্বশেষ ৫০টি সংবাদ, ফিড রিডার, Google News আর অন্য অ্যাপ এখান থেকে নেয়
export function feedXml(raw, base) {
  const st = toState(raw), s = st.settings, brand = s.name + s.suffix;
  const pub = View.published(st.cards).slice(0, 50);
  const items = pub.map((c) => {
    const url = base + View.path.news(c.id), img = safeImg(c.image);
    return `  <item>
    <title>${xmlEsc(c.headline)}</title>
    <link>${xmlEsc(url)}</link>
    <guid isPermaLink="true">${xmlEsc(url)}</guid>
    <pubDate>${whenOf(c).toUTCString()}</pubDate>
    <category>${xmlEsc(c.category)}</category>
    <description>${xmlEsc(firstPara(c))}</description>${img ? `\n    <media:content url="${xmlEsc(abs(base, img))}" medium="image"/>` : ''}
  </item>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
<channel>
  <title>${xmlEsc(brand)}</title>
  <link>${xmlEsc(base + '/')}</link>
  <description>${xmlEsc(s.about)}</description>
  <language>bn</language>
  <atom:link href="${xmlEsc(base + '/feed.xml')}" rel="self" type="application/rss+xml"/>
  <image><url>${xmlEsc(View.logoSrc(s) ? abs(base, View.logoSrc(s)) : base + '/img/logo-512.png')}</url><title>${xmlEsc(brand)}</title><link>${xmlEsc(base + '/')}</link></image>
  ${pub.length ? `<lastBuildDate>${whenOf(pub[0]).toUTCString()}</lastBuildDate>` : ''}
${items}
</channel>
</rss>
`;
}

// /llms.txt (সংক্ষেপ) আর /llms-full.txt (সংবাদের পুরো লেখা): ChatGPT, Claude, Perplexity এর মতো AI সেবা
// সাইটটা কী, কোন পাতায় কী আছে তা এক জায়গায় পড়ে নিতে পারে (llmstxt.org এর ধাঁচে Markdown)
export function llmsTxt(raw, base, full = false) {
  const st = toState(raw), s = st.settings, brand = s.name + s.suffix;
  const pub = View.published(st.cards);
  const one = (t) => String(t || '').replace(/\s+/g, ' ').trim();
  const out = [`# ${brand}`, '', `> ${one(s.about)}। বাংলা ভাষার অনলাইন সংবাদমাধ্যম: ব্রেকিং নিউজ, সর্বশেষ সংবাদ আর শেয়ার করার মতো ফটোকার্ড।`, '',
    `- ভাষা: বাংলা (bn)`, `- ওয়েবসাইট: ${base}/`, ...(s.location ? [`- ঠিকানা: ${one(s.location)}`] : []),
    ...(s.editor ? [`- সম্পাদক: ${one(s.editor)}`] : []),
    `- কনটেন্ট ব্যবহার: সূত্র হিসেবে ${brand} এর নাম আর মূল সংবাদের লিংক দিয়ে উদ্ধৃত বা সংক্ষেপ করা যাবে।`, ''];
  out.push('## পাতা', '', `- [প্রচ্ছদ](${base}/): সর্বশেষ ও প্রধান সংবাদ`, `- [আমাদের সম্পর্কে](${base}/about)`, `- [নীতিমালা](${base}/policy): সম্পাদকীয় নীতি, গোপনীয়তা, কনটেন্ট ব্যবহার`,
    `- [সাইটম্যাপ](${base}/sitemap.xml)`, `- [RSS ফিড](${base}/feed.xml)`, ...(full ? [] : [`- [সব সংবাদের পুরো লেখা](${base}/llms-full.txt)`]), '');
  const cats = View.catList(st).filter((cb) => View.catCards(cb, pub).length);
  if (cats.length) out.push('## বিভাগ', '', ...cats.map((cb) => `- [${one(cb.name)}](${base}${View.path.section(cb.slug)})`), '');
  const list = pub.slice(0, full ? 100 : 50);
  out.push('## সর্বশেষ সংবাদ', '');
  for (const c of list) {
    const url = base + View.path.news(c.id), date = String(c.date || '').slice(0, 10);
    if (!full) { out.push(`- [${one(c.headline)}](${url}): ${one(c.category)}, ${date}`); continue; }
    out.push(`### ${one(c.headline)}`, '', `- লিংক: ${url}`, `- বিভাগ: ${one(c.category)}`, `- তারিখ: ${date}`, ...(c.tagline ? [`- সূত্র: ${one(c.tagline)}`] : []), '',
      ...View.paras(c.body).flatMap((p) => [p, '']));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}
