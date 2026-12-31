# নিউজকার্ড২৪

বাংলা নিউজ পোর্টালের ডেমো: ফেসবুকের জন্য ১০৮০ × ১০৮০ ফটোকার্ড, প্রধান সংবাদ, বিভাগের পাতা, সংবাদের পাতা আর একটা অ্যাডমিন প্যানেল।

## পাতা

| ঠিকানা | পাতা |
| --- | --- |
| `/` | প্রচ্ছদ |
| `/section/national`, `/section/economy` … | বিভাগের পাতা |
| `/news/<id>`, `/news/lead` | সংবাদের পাতা |
| `/admin` | অ্যাডমিন প্যানেল (ফটোকার্ড, টিকার, প্রধান সংবাদ, ভিডিও, সাইট সেটিং) |
| `/sitemap.xml`, `/robots.txt` | সার্চ ইঞ্জিনের জন্য |

পুরোনো হ্যাশ লিংক (`/#news-c1`, `/#section-sports`, `/#admin`) নিজে থেকেই নতুন ঠিকানায় চলে যায়।

সাইটের পাতাগুলো সার্ভারে বানানো হয় (`api/render.js`): Supabase থেকে ডেটা এনে পুরো লেখা, শিরোনাম, বিবরণ, canonical, Open Graph আর JSON-LD সহ HTML পাঠায়। ব্রাউজার সেই HTML এর ওপরেই চলে, আবার আঁকে না। বিস্তারিত `SEO_REPORT.md` এ।

## Supabase সেটআপ

সব কনটেন্ট (সাইট সেটিং, প্রধান সংবাদ, টিকার, ভিডিও, ফটোকার্ড) Supabase এ থাকে। ছবি থাকে Cloudflare R2 তে, Supabase এ শুধু লিংক (নিচে **ছবি** অংশ)।

১. **টেবিল বানানো।** Supabase ড্যাশবোর্ড → SQL Editor এ প্রথমে `supabase/schema.sql`, তারপর `supabase/seed.sql` চালান। দুটোই একাধিকবার চালানো যায়; seed আগের ডেটা মোছে না।
   (Ek-Bindu প্রজেক্টে এই দুটো আগেই চালানো হয়েছে।)

২. **সুপার অ্যাডমিন আর মেম্বার।** অ্যাডমিন প্যানেলে (`/admin`) ইমেইল আর পাসওয়ার্ড দিয়ে ঢুকতে হয়। প্রথম সুপার অ্যাডমিন বানাতে SQL Editor এ একবার চালান (নিজের ইমেইল আর পাসওয়ার্ড বসিয়ে):

   ```sql
   select public.make_super('you@example.com', 'your-password');
   ```

   - সুপার অ্যাডমিনের সব অনুমতি আছে। প্যানেলের **মেম্বার** পাতা থেকে নতুন মেম্বার যোগ করেন: ইমেইল, পাসওয়ার্ড আর কোন কোন কাজের অনুমতি (ফটোকার্ড আপলোড, সবার ফটোকার্ড, অ্যানালিটিক্স, বিভাগ, টিকার, প্রধান সংবাদ, ভিডিও, সাইট সেটিং)।
   - মেম্বারের ড্যাশবোর্ডে নিজের পোস্টের হিসাব থাকে, দিন আর মাস ধরে। সুপার অ্যাডমিন **মেম্বারদের পোস্ট** পাতায় সবার হিসাব দেখেন।
   - অনুমতি ডেটাবেসেই যাচাই হয় (RLS আর ফাংশন), তাই ব্রাউজারে কিছু বদলালেও মেম্বার অনুমতির বাইরে কিছু লিখতে পারেন না।
   - পাসওয়ার্ড ডেটাবেসে (Supabase এর `auth.users`) bcrypt হ্যাশ হয়ে থাকে। সবাই **আমার অ্যাকাউন্ট** থেকে নিজের পাসওয়ার্ড বদলাতে পারেন; মেম্বারের পাসওয়ার্ড সুপার অ্যাডমিন নতুন করে বসাতে পারেন। সুপার অ্যাডমিন পাসওয়ার্ড ভুলে গেলে ওপরের `make_super` আবার চালান।
   - Authentication → Sign In / Providers এ "Allow new users to sign up" বন্ধ রাখুন, যাতে অচেনা কেউ অ্যাকাউন্ট খুলতে না পারে (খুললেও অ্যাডমিন হবে না)।

