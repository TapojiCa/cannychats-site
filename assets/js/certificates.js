// Certificates register: search by name or number, filter by course, type and year.
(function () {
  var list = document.querySelector('.ct-list');
  var q = document.getElementById('ct-q');
  if (!list || !q) return;
  var rows = Array.prototype.slice.call(list.querySelectorAll('.ct'));
  var course = document.getElementById('ct-course');
  var level = document.getElementById('ct-level');
  var year = document.getElementById('ct-year');
  var found = document.getElementById('ct-found');
  var fcount = document.getElementById('ct-fcount');
  var empty = document.getElementById('ct-empty');
  var head = document.querySelector('.ct-head');
  var ku = '٠١٢٣٤٥٦٧٨٩';
  var LG = document.documentElement.lang;
  var T = {
    ckb: { d: ku, f: function (n) { return '(' + toKu(n) + ' فلتەر دانراوە)'; }, nf: '(هیچ فلتەرێک دانەنراوە)', r: function (n) { return toKu(n) + ' بڕوانامە دۆزرایەوە'; } },
    fa: { d: '۰۱۲۳۴۵۶۷۸۹', f: function (n) { return '(' + toKu(n) + ' فیلتر)'; }, nf: '(بدون فیلتر)', r: function (n) { return toKu(n) + ' گواهی پیدا شد'; } },
    en: { d: '0123456789', f: function (n) { return '(' + n + (n == 1 ? ' filter)' : ' filters)'); }, nf: '(no filters)', r: function (n) { return n + (n == 1 ? ' certificate found' : ' certificates found'); } }
  }[LG] || null;
  if (!T) T = { d: ku, f: function (n) { return '(' + toKu(n) + ' فلتەر دانراوە)'; }, nf: '(هیچ فلتەرێک دانەنراوە)', r: function (n) { return toKu(n) + ' بڕوانامە دۆزرایەوە'; } };

  function toKu(n) { var t = (T && T.d) || ku; return String(n).replace(/\d/g, function (d) { return t[d]; }); }

  // Make Kurdish/Arabic spelling variants and Latin case match each other.
  function norm(s) {
    return (s || '').toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640\u200c\u200d]/g, '')
      .replace(/[يىۍێ]/g, 'ی').replace(/ك/g, 'ک').replace(/[ةەه]/g, 'ه')
      .replace(/ڕ/g, 'ر').replace(/ڵ/g, 'ل').replace(/[ۆو]/g, 'و')
      .replace(/[أإآٱ]/g, 'ا').replace(/ئ/g, '').replace(/ؤ/g, 'و')
      .replace(/[٠-٩]/g, function (d) { return String(ku.indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  rows.forEach(function (r) {
    var txt = ['.ct-name', '.ct-lat', '.ct-id', '.ct-course'].map(function (s) {
      var el = r.querySelector(s); return el ? el.textContent : '';
    }).join(' ');
    var priv = r.querySelector('.ct-priv');
    if (priv) txt = r.querySelector('.ct-id').textContent + ' ' + r.querySelector('.ct-course').textContent;
    r._s = norm(txt) + ' ' + norm(r.id.replace(/-/g, ''));
  });

  function apply() {
    var words = norm(q.value).split(' ').filter(Boolean);
    var c = course.value, l = level.value, y = year.value, n = 0;
    rows.forEach(function (r) {
      var ok = (!c || r.dataset.course === c) &&
        (!l || r.classList.contains('ct-' + l)) &&
        (!y || r.dataset.year === y) &&
        words.every(function (w) { return r._s.indexOf(w) !== -1; });
      r.hidden = !ok;
      if (ok) n++;
    });
    var nf = (c ? 1 : 0) + (l ? 1 : 0) + (y ? 1 : 0);
    fcount.textContent = nf ? T.f(nf) : T.nf;
    found.textContent = T.r(n);
    empty.hidden = n !== 0;
    list.hidden = n === 0;
    if (head) head.hidden = n === 0;
  }

  [q, course, level, year].forEach(function (el) {
    el.addEventListener(el === q ? 'input' : 'change', apply);
  });
  document.getElementById('ct-clear').addEventListener('click', function () {
    q.value = ''; course.value = ''; level.value = ''; year.value = ''; apply(); q.focus();
  });
  // ?q=name in the address opens the page already searched.
  try { var p = new URLSearchParams(location.search).get('q'); if (p) q.value = p; } catch (e) {}
  apply();
})();
