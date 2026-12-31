(() => {
const $ = (s, r = document) => r.querySelector(s);
let S = Live.state();

/* ---------- সাধারণ ---------- */
let toastTimer;
function toast(msg, siteLink) {
  const t = $('#toast');
  t.innerHTML = icon('check', 16) + `<span>${esc(msg)}</span>` + (siteLink ? `<a href="/#cards">সাইটে দেখুন</a>` : '');
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3200);
}
Live.onError = (m) => toast(m);

function copyText(text, btn, iconOnly) {
  const done = () => {
    if (!btn) return;
    const old = btn.innerHTML;
    btn.innerHTML = iconOnly ? icon('check', 16) : icon('check', 14) + 'কপি হয়েছে';
    setTimeout(() => (btn.innerHTML = old), 1400);
  };
  try { navigator.clipboard.writeText(text).then(done, () => toast('কপি করা যায়নি')); } catch (e) { toast('কপি করা যায়নি'); }
}

/* দুইবার চাপলে নিশ্চিত হয়, ব্রাউজারের confirm বক্স ছাড়া */
function confirmClick(btn, label, fn) {
  if (btn.dataset.armed) { fn(); return; }
  btn.dataset.armed = '1';
  const old = btn.innerHTML;
  btn.classList.add('confirming');
  btn.textContent = label;
  setTimeout(() => { if (btn.isConnected) { btn.innerHTML = old; btn.classList.remove('confirming'); delete btn.dataset.armed; } }, 3000);
}

/* নিশ্চিত হওয়ার পপআপ (<dialog>): Esc বা বাইরে চাপলে বাতিল। ফেরত দেয় true/false */
function confirmDialog({ title, body, ok = 'মুছে ফেলুন', danger = true }) {
  return new Promise((done) => {
    const d = document.createElement('dialog');
    d.className = 'cfm';
    d.setAttribute('aria-labelledby', 'cfmT');
    d.innerHTML = `<form method="dialog" class="cfm-box">
      <div class="cfm-head"><span class="cfm-ic${danger ? ' danger' : ''}">${icon(danger ? 'trash-2' : 'check', 20)}</span><h2 id="cfmT">${esc(title)}</h2></div>
      <p class="cfm-body">${body}</p>
      <div class="cfm-act"><button value="no" class="btn btn-ghost" autofocus>বাতিল</button><button value="yes" class="btn ${danger ? 'btn-danger' : 'btn-accent'}">${esc(ok)}</button></div>
    </form>`;
    document.body.appendChild(d);
    d.addEventListener('click', (e) => { if (e.target === d) d.close('no'); });
    d.addEventListener('close', () => { const yes = d.returnValue === 'yes'; d.remove(); done(yes); }, { once: true });
    d.showModal();
  });
}

function chrome() {
  const s = S.settings;
  const [nm, suf] = View.brandParts(s);
  document.querySelectorAll('.b-name').forEach((e) => (e.textContent = nm));
  document.querySelectorAll('.b-suf').forEach((e) => (e.textContent = suf));
}
// পাতা বদলালে শিরোনাম, বিবরণ আর canonical ঠিকানাও বদলায়
function setMeta(m) {
  document.title = m.title;
  const desc = $('meta[name="description"]');
  if (desc && m.description) desc.content = m.description;
  const canon = $('link[rel="canonical"]');
  if (canon && m.path) canon.href = location.origin + m.path;
  let rob = $('meta[name="robots"]');
  if (!rob) { rob = document.createElement('meta'); rob.name = 'robots'; document.head.appendChild(rob); }
  rob.content = m.noindex || m.status === 404 ? 'noindex, follow' : 'index, follow, max-image-preview:large';
}

/* ================= মূল সাইট ================= */
const published = () => View.published(S.cards);

// টিকারের গতি লেখার দৈর্ঘ্য অনুযায়ী: সেকেন্ডে প্রায় ৪৫ পিক্সেল, শিরোনাম কম-বেশি হলেও পড়ার গতি একই থাকে
function tickerSpeed() {
  const run = $('#ticker');
  const set = run.querySelector('.tk-set');
  if (!set) return;
  run.style.animationDuration = Math.max(20, Math.round(set.offsetWidth / 45)) + 's';
}
fontsIn(tickerSpeed); // বাংলা ফন্ট এলে লেখা চওড়া হয়, তাই আবার মাপি

// লোগো আর ট্যাবের আইকন: অ্যাডমিন থেকে আপলোড করা থাকলে সেটা, না হলে সাইটের নিজের
function applyBrand() {
  const u = View.logoSrc(S.settings);
  document.querySelectorAll('.logo-mark, .brand-mark').forEach((im) => {
    if (!im.dataset.def) im.dataset.def = u && im.getAttribute('src') === u ? '/img/logo-mark.webp' : im.getAttribute('src');
    const want = u || im.dataset.def;
    if (im.getAttribute('src') !== want) im.setAttribute('src', want);
  });
  document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((l) => {
    if (!l.dataset.def) l.dataset.def = u && l.getAttribute('href') === u ? (l.rel === 'apple-touch-icon' ? '/apple-touch-icon.png' : '/img/icon-192.png') : l.getAttribute('href');
    const want = u || l.dataset.def;
    if (l.getAttribute('href') !== want) l.setAttribute('href', want);
  });
}

function siteChrome(page, slug) {
  const s = S.settings;
  applyBrand();
  $('#today').textContent = bnDate(null, true);
  $('#brandAbout').textContent = s.about;
  $('#headSocial').innerHTML = View.headSocial(s);
  $('#footAbout').textContent = s.about;
  $('#footLoc').innerHTML = View.footAddr(s);
  $('#footCredits').innerHTML = View.credits(s);
  $('#footSocial').innerHTML = View.socials(s);
  $('#footSocialBox').hidden = !View.socialList(s).length;
  $('#year').textContent = bn(new Date().getFullYear());
  $('#top').setAttribute('aria-busy', String(loading()));
  $('#ticker').classList.toggle('is-sk', loading());
  if (loading()) $('#ticker').innerHTML = skl(46) + skl(30);
  else {
    $('#ticker').innerHTML = View.ticker(S.ticker, published());
    tickerSpeed();
  }
}

/* বিজ্ঞাপন: পাবলিশার আইডি থাকলে অ্যাডসেন্সের স্ক্রিপ্ট একবার আনি, তারপর দেখা যাচ্ছে এমন প্রতিটা খালি ঘর চালু করি */
const AD_SRC = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
function setAd(el, html) {
  if (el.dataset.k === html) return; // একই বিজ্ঞাপন আবার বসালে আবার লোড হয়, তাই বদল না হলে ছুঁই না
  el.dataset.k = html;
  el.innerHTML = html;
}
function startAds() {
  const client = S.settings.ads_client;
  if (!client) return;
  if (!document.querySelector(`script[src^="${AD_SRC}"]`)) {
    const sc = document.createElement('script');
    sc.async = true; sc.crossOrigin = 'anonymous';
    sc.src = `${AD_SRC}?client=${encodeURIComponent(client)}`;
    document.head.appendChild(sc);
  }
  document.querySelectorAll('#site ins.adsbygoogle:not([data-adsbygoogle-status])').forEach((ins) => {
    if (!ins.offsetWidth || ins.dataset.pushed) return; // লুকানো পাতার ঘর পরে, পাতাটা খুললে
    ins.dataset.pushed = '1';
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* বিজ্ঞাপন না এলেও সাইট চলবে */ }
  });
}

