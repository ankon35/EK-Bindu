/* নিউজকার্ড২৪ ডেটা */

const FRAMES = {
  crimson: { name: 'লাল', color: '#d81e44' },
  amber:   { name: 'হলুদ', color: '#e8a23a' },
  teal:    { name: 'সবুজ', color: '#17917f' },
  cobalt:  { name: 'নীল', color: '#2f62d9' },
};

// শুরুর বিভাগ। আসল তালিকা অ্যাডমিন প্যানেল থেকে আসে (Supabase এ categories টেবিল)
const CATEGORIES = [
  { name: 'শীর্ষ ফটোকার্ড', slug: 'top-photocards', icon: 'flame' },
  { name: 'সর্বশেষ আপডেট', slug: 'latest-updates', icon: 'bell-ring' },
  { name: 'শীর্ষ জাতীয় খবর', slug: 'national', icon: 'flag' },
  { name: 'শীর্ষ আন্তর্জাতিক', slug: 'international', icon: 'earth' },
  { name: 'বাড়ি বিক্রি', slug: 'house-sale', icon: 'house' },
  { name: 'গাড়ি বিক্রি', slug: 'car-sale', icon: 'car-front' },
  { name: 'সফলতার গল্প', slug: 'success-stories', icon: 'trophy' },
];
// বিভাগের আইকন বেছে নেওয়ার তালিকা
const CAT_ICONS = ['flame', 'bell-ring', 'flag', 'earth', 'house', 'car-front', 'trophy', 'crown', 'star', 'zap', 'newspaper', 'landmark', 'globe', 'plane', 'key-round', 'building-2', 'medal', 'award', 'sparkles', 'heart', 'hand-heart', 'users', 'briefcase', 'banknote', 'shopping-bag', 'tag', 'megaphone', 'mic', 'vote', 'scale', 'graduation-cap', 'stethoscope', 'wheat', 'cloud-sun', 'film', 'camera', 'circle-play', 'trending-up', 'image', 'clock', 'layers'];

