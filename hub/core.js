/* =====================================================================
   MIRAS Hub: core (window.MA)
   The team's workspace at /hub. No framework, no build step. Load order: core.js → store.js → modules/*.js → MA.boot().
   utils · events · storage · prefs · words (English, Arabic, Persian) · icons · permissions · pages + router · UI kit · keyboard · search · shell.
   The utils, UI kit, keyboard and search come from the admin's core.js (admin/ is behind its own password, so the Hub keeps its own copy).
   Everything the team shares (people, plan, comments, clients) is on the server: see store.js. This browser keeps only appearance settings.
   ===================================================================== */
(() => {
  'use strict';
  const MA = window.MA = {};
  let actN = 0; // order of undo toasts

  /* ================= utils ================= */
  const $ = MA.$ = (s, r = document) => r.querySelector(s);
  const $$ = MA.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = MA.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  MA.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  MA.uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  MA.clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  MA.eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  MA.debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  MA.slug = v => String(v || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  // an inert <template> never loads images or runs handlers, so visitor-supplied text can be stripped safely
  MA.strip = v => { const t = document.createElement('template'); t.innerHTML = String(v ?? ''); return t.content.textContent; };
  MA.isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  /** h('div.card#id', {onclick, style:'..', 'aria-label':..}, ...children) → Element. Children: Node | string (text) | array | null. */
  MA.h = (sel, attrs, ...kids) => {
    if (attrs instanceof Node || typeof attrs === 'string' || Array.isArray(attrs)) { kids.unshift(attrs); attrs = {}; }
    const m = sel.match(/^([a-z0-9-]+)?((?:[.#][\w-]+)*)$/i) || [];
    const el = document.createElement(m[1] || 'div');
    (m[2] || '').replace(/([.#])([\w-]+)/g, (_, t, v) => { t === '.' ? el.classList.add(v) : (el.id = v); });
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'class') el.className += ' ' + v;
      else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) p.startsWith('--') ? el.style.setProperty(p, x) : (el.style[p] = x);
      else if (k === 'dataset') for (const d in v) { if (v[d] != null) el.dataset[d] = v[d]; }
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = k => { if (k == null || k === false) return; if (Array.isArray(k)) return k.forEach(add); el.append(k instanceof Node ? k : document.createTextNode(String(k))); };
    kids.forEach(add);
    return el;
  };
  /** Parse an HTML string into a single element (or fragment if several). */
  MA.frag = html => { const t = document.createElement('template'); t.innerHTML = String(html).trim(); return t.content.childElementCount === 1 && t.content.childNodes.length === 1 ? t.content.firstElementChild : t.content; };
  /** Copy text to the clipboard. Resolves true only when the copy really happened; never claims success otherwise.
   *  msg: success toast text (default 'Copied'), or false for no toast. A failure always shows a toast. */
  MA.copy = async (text, msg) => {
    let ok = false;
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(String(text ?? '')); ok = true; } } catch (e) {}
    if (!ok) {
      const prev = document.activeElement, ta = MA.h('textarea', { readOnly: true, 'aria-hidden': 'true', style: 'position:fixed;top:0;inset-inline-start:-9999px;opacity:0' });
      ta.value = String(text ?? ''); document.body.append(ta); ta.select();
      try { ok = document.execCommand('copy') === true; } catch (e) { ok = false; }
      ta.remove(); prev?.focus?.({ preventScroll: true });
    }
    if (!ok) MA.toast(MA.t('copyFailed'), { tone: 'bad' });
    else if (msg !== false) MA.toast(msg || MA.t('copied'));
    return ok;
  };
  MA.download = (name, data, type = 'text/plain') => {
    const blob = data instanceof Blob ? data : new Blob([data], { type: type + ';charset=utf-8' });
    const a = MA.h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };
  MA.pickFile = ({ accept = '', multiple = false } = {}) => new Promise(res => {
    const inp = MA.h('input', { type: 'file', accept, multiple, style: 'display:none' });
    inp.addEventListener('change', () => { res([...inp.files]); inp.remove(); }); document.body.append(inp); inp.click();
  });
  MA.readText = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file); });
  MA.readDataURL = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  /** CSV helpers (RFC4180-ish). Cells that a spreadsheet would run as a formula (= + - @, tab, CR) get a leading ' unless they are a plain phone number. */
  const CSV_FORMULA = /^[=+\-@\t\r]/, CSV_PHONE = /^\+?[\d\s().-]+$/;
  MA.csv = {
    stringify(rows, cols) {
      const cell = v => {
        v = v == null ? '' : Array.isArray(v) ? v.join('; ') : String(v);
        if (CSV_FORMULA.test(v) && !CSV_PHONE.test(v)) v = "'" + v;
        return /[",\n\r;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
      };
      return '﻿' + [cols.map(c => cell(c.label || c.key)).join(','), ...rows.map(r => cols.map(c => cell(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(','))].join('\n');
    },
  };
  /* Search folding, so a Persian keyboard finds Arabic text and the other way round:
     case, compatibility forms, diacritics (tashkeel), tatweel, ZWNJ, ي/ى/ی, ك/ک, أ/إ/آ/ٱ→ا, ة→ه, ؤ→و, ئ→ی, Arabic-Indic and Persian digits → 0-9. */
  const FOLD = { 'ي': 'ی', 'ى': 'ی', 'ئ': 'ی', 'ك': 'ک', 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ة': 'ه', 'ۀ': 'ه', 'ؤ': 'و' };
  const foldChar = ch => {
    let out = '';
    for (const x of (FOLD[ch] || ch).normalize('NFKD').toLowerCase()) {
      const c = x.codePointAt(0);
      if ((c >= 0x300 && c <= 0x36F) || (c >= 0x64B && c <= 0x65F) || c === 0x670 || c === 0x640 || (c >= 0x200B && c <= 0x200F) || c === 0x61C) continue;
      if (c >= 0x660 && c <= 0x669) { out += c - 0x660; continue; }
      if (c >= 0x6F0 && c <= 0x6F9) { out += c - 0x6F0; continue; }
      out += FOLD[x] || x;
    }
    return out;
  };
  /** → { f: folded string, map: index in s for every UTF-16 unit of f (plus one past the end) } — used to highlight matches in the original text. */
  MA.foldMap = s => { s = String(s ?? ''); let f = '', i = 0; const map = []; for (const ch of s) { const o = foldChar(ch); for (let k = 0; k < o.length; k++) map.push(i); f += o; i += ch.length; } map.push(i); return { f, map }; };
  const foldMemo = new Map();
  /** Fold text for searching. Use it on both the query and the text: MA.fold(text).includes(MA.fold(q)). */
  MA.fold = s => { s = String(s ?? ''); let v = foldMemo.get(s); if (v === undefined) { v = MA.foldMap(s).f; if (foldMemo.size > 5000) foldMemo.clear(); foldMemo.set(s, v); } return v; };

  /* ================= events ================= */
  const bus = new Map();
  MA.on = (evt, fn) => { (bus.get(evt) || bus.set(evt, new Set()).get(evt)).add(fn); return () => bus.get(evt)?.delete(fn); };
  MA.emit = (evt, data) => { for (const fn of [...(bus.get(evt) || [])]) try { fn(data); } catch (e) { console.error(`[MA] ${evt} handler failed`, e); } };
  /** Subscribe for as long as the current view is mounted (auto-unsubscribed on route change). */
  MA.onView = (evt, fn) => { const off = MA.on(evt, fn); viewCleanups.push(off); return off; };
  const viewCleanups = [];
  /** Run fn when the current page goes away. Returns an unregister function (for things that clean up earlier). */
  MA.cleanup = fn => { viewCleanups.push(fn); return () => { const i = viewCleanups.indexOf(fn); if (i >= 0) viewCleanups.splice(i, 1); }; };

  /* ================= storage (this browser: appearance and small page settings only) ================= */
  const NS = 'miras.hub.';
  MA.db = {
    get(key, fallback) { try { const v = localStorage.getItem(NS + key); return v == null ? MA.clone(fallback) : JSON.parse(v); } catch (e) { return MA.clone(fallback); } },
    set(key, val) { try { localStorage.setItem(NS + key, JSON.stringify(val)); } catch (e) { return false; } MA.emit('db:' + key, val); return true; },
    del(key) { try { localStorage.removeItem(NS + key); } catch (e) {} MA.emit('db:' + key, undefined); },
  };

  /* ================= preferences ================= */
  const PREF_DEFAULTS = { theme: 'system', lang: 'en', sidebar: 'expanded', digits: 'auto', calendar: 'gregory', singleKeys: true };
  let prefs = Object.assign({}, PREF_DEFAULTS, MA.db.get('prefs', {}));
  const mqDark = matchMedia('(prefers-color-scheme: dark)');
  MA.prefs = {
    get: k => k ? prefs[k] : { ...prefs },
    set(k, v) { prefs[k] = v; MA.db.set('prefs', prefs); applyPrefs(); MA.emit('prefs', prefs); },
  };
  MA.isDark = () => prefs.theme === 'dark' || (prefs.theme === 'system' && mqDark.matches);
  function applyPrefs() {
    const d = document.documentElement;
    d.dataset.theme = MA.isDark() ? 'dark' : 'light'; d.dataset.sidebar = prefs.sidebar;
    d.lang = prefs.lang; d.dir = MA.isRTL() ? 'rtl' : 'ltr';
    $('meta[name=theme-color]')?.setAttribute('content', MA.isDark() ? '#1B1B1B' : '#F4F0E7');
    $$('[data-theme-btn]').forEach(nameTheme);
  }
  /** The light/dark button (top bar, sign-in page). Icon and name say what one press does. Until the first press the page follows the device. */
  const nameTheme = b => { const dark = MA.isDark(), name = MA.t(dark ? 'theme.toLight' : 'theme.toDark'); b.innerHTML = MA.icon(dark ? 'sun' : 'moon'); b.setAttribute('aria-label', name); b.dataset.tip = name; };
  MA.themeBtn = () => { const b = MA.h('button.icon-btn', { type: 'button', dataset: { themeBtn: '', tipPos: 'bottom' }, onclick: () => MA.prefs.set('theme', MA.isDark() ? 'light' : 'dark') }); nameTheme(b); return b; };
  mqDark.addEventListener?.('change', () => { if (prefs.theme === 'system') applyPrefs(); });

  /* ================= days (the studio's day is Qatar's) ================= */
  const qDayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Qatar', year: 'numeric', month: '2-digit', day: '2-digit' });
  /** Date → 'YYYY-MM-DD' in Qatar time. */
  MA.qDay = d => qDayFmt.format(new Date(d));
  /** 'YYYY-MM-DD' ± n days (calendar arithmetic, no time zone involved). */
  MA.addDays = (ds, n) => new Date(Date.parse(ds + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

  /* ================= words: English, Arabic and Persian ================= */
  MA.LANGS = [{ id: 'en', name: 'English', dir: 'ltr' }, { id: 'ar', name: 'العربية', dir: 'rtl' }, { id: 'fa', name: 'فارسی', dir: 'rtl' }];
  MA.isRTL = (l = prefs.lang) => (MA.LANGS.find(x => x.id === l)?.dir || 'ltr') === 'rtl';
  const DICT = { en: {}, ar: {}, fa: {} };
  /** Add UI strings: { en:{…}, ar:{…}, fa:{…} }. Missing Persian or Arabic falls back to English. */
  MA.i18n = { add(d) { for (const l of Object.keys(DICT)) Object.assign(DICT[l], d[l] || {}); }, has: (key, l = prefs.lang) => key in (DICT[l] || {}) };
  MA.lang = () => prefs.lang;
  const LI = () => ({ en: 0, ar: 1, fa: 2 })[prefs.lang] ?? 0;
  /* Plurals: a dictionary value may be an object of CLDR forms { zero, one, two, few, many, other } (Intl.PluralRules).
     Arabic needs all six ("تعديلان غير منشورين", "١٢ تعديلاً غير منشور"); Persian and English need one/other. `zero`, when given,
     wins for 0 in every language. The count is vars.count, or vars.n (a number, or a formatted string like '۱۲'). */
  const PR = {};
  const pluralCat = (n, l = prefs.lang) => (PR[l] ||= new Intl.PluralRules(l === 'ar' ? 'ar' : l === 'fa' ? 'fa' : 'en')).select(n);
  const countOf = vars => { if (!vars) return 0; if (typeof vars.count === 'number') return vars.count; if (typeof vars.n === 'number') return vars.n; const s = MA.fold(String(vars.n ?? '')).replace(/[^\d.-]/g, ''); return s ? +s : 0; };
  const pickForm = (forms, n, l) => { if (!forms || typeof forms !== 'object') return forms; return (n === 0 && forms.zero != null ? forms.zero : forms[pluralCat(n, l)]) ?? forms.other ?? Object.values(forms)[0] ?? ''; };
  const fill = (s, vars) => { if (!vars) return s; const v = typeof vars.n === 'number' ? { ...vars, n: MA.num(vars.n) } : vars; return String(s).replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m); };
  MA.t = (key, vars) => {
    let l = prefs.lang, s = DICT[l]?.[key]; if (s == null) { l = 'en'; s = DICT.en[key]; } if (s == null) return fill(key, vars);
    return fill(typeof s === 'object' ? pickForm(s, countOf(vars), l) : s, vars);
  };
  /** MA.plural(n, forms, vars?) → the right form for n with {n} filled in (digits follow the preference).
   *  forms: { one, other, … } or per language { en:{…}, ar:{…}, fa:{…} }. */
  MA.plural = (n, forms, vars = {}) => {
    let f = forms, l = prefs.lang;
    if (f && typeof f === 'object' && ('en' in f || 'ar' in f || 'fa' in f)) { if (f[l] == null) l = 'en'; f = f[l]; }
    return fill(pickForm(f, +n || 0, l), { ...vars, n: +n || 0 });
  };
  MA.pluralCat = pluralCat;
  /** Pick a value from {en, ar, fa}. The server keeps only en and ar: its known names have their Persian words under 'srv.', others show in English. */
  MA.L = o => o == null ? '' : typeof o === 'string' ? o : (o[prefs.lang] ?? DICT[prefs.lang]?.['srv.' + o.en] ?? o.en ?? o.ar ?? '');
  /** Site copy exists in English and Arabic only: show Arabic to an Arabic admin, English otherwise (ADMIN.md rule 3). */
  MA.siteLang = () => prefs.lang === 'ar' ? 'ar' : 'en';
  /** The language of a piece of visitor text: 'ar' or 'fa' for Arabic script (Persian letters → 'fa'), else 'en'. */
  MA.langOf = s => { s = String(s ?? ''); if (!/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/.test(s)) return 'en'; return /[پچژگ]/.test(s) || (/[کی]/.test(s) && !/[ةيك]/.test(s)) ? 'fa' : 'ar'; };
  /**
   * Site copy (or visitor text) shown inside the admin, tagged so screen readers switch voice: <span lang dir=auto>.
   * lang: 'en' | 'ar' | 'auto' (detect, for names and messages people typed). opts: { html: true (keeps <em>/<br>, sanitised), tag, cls }
   * For HTML strings use MA.siteText.attrs(lang) → ' lang="ar" dir="auto"'.
   */
  MA.siteText = (text, lang = MA.siteLang(), { html = false, tag = 'span', cls } = {}) => {
    const l = lang === 'auto' ? MA.langOf(MA.strip(text)) : lang;
    const el = MA.h(tag, { lang: l, dir: 'auto', class: cls || null });
    if (html) el.innerHTML = cleanHTML(String(text ?? '')); else el.textContent = String(text ?? '');
    return el;
  };
  MA.siteText.attrs = (lang = MA.siteLang(), text = '') => ` lang="${lang === 'auto' ? MA.langOf(text) : esc(lang)}" dir="auto"`;
  const nfmt = {};
  // digits: 'auto' = Persian digits for Persian, Western digits otherwise; 'native' = ١٢٣ / ۱۲۳; 'latn' = 123
  const locale = () => {
    const l = prefs.lang, native = prefs.digits === 'native' || (prefs.digits === 'auto' && l === 'fa');
    const nu = native ? (l === 'fa' ? 'arabext' : l === 'ar' ? 'arab' : 'latn') : 'latn';
    return `${l === 'fa' ? 'fa-IR' : l === 'ar' ? 'ar' : 'en-GB'}-u-nu-${nu}-ca-${prefs.calendar || 'gregory'}`;
  };
  MA.locale = locale;
  MA.num = (n, opts = {}) => { const k = locale() + JSON.stringify(opts); return (nfmt[k] ||= new Intl.NumberFormat(locale(), opts)).format(n ?? 0); };
  MA.compact = n => MA.num(n, { notation: 'compact', maximumFractionDigits: 1 });
  MA.pct = (n, d = 0) => MA.num(n, { style: 'percent', maximumFractionDigits: d });
  MA.money = (n, cur = 'QAR') => MA.num(n, { style: 'currency', currency: cur, maximumFractionDigits: 0 });
  MA.date = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat(locale(), o).format(new Date(d));
  MA.time = d => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' }).format(new Date(d));
  MA.ago = d => {
    const s = (new Date(d) - Date.now()) / 1000, rtf = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto', style: 'short' });
    const a = Math.abs(s);
    if (a < 45) return MA.t('justNow');
    if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
    if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
    if (a < 86400 * 7) return rtf.format(Math.round(s / 86400), 'day');
    return MA.date(d, { day: 'numeric', month: 'short' });
  };
  MA.i18n.add({
    en: {
      copyFailed: "Couldn't copy. Select the text and copy it yourself.", copied: "Copied to clipboard.", justNow: "just now", close: "Close", confirm: "Confirm", cancel: "Cancel", save: "Save",
      undo: "Undo", 'k.toastUndo': "Undo the action in the last message", 'toast.undoHint': "Press {key} to undo.", 'pal.hint.nav': "navigate", 'pal.hint.open': "open", 'pal.hint.close': "close",
      'pal.empty': "Nothing matches \"{q}\".", 'a11y.skip': "Skip to content", 'grp.work': "Work", 'grp.clients': "Clients", 'grp.team': "Team", 'role.owner': "Owner", 'role.manager': "Manager",
      'role.member': "Team member", menu: "Menu", crumbs: "Where you are", collapse: "Show icons only", expand: "Show names", search: "Search", searchAll: "Search tasks, clients, people", notifications: "Notifications",
      markAllRead: "Mark all as read", noNotifications: "Nothing new.", unread: "Unread", account: "account menu", profile: "My details", password: "Change password", shortcuts: "Keyboard shortcuts",
      'theme.toLight': "Switch to light", 'theme.toDark': "Switch to dark", language: "Language", signOut: "Sign out", notFound: "This page does not exist",
      goHome: "Go to Home", noAccess: "You can’t open this page", noAccessText: "Ask an owner or a manager.", pageFailed: "This page could not open", retry: "Try again", edit: "Edit", delete: "Delete",
      today: "Today", yes: "Yes", no: "No", remove: "Remove", 'k.palette': "Search", 'k.new': "New item", 'pal.nav': "Go to", 'pal.actions': "Do", 'pal.results': "Results",
      offline: "The Hub can’t reach its server. What you see may be old. It tries again by itself.", notSaved: "Not saved.", 'err.offline': "Check your internet connection.",
      'err.server': "Something went wrong. Try again.", 'n.assigned': "{name} gave you “{title}”", 'n.comment': "{name} commented on “{title}”", 'n.done': "{name} finished “{title}”",
      'in.title': "Sign in", 'in.sub': "The team’s plan, tasks and clients.", 'in.ended': "You were signed out. Sign in again.",
      'in.notReady': "The Hub has no owner yet. Open the website admin, choose Team Hub, and make the owner’s link there.", 'in.email': "Username or email", 'in.password': "Password", 'in.go': "Sign in",
      'in.forgot': "Forgot your password? Ask an owner or a manager for a new link.", 'in.unreachable': "The Hub can’t open now", 'join.title': "Welcome, {name}",
      'join.again': "New password for {name}", 'join.sub': "Choose a username (or use your email) and a password. Only you know the password.", 'join.nameHint': "You sign in with this. Letters or numbers, no spaces.", 'join.go': "Open the Hub", 'join.dead': "This link does not work", 'pw.current': "Current password",
      'pw.new': "New password", 'pw.repeat': "The same password again", 'pw.hint': "At least 10 characters.", 'pw.differ': "The two passwords are not the same.",
      'pw.saved': "Password changed. Other devices are signed out.",
    },
    ar: {
      copyFailed: "تعذّر النسخ. حدّد النص وانسخه بنفسك.", copied: "نُسخ.", justNow: "الآن", close: "إغلاق", confirm: "تأكيد", cancel: "إلغاء", save: "حفظ", undo: "تراجع",
      'k.toastUndo': "التراجع عن الإجراء في آخر إشعار", 'toast.undoHint': "اضغط {key} للتراجع.", 'pal.hint.nav': "للتنقل", 'pal.hint.open': "للفتح", 'pal.hint.close': "للإغلاق",
      'pal.empty': "لا نتائج لـ «{q}».", 'a11y.skip': "تخطَّ إلى المحتوى", 'grp.work': "العمل", 'grp.clients': "العملاء", 'grp.team': "الفريق", 'role.owner': "مالك", 'role.manager': "مدير",
      'role.member': "عضو في الفريق", menu: "القائمة", crumbs: "مكانك الآن", collapse: "إظهار الأيقونات فقط", expand: "إظهار الأسماء", search: "بحث", searchAll: "ابحث في المهام والعملاء والفريق", notifications: "الإشعارات",
      markAllRead: "تعليم الكل كمقروء", noNotifications: "لا جديد.", unread: "غير مقروء", account: "قائمة الحساب", profile: "بياناتي", password: "تغيير كلمة المرور", shortcuts: "اختصارات لوحة المفاتيح",
      'theme.toLight': "التبديل إلى الفاتح", 'theme.toDark': "التبديل إلى الداكن", language: "اللغة", signOut: "تسجيل الخروج", notFound: "هذه الصفحة غير موجودة", goHome: "إلى الرئيسية",
      noAccess: "لا يمكنك فتح هذه الصفحة", noAccessText: "اسأل المالك أو أحد المديرين.", pageFailed: "تعذّر فتح هذه الصفحة", retry: "حاول مجدداً", edit: "تعديل", delete: "حذف", today: "اليوم",
      yes: "نعم", no: "لا", remove: "إزالة", 'k.palette': "بحث", 'k.new': "عنصر جديد", 'pal.nav': "انتقل إلى", 'pal.actions': "إجراءات", 'pal.results': "النتائج",
      offline: "لا يصل المركز إلى الخادم الآن. قد يكون ما تراه قديماً. سيحاول مجدداً تلقائياً.", notSaved: "لم يُحفظ.", 'err.offline': "تحقق من اتصالك بالإنترنت.", 'err.server': "حدث خطأ. حاول مجدداً.",
      'n.assigned': "كلّفك {name} بـ«{title}»", 'n.comment': "علّق {name} على «{title}»", 'n.done': "أنهى {name} «{title}»", 'in.title': "تسجيل الدخول", 'in.sub': "خطة الفريق ومهامه وعملاؤه.",
      'in.ended': "سُجّل خروجك. سجّل الدخول مجدداً.", 'in.notReady': "لا مالك للمركز بعد. افتح لوحة إدارة الموقع واختر «مركز الفريق» وأنشئ رابط المالك من هناك.", 'in.email': "اسم المستخدم أو البريد الإلكتروني",
      'in.password': "كلمة المرور", 'in.go': "دخول", 'in.forgot': "نسيت كلمة المرور؟ اطلب رابطاً جديداً من المالك أو أحد المديرين.", 'in.unreachable': "لا يمكن فتح المركز الآن",
      'join.title': "أهلاً {name}", 'join.again': "كلمة مرور جديدة لـ{name}", 'join.sub': "اختر اسم مستخدم (أو استخدم بريدك) وكلمة مرور لا يعرفها غيرك.", 'join.nameHint': "به تسجّل دخولك. أحرف إنجليزية أو أرقام دون مسافات.", 'join.go': "افتح المركز", 'join.dead': "هذا الرابط لا يعمل",
      'pw.current': "كلمة المرور الحالية", 'pw.new': "كلمة المرور الجديدة", 'pw.repeat': "كلمة المرور نفسها مرة أخرى", 'pw.hint': "عشرة أحرف على الأقل.", 'pw.differ': "كلمتا المرور غير متطابقتين.",
      'pw.saved': "تغيّرت كلمة المرور، وسُجّل الخروج من الأجهزة الأخرى.", 'srv.The username or password is wrong.': "اسم المستخدم أو كلمة المرور غير صحيحة.",
      'srv.Too many wrong tries. Try again in 15 minutes.': "محاولات خاطئة كثيرة. حاول بعد ١٥ دقيقة.", 'srv.Enter your username and password.': "أدخل اسم المستخدم وكلمة المرور.",
      'srv.Email is not valid.': "البريد الإلكتروني غير صحيح.", 'srv.Use at least 10 characters.': "استخدم عشرة أحرف على الأقل.",
      'srv.This password is too long. Use a shorter one.': "كلمة المرور طويلة جداً. اختر أقصر منها.",
      'srv.This password is too easy to guess. Choose another one.': "كلمة المرور سهلة التخمين. اختر غيرها.", 'srv.Your current password is wrong.': "كلمة المرور الحالية غير صحيحة.",
      'srv.This link has expired or was already used. Ask for a new one.': "انتهت صلاحية الرابط أو استُخدم من قبل. اطلب رابطاً جديداً.",
      'srv.This link was already used. Ask for a new one.': "استُخدم هذا الرابط من قبل. اطلب رابطاً جديداً.", 'srv.Someone in the team already uses this username or email.': "هذا الاسم أو البريد مستخدم في الفريق.",
      'srv.The Hub needs at least one owner.': "يحتاج المركز إلى مالك واحد على الأقل.", 'srv.Only an owner can do this.': "هذا للمالك فقط.", 'srv.Your role can’t do this.': "دورك لا يسمح بهذا.",
      'srv.This item was deleted.': "حُذف هذا العنصر.", 'srv.You can’t remove yourself.': "لا يمكنك إزالة نفسك.", 'srv.Name is required.': "الاسم مطلوب.",
      'srv.This category already exists.': "هذه الفئة موجودة.", 'srv.Choose a category you have access to.': "اختر فئة متاحة لك.", 'srv.Choose one of your clients.': "اختر عميلاً من عملائك.", 'srv.You don’t have access to this.': "هذا غير متاح لك.", 'srv.Up to 60 categories.': "الحد الأقصى ٦٠ فئة.",
      'srv.This booking can no longer be changed.': "لم يعد بالإمكان تغيير هذا الحجز.", 'srv.The last start must be after the first start.': "يجب أن يكون آخر وقت بدء بعد أول وقت بدء.", 'srv.That person is not in the team.': "هذا الشخص ليس في الفريق.",
      'srv.Write a username or an email.': "اكتب اسم مستخدم أو بريداً إلكترونياً.", 'srv.Use 3 to 40 English letters or numbers for a username, without spaces.': "اسم المستخدم من ٣ إلى ٤٠ حرفاً إنجليزياً أو رقماً، دون مسافات.",
    },
    fa: {
      copyFailed: "کپی نشد. متن را انتخاب کنید و خودتان کپی کنید.", copied: "کپی شد.", justNow: "همین الان", close: "بستن", confirm: "تأیید", cancel: "انصراف", save: "ذخیره", undo: "برگرداندن",
      'k.toastUndo': "برگرداندن کار آخرین پیام", 'toast.undoHint': "برای برگرداندن {key} را بزنید.", 'pal.hint.nav': "جابه‌جایی", 'pal.hint.open': "باز کردن", 'pal.hint.close': "بستن",
      'pal.empty': "چیزی برای «{q}» پیدا نشد.", 'a11y.skip': "رفتن به محتوا", 'grp.work': "کار", 'grp.clients': "مشتری‌ها", 'grp.team': "تیم", 'role.owner': "مالک", 'role.manager': "مدیر",
      'role.member': "عضو تیم", menu: "منو", crumbs: "جای شما", collapse: "فقط آیکون‌ها", expand: "نمایش نام‌ها", search: "جست‌وجو", searchAll: "جست‌وجوی کارها، مشتری‌ها و افراد", notifications: "اعلان‌ها",
      markAllRead: "همه خوانده شد", noNotifications: "خبر جدیدی نیست.", unread: "خوانده‌نشده", account: "منوی حساب", profile: "مشخصات من", password: "تغییر رمز عبور", shortcuts: "میان‌برهای صفحه‌کلید",
      'theme.toLight': "تغییر به حالت روشن", 'theme.toDark': "تغییر به حالت تیره", language: "زبان", signOut: "خروج از حساب", notFound: "این صفحه وجود ندارد", goHome: "رفتن به خانه",
      noAccess: "نمی‌توانید این صفحه را باز کنید", noAccessText: "از مالک یا یکی از مدیرها بپرسید.", pageFailed: "این صفحه باز نشد", retry: "دوباره تلاش کنید", edit: "ویرایش", delete: "حذف", today: "امروز",
      yes: "بله", no: "نه", remove: "حذف", 'k.palette': "جست‌وجو", 'k.new': "مورد جدید", 'pal.nav': "رفتن به", 'pal.actions': "کارها", 'pal.results': "نتیجه‌ها",
      offline: "هاب به سرور وصل نمی‌شود. شاید آنچه می‌بینید قدیمی باشد. خودش دوباره تلاش می‌کند.", notSaved: "ذخیره نشد.", 'err.offline': "اتصال اینترنت را بررسی کنید.", 'err.server': "مشکلی پیش آمد. دوباره تلاش کنید.",
      'n.assigned': "{name} «{title}» را به شما سپرد", 'n.comment': "{name} دربارهٔ «{title}» نظر داد", 'n.done': "{name} «{title}» را تمام کرد", 'in.title': "ورود", 'in.sub': "برنامه، کارها و مشتری‌های تیم.",
      'in.ended': "از حساب خارج شدید. دوباره وارد شوید.", 'in.notReady': "هاب هنوز مالک ندارد. پنل مدیریت سایت را باز کنید، «Team Hub» را بزنید و لینک مالک را آنجا بسازید.", 'in.email': "نام کاربری یا ایمیل",
      'in.password': "رمز عبور", 'in.go': "ورود", 'in.forgot': "رمز را فراموش کرده‌اید؟ از مالک یا یکی از مدیرها لینک جدید بخواهید.", 'in.unreachable': "هاب الان باز نمی‌شود",
      'join.title': "{name}، خوش آمدید", 'join.again': "رمز جدید برای {name}", 'join.sub': "یک نام کاربری (یا همان ایمیل) و یک رمز انتخاب کنید. رمز را فقط خودتان می‌دانید.", 'join.nameHint': "با این نام وارد می‌شوید. حروف انگلیسی یا عدد، بدون فاصله.", 'join.go': "باز کردن هاب", 'join.dead': "این لینک کار نمی‌کند",
      'pw.current': "رمز فعلی", 'pw.new': "رمز جدید", 'pw.repeat': "تکرار رمز جدید", 'pw.hint': "دست‌کم ۱۰ حرف.", 'pw.differ': "دو رمز یکی نیستند.",
      'pw.saved': "رمز عوض شد. دستگاه‌های دیگر از حساب خارج شدند.", 'srv.The username or password is wrong.': "نام کاربری یا رمز درست نیست.",
      'srv.Too many wrong tries. Try again in 15 minutes.': "چند بار اشتباه وارد شد. ۱۵ دقیقهٔ دیگر تلاش کنید.", 'srv.Enter your username and password.': "نام کاربری و رمز را وارد کنید.",
      'srv.Email is not valid.': "ایمیل درست نیست.", 'srv.Use at least 10 characters.': "دست‌کم ۱۰ حرف بنویسید.",
      'srv.This password is too long. Use a shorter one.': "این رمز خیلی بلند است. رمز کوتاه‌تری بنویسید.",
      'srv.This password is too easy to guess. Choose another one.': "حدس زدن این رمز آسان است. رمز دیگری انتخاب کنید.", 'srv.Your current password is wrong.': "رمز فعلی درست نیست.",
      'srv.This link has expired or was already used. Ask for a new one.': "این لینک منقضی شده یا قبلاً استفاده شده است. لینک جدید بخواهید.",
      'srv.This link was already used. Ask for a new one.': "این لینک قبلاً استفاده شده است. لینک جدید بخواهید.", 'srv.Someone in the team already uses this username or email.': "یکی از اعضای تیم این نام کاربری یا ایمیل را دارد.",
      'srv.The Hub needs at least one owner.': "هاب دست‌کم یک مالک لازم دارد.", 'srv.Only an owner can do this.': "این کار فقط برای مالک است.", 'srv.Your role can’t do this.': "نقش شما اجازهٔ این کار را ندارد.",
      'srv.This item was deleted.': "این مورد حذف شده است.", 'srv.You can’t remove yourself.': "نمی‌توانید خودتان را حذف کنید.", 'srv.Name is required.': "نام را بنویسید.",
      'srv.This category already exists.': "این دسته قبلاً ساخته شده است.", 'srv.Choose a category you have access to.': "دسته‌ای را انتخاب کنید که به آن دسترسی دارید.", 'srv.Choose one of your clients.': "یکی از مشتری‌های خودتان را انتخاب کنید.", 'srv.You don’t have access to this.': "به این بخش دسترسی ندارید.", 'srv.Up to 60 categories.': "حداکثر ۶۰ دسته.",
      'srv.This booking can no longer be changed.': "این رزرو دیگر قابل تغییر نیست.", 'srv.The last start must be after the first start.': "آخرین شروع باید بعد از اولین شروع باشد.", 'srv.That person is not in the team.': "این شخص در تیم نیست.",
      'srv.Write a username or an email.': "یک نام کاربری یا ایمیل بنویسید.", 'srv.Use 3 to 40 English letters or numbers for a username, without spaces.': "نام کاربری باید ۳ تا ۴۰ حرف انگلیسی یا عدد باشد، بدون فاصله.",
      // names the server keeps in English and Arabic only: client categories, departments
      'srv.Real estate': "املاک", 'srv.Restaurants': "رستوران‌ها", 'srv.Beauty': "زیبایی", 'srv.Health and fitness': "سلامت و تناسب اندام", 'srv.Car showrooms': "نمایشگاه‌های خودرو", 'srv.MIRAS Marketing': "بازاریابی میراس", 'srv.MIRAS Real Estate': "املاک میراس",
    },
  });

  /* ================= icons (24 grid, 1.7 stroke) ================= */
  const I = MA.icons = {
    tide: '<path d="M3 8c3-3 6 3 9 0s6-3 9 0"/><path d="M3 13c3-2.4 6 2.4 9 0s6-2.4 9 0"/><path d="M3 18c3-1.6 6 1.6 9 0s6-1.6 9 0"/>',
    inbox: '<path d="M3.5 13.5l2.6-7.3A2 2 0 0 1 8 5h8a2 2 0 0 1 1.9 1.2l2.6 7.3"/><path d="M3.5 13.5V17a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-3.5h-5a3.5 3.5 0 0 1-7 0z"/>',
    chart: '<path d="M4 19.5h16"/><rect x="5" y="11" width="3" height="5.5" rx="1"/><rect x="10.5" y="5.5" width="3" height="11" rx="1"/><rect x="16" y="8.5" width="3" height="8" rx="1"/>',
    pages: '<rect x="3.5" y="4" width="17" height="16" rx="2.5"/><path d="M3.5 9h17M9 9v11"/>',
    swell: '<path d="M2.5 17.5c3.5 0 4.5-9 10-9 3 0 4.4 2.6 3.2 4.4-1 1.4-3.2 1-3.2-.6"/><path d="M2.5 20.5h19"/>',
    process: '<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h3M14 12h3"/>',
    faq: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.7"/><path d="M12 16.8h.01"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l4.5-4.5 3.5 3.5 3-3 5 5"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.9 1.8-1.8 0-1.2-1-1.6-1-2.7 0-1 .8-1.7 1.8-1.7h2.2a3.7 3.7 0 0 0 3.7-3.7C20.5 6.6 16.7 3.5 12 3.5z"/><circle cx="7.8" cy="11" r="1"/><circle cx="10.5" cy="7.3" r="1"/><circle cx="15" cy="7.6" r="1"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.5 5.3 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.3-3.5-8.5s1.1-6 3.5-8.5z"/>',
    settings: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    team: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.5 14.3c1.7.6 2.8 2.2 3 4.7"/>',
    history: '<path d="M3.8 12a8.2 8.2 0 1 0 2.4-5.8"/><path d="M3.5 4.5v3.6h3.6"/><path d="M12 8v4.3l2.8 1.7"/>',
    publish: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>', chevUp: '<path d="M6 15l6-6 6 6"/>', chevRight: '<path d="M9 6l6 6-6 6"/>', chevLeft: '<path d="M15 6l-6 6 6 6"/>',
    arrowRight: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>', arrowLeft: '<path d="M19.5 12h-15M10.5 6l-6 6 6 6"/>',
    up: '<path d="M7 17L17 7M8 7h9v9"/>', down: '<path d="M7 7l10 10M17 8v9H8"/>',
    more: '<circle class="f" cx="5" cy="12" r="1.5"/><circle class="f" cx="12" cy="12" r="1.5"/><circle class="f" cx="19" cy="12" r="1.5"/>',
    moreV: '<circle class="f" cx="12" cy="5" r="1.5"/><circle class="f" cx="12" cy="12" r="1.5"/><circle class="f" cx="12" cy="19" r="1.5"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', sort: '<path d="M7 4v16M3.5 16.5L7 20l3.5-3.5M17 20V4M13.5 7.5L17 4l3.5 3.5"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    board: '<rect x="3.5" y="4" width="4.5" height="16" rx="1.5"/><rect x="9.75" y="4" width="4.5" height="10" rx="1.5"/><rect x="16" y="4" width="4.5" height="13" rx="1.5"/>',
    star: '<path d="M12 3.8l2.5 5.1 5.6.8-4 4 .9 5.6-5-2.6-5 2.6.9-5.6-4-4 5.6-.8z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    chat: '<path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.6z"/>',
    phone: '<path d="M6.6 3.5h2.6l1.4 4-2 1.3a10 10 0 0 0 6.6 6.6l1.3-2 4 1.4v2.6a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.6 5.5a2 2 0 0 1 2-2z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4 19.5h16"/>', upload: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5"/><path d="M4 19.5h16"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4l.9-12"/>',
    edit: '<path d="M14.5 5.5l4 4L8 20H4v-4z"/><path d="M12.5 7.5l4 4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M4 4l16 16"/><path d="M10.6 6.1A9 9 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-2.6 3.3M6.6 7.6C4 9.3 2.5 12 2.5 12S6 18 12 18a9.3 9.3 0 0 0 4.4-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    drag: '<circle class="f" cx="9" cy="6" r="1.4"/><circle class="f" cx="15" cy="6" r="1.4"/><circle class="f" cx="9" cy="12" r="1.4"/><circle class="f" cx="15" cy="12" r="1.4"/><circle class="f" cx="9" cy="18" r="1.4"/><circle class="f" cx="15" cy="18" r="1.4"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    monitor: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
    tablet: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M11 18h2"/>', mobile: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c.9-3.9 3.8-6 7.5-6s6.6 2.1 7.5 6"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    external: '<path d="M14 4.5h5.5V10M19.5 4.5L11 13"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16"/><path d="M20 20v-4h-4"/>',
    cursor: '<path d="M5 4l5.5 15 2.2-6.3L19 10.5z"/><path d="M13 13l5 5"/>',
    sidebar: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M9.5 4.5v15"/>',
    sliders: '<path d="M5 4v7M5 15v5M12 4v3M12 11v9M19 4v9M19 17v3"/><path d="M3 13h4M10 9h4M17 15h4"/>',
    sparkle: '<path d="M12 3.5c.7 4 2.5 5.8 6.5 6.5-4 .7-5.8 2.5-6.5 6.5-.7-4-2.5-5.8-6.5-6.5 4-.7 5.8-2.5 6.5-6.5z"/><path d="M19 3v4M17 5h4"/>',
    tag: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.1 6.1a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8" cy="8" r="1.3"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    pin: '<path d="M9 4h6l-1 5 3.5 3.5h-11L10 9z"/><path d="M12 12.5V20"/>',
    archive: '<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.2"/><path d="M5 9v9.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
    reply: '<path d="M9.5 6L4 11.5 9.5 17"/><path d="M4.5 11.5H14a6 6 0 0 1 6 6v1"/>',
    note: '<path d="M5 4.5h14v10l-5 5H5z"/><path d="M14 19.5v-5h5M8.5 9h7M8.5 12.5h4"/>',
    folder: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    file: '<path d="M6 3.5h8l4.5 4.5v12a.5.5 0 0 1-.5.5H6a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M13.5 3.5V8.5h5"/>',
    code: '<path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
    warn: '<path d="M12 4l9 15.5H3z"/><path d="M12 10v4.2M12 17h.01"/>',
    bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
    flag: '<path d="M5 21V4.5M5 5h11.5l-2 4 2 4H5"/>',
    users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.6 6.500-5.6s5.900 2 6.500 5.600M16 5.300a3.500 3.500 0 0 1 0 6.400M18.200 14.900c1.900.8 3 2.500 3.300 5.100"/>',
    logout: '<path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14"/><path d="M10 16l-4-4 4-4M6 12h9"/>',
    play: '<path d="M7 5v14l12-7z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    type: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', italic: '<path d="M14 5h-4M14 19h-4M14 5l-4 14"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle class="f" cx="12" cy="12" r="1.5"/>',
    funnel: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
    layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>',
    columns: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M12 4.5v15"/>',
    whatsapp: '<path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.6z"/><path d="M9 9.2c0 3 2.2 5.5 5.6 5.6l.9-1.3-1.7-.9-.8.6c-1-.4-1.9-1.3-2.3-2.3l.6-.8-.9-1.7-1.3.9z"/>',
    language: '<path d="M4 5h9M8.5 3v2M6 5c.6 3.4 3 6 6.5 7.5M11 5c-.8 3.6-3.3 6.7-7 8.5"/><path d="M12.5 21l4-9 4 9M14 17.8h5"/>',
    command: '<path d="M9 9V6.5A2.5 2.5 0 1 0 6.5 9zM9 9h6M15 9V6.5A2.5 2.5 0 1 1 17.5 9zM15 9v6M15 15h2.5a2.5 2.5 0 1 1-2.5 2.5zM15 15H9M9 15v2.5A2.5 2.5 0 1 1 6.5 15zM9 15V9"/>',
    mira: '<path d="M4 17.5c2-5 6.5-9 11-9 3.6 0 5.5 3 4 5.2-1.2 1.8-4 1.3-4-.6"/><circle class="f" cx="15.6" cy="10.6" r=".9"/><path d="M3 20.5h18"/>',
  };
  MA.icon = (name, cls = '') => `<svg class="i ${cls}${/^arrow/.test(name) ? ' i-dir' : ''}" viewBox="0 0 24 24" aria-hidden="true">${I[name] || I.sparkle}</svg>`;
  MA.iconEl = (name, cls) => MA.frag(MA.icon(name, cls));

  /* ================= permissions ================= */
  // owner: everything · manager: everything except owners and other managers · member: sees all, changes only their own tasks.
  // The server enforces the same rules (hub.php); this only decides what the page offers.
  // plan.edit: add, move and change any item · leads.view / leads.edit: see / change clients (names kept from the admin's Clients pages).
  MA.ROLES = { owner: ['*'], manager: ['plan.edit', 'leads.view', 'leads.edit', 'team.manage'], member: ['leads.view'] };
  MA.role = () => MA.team?.me?.()?.role || 'member';
  /** A section of the Hub (what this person may open; the server decides and sends the list), or an action such as 'plan.edit' (from the role). */
  MA.SECTIONS = ['schedule', 'tasks', 'clients', 'projects', 'approvals', 'messages', 'numbers', 'bookings', 'team'];
  const NEEDS = { 'plan.edit': ['schedule', 'tasks'], 'team.manage': ['team'], 'leads.edit': ['clients', 'projects', 'approvals', 'messages', 'numbers'] }; // an action also needs one of these sections
  MA.can = perm => { if (!perm) return true; if (Array.isArray(perm)) return perm.some(MA.can); if (NEEDS[perm] && !MA.can(NEEDS[perm])) return false; if (MA.SECTIONS.includes(perm)) return !!MA.hub?.me?.can?.includes(perm); const p = MA.ROLES[MA.role()] || []; return p.includes('*') || p.includes(perm); };

  /* ================= pages + router ================= */
  const MODS = [], KEYS = [];
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  /**
   * Register a page. def = { id, group: 'work'|'clients'|'team', order, title: {en, ar, fa}, icon, perm, shortcut: 'g x', badge(): {n, quiet, label}|null,
   *   render(view, ctx), update?(ctx) → true if handled in place, search?(q) → [{title, sub, icon, run}],
   *   navItems?() → [{key, title, icon, href, match(ctx) → bool, badge?()}] (one sidebar link per item instead of the page's own) }
   * ctx = { id, sub: string[], query: URLSearchParams, path: string }
   */
  MA.module = def => {
    MODS.push(def); MODS.sort((a, b) => (a.order ?? 50) - (b.order ?? 50));
    if (def.shortcut) KEYS.push({ combo: def.shortcut, fn: () => MA.go('#/' + def.id), desc: () => MA.L(def.title), global: false, core: true });
  };
  const lockedMod = m => !!(m.perm && !MA.can(m.perm)), orderedMods = () => MODS;
  MA.modules = () => MODS;
  MA.go = (hash, { replace = false } = {}) => { if (!hash.startsWith('#')) hash = '#/' + hash.replace(/^\/+/, ''); if (location.hash === hash) return route(); replace ? history.replaceState(null, '', hash) : (location.hash = hash); if (replace) route(); };
  /** Update the query of the current route without drawing the page again. */
  MA.setQuery = obj => { const cur = parseHash(); for (const [k, v] of Object.entries(obj)) (v == null || v === '') ? cur.query.delete(k) : cur.query.set(k, v); const q = cur.query.toString(); history.replaceState(null, '', '#/' + [cur.id, ...cur.sub].join('/') + (q ? '?' + q : '')); };
  const parseHash = () => {
    const raw = location.hash.replace(/^#\/?/, ''), [p, q = ''] = raw.split('?');
    const parts = p.split('/').filter(Boolean).map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    return { id: parts[0] || 'home', sub: parts.slice(1), query: new URLSearchParams(q), path: p };
  };
  MA.ctx = () => parseHash();
  let current = null, booted = false, routeKey = null, routeN = 0;
  function route() {
    if (!booted) return;
    const ctx = parseHash(), mod = MODS.find(m => m.id === ctx.id) || null, view = $('#view'), key = ctx.id + '/' + ctx.sub.join('/');
    if (current && mod && current.mod === mod && mod.update && mod.update(ctx) === true) { current.ctx = ctx; routeKey = key; renderCrumbs(ctx, mod); markNav(); return; }
    const moved = routeKey !== null && key !== routeKey; routeKey = key; // a real page change (not the first page, not a redraw)
    viewCleanups.splice(0).forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
    closeLayers();
    view.className = 'view view-enter'; view.innerHTML = ''; scrollTo(0, 0);
    current = { mod, ctx };
    renderCrumbs(ctx, mod); markNav();
    const say = title => { document.title = `${title} · MIRAS Hub`; if (moved) settleFocus(title); };
    if (!mod) { view.append(ui.empty({ title: MA.t('notFound'), icon: 'search', actions: [MA.h('a.btn.primary', { href: '#/home' }, MA.t('goHome'))] })); say(MA.t('notFound')); return; }
    if (lockedMod(mod)) { view.append(ui.empty({ title: MA.t('noAccess'), text: MA.t('noAccessText'), icon: 'lock' })); say(MA.t('noAccess')); return; }
    try { mod.render(view, ctx); }
    catch (e) { console.error(e); view.append(ui.empty({ title: MA.t('pageFailed'), text: esc(String(e.message || e)), icon: 'warn' })); }
    setTimeout(() => view.classList.remove('view-enter'), 400);
    say(MA.L(mod.title));
  }
  /** After a page change: say the page's name (polite live region) and move focus to its heading, unless focus already moved. */
  function settleFocus(title) {
    const token = ++routeN, from = document.activeElement;
    MA.announce(title);
    setTimeout(() => {
      if (token !== routeN) return;
      const view = $('#view'), a = document.activeElement;
      if (!view || layers.some(l => l.modal)) return;
      if (a && a !== document.body && a !== from && (view.contains(a) || !a.closest('.side, .top, .tabbar'))) return;
      const el = view.querySelector('h1') || view.querySelector('h2') || view;
      if (el !== view && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
    }, 60);
  }
  /** Read a short message to screen readers (polite; assertive for errors). */
  MA.announce = (msg, { assertive = false } = {}) => {
    const el = $(assertive ? '#a11y-alert' : '#a11y-live'); if (!el || !msg) return;
    el.textContent = ''; setTimeout(() => { el.textContent = MA.strip(msg); }, 30);
  };
  MA.rerender = () => { if (current) { current.mod = null; route(); } };
  addEventListener('hashchange', route);

  /* ================= UI kit ================= */
  const ui = MA.ui = {};
  /** Page header. title may contain <em>. actions: Node[] */
  /** main: the page's one big button, right next to the title. */
  ui.pageHead = ({ title, sub, eyebrow, main, actions = [] }) => MA.h('header.page-head',
    MA.h('div', eyebrow ? MA.h('p.label.eyebrow', eyebrow) : null, main ? MA.h('div.head-row', MA.h('h1.h1', { html: title }), main) : MA.h('h1.h1', { html: title }), sub ? MA.h('p.lead', { html: sub }) : null),
    actions.length ? MA.h('div.actions', actions) : null);
  /** Mira, the MIRAS character (decorative). pose: 'wave' or 'ride'; the dark theme swaps in the light version (hub.css). */
  MA.mira = (pose = 'wave') => MA.h('img.mira', { src: `/assets/mira/${pose}-blue.webp`, alt: '', width: pose === 'ride' ? 593 : 420, height: 560, decoding: 'async', dataset: { pose } });
  ui.empty = ({ title, text, icon, actions = [], compact = false }) => MA.h('div.empty', { style: compact ? 'padding:28px 16px' : '' },
    compact ? (icon ? MA.h('div', { html: MA.icon(icon, 'lg'), style: 'color:var(--ink3)' }) : null) : MA.mira(),
    MA.h('h2.h2', { html: title }), text ? MA.h('p', { html: text }) : null, actions.length ? MA.h('div.btn-row', actions) : null);
  ui.btn = (label, { icon, kind = '', size = '', onclick, href, title, disabled } = {}) => {
    const el = MA.h(href ? 'a' : 'button', { class: `btn ${kind} ${size}`.trim(), href, onclick, title, disabled, type: href ? null : 'button' });
    el.innerHTML = (icon ? MA.icon(icon) : '') + (label ? `<span>${esc(label)}</span>` : ''); return el;
  };
  /** Icon-only button. menu: true marks it as a menu trigger (aria-haspopup; ui.menu keeps aria-expanded in step). */
  ui.iconBtn = (icon, { tip, onclick, pressed, size = '', tipPos, menu = false } = {}) => MA.h('button', { type: 'button', class: `icon-btn ${size}`.trim(), 'aria-label': tip, 'data-tip': tip, 'data-tip-pos': tipPos, onclick, 'aria-pressed': pressed == null ? null : String(!!pressed), 'aria-haspopup': menu ? 'menu' : null, 'aria-expanded': menu ? 'false' : null, html: MA.icon(icon) });
  ui.badge = (text, tone = '') => MA.h('span', { class: 'badge ' + tone }, text);
  ui.avatar = (m, size = '') => {
    const name = (m && MA.team?.display?.(m)) || m?.name || '', el = MA.h('span', { class: 'avatar ' + size, title: name, style: `--av:${m?.color || 'var(--tide)'}` });
    if (m?.avatar) el.innerHTML = `<img src="${esc(m.avatar)}" alt="">`; else if (m?.unnamed && !m?.name) el.innerHTML = MA.icon('user', 'sm'); else el.textContent = MA.initials(name);
    return el;
  };
  MA.initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  /* ---- button groups: built once, then only their state changes, so keyboard focus never falls out ---- */
  /** Roving focus in a group: ←/→ (mirrored in RTL), ↑/↓, Home/End move focus; Enter/Space press. activate(b): tabs follow focus. */
  const roving = (el, sel, activate) => el.addEventListener('keydown', e => {
    const k = e.key; if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k) || e.altKey || e.metaKey || e.ctrlKey) return;
    const items = $$(sel, el).filter(b => !b.disabled && !b.hidden), i = items.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault();
    const fwd = k === 'ArrowDown' || ((k === 'ArrowRight') !== (getComputedStyle(el).direction === 'rtl'));
    const j = k === 'Home' ? 0 : k === 'End' ? items.length - 1 : k === 'ArrowUp' ? (i - 1 + items.length) % items.length : (i + (fwd ? 1 : -1) + items.length) % items.length;
    items.forEach(b => { b.tabIndex = b === items[j] ? 0 : -1; }); items[j].focus(); activate?.(items[j]);
  });
  /** If a page rebuilt the group while handling the change, keep focus on the same choice in the new group. */
  const keepFocus = (el, sig, v, sel) => {
    const go = () => { const a = document.activeElement; if (el.isConnected && el.contains(a)) return true; if (a && a !== document.body) return true; const twin = $$(`[data-group="${CSS.escape(sig)}"]`).find(g => g !== el); const b = twin && $$(sel, twin).find(x => x.dataset.value === String(v)); if (b) { b.focus({ preventScroll: true }); return true; } return false; };
    if (!go()) requestAnimationFrame(() => go() || setTimeout(go, 80));
  };
  /**
   * Segmented control (toggle buttons, aria-pressed). Tab lands on the chosen one; arrows move between them.
   * opts: { size:'sm', label | labelledby (name the group), disabled }. el.set(v) changes the choice in place; el.value reads it.
   */
  ui.seg = (options, value, onChange, { size = '', label, labelledby, disabled = false } = {}) => {
    const sig = 'seg:' + (label || '') + ':' + options.map(o => o.value).join('|');
    const el = MA.h('div', { class: ('seg ' + size).trim(), role: 'group', 'aria-label': labelledby ? null : label, 'aria-labelledby': labelledby || null, dataset: { group: sig } });
    let cur = value;
    const btns = options.map(o => MA.h('button', { type: 'button', disabled: disabled || o.disabled, title: o.title, 'aria-label': o.label == null || o.label === '' ? o.title : null, dataset: { value: String(o.value) },
      html: (o.icon ? MA.icon(o.icon, 'sm') : '') + (o.label != null ? `<span>${esc(o.label)}</span>` : ''),
      onclick: e => { const had = document.activeElement === e.currentTarget; set(o.value); onChange(o.value); if (had) keepFocus(el, sig, o.value, 'button'); } }));
    el.append(...btns);
    const set = v => { cur = v; let any = false; btns.forEach(b => { const on = b.dataset.value === String(v); any ||= on && !b.disabled; b.setAttribute('aria-pressed', String(on)); b.tabIndex = on ? 0 : -1; }); if (!any) { const f = btns.find(b => !b.disabled); if (f) f.tabIndex = 0; } };
    roving(el, 'button');
    set(value); el.set = set; Object.defineProperty(el, 'value', { get: () => cur });
    return el;
  };
  /** Switch (a checkbox with role=switch). label: visible text; or name it with opts.labelledby / opts.ariaLabel (for rows that show the label elsewhere). */
  ui.switch = (checked, onChange, label = '', { disabled, labelledby, describedby, ariaLabel } = {}) => {
    const inp = MA.h('input', { type: 'checkbox', checked: !!checked, disabled, role: 'switch', 'aria-labelledby': labelledby || null, 'aria-describedby': describedby || null, 'aria-label': ariaLabel || null, onchange: e => onChange(e.target.checked) });
    const sw = MA.h('label.switch', inp, MA.h('span.track'), label ? MA.h('span', { html: label }) : null); sw.input = inp; return sw;
  };
  ui.select = (options, value, onChange, { cls = '', label, labelledby, id } = {}) => {
    const s = MA.h('select', { class: 'select ' + cls, id: id || null, 'aria-label': labelledby ? null : label, 'aria-labelledby': labelledby || null, onchange: e => onChange(e.target.value) });
    options.forEach(o => { const opt = typeof o === 'object' ? o : { value: o, label: o }; s.append(MA.h('option', { value: opt.value, selected: String(opt.value) === String(value) }, opt.label)); });
    return s;
  };
  /**
   * Tabs (APG tabs pattern): one Tab stop, ←/→/Home/End move and select, aria-controls → the panel.
   * items: [{value, label, icon, count}]. opts: { label (names the tab list), panel: Element | id (gets role=tabpanel, labelled by the selected tab) }.
   * el.set(v) selects in place; el.setCount(value, count) updates a count.
   */
  let tabsN = 0;
  ui.tabs = (items, value, onChange, { label, panel } = {}) => {
    const uid = 'tabs' + (++tabsN), sig = 'tabs:' + (label || '') + ':' + items.map(t => t.value).join('|');
    const el = MA.h('div.tabs', { role: 'tablist', 'aria-label': label || null, dataset: { group: sig } });
    const pEl = () => typeof panel === 'string' ? document.getElementById(panel) : panel || null;
    const pid = panel ? (typeof panel === 'string' ? panel : (panel.id ||= uid + '-panel')) : null;
    const btns = items.map((t, i) => MA.h('button', { type: 'button', role: 'tab', id: `${uid}-${i}`, 'aria-controls': pid, dataset: { value: String(t.value) },
      html: (t.icon ? MA.icon(t.icon, 'sm') : '') + esc(t.label) + (t.count != null ? ` <span class="count">${esc(t.count)}</span>` : ''),
      onclick: e => { const had = document.activeElement === e.currentTarget; set(t.value); onChange(t.value); if (had) keepFocus(el, sig, t.value, '[role=tab]'); } }));
    el.append(...btns);
    const set = v => {
      let sel = null; btns.forEach(b => { const on = b.dataset.value === String(v); if (on) sel = b; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      if (!sel && btns[0]) btns[0].tabIndex = 0;
      const p = pEl(); if (p) { p.setAttribute('role', 'tabpanel'); if (sel) p.setAttribute('aria-labelledby', sel.id); if (!p.hasAttribute('tabindex')) p.tabIndex = 0; }
    };
    roving(el, '[role=tab]', b => { if (b.getAttribute('aria-selected') !== 'true') b.click(); });
    el.setCount = (v, count) => { const b = btns.find(x => x.dataset.value === String(v)); if (!b) return; let c = b.querySelector('.count'); if (count == null) { c?.remove(); return; } if (!c) { b.append(' '); c = MA.h('span.count'); b.append(c); } c.textContent = count; };
    set(value); el.set = set; if (panel && !pEl()) queueMicrotask(() => set(value)); // a panel id that isn't in the DOM yet
    return el;
  };
  /** Labelled form row: the label is tied to the control (for/id), hint and error are announced with it (aria-describedby). */
  ui.field = (label, control, { hint, err, id } = {}) => {
    const ctl = !control?.matches ? null : control.matches('input,select,textarea,[role=textbox]') ? control : control.querySelector('input:not([type=hidden]):not([type=color]),select,textarea,[role=textbox]') || control.querySelector('input');
    const cid = id || ctl?.id || MA.uid('fld'); if (ctl && !ctl.id) ctl.id = cid;
    const lab = MA.h('label', { for: cid, id: cid + '-l', html: label });
    const f = MA.h('div.field', lab, control), desc = [];
    if (hint) { f.append(MA.h('p.hint', { html: hint, id: cid + '-h' })); desc.push(cid + '-h'); }
    if (err) { f.append(MA.h('p.err', { id: cid + '-e' }, err)); desc.push(cid + '-e'); ctl?.setAttribute('aria-invalid', 'true'); }
    if (ctl) {
      if (desc.length) ctl.setAttribute('aria-describedby', [ctl.getAttribute('aria-describedby'), ...desc].filter(Boolean).join(' '));
      if (!/^(INPUT|SELECT|TEXTAREA)$/.test(ctl.tagName) && label) ctl.setAttribute('aria-labelledby', lab.id); // a rich editor can't use <label for>
    }
    return f;
  };
  /* ---- layers: popovers, menus, modals, drawers, the palette ----
     One stack. A modal layer (modal, modal drawer, palette) makes the app and every layer under it inert, takes focus
     (the first [autofocus] or field, else a button, else its close button, else itself), keeps Tab inside, and gives focus
     back to whatever opened it. A non-modal drawer (preview, inbox brief) takes focus to its heading but leaves the page usable.
     Popovers and menus close when Tab leaves them. Esc closes the top layer. */
  const layers = [];
  MA.layers = () => layers.slice();
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable=true]';
  const focusables = root => $$(FOCUSABLE, root).filter(x => !x.closest('[inert],[hidden]') && x.getClientRects().length > 0);
  function syncInert() {
    let top = -1; layers.forEach((l, i) => { if (l.modal) top = i; });
    const app = $('#app'); if (app) app.inert = top >= 0;
    layers.forEach((l, i) => { if (l.el) l.el.inert = i < top; });
  }
  const addLayer = L => { layers.push(L); syncInert(); return L; };
  const dropLayer = L => { const i = layers.indexOf(L); if (i >= 0) layers.splice(i, 1); if (L.el) L.el.inert = false; syncInert(); };
  function closeLayers() { while (layers.length) { const L = layers.at(-1); L.close(true); if (layers.at(-1) === L) layers.pop(); } syncInert(); }
  MA.closeLayers = closeLayers;
  /** Give focus to a layer once it is drawn, unless something inside it already has it. pick() → the element to focus. */
  const takeFocus = (L, pick) => setTimeout(() => { if (!L.el?.isConnected) return; const a = document.activeElement; if (a && a !== document.body && L.el.contains(a)) return; const t = pick(); if (t) { if (!t.matches(FOCUSABLE) && !t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } }, 30);
  addEventListener('keydown', e => { if (e.key === 'Escape' && layers.length) { e.preventDefault(); e.stopPropagation(); layers.at(-1).close(); } }, true);
  // Tab: wraps inside a modal layer; leaves (and closes) a popover or menu
  addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const L = layers.at(-1); if (!L?.el) return;
    const a = document.activeElement, f = focusables(L.el);
    // a menu closes on Tab; a popover when Tab leaves its first or last control. Focus goes back to the trigger first, so Tab then moves on from there.
    if (L.kind === 'pop') { if (L.menu || !f.length || !L.el.contains(a) || (e.shiftKey ? a === f[0] : a === f.at(-1))) L.close(); return; }
    if (!L.modal) return;
    if (!f.length) { e.preventDefault(); L.el.focus?.(); return; }
    if (!L.el.contains(a)) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); return; }
    if (e.shiftKey && a === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }, true);
  /** Popover anchored to an element. content: Node. opts: { align, width, onClose, label (names a non-menu popover) }. Returns { el, close }. */
  ui.pop = (anchor, content, { align = 'start', width, onClose, label, menu = false } = {}) => {
    const scrim = MA.h('div.scrim.clear'), pop = MA.h('div.pop', { role: menu ? null : 'dialog', 'aria-label': menu ? null : (label || anchor?.getAttribute?.('aria-label') || null) }, content);
    if (width) pop.style.width = width + 'px';
    document.body.append(scrim, pop);
    const r = anchor.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, rtl = document.dir === 'rtl';
    let x = (align === 'end') !== rtl ? r.right - pw : r.left; x = MA.clamp(x, 8, innerWidth - pw - 8);
    let y = r.bottom + 6; if (y + ph > innerHeight - 8) y = Math.max(8, r.top - ph - 6);
    Object.assign(pop.style, { left: x + 'px', top: y + 'px' });
    let closed = false;
    const L = { el: pop, kind: 'pop', menu, anchor, modal: false, close(silent) { if (closed) return; closed = true; dropLayer(L); scrim.remove(); pop.remove(); onClose?.(); if (!silent) anchor.focus?.({ preventScroll: true }); } };
    scrim.addEventListener('pointerdown', () => L.close());
    addLayer(L); $$(menu ? '[role^=menuitem]:not([disabled])' : FOCUSABLE, pop).find(x => !x.disabled)?.focus({ preventScroll: true });
    return L;
  };
  /** Menu: items = [{label, icon, run, danger, checked, meta, href, disabled} | '-' | {heading}]. ↑/↓/Home/End and type-ahead move; Tab or Esc closes. */
  ui.menu = (anchor, items, opts = {}) => {
    const box = MA.h('div', { role: 'menu', 'aria-label': opts.label || anchor?.getAttribute?.('aria-label') || null });
    let L;
    items.forEach(it => {
      if (!it) return;
      if (it === '-') return box.append(MA.h('div.menu-sep', { role: 'separator' }));
      if (it.heading) return box.append(MA.h('div', { class: 'menu-label label' + (it.plain ? ' plain' : ''), role: 'presentation' }, it.heading)); // plain: a value (an email), not a section name
      const b = MA.h(it.href ? 'a' : 'button', { class: 'menu-item' + (it.danger ? ' danger' : ''), href: it.href, target: it.target, role: it.checked != null ? 'menuitemradio' : 'menuitem', tabindex: '-1', 'aria-checked': it.checked == null ? null : String(!!it.checked), disabled: it.disabled, 'aria-disabled': it.disabled ? 'true' : null, type: it.href ? null : 'button',
        html: (it.icon ? MA.icon(it.icon, 'sm') : '') + `<span>${esc(it.label)}</span>` + (it.meta ? `<span class="meta">${it.meta}</span>` : ''),
        onclick: e => { if (it.disabled) return; L.close(); it.run?.(e); } });
      box.append(b);
    });
    box.addEventListener('keydown', e => {
      const its = $$('.menu-item:not([disabled])', box), i = its.indexOf(document.activeElement); if (!its.length) return;
      const go = j => { e.preventDefault(); its[(j + its.length) % its.length]?.focus(); };
      if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1); else if (e.key === 'Home') go(0); else if (e.key === 'End') go(its.length - 1);
      else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && /\S/.test(e.key)) { // type-ahead: the next item starting with that letter
        const k = MA.fold(e.key), order = [...its.slice(i + 1), ...its.slice(0, i + 1)], hit = order.find(x => MA.fold(x.textContent.trim()).startsWith(k));
        if (hit) { e.preventDefault(); hit.focus(); }
      }
    });
    if (anchor?.setAttribute) { anchor.setAttribute('aria-haspopup', 'menu'); anchor.setAttribute('aria-expanded', 'true'); }
    L = ui.pop(anchor, box, { ...opts, menu: true, onClose: () => { anchor?.setAttribute?.('aria-expanded', 'false'); opts.onClose?.(); } }); return L;
  };
  /** Modal. body: Node | (el, close) => void. actions: [{label, kind, run(close) → false to keep open}]. opts.initial: () => element to focus first. */
  ui.modal = ({ title, body, actions, size = '', onClose, dismissable = true, initial }) => {
    const hid = MA.uid('mh'), scrim = MA.h('div.scrim'), wrap = MA.h('div.modal-wrap'), box = MA.h('div', { class: 'modal ' + size, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': hid, tabindex: '-1' });
    let closed = false;
    const close = (silent) => { if (closed) return; closed = true; dropLayer(L); scrim.remove(); wrap.remove(); onClose?.(); if (!silent && prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true }); };
    const prevFocus = document.activeElement;
    const closeBtn = ui.iconBtn('close', { tip: MA.t('close'), onclick: () => close() });
    const head = MA.h('div.modal-head', MA.h('h2.h2', { id: hid, html: title }), closeBtn);
    const bodyEl = MA.h('div.modal-body');
    const L = { el: box, body: bodyEl, close, kind: 'modal', modal: true }; addLayer(L);
    if (typeof body === 'function') body(bodyEl, close); else if (body) bodyEl.append(body);
    box.append(head, bodyEl);
    if (actions?.length) box.append(MA.h('div.modal-foot', actions.map(a => MA.h('button', { type: 'button', class: 'btn ' + (a.kind || ''), disabled: a.disabled, onclick: async () => { if ((await a.run?.(close, bodyEl)) !== false) close(); }, html: (a.icon ? MA.icon(a.icon) : '') + `<span>${esc(a.label)}</span>` }))));
    wrap.append(box); document.body.append(scrim, wrap);
    wrap.addEventListener('pointerdown', e => { if (e.target === wrap && dismissable) close(); });
    syncInert();
    takeFocus(L, () => initial?.() || bodyEl.querySelector('[autofocus],input:not([type=hidden]),textarea,select,[contenteditable=true]') || box.querySelector('.modal-foot .btn.primary,.modal-foot .btn') || focusables(bodyEl)[0] || closeBtn || box);
    return L;
  };
  ui.confirm = (title, text = '', { ok = MA.t('confirm'), danger = false, cancel = MA.t('cancel') } = {}) => new Promise(res => {
    let answered = false;
    ui.modal({ title, body: text ? MA.h('p.muted', { html: text }) : null, onClose: () => answered || res(false),
      actions: [{ label: cancel, kind: 'ghost', run: () => { answered = true; res(false); } }, { label: ok, kind: danger ? 'danger solid' : 'primary', run: () => { answered = true; res(true); } }] });
  });
  ui.prompt = (title, { value = '', label = '', placeholder = '', ok = MA.t('save'), multiline = false, hint } = {}) => new Promise(res => {
    let answered = false;
    const inp = MA.h(multiline ? 'textarea' : 'input', { class: multiline ? 'textarea' : 'input', value, placeholder, autofocus: true, 'aria-label': label ? null : MA.strip(title) });
    if (multiline) inp.value = value;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !multiline) { e.preventDefault(); answered = true; L.close(); res(inp.value); } });
    const L = ui.modal({ title, body: ui.field(label, inp, { hint }), onClose: () => answered || res(null),
      actions: [{ label: MA.t('cancel'), kind: 'ghost', run: () => { answered = true; res(null); } }, { label: ok, kind: 'primary', run: () => { answered = true; res(inp.value); } }] });
  });
  /** Side drawer. render(bodyEl, L). modal (default true): the page behind is inert. Returns { el, body, foot, close }. */
  ui.drawer = ({ title, render, width = 520, foot, onClose, modal = true, initial }) => {
    const hid = MA.uid('dh'), scrim = modal ? MA.h('div.scrim') : null, el = MA.h('aside.drawer', { role: 'dialog', 'aria-modal': modal ? 'true' : null, 'aria-labelledby': hid, tabindex: '-1', style: `--dw:${width}px` });
    const prevFocus = document.activeElement;
    let closed = false;
    const close = (silent) => { if (closed) return; closed = true; dropLayer(L); scrim?.remove(); el.remove(); onClose?.(); if (!silent && prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true }); };
    const body = MA.h('div.drawer-body'), footEl = MA.h('div.drawer-foot');
    const heading = MA.h('h2.h3', { id: hid, html: title, tabindex: '-1' }), closeBtn = ui.iconBtn('close', { tip: MA.t('close'), onclick: () => close() });
    el.append(MA.h('div.drawer-head', heading, closeBtn), body);
    const L = { el, body, foot: footEl, close, kind: 'drawer', modal };
    if (foot) { foot(footEl, L); el.append(footEl); }
    document.body.append(...[scrim, el].filter(Boolean));
    scrim?.addEventListener('pointerdown', () => close());
    addLayer(L); render?.(body, L);
    takeFocus(L, () => initial?.() || (modal ? body.querySelector('[autofocus]') || focusables(body)[0] || closeBtn : heading));
    return L;
  };
  /* ---- toasts: one polite live region from boot; errors are alerts. Hover or focus holds a toast, and so does a hidden tab.
     Toasts with an action stay at least 10 s. The newest undo is also on ⌥Z (Alt+Z), and on ⌘Z when nothing was edited since. */
  let toastUndo = null;
  const TOASTS = new Set();
  const toastRegion = () => { let box = $('.toasts'); if (!box) { box = MA.h('div.toasts', { role: 'status', 'aria-live': 'polite', 'aria-relevant': 'additions' }); document.body.append(box); } return box; };
  MA.toast = (msg, opts = {}) => {
    const box = toastRegion();
    const act = opts.undo ? { label: MA.t('undo'), run: opts.undo, undo: true } : opts.action;
    const t = MA.h('div', { class: 'toast ' + (opts.tone || ''), role: opts.tone === 'bad' ? 'alert' : null }, MA.frag(MA.icon(opts.tone === 'bad' ? 'warn' : opts.icon || 'check')), MA.h('span', { html: msg }));
    let done = false, timer = 0, left = opts.ms || (act ? 10000 : 4000), started = 0;
    const st = { hover: false, focus: false };
    const kill = () => { if (done) return; done = true; clearTimeout(timer); TOASTS.delete(api); if (toastUndo?.t === t) toastUndo = null; t.classList.add('out'); setTimeout(() => t.remove(), 260); };
    const sync = () => { if (done) return; const hold = st.hover || st.focus || document.hidden; if (hold && timer) { clearTimeout(timer); timer = 0; left = Math.max(2000, left - (Date.now() - started)); } else if (!hold && !timer) { started = Date.now(); timer = setTimeout(kill, left); } };
    const api = { t, sync, kill };
    if (act) {
      const b = MA.h('button', { type: 'button', onclick: () => { act.run(); kill(); } }, act.label);
      t.append(b);
      if (act.undo) { const k = MA.keys.effective('alt+z'); b.setAttribute('aria-keyshortcuts', MA.keys.aria(k)); t.append(MA.h('kbd.tk', { 'aria-hidden': 'true', title: MA.t('k.toastUndo') }, MA.keys.label(k))); }
      if (act.undo) t.append(MA.h('span.sr-only', MA.t('toast.undoHint', { key: MA.keys.label(MA.keys.effective('alt+z')) })));
    }
    box.append(t);
    while (box.children.length > 3) { const old = box.firstElementChild; [...TOASTS].find(x => x.t === old)?.kill(); old.remove(); }
    t.addEventListener('pointerenter', () => { st.hover = true; sync(); }); t.addEventListener('pointerleave', () => { st.hover = false; sync(); });
    t.addEventListener('focusin', () => { st.focus = true; sync(); }); t.addEventListener('focusout', e => { if (!t.contains(e.relatedTarget)) { st.focus = false; sync(); } });
    TOASTS.add(api); sync();
    if (act?.undo) toastUndo = { t, at: ++actN, run: () => { act.run(); kill(); } };
    return kill;
  };
  document.addEventListener('visibilitychange', () => { for (const x of TOASTS) x.sync(); });
  /** Run the newest toast's Undo while it is on screen. → true if something was undone */
  MA.toast.undo = () => { const u = toastUndo; if (!u || !u.t.isConnected) return false; u.run(); return true; };
  /** Order number of the newest undo toast on screen (0 = none): ⌘Z uses it if no content edit came after it. */
  MA.toast.undoAt = () => toastUndo?.t.isConnected ? toastUndo.at : 0;
  /** Make children of `list` draggable to reorder. itemSel: selector for items; handleSel optional; onEnd(newOrderOfDatasetIds) */
  ui.sortable = (list, { item = '[data-id]', handle, onEnd, axis = 'y' } = {}) => {
    let drag = null;
    const down = e => {
      const it = e.target.closest(item); if (!it || !list.contains(it)) return;
      if (handle && !e.target.closest(handle)) return;
      if (e.target.closest('input,textarea,select,[contenteditable=true]') ) return;
      if (e.button !== 0) return;
      drag = { it, x: e.clientX, y: e.clientY, started: false, id: e.pointerId };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    };
    list.addEventListener('pointerdown', down);
    const move = e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.started) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; drag.started = true; drag.it.classList.add('dragging'); document.body.style.userSelect = 'none'; }
      const sibs = $$(item, list).filter(x => x !== drag.it && x.parentElement === drag.it.parentElement);
      for (const s of sibs) {
        const r = s.getBoundingClientRect(), mid = axis === 'x' ? r.left + r.width / 2 : r.top + r.height / 2, p = axis === 'x' ? e.clientX : e.clientY;
        const inside = axis === 'x' ? (e.clientY > r.top && e.clientY < r.bottom && e.clientX > r.left && e.clientX < r.right) : (e.clientY > r.top && e.clientY < r.bottom);
        if (inside) { const before = (p < mid) !== (axis === 'x' && document.dir === 'rtl'); s.parentElement.insertBefore(drag.it, before ? s : s.nextSibling); break; }
      }
    };
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return;
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      const d = drag; drag = null; document.body.style.userSelect = '';
      if (!d.started) return; d.it.classList.remove('dragging');
      if (e.type === 'pointercancel') return;
      const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener('click', swallow, { capture: true, once: true }); setTimeout(() => removeEventListener('click', swallow, { capture: true }), 50);
      onEnd?.($$(item, list).map(x => x.dataset.id));
    };
    return { destroy() { list.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); } };
  };

  /* ================= keyboard ================= */
  /* Shortcuts can be remapped (prefs.keymap: { 'default combo': 'your combo' }) and bare-key ones turned off
     (prefs.singleKeys = false: only combos with ⌘/Ctrl or Alt, plus Esc, still work — WCAG 2.1.4). */
  const effective = combo => prefs.keymap?.[combo] || combo;
  // read the physical key (event.code) so shortcuts survive an Arabic or Persian keyboard layout
  const CODE = { Slash: '/', BracketLeft: '[', BracketRight: ']', Comma: ',', Period: '.', Backslash: '\\', Minus: '-', Equal: '=', Semicolon: ';', Quote: "'", Backquote: '`' };
  const comboOf = e => {
    let key = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : /^Digit\d$/.test(e.code) ? e.code.slice(5) : CODE[e.code] || String(e.key || '').toLowerCase();
    if (e.shiftKey && key === '/') key = '?';
    const mods = (e.metaKey || e.ctrlKey ? 'mod+' : '') + (e.altKey ? 'alt+' : '');
    return (e.shiftKey && key !== '?' ? 'shift+' : '') + mods + key;
  };
  MA.keys = {
    isMac,
    /** combo: 'mod+k', 'shift+mod+z', '?', 'g o' (sequence). desc: string | () => string. Returns off().
     *  A later binding for the same combo shadows the earlier one until it is removed. */
    bind(combo, fn, desc, { global = false, core = false } = {}) { const k = { combo, fn, desc, global, core }; KEYS.push(k); return () => { const i = KEYS.indexOf(k); if (i >= 0) KEYS.splice(i, 1); }; },
    /** Bind only while the current page is mounted (removed automatically on route change). */
    bindView(combo, fn, desc, opts) { const off = MA.keys.bind(combo, fn, desc, opts); MA.cleanup(off); return off; },
    unbind(combo) { for (let i = KEYS.length - 1; i >= 0; i--) if (KEYS[i].combo === combo) { KEYS.splice(i, 1); return; } },
    /** Bindings with a description, newest per combo. Each has .combo (as bound) and .key (what to press, after remapping). */
    list: () => { const seen = new Set(); return KEYS.slice().reverse().filter(k => k.desc && !seen.has(k.combo) && seen.add(k.combo)).reverse().map(k => Object.assign(Object.create(k), { key: effective(k.combo) })); },
    /** What to press for a bound combo (after the person's remapping). Use it when you show a shortcut: MA.keys.label(MA.keys.effective('e')). */
    effective,
    /** The combo a keydown event stands for ('shift+mod+z', 'g', '?'), read from the physical key. */
    comboOf,
    /** Bare-key shortcuts on? Pages with their own key handlers should check this. */
    singleOn: () => prefs.singleKeys !== false,
    /** Remap a combo (null = back to the default). → true, or false when another shortcut already uses it. */
    remap(def, combo) {
      const map = { ...(prefs.keymap || {}) };
      if (!combo || combo === def) delete map[def];
      else { if (KEYS.some(k => k.desc && k.combo !== def && effective(k.combo) === combo)) return false; map[def] = combo; }
      MA.prefs.set('keymap', map); return true;
    },
    label: combo => combo.split(' ').map(part => part.split('+').map(x => ({ mod: isMac ? '⌘' : 'Ctrl', shift: '⇧', alt: isMac ? '⌥' : 'Alt', enter: '↵', escape: 'Esc', arrowleft: '←', arrowright: '→', arrowup: '↑', arrowdown: '↓', backspace: '⌫' })[x] || x.toUpperCase()).join(isMac ? '' : '+')).join(' '),
    /** aria-keyshortcuts value: 'alt+z' → 'Alt+Z', 'mod+k' → 'Meta+K' / 'Control+K'. */
    aria: combo => combo.split(' ').map(part => part.split('+').map(x => ({ mod: isMac ? 'Meta' : 'Control', shift: 'Shift', alt: 'Alt', enter: 'Enter', escape: 'Escape', backspace: 'Backspace', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', arrowup: 'ArrowUp', arrowdown: 'ArrowDown' })[x] || x.toUpperCase()).join('+')).join(' '),
  };
  let seq = '', seqT;
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing) return;
    const typing = e.target.closest?.('input,textarea,select,[contenteditable=true]');
    const combo = comboOf(e), hasMod = e.metaKey || e.ctrlKey || e.altKey;
    if (!hasMod && prefs.singleKeys === false && combo !== 'escape') { seq = ''; return; } // bare keys are off
    const find = c => { for (let i = KEYS.length - 1; i >= 0; i--) if (effective(KEYS[i].combo) === c) return KEYS[i]; return null; };
    let k = seq ? null : find(combo); // a pending sequence ("g …") takes priority over single keys
    if (!k && !hasMod && !typing && !layers.length) {
      const s = seq ? seq + ' ' + combo : combo, hit = find(s);
      if (hit && s.includes(' ')) { k = hit; seq = ''; }
      else if (KEYS.some(x => effective(x.combo).startsWith(s + ' '))) { seq = s; clearTimeout(seqT); seqT = setTimeout(() => seq = '', 1000); e.preventDefault(); return; }
      else { seq = ''; k = find(combo); }
    }
    if (!k) return;
    const eff = effective(k.combo);
    if (layers.length && !/(mod|alt)\+/.test(eff)) return; // bare keys don't fire under a dialog or menu
    if (typing && !k.global && !(e.metaKey || e.ctrlKey)) return;
    if (typing && ['mod+z', 'shift+mod+z', 'mod+y'].includes(eff)) return; // native undo while typing
    e.preventDefault(); k.fn(e);
  });

  /* ================= command palette ================= */
  const COMMANDS = [], SEARCHERS = [];
  /** A command is offered when its when() allows it, the role has its perm, and the page it belongs to ('inbox.new', 'media-upload') can be opened. */
  const cmdOk = c => { if (c.when && !c.when()) return false; if (c.perm && !MA.can(c.perm)) return false;
    const m = MODS.find(x => x.id === String(c.id).split(/[.-]/)[0]); return !(m && m.perm && !MA.can(m.perm)); };
  MA.commands = { add(c) { const i = COMMANDS.findIndex(x => x.id === c.id); i >= 0 ? COMMANDS.splice(i, 1, c) : COMMANDS.push(c); }, list: () => COMMANDS };
  /** fn(q) → [{title, sub, icon, run, group, score?}] (sync) */
  MA.search = { add: fn => SEARCHERS.push(fn) };
  /**
   * How well text s matches query q, on folded text (Arabic/Persian letter variants, digits and case don't matter):
   * exact 1000 · starts with 800 · a word starts with 600 · contains 400 (earlier is better) · letters in order ≤ 150 (only with fuzzy).
   */
  const score = (q, s, { fuzzy = true } = {}) => {
    const fq = MA.fold(q).trim(); if (!fq) return 1;
    const fs = MA.fold(s).trim(); if (!fs) return 0;
    if (fs === fq) return 1000;
    if (fs.startsWith(fq)) return 800 - Math.min(100, fs.length * .2);
    const i = fs.indexOf(fq);
    if (i >= 0) return (/[\s\-–·:/(«"'،.]/.test(fs[i - 1]) ? 600 : 400) - Math.min(150, i) - Math.min(50, fs.length * .05);
    if (!fuzzy || fq.length < 2) return 0;
    let j = 0, sc = 0, run = 0;
    for (const c of fs) { if (c === fq[j]) { j++; run++; sc += 2 + run; } else run = 0; if (j === fq.length) return Math.max(0, Math.min(150, sc * 3) - fs.length * .1); }
    return 0;
  };
  MA.score = score;
  /** Highlight the first folded match of q in s (escaped HTML). */
  const hl = (s, q) => {
    s = String(s ?? ''); const fq = MA.fold(q).trim(); if (!fq) return esc(s);
    const { f, map } = MA.foldMap(s), i = f.indexOf(fq); if (i < 0) return esc(s);
    const a = map[i], b = map[i + fq.length] ?? s.length;
    return esc(s.slice(0, a)) + '<mark>' + esc(s.slice(a, b)) + '</mark>' + esc(s.slice(b));
  };
  const GROUP_RANK = { nav: 3, cmd: 2, found: 1 };
  /** One ranked list for a query: exact and prefix matches beat loose ones, whatever kind they are; duplicates go. */
  function paletteResults(q) {
    const navs = MODS.filter(m => !lockedMod(m)).map(m => ({ kind: 'nav', title: MA.L(m.title), sub: MA.t('grp.' + m.group), icon: m.icon, meta: m.shortcut ? MA.keys.label(MA.keys.effective(m.shortcut)) : '', run: () => MA.go('#/' + m.id), group: MA.t('pal.nav'),
      s: Math.max(score(q, MA.L(m.title)), score(q, m.keywords || '', { fuzzy: false }) * .6) }));
    const cmds = COMMANDS.filter(cmdOk).map(c => ({ kind: 'cmd', title: MA.L(c.title), sub: MA.L(c.sub || ''), icon: c.icon || 'bolt', meta: c.shortcut ? MA.keys.label(MA.keys.effective(c.shortcut)) : '', run: c.run, group: MA.t('pal.actions'),
      s: Math.max(score(q, MA.L(c.title)), score(q, c.keywords || '', { fuzzy: false }) * .6) }));
    const found = [];
    if (MA.fold(q).trim().length > 1) {
      // a module's own search already decided its rows match (e.g. by email); never rank them out completely
      const rate = r => r.score ?? Math.max(score(q, r.title), score(q, r.sub || '', { fuzzy: false }) * .5, 300);
      for (const fn of SEARCHERS) try { found.push(...(fn(q) || []).map(r => ({ ...r, kind: 'found', group: r.group || MA.t('pal.results'), s: rate(r) }))); } catch (e) { console.error(e); }
      for (const m of MODS) try { if (m.search && !lockedMod(m)) found.push(...(m.search(q) || []).map(r => ({ ...r, kind: 'found', group: r.group || MA.L(m.title), s: rate(r) }))); } catch (e) { console.error(e); }
    }
    let all = [...navs, ...cmds, ...found].filter(x => x.s > 0);
    if (all.some(x => x.s >= 300)) all = all.filter(x => x.s >= 160); // loose letter matches are noise once real matches exist
    all.sort((a, b) => b.s - a.s || GROUP_RANK[b.kind] - GROUP_RANK[a.kind] || String(a.title).length - String(b.title).length);
    const seen = new Set();
    return all.filter(x => { const k = x.kind === 'found' ? 'f|' + (x.key || MA.fold(MA.strip(x.title)).trim()) : x.kind + '|' + x.title; if (seen.has(k)) return false; seen.add(k); if (x.kind === 'found' && x.key) seen.add('f|' + MA.fold(MA.strip(x.title)).trim()); return true; }).slice(0, 24);
  }
  /** ⌘K palette: a combobox (the input) over a listbox of options; ↑/↓ move the active option (aria-activedescendant), Enter runs it.
   *  Focus goes back to where it was when the palette closes, unless the command took you to another page. */
  MA.palette = {
    results: paletteResults,
    open(initial = '') {
      if ($('.palette-wrap')) return;
      const lid = MA.uid('pl'), prevFocus = document.activeElement;
      const input = MA.h('input', { placeholder: MA.t('search'), value: initial, 'aria-label': MA.t('search'), autocomplete: 'off', spellcheck: false,
        role: 'combobox', 'aria-expanded': 'true', 'aria-controls': lid, 'aria-autocomplete': 'list', 'aria-haspopup': 'listbox' });
      const list = MA.h('div.palette-list', { role: 'listbox', id: lid, 'aria-label': MA.t('pal.results') });
      const box = MA.h('div.palette', { role: 'dialog', 'aria-modal': 'true', 'aria-label': MA.t('search') },
        MA.h('div.palette-input', MA.frag(MA.icon('search')), input, MA.h('kbd', 'Esc')), list,
        MA.h('div.palette-foot', { 'aria-hidden': 'true', html: `<span><kbd>↑</kbd><kbd>↓</kbd> ${MA.t('pal.hint.nav')}</span><span><kbd>↵</kbd> ${MA.t('pal.hint.open')}</span><span><kbd>Esc</kbd> ${MA.t('pal.hint.close')}</span>` }));
      const scrim = MA.h('div.scrim'), wrap = MA.h('div.palette-wrap', box);
      let items = [], active = 0, closed = false;
      const close = silent => { if (closed) return; closed = true; dropLayer(L); scrim.remove(); wrap.remove(); if (!silent && prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true }); };
      const L = { el: box, close, kind: 'palette', modal: true }; addLayer(L);
      const run = it => {
        const at = location.hash; close(true); it.run();
        // a command that stayed on this page (theme, customize…) gives focus back; a new page focuses its own heading
        setTimeout(() => { if (location.hash === at && (!document.activeElement || document.activeElement === document.body) && prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true }); }, 120);
      };
      const row = (it, q, withGroup) => { const idx = items.push(it) - 1, sub = withGroup && it.group && it.sub !== it.group ? [it.group, it.sub].filter(Boolean).join(' · ') : it.sub || '';
        return MA.h('div', { role: 'option', id: `${lid}-${idx}`, class: 'palette-item', 'aria-selected': 'false', dataset: { i: idx }, onclick: () => run(it), onpointermove: () => { if (active !== idx) { active = idx; mark(); } },
          html: `${MA.icon(it.icon || 'arrowRight')}<span>${hl(it.title, q)}</span><span class="sub">${esc(sub)}</span>${it.meta ? `<span class="meta"><kbd>${esc(it.meta)}</kbd></span>` : ''}` }); };
      const group = (label, rowsEls) => { const gid = MA.uid('pg'); return MA.h('div', { role: 'group', 'aria-labelledby': gid }, MA.h('div.palette-group.label', { id: gid, role: 'presentation' }, label), rowsEls); };
      const keyLabel = c => c ? MA.keys.label(MA.keys.effective(c)) : '';
      const draw = () => {
        const q = input.value.trim();
        items = []; list.innerHTML = '';
        if (q) {
          const res = paletteResults(q);
          if (res.length) list.append(group(MA.t('pal.results'), res.map(it => row(it, q, true))));
        } else {
          const navs = orderedMods().filter(m => !lockedMod(m)).slice(0, 13).map(m => ({ title: MA.L(m.title), sub: MA.t('grp.' + m.group), icon: m.icon, meta: keyLabel(m.shortcut), run: () => MA.go('#/' + m.id) }));
          const cmds = COMMANDS.filter(cmdOk).slice(0, 8).map(c => ({ title: MA.L(c.title), sub: MA.L(c.sub || ''), icon: c.icon || 'bolt', meta: keyLabel(c.shortcut), run: c.run }));
          for (const [g, arr] of [[MA.t('pal.nav'), navs], [MA.t('pal.actions'), cmds]]) if (arr.length) list.append(group(g, arr.map(it => row(it, '', false))));
        }
        if (!items.length) list.append(MA.h('div.empty', { style: 'padding:36px', role: 'presentation' }, MA.h('p', { role: 'status' }, MA.t('pal.empty', { q }))));
        active = 0; mark();
      };
      const mark = () => {
        $$('.palette-item', list).forEach(b => { const on = +b.dataset.i === active; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); if (on) b.scrollIntoView({ block: 'nearest' }); });
        if (items.length) input.setAttribute('aria-activedescendant', `${lid}-${active}`); else input.removeAttribute('aria-activedescendant');
      };
      input.addEventListener('input', draw);
      input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); mark(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); mark(); }
        else if (e.key === 'Home' && e.ctrlKey) { e.preventDefault(); active = 0; mark(); }
        else if (e.key === 'End' && e.ctrlKey) { e.preventDefault(); active = Math.max(0, items.length - 1); mark(); }
        else if (e.key === 'Enter') { e.preventDefault(); items[active] && run(items[active]); }
      });
      scrim.addEventListener('pointerdown', () => close()); wrap.addEventListener('pointerdown', e => { if (e.target === wrap) close(); });
      document.body.append(scrim, wrap); syncInert(); draw(); input.focus(); input.select();
      return L;
    },
  };

  /* ================= shell: sidebar (desktop), tab bar (phone), top bar ================= */
  /** The sidebar's links. A page is one link; a page with navItems() gives one link per item. */
  function navEntries() {
    return MODS.filter(m => !lockedMod(m)).flatMap(m => typeof m.navItems === 'function'
      ? m.navItems().map(it => ({ ...it, key: m.id + '/' + it.key, icon: it.icon || m.icon, group: m.group }))
      : [{ key: m.id, title: m.title, icon: m.icon, href: '#/' + m.id, match: ctx => ctx.id === m.id, badge: () => m.badge?.(), group: m.group }]);
  }
  const badgeNum = n => typeof n === 'number' && n > 99 ? MA.num(99) + '+' : MA.num(n);
  function paintBadge(a, e) {
    let b = null; try { b = e.badge?.() || null; } catch (err) { console.error(err); }
    a.setAttribute('aria-label', MA.L(e.title) + (b ? ', ' + (b.label || b.n) : ''));
    b ? a.dataset.badge = '1' : delete a.dataset.badge;
    const html = b ? `<span class="count${b.quiet ? ' quiet' : ''}" aria-hidden="true">${esc(badgeNum(b.n))}</span>` : '', tail = a.querySelector('.tail');
    if (tail.innerHTML !== html) tail.innerHTML = html;
  }
  let navNow = [], navSig = '';
  function renderNav() {
    const nav = $('#nav'); if (!nav) return;
    navNow = navEntries();
    const sig = prefs.lang + '|' + navNow.map(e => e.key).join(',');
    if (sig !== navSig || !nav.childElementCount) {
      navSig = sig; nav.innerHTML = '';
      for (const g of ['work', 'clients', 'team']) {
        const es = navNow.filter(e => e.group === g); if (!es.length) continue;
        const gid = 'navg-' + g;
        nav.append(MA.h('div.nav-group', { role: 'group', 'aria-labelledby': gid, dataset: { group: g } }, MA.h('div.label', { id: gid }, MA.t('grp.' + g)),
          es.map(e => MA.h('a.nav-item', { href: e.href, dataset: { id: e.key }, 'data-tip-pos': 'end', html: `${MA.icon(e.icon)}<span class="name">${esc(MA.L(e.title))}</span><span class="tail"></span>` }))));
      }
      const bar = $('#tabbar'); bar.innerHTML = '';
      MODS.filter(m => !lockedMod(m)).forEach(m => bar.append(MA.h('a', { href: '#/' + m.id, dataset: { id: m.id }, html: `<span class="tb-i">${MA.icon(m.icon)}<span class="tail"></span></span><span>${esc(MA.L(m.short || m.title))}</span>` })));
    }
    for (const a of $$('.nav-item', nav)) { const e = navNow.find(x => x.key === a.dataset.id); paintBadge(a, e); prefs.sidebar === 'collapsed' ? a.setAttribute('title', MA.L(e.title)) : a.removeAttribute('title'); }
    for (const a of $$('#tabbar a')) paintBadge(a, MODS.find(m => m.id === a.dataset.id));
    paintStrip(); markNav();
  }
  MA.renderNav = renderNav;
  const matches = (e, ctx) => { try { return !!e.match?.(ctx); } catch (err) { return false; } };
  function markNav() {
    const ctx = current?.ctx || parseHash(), mark = (a, on) => on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    for (const a of $$('#nav .nav-item, #strip .hub-tab')) mark(a, matches(navNow.find(x => x.key === a.dataset.id) || {}, ctx));
    for (const a of $$('#tabbar a')) mark(a, a.dataset.id === ctx.id);
    const strip = $('#strip'), show = strip && navNow.filter(e => e.key.startsWith(ctx.id + '/')).length > 1;
    if (strip) { strip.hidden = !show; if (show && strip.dataset.mod !== ctx.id) { strip.dataset.mod = ctx.id; paintStrip(); markNav(); } }
    $('#strip [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  /** On a phone the pages of Clients (All clients, Projects, Approvals, Messages) are tabs under the top bar; the sidebar lists them on a computer. */
  function paintStrip() {
    const strip = $('#strip'); if (!strip?.dataset.mod) return;
    strip.innerHTML = '';
    navNow.filter(e => e.key.startsWith(strip.dataset.mod + '/')).forEach(e => { const a = MA.h('a.hub-tab', { href: e.href, dataset: { id: e.key }, html: `<span class="tab-ic">${MA.icon(e.icon, 'sm')}</span><span>${esc(MA.L(e.title))}</span><span class="tail"></span>` }); paintBadge(a, e); strip.append(a); });
  }
  function renderCrumbs(ctx, mod) {
    const c = $('#crumbs'); if (!c) return;
    c.innerHTML = ''; if (!mod) return;
    c.append(MA.h('span.faint', { html: MA.icon(mod.icon, 'sm') }));
    const extra = mod.crumbs?.(ctx) || [];
    if (extra.length) { c.append(MA.h('a', { href: '#/' + mod.id }, MA.L(mod.title))); extra.forEach((x, i) => { c.append(MA.h('span.sep', '/')); c.append(i === extra.length - 1 ? MA.h('b', x.label) : MA.h('a', { href: x.href }, x.label)); }); }
    else c.append(MA.h('b', MA.L(mod.title)));
  }
  MA.setCrumbs = items => { if (current?.mod) renderCrumbs(current.ctx, { ...current.mod, crumbs: () => items }); };
  function renderShell() {
    const app = $('#app'); app.innerHTML = ''; navSig = '';
    const collapse = MA.h('button.collapse', { type: 'button', html: MA.icon('chevLeft'), onclick: () => { MA.prefs.set('sidebar', prefs.sidebar === 'collapsed' ? 'expanded' : 'collapsed'); nameCollapse(); renderNav(); } });
    const nameCollapse = () => { const shut = prefs.sidebar === 'collapsed'; collapse.setAttribute('aria-label', MA.t(shut ? 'expand' : 'collapse')); collapse.setAttribute('aria-expanded', String(!shut)); };
    nameCollapse();
    app.append(
      MA.h('a.skip-link', { href: '#view', onclick: e => { e.preventDefault(); $('#view').focus(); } }, MA.t('a11y.skip')),
      MA.h('div.app',
        MA.h('aside.side', { 'aria-label': 'MIRAS Hub' },
          MA.h('div.side-top', MA.h('a.brandmark', { href: '#/home', 'aria-label': 'MIRAS Hub' }, MA.h('span.mono-mask'), MA.h('span.word', MA.h('b', 'MIRAS'), MA.h('span', 'Hub'))), collapse),
          MA.h('nav.side-scroll#nav', { 'aria-label': MA.t('menu') }),
          MA.h('div.side-foot', MA.h('button.me', { type: 'button', dataset: { me: 'side' } }))),
        MA.h('div.main',
          MA.h('div#ribbon', { role: 'status' }),
          MA.h('header.top#top',
            MA.h('a.brandmark.mob-only', { href: '#/home', 'aria-label': 'MIRAS Hub' }, MA.h('span.mono-mask')),
            MA.h('nav.crumbs#crumbs', { 'aria-label': MA.t('crumbs') }), MA.h('div.spacer'),
            MA.h('button.search-btn', { type: 'button', 'aria-label': MA.t('search'), 'aria-keyshortcuts': MA.keys.aria('mod+k'), onclick: () => MA.palette.open(), html: `${MA.icon('search', 'sm')}<span>${esc(MA.t('searchAll'))}</span><kbd>${esc(MA.keys.label('mod+k'))}</kbd>` }),
            MA.h('div.top-end', MA.themeBtn(), MA.h('button.icon-btn#bellBtn', { type: 'button', 'aria-label': MA.t('notifications'), 'aria-haspopup': 'dialog', 'data-tip': MA.t('notifications'), 'data-tip-pos': 'bottom', html: MA.icon('bell'), onclick: e => openBell(e.currentTarget) }),
            MA.h('button.me.mob-only', { type: 'button', dataset: { me: 'top' } }))),
          MA.h('nav.hub-strip#strip', { 'aria-label': MA.t('menu'), hidden: true }),
          MA.h('main.view#view', { tabindex: '-1' }))),
      MA.h('nav.tabbar#tabbar', { 'aria-label': MA.t('menu') }));
    renderNav(); renderMe(); updateBell(); MA.ribbon();
  }
  /** The person's own button (sidebar foot, or the top bar on a phone) and its menu. */
  function renderMe() {
    const me = MA.team.me(); if (!me) return;
    for (const b of $$('[data-me]')) {
      b.innerHTML = ''; b.append(ui.avatar(me)); if (b.dataset.me === 'side') b.append(MA.h('span.who', MA.h('b', me.name), MA.h('span', MA.t('role.' + me.role))));
      b.setAttribute('aria-label', `${me.name}, ${MA.t('role.' + me.role)}: ${MA.t('account')}`); b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
      b.onclick = () => ui.menu(b, [
        { heading: me.email, plain: true },
        { label: MA.t('profile'), icon: 'user', run: () => MA.go('#/team/' + me.id) },
        { label: MA.t('password'), icon: 'lock', run: () => MA.hub.passwordDialog() },
        { label: MA.t('shortcuts'), icon: 'keyboard', run: showShortcuts },
        '-', { heading: MA.t('language') }, ...MA.LANGS.map(l => ({ label: l.name, checked: prefs.lang === l.id, run: () => setLang(l.id) })),
        '-', { label: MA.t('signOut'), icon: 'arrowRight', run: () => MA.hub.signOut() },
      ], { align: b.dataset.me === 'top' ? 'end' : 'start', label: MA.t('account') });
    }
  }
  const setLang = l => { MA.prefs.set('lang', l); if (booted) { renderShell(); MA.rerender(); } MA.emit('lang'); };
  MA.setLang = setLang;
  /** One calm line above the top bar: shown while the Hub can't reach the server. */
  MA.ribbon = () => { const r = $('#ribbon'); if (!r) return; r.innerHTML = ''; if (MA.hub?.offline) r.append(MA.h('div.demo-ribbon', { html: MA.icon('warn', 'sm') }, MA.h('span', MA.t('offline')))); };

  /* ---- the bell ---- */
  function updateBell() { const b = $('#bellBtn'); if (!b) return; b.querySelector('.pip')?.remove(); const n = MA.notify.unread(); if (n) b.append(MA.h('span.pip.n', n > 9 ? MA.num(9) + '+' : MA.num(n))); b.setAttribute('aria-label', MA.t('notifications') + (n ? ', ' + MA.num(n) : '')); }
  MA.on('notify', updateBell);
  function openBell(anchor) {
    const list = MA.notify.list().slice(0, 40); let L;
    const box = MA.h('div.bellbox',
      MA.h('div.row.between', { style: 'padding:6px 8px 8px' }, MA.h('b.h4', MA.t('notifications')), list.some(n => !n.read) ? MA.h('button.btn.sm.ghost', { type: 'button', onclick: () => { MA.notify.read(); L.close(); } }, MA.t('markAllRead')) : null),
      list.length ? MA.h('div.list', list.map(n => { const tx = MA.notify.text(n); return MA.h('a.list-item', { href: n.href || '#/home', style: 'align-items:flex-start', onclick: e => { MA.notify.read(n.id); L.close(true); if (n.run) { e.preventDefault(); n.run(); } },
        html: `<span style="color:${n.tone === 'bad' ? 'var(--bad)' : n.tone === 'good' ? 'var(--good)' : 'var(--accent-text)'};margin-top:2px">${MA.icon(n.icon || 'bell', 'sm')}</span><span class="grow"><b dir="auto" style="font-weight:${n.read ? 500 : 700}">${esc(tx.title)}</b>${tx.text ? `<span class="small muted" dir="auto" style="display:block">${esc(tx.text)}</span>` : ''}<span class="tiny faint" style="display:block">${esc(MA.ago(n.at))}</span></span>${n.read ? '' : `<span class="dot" style="background:var(--flare);margin-top:6px"></span><span class="sr-only">${esc(MA.t('unread'))}</span>`}` }); }))
        : MA.h('p.muted', { style: 'padding:20px 12px 26px;text-align:center' }, MA.t('noNotifications')));
    L = ui.pop(anchor, box, { align: 'end', label: MA.t('notifications') });
  }

  /* ---- shortcuts ---- */
  function showShortcuts() {
    ui.modal({ title: MA.t('shortcuts'), body: MA.h('div.keys', MA.keys.list().map(k => MA.h('div.row.between', MA.h('span', typeof k.desc === 'function' ? k.desc() : k.desc), MA.h('kbd', MA.keys.label(k.key))))),
      actions: [{ label: MA.t('close'), kind: 'primary' }] });
  }
  MA.keys.bind('mod+k', () => $('.palette-wrap') ? layers.at(-1)?.close() : MA.palette.open(), () => MA.t('k.palette'), { global: true, core: true });
  MA.keys.bind('/', () => MA.palette.open(), null);
  MA.keys.bind('?', showShortcuts, () => MA.t('shortcuts'), { core: true });
  MA.keys.bind('c', () => { if (MA.can('plan.edit')) MA.planForm(null); }, () => MA.t('k.new'), { core: true });
  MA.keys.bind('alt+z', () => MA.toast.undo(), () => MA.t('k.toastUndo'), { global: true, core: true });

  /* ================= boot ================= */
  addEventListener('scroll', () => $('#top')?.classList.toggle('scrolled', scrollY > 4), { passive: true });
  MA.boot = async () => {
    applyPrefs();
    document.body.append(MA.h('div#a11y-live.sr-only', { role: 'status', 'aria-live': 'polite' }), MA.h('div#a11y-alert.sr-only', { role: 'alert', 'aria-live': 'assertive' }));
    toastRegion();
    MA.hub.start();
  };
  /** Signed in and loaded: draw the Hub. Signed out: store.js calls MA.unmount() and draws the sign-in page. */
  MA.mount = () => { booted = true; current = null; routeKey = null; renderShell(); MA.emit('boot'); route(); };
  MA.unmount = () => { booted = false; closeLayers(); viewCleanups.splice(0).forEach(fn => { try { fn(); } catch (e) {} }); current = null; $('#app').innerHTML = ''; };
  MA.mounted = () => booted;
  MA.on('team', () => { if (booted) { renderMe(); renderNav(); } });
  MA.on('access', () => { if (booted) MA.rerender(); }); // an owner changed what this person may open: draw the page again
})();