/* স্কেলেটন: ডেটা আসার আগে আসল লেআউটের মাপে ধূসর ব্লক */
const loading = () => S.mode === 'loading';
const skl = (w, cls = 'sk-line') => `<span class="sk ${cls}" style="width:${w}%"></span>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const SK = {
  lead: () => `<div class="lead-link" aria-hidden="true"><div class="lead-media sk"></div>
    <div class="lead-body sk-stack">${skl(28)}${skl(96, 'sk-title')}${skl(64, 'sk-title')}${skl(100)}${skl(82)}</div></div>`,
  latest: () => times(5, (i) => `<li aria-hidden="true"><a><span class="sk-stack">${skl(100)}${skl([70, 85, 60, 78, 66][i])}${skl(30)}</span><span class="thumb sk"></span></a></li>`),
  most: () => times(5, (i) => `<li aria-hidden="true"><a><span class="sk sk-rank"></span><span class="sk-stack">${skl(100)}${skl([62, 74, 55, 80, 68][i])}</span></a></li>`),
  videos: () => times(3, (i) => `<div class="vcard" aria-hidden="true"><span class="vtile sk"></span><span class="sk-stack sk-vt">${skl(94)}${skl([58, 72, 50][i])}</span></div>`),
  cards: (n) => times(n, () => `<div class="pc" aria-hidden="true"><span class="pc-img sk"></span><div class="pc-foot">${skl(28)}</div></div>`),
  story: () => `<div aria-hidden="true"><div class="crumbs">${skl(14)}</div><div class="story-grid story"><div>
      <div class="sk-stack sk-h1">${skl(98, 'sk-h')}${skl(72, 'sk-h')}</div>
      <div class="sk-stack sk-by">${skl(36)}</div>
      <figure><span class="sk sk-fig"></span></figure>
      <div class="story-body sk-stack sk-body">${skl(100)}${skl(96)}${skl(88)}${skl(100)}${skl(92)}${skl(60)}</div></div>
      <aside class="story-side"><div><div class="col-head">${skl(40, 'sk-line')}</div><span class="sk sk-square"></span></div></aside></div></div>`,
};

// ওয়েব ফন্ট পাতা লোডের পরে আসে (index.html): স্টাইলশিট আসার পর ফন্টগুলো নামা শেষ হলে
function fontsIn(f) { Promise.resolve(window.ncFonts).then(() => new Promise((r) => requestAnimationFrame(r))).then(() => document.fonts?.ready).then(f, f); }
const cardHTML = (c) => View.card(c, Live.canDownload());
// ছবি লোড হয়ে ক্যানভাসে আঁকা শেষ না হওয়া পর্যন্ত ঝিলমিল
// ১০৮০ পিক্সেলের ক্যানভাস আঁকা ভারী কাজ, তাই স্ক্রিনের কাছে এলে তবেই আঁকি
const drawLater = new WeakMap();
// ফন্ট আসার আগে আঁকা ক্যানভাস: ফন্ট এলে একবার আবার আঁকি (মাপ বদলায় না, পাতা নড়ে না)
const painted = new Map();
Promise.resolve(window.ncFonts).then(() => painted.forEach((card, cv) => { if (cv.isConnected) renderCard(cv, card, S.settings, 540); }) || painted.clear(), () => {});
const drawObs = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  drawObs.unobserve(e.target);
  const f = drawLater.get(e.target);
  drawLater.delete(e.target);
  if (f) f();
}), { rootMargin: '400px 0px' }) : null;
function drawCard(canvas, card) {
  const box = canvas.parentElement;
  // ঝিলমিল শুধু আঁকার সময়: স্ক্রিনের বাইরের ৪০টা কার্ড একসাথে ঝিলমিল করলে ফোনের প্রসেসর সারাক্ষণ ব্যস্ত থাকে
  const paint = () => { box.classList.add('sk'); if (!window.ncFontsReady) painted.set(canvas, card); return Promise.resolve(renderCard(canvas, card, S.settings, 540)).finally(() => box.classList.remove('sk')); };
  if (!drawObs) return paint();
  drawLater.set(canvas, paint);
  drawObs.observe(canvas);
}
function fillGrid(grid, list, emptyText) {
  if (loading()) { grid.innerHTML = SK.cards(grid.id === 'secGrid' ? 8 : 4); return; }
  if (!list.length) { grid.innerHTML = `<div class="empty">${S.mode === 'error' ? esc(S.error || 'ডেটা আনা যায়নি') : emptyText}</div>`; return; }
  grid.innerHTML = list.map(cardHTML).join('');
  grid.querySelectorAll('.pc').forEach((el) => {
    const card = S.cards.find((c) => c.id === el.dataset.id);
    drawCard(el.querySelector('canvas'), card);
  });
}
// কপি আর ডাউনলোড, সব গ্রিডে একই হ্যান্ডলার
$('#site').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-copy], [data-dl]');
  if (!btn) return;
  const art = btn.closest('[data-id]');
  const card = art && S.cards.find((c) => c.id === art.dataset.id);
  if (!card) return;
  if (btn.matches('[data-copy]')) copyText(card.headline, btn, true);
  else {
    // দেখানো ক্যানভাস ছোট মাপের; ডাউনলোডের জন্য আসল ছবিতে পুরো ১০৮০ মাপে আবার আঁকি
    const full = document.createElement('canvas');
    Promise.resolve(window.ncFontsNow && ncFontsNow()).then(() => renderCard(full, card, S.settings)).then(() => Live.download(full, 'photocard-' + card.id));
  }
});

/* প্রচ্ছদ */
function setK(el, html) { if (el.dataset.k === html) return false; el.dataset.k = html; el.innerHTML = html; return true; }
// সার্ভারের আঁকা প্রচ্ছদ: ব্রাউজারের একই অংশের লেখা মনে রাখি, যাতে পরে ডেটা এলে বদল না থাকলে ছোঁয়া না হয়
function homeKeys() {
  const pub = published(), top = View.heroCard(pub);
  $('#leadStory').dataset.k = top ? View.hero(top) : View.lead(S.lead);
  $('#latestList').dataset.k = View.latest(pub, false, top && top.id);
  $('#heroMore').dataset.k = View.heroMore(pub, top && top.id);
  $('#videoGrid').dataset.k = View.videos(S.videos);
  $('#cardGrid').dataset.k = View.homeSections(S, pub).top.map(cardHTML).join('');
}
function renderHome() {
  renderCards();
  setAd($('#adTop'), loading() ? '' : View.ad('top', S.settings));
  setAd($('#adMid'), loading() ? '' : View.ad('mid', S.settings));
  const tiles = loading() ? '' : View.catTiles(S);
  if ($('#ctGrid').dataset.k !== tiles) { $('#ctGrid').dataset.k = tiles; $('#ctGrid').innerHTML = tiles; }
  $('#catTiles').hidden = !tiles;
  if (loading()) {
    ['leadStory', 'latestList', 'heroMore', 'videoGrid'].forEach((id) => delete $('#' + id).dataset.k);
    $('#leadStory').innerHTML = SK.lead();
    $('#latestList').innerHTML = SK.latest();
    $('#heroMore').innerHTML = '';
    $('#videoGrid').innerHTML = SK.videos();
    return;
  }
  $('#homeH1').textContent = `${S.settings.name}${S.settings.suffix}: ${S.settings.about}`;
  const pub = published();
  const top = View.heroCard(pub);
  // একই লেখা আবার বসালে ছবি নতুন করে লোড হয় আর পাতা নড়ে, তাই বদল থাকলেই শুধু
  if (setK($('#leadStory'), top ? View.hero(top) : View.lead(S.lead))) drawHero(top);
  setK($('#latestList'), View.latest(pub, false, top && top.id));
  setK($('#heroMore'), View.heroMore(pub, top && top.id));
  setK($('#videoGrid'), View.videos(S.videos));
  $('#videoSec').hidden = !S.videos.length; // ভিডিও না থাকলে পুরো অংশ লুকানো, যোগ হলেই দেখায়
}
// ছবি ছাড়া ব্রেকিং কার্ডে বড় জায়গায় ফটোকার্ডটাই দেখাই
function drawHero(top) {
  const cv = top && $('#leadStory .hero-pc canvas');
  if (cv) drawCard(cv, top);
}
// পুরোনো শেয়ার করা লিংক /?cat=slug: এখন সেই বিভাগের অংশে নামিয়ে দিই
const catParam = () => new URLSearchParams(location.search).get('cat') || '';
let catOnce = true;
function legacyCat() {
  if (!catOnce || loading()) return;
  catOnce = false;
  const slug = catParam();
  if (!slug) return;
  history.replaceState(null, '', '/');
  requestAnimationFrame(() => jumpTo(slug, 'auto'));
}
const catKey = (cats) => cats.map((c) => c.slug + ':' + c.name + ':' + c.icon).join('|');
const drawIn = (root) => root.querySelectorAll('.pc').forEach((el) => { const card = S.cards.find((c) => c.id === el.dataset.id); if (card) drawCard(el.querySelector('canvas'), card); });
// বিভাগের অংশগুলো একই থাকলে আবার আঁকি না (ক্যানভাস ঝিলমিল করে না)
const secsKey = (secs) => secs.map(({ cat, list }) => [cat.slug, cat.name, cat.icon, list.length, ...list.slice(0, View.HOME_N).map((c) => [c.id, c.headline, c.image, c.frame, c.category, c.updated_at].join('~'))].join(',')).join('|');
// প্রচ্ছদের ফটোকার্ড: শীর্ষ ৪টি, তারপর প্রতিটা বিভাগ আলাদা শিরোনামে ৮টি করে
function renderCards() {
  const pub = published();
  const bar = $('#catBar'), cats = loading() ? [] : View.liveCats(S, pub), keyNow = catKey(cats);
  if (bar.dataset.k !== keyNow) { bar.dataset.k = keyNow; bar.innerHTML = View.catBar(cats); spy(); catArrows(); }
  const hs = View.homeSections(S, pub);
  $('#cardTitle').textContent = hs.topName;
  const gk = loading() ? '' : hs.top.map(cardHTML).join('');
  if (!gk || $('#cardGrid').dataset.k !== gk) { $('#cardGrid').dataset.k = gk; fillGrid($('#cardGrid'), hs.top, 'এখনো কোনো ফটোকার্ড প্রকাশ হয়নি'); }
  const box = $('#catSecs'), k = loading() ? '' : secsKey(hs.secs);
  if (box.dataset.k === k) return;
  box.dataset.k = k;
  box.innerHTML = loading() ? '' : View.catSecs(hs.secs);
  drawIn(box);
}
// প্রচ্ছদে বিভাগের নাম (উপরের সারি বা বিভাগ কার্ড) চাপলে সেই বিভাগের অংশে নামে।
// প্রচ্ছদে অংশ না থাকলে (যেমন সর্বশেষ আপডেট) বা অন্য পাতায় থাকলে বিভাগের পাতা খোলে
const homeTarget = (slug) => (slug === 'top-photocards' ? $('#cards') : document.getElementById(View.secId(slug)));
const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
function jumpTo(slug, how = smooth()) {
  const t = slug && homeTarget(slug);
  if (!t || $('#pageHome').hidden) return false;
  t.scrollIntoView({ behavior: how, block: 'start' });
  return true;
}
// ফোনের সাইডবার: খোলার সময় তালিকা নতুন করে বানাই; এখনকার বিভাগ চিহ্নিত থাকে
const drawer = $('#drawer');
function openDrawer() {
  const [page, arg] = sitePage();
  const cur = page === 'section' ? arg : page === 'home' ? ($('#catBar .cat-pill.on') || {}).dataset?.cat || '' : '';
  $('#drawerList').innerHTML = View.drawerList(View.liveCats(S, published()));
  $('#drawerList').querySelectorAll('a').forEach((a) => {
    const on = a.dataset.cat ? a.dataset.cat === cur : page === 'home' && !cur;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
  });
  drawer.showModal();
  $('#menuBtn').setAttribute('aria-expanded', 'true');
}
function closeDrawer() { if (drawer.open) drawer.close(); }
drawer.addEventListener('close', () => $('#menuBtn').setAttribute('aria-expanded', 'false'));
$('#menuBtn').onclick = openDrawer;
drawer.addEventListener('click', (e) => {
  if (e.target === drawer || e.target.closest('[data-close]')) return closeDrawer(); // পাশের ফাঁকা জায়গা চাপলেও বন্ধ
  const a = e.target.closest('a');
  if (!a) return;
  closeDrawer();
  if (a.dataset.home && !$('#pageHome').hidden) { e.preventDefault(); scrollTo({ top: 0, behavior: smooth() }); }
});
addEventListener('resize', () => { if (innerWidth > 760) closeDrawer(); });
document.addEventListener('click', (e) => {
  // বিভাগের কার্ডে ফেসবুক বোতাম ছাড়া যেকোনো জায়গায় চাপলে সেই বিভাগে
  const tile = !e.target.closest('.ct-fb') && e.target.closest('#ctGrid .ct');
  const a = tile ? tile.querySelector('a.ct-go') : e.target.closest('#catBar a[data-cat], #drawerList a[data-cat]');
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const slug = a.dataset.cat || a.closest('.ct').dataset.cat;
  if (!jumpTo(slug)) return;
  e.preventDefault();
  markOn(slug); centerCat(true);
  spyHold = Date.now() + 900; // মসৃণ নামার সময় মাঝের অংশগুলো সারিতে জ্বলে না
});
// পাতা নামার সাথে সাথে উপরের সারিতে এখনকার বিভাগ জ্বলে থাকে
let spyHold = 0, spyRaf = 0;
function markOn(slug) {
  let changed = false;
  $('#catBar').querySelectorAll('.cat-pill').forEach((a) => {
    const on = a.dataset.cat === slug;
    if (a.classList.contains('on') !== on) changed = true;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  return changed;
}
function spy() {
  if ($('#pageHome').hidden || Date.now() < spyHold) return;
  const line = innerHeight * 0.35;
  let cur = '';
  $('#catBar').querySelectorAll('a[data-cat]').forEach((a) => {
    const t = homeTarget(a.dataset.cat);
    if (!t) return;
    const r = t.getBoundingClientRect();
    if (r.top <= line && r.bottom > line) cur = a.dataset.cat;
  });
  if (markOn(cur) && cur) centerCat(true);
}
addEventListener('scroll', () => { cancelAnimationFrame(spyRaf); spyRaf = requestAnimationFrame(spy); }, { passive: true });
// বেছে নেওয়া বোতাম মাঝখানে আসে, তাই দুই পাশের বিভাগও দেখা যায়
// নিজের মসৃণ স্ক্রল: সব ফোনে একই রকম, ধীরে থামে
let glide = 0;
// left সংখ্যা বা ফাংশন; ফাংশন হলে প্রতি ধাপে আবার মাপে (ফন্ট এসে বোতাম চওড়া হলেও ঠিক জায়গায় থামে)
function glideTo(bar, left, ms = 420) {
  cancelAnimationFrame(glide);
  const goal = () => Math.max(0, Math.min(typeof left === 'function' ? left() : left, bar.scrollWidth - bar.clientWidth));
  const from = bar.scrollLeft, t0 = performance.now();
  if (Math.abs(goal() - from) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) { bar.scrollLeft = goal(); return; }
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const step = (now) => {
    const t = Math.min(1, (now - t0) / ms);
    bar.scrollLeft = from + (goal() - from) * ease(t);
    if (t < 1) glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
}
function centerCat(smooth) {
  catArrows(); // তীর দেখা দিলে বার সরু হয়, তাই আগে মাপটা ঠিক করি
  const bar = $('#catBar'), on = $('#catBar .cat-pill.on');
  if (on) {
    const where = () => { const b = bar.getBoundingClientRect(), o = on.getBoundingClientRect(); return bar.scrollLeft + (o.left - b.left) - (b.width - o.width) / 2; };
    if (smooth) glideTo(bar, where); else bar.scrollLeft = where();
  }
  catArrows();
}
// পাশে আরও বিভাগ থাকলে উপরে ডানে তীর; শেষ মাথায় সেই দিকের তীর নিষ্ক্রিয়
function catArrows() {
  const bar = $('#catBar'), max = bar.scrollWidth - bar.clientWidth;
  const l = bar.scrollLeft > 4, r = bar.scrollLeft < max - 4;
  $('#catNav').hidden = max <= 4;
  $('#catPrev').disabled = !l;
  $('#catNext').disabled = !r;
  $('#catWrap').classList.toggle('more-l', l);
  $('#catWrap').classList.toggle('more-r', r);
}
let arrowRaf = 0;
$('#catBar').addEventListener('scroll', () => { cancelAnimationFrame(arrowRaf); arrowRaf = requestAnimationFrame(catArrows); }, { passive: true });
addEventListener('resize', () => catArrows());
fontsIn(() => ($('#catBar .cat-pill.on') ? centerCat(false) : catArrows())); // ফন্ট এলে বোতামের মাপ বদলায়
const catStep = (dir) => { const bar = $('#catBar'); glideTo(bar, bar.scrollLeft + dir * bar.clientWidth * 0.7, 480); };
$('#catPrev').onclick = () => catStep(-1);
$('#catNext').onclick = () => catStep(1);

/* বিভাগ পাতা */
// নতুনটা আগে; প্রথমে ১২টি, "আরও দেখুন" চাপলে আরও ৪টি করে
let secShown = { slug: null, n: View.PAGE };
const secList = (slug) => { const cb = View.catBySlug(S, slug); return cb ? View.catCards(cb, published()) : []; };
function renderSection(slug) {
  const cb = View.catBySlug(S, slug), cat = cb && cb.name;
  const list = secList(slug);
  if (secShown.slug !== slug) secShown = { slug, n: View.PAGE };
  $('#secCrumb').textContent = cat || 'বিভাগ';
  $('#secTitle').textContent = cat || 'বিভাগ পাওয়া যায়নি';
  $('#secCount').textContent = S.mode === 'loading' ? '' : bn(list.length) + 'টি সংবাদ';
  fillGrid($('#secGrid'), list.slice(0, secShown.n), 'এই বিভাগে এখনো কোনো সংবাদ প্রকাশ হয়নি');
  $('#secMore').innerHTML = loading() ? '' : View.moreBtn(list.length, secShown.n);
}
// আগের কার্ডগুলো যেমন আছে থাকে, শুধু নতুন ৪টি যোগ হয়
$('#secMore').addEventListener('click', (e) => {
  if (!e.target.closest('[data-more]')) return;
  const [page, slug] = sitePage();
  if (page !== 'section') return;
  if (secShown.slug !== slug) secShown = { slug, n: View.PAGE };
  const list = secList(slug), from = secShown.n;
  secShown.n = Math.min(list.length, from + View.STEP);
  const add = list.slice(from, secShown.n), grid = $('#secGrid');
  grid.insertAdjacentHTML('beforeend', add.map(cardHTML).join(''));
  add.forEach((c) => { const el = grid.querySelector(`.pc[data-id="${CSS.escape(c.id)}"]`); if (el) drawCard(el.querySelector('canvas'), c); });
  $('#secMore').innerHTML = View.moreBtn(list.length, secShown.n);
  const next = $('#secMore [data-more]');
  if (next) next.focus({ preventScroll: true });
});

/* সর্বশেষ কলাম ব্রেকিং অংশের সমান লম্বা: যতগুলো পুরো আঁটে ততগুলো দেখাই */
const wide = matchMedia('(min-width: 761px)');
function fitLatest() {
  const list = $('#latestList');
  const items = [...list.children];
  items.forEach((li) => (li.hidden = false));
  if (!wide.matches || $('#pageHome').hidden) return;
  for (let i = items.length - 1; i >= 3 && list.scrollHeight > list.clientHeight + 1; i--) items[i].hidden = true;
}
let fitQueued = 0;
const fitSoon = () => { cancelAnimationFrame(fitQueued); fitQueued = requestAnimationFrame(fitLatest); };
addEventListener('resize', fitSoon);
addEventListener('load', fitSoon);
fontsIn(fitSoon);
document.addEventListener('load', (e) => { if (e.target.tagName === 'IMG' && e.target.closest('.hero-main')) fitSoon(); }, true);

/* পাঠক গোনা: প্রতিটা পাতা খোলা এক ভিজিট; পাতা সামনে খোলা থাকার সময়টুকুই পড়ার সময় */
const reader = { key: null, id: null, ms: 0, since: 0, sent: 0 };
function readerFlush(leaving) {
  if (!reader.key) return;
  if (reader.since) { reader.ms += performance.now() - reader.since; reader.since = document.visibilityState === 'visible' && !leaving ? performance.now() : 0; }
  const sec = Math.round(reader.ms / 1000);
  if (reader.id && sec > reader.sent) { reader.sent = sec; Live.trackTime(reader.id, sec, leaving); }
}
function countView(page, arg) {
  if (loading()) return;
  const key = location.pathname + location.search;
  if (key === reader.key) return; // একই পাতা আবার আঁকা হলে নতুন ভিজিট নয়
  readerFlush(false);
  Object.assign(reader, { key, id: null, ms: 0, sent: 0, since: document.visibilityState === 'visible' ? performance.now() : 0 });
  Live.track(key, page === 'news' && arg ? arg : null).then((id) => { if (reader.key === key) { reader.id = id; readerFlush(false); } });
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') readerFlush(true);
  else if (reader.key && !reader.since) reader.since = performance.now();
});
addEventListener('pagehide', () => readerFlush(true));
setInterval(() => { if (document.visibilityState === 'visible') readerFlush(false); }, 30000);

/* খোঁজ */
function renderSearch(raw) {
  const q = View.meta(S, 'search', raw).q;
  if (document.activeElement !== $('#searchQ')) $('#searchQ').value = q;
  $('#secCrumb').textContent = 'খোঁজ';
  $('#secTitle').textContent = q ? `“${q}” খোঁজার ফল` : 'সংবাদ খুঁজুন';
  const list = View.search(published(), q);
  $('#secCount').textContent = q && !loading() ? bn(list.length) + 'টি সংবাদ' : '';
  $('#secMore').innerHTML = '';
  if (!q) { $('#secGrid').innerHTML = '<div class="empty">উপরের বক্সে কিছু লিখে খুঁজুন</div>'; return; }
  fillGrid($('#secGrid'), list, 'এই শব্দে কোনো সংবাদ পাওয়া যায়নি');
}
// ফোনে প্রথম চাপে বক্স খোলে, তারপর খোঁজে
const phone = matchMedia('(max-width: 760px)');
$('#searchForm button').addEventListener('click', (e) => {
  if (!phone.matches || $('#searchForm').classList.contains('open')) return;
  e.preventDefault();
  $('#searchForm').classList.add('open');
  $('#searchQ').focus();
});
$('#searchForm').addEventListener('focusout', (e) => {
  if (!$('#searchForm').contains(e.relatedTarget) && !$('#searchQ').value.trim()) $('#searchForm').classList.remove('open');
});
$('#searchForm').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('#searchQ').value = ''; $('#searchForm').classList.remove('open'); $('#searchForm button').focus(); }
});
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#searchQ').value.replace(/\s+/g, ' ').trim().slice(0, 100);
  if (!q) { $('#searchQ').focus(); return; }
  history.pushState(null, '', '/search?q=' + encodeURIComponent(q));
  go();
  $('#searchQ').blur();
  $('#searchForm').classList.remove('open');
});

/* সংবাদ পাতা */
function renderNews(id) {
  const box = $('#story');
  if (loading()) { box.innerHTML = SK.story(); return; }
  const d = id && View.story(S, id);
  if (!d) { box.innerHTML = View.notFound(published()); return; }
  // সার্ভারের পাঠানো তালিকায় সংবাদের বিস্তারিত থাকে না, তখন পুরো ডেটা আনি
  if (d.card && d.card.body === undefined && !Live.ensureBody(d.card.id)) { box.innerHTML = SK.story(); return; }
  box.innerHTML = View.storyHTML(d, Live.canDownload(), false, S.settings);
  bindStory(box, d);
}
function bindStory(box, d) {
  if (d.card) drawCard($('.side-card canvas', box), d.card);
  $('[data-copy-title]', box).onclick = (e) => copyText(d.title, e.currentTarget);
}

function sitePage() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  let m;
  if (p === '/') return ['home'];
  if ((m = /^\/news\/([^/]+)$/.exec(p))) return ['news', decodeURIComponent(m[1])];
  if ((m = /^\/section\/([a-z0-9-]+)$/.exec(p))) return View.catBySlug(S, m[1]) ? ['section', m[1]] : ['news', null];
  if (p === '/search') return ['search', new URLSearchParams(location.search).get('q') || ''];
  if (p === '/about' || p === '/policy') return ['info', p.slice(1)];
  return ['news', null]; // অচেনা ঠিকানা: পাওয়া যায়নি
}
// সার্ভার যে পাতা বানিয়ে পাঠিয়েছে সেটা আবার আঁকি না, শুধু ক্যানভাস আঁকা আর বোতাম জোড়া
let hydrating = !!window.__NC_DATA__;
function siteRender() {
  const [page, arg] = sitePage();
  if (!loading()) setMeta(View.meta(S, page, arg));
  if (hydrating) {
    hydrating = false;
    tickerSpeed();
    document.querySelectorAll('#site .pc').forEach((el) => {
      const card = S.cards.find((c) => c.id === el.dataset.id);
      if (card) drawCard(el.querySelector('canvas'), card);
    });
    if (page === 'home') {
      drawHero(View.heroCard(published()));
      homeKeys();
      $('#catBar').dataset.k = catKey(View.liveCats(S, published())); // সার্ভারের আঁকা অংশ, আবার আঁকার দরকার নেই
      $('#catSecs').dataset.k = secsKey(View.homeSections(S, published()).secs);
      catArrows();
      legacyCat();
      $('#adTop').dataset.k = View.ad('top', S.settings);
      $('#ctGrid').dataset.k = View.catTiles(S);
      $('#adMid').dataset.k = View.ad('mid', S.settings);
    }
    const d = page === 'news' && arg && View.story(S, arg);
    if (d && !$('#story').hidden) bindStory($('#story'), d);
    startAds();
    fitLatest();
    countView(page, arg);
    return;
  }
  siteChrome(page, arg);
  $('#pageHome').hidden = page !== 'home';
  const stripWas = $('#catStrip').hidden;
  $('#catStrip').hidden = page !== 'home';
  $('#pageSection').hidden = page !== 'section' && page !== 'search';
  $('#pageNews').hidden = page !== 'news' && page !== 'info';
  if (page === 'home') { renderHome(); legacyCat(); if (stripWas) requestAnimationFrame(() => { catArrows(); spy(); }); } // লুকানো অবস্থায় মাপ শূন্য ছিল
  if (page === 'section') renderSection(arg);
  if (page === 'search') renderSearch(arg);
  if (page === 'news') renderNews(arg);
  if (page === 'info') $('#story').innerHTML = View.infoHTML(S, arg);
  startAds();
  fitLatest();
  countView(page, arg);
}

/* ================= অ্যাডমিন ================= */
const view = $('#view');
const TITLES = {
  'admin': 'ড্যাশবোর্ড', 'admin-new': 'নতুন ফটোকার্ড', 'admin-edit': 'ফটোকার্ড সম্পাদনা', 'admin-cards': 'সব ফটোকার্ড',
  'admin-ticker': 'ব্রেকিং টিকার', 'admin-cats': 'বিভাগ', 'admin-lead': 'প্রধান সংবাদ', 'admin-video': 'ভিডিও', 'admin-site': 'সাইট সেটিং', 'admin-stats': 'অ্যানালিটিক্স',
  'admin-account': 'আমার অ্যাকাউন্ট', 'admin-members': 'মেম্বার', 'admin-team': 'মেম্বারদের পোস্ট',
};
// কোন পাতায় কোন অনুমতি লাগে। সুপার অ্যাডমিনের সব আছে
const PERMS = [
  ['cards', 'ফটোকার্ড আপলোড', 'নিজের ফটোকার্ড বানানো, বদলানো, মোছা'],
  ['cards_all', 'সবার ফটোকার্ড', 'অন্য মেম্বারের ফটোকার্ডও বদলানো ও মোছা'],
  ['analytics', 'অ্যানালিটিক্স', 'সাইটের ভিজিটর আর পড়ার হিসাব'],
  ['categories', 'বিভাগ', 'বিভাগ যোগ করা, নাম বদলানো, সাজানো'],
  ['ticker', 'ব্রেকিং টিকার', 'টিকারের শিরোনাম বদলানো'],
  ['lead', 'প্রধান সংবাদ', 'প্রধান সংবাদ বদলানো'],
  ['video', 'ভিডিও', 'ভিডিও যোগ করা ও সরানো'],
  ['site', 'সাইট সেটিং', 'নাম, লোগো, বিজ্ঞাপন, লিংক'],
];
const PERM_NAME = Object.fromEntries(PERMS.map(([k, l]) => [k, l]));
const VIEW_NEED = { 'admin-new': 'cards', 'admin-edit': 'cards', 'admin-cards': 'cards', 'admin-cats': 'categories', 'admin-ticker': 'ticker',
  'admin-lead': 'lead', 'admin-video': 'video', 'admin-site': 'site', 'admin-stats': 'analytics', 'admin-members': 'super', 'admin-team': 'super' };
const sbMode = () => S.mode === 'supabase';
const isSuper = () => !sbMode() || !!(S.me && S.me.role === 'super' && S.canWrite);
// sbMode ছাড়া (ডেমো) আগের মতো: লেখার অনুমতি থাকলে সব
const can = (p) => (!sbMode() ? S.canWrite : !!(S.canWrite && S.me && (S.me.role === 'super' || S.me.perms.includes(p) || (p === 'cards' && S.me.perms.includes('cards_all')))));
const canCard = (c) => (!sbMode() ? S.canWrite : can('cards_all') || (can('cards') && (!c || c.created_by === S.me?.id)));
const allowed = (v) => { const n = VIEW_NEED[v]; return !sbMode() || !n || (n === 'super' ? isSuper() : can(n)); };
// সব ফটোকার্ড না দেখতে পারলে তালিকায় শুধু নিজেরগুলো
const myCards = () => (can('cards_all') ? S.cards : S.cards.filter((c) => c.created_by === S.me?.id));
let editingId = null;
let editorOpen = false;

function fileToDataURL(file, max = 1400) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}
// লোগো: মাঝখান থেকে বর্গাকার কেটে ৫১২ পিক্সেলের PNG (স্বচ্ছ অংশ থাকলে থাকে)
function logoToDataURL(file, size = 512) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height), out = Math.min(size, side);
      const c = document.createElement('canvas'); c.width = c.height = out;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, out, out);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/png'));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}
function bindDrop(root, onImage) {
  const drop = $('.drop', root), input = $('input[type=file]', root);
  const take = async (f) => {
    if (!f || !f.type.startsWith('image/')) return;
    const t = $('.drop-t', root);
    t.textContent = 'আপলোড হচ্ছে…';
    try {
      const data = await fileToDataURL(f);
      const url = await Live.uploadImage(data);
      onImage(url, data);
      t.textContent = 'ছবি বদলান';
    } catch (e) { t.textContent = e && e.user ? e.message : 'আপলোড হয়নি, আবার চেষ্টা করুন'; }
  };
  drop.onclick = () => input.click();
  drop.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } };
  input.onchange = () => take(input.files[0]);
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]); };
}
const dropHTML = (img, title = 'ছবি আপলোড করুন') => {
  const u = safeImg(img);
  return `
  <div class="drop" tabindex="0" role="button">
    <span class="drop-thumb" style="${u ? `background-image:url('${esc(u)}')` : ''}">${u ? '' : icon('upload', 20)}</span>
    <span><span class="drop-t">${title}</span><br><span class="drop-s">টেনে এনে ছাড়ুন বা ক্লিক করুন · JPG, PNG, WebP (নিজে থেকে WebP হয়ে যায়)</span></span>
    <input type="file" accept="image/*">
  </div>`;
};
function setThumb(root, src) {
  const t = $('.drop-thumb', root);
  if (!src) { t.style.backgroundImage = ''; t.innerHTML = icon('upload', 20); return; }
  t.style.backgroundImage = `url('${src}')`; t.innerHTML = '';
}

function notices() {
  if (S.mode === 'error') return `<div class="notice">${icon('x', 16)}${esc(S.error || 'ডেটা আনা যায়নি')}</div>`;
  if (S.mode === 'supabase' && S.user && !S.canWrite) return `<div class="notice">${icon('eye', 16)}${esc(S.user.email)} অ্যাকাউন্টটি বন্ধ বা মেম্বার তালিকায় নেই। সুপার অ্যাডমিনের সাথে যোগাযোগ করুন<button class="btn btn-sm" data-logout>লগআউট</button></div>`;
  if (S.mode === 'local') return `<div class="notice">${icon('eye', 16)}ডেমো মোড: পরিবর্তন শুধু এই ব্রাউজারে সেভ থাকে, অন্যরা দেখবে না</div>`;
  if (S.empty && S.canWrite) return `<div class="notice">${icon('file-text', 16)}ডেটাবেস খালি<button class="btn btn-sm btn-primary" id="loadDemo">ডেমো কনটেন্ট লোড করুন</button></div>`;
  if (!S.canWrite) return `<div class="notice">${icon('eye', 16)}আপনার শুধু দেখার অনুমতি আছে। পাবলিশ করতে মালিকের কাছ থেকে Editor অনুমতি নিন</div>`;
  return '';
}
function bindNotices() {
  view.querySelectorAll('[data-logout]').forEach((x) => (x.onclick = () => Live.signOut()));
  const b = $('#loadDemo');
  if (b) b.onclick = async () => { b.disabled = true; if (await Live.resetDemo()) toast('ডেমো কনটেন্ট লোড হয়েছে', true); };
}

function vDashboard() {
  const pub = S.cards.filter((c) => c.status === 'published');
  const drafts = S.cards.length - pub.length;
  const reads = pub.reduce((a, c) => a + (c.views || 0), 0);
  const today = pub.filter((c) => c.date === todayISO()).length;
  const recent = [...S.cards].sort((a, b) => ((b.date || '') + b.id).localeCompare((a.date || '') + a.id)).slice(0, 5);
  view.innerHTML = notices() + `
    <div class="stats">
      <div class="panel stat"><div class="stat-l">প্রকাশিত ফটোকার্ড</div><div class="stat-v num">${bn(pub.length)}</div><div class="stat-c">আজ ${bn(today)}টি নতুন</div></div>
      <div class="panel stat"><div class="stat-l">খসড়া</div><div class="stat-v num">${bn(drafts)}</div><div class="stat-c">প্রকাশের অপেক্ষায়</div></div>
      <div class="panel stat"><div class="stat-l">মোট পড়া</div><div class="stat-v num">${bnCount(reads).replace(/ (.+)$/, ' <small>$1</small>')}</div><div class="stat-c">প্রকাশিত সংবাদগুলো যতবার খোলা হয়েছে</div></div>
      <div class="panel stat"><div class="stat-l">টিকারে শিরোনাম</div><div class="stat-v num">${bn(S.ticker.length)}</div><div class="stat-c">এখন সাইটে চলছে</div></div>
    </div>
    ${boardHTML()}
    <div class="dash">
      <section class="panel">
        <div class="panel-h"><h2>সাম্প্রতিক ফটোকার্ড</h2><a class="btn btn-sm" href="#admin-cards">সব দেখুন</a></div>
        ${cardTable(recent)}
      </section>
      <section class="panel">
        <div class="panel-h"><h2>সাইটে এখন যা আছে</h2></div>
        <div class="latest">${pub.slice(0, 4).map((c) => `<a href="#admin-edit" data-edit="${esc(c.id)}" aria-label="${esc(c.headline)}"><canvas data-card="${esc(c.id)}"></canvas></a>`).join('') || '<span class="muted-sm">কিছু প্রকাশ হয়নি</span>'}</div>
      </section>
    </div>`;
  drawThumbs(); bindTable(); bindNotices(); bindBoard();
}

function cardTable(list) {
  if (!list.length) return `<div class="panel-b muted-sm">এখনো কোনো ফটোকার্ড নেই</div>`;
  return `<div class="tbl-scroll"><table class="tbl tbl-cards"><thead><tr><th></th><th>শিরোনাম</th><th class="hide-sm">বিভাগ</th><th class="hide-sm">তারিখ</th><th class="hide-sm">পড়া</th><th>অবস্থা</th><th></th></tr></thead><tbody>
    ${list.map((c) => `<tr data-id="${esc(c.id)}">
      <td class="c-th"><canvas class="thumb" data-card="${esc(c.id)}"></canvas></td>
      <td class="c-h"><div class="h">${esc(c.headline)}</div></td>
      <td class="hide-sm"><span class="cat"><i style="background:${(FRAMES[c.frame] || FRAMES.crimson).color}"></i>${esc(c.category)}</span></td>
      <td class="hide-sm muted-sm num c-date">${bnDate(c.date)}</td>
      <td class="hide-sm muted-sm num c-date">${bnCount(c.views || 0)}</td>
      <td class="c-st"><span class="status ${c.status === 'published' ? 'pub' : 'draft'}">${c.status === 'published' ? 'প্রকাশিত' : 'খসড়া'}</span>${c.trending ? '<span class="hot-tag">আলোচিত</span>' : ''}</td>
      <td class="c-act"><div class="row-act">${canCard(c) ? `
        <button class="btn btn-ghost btn-sm" data-toggle>${c.status === 'published' ? 'সরিয়ে নিন' : 'পাবলিশ'}</button>
        <a class="btn btn-ghost btn-sm icon-btn" href="#admin-edit" data-edit="${esc(c.id)}" aria-label="সম্পাদনা">${icon('pencil', 16)}</a>
        <button class="btn btn-ghost btn-sm icon-btn" data-del aria-label="মুছুন">${icon('trash-2', 16)}</button>` : ''}
      </div></td></tr>`).join('')}
  </tbody></table></div>`;
}
function drawThumbs() {
  view.querySelectorAll('canvas[data-card]').forEach((cv) => {
    const c = S.cards.find((x) => x.id === cv.dataset.card);
    if (c) renderCard(cv, c, S.settings);
  });
}
function bindTable() {
  view.querySelectorAll('[data-edit]').forEach((a) => a.addEventListener('click', () => { editingId = a.dataset.edit; }));
  view.querySelectorAll('tr[data-id]').forEach((tr) => {
    const card = S.cards.find((c) => c.id === tr.dataset.id);
    const tg = $('[data-toggle]', tr), del = $('[data-del]', tr);
    if (tg) tg.onclick = async () => {
      const next = { ...card, status: card.status === 'published' ? 'draft' : 'published' };
      if (await Live.saveCard(next)) toast(next.status === 'published' ? 'সাইটে প্রকাশিত হয়েছে' : 'সাইট থেকে সরানো হয়েছে', next.status === 'published');
    };
    if (del) del.onclick = () => confirmClick(del, 'নিশ্চিত?', async () => { if (await Live.deleteCard(card.id)) toast('মুছে ফেলা হয়েছে'); });
  });
}

function vCards() {
  const list = [...myCards()].sort((a, b) => ((b.date || '') + b.id).localeCompare((a.date || '') + a.id));
  view.innerHTML = notices() + `<section class="panel">
    <div class="panel-h"><h2>${bn(list.length)}টি ফটোকার্ড</h2>${S.canWrite ? `<a class="btn btn-sm btn-primary" href="#admin-new">${icon('plus', 16)}নতুন</a>` : ''}</div>
    ${cardTable(list)}</section>`;
  drawThumbs(); bindTable(); bindNotices();
}

function vEditor(id) {
  const existing = id && S.cards.find((c) => c.id === id);
  const card = existing ? { ...existing } : {
    id: Live.uid(), status: 'draft', category: pickCats()[0] || 'শীর্ষ জাতীয় খবর', frame: 'crimson', breaking: false, trending: false,
    headline: '', tagline: '', body: '', image: '', date: todayISO(), shares: 0,
  };
  editorOpen = true;
  const w = canCard(existing);
  const imgVal = safeImg(card.image);
  view.innerHTML = notices() + `
  <div class="editor">
    <form class="form" id="form" autocomplete="off">
      <div class="field">
        <span class="lbl">ব্যাকগ্রাউন্ড ছবি <span class="hint">কার্ডের উপরের অংশে বসবে</span></span>
        ${dropHTML(card.image, card.image ? 'ছবি বদলান' : 'ছবি আপলোড করুন')}
      </div>
      <div class="field">
        <label for="headline">শিরোনাম <span class="hint num" id="hCount"></span></label>
        <textarea class="textarea big" id="headline" name="headline" placeholder="যেমন: রাজধানীতে চালু হচ্ছে বৈদ্যুতিক বাস" required>${esc(card.headline)}</textarea>
      </div>
      <div class="field">
        <label for="tagline">ট্যাগলাইন <span class="hint">সূত্র, বক্তার নাম বা ছোট লাইন</span></label>
        <input class="input" id="tagline" name="tagline" value="${esc(card.tagline)}" placeholder="যেমন: সূত্র: সড়ক পরিবহন কর্তৃপক্ষ">
      </div>
      <div class="field">
        <label for="body">বিস্তারিত সংবাদ <span class="hint">সংবাদের পাতায় দেখাবে, প্রতিটি অনুচ্ছেদ আলাদা লাইনে</span></label>
        <textarea class="textarea" id="body" name="body" rows="6" placeholder="পুরো সংবাদ এখানে লিখুন">${esc(card.body || '')}</textarea>
      </div>
      <div class="row2">
        <div class="field">
          <label for="category">বিভাগ</label>
          <select class="select" id="category" name="category">${catOptions(card.category)}</select>
        </div>
        <div class="field">
          <label for="date">তারিখ</label>
          <input class="input" type="date" id="date" name="date" value="${esc(card.date)}">
        </div>
      </div>
      <div class="field">
        <span class="lbl">পাশের ফ্রেমের রং</span>
        <div class="swatches">${Object.entries(FRAMES).map(([k, f]) => `
          <label class="sw"><input type="radio" name="frame" value="${k}" ${k === card.frame ? 'checked' : ''}><span><i style="background:${f.color}"></i>${f.name}</span></label>`).join('')}
        </div>
      </div>
      <label class="switch">
        <span><span class="switch-t">ব্রেকিং নিউজ</span><br><span class="switch-s">কার্ডে “ব্রেকিং নিউজ” লেবেল বসবে</span></span>
        <span class="tog"><input type="checkbox" name="breaking" ${card.breaking ? 'checked' : ''}><span></span></span>
      </label>
      <label class="switch">
        <span><span class="switch-t">আলোচিত সংবাদ</span><br><span class="switch-s">প্রচ্ছদের “আলোচিত সংবাদ” তালিকায় আগে বসবে। বন্ধ থাকলেও বেশি পড়া হলে তালিকায় আসতে পারে</span></span>
        <span class="tog"><input type="checkbox" name="trending" ${card.trending ? 'checked' : ''}><span></span></span>
      </label>
      <label class="sub-opt" id="tickerOpt" ${card.breaking && can('ticker') ? '' : 'hidden'}><input type="checkbox" name="toTicker" ${existing ? '' : 'checked'}>পাবলিশ করলে শিরোনামটি টিকারেও যোগ হবে</label>
      <div class="actions">
        ${w ? `<button type="button" class="btn" id="saveDraft">খসড়া সেভ</button>` : ''}
        ${Live.canDownload() ? `<button type="button" class="btn btn-ghost" id="dl">${icon('download', 16)}PNG</button>` : ''}
        ${w ? `<button type="submit" class="btn btn-accent">${icon('zap', 16)}${existing && existing.status === 'published' ? 'আপডেট করুন' : 'পাবলিশ করুন'}</button>` : ''}
      </div>
    </form>
    <aside class="preview">
      <div class="preview-frame"><canvas id="pv"></canvas></div>
      <div class="preview-meta"><span>লাইভ প্রিভিউ</span><span class="num">১০৮০ × ১০৮০</span></div>
    </aside>
  </div>`;

  const form = $('#form'), pv = $('#pv');
  let preview = imgVal; // প্রিভিউতে দ্রুত দেখানোর জন্য
  let raf;
  const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => renderCard(pv, { ...card, image: preview || card.image }, S.settings)); };
  const count = () => ($('#hCount').textContent = bn(card.headline.length) + ' অক্ষর');
  form.oninput = () => {
    const f = form.elements;
    card.headline = f.headline.value.trim();
    card.tagline = f.tagline.value.trim();
    card.body = f.body.value.trim();
    if (f.category.value === NEW_CAT) { addCatInline(f.category, card); return; }
    card.category = f.category.value;
    card.date = f.date.value || todayISO();
    card.frame = f.frame.value;
    card.breaking = f.breaking.checked;
    card.trending = f.trending.checked;
    $('#tickerOpt').hidden = !(card.breaking && can('ticker'));
    count(); redraw();
  };
  form.onchange = form.oninput;
  bindDrop(form, (url, data) => { card.image = url; preview = data; setThumb(form, data); redraw(); });

  const commit = async (status) => {
    if (!card.headline) { form.elements.headline.focus(); toast('শিরোনাম লিখুন'); return false; }
    card.status = status;
    const ok = await Live.saveCard({ ...card });
    if (ok && status === 'published' && card.breaking && can('ticker') && form.elements.toTicker.checked && !S.ticker.includes(card.headline)) {
      await Live.saveSite({ ticker: [card.headline, ...S.ticker] });
    }
    return ok;
  };
  const sd = $('#saveDraft');
  if (sd) sd.onclick = async () => { if (await commit('draft')) { toast('খসড়া সেভ হয়েছে'); editorOpen = false; location.hash = '#admin-cards'; } };
  const dl = $('#dl');
  if (dl) dl.onclick = () => Live.download(pv, 'photocard-' + card.id);
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!w) return;
    if (await commit('published')) { toast('সাইটে প্রকাশিত হয়েছে', true); editorOpen = false; location.hash = '#admin-cards'; }
  };
  count(); redraw(); bindNotices();
}

function vTicker() {
  const w = S.canWrite;
  view.innerHTML = notices() + `<div class="narrow"><section class="panel">
    <div class="panel-h"><h2>সাইটের উপরে চলমান শিরোনাম</h2><span class="muted-sm">উপরেরটি আগে দেখাবে · সবচেয়ে নতুন ৩০টি রাখা হয়, পুরোনোগুলো নিজে থেকে মুছে যায়</span></div>
    <ol class="tk-list" id="tk">${S.ticker.map((t, i) => `
      <li><span class="tk-n num">${bn(i + 1)}</span><input class="input" value="${esc(t)}" data-i="${i}" ${w ? '' : 'readonly'}>
      ${w ? `<button class="btn btn-ghost btn-sm icon-btn" data-del="${i}" aria-label="মুছুন">${icon('trash-2', 16)}</button>` : '<span></span>'}</li>`).join('')}</ol>
    ${w ? `<form class="tk-add" id="tkAdd"><input class="input" name="t" placeholder="নতুন শিরোনাম লিখুন"><button class="btn btn-primary">${icon('plus', 16)}যোগ করুন</button></form>` : ''}
  </section></div>`;
  bindNotices();
  if (!w) return;
  $('#tk').onchange = async (e) => {
    if (e.target.dataset.i == null) return;
    const t = [...S.ticker]; t[+e.target.dataset.i] = e.target.value.trim();
    if (await Live.saveSite({ ticker: t.filter(Boolean) })) toast('টিকার আপডেট হয়েছে');
  };
  $('#tk').onclick = async (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const t = [...S.ticker]; t.splice(+b.dataset.del, 1);
    await Live.saveSite({ ticker: t }); vTicker();
  };
  $('#tkAdd').onsubmit = async (e) => {
    e.preventDefault();
    const v = e.target.t.value.trim();
    if (!v) return;
    if (await Live.saveSite({ ticker: [v, ...S.ticker] })) { vTicker(); toast('টিকারে যোগ হয়েছে', true); }
  };
}

/* বিভাগ: সাইটের প্রচ্ছদে বোতাম হয়ে দেখায় (যেগুলোতে প্রকাশিত কার্ড আছে) */
const NEW_CAT = '__new__';
const catNames = () => S.categories.map((c) => c.name);
// নিজে থেকে ভরা বিভাগে (শীর্ষ ফটোকার্ড, সর্বশেষ আপডেট) কার্ড হাতে রাখা যায় না
const pickCats = () => S.categories.filter((c) => !View.isAuto(c)).map((c) => c.name);
function catOptions(current) {
  const cb = current && View.catOf(S, current);
  if (cb && !View.isAuto(cb)) current = cb.name;
  const names = [...new Set([...pickCats(), ...(current ? [current] : [])])];
  return names.map((n) => `<option value="${esc(n)}" ${n === current ? 'selected' : ''}>${esc(n)}${pickCats().includes(n) ? '' : ' (তালিকায় নেই)'}</option>`).join('')
    + (can('categories') ? `<option value="${NEW_CAT}">+ নতুন বিভাগ যোগ করুন…</option>` : '');
}
// লিংকের জন্য ইংরেজি অংশ: বাংলা নাম থেকে বানানো যায় না, তাই ক্রমিক নম্বর (অ্যাডমিন বদলাতে পারেন)
function freeSlug(list) {
  const used = new Set(list.map((c) => c.slug));
  let i = list.length + 1;
  while (used.has('category-' + i)) i++;
  return 'category-' + i;
}
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
async function addCategory(name) {
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!name) return null;
  if (catNames().includes(name)) return name;
  const list = S.categories.map((c) => ({ ...c, old: c.name }));
  list.push({ name, slug: freeSlug(list), icon: 'layers' });
  return (await Live.saveSite({ categories: list })) ? name : null;
}
// কার্ড এডিটরের ড্রপডাউন থেকেই নতুন বিভাগ
async function addCatInline(sel, card) {
  sel.value = card.category; // input আর change দুটো ঘটনাই আসে, দ্বিতীয়বার যেন আবার না জিজ্ঞেস করে
  const name = prompt('নতুন বিভাগের নাম');
  const added = name && (await addCategory(name));
  if (added) { card.category = added; toast('নতুন বিভাগ যোগ হয়েছে', true); }
  sel.innerHTML = catOptions(card.category);
  sel.value = card.category;
  sel.form.oninput();
}
let iconOpen = -1, cardOpen = -1;
// প্রচ্ছদের বিভাগ কার্ডের তথ্য: ছবি, ছোট বর্ণনা, ফেসবুক পেজের নাম আর লিংক
const catCardForm = (c) => `<form class="cat-card" id="ccf" novalidate>
  <div class="field"><span class="lbl">কার্ডের ছবি <span class="hint">ডান পাশে বসবে</span></span>${dropHTML(c.image, c.image ? 'ছবি বদলান' : 'ছবি আপলোড করুন')}
    ${c.image ? '<button type="button" class="btn btn-ghost btn-sm" data-noimg>ছবি সরান</button>' : ''}</div>
  <div class="field"><label for="ccb">ছোট বর্ণনা <span class="hint">নামের নিচে এক লাইন</span></label><input class="input" id="ccb" name="blurb" maxlength="120" value="${esc(c.blurb || '')}" placeholder="যেমন: দেশের গুরুত্বপূর্ণ প্রধান সংবাদ"></div>
  <div class="row2">
    <div class="field"><label for="ccn">ফেসবুক পেজের নাম</label><input class="input" id="ccn" name="fb_name" maxlength="60" value="${esc(c.fb_name || '')}" placeholder="যেমন: Ekbindu জাতীয়"></div>
    <div class="field"><label for="ccu">ফেসবুক লিংক</label><input class="input" id="ccu" name="fb_url" inputmode="url" spellcheck="false" value="${esc(c.fb_url || '')}" placeholder="https://www.facebook.com/…"></div>
  </div>
  <p class="login-err" id="ccErr" role="alert" hidden></p>
  <div class="actions"><button type="button" class="btn btn-ghost btn-sm" data-cardx>বাতিল</button><button class="btn btn-primary btn-sm">${icon('check', 16)}সেভ করুন</button></div>
