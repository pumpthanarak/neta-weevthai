/* WE อะไหล่ NetaV — ตัวกรองแคตตาล็อก (การ์ดถูกสร้างเป็น HTML แบบ static จาก assets/parts.json แล้ว — JS แค่กรอง/เรียง) */
(function () {
  'use strict';
  var d = document;
  var grid = d.getElementById('catalog');
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.part'));
  var original = cards.slice();
  var f = {
    q: d.getElementById('f-q'), model: d.getElementById('f-model'), year: d.getElementById('f-year'),
    side: d.getElementById('f-side'), cat: d.getElementById('f-cat'), sort: d.getElementById('f-sort')
  };
  var countEl = d.getElementById('count'), emptyEl = d.getElementById('empty'), resetBtn = d.getElementById('f-reset');
  var SYN = { 'v2': 'v-ii', 'v-2': 'v-ii', 'vii': 'v-ii', 'v ii': 'v-ii', 'ไฟเบรก': 'ไฟท้าย', 'บังโคลน': 'แก้ม', 'ฝาหน้า': 'ฝากระโปรงหน้า', 'ฝาหลัง': 'ฝาท้าย', 'กระจกข้าง': 'กระจกมองข้าง', 'แอร์': 'แอร์', 'cdu': 'cdu', 'bcu': 'bcu' };

  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function tokens(q) {
    q = norm(q);
    Object.keys(SYN).forEach(function (k) { if (q.indexOf(k) > -1 && k !== SYN[k]) q = q.split(k).join(SYN[k]); });
    return q.split(' ').filter(Boolean);
  }

  var params = new URLSearchParams(location.search);
  ['q', 'model', 'year', 'side', 'cat', 'sort'].forEach(function (k) { var v = params.get(k); if (v && f[k]) f[k].value = v; });

  function apply() {
    var tk = tokens(f.q.value), m = f.model.value, y = f.year.value, s = f.side.value, c = f.cat.value, n = 0;
    cards.forEach(function (el) {
      var ok = true, t = el.getAttribute('data-t');
      for (var i = 0; ok && i < tk.length; i++) if (t.indexOf(tk[i]) === -1) ok = false;
      if (ok && m) ok = (' ' + el.getAttribute('data-m') + ' ').indexOf(' ' + m + ' ') > -1;
      if (ok && y) ok = (' ' + el.getAttribute('data-y') + ' ').indexOf(' ' + y + ' ') > -1;
      if (ok && s) { var es = el.getAttribute('data-s'); ok = es === s || es === 'ระบุตอนสั่ง' || es === 'คู่'; }
      if (ok && c) ok = el.getAttribute('data-c') === c;
      el.hidden = !ok; if (ok) n++;
    });
    var order = original.slice();
    if (f.sort.value === 'asc') order.sort(function (a, b) { return a.getAttribute('data-p') - b.getAttribute('data-p'); });
    if (f.sort.value === 'desc') order.sort(function (a, b) { return b.getAttribute('data-p') - a.getAttribute('data-p'); });
    order.forEach(function (el) { grid.appendChild(el); });
    countEl.textContent = n;
    emptyEl.hidden = n !== 0;
    var p = new URLSearchParams();
    ['q', 'model', 'year', 'side', 'cat', 'sort'].forEach(function (k) { if (f[k].value) p.set(k, f[k].value); });
    var qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
    var em = d.getElementById('empty-q'); if (em) em.textContent = f.q.value || 'อะไหล่ที่ต้องการ';
    var pre = d.getElementById('empty-preorder');
    if (pre) pre.href = 'preorder.html?part_name=' + encodeURIComponent(f.q.value || '') + (m ? '&model=' + m : '') + (y ? '&year=' + y : '');
  }
  var timer;
  f.q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(apply, 120); });
  ['model', 'year', 'side', 'cat', 'sort'].forEach(function (k) { f[k].addEventListener('change', apply); });
  var form = d.getElementById('filters');
  if (form) form.addEventListener('submit', function (e) { e.preventDefault(); apply(); });
  if (resetBtn) resetBtn.addEventListener('click', function () {
    ['q', 'model', 'year', 'side', 'cat'].forEach(function (k) { f[k].value = ''; }); f.sort.value = ''; apply();
  });
  // V2 = ปี 2024 เท่านั้น ในข้อมูลของเรา — ช่วยผู้ใช้ไม่ให้เลือกปีผิด
  f.model.addEventListener('change', function () { if (f.model.value === 'V2' && (f.year.value === '2022' || f.year.value === '2023')) { f.year.value = ''; apply(); } });
  apply();
})();
