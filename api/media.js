// ছবি এখন Cloudflare R2 তে (img.ekbindu.com), WebP হিসেবে। এই ফাংশন শুধু দুই কাজ করে:
// /media/og/<key>: শেয়ারের প্রিভিউয়ের জন্য একই ছবি JPEG এ (১২০০ পিক্সেলের মধ্যে)। সব অ্যাপ WebP প্রিভিউ দেখায় না।
//   উত্তর Vercel এর CDN এ এক বছর থাকে, তাই Facebook এর বট বারবার নামালেও ফাংশন চলে শুধু প্রথমবার।
// /media/<key> আর /media/w640/<key>: আগের ঠিকানা (Google বা পুরনো শেয়ারে থেকে যেতে পারে) সোজা R2 তে পাঠায়।
//   পুরনো .jpg/.png নাম R2 তে একই নামে .webp হয়ে আছে।
import sharp from 'sharp';

const R2 = 'https://img.ekbindu.com/';
const KEY = /^(cards|brand|cats)\/\d{4}-\d{2}-\d{2}\/[a-z0-9_-]{4,40}\.(webp|jpe?g|png|gif)$/i;
const OG_MAX = 1200;

function done(res, status, cache) {
  res.statusCode = status; res.setHeader('Cache-Control', cache); res.end();
}

export default async function handler(req, res) {
  let p = new URL(req.url, 'http://x').searchParams.get('p') || '';
  const og = p.startsWith('og/');
  if (og) p = p.slice(3);
  const wm = /^w(\d{2,4})\//.exec(p);
  if (wm) p = p.slice(wm[0].length);
  if (!KEY.test(p) || p.includes('..')) return done(res, 404, 'public, max-age=300, s-maxage=86400');
  const key = p.replace(/\.(jpe?g|png|gif)$/i, '.webp');
  if (!og) {
    // ছোট মাপ চাইলে ছোট কপি (-sm, ৪০০ পিক্সেল), নাহলে বড়টা
    const target = R2 + (wm && +wm[1] <= 400 ? key.replace(/\.webp$/, '-sm.webp') : key);
    res.statusCode = 301; res.setHeader('Location', target);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000');
    return res.end();
  }
  try {
    const r = await fetch(R2 + key, { headers: { 'User-Agent': 'EkbinduServer/1.0' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return done(res, r.status === 404 ? 404 : 502, r.status === 404 ? 'public, max-age=300, s-maxage=600' : 'no-store');
    const src = Buffer.from(await r.arrayBuffer());
    const body = await sharp(src).rotate().resize({ width: OG_MAX, height: OG_MAX, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=31536000');
    res.end(body);
  } catch (e) {
    console.error('media og', e.message);
    done(res, 502, 'no-store');
  }
}
