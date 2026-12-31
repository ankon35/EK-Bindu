// ছবি WebP বানানোর নিয়ম। নতুন আপলোড (api/upload.js) আর পুরনো ছবি সরানো দুটোই এটা দিয়ে চলে।
// বড় কপি: ১০৮০×১৩৫০ এর মধ্যে, ১০০KB এর নিচে। ৪০ থেকে ৮০ এর মধ্যে (৫ এর ধাপে) সবচেয়ে ভালো যে মানে
// ১০০KB এর নিচে থাকে সেটা নিই; ৪০ এও না নামলে মাপ ১৫% ছোট করে আবার চেষ্টা।
// ছোট কপি (-sm): ৪০০×৫০০ এর মধ্যে, ৩০KB এর নিচে, তালিকার ছোট ছবির জন্য (বড় কপির চেয়ে ৮৫% কম জায়গা)।
import sharp from 'sharp';

export const MAX_BYTES = 100 * 1024;
const SMALL_MAX = 30 * 1024;

async function fit(input, w, h, maxBytes, qStart, effort) {
  let last = null;
  for (let scale = 1; scale > 0.3; scale *= 0.85) {
    // মাপ একবারই ছোট করি, তারপর শুধু মান বদলে বারবার WebP বানাই
    const { data, info } = await sharp(input).rotate()
      .resize({ width: Math.round(w * scale), height: Math.round(h * scale), fit: 'inside', withoutEnlargement: true })
      .raw().toBuffer({ resolveWithObject: true });
    const size = { width: info.width, height: info.height };
    const enc = (q) => sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
      .webp({ quality: q, alphaQuality: 80, effort, smartSubsample: true }).toBuffer();
    const qs = []; for (let q = 40; q <= qStart; q += 5) qs.push(q);
    // বেশিরভাগ ছবি সবচেয়ে ভালো মানেই সীমার নিচে থাকে; না থাকলে বাইনারি খোঁজ (৩-৪ বারে)
    const top = await enc(qs[qs.length - 1]);
    if (top.length <= maxBytes) return { data: top, info: size, q: qs[qs.length - 1] };
    let lo = 0, hi = qs.length - 2, best = null;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, b = await enc(qs[mid]);
      if (b.length <= maxBytes) { best = { data: b, info: size, q: qs[mid] }; lo = mid + 1; } else { hi = mid - 1; last = { data: b, info: size, q: qs[mid] }; }
    }
    if (best) return best;
  }
  return last;
}

// input: Buffer (JPEG/PNG/WebP/GIF এর প্রথম ফ্রেম)। effort: ৬ ধীর কিন্তু ছোট, ৪ দ্রুত (সার্ভারে)
// ব্রাউজার আগেই নিয়মমতো WebP বানিয়ে পাঠালে (মাপ আর আকার ঠিক থাকলে) বড় কপিটা আর বানাই না, শুধু ছোট কপি
export async function toWebp(input, { effort = 5 } = {}) {
  const meta = await sharp(input).metadata();
  if (!meta.width || !meta.height || meta.width * meta.height > 40e6) throw new Error('bad image');
  const ready = meta.format === 'webp' && !(meta.pages > 1) && meta.width <= 1080 && meta.height <= 1350 && input.length <= MAX_BYTES;
  const full = ready ? { data: input, info: { width: meta.width, height: meta.height }, q: null } : await fit(input, 1080, 1350, MAX_BYTES, 80, effort);
  const small = await fit(full.data, 400, 500, SMALL_MAX, 65, effort);
  return { full: full.data, small: small.data, width: full.info.width, height: full.info.height, q: full.q };
}
