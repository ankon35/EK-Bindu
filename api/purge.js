// অ্যাডমিন কিছু সেভ করলে ব্রাউজার এটা ডাকে: Vercel এর CDN এ জমা সব পাঠকের পাতা (ট্যাগ "pages") নতুন করে বানাতে বলি।
// শুধু সক্রিয় মেম্বার (নিজের লগইন টোকেন দিয়ে) পারেন। ৬ সেকেন্ড অপেক্ষা করি যেন সার্ভারের সব কপি
// নতুন ভার্সন দেখে (তারা ৫ সেকেন্ডে একবার ভার্সন দেখে), নাহলে পুরনো ডেটা দিয়েই পাতা আবার জমা হতে পারত
import { invalidateByTag } from '@vercel/functions';
import { PAGE_TAG } from './_lib/site.js';

const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_ANON_KEY || '';
const WAIT = 6000;

const send = (res, status, obj) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
};

async function activeMember(token) {
  const h = { apikey: SB_KEY, authorization: 'Bearer ' + token, accept: 'application/json' };
  const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: h, signal: AbortSignal.timeout(5000) });
  if (!u.ok) return false;
  const id = (await u.json())?.id;
  if (!/^[0-9a-f-]{36}$/.test(id || '')) return false;
  const m = await fetch(`${SB_URL}/rest/v1/members?select=active&user_id=eq.${id}`, { headers: h, signal: AbortSignal.timeout(5000) });
  if (!m.ok) return false;
  const rows = await m.json();
  return Array.isArray(rows) && rows[0]?.active === true;
}

// একসাথে কয়েকটা সেভ এলে একবারই
let pending = null;
function purgeSoon() {
  if (!pending) pending = new Promise((r) => setTimeout(r, WAIT)).then(() => invalidateByTag(PAGE_TAG)).finally(() => { pending = null; });
  return pending;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'POST only' }); }
  const token = /^Bearer\s+([\w.-]{20,4000})$/.exec(String(req.headers.authorization || ''))?.[1];
  if (!token || !SB_URL || !SB_KEY) return send(res, 401, { error: 'login' });
  try {
    if (!(await activeMember(token))) return send(res, 403, { error: 'not allowed' });
    await purgeSoon();
    send(res, 200, { ok: true });
  } catch (e) {
    console.error('purge', e.message);
    send(res, 502, { error: 'purge failed' });
  }
}
