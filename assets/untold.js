/* Renders assets/untold.json. Every item keeps a stable #id so it can be linked from Telegram. */
(function () {
  var box = document.querySelector('[data-untold]');
  if (!box) return;
  var CLS = { 'فرصت': 'good', 'هشدار': 'warn', 'قانون': 'law', 'تحلیل': 'view', 'تجربه': 'life' };
  var f = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  // formatToParts keeps the order day month year and drops the era.
  var day = function (iso) {
    var p = {}; f.formatToParts(new Date(iso + 'T12:00:00Z')).forEach(function (x) { p[x.type] = x.value; });
    return p.day + ' ' + p.month + ' ' + p.year;
  };
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; }
  function card(e) {
    var a = el('article', 'untold-card ' + (CLS[e.kind] || '')); a.id = e.id;
    var top = el('p', 'untold-meta'); top.append(el('b', '', e.kind), ' ', el('strong', '', e.side), ' · ' + e.topic + ' · ' + day(e.date));
    a.append(top, el('h3', '', e.title));
    e.text.forEach(function (t) { a.append(el('p', '', t)); });
    (e.lists || []).forEach(function (l) { var u = el('ul'); l.items.forEach(function (t) { u.append(el('li', '', t)); }); a.append(el('h4', '', l.title), u); });
    var m = el('p', 'untold-means'); m.append(el('strong', '', 'یعنی چه؟ '), e.means); a.append(m);
    var s = el('p', 'untold-src', 'منبع: ');
    e.sources.forEach(function (x, i) {
      if (!/^https:\/\//.test(x.url)) return;
      var l = el('a', '', x.name); l.href = x.url; l.target = '_blank'; l.rel = 'noopener nofollow'; s.append(i ? '، ' : '', l);
    });
    s.append(' · آخرین بررسی: ' + day(e.checked)); a.append(s);
    return a;
  }
  fetch('assets/untold.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
    var all = d.items.slice().sort(function (x, y) { return y.date.localeCompare(x.date); });
    var list = el('div', 'untold-list'), bar = el('div', 'untold-filters');
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'انتخاب موضوع');
    function draw(t) { list.replaceChildren.apply(list, all.filter(function (e) { return !t || e.topic === t; }).map(card)); }
    [''].concat(all.map(function (e) { return e.topic; }).filter(function (t, i, a) { return a.indexOf(t) === i; })).forEach(function (t) {
      var b = el('button', '', t || 'همهٔ موضوع‌ها'); b.type = 'button'; b.setAttribute('aria-pressed', String(!t));
      b.onclick = function () { bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); draw(t); };
      bar.append(b);
    });
    draw(''); box.replaceChildren(bar, list);
    var to = location.hash && document.getElementById(location.hash.slice(1));
    if (to) {
      // Late web fonts change the page height, so hold the position until the reader moves.
      var ro = new ResizeObserver(function () { to.scrollIntoView({ behavior: 'instant' }); });
      var stop = function () { ro.disconnect(); };
      ro.observe(document.body); setTimeout(stop, 6000);
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { addEventListener(n, stop, { once: true, passive: true }); });
    }
  }).catch(function () { box.textContent = 'مطالب باز نشد. لطفاً صفحه را دوباره باز کنید.'; });
})();
