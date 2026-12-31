import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { build, load, TOPICS, SITE, words, jalali } from './build-news.mjs';
const [data, photos] = load(), { items } = data, file = (p) => new URL('../' + p, import.meta.url);
const all = (i) => [i.title, i.description, i.lead, ...i.text.map((t) => t.h || t), i.means, i.clip?.fa || '', ...(i.facts || []).flat()].join(' \n ');
const OFFICIAL = /(\.gov\.ct\.tr|\.gov\.nc\.tr|\.edu\.tr|\.gov\.tr|\.undp\.org|\.europa\.eu|(^|\.)un\.org|yodak\.gov\.ct\.tr)$/;
const NEVER = /akol|northernland|101evler|haberkktc|kibrisyenigun|haberalkibrisli|t\.me|instagram|facebook/i;   // developers, listings, empty or sold domains, social posts

test('every news item is complete, short enough for search results, and dated', () => {
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  for (const i of items) {
    assert.match(i.id, /^[a-z0-9-]{8,70}$/); assert.ok(TOPICS[i.topic], i.id);
    assert.ok(i.title.length >= 25 && i.title.length <= 75, `${i.id}: title ${i.title.length}`);
    assert.ok(i.description.length >= 90 && i.description.length <= 175, `${i.id}: description ${i.description.length}`);
    const n = words(all(i)); assert.ok(n >= 140 && n <= 520, `${i.id}: ${n} words`);
    assert.match(i.published, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+03:30$/); assert.ok(!Number.isNaN(+new Date(i.published)));
    assert.ok(new Date(i.published) < Date.now() + 36e5, `${i.id}: published in the future`);
    assert.doesNotMatch(all(i), /[0-9]+[۰-۹]|[۰-۹]+[0-9]|—/, i.id);
  }
});
test('every news item has honest sources and a photo that may be used', () => {
  for (const i of items) {
    const hosts = new Set(i.sources.map((s) => new URL(s.url).host)); assert.ok(i.sources.every((s) => s.name && s.url.startsWith('https://') && !NEVER.test(s.url)), i.id);
    assert.ok(hosts.size >= 2 || [...hosts].some((h) => OFFICIAL.test(h)), `${i.id}: one official source or two others`);
    const p = photos[i.photo]; assert.ok(p && existsSync(file(`assets/news/${i.photo}.jpg`)), `${i.id}: photo`);
  }
  for (const [id, p] of Object.entries(photos)) assert.ok(p.by && p.alt && /^(CC BY|CC0|Public domain|با اجازهٔ)/.test(p.licence) && p.page.startsWith('https://'), id);
});
test('a cutting shows only a source that allows it, with its translation', () => {
  for (const i of items.filter((x) => x.clip)) {
    const s = i.sources[i.clip.source]; assert.ok(s?.date, `${i.id}: source of the cutting with its date`); assert.doesNotMatch(new URL(s.url).host, /(^|\.)(aa|iha|dha)\.com\.tr$|gundemkibris\.com$/, i.id);
    assert.ok(i.clip.title && /[آ-ی]/.test(i.clip.fa) && i.clip.width > 900 && i.clip.height > 200, i.id); assert.ok(existsSync(file(`assets/news/clips/${i.id}.jpg`)), `${i.id}: assets/news/clips`);
  }
});
test('North and South always carry the word Cyprus', () => {
  const N = 'قبرس شمالی', S = 'قبرس جنوبی';
  for (const i of items) {
    const t = all(i); assert.ok([N, S, `${N} و ${S}`].includes(i.side), i.id);
    assert.doesNotMatch(t, /(?<!قبرس )(شمال|جنوب)(?!‌?(شرق|غرب))/, i.id); assert.doesNotMatch(t, /جمهوری قبرس(?! \(قبرس جنوبی\))/, i.id);
    assert.doesNotMatch(t, /(?<!جمهوری |جزیرهٔ )قبرس(?! (شمالی|جنوبی|ترک))/, i.id);
    for (const s of [N, S]) if (i.side.includes(s)) for (const k of ['title', 'description', 'lead']) assert.ok(i[k].includes(s), `${i.id}: ${k} does not say ${s}`);
  }
});
test('the published pages are the ones built from the data', () => {
  const out = build(...load());
  for (const [p, t] of Object.entries(out)) assert.equal(readFileSync(file(p), 'utf8'), t, `${p}: run node scripts/build-news.mjs`);
  for (const i of items) {
    const h = out[`news/${i.id}.html`]; assert.equal(h.match(/<h1>/g).length, 1); assert.ok(h.includes(`<link rel="canonical" href="${SITE}/news/${i.id}.html">`));
    const ld = [...h.matchAll(/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1])); assert.equal(ld[0]['@type'], 'NewsArticle'); assert.ok(out['sitemap.xml'].includes(`/news/${i.id}.html`));
    assert.ok(h.includes(photos[i.photo].by), i.id);
  }
});
test('Iranian dates are right', () => assert.equal(jalali('2027-02-22T12:00:00+03:30'), '۳ اسفند ۱۴۰۵'));