const SEED = {
  settings: {
    name: 'Ekbindu News', suffix: '',
    about: 'ফটোকার্ড, প্রধান সংবাদ আর ভিডিও, এক জায়গায়',
    url: 'ekbindu.com', location: 'House 254 & 255, Grihoshoili Mizan Tower, Road No. 9, Dhaka 1212',
    editor: 'মোহাম্মদ সেলিম সরকার', owners: 'মীর হাবিবুর রহমান ও মোহাম্মদ ফিরোজউদ্দিন সরকার',
    links: { facebook: 'https://www.facebook.com/EkbinduNews', tiktok: '', youtube: '' },
    ads_client: '', ads_slots: {}, logo: '',
    socials: [
      { name: 'Ekbindu News', url: 'https://www.facebook.com/EkbinduNews' },
      { name: 'MMH International 24 Update', url: 'https://www.facebook.com/mmhinternational24update' },
      { name: 'মানবতার ফেরিওয়ালা', url: 'https://www.facebook.com/profile.php?id=61581707717559' },
      { name: 'IBL International', url: 'https://www.facebook.com/iblinternational' },
    ],
  },
  categories: CATEGORIES,
  ticker: [
    'রাজধানীতে নতুন বৈদ্যুতিক বাস সার্ভিস চালু হচ্ছে আগামী সপ্তাহ থেকে',
    'আবহাওয়া অধিদপ্তরের সর্বশেষ পূর্বাভাস প্রকাশিত, উত্তরে শীত বাড়বে',
    'নতুন বিনিয়োগ নীতিমালা ঘোষণা করল অর্থ মন্ত্রণালয়',
    'শীতকালীন ফলের বাজারে দাম কমেছে, খুশি ক্রেতারা',
  ],
  cards: [
    { id: 'c1', status: 'published', category: 'শীর্ষ জাতীয় খবর', frame: 'crimson', breaking: true,
      headline: 'রাজধানীতে চালু হচ্ছে বৈদ্যুতিক বাস: অফিস সময়ে প্রতি ১০ মিনিট পরপর ছাড়বে',
      tagline: 'সূত্র: সড়ক পরিবহন কর্তৃপক্ষ', image: 'img/bus.jpg', date: '2026-12-05', shares: 5400, body: "রাজধানীর যানজট কমাতে আগামী সপ্তাহ থেকে তিনটি রুটে বৈদ্যুতিক বাস চালু হচ্ছে। প্রথম ধাপে মোট ৬০টি বাস চলবে, অফিস সময়ে প্রতি ১০ মিনিট পরপর এবং অন্য সময়ে ২০ মিনিট পরপর বাস ছাড়বে।\n\nকর্তৃপক্ষ জানিয়েছে, ভাড়া হবে বর্তমান এসি বাসের সমান। যাত্রীরা র‍্যাপিড পাস ও মোবাইল অ্যাপে ভাড়া দিতে পারবেন। প্রতিটি টার্মিনালে চার্জিং স্টেশন বসানোর কাজ শেষ পর্যায়ে।\n\nপরিবহন বিশেষজ্ঞরা বলছেন, নিয়মিত সময়সূচি মানা গেলে ব্যক্তিগত গাড়ির ব্যবহার কিছুটা কমবে এবং শব্দ ও বায়ুদূষণও কমবে।" },
    { id: 'c2', status: 'published', category: 'সর্বশেষ আপডেট', frame: 'teal', breaking: false,
      headline: 'শীতের শুরুতে ফলের বাজারে স্বস্তি, কমলা আর মাল্টার দাম কমেছে কেজিতে ৪০ টাকা',
      tagline: 'কারওয়ান বাজার থেকে নিজস্ব প্রতিবেদক', image: 'img/market.jpg', date: '2026-12-05', shares: 3200, body: "শীত মৌসুমের শুরুতে দেশি ও আমদানি করা ফলের সরবরাহ বেড়েছে। কারওয়ান বাজারে গত সপ্তাহের তুলনায় কমলা ও মাল্টার দাম কেজিতে ৩০ থেকে ৪০ টাকা কমেছে।\n\nপাইকারি ব্যবসায়ীরা জানান, বন্দরে আটকে থাকা চালান খালাস হওয়ায় বাজারে সরবরাহ স্বাভাবিক হয়েছে। খুচরা বাজারেও এর প্রভাব পড়তে শুরু করেছে।\n\nক্রেতারা বলছেন, দাম কমলেও আপেল ও আঙুরের দাম এখনো আগের মতোই রয়েছে।" },
    { id: 'c3', status: 'published', category: 'শীর্ষ ফটোকার্ড', frame: 'amber', breaking: false,
      headline: 'রাজধানীতে শুরু হলো তিন দিনের শীতকালীন ফুলমেলা, প্রথম দিনেই দর্শনার্থীর ভিড়',
      tagline: 'শিল্পকলা একাডেমি প্রাঙ্গণে', image: 'img/flower.jpg', date: '2026-12-05', shares: 980, body: "শিল্পকলা একাডেমি প্রাঙ্গণে শুরু হয়েছে তিন দিনের শীতকালীন ফুলমেলা। দেশের বিভিন্ন জেলার ৪০টির বেশি নার্সারি এবারের মেলায় অংশ নিচ্ছে।\n\nমেলায় ডালিয়া, চন্দ্রমল্লিকা, গাঁদা ও নানা জাতের গোলাপের চারা পাওয়া যাচ্ছে। প্রথম দিনেই হাজারো দর্শনার্থী মেলায় এসেছেন। মেলা চলবে প্রতিদিন সকাল ১০টা থেকে রাত ৮টা পর্যন্ত।" },
    { id: 'c4', status: 'published', category: 'শীর্ষ জাতীয় খবর', frame: 'cobalt', breaking: false,
      headline: 'শীতের ছুটিতে জমে উঠেছে ঐতিহাসিক স্থাপনাগুলো, হোটেল-মোটেলে উপচে পড়া ভিড়',
      tagline: 'পর্যটন করপোরেশন', image: 'img/heritage.jpg', date: '2026-12-04', shares: 6100, body: "শীতের ছুটিতে দেশের ঐতিহাসিক স্থাপনাগুলোতে পর্যটকের ভিড় বেড়েছে। বিভিন্ন জেলার প্রত্নস্থল ও জাদুঘরে গত দুই সপ্তাহে দর্শনার্থী আগের বছরের তুলনায় প্রায় দ্বিগুণ।\n\nস্থানীয় হোটেল-মোটেলগুলোর বেশির ভাগ কক্ষ আগামী দুই সপ্তাহের জন্য অগ্রিম বুকিং হয়ে গেছে। পর্যটন করপোরেশন ভিড় সামলাতে অতিরিক্ত গাইড নিয়োগ দিয়েছে।" },
    { id: 'c5', status: 'published', category: 'শীর্ষ আন্তর্জাতিক', frame: 'crimson', breaking: false,
      headline: 'এশিয়ার পর্যটন খাতে ঘুরে দাঁড়ানোর গল্প, এক বছরে পর্যটক বেড়েছে ২২ শতাংশ',
      tagline: 'আন্তর্জাতিক ডেস্ক', image: 'img/tourism.jpg', date: '2026-12-05', shares: 0, body: "করোনার পর ধাক্কা সামলে এশিয়ার পর্যটন খাত আবার ঘুরে দাঁড়িয়েছে। আঞ্চলিক পর্যটন সংস্থার হিসাবে গত এক বছরে এই অঞ্চলে পর্যটক বেড়েছে ২২ শতাংশ।\n\nবিশ্লেষকরা বলছেন, সহজ ভিসা নীতি ও নতুন বিমান রুট এই প্রবৃদ্ধির বড় কারণ।" },
    { id: 'c6', status: 'published', category: 'সফলতার গল্প', frame: 'amber', breaking: false,
      headline: 'পরিবেশবান্ধব কারখানাই আগামী দিনের রপ্তানির সবচেয়ে বড় ভরসা',
      tagline: 'রপ্তানিকারকদের মতবিনিময় সভায় এক বক্তা', image: '', date: '2026-12-05', shares: 1450, body: "রপ্তানিকারকদের এক মতবিনিময় সভায় বক্তারা বলেন, ইউরোপ ও আমেরিকার ক্রেতারা এখন পরিবেশবান্ধব কারখানায় তৈরি পণ্যকে অগ্রাধিকার দিচ্ছেন।\n\nসভায় জানানো হয়, দেশে সবুজ কারখানার সংখ্যা প্রতিবছর বাড়ছে এবং এর সুফল রপ্তানি আয়ে দেখা যাচ্ছে।" },
    { id: 'c7', status: 'published', category: 'সর্বশেষ আপডেট', frame: 'teal', breaking: false,
      headline: 'জাতীয় স্কুল ক্রিকেটের ফাইনাল আজ, মুখোমুখি রাজশাহী ও সিলেট',
      tagline: 'খেলা শুরু দুপুর ২টায়', image: '', date: '2026-12-05', shares: 2100, body: "জাতীয় স্কুল ক্রিকেট টুর্নামেন্টের ফাইনালে আজ মুখোমুখি হচ্ছে রাজশাহী ও সিলেট বিভাগ। খেলা শুরু হবে দুপুর দুইটায়।\n\nদুই দলই গ্রুপ পর্বে অপরাজিত থেকে ফাইনালে উঠেছে। চ্যাম্পিয়ন দলের পাঁচজন খেলোয়াড় বয়সভিত্তিক জাতীয় দলের ক্যাম্পে ডাক পাবেন।" },
    { id: 'c8', status: 'published', category: 'সফলতার গল্প', frame: 'cobalt', breaking: false,
      headline: 'দেশের ৬৪ জেলায় চালু হলো বিনামূল্যে ফ্রিল্যান্সিং প্রশিক্ষণ, প্রথম ধাপে ১০ হাজার তরুণ',
      tagline: 'তথ্যপ্রযুক্তি বিভাগ', image: 'img/office.jpg', date: '2026-12-04', shares: 1800, body: "তরুণদের অনলাইনে আয়ের পথ খুলে দিতে দেশের ৬৪ জেলায় একযোগে বিনামূল্যে ফ্রিল্যান্সিং প্রশিক্ষণ শুরু হয়েছে। প্রথম ধাপে ১০ হাজার তরুণ-তরুণী তিন মাসের এই প্রশিক্ষণ পাবেন।\n\nপ্রশিক্ষণে গ্রাফিক ডিজাইন, ওয়েব ডেভেলপমেন্ট ও ডিজিটাল মার্কেটিং শেখানো হবে। প্রতিটি জেলা শহরের তথ্যপ্রযুক্তি কেন্দ্রে সপ্তাহে চার দিন ক্লাস হবে।\n\nআয়োজকরা জানিয়েছেন, প্রশিক্ষণ শেষে সেরা অংশগ্রহণকারীদের দেশি প্রতিষ্ঠানে শিক্ষানবিশ হিসেবে কাজের সুযোগ দেওয়া হবে।" },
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

/* ডেটা লেয়ার, দুটি মোড:
   - supabase: assets/config.js এ Supabase দেওয়া থাকলে সব ডেটা Supabase থেকে আসে (আসল সাইট)
   - local:    Supabase না থাকলে ব্রাউজারের localStorage (ডেমো); সার্ভার ডেটা পাঠালে সেটাই থাকে */
const Live = (() => {
  let sb = null;
  let site = null, cards = [], mode = 'loading', canWrite = false, error = '';
  let authUser = null, siteReady = false, me = null;
  const subs = new Set();
  const state = () => ({ mode, canWrite, error, user: authUser, me: mode === 'supabase' ? me : LOCAL_ME,
    needsLogin: mode === 'supabase' && !authUser,
    settings: site?.settings || SEED.settings, ticker: site?.ticker || [], lead: site?.lead || null,
    categories: Array.isArray(site?.categories) ? site.categories : CATEGORIES,
    mostRead: site?.mostRead || [], videos: site?.videos || [], cards,
    empty: mode === 'supabase' && siteReady && !site?.hasSettings && !cards.length });
  const emit = () => subs.forEach((f) => f(state()));

  // ডেমো মোডে একজনই, সব অনুমতিসহ
  const LOCAL_ME = { id: 'local', role: 'super', perms: [], name: '', email: '', active: true };
  // ---------- local ----------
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

  // ---------- supabase ----------
  const CARD_FIELDS = ['id', 'status', 'category', 'frame', 'breaking', 'trending', 'headline', 'tagline', 'body', 'image', 'date', 'shares'];
  // কে বানিয়েছে আর কখন; শুধু পড়া হয়, লেখা হয় ডেটাবেসেই
  const OWNER_FIELDS = ['created_by', 'created_at'];
  const toRow = (c) => Object.fromEntries(CARD_FIELDS.map((k) => [k, c[k] ?? (k === 'breaking' || k === 'trending' ? false : k === 'shares' ? 0 : '')]));
  const leadToRow = (l) => ({ id: 1, category: l.category || '', label: l.label || '', title: l.title || '', summary: l.summary || '',
    body: l.body || '', image: l.image || '', author: l.author || '', updated_label: l.updated || 'এইমাত্র' });
  const sbConfig = () => {
    const c = window.NEWSCARD_CONFIG;
    return c && /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(c.supabaseUrl || '') && c.supabaseAnonKey ? c : null;
  };
  const loadScript = (src) => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
  const sbOk = (r) => {
    if (r && r.error) throw r.error;
    return r;
  };

  // বিভাগের ঘর: প্রচ্ছদের বিভাগ কার্ডে ছবি, বর্ণনা আর ফেসবুক পেজ
  const TICKER_MAX = 30;
  const CAT_FIELDS = ['name', 'slug', 'icon', 'blurb', 'image', 'fb_name', 'fb_url'];
  const catRow = (c) => Object.fromEntries(CAT_FIELDS.map((k) => [k, k === 'icon' ? c.icon || 'layers' : c[k] || '']));
  // সার্ভার থেকে আসা বা Supabase থেকে আনা সারি → সাইটের অবস্থা
  function sbApply(raw) {
    const l = raw.lead;
    site = {
      hasSettings: !!raw.settings,
      settings: raw.settings ? { ...SEED.settings, ...raw.settings } : SEED.settings,
      lead: l ? { category: l.category, label: l.label, title: l.title, summary: l.summary, body: l.body, image: l.image, author: l.author, updated: l.updated_label } : null,
      ticker: raw.ticker.map((t) => t.text),
      categories: Array.isArray(raw.categories) ? raw.categories.map(catRow) : null,
      videos: raw.videos.map((v) => ({ yt: v.yt_id, title: v.title, dur: v.duration })),
    };
    cards = raw.cards;
    error = '';
    mode = 'supabase';
  }
  // বদল না হলে আবার আঁকার দরকার নেই (প্রথম HTML সার্ভার থেকে এলে ছবি ঝিলমিল করে না)
  const pick = (o, keys) => (o ? keys.map((k) => o[k] ?? null) : null);
  const sig = () => JSON.stringify([mode, canWrite, authUser, me, pick(site?.settings, ['name', 'suffix', 'about', 'url', 'location', 'editor', 'owners', 'ads_client', 'ads_slots', 'socials', 'links', 'logo']),
    pick(site?.lead, ['category', 'label', 'title', 'summary', 'image', 'author', 'updated']), site?.ticker, site?.categories, site?.videos,
    cards.map((c) => pick(c, CARD_FIELDS.filter((k) => k !== 'body'))).sort((a, b) => (a[0] < b[0] ? -1 : 1))]);
  let lastSig = '', wantFull = false, full = false;

  let ownerCols = true;
  // withCards=false: শুধু ছোট টেবিলগুলো (সেটিংস, প্রধান সংবাদ, টিকার, ভিডিও, বিভাগ), সংবাদের তালিকা যেমন আছে থাকে
  async function sbLoad({ withCards = true } = {}) {
    try {
      const [st, ld, tk, vd, cd, ct] = await Promise.all([
        sb.from('settings').select('name,suffix,about,url,location,editor,owners,ads_client,ads_slots,socials,links,logo').eq('id', 1).maybeSingle(),
        // সংবাদ আর লিড স্টোরি শুধু লগইন করা মেম্বার সরাসরি পড়তে পারেন (পাঠক পান সার্ভারের পাতা থেকে)
        authUser ? sb.from('lead_story').select('*').eq('id', 1).maybeSingle() : { data: null },
        sb.from('ticker_items').select('text').order('position'),
        sb.from('videos').select('yt_id,title,duration').order('position'),
        !withCards ? { data: cards } : authUser ? sb.from('cards').select(CARD_FIELDS.join(',') + ',views,updated_at' + (ownerCols ? ',' + OWNER_FIELDS.join(',') : '')).order('date', { ascending: false }).order('id', { ascending: false }).limit(500) : { data: [] },
        // টেবিল না থাকলেও (পুরোনো ডেটাবেস) সাইট চলে, তখন শুরুর বিভাগগুলো
        sb.from('categories').select(CAT_FIELDS.join(',')).order('position')
          .then((r) => (r.error ? sb.from('categories').select('name,slug,icon').order('position') : r)) // কার্ডের ঘর না থাকা পুরোনো ডেটাবেস
          .then((r) => r, () => ({ data: null })),
      ]);
      // পুরোনো ডেটাবেসে created_by কলাম নেই: সেটা ছাড়া আবার আনি
      if (cd.error && ownerCols && /created_by|created_at/.test(cd.error.message || '')) { ownerCols = false; return sbLoad({ withCards }); }
      [st, ld, tk, vd, cd].forEach(sbOk);
      sbApply({ settings: st.data, lead: ld.data, ticker: tk.data, videos: vd.data, cards: cd.data, categories: ct.error ? null : ct.data });
      if (withCards) full = true;
    } catch (e) {
      if (boot && !full && !wantFull) return; // সার্ভারের ডেটা দিয়েই পাতা চলছে
      mode = 'error';
      error = /relation|does not exist|schema cache/i.test(e?.message || '')
        ? 'Supabase এ টেবিল পাওয়া যায়নি। supabase/schema.sql চালান'
        : 'Supabase থেকে ডেটা আনা যায়নি: ' + (e?.message || 'সংযোগ নেই');
    }
    siteReady = true;
    const now = sig();
    if (now !== lastSig || wantFull) { lastSig = now; wantFull = false; emit(); }
  }
  async function sbAuth() {
    const { data } = await sb.auth.getSession();
    const u = data.session?.user;
    authUser = u ? { id: u.id, email: u.email } : null;
    canWrite = false; me = null;
    if (!authUser) return;
    const r = await sb.from('members').select('user_id,email,name,role,perms,active').eq('user_id', u.id).maybeSingle();
    if (!r.error) {
      const m = r.data;
      me = m ? { id: m.user_id, email: m.email, name: m.name || '', role: m.role, perms: m.perms || [], active: m.active } : null;
      canWrite = !!(me && me.active);
      return;
    }
    // members টেবিল নেই (পুরোনো ডেটাবেস): অ্যাডমিন মানেই সব অনুমতি
    const a = await sb.rpc('is_admin');
    canWrite = a.data === true;
    if (canWrite) me = { id: u.id, email: u.email, name: '', role: 'super', perms: [], active: true };
  }
  let started = null;
  const initSupabase = (cfg) => started || (started = startSupabase(cfg));
  async function startSupabase(cfg) {
    if (!window.supabase) await loadScript('/assets/vendor/supabase.js');
    sb = window.supabase.createClient(cfg.supabaseUrl.replace(/\/$/, ''), cfg.supabaseAnonKey);
    await sbAuth();
    await sbLoad();
    sb.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setTimeout(async () => { await sbAuth(); await sbLoad(); }, 0);
      }
    });
    // অন্য কেউ পাবলিশ করলে সাথে সাথে আপডেট। সংবাদ বদলালে লাইভ বার্তাতেই পুরো সারিটা আসে, সেটাই বসাই;
    // সব সংবাদ (৫০০টা, প্রায় ৪০০KB) আবার আনি না, তাতে Supabase এর মাসিক ডেটা বাঁচে।
    // ছোট টেবিল বদলালে শুধু সেগুলোই আবার আনি
    let t, tAll;
    sb.channel('newscard').on('postgres_changes', { event: '*', schema: 'public' }, (p) => {
      if (p && p.table === 'cards') {
        if (cardChange(p)) return;
        clearTimeout(tAll); tAll = setTimeout(sbLoad, 400);
        return;
      }
      clearTimeout(t); t = setTimeout(() => sbLoad({ withCards: false }), 400);
    }).subscribe();
  }
  const CARD_KEEP = [...CARD_FIELDS, 'views', 'updated_at', ...OWNER_FIELDS];
  const newerFirst = (a, b) => (a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
  // লাইভ বার্তা থেকে একটা সংবাদ বসানো/বদলানো/সরানো। false মানে বার্তা অসম্পূর্ণ, তখন পুরো তালিকা আবার আনি
  function cardChange(p) {
    if (p.eventType === 'DELETE') {
      const id = p.old && p.old.id;
      if (!id) return false;
      const n = cards.length;
      cards = cards.filter((c) => c.id !== id);
      if (cards.length !== n) changed();
      return true;
    }
    const row = p.new;
    if (!row || !row.id || !CARD_FIELDS.every((k) => k in row)) return false;
    const i = cards.findIndex((c) => c.id === row.id), c = i >= 0 ? cards[i] : null;
    // কেউ সংবাদ পড়লে শুধু পড়ার সংখ্যা বদলায়
    if (c && CARD_FIELDS.every((k) => JSON.stringify(c[k] ?? null) === JSON.stringify(row[k] ?? null))) { c.views = row.views; return true; }
    // তালিকার (নতুন ৫০০টার) বাইরের পুরনো সংবাদ কেউ পড়লে তালিকায় আনি না
    if (!c && cards.length >= 500 && newerFirst(row, cards[cards.length - 1]) > 0) return true;
    const next = Object.fromEntries(CARD_KEEP.filter((k) => k in row).map((k) => [k, row[k]]));
    if (c) cards[i] = { ...c, ...next }; else cards.push(next);
    cards.sort(newerFirst);
    changed();
    return true;
  }
  function changed() {
    const now = sig();
    if (now !== lastSig) { lastSig = now; emit(); }
  }
  // সেভের পর পাঠকের পাতা (Vercel এর CDN এ জমা থাকে) নতুন করে বানাতে বলি। কয়েকটা সেভ একসাথে হলে একবারই
  let purgeT = 0;
  function purgePages() {
    clearTimeout(purgeT);
    purgeT = setTimeout(async () => {
      const token = sb && (await sb.auth.getSession()).data?.session?.access_token;
      if (token) fetch('/api/purge', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + token } }).catch(() => {});
    }, 800);
  }

  // সার্ভার পাতার সাথে ডেটা পাঠালে শুরুতেই সেটা দেখাই, Supabase পরে ধীরে লোড হয়
  const boot = typeof window !== 'undefined' && window.__NC_DATA__;
  if (boot) { sbApply(boot); siteReady = true; lastSig = sig(); }
  // Supabase এর মাসিক ডেটা সীমা ৯০% ছাড়ালে সার্ভার saver পাঠায়: তখন পাঠক গোনা বন্ধ থাকে (মাস শেষে আবার চালু)
  const saver = !!(boot && boot.saver);
  // যে পাতায় পুরো ডেটা লাগে (সংবাদের বিস্তারিত, অ্যাডমিন) সেখান থেকে ডাকা হয়
  function ensureFull(need = true) {
    if (full) return true;
    if (need) wantFull = true;
    const cfg = sbConfig();
    if (cfg) initSupabase(cfg).catch(() => { mode = 'error'; error = 'Supabase চালু করা যায়নি'; emit(); });
    return false;
  }

  // সার্ভারের তালিকায় সংবাদের বিস্তারিত থাকে না। পাঠকের পাতায় এক সংবাদ থেকে আরেকটায় গেলে শুধু সেই
  // সংবাদের লেখা আনি /api/card থেকে (Vercel এর CDN ক্যাশ হয়ে), Supabase থেকে সরাসরি না
  const bodyWait = new Set();
  function ensureBody(id) {
    const c = cards.find((x) => x.id === id);
    if (!c || c.body !== undefined || full) return true;
    if (sb || !boot) return ensureFull();
    if (!bodyWait.has(id)) {
      bodyWait.add(id);
      fetch('/api/card?id=' + encodeURIComponent(id), { headers: { accept: 'application/json' } })
        .then((r) => (r.ok ? r.json() : null), () => null)
        .then((d) => { bodyWait.delete(id); const x = cards.find((y) => y.id === id); if (x) x.body = (d && typeof d.body === 'string') ? d.body : ''; emit(); });
    }
    return false;
  }

  async function init() {
    const cfg = sbConfig();
    if (cfg) {
      if (boot) {
        // সাধারণ পাঠকের পাতা সার্ভারের ডেটাতেই সম্পূর্ণ। পাঠকের ব্রাউজার Supabase থেকে কিছু টানে না
        // (না পুরো সংবাদের তালিকা, না লাইভ সংযোগ), তাই পাঠক যত বাড়ুক Supabase এর ডেটা খরচ বাড়ে না।
        // শুধু অ্যাডমিন পাতা ensureFull() দিয়ে Supabase চালু করে
        return;
      }
      try { return await initSupabase(cfg); }
      catch (e) { mode = 'error'; error = 'Supabase চালু করা যায়নি'; siteReady = true; emit(); return; }
    }
    // Supabase নেই: সার্ভার পাতার সাথে আসল ডেটা পাঠালে সেটাই দেখাই (শুধু পড়া), নাহলে ডেমো
    if (boot) { siteReady = true; return; }
    toLocal();
  }

  // ---------- লেখা ----------
  async function sbSaveSite(patch) {
    if (patch.settings) sbOk(await sb.from('settings').upsert({ id: 1, ...patch.settings }));
    if (patch.lead) sbOk(await sb.from('lead_story').upsert(leadToRow(patch.lead)));
    if (patch.ticker) sbOk(await sb.rpc('replace_ticker', { items: patch.ticker.slice(0, TICKER_MAX) }));
    if (patch.categories) sbOk(await sb.rpc('replace_categories', { items: patch.categories.map((c) => ({ ...catRow(c), old: c.old || '' })) }));
    if (patch.videos) sbOk(await sb.rpc('replace_videos', { items: patch.videos.map((v) => ({ yt_id: v.yt, title: v.title || '', duration: v.dur || '' })) }));
  }
  async function saveSite(patch) {
    // বিভাগের নাম বদলালে (old → name) সেই বিভাগের কার্ড আর প্রধান সংবাদও নতুন নাম পায়
    const renamed = [];
    const clean = structuredClone(patch);
    if (clean.categories) {
      const map = new Map(clean.categories.filter((c) => c.old && c.old !== c.name).map((c) => [c.old, c.name]));
      cards.forEach((c) => { if (map.has(c.category)) { c.category = map.get(c.category); renamed.push(c); } });
      if (site?.lead && map.has(site.lead.category)) site.lead = { ...site.lead, category: map.get(site.lead.category) };
      clean.categories = clean.categories.map(catRow);
    }
    // টিকারে সবচেয়ে নতুন ৩০টি শিরোনামই থাকে
    if (clean.ticker) clean.ticker = clean.ticker.map((t) => String(t).trim()).filter(Boolean).slice(0, TICKER_MAX);
    site = { ...(site || {}), ...clean };
    emit();
    if (mode === 'local') return persistLocal();
    if (mode === 'supabase') return queue(() => sbSaveSite(patch)).then(() => (purgePages(), true), onWriteError);
    return onWriteError();
  }
  // ---------- পাঠক গোনা ----------
  // ব্রাউজারে একটা এলোমেলো আইডি; নাম, ইমেইল বা IP কিছুই নয়
  function visitorId() {
    let v = '';
    try { v = localStorage.getItem('nc_vid') || ''; } catch {}
    if (!/^[A-Za-z0-9-]{8,64}$/.test(v)) {
      v = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
      try { localStorage.setItem('nc_vid', v); } catch {}
    }
    return v;
  }
  const isBot = () => /bot|crawl|spider|slurp|lighthouse|bingpreview|facebookexternalhit|headless/i.test(navigator.userAgent || '');
  // একই ব্রাউজারে একটা সংবাদ ৬ ঘণ্টায় একবারই "পড়া" হিসেবে গোনা হয়
  function firstReadSoon(id) {
    const now = Date.now(), H6 = 6 * 3600e3;
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem('nc_seen') || '{}') || {}; } catch {}
    const fresh = now - (seen[id] || 0) >= H6;
    for (const k of Object.keys(seen)) if (now - seen[k] > H6) delete seen[k];
    if (fresh) seen[id] = now;
    try { localStorage.setItem('nc_seen', JSON.stringify(seen)); } catch {}
    return fresh;
  }
  // Supabase লাইব্রেরি (২২০KB) পাঠকের পাতায় অনেক পরে আসে; পাঠক গোনার ছোট কাজ সরাসরি REST দিয়ে, লাইব্রেরি ছাড়াই
  function rpcFetch(fn, args, keepalive = false) {
    const cfg = sbConfig();
    if (!cfg) return Promise.resolve(null);
    return fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', keepalive,
      headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(args) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  }
  // পাতা খোলা লেখে; ফেরত দেয় সারির আইডি, পরে পড়ার সময় পাঠাতে
  function track(path, cardId) {
    if (isBot() || saver) return Promise.resolve(null);
    const bump = !!cardId && cardId !== 'lead' && firstReadSoon(cardId);
    if (mode === 'supabase') {
      const args = { p_visitor: visitorId(), p_path: path, p_card: cardId || null, p_bump: bump };
      const call = sb ? Promise.resolve().then(() => sb.rpc('track_view', args)).then((r) => (r && !r.error ? r.data : null), () => null) : rpcFetch('track_view', args);
      return call.then((d) => (typeof d === 'number' ? d : null));
    }
    const c = bump && cards.find((x) => x.id === cardId && x.status === 'published');
    if (c) { c.views = (c.views || 0) + 1; if (mode === 'local') persistLocal(); }
    return Promise.resolve(null);
  }
  // পাতা বন্ধ হওয়ার মুহূর্তেও পৌঁছায় (keepalive)
  function trackTime(id, seconds, leaving) {
    if (!id || mode !== 'supabase' || saver) return;
    const args = { p_id: id, p_visitor: visitorId(), p_seconds: Math.max(0, Math.min(1800, Math.round(seconds))) };
    // পাতা বন্ধের মুহূর্তে বা লাইব্রেরি আসার আগে: সরাসরি REST (keepalive)
    if (leaving || !sb) { rpcFetch('track_time', args, leaving); return; }
    Promise.resolve().then(() => sb.rpc('track_time', args)).catch(() => {});
  }
  // অ্যাডমিনের অ্যানালিটিক্স: শুধু Supabase মোডে, শুধু অ্যাডমিন
  async function analytics(from, to) {
    if (mode !== 'supabase' || !sb) return { error: 'অ্যানালিটিক্স শুধু আসল ডেটাবেসে চলে' };
    try {
      const r = await sb.rpc('analytics_summary', { p_from: from, p_to: to });
      if (r.error) return { error: r.error.message === 'not allowed' ? 'অ্যানালিটিক্স দেখার অনুমতি নেই' : 'হিসাব আনা যায়নি' };
      return { data: r.data };
    } catch { return { error: 'হিসাব আনা যায়নি' }; }
  }
  // মেম্বারদের পোস্টের হিসাব। মেম্বার শুধু নিজেরটা পায়, সুপার অ্যাডমিন সবার বা যেকোনো একজনের
  async function postStats(from, to, userId) {
    if (mode !== 'supabase' || !sb) return { error: 'পোস্টের হিসাব শুধু আসল ডেটাবেসে চলে' };
    try {
      const r = await sb.rpc('post_stats', { p_from: from, p_to: to, p_user: userId || null });
      if (r.error) return { error: r.error.message === 'not allowed' ? 'দেখার অনুমতি নেই' : 'হিসাব আনা যায়নি' };
      return { data: r.data };
    } catch { return { error: 'হিসাব আনা যায়নি' }; }
  }
  // মেম্বারদের পোস্টের প্রতিযোগিতা (আজ, ৭ দিন, ৩০ দিন, এই মাস)। সব মেম্বার দেখেন
  async function leaderboard(period) {
    if (mode !== 'supabase' || !sb) return { error: 'শুধু আসল ডেটাবেসে' };
    try {
      const r = await sb.rpc('leaderboard', { p_period: period || 'today' });
      if (r.error) return { error: 'হিসাব আনা যায়নি' };
      return { data: r.data };
    } catch { return { error: 'হিসাব আনা যায়নি' }; }
  }
  // ---------- মেম্বার (শুধু সুপার অ্যাডমিন) ----------
  const rpcMsg = async (fn, args) => {
    if (mode !== 'supabase' || !sb) return { error: 'মেম্বার শুধু আসল ডেটাবেসে যোগ করা যায়' };
    try {
      const r = await sb.rpc(fn, args);
      if (r.error) return { error: r.error.message === 'not allowed' ? 'অনুমতি নেই' : r.error.message || 'কাজটা হয়নি' };
      return { data: r.data };
    } catch { return { error: 'সংযোগ নেই, আবার চেষ্টা করুন' }; }
  };
  const members = {
    list: () => rpcMsg('list_members', {}),
    create: (m) => rpcMsg('create_member', { p_email: m.email, p_password: m.password, p_name: m.name || '', p_perms: m.perms || [] }),
    update: (id, m) => rpcMsg('update_member', { p_user: id, p_name: m.name || '', p_perms: m.perms || [], p_active: m.active !== false }),
    password: (id, pw) => rpcMsg('set_member_password', { p_user: id, p_password: pw }),
    remove: (id) => rpcMsg('delete_member', { p_user: id }),
  };
  async function saveCard(card) {
    const i = cards.findIndex((c) => c.id === card.id);
    // নতুন কার্ড: ডেটাবেস নিজে মালিক বসায়, এখানে আগেই দেখাই যেন তালিকায় নিজের হিসেবে আসে
    if (i < 0 && me && !card.created_by) card = { ...card, created_by: me.id, created_at: new Date().toISOString() };
    if (i >= 0) cards[i] = { ...card }; else cards.unshift({ ...card });
    emit();
    if (mode === 'local') return persistLocal();
    if (mode === 'supabase') return sb.from('cards').upsert(toRow(card)).then(sbOk).then(() => (purgePages(), true), onWriteError);
    return onWriteError();
  }
  async function deleteCard(id) {
    cards = cards.filter((c) => c.id !== id); emit();
    if (mode === 'local') return persistLocal();
    if (mode === 'supabase') return sb.from('cards').delete().eq('id', id).then(sbOk).then(() => (purgePages(), true), onWriteError);
    return onWriteError();
  }
  async function resetDemo() {
    const s = structuredClone(SEED);
    const list = s.cards; delete s.cards;
    if (mode === 'local') { site = s; cards = list; emit(); return persistLocal(); }
    try {
      if (mode === 'supabase') {
        // আসল সাইটে কিছু মোছে না, শুধু ডেমো কনটেন্ট যোগ করে
        await sbSaveSite({ settings: s.settings, lead: s.lead, ticker: s.ticker, videos: s.videos });
        sbOk(await sb.from('cards').upsert(list.map(toRow)));
        await sbLoad();
        purgePages();
        return true;
      }
      return onWriteError();
    } catch (e) { return onWriteError(e); }
  }
  function onWriteError(e) {
    if (e && e.code === 'invalid_argument') { canWrite = false; emit(); }
    if (mode === 'supabase') sbLoad();
    Live.onError?.(e?.code === 'quota_exceeded' ? 'ডেটাবেসে জায়গা নেই, পুরোনো কার্ড মুছে আবার চেষ্টা করুন'
      : mode === 'supabase' && e?.message ? 'সেভ করা যায়নি: ' + e.message
      : 'সেভ করা যায়নি, আপনার এডিট করার অনুমতি নেই বা সংযোগ নেই');
    return false;
  }

  // ---------- লগইন (শুধু Supabase) ----------
  // প্যানেলে শুধু পাসওয়ার্ড চাওয়া হয়; পেছনে এই অ্যাকাউন্ট (supabase/schema.sql দেখুন)
  async function signIn(email, password) {
    if (!sb) return 'Supabase চালু নেই';
    const r = await sb.auth.signInWithPassword({ email: String(email || '').trim().toLowerCase(), password });
    if (r.error) {
      if (/invalid/i.test(r.error.message)) return 'ইমেইল বা পাসওয়ার্ড ভুল';
      if (/rate|too many/i.test(r.error.message)) return 'অনেকবার চেষ্টা হয়েছে, একটু পরে আবার চেষ্টা করুন';
      return r.error.message;
    }
    await sbAuth(); await sbLoad();
    if (!canWrite) { await signOut(); return 'এই অ্যাকাউন্ট দিয়ে প্যানেলে ঢোকা যায় না। সুপার অ্যাডমিনের সাথে যোগাযোগ করুন'; }
    return '';
  }
  async function changePassword(oldPassword, newPassword) {
    if (!sb) return 'Supabase চালু নেই';
    const r = await sb.rpc('change_admin_password', { old_password: oldPassword, new_password: newPassword });
    if (r.error) return r.error.message || 'পাসওয়ার্ড বদলানো যায়নি';
    return '';
  }
  async function signOut() {
    if (!sb) return;
    await sb.auth.signOut();
    await sbAuth(); await sbLoad();
  }

  /* ছবি: সার্ভার (api/upload.js) WebP বানিয়ে Cloudflare R2 তে রাখে, ফেরত দেয় img.ekbindu.com এর লিংক।
     নাহলে (ডেমো) ডেটা URL */
  // ছবি ব্রাউজারেই WebP বানাই: ১০৮০×১৩৫০ এর মধ্যে, ১০০KB এর নিচে (সার্ভারের নিয়মের মতোই)। তাহলে সার্ভারকে
  // শুধু ছোট কপিটা বানাতে হয়, Vercel এর CPU প্রায় লাগে না। যে ব্রাউজার WebP বানাতে পারে না, সেখানে সার্ভার বানায়
  const WEBP_MAX = 100 * 1024;
  async function toWebpBlob(blob) {
    try {
      const img = await createImageBitmap(blob);
      const qs = [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8];
      for (let scale = Math.min(1, 1080 / img.width, 1350 / img.height), round = 0; round < 6; round++, scale *= 0.85) {
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const enc = (q) => new Promise((r) => c.toBlob(r, 'image/webp', q));
        const top = await enc(qs[qs.length - 1]);
        if (!top || top.type !== 'image/webp') return null;
        if (top.size <= WEBP_MAX) return top;
        let lo = 0, hi = qs.length - 2, best = null;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1, b = await enc(qs[mid]);
          if (b && b.size <= WEBP_MAX) { best = b; lo = mid + 1; } else hi = mid - 1;
        }
        if (best) return best;
      }
    } catch (e) { /* পুরনো ব্রাউজার: সার্ভার বানাবে */ }
    return null;
  }
  async function uploadImage(dataURL, { folder = 'cards' } = {}) {
    let blob = await (await fetch(dataURL)).blob();
    if (mode === 'supabase') {
      blob = (await toWebpBlob(blob)) || blob;
      const fail = (m) => Object.assign(new Error(m), { user: true });
      const token = sb && (await sb.auth.getSession()).data?.session?.access_token;
      if (!token) throw fail('আবার লগইন করুন');
      let r;
      try {
        r = await fetch('/api/upload?folder=' + encodeURIComponent(folder), { method: 'POST', body: blob,
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': blob.type || 'image/jpeg' } });
      } catch (e) { throw fail('ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন'); }
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) throw fail(j.error || 'আপলোড হয়নি, আবার চেষ্টা করুন');
      return j.url;
    }
    return dataURL;
  }
  const canDownload = () => true;
  async function download(canvas, name) {
    const filename = (name || 'photocard') + '.png';
    let blob;
    try { blob = await new Promise((res) => canvas.toBlob(res, 'image/png')); } catch (e) { blob = null; }
    if (!blob) { Live.onError?.('এই ছবিটি ডাউনলোড করা যাচ্ছে না'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  return { init, ensureFull, ensureBody, subscribe: (f) => { subs.add(f); f(state()); return () => subs.delete(f); }, state,
    saveSite, saveCard, deleteCard, track, trackTime, analytics, postStats, leaderboard, members, resetDemo, uploadImage, download, canDownload, signIn, signOut, changePassword,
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
// img/… সাইটের নিজের ছবি; /news/… এর মতো ভেতরের পাতা থেকেও যেন খোলে তাই সামনে /
const safeImg = (u) => (typeof u !== 'string' ? '' : /^\/?img\//.test(u) ? '/' + u.replace(/^\//, '') : /^(\/_blob\/|\/media\/[\w./-]+$|https:\/\/|data:image\/)/.test(u) ? u : '');
