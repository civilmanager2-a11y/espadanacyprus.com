/* Renders assets/events.json with Iranian (Jalali) dates. <div data-events data-limit="4"> */
(function () {
  var CITY = { 'کیرنیا': 'کیرنیا (گیرنه)', 'نیکوزیا': 'نیکوزیا (لفکوشا)' };
  // Freely licensed city photos (credits on the page). An event may bring its own: image + imageCredit, only with permission.
  var PHOTOS = {
    'کیرنیا': ['kyrenia-harbour', 'kyrenia-boat', 'bellapais-abbey'], 'نیکوزیا': ['nicosia-buyuk-han'],
    'فاماگوستا': ['famagusta-old-town'], 'اسکله': ['iskele-church', 'karpaz-beach']
  };
  var PLACE = { 'kyrenia-harbour': 'بندر گیرنه', 'kyrenia-boat': 'گیرنه', 'bellapais-abbey': 'بلاپایس', 'nicosia-buyuk-han': 'بیوک‌هان، لفکوشا', 'famagusta-old-town': 'فاماگوستا', 'iskele-church': 'کلیسای تاریخی اسکله', 'karpaz-beach': 'ساحل کارپاز' };
  // Hotel photos supplied by the owner (2026-12-26): every event at these hotels shows its own hotel.
  var HOTEL = [[/آرکین/, 'arkin-iskele', 'هتل آرکین اسکله'], [/گرند سافایر/, 'grand-sapphire', 'هتل گرند سافایر، اسکله']];
  // Freely licensed artist photos (Wikimedia Commons, cropped): file, photographer, licence, licence link, source page.
  var ARTIST = {
    "buray": ["buray", "Vincent Vega", "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0", "https://commons.wikimedia.org/wiki/File:Buray_2024_04.jpg"],
    "candan ercetin": ["candan-ercetin", "Turkcell", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0", "https://commons.wikimedia.org/wiki/File:Candan_Er%C3%A7etin_fyk_(cropped).jpg"],
    "derya ulug": ["derya-ulug", "Müzikonair", "CC BY 3.0", "https://creativecommons.org/licenses/by/3.0", "https://commons.wikimedia.org/wiki/File:Derya_Ulu%C4%9F_(Mar_2024)_(cropped).png"],
    "edis": ["edis", "MHIRM", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0", "https://commons.wikimedia.org/wiki/File:Edis_-_15._Radyo_Bo%C4%9Fazi%C3%A7i_%C3%96d%C3%BClleri_(1)_-_cropped.jpg"],
    "ferhat gocer": ["ferhat-gocer", "Rıza Orman", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0", "https://commons.wikimedia.org/wiki/File:Ferhat_G%C3%B6%C3%A7er_cr.jpg"],
    "kenan dogulu": ["kenan-dogulu", "Nevit Dilmen", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0", "https://commons.wikimedia.org/wiki/File:Kenan_Dogulu_1060880_Nevit.jpg"],
    "kirac": ["kirac", "Oltnilhn", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0", "https://commons.wikimedia.org/wiki/File:Ali_Tufan_K%C4%B1ra%C3%A7.jpg"],
    "ziynet sali": ["ziynet-sali", "WPC2011", "CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0", "https://commons.wikimedia.org/wiki/File:Ziynet.jpg"]
  };
  var plain = function (s) { return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase().trim(); };
  function link(txt, url) { var a = el('a', '', txt); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.dir = 'ltr'; return a; }
  function photo(e, n) {
    var set = PHOTOS[e.city], own = /^assets\/img\//.test(e.image || ''), name = set && set[n % set.length],
      hotel = !own && HOTEL.filter(function (h) { return h[0].test(e.venue); })[0], who = !own && !hotel && ARTIST[plain(e.original)];
    if (!own && !hotel && !who && !name) return null;
    var f = el('figure', who ? 'ev-photo ev-artist' : 'ev-photo'), i = el('img'), c = el('figcaption', '', own ? 'عکس: ' + (e.imageCredit || e.source) : hotel ? 'عکس هتل: ' + hotel[2] : who ? 'عکس آرشیوی: ' : 'عکس شهر: ' + PLACE[name]);
    i.src = own ? e.image : 'assets/img/' + (hotel ? hotel[1] : who ? 'artists/' + who[0] : name) + '.jpg'; i.alt = who ? e.original : ''; i.loading = 'lazy'; i.decoding = 'async';
    if (who) c.append(link(who[1], who[4]), '، ', link(who[2], who[3]));
    if (who) { var bg = i.cloneNode(); bg.className = 'ev-blur'; bg.alt = ''; f.append(bg); }
    f.append(i, c);
    return f;
  }
  var at = function (iso) { return new Date(iso + 'T12:00:00Z'); };
  var fmt = function (cal, opt) {
    opt.timeZone = 'UTC';
    var f = new Intl.DateTimeFormat('fa-IR-u-ca-' + cal, opt);
    return function (iso) { return f.format(at(iso)); };
  };
  var jDay = fmt('persian', { day: 'numeric' }), jMonth = fmt('persian', { month: 'long' }), week = fmt('persian', { weekday: 'long' });
  var jShort = fmt('persian', { day: 'numeric', month: 'long' }), gShort = fmt('gregory', { day: 'numeric', month: 'long' });
  var gFull = fmt('gregory', { day: 'numeric', month: 'long', year: 'numeric' });
  var jYear = function (iso) {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric', timeZone: 'UTC' }).formatToParts(at(iso))
      .filter(function (p) { return p.type === 'year'; })[0].value;
  };
  var jFull = function (iso) { return jShort(iso) + ' ' + jYear(iso); };
  var fa = function (s) { return s.replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); };
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; }

  function card(e, n) {
    var li = el('li', 'ev'), pic = photo(e, n), d = el('div', 'ev-date'), b = el('div', 'ev-body');
    d.append(week(e.start), el('b', '', jDay(e.start)), jMonth(e.start));
    b.append(el('span', 'ev-kind', e.kind + (e.free ? ' · رایگان' : '')), el('h3', '', e.title));
    if (e.original) { var o = el('bdi', 'ev-orig', e.original); o.lang = 'tr'; b.append(o); }
    b.append(el('p', '', e.venue + (e.venue === e.city ? '' : '، ' + (CITY[e.city] || e.city))));
    var when = e.end ? 'از ' + jShort(e.start) + ' تا ' + jFull(e.end) + ' (' + gShort(e.start) + ' تا ' + gFull(e.end) + ')'
      : jFull(e.start) + ' (' + gFull(e.start) + ')';
    b.append(el('p', '', when + (e.time ? '، ساعت ' + fa(e.time) : '')));
    if (e.detail) b.append(el('p', '', e.detail));
    if (/^https:\/\//.test(e.url)) {
      var a = el('a', '', 'منبع: ' + e.source);
      a.href = e.url; a.target = '_blank'; a.rel = 'noopener nofollow'; b.append(a);
    }
    b.append(el('p', 'ev-added', 'ثبت خبر: ' + jFull(e.added)));
    if (pic) li.append(pic);
    li.append(d, b); return li;
  }

  function show(box, data) {
    var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Nicosia', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    var all = data.events.filter(function (e) { return (e.end || e.start) >= today; });
    var limit = +box.dataset.limit || Infinity, list = el('ul', 'ev-list');
    function draw(city) {
      var seen = {};
      list.replaceChildren.apply(list, all.filter(function (e) { return !city || e.city === city; }).slice(0, limit).map(function (e) { var n = seen[e.city] = (seen[e.city] || 0) + 1; return card(e, n - 1); }));
    }
    box.textContent = '';
    var cities = all.map(function (e) { return e.city; }).filter(function (c, i, a) { return a.indexOf(c) === i; });
    if ('filters' in box.dataset && cities.length > 1) {
      var bar = el('div', 'ev-filters'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'انتخاب شهر');
      [''].concat(cities).forEach(function (c) {
        var b = el('button', '', c ? CITY[c] || c : 'همهٔ شهرها'); b.type = 'button'; b.setAttribute('aria-pressed', String(!c));
        b.onclick = function () {
          bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); draw(c);
        };
        bar.append(b);
      });
      box.append(bar);
    }
    draw('');
    box.append(all.length ? list : el('p', 'ev-empty', 'فعلاً برنامهٔ تازه‌ای ثبت نشده است.'));
    box.append(el('p', 'ev-note', 'آخرین بررسی خودکار منابع: ' + (data.sources || []).map(function (s) { return s.name + ' ' + jFull(s.checked); }).join('؛ ') + '. برنامه‌های دیگر دستی ثبت شده‌اند و تاریخ ثبتشان روی هر خبر آمده است. برنامه‌ها ممکن است تغییر کنند؛ پیش از رفتن، زمان و شرایط ورود را از برگزارکننده بپرسید. اسپادانا برگزارکننده یا فروشندهٔ بلیت این برنامه‌ها نیست.'));
  }

  var boxes = document.querySelectorAll('[data-events]');
  if (!boxes.length) return;
  fetch('assets/events.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) { boxes.forEach(function (b) { show(b, data); }); })
    .catch(function () { boxes.forEach(function (b) { b.textContent = 'فهرست برنامه‌ها باز نشد. لطفاً صفحه را دوباره باز کنید.'; }); })
    .then(function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); });
})();
