// রোজ একবার (Vercel এর cron, vercel.json): দুই দিনের বেশি পুরনো আর কোথাও ব্যবহার না হওয়া ছবি
// (মুছে ফেলা সংবাদের, বা আপলোড করে শেষে বাদ দেওয়া) R2 থেকে মোছে, আর R2 এর আসল মোট মাপ Supabase এ লিখে রাখে।
// ডেটাবেসের পাহারা চলে Supabase এর ভেতরে (pg_cron, db_guard)। শুধু Vercel এর cron ডাকতে পারে (CRON_SECRET)।
import { r2Delete, r2Stats, r2Ready } from './_lib/r2.js';

const SB_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_ANON_KEY || '';
const DATA_KEY = process.env.SITE_DATA_KEY || '';
const CRON = process.env.CRON_SECRET || '';

async function rpc(fn, args) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST', body: JSON.stringify({ p_key: DATA_KEY, ...args }), signal: AbortSignal.timeout(15000),
    headers: { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}`, 'content-type': 'application/json', accept: 'application/json' },
  });
  if (!r.ok) throw new Error(`Supabase ${r.status} ${fn} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!CRON || req.headers.authorization !== `Bearer ${CRON}`) { res.statusCode = 404; return res.end('{}'); }
  if (!SB_URL || !SB_KEY || !DATA_KEY || !r2Ready()) { res.statusCode = 500; return res.end('{"error":"settings missing"}'); }
  try {
    const keys = await rpc('media_orphans', {});
    let deleted = [];
    if (keys.length) { await r2Delete(keys); deleted = keys; }
    const stats = await r2Stats().catch((e) => { console.error('housekeep stats', e.message); return null; });
    const report = await rpc('media_deleted', { p_keys: deleted, p_r2_bytes: stats ? stats.bytes : null });
    const pct = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : 0);
    const out = { deleted: deleted.length, r2: stats, usage: {
      db: pct(report.db_used, report.db_limit), r2: pct(Math.max(report.r2_tracked, report.r2_actual || 0), report.r2_limit),
      r2_writes: pct(report.r2_class_a, report.r2_class_a_limit), egress: pct(report.egress_est, report.egress_limit), saver: report.saver } };
    console.log('housekeep', JSON.stringify(out));
    res.statusCode = 200; res.end(JSON.stringify(out));
  } catch (e) {
    console.error('housekeep', e.message);
    res.statusCode = 502; res.end(JSON.stringify({ error: e.message }));
  }
}
