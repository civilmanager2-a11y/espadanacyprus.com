// Builds assets/events.json from official public calendars plus assets/events-manual.json.
// Only facts are kept (name, date, venue, link). No posters or descriptions are copied.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const OUT = 'assets/events.json';
const MANUAL = 'assets/events-manual.json';
const HORIZON_DAYS = 120;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const GAMBLING = /poker|slot|jackpot|rulet|roulette|blackjack|bahis|bonus|turnuva/i;

const MERIT_VENUES = [
  [/royal diamond/i, 'هتل مریت رویال دایموند', 'کیرنیا'],
  [/royal premium/i, 'هتل مریت رویال پریمیوم', 'کیرنیا'],
  [/royal garden/i, 'هتل مریت رویال گاردنز', 'کیرنیا'],
  [/crystal cove/i, 'هتل مریت کریستال کوو', 'کیرنیا'],
  [/merit park/i, 'هتل مریت پارک', 'کیرنیا'],
  [/liman/i, 'هتل لیمان', 'کیرنیا'],
  [/lefko/i, 'هتل مریت لفکوشا', 'نیکوزیا'],
  [/merit royal/i, 'هتل مریت رویال', 'کیرنیا'],
];
const ARTISTS = {
  'serkan kaya': 'سرکان کایا', 'buray': 'بورای', 'kirac': 'کیراچ', 'nukhet duru': 'نوکهت دورو',
  'ziynet sali': 'زینت سالی', 'hakan altun': 'هاکان آلتون', 'levent yuksel': 'لونت یوکسل',
  'teoman': 'تئومان', 'mahsun kirmizigul': 'ماهسون قرمزی‌گل', 'berkay': 'برکای',
  'gokhan tepe': 'گوکهان تپه', 'ebru gundes': 'ابرو گوندش', 'ferhat gocer': 'فرهات گوچر',
  'kenan dogulu': 'کنان دوغولو', 'derya ulug': 'دریا اولوغ', 'selcuk balci': 'سلچوک بالجی', 'gulden': 'گولدن',
  'yahya': 'یحیی', 'umit akdeniz': 'امیت آکدنیز', 'arem ♠ arman': 'آرم و آرمان',
  'candan ercetin': 'جاندان ارچتین', 'ido tatlises': 'ایدو تاتلیسس', 'cevdet bagca': 'جودت باغجا',
  'seda mete': 'سدا مته', 'yasar ipek': 'یاشار ایپک',
  'ozcan deniz': 'اوزجان دنیز', 'funda arar - kubat': 'فوندا آرار و کوبات',
};
const KINDS = [
  [/konser|müzik|muzik|orkestra/i, 'کنسرت'], [/tiyatro/i, 'تئاتر'], [/festival|şenli|senli/i, 'جشنواره'],
  [/çocuk|cocuk/i, 'برنامهٔ کودکان'], [/sergi/i, 'نمایشگاه'], [/koşu|maraton|turnuva|spor/i, 'ورزشی'],
];

export const fold = (s) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').trim();
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const text = (html) => html.replace(/<[^>]*>/g, ' ')
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
    const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
  }).replace(/\s+/g, ' ').trim();

