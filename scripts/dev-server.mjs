// লোকাল পরীক্ষার সার্ভার: vercel.json এর মতোই ঠিকানা সাজায় আর api/ এর ফাংশন চালায়।
// চালান: SUPABASE_URL=… SUPABASE_ANON_KEY=… node scripts/dev-server.mjs   (PORT দিলে সেই পোর্টে)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const { default: render } = await import(join(root, 'api/render.js'));
const { default: sitemap } = await import(join(root, 'api/sitemap.js'));
const { default: feed } = await import(join(root, 'api/feed.js'));
const { default: adsTxt } = await import(join(root, 'api/ads.js'));
const { default: cardApi } = await import(join(root, 'api/card.js'));
const { default: media } = await import(join(root, 'api/media.js'));
const { default: upload } = await import(join(root, 'api/upload.js'));
const { default: housekeep } = await import(join(root, 'api/housekeep.js'));
const { default: dataApi } = await import(join(root, 'api/data.js'));
const { default: purge } = await import(join(root, 'api/purge.js'));
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const STATIC = /^\/(assets|img)\/|^\/(favicon\.ico|favicon\.svg|apple-touch-icon\.png|robots\.txt)$/;

createServer(async (req, res) => {
  // Vercel এর মতো লেখা-ফাইল gzip করে পাঠায়
  const end = res.end.bind(res);
  res.end = (body) => {
    const type = String(res.getHeader('Content-Type') || '');
    if (body && body.length > 1024 && /text|javascript|json|xml|svg/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) {
      body = gzipSync(body);
      res.setHeader('Content-Encoding', 'gzip');
    }
    return end(body);
  };
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
  if (p.length > 1 && p.endsWith('/')) { res.writeHead(308, { Location: p.replace(/\/+$/, '') + url.search }); return res.end(); }
  // vercel.json এর মতো: /media/... যায় api/media.js এ (শেয়ারের JPEG, আর পুরনো ঠিকানা R2 তে পাঠানো)
  if (p.startsWith('/media/')) { req.url = '/api/media?p=' + encodeURIComponent(p.slice(7)); return media(req, res); }
  if (p === '/api/upload') return upload(req, res);
  if (p === '/api/housekeep') return housekeep(req, res);
  if (p === '/api/data') return dataApi(req, res);
  if (p === '/api/purge') return purge(req, res);
  if (STATIC.test(p)) {
    const file = join(root, normalize(p));
    try {
      if (!(await stat(file)).isFile()) throw 0;
      let body = await readFile(file);
      if (p === '/robots.txt') body = body.toString().replace('__SITE__', `http://${req.headers.host}`);
      res.setHeader('Content-Type', TYPES[extname(p)] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-cache');
      return res.end(body);
    } catch { /* নিচে 404 পাতা */ }
  }
  // vercel.json এর redirects
  const REDIR = { '/index.html': '/', '/home': '/', '/news': '/', '/section': '/', '/about-us': '/about', '/privacy-policy': '/policy', '/privacy': '/policy', '/terms': '/policy', '/rss': '/feed.xml', '/feed': '/feed.xml' };
  if (REDIR[p]) { res.writeHead(308, { Location: REDIR[p] }); return res.end(); }
  let m, q;
  if (p === '/') q = 'route=home&cat=' + encodeURIComponent(url.searchParams.get('cat') || '');
  else if ((m = /^\/section\/([^/]+)$/.exec(p))) q = 'route=section&arg=' + encodeURIComponent(m[1]);
  else if ((m = /^\/news\/([^/]+)$/.exec(p))) q = 'route=news&arg=' + encodeURIComponent(m[1]);
  else if (p === '/admin') q = 'route=admin';
  else if (p === '/search') q = 'route=search&q=' + encodeURIComponent(url.searchParams.get('q') || '');
  else if (p === '/sitemap.xml') { req.url = '/api/sitemap'; return sitemap(req, res); }
  else if (p === '/about' || p === '/policy') q = 'route=info&arg=' + p.slice(1);
  else if (p === '/feed.xml' || p === '/llms.txt' || p === '/llms-full.txt') { req.url = '/api/feed?type=' + (p === '/feed.xml' ? 'rss' : p.slice(1, -4)); return feed(req, res); }
  else if (p === '/ads.txt') { req.url = '/api/ads'; return adsTxt(req, res); }
  else if (p === '/api/card') return cardApi(req, res);
  else q = 'route=404';
  req.url = '/api/render?' + q;
  return render(req, res);
}).listen(+process.env.PORT || 3000, () => console.log('http://localhost:' + (+process.env.PORT || 3000)));