</form>`;
function vCats() {
  const w = S.canWrite;
  const cats = S.categories;
  const own = (n) => { const cb = S.categories.find((c) => c.name === n); return (x) => (cb ? View.inCat(cb, x.category) : x.category === n); };
  const count = (n) => S.cards.filter(own(n)).length;
  const pubCount = (n) => S.cards.filter((c) => own(n)(c) && c.status === 'published').length;
  // তালিকার বাইরে থাকা পুরোনো বিভাগের কার্ড
  const orphans = [...new Set(S.cards.map((c) => c.category).filter((n) => n && !View.catOf(S, n)))].map((n) => [n, count(n)]);
  view.innerHTML = notices() + `<div class="narrow">
    ${orphans.length ? `<section class="panel cat-orph"><div class="panel-h"><h2>তালিকার বাইরের বিভাগ</h2><span class="muted-sm">এগুলোর কার্ড প্রচ্ছদে শুধু শীর্ষ ফটোকার্ড আর সর্বশেষ আপডেটে আসতে পারে</span></div>
      <ul class="panel-b">${orphans.map(([n, k]) => `<li><span>${esc(n)} <span class="muted-sm num">${bn(k)}টি কার্ড</span></span>
        ${w ? `<span class="cat-orph-act"><select class="select" data-move="${esc(n)}" aria-label="${esc(n)} এর কার্ড সরান"><option value="">অন্য বিভাগে সরান…</option>${cats.filter((c) => !View.isAuto(c)).map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('')}</select>
        <button class="btn btn-sm" data-adopt="${esc(n)}">${icon('plus', 16)}বিভাগ হিসেবে যোগ</button></span>` : ''}</li>`).join('')}</ul></section>` : ''}
    <section class="panel">
    <div class="panel-h"><h2>বিভাগের তালিকা</h2><span class="muted-sm">উপরেরটি আগে দেখাবে · কার্ড না থাকলে সাইটে লুকানো থাকে</span></div>
    <ol class="cat-list" id="cl">${cats.map((c, i) => `
      <li data-i="${i}">
        <button type="button" class="cat-ico" data-icon="${i}" aria-label="আইকন বদলান" title="আইকন বদলান" ${w ? '' : 'disabled'}>${icon(c.icon || 'layers', 18)}</button>
        <span class="cat-f">
          <input class="input" name="name" value="${esc(c.name)}" aria-label="বিভাগের নাম" ${w ? '' : 'readonly'}>
          <span class="cat-sub"><span class="muted-sm">/section/</span><input class="input cat-slug" name="slug" value="${esc(c.slug)}" aria-label="লিংক (ইংরেজি)" ${w && !View.isAuto(c) ? '' : 'readonly'} spellcheck="false">${View.isAuto(c)
          ? `<span class="cat-auto">${icon('zap', 12)}${esc(View.AUTO_NOTE[c.slug])}</span>`
          : `<span class="muted-sm num">${bn(pubCount(c.name))}টি প্রকাশিত${count(c.name) > pubCount(c.name) ? `, ${bn(count(c.name) - pubCount(c.name))}টি খসড়া` : ''}</span>`}</span>
        </span>
        ${w ? `<span class="cat-act">
          <button class="btn btn-ghost btn-sm icon-btn" data-up="${i}" aria-label="উপরে" ${i ? '' : 'disabled'}>${icon('arrow-up', 16)}</button>
          <button class="btn btn-ghost btn-sm icon-btn" data-down="${i}" aria-label="নিচে" ${i < cats.length - 1 ? '' : 'disabled'}>${icon('arrow-down', 16)}</button>
          ${View.isAuto(c) ? '' : `<button class="btn btn-ghost btn-sm icon-btn${cardOpen === i ? ' on' : ''}" data-card="${i}" aria-label="প্রচ্ছদের কার্ড: ছবি আর ফেসবুক" title="প্রচ্ছদের কার্ড: ছবি আর ফেসবুক" aria-expanded="${cardOpen === i}">${icon('image', 16)}</button>`}
          <button class="btn btn-ghost btn-sm icon-btn" data-del="${i}" aria-label="মুছুন">${icon('trash-2', 16)}</button></span>` : ''}
        ${cardOpen === i && w && !View.isAuto(c) ? catCardForm(c) : ''}
        ${iconOpen === i && w ? `<div class="cat-icons" role="group" aria-label="আইকন">${CAT_ICONS.map((n) => `<button type="button" class="${n === c.icon ? 'on' : ''}" data-pick="${n}" aria-label="${n}">${icon(n, 18)}</button>`).join('')}</div>` : ''}
      </li>`).join('') || '<li class="muted-sm cat-none">কোনো বিভাগ নেই</li>'}</ol>
    ${w ? `<form class="tk-add" id="ca"><input class="input" name="n" placeholder="নতুন বিভাগের নাম, যেমন: খেলাধুলা" maxlength="60"><button class="btn btn-primary">${icon('plus', 16)}যোগ করুন</button></form>` : ''}
  </section></div>`;
  bindNotices();
  if (!w) return;
  const list = () => S.categories.map((c) => ({ ...c, old: c.name }));
  const save = async (next, msg) => { if (await Live.saveSite({ categories: next })) { if (msg) toast(msg); } vCats(); };
  $('#cl').onchange = async (e) => {
    const li = e.target.closest('li[data-i]');
    if (!li) return;
    const i = +li.dataset.i, next = list();
    if (e.target.name === 'name') {
      const v = e.target.value.replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!v || next.some((c, j) => j !== i && c.name === v)) { toast(v ? 'এই নামে বিভাগ আগেই আছে' : 'নাম খালি রাখা যাবে না'); e.target.value = next[i].name; return; }
      next[i].name = v;
      return save(next, count(next[i].old) ? 'নাম বদলেছে, এই বিভাগের কার্ডগুলোও নতুন নাম পেয়েছে' : 'নাম বদলেছে');
    }
    if (e.target.name === 'slug') {
      const v = e.target.value.toLowerCase().trim().replace(/[\s_]+/g, '-');
      if (!SLUG_RE.test(v) || v.length > 60 || next.some((c, j) => j !== i && c.slug === v)) { toast('লিংকে শুধু ইংরেজি ছোট অক্ষর, সংখ্যা আর - চলে, আর প্রতিটা আলাদা হতে হবে'); e.target.value = next[i].slug; return; }
      next[i].slug = v;
      return save(next, 'লিংক বদলেছে');
    }
  };
  $('#cl').onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const next = list();
    if (b.closest('#ccf')) return;
    if (b.dataset.icon != null) { iconOpen = iconOpen === +b.dataset.icon ? -1 : +b.dataset.icon; cardOpen = -1; return vCats(); }
    if (b.dataset.card != null) { cardOpen = cardOpen === +b.dataset.card ? -1 : +b.dataset.card; iconOpen = -1; return vCats(); }
    if (b.dataset.pick) { next[iconOpen].icon = b.dataset.pick; iconOpen = -1; return save(next); }
    const swap = (i, j) => { [next[i], next[j]] = [next[j], next[i]]; iconOpen = -1; cardOpen = -1; return save(next); };
    if (b.dataset.up) return swap(+b.dataset.up, +b.dataset.up - 1);
    if (b.dataset.down) return swap(+b.dataset.down, +b.dataset.down + 1);
    if (b.dataset.del) {
      const i = +b.dataset.del, k = count(next[i].name);
      if (k && !confirm(`“${next[i].name}” বিভাগে ${bn(k)}টি ফটোকার্ড আছে। মুছলে কার্ডগুলো থাকবে, কিন্তু এই বিভাগের বোতাম আর থাকবে না। মুছবেন?`)) return;
      next.splice(i, 1); iconOpen = -1; cardOpen = -1;
      return save(next, 'বিভাগ মুছে ফেলা হয়েছে');
    }
  };
  const cf = $('#ccf');
  if (cf) {
    const i = cardOpen;
    let img = S.categories[i].image || '';
    bindDrop(cf, (url, data) => { img = url; setThumb(cf, data); });
    $('[data-cardx]', cf).onclick = () => { cardOpen = -1; vCats(); };
    const noImg = $('[data-noimg]', cf);
    if (noImg) noImg.onclick = () => { img = ''; setThumb(cf, ''); noImg.remove(); };
    cf.onsubmit = async (e) => {
      e.preventDefault();
      const el = cf.elements, err = $('#ccErr');
      const fb_url = el.fb_url.value.trim(), fb_name = el.fb_name.value.replace(/\s+/g, ' ').trim();
      const fail = (m) => { err.textContent = m; err.hidden = false; };
      if (fb_url && !View.fbOk(fb_url)) return fail('ফেসবুক লিংকটা https://www.facebook.com/… এর মতো হতে হবে');
      if (fb_name && !fb_url) return fail('নামের সাথে ফেসবুক লিংকটাও দিন');
      const next = list();
      next[i] = { ...next[i], image: img, blurb: el.blurb.value.replace(/\s+/g, ' ').trim(), fb_name, fb_url };
      cardOpen = -1;
      await save(next, 'বিভাগের কার্ড আপডেট হয়েছে');
    };
  }
  $('#ca').onsubmit = async (e) => {
    e.preventDefault();
    const v = e.target.n.value;
    if (!v.trim()) return;
    if (catNames().includes(v.replace(/\s+/g, ' ').trim())) { toast('এই নামে বিভাগ আগেই আছে'); return; }
    if (await addCategory(v)) { toast('বিভাগ যোগ হয়েছে', true); vCats(); }
  };
  view.querySelectorAll('[data-adopt]').forEach((b) => (b.onclick = async () => { if (await addCategory(b.dataset.adopt)) { toast('বিভাগ যোগ হয়েছে', true); vCats(); } }));
  view.querySelectorAll('[data-move]').forEach((sel) => (sel.onchange = async () => {
    const to = sel.value, from = sel.dataset.move;
    if (!to) return;
    const list2 = S.cards.filter((c) => c.category === from);
    if (!confirm(`“${from}” এর ${bn(list2.length)}টি কার্ড “${to}” বিভাগে সরানো হবে। ঠিক আছে?`)) { sel.value = ''; return; }
    sel.disabled = true;
    let ok = true;
    for (const c of list2) ok = (await Live.saveCard({ ...c, category: to })) && ok;
    if (ok) toast(`${bn(list2.length)}টি কার্ড সরানো হয়েছে`, true);
    vCats();
  }));
}

function vLead() {
  const l = S.lead || { category: '', label: '', title: '', summary: '', image: '', author: '', updated: '' };
  view.innerHTML = notices() + `<div class="narrow"><form class="panel form panel-b" id="lf">
    <div class="field"><span class="lbl">প্রধান ছবি</span>${dropHTML(l.image, 'ছবি বদলান')}</div>
    <div class="field"><label for="lt">শিরোনাম</label><textarea class="textarea big" id="lt" name="title">${esc(l.title)}</textarea></div>
    <div class="field"><label for="ls">সারসংক্ষেপ <span class="hint">প্রচ্ছদে শিরোনামের নিচে</span></label><textarea class="textarea" id="ls" name="summary" rows="3">${esc(l.summary)}</textarea></div>
    <div class="field"><label for="lb">বিস্তারিত সংবাদ <span class="hint">সংবাদের পাতায় দেখাবে</span></label><textarea class="textarea" id="lb" name="body" rows="8">${esc(l.body || '')}</textarea></div>
    <div class="row2">
      <div class="field"><label for="lc">বিভাগ</label><input class="input" id="lc" name="category" value="${esc(l.category)}" list="lcList"><datalist id="lcList">${S.categories.map((c) => `<option value="${esc(c.name)}">`).join('')}</datalist></div>
      <div class="field"><label for="ll">লেবেল</label><input class="input" id="ll" name="label" value="${esc(l.label)}"></div>
    </div>
    <div class="field"><label for="la">প্রতিবেদক</label><input class="input" id="la" name="author" value="${esc(l.author)}"></div>
    ${S.canWrite ? `<div class="actions"><button class="btn btn-accent">${icon('zap', 16)}প্রধান সংবাদ আপডেট</button></div>` : ''}
  </form></div>`;
  const f = $('#lf');
  let img = l.image;
  bindDrop(f, (url, data) => { img = url; setThumb(f, data); });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const el = f.elements;
    const lead = { ...l, image: img, title: el.title.value.trim(), summary: el.summary.value.trim(), body: el.body.value.trim(), category: el.category.value.trim(), label: el.label.value.trim(), author: el.author.value.trim(), updated: 'এইমাত্র' };
    if (await Live.saveSite({ lead })) toast('প্রধান সংবাদ আপডেট হয়েছে', true);
  };
  bindNotices();
}

function vVideo() {
  const w = S.canWrite;
  view.innerHTML = notices() + `<div class="narrow"><section class="panel">
    <div class="panel-h"><h2>ভিডিও তালিকা</h2><span class="muted-sm">সাইটে ইউটিউব লিংক হিসেবে দেখাবে</span></div>
    <div id="vl">${S.videos.map((v, i) => `
      <div class="vid-row" data-i="${i}">
        <input class="input" name="title" value="${esc(v.title)}" ${w ? '' : 'readonly'}>
        <input class="input" name="yt" value="${esc(v.yt)}" ${w ? '' : 'readonly'} aria-label="ইউটিউব আইডি">
        <input class="input num" name="dur" value="${esc(v.dur)}" ${w ? '' : 'readonly'} aria-label="সময়">
        ${w ? `<button class="btn btn-ghost btn-sm icon-btn" data-del="${i}" aria-label="মুছুন">${icon('trash-2', 16)}</button>` : '<span></span>'}
      </div>`).join('')}</div>
    ${w ? `<form class="tk-add" id="va"><input class="input" name="url" placeholder="ইউটিউব লিংক"><input class="input" name="title" placeholder="শিরোনাম"><button class="btn btn-primary">${icon('plus', 16)}যোগ</button></form>` : ''}
  </section></div>`;
  bindNotices();
  if (!w) return;
  const ytId = (u) => { const m = String(u).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(u) ? u : null; };
  $('#vl').onchange = async (e) => {
    const row = e.target.closest('.vid-row');
    const list = structuredClone(S.videos);
    const v = list[+row.dataset.i];
    if (e.target.name === 'yt') { const id = ytId(e.target.value.trim()); if (!id) { toast('সঠিক ইউটিউব লিংক দিন'); return; } v.yt = id; }
    else v[e.target.name] = e.target.value.trim();
    if (await Live.saveSite({ videos: list })) toast('ভিডিও আপডেট হয়েছে');
  };
  $('#vl').onclick = async (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    const list = [...S.videos]; list.splice(+b.dataset.del, 1);
    await Live.saveSite({ videos: list }); vVideo();
  };
  $('#va').onsubmit = async (e) => {
    e.preventDefault();
    const id = ytId(e.target.url.value.trim());
    const title = e.target.title.value.trim();
    if (!id) { toast('সঠিক ইউটিউব লিংক দিন'); return; }
    if (await Live.saveSite({ videos: [{ yt: id, title: title || 'নতুন ভিডিও', dur: '' }, ...S.videos] })) { vVideo(); toast('ভিডিও যোগ হয়েছে', true); }
  };
}

function vSite() {
  const s = S.settings, w = S.canWrite;
  view.innerHTML = notices() + `<div class="narrow"><form class="panel form panel-b" id="sf">
    <div class="row2">
      <div class="field"><label for="sn">সাইটের নাম</label><input class="input" id="sn" name="name" value="${esc(s.name)}"></div>
      <div class="field"><label for="ss">নামের লাল অংশ</label><input class="input" id="ss" name="suffix" value="${esc(s.suffix)}"></div>
    </div>
    <div class="field"><label for="sa">পরিচিতি লাইন</label><input class="input" id="sa" name="about" value="${esc(s.about)}"></div>
    <div class="row2">
      <div class="field"><label for="su">ওয়েবসাইট <span class="hint">ফটোকার্ডের নিচে বসে</span></label><input class="input" id="su" name="url" value="${esc(s.url)}"></div>
      <div class="field"><label for="sl">অবস্থান</label><input class="input" id="sl" name="location" value="${esc(s.location)}"></div>
    </div>
    <div class="row2">
      <div class="field"><label for="sed">সম্পাদক <span class="hint">ফুটারে দেখায়</span></label><input class="input" id="sed" name="editor" value="${esc(s.editor || '')}"></div>
      <div class="field"><label for="sow">মালিকানা <span class="hint">ফুটারে দেখায়</span></label><input class="input" id="sow" name="owners" value="${esc(s.owners || '')}"></div>
    </div>
    <fieldset class="ads-set" id="logoSet">
      <legend>লোগো</legend>
      <p class="hint">হেডার, ফুটার, অ্যাডমিন আর ব্রাউজার ট্যাবের আইকনে বসে। বর্গাকার ছবি দিন; না হলে মাঝখান থেকে বর্গাকার কেটে নেওয়া হবে। সেভ করলে সবার জন্য বদলায়।</p>
      <div class="logo-row">
        <img class="logo-prev" id="logoPrev" src="${esc(View.logoSrc(s) || '/img/logo-mark.webp')}" alt="" width="64" height="64">
        <div class="drop" tabindex="0" role="button"><span><span class="drop-t">নতুন লোগো আপলোড করুন</span><br><span class="drop-s">টেনে এনে ছাড়ুন বা ক্লিক করুন · PNG, JPG</span></span><input type="file" accept="image/png,image/jpeg,image/webp"></div>
        <button type="button" class="btn btn-ghost btn-sm" id="logoReset"${View.logoSrc(s) ? '' : ' hidden'}>${icon('rotate-ccw', 16)}আগের লোগো</button>
      </div>
    </fieldset>
    <fieldset class="ads-set">
      <legend>গুগল অ্যাডসেন্স</legend>
      <p class="hint">পাবলিশার আইডি না দিলে সাইটে শুধু খালি "বিজ্ঞাপনের জায়গা" দেখায়। আইডি দিলে যে জায়গার স্লট আইডি আছে সেখানে বিজ্ঞাপন বসে, বাকি জায়গা লুকিয়ে যায়।</p>
      <div class="field"><label for="sac">পাবলিশার আইডি <span class="hint">যেমন ca-pub-1234567890123456</span></label><input class="input" id="sac" name="ads_client" value="${esc(s.ads_client || '')}" placeholder="ca-pub-…" autocomplete="off" spellcheck="false"></div>
      <div class="row2">${Object.entries(View.AD_SLOTS).map(([k, label]) => `
        <div class="field"><label for="ad-${k}">স্লট আইডি <span class="hint">${label}</span></label><input class="input num" id="ad-${k}" name="slot_${k}" value="${esc((s.ads_slots || {})[k] || '')}" inputmode="numeric" autocomplete="off"></div>`).join('')}
      </div>
    </fieldset>
    <fieldset class="ads-set">
      <legend>ন্যাভবারের আইকন</legend>
      <p class="hint">সার্চ বারের নিচের তিনটা আইকন। লিংক না দিলে আইকন দেখায় কিন্তু চাপা যায় না। লিংক https:// দিয়ে শুরু হবে।</p>
      ${[['facebook', 'ফেসবুক', 'https://www.facebook.com/…'], ['tiktok', 'টিকটক', 'https://www.tiktok.com/@…'], ['youtube', 'ইউটিউব', 'https://www.youtube.com/@…']].map(([k, label, ph]) => `
      <div class="field"><label for="lk-${k}">${label}</label><input class="input" id="lk-${k}" name="link_${k}" value="${esc((s.links || {})[k] || '')}" placeholder="${ph}" inputmode="url" autocomplete="off" spellcheck="false"></div>`).join('')}
    </fieldset>
    <fieldset class="ads-set">
      <legend>ফেসবুক পেজ</legend>
      <p class="hint">ফুটারে দেখায়। খালি রাখা সারি বাদ যায়। লিংক https:// দিয়ে শুরু হবে।</p>
      ${(() => { const list = Array.isArray(s.socials) ? s.socials : []; return Array.from({ length: Math.max(6, list.length) }, (_, i) => list[i] || { name: '', url: '' }); })().map((x, i) => `
      <div class="row2 soc-row">
        <div class="field"><label for="soc-n${i}">পেজের নাম</label><input class="input" id="soc-n${i}" data-soc-name value="${esc(x.name || '')}"></div>
        <div class="field"><label for="soc-u${i}">লিংক</label><input class="input" id="soc-u${i}" data-soc-url value="${esc(x.url || '')}" placeholder="https://www.facebook.com/…" inputmode="url" autocomplete="off" spellcheck="false"></div>
      </div>`).join('')}
    </fieldset>
    ${w ? `<div class="actions">
      ${S.mode === 'supabase' ? '<span></span>' : `<button type="button" class="btn btn-ghost" id="reset">${icon('rotate-ccw', 16)}ডেমো কনটেন্টে ফিরুন</button>`}
      <button class="btn btn-accent">সেভ করুন</button>
    </div>` : ''}
  </form></div>`;
  bindNotices();
  if (!w) return;
  let logo = View.logoSrc(s);
  const ls = $('#logoSet'), lt = $('.drop-t', ls), lin = $('input[type=file]', ls), ld = $('.drop', ls);
  const setLogo = (u) => { logo = u; $('#logoPrev').src = u || '/img/logo-mark.webp'; $('#logoReset').hidden = !u; };
  const takeLogo = async (f) => {
    if (!f || !/^image\/(png|jpeg|webp)$/.test(f.type)) { toast('PNG বা JPG ছবি দিন'); return; }
    lt.textContent = 'আপলোড হচ্ছে…';
    try {
      const url = await Live.uploadImage(await logoToDataURL(f), { folder: 'brand' });
      if (!/^https:\/\//.test(url)) { lt.textContent = 'ডেমো মোডে লোগো বদলানো যায় না'; return; }
      setLogo(url); lt.textContent = 'আপলোড হয়েছে, এবার সেভ করুন';
    } catch (err) { lt.textContent = err && err.user ? err.message : 'আপলোড হয়নি, আবার চেষ্টা করুন'; }
  };
  ld.onclick = () => lin.click();
  ld.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lin.click(); } };
  lin.onchange = () => takeLogo(lin.files[0]);
  ld.ondragover = (e) => { e.preventDefault(); ld.classList.add('over'); };
  ld.ondragleave = () => ld.classList.remove('over');
  ld.ondrop = (e) => { e.preventDefault(); ld.classList.remove('over'); takeLogo(e.dataTransfer.files[0]); };
  $('#logoReset').onclick = () => { setLogo(''); lt.textContent = 'আগের লোগো ফিরবে, এবার সেভ করুন'; };
  $('#sf').onsubmit = async (e) => {
    e.preventDefault();
    const el = e.target.elements;
    const settings = {};
    ['name', 'suffix', 'about', 'url', 'location', 'editor', 'owners'].forEach((k) => (settings[k] = el[k].value.trim()));
    let client = el.ads_client.value.trim().replace(/\s+/g, '');
    if (/^pub-\d+$/.test(client)) client = 'ca-' + client;
    if (client && !/^ca-pub-\d{10,20}$/.test(client)) { toast('পাবলিশার আইডি ঠিক নেই, ca-pub- দিয়ে শুরু হয়ে শুধু সংখ্যা থাকবে'); el.ads_client.focus(); return; }
    settings.ads_client = client;
    settings.logo = logo;
    settings.ads_slots = {};
    settings.socials = [];
    settings.links = {};
    for (const k of ['facebook', 'tiktok', 'youtube']) {
      const v = el['link_' + k].value.trim();
      if (v && !/^https:\/\/[^\s"'<>]+$/i.test(v)) { toast('লিংক https:// দিয়ে শুরু হবে'); el['link_' + k].focus(); return; }
      settings.links[k] = v;
    }
    const names = [...e.target.querySelectorAll('[data-soc-name]')], urls = [...e.target.querySelectorAll('[data-soc-url]')];
    for (let i = 0; i < names.length; i++) {
      const name = names[i].value.trim(), url = urls[i].value.trim();
      if (!name && !url) continue;
      if (!name) { toast('পেজের নাম লিখুন'); names[i].focus(); return; }
      if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) { toast('লিংক https:// দিয়ে শুরু হবে'); urls[i].focus(); return; }
      settings.socials.push({ name, url });
    }
    for (const k of Object.keys(View.AD_SLOTS)) {
      const v = el['slot_' + k].value.trim();
      if (v && !/^\d{6,20}$/.test(v)) { toast('স্লট আইডিতে শুধু সংখ্যা থাকবে'); el['slot_' + k].focus(); return; }
      if (v) settings.ads_slots[k] = v;
    }
    if (await Live.saveSite({ settings })) { toast('সেটিং সেভ হয়েছে', true); applyBrand(); }
  };
  const r = $('#reset');
  if (r) r.onclick = () => confirmClick(r, 'সব বদলে যাবে, আবার চাপুন', async () => { if (await Live.resetDemo()) { toast('ডেমো কনটেন্ট ফিরেছে'); vSite(); } });
}

/* ================= অ্যানালিটিক্স ================= */
// দিন ধরা হয় বাংলাদেশ সময়ে, ডেটাবেসের হিসাবের সাথে মিলিয়ে
const dhakaDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const BN_MON_S = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
const dayLabel = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${bn(d)} ${BN_MON_S[m - 1]}`; };
const monLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return `${BN_MON_S[m - 1]} ${bn(String(y).slice(2))}`; };
const hourLabel = (h) => { const p = h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধ্যা' : 'রাত'; return `${p} ${bn(h % 12 || 12)}টা`; };
const fmtSec = (s) => { s = Math.round(s || 0); const m = Math.floor(s / 60), r = s % 60; return m ? `${bn(m)} মি${r ? ' ' + bn(r) + ' সে' : ''}` : `${bn(r)} সে`; };
const fmtNum = (n) => bn(Number(n || 0).toLocaleString('en-IN'));

const PRESETS = [['today', 'আজ'], ['yday', 'গতকাল'], ['7', '৭ দিন'], ['30', '৩০ দিন'], ['month', 'এই মাস']];
function presetRange(k) {
  const t = dhakaDay();
  if (k === 'today') return [t, t];
  if (k === 'yday') { const y = addDays(t, -1); return [y, y]; }
  if (k === '30') return [addDays(t, -29), t];
  if (k === 'month') return [t.slice(0, 8) + '01', t];
  return [addDays(t, -6), t];
}
let statRange = null, statSeq = 0;

function vStats() {
  if (!statRange) { const [from, to] = presetRange('7'); statRange = { from, to, preset: '7' }; }
  const today = dhakaDay(), r = statRange;
  view.innerHTML = notices() + `<div class="an">
    <div class="panel an-filters">
      <div class="chips" role="group" aria-label="সময় বাছুন">${PRESETS.map(([k, l]) => `<button type="button" class="chip${r.preset === k ? ' on' : ''}" data-p="${k}" aria-pressed="${r.preset === k}">${l}</button>`).join('')}</div>
      <div class="an-dates">
        <label class="an-date"><span>থেকে</span><input class="input" type="date" id="anFrom" value="${r.from}" max="${today}"></label>
        <label class="an-date"><span>পর্যন্ত</span><input class="input" type="date" id="anTo" value="${r.to}" max="${today}"></label>
      </div>
    </div>
    <div id="anBody"><div class="panel panel-b gate-wait" role="status"><span class="spin" aria-hidden="true"></span>হিসাব আনা হচ্ছে…</div></div>
  </div>`;
  bindNotices();
  view.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { const [from, to] = presetRange(b.dataset.p); statRange = { from, to, preset: b.dataset.p }; vStats(); }));
  const onDate = () => {
    let from = $('#anFrom').value, to = $('#anTo').value;
    if (!from || !to) return;
    if (from > to) [from, to] = [to, from];
    if (to > today) to = today;
    if (from < addDays(to, -366)) from = addDays(to, -366);
    statRange = { from, to, preset: null }; vStats();
  };
  $('#anFrom').onchange = onDate; $('#anTo').onchange = onDate;
  loadStats(r);
}

