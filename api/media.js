// /media/<path>: Supabase এর images বাকেটের ছবি নিজের ডোমেইন থেকে।
// উত্তর Vercel এর CDN এ এক বছর থাকে, তাই Facebook এর বট বারবার নামালেও
// ফাংশন আর Supabase পর্যন্ত যায় শুধু প্রথমবার (প্রতি অঞ্চলে)।
const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const OK = /^[a-z0-9_-]+\/[\w./-]+\.(jpe?g|png|webp|gif)$/i;

export default async function handler(req, res) {
  const p = new URL(req.url, 'http://x').searchParams.get('p') || '';
  if (!SB_URL || !OK.test(p) || p.includes('..')) { res.statusCode = 404; res.setHeader('Cache-Control', 'public, max-age=300'); return res.end(); }
  try {
    const r = await fetch(`${SB_URL}/storage/v1/object/public/images/${p}`);
    if (!r.ok) { res.statusCode = r.status === 400 || r.status === 404 ? 404 : 502; res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=600'); return res.end(); }
    res.statusCode = 200;
    res.setHeader('Content-Type', r.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=31536000');
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    console.error('media', e.message);
    res.statusCode = 502; res.setHeader('Cache-Control', 'no-store'); res.end();
  }
}