৩. **কী বসানো।** `.env.example` কপি করে `.env` বানান, তারপর Project Settings → API থেকে URL আর anon key বসান। এরপর:

   ```
   node scripts/build-config.mjs
   ```

   এটা `assets/config.js` বানায়, যেটা থেকে ব্রাউজার Supabase এর ঠিকানা পায়। `.env` আর `assets/config.js` গিটে যায় না।
   শুধু **anon** key দিন, `service_role` key কখনো না। স্ক্রিপ্ট service_role key পেলে থেমে যাবে।

৪. **Vercel এর env।** Project Settings → Environment Variables এ (Production আর Preview):

   | নাম | কী |
   |---|---|
   | `SUPABASE_URL`, `SUPABASE_ANON_KEY` | ওপরের মতোই |
   | `SITE_DATA_KEY` | Supabase এর `site_key` টেবিলের চাবি; সার্ভার এটা দিয়ে সাইটের ডেটা আনে (Sensitive) |
   | `MEDIA_UPLOAD_SECRET` | Cloudflare Worker `ekbindu-media-gw` এর `UPLOAD_SECRET` এর সমান (Sensitive) |
   | `CRON_SECRET` | যেকোনো লম্বা এলোমেলো লেখা; রোজকার পরিষ্কার (`/api/housekeep`) শুধু Vercel ডাকতে পারে (Sensitive) |
   | `SITE_URL` | `https://www.ekbindu.com` |

## ডিপ্লয় (Vercel)

