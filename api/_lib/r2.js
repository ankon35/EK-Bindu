// Cloudflare R2 (ছবির বাকেট) এ লেখা/মোছা। সরাসরি নয়: আমাদের Worker (upload.ekbindu.com) দিয়ে, যার কাছে
// বাকেটের অনুমতি আছে। Worker শুধু গোপন MEDIA_UPLOAD_SECRET চেনে, বাকি সবাইকে 404 দেয়।
const SECRET = process.env.MEDIA_UPLOAD_SECRET || '';
const GW = (process.env.MEDIA_UPLOAD_URL || 'https://upload.ekbindu.com').replace(/\/+$/, '');
const headers = (type) => ({ authorization: 'Bearer ' + SECRET, 'content-type': type, 'user-agent': 'EkbinduServer/1.0' });
export const r2Ready = () => !!SECRET;

export async function r2Put(key, buf) {
  const r = await fetch(`${GW}/o/${key}`, { method: 'PUT', body: buf, headers: headers('image/webp'), signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`R2 ${r.status}`);
}
// বড় আর ছোট (-sm) দুই কপিই মোছে
export async function r2Delete(keys) {
  const all = keys.flatMap((k) => [k, k.replace(/\.webp$/, '-sm.webp')]);
  for (let i = 0; i < all.length; i += 1000) {
    const r = await fetch(`${GW}/delete`, { method: 'POST', body: JSON.stringify({ keys: all.slice(i, i + 1000) }), headers: headers('application/json'), signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`R2 delete ${r.status}`);
  }
}
// বাকেটের আসল মোট মাপ (প্রতি ১০০০ ফাইলে একটা তালিকা-অনুরোধ)
export async function r2Stats() {
  const r = await fetch(`${GW}/stats`, { headers: headers('application/json'), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`R2 stats ${r.status}`);
  return r.json();
}
