// /media/<path>: Supabase এর images বাকেটের ছবি নিজের ডোমেইন থেকে।
// /media/og/<path>: একই ছবি শেয়ারের প্রিভিউয়ের মাপে (১২০০ পিক্সেলের মধ্যে, ছোট JPEG)।
// উত্তর Vercel এর CDN এ এক বছর থাকে, তাই Facebook এর বট বারবার নামালেও
// ফাংশন আর Supabase পর্যন্ত যায় শুধু প্রথমবার (প্রতি অঞ্চলে)।
import sharp from 'sharp';

const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const OK = /^[a-z0-9_-]+\/[\w./-]+\.(jpe?g|png|webp|gif)$/i;
const OG_MAX = 1200;

export default async function handler(req, res) {
  let p = new URL(req.url, 'http://x').searchParams.get('p') || '';
  const og = p.startsWith('og/');
  if (og) p = p.slice(3);
  if (!SB_URL || !OK.test(p) || p.includes('..')) { res.statusCode = 404; res.setHeader('Cache-Control', 'public, max-age=300'); return res.end(); }
  try {
    const r = await fetch(`${SB_URL}/storage/v1/object/public/images/${p}`);
    if (!r.ok) { res.statusCode = r.status === 400 || r.status === 404 ? 404 : 502; res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=600'); return res.end(); }
    let body = Buffer.from(await r.arrayBuffer()), type = r.headers.get('content-type') || 'image/jpeg';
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
