/* Chata Zlatěnka – page behaviour: translations, nav, availability calendar, inquiry form, photo lightbox. */
(function () {
  'use strict';

  var html = document.documentElement;

  /* ---------- Translations (texts live in js/i18n.js) ---------- */
  var I = window.I18N || { languages: ['cs'], labels: { cs: 'CZ' }, locales: { cs: 'cs-CZ' }, TEXT: {}, UI: { cs: {} } };
  var lang = html.getAttribute('data-lang');
  if (I.languages.indexOf(lang) < 0) lang = 'cs';
  var refreshers = [];          // functions that redraw JS-generated text after a language change

  function ui(k) { var d = I.UI[lang] || {}; return d[k] != null ? d[k] : I.UI.cs[k]; }
  function tr(cs) {             // translate a Czech page text
    if (lang === 'cs') return cs;
    var d = I.TEXT[lang] || {};
    return d[cs] != null ? d[cs] : cs;
  }
  function locale() { return I.locales[lang] || 'cs-CZ'; }
  function translateKeepSpace(orig) {
    var t = orig.trim();
    if (!t) return orig;
    var out = tr(t);
    return out === t ? orig : orig.match(/^\s*/)[0] + out + orig.match(/\s*$/)[0];
  }

  // Remember the original Czech of every text node and translatable attribute.
  var DYNAMIC = { 'pick-msg': 1, 'cal-updated': 1, 'form-status': 1, 'lb-caption': 1, 'lb-count': 1, 'year': 1, 'calendar': 1 };
  var textNodes = [], attrNodes = [];
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: function (n) {
      for (var p = n.parentNode; p && p !== document.body; p = p.parentNode) {
        if (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || DYNAMIC[p.id]) return NodeFilter.FILTER_REJECT;
      }
      return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  for (var tn; (tn = walker.nextNode());) textNodes.push({ node: tn, orig: tn.nodeValue });
  ['alt', 'placeholder', 'aria-label', 'title'].forEach(function (attr) {
    Array.prototype.forEach.call(document.body.querySelectorAll('[' + attr + ']'), function (el) {
      if (el.id === 'burger') return;   // set by the menu code
      attrNodes.push({ el: el, attr: attr, orig: el.getAttribute(attr) });
    });
  });
  var origTitle = document.title;
  var metaDesc = document.querySelector('meta[name="description"]');
  var origDesc = metaDesc ? metaDesc.content : '';

  function applyLang() {
    html.lang = lang;
    html.setAttribute('data-lang', lang);
    textNodes.forEach(function (x) { x.node.nodeValue = translateKeepSpace(x.orig); });
    attrNodes.forEach(function (x) { x.el.setAttribute(x.attr, translateKeepSpace(x.orig)); });
    var dict = I.TEXT[lang] || {};
    document.title = lang === 'cs' ? origTitle : (dict._title || origTitle);
    if (metaDesc) metaDesc.content = lang === 'cs' ? origDesc : (dict._description || origDesc);
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang-current]'), function (el) { el.textContent = I.labels[lang]; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-set-lang]'), function (a) {
      if (a.getAttribute('data-set-lang') === lang) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    refreshers.forEach(function (fn) { fn(); });
    html.classList.remove('i18n-pending');
  }

  function setLang(l) {
    if (I.languages.indexOf(l) < 0) return;
    lang = l;
    try { localStorage.setItem('lang', l); } catch (e) { /* private mode */ }
    var url = new URL(window.location.href);
    url.searchParams.set('lang', l);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
    applyLang();
  }

  // Language menu (desktop) + language links (mobile panel)
  var langBtn = document.getElementById('lang-btn');
  var langMenu = document.getElementById('lang-menu');
  function setLangMenu(open) { langMenu.hidden = !open; langBtn.setAttribute('aria-expanded', String(open)); }
  langBtn.addEventListener('click', function () { setLangMenu(langMenu.hidden); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-set-lang]');
    if (a) { e.preventDefault(); setLang(a.getAttribute('data-set-lang')); setLangMenu(false); return; }
    if (!langMenu.hidden && !e.target.closest('#lang')) setLangMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !langMenu.hidden) { setLangMenu(false); langBtn.focus(); }
  });

  /* ---------- Nav: solid background on scroll, active section, mobile menu ---------- */
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');
  var panel = document.getElementById('nav-panel');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var sectionIds = ['o-chate', 'ubytovani', 'galerie', 'cenik', 'dostupnost', 'okoli', 'recenze', 'kontakt'];
  var MOBILE_NAV = 1180;   // keep in sync with the media query in style.css

  function setMenu(open) {
    panel.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', ui(open ? 'menuClose' : 'menuOpen'));
    updateNav();
  }
  refreshers.push(function () { burger.setAttribute('aria-label', ui(panel.hidden ? 'menuOpen' : 'menuClose')); });

  function updateNav() {
    var y = window.scrollY || document.documentElement.scrollTop || 0;
    nav.classList.toggle('is-solid', y > 40 || !panel.hidden);

    var active = '';
    sectionIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top < 160) active = id;
    });
    if (active === 'recenze') active = 'okoli';
    if (active === 'kontakt') active = '';
    navLinks.forEach(function (a) {
      if (a.getAttribute('href') === '#' + active) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  burger.addEventListener('click', function () { setMenu(panel.hidden); });
  // Close the mobile menu on any link click inside it, or on a click/tap outside the menu.
  document.addEventListener('click', function (e) {
    if (panel.hidden) return;
    var inMenu = panel.contains(e.target) || burger.contains(e.target);
    if (!inMenu || e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { setMenu(false); burger.focus(); }
  });
  window.addEventListener('scroll', updateNav, { passive: true });
  window.addEventListener('resize', function () { if (window.innerWidth > MOBILE_NAV && !panel.hidden) setMenu(false); });
  updateNav();

  /* ---------- Availability calendar ---------- */
  var calEl = document.getElementById('calendar');
  var prevBtn = document.getElementById('cal-prev');
  var nextBtn = document.getElementById('cal-next');
  var offset = 0;
  var unit = 'all';                                   // 'all' | 'A' | 'B'
  var maxOffset = Math.max(0, (window.OBSAZENOST_MESICU || 24) - 2);
  var segBtns = Array.prototype.slice.call(document.querySelectorAll('.seg__btn'));
  var legendHalf = document.getElementById('legend-half');

  function key(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }

  // nights.A / nights.B: set of booked nights per entrance (keyed by the evening the night starts).
  // A stay without "vchod" books the whole chalet.
  var nights = { A: {}, B: {} };
  (window.OBSAZENOST || []).forEach(function (stay) {
    var units = stay.vchod ? [stay.vchod] : ['A', 'B'];
    var end = parse(stay.do);
    for (var d = parse(stay.od); d < end; d.setDate(d.getDate() + 1)) {
      units.forEach(function (u) { if (nights[u]) nights[u][key(d)] = true; });
    }
  });

  // State of one entrance on a day: free | booked | arrival | departure
  function unitState(u, d) {
    var prev = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
    var tonight = !!nights[u][key(d)], lastNight = !!nights[u][key(prev)];
    if (tonight && lastNight) return 'booked';
    if (!tonight && !lastNight) return 'free';
    return tonight ? 'arrival' : 'departure';
  }

  // Returns [status for the colour, detail text for tooltip / screen readers].
  // Status: free | booked | arrival (a stay starts that afternoon) | departure (a stay ends that
  // morning) | half (whole chalet view: one half free, the other not).
  function dayStatus(d) {
    var ent = ui('entrance');
    if (unit !== 'all') {
      var s = unitState(unit, d);
      return [s, ent + ' ' + unit + ': ' + ui(s)];
    }
    var a = unitState('A', d), b = unitState('B', d);
    var morning = a === 'free' || a === 'arrival' || b === 'free' || b === 'arrival';      // some half free until the morning
    var evening = a === 'free' || a === 'departure' || b === 'free' || b === 'departure';  // some half free from the afternoon
    var st = !morning && !evening ? 'booked' : !evening ? 'arrival' : !morning ? 'departure'
      : a === 'free' && b === 'free' ? 'free' : 'half';
    var detail = st === 'free' ? ui('dayFree') : st === 'booked' ? ui('dayBooked') : ent + ' A: ' + ui(a) + ' · ' + ent + ' B: ' + ui(b);
    return [st, detail];
  }

  /* Date selection: click the check-in day, then the check-out day; the dates go into the inquiry form. */
  var selStart = null, selEnd = null, pickMsgKey = 'pickHint';
  var pickMsg = document.getElementById('pick-msg');
  var pickActions = document.getElementById('pick-actions');
  var MIN_NIGHTS = 2;   // per the price list: "víkend min. 2 noci"

  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function nightsBetween(a, b) { return Math.round((b - a) / 864e5); }
  function viewUnits() { return unit === 'all' ? ['A', 'B'] : [unit]; }
  function rangeFree(u, a, b) {
    for (var d = a; d < b; d = addDays(d, 1)) if (nights[u][key(d)]) return false;
    return true;
  }
  function freeUnits(a, b) { return viewUnits().filter(function (u) { return rangeFree(u, a, b); }); }
  function fmtLong(d) { return new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'numeric', year: 'numeric' }).format(d); }
  function nightsText(n) {
    var forms = ui('nightForms'), cat = new Intl.PluralRules(locale()).select(n);
    return n + ' ' + (forms[cat] || forms.other);
  }
  function sameDay(a, b) { return !!a && !!b && a.getTime() === b.getTime(); }

  function renderPick() {
    var msg, ok = false;
    if (pickMsgKey === 'summary' && selStart && selEnd) {
      var free = freeUnits(selStart, selEnd);
      if (free.length) {
        ok = true;
        var avail = unit !== 'all' ? ui('availUnit').replace('{u}', unit) : free.length === 2 ? ui('availBoth') : ui('avail' + free[0]);
        msg = fmtLong(selStart) + ' – ' + fmtLong(selEnd) + ' · ' + nightsText(nightsBetween(selStart, selEnd)) + ' · ' + avail;
      } else {
        msg = ui('errRange');
      }
    } else {
      msg = ui(pickMsgKey).replace('{from}', selStart ? fmtLong(selStart) : '');
    }
    pickMsg.textContent = msg;
    pickActions.hidden = !ok;
  }

  // Put the chosen dates into the e-chalupy form's "Požadovaný termín" field (always Czech: the owners
  // read it) and preselect the entrance shown in the calendar, or the only one that is free.
  function fillForm() {
    var free = freeUnits(selStart, selEnd);
    var u = unit !== 'all' ? unit : free.length === 1 ? free[0] : '';
    var cs = new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'numeric', year: 'numeric' });
    echSet('termin', cs.format(selStart) + ' – ' + cs.format(selEnd));
    if (u) echSetUnit(u);
  }

  calEl.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-date]');
    if (!b || b.disabled) return;
    var d = parse(b.getAttribute('data-date'));
    if (!selStart || selEnd || d <= selStart) {
      // choose the check-in day
      if (viewUnits().some(function (u) { return !nights[u][key(d)]; })) { selStart = d; selEnd = null; pickMsgKey = 'pickDeparture'; }
      else pickMsgKey = 'errStart';
    } else {
      // choose the check-out day
      if (nightsBetween(selStart, d) < MIN_NIGHTS) pickMsgKey = 'errMin';
      else if (!freeUnits(selStart, d).length) pickMsgKey = 'errRange';
      else { selEnd = d; pickMsgKey = 'summary'; fillForm(); }
    }
    renderCalendar();
    var again = calEl.querySelector('button[data-date="' + key(d) + '"]');
    if (again) again.focus();
  });

  // Hover preview of the stay while choosing the check-out day
  calEl.addEventListener('mouseover', function (e) {
    if (!selStart || selEnd) return;
    var b = e.target.closest('button[data-date]');
    var end = b && !b.disabled ? parse(b.getAttribute('data-date')) : null;
    Array.prototype.forEach.call(calEl.querySelectorAll('button[data-date]'), function (c) {
      var d = parse(c.getAttribute('data-date'));
      c.classList.toggle('day--preview', !!end && d > selStart && d <= end);
    });
  });
  calEl.addEventListener('mouseleave', function () {
    Array.prototype.forEach.call(calEl.querySelectorAll('.day--preview'), function (c) { c.classList.remove('day--preview'); });
  });

  document.getElementById('pick-clear').addEventListener('click', function () {
    selStart = selEnd = null;
    pickMsgKey = 'pickHint';
    renderCalendar();
  });
  // Booking CTAs: scroll to the inquiry form. On narrow screens the form stacks under the
  // contact details, so scrolling to the section would stop above it; target the form then.
  // Positions come from offsetTop (layout), not getBoundingClientRect/scrollIntoView, because
  // the form's scroll-driven .reveal animation shifts it 48px down until it is in view.
  function pageTop(el) {
    var y = 0;
    for (; el; el = el.offsetParent) y += el.offsetTop;
    return y;
  }
  function goToInquiry(e) {
    e.preventDefault();
    var section = document.getElementById('kontakt');
    var form = document.getElementById('inquiry');
    var info = section.querySelector('.contact__info');
    var stacked = pageTop(form) >= pageTop(info) + info.offsetHeight - 1;
    var target = stacked ? form : section;
    var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    window.scrollTo({ top: pageTop(target) - margin, behavior: 'smooth' });
  }
  document.getElementById('pick-go').addEventListener('click', goToInquiry);
  Array.prototype.forEach.call(document.querySelectorAll('.btn[href="#kontakt"]'), function (a) {
    a.addEventListener('click', goToInquiry);
  });

  function renderCalendar() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var months = ui('months'), days = ui('days');
    var dayFmt = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'numeric' });
    var out = '';
    for (var i = 0; i < 2; i++) {
      var first = new Date(today.getFullYear(), today.getMonth() + offset + i, 1);
      var y = first.getFullYear(), m = first.getMonth();
      var lead = (first.getDay() + 6) % 7;
      var dim = new Date(y, m + 1, 0).getDate();
      out += '<div class="month"><h3>' + months[m] + ' ' + y + '</h3><div class="cal">';
      days.forEach(function (dn) { out += '<div class="cal__dn" aria-hidden="true">' + dn + '</div>'; });
      for (var b = 0; b < lead; b++) out += '<div></div>';
      for (var n = 1; n <= dim; n++) {
        var d = new Date(y, m, n);
        var res = dayStatus(d), st = res[0];
        var cls = 'day day--' + st;
        var isToday = d.getTime() === today.getTime();
        if (isToday && st !== 'booked') cls += ' day--today';
        if (d < today) cls += ' day--past';
        var sel = '';
        if (sameDay(d, selStart)) { cls += ' day--sel-start'; sel = ', ' + ui('srStart'); }
        else if (sameDay(d, selEnd)) { cls += ' day--sel-end'; sel = ', ' + ui('srEnd'); }
        else if (selStart && selEnd && d > selStart && d < selEnd) { cls += ' day--in-range'; sel = ', ' + ui('srIn'); }
        var disabled = d < today || st === 'booked';
        var detail = dayFmt.format(d) + ' – ' + res[1] + (isToday ? ' (' + ui('today') + ')' : '');
        out += '<button type="button" class="' + cls + '" data-date="' + key(d) + '" title="' + detail + '"' + (disabled ? ' disabled' : '') + '>' + n +
          '<span class="sr-only"> ' + months[m].toLowerCase() + ': ' + res[1] + (isToday ? ', ' + ui('today') : '') + sel + '</span></button>';
      }
      out += '</div></div>';
    }
    calEl.innerHTML = out;
    prevBtn.disabled = offset <= 0;
    nextBtn.disabled = offset >= maxOffset;
    legendHalf.hidden = unit !== 'all';
    renderPick();
  }

  prevBtn.addEventListener('click', function () { if (offset > 0) { offset--; renderCalendar(); } });
  nextBtn.addEventListener('click', function () { if (offset < maxOffset) { offset++; renderCalendar(); } });
  function setUnit(u) {
    unit = u;
    segBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-unit') === u)); });
    if (selStart && selEnd && freeUnits(selStart, selEnd).length) fillForm();
    renderCalendar();
  }
  segBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { setUnit(btn.getAttribute('data-unit')); });
  });
  // "Volné termíny" on the accommodation cards: show that entrance in the calendar (the link scrolls there).
  Array.prototype.forEach.call(document.querySelectorAll('[data-show-unit]'), function (a) {
    a.addEventListener('click', function () { setUnit(a.getAttribute('data-show-unit')); });
  });
  refreshers.push(renderCalendar);

  var updEl = document.getElementById('cal-updated');
  function renderUpdated() {
    if (!window.OBSAZENOST_AKTUALIZACE) return;
    var upd = new Date(window.OBSAZENOST_AKTUALIZACE);
    updEl.textContent = ui('updated')
      .replace('{date}', new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'numeric', year: 'numeric' }).format(upd))
      .replace('{time}', new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(upd));
    updEl.hidden = false;
  }
  refreshers.push(renderUpdated);

  /* ---------- Inquiry form (e-chalupy.cz) ---------- */
  // The form is e-chalupy's own, so inquiries arrive in the owners' e-chalupy account like the ones
  // from the listing. It is an iframe from www.e-chalupy.cz: our CSS can't reach inside it, its look
  // is set only by the options below (from the e-chalupy embed code). Instead of e-chalupy's loader
  // script (konfigurator/kontakt/js/kontakt.js) we build the same iframe here, so it can follow the
  // page language and only accepts messages from e-chalupy.
  var ECH_ORIGIN = 'https://www.e-chalupy.cz';
  var ECH_OPTIONS = {
    id: '5878', klic: '5d272ca064B48C9', styl: '1',
    // Our look: css/ech-form.css, linked into the form by e-chalupy. Must be on the public site,
    // so on a local preview the form may show without it (e-chalupy's own grey look).
    css: new URL('css/ech-form.css?v=3', location.href).href,
    fontFamily: 'DM Sans', text: 'F1F5EE', barvaTlacitko: '1C3228', barvaFocus: 'E8C468', kulateRohy: '14px',
    antispam: 'ano', poslatKopii: 'ano',
    vyberJednotky: 'ano'       // "Ubytování" select: Celý objekt / Vchod A / Vchod B (label and button text: UI strings)
  };
  // e-chalupy unit ids for prednastavenaJednotka (the preselected accommodation)
  var ECH_UNITS = { A: '269', B: '270', all: '1' };
  var echBox = document.getElementById('ech-form');
  var echFrame = null, echReady = false, echFields = {}, echUnit = '0';

  function loadEchForm() {
    var q = [], opts = Object.assign({}, ECH_OPTIONS, {
      jazyk: lang, nadpisJednotky: ui('formUnit'), textTlacitko: ui('formSend'), prednastavenaJednotka: echUnit
    });
    for (var k in opts) q.push(k + '=' + encodeURIComponent(opts[k]));
    var src = ECH_ORIGIN + '/api/kontakt2.php?' + q.join('&');
    if (echFrame && echFrame.getAttribute('src') === src) return;
    echReady = false;
    echFrame = document.createElement('iframe');
    echFrame.src = src;
    echFrame.title = ui('formTitle');
    echFrame.loading = 'lazy';
    echFrame.addEventListener('load', function () {
      echReady = true;
      for (var f in echFields) echPost(f, echFields[f]);   // refill after a reload (language or accommodation change)
    });
    echBox.replaceChildren(echFrame);
  }
  // Preselect the accommodation (A / B / all). The form can only take it on load, so this reloads it.
  function echSetUnit(u) {
    if (!ECH_UNITS[u] || ECH_UNITS[u] === echUnit) return;
    echUnit = ECH_UNITS[u];
    loadEchForm();
  }
  function echPost(field, value) {
    echFrame.contentWindow.postMessage({ typ: 'nastav_pole', pole: field, hodnota: value }, ECH_ORIGIN);
  }
  // field: termin | dospelych | deti | jmeno | email | telefon | text
  function echSet(field, value) {
    echFields[field] = value;
    if (echReady) echPost(field, value);
  }
  // The form reports its height so the iframe never needs its own scrollbar.
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.origin !== ECH_ORIGIN || !echFrame || !d || d.msg !== 'echalupy-contact-height') return;
    if (d.href && d.href !== echFrame.getAttribute('src')) return;
    echFrame.style.height = (Math.ceil(d.height) + 8) + 'px';
  });
  refreshers.push(loadEchForm);

  /* ---------- Photo lightbox ---------- */
  // [file in images/foto, Czech caption, entrance A/B or '' for the outside and shared spaces]
  var ALL_PHOTOS = [
    ['chata-leto-hriste', 'Chata a zahrada v létě', ''], ['chata-leto-ohniste', 'Chata s ohništěm', ''],
    ['chata-leto-bazen', 'Chata se zahradou a bazénem', ''], ['hriste-1', 'Dětské hřiště', ''],
    ['hriste-2', 'Dětské hřiště a bazén', ''], ['ohniste', 'Ohniště s posezením', ''],
    ['potok', 'Potok u chaty', ''], ['prijezd', 'Příjezd k chatě', ''],
    ['chata-zima-1', 'Chata v zimě', ''], ['chata-zima-2', 'Chata v zasněžené krajině', ''],
    ['a-obyvak-1', 'Obývací pokoj se schodištěm', 'A'], ['a-obyvak-2', 'Obývací pokoj s jídelním stolem', 'A'],
    ['a-obyvak-3', 'Obývací pokoj se schodištěm', 'A'], ['a-obyvak-4', 'Obývací pokoj se schodištěm', 'A'],
    ['a-schodiste', 'Schodiště do patra', 'A'], ['a-kuchyne-1', 'Kuchyň', 'A'], ['a-kuchyne-2', 'Kuchyň', 'A'],
    ['a-loznice-1a', 'Ložnice 1', 'A'], ['a-loznice-1b', 'Ložnice 1', 'A'],
    ['a-loznice-2a', 'Ložnice 2', 'A'], ['a-loznice-2b', 'Ložnice 2', 'A'],
    ['a-koupelna-1', 'Koupelna', 'A'], ['a-koupelna-2', 'Koupelna', 'A'],
    ['b-obyvak', 'Obývací pokoj s jídelním stolem', 'B'], ['b-kuchyne-1', 'Kuchyň', 'B'], ['b-kuchyne-2', 'Kuchyň', 'B'],
    ['b-loznice-1a', 'Ložnice 1', 'B'], ['b-loznice-1b', 'Ložnice 1', 'B'], ['b-loznice-1c', 'Ložnice 1', 'B'],
    ['b-loznice-2a', 'Ložnice 2', 'B'], ['b-loznice-2b', 'Ložnice 2', 'B'], ['b-loznice-2c', 'Ložnice 2', 'B'],
    ['b-koupelna', 'Koupelna', 'B']
  ];   // captions are Czech; translations are in js/i18n.js
  var PHOTOS = ALL_PHOTOS;    // the set the lightbox is showing: all photos, or one entrance
  function caption(p) { return (p[2] ? tr('Vchod ' + p[2]) + ' · ' : '') + tr(p[1]); }
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-caption');
  var lbCount = document.getElementById('lb-count');
  var current = 0, opener = null;

  Array.prototype.forEach.call(document.querySelectorAll('[data-photo-count]'), function (el) { el.textContent = ALL_PHOTOS.length; });

  function show(i) {
    current = (i + PHOTOS.length) % PHOTOS.length;
    var p = PHOTOS[current];
    lbImg.src = 'images/foto/' + p[0] + '.jpg';
    lbImg.alt = caption(p);
    lbCap.textContent = caption(p);
    lbCount.textContent = (current + 1) + ' / ' + PHOTOS.length;
    // preload neighbour
    new Image().src = 'images/foto/' + PHOTOS[(current + 1) % PHOTOS.length][0] + '.jpg';
  }
  refreshers.push(function () { if (lb.open) show(current); });

  // set: 'A' / 'B' = only that entrance's photos, otherwise all photos
  function openLightbox(photoId, trigger, set) {
    PHOTOS = set ? ALL_PHOTOS.filter(function (p) { return p[2] === set; }) : ALL_PHOTOS;
    var idx = 0;
    PHOTOS.forEach(function (p, i) { if (p[0] === photoId) idx = i; });
    opener = trigger;
    show(idx);
    html.classList.add('lb-open');
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
  }

  function closeLightbox() {
    if (lb.close) lb.close(); else lb.removeAttribute('open');
  }

  lb.addEventListener('close', function () {
    html.classList.remove('lb-open');
    if (opener) opener.focus();
  });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open-photo], [data-open-set]');
    if (!t) return;
    var set = t.getAttribute('data-open-set');
    openLightbox(t.getAttribute('data-open-photo'), t, set);
  });
  document.getElementById('lb-close').addEventListener('click', closeLightbox);
  document.getElementById('lb-prev').addEventListener('click', function () { show(current - 1); });
  document.getElementById('lb-next').addEventListener('click', function () { show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'ArrowRight') show(current + 1);
  });

  // touch swipe
  var sx = null;
  lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    sx = null;
  });

  /* ---------- Footer year ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------- Start: translate the page and draw JS-generated parts ---------- */
  applyLang();
})();