async function loadStats(r) {
  const seq = ++statSeq;
  const res = await Live.analytics(r.from, r.to);
  const box = $('#anBody');
  if (seq !== statSeq || !box) return;
  if (res.error) { box.innerHTML = `<div class="panel panel-b muted-sm">${esc(res.error)}</div>`; return; }
  box.innerHTML = statsHTML(res.data, r);
  drawThumbs();
  bindTips(box);
}

// একটা রঙের খাড়া বার চার্ট; প্রতিটা বারে হোভার/ফোকাসে বিস্তারিত, আর টেবিল আকারে দেখার সুযোগ
function barChart(rows, { label, value, tip, every = 1, caption }) {
  // y অক্ষ: পূর্ণ সংখ্যায় ৪ ধাপ (০, ১, ২, ৩, ৪ … ), ভগ্নাংশ নয়
  const max = Math.max(1, ...rows.map(value));
  const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * p).find((v) => v >= raw && Number.isInteger(v)) || Math.ceil(raw));
  const top = step * 4;
  const ticks = [4, 3, 2, 1, 0].map((k) => k * step);
  const n = rows.length;
  return `<div class="bc" style="--n:${n}">
    <div class="bc-y" aria-hidden="true">${ticks.map((t) => `<span>${fmtNum(t)}</span>`).join('')}</div>
    <div class="bc-plot">
      <div class="bc-grid" aria-hidden="true">${ticks.map(() => '<i></i>').join('')}</div>
      <div class="bc-bars">${rows.map((d) => `<div class="bc-col" tabindex="0" data-tip="${esc(tip(d))}" aria-label="${esc(tip(d))}"><i style="height:${(value(d) / top) * 100}%"></i></div>`).join('')}</div>
      <div class="bc-x" aria-hidden="true">${rows.map((d, i) => `<span>${(n - 1 - i) % every === 0 ? esc(label(d)) : ''}</span>`).join('')}</div>
    </div>
  </div>
  <details class="bc-table"><summary>টেবিলে দেখুন</summary><table class="tbl"><thead><tr><th>${caption[0]}</th><th>${caption[1]}</th></tr></thead><tbody>${rows.map((d) => `<tr><td>${esc(label(d))}</td><td class="num">${fmtNum(value(d))}</td></tr>`).join('')}</tbody></table></details>`;
}

