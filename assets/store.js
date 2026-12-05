/* নিউজকার্ড২৪ ডেটা */

const FRAMES = {
  crimson: { name: 'লাল', color: '#d81e44' },
  amber:   { name: 'হলুদ', color: '#e8a23a' },
  teal:    { name: 'সবুজ', color: '#17917f' },
  cobalt:  { name: 'নীল', color: '#2f62d9' },
};

const CATEGORIES = ['জাতীয়', 'রাজনীতি', 'অর্থনীতি', 'খেলাধুলা', 'আন্তর্জাতিক', 'বিনোদন', 'প্রযুক্তি', 'উক্তি'];

const SEED = {
  settings: {
    name: 'নিউজকার্ড', suffix: '২৪',
    about: 'ফটোকার্ড, প্রধান সংবাদ আর ভিডিও, এক জায়গায়',
    url: 'newscard24.com', location: 'ঢাকা',
  },
  ticker: [
    'রাজধানীতে নতুন বৈদ্যুতিক বাস সার্ভিস চালু হচ্ছে আগামী সপ্তাহ থেকে',
    'আবহাওয়া অধিদপ্তরের সর্বশেষ পূর্বাভাস প্রকাশিত, উত্তরে শীত বাড়বে',
    'নতুন বিনিয়োগ নীতিমালা ঘোষণা করল অর্থ মন্ত্রণালয়',
    'শীতকালীন ফলের বাজারে দাম কমেছে, খুশি ক্রেতারা',
  ],
  cards: [
    { id: 'c1', status: 'published', category: 'জাতীয়', frame: 'crimson', breaking: true,
      headline: 'রাজধানীতে চালু হচ্ছে বৈদ্যুতিক বাস: অফিস সময়ে প্রতি ১০ মিনিট পরপর ছাড়বে',
      tagline: 'সূত্র: সড়ক পরিবহন কর্তৃপক্ষ', image: 'img/bus.jpg', date: '2026-12-05', shares: 5400, body: "রাজধানীর যানজট কমাতে আগামী সপ্তাহ থেকে তিনটি রুটে বৈদ্যুতিক বাস চালু হচ্ছে। প্রথম ধাপে মোট ৬০টি বাস চলবে, অফিস সময়ে প্রতি ১০ মিনিট পরপর এবং অন্য সময়ে ২০ মিনিট পরপর বাস ছাড়বে।\n\nকর্তৃপক্ষ জানিয়েছে, ভাড়া হবে বর্তমান এসি বাসের সমান। যাত্রীরা র‍্যাপিড পাস ও মোবাইল অ্যাপে ভাড়া দিতে পারবেন। প্রতিটি টার্মিনালে চার্জিং স্টেশন বসানোর কাজ শেষ পর্যায়ে।\n\nপরিবহন বিশেষজ্ঞরা বলছেন, নিয়মিত সময়সূচি মানা গেলে ব্যক্তিগত গাড়ির ব্যবহার কিছুটা কমবে এবং শব্দ ও বায়ুদূষণও কমবে।" },
    { id: 'c2', status: 'published', category: 'অর্থনীতি', frame: 'teal', breaking: false,
      headline: 'শীতের শুরুতে ফলের বাজারে স্বস্তি, কমলা আর মাল্টার দাম কমেছে কেজিতে ৪০ টাকা',
      tagline: 'কারওয়ান বাজার থেকে নিজস্ব প্রতিবেদক', image: 'img/market.jpg', date: '2026-12-05', shares: 3200, body: "শীত মৌসুমের শুরুতে দেশি ও আমদানি করা ফলের সরবরাহ বেড়েছে। কারওয়ান বাজারে গত সপ্তাহের তুলনায় কমলা ও মাল্টার দাম কেজিতে ৩০ থেকে ৪০ টাকা কমেছে।\n\nপাইকারি ব্যবসায়ীরা জানান, বন্দরে আটকে থাকা চালান খালাস হওয়ায় বাজারে সরবরাহ স্বাভাবিক হয়েছে। খুচরা বাজারেও এর প্রভাব পড়তে শুরু করেছে।\n\nক্রেতারা বলছেন, দাম কমলেও আপেল ও আঙুরের দাম এখনো আগের মতোই রয়েছে।" },
    { id: 'c3', status: 'published', category: 'বিনোদন', frame: 'amber', breaking: false,
      headline: 'রাজধানীতে শুরু হলো তিন দিনের শীতকালীন ফুলমেলা, প্রথম দিনেই দর্শনার্থীর ভিড়',
      tagline: 'শিল্পকলা একাডেমি প্রাঙ্গণে', image: 'img/flower.jpg', date: '2026-12-05', shares: 980, body: "শিল্পকলা একাডেমি প্রাঙ্গণে শুরু হয়েছে তিন দিনের শীতকালীন ফুলমেলা। দেশের বিভিন্ন জেলার ৪০টির বেশি নার্সারি এবারের মেলায় অংশ নিচ্ছে।\n\nমেলায় ডালিয়া, চন্দ্রমল্লিকা, গাঁদা ও নানা জাতের গোলাপের চারা পাওয়া যাচ্ছে। প্রথম দিনেই হাজারো দর্শনার্থী মেলায় এসেছেন। মেলা চলবে প্রতিদিন সকাল ১০টা থেকে রাত ৮টা পর্যন্ত।" },
    { id: 'c4', status: 'published', category: 'জাতীয়', frame: 'cobalt', breaking: false,
      headline: 'শীতের ছুটিতে জমে উঠেছে ঐতিহাসিক স্থাপনাগুলো, হোটেল-মোটেলে উপচে পড়া ভিড়',
      tagline: 'পর্যটন করপোরেশন', image: 'img/heritage.jpg', date: '2026-12-04', shares: 6100, body: "শীতের ছুটিতে দেশের ঐতিহাসিক স্থাপনাগুলোতে পর্যটকের ভিড় বেড়েছে। বিভিন্ন জেলার প্রত্নস্থল ও জাদুঘরে গত দুই সপ্তাহে দর্শনার্থী আগের বছরের তুলনায় প্রায় দ্বিগুণ।\n\nস্থানীয় হোটেল-মোটেলগুলোর বেশির ভাগ কক্ষ আগামী দুই সপ্তাহের জন্য অগ্রিম বুকিং হয়ে গেছে। পর্যটন করপোরেশন ভিড় সামলাতে অতিরিক্ত গাইড নিয়োগ দিয়েছে।" },
    { id: 'c5', status: 'published', category: 'আন্তর্জাতিক', frame: 'crimson', breaking: false,
      headline: 'এশিয়ার পর্যটন খাতে ঘুরে দাঁড়ানোর গল্প, এক বছরে পর্যটক বেড়েছে ২২ শতাংশ',
      tagline: 'আন্তর্জাতিক ডেস্ক', image: 'img/tourism.jpg', date: '2026-12-05', shares: 0, body: "করোনার পর ধাক্কা সামলে এশিয়ার পর্যটন খাত আবার ঘুরে দাঁড়িয়েছে। আঞ্চলিক পর্যটন সংস্থার হিসাবে গত এক বছরে এই অঞ্চলে পর্যটক বেড়েছে ২২ শতাংশ।\n\nবিশ্লেষকরা বলছেন, সহজ ভিসা নীতি ও নতুন বিমান রুট এই প্রবৃদ্ধির বড় কারণ।" },
    { id: 'c6', status: 'published', category: 'উক্তি', frame: 'amber', breaking: false,
      headline: 'পরিবেশবান্ধব কারখানাই আগামী দিনের রপ্তানির সবচেয়ে বড় ভরসা',
      tagline: 'রপ্তানিকারকদের মতবিনিময় সভায় এক বক্তা', image: '', date: '2026-12-05', shares: 1450, body: "রপ্তানিকারকদের এক মতবিনিময় সভায় বক্তারা বলেন, ইউরোপ ও আমেরিকার ক্রেতারা এখন পরিবেশবান্ধব কারখানায় তৈরি পণ্যকে অগ্রাধিকার দিচ্ছেন।\n\nসভায় জানানো হয়, দেশে সবুজ কারখানার সংখ্যা প্রতিবছর বাড়ছে এবং এর সুফল রপ্তানি আয়ে দেখা যাচ্ছে।" },
    { id: 'c7', status: 'published', category: 'খেলাধুলা', frame: 'teal', breaking: false,
      headline: 'জাতীয় স্কুল ক্রিকেটের ফাইনাল আজ, মুখোমুখি রাজশাহী ও সিলেট',
      tagline: 'খেলা শুরু দুপুর ২টায়', image: '', date: '2026-12-05', shares: 2100, body: "জাতীয় স্কুল ক্রিকেট টুর্নামেন্টের ফাইনালে আজ মুখোমুখি হচ্ছে রাজশাহী ও সিলেট বিভাগ। খেলা শুরু হবে দুপুর দুইটায়।\n\nদুই দলই গ্রুপ পর্বে অপরাজিত থেকে ফাইনালে উঠেছে। চ্যাম্পিয়ন দলের পাঁচজন খেলোয়াড় বয়সভিত্তিক জাতীয় দলের ক্যাম্পে ডাক পাবেন।" },
  ],
  lead: {
    category: 'অর্থনীতি', label: 'বিশেষ প্রতিবেদন',
    title: 'রপ্তানি আয়ে নতুন মাইলফলক: প্রযুক্তি ও তৈরি পোশাক খাতে রেকর্ড প্রবৃদ্ধি',
    summary: 'চলতি অর্থবছরের প্রথম পাঁচ মাসে দেশের রপ্তানি আয়ে বড় প্রবৃদ্ধি এসেছে। তথ্যপ্রযুক্তি সেবা এবং পরিবেশবান্ধব কারখানায় তৈরি পোশাকের চাহিদা বাড়ায় নতুন বাজারেও প্রবেশ করছেন রপ্তানিকারকরা।',
    image: 'img/office.jpg', body: "রপ্তানি উন্নয়ন ব্যুরোর সর্বশেষ হিসাবে জুলাই থেকে নভেম্বর পর্যন্ত পাঁচ মাসে রপ্তানি আয় আগের বছরের একই সময়ের তুলনায় ১৪ শতাংশ বেড়েছে। এর মধ্যে তৈরি পোশাক খাতের অবদান সবচেয়ে বেশি।\n\nতথ্যপ্রযুক্তি সেবা রপ্তানিও এ সময় উল্লেখযোগ্য হারে বেড়েছে। সফটওয়্যার ও আউটসোর্সিং প্রতিষ্ঠানগুলো ইউরোপ ও মধ্যপ্রাচ্যে নতুন ক্রেতা পেয়েছে।\n\nঅর্থনীতিবিদরা বলছেন, এই ধারা ধরে রাখতে বন্দর ব্যবস্থাপনা উন্নত করা ও জ্বালানি সরবরাহ নিশ্চিত করা জরুরি।", author: 'নিজস্ব প্রতিবেদক', updated: '১৫ মিনিট আগে',
  },
  mostRead: [
    { title: 'ডিজিটাল ব্যাংকিং সেবায় যুক্ত হলো নতুন ৫টি ফিচার, গ্রাহকদের জন্য বড় সুখবর', category: 'অর্থনীতি', reads: 45260 },
    { title: 'আগামী সপ্তাহ থেকে দেশের সব বিভাগে তাপমাত্রা কমার পূর্বাভাস', category: 'আবহাওয়া', reads: 38900 },
    { title: 'বিশ্ববিদ্যালয় ভর্তি পরীক্ষার নতুন নীতিমালা প্রকাশ, আবেদনের তারিখ ঘোষণা', category: 'শিক্ষা', reads: 31450 },
    { title: 'স্মার্টফোনে এআই প্রযুক্তির ব্যবহার: দৈনন্দিন কাজ সহজ করছে যে অ্যাপগুলো', category: 'প্রযুক্তি', reads: 27800 },
    { title: 'সাপ্তাহিক ছুটিতে ঢাকার যেসব দর্শনীয় স্থানে পরিবার নিয়ে ঘুরতে যেতে পারেন', category: 'জীবনযাপন', reads: 22140 },
  ],
  videos: [
    { yt: 'aqz-KE-bpKQ', title: 'বিশেষ সংবাদ বুলেটিন: ডিজিটাল বাংলাদেশের নতুন প্রযুক্তিগত অগ্রগতি', dur: '০৮:২০' },
    { yt: 'LXb3EKWsInQ', title: 'প্রকৃতি ও পরিবেশ: বাংলাদেশের সুন্দরবন ও জীববৈচিত্র্য', dur: '০৬:১৫' },
    { yt: 'ScMzIvxBSi4', title: 'সোশ্যাল মিডিয়া ট্রেন্ড: কীভাবে তৈরি হয় ভাইরাল ফটোকার্ড', dur: '০৩:৪৫' },
  ],
};