`main` এ পুশ হলে GitHub Action (`.github/workflows/deploy.yml`) Vercel কে প্রোডাকশন ডিপ্লয় করতে বলে; Vercel নিজেই রিপো থেকে কোড নামিয়ে বিল্ড করে। এর জন্য রিপোর Settings → Secrets and variables → Actions এ `VERCEL_TOKEN` লাগে (Vercel → Account Settings → Tokens, স্কোপ ankonh's projects)। Actions ট্যাবের **Run workflow** দিয়ে হাতেও চালানো যায়।

## ছবি (Cloudflare R2) আর বিনামূল্যের সীমা

- অ্যাডমিন যেকোনো JPG/PNG/WebP দিলে অ্যাডমিনের ব্রাউজারই সেটা WebP বানায় (বড় কপি ১০৮০×১৩৫০ এর মধ্যে আর ১০০KB এর নিচে), তাই Vercel এর CPU প্রায় লাগে না। `api/upload.js` শুধু ছোট কপি (`-sm.webp`, ৪০০×৫০০ এর মধ্যে আর ৩০KB এর নিচে) বানায়; যে ব্রাউজার WebP বানাতে পারে না, তার ছবি সার্ভার নিজেই একই নিয়মে বানায়। দুটোই যায় R2 বাকেট `ekbindu-media` তে, Cloudflare Worker `ekbindu-media-gw` (`upload.ekbindu.com`) দিয়ে। পাঠকেরা ছবি পান `https://img.ekbindu.com/...` থেকে, Cloudflare এর ক্যাশ থেকে (এক বছর)। Supabase এর ব্যান্ডউইথ খরচ হয় না।
- কে আপলোড করতে পারেন আর জায়গা আছে কিনা, তা Supabase এর `media_begin` ঠিক করে। সব ছবির হিসাব থাকে `media_files` টেবিলে।
- **৯০% সীমা।** `usage_limits` টেবিলে সীমাগুলো (ডেটাবেস ৫০০MB, মাসে ৫GB ব্যান্ডউইথ, R2 ১০GB, R2 তে মাসে ১০ লাখ লেখা):
  - R2 ৯০% ছাড়াতে গেলে আগে অব্যবহৃত ছবি, তারপর সবচেয়ে পুরনো সংবাদের ছবি মোছে (সংবাদের লেখা থাকে)।
  - রোজ (`db_guard`, pg_cron দিয়ে): বিস্তারিত পাঠক-হিসাব (`page_views`) থাকে এই মাস আর আগের ৩ মাসের। তার আগের মাসগুলোর শুধু মাসের মোট থাকে `views_monthly` তে (বছরের চার্টের জন্য), আর `page_views` কখনো ১,৫০,০০০ সারির বেশি হয় না। মোছা ছবির ৩০ দিনের পুরনো হিসাব আর পুরনো লগও সরে যায়।
  - ডেটাবেস তবুও ৯০% ছাড়ালে আগে ৩০ দিনের পুরনো, তারপর ৭ দিনের পুরনো পাঠক-হিসাব মোছে, তারপরও না কমলে সবচেয়ে পুরনো সংবাদ (নতুন ৫০টা সবসময় থাকে)।
  - মাসের ব্যান্ডউইথের হিসাব ৯০% ছাড়ালে মাসের বাকি সময় সার্ভার ৫ সেকেন্ডের বদলে ৬০ সেকেন্ড পরপর নতুন ডেটা দেখে আর পাঠক গোনা বন্ধ থাকে।
  - কী মোছা হলো তা থাকে `guard_log` টেবিলে। সুপার অ্যাডমিন SQL Editor এ `select public.usage_report();` চালিয়ে সব হিসাব দেখতে পারেন।
- রোজ রাতে Vercel `/api/housekeep` চালায় (vercel.json এর `crons`): দুই দিনের বেশি অব্যবহৃত ছবি R2 থেকে মোছে আর R2 এর আসল মাপ Supabase এ লেখে।
- শেয়ারের প্রিভিউয়ের জন্য `/media/og/...` R2 এর WebP থেকে JPEG বানিয়ে দেয় (`api/media.js`), Vercel এর ক্যাশে থাকে। আগের `/media/...` ঠিকানাগুলো R2 তে পাঠিয়ে দেয়।
- Supabase Storage এ কোনো বাকেট নেই, তাই Supabase থেকে কখনো ছবি যায় না ("Cached Egress" শূন্য থাকে)।

### Supabase আর Vercel কম খরচে চালানো

- পাঠকের ব্রাউজার Supabase থেকে কোনো সংবাদ টানে না, শুধু পাঠক গোনার ছোট অনুরোধ পাঠায়। পাতা আসে সার্ভার থেকে।
- পাঠকের পাতা (আর সাইটম্যাপ, RSS, `/api/card`) Vercel এর CDN এ ৩০ মিনিট পর্যন্ত জমা থাকে, ট্যাগ `pages` সহ। অ্যাডমিন কিছু সেভ করলে ব্রাউজার `/api/purge` ডাকে (শুধু সক্রিয় মেম্বারের লগইন দিয়ে), সেটা ৬ সেকেন্ড পর সব পাতা নতুন করে বানাতে বলে। তাই নতুন সংবাদ কয়েক সেকেন্ডেই আসে, অথচ বাকি সময় ফাংশন আর Supabase কে ডাকতে হয় না।
- সার্ভার প্রতি ৫ সেকেন্ডে শুধু ডেটার ভার্সন (একটা সংখ্যা) দেখে। ভার্সন বদলালে নতুন ডেটা নেয় `/api/data?v=ভার্সন` থেকে, যা CDN এ জমা থাকে; তাই প্রতিটা বদলে Supabase থেকে বড় ডেটা আসে একবারই।
- অ্যাডমিন প্যানেলে অন্য কেউ কিছু বদলালে Realtime বার্তা থেকে শুধু সেই সংবাদটা বদলায়; সব সংবাদ আবার আনা হয় না।
- Vercel এর Image Optimization বন্ধ (vercel.json এ `images` নেই), ছবি সব R2 থেকে।

## চালানো

```
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=… node scripts/build-config.mjs
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=… node scripts/dev-server.mjs
```

তারপর `http://localhost:3000` আর অ্যাডমিনের জন্য `http://localhost:3000/admin` (পাসওয়ার্ড দিয়ে ঢুকুন)। `scripts/dev-server.mjs` Vercel এর মতোই ঠিকানা সাজায় আর `api/` এর ফাংশন চালায়। ছবি বানাতে `sharp` লাগে (`npm install`)। ছবি আপলোড পরীক্ষা করতে `MEDIA_UPLOAD_SECRET` ও দিন।

Supabase ছাড়া শুধু ডেমো দেখতে চাইলে `python3 -m http.server 8000` চালিয়ে `http://localhost:8000/#home` খুলুন (তখন সার্ভারে বানানো পাতা বা সাইটম্যাপ থাকে না)।

## হোস্টিং

`assets/config.js` গিটে নেই, তাই হোস্টে এটা বানাতে হবে:

- **Vercel (এখন যেখানে চলছে):** `vercel.json` এ সব ঠিক করা আছে। Environment variables এ `SUPABASE_URL`, `SUPABASE_ANON_KEY` আর `SITE_URL` (যেমন `https://ek-bindu-six.vercel.app`, নিজের ডোমেইন হলে সেটা) দিন। `SITE_URL` দিয়েই canonical, সাইটম্যাপ আর robots.txt এর ঠিকানা হয়।
- **অন্য হোস্ট (Netlify, Cloudflare Pages, GitHub Pages):** এগুলোতে `api/` ফাংশন চলবে না, তখন সাইট আগের মতো শুধু ব্রাউজারে চলে আর SEO এর সুবিধাগুলো থাকে না। anon key পাবলিক হওয়ার জন্যই বানানো, ডেটা সুরক্ষিত থাকে Row Level Security দিয়ে।

## ডেটা কোথায় থাকে

- `assets/config.js` থাকলে: Supabase। কেউ পাবলিশ করলে খোলা সাইটগুলো Realtime দিয়ে নিজে থেকে আপডেট হয়।
- না থাকলে: ডেমো মোড, ডেটা শুধু সেই ব্রাউজারের localStorage এ।
- Claude আর্টিফ্যাক্ট হিসেবে চালালে: আর্টিফ্যাক্টের নিজের ডেটাবেস (আর্টিফ্যাক্ট বাইরের সার্ভারে যেতে পারে না)।

## ফাইল

```
index.html            সাইট আর অ্যাডমিন, দুটোর মার্কআপ (সার্ভার এটাকেই টেমপ্লেট হিসেবে ভরে)
api/render.js         সার্ভারে পাতা বানায় (প্রচ্ছদ, বিভাগ, সংবাদ, অ্যাডমিন, ৪০৪)
api/sitemap.js        /sitemap.xml
api/upload.js         ছবি আপলোড: WebP (ব্রাউজারে বানানো, না হলে এখানে) আর ছোট কপি R2 তে
api/data.js           সার্ভারের জন্য ডেটার ভার্সনভিত্তিক কপি, CDN এ জমা থাকে
api/purge.js          অ্যাডমিন সেভ করলে CDN এর পাতাগুলো নতুন করে বানাতে বলে
api/media.js          শেয়ারের JPEG (/media/og/...), আগের /media ঠিকানা R2 তে পাঠানো
api/housekeep.js      রোজকার পরিষ্কার: অব্যবহৃত ছবি মোছা, R2 এর মাপ লেখা
api/_lib/webp.js      WebP বানানোর নিয়ম (১০০KB আর ৩০KB)
api/_lib/r2.js        R2 তে লেখা/মোছা (Worker দিয়ে)
api/_lib/site.js      Supabase থেকে ডেটা, মেটা ট্যাগ, JSON-LD, টেমপ্লেট ভরাট
assets/view.js        সাইটের HTML টুকরো, সার্ভার আর ব্রাউজার দুটোই এটা চালায়
assets/app.js         পাতাগুলোর রেন্ডার, রাউটার, অ্যাডমিনের সব ভিউ
assets/store.js       ডেমো কনটেন্ট আর ডেটা লেয়ার (Supabase, localStorage)
assets/vendor/        supabase-js
supabase/schema.sql   টেবিল, RLS, Realtime, ছবির হিসাব আর ৯০% সীমার পাহারা
supabase/seed.sql     ডেমো কনটেন্ট
scripts/build-config.mjs  .env থেকে assets/config.js বানায়, Vercel এ dist/ তৈরি করে
scripts/dev-server.mjs    লোকাল সার্ভার, Vercel এর মতো ঠিকানা
robots.txt            সার্চ ইঞ্জিনের নিয়ম (বিল্ডের সময় সাইটম্যাপের ঠিকানা বসে)
assets/photocard.js   ১০৮০ × ১০৮০ ফটোকার্ডের নকশা (canvas)
assets/base.css       রং, ফন্ট, বাটন
assets/site.css       পাবলিক সাইটের স্টাইল
assets/admin.css      অ্যাডমিনের স্টাইল
assets/icons.js       আইকন
assets/fonts/         Hind Siliguri, Tiro Bangla
img/                  ডেমো ছবি, প্রতিটার WebP (পুরো, -480, -200), লোগো আর শেয়ারের ছবি
```

ফটোকার্ডের টেমপ্লেট বদলাতে শুধু `assets/photocard.js` এর `renderCard` ফাংশন বদলালেই হবে।

## লাইসেন্স ও কৃতজ্ঞতা

- ফন্ট: Hind Siliguri ও Tiro Bangla, SIL Open Font License
- আইকন: Lucide, ISC License
- supabase-js, MIT License
- `img/` এর ছবিগুলো ওপেন সোর্স প্রজেক্টের স্যাম্পল ছবি (OpenCV, scikit-learn, Ultralytics YOLOv5), শুধু ডেমোর জন্য। আসল সাইটে নিজের ছবি ব্যবহার করুন।
