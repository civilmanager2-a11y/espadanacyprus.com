import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { items } = JSON.parse(readFileSync(new URL('../assets/untold.json', import.meta.url), 'utf8'));
const KINDS = ['فرصت', 'هشدار', 'قانون', 'تحلیل', 'تجربه'];

test('every item is complete, dated and sourced', () => {
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  for (const i of items) {
    assert.match(i.id, /^[a-z0-9-]+$/);
    assert.ok(KINDS.includes(i.kind), i.id);
    assert.ok(i.title && i.topic && i.means && i.text.length, i.id);
    for (const d of [i.date, i.checked]) assert.equal(new Date(d).toISOString().slice(0, 10), d);
    assert.ok(i.date <= i.checked, i.id);
    assert.ok(i.sources.length && i.sources.every((s) => s.name && s.url.startsWith('https://')), i.id);
  }
});

test('the page shows both opportunities and warnings', () => {
  for (const k of ['فرصت', 'هشدار']) assert.ok(items.some((i) => i.kind === k));
});

test('North and South always carry the word Cyprus, so nobody reads them as parts of Iran', () => {
  const page = readFileSync(new URL('../untold.html', import.meta.url), 'utf8');
  for (const t of [JSON.stringify(items), page]) {
    assert.doesNotMatch(t, /(?<!قبرس )(شمال|جنوب)/);
    assert.doesNotMatch(t, /جمهوری قبرس(?! \(قبرس جنوبی\))/);
  }
  // Every item says which side it is about: in its label, and in its title or first paragraph.
  const NORTH = 'قبرس شمالی', SOUTH = 'قبرس جنوبی';
  for (const i of items) {
    assert.ok([NORTH, SOUTH, `${NORTH} و ${SOUTH}`].includes(i.side), i.id);
    for (const s of [NORTH, SOUTH]) if (i.side.includes(s)) assert.ok((i.title + i.text[0]).includes(s), `${i.id}: ${s}`);
    assert.doesNotMatch(JSON.stringify([i.title, i.text, i.means, i.lists]), /(?<!جمهوری |جزیرهٔ )قبرس(?! (شمالی|جنوبی|ترک))/, i.id);
  }
});
