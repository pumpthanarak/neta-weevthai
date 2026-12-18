/* WE อะไหล่ NetaV — app.js (vanilla JS, ไม่มี dependency)
 * เมนูมือถือ · ลิงก์จาก config · เก็บ UTM · คุกกี้/Meta Pixel · ฟอร์มส่ง HUB_URL (+ สำรองในเครื่อง) · ใบขอราคา
 */
(function () {
  'use strict';
  var C = window.VP_CONFIG || {};
  var CONSENT_VERSION = '2026-12-18';
  var d = document;

  /* ---------- helpers ---------- */
  var store = {
    get: function (k, def) { try { var v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  function $(s, el) { return (el || d).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); }
  function uid(prefix) {
    var r = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() :
      'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var n = Math.random() * 16 | 0; return (c === 'x' ? n : (n & 3 | 8)).toString(16); });
    return (prefix || '') + r;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var params = new URLSearchParams(location.search);

  /* ---------- LINE / Messenger / ช่องทางจาก config ---------- */
  // ลิงก์ส่งข้อความใช้ได้เฉพาะมือถือ · บนคอม LINE จะพาไปหน้าแรกของ LINE จึงใช้หน้า QR แทน
  var IS_PHONE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || (/Mac/.test(navigator.platform || "") && navigator.maxTouchPoints > 1);
  function lineUrl(text) {
    if (C.LINE_OA_ID && text && IS_PHONE) return 'https://line.me/R/oaMessage/' + encodeURIComponent(C.LINE_OA_ID) + '/?' + encodeURIComponent(text);
    return C.LINE_OA_URL || (C.LINE_OA_ID ? 'https://line.me/R/ti/p/' + encodeURIComponent(C.LINE_OA_ID) : '');
  }
  window.VP = window.VP || {};
  window.VP.lineUrl = lineUrl;
  /** คำตอบ HUB ที่ไม่สำเร็จ: ข้อมูลไม่ผ่าน (ลูกค้าแก้ได้ ไม่ต้องส่งซ้ำ) = คืนเหตุผล · ระบบไม่ว่าง/ขัดข้อง (ส่งซ้ำได้) = '' */
  window.VP.rejectReason = function (j) {
    var e = j && j.ok === false ? String(j.error || '') : '';
    if (!e || /rate_limited|unauthorized|กำลังบันทึกงานอื่น/.test(e)) return '';
    return /^[a-z_ ]+$/i.test(e) || !/[ก-๙]/.test(e) ? '' : e;
  };
  /** รายชื่ออู่จาก HUB (GET garages → items) · ตัดแถวตัวอย่างทิ้งเสมอ */
  window.VP.garagesFrom = function (j) {
    if (!j || !j.ok || !Array.isArray(j.items)) return [];
    return j.items.filter(function (g) { return g && g.id && g.name && !g.sample && !/ตัวอย่าง|sample/i.test(g.id + g.name); }).map(function (g) {
      return { id: g.id, name: g.name, area: [g.area, g.province].filter(Boolean).join(' '), services: g.specialty || '', hours: g.open_hours || '' };
    });
  };

  function applyLinks(root) {
    $$('[data-link]', root).forEach(function (a) {
      var type = a.getAttribute('data-link'), url = '';
      if (type === 'line') url = lineUrl(a.getAttribute('data-text'));
      else if (type === 'messenger') url = C.MESSENGER_URL || '';
      else if (type === 'fb') url = C.FB_PAGE_URL || '';
      else if (type === 'lms') url = C.LMS_URL || '';
      else if (type === 'phone') url = C.PHONE ? 'tel:' + String(C.PHONE).replace(/[^\d+]/g, '') : '';
      else if (type === 'email') url = C.EMAIL ? 'mailto:' + C.EMAIL : '';
      if (url) {
        a.setAttribute('href', url);
        if (/^https?:/.test(url)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
        if (type === 'phone' || type === 'email') { var t = a.querySelector('[data-val]'); if (t) t.textContent = type === 'phone' ? C.PHONE : C.EMAIL; }
      } else if (a.hasAttribute('data-hide-empty')) {
        a.hidden = true;
      }
    });
  }
  applyLinks(d);

  /* ---------- เมนูมือถือ ---------- */
  var mb = $('.menu-btn'), nav = $('#nav');
  if (mb && nav) {
    mb.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- UTM (เก็บ 30 วัน, touch ล่าสุดที่มี UTM) ---------- */
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];
  (function captureUtm() {
    var found = {}, any = false;
    UTM_KEYS.forEach(function (k) { var v = params.get(k); if (v) { found[k] = v.slice(0, 200); any = true; } });
    if (any) {
      found.landing_page = location.pathname;
      found.captured_at = new Date().toISOString();
      store.set('vp_utm', found);
    }
    if (!store.get('vp_ref', null) && d.referrer && d.referrer.indexOf(location.host) === -1) store.set('vp_ref', d.referrer.slice(0, 300));
  })();
  function getUtm() {
    var u = store.get('vp_utm', {}) || {};
    if (u.captured_at && (Date.now() - Date.parse(u.captured_at)) > 30 * 864e5) u = {};
    var out = {};
    UTM_KEYS.forEach(function (k) { out[k] = u[k] || ''; });
    out.landing_page = u.landing_page || '';
    return out;
  }

  /* ---------- คุกกี้ + Meta Pixel (โหลดเฉพาะเมื่อมี PIXEL_ID และผู้ใช้ยอมรับ) ---------- */
  function loadPixel() {
    if (!C.PIXEL_ID || window.fbq) return;
    /* Meta Pixel base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', String(C.PIXEL_ID));
    window.fbq('track', 'PageView', {}, { eventID: uid('pv-') });
  }
  function track(name, data, eventId) {
    if (window.fbq && store.get('vp_cookie', '') === 'all') window.fbq('track', name, data || {}, { eventID: eventId });
  }
  function cookieBanner(force) {
    if (!C.PIXEL_ID) return;
    var choice = store.get('vp_cookie', '');
    if (choice === 'all') loadPixel();
    if (choice && !force) return;
    var el = $('#cookie');
    if (!el) {
      el = d.createElement('div');
      el.id = 'cookie'; el.className = 'cookie'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'การตั้งค่าคุกกี้');
      el.innerHTML = '<p><b>เว็บไซต์นี้ใช้คุกกี้</b> คุกกี้ที่จำเป็นช่วยให้เว็บทำงานได้ และหากคุณอนุญาต เราจะใช้คุกกี้การตลาด (Meta Pixel) เพื่อวัดผลโฆษณา อ่านเพิ่มที่ <a href="privacy.html#cookies">นโยบายความเป็นส่วนตัว</a></p>' +
        '<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" data-c="necessary">ใช้เฉพาะที่จำเป็น</button><button type="button" class="btn btn-pri btn-sm" data-c="all">ยอมรับทั้งหมด</button></div>';
      d.body.appendChild(el);
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-c]'); if (!b) return;
        var c = b.getAttribute('data-c'); store.set('vp_cookie', c); el.hidden = true;
        if (c === 'all') loadPixel();
      });
    }
    el.hidden = false;
  }
  cookieBanner(false);
  $$('[data-cookie-settings]').forEach(function (b) {
    if (!C.PIXEL_ID) { b.hidden = true; return; }
    b.addEventListener('click', function (e) { e.preventDefault(); cookieBanner(true); });
  });

  /* ---------- กล่องสำรอง (offline outbox) ---------- */
  function outboxAdd(p) { var q = store.get('vp_outbox', []); q.push(p); if (q.length > 30) q = q.slice(-30); store.set('vp_outbox', q); }
  function post(payload) {
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, C.TIMEOUT_MS || 15000) : null;
    return fetch(C.HUB_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (j) { if (timer) clearTimeout(timer); return j; },
      function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  (function flushOutbox() {
    if (!C.HUB_URL || !window.fetch) return;
    var q = store.get('vp_outbox', []);
    if (!q.length) return;
    var p = q[0];
    post(Object.assign({}, p, { resent: true })).then(function (j) {
      if (j && (j.ok || window.VP.rejectReason(j))) { var rest = store.get('vp_outbox', []).filter(function (x) { return x.event_id !== p.event_id; }); store.set('vp_outbox', rest); if (rest.length) setTimeout(flushOutbox, 800); }
    }).catch(function () { /* ลองใหม่ครั้งหน้า */ });
  })();

  /* ---------- ฟอร์ม ---------- */
  var MSG = {
    'lead.create': { ok: 'ได้รับข้อมูลแล้ว ทีมงานจะติดต่อกลับโดยเร็วในเวลาทำการ', ev: 'Lead' },
    'preorder.create': { ok: 'รับคำขอสั่งจองแล้ว ทีมจะเช็กรุ่น ราคา และระยะเวลารอของ แล้วแจ้งกลับก่อนเรียกเก็บเงินทุกครั้ง', ev: 'Lead' },
    'booking.create': { ok: 'รับคำขอจองคิวแล้ว ทีมจะหาอู่ใกล้คุณ แล้วติดต่อกลับเพื่อยืนยันอู่และวันเวลา (คิวจะยืนยันเมื่อทีมติดต่อกลับเท่านั้น)', ev: 'Schedule' },
    'quote.request': { ok: 'รับคำขอใบเสนอราคาแล้ว ฝ่ายขายองค์กรจะส่งใบเสนอราคาให้ทางอีเมลหรือโทรกลับ', ev: 'Lead' }
  };
  var PHONE_RE = /^(\+66|0)\d{8,9}$/;

  function summaryText(p) {
    var bits = ['สวัสดีครับ/ค่ะ ขอติดต่อ WE อะไหล่ NetaV', 'เลขอ้างอิง: ' + p.event_id.slice(0, 8)];
    if (p.part_name) bits.push('อะไหล่: ' + p.part_name + (p.part_code ? ' (' + p.part_code + ')' : ''));
    if (p.model) bits.push('รุ่น: ' + p.model + (p.year ? ' ปี ' + p.year : ''));
    if (p.symptom) bits.push('อาการ: ' + p.symptom.slice(0, 120));
    if (p.company) bits.push('บริษัท: ' + p.company);
    if (p.interest) bits.push('สนใจ: ' + p.interest);
    if (p.name) bits.push('ชื่อ: ' + p.name);
    return bits.join('\n');
  }
  function lineButton(p) {
    var url = lineUrl(summaryText(p));
    if (url) return ' <a class="btn btn-line btn-sm" target="_blank" rel="noopener" href="' + esc(url) + '">ทัก LINE พร้อมข้อมูลนี้</a>';
    return ' <a href="contact.html">ดูช่องทางติดต่ออื่น</a>';
  }
  function showStatus(form, type, html) {
    var s = $('.status', form);
    if (!s) { s = d.createElement('div'); s.className = 'status'; s.setAttribute('role', 'status'); s.setAttribute('aria-live', 'polite'); form.appendChild(s); }
    s.className = 'status show ' + type; s.innerHTML = html;
    s.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function collect(form) {
    var data = {};
    $$('input,select,textarea', form).forEach(function (el) {
      if (!el.name || el.disabled || el.closest('[data-item-row]')) return;
      if (el.type === 'checkbox') { data[el.name] = el.checked ? (el.value && el.value !== 'on' ? el.value : 'yes') : ''; return; }
      if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; return; }
      data[el.name] = (el.value || '').trim();
    });
    var rows = $$('[data-item-row]', form);
    if (rows.length) {
      data.items = rows.map(function (r) {
        var it = {};
        $$('input,select', r).forEach(function (el) { if (el.name) it[el.name] = (el.value || '').trim(); });
        if (it.qty) it.qty = parseInt(it.qty, 10) || 1;
        return it;
      }).filter(function (it) { return it.part_name || it.part_code; });
    }
    return data;
  }

  function validate(form, data) {
    var bad = null;
    $$('[aria-invalid]', form).forEach(function (el) { el.removeAttribute('aria-invalid'); });
    $$('input,select,textarea', form).forEach(function (el) {
      if (bad || el.closest('.hp')) return;
      if (!el.checkValidity()) bad = el;
    });
    if (!bad) {
      var ph = $('[name=phone]', form);
      if (ph && ph.value && !PHONE_RE.test(ph.value.replace(/[\s-]/g, ''))) bad = ph;
    }
    if (bad) {
      bad.setAttribute('aria-invalid', 'true'); bad.focus();
      var label = bad.closest('label');
      var name = label && label.querySelector('span') ? label.querySelector('span').textContent.replace('*', '').trim() : 'ข้อมูล';
      var msg = bad.name === 'pdpa_consent' ? 'กรุณาติ๊กยินยอมให้เก็บและใช้ข้อมูลตามนโยบายความเป็นส่วนตัวก่อนส่ง' :
        bad.name === 'phone' ? 'กรุณากรอกเบอร์โทรให้ถูกต้อง เช่น 0812345678' : 'กรุณาตรวจสอบช่อง "' + name + '"';
      showStatus(form, 'err', esc(msg));
      return false;
    }
    if (form.hasAttribute('data-need-items') && (!data.items || !data.items.length)) {
      showStatus(form, 'err', 'กรุณาใส่รายการอะไหล่อย่างน้อย 1 รายการ'); return false;
    }
    return true;
  }

  function initForm(form) {
    var action = form.getAttribute('data-action');
    var started = Date.now();
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = collect(form);
      var btn = $('[type=submit]', form);
      // honeypot = บอท → ตอบเหมือนสำเร็จแต่ไม่ส่ง · กรอกเร็วผิดปกติ → ให้กดส่งอีกครั้ง (ไม่บอกว่าสำเร็จ เผื่อเป็นคนจริง)
      if (data.website) { showStatus(form, 'ok', esc(MSG[action].ok)); form.reset(); return; }
      if ((Date.now() - started) < 2500) { showStatus(form, 'info', 'ยังไม่ได้ส่ง กรุณาตรวจข้อมูลแล้วกดส่งอีกครั้ง'); return; }
      delete data.website;
      if (!validate(form, data)) return;

      var eventId = uid('vp-');
      var payload = Object.assign({ action: action }, data, getUtm(), {
        source: 'website', page: location.pathname, referrer: store.get('vp_ref', '') || '',
        event_id: eventId, consent: 'yes', consent_version: CONSENT_VERSION,
        submitted_at: new Date().toISOString(), user_agent: navigator.userAgent.slice(0, 160)
      });
      if (payload.phone) payload.phone = payload.phone.replace(/[\s-]/g, '');
      delete payload.pdpa_consent;

      if (!C.HUB_URL || !window.fetch) {
        outboxAdd(payload);
        showStatus(form, 'err', '<b>ยังส่งถึงทีมงานไม่ได้</b> ระบบรับข้อมูลออนไลน์ยังไม่เปิด คำขอนี้เก็บไว้ในเครื่องนี้เท่านั้น กรุณาทักทีมงานทาง LINE' + lineButton(payload));
        form.reset();
        return;
      }
      if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = 'กำลังส่ง…'; }
      post(payload).then(function (j) {
        if (j && j.ok) {
          showStatus(form, 'ok', '<b>' + esc(MSG[action].ok) + '</b><br>เลขอ้างอิง: ' + esc(j.id || eventId.slice(0, 8)) + lineButton(payload));
          track(MSG[action].ev, { content_name: action, content_category: data.segment || data.interest || action }, eventId);
          var bq = form.hasAttribute('data-need-items'); form.reset(); if (bq) store.set('vp_quote', []);
          started = Date.now();
        } else {
          var why = window.VP.rejectReason(j);
          if (!why) throw new Error((j && j.error) || 'hub_error');
          showStatus(form, 'err', '<b>ยังส่งไม่สำเร็จ:</b> ' + esc(why) + '<br>กรุณาแก้ไขแล้วกดส่งอีกครั้ง หรือทักทีมงานทาง LINE' + lineButton(payload));
        }
      }).catch(function () {
        outboxAdd(payload);
        showStatus(form, 'err', '<b>ส่งข้อมูลไม่สำเร็จ</b> ทีมงานยังไม่ได้รับคำขอนี้ ระบบเก็บไว้ในเครื่องนี้และจะลองส่งใหม่เมื่อคุณเปิดเว็บอีกครั้ง หากรีบกรุณาทักทีมงานทาง LINE' + lineButton(payload));
      }).then(function () {
        if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || 'ส่ง'; }
      });
    });
  }
  $$('form[data-action]').forEach(initForm);

  /* ---------- เติมข้อมูลจากลิงก์ (?part_name=…, ?id=VP-xxx) ---------- */
  var PREFILL = ['part_code', 'part_name', 'model', 'year', 'side', 'interest', 'segment', 'garage_id', 'qty'];
  $$('form[data-action]').forEach(function (form) {
    PREFILL.forEach(function (k) {
      var v = params.get(k), el = form.querySelector('[name="' + k + '"]');
      if (v && el && !el.closest('[data-item-row]')) el.value = v.slice(0, 200);
    });
  });
  var pid = params.get('id');
  var pf = $('form[data-prefill-part]');
  if (pid && pf && window.fetch) {
    fetch('assets/parts.json').then(function (r) { return r.json(); }).then(function (j) {
      var it = (j.items || []).filter(function (x) { return x.id === pid; })[0];
      if (!it) return;
      var set = function (n, v) { var el = pf.querySelector('[name="' + n + '"]'); if (el && v) el.value = v; };
      set('part_code', it.id + (it.part_no ? ' / ' + it.part_no : ''));
      set('part_name', it.name);
      if (it.models.length === 1) set('model', it.models[0]);
      if (it.side === 'ซ้าย' || it.side === 'ขวา') set('side', it.side);
      var box = $('#picked');
      if (box) { box.hidden = false; box.innerHTML = 'อะไหล่ที่เลือก: <b>' + esc(it.name) + '</b> · ราคาประมาณ ฿' + it.price.toLocaleString('th-TH') + ' <small>(ยืนยันราคาและสต็อกก่อนชำระ)</small>'; }
    }).catch(function () {});
  }

  /* ---------- ใบขอราคา (สำหรับฟลีต/อู่) ---------- */
  function basket() { return store.get('vp_quote', []) || []; }
  function renderBadge() {
    var b = $('#qbadge'); if (!b) return;
    var n = basket().length; b.hidden = n === 0;
    var c = $('[data-count]', b); if (c) c.textContent = n;
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-quote-add]'); if (!b) return;
    var q = basket(), id = b.getAttribute('data-id');
    if (!q.some(function (x) { return x.id === id; })) q.push({ id: id, name: b.getAttribute('data-name'), model: b.getAttribute('data-model') || '' });
    store.set('vp_quote', q); renderBadge();
    b.textContent = '✓ อยู่ในใบขอราคา';
  });
  renderBadge();

  var tpl = $('#item-row-tpl'), items = $('#items');
  function addRow(v) {
    if (!tpl || !items) return;
    var node = tpl.content.firstElementChild.cloneNode(true);
    if (v) {
      $('[name=part_name]', node).value = v.name || '';
      $('[name=part_code]', node).value = v.id || '';
      if (v.model) $('[name=model]', node).value = v.model;
    }
    items.appendChild(node);
  }
  if (tpl && items) {
    var q = basket();
    if (q.length) q.forEach(addRow); else addRow();
    var add = $('[data-add-item]'); if (add) add.addEventListener('click', function () { addRow(); });
    items.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm]'); if (!rm) return;
      var row = rm.closest('[data-item-row]');
      var code = $('[name=part_code]', row).value;
      row.remove(); if (!$$('[data-item-row]', items).length) addRow();
      store.set('vp_quote', basket().filter(function (x) { return x.id !== code; })); renderBadge();
    });
  }

  /* ---------- Academy: ปุ่มคอร์ส → เลือกคอร์สในฟอร์ม ---------- */
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-course]'); if (!b) return;
    var sel = $('#enroll select[name=interest]');
    if (sel) { sel.value = 'academy: ' + b.getAttribute('data-course'); }
  });

  /* ---------- จองคิวซ่อม: วันที่ + รายชื่ออู่ ---------- */
  var dateEl = $('input[name=date]');
  if (dateEl) {
    var ymd = function (dt) { return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0"); };
    dateEl.min = ymd(new Date(Date.now() + 864e5));
    dateEl.max = ymd(new Date(Date.now() + 60 * 864e5));
  }
  // ค่าเริ่มต้นใน HTML = "ทีมหาอู่ใกล้คุณ" · มีอู่จริงจาก HUB เท่านั้นจึงแสดงให้เลือก
  var gSel = $('select[name=garage_id]'), gList = $('#garage-list');
  function renderGarages(list) {
    if (!list.length) return;
    if (gSel) {
      var fld = gSel.closest('label'); if (fld) fld.hidden = false;
      list.forEach(function (g) {
        var o = d.createElement('option'); o.value = g.id; o.textContent = g.name + (g.area ? ' — ' + g.area : ''); gSel.appendChild(o);
      });
      var pre = params.get('garage_id'); if (pre) gSel.value = pre;
    }
    if (gList) {
      gList.innerHTML = list.map(function (g) {
        return '<article class="garage"><h3>' + esc(g.name) + '</h3><p>' + esc(g.area) + '</p><p>' + esc(g.services) + '</p><p>เวลาทำการ: ' + esc(g.hours || '-') + '</p></article>';
      }).join('');
    }
  }
  if ((gSel || gList) && window.fetch && C.HUB_URL) {
    fetch(C.HUB_URL + (C.HUB_URL.indexOf('?') > -1 ? '&' : '?') + 'action=garages').then(function (r) { return r.json(); })
      .then(function (j) { renderGarages(window.VP.garagesFrom(j)); }).catch(function () { /* คงข้อความเริ่มต้น */ });
  }
})();