export function parseMerit(html) {
  const out = new Map();
  for (const block of html.split(/data-concert-id="/).slice(1)) {
    const pick = (re) => text((block.match(re) || [])[1] || '');
    const day = pick(/class="date">([\s\S]*?)<\/p>/), year = pick(/class="year">([\s\S]*?)<\/p>/);
    const month = MONTHS.indexOf(pick(/class="month">([\s\S]*?)<\/p>/).toLowerCase()) + 1;
    const venueRaw = pick(/square-title">([\s\S]*?)<\/p>/), name = pick(/square-text[^>]*>([\s\S]*?)<\/p>/);
    const venue = MERIT_VENUES.find(([re]) => re.test(venueRaw)); // drops the hotels outside North Cyprus
    if (!venue || !month || !/^\d{1,2}$/.test(day) || !/^20\d\d$/.test(year) || !name) continue;
    const start = `${year}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`;
    const fa = ARTISTS[fold(name)];
    out.set(`${start}|${venue[1]}|${fold(name)}`, {
      id: `merit-${start}-${fold(name).replace(/[^a-z0-9]+/g, '-')}`, start, kind: 'کنسرت',
      title: fa ? `کنسرت ${fa}` : 'کنسرت', original: name, venue: venue[1], city: venue[2],
      source: 'هتل‌های مریت', url: 'https://www.merithotels.com/konserler',
    });
  }
  return [...out.values()];
}

const TR_MONTHS = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
function concert(prefix, start, name, rest) {
  const fa = ARTISTS[fold(name)];
  return { id: `${prefix}${start}-${fold(name).replace(/[^a-z0-9]+/g, '-')}`, start, kind: 'کنسرت', title: fa ? `کنسرت ${fa}` : 'کنسرت', original: name, ...rest };
}

export function parseElexus(html) {
  const re = /<span class="[^"]*font-weight-bold text-secondary[^"]*">([^<]+)<\/span>\s*<p[^>]*>\s*(\d{1,2})\s+(\S+)\s+(20\d\d)\s*<\/p>/g;
  return [...html.matchAll(re)].flatMap(([, name, d, m, y]) => {
    const month = TR_MONTHS.indexOf(fold(m)) + 1;
    return month ? [concert('elexus-', iso(y, month, d), text(name), {
      venue: 'هتل الکسوس', city: 'کیرنیا', source: 'هتل الکسوس', url: 'https://elexushotel.com.tr/tr/etkinlikler',
    })] : [];
  });
}

export function parseSapphire(html) {
  const out = new Map();
  for (const block of html.split('class="accordion-item"').slice(1)) {
    const hall = text((block.match(/<span class="fw-bold">([^<]*)/) || [])[1] || '');
    const re = /<h6[^>]*>([^<]+)<\/h6>\s*<small[^>]*>\s*(?:<i[^>]*><\/i>)?\s*(\d\d)\.(\d\d)\.(20\d\d)/g;
    for (const [, name, d, m, y] of block.matchAll(re)) {
      const e = concert('sapphire-', iso(y, m, d), text(name), {
        venue: 'هتل گرند سافایر' + (hall && !/sapphire/i.test(hall) ? `، سالن ${hall}` : ''), city: 'اسکله',
        source: 'هتل گرند سافایر', url: 'https://www.grandsapphireresort.com/en/page/event-calendar',
      });
      out.set(e.id, e);
    }
  }
  return [...out.values()];
}

// The page embeds its calendar as JSON (Wix Events); times there are UTC.
export function parseArkin(html) {
  const out = new Map();
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Nicosia', dateStyle: 'short', timeStyle: 'short' });
  const re = /"startDate":"(20\d\d-[^"]+Z)"(?:(?!"startDate":)[\s\S])*?"title":("(?:[^"\\]|\\.)*")(?:(?!"startDate":)[\s\S])*?"slug":"([^"]+)"/g;
  for (const [, utc, title, slug] of html.matchAll(re)) {
    const [start, time] = local.format(new Date(utc)).split(' ');
    const e = concert('arkin-', start, text(JSON.parse(title)), {
      time, venue: 'هتل آرکین اسکله', city: 'اسکله', source: 'هتل آرکین اسکله',
      url: `https://www.thearkiniskele.com/event-details-registration/${encodeURIComponent(slug)}`,
    });
    if (/christmas|noel/i.test(e.original)) Object.assign(e, { kind: 'جشن کریسمس', title: 'برنامهٔ کریسمس' });
    out.set(e.id, e);
  }
  return [...out.values()];
}

export function parseIcs(ics) {
  const un = (s = '') => text(s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1'));
  return ics.replace(/\r?\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1).flatMap((v) => {
    const get = (k) => (v.match(new RegExp(`^${k}(?:;[^:\\r\\n]*)?:(.*)$`, 'm')) || [])[1]?.trim();
    const s = (get('DTSTART') || '').match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z?))?/);
    const e = (get('DTEND') || '').match(/^(\d{4})(\d\d)(\d\d)(T)?/);
    const name = un(get('SUMMARY'));
    if (!s || !name) return [];
    const start = `${s[1]}-${s[2]}-${s[3]}`;
    let end = e ? `${e[1]}-${e[2]}-${e[3]}` : start;
    if (e && !e[4] && end > start) end = addDays(end, -1); // all-day DTEND is exclusive
    const kind = (KINDS.find(([re]) => re.test(name)) || [, 'رویداد شهری'])[1];
    const url = get('URL') || '';
    return [{
      id: `magusa-${start}-${fold(name).replace(/[^a-z0-9]+/g, '-').slice(0, 50)}`, start, ...(end > start && { end }),
      ...(s[4] && !s[6] && { time: `${s[4]}:${s[5]}` }), kind, title: `${kind} در فاماگوستا`, original: name,
      venue: un(get('LOCATION')) || 'فاماگوستا', city: 'فاماگوستا', source: 'شهرداری فاماگوستا',
      url: url.startsWith('https://www.gazimagusabelediyesi.org/') ? url : 'https://www.gazimagusabelediyesi.org/events/',
    }];
  });
}

