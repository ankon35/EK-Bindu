// /media/<path>: Supabase এর images বাকেটের ছবি নিজের ডোমেইন থেকে।
// /media/og/<path>: একই ছবি শেয়ারের প্রিভিউয়ের মাপে (১২০০ পিক্সেলের মধ্যে, ছোট JPEG)।
// /media/w640/<path>: সাইটে দেখানোর জন্য নির্দিষ্ট চওড়ায় ছোট WebP (assets/view.js এর IMG_W)।
// Vercel এর ইমেজ সার্ভিসের বদলে এখানেই ছোট করি: ফ্রি প্ল্যানে ওটার মাসে ৫,০০০ এর সীমা আছে।
// উত্তর Vercel এর CDN এ এক বছর থাকে, তাই Facebook এর বট বারবার নামালেও
// ফাংশন আর Supabase পর্যন্ত যায় শুধু প্রথমবার (প্রতি অঞ্চলে)।
import sharp from 'sharp';

const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const OK = /^[a-z0-9_-]+\/[\w./-]+\.(jpe?g|png|webp|gif)$/i;
const OG_MAX = 1200;
const WIDTHS = new Set([256, 384, 640, 828, 1080]);

export default async function handler(req, res) {
  let p = new URL(req.url, 'http://x').searchParams.get('p') || '';
  const og = p.startsWith('og/');
  if (og) p = p.slice(3);
  const wm = /^w(\d{2,4})\//.exec(p);
  const w = wm && WIDTHS.has(+wm[1]) ? +wm[1] : 0;
  if (wm) p = w ? p.slice(wm[0].length) : ''; // তালিকার বাইরের চওড়া চলবে না (এলোমেলো মাপে ফাংশন খাটানো আটকাতে)
  if (!SB_URL || !OK.test(p) || p.includes('..')) { res.statusCode = 404; res.setHeader('Cache-Control', 'public, max-age=300'); return res.end(); }
  try {
    const r = await fetch(`${SB_URL}/storage/v1/object/public/images/${p}`);
    if (!r.ok) { res.statusCode = r.status === 400 || r.status === 404 ? 404 : 502; res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=600'); return res.end(); }
    let body = Buffer.from(await r.arrayBuffer()), type = r.headers.get('content-type') || 'image/jpeg';
    if (w) {
      try {
        body = await sharp(body).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
        type = 'image/webp';
      } catch (e) { console.error('media w', e.message); }
    }
    if (og) {
      try {
        body = await sharp(body).rotate().resize({ width: OG_MAX, height: OG_MAX, fit: 'inside', withoutEnlargement: true })
          .flatten({ background: '#ffffff' }).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
        type = 'image/jpeg';
      } catch (e) { console.error('media og', e.message); } // ছোট করা না গেলে আসল ছবিই যায়
    }
    res.statusCode = 200;
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=31536000');
    res.end(body);
  } catch (e) {
    console.error('media', e.message);
    res.statusCode = 502; res.setHeader('Cache-Control', 'no-store'); res.end();
  }
}
