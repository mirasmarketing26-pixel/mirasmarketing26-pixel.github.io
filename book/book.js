/* MIRAS: book your photography.
   /book/<link name>      choose a day and a time, then send the form. Every photographer has a private link; the page never says who, or that there are more.
   /book/                 no link: only a line to ask MIRAS for one, and the bookings made on this device
   /book/status#<token>   the agent's private page for one booking. The token stays after the #, so it is never part of an address sent to a server. */
(() => {
  'use strict';
  const API = '/api/book', MAX_MEDIA = 10, MAX_BYTES = 26214400;
  const LISTING = 'image/png,image/jpeg,application/pdf', MEDIA = 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime';
  const $ = s => document.querySelector(s), main = $('#main'), dlg = $('#dlg');

  /* ---------- words ---------- */
  const WORDS = {
    en: {
      toDark: 'Dark mode', toLight: 'Light mode', language: 'Language', title: 'Book your photography', titleA: 'Book your ', titleB: 'photography', ask: 'Please open the booking link that MIRAS sent you.', s1: 'Time', s2: 'Details', s3: 'Sent', mine: 'My bookings', back: 'Back',
      when: 'Choose the day and time', day: 'Day', time: 'Start time', noTimes: 'No free time on this day.', next: 'Next', prevMonth: 'Previous month', nextMonth: 'Next month', full: 'not available',
      you: 'Your details', company: 'Real estate company', first: 'First name', last: 'Last name', property: 'The property', location: 'Location', locationHint: 'Address or map link', owner: 'Owner number', client: 'Client number to call', details: 'Property details',
      listing: 'Listing form', listingAdd: 'Add the form', listingHint: 'PNG, JPG or PDF, up to 25 MB', photos: 'Photos and videos', photosHint: 'Up to {n}, 25 MB each', add: 'Add', count: '{n} of {max}', comment: 'Comment', optional: '(optional)', send: 'Send booking', sending: 'Sending…', remove: 'Remove {name}',
      need: 'Please fill this in.', phone: 'Please write a phone number.', needFile: 'Please add the listing form.', wait: 'Please wait until the files are uploaded.',
      type: '{name}: this file type does not work.', typeListing: 'Use a PNG, JPG or PDF.', size: '{name}: larger than 25 MB.', upFail: '{name}: the upload failed. Please try again.', many: 'You can add up to {n}.',
      taken: 'That time was just booked. Please choose another one.', past: 'That time has passed. Please choose another one.', off: 'That day is not available. Please choose another day.', file: 'One of the files expired. Please add your files again.', limit: 'Too many tries. Please wait an hour.', closed: 'Booking is closed right now. Please contact MIRAS.', fixed: 'This booking can no longer be changed.',
      offline: 'No connection. Please try again.', failed: 'Something went wrong. Please try again.', retry: 'Try again', notFound: 'This link does not work. Please ask MIRAS for a new one.',
      pending: 'Pending approval', approved: 'Approved', declined: 'Declined', cancelled: 'Cancelled',
      pendingT: 'MIRAS will approve or decline your booking. You see the answer here.', approvedT: 'Your booking is confirmed.', declinedT: 'Please choose another time.', cancelledT: 'This booking is cancelled.',
      keep: 'Keep this link to see the answer or cancel.', copy: 'Copy link', copied: 'Copied', ref: 'Booking {ref}', number: 'Booking number', reason: 'Reason', files: 'Files', name: 'Name', comments: 'Comments', write: 'Write a comment', sendComment: 'Send comment',
      cancel: 'Cancel booking', cancelQ: 'Cancel this booking?', cancelT: 'The time becomes free for others.', keepIt: 'Keep it', again: 'New booking', sent: 'Booking sent',
    },
    ar: {
      toDark: 'الوضع الداكن', toLight: 'الوضع الفاتح', language: 'اللغة', title: 'احجز جلسة التصوير', titleA: 'احجز جلسة ', titleB: 'التصوير', ask: 'يرجى فتح رابط الحجز الذي أرسلته لك ميراس.', s1: 'الوقت', s2: 'التفاصيل', s3: 'الإرسال', mine: 'حجوزاتي', back: 'رجوع',
      when: 'اختر اليوم والوقت', day: 'اليوم', time: 'وقت البدء', noTimes: 'لا يوجد وقت متاح في هذا اليوم.', next: 'التالي', prevMonth: 'الشهر السابق', nextMonth: 'الشهر التالي', full: 'غير متاح',
      you: 'بياناتك', company: 'شركة العقارات', first: 'الاسم الأول', last: 'اسم العائلة', property: 'العقار', location: 'الموقع', locationHint: 'العنوان أو رابط الخريطة', owner: 'رقم المالك', client: 'رقم العميل للاتصال', details: 'تفاصيل العقار',
      listing: 'نموذج الإدراج', listingAdd: 'أضف النموذج', listingHint: 'PNG أو JPG أو PDF، حتى 25 ميغابايت', photos: 'الصور والفيديو', photosHint: 'حتى {n}، كل ملف 25 ميغابايت', add: 'أضف', count: '{n} من {max}', comment: 'تعليق', optional: '(اختياري)', send: 'إرسال الحجز', sending: 'جارٍ الإرسال…', remove: 'إزالة {name}',
      need: 'يرجى تعبئة هذا الحقل.', phone: 'يرجى كتابة رقم هاتف.', needFile: 'يرجى إضافة نموذج الإدراج.', wait: 'يرجى الانتظار حتى يكتمل رفع الملفات.',
      type: '{name}: نوع الملف غير مناسب.', typeListing: 'استخدم PNG أو JPG أو PDF.', size: '{name}: أكبر من 25 ميغابايت.', upFail: '{name}: تعذّر الرفع. حاول مرة أخرى.', many: 'يمكنك إضافة {n} كحد أقصى.',
      taken: 'حُجز هذا الوقت للتو. اختر وقتاً آخر.', past: 'مضى هذا الوقت. اختر وقتاً آخر.', off: 'ذلك اليوم غير متاح. اختر يوماً آخر.', file: 'انتهت صلاحية أحد الملفات. أضف ملفاتك مرة أخرى.', limit: 'محاولات كثيرة. يرجى الانتظار ساعة.', closed: 'الحجز مغلق الآن. يرجى التواصل مع ميراس.', fixed: 'لم يعد بالإمكان تغيير هذا الحجز.',
      offline: 'لا يوجد اتصال. حاول مرة أخرى.', failed: 'حدث خطأ. حاول مرة أخرى.', retry: 'حاول مرة أخرى', notFound: 'هذا الرابط لا يعمل. يرجى طلب رابط جديد من ميراس.',
      pending: 'بانتظار الموافقة', approved: 'تمت الموافقة', declined: 'مرفوض', cancelled: 'ملغى',
      pendingT: 'ستوافق ميراس على حجزك أو ترفضه، ويظهر الرد هنا.', approvedT: 'حجزك مؤكّد.', declinedT: 'يرجى اختيار وقت آخر.', cancelledT: 'أُلغي هذا الحجز.',
      keep: 'احتفظ بهذا الرابط لمعرفة الرد أو للإلغاء.', copy: 'نسخ الرابط', copied: 'تم النسخ', ref: 'حجز {ref}', number: 'رقم الحجز', reason: 'السبب', files: 'الملفات', name: 'الاسم', comments: 'التعليقات', write: 'اكتب تعليقاً', sendComment: 'إرسال التعليق',
      cancel: 'إلغاء الحجز', cancelQ: 'هل تريد إلغاء هذا الحجز؟', cancelT: 'سيصبح الوقت متاحاً لغيرك.', keepIt: 'الاحتفاظ به', again: 'حجز جديد', sent: 'تم إرسال الحجز',
    },
    fa: {
      toDark: 'حالت تیره', toLight: 'حالت روشن', language: 'زبان', title: 'رزرو عکاسی', titleA: 'رزرو ', titleB: 'عکاسی', ask: 'لطفاً لینک رزروی را که میراس برایتان فرستاده باز کنید.', s1: 'زمان', s2: 'جزئیات', s3: 'ارسال شد', mine: 'رزروهای من', back: 'بازگشت',
      when: 'روز و ساعت را انتخاب کنید', day: 'روز', time: 'ساعت شروع', noTimes: 'در این روز وقت خالی نیست.', next: 'بعدی', prevMonth: 'ماه قبل', nextMonth: 'ماه بعد', full: 'در دسترس نیست',
      you: 'مشخصات شما', company: 'شرکت املاک', first: 'نام', last: 'نام خانوادگی', property: 'ملک', location: 'مکان', locationHint: 'آدرس یا لینک نقشه', owner: 'شمارهٔ مالک', client: 'شمارهٔ مشتری برای تماس', details: 'جزئیات ملک',
      listing: 'فرم ثبت ملک', listingAdd: 'افزودن فرم', listingHint: 'PNG، JPG یا PDF، تا 25 مگابایت', photos: 'عکس و ویدیو', photosHint: 'تا {n} فایل، هر کدام 25 مگابایت', add: 'افزودن', count: '{n} از {max}', comment: 'توضیح', optional: '(اختیاری)', send: 'فرستادن رزرو', sending: 'در حال فرستادن…', remove: 'حذف {name}',
      need: 'لطفاً این قسمت را پر کنید.', phone: 'لطفاً شمارهٔ تلفن بنویسید.', needFile: 'لطفاً فرم ثبت ملک را اضافه کنید.', wait: 'لطفاً صبر کنید تا فایل‌ها بارگذاری شود.',
      type: '{name}: این نوع فایل پذیرفته نیست.', typeListing: 'از PNG، JPG یا PDF استفاده کنید.', size: '{name}: بزرگ‌تر از 25 مگابایت است.', upFail: '{name}: بارگذاری نشد. دوباره امتحان کنید.', many: 'حداکثر {n} فایل می‌توانید اضافه کنید.',
      taken: 'این ساعت همین حالا رزرو شد. ساعت دیگری انتخاب کنید.', past: 'این ساعت گذشته است. ساعت دیگری انتخاب کنید.', off: 'این روز در دسترس نیست. روز دیگری انتخاب کنید.', file: 'زمان یکی از فایل‌ها تمام شد. فایل‌ها را دوباره اضافه کنید.', limit: 'تعداد تلاش‌ها زیاد شد. یک ساعت صبر کنید.', closed: 'رزرو فعلاً بسته است. لطفاً با میراس تماس بگیرید.', fixed: 'این رزرو دیگر قابل تغییر نیست.',
      offline: 'اینترنت وصل نیست. دوباره امتحان کنید.', failed: 'مشکلی پیش آمد. دوباره امتحان کنید.', retry: 'دوباره', notFound: 'این لینک کار نمی‌کند. لینک جدید را از میراس بخواهید.',
      pending: 'در انتظار تأیید', approved: 'تأیید شد', declined: 'رد شد', cancelled: 'لغو شد',
      pendingT: 'میراس رزرو شما را تأیید یا رد می‌کند. جواب را همین‌جا می‌بینید.', approvedT: 'رزرو شما قطعی شد.', declinedT: 'لطفاً زمان دیگری انتخاب کنید.', cancelledT: 'این رزرو لغو شده است.',
      keep: 'این لینک را نگه دارید تا جواب را ببینید یا رزرو را لغو کنید.', copy: 'کپی لینک', copied: 'کپی شد', ref: 'رزرو {ref}', number: 'شمارهٔ رزرو', reason: 'دلیل', files: 'فایل‌ها', name: 'نام', comments: 'نظرها', write: 'نظر بنویسید', sendComment: 'فرستادن نظر',
      cancel: 'لغو رزرو', cancelQ: 'این رزرو لغو شود؟', cancelT: 'این زمان برای دیگران آزاد می‌شود.', keepIt: 'نگه داشتن', again: 'رزرو جدید', sent: 'رزرو فرستاده شد',
    },
  };
  let lang = document.documentElement.lang in WORDS ? document.documentElement.lang : 'en';
  const rtl = () => lang !== 'en', LOCALE = { en: 'en-GB', ar: 'ar-u-nu-latn', fa: 'fa-IR-u-ca-gregory-nu-latn' };
  const t = (k, v = {}) => WORDS[lang][k].replace(/\{(\w+)\}/g, (m, x) => x in v ? v[x] : m);
  const fmt = (o, d) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: 'UTC', ...o }).format(d);
  const at = (day, time = '12:00') => new Date(`${day}T${time}:00Z`);
  const dayText = d => fmt({ weekday: 'long', day: 'numeric', month: 'long' }, at(d));
  const timeText = x => new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : LOCALE[lang], { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }).format(at('2000-01-01', x));

  /* ---------- small helpers ---------- */
  let draw = () => {}, dirty = () => false, timer = 0;
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('miras.book.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('miras.book.' + k, JSON.stringify(v)); } catch (e) {} } };
  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
    left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', doc: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M13.5 3.5V8H18"/>', play: '<path d="M8 5.5v13l11-6.5z"/>', copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  };
  const icon = (n, cls = '') => { const d = document.createElement('div'); d.innerHTML = `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`; return d.firstChild; };
  /** h('button.btn.go', {onclick}, 'text', node). Text is always set as text, never as HTML. */
  const h = (sel, a = {}, ...kids) => {
    const [tag, ...cls] = sel.split('.'), el = document.createElement(tag); el.className = cls.join(' ');
    if (a === null || typeof a !== 'object' || a instanceof Node || Array.isArray(a)) { kids.unshift(a); a = {}; }
    for (const [k, v] of Object.entries(a)) { if (v == null || v === false) continue; if (k.startsWith('on')) el[k] = v; else if (k === 'value') el.value = v; else el.setAttribute(k, v === true ? '' : v); }
    el.append(...kids.flat(9).filter(x => x != null && x !== false && x !== '')); return el;
  };
  /** The picture beside (on a phone: above) the page, with its words. step: 1 to 3 shows where the person is; small: a low picture on a phone. */
  function view(pic, { step, small } = {}, ...words) {
    const src = `/assets/book/${pic}.jpg`, img = $('#pic');
    if (img.getAttribute('src') !== src) { $('#pic-a').srcset = `/assets/book/${pic}.avif`; img.src = src; }
    $('#view').classList.toggle('small', !!small);
    $('#words').replaceChildren(...words.flat(9).filter(Boolean), ...(step ? [h('ol.steps', [1, 2, 3].map(n => h('li', { 'aria-current': n === step ? 'step' : null, class: n < step ? 'done' : null }, t('s' + n))))] : []));
  }
  const headline = () => h('h1', t('titleA'), h('em', t('titleB')));
  const say = text => { $('#say').textContent = ''; setTimeout(() => { $('#say').textContent = text; }, 40); };
  const show = (...nodes) => main.replaceChildren(...nodes.filter(Boolean));
  const toHeading = () => { const x = $('#words h1'); scrollTo(0, 0); if (x) { x.tabIndex = -1; x.focus({ preventScroll: true }); } };
  const waiting = () => { if (!$('#words h1')) view('lens', {}, headline()); show(h('div.wait', { role: 'status' }, h('span.spin'))); };
  const newToken = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

  /** The reasons the server gives, in the page's language. */
  const REASON = { taken: 'taken', time: 'taken', past: 'past', off: 'off', file: 'file', limit: 'limit', closed: 'closed' };
  /** → the answer, or throws an Error whose text can be shown (.reason, .status). */
  async function api(method, path, body) {
    let res, data = null;
    try { res = await fetch(API + path, { method, cache: 'no-store', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) }); }
    catch (e) { throw Object.assign(new Error(t('offline')), { reason: 'offline' }); }
    try { data = await res.json(); } catch (e) {}
    if (res.ok && data) return data;
    const reason = data?.reason, known = reason === 'closed' && res.status === 409 ? 'fixed' : REASON[reason];
    throw Object.assign(new Error(known ? t(known) : lang === 'en' && data?.error === 'invalid' ? data.message : t('failed')), { reason, status: res.status });
  }
  const problem = (e, retry) => { draw = () => problem(e, retry); view('night', {}, headline()); show(h('section.card', h('p', { role: 'alert' }, e.status === 404 && e.reason !== 'closed' ? t('notFound') : e.reason === 'closed' ? t('closed') : e.message), retry && e.status !== 404 && h('div.btns', { style: 'margin-top:16px' }, h('button.btn.go', { type: 'button', onclick: retry }, t('retry'))))); };

  /* ---------- the middle window ---------- */
  function ask({ title, text, label, ok, no, run }) {
    const box = h('textarea.in', { id: 'dlg-in', rows: 2, maxlength: 1000 }), err = h('p.err', { role: 'alert', hidden: true }), go = h('button.btn.bad', { type: 'submit' }, ok);
    dlg.replaceChildren(h('form', { onsubmit: async e => {
      e.preventDefault(); go.disabled = true; err.hidden = true;
      try { await run(box.value.trim()); dlg.close(); } catch (x) { err.textContent = x.message; err.hidden = false; go.disabled = false; }
    } }, h('h2', { id: 'dlg-title' }, title), h('p.muted', text), h('div.f', h('label', { for: 'dlg-in' }, label, ' ', h('span.opt', t('optional'))), box), err, h('div.btns', go, h('button.btn', { type: 'button', onclick: () => dlg.close() }, no))));
    dlg.showModal();
  }
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  /* ================= no link ================= */
  function pageNone() {
    draw = () => {
      const mine = store.get('mine', []).filter(b => b.date >= new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10));
      view('lens', {}, headline());
      show(h('section.card', h('p', t('ask'))), mine.length ? h('section.card.mine', h('h2', t('mine')), h('ul', mine.map(b => h('li', h('a', { href: '/book/status#' + b.token }, h('span', dayText(b.date) + ' · ' + timeText(b.time)), icon('right', 'flip')))))) : null);
    };
    draw();
  }

  /* ================= day, time, form ================= */
  async function pageBook(slug) {
    const S = { data: null, date: '', time: '', month: '', step: 1, notice: '', listing: null, media: [], token: newToken(), v: { company: store.get('company', ''), first: store.get('first', ''), last: store.get('last', ''), location: '', owner: '', client: '', details: '', comment: '' } };
    const load = async () => { S.data = await api('GET', '/times/' + encodeURIComponent(slug)); };
    waiting(); try { await load(); } catch (e) { return problem(e, () => pageBook(slug)); }
    const freeOf = d => S.data.days.find(x => x.date === d)?.free || [];
    S.month = (S.data.days.find(d => d.free.length) || S.data.days[0]).date.slice(0, 7);
    const back = run => h('button.back', { type: 'button', onclick: run }, icon('left', 'flip'), t('back')), chosen = () => dayText(S.date) + (S.time ? ' · ' + timeText(S.time) : '');
    const toWhen = () => { S.step = 1; drawWhen(); toHeading(); };

    /* step 1 */
    function drawWhen(focus) {
      const months = [...new Set(S.data.days.map(d => d.date.slice(0, 7)))], i = months.indexOf(S.month);
      const [y, m] = S.month.split('-').map(Number), lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), last = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const turn = n => () => { S.month = months[i + n]; drawWhen(n > 0 ? 'next' : 'prev'); };
      const cells = [...Array(7).keys()].map(k => h('span', { 'aria-hidden': 'true' }, fmt({ weekday: rtl() ? 'narrow' : 'short' }, new Date(Date.UTC(2023, 0, 1 + k)))));
      for (let k = 0; k < lead; k++) cells.push(h('i', { 'aria-hidden': 'true' }));
      for (let d = 1; d <= last; d++) {
        const id = S.month + '-' + String(d).padStart(2, '0'), ok = freeOf(id).length > 0;
        cells.push(h('button.day', { type: 'button', disabled: !ok, 'aria-pressed': String(id === S.date), 'aria-label': dayText(id) + (ok ? '' : ', ' + t('full')), 'data-f': id, onclick: () => { S.date = id; if (!freeOf(id).includes(S.time)) S.time = ''; S.notice = ''; drawWhen(id); $('#times').scrollIntoView({ block: 'nearest' }); } }, String(d)));
      }
      const free = freeOf(S.date);
      view('lens', { step: 1 }, headline());
      show(S.notice && h('p.box-err', { role: 'alert' }, S.notice),
        h('section.card.when', h('div.cal-h', h('button.round', { type: 'button', disabled: i <= 0, 'aria-label': t('prevMonth'), 'data-f': 'prev', onclick: turn(-1) }, icon('left', 'flip')), h('h2', { 'aria-live': 'polite' }, fmt({ month: 'long', year: 'numeric' }, at(S.month + '-01'))), h('button.round', { type: 'button', disabled: i >= months.length - 1, 'aria-label': t('nextMonth'), 'data-f': 'next', onclick: turn(1) }, icon('right', 'flip'))), h('div.cal', { role: 'group', 'aria-label': t('day') }, cells)),
        S.date && h('section.card', { id: 'times' }, h('h2', t('time'), h('small', dayText(S.date))), free.length ? h('div.times', { role: 'group', 'aria-label': t('time') }, S.data.times.map(x => {
          const ok = free.includes(x); return h('button.time', { type: 'button', disabled: !ok, 'aria-pressed': String(x === S.time), 'aria-label': timeText(x) + (ok ? '' : ', ' + t('full')), 'data-f': x, onclick: () => { S.time = x; drawWhen(x); } }, timeText(x));
        })) : h('p.muted', t('noTimes'))),
        h('div.dock', h('p', { 'aria-live': 'polite' }, S.date ? chosen() : t('when')), h('button.btn.go', { type: 'button', disabled: !S.date || !S.time, onclick: () => { S.step = 2; S.notice = ''; drawForm(); toHeading(); } }, t('next'))));
      if (focus) main.querySelector(`[data-f="${focus}"]:not([disabled])`)?.focus({ preventScroll: true });
    }

    /* step 2 */
    const errors = {}, filesBox = h('div.fields');
    function input(k, { type = 'text', area, hint, optional, auto, max } = {}) {
      const id = 'in-' + k, el = h(area ? 'textarea.in' : 'input.in', { id, type: area ? null : type, rows: area ? 3 : null, maxlength: max, autocomplete: auto || 'off', dir: type === 'tel' ? 'ltr' : 'auto', value: S.v[k], 'aria-required': optional ? null : 'true', 'aria-invalid': errors[k] ? 'true' : null, 'aria-describedby': errors[k] ? id + '-e' : null, placeholder: hint });
      if (rtl()) el.style.textAlign = type === 'tel' || !S.v[k] ? 'right' : '';
      el.oninput = () => { S.v[k] = el.value; if (errors[k]) { delete errors[k]; el.removeAttribute('aria-invalid'); el.parentNode.querySelector('.err')?.remove(); } };
      return h('div.f', h('label', { for: id }, t(k), optional ? [' ', h('span.opt', t('optional'))] : null), el, errors[k] && h('p.err', { id: id + '-e' }, errors[k]));
    }
    function drawForm() {
      view('lens', { step: 2, small: true }, h('h1', dayText(S.date), h('em', timeText(S.time))));
      show(back(toWhen),
        h('form.fields', { novalidate: true, onsubmit: submit },
          h('section.card', h('h2', t('you')), h('div.fields', input('company', { max: 120, auto: 'organization' }), h('div.two', input('first', { max: 60, auto: 'given-name' }), input('last', { max: 60, auto: 'family-name' })))),
          h('section.card', h('h2', t('property')), h('div.fields', input('location', { max: 500, hint: t('locationHint') }), h('div.two', input('owner', { type: 'tel', max: 30 }), input('client', { type: 'tel', max: 30 })), input('details', { area: true, max: 2000 }))),
          filesBox,
          h('section.card', input('comment', { area: true, max: 2000, optional: true })),
          h('div.hp', { 'aria-hidden': 'true' }, h('input', { name: 'website', tabindex: -1, autocomplete: 'off', id: 'hp' })),
          h('p.box-err', { id: 'form-err', role: 'alert', hidden: true }), h('button.btn.go.full', { type: 'submit', id: 'send' }, t('send'))));
      drawFiles();
    }
    const picker = (accept, multiple, run) => { const el = h('input', { type: 'file', accept, multiple }); el.onchange = () => { if (el.files.length) run([...el.files]); }; el.click(); };
    function drawFiles() {
      const L = S.listing, bar = f => f.key ? null : h('span.bar', (f.barEl = h('i', { style: `width:${f.pct}%` })));
      const removeBtn = (sel, f, after, focus) => h(sel, { type: 'button', 'aria-label': t('remove', { name: f.name }), onclick: () => { drop(f); after(); drawFiles(); $(focus)?.focus(); } }, icon('x'));
      filesBox.replaceChildren(
        h('section.card', h('h2', t('listing')), h('div.f', L
          ? h('div.file', icon('doc'), h('div', h('b', { dir: 'auto' }, L.name), bar(L)), removeBtn('button.round', L, () => { S.listing = null; }, '#add-form'))
          : h('button.drop', { type: 'button', id: 'add-form', onclick: () => picker(LISTING, false, fs => take(fs, 'listing')) }, icon('plus'), t('listingAdd')),
        h('p.muted.small', t('listingHint')), errors.listing && h('p.err', { role: 'alert' }, errors.listing))),
        h('section.card', h('h2', t('photos') + ' ', h('span.muted', { style: 'font-weight:400' }, t('optional'))), h('div.f', h('div.shots',
          S.media.map(f => h('div.shot' + (f.key ? '' : '.up'), f.video ? h('video', { src: f.view + '#t=0.1', preload: 'metadata', playsinline: true, 'aria-label': f.name }) : h('img', { src: f.view, alt: f.name }), f.video && h('span.vid', icon('play')), bar(f), removeBtn('button.x', f, () => { S.media = S.media.filter(x => x !== f); }, '#add-media'))),
          S.media.length < MAX_MEDIA && h('button.shot.add', { type: 'button', id: 'add-media', onclick: () => picker(MEDIA, true, fs => take(fs, 'media')) }, icon('plus'), t('add'))),
        h('p.muted.small', S.media.length ? t('count', { n: S.media.length, max: MAX_MEDIA }) : t('photosHint', { n: MAX_MEDIA })), errors.media && h('p.err', { role: 'alert' }, errors.media))));
    }
    /** Checks the chosen files and uploads them, one after another, while the agent fills in the form. */
    let line = Promise.resolve();
    function take(files, kind) {
      delete errors[kind];
      for (const file of files) {
        const name = file.name || 'file';
        if (kind === 'media' && S.media.length >= MAX_MEDIA) { errors.media = t('many', { n: MAX_MEDIA }); break; }
        if (!(kind === 'listing' ? LISTING : MEDIA).split(',').includes(file.type)) { errors[kind] = t('type', { name }) + (kind === 'listing' ? ' ' + t('typeListing') : ''); continue; }
        if (file.size > MAX_BYTES) { errors[kind] = t('size', { name }); continue; }
        const f = { file, name, kind, pct: 0, key: null, gone: false, video: file.type.startsWith('video/'), view: kind === 'media' ? URL.createObjectURL(file) : '' };
        if (kind === 'listing') S.listing = f; else S.media.push(f);
        line = line.then(() => upload(f));
      }
      drawFiles();
    }
    async function upload(f) {
      if (f.gone) return;
      try {
        const k = await api('POST', '/ticket', { kind: f.kind, name: f.name.slice(-200), size: f.file.size });
        if (f.gone) return;
        f.key = await new Promise((yes, no) => {
          const x = f.xhr = new XMLHttpRequest(); x.open('POST', k.url); x.setRequestHeader('Content-Type', 'application/octet-stream'); x.setRequestHeader('X-Upload-Ticket', k.ticket);
          x.upload.onprogress = e => { f.pct = e.loaded / e.total * 100; if (f.barEl) f.barEl.style.width = f.pct + '%'; };
          x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch (e) {} x.status === 200 ? yes(d.key) : no(Object.assign(new Error(), { reason: d.reason })); };
          x.onerror = x.onabort = () => no(new Error()); x.send(f.file);
        });
        if (f.gone) { drop(f); return; }
      } catch (e) {
        if (f.gone) return;
        if (S.listing === f) S.listing = null; S.media = S.media.filter(x => x !== f); if (f.view) URL.revokeObjectURL(f.view);
        errors[f.kind] = t(e.reason === 'type' ? 'type' : e.reason === 'limit' ? 'limit' : 'upFail', { name: f.name });
      }
      if (S.step === 2) drawFiles();
    }
    /** Takes a file off the form, and off the server when it is already there. */
    function drop(f) { f.gone = true; if (f.view) URL.revokeObjectURL(f.view); if (f.key) api('DELETE', '/upload/' + f.key).catch(() => {}); else f.xhr?.abort(); }

    function check() {
      for (const k of Object.keys(errors)) delete errors[k];
      for (const k of ['company', 'first', 'last', 'location', 'owner', 'client', 'details']) if (!S.v[k].trim()) errors[k] = t('need');
      for (const k of ['owner', 'client']) if (!errors[k]) { const n = (S.v[k].match(/[0-9٠-٩۰-۹]/g) || []).length; if (!/^\s*\+?[0-9٠-٩۰-۹ ()\-.]+$/.test(S.v[k]) || n < 6 || n > 15) errors[k] = t('phone'); }
      if (!S.listing) errors.listing = t('needFile');
      return !Object.keys(errors).length;
    }
    async function submit(e) {
      e.preventDefault();
      const robot = $('#hp').value;
      if (!check()) { drawForm(); const first = main.querySelector('[aria-invalid=true]') || $('#add-form'); first.focus({ preventScroll: true }); first.scrollIntoView({ block: 'center' }); say(Object.values(errors)[0]); return; }
      const err = $('#form-err'), btn = $('#send'), fail = m => { err.textContent = m; err.hidden = false; btn.disabled = false; btn.textContent = t('send'); };
      if ([S.listing, ...S.media].some(f => !f.key)) return fail(t('wait'));
      err.hidden = true; btn.disabled = true; btn.textContent = t('sending');
      try {
        const v = S.v, { booking } = await api('POST', '/bookings', { token: S.token, link: slug, date: S.date, time: S.time, company: v.company, firstName: v.first, lastName: v.last, ownerPhone: v.owner, clientPhone: v.client, location: v.location, details: v.details, comment: v.comment, listing: S.listing.key, media: S.media.map(f => f.key), website: robot });
        for (const k of ['company', 'first', 'last']) store.set(k, v[k].trim());
        store.set('mine', [{ token: S.token, date: booking.date, time: booking.time }, ...store.get('mine', []).filter(b => b.token !== S.token)].slice(0, 20));
        dirty = () => false; history.pushState(null, '', '/book/status#' + S.token); pageStatus(S.token, booking);
      } catch (x) {
        if (['taken', 'past', 'off', 'time'].includes(x.reason)) { // the form and its files stay; only the time is chosen again
          S.time = ''; S.notice = x.message; try { await load(); } catch (e2) {}
          if (!freeOf(S.date).length) S.date = ''; toWhen(); say(S.notice); return;
        }
        if (x.reason === 'file') { for (const f of [S.listing, ...S.media]) drop(f); S.listing = null; S.media = []; drawFiles(); }
        fail(x.message);
      }
    }
    dirty = () => !!(S.v.location || S.v.owner || S.v.client || S.v.details || S.listing || S.media.length);
    draw = () => S.step === 1 ? drawWhen() : drawForm();
    draw();
  }

  /* ================= one booking ================= */
  async function pageStatus(token, b) {
    const fresh = !!b, link = location.origin + '/book/status#' + token; let note = '', busy = false;
    if (!b) { waiting(); try { b = (await api('POST', '/status', { token })).booking; } catch (e) { return problem(e, () => pageStatus(token)); } }
    const fact = (k, v) => v ? h('div', h('dt', t(k)), h('dd', { dir: 'auto' }, v)) : null, phone = v => '\u2066' + v + '\u2069';
    const PIC = { pending: 'lens', approved: 'dawn' };
    draw = () => {
      const isNew = fresh && b.status === 'pending', words = [h('span.chip.' + b.status, t(b.status)), h('h1', isNew ? t('sent') : t('ref', { ref: b.ref })), h('p', t(b.status + 'T'))];
      const err = h('p.err', { role: 'alert', hidden: true }), box = h('textarea.in', { id: 'cmt', rows: 2, maxlength: 2000, value: note, oninput: e => { note = e.target.value; } });
      const copyText = h('span', t('copy')), url = h('p.small.muted', { dir: 'ltr', hidden: true, style: 'flex-basis:100%;user-select:all' }, link);
      const copy = h('button.btn', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(link); copyText.textContent = t('copied'); say(t('copied')); } catch (e) { url.hidden = false; } } }, icon('copy'), copyText);
      const comment = async e => { e.preventDefault(); if (!note.trim() || busy) return; busy = true; err.hidden = true; try { b = (await api('POST', '/comment', { token, body: note })).booking; note = ''; draw(); $('#cmt').focus(); } catch (x) { err.textContent = x.message; err.hidden = false; } busy = false; };
      const cancel = () => ask({ title: t('cancelQ'), text: t('cancelT'), label: t('reason'), ok: t('cancel'), no: t('keepIt'), run: async reason => { b = (await api('POST', '/cancel', { token, reason })).booking; draw(); toHeading(); } });
      view(PIC[b.status] || 'night', { step: b.status === 'pending' ? 3 : 0 }, words);
      show(b.reason && h('section.card', h('h2', t('reason')), h('p', { dir: 'auto' }, b.reason)),
        ['pending', 'approved'].includes(b.status) && h('section.card.keep', h('p', t('keep')), copy, url),
        h('section.card', h('h2', dayText(b.date), h('small', timeText(b.time))), h('dl.facts', isNew && fact('number', b.ref), fact('company', b.company), fact('name', b.firstName + ' ' + b.lastName), fact('location', b.location), fact('owner', phone(b.ownerPhone)), fact('client', phone(b.clientPhone)), fact('details', b.details), fact('files', b.files.join('\n')))),
        h('section.card', h('h2', t('comments')), b.comments.map(c => h('p.note', { dir: 'auto' }, c.body, h('small', fmt({ timeZone: 'Asia/Qatar', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }, new Date(c.createdAt))))),
          h('form.f', { style: b.comments.length ? 'margin-top:14px' : null, onsubmit: comment }, h('label.sr', { for: 'cmt' }, t('write')), box, err, h('button.btn', { type: 'submit' }, t('sendComment')))),
        h('div.btns', h('a.btn', { href: '/book/' + b.link }, t('again')), b.canCancel && h('button.btn', { type: 'button', style: 'color:var(--bad)', onclick: cancel }, t('cancel'))));
    };
    draw(); toHeading();
    // The answer shows by itself while the page is open.
    const look = async () => { if (document.hidden || busy || dlg.open || note) return; try { const n = (await api('POST', '/status', { token })).booking; if (JSON.stringify(n) !== JSON.stringify(b)) { b = n; draw(); say(t(b.status)); } } catch (e) {} };
    clearInterval(timer); timer = setInterval(look, 30000); document.onvisibilitychange = look;
  }

  /* ================= start ================= */
  const root = document.documentElement, dark = () => root.dataset.theme === 'dark', keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const themeBtn = () => { const b = $('#theme'); b.replaceChildren(icon(dark() ? 'sun' : 'moon')); b.setAttribute('aria-label', t(dark() ? 'toLight' : 'toDark')); b.title = t(dark() ? 'toLight' : 'toDark'); };
  const words = () => { root.lang = lang; root.dir = rtl() ? 'rtl' : 'ltr'; document.title = t('title') + ' · MIRAS'; $('#lang').value = lang; $('#lang').setAttribute('aria-label', t('language')); themeBtn(); };
  $('#lang').onchange = e => { lang = e.target.value; keep('miras.book.lang', lang); words(); draw(); };
  $('#theme').onclick = () => { root.dataset.theme = dark() ? 'light' : 'dark'; keep('miras-theme', root.dataset.theme); themeBtn(); };
  addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });
  function route() {
    clearInterval(timer); document.onvisibilitychange = null; dirty = () => false;
    const slug = /^\/book\/([a-z0-9][a-z0-9-]*)\/?$/.exec(location.pathname)?.[1];
    if (!slug) return pageNone();
    if (slug !== 'status') return pageBook(slug);
    const token = location.hash.slice(1);
    return /^[\w-]{43}$/.test(token) ? pageStatus(token) : problem({ status: 404 });
  }
  addEventListener('popstate', route); addEventListener('hashchange', route);
  words(); route();
})();
