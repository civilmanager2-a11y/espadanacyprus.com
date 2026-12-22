import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMerit, parseElexus, parseSapphire, parseArkin, parseIcs, merge, sourceDates, text } from './update-events.mjs';

const card = (d, m, y, hotel, name) => `<div data-concert-id="1"><p class="date">${d}</p><p class="month">${m}</p><p class="year">${y}</p>
<p class="card-title square-title"> ${hotel} </p><p class="card-text square-text row"><span>${name}</span></p></div>`;

test('Merit: keeps North Cyprus hotels, drops others, removes duplicates', () => {
  const html = card(31, 'December', 2026, 'Merit Lefkoşa Hotel', 'Nukhet Duru ') + card(31, 'December', 2026, 'Merit Lefkoşa Hotel', 'Nukhet Duru')
    + card(31, 'December', 2026, 'Merit Starlit Hotel (Montenegro)', 'X') + card(5, 'Smarch', 2027, 'Merit Park Hotel', 'Y');
  const r = parseMerit(html);
  assert.equal(r.length, 1);
  assert.deepEqual([r[0].start, r[0].city, r[0].title], ['2026-12-31', 'نیکوزیا', 'کنسرت نوکهت دورو']);
});
test('Turkish capitals match the Persian name', () => assert.equal(parseMerit(card(4, 'December', 2027, 'Merit Royal Diamond', 'MAHSUN KIRMIZIGÜL'))[0].title, 'کنسرت ماهسون قرمزی‌گل'));
test('ICS: time, all-day end, folded lines and foreign links', () => {
  const r = parseIcs('BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;TZID=Europe/Istanbul:20270110T190000\r\nDTEND;TZID=Europe/Istanbul:20270110T210000\r\nSUMMARY:Yeni Yıl\r\n  Konseri\\, 2027\r\nURL:https://evil.example/\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270112\r\nDTEND;VALUE=DATE:20270114\r\nSUMMARY:Festival\r\nEND:VEVENT');
  assert.deepEqual([r[0].time, r[0].end, r[0].original, r[0].kind], ['19:00', undefined, 'Yeni Yıl Konseri, 2027', 'کنسرت']);
  assert.ok(r[0].url.startsWith('https://www.gazimagusabelediyesi.org/'));
  assert.equal(r[1].end, '2027-01-13');
});
test('merge: drops past, far and gambling events, keeps running ones', () => {
  const e = (id, start, x) => ({ id, start, title: 'کنسرت', ...x });
  const r = merge([[e('past', '2026-12-01'), e('run', '2026-12-20', { end: '2026-12-27' }), e('far', '2027-12-01'), e('bet', '2026-12-30', { original: 'Poker Turnuvası' })]], '2026-12-22');
  assert.deepEqual(r.map((x) => x.id), ['run']);
});
test('text strips tags and decodes entities', () => assert.equal(text('<b>A &amp; B</b> C&#8217;s'), 'A & B C’s'));
test('Elexus: Turkish month names', () => {
  const r = parseElexus('<span class="d-block h5 h6-lg font-weight-bold text-secondary mt-40">Ferhat GÖÇER</span> <p class="x">\n 02 Ocak 2027 \n</p><span class="font-weight-bold text-secondary">X</span><p>02 Foo 2027</p>');
  assert.deepEqual(r.map((e) => [e.start, e.title]), [['2027-01-02', 'کنسرت فرهات گوچر']]);
});
test('Grand Sapphire: hall and date', () => {
  const item = (n, d) => `<h6 class="a">${n}</h6> <small class="b"> <i class="far"></i> ${d} </small>`;
  const r = parseSapphire(`<div class="accordion-item"><span class="fw-bold">Fogo</span>${item('Gülden', '26.12.2026')}</div><div class="accordion-item"><span class="fw-bold">Grand Sapphire</span>${item('KENAN DOĞULU', '31.12.2026')}</div>`);
  assert.deepEqual(r.map((e) => [e.start, e.venue]), [['2026-12-26', 'هتل گرند سافایر، سالن Fogo'], ['2026-12-31', 'هتل گرند سافایر']]);
});
test('merge: newest news first, first-seen date is kept', () => {
  const e = (id, start) => ({ id, start, title: 'x' });
  const r = merge([[e('a', '2026-12-25'), e('b', '2027-01-20'), e('c', '2027-01-05')]], '2026-12-24', [{ id: 'a', added: '2026-12-22' }]);
  assert.deepEqual(r.map((x) => [x.id, x.added]), [['c', '2026-12-24'], ['b', '2026-12-24'], ['a', '2026-12-22']]);
});
test('a failed source keeps its last successful date', () => {
  const r = sourceDates(['a', 'b', 'c'], new Set(['a']), [{ name: 'a', checked: '2026-12-22' }, { name: 'b', checked: '2026-12-22' }], '2026-12-25');
  assert.deepEqual(r, [{ name: 'a', checked: '2026-12-25' }, { name: 'b', checked: '2026-12-22' }]);
});
test('Arkin: UTC becomes Cyprus time, also past midnight', () => {
  const ev = (d, t, g) => `{"config":{"startDate":"${d}","endDate":"x"}},"title":"${t}","description":"","slug":"${g}"},`;
  const r = parseArkin(ev('2026-12-31T19:00:00.000Z', 'Candan Erçetin', 'candan-ercetin') + ev('2027-01-09T22:30:00.000Z', 'A \\"B\\"', 'a-b') + ev('2026-12-24T10:00:00.000Z', 'Christmas', 'christmas'));
  assert.deepEqual(r.map((e) => [e.start, e.time, e.original, e.kind]), [['2026-12-31', '21:00', 'Candan Erçetin', 'کنسرت'], ['2027-01-10', '00:30', 'A "B"', 'کنسرت'], ['2026-12-24', '12:00', 'Christmas', 'جشن کریسمس']]);
});
