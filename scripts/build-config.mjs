// .env থেকে assets/config.js বানায়, যাতে ব্রাউজার Supabase এর ঠিকানা আর anon key পায়।
// চালান: node scripts/build-config.mjs          (লোকাল: assets/config.js)
//        node scripts/build-config.mjs dist     (হোস্টিং: শুধু সাইটের ফাইল dist/ এ কপি করে)
// anon key ব্রাউজারে যাওয়ার জন্যই বানানো; ডেটা সুরক্ষিত থাকে supabase/schema.sql এর Row Level Security দিয়ে।
// service_role key কখনো এখানে দেবেন না।
import { readFileSync, writeFileSync, existsSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = join(root, '.env');

const env = { ...process.env };
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || line.trim().startsWith('#')) continue;
    env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const url = (env.SUPABASE_URL || '').replace(/\/+$/, '');
const key = env.SUPABASE_ANON_KEY || '';

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) {
  console.error('SUPABASE_URL ঠিক নেই। উদাহরণ: https://abcdefgh.supabase.co (ড্যাশবোর্ডের লিংক না)');
  process.exit(1);
}
const payload = (() => { try { return JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()); } catch { return null; } })();
if (!payload) {
  console.error('SUPABASE_ANON_KEY ঠিক নেই');
  process.exit(1);
}
if (payload.role === 'service_role') {
  console.error('এটা service_role key। ব্রাউজারে শুধু anon key দেওয়া যায়');
  process.exit(1);
}

const out = `// এই ফাইল scripts/build-config.mjs বানায়, হাতে বদলাবেন না\nwindow.NEWSCARD_CONFIG = ${JSON.stringify({ supabaseUrl: url, supabaseAnonKey: key }, null, 2)};\n`;
const outDir = process.argv[2] ? join(root, process.argv[2]) : root;
if (outDir !== root) {
  // শুধু ওয়েবসাইটের ফাইল; .env, supabase/, scripts/ বাইরে থাকে
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  // index.html এখানে যায় না: পাতাগুলো api/render.js সার্ভারে বানায় (vercel.json এর rewrites)
  for (const f of ['assets', 'img', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png']) cpSync(join(root, f), join(outDir, f), { recursive: true });
  // robots.txt এ সাইটম্যাপের পুরো ঠিকানা লাগে
  const site = (env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : '')).replace(/\/+$/, '');
  const robots = readFileSync(join(root, 'robots.txt'), 'utf8');
  writeFileSync(join(outDir, 'robots.txt'), site ? robots.replace('__SITE__', site) : robots.replace(/^Sitemap:.*\n/m, ''));
}
writeFileSync(join(outDir, 'assets', 'config.js'), out);
console.log(join(outDir, 'assets', 'config.js').replace(root + '/', ''), 'বানানো হয়েছে →', url);
