# SEO report: নিউজকার্ড২৪

Date: 5 December 2026
Site: https://ek-bindu-six.vercel.app (Vercel project `ek-bindu`, data in Supabase project `Ek-Bindu`)
Live on production (see section 7).

All numbers below come from tools I ran. Nothing here is a ranking or indexing promise: Google decides both.

---

## 1. Initial audit

The site was a single `index.html`. JavaScript filled every section in the browser after fetching from Supabase, and every page lived behind a `#hash` on one URL.

| # | Issue | Severity | Affected pages | How it was verified |
|---|---|---|---|---|
| 1 | Hash URLs only (`/#news-c1`, `/#section-sports`). Google drops the fragment, so the whole site was one URL: articles and sections could not be indexed separately | Critical | All | Code (`app.js` router), fetch of `/news/c1` on production → 404 |
| 2 | Initial HTML had no content: lead, cards, latest list, article text were empty containers until JS and Supabase returned | Critical | All | Fetched production HTML: empty `#leadStory`, `#cardGrid`, `#story` |
| 3 | No `robots.txt` | High | Site | Production `/robots.txt` → 404 |
| 4 | No `sitemap.xml` | High | Site | Production `/sitemap.xml` → 404 |
| 5 | No meta description, no canonical, no Open Graph / Twitter tags | High | All | HTML head; Lighthouse SEO "meta-description" failed |
| 6 | Same static `<title>` on every page (only changed by JS after load) | High | All | HTML head |
| 7 | No structured data (JSON-LD) | Medium | All | HTML |
| 8 | No favicon (`/favicon.ico` 404 on every visit) | Low | All | Production fetch |
| 9 | Unknown article IDs and drafts answered 200 with an empty shell (soft 404) | Medium | Article pages | Code |
| 10 | Admin panel at `/#admin` on the indexable home URL, no `noindex` | Medium | Admin | Code |
| 11 | Lead headline was the page `<h1>` on the home page; section page and admin also had `<h1>` tags in the same document | Low | Home | HTML |
| 12 | Images: no `width`/`height`, no `alt` on lead/article images, JPEG only, a 242 KB photo used for an 88 px thumbnail | Medium | Home, articles | Lighthouse "uses-responsive-images" (178 KiB), "modern-image-formats" (176 KiB) |
| 13 | Layout shift 0.712 (target ≤ 0.1): content and fonts arrived after first paint and pushed the page down | Critical (CWV) | Home | Lighthouse CLS 0.712; culprit `section.wrap.section.lower` on web font load |
| 14 | LCP 5.7 s (target ≤ 2.5 s): the lead image could not start loading until JS ran | High (CWV) | Home, articles | Lighthouse LCP phases: render delay 4.4 s |
| 15 | Relative asset paths (`assets/…`, `img/…`): would break on any nested URL | High (blocker for #1) | All | Code |
| 16 | No long cache for CSS/JS (26 resources flagged) | Low | All | Lighthouse "uses-long-cache-ttl" |
| 17 | Content: demo articles are fictional sample content; `settings.url` is `newscard24.com`, which is demo data; no About / contact / editorial policy / real bylines | Medium (E-E-A-T) | Site | Database rows and seed file |

---

## 2. Fixes implemented

### 2.1 Crawlable URLs and server-side rendering (issues 1, 2, 9, 15)

- New clean URLs: `/`, `/section/<slug>`, `/news/<id>`, `/news/lead`, `/admin`.
- `api/render.js` (Vercel function) fetches settings, lead story, ticker, videos and published cards from Supabase REST with the anon key. It fills the existing `index.html` template, so the first HTML response already contains the headlines, article body, lists and links.
- `assets/view.js` is new: the page markup now lives in one place, used by both the server and the browser, so the two cannot drift apart.
- The browser starts from the server's HTML (`window.__NC_DATA__`) and does not redraw it. Supabase JS loads when the browser is idle, and the page only redraws if the data actually changed.
- Unknown or draft articles, unknown sections and any unknown path now return a real **404** with `noindex`.
- If Supabase is unreachable, the response is **503 + Retry-After** so crawlers come back later. Visitors still get the page, which their browser loads itself.
- Links inside the site use the History API (no full reload). Back/forward work.
- Old hash links still work: `/#news-c1` → `/news/c1`, `/#section-sports` → `/section/sports`, `/#admin…` → `/admin#admin…`.
- Asset and image paths are root-absolute.

Files: `api/render.js`, `api/_lib/site.js`, `assets/view.js`, `assets/app.js`, `assets/store.js`, `index.html`, `vercel.json`

### 2.2 robots.txt and sitemap (issues 3, 4, 10)

- `robots.txt`: allows everything except `/admin` and `/api/`, and lists the sitemap. The build script writes the absolute sitemap URL from `SITE_URL`.
- `/sitemap.xml` (`api/sitemap.js`) is generated from the database:
  - lists home, the lead story, sections that have at least one published card, and every published article
  - each URL has a `<lastmod>` taken from the row's `updated_at`
  - drafts and empty sections are left out
- The admin page sends `noindex, nofollow` as both a meta tag and an `X-Robots-Tag` header. The footer admin link has `rel="nofollow"`.

Files: `robots.txt`, `api/sitemap.js`, `scripts/build-config.mjs`, `vercel.json`

### 2.3 Titles, descriptions, canonicals, social tags (issues 5, 6)

| Page | Title | Description |
|---|---|---|
| Home | `নিউজকার্ড২৪ \| ফটোকার্ড, প্রধান সংবাদ আর ভিডিও, এক জায়গায়` | Site name, the "about" line, list of sections |
| Section | `<বিভাগ> সংবাদ \| নিউজকার্ড২৪` | Section name plus the real count of articles |
| Article | `<headline> \| নিউজকার্ড২৪` | Summary or first paragraph, cut at a word boundary under 155 characters |

- Every indexable page has a self-referencing canonical. It is built from the `SITE_URL` env var (set on Vercel production to `https://ek-bindu-six.vercel.app`).
- Every page gets Open Graph and Twitter card tags:
  - articles use their own image, with the real pixel size
  - other pages use a new 1200×630 `img/og-default.jpg`
- Articles also carry `article:published_time`, `article:modified_time` and `article:section`.
- Sections with zero articles are `noindex, follow` and stay out of the sitemap, so thin pages don't get indexed.
- On in-site navigation the browser updates the title, description, canonical and robots tags.
- `trailingSlash: false`: `/news/c1/` redirects (308) to `/news/c1`.

### 2.4 Structured data (issue 7)

JSON-LD is generated only from real fields:

- **Home:**
  - `WebSite` with name, URL, language and description
  - `NewsMediaOrganization` with name, URL and logo (`img/logo-512.png`)
- **Article:**
  - `NewsArticle` with headline, URL, image, section and description
  - `datePublished` = the card's date
  - `dateModified` = the row's `updated_at`
  - author and publisher = the organization
- **Article and section:** `BreadcrumbList`.

Left out on purpose:
- No person author: the database has no real author field.
- No ratings or reviews, and no address, phone or social profiles, because none exist in the data.

### 2.5 On-page HTML (issues 8, 11, 12)

- **One `<h1>` per page:**
  - home: a visually hidden `<h1>` with the site name and the about line
  - the lead headline is now an `<h2>`, styled exactly as before
  - article page: the headline
  - section page: the section name
  - the admin bar title and the hidden section heading are no longer `<h1>` tags on other pages
  - footer column titles changed from `<h3>` to `<h2>` so heading levels don't skip
- **Alt text:**
  - lead and article images use the headline as alt text
  - YouTube thumbnails use the video title
  - small thumbnails next to a headline keep `alt=""`, since the text right beside them already says it
- **Photocard links:** they had only a canvas inside. They now contain the headline as visually hidden link text, which gives search engines and screen readers real anchor text.
- **Breadcrumbs:** article and section pages show breadcrumbs (Home / Section) as real links, with `aria-label`.
- **Dates:** article dates use `<time datetime>`.
- **Icons:** favicon (`.ico` 16/32/48, `.svg`) and `apple-touch-icon.png` added.

### 2.6 Performance and Core Web Vitals (issues 12, 13, 14, 16)

- **Images:**
  - WebP versions of all site images (full, 480 px, 200 px) served through `<picture>` with `srcset`/`sizes`
  - explicit `width`/`height`
  - `loading="lazy"` below the fold
  - `fetchpriority="high"` plus a `<link rel=preload>` for the LCP image
  - the JPEG stays as the fallback
- **Photocards:**
  - the 1080×1080 canvases load the WebP source
  - each card is drawn only when it comes within 400 px of the screen (IntersectionObserver)
  - this cut main-thread work on the home page from 6.9 s to 1.5 s in Lighthouse
- **CSS:** `admin.css` no longer loads on public pages (it was render-blocking). The toast styles it held moved to `base.css`.
- **Fonts:**
  - the two regular-weight Bengali fonts are preloaded
  - I tested removing the preloads: LCP improved, but CLS rose to 0.26, so they stay (see section 5)
- **Caching:**
  - CSS/JS URLs carry `?v=<commit>` and are cached for a year (`immutable`)
  - fonts: 1 year
  - images: 7 days
  - HTML: CDN cache 60 s plus stale-while-revalidate, so new articles show within about a minute
- **No new dependencies:** still no npm packages, and `package.json` exists only to mark the functions as ES modules.

### 2.7 Development and testing aids

- `scripts/dev-server.mjs`: a local server that follows the same rewrites as `vercel.json` and gzips like Vercel.
- README updated with the new URLs, setup and the `SITE_URL` variable.

---

## 3. Validation performed

| Check | Result |
|---|---|
| Status codes (local, mock Supabase) | `/` 200, `/section/national` 200, `/section/politics` (empty) 200 + noindex, `/section/nope` 404, `/news/c1` 200, `/news/lead` 200, draft `/news/d1` 404, `/news/zz` 404, `/foo` 404, `/admin` 200 + noindex, `/news/c1/` 308 |
| Same checks on the Vercel preview deployment, with real Supabase data | `/news/c1` 200 with full article text, title, description, canonical, OG and JSON-LD in the first HTML; `/news/does-not-exist` 404 + noindex; `/sitemap.xml` 200 listing 15 URLs; `/assets/store.js?v=…` `Cache-Control: public, max-age=31536000, immutable` |
| Sitemap | Valid `urlset`, absolute URLs, no drafts, no empty sections |
| robots.txt | Built with absolute sitemap URL (`https://ek-bindu-six.vercel.app/sitemap.xml`) |
| JSON-LD | Valid JSON, escaped for HTML. Checked by reading the output. Google's Rich Results Test is not reachable from my environment, so please run it once (section 6) |
| Browser test (Playwright, 21 checks, all pass) | <ul><li>Home renders from server HTML and the lead image is not redrawn after Supabase loads</li><li>Category filter works</li><li>Clicking a headline goes to `/news/c2`, and the title and canonical update</li><li>Breadcrumb goes to the section; Back works</li><li>News → news loads the full article text</li><li>The three legacy hash links redirect</li><li>Admin login works, shows 8 cards including the draft, sub-pages work, and "সাইট দেখুন" returns to the site</li><li>404 page</li><li>Off-screen cards wait until scrolled, then draw</li><li>One `<h1>` on the home page</li></ul> |
| Responsive | Desktop 1280 px and mobile 390 px screenshots compared with the previous version: same layout |
| Console errors | None from the site. The only errors were YouTube thumbnails, which my sandbox blocks; production is not affected |

---

## 4. Performance before and after

Lighthouse 12, mobile emulation (simulated slow 4G, 4× CPU), run locally with gzip on both servers. These are lab figures from my environment, not field data from real visitors. The "before" copy ran in demo mode, so it needed no Supabase round trip; that gave it a small head start.

| Page | Metric | Before | After |
|---|---|---|---|
| Home | Performance | 54 | 81 (median of 3) |
| | SEO | 91 | 100 |
| | Accessibility | 100 | 100 |
| | Best Practices | 96 | 96 (the 4 points are the sandbox-blocked YouTube images) |
| | LCP | 5.7 s | 4.3 s |
| | CLS | 0.712 | 0.006 |
| | TBT | 60 ms | 40 ms |
| | Main-thread work | 3.9 s | 1.5 s |
| Article | Performance | 63 | 79 |
| | SEO | 91 | 100 |
| | LCP | 6.0 s | 4.8 s |
| | CLS | 0.202 | 0.007 |
| Section (new page type) | Performance / SEO / Accessibility | n/a | 84 / 100 / 98 → heading fix applied after this run |
| | LCP / CLS | n/a | 3.8 s / 0.006 |

Targets:
- **CLS ≤ 0.1:** met.
- **INP ≤ 200 ms:** cannot be measured in a lab. TBT of 40 ms is a good sign, but field data is needed to confirm it.
- **LCP ≤ 2.5 s:** not met in the lab, though improved. See section 5.

Real figures from visitors will show in Search Console → Core Web Vitals after a few weeks of traffic.

---

## 5. Remaining issues (not fixed, with reasons)

1. **LCP still above 2.5 s in the lab.** The remaining delay is web-font bytes:
   - about 365 KB of Bengali fonts (Hind Siliguri in 4 weights plus Tiro Bangla) compete with the lead image on a slow connection.
   - Options, all of which change how the site looks or need a design decision:
     - (a) drop to 2 Hind weights
     - (b) `font-display: optional`, which shows the system Bengali font on a first visit
     - (c) subset the fonts to the glyphs actually used, which needs a font tool
   - Tell me which you prefer.
2. **Demo content.** The seven articles, lead story, ticker and videos are fictional samples.
   - Publishing them as real news would hurt trust (E-E-A-T) and could mislead readers.
   - Replace them with real reporting before promoting the site. I did not delete them, because they are your data.
3. **`settings.url` = `newscard24.com`.** This is demo data and appears on the photocards. Set it to your real domain in Admin → সাইট সেটিং.
4. **No About, Contact, editorial policy or real author names.** Google's guidance for news sites rewards clear ownership and accountability. I did not invent any. Recommended:
   - an About page (who runs the site, where, contact email)
   - a corrections policy
   - real reporter names in the byline field
5. **Custom domain.** `*.vercel.app` works, but a domain you own is better for trust and brand. If you add one:
   - set `SITE_URL` to it on Vercel
   - redeploy
   - add the new property in Search Console
6. **Google News.** Inclusion is decided by Google (Publisher Center). Nothing in code guarantees it.
7. **Photocards are canvases.** Search engines can't read text drawn inside them. The same headline is in the HTML, so nothing is lost, but the cards themselves won't appear in image search.
8. **Uploaded images** (Supabase Storage) are served as uploaded. Only the built-in images have WebP variants. Supabase image transformation (a paid feature) or resizing on upload would close this gap.

---

## 6. Google Search Console checklist

I don't have access to your Search Console account and have not submitted anything. Steps for you:

1. Go to https://search.google.com/search-console → **Add property** → **URL prefix** → `https://ek-bindu-six.vercel.app/`.
2. Verify with **HTML tag**:
   - Google gives a `<meta name="google-site-verification" …>` tag.
   - Send it to me and I'll add it to `index.html`. Or verify via the **Domain** method once you own a custom domain.
3. **Sitemaps** → enter `sitemap.xml` → Submit. Status should become "Success" with about 15 URLs discovered.
4. **URL Inspection** for `/`, `/news/c1`, `/section/national`:
   - Click **Test live URL**, then **View tested page**.
   - The HTML should show the article text.
   - Then **Request indexing**.
5. Confirm `/admin` is reported "Excluded by noindex" over time; this is intended.
6. After 2–4 weeks check:
   - **Pages** (indexing reasons)
   - **Core Web Vitals** (field LCP/INP/CLS)
   - **Enhancements → Breadcrumbs**
7. Run one article through https://search.google.com/test/rich-results and check that `NewsArticle` and `BreadcrumbList` are detected without errors.
8. Optional: Bing Webmaster Tools → import from Search Console.

---

## 7. Deployment status

- Live on production since 5 December 2026: commit `1f325cd` on `main`, deployed by Vercel to https://ek-bindu-six.vercel.app.
- `SITE_URL=https://ek-bindu-six.vercel.app` is set on Vercel (production).
- Checked on production after the deploy:
  - `/robots.txt` 200, with the absolute sitemap URL
  - `/section/national` 200: full card list, an `<h1>`, the correct canonical, `BreadcrumbList`, and no `noindex` header
  - `/news/zzz` 404 with `noindex`
