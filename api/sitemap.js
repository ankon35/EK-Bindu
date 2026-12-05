// /sitemap.xml: প্রচ্ছদ, সংবাদ আছে এমন বিভাগ আর প্রকাশিত সব সংবাদ
import { loadData, sitemapXml, siteUrl } from './_lib/site.js';

export default async function handler(req, res) {
  try {
    const xml = sitemapXml(await loadData(), siteUrl(req));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
    res.end(xml);
  } catch (e) {
    console.error('sitemap', e.message);
    res.statusCode = 503;
    res.setHeader('Retry-After', '300');
    res.end('sitemap unavailable');
  }
}
