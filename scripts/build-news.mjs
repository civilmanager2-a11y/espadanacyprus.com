// Builds the static, search-friendly Persian news pages from assets/news/news.json: node scripts/build-news.mjs
// Writes news/<id>.html, news/index.html, news/topic/<key>.html, news/rss.xml, sitemap.xml, sitemap-news.xml, robots.txt and the list in events.html.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = (p) => readFileSync(new URL(p, root), 'utf8');
export const SITE = 'https://www.espadanacyprus.com';
export const TOPICS = {
  festival: ['جشن و رویداد', 'جشن‌ها، کنسرت‌ها، نمایشگاه‌ها و برنامه‌های شهری قبرس شمالی با تاریخ شمسی و منبع خبر.'],
  registration: ['ثبت‌نام و فرصت‌ها', 'مهلت‌های ثبت‌نام، بورس‌ها، دوره‌ها و فرصت‌های تازه در قبرس شمالی با تاریخ شمسی و منبع.'],
  tender: ['مزایده و مناقصه', 'آگهی‌های مزایده و مناقصهٔ قبرس شمالی به فارسی، با مهلت و شمارهٔ رسمی.'],
  property: ['املاک', 'خبرهای ملک، سند و ادارهٔ ثبت قبرس شمالی برای خریداران ایرانی، با منبع خبر.'],
  education: ['مدرسه و دانشگاه', 'خبرهای مدرسه‌ها و دانشگاه‌های قبرس شمالی، تقویم آموزشی و مهلت‌ها برای خانواده‌های ایرانی.'],
  investor: ['خدمات به خریداران و خارجی‌ها', 'خدمات دولتی قبرس شمالی به سرمایه‌گذاران، خریداران ملک و خارجی‌ها، به‌ویژه ایرانی‌ها.'],
  permit: ['مجوز و اقامت', 'شرایط و خبرهای اقامت، اجازهٔ کار و مجوزها در قبرس شمالی با منبع رسمی.'],
  life: ['سفر و زندگی', 'پرواز، هوا، هزینه‌ها و زندگی روزمره در قبرس شمالی، به فارسی.'],
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const words = (s) => s.split(/\s+/).filter(Boolean).length;
const cal = (c, o) => { const f = new Intl.DateTimeFormat(`fa-IR-u-ca-${c}`, { timeZone: 'Asia/Tehran', ...o }); return (d) => f.format(new Date(d)); };
const part = (c, p) => (d) => new Intl.DateTimeFormat(`fa-IR-u-ca-${c}`, { timeZone: 'Asia/Tehran', [p]: 'numeric' }).formatToParts(new Date(d)).find((x) => x.type === p).value;
const dm = cal('persian', { day: 'numeric', month: 'long' }), gdm = cal('gregory', { day: 'numeric', month: 'long' }), clock = cal('persian', { hour: '2-digit', minute: '2-digit', hour12: false });
export const jalali = (d) => `${dm(d)} ${part('persian', 'year')(d)}`, greg = (d) => `${gdm(d)} ${part('gregory', 'year')(d)}`;
const day = (iso) => `${iso}T12:00:00+03:30`;
const url = (i) => `${SITE}/news/${i.id}.html`;
const json = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const shell = read('events.html'), cut = (a, b) => shell.slice(shell.indexOf(a), shell.indexOf(b) + b.length);
const rooted = (h) => h.replace(/(href|src)="(?!https?:|\/|#|mailto:|tel:)([^"]+)"/g, '$1="/$2"').replace('href="/index.html"', 'href="/"');
const header = rooted(cut('<header class="header">', '</header>')), footer = rooted(cut('<footer class="footer">', '</footer>'));
const widget = cut('<elevenlabs-convai', '</elevenlabs-convai>') + '\n  <script src="https://unpkg.com/@elevenlabs/convai-widget-embed" async type="text/javascript"></script>\n  ' + shell.slice(shell.lastIndexOf('<style>'), shell.lastIndexOf('</style>') + 8);

