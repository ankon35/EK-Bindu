/* সাইটের HTML টুকরো। ব্রাউজার (app.js) আর সার্ভার (api/_lib/site.js) দুই জায়গাতেই এই একই ফাংশন চলে,
   তাই প্রথম HTML আর পরে জাভাস্ক্রিপ্টে আঁকা পাতা হুবহু এক থাকে।
   নির্ভর করে store.js এর esc, bn, bnDate, bnCount, safeImg, FRAMES আর icons.js এর icon এর ওপর। */
const View = (() => {
  // বিভাগ অ্যাডমিন প্যানেল থেকে আসে: [{ name, slug, icon }]
  const catList = (st) => (st && Array.isArray(st.categories) ? st.categories : CATEGORIES);
  const catBySlug = (st, slug) => catList(st).find((c) => c.slug === slug) || null;
  // পুরোনো নামের কার্ডও নতুন বিভাগে পড়ে: "জাতীয়" মানে "শীর্ষ জাতীয় খবর", "আন্তর্জাতিক" মানে "শীর্ষ আন্তর্জাতিক"
  const ALIASES = { national: ['জাতীয়'], international: ['আন্তর্জাতিক'] };
  const inCat = (c, name) => !!c && (name === c.name || (ALIASES[c.slug] || []).includes(name));
  const catOf = (st, name) => catList(st).find((c) => c.name === name) || catList(st).find((c) => inCat(c, name)) || null;
  const slugOf = (st, name) => (catOf(st, name) || {}).slug;
  // নতুনটা আগে: তারিখ, তারপর পোস্ট করার সময়, তারপর আইডি
  const byDate = (a, b) => ((b.date || '') + '|' + (b.created_at || '') + '|' + b.id).localeCompare((a.date || '') + '|' + (a.created_at || '') + '|' + a.id);
  const published = (cards) => cards.filter((c) => c.status === 'published').sort(byDate);
  const frameOf = (c) => (FRAMES[c.frame] || FRAMES.crimson).color;
  const paras = (t) => String(t || '').split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean);

  const path = {
    home: () => '/',
    section: (slug) => '/section/' + slug,
    news: (id) => '/news/' + encodeURIComponent(id),
  };
  // সাইটের তথ্য পাতা (ফুটারে লিংক)
  const INFO = { about: 'আমাদের সম্পর্কে', policy: 'নীতিমালা' };

  // সাইটের নিজের ছবির মাপ আর WebP সংস্করণ (img/ ফোল্ডারে আছে)
  const LOCAL = { bus: [810, 1080], office: [868, 600], flower: [640, 427], heritage: [512, 384], market: [512, 480], tourism: [640, 427] };
  const localName = (src) => { const m = /^\/img\/([a-z0-9-]+)\.jpg$/.exec(src); return m && LOCAL[m[1]] ? m[1] : null; };
  const IMG_IN = `onload="this.classList.add('in')" onerror="this.classList.add('in','bad')"`;
  // Supabase এ আপলোড করা ছবি পুরো মাপে (গড়ে ২০০KB) আসে। Vercel এর ইমেজ সার্ভিস দরকারি চওড়ায় ছোট করে
  // WebP/AVIF বানিয়ে পাঠায় (vercel.json এর images; চওড়াগুলো সেখানকার sizes এর সাথে মিলতে হবে)
  const SB_IMG = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/[^\s"'<>()\\]+$/;
  const IMG_W = [256, 384, 640, 828, 1080];
  // সার্ভারের পাতায় Supabase এর ঠিকানার বদলে /media/... আসে (api/media.js, Vercel এর CDN ক্যাশ থেকে)
  const MEDIA_IMG = /^\/media\/[a-z0-9_-]+\/[\w./-]+\.(jpe?g|png|webp|gif)$/i;
  const canOpt = (src) => SB_IMG.test(src || '') || MEDIA_IMG.test(src || '');
  // ছোট কপি আসে আমাদের /media/w<চওড়া>/ থেকে (api/media.js, CDN এ এক বছর ক্যাশ)। অ্যাডমিন পাতায় Supabase এর
  // ঠিকানা থাকলেও একই পথে যায়। Vercel এর ইমেজ সার্ভিস আর লাগে না (ফ্রি প্ল্যানে মাসে ৫,০০০ এর সীমা)
  const SB_IMAGES = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/images\//;
  const opt = (src, w) => (MEDIA_IMG.test(src || '') ? `/media/w${w}/${src.slice(7)}`
    : SB_IMAGES.test(src || '') ? `/media/w${w}/${src.replace(SB_IMAGES, '')}`
    : SB_IMG.test(src || '') ? `/_vercel/image?url=${encodeURIComponent(src)}&w=${w}&q=70` : src);
  // <img> আর <link rel=preload> দুটোতে হুবহু একই srcset লাগে, না হলে ছবি দুবার নামে
  function imgSet(src, size = 'full') {
    const n = localName(src);
    if (n) return { src, w: LOCAL[n][0], h: LOCAL[n][1], type: 'image/webp',
      set: size === 'thumb' ? `/img/${n}-200.webp 200w, /img/${n}-480.webp 480w` : `/img/${n}-480.webp 480w, /img/${n}.webp ${LOCAL[n][0]}w` };
    if (canOpt(src)) {
      const ws = size === 'thumb' ? [256, 384] : IMG_W;
      return { src: opt(src, size === 'thumb' ? 256 : 640), set: ws.map((w) => `${opt(src, w)} ${w}w`).join(', ') };
    }
    return { src };
  }
  // ssr: সার্ভারের HTML এ ছবি শুরু থেকেই দেখা যায় (in), জাভাস্ক্রিপ্টের অপেক্ষা নেই
  function pic(src, { alt = '', size = 'full', sizes = '100vw', eager = false, high = false, ssr = false } = {}) {
    const m = imgSet(src, size);
    const attrs = `alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'}${high ? ' fetchpriority="high"' : ''} decoding="async" class="${ssr ? 'in' : ''}" ${IMG_IN}`;
    if (m.type) return `<picture><source type="${m.type}" srcset="${m.set}" sizes="${sizes}"><img src="${m.src}" width="${m.w}" height="${m.h}" ${attrs}></picture>`;
    if (m.set) return `<img src="${esc(m.src)}" srcset="${esc(m.set)}" sizes="${sizes}" ${attrs}>`;
    return `<img src="${esc(src)}" ${attrs}>`;
  }
  // ক্যানভাসে আঁকার ছবি: ছোট ক্যানভাসে ছোট ছবি; পুরো ১০৮০ মাপে (ডাউনলোড) আসল ছবিই
  const best = (src, w = 1080) => { const n = localName(src); return n ? `/img/${n}.webp` : w < 1080 ? opt(src, w) : src; };
  // বড় ছবির পেছনে একই ছবি ঝাপসা করে: লম্বাটে ছবি পুরোটা দেখানোর সময় দুই পাশের ফাঁকা জায়গা ভরে
  const cssUrl = (u) => String(u).replace(/["'()\\\s<>]/g, (ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2, '0'));
  const backdropSrc = (src) => { const n = localName(src); return n ? `/img/${n}-200.webp` : opt(src, 256); };
  const backdrop = (src) => { const u = backdropSrc(src); return `<span class="lm-bg" aria-hidden="true" style="background-image:url(${cssUrl(u).replace(/&/g, '&amp;')})"></span>`; };
  // অ্যাডমিন থেকে আপলোড করা লোগো; না থাকলে '' (তখন সাইটের নিজের লোগো)
  // নামের শেষ শব্দ লাল (Ekbindu + News)। আলাদা suffix দেওয়া থাকলে সেটাই লাল অংশ
  const brandParts = (s) => {
    const name = String((s && s.name) || ''), suf = String((s && s.suffix) || '');
    if (suf) return [name, suf];
    const i = name.trimEnd().lastIndexOf(' ');
    return i > 0 ? [name.slice(0, i + 1), name.slice(i + 1)] : [name, ''];
  };
  const logoSrc = (s) => { const u = safeImg(s && s.logo); return /^https:\/\/[^\s"'<>()\\]+$/.test(u) || MEDIA_IMG.test(u) ? u : ''; };
  const imgMeta = (src) => { const n = localName(src); return n ? { w: LOCAL[n][0], h: LOCAL[n][1] } : null; };

  const BURST = 'M32 6L39.08 14.91L50.38 13.62L49.09 24.92L58 32L49.09 39.08L50.38 50.38L39.08 49.09L32 58L24.92 49.09L13.62 50.38L14.91 39.08L6 32L14.91 24.92L13.62 13.62L24.92 14.91Z';
  function thumb(c, ssr) {
    const img = safeImg(c.image);
    if (img) return `<span class="thumb">${pic(img, { size: 'thumb', sizes: '88px', ssr })}</span>`;
    const quote = c.category === 'উক্তি' || /^[“"]/.test(c.headline || '');
    const ink = c.frame === 'amber' ? '#1a1206' : '#fff';
    // ছবি না থাকলে কার্ডের রঙে সাইটের লোগোর চিহ্ন (উক্তি হলে উদ্ধৃতি চিহ্ন)
    const mark = `<svg viewBox="8 8 48 48" width="40" height="40" aria-hidden="true"><path d="${BURST}" fill="${ink}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M27.62 23.32L41.62 32L27.62 40.68Z" fill="${frameOf(c)}" stroke="${frameOf(c)}" stroke-width="3" stroke-linejoin="round"/></svg>`;
    return `<span class="thumb text${quote ? '' : ' mark'}" style="background:${frameOf(c)};color:${ink}">${quote ? '“' : mark}</span>`;
  }

  // কতবার পড়া হয়েছে; শূন্য হলে কিছু লেখা হয় না
  const readLabel = (c) => ((c.views || 0) > 0 ? `${bnCount(c.views)} বার পড়া` : '');

  function card(c, canDl) {
    return `
    <article class="pc" data-id="${esc(c.id)}">
      <a class="pc-img" href="${path.news(c.id)}"><span class="sr-only">${esc(c.headline)}</span><canvas aria-hidden="true"></canvas></a>
      <div class="pc-foot">
        <span class="shares num">${readLabel(c)}</span>
      </div>
    </article>`;
  }

  function lead(l, ssr) {
    if (!l) return '';
    const img = safeImg(l.image);
    return `
      <a class="lead-link" href="/news/lead">
        <div class="lead-media">${img ? backdrop(img) + pic(img, { alt: l.title, eager: true, high: true, sizes: '(max-width: 820px) calc(100vw - 32px), 760px', ssr }) : ''}</div>
        <div class="lead-body">
          <div class="kicker"><b>${esc(l.category)}</b>${l.label ? `<span>${esc(l.label)}</span>` : ''}<span>আপডেট ${esc(l.updated)}</span></div>
          <h2 class="lead-title">${esc(l.title)}</h2>
          <p>${esc(l.summary)}</p>
        </div>
      </a>`;
  }

  // প্রথম পাতার বড় জায়গা: সবচেয়ে নতুন ব্রেকিং ফটোকার্ড, না থাকলে প্রধান সংবাদ
  const heroCard = (pub) => pub.find((c) => c.breaking) || null;
  function hero(c, ssr) {
    const img = safeImg(c.image);
    const media = img
      ? backdrop(img) + pic(img, { alt: c.headline, eager: true, high: true, sizes: '(max-width: 820px) calc(100vw - 32px), 760px', ssr })
      : `<span class="hero-pc" style="--fr:${frameOf(c)}"><canvas aria-hidden="true"></canvas></span>`;
    return `
      <a class="lead-link" href="${path.news(c.id)}">
        <div class="lead-media">${media}<span class="brk-badge">ব্রেকিং নিউজ</span></div>
        <div class="lead-body">
          <div class="kicker"><b>${esc(c.category)}</b><span class="num">${bnDate(c.date)}</span></div>
          <h2 class="lead-title">${esc(c.headline)}</h2>
          ${c.tagline ? `<p>${esc(c.tagline)}</p>` : ''}
        </div>
      </a>`;
  }

  // দুটো বিভাগ নিজে থেকে ভরে, সব প্রকাশিত কার্ড থেকে: সবচেয়ে বেশি পড়া ৮টি আর সবচেয়ে নতুন ৮টি
  const AUTO = {
    'top-photocards': (pub) => [...pub].sort((a, b) => (b.views || 0) - (a.views || 0) || byDate(a, b)).slice(0, 8),
    'latest-updates': (pub) => pub.slice(0, 8),
  };
  const AUTO_NOTE = { 'top-photocards': 'সবচেয়ে বেশি পড়া ৮টি, নিজে থেকে', 'latest-updates': 'সবচেয়ে নতুন ৮টি, নিজে থেকে' };
  const isAuto = (c) => !!(c && AUTO[c.slug]);
  const catCards = (c, pub) => (AUTO[c.slug] ? AUTO[c.slug](pub) : pub.filter((x) => inCat(c, x.category)));
  // প্রচ্ছদে শীর্ষ ফটোকার্ড ৪টি, প্রতিটা বিভাগের ৮টি; বিভাগের পাতায় প্রথমে ১২টি, তারপর ৪টি করে
  const TOP_N = 4, HOME_N = 8, PAGE = 12, STEP = 4;
  // প্রচ্ছদের বিভাগ বোতাম: শুধু যে বিভাগে অন্তত একটা প্রকাশিত কার্ড আছে
  const liveCats = (st, pub) => catList(st).filter((c) => catCards(c, pub).length);
  // প্রচ্ছদের ফটোকার্ড অংশ: প্রথমে শীর্ষ ফটোকার্ড, তারপর প্রতিটা বিভাগ আলাদা শিরোনামে
  function homeSections(st, pub) {
    const tc = catList(st).find((c) => c.slug === 'top-photocards');
    return {
      topName: tc ? tc.name : 'শীর্ষ ফটোকার্ড',
      top: AUTO['top-photocards'](pub).slice(0, TOP_N),
      secs: catList(st).filter((c) => !isAuto(c)).map((c) => ({ cat: c, list: catCards(c, pub) })).filter((x) => x.list.length),
    };
  }
  const secId = (slug) => 'sec-' + slug;
  function catSecs(secs, ssr) {
    return secs.map(({ cat, list }) => `
      <section class="wrap section cat-sec" id="${secId(cat.slug)}" aria-labelledby="${secId(cat.slug)}-h">
        <div class="sec-head">
          <h2 class="sec-title" id="${secId(cat.slug)}-h"><span class="sec-ic">${icon(cat.icon || 'layers', 18)}</span>${esc(cat.name)} <span class="count num">${bn(list.length)}টি</span></h2>
          <a class="sec-all" href="${path.section(cat.slug)}">সব দেখুন${icon('chevron-right', 16)}</a>
        </div>
        <div class="card-grid">${list.slice(0, HOME_N).map((c) => card(c, ssr)).join('')}</div>
        ${list.length > HOME_N ? `<div class="cat-more-row"><a class="btn cat-more" href="${path.section(cat.slug)}">আরও দেখুন <span class="muted-sm num">(${bn(list.length - HOME_N)}টি আরও)</span>${icon('chevron-right', 16)}</a></div>` : ''}
      </section>`).join('');
  }
  // বিভাগের পাতায় আরও কার্ড থাকলে বোতাম
  const moreBtn = (total, shown) => (total > shown
    ? `<button type="button" class="btn cat-more" data-more>আরও দেখুন <span class="muted-sm num">(${bn(total - shown)}টি বাকি)</span>${icon('chevron-down', 16)}</button>` : '');
  // উপরের বিভাগ সারি: প্রচ্ছদে চাপলে সেই বিভাগের অংশে নামে, অন্য পাতায় বিভাগের পাতা খোলে
  function catBar(cats) {
    if (!cats.length) return '';
    return cats.map((c) => `<a class="cat-pill" href="${path.section(c.slug)}" data-cat="${esc(c.slug)}"><span class="cat-ic">${icon(c.icon || 'layers', 16)}</span><span>${esc(c.name)}</span></a>`).join('');
  }
  // ফোনের সাইডবারের তালিকা: প্রচ্ছদ আর প্রতিটা বিভাগ
  const drawerList = (cats) => `<a class="dr-item" href="/" data-home><span class="dr-ic">${icon('house', 18)}</span><span>প্রচ্ছদ</span></a>`
    + cats.map((c) => `<a class="dr-item" href="${path.section(c.slug)}" data-cat="${esc(c.slug)}"><span class="dr-ic">${icon(c.icon || 'layers', 18)}</span><span>${esc(c.name)}</span>${icon('chevron-right', 16)}</a>`).join('');
  // প্রচ্ছদের বিভাগ কার্ড (প্রথম বিজ্ঞাপনের পরে): নিজে থেকে চলা দুটো বাদে সব বিভাগ
  const fbOk = (u) => /^https:\/\/([a-z0-9-]+\.)*(facebook\.com|fb\.com|fb\.me)(\/[^\s"'<>]*)?$/i.test(u || '');
  const FB_MARK = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M14 8.5V6.8c0-.8.5-1 1-1h2V2.2h-2.8C11.1 2.2 10 4.5 10 6.6v1.9H7.5V12H10v9.8h4V12h2.8l.4-3.5H14z"/></svg>`;
  function catTiles(st, ssr) {
    return catList(st).filter((c) => !isAuto(c)).map((c, i) => {
      const img = safeImg(c.image);
      return `<article class="ct" data-cat="${esc(c.slug)}">
        <div class="ct-body">
          <span class="ct-no num">${bn(String(i + 1).padStart(2, '0'))}</span>
          <span class="ct-ic">${icon(c.icon || 'layers', 22)}</span>
          <h3 class="ct-name"><a class="ct-go" href="${path.section(c.slug)}">${esc(c.name)}</a></h3>
          ${c.blurb ? `<p class="ct-blurb">${esc(c.blurb)}</p>` : ''}
          ${fbOk(c.fb_url) ? `<a class="ct-fb" href="${esc(c.fb_url)}" target="_blank" rel="noopener" aria-label="${esc((c.fb_name || c.name) + ', ফেসবুকে খুলবে')}"><span class="ct-fb-ic">${FB_MARK}</span><span class="ct-fb-t">${esc(c.fb_name || 'ফেসবুক পেজ')}</span></a>` : ''}
        </div>
        <div class="ct-media${img ? '' : ' ct-ph'}">${img ? pic(img, { alt: '', sizes: '(max-width: 760px) 40vw, 200px', ssr }) : icon(c.icon || 'layers', 44)}</div>
      </article>`;
    }).join('');
  }

  // বিজ্ঞাপনের জায়গা। অ্যাডসেন্স আইডি না থাকলে শুধু খালি জায়গা দেখায়
  const AD_SLOTS = { top: 'প্রথম পাতা, ব্রেকিং নিউজের নিচে', mid: 'প্রথম পাতা, ফটোকার্ডের নিচে', article: 'সংবাদ পাতা, লেখার নিচে', side: 'সংবাদ পাতা, ডান পাশে' };
  function ad(pos, s) {
    const client = (s && s.ads_client) || '';
    const slot = client && s.ads_slots && s.ads_slots[pos];
    if (client && !slot) return '';
    const inner = client
      ? `<ins class="adsbygoogle" style="display:block" data-ad-client="${esc(client)}" data-ad-slot="${esc(slot)}" data-ad-format="${pos === 'side' ? 'rectangle' : 'auto'}" data-full-width-responsive="true"></ins>`
      : '<span class="ad-ph">বিজ্ঞাপনের জায়গা</span>';
    return `<div class="ad ad-${pos}${client ? '' : ' is-empty'}" data-ad="${pos}"><span class="ad-label">বিজ্ঞাপন</span>${inner}</div>`;
  }

  // ফুটার: ঠিকানা আর ফেসবুক পেজ
  const footAddr = (s) => (s.location ? `${icon('map-pin', 16)}<span>${esc(s.location)}</span>` : '');
  const credits = (s) => [['সম্পাদক', s.editor], ['মালিকানা', s.owners]].filter(([, v]) => v)
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
  const okUrl = (u) => /^https:\/\/[^\s"'<>]+$/i.test(u || '');
  const socialList = (s) => (Array.isArray(s.socials) ? s.socials : []).filter((x) => x && x.name && okUrl(x.url)).slice(0, 12);
  // সার্ভারের ঘরে URL নেই, তাই সাধারণ মিল দিয়ে
  function pageHandle(u) {
    const m = /^https:\/\/([^/?#]+)([^?#]*)/i.exec(u || '');
    if (!m) return '';
    const host = m[1].toLowerCase().replace(/^(www|m|web)\./, ''), path = m[2].replace(/\/+$/, '');
    if (host !== 'facebook.com') return host;
    return !path || path === '/profile.php' ? 'ফেসবুক পেজ' : 'fb.com' + path;
  }
  // ন্যাভবারের আইকন। লিংক না থাকলে আইকন দেখায়, চাপা যায় না
  const BRANDS = {
    facebook: ['ফেসবুক', 'M14 8.5V6.8c0-.8.5-1 1-1h2V2.2h-2.8C11.1 2.2 10 4.5 10 6.6v1.9H7.5V12H10v9.8h4V12h2.8l.4-3.5H14z'],
    tiktok: ['টিকটক', 'M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z'],
    youtube: ['ইউটিউব', 'M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z'],
  };
  function headSocial(s) {
    const L = s.links && typeof s.links === 'object' ? s.links : {};
    return Object.entries(BRANDS).map(([k, [name, d]]) => {
      const svg = `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path fill="currentColor" d="${d}"/></svg>`;
      return okUrl(L[k])
        ? `<a class="m-ic m-${k}" href="${esc(L[k])}" target="_blank" rel="noopener" aria-label="${name}" title="${name}">${svg}</a>`
        : `<span class="m-ic m-${k} is-off" role="img" aria-label="${name}" title="${name}">${svg}</span>`;
    }).join('');
  }
  const socials = (s) => socialList(s).map((x) => `
        <li><a class="f-page" href="${esc(x.url)}" target="_blank" rel="noopener">
          <span class="f-fb">${icon(/facebook\.com/i.test(x.url) ? 'facebook' : 'link', 18)}</span>
          <span class="f-pt"><b>${esc(x.name)}</b><span>${esc(pageHandle(x.url))}</span></span>
          <span class="f-go">${icon('arrow-right', 16)}</span>
        </a></li>`).join('');

  const latest = (pub, ssr, skip) => pub.filter((c) => c.id !== skip).slice(0, 10).map((c) => `
    <li><a href="${path.news(c.id)}">
      <span><span class="l-head">${esc(c.headline)}</span><span class="l-date num">${bnDate(c.date)}</span></span>
      ${thumb(c, ssr)}
    </a></li>`).join('') || '<li class="muted-sm">এখনো কিছু প্রকাশ হয়নি</li>';

  // আলোচিত: অ্যাডমিনে যেগুলো "আলোচিত" চালু সেগুলো আগে, বাকি জায়গা সবচেয়ে বেশি পড়া দিয়ে ভরে
  const byReads = (a, b) => (b.views || 0) - (a.views || 0) || byDate(a, b);
  const trending = (pub, skip, n = 4) => {
    const rest = pub.filter((c) => c.id !== skip);
    return [...rest.filter((c) => c.trending).sort(byReads), ...rest.filter((c) => !c.trending).sort(byReads)].slice(0, n);
  };
  function heroMore(pub, skip, ssr) {
    const list = trending(pub, skip);
    if (!list.length) return '';
    return `<div class="col-head"><h2>আলোচিত সংবাদ</h2></div>
      <ol class="hm-list">${list.map((c) => `
        <li><a href="${path.news(c.id)}">${thumb(c, ssr)}<span><span class="l-head">${esc(c.headline)}</span><span class="l-date num">${readLabel(c) || bnDate(c.date)}</span></span></a></li>`).join('')}</ol>`;
  }

  const most = (pub) => trending(pub, null, 5).map((c, i) => `
    <li><a href="${path.news(c.id)}"><span class="rank num">${bn(i + 1)}</span>
      <span><span class="l-head">${esc(c.headline)}</span><span class="l-date num">${esc(c.category)}${readLabel(c) ? ' · ' + readLabel(c) : ''}</span></span>
    </a></li>`).join('');

  const videos = (list) => list.slice(0, 6).map((v) => `
    <a class="vcard" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.yt)}" target="_blank" rel="noopener">
      <span class="vtile">
        <img src="https://i.ytimg.com/vi/${encodeURIComponent(v.yt)}/mqdefault.jpg" alt="${esc(v.title)}" width="320" height="180" loading="lazy" decoding="async" onload="this.classList.add('in')" onerror="this.remove()">
        <span class="vplay">${icon('circle-play', 24)}</span>
        ${v.dur ? `<span class="dur num">${esc(v.dur)}</span>` : ''}
      </span>
      <span class="vtitle">${esc(v.title)}</span>
    </a>`).join('');


  // টিকারের শিরোনাম কোনো প্রকাশিত ফটোকার্ডের সাথে মিললে সেই সংবাদে নিয়ে যায়
  function ticker(items, pub = []) {
    const one = items.map((t) => {
      const c = pub.find((x) => x.headline === t);
      return c ? `<a class="tk-item" href="${path.news(c.id)}">${esc(t)}</a>` : `<span class="tk-item">${esc(t)}</span>`;
    }).join('');
    // দ্বিতীয় কপি শুধু চোখের জন্য, স্ক্রিন রিডার আর কিবোর্ড একবারই পায়
    return `<span class="tk-set">${one}</span><span class="tk-set" aria-hidden="true">${one.replace(/<a /g, '<a tabindex="-1" ')}</span>`;
  }
  const empty = (text) => `<div class="empty">${text}</div>`;
  // ভাঙা বা পুরোনো লিংকে এলে পাঠক আটকে যান না: খোঁজার ঘর আর সবচেয়ে নতুন কয়েকটা সংবাদ
  const notFound = (pub = []) => `<div class="empty nf"><h1 class="nf-title">পাতাটি পাওয়া যায়নি</h1>সংবাদটি সরানো হয়েছে বা ঠিকানা ভুল। <a href="/">প্রচ্ছদে ফিরুন</a> অথবা খুঁজে দেখুন।
    <form class="nf-search" action="/search" method="get" role="search"><input type="search" name="q" placeholder="সংবাদ খুঁজুন" aria-label="সংবাদ খুঁজুন" maxlength="100"><button class="btn" type="submit">খুঁজুন</button></form>
    ${pub.length ? `<h2 class="nf-sub">সর্বশেষ সংবাদ</h2><ul class="nf-list">${pub.slice(0, 6).map((c) => `<li><a href="${path.news(c.id)}">${esc(c.headline)}</a></li>`).join('')}</ul>` : ''}</div>`;

  // আমাদের সম্পর্কে / নীতিমালা: লেখা সাইট সেটিং (নাম, পরিচয়, ঠিকানা, সম্পাদক, পেজ) থেকে বানানো,
  // তাই অ্যাডমিনে সেটিং বদলালে এখানেও বদলায়
  function infoHTML(st, which) {
    const s = st.settings, brand = esc(s.name + s.suffix), pages = socialList(s);
    const sec = (h, ...ps) => `<h2>${h}</h2>${ps.map((x) => `<p>${x}</p>`).join('')}`;
    const contact = [s.location && `ঠিকানা: ${esc(s.location)}`, pages.length && `ফেসবুক: ${pages.map((x) => `<a href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.name)}</a>`).join(', ')}`].filter(Boolean).join('<br>');
    let body;
    if (which === 'about') {
      const cats = catList(st).map((c) => esc(c.name || c)).filter(Boolean);
      body = sec('আমরা কারা', `${brand} একটি বাংলা অনলাইন সংবাদমাধ্যম। ${esc(s.about)}। দেশ, রাজনীতি, অর্থনীতি, আন্তর্জাতিক আর মানুষের গল্প আমরা ছোট ও স্পষ্ট ভাষায়, যাচাই করে পাঠকের কাছে পৌঁছাই।`)
        + sec('আমরা যা করি', `প্রতিটি গুরুত্বপূর্ণ সংবাদের সাথে আমরা একটি <b>ফটোকার্ড</b> বানাই: এক নজরে পড়া যায়, সহজে শেয়ার করা যায়। পাঠক যেকোনো ফটোকার্ড বিনামূল্যে ডাউনলোড করে সূত্র উল্লেখ করে শেয়ার করতে পারেন।`
          + (cats.length ? ` আমাদের বিভাগগুলো: ${cats.join(', ')}।` : ''))
        + sec('সম্পাদকীয় অঙ্গীকার', 'আমরা নির্ভরযোগ্য সূত্র ছাড়া সংবাদ প্রকাশ করি না। মতামত আর সংবাদ আলাদা রাখি। কোনো ভুল ধরা পড়লে দ্রুত সংশোধন করি এবং প্রয়োজনে তা উল্লেখ করি। বিস্তারিত পড়ুন আমাদের <a href="/policy">নীতিমালায়</a>।')
        + (s.editor || s.owners ? `<h2>দায়িত্বে</h2><dl class="info-dl">${credits(s)}</dl>` : '')
        + (contact ? sec('যোগাযোগ', contact) : '');
    } else {
      body = sec('এক নজরে', `এই পাতায় ${brand} কীভাবে সংবাদ প্রকাশ করে, পাঠকের কোন তথ্য সংগ্রহ হয় আর সাইটের কনটেন্ট কীভাবে ব্যবহার করা যায় তা লেখা আছে। সাইট ব্যবহার করলে আপনি এই নীতিমালায় সম্মত বলে ধরা হবে।`)
        + sec('সম্পাদকীয় নীতি', 'প্রতিটি সংবাদ প্রকাশের আগে সম্পাদনা টিম তথ্য ও সূত্র যাচাই করে। গুজব, বিদ্বেষ বা কারও সম্মানহানি করে এমন কিছু আমরা প্রকাশ করি না। ভুল তথ্য চোখে পড়লে আমাদের জানান; যাচাই করে সংশোধন করা হবে।')
        + sec('গোপনীয়তা ও তথ্য সংগ্রহ', 'সাইট দেখতে কোনো অ্যাকাউন্ট লাগে না, আমরা আপনার নাম, ফোন নম্বর বা ইমেইল চাই না। কোন পাতা কতবার পড়া হয়েছে তা বোঝার জন্য একটি এলোমেলো পরিচয় নম্বর আপনার ব্রাউজারে রাখা হয়; এতে আপনাকে ব্যক্তিগতভাবে চেনা যায় না। অপব্যবহার ঠেকাতে IP ঠিকানা সরাসরি নয়, এনক্রিপ্ট করা রূপে অল্প সময়ের জন্য রাখা হয়।',
          'সাইট দ্রুত দেখাতে ব্রাউজারের স্টোরেজে ফন্ট লোড হয়েছে কিনা তার একটি চিহ্ন রাখা হয়। এসব তথ্য আমরা কারও কাছে বিক্রি করি না।')
        + sec('বিজ্ঞাপন ও কুকি', 'সাইটে Google AdSense এর বিজ্ঞাপন দেখানো হতে পারে। Google ও তার অংশীদাররা কুকি ব্যবহার করে আপনার আগের ভিজিটের ভিত্তিতে বিজ্ঞাপন দেখাতে পারে। <a href="https://adssettings.google.com" rel="noopener" target="_blank">Google বিজ্ঞাপন সেটিং</a> থেকে ব্যক্তিগত বিজ্ঞাপন বন্ধ করা যায়, আর ব্রাউজার থেকে যেকোনো সময় কুকি মুছে ফেলা যায়।')
        + sec('কনটেন্ট ব্যবহার ও কপিরাইট', `সাইটের সব লেখা, ছবি আর ফটোকার্ডের স্বত্ব ${brand} এর। ফটোকার্ড ডাউনলোড করে সূত্র উল্লেখ করে শেয়ার করা যাবে, তবে লোগো বা লেখা বদলানো যাবে না। পুরো সংবাদ অনুমতি ছাড়া অন্য সাইটে হুবহু প্রকাশ করা যাবে না; সংক্ষেপ বা উদ্ধৃতি দিলে মূল সংবাদের লিংক দিন। সার্চ ইঞ্জিন আর AI সেবা সাইটের প্রকাশিত সংবাদ পড়তে ও সূত্রসহ উল্লেখ করতে পারে।`)
        + sec('বাইরের লিংক', 'কিছু পাতায় ফেসবুক, ইউটিউবসহ অন্য সাইটের লিংক থাকে। সেসব সাইটের কনটেন্ট বা গোপনীয়তা নীতির দায় আমাদের নয়।')
        + sec('নীতিমালা বদল', 'প্রয়োজনে এই নীতিমালা বদলানো হতে পারে। বদলানোর পর এই পাতায় নতুন লেখাই প্রযোজ্য হবে।')
        + (contact ? sec('যোগাযোগ', 'নীতিমালা, ভুল সংশোধন বা কপিরাইট নিয়ে কিছু জানাতে চাইলে:<br>' + contact) : '');
    }
    return `<nav class="crumbs" aria-label="অবস্থান"><a href="/">প্রচ্ছদ</a><span aria-hidden="true">/</span><span>${INFO[which]}</span></nav>
    <article class="info-page story"><h1>${INFO[which]}</h1><div class="story-body">${body}</div>
    <p class="info-links"><a href="/about">আমাদের সম্পর্কে</a> · <a href="/policy">নীতিমালা</a> · <a href="/">প্রচ্ছদ</a></p></article>`;
  }

  // একটা সংবাদের সব তথ্য, সংবাদ পাতা আর মেটা ট্যাগ দুই জায়গায় লাগে
  function story(st, id) {
    const isLead = id === 'lead';
    const card = isLead ? null : st.cards.find((c) => c.id === id && c.status === 'published');
    const l = st.lead;
    if (!card && !(isLead && l)) return null;
    const d = isLead
      ? { id, cat: l.category, title: l.title, by: l.author, when: 'আপডেট ' + l.updated, img: safeImg(l.image), body: l.body, lede: l.summary, date: null }
      : { id, cat: card.category, title: card.headline, by: card.tagline, when: bnDate(card.date), img: safeImg(card.image), body: card.body, lede: '', date: card.date, updated: card.updated_at, card };
    const pub = published(st.cards);
    const related = pub.filter((c) => c.id !== id && (isLead || c.category === d.cat || inCat(catOf(st, d.cat), c.category))).slice(0, 4);
    d.related = related;
    d.more = related.length ? related : pub.filter((c) => c.id !== id).slice(0, 4);
    d.slug = slugOf(st, d.cat);
    return d;
  }

  function storyHTML(d, canDl, ssr, s) {
    const card = d.card;
    const body = [...(d.lede ? [`<p class="lede">${esc(d.lede)}</p>`] : []), ...paras(d.body).map((p) => `<p>${esc(p)}</p>`)].join('');
    return `
    <nav class="crumbs" aria-label="অবস্থান"><a href="/">প্রচ্ছদ</a><span aria-hidden="true">/</span>${d.slug ? `<a href="${path.section(d.slug)}">${esc(d.cat)}</a>` : `<span>${esc(d.cat)}</span>`}</nav>
    <div class="story-grid story">
      <article ${card ? `data-id="${esc(card.id)}"` : ''}>
        <h1>${esc(d.title)}</h1>
        <div class="byline">
          ${d.by ? `<span>${esc(d.by)}</span>` : ''}${d.date ? `<time class="num" datetime="${esc(d.date)}">${esc(d.when)}</time>` : `<span class="num">${esc(d.when)}</span>`}
          ${card && readLabel(card) ? `<span class="num">${readLabel(card)}</span>` : ''}
          <span class="actions"><button class="btn btn-ghost btn-sm" data-copy-title>${icon('copy', 16)}শিরোনাম কপি</button></span>
        </div>
        ${d.img ? `<figure>${backdrop(d.img)}${pic(d.img, { alt: d.title, eager: true, high: true, sizes: '(max-width: 820px) calc(100vw - 32px), 720px', ssr })}</figure>` : ''}
        <div class="story-body">${body || '<p class="story-note">এই সংবাদের বিস্তারিত শিগগিরই যোগ হবে।</p>'}</div>
        ${ad('article', s)}
      </article>
      <aside class="story-side">
        ${card ? `<div class="side-card" data-id="${esc(card.id)}">
          <div class="col-head"><h2>ফটোকার্ড</h2></div>
          <canvas aria-label="${esc(d.title)}, ফটোকার্ড" role="img"></canvas>
          ${canDl ? `<button class="btn" data-dl>${icon('download', 16)}PNG ডাউনলোড</button>` : ''}
        </div>` : ''}
        <div>
          <div class="col-head"><h2>${d.related.length && d.id !== 'lead' ? 'এই বিভাগের আরও' : 'আরও পড়ুন'}</h2></div>
          <ol class="rel-list">${d.more.map((c) => `<li><a href="${path.news(c.id)}"><span class="l-cat">${esc(c.category)}</span><span class="l-head">${esc(c.headline)}</span></a></li>`).join('')}</ol>
        </div>
        ${ad('side', s)}
      </aside>
    </div>`;
  }

  // খোঁজ: শিরোনাম, উপশিরোনাম আর বিভাগে সব শব্দ মিললে
  const words = (q) => String(q || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 100).split(' ').filter(Boolean);
  function search(pub, q) {
    const w = words(q);
    if (!w.length) return [];
    return pub.filter((c) => { const t = [c.headline, c.tagline, c.category].join(' ').toLowerCase(); return w.every((x) => t.includes(x)); });
  }

  // পাতার শিরোনাম, বিবরণ, ঠিকানা। সার্ভার আর ব্রাউজার একই হিসাব করে
  const clip = (s, n = 155) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
  function meta(st, page, arg) {
    const s = st.settings, brand = s.name + s.suffix;
    if (page === 'home') {
      return { title: `${brand} | ${s.about}`, path: '/',
        description: clip(`${brand}: ${s.about}। ব্রেকিং নিউজ, সর্বশেষ সংবাদ, শেয়ার করার মতো ফটোকার্ড আর ভিডিও।`) };
    }
    if (page === 'info') {
      if (!INFO[arg]) return { title: `পাতাটি পাওয়া যায়নি | ${brand}`, path: null, status: 404 };
      return { title: `${INFO[arg]} | ${brand}`, path: '/' + arg,
        description: clip(arg === 'about' ? `${brand} সম্পর্কে: আমরা কারা, কী করি, সম্পাদকীয় অঙ্গীকার আর যোগাযোগের ঠিকানা।`
          : `${brand} এর সম্পাদকীয় নীতি, গোপনীয়তা, বিজ্ঞাপন ও কুকি, আর কনটেন্ট ব্যবহারের নিয়ম।`) };
    }
    if (page === 'search') {
      const q = words(arg).join(' ');
      return { title: q ? `“${q}” খোঁজার ফল | ${brand}` : `সংবাদ খুঁজুন | ${brand}`, path: '/search', noindex: true, q,
        count: search(published(st.cards), q).length, description: clip(`${brand} এ সংবাদ খুঁজুন।`) };
    }
    if (page === 'section') {
      const cb = catBySlug(st, arg), cat = cb && cb.name;
      if (!cat) return { title: `পাতাটি পাওয়া যায়নি | ${brand}`, path: null, status: 404 };
      const n = catCards(cb, published(st.cards)).length;
      return { title: `${cat} সংবাদ | ${brand}`, path: path.section(arg), noindex: n === 0, count: n,
        description: clip(`${cat} বিভাগের সর্বশেষ সংবাদ ও ফটোকার্ড, ${brand}। এই বিভাগে এখন ${bn(n)}টি সংবাদ আছে।`) };
    }
    const d = arg ? story(st, arg) : null;
    if (!d) return { title: `পাতাটি পাওয়া যায়নি | ${brand}`, path: null, status: 404 };
    return { title: `${d.title} | ${brand}`, path: path.news(d.id), story: d, description: clip(d.lede || paras(d.body)[0] || d.by || d.title) };
  }

  return { drawerList, catTiles, fbOk, catList, catBySlug, slugOf, inCat, catOf, liveCats, homeSections, catSecs, secId, catBar, moreBtn, TOP_N, HOME_N, isAuto, catCards, AUTO_NOTE, PAGE, STEP, byDate, published, frameOf, paras, path, pic, best, imgSet, backdropSrc, imgMeta, thumb, card, lead, heroCard, hero, AD_SLOTS, ad, trending, readLabel, heroMore, footAddr, credits, socialList, socials, headSocial, logoSrc, brandParts, latest, most, videos,
    ticker, empty, notFound, story, storyHTML, search, meta, infoHTML, INFO };
})();