function statsHTML(d, r) {
  const t = d.totals || {}, cats = d.categories || [], top = d.cards || [], daily = d.daily || [], hourly = d.hourly || [], monthly = d.monthly || [];
  const one = r.from === r.to;
  const span = one ? dayLabel(r.from) : `${dayLabel(r.from)} থেকে ${dayLabel(r.to)}`;
  const cardOf = (id) => (id === 'lead' ? { id, headline: S.lead?.title || 'প্রধান সংবাদ', category: 'প্রধান সংবাদ' } : S.cards.find((c) => c.id === id));

  // সারসংক্ষেপ: সংখ্যা থেকে সোজা কথায়
  const notes = [];
  if (!t.views) notes.push('এই সময়ে সাইটে কোনো ভিজিট রেকর্ড হয়নি। পাঠক আসা শুরু হলে এখানে হিসাব দেখাবে।');
  else {
    notes.push(`${span}: ${fmtNum(t.visitors)} জন ভিজিটর সাইটে এসেছেন, মোট ${fmtNum(t.views)} বার পাতা খুলেছেন। ${t.reads ? `সংবাদ পড়া হয়েছে ${fmtNum(t.reads)} বার।` : ''}`);
    if (!one && daily.length > 1) {
      const best = daily.reduce((a, b) => (b.visitors > a.visitors ? b : a));
      if (best.visitors) notes.push(`সবচেয়ে বেশি ভিজিটর এসেছেন ${dayLabel(best.day)}, ${fmtNum(best.visitors)} জন।`);
    }
    const hot = hourly.reduce((a, b) => (b.views > a.views ? b : a), { views: 0 });
    if (hot.views) notes.push(`পাঠক সবচেয়ে বেশি আসেন ${hourLabel(hot.hour)} থেকে ঘণ্টাখানেক।`);
    if (cats.length) {
      const c0 = cats[0], share = t.reads ? Math.round((c0.reads / t.reads) * 100) : 0;
      notes.push(`সবচেয়ে বেশি পড়া বিভাগ ${c0.category}: ${fmtNum(c0.reads)} বার (মোট পড়ার ${bn(share)}%)।`);
      const timed = cats.filter((c) => c.avg_read > 0);
      if (timed.length) { const c1 = timed.reduce((a, b) => (b.avg_read > a.avg_read ? b : a)); notes.push(`পাঠকেরা সবচেয়ে বেশি সময় দিয়ে পড়েন ${c1.category} বিভাগ, গড়ে ${fmtSec(c1.avg_read)}।`); }
    }
    if (top.length) { const c = cardOf(top[0].id); if (c) notes.push(`সেরা ফটোকার্ড: “${c.headline}”, ${fmtNum(top[0].reads)} বার পড়া, ${fmtNum(top[0].readers)} জন পাঠক।`); }
  }

  const catMax = Math.max(1, ...cats.map((c) => c.reads));
  return `
    <div class="stats">
      <div class="panel stat"><div class="stat-l">ভিজিটর</div><div class="stat-v num">${fmtNum(t.visitors)}</div><div class="stat-c">আলাদা আলাদা পাঠক</div></div>
      <div class="panel stat"><div class="stat-l">পাতা দেখা</div><div class="stat-v num">${fmtNum(t.views)}</div><div class="stat-c">সব পাতা মিলিয়ে</div></div>
      <div class="panel stat"><div class="stat-l">সংবাদ পড়া</div><div class="stat-v num">${fmtNum(t.reads)}</div><div class="stat-c">${fmtNum(t.readers)} জন পাঠক</div></div>
      <div class="panel stat"><div class="stat-l">গড় পড়ার সময়</div><div class="stat-v num">${fmtSec(t.avg_read)}</div><div class="stat-c">প্রতিটা সংবাদে</div></div>
    </div>

    <section class="panel an-sum"><div class="panel-h"><h2>সারসংক্ষেপ</h2><span class="muted-sm">${esc(span)}</span></div>
      <ul class="panel-b">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>

    <div class="an-grid">
      ${one ? '' : `<section class="panel"><div class="panel-h"><h2>দৈনিক ভিজিটর</h2><span class="muted-sm">${esc(span)}</span></div><div class="panel-b">
        ${barChart(daily, { label: (x) => dayLabel(x.day), value: (x) => x.visitors, every: Math.ceil(daily.length / (matchMedia('(max-width: 820px)').matches ? 4 : 8)), caption: ['দিন', 'ভিজিটর'],
          tip: (x) => `${dayLabel(x.day)}: ${fmtNum(x.visitors)} ভিজিটর · ${fmtNum(x.views)} পাতা দেখা · ${fmtNum(x.reads)} বার পড়া` })}</div></section>`}
      <section class="panel"><div class="panel-h"><h2>কোন সময়ে পাঠক বেশি</h2><span class="muted-sm">ঘণ্টা অনুযায়ী পাতা দেখা</span></div><div class="panel-b">
        ${barChart(hourly, { label: (x) => bn(x.hour), value: (x) => x.views, every: 3, caption: ['ঘণ্টা', 'পাতা দেখা'],
          tip: (x) => `${hourLabel(x.hour)}: ${fmtNum(x.views)} বার পাতা দেখা` })}</div></section>
      <section class="panel"><div class="panel-h"><h2>মাসিক ভিজিটর</h2><span class="muted-sm">শেষ ১২ মাস</span></div><div class="panel-b">
        ${barChart(monthly, { label: (x) => monLabel(x.month), value: (x) => x.visitors, every: 2, caption: ['মাস', 'ভিজিটর'],
          tip: (x) => `${monLabel(x.month)}: ${fmtNum(x.visitors)} ভিজিটর · ${fmtNum(x.views)} পাতা দেখা` })}</div></section>
      <section class="panel"><div class="panel-h"><h2>বিভাগ অনুযায়ী</h2><span class="muted-sm">পড়া আর গড় সময়</span></div><div class="panel-b">
        ${cats.length ? `<ul class="hb">${cats.map((c) => `<li tabindex="0" data-tip="${esc(`${c.category}: ${fmtNum(c.reads)} বার পড়া, ${fmtNum(c.readers)} জন পাঠক, গড়ে ${fmtSec(c.avg_read)}`)}">
          <span class="hb-l">${esc(c.category)}</span><span class="hb-bar"><i style="width:${(c.reads / catMax) * 100}%"></i></span>
          <span class="hb-v num">${fmtNum(c.reads)}<small>গড় ${fmtSec(c.avg_read)}</small></span></li>`).join('')}</ul>` : '<p class="muted-sm">এই সময়ে কোনো সংবাদ পড়া হয়নি</p>'}
      </div></section>
    </div>

    <section class="panel"><div class="panel-h"><h2>সেরা ফটোকার্ড</h2><span class="muted-sm">সবচেয়ে বেশি পড়া, ${esc(span)}</span></div>
      ${top.length ? `<div class="tbl-scroll"><table class="tbl an-top"><thead><tr><th>#</th><th class="c-th"></th><th>শিরোনাম</th><th class="hide-sm">বিভাগ</th><th>পড়া</th><th class="hide-sm">পাঠক</th><th>গড় সময়</th></tr></thead><tbody>
        ${top.map((x, i) => { const c = cardOf(x.id); return `<tr>
          <td class="num rank-n">${bn(i + 1)}</td>
          <td class="c-th">${c && x.id !== 'lead' ? `<canvas class="thumb" data-card="${esc(x.id)}"></canvas>` : ''}</td>
          <td><div class="h">${esc(c ? c.headline : 'মুছে ফেলা সংবাদ')}</div></td>
          <td class="hide-sm"><span class="cat">${esc(x.category || (c && c.category) || '')}</span></td>
          <td class="num">${fmtNum(x.reads)}</td><td class="num hide-sm">${fmtNum(x.readers)}</td><td class="num">${fmtSec(x.avg_read)}</td></tr>`; }).join('')}
      </tbody></table></div>` : '<p class="panel-b muted-sm">এই সময়ে কোনো সংবাদ পড়া হয়নি</p>'}
    </section>
    <p class="muted-sm an-note">ভিজিটর গোনা হয় ব্রাউজার ধরে; নাম, ইমেইল বা IP রাখা হয় না। পড়ার সময় মানে সংবাদের পাতা সামনে খোলা থাকার সময়।</p>`;
}

