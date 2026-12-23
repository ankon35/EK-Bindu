// /feed.xml (RSS), /llms.txt আর /llms-full.txt (AI সেবার জন্য সাইটের সারসংক্ষেপ)
import { loadData, feedXml, llmsTxt, siteUrl } from './_lib/site.js';

export default async function handler(req, res) {
  const type = new URL(req.url, 'http://x').searchParams.get('type');
  try {
    const raw = await loadData({ bodies: true }), base = siteUrl(req);
    const rss = type !== 'llms' && type !== 'llms-full';
    res.statusCode = 200;
    res.setHeader('Content-Type', rss ? 'application/rss+xml; charset=utf-8' : 'text/markdown; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400');
    res.end(rss ? feedXml(raw, base) : llmsTxt(raw, base, type === 'llms-full'));
  } catch (e) {
    console.error('feed', e.message);
    res.statusCode = 503;
    res.setHeader('Retry-After', '300');
    res.end('unavailable');
  }
}