/* লাইভ ডেটা: আর্টিফ্যাক্টের শেয়ার্ড ডেটাবেস। site/main এ সাইটের সেটিং, cards কালেকশনে ফটোকার্ড।
   ডেটাবেস না পেলে (লোকাল প্রিভিউ) ডেমো ডেটা মেমোরিতে চলে, সেভ হয় না */
const Live = (() => {
  let db = null, assets = null, dl = null, user = null;
  let site = null, cards = [], mode = 'loading', canWrite = false;
  let siteReady = false, cardsReady = false;
  const subs = new Set();
  const state = () => ({ mode, canWrite, settings: site?.settings || SEED.settings, ticker: site?.ticker || [], lead: site?.lead || null,
    mostRead: site?.mostRead || [], videos: site?.videos || [], cards, empty: mode === 'live' && siteReady && !site });
  const emit = () => subs.forEach((f) => f(state()));
  const use = (n) => (window.claude && typeof window.claude.use === 'function' ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
  // ডেটাবেস না থাকলে (যেমন GitHub Pages) ব্রাউজারের localStorage এ সেভ হয়
  const LOCAL_KEY = 'newscard24:data';
  const toLocal = () => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); } catch (e) {}
    const s = saved || structuredClone(SEED);
    cards = s.cards || []; delete s.cards; site = s; mode = 'local'; canWrite = true; emit();
  };
  const persistLocal = () => {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...site, cards })); return true; }
    catch (e) { Live.onError?.('ব্রাউজারের স্টোরেজ ভরে গেছে, পুরোনো কার্ড মুছে আবার চেষ্টা করুন'); return false; }
  };
  let writing = Promise.resolve();
  const queue = (fn) => (writing = writing.then(fn, fn));

  async function init() {
    [db, assets, dl, user] = await Promise.all([use('db'), use('assets'), use('downloads'), use('user')]);
    if (!db) return toLocal();
    mode = 'live';
    const w = user ? await user.can('data.write').catch(() => null) : null;
    canWrite = w !== false;
    const slow = setTimeout(() => { if (!siteReady) { mode = 'slow'; emit(); } }, 10000);
    db.doc('site/main').onSnapshot((s) => {
      site = s.exists ? s.data() : null;
      if (!s.metadata.fromCache) { siteReady = true; clearTimeout(slow); if (mode === 'slow') mode = 'live'; }
      emit();
    }, () => { clearTimeout(slow); mode = 'error'; emit(); });
    db.collection('cards').onSnapshot((q) => {
      cards = q.docs.map((d) => ({ ...d.data(), id: d.id }));
      cardsReady = true; emit();
    }, () => {});
  }

  const strip = (c) => { const { id, ...rest } = c; return rest; };
  async function saveSite(patch) {
    site = { ...(site || {}), ...structuredClone(patch) };
    emit();
    if (mode === 'local') return persistLocal();
    const body = structuredClone(site);
    return queue(() => db.doc('site/main').set(body)).then(() => true, onWriteError);
  }
  async function saveCard(card) {
    const i = cards.findIndex((c) => c.id === card.id);
    if (i >= 0) cards[i] = { ...card }; else cards.unshift({ ...card });
    emit();
    if (mode === 'local') return persistLocal();
    return db.collection('cards').doc(card.id).set(strip(card)).then(() => true, onWriteError);
  }
  async function deleteCard(id) {
    cards = cards.filter((c) => c.id !== id); emit();
    if (mode === 'local') return persistLocal();
    return db.collection('cards').doc(id).delete().then(() => true, onWriteError);
  }
  async function resetDemo() {
    const s = structuredClone(SEED);
    const list = s.cards; delete s.cards;
    if (mode === 'local') { site = s; cards = list; emit(); return persistLocal(); }
    try {
      await Promise.all(cards.filter((c) => !list.some((x) => x.id === c.id)).map((c) => db.collection('cards').doc(c.id).delete()));
      await Promise.all(list.map((c) => db.collection('cards').doc(c.id).set(strip(c))));
      await queue(() => db.doc('site/main').set(s));
      return true;
    } catch (e) { return onWriteError(e); }
  }
  function onWriteError(e) {
    if (e && e.code === 'invalid_argument') { canWrite = false; emit(); }
    Live.onError?.(e?.code === 'quota_exceeded' ? 'ডেটাবেসে জায়গা নেই, পুরোনো কার্ড মুছে আবার চেষ্টা করুন' : 'সেভ করা যায়নি, আপনার এডিট করার অনুমতি নেই বা সংযোগ নেই');
    return false;
  }

  /* ছবি: সম্ভব হলে আর্টিফ্যাক্টের ফাইল স্টোরে আপলোড, নাহলে ডেটা URL */
  async function uploadImage(dataURL) {
    if (!assets) return dataURL;
    const blob = await (await fetch(dataURL)).blob();
    const r = await assets.upload(blob);
    return r.url;
  }
  const canDownload = () => mode === 'local' || !!dl;
  async function download(canvas, name) {
    const filename = (name || 'photocard') + '.png';
    let blob;
    try { blob = await new Promise((res) => canvas.toBlob(res, 'image/png')); } catch (e) { blob = null; }
    if (!blob) { Live.onError?.('এই ছবিটি ডাউনলোড করা যাচ্ছে না'); return; }
    if (dl) {
      try { await dl.save({ filename, data: blob }); }
      catch (e) { if (e?.code !== 'declined') Live.onError?.('ডাউনলোড করা যায়নি'); }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename; a.click();
  }

  return { init, subscribe: (f) => { subs.add(f); f(state()); return () => subs.delete(f); }, state,
    saveSite, saveCard, deleteCard, resetDemo, uploadImage, download, canDownload,
    uid: () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), onError: null };
})();

/* বাংলা সংখ্যা ও তারিখ */
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const bn = (v) => String(v).replace(/\d/g, (d) => BN_DIGITS[d]);
const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const BN_DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
function bnDate(iso, withDay = false) {
  const d = iso ? new Date(iso + 'T00:00:00') : new Date();
  const s = `${bn(d.getDate())} ${BN_MONTHS[d.getMonth()]} ${bn(d.getFullYear())}`;
  return withDay ? `${BN_DAYS[d.getDay()]}, ${s}` : s;
}
function bnCount(n) {
  if (n >= 1000) return bn((n / 1000).toFixed(1).replace(/\.0$/, '')) + ' হাজার';
  return bn(n);
}
const bnNum = (n) => bn(n.toLocaleString('en-IN'));
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeImg = (u) => (typeof u === 'string' && /^(img\/|\/_blob\/|https:\/\/|data:image\/)/.test(u) ? u : '');