// চার্টের টুলটিপ: মাউস রাখলে বা কিবোর্ডে ফোকাস করলে
function bindTips(root) {
  let tip = $('#anTip');
  if (!tip) {
    tip = document.createElement('div'); tip.id = 'anTip'; tip.className = 'an-tip'; tip.hidden = true; document.body.appendChild(tip);
    // স্ক্রল বা অন্য কোথাও ছুঁলে টুলটিপ সরে যায় (মোবাইলে আটকে থাকে না)
    const hide = () => (tip.hidden = true);
    addEventListener('scroll', hide, { passive: true, capture: true });
    addEventListener('touchstart', (e) => { if (!e.target.closest?.('[data-tip]')) hide(); }, { passive: true });
    addEventListener('hashchange', hide);
  }
  const show = (el) => {
    tip.textContent = el.dataset.tip; tip.hidden = false;
    const b = el.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px';
    tip.style.top = Math.max(8, b.top - tip.offsetHeight - 8) + 'px';
  };
  root.querySelectorAll('[data-tip]').forEach((el) => {
    el.addEventListener('mouseenter', () => show(el));
    el.addEventListener('focus', () => show(el));
    el.addEventListener('mouseleave', () => (tip.hidden = true));
    el.addEventListener('blur', () => (tip.hidden = true));
  });
}

function bindEyes(root) {
  root.querySelectorAll('[data-eye]').forEach((b) => (b.onclick = () => {
    const inp = document.getElementById(b.dataset.eye), show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.innerHTML = icon(show ? 'eye-off' : 'eye', 16);
    b.setAttribute('aria-label', show ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন');
  }));
}

function pwPanel() {
  const f = (id, label, ac) => `<div class="field"><label for="${id}">${label}</label><div class="pw">
    <input class="input" type="password" id="${id}" name="${id}" autocomplete="${ac}" required>
    <button type="button" class="pw-eye" aria-label="পাসওয়ার্ড দেখুন" data-eye="${id}">${icon('eye', 16)}</button></div></div>`;
  return `<form class="panel form panel-b" id="pf">
    <div class="pf-head"><h2 class="panel-t">পাসওয়ার্ড বদলান</h2><p class="muted-sm">পরের বার নতুন পাসওয়ার্ড দিয়ে ঢুকতে হবে</p></div>
    <input type="text" name="username" value="${esc(S.me?.email || '')}" autocomplete="username" hidden>
    ${f('pw0', 'এখনকার পাসওয়ার্ড', 'current-password')}
    <div class="row2">${f('pw1', 'নতুন পাসওয়ার্ড <span class="hint">কমপক্ষে ৫ অক্ষর</span>', 'new-password')}${f('pw2', 'আবার লিখুন', 'new-password')}</div>
    <p class="login-err" id="perr" role="alert" hidden></p>
    <div class="actions"><span></span><button class="btn btn-accent">পাসওয়ার্ড বদলান</button></div>
  </form>`;
}

function bindPwPanel() {
  const f = $('#pf');
  if (!f) return;
  bindEyes(f);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const err = $('#perr'), btn = $('.btn-accent', f), el = f.elements;
    const fail = (m) => { err.textContent = m; err.hidden = false; };
    err.hidden = true;
    if (el.pw1.value.length < 5) return fail('নতুন পাসওয়ার্ড কমপক্ষে ৫ অক্ষরের হতে হবে');
    if (el.pw1.value !== el.pw2.value) return fail('নতুন পাসওয়ার্ড দুই ঘরে এক হয়নি');
    btn.disabled = true;
    const msg = await Live.changePassword(el.pw0.value, el.pw1.value);
    btn.disabled = false;
    if (msg) return fail(msg);
    f.reset();
    toast('পাসওয়ার্ড বদলানো হয়েছে');
  };
}

