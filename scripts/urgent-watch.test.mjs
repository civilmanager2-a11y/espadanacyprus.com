import test from 'node:test';
import assert from 'node:assert/strict';
import { items, step, SOURCES, note } from './urgent-watch.mjs';
const now = Date.parse('2027-01-02T06:00:00Z'), src = (n) => SOURCES.find((s) => s.name === n);
const rss = (t, d = '') => `<rss><item><title>${t}</title><link>https://x.org/${encodeURIComponent(t)}</link><description>${d}</description><pubDate>Sat, 02 Jan 2027 05:00:00 GMT</pubDate></item></rss>`;
test('a humanitarian warning about Iran is found, other news is not', () => {
  assert.equal(src('UN News').find(rss('Iran: UN warns of hospitals without power'), now).length, 1);
  assert.equal(src('UN News').find(rss('Gaza: aid convoy attacked'), now).length, 0);
  assert.equal(src('UN News').find(rss('Iran: UN warns of hospitals without power'), now + 5 * 864e5).length, 0);
  assert.equal(src('IAEA').find(rss('Statement on Situation in Ukraine'), now).length, 0);
});
test('only strong earthquakes in Iran count', () => {
  const q = (mag, place) => ({ id: place + mag, properties: { mag, place, url: 'u', time: now } });
  assert.deepEqual(src('USGS earthquakes').find(JSON.stringify({ features: [q(6, '20 km N of Kerman, Iran'), q(4.9, 'Iran'), q(6, 'Japan')] })).map((i) => i.title), ['M 6, 20 km N of Kerman, Iran']);
});
test('the first look is silent, the second finds only what is new', () => {
  const a = step({}, [{ source: 's', list: [{ id: '1', title: 'a', url: 'u' }] }], now); assert.equal(a.hit.length, 0);
  const b = step(a.state, [{ source: 's', list: [{ id: '1', title: 'a', url: 'u' }, { id: '2', title: 'b', url: 'u' }] }], now + 1e6); assert.deepEqual(b.hit.map((i) => i.id), ['2']);
  assert.match(note(b.hit), /s: b/);
  const c = step(b.state, [{ source: 's', list: [{ id: '3', title: 'c', url: 'u' }] }], now + 2e6); assert.equal(c.hit.length, 0); assert.equal(c.state.waiting.length, 1);
  assert.deepEqual(step(c.state, [], now + 1e6 + 73e5).hit.map((i) => i.id), ['3']);
});
test('never more than five calls a day', () => assert.equal(step({ sources: ['s'], fired: [3, 6, 9, 12, 15].map((h) => now - h * 36e5) }, [{ source: 's', list: [{ id: 'n', title: 'n', url: 'u' }] }], now).hit.length, 0));
test('atom links are read', () => assert.equal(items('<entry><title>T</title><link rel="alternate" href="https://a.b/c"/><updated>2027-01-01T00:00:00Z</updated></entry>')[0].url, 'https://a.b/c'));
test('a notice to leave an area in Iran is found, one elsewhere is not', () => {
  assert.equal(src('BBC World').find(rss('Residents of Tehran district told to evacuate'), now).length, 1);
  assert.equal(src('BBC World').find(rss('Residents of southern Lebanon told to evacuate'), now).length, 0);
  assert.equal(src('BBC World').find(rss('Iran talks end without a deal'), now).length, 0);
  const tg = (t) => `<div data-post="idfofficial/7"><div class="tgme_widget_message_text js" dir="auto">${t}</div><time datetime="2027-01-02T05:00:00+00:00"></time></div>`, f = src('IDF channel (hint only, never quoted)').find;
  assert.deepEqual(f(tg('Warning to residents of Tehran: evacuate the area'), now).map((i) => i.url), ['https://t.me/idfofficial/7']); assert.equal(f(tg('Missiles launched from Iran'), now).length, 0);
});
