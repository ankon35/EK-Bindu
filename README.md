# নিউজকার্ড২৪

বাংলা নিউজ পোর্টালের ডেমো: ফেসবুকের জন্য ১০৮০ × ১০৮০ ফটোকার্ড, প্রধান সংবাদ, বিভাগের পাতা, সংবাদের পাতা আর একটা অ্যাডমিন প্যানেল।

## পাতা

| ঠিকানা | পাতা |
| --- | --- |
| `index.html` | প্রচ্ছদ |
| `#section-national`, `#section-economy` … | বিভাগের পাতা |
| `#news-<id>`, `#news-lead` | সংবাদের পাতা |
| `#admin` | অ্যাডমিন প্যানেল (ফটোকার্ড, টিকার, প্রধান সংবাদ, ভিডিও, সাইট সেটিং) |

## চালানো

কোনো বিল্ড লাগে না। একটা লোকাল সার্ভার দিয়ে খুলুন:

```
python3 -m http.server 8000
```

তারপর `http://localhost:8000` আর অ্যাডমিনের জন্য `http://localhost:8000/#admin`। GitHub Pages এও সরাসরি চলবে।

## ডেটা কোথায় থাকে

- Claude আর্টিফ্যাক্ট হিসেবে চালালে ডেটা আর্টিফ্যাক্টের শেয়ার্ড ডেটাবেসে থাকে, সবাই একই কনটেন্ট দেখে।
- অন্য যেকোনো সার্ভারে (লোকাল, GitHub Pages) ডেটা শুধু সেই ব্রাউজারের localStorage এ থাকে। এটা ডেমোর জন্য, আসল সাইটে নিতে হলে একটা ব্যাকএন্ড লাগবে।
- ব্যাকএন্ড যোগ করতে শুধু `assets/store.js` এর `Live` অংশ (`saveSite`, `saveCard`, `deleteCard`, `uploadImage`) একটা API দিয়ে বদলাতে হবে, বাকি কোড একই থাকবে।

## ফাইল

```
index.html            সাইট আর অ্যাডমিন, দুটোর মার্কআপ
assets/app.js         পাতাগুলোর রেন্ডার, রাউটার, অ্যাডমিনের সব ভিউ
assets/store.js       ডেমো কনটেন্ট আর ডেটা লেয়ার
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
- `img/` এর ছবিগুলো ওপেন সোর্স প্রজেক্টের স্যাম্পল ছবি (OpenCV, scikit-learn, Ultralytics YOLOv5), শুধু ডেমোর জন্য। আসল সাইটে নিজের ছবি ব্যবহার করুন।
