// সার্ভারের নিজের জন্য: ডেটার একটা ভার্সন (/api/data?v=ভার্সন) Vercel এর CDN এ জমা থাকে, যেন সার্ভারের প্রতিটা
// কপিকে আলাদা করে Supabase থেকে বড় ডেটা আনতে না হয় (api/_lib/site.js এর liteFromCdn দেখুন)।
// শুধু এখনকার ভার্সনই দেয়; অন্য যেকোনো ভার্সনে 404, তাই বাইরের কেউ এলোমেলো ভার্সন চেয়ে Supabase খরচ বাড়াতে পারে না।
// এই ডেটা পাঠকের পাতাতেও থাকে, গোপন কিছু নয়
import { loadData, siteVersion } from './_lib/site.js';

const send = (res, status, body, cache) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(body);
};

export default async function handler(req, res) {
  const want = new URL(req.url, 'http://x').searchParams.get('v') || '';
  if (!/^\d{1,18}$/.test(want)) return send(res, 404, '{}', 'public, max-age=0, s-maxage=600');
  try {
    if (String(await siteVersion()) !== want) return send(res, 404, '{}', 'no-store');
    const raw = await loadData({ direct: true });
    send(res, 200, JSON.stringify({ ...raw, v: Number(want) }), 'public, max-age=0, s-maxage=86400');
  } catch (e) {
    console.error('data', e.message);
    send(res, 503, '{}', 'no-store');
  }
}
