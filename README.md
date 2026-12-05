# নিউজকার্ড২৪

বাংলা নিউজ পোর্টালের ডেমো: ফেসবুকের জন্য ১০৮০ × ১০৮০ ফটোকার্ড, প্রধান সংবাদ, বিভাগের পাতা, সংবাদের পাতা আর একটা অ্যাডমিন প্যানেল।

## পাতা

| ঠিকানা | পাতা |
| --- | --- |
| `index.html` | প্রচ্ছদ |
| `#section-national`, `#section-economy` … | বিভাগের পাতা |
| `#news-<id>`, `#news-lead` | সংবাদের পাতা |
| `#admin` | অ্যাডমিন প্যানেল (ফটোকার্ড, টিকার, প্রধান সংবাদ, ভিডিও, সাইট সেটিং) |

## Supabase সেটআপ

সব কনটেন্ট (সাইট সেটিং, প্রধান সংবাদ, টিকার, ভিডিও, ফটোকার্ড) আর ছবি Supabase এ থাকে।

১. **টেবিল বানানো।** Supabase ড্যাশবোর্ড → SQL Editor এ প্রথমে `supabase/schema.sql`, তারপর `supabase/seed.sql` চালান। দুটোই একাধিকবার চালানো যায়; seed আগের ডেটা মোছে না।
   (Ek-Bindu প্রজেক্টে এই দুটো আগেই চালানো হয়েছে।)

২. **অ্যাডমিন পাসওয়ার্ড।** `schema.sql` নিজেই অ্যাডমিন বানায়। অ্যাডমিন প্যানেলে (`#admin`) শুধু পাসওয়ার্ড লাগে, শুরুর পাসওয়ার্ড **`admin`**।
   প্রথমবার ঢুকেই **সাইট সেটিং → অ্যাডমিন পাসওয়ার্ড** থেকে বদলে নিন, কারণ `admin` সবাই আন্দাজ করতে পারে।

   - পাসওয়ার্ড ডেটাবেসে (Supabase এর `auth.users`) bcrypt হ্যাশ হয়ে থাকে, সাধারণ লেখা হিসেবে কোথাও থাকে না।
   - পেছনে একটা লুকানো অ্যাকাউন্ট আছে: `admin@ek-bindu.local`। প্যানেল এই ঠিকানা নিজেই পাঠায়।
   - পাসওয়ার্ড ভুলে গেলে SQL Editor এ চালান:

     ```sql
     update auth.users set encrypted_password = extensions.crypt('নতুন-পাসওয়ার্ড', extensions.gen_salt('bf'))
     where email = 'admin@ek-bindu.local';
     ```

   - Authentication → Sign In / Providers এ "Allow new users to sign up" বন্ধ রাখুন, যাতে অচেনা কেউ অ্যাকাউন্ট খুলতে না পারে (খুললেও অ্যাডমিন হবে না)।

৩. **কী বসানো।** `.env.example` কপি করে `.env` বানান, তারপর Project Settings → API থেকে URL আর anon key বসান। এরপর:

   ```
   node scripts/build-config.mjs
   ```

   এটা `assets/config.js` বানায়, যেটা থেকে ব্রাউজার Supabase এর ঠিকানা পায়। `.env` আর `assets/config.js` গিটে যায় না।
   শুধু **anon** key দিন, `service_role` key কখনো না। স্ক্রিপ্ট service_role key পেলে থেমে যাবে।

## চালানো

```
python3 -m http.server 8000
```

তারপর `http://localhost:8000` আর অ্যাডমিনের জন্য `http://localhost:8000/#admin` (পাসওয়ার্ড দিয়ে ঢুকুন)।

## হোস্টিং

`assets/config.js` গিটে নেই, তাই হোস্টে এটা বানাতে হবে:

- **Netlify / Vercel / Cloudflare Pages:** Environment variables এ `SUPABASE_URL` আর `SUPABASE_ANON_KEY` দিন, build command দিন `node scripts/build-config.mjs`, publish directory `.`।
- **GitHub Pages:** বিল্ড ধাপ নেই, তাই লোকালি `assets/config.js` বানিয়ে ডিপ্লয় ব্রাঞ্চে কমিট করতে হবে। anon key পাবলিক হওয়ার জন্যই বানানো, ডেটা সুরক্ষিত থাকে Row Level Security দিয়ে।

## ডেটা কোথায় থাকে

- `assets/config.js` থাকলে: Supabase। কেউ পাবলিশ করলে খোলা সাইটগুলো Realtime দিয়ে নিজে থেকে আপডেট হয়।
- না থাকলে: ডেমো মোড, ডেটা শুধু সেই ব্রাউজারের localStorage এ।
- Claude আর্টিফ্যাক্ট হিসেবে চালালে: আর্টিফ্যাক্টের নিজের ডেটাবেস (আর্টিফ্যাক্ট বাইরের সার্ভারে যেতে পারে না)।

## ফাইল

```
index.html            সাইট আর অ্যাডমিন, দুটোর মার্কআপ
assets/app.js         পাতাগুলোর রেন্ডার, রাউটার, অ্যাডমিনের সব ভিউ
assets/store.js       ডেমো কনটেন্ট আর ডেটা লেয়ার (Supabase, localStorage)
assets/vendor/        supabase-js
supabase/schema.sql   টেবিল, RLS, স্টোরেজ, Realtime
supabase/seed.sql     ডেমো কনটেন্ট
scripts/build-config.mjs  .env থেকে assets/config.js বানায়
assets/photocard.js   ১০৮০ × ১০৮০ ফটোকার্ডের নকশা (canvas)
assets/base.css       রং, ফন্ট, বাটন
assets/site.css       পাবলিক সাইটের স্টাইল
assets/admin.css      অ্যাডমিনের স্টাইল
assets/icons.js       আইকন
assets/fonts/         Hind Siliguri, Tiro Bangla
img/                  ডেমো ছবি
```

ফটোকার্ডের টেমপ্লেট বদলাতে শুধু `assets/photocard.js` এর `renderCard` ফাংশন বদলালেই হবে।

## লাইসেন্স ও কৃতজ্ঞতা

- ফন্ট: Hind Siliguri ও Tiro Bangla, SIL Open Font License
- আইকন: Lucide, ISC License
- supabase-js, MIT License
- `img/` এর ছবিগুলো ওপেন সোর্স প্রজেক্টের স্যাম্পল ছবি (OpenCV, scikit-learn, Ultralytics YOLOv5), শুধু ডেমোর জন্য। আসল সাইটে নিজের ছবি ব্যবহার করুন।