/* ================= মেম্বার ================= */
const roleName = (m) => (m && m.role === 'super' ? 'সুপার অ্যাডমিন' : 'মেম্বার');
const memberLabel = (m) => (m ? m.name || m.email : '');
const initial = (m) => (memberLabel(m) || '?').trim().charAt(0).toUpperCase();
const fmtWhen = (iso) => { if (!iso) return ''; const [d, t] = String(iso).replace(' ', 'T').split('T'); return dayLabel(d) + (t ? ' · ' + bn(t.slice(0, 5)) : ''); };
const dhakaWhen = (iso) => { if (!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : fmtWhen(dhakaDay(d) + 'T' + d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka', hour: '2-digit', minute: '2-digit' })); };
const permChips = (m) => (m.role === 'super' ? `<span class="pchip all">সব অনুমতি</span>`
  : (m.perms || []).length ? m.perms.map((k) => `<span class="pchip">${esc(PERM_NAME[k] || k)}</span>`).join('') : '<span class="muted-sm">কোনো অনুমতি নেই</span>');
const permBoxes = (name, on) => `<div class="perm-grid">${PERMS.map(([k, l, d]) => `
  <label class="perm"><input type="checkbox" name="${name}" value="${k}"${on.includes(k) ? ' checked' : ''}><span><b>${l}</b><small>${d}</small></span></label>`).join('')}</div>`;
const pwField = (id, label, ac, extra = '') => `<div class="field"><label for="${id}">${label}</label><div class="pw">
  <input class="input" type="password" id="${id}" name="${id}" autocomplete="${ac}" ${extra}>
  <button type="button" class="pw-eye" aria-label="পাসওয়ার্ড দেখুন" data-eye="${id}">${icon('eye', 16)}</button></div></div>`;

function vAccount() {
  editorOpen = true;
  const m = S.me || {};
  view.innerHTML = notices() + `<div class="narrow">
    <section class="panel panel-b acc">
      <span class="acc-av" aria-hidden="true">${esc(initial(m))}</span>
      <div class="acc-main"><h2 class="panel-t">${esc(m.name || m.email || 'অ্যাকাউন্ট')}</h2>
        <p class="muted-sm">${esc(m.email || '')} · ${roleName(m)}</p>
        <div class="pchips">${permChips(m)}</div></div>
    </section>
    ${sbMode() ? pwPanel() : '<p class="panel panel-b muted-sm">ডেমো মোডে পাসওয়ার্ড নেই</p>'}</div>`;
  bindNotices(); bindPwPanel();
}

// ---------- পোস্টের প্রতিযোগিতা: কে কয়টা পোস্ট করেছেন, লাইভ ----------
const BOARD_P = [['today', 'আজ'], ['7', '৭ দিন'], ['30', '৩০ দিন'], ['month', 'এই মাস']];
const BOARD_IN = { today: 'আজ', 7: 'শেষ ৭ দিনে', 30: 'শেষ ৩০ দিনে', month: 'এই মাসে' };
let boardPeriod = 'today', boardData = null, boardSeq = 0, boardTimer = 0;
const boardHTML = () => !sbMode() ? '' : `<section class="panel lb" id="board" aria-labelledby="lbT">
  <div class="panel-h lb-h"><h2 id="lbT">${icon('trophy', 18)}পোস্টের প্রতিযোগিতা</h2><span class="lb-live" title="কেউ পোস্ট করলে সাথে সাথে বদলায়"><i></i>লাইভ</span>
    <div class="chips lb-chips" role="group" aria-label="সময় বাছুন">${BOARD_P.map(([k, l]) => `<button type="button" class="chip${boardPeriod === k ? ' on' : ''}" data-bp="${k}" aria-pressed="${boardPeriod === k}">${l}</button>`).join('')}</div></div>
  <div class="panel-b lb-b" id="boardBody" aria-live="polite">${boardData && boardData.period === boardPeriod ? boardBody(boardData) : '<div class="gate-wait"><span class="spin" aria-hidden="true"></span>আনা হচ্ছে…</div>'}</div>
</section>`;

function boardBody(d) {
  const rows = d.rows || [], top = rows[0] ? rows[0].posts : 0, me = S.me?.id;
  const when = BOARD_IN[d.period] || 'আজ';
  const leaders = top ? rows.filter((r) => r.posts === top) : [];
  const lead = leaders.length
    ? `<div class="lb-lead"><span class="lb-crown">${icon('crown', 22)}</span><div><small>${when} সবচেয়ে বেশি পোস্ট${leaders.length > 1 ? ', সমান সমান' : ''}</small>
        <b>${leaders.map((r) => esc(r.name) + (r.id === me ? ' (আপনি)' : '')).join(', ')}</b></div><span class="lb-lead-n num">${fmtNum(top)}<small>টি পোস্ট</small></span></div>`
    : `<div class="lb-lead empty"><span class="lb-crown">${icon('crown', 22)}</span><div><small>${when} এখনো কেউ পোস্ট করেননি</small><b>প্রথম পোস্টটা আপনার হোক</b></div></div>`;
  const max = Math.max(1, top);
  let rank = 0, prev = -1;
  return lead + `<ol class="lb-list">${rows.map((r, i) => {
    if (r.posts !== prev) { rank = i + 1; prev = r.posts; }
    return `<li class="lb-row${r.id === me ? ' me' : ''}${r.posts && r.posts === top ? ' first' : ''}" data-id="${esc(r.id)}" data-n="${r.posts}">
      <span class="lb-rank num">${r.posts ? bn(rank) : '–'}</span>
      <span class="lb-name">${esc(r.name)}${r.id === me ? '<em>আপনি</em>' : ''}</span>
      <span class="lb-track"><i data-w="${(r.posts / max) * 100}"></i></span>
      <span class="lb-n num" title="প্রকাশিত ${fmtNum(r.published)}টি">${fmtNum(r.posts)}</span></li>`;
  }).join('')}</ol>`;
}

// নতুন ডেটা আঁকা: বার আগের মাপ থেকে নতুন মাপে যায়, জায়গা বদলালে সারি সরে আসে
function paintBoard(d) {
  const body = $('#boardBody');
  if (!body) return;
  const old = new Map([...body.querySelectorAll('.lb-row')].map((li) => [li.dataset.id, { top: li.getBoundingClientRect().top, w: $('i', li).style.width, n: +li.dataset.n }]));
  body.innerHTML = boardBody(d);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rows = [...body.querySelectorAll('.lb-row')];
  rows.forEach((li) => {
    const o = old.get(li.dataset.id), bar = $('i', li);
    bar.style.width = o ? o.w : '0%';
    if (o && !reduce) {
      const dy = o.top - li.getBoundingClientRect().top;
      if (dy) { li.style.transition = 'none'; li.style.transform = `translateY(${dy}px)`; }
      if (+li.dataset.n > o.n) li.classList.add('bump');
    }
  });
  body.offsetWidth; // আগের অবস্থা বসিয়ে তারপর নড়াচড়া
  requestAnimationFrame(() => rows.forEach((li) => {
    li.style.transition = ''; li.style.transform = '';
    $('i', li).style.width = $('i', li).dataset.w + '%';
  }));
}

async function loadBoard() {
  if (!$('#board')) return;
  const seq = ++boardSeq, period = boardPeriod;
  const res = await Live.leaderboard(period);
  if (seq !== boardSeq || !$('#board')) return;
  if (res.error) { $('#boardBody').innerHTML = `<p class="muted-sm">${esc(res.error)}</p>`; return; }
  const fresh = !boardData || boardData.period !== period || !$('#boardBody .lb-list');
  boardData = res.data;
  if (fresh) { $('#boardBody').innerHTML = ''; }
  paintBoard(boardData);
}
// কেউ পোস্ট করলে (Supabase লাইভ আপডেট) বা প্রতি ৪৫ সেকেন্ডে আবার আনা
const refreshBoard = () => { clearTimeout(boardTimer); boardTimer = setTimeout(loadBoard, 350); };
setInterval(() => { if ($('#board') && !document.hidden) loadBoard(); }, 45000);
function bindBoard() {
  const b = $('#board');
  if (!b) return;
  b.querySelectorAll('[data-bp]').forEach((c) => (c.onclick = () => {
    if (boardPeriod === c.dataset.bp) return;
    boardPeriod = c.dataset.bp;
    b.querySelectorAll('[data-bp]').forEach((x) => { const on = x.dataset.bp === boardPeriod; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    loadBoard();
  }));
  // আগের ডেটা থাকলে বার সাথে সাথে পুরো মাপে, তারপর নতুন হিসাব
  b.querySelectorAll('.lb-track i').forEach((i) => (i.style.width = i.dataset.w + '%'));
  loadBoard();
}

// ---------- পোস্টের হিসাব: মেম্বারের ড্যাশবোর্ড আর সুপার অ্যাডমিনের "মেম্বারদের পোস্ট" ----------
let postRange = null, postUser = '', postSeq = 0, memberCache = null;
const lastMonths = () => { const t = dhakaDay(); let [y, m] = t.split('-').map(Number); const out = []; for (let i = 0; i < 12; i++) { out.push(`${y}-${String(m).padStart(2, '0')}`); m--; if (!m) { m = 12; y--; } } return out; };
const monthEnd = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

function vPosts(team) {
  editorOpen = true;
  if (!postRange) { const [from, to] = presetRange('30'); postRange = { from, to, preset: '30', month: '' }; }
  const today = dhakaDay(), r = postRange;
  const users = memberCache || [];
  view.innerHTML = notices() + `<div class="an">
    ${team ? '' : `<div class="hello"><h2>${esc(S.me?.name ? 'স্বাগতম, ' + S.me.name : 'আমার পোস্ট')}</h2>
      ${can('cards') ? `<a class="btn btn-accent btn-sm" href="#admin-new">${icon('plus', 16)}নতুন ফটোকার্ড</a>` : ''}</div>${boardHTML()}`}
    <div class="panel an-filters">
      <div class="chips" role="group" aria-label="সময় বাছুন">${PRESETS.map(([k, l]) => `<button type="button" class="chip${r.preset === k ? ' on' : ''}" data-p="${k}" aria-pressed="${r.preset === k}">${l}</button>`).join('')}</div>
      <div class="an-dates">
        ${team ? `<label class="an-date"><span>মেম্বার</span><select class="input select" id="psUser"><option value="">সব মেম্বার</option>${users.map((m) => `<option value="${esc(m.id)}"${postUser === m.id ? ' selected' : ''}>${esc(memberLabel(m))}</option>`).join('')}</select></label>` : ''}
        <label class="an-date"><span>মাস</span><select class="input select" id="psMonth"><option value="">বাছুন</option>${lastMonths().map((m) => `<option value="${m}"${r.month === m ? ' selected' : ''}>${monLabel(m)}</option>`).join('')}</select></label>
        <label class="an-date"><span>থেকে</span><input class="input" type="date" id="psFrom" value="${r.from}" max="${today}"></label>
        <label class="an-date"><span>পর্যন্ত</span><input class="input" type="date" id="psTo" value="${r.to}" max="${today}"></label>
      </div>
    </div>
    <div id="psBody"><div class="panel panel-b gate-wait" role="status"><span class="spin" aria-hidden="true"></span>হিসাব আনা হচ্ছে…</div></div>
  </div>`;
  bindNotices();
  const again = () => vPosts(team);
  view.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { const [from, to] = presetRange(b.dataset.p); postRange = { from, to, preset: b.dataset.p, month: '' }; again(); }));
  $('#psMonth').onchange = (e) => {
    const m = e.target.value; if (!m) return;
    const end = monthEnd(m);
    postRange = { from: m + '-01', to: end > today ? today : end, preset: null, month: m }; again();
  };
  const onDate = () => {
    let from = $('#psFrom').value, to = $('#psTo').value;
    if (!from || !to) return;
    if (from > to) [from, to] = [to, from];
    if (to > today) to = today;
    if (from < addDays(to, -366)) from = addDays(to, -366);
    postRange = { from, to, preset: null, month: '' }; again();
  };
  $('#psFrom').onchange = onDate; $('#psTo').onchange = onDate;
  const us = $('#psUser');
  if (us) us.onchange = () => { postUser = us.value; again(); };
  bindBoard();
  loadPosts(team, r);
}

async function loadPosts(team, r) {
  const seq = ++postSeq;
  const [res, list] = await Promise.all([Live.postStats(r.from, r.to, team ? postUser : null),
    team && !memberCache ? Live.members.list() : Promise.resolve(null)]);
  if (list && list.data) { memberCache = list.data; if (seq === postSeq && $('#psUser')) { vPosts(team); return; } }
  const box = $('#psBody');
  if (seq !== postSeq || !box) return;
  if (res.error) { box.innerHTML = `<div class="panel panel-b muted-sm">${esc(res.error)}</div>`; return; }
  box.innerHTML = postsHTML(res.data, r, team);
  bindTips(box);
  box.querySelectorAll('[data-pick]').forEach((tr) => (tr.onclick = () => { postUser = tr.dataset.pick; vPosts(true); }));
  box.querySelectorAll('[data-open]').forEach((a) => a.addEventListener('click', () => { editingId = a.dataset.open; }));
}

function postsHTML(d, r, team) {
  const t = d.totals || {}, daily = d.daily || [], monthly = d.monthly || [], posts = d.posts || [], mem = d.members;
  const one = r.from === r.to;
  const span = one ? dayLabel(r.from) : `${dayLabel(r.from)} থেকে ${dayLabel(r.to)}`;
  const who = (id) => (memberCache || []).find((m) => m.id === id) || (mem || []).find((m) => m.id === id);
  const sel = team && postUser ? who(postUser) : null;
  const best = daily.reduce((a, b) => (b.posts > a.posts ? b : a), { posts: 0 });
  const nDays = daily.length || 1;
  const notes = [];
  if (!t.posts) notes.push(`${span}: কোনো পোস্ট হয়নি।`);
  else {
    notes.push(`${span}: ${team && !sel ? 'সব মেম্বার মিলে' : sel ? memberLabel(sel) : 'আপনি'} ${fmtNum(t.posts)}টি ফটোকার্ড বানিয়েছেন, ${fmtNum(t.published)}টি প্রকাশিত।`);
    const avg = t.posts / nDays;
    if (!one && best.posts) notes.push(`সবচেয়ে বেশি পোস্ট ${dayLabel(best.day)}, ${fmtNum(best.posts)}টি। ${bn(nDays)} দিনের মধ্যে ${fmtNum(t.days)} দিন পোস্ট হয়েছে${avg >= 0.1 ? `, দিনে গড়ে ${bn(avg.toFixed(1).replace(/\.0$/, ''))}টি` : ''}।`);
    if (t.views) notes.push(`এই পোস্টগুলো এখন পর্যন্ত ${fmtNum(t.views)} বার পড়া হয়েছে।`);
  }
  return `
    <div class="stats">
      <div class="panel stat"><div class="stat-l">পোস্ট</div><div class="stat-v num">${fmtNum(t.posts)}</div><div class="stat-c">${esc(span)}</div></div>
      <div class="panel stat"><div class="stat-l">প্রকাশিত</div><div class="stat-v num">${fmtNum(t.published)}</div><div class="stat-c">খসড়া ${fmtNum(t.drafts)}টি</div></div>
      <div class="panel stat"><div class="stat-l">পড়া হয়েছে</div><div class="stat-v num">${fmtNum(t.views)}</div><div class="stat-c">এই সময়ের পোস্টগুলো</div></div>
      <div class="panel stat"><div class="stat-l">সব মিলিয়ে</div><div class="stat-v num">${fmtNum(d.all_time)}</div><div class="stat-c">${team && !sel ? 'সাইটের মোট ফটোকার্ড' : 'শুরু থেকে মোট পোস্ট'}</div></div>
    </div>
    <section class="panel an-sum"><div class="panel-h"><h2>সারসংক্ষেপ</h2><span class="muted-sm">${esc(sel ? memberLabel(sel) : span)}</span></div>
      <ul class="panel-b">${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></section>
    <div class="an-grid">
      ${one ? '' : `<section class="panel"><div class="panel-h"><h2>দিন অনুযায়ী পোস্ট</h2><span class="muted-sm">${esc(span)}</span></div><div class="panel-b">
        ${barChart(daily, { label: (x) => dayLabel(x.day), value: (x) => x.posts, every: Math.ceil(daily.length / (matchMedia('(max-width: 820px)').matches ? 4 : 8)), caption: ['দিন', 'পোস্ট'],
          tip: (x) => `${dayLabel(x.day)}: ${fmtNum(x.posts)}টি পোস্ট` })}</div></section>`}
      <section class="panel"><div class="panel-h"><h2>মাস অনুযায়ী পোস্ট</h2><span class="muted-sm">শেষ ১২ মাস</span></div><div class="panel-b">
        ${barChart(monthly, { label: (x) => monLabel(x.month), value: (x) => x.posts, every: 2, caption: ['মাস', 'পোস্ট'],
          tip: (x) => `${monLabel(x.month)}: ${fmtNum(x.posts)}টি পোস্ট` })}</div></section>
    </div>
    ${mem ? `<section class="panel"><div class="panel-h"><h2>মেম্বার অনুযায়ী</h2><span class="muted-sm">সারিতে চাপলে সেই মেম্বারের হিসাব</span></div>
      <div class="tbl-scroll"><table class="tbl mem-tbl"><thead><tr><th>মেম্বার</th><th>পোস্ট</th><th class="hide-sm">প্রকাশিত</th><th class="hide-sm">যত দিন</th><th class="hide-sm">পড়া</th><th>শেষ পোস্ট</th></tr></thead><tbody>
      ${mem.map((m) => `<tr data-pick="${esc(m.id)}" tabindex="0"><td><div class="mem-who"><span class="mem-av">${esc(initial(m))}</span><span><b>${esc(memberLabel(m))}</b><small>${m.name ? esc(m.email) : roleName(m)}${m.active ? '' : ' · বন্ধ'}</small></span></div></td>
        <td class="num">${fmtNum(m.posts)}</td><td class="num hide-sm">${fmtNum(m.published)}</td><td class="num hide-sm">${fmtNum(m.days)}</td><td class="num hide-sm">${fmtNum(m.views)}</td>
        <td class="muted-sm num">${m.last_post ? fmtWhen(m.last_post) : '—'}</td></tr>`).join('')}
      ${d.others ? `<tr><td><span class="muted-sm">মুছে ফেলা মেম্বার বা অজানা</span></td><td class="num">${fmtNum(d.others)}</td><td class="hide-sm"></td><td class="hide-sm"></td><td class="hide-sm"></td><td></td></tr>` : ''}
      </tbody></table></div></section>` : ''}
    <section class="panel"><div class="panel-h"><h2>পোস্টের তালিকা</h2><span class="muted-sm">${posts.length >= 100 ? 'শেষ ১০০টি' : `${fmtNum(posts.length)}টি`}, নতুন আগে</span></div>
      ${posts.length ? `<div class="tbl-scroll"><table class="tbl post-tbl"><thead><tr><th>কখন</th><th>শিরোনাম</th>${team && !postUser ? '<th class="hide-sm">মেম্বার</th>' : ''}<th class="hide-sm">বিভাগ</th><th class="hide-sm">পড়া</th><th>অবস্থা</th></tr></thead><tbody>
      ${posts.map((x) => `<tr><td class="muted-sm num nowrap">${fmtWhen(x.at)}</td>
        <td><a class="h" href="#admin-edit" data-open="${esc(x.id)}">${esc(x.headline)}</a></td>
        ${team && !postUser ? `<td class="hide-sm muted-sm">${esc(memberLabel(who(x.by)) || 'অজানা')}</td>` : ''}
        <td class="hide-sm"><span class="cat">${esc(x.category)}</span></td><td class="num hide-sm">${fmtNum(x.views)}</td>
        <td><span class="status ${x.status === 'published' ? 'pub' : 'draft'}">${x.status === 'published' ? 'প্রকাশিত' : 'খসড়া'}</span></td></tr>`).join('')}
      </tbody></table></div>` : '<p class="panel-b muted-sm">এই সময়ে কোনো পোস্ট নেই</p>'}
    </section>
    <p class="muted-sm an-note">দিন ধরা হয় ফটোকার্ড প্রথম সেভ করার সময় থেকে, বাংলাদেশ সময়ে। খসড়াও পোস্ট হিসেবে গোনা হয়।</p>`;
}

// ---------- মেম্বার যোগ ও বদল (শুধু সুপার অ্যাডমিন) ----------
async function vMembers() {
  editorOpen = true;
  view.innerHTML = notices() + `<div class="mem-page">
    <form class="panel panel-b form" id="mAdd" autocomplete="off">
      <div class="pf-head"><h2 class="panel-t">${icon('user-plus', 18)}নতুন মেম্বার</h2><p class="muted-sm">ইমেইল আর পাসওয়ার্ড আপনি বসিয়ে দিন, মেম্বারকে জানিয়ে দিন। পরে মেম্বার নিজে পাসওয়ার্ড বদলাতে পারবেন।</p></div>
      <div class="row2">
        <div class="field"><label for="maName">নাম</label><input class="input" id="maName" name="name" maxlength="80" placeholder="যেমন রাকিব হাসান"></div>
        <div class="field"><label for="maEmail">ইমেইল</label><input class="input" type="email" id="maEmail" name="email" required autocomplete="off" spellcheck="false"></div>
      </div>
      ${pwField('maPw', 'পাসওয়ার্ড <span class="hint">কমপক্ষে ৫ অক্ষর</span>', 'new-password', 'required minlength="5"')}
      <fieldset class="perm-set"><legend>কী কী করতে পারবেন</legend>${permBoxes('perm', ['cards'])}</fieldset>
      <p class="login-err" id="maErr" role="alert" hidden></p>
      <div class="actions"><span></span><button class="btn btn-accent">${icon('user-plus', 16)}মেম্বার যোগ করুন</button></div>
    </form>
    <section class="panel"><div class="panel-h"><h2>সব মেম্বার</h2><a class="btn btn-sm" href="#admin-team">${icon('chart-column', 16)}পোস্টের হিসাব</a></div>
      <div id="mList"><div class="panel-b gate-wait" role="status"><span class="spin" aria-hidden="true"></span>আনা হচ্ছে…</div></div></section>
  </div>`;
  bindNotices();
  const f = $('#mAdd');
  bindEyes(f);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const err = $('#maErr'), btn = $('.btn-accent', f), el = f.elements;
    const fail = (m) => { err.textContent = m; err.hidden = false; };
    err.hidden = true;
    const email = el.email.value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('ইমেইল ঠিক নেই');
    if (el.maPw.value.length < 5) return fail('পাসওয়ার্ড কমপক্ষে ৫ অক্ষরের হতে হবে');
    const perms = [...f.querySelectorAll('input[name=perm]:checked')].map((x) => x.value);
    btn.disabled = true;
    const res = await Live.members.create({ email, password: el.maPw.value, name: el.name.value.trim(), perms });
    btn.disabled = false;
    if (res.error) return fail(res.error);
    toast(`${el.name.value.trim() || email} যোগ হয়েছেন`);
    f.reset(); f.querySelector('input[value=cards]').checked = true;
    memberCache = null; loadMembers();
  };
  loadMembers();
}

async function loadMembers() {
  const res = await Live.members.list();
  const box = $('#mList');
  if (!box) return;
  if (res.error) { box.innerHTML = `<p class="panel-b muted-sm">${esc(res.error)}</p>`; return; }
  const list = memberCache = res.data || [];
  box.innerHTML = `<ul class="mem-list">${list.map((m) => `<li class="mem${m.active ? '' : ' off'}" data-id="${esc(m.id)}">
    <div class="mem-row">
      <div class="mem-who"><span class="mem-av">${esc(initial(m))}</span><span><b>${esc(memberLabel(m))}</b><small>${m.name ? esc(m.email) + ' · ' : ''}${roleName(m)}${m.active ? '' : ' · <span class="off-tag">বন্ধ</span>'}</small></span></div>
      <div class="mem-meta muted-sm"><span><b class="num">${fmtNum(m.posts)}</b> পোস্ট</span><span>শেষ লগইন ${m.last_sign_in ? dhakaWhen(m.last_sign_in) : 'হয়নি'}</span></div>
      ${m.role === 'super' ? '' : `<div class="mem-act">
        <button type="button" class="btn btn-ghost btn-sm" data-edit-m>${icon('pencil', 16)}<span class="hide-sm">সম্পাদনা</span></button>
        <button type="button" class="btn btn-ghost btn-sm" data-pw-m>${icon('key-round', 16)}<span class="hide-sm">পাসওয়ার্ড</span></button>
        <button type="button" class="btn btn-ghost btn-sm del-m" data-del-m aria-label="${esc(memberLabel(m))} কে মুছে ফেলুন">${icon('trash-2', 16)}<span class="hide-sm">মুছুন</span></button></div>`}
    </div>
    <div class="pchips">${permChips(m)}</div>
    <div class="mem-form" hidden></div>
  </li>`).join('')}</ul>`;
  box.querySelectorAll('li.mem').forEach((li) => {
    const m = list.find((x) => x.id === li.dataset.id), slot = $('.mem-form', li);
    const open = (html, bind) => { const same = !slot.hidden && slot.dataset.k === html.slice(0, 40); slot.hidden = same; slot.dataset.k = html.slice(0, 40); if (same) return; slot.innerHTML = html; bind(); };
    const ed = $('[data-edit-m]', li), pw = $('[data-pw-m]', li), del = $('[data-del-m]', li);
    if (ed) ed.onclick = () => open(`<form class="form" data-f="edit">
        <div class="field"><label for="en-${m.id}">নাম</label><input class="input" id="en-${m.id}" name="name" maxlength="80" value="${esc(m.name)}"></div>
        <fieldset class="perm-set"><legend>অনুমতি</legend>${permBoxes('perm', m.perms || [])}</fieldset>
        <label class="perm perm-active"><input type="checkbox" name="active"${m.active ? ' checked' : ''}><span><b>অ্যাকাউন্ট চালু</b><small>বন্ধ করলে আর প্যানেলে ঢুকতে পারবেন না, পোস্টগুলো সাইটে থাকবে</small></span></label>
        <div class="actions"><button type="button" class="btn btn-ghost" data-cancel>বাতিল</button><button class="btn btn-accent">সেভ করুন</button></div></form>`, () => {
      const f = $('form', slot);
      $('[data-cancel]', f).onclick = () => (slot.hidden = true);
      f.onsubmit = async (e) => {
        e.preventDefault();
        const perms = [...f.querySelectorAll('input[name=perm]:checked')].map((x) => x.value);
        $('.btn-accent', f).disabled = true;
        const res = await Live.members.update(m.id, { name: f.elements.name.value.trim(), perms, active: f.elements.active.checked });
        if (res.error) { toast(res.error); $('.btn-accent', f).disabled = false; return; }
        toast('সেভ হয়েছে'); loadMembers();
      };
    });
    if (pw) pw.onclick = () => open(`<form class="form" data-f="pw" autocomplete="off">
        <input type="text" value="${esc(m.email)}" autocomplete="username" hidden>
        ${pwField('np-' + m.id, `${esc(memberLabel(m))} এর নতুন পাসওয়ার্ড <span class="hint">কমপক্ষে ৫ অক্ষর</span>`, 'new-password', 'required minlength="5"')}
        <div class="actions"><button type="button" class="btn btn-ghost" data-cancel>বাতিল</button><button class="btn btn-accent">পাসওয়ার্ড বসান</button></div></form>`, () => {
      const f = $('form', slot), inp = $('input[type=password]', f);
      bindEyes(f); inp.focus();
      $('[data-cancel]', f).onclick = () => (slot.hidden = true);
      f.onsubmit = async (e) => {
        e.preventDefault();
        if (inp.value.length < 5) { toast('পাসওয়ার্ড কমপক্ষে ৫ অক্ষরের হতে হবে'); return; }
        const res = await Live.members.password(m.id, inp.value);
        if (res.error) { toast(res.error); return; }
        toast('নতুন পাসওয়ার্ড বসেছে'); slot.hidden = true;
      };
    });
    if (del) del.onclick = async () => {
      const yes = await confirmDialog({ title: 'মেম্বার মুছে ফেলবেন?',
        body: `<b>${esc(memberLabel(m))}</b>${m.name ? ` (${esc(m.email)})` : ''} এর অ্যাকাউন্ট পুরোপুরি মুছে যাবে, আর এই ইমেইল দিয়ে প্যানেলে ঢোকা যাবে না। তার বানানো ${bn(m.posts || 0)}টি ফটোকার্ড সাইটে থেকে যাবে। এটা ফেরানো যায় না; সাময়িকভাবে আটকাতে চাইলে সম্পাদনা থেকে অ্যাকাউন্ট বন্ধ করুন।`,
        ok: 'হ্যাঁ, মুছে ফেলুন' });
      if (!yes) return;
      del.disabled = true;
      const res = await Live.members.remove(m.id);
      del.disabled = false;
      if (res.error) { toast(res.error); return; }
      toast(`${memberLabel(m)} মুছে ফেলা হয়েছে`); memberCache = null; loadMembers();
    };
  });
}

function vDenied() {
  view.innerHTML = `<div class="panel panel-b denied">${icon('lock', 20)}<div><h2 class="panel-t">এই পাতার অনুমতি নেই</h2><p class="muted-sm">দরকার হলে সুপার অ্যাডমিনকে অনুমতি দিতে বলুন।</p></div><a class="btn btn-sm" href="#admin">ড্যাশবোর্ডে ফিরুন</a></div>`;
}

const gateBrand = () => `<a class="gate-brand" href="/" aria-label="সাইটে ফিরুন">${$('.brand-mark').outerHTML}<span class="brand-word">${esc(S.settings.name)}<b>${esc(S.settings.suffix)}</b></span></a>`;
function vGateWait() {
  view.innerHTML = `<div class="login">${gateBrand()}<div class="panel panel-b gate-wait" role="status"><span class="spin" aria-hidden="true"></span>যাচাই হচ্ছে…</div></div>`;
}
function vLogin() {
  editorOpen = true; // লেখার সময় লাইভ আপডেটে ফর্ম মুছে না যায়
  view.innerHTML = `<div class="login">${gateBrand()}<form class="panel panel-b form" id="lg" autocomplete="on">
    <div class="login-head"><span class="login-ic">${icon('lock', 20)}</span><div><h2 class="login-t">অ্যাডমিন প্যানেল</h2><p class="muted-sm">ইমেইল আর পাসওয়ার্ড দিয়ে ঢুকুন</p></div></div>
    <div class="field"><label for="le">ইমেইল</label><input class="input" type="email" id="le" name="email" autocomplete="username" inputmode="email" spellcheck="false" required></div>
    <div class="field"><label for="lp">পাসওয়ার্ড</label>
      <div class="pw"><input class="input" type="password" id="lp" name="password" autocomplete="current-password" required>
      <button type="button" class="pw-eye" aria-label="পাসওয়ার্ড দেখুন" data-eye="lp">${icon('eye', 16)}</button></div></div>
    <p class="login-err" id="lerr" role="alert" hidden></p>
    <button class="btn btn-accent login-btn">ঢুকুন</button>
  </form><a class="gate-back muted-sm" href="/">← সাইটে ফিরুন</a></div>`;
  const f = $('#lg');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('.login-btn', f), err = $('#lerr');
    btn.disabled = true; btn.textContent = 'যাচাই হচ্ছে…'; err.hidden = true;
    const msg = await Live.signIn(f.email.value, f.password.value);
    // লগআউট হলে ফর্ম নতুন করে আঁকা হয়, তাই এখনকার ফর্মেই ভুলটা দেখাই
    const cur = $('#lg');
    if (msg && cur) {
      const ce = $('#lerr', cur), cb = $('.login-btn', cur);
      ce.textContent = msg; ce.hidden = false; cb.disabled = false; cb.textContent = 'ঢুকুন';
      if (cur !== f) cur.email.value = f.email.value;
      cur.password.select();
    }
    // আগের জনের খোলা পাতা এই মেম্বারের অনুমতিতে না পড়লে ড্যাশবোর্ড
    else if (!msg && isAdmin() && !allowed(route())) location.hash = '#admin';
  };
  bindEyes(f);
  setTimeout(() => $('#le')?.focus(), 0);
}

// সাইডবারে শুধু যে পাতার অনুমতি আছে; নিচে কে লগইন করা
function sideNav() {
  document.querySelectorAll('.side-nav a[data-view]').forEach((a) => (a.hidden = !allowed(a.dataset.view)));
  document.querySelectorAll('.side-nav').forEach((n) => { const lb = n.previousElementSibling; if (lb && lb.classList.contains('side-label')) lb.hidden = ![...n.children].some((a) => !a.hidden); });
  $('.new-btn').hidden = !allowed('admin-new');
  $('#navCount').textContent = bn(myCards().length);
  $('#navCardsT').textContent = !sbMode() || can('cards_all') ? 'সব ফটোকার্ড' : 'আমার ফটোকার্ড';
  const m = S.me;
  const sup = sbMode() && S.user;
  $('#who').textContent = sup ? memberLabel(m) || S.user.email : 'ডেস্ক সম্পাদক';
  $('#whoAv').textContent = sup ? initial(m || { email: S.user.email }) : 'ডে';
  $('#whoSub').textContent = sup ? (S.canWrite ? roleName(m) : 'অনুমতি নেই') : S.mode === 'local' ? 'ডেমো মোড' : S.canWrite ? 'এডিটর' : 'শুধু দেখা';
  $('.brand-role').textContent = sup && m && m.role !== 'super' ? 'মেম্বার' : 'অ্যাডমিন';
}
function adminRender(name) {
  applyBrand();
  // লগইন না করা পর্যন্ত, বা লগইন আছে কি না জানার আগে, শুধু লগইনের পর্দা; ড্যাশবোর্ডের কিছুই নয়
  const gate = S.needsLogin || S.mode === 'loading';
  $('#shell').classList.toggle('gate', gate);
  if (gate && !S.needsLogin) { vGateWait(); return; }
  if (S.needsLogin) {
    vLogin();
    $('#barTitle').textContent = 'অ্যাডমিন লগইন';
    $('#whoSub').textContent = 'লগইন করা নেই';
    $('#logout').hidden = true;
    return;
  }
  // সুপার অ্যাডমিনের ড্যাশবোর্ডে পুরো সাইট, মেম্বারের ড্যাশবোর্ডে নিজের পোস্ট
  const home = isSuper() ? vDashboard : () => vPosts(false);
  const views = { 'admin': home, 'admin-new': () => vEditor(), 'admin-edit': () => (editingId ? vEditor(editingId) : vCards()),
    'admin-cards': vCards, 'admin-ticker': vTicker, 'admin-cats': vCats, 'admin-lead': vLead, 'admin-video': vVideo, 'admin-site': vSite, 'admin-stats': vStats,
    'admin-account': vAccount, 'admin-members': vMembers, 'admin-team': () => vPosts(true) };
  if (views[name] && !allowed(name)) vDenied(); else (views[name] || home)();
  $('#barTitle').textContent = TITLES[name] || TITLES.admin;
  sideNav();
  $('#barDate').textContent = bnDate(null, true);
  $('#logout').hidden = !(S.mode === 'supabase' && S.user);
  const active = name === 'admin-edit' || name === 'admin-new' ? 'admin-cards' : views[name] ? name : 'admin';
  document.querySelectorAll('.side-nav a[data-view]').forEach((a) => a.classList.toggle('active', a.dataset.view === active));
}

/* ================= রাউটার ================= */
// সাইট: /, /section/<slug>, /news/<id>। অ্যাডমিন: /admin, ভেতরের পাতা হ্যাশে (/admin#admin-cards)
// পুরোনো হ্যাশ লিংক (/#news-c1, /#section-sports, /#admin) নতুন ঠিকানায় যায়
(() => {
  const h = location.hash.slice(1);
  if (location.pathname !== '/') return;
  if (h.startsWith('news-') || h.startsWith('section-')) hydrating = false; // সার্ভার প্রচ্ছদ পাঠিয়েছে, দেখাতে হবে অন্য পাতা
  if (h === 'admin' || h.startsWith('admin-')) location.replace('/admin#' + h);
  else if (h.startsWith('news-')) history.replaceState(null, '', View.path.news(h.slice(5)));
  else if (h.startsWith('section-')) history.replaceState(null, '', View.path.section(h.slice(8)));
  else if (h === 'home') history.replaceState(null, '', '/');
})();
const isAdmin = () => /^\/admin\/?$/.test(location.pathname);
const route = () => (isAdmin() ? location.hash.slice(1) || 'admin' : location.hash.slice(1));
const ANCHORS = ['cards', 'video', 'lead'];
function go(scroll = true) {
  S = Live.state();
  const adm = isAdmin();
  $('#site').hidden = adm;
  $('#shell').hidden = !adm;
  editorOpen = false;
  chrome();
  if (adm) { readerFlush(false); reader.key = null; document.title = `অ্যাডমিন · ${S.settings.name}${S.settings.suffix}`; Live.ensureFull(); adminRender(route()); $('#side').classList.remove('open'); window.scrollTo(0, 0); return; }
  siteRender();
  if (!scroll) return;
  // প্রচ্ছদের ভেতরের অংশে গেলে সেখানে স্ক্রল, অন্য পাতায় উপরে
  const anchor = location.pathname === '/' && ANCHORS.includes(route()) && document.getElementById(route());
  if (anchor) requestAnimationFrame(() => anchor.scrollIntoView());
  else window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => go());
window.addEventListener('popstate', () => go());
// সাইটের ভেতরের লিংকে পুরো পাতা লোড না করে History API দিয়ে যাই
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="/"]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || /^\/(admin|api)(\/|$)/.test(url.pathname) || /\.[a-z0-9]+$/i.test(url.pathname) || isAdmin()) return; // ফাইল (feed.xml ইত্যাদি) সরাসরি খোলে
  e.preventDefault();
  if (url.pathname === location.pathname && url.hash) {
    history.pushState(null, '', url.pathname + url.hash);
    const el = document.getElementById(url.hash.slice(1));
    if (el) el.scrollIntoView(); else go();
    return;
  }
  history.pushState(null, '', url.pathname + url.search + url.hash);
  go();
});
$('#logout').onclick = () => Live.signOut();
$('#sideToggle').onclick = (e) => { e.stopPropagation(); $('#side').classList.toggle('open'); };
document.addEventListener('click', (e) => { if (!e.target.closest('#side')) $('#side').classList.remove('open'); });

paintIcons();
go(!window.__NC_DATA__);
let lastPerm = '', first = true;
Live.subscribe((st) => {
  S = st;
  if (first) { first = false; return; } // go() এইমাত্র এই অবস্থাই এঁকেছে
  chrome();
  if (isAdmin()) {
    window.ncFontsNow?.(); // অ্যাডমিনের ফটোকার্ড প্রিভিউ আর ডাউনলোডে আসল ফন্ট লাগে
    // এডিটর খোলা থাকলে লেখা হারাবে না, শুধু সংখ্যা আপডেট
    // এডিটর খোলা থাকলে শুধু অনুমতি বা লোডিং অবস্থা বদলালে নতুন করে আঁকে
    const perm = S.mode + ':' + S.canWrite + ':' + (S.user ? S.user.email : '') + ':' + JSON.stringify(S.me);
    if ($('#board')) refreshBoard();
    if (editorOpen && perm === lastPerm) { $('#navCount').textContent = bn(myCards().length); return; }
    lastPerm = perm;
    const y = window.scrollY;
    adminRender(route());
    window.scrollTo(0, y);
  } else siteRender();
});
Live.init();
})();