function page({ title, description, path, image, type = 'website', head = '', body }) {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="${SITE}${path}">
  <link rel="alternate" type="application/rss+xml" title="خبرهای قبرس شمالی | اسپادانا" href="${SITE}/news/rss.xml">
  <meta property="og:locale" content="fa_IR">
  <meta property="og:site_name" content="اسپادانا">
  <meta property="og:type" content="${type}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${SITE}${path}">
  <meta property="og:image" content="${SITE}${image}">
  <meta name="twitter:card" content="summary_large_image">
  ${head}
  <link rel="stylesheet" href="/assets/style.css">
  <link rel="stylesheet" href="/assets/news.css">
</head>
<body>
  ${header}
  ${body}
  ${footer}
  <script src="/assets/script.js"></script>
  ${widget}
</body>
</html>
`;
}
const crumbs = (list) => json({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, p], n) => ({ '@type': 'ListItem', position: n + 1, name, item: SITE + p })) });
const org = { '@type': 'Organization', name: 'اسپادانا', url: `${SITE}/` };

export const card = (i, photos, tag = 'h2') => `<li class="nw">
          <a class="nw-pic" href="/news/${i.id}.html" tabindex="-1" aria-hidden="true"><img src="/assets/news/${i.photo}.jpg" alt="" width="1200" height="675" loading="lazy" decoding="async"></a>
          <div class="nw-body">
            <p class="nw-meta"><a href="/news/topic/${i.topic}.html">${TOPICS[i.topic][0]}</a> · <time datetime="${i.published}">${jalali(i.published)}</time></p>
            <${tag}><a href="/news/${i.id}.html">${esc(i.title)}</a></${tag}>
            <p>${esc(i.description)}</p>
          </div>
        </li>`;
const chips = (items, on) => `<nav class="nw-chips" aria-label="موضوع خبرها"><a href="/news/"${on === undefined ? ' aria-current="page"' : ''}>همهٔ خبرها</a>${Object.keys(TOPICS).filter((k) => items.some((i) => i.topic === k)).map((k) => `<a href="/news/topic/${k}.html"${on === k ? ' aria-current="page"' : ''}>${TOPICS[k][0]}</a>`).join('')}</nav>`;

// The headline of the source as a newspaper cutting (made by clipping.mjs of the media workshop: no advertisement, no photo of the paper)
const cutting = (i) => { if (!i.clip) return ''; const s = i.sources[i.clip.source]; return `<figure class="nw-clip"><a href="${esc(s.url)}" target="_blank" rel="noopener"><img src="/assets/news/clips/${i.id}.jpg" alt="${esc(`تیتر خبر در ${s.name}: ${i.clip.title}`)}" width="${i.clip.width}" height="${i.clip.height}" loading="lazy" decoding="async"></a>
        <figcaption>ترجمهٔ تیتر: «${esc(i.clip.fa)}». بریدهٔ تیتر از <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>، ${jalali(day(s.date))}</figcaption></figure>`; };
function article(i, items, photos) {
  const p = photos[i.photo], topic = TOPICS[i.topic][0], more = [...items.filter((x) => x.id !== i.id && x.topic === i.topic), ...items.filter((x) => x.id !== i.id && x.topic !== i.topic)].slice(0, 3);
  const ld = json({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: i.title, description: i.description, inLanguage: 'fa', mainEntityOfPage: url(i), image: { '@type': 'ImageObject', url: `${SITE}/assets/news/${i.photo}.jpg`, width: 1200, height: 675, creditText: p.by, creator: { '@type': 'Person', name: p.by }, license: p.licenceUrl || p.page, acquireLicensePage: p.page, copyrightNotice: `${p.by} (${p.licence})` }, datePublished: i.published, dateModified: i.updated || i.published, articleSection: topic, author: org, publisher: org, isBasedOn: i.sources.map((s) => s.url) });
  return page({ title: `${i.title} | اسپادانا`, description: i.description, path: `/news/${i.id}.html`, image: `/assets/news/${i.photo}.jpg`, type: 'article',
    head: `<meta property="article:published_time" content="${i.published}">\n  ${ld}\n  ${crumbs([['خبرهای قبرس شمالی', '/news/'], [topic, `/news/topic/${i.topic}.html`], [i.title, `/news/${i.id}.html`]])}`,
    body: `<main class="nw-main"><article class="container nw-article">
      <p class="nw-crumbs"><a href="/news/">خبرهای قبرس شمالی</a> ‹ <a href="/news/topic/${i.topic}.html">${topic}</a></p>
      <h1>${esc(i.title)}</h1>
      <p class="nw-meta"><span class="nw-side">${i.side}</span> <time datetime="${i.published}">${jalali(i.published)} (${greg(i.published)})، ساعت ${clock(i.published)} تهران</time></p>
      <figure><img src="/assets/news/${i.photo}.jpg" alt="${esc(p.alt)}" width="1200" height="675" fetchpriority="high">
        <figcaption>${esc(p.alt)}${p.taken ? `، عکس آرشیوی` : ''}. عکاس: <a href="${esc(p.page)}" target="_blank" rel="noopener"><bdi>${esc(p.by)}</bdi></a>، ${p.licenceUrl ? `<a href="${esc(p.licenceUrl)}" target="_blank" rel="noopener"><bdi>${esc(p.licence)}</bdi></a>` : `<bdi>${esc(p.licence)}</bdi>`}، با برش</figcaption></figure>
      <p class="nw-lead">${esc(i.lead)}</p>
      ${i.facts?.length ? `<dl class="nw-facts">${i.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      ${i.text.map((s) => typeof s === 'string' ? `<p>${esc(s)}</p>` : `<h2>${esc(s.h)}</h2>`).join('\n      ')}
      ${cutting(i)}
      <section class="nw-means"><h2>این خبر برای ایرانی‌ها یعنی چه؟</h2><p>${esc(i.means)}</p></section>
      <section class="nw-sources"><h2>منبع خبر</h2><ul>${i.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>${s.date ? `، ${jalali(day(s.date))}` : ''}</li>`).join('')}</ul><p>متن و عکس اصلی هر خبر در صفحهٔ منبع است. این متن آگاهی عمومی است و مشاورهٔ حقوقی یا مالی نیست.</p></section>
      ${i.quiet ? '' : `<aside class="nw-call"><p>پرسشی دربارهٔ ملک یا اقامت در قبرس شمالی دارید؟</p><p><a class="btn btn-primary" href="/contact.html">پرسیدن از اسپادانا</a> <a href="tel:+982182809833"><bdi>۰۲۱ ۸۲۸۰ ۹۸ ۳۳</bdi></a> <a href="https://t.me/ESPADANAcyprus" target="_blank" rel="noopener">کانال تلگرام</a></p></aside>`}
      ${more.length ? `<section><h2>خبرهای دیگر</h2><ul class="nw-list">${more.map((x) => card(x, photos, 'h3')).join('')}</ul></section>` : ''}
    </article></main>` });
}
const list = (items, photos, key) => {
  const path = key ? `/news/topic/${key}.html` : '/news/', name = key ? `${TOPICS[key][0]} در قبرس شمالی` : 'خبرهای قبرس شمالی به فارسی', about = key ? TOPICS[key][1] : 'خبرهای روز قبرس شمالی به فارسی: املاک، اقامت، دانشگاه، مناقصه، ثبت‌نام و جشن‌ها، با تاریخ شمسی و منبع هر خبر.';
  return page({ title: `${name} | اسپادانا`, description: about, path, image: `/assets/news/${items[0].photo}.jpg`,
    head: crumbs([['خبرهای قبرس شمالی', '/news/'], ...(key ? [[TOPICS[key][0], path]] : [])]),
    body: `<main class="nw-main"><div class="container"><h1>${name}</h1><p class="nw-about">${about}</p>${chips(items.all, key)}<ul class="nw-list">${items.map((i) => card(i, photos)).join('')}</ul></div></main>` });
};

export function build(data, photos) {
  const items = [...data.items].sort((a, b) => b.published.localeCompare(a.published)), out = {}; items.all = items;
  for (const i of items) out[`news/${i.id}.html`] = article(i, items, photos);
  out['news/index.html'] = list(items, photos);
  const keys = Object.keys(TOPICS).filter((k) => items.some((i) => i.topic === k));
  for (const k of keys) out[`news/topic/${k}.html`] = list(Object.assign(items.filter((i) => i.topic === k), { all: items }), photos, k);
  const last = items[0].published, xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  out['news/rss.xml'] = `${xml}<rss version="2.0"><channel><title>خبرهای قبرس شمالی | اسپادانا</title><link>${SITE}/news/</link><description>خبرهای قبرس شمالی به فارسی</description><language>fa</language>${items.slice(0, 40).map((i) => `<item><title>${esc(i.title)}</title><link>${url(i)}</link><guid>${url(i)}</guid><pubDate>${new Date(i.published).toUTCString()}</pubDate><category>${TOPICS[i.topic][0]}</category><description>${esc(i.description)}</description></item>`).join('')}</channel></rss>\n`;
  const u = (p, mod, img) => `<url><loc>${SITE}${p}</loc>${mod ? `<lastmod>${mod}</lastmod>` : ''}${img ? `<image:image><image:loc>${SITE}${img}</image:loc></image:image>` : ''}</url>`;
  out['sitemap.xml'] = `${xml}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${['/', '/properties.html', '/about.html', '/contact.html', '/untold.html'].map((p) => u(p)).join('')}${u('/events.html', last)}${u('/news/', last)}${keys.map((k) => u(`/news/topic/${k}.html`, items.find((i) => i.topic === k).published)).join('')}${items.map((i) => u(`/news/${i.id}.html`, i.updated || i.published, `/assets/news/${i.photo}.jpg`)).join('')}</urlset>\n`;
  const fresh = items.filter((i) => new Date(last) - new Date(i.published) < 2 * 864e5);
  out['sitemap-news.xml'] = `${xml}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${fresh.map((i) => `<url><loc>${url(i)}</loc><news:news><news:publication><news:name>اسپادانا</news:name><news:language>fa</news:language></news:publication><news:publication_date>${i.published}</news:publication_date><news:title>${esc(i.title)}</news:title></news:news></url>`).join('')}</urlset>\n`;
  out['robots.txt'] = `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\nSitemap: ${SITE}/sitemap-news.xml\n`;
  const A = '<!-- news:start -->', B = '<!-- news:end -->';
  out['events.html'] = shell.slice(0, shell.indexOf(A) + A.length) + `\n      ${chips(items, '')}\n      <ul class="nw-list">${items.slice(0, 9).map((i) => card(i, photos, 'h3')).join('')}</ul>\n      <p class="nw-all"><a class="btn btn-primary" href="/news/">همهٔ خبرهای قبرس شمالی</a></p>\n      ` + shell.slice(shell.indexOf(B));
  return out;
}
export const load = () => [JSON.parse(read('assets/news/news.json')), JSON.parse(read('assets/news/photos.json'))];
if (process.argv[1]?.endsWith('build-news.mjs')) {
  const out = build(...load()); mkdirSync(new URL('news/topic/', root), { recursive: true });
  for (const d of ['news/', 'news/topic/']) for (const f of readdirSync(new URL(d, root))) if (f.endsWith('.html') && !out[d + f]) rmSync(new URL(d + f, root));
  let n = 0; for (const [p, t] of Object.entries(out)) if (!existsSync(new URL(p, root)) || read(p) !== t) { writeFileSync(new URL(p, root), t); n++; }
  console.log(`${Object.keys(out).length} files, ${n} changed`);
}
