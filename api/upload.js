// অ্যাডমিন প্যানেল থেকে ছবি আপলোড: যেকোনো ছবি → WebP (বড় কপি ১০০KB এর নিচে, ছোট কপি ৩০KB এর নিচে)
// → Cloudflare R2 (img.ekbindu.com)। Supabase এ শুধু লিংক আর মাপের হিসাব থাকে (media_files)।
// কে আপলোড করতে পারেন আর সীমা (৯০%) ঠিক আছে কিনা, তা Supabase এর media_begin ঠিক করে, অ্যাডমিনের নিজের লগইন দিয়ে।
// R2 তে লেখে আমাদের Cloudflare Worker (upload.ekbindu.com), গোপন MEDIA_UPLOAD_SECRET দিয়ে।
import { toWebp } from './_lib/webp.js';
import { r2Put, r2Delete, r2Ready } from './_lib/r2.js';

const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_ANON_KEY || '';
const MAX_IN = 4.4 * 1024 * 1024; // Vercel এ অনুরোধের সীমা ৪.৫MB; ব্রাউজার আগেই ১৪০০ পিক্সেলে ছোট করে পাঠায়

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

async function rpc(fn, args, token) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: SB_KEY, authorization: 'Bearer ' + token, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(args), signal: AbortSignal.timeout(8000),
  });
  const text = await r.text();
  let j = null; try { j = text ? JSON.parse(text) : null; } catch {}
  if (!r.ok) { const e = new Error((j && j.message) || `Supabase ${r.status}`); e.code = j && j.code; e.status = r.status; throw e; }
  return j;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const parts = []; let n = 0, over = false;
    req.on('data', (c) => { n += c.length; if (n > MAX_IN) over = true; else if (!over) parts.push(c); });
    req.on('end', () => (over ? reject(Object.assign(new Error('big'), { big: true })) : resolve(Buffer.concat(parts))));
    req.on('error', reject);
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'POST only' }); }
  if (!SB_URL || !SB_KEY || !r2Ready()) return send(res, 500, { error: 'সার্ভারে আপলোডের সেটিং নেই' });
  const token = /^Bearer\s+([\w.-]{20,4000})$/.exec(String(req.headers.authorization || ''))?.[1];
  if (!token) return send(res, 401, { error: 'আবার লগইন করুন' });
  if (!/^image\/(jpeg|png|webp|gif)$/.test(String(req.headers['content-type'] || ''))) return send(res, 415, { error: 'JPG, PNG বা WebP ছবি দিন' });
  const folder = new URL(req.url, 'http://x').searchParams.get('folder') || 'cards';
  if (+(req.headers['content-length'] || 0) > MAX_IN) { res.setHeader('Connection', 'close'); return send(res, 413, { error: 'ছবিটা অনেক বড়' }); }

  let input;
  try { input = await readBody(req); } catch (e) { return send(res, e.big ? 413 : 400, { error: e.big ? 'ছবিটা অনেক বড়' : 'ছবি পৌঁছায়নি' }); }
  if (input.length < 100) return send(res, 400, { error: 'ছবি পৌঁছায়নি' });

  // ১) অনুমতি আর সীমা দেখে নাম ঠিক করা (দরকার হলে পুরনো ছবি সরিয়ে জায়গা)
  let begin;
  try { begin = await rpc('media_begin', { p_folder: folder }, token); } catch (e) {
    if (e.status === 401 || e.code === 'PGRST301' || e.code === 'PGRST303') return send(res, 401, { error: 'আবার লগইন করুন' });
    if (e.code === '42501') return send(res, 403, { error: 'ছবি আপলোডের অনুমতি নেই' });
    if (e.code === 'P0001') return send(res, 429, { error: e.message });
    console.error('upload begin', e.message);
    return send(res, 502, { error: 'আপলোড হয়নি, আবার চেষ্টা করুন' });
  }
  const { key, url } = begin;
  const abort = () => rpc('media_abort', { p_key: key }, token).catch(() => {});
  if (Array.isArray(begin.delete) && begin.delete.length) await r2Delete(begin.delete).catch((e) => console.error('upload make room', e.message));

  // ২) WebP বানানো
  let out;
  try { out = await toWebp(input, { effort: 4 }); } catch (e) {
    await abort();
    return send(res, 415, { error: 'ছবিটা পড়া যাচ্ছে না, অন্য ছবি দিন' });
  }
  // ৩) R2 তে রাখা, তারপর হিসাব পাকা
  try {
    await r2Put(key, out.full);
    await r2Put(key.replace(/\.webp$/, '-sm.webp'), out.small);
  } catch (e) {
    console.error('upload r2', e.message);
    await r2Delete([key]).catch(() => {});
    await abort();
    return send(res, 502, { error: 'আপলোড হয়নি, আবার চেষ্টা করুন' });
  }
  await rpc('media_commit', { p_key: key, p_bytes: out.full.length + out.small.length }, token).catch((e) => console.error('upload commit', e.message));
  return send(res, 200, { url, key, bytes: out.full.length, small: out.small.length, width: out.width, height: out.height });
}