export const addDays = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

// Remembers the day each event first appeared, so the newest news can be listed first.
export function merge(lists, today, old = []) {
  const known = new Map(old.map((e) => [e.id, e.added]));
  const limit = addDays(today, HORIZON_DAYS), seen = new Set();
  return lists.flat()
    .filter((e) => (e.end || e.start) >= today && e.start <= limit && !GAMBLING.test(`${e.title} ${e.original || ''}`))
    .filter((e) => !seen.has(e.id) && seen.add(e.id))
    .map((e) => ({ ...e, added: e.added || known.get(e.id) || today }))
    .sort((a, b) => b.added.localeCompare(a.added) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}

const SOURCES = [
  { prefix: 'merit-', name: 'هتل‌های مریت', url: 'https://www.merithotels.com/konserler', parse: parseMerit, valid: (b) => b.includes('data-concert-id') },
  { prefix: 'elexus-', name: 'هتل الکسوس', url: 'https://elexushotel.com.tr/tr/etkinlikler', parse: parseElexus, valid: (b) => b.includes('Etkinlikler & Konserler') || b.includes('Etkinlikler &amp; Konserler') },
  { prefix: 'sapphire-', name: 'هتل گرند سافایر', url: 'https://www.grandsapphireresort.com/en/page/event-calendar', parse: parseSapphire, valid: (b) => b.includes('venueAccordion') },
  { prefix: 'arkin-', name: 'هتل آرکین اسکله', url: 'https://www.thearkiniskele.com/event', parse: parseArkin, valid: (b) => b.includes('ARKIN ISKELE EVENTS') },
  { prefix: 'magusa-', name: 'شهرداری فاماگوستا', url: 'https://www.gazimagusabelediyesi.org/events.ics', parse: parseIcs, valid: (b) => b.startsWith('BEGIN:VCALENDAR') },
];

// A source keeps the date of its last successful read; a failed read never moves it.
export function sourceDates(names, readNow, old = [], today) {
  return names.flatMap((name) => {
    const checked = readNow.has(name) ? today : old.find((s) => s.name === name)?.checked;
    return checked ? [{ name, checked }] : [];
  });
}

async function main() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Nicosia' }).format(new Date());
  const old = JSON.parse(await readFile(OUT, 'utf8').catch(() => '{"events":[]}'));
  const manual = JSON.parse(await readFile(MANUAL, 'utf8'));
  const readNow = new Set();
  const lists = await Promise.all(SOURCES.map(async (s) => {
    try {
      const r = await fetch(s.url, { headers: { 'User-Agent': 'EventCalendarBot/1.0' }, signal: AbortSignal.timeout(20000) });
      const body = await r.text();
      if (!r.ok || !s.valid(body)) throw new Error(`HTTP ${r.status} or unexpected format`);
      const events = s.parse(body); readNow.add(s.name);
      console.log(`${s.url}: ${events.length} events`);
      return events;
    } catch (err) { // keep what we already knew from this source
      console.warn(`::warning::${s.url} failed: ${err.message}`);
      return old.events.filter((e) => e.id.startsWith(s.prefix));
    }
  }));
  if (!readNow.size) throw new Error('No source could be read; events.json left unchanged');
  const events = merge([...lists, manual], today, old.events);
  await writeFile(OUT, JSON.stringify({ sources: sourceDates(SOURCES.map((s) => s.name), readNow, old.sources, today), events }, null, 1) + '\n');
  console.log(`${events.length} upcoming events written`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
