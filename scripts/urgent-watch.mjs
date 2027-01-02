// Watches official pages for new warnings that matter to people in Iran: node scripts/urgent-watch.mjs <state.json> [hit.md]
// It only finds. Every find is opened, checked with a second source, written and reviewed before anything is published.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const text = (s = '') => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#0?39;|&rsquo;|&#8217;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const tag = (x, t) => text(x.match(new RegExp(`<${t}[ >][\\s\\S]*?</${t}>`))?.[0]);
const IRAN = /\bIran(?:ian|ians)?\b|\bTehran\b|\bBushehr\b|\bIsfahan\b|\bNatanz\b|\bFordow\b|\bMiddle East\b/i;
const MATTERS = /warn|urgent|emergenc|evacuat|shelter|airspace|flight|suspend|radiat|radiolog|nuclear (?:safety|site|facilit|plant)|attack|strike|ceasefire|civilian|humanitarian|hospital|medic|displace|refugee|border|water|food|aid\b|relief|blackout|internet|outbreak|safety|appeal|casualt|protect/i;
const DAY = 864e5;

// Feeds: every item is {id, title, url, date, summary}
export const items = (xml) => [...xml.matchAll(/<(item|entry)[ >][\s\S]*?<\/\1>/g)].map(([x]) => ({
  title: tag(x, 'title'), url: tag(x, 'link') || x.match(/<link[^>]*href="([^"]+)"/)?.[1] || '', date: Date.parse(tag(x, 'pubDate') || tag(x, 'a10:updated') || tag(x, 'updated') || 0) || 0, summary: text(tag(x, 'description') || tag(x, 'summary')).slice(0, 400) }));
const about = (i) => IRAN.test(i.title) && MATTERS.test(`${i.title} ${i.summary}`) || IRAN.test(i.summary) && MATTERS.test(i.title);
const feed = (name, url, keep = about) => ({ name, url, find: (x, now) => items(x).filter((i) => now - i.date < 2 * DAY && keep(i)).map((i) => ({ ...i, id: i.url })) });
const page = (name, url, mark) => ({ name, url, find: (x) => { const m = text(x).match(mark); return m ? [{ id: `${url}#${m[0]}`, title: `${name}: ${m[0]}`.slice(0, 200), url, date: 0, summary: m[0] }] : []; } });
// Notices to leave an area before a strike: found at agencies and, only as a hint to look, in the public channel of the army that gives them.
const LEAVE = /evacuat|leave (?:the|their) (?:area|homes?|city)|warns? (?:residents|civilians|people)/i, PLACE = /\bIran(?:ian|ians)?\b|\bTehran\b|\bIsfahan\b|\bShiraz\b|\bTabriz\b|\bMashhad\b|\bAhvaz\b|\bBushehr\b|\bBandar Abbas\b/i;
const leave = (i) => LEAVE.test(`${i.title} ${i.summary}`) && PLACE.test(`${i.title} ${i.summary}`);
const channel = (x, now) => [...x.matchAll(/data-post="([^"]+)"([\s\S]*?)<time datetime="([^"]+)"/g)].map(([, post, body, date]) => ({ id: `tg-${post}`, title: text(body.match(/tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/)?.[1]).slice(0, 300), url: `https://t.me/${post}`, date: Date.parse(date), summary: '' })).filter((i) => now - i.date < DAY / 2 && leave(i));
export const SOURCES = [
  feed('UN News', 'https://news.un.org/feed/subscribe/en/news/region/middle-east/feed/rss.xml'),
  feed('UN News, top', 'https://news.un.org/feed/subscribe/en/news/all/rss.xml'),
  feed('IAEA', 'https://www.iaea.org/feeds/topnews', (i) => IRAN.test(i.title)),
  feed('ICRC', 'https://www.icrc.org/en/rss/news'),
  feed('Council of the EU', 'https://www.consilium.europa.eu/en/rss/pressreleases.ashx'),
  feed('UK government', 'https://www.gov.uk/search/news-and-communications.atom?world_locations%5B%5D=iran'),
  { name: 'UK travel advice for Iran', url: 'https://www.gov.uk/foreign-travel-advice/iran.atom', find: (x) => items(x).slice(0, 1).map((i) => ({ ...i, id: `uk-iran-${i.date}` })) },
  { name: 'US travel advisory for Iran', url: 'https://travel.state.gov/_res/rss/TAsTWs.xml', find: (x) => items(x).filter((i) => /^Iran\b/.test(i.title)).map((i) => ({ ...i, id: `us-iran-${i.date}-${i.title}` })) },
  page('Canada, travel advice for Iran', 'https://travel.gc.ca/destinations/iran', /Latest updates: .{5,300}?Last updated: .{5,40}? ET/),
  { name: 'EASA airspace warnings', url: 'https://www.easa.europa.eu/en/domains/air-operations/czibs', find: (x) => [...text(x).matchAll(/((?:Airspace of )?(?:the Middle East|Iran\b)[^.]{0,120}?)((?:CZIB-)?20\d\d-\d\d[- ]?R?\d*) Status: (\w+)/g)].filter((m) => m[3].startsWith('Activ')).map((m) => ({ id: `easa-${m[2]}-${m[3]}`, title: `EASA ${m[2]}: ${m[1].trim()}, ${m[3]}`, url: 'https://www.easa.europa.eu/en/domains/air-operations/czibs', date: 0, summary: '' })) },
  { name: 'WHO', url: 'https://www.who.int/api/news/newsitems?sf_culture=en&$orderby=PublicationDateAndTime%20desc&$top=20&$select=Title,UrlName,PublicationDateAndTime', find: (x, now) => JSON.parse(x).value.map((v) => ({ id: v.UrlName, title: v.Title, url: `https://www.who.int/news/item/${v.UrlName}`, date: Date.parse(v.PublicationDateAndTime), summary: '' })).filter((i) => now - i.date < 2 * DAY && IRAN.test(i.title)) },
  feed('BBC World', 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml', leave),
  feed('Al Jazeera', 'https://www.aljazeera.com/xml/rss/all.xml', leave),
  feed('The Guardian', 'https://www.theguardian.com/world/iran/rss', leave),
  { name: 'IDF channel (hint only, never quoted)', url: 'https://t.me/s/idfofficial', find: channel },
  { name: 'USGS earthquakes', url: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson', find: (x) => JSON.parse(x).features.filter((f) => f.properties.mag >= 5.5 && / Iran$/.test(f.properties.place ?? '')).map((f) => ({ id: f.id, title: `M ${f.properties.mag}, ${f.properties.place}`, url: f.properties.url, date: f.properties.time, summary: '' })) },
];

// state: {seen: {id: time}, fired: [time]}. The first look at a source only remembers what is there.
export function step(state, found, now) {
  const seen = { ...state.seen }, known = new Set(state.sources ?? []), fresh = [];
  for (const { source, list } of found) { for (const i of list) { if (!seen[i.id] && known.has(source)) fresh.push({ source, ...i }); seen[i.id] = now; } known.add(source); }
  for (const k of Object.keys(seen)) if (now - seen[k] > 60 * DAY) delete seen[k];
  const waiting = [...(state.waiting ?? []), ...fresh].filter((i) => now - (i.found ??= now) < DAY / 2), fired = (state.fired ?? []).filter((t) => now - t < DAY);
  const go = waiting.length > 0 && fired.length < 5 && !fired.some((t) => now - t < 2 * 36e5);   // at most five calls a day, two hours apart; what waits is kept twelve hours
  return { state: { seen, sources: [...known], waiting: go ? [] : waiting, fired: go ? [...fired, now] : fired }, hit: go ? waiting : [] };
}
export const note = (hit) => hit.map((i) => `- ${i.source}: ${i.title}\n  ${i.url}${i.date ? `\n  ${new Date(i.date).toISOString()}` : ''}`).join('\n') + '\n';

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [file, out] = process.argv.slice(2), old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, now = Date.now();
  const found = (await Promise.all(SOURCES.map(async (s) => {
    try { const r = await fetch(s.url, { headers: { 'user-agent': 'Mozilla/5.0 (news reader)' }, signal: AbortSignal.timeout(40000) }); if (!r.ok) throw new Error(r.status); const list = s.find(await r.text(), now); console.log(`${s.name}: ${list.length}`); return { source: s.name, list }; } catch (e) { console.log(`${s.name}: not read, ${e.message}`); return null; }
  }))).filter(Boolean);
  const { state, hit } = step(old, found, now); writeFileSync(file, JSON.stringify(state, null, 1) + '\n');
  if (hit.length && out) writeFileSync(out, note(hit)); console.log(hit.length ? note(hit) : 'nothing new');
}
