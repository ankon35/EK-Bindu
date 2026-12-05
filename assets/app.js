(() => {
const $ = (s, r = document) => r.querySelector(s);
let S = Live.state();

/* ---------- সাধারণ ---------- */
let toastTimer;
function toast(msg, siteLink) {
  const t = $('#toast');
  t.innerHTML = icon('check', 16) + `<span>${esc(msg)}</span>` + (siteLink ? `<a href="#cards">সাইটে দেখুন</a>` : '');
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

function chrome() {
  const s = S.settings;
  document.querySelectorAll('.b-name').forEach((e) => (e.textContent = s.name));
  document.querySelectorAll('.b-suf').forEach((e) => (e.textContent = s.suffix));
  document.title = `${s.name}${s.suffix} · ফটোকার্ড, প্রধান সংবাদ ও ভিডিও`;
}

/* ================= মূল সাইট ================= */
const SECTIONS = { national: 'জাতীয়', politics: 'রাজনীতি', economy: 'অর্থনীতি', sports: 'খেলাধুলা', international: 'আন্তর্জাতিক', entertainment: 'বিনোদন', technology: 'প্রযুক্তি', quote: 'উক্তি' };
const slugOf = (cat) => Object.keys(SECTIONS).find((k) => SECTIONS[k] === cat);
const byDate = (a, b) => ((b.date || '') + b.id).localeCompare((a.date || '') + a.id);
let filter = 'সব';
const published = () => S.cards.filter((c) => c.status === 'published').sort(byDate);
const frameOf = (c) => (FRAMES[c.frame] || FRAMES.crimson).color;
const paras = (t) => String(t || '').split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);

// বিভাগের সারি স্ক্রিনে না ধরলে দুই পাশে তীর; যেদিকে আর কিছু নেই সেদিকের তীর লুকায়
const catEl = $('#catnav');
function catArrows(reveal) {
  if (reveal) {
    const on = catEl.querySelector('[aria-current="page"]');
    if (on && (on.offsetLeft < catEl.scrollLeft || on.offsetLeft + on.offsetWidth > catEl.scrollLeft + catEl.clientWidth)) {
      catEl.scrollLeft = on.offsetLeft - (catEl.clientWidth - on.offsetWidth) / 2;
    }
  }
  const max = catEl.scrollWidth - catEl.clientWidth;
  $('#catPrev').hidden = catEl.scrollLeft <= 2;
  $('#catNext').hidden = catEl.scrollLeft >= max - 2;
}
catEl.addEventListener('scroll', () => catArrows(), { passive: true });
window.addEventListener('resize', () => catArrows());
document.fonts?.ready.then(() => catArrows(true)); // বাংলা ফন্ট এলে লেখা চওড়া হয়, তাই আবার মাপি
$('#catPrev').onclick = () => catEl.scrollBy({ left: -catEl.clientWidth * 0.7, behavior: 'smooth' });
$('#catNext').onclick = () => catEl.scrollBy({ left: catEl.clientWidth * 0.7, behavior: 'smooth' });

function siteChrome(page, slug) {
  const s = S.settings;
  $('#today').textContent = bnDate(null, true);
  $('#loc').textContent = s.location + ', বাংলাদেশ';
  $('#brandAbout').textContent = s.about;
  $('#footAbout').textContent = s.about;
  $('#year').textContent = bn(new Date().getFullYear());
  $('#top').setAttribute('aria-busy', String(loading()));
  $('#ticker').classList.toggle('is-sk', loading());
  if (loading()) $('#ticker').innerHTML = skl(46) + skl(30);
  else {
    const items = S.ticker.map((t) => `<span>${esc(t)}</span>`).join('');
    $('#ticker').innerHTML = items + items;
  }
  const links = [['home', 'প্রচ্ছদ'], ...Object.entries(SECTIONS).map(([k, v]) => ['section-' + k, v]), ['video', 'ভিডিও']];
  const cur = page === 'section' ? 'section-' + slug : page === 'home' ? 'home' : '';
  $('#catnav').innerHTML = links.map(([h, t]) => `<a href="#${h}" ${h === cur ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  catArrows(true);
  $('#footCats').innerHTML = Object.entries(SECTIONS).map(([k, v]) => `<a href="#section-${k}">${v}</a>`).join('');
}

/* স্কেলেটন: ডেটা আসার আগে আসল লেআউটের মাপে ধূসর ব্লক */
const loading = () => S.mode === 'loading';
const skl = (w, cls = 'sk-line') => `<span class="sk ${cls}" style="width:${w}%"></span>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const SK = {
  lead: () => `<div class="lead-link" aria-hidden="true"><div class="lead-media sk"></div>
    <div class="lead-body sk-stack">${skl(28)}${skl(96, 'sk-title')}${skl(64, 'sk-title')}${skl(100)}${skl(82)}</div></div>`,
  latest: () => times(5, (i) => `<li aria-hidden="true"><a><span class="sk-stack">${skl(22)}${skl(100)}${skl([70, 85, 60, 78, 66][i])}</span><span class="thumb sk"></span></a></li>`),
  most: () => times(5, (i) => `<li aria-hidden="true"><a><span class="sk sk-rank"></span><span class="sk-stack">${skl(100)}${skl([62, 74, 55, 80, 68][i])}</span></a></li>`),
  videos: () => times(3, (i) => `<div class="vcard" aria-hidden="true"><span class="vtile sk"></span><span class="sk-stack sk-vt">${skl(94)}${skl([58, 72, 50][i])}</span></div>`),
  cards: (n) => times(n, () => `<div class="pc" aria-hidden="true"><span class="pc-img sk"></span><div class="pc-foot">${skl(28)}</div></div>`),
  filters: () => times(4, (i) => `<span class="sk sk-pill" style="width:${[40, 64, 72, 56][i]}px"></span>`),
  story: () => `<div aria-hidden="true"><div class="crumbs">${skl(14)}</div><div class="story-grid story"><div>
      <div class="sk-stack sk-h1">${skl(98, 'sk-h')}${skl(72, 'sk-h')}</div>
      <div class="sk-stack sk-by">${skl(36)}</div>
      <figure><span class="sk sk-fig"></span></figure>
      <div class="story-body sk-stack sk-body">${skl(100)}${skl(96)}${skl(88)}${skl(100)}${skl(92)}${skl(60)}</div></div>
      <aside class="story-side"><div><div class="col-head">${skl(40, 'sk-line')}</div><span class="sk sk-square"></span></div></aside></div></div>`,
};

const IMG_IN = `onload="this.classList.add('in')" onerror="this.classList.add('in','bad')"`;
function thumbHTML(c) {
  const img = safeImg(c.image);
  if (img) return `<span class="thumb"><img src="${esc(img)}" alt="" loading="lazy" ${IMG_IN}></span>`;
  const quote = c.category === 'উক্তি' || /^[“"]/.test(c.headline || '');
  const ink = c.frame === 'amber' ? '#1a1206' : '#fff';
  return `<span class="thumb text${quote ? '' : ' cat'}" style="background:${frameOf(c)};color:${ink}">${quote ? '“' : esc(c.category)}</span>`;
}

function cardHTML(c) {
  return `
    <article class="pc" data-id="${esc(c.id)}">
      <a class="pc-img" href="#news-${esc(c.id)}" aria-label="${esc(c.headline)}"><canvas></canvas></a>
      <div class="pc-foot">
        <span class="shares num">${bnCount(c.shares || 0)} শেয়ার</span>
        <button class="btn btn-ghost btn-sm icon-btn" data-copy aria-label="শিরোনাম কপি" title="শিরোনাম কপি">${icon('copy', 16)}</button>
        ${Live.canDownload() ? `<button class="btn btn-ghost btn-sm icon-btn" data-dl aria-label="ফটোকার্ড ডাউনলোড" title="ফটোকার্ড ডাউনলোড">${icon('download', 16)}</button>` : ''}
      </div>
    </article>`;
}
// ছবি লোড হয়ে ক্যানভাসে আঁকা শেষ না হওয়া পর্যন্ত ঝিলমিল
function drawCard(canvas, card) {
  const box = canvas.parentElement;
  box.classList.add('sk');
  Promise.resolve(renderCard(canvas, card, S.settings)).finally(() => box.classList.remove('sk'));
}
function fillGrid(grid, list, emptyText) {
  if (loading()) { grid.innerHTML = SK.cards(grid.id === 'cardGrid' ? 8 : 4); return; }
  if (!list.length) { grid.innerHTML = `<div class="empty">${S.mode === 'error' ? esc(S.error || 'ডেটা আনা যায়নি') : S.mode === 'slow' ? 'ডেটা এখনো পৌঁছায়নি, একটু পরে দেখুন' : emptyText}</div>`; return; }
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
  else Live.download(art.querySelector('canvas'), 'photocard-' + card.id);
});

/* প্রচ্ছদ */
function renderHome() {
  renderFilters();
  renderCards();
  if (loading()) {
    $('#leadStory').innerHTML = SK.lead();
    $('#latestList').innerHTML = SK.latest();
    $('#mostRead').innerHTML = SK.most();
    $('#videoGrid').innerHTML = SK.videos();
    return;
  }
  const l = S.lead;
  if (l) {
    const img = safeImg(l.image);
    $('#leadStory').innerHTML = `
      <a class="lead-link" href="#news-lead">
        <div class="lead-media">${img ? `<img src="${esc(img)}" alt="" ${IMG_IN}>` : ''}</div>
        <div class="lead-body">
          <div class="kicker"><b>${esc(l.category)}</b>${l.label ? `<span>${esc(l.label)}</span>` : ''}<span>আপডেট ${esc(l.updated)}</span></div>
          <h1>${esc(l.title)}</h1>
          <p>${esc(l.summary)}</p>
        </div>
      </a>`;
  } else $('#leadStory').innerHTML = '';
  const pub = published();
  $('#latestList').innerHTML = pub.slice(0, 5).map((c) => `
    <li><a href="#news-${esc(c.id)}">
      <span><span class="l-cat">${esc(c.category)}</span><span class="l-head">${esc(c.headline)}</span><span class="l-date num">${bnDate(c.date)}</span></span>
      ${thumbHTML(c)}
    </a></li>`).join('') || '<li class="muted-sm">এখনো কিছু প্রকাশ হয়নি</li>';
  $('#mostRead').innerHTML = [...pub].sort((a, b) => (b.shares || 0) - (a.shares || 0)).slice(0, 5).map((c, i) => `
    <li><a href="#news-${esc(c.id)}"><span class="rank num">${bn(i + 1)}</span>
      <span><span class="l-head">${esc(c.headline)}</span><span class="l-date num">${esc(c.category)} · ${bnCount(c.shares || 0)} শেয়ার</span></span>
    </a></li>`).join('');
  $('#videoGrid').innerHTML = S.videos.slice(0, 6).map((v) => `
    <a class="vcard" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.yt)}" target="_blank" rel="noopener">
      <span class="vtile">
        <img src="https://i.ytimg.com/vi/${encodeURIComponent(v.yt)}/mqdefault.jpg" alt="" loading="lazy" onload="this.classList.add('in')" onerror="this.remove()">
        <span class="vplay">${icon('circle-play', 24)}</span>
        ${v.dur ? `<span class="dur num">${esc(v.dur)}</span>` : ''}
      </span>
      <span class="vtitle">${esc(v.title)}</span>
    </a>`).join('');
}
function renderFilters() {
  if (loading()) { $('#filters').innerHTML = SK.filters(); return; }
  const cats = ['সব', ...new Set(published().map((c) => c.category))];
  if (!cats.includes(filter)) filter = 'সব';
  $('#filters').innerHTML = cats.map((c) => `<button role="tab" aria-selected="${c === filter}" data-cat="${esc(c)}">${esc(c === 'সব' ? 'সব' : c)}</button>`).join('');
}
function renderCards() {
  const list = published().filter((c) => filter === 'সব' || c.category === filter);
  $('#cardCount').textContent = S.mode === 'loading' ? '' : bn(list.length) + 'টি';
  fillGrid($('#cardGrid'), list.slice(0, 12), 'এখনো কোনো ফটোকার্ড প্রকাশ হয়নি');
}
$('#filters').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  filter = b.dataset.cat;
  renderFilters(); renderCards();
};

/* বিভাগ পাতা */
function renderSection(slug) {
  const cat = SECTIONS[slug];
  const list = published().filter((c) => c.category === cat);
  $('#secCrumb').textContent = cat || 'বিভাগ';
  $('#secTitle').textContent = cat || 'বিভাগ পাওয়া যায়নি';
  $('#secCount').textContent = S.mode === 'loading' ? '' : bn(list.length) + 'টি সংবাদ';
  fillGrid($('#secGrid'), list, 'এই বিভাগে এখনো কোনো সংবাদ প্রকাশ হয়নি');
}

/* সংবাদ পাতা */
function renderNews(id) {
  const box = $('#story');
  if (loading()) { box.innerHTML = SK.story(); return; }
  const isLead = id === 'lead';
  const card = isLead ? null : S.cards.find((c) => c.id === id && c.status === 'published');
  const l = S.lead;
  if (!card && !(isLead && l)) {
    box.innerHTML = `<div class="empty">সংবাদটি পাওয়া যায়নি। <a href="#home">প্রচ্ছদে ফিরুন</a></div>`;
    return;
  }
  const d = isLead
    ? { cat: l.category, title: l.title, by: l.author, when: 'আপডেট ' + l.updated, img: safeImg(l.image), body: l.body, lede: l.summary }
    : { cat: card.category, title: card.headline, by: card.tagline, when: bnDate(card.date), img: safeImg(card.image), body: card.body, lede: '' };
  const slug = slugOf(d.cat);
  const related = published().filter((c) => c.id !== id && (isLead || c.category === d.cat)).slice(0, 4);
  const more = related.length ? related : published().filter((c) => c.id !== id).slice(0, 4);
  const body = [...(d.lede ? [`<p class="lede">${esc(d.lede)}</p>`] : []), ...paras(d.body).map((p) => `<p>${esc(p)}</p>`)].join('');
  box.innerHTML = `
    <nav class="crumbs"><a href="#home">প্রচ্ছদ</a><span aria-hidden="true">/</span>${slug ? `<a href="#section-${slug}">${esc(d.cat)}</a>` : `<span>${esc(d.cat)}</span>`}</nav>
    <div class="story-grid story">
      <article ${card ? `data-id="${esc(card.id)}"` : ''}>
        <h1>${esc(d.title)}</h1>
        <div class="byline">
          ${d.by ? `<span>${esc(d.by)}</span>` : ''}<span class="num">${esc(d.when)}</span>
          ${card ? `<span class="num">${bnCount(card.shares || 0)} শেয়ার</span>` : ''}
          <span class="actions"><button class="btn btn-ghost btn-sm" data-copy-title>${icon('copy', 16)}শিরোনাম কপি</button></span>
        </div>
        ${d.img ? `<figure><img src="${esc(d.img)}" alt="" ${IMG_IN}></figure>` : ''}
        <div class="story-body">${body || '<p class="story-note">এই সংবাদের বিস্তারিত শিগগিরই যোগ হবে।</p>'}</div>
      </article>
      <aside class="story-side">
        ${card ? `<div class="side-card" data-id="${esc(card.id)}">
          <div class="col-head"><h2>ফটোকার্ড</h2></div>
          <canvas></canvas>
          ${Live.canDownload() ? `<button class="btn" data-dl>${icon('download', 16)}PNG ডাউনলোড</button>` : ''}
        </div>` : ''}
        <div>
          <div class="col-head"><h2>${related.length && !isLead ? 'এই বিভাগের আরও' : 'আরও পড়ুন'}</h2></div>
          <ol class="rel-list">${more.map((c) => `<li><a href="#news-${esc(c.id)}"><span class="l-cat">${esc(c.category)}</span><span class="l-head">${esc(c.headline)}</span></a></li>`).join('')}</ol>
        </div>
      </aside>
    </div>`;
  if (card) drawCard($('.side-card canvas', box), card);
  $('[data-copy-title]', box).onclick = (e) => copyText(d.title, e.currentTarget);
  document.title = `${d.title} · ${S.settings.name}${S.settings.suffix}`;
}

function sitePage() {
  const h = route();
  if (h.startsWith('news-')) return ['news', h.slice(5)];
  if (h.startsWith('section-')) return ['section', h.slice(8)];
  return ['home', h];
}
function siteRender() {
  const [page, arg] = sitePage();
  siteChrome(page, arg);
  $('#pageHome').hidden = page !== 'home';
  $('#pageSection').hidden = page !== 'section';
  $('#pageNews').hidden = page !== 'news';
  if (page === 'home') renderHome();
  if (page === 'section') renderSection(arg);
  if (page === 'news') renderNews(arg);
}

/* ================= অ্যাডমিন ================= */
const view = $('#view');
const TITLES = {
  'admin': 'ড্যাশবোর্ড', 'admin-new': 'নতুন ফটোকার্ড', 'admin-edit': 'ফটোকার্ড সম্পাদনা', 'admin-cards': 'সব ফটোকার্ড',
  'admin-ticker': 'ব্রেকিং টিকার', 'admin-lead': 'প্রধান সংবাদ', 'admin-video': 'ভিডিও', 'admin-site': 'সাইট সেটিং',
};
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
    } catch (e) { t.textContent = 'আপলোড হয়নি, আবার চেষ্টা করুন'; }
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
    <span><span class="drop-t">${title}</span><br><span class="drop-s">টেনে এনে ছাড়ুন বা ক্লিক করুন · JPG, PNG</span></span>
    <input type="file" accept="image/*">
  </div>`;
};
function setThumb(root, src) {
  const t = $('.drop-thumb', root);
  t.style.backgroundImage = `url('${src}')`; t.innerHTML = '';
}

function notices() {
  if (S.mode === 'error') return `<div class="notice">${icon('x', 16)}${esc(S.error || 'ডেটা আনা যায়নি')}</div>`;
  if (S.mode === 'supabase' && S.user && !S.canWrite) return `<div class="notice">${icon('eye', 16)}${esc(S.user.email)} অ্যাকাউন্টে অ্যাডমিন অনুমতি নেই। Supabase এ admins টেবিলে যোগ করুন<button class="btn btn-sm" data-logout>লগআউট</button></div>`;
  if (S.mode === 'local') return `<div class="notice">${icon('eye', 16)}ডেমো মোড: পরিবর্তন শুধু এই ব্রাউজারে সেভ থাকে, অন্যরা দেখবে না</div>`;
  if (S.empty && S.canWrite) return `<div class="notice">${icon('file-text', 16)}ডেটাবেস খালি<button class="btn btn-sm btn-primary" id="loadDemo">ডেমো কনটেন্ট লোড করুন</button></div>`;
  if (!S.canWrite) return `<div class="notice">${icon('eye', 16)}আপনার শুধু দেখার অনুমতি আছে। পাবলিশ করতে মালিকের কাছ থেকে Editor অনুমতি নিন</div>`;
  if (S.mode === 'slow') return `<div class="notice">${icon('clock', 16)}ডেটাবেসের সাথে সংযোগ হচ্ছে…</div>`;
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
  const shares = pub.reduce((a, c) => a + (c.shares || 0), 0);
  const today = pub.filter((c) => c.date === todayISO()).length;
  const recent = [...S.cards].sort((a, b) => ((b.date || '') + b.id).localeCompare((a.date || '') + a.id)).slice(0, 5);
  view.innerHTML = notices() + `
    <div class="stats">
      <div class="panel stat"><div class="stat-l">প্রকাশিত ফটোকার্ড</div><div class="stat-v num">${bn(pub.length)}</div><div class="stat-c">আজ ${bn(today)}টি নতুন</div></div>
      <div class="panel stat"><div class="stat-l">খসড়া</div><div class="stat-v num">${bn(drafts)}</div><div class="stat-c">প্রকাশের অপেক্ষায়</div></div>
      <div class="panel stat"><div class="stat-l">মোট শেয়ার</div><div class="stat-v num">${bnCount(shares).replace(/ (.+)$/, ' <small>$1</small>')}</div><div class="stat-c">প্রকাশিত কার্ডগুলোতে</div></div>
      <div class="panel stat"><div class="stat-l">টিকারে শিরোনাম</div><div class="stat-v num">${bn(S.ticker.length)}</div><div class="stat-c">এখন সাইটে চলছে</div></div>
    </div>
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
  drawThumbs(); bindTable(); bindNotices();
}

function cardTable(list) {
  if (!list.length) return `<div class="panel-b muted-sm">এখনো কোনো ফটোকার্ড নেই</div>`;
  const w = S.canWrite;
  return `<table class="tbl"><thead><tr><th></th><th>শিরোনাম</th><th class="hide-sm">বিভাগ</th><th class="hide-sm">তারিখ</th><th>অবস্থা</th><th></th></tr></thead><tbody>
    ${list.map((c) => `<tr data-id="${esc(c.id)}">
      <td class="c-th"><canvas class="thumb" data-card="${esc(c.id)}"></canvas></td>
      <td class="c-h"><div class="h">${esc(c.headline)}</div></td>
      <td class="hide-sm"><span class="cat"><i style="background:${(FRAMES[c.frame] || FRAMES.crimson).color}"></i>${esc(c.category)}</span></td>
      <td class="hide-sm muted-sm num">${bnDate(c.date)}</td>
      <td class="c-st"><span class="status ${c.status === 'published' ? 'pub' : 'draft'}">${c.status === 'published' ? 'প্রকাশিত' : 'খসড়া'}</span></td>
      <td class="c-act"><div class="row-act">${w ? `
        <button class="btn btn-ghost btn-sm" data-toggle>${c.status === 'published' ? 'সরিয়ে নিন' : 'পাবলিশ'}</button>
        <a class="btn btn-ghost btn-sm icon-btn" href="#admin-edit" data-edit="${esc(c.id)}" aria-label="সম্পাদনা">${icon('pencil', 16)}</a>
        <button class="btn btn-ghost btn-sm icon-btn" data-del aria-label="মুছুন">${icon('trash-2', 16)}</button>` : ''}
      </div></td></tr>`).join('')}
  </tbody></table>`;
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
  const list = [...S.cards].sort((a, b) => ((b.date || '') + b.id).localeCompare((a.date || '') + a.id));
  view.innerHTML = notices() + `<section class="panel">
    <div class="panel-h"><h2>${bn(list.length)}টি ফটোকার্ড</h2>${S.canWrite ? `<a class="btn btn-sm btn-primary" href="#admin-new">${icon('plus', 16)}নতুন</a>` : ''}</div>
    ${cardTable(list)}</section>`;
  drawThumbs(); bindTable(); bindNotices();
}

function vEditor(id) {
  const existing = id && S.cards.find((c) => c.id === id);
  const card = existing ? { ...existing } : {
    id: Live.uid(), status: 'draft', category: 'জাতীয়', frame: 'crimson', breaking: false,
    headline: '', tagline: '', body: '', image: '', date: todayISO(), shares: 0,
  };
  editorOpen = true;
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
          <select class="select" id="category" name="category">${[...new Set([...CATEGORIES, card.category])].map((c) => `<option ${c === card.category ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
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
      <label class="sub-opt" id="tickerOpt" ${card.breaking ? '' : 'hidden'}><input type="checkbox" name="toTicker" ${existing ? '' : 'checked'}>পাবলিশ করলে শিরোনামটি টিকারেও যোগ হবে</label>
      <div class="actions">
        ${S.canWrite ? `<button type="button" class="btn" id="saveDraft">খসড়া সেভ</button>` : ''}
        ${Live.canDownload() ? `<button type="button" class="btn btn-ghost" id="dl">${icon('download', 16)}PNG</button>` : ''}
        ${S.canWrite ? `<button type="submit" class="btn btn-accent">${icon('zap', 16)}${existing && existing.status === 'published' ? 'আপডেট করুন' : 'পাবলিশ করুন'}</button>` : ''}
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
    card.category = f.category.value;
    card.date = f.date.value || todayISO();
    card.frame = f.frame.value;
    card.breaking = f.breaking.checked;
    $('#tickerOpt').hidden = !card.breaking;
    count(); redraw();
  };
  form.onchange = form.oninput;
  bindDrop(form, (url, data) => { card.image = url; preview = data; setThumb(form, data); redraw(); });

  const commit = async (status) => {
    if (!card.headline) { form.elements.headline.focus(); toast('শিরোনাম লিখুন'); return false; }
    card.status = status;
    const ok = await Live.saveCard({ ...card });
    if (ok && status === 'published' && card.breaking && form.elements.toTicker.checked && !S.ticker.includes(card.headline)) {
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
    if (!S.canWrite) return;
    if (await commit('published')) { toast('সাইটে প্রকাশিত হয়েছে', true); editorOpen = false; location.hash = '#admin-cards'; }
  };
  count(); redraw(); bindNotices();
}

function vTicker() {
  const w = S.canWrite;
  view.innerHTML = notices() + `<div class="narrow"><section class="panel">
    <div class="panel-h"><h2>সাইটের উপরে চলমান শিরোনাম</h2><span class="muted-sm">উপরেরটি আগে দেখাবে</span></div>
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

function vLead() {
  const l = S.lead || { category: '', label: '', title: '', summary: '', image: '', author: '', updated: '' };
  view.innerHTML = notices() + `<div class="narrow"><form class="panel form panel-b" id="lf">
    <div class="field"><span class="lbl">প্রধান ছবি</span>${dropHTML(l.image, 'ছবি বদলান')}</div>
    <div class="field"><label for="lt">শিরোনাম</label><textarea class="textarea big" id="lt" name="title">${esc(l.title)}</textarea></div>
    <div class="field"><label for="ls">সারসংক্ষেপ <span class="hint">প্রচ্ছদে শিরোনামের নিচে</span></label><textarea class="textarea" id="ls" name="summary" rows="3">${esc(l.summary)}</textarea></div>
    <div class="field"><label for="lb">বিস্তারিত সংবাদ <span class="hint">সংবাদের পাতায় দেখাবে</span></label><textarea class="textarea" id="lb" name="body" rows="8">${esc(l.body || '')}</textarea></div>
    <div class="row2">
      <div class="field"><label for="lc">বিভাগ</label><input class="input" id="lc" name="category" value="${esc(l.category)}"></div>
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
    ${w ? `<div class="actions">
      ${S.mode === 'supabase' ? '<span></span>' : `<button type="button" class="btn btn-ghost" id="reset">${icon('rotate-ccw', 16)}ডেমো কনটেন্টে ফিরুন</button>`}
      <button class="btn btn-accent">সেভ করুন</button>
    </div>` : ''}
  </form>${S.mode === 'supabase' && w ? pwPanel() : ''}</div>`;
  bindNotices();
  if (!w) return;
  bindPwPanel();
  $('#sf').onsubmit = async (e) => {
    e.preventDefault();
    const el = e.target.elements;
    const settings = {};
    ['name', 'suffix', 'about', 'url', 'location'].forEach((k) => (settings[k] = el[k].value.trim()));
    if (await Live.saveSite({ settings })) toast('সেটিং সেভ হয়েছে', true);
  };
  const r = $('#reset');
  if (r) r.onclick = () => confirmClick(r, 'সব বদলে যাবে, আবার চাপুন', async () => { if (await Live.resetDemo()) { toast('ডেমো কনটেন্ট ফিরেছে'); vSite(); } });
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
    <div class="pf-head"><h2 class="panel-t">অ্যাডমিন পাসওয়ার্ড</h2><p class="muted-sm">বদলানোর পর নতুন পাসওয়ার্ড দিয়ে ঢুকতে হবে</p></div>
    <input type="text" name="username" value="admin" autocomplete="username" hidden>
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

function vLogin() {
  editorOpen = true; // লেখার সময় লাইভ আপডেটে ফর্ম মুছে না যায়
  view.innerHTML = `<div class="login"><form class="panel panel-b form" id="lg" autocomplete="on">
    <div class="login-head"><span class="login-ic">${icon('lock', 20)}</span><div><h2 class="login-t">অ্যাডমিন প্যানেল</h2><p class="muted-sm">ঢুকতে পাসওয়ার্ড দিন</p></div></div>
    <input type="text" name="username" value="admin" autocomplete="username" hidden>
    <div class="field"><label for="lp">পাসওয়ার্ড</label>
      <div class="pw"><input class="input" type="password" id="lp" name="password" autocomplete="current-password" required>
      <button type="button" class="pw-eye" aria-label="পাসওয়ার্ড দেখুন" data-eye="lp">${icon('eye', 16)}</button></div></div>
    <p class="login-err" id="lerr" role="alert" hidden></p>
    <button class="btn btn-accent login-btn">ঢুকুন</button>
  </form></div>`;
  const f = $('#lg');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('.login-btn', f), err = $('#lerr');
    btn.disabled = true; btn.textContent = 'যাচাই হচ্ছে…'; err.hidden = true;
    const msg = await Live.signIn(f.password.value);
    if (msg && f.isConnected) { err.textContent = msg; err.hidden = false; btn.disabled = false; btn.textContent = 'ঢুকুন'; f.password.select(); }
  };
  bindEyes(f);
  setTimeout(() => $('#lp')?.focus(), 0);
}

function adminRender(name) {
  if (S.needsLogin) {
    vLogin();
    $('#barTitle').textContent = 'অ্যাডমিন লগইন';
    $('#whoSub').textContent = 'লগইন করা নেই';
    $('#logout').hidden = true;
    return;
  }
  const views = { 'admin': vDashboard, 'admin-new': () => vEditor(), 'admin-edit': () => (editingId ? vEditor(editingId) : vCards()),
    'admin-cards': vCards, 'admin-ticker': vTicker, 'admin-lead': vLead, 'admin-video': vVideo, 'admin-site': vSite };
  (views[name] || vDashboard)();
  $('#barTitle').textContent = TITLES[name] || TITLES.admin;
  $('#navCount').textContent = bn(S.cards.length);
  $('#barDate').textContent = bnDate(null, true);
  $('#whoSub').textContent = S.mode === 'supabase' && S.user ? (S.canWrite ? 'অ্যাডমিন' : S.user.email) : S.mode === 'local' ? 'ডেমো মোড' : S.canWrite ? 'এডিটর' : 'শুধু দেখা';
  $('#logout').hidden = !(S.mode === 'supabase' && S.user);
  const active = name === 'admin-edit' || name === 'admin-new' ? 'admin-cards' : name;
  document.querySelectorAll('.side-nav a[data-view]').forEach((a) => a.classList.toggle('active', a.dataset.view === active));
}

/* ================= রাউটার ================= */
const route = () => location.hash.slice(1);
const isAdmin = () => route() === 'admin' || route().startsWith('admin-');
function go() {
  const adm = isAdmin();
  $('#site').hidden = adm;
  $('#shell').hidden = !adm;
  editorOpen = false;
  chrome();
  if (adm) { adminRender(route()); $('#side').classList.remove('open'); window.scrollTo(0, 0); return; }
  siteRender();
  // প্রচ্ছদের ভেতরের অংশে গেলে সেখানে স্ক্রল, অন্য পাতায় উপরে
  const anchor = ['cards', 'video', 'most-read', 'lead'].includes(route()) && document.getElementById(route());
  if (anchor) requestAnimationFrame(() => anchor.scrollIntoView());
  else window.scrollTo(0, 0);
}
window.addEventListener('hashchange', go);
$('#logout').onclick = () => Live.signOut();
$('#sideToggle').onclick = (e) => { e.stopPropagation(); $('#side').classList.toggle('open'); };
document.addEventListener('click', (e) => { if (!e.target.closest('#side')) $('#side').classList.remove('open'); });

paintIcons();
go();
let lastPerm = '';
Live.subscribe((st) => {
  S = st;
  chrome();
  if (isAdmin()) {
    // এডিটর খোলা থাকলে লেখা হারাবে না, শুধু সংখ্যা আপডেট
    // এডিটর খোলা থাকলে শুধু অনুমতি বা লোডিং অবস্থা বদলালে নতুন করে আঁকে
    const perm = S.mode + ':' + S.canWrite + ':' + (S.user ? S.user.email : '');
    if (editorOpen && perm === lastPerm) { $('#navCount').textContent = bn(S.cards.length); return; }
    lastPerm = perm;
    const y = window.scrollY;
    adminRender(route());
    window.scrollTo(0, y);
  } else siteRender();
});
Live.init();
})();
