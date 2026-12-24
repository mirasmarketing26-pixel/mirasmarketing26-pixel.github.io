/* MIRAS Hub: Bookings (#/bookings). Real estate agents book on a private link, /book/<random name>, one for each photographer; every booking lands here as pending.
   An owner approves or declines. Everybody else with Bookings only sees them, and a linked photographer sees only their own (the server decides both). */
(() => {
  'use strict';
  const MA = window.MA, h = MA.h, esc = MA.esc, ui = MA.ui;
  MA.i18n.add({
    en: {
      'bk.wait': 'Waiting for approval', 'bk.next': 'Coming up', 'bk.old': 'Past and closed', 'bk.none': 'No bookings yet', 'bk.noneT': 'Send one of your booking links.', 'bk.noneWait': 'Nothing is waiting.', 'bk.noneNext': 'No approved bookings ahead.', 'bk.all': 'All', 'bk.who': 'Photographer',
      'bk.pending': 'Pending', 'bk.approved': 'Approved', 'bk.declined': 'Declined', 'bk.cancelled': 'Cancelled', 'bk.approve': 'Approve', 'bk.decline': 'Decline', 'bk.cancel': 'Cancel booking', 'bk.home': { one: '1 booking waiting for approval', other: '{n} bookings waiting for approval' },
      'bk.declineQ': 'Decline this booking?', 'bk.cancelQ': 'Cancel this booking?', 'bk.freeT': 'The time becomes free again. The agent sees your reason.', 'bk.reason': 'Reason', 'bk.optional': 'optional', 'bk.didApprove': 'Booking approved.', 'bk.didDecline': 'Booking declined.', 'bk.didCancel': 'Booking cancelled.', 'bk.ownerOnly': 'Only an owner can approve or decline.',
      'bk.company': 'Real estate', 'bk.agent': 'Name', 'bk.owner': 'Owner number', 'bk.client': 'Client number to call', 'bk.location': 'Location', 'bk.map': 'Open map', 'bk.details': 'Property details', 'bk.form': 'Listing form', 'bk.photos': 'Photos and videos', 'bk.comments': 'Comments', 'bk.ref': 'Booking {ref}', 'bk.sent': 'Sent {ago}', 'bk.byAgent': 'Cancelled by the agent', 'bk.by': 'By {name}', 'bk.download': 'Download', 'bk.failed': 'The bookings could not load.', 'bk.retry': 'Try again',
      'bk.copy': 'Copy link', 'bk.copied': 'Booking link copied.', 'bk.edit': 'Edit {name}', 'bk.off': 'Off', 'bk.add': 'Add booking link', 'bk.name': 'Name', 'bk.nameHint': 'Only your team sees this name. Clients never see it.', 'bk.first': 'First start', 'bk.last': 'Last start', 'bk.gap': 'Time between bookings', 'bk.hours': '{n} h', 'bk.daysOff': 'Days off every week', 'bk.datesOff': 'Dates off', 'bk.addDate': 'Add date', 'bk.removeDate': 'Remove {date}', 'bk.member': 'Team member', 'bk.nobody': 'Nobody', 'bk.memberHint': 'They see only their own bookings. Also turn on Bookings for them in Team.', 'bk.active': 'Takes bookings', 'bk.saved': 'Saved.',
    },
    ar: {
      'bk.wait': 'بانتظار الموافقة', 'bk.next': 'القادمة', 'bk.old': 'السابقة والمغلقة', 'bk.none': 'لا حجوزات بعد', 'bk.noneT': 'أرسل أحد روابط الحجز.', 'bk.noneWait': 'لا شيء بالانتظار.', 'bk.noneNext': 'لا حجوزات مؤكدة قادمة.', 'bk.all': 'الكل', 'bk.who': 'المصوّر',
      'bk.pending': 'بالانتظار', 'bk.approved': 'تمت الموافقة', 'bk.declined': 'مرفوض', 'bk.cancelled': 'ملغى', 'bk.approve': 'موافقة', 'bk.decline': 'رفض', 'bk.cancel': 'إلغاء الحجز', 'bk.home': 'حجوزات بانتظار الموافقة: {n}',
      'bk.declineQ': 'هل تريد رفض هذا الحجز؟', 'bk.cancelQ': 'هل تريد إلغاء هذا الحجز؟', 'bk.freeT': 'سيصبح الوقت متاحاً من جديد، ويرى الوسيط السبب.', 'bk.reason': 'السبب', 'bk.optional': 'اختياري', 'bk.didApprove': 'تمت الموافقة على الحجز.', 'bk.didDecline': 'رُفض الحجز.', 'bk.didCancel': 'أُلغي الحجز.', 'bk.ownerOnly': 'المالك فقط يوافق أو يرفض.',
      'bk.company': 'شركة العقارات', 'bk.agent': 'الاسم', 'bk.owner': 'رقم المالك', 'bk.client': 'رقم العميل للاتصال', 'bk.location': 'الموقع', 'bk.map': 'افتح الخريطة', 'bk.details': 'تفاصيل العقار', 'bk.form': 'نموذج الإدراج', 'bk.photos': 'الصور والفيديو', 'bk.comments': 'التعليقات', 'bk.ref': 'حجز {ref}', 'bk.sent': 'أُرسل {ago}', 'bk.byAgent': 'ألغاه الوسيط', 'bk.by': 'بواسطة {name}', 'bk.download': 'تنزيل', 'bk.failed': 'تعذّر تحميل الحجوزات.', 'bk.retry': 'حاول مرة أخرى',
      'bk.copy': 'نسخ الرابط', 'bk.copied': 'تم نسخ رابط الحجز.', 'bk.edit': 'تعديل {name}', 'bk.off': 'متوقف', 'bk.add': 'أضف رابط حجز', 'bk.name': 'الاسم', 'bk.nameHint': 'يرى فريقك فقط هذا الاسم. لا يظهر للعملاء أبداً.', 'bk.first': 'أول وقت بدء', 'bk.last': 'آخر وقت بدء', 'bk.gap': 'المدة بين الحجوزات', 'bk.hours': '{n} ساعة', 'bk.daysOff': 'أيام الإجازة الأسبوعية', 'bk.datesOff': 'تواريخ الإجازة', 'bk.addDate': 'أضف تاريخاً', 'bk.removeDate': 'إزالة {date}', 'bk.member': 'عضو الفريق', 'bk.nobody': 'لا أحد', 'bk.memberHint': 'يرى حجوزاته فقط. فعّل له «الحجوزات» في صفحة الفريق أيضاً.', 'bk.active': 'يستقبل الحجوزات', 'bk.saved': 'تم الحفظ.',
    },
    fa: {
      'bk.wait': 'منتظر تأیید', 'bk.next': 'پیش رو', 'bk.old': 'گذشته و بسته‌شده', 'bk.none': 'هنوز رزروی نیست', 'bk.noneT': 'یکی از لینک‌های رزرو را بفرستید.', 'bk.noneWait': 'چیزی منتظر تأیید نیست.', 'bk.noneNext': 'رزرو تأییدشده‌ای در پیش نیست.', 'bk.all': 'همه', 'bk.who': 'عکاس',
      'bk.pending': 'در انتظار', 'bk.approved': 'تأییدشده', 'bk.declined': 'ردشده', 'bk.cancelled': 'لغوشده', 'bk.approve': 'تأیید', 'bk.decline': 'رد کردن', 'bk.cancel': 'لغو رزرو', 'bk.home': '{n} رزرو منتظر تأیید است',
      'bk.declineQ': 'این رزرو رد شود؟', 'bk.cancelQ': 'این رزرو لغو شود؟', 'bk.freeT': 'این زمان دوباره آزاد می‌شود. مشاور دلیل شما را می‌بیند.', 'bk.reason': 'دلیل', 'bk.optional': 'اختیاری', 'bk.didApprove': 'رزرو تأیید شد.', 'bk.didDecline': 'رزرو رد شد.', 'bk.didCancel': 'رزرو لغو شد.', 'bk.ownerOnly': 'فقط مالک می‌تواند تأیید یا رد کند.',
      'bk.company': 'شرکت املاک', 'bk.agent': 'نام', 'bk.owner': 'شمارهٔ صاحب ملک', 'bk.client': 'شمارهٔ مشتری برای تماس', 'bk.location': 'محل', 'bk.map': 'باز کردن نقشه', 'bk.details': 'مشخصات ملک', 'bk.form': 'فرم ثبت ملک', 'bk.photos': 'عکس‌ها و ویدیوها', 'bk.comments': 'نظرها', 'bk.ref': 'رزرو {ref}', 'bk.sent': 'فرستاده‌شده: {ago}', 'bk.byAgent': 'مشاور آن را لغو کرد', 'bk.by': 'توسط {name}', 'bk.download': 'دانلود', 'bk.failed': 'رزروها بارگذاری نشدند.', 'bk.retry': 'دوباره تلاش کنید',
      'bk.copy': 'کپی لینک', 'bk.copied': 'لینک رزرو کپی شد.', 'bk.edit': 'ویرایش {name}', 'bk.off': 'خاموش', 'bk.add': 'افزودن لینک رزرو', 'bk.name': 'نام', 'bk.nameHint': 'این نام را فقط تیم شما می‌بیند. مشتری‌ها هرگز آن را نمی‌بینند.', 'bk.first': 'اولین شروع', 'bk.last': 'آخرین شروع', 'bk.gap': 'فاصلهٔ بین رزروها', 'bk.hours': '{n} ساعت', 'bk.daysOff': 'روزهای تعطیل هر هفته', 'bk.datesOff': 'تاریخ‌های تعطیل', 'bk.addDate': 'افزودن تاریخ', 'bk.removeDate': 'حذف {date}', 'bk.member': 'عضو تیم', 'bk.nobody': 'هیچ‌کس', 'bk.memberHint': 'فقط رزروهای خودش را می‌بیند. در صفحهٔ تیم هم «رزروها» را برایش روشن کنید.', 'bk.active': 'رزرو می‌گیرد', 'bk.saved': 'ذخیره شد.',
    },
  });
  const t = (k, v) => MA.t('bk.' + k, v), TONE = { pending: 'warn', approved: 'good', declined: 'bad', cancelled: '' };
  const B = { rev: 0, people: [], list: [], ready: false, failed: false, only: '' };
  const allowed = () => MA.can('bookings'), isOwner = () => MA.role() === 'owner';
  const day = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => MA.date(d + 'T12:00:00Z', { ...o, timeZone: 'UTC' });
  const clock = x => MA.date(`2000-01-01T${x}:00Z`, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' });
  const person = id => B.people.find(p => p.id === id), fileUrl = f => '/hub/api/hub/booking-files/' + f.key, linkOf = p => location.origin + '/book/' + p.slug;
  const ahead = b => Date.parse(`${b.date}T${b.time}:00+03:00`) > Date.now(), waiting = () => B.list.filter(b => b.status === 'pending');

  /* ---------- loading ---------- */
  let busy = null;
  const changed = () => { MA.renderNav?.(); MA.emit('bookings'); };
  /** Loads what is new. Quiet: a failed refresh keeps what is on the page. */
  const load = () => busy ||= (async () => {
    try {
      const d = await MA.hub.call('GET', '/bookings' + (B.rev ? '?rev=' + B.rev : ''));
      if (d.same) { if (B.failed) { B.failed = false; changed(); } return; }
      Object.assign(B, { rev: d.rev, people: d.photographers, list: d.bookings, ready: true, failed: false }); changed();
    } catch (e) { if (!B.ready && !B.failed) { B.failed = true; changed(); } }
    finally { busy = null; }
  })();
  const again = () => { Object.assign(B, { rev: 0, people: [], list: [], ready: false, failed: false, only: '' }); if (allowed()) load(); };
  const quiet = () => { if (MA.hub.me && allowed() && document.visibilityState === 'visible') load(); };
  MA.on('boot', again); MA.on('team', again); // another person, or other access: nothing loaded before may stay
  setInterval(quiet, 20000); addEventListener('focus', quiet);

  /* ---------- the page ---------- */
  function render(view, ctx) {
    const root = h('div.m-book'); view.append(root);
    const paint = () => {
      if (!root.isConnected) return;
      root.innerHTML = '';
      root.append(ui.pageHead({ title: esc(MA.L(mod.title)), actions: isOwner() ? [ui.btn(t('add'), { icon: 'plus', onclick: () => personForm(null) })] : [] }));
      if (!B.ready) { root.append(B.failed ? ui.empty({ title: esc(t('failed')), icon: 'warn', actions: [ui.btn(t('retry'), { onclick: () => load() })] }) : h('div.skel', { style: 'height:120px' })); return; }
      root.append(h('div.bk-people', B.people.map(personCard)));
      if (B.people.length > 1) root.append(h('div.bk-filter', ui.seg([{ value: '', label: t('all') }, ...B.people.map(p => ({ value: p.id, label: p.name }))], B.only, v => { B.only = v; paint(); }, { label: t('who') })));
      const list = B.list.filter(b => !B.only || b.photographerId === B.only), soon = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);
      if (!list.length) { root.append(ui.empty({ title: esc(t('none')), text: esc(t('noneT')), icon: 'calendar' })); return; }
      const wait = list.filter(b => b.status === 'pending').sort(soon), next = list.filter(b => b.status === 'approved' && ahead(b)).sort(soon), old = list.filter(b => !wait.includes(b) && !next.includes(b)).sort((a, b) => soon(b, a));
      const card = (title, rows, none, tone) => h('section.hm-card', { dataset: { tone } }, h('header', h('h2.h4', title), rows.length ? h('span.hb-n', MA.num(rows.length)) : null), rows.length ? h('div.hm-lines', rows.map(row)) : h('p.hb-none', none));
      root.append(card(t('wait'), wait, t('noneWait')), card(t('next'), next, t('noneNext')));
      if (old.length) root.append(h('details.hm-card.bk-old', h('summary', h('span.h4', t('old')), h('span.hb-n', MA.num(old.length))), h('div.hm-lines', old.map(row))));
    };
    MA.onView('bookings', paint); paint();
    const id = ctx.query.get('open'); if (id) { MA.setQuery({ open: null }); const b = B.list.find(x => x.id === id); if (b) open(b); }
  }
  const row = b => h('button.hm-line.bk-row', { type: 'button', onclick: () => open(b) },
    h('span.bk-when', h('b', clock(b.time)), h('span', day(b.date))),
    h('span.grow', h('b', { dir: 'auto' }, b.company), h('span.small.muted', { dir: 'auto' }, b.location), h('span.small.muted', { dir: 'auto' }, person(b.photographerId)?.name || '')),
    ui.badge(t(b.status), TONE[b.status]));
  const personCard = p => h('div.bk-person', { class: p.active ? null : 'is-off' }, h('span.hm-ti', { html: MA.icon('user') }), h('div.grow', h('b', { dir: 'auto' }, p.name), p.active ? h('span.small.muted', { dir: 'ltr', style: 'text-align:start' }, linkOf(p).replace(/^https?:\/\/(www\.)?/, '')) : h('span.small.muted', t('off'))),
    p.active ? ui.btn(t('copy'), { icon: 'copy', size: 'sm', onclick: () => MA.copy(linkOf(p), t('copied')) }) : null, isOwner() ? ui.iconBtn('settings', { tip: t('edit', { name: p.name }), onclick: () => personForm(p) }) : null);

  /* ---------- one booking, in a middle window ---------- */
  function open(b) {
    const p = person(b.photographerId), form = b.files.filter(f => f.kind === 'listing'), media = b.files.filter(f => f.kind === 'media'), web = /^https?:\/\/\S+$/i.test(b.location);
    const fact = (label, ...value) => h('div', h('dt', label), h('dd', { dir: 'auto' }, value)), phone = v => h('a', { href: 'tel:' + MA.fold(v).replace(/[^\d+]/g, ''), dir: 'ltr' }, v);
    const by = b.decidedBy === 'agent' ? t('byAgent') : b.decidedBy ? t('by', { name: MA.team.name(b.decidedBy) }) : '';
    const body = h('div.stack.bk-one',
      h('div.row.wrap', ui.badge(t(b.status), TONE[b.status]), h('span.small.muted', [t('ref', { ref: b.ref }), t('sent', { ago: MA.ago(b.createdAt) }), by].filter(Boolean).join(' · '))),
      b.reason ? h('p.bk-note', { dir: 'auto' }, h('b', t('reason') + ': '), b.reason) : null,
      h('dl.bk-facts', fact(t('who'), p?.name || ''), fact(t('company'), b.company), fact(t('agent'), b.firstName + ' ' + b.lastName), fact(t('client'), phone(b.clientPhone)), fact(t('owner'), phone(b.ownerPhone)),
        fact(t('location'), web ? null : b.location + ' ', h('a', { href: web ? b.location : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(b.location), target: '_blank', rel: 'noopener noreferrer' }, t('map')))),
      h('div', h('h3.h4', t('details')), h('p.bk-text', { dir: 'auto' }, b.details)),
      h('div', h('h3.h4', t('form')), form.map(f => h('a.bk-file', { href: fileUrl(f), download: f.name, onclick: f.type.startsWith('image/') ? e => { e.preventDefault(); look(f); } : null }, h('span', { html: MA.icon('file') }), h('span.grow', { dir: 'auto' }, f.name)))),
      media.length ? h('div', h('h3.h4', t('photos')), h('div.bk-shots', media.map(f => h('button', { type: 'button', 'aria-label': f.name, onclick: () => look(f) }, f.type.startsWith('image/') ? h('img', { src: fileUrl(f), alt: '', loading: 'lazy' }) : h('span.bk-vid', { html: MA.icon('play') }))))) : null,
      b.comments.length ? h('div', h('h3.h4', t('comments')), b.comments.map(c => h('p.bk-note', { dir: 'auto' }, c.body, h('span.small.muted', MA.ago(c.createdAt))))) : null,
      b.status === 'pending' && !isOwner() ? h('p.small.muted', t('ownerOnly')) : null);
    const acts = !isOwner() ? [] : b.status === 'pending' ? [{ label: t('decline'), kind: 'danger', run: close => { ask(b, 'declined', close); return false; } }, { label: t('approve'), kind: 'primary', icon: 'check', run: () => decide(b, 'approved') }]
      : b.status === 'approved' && ahead(b) ? [{ label: t('cancel'), kind: 'danger', run: close => { ask(b, 'cancelled', close); return false; } }] : [];
    ui.modal({ title: `${esc(day(b.date, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${esc(clock(b.time))}`, body, actions: acts, initial: () => body });
  }
  async function decide(b, status, reason) {
    try { await MA.hub.call('POST', `/bookings/${b.id}/decide`, { status, reason }); }
    catch (e) { MA.toast(esc(e.message), { tone: 'bad' }); load(); return false; }
    MA.toast(esc(t({ approved: 'didApprove', declined: 'didDecline', cancelled: 'didCancel' }[status]))); await load(); return true;
  }
  function ask(b, status, closeBooking) {
    const box = h('textarea.input', { rows: 3, maxLength: 1000 }), no = status === 'declined';
    ui.modal({ title: esc(t(no ? 'declineQ' : 'cancelQ')), body: h('div.stack', h('p.muted', t('freeT')), ui.field(`${esc(t('reason'))} <span class="muted">(${esc(t('optional'))})</span>`, box)), initial: () => box,
      actions: [{ label: MA.t('close'), kind: 'ghost' }, { label: t(no ? 'decline' : 'cancel'), kind: 'danger solid', run: async () => { if (await decide(b, status, box.value.trim()) === false) return false; closeBooking(true); } }] });
  }
  const look = f => ui.modal({ title: `<span dir="auto">${esc(f.name)}</span>`, size: 'wide', body: h('div.bk-look', f.type.startsWith('image/') ? h('img', { src: fileUrl(f), alt: f.name }) : h('video', { src: fileUrl(f), controls: true, playsInline: true }), h('a.btn', { href: fileUrl(f), download: f.name }, h('span', { html: MA.icon('download') }), t('download'))) });

  /* ---------- a photographer: name, link, hours, days off (owners) ---------- */
  function personForm(p) {
    const v = p ? structuredClone(p) : { name: '', first: '11:00', last: '17:00', gap: 150, daysOff: [], datesOff: [], active: true, userId: null };
    const all = [...Array(48).keys()].map(i => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`).filter(x => x >= '06:00' && x <= '22:00' || x === v.first || x === v.last), hours = all.map(x => ({ value: x, label: clock(x) }));
    const err = h('p.err', { role: 'alert', hidden: true });
    const name = h('input.input', { value: v.name, maxLength: 120, oninput: e => { v.name = e.target.value; } });
    const days = h('div.bk-chips', { role: 'group', 'aria-label': t('daysOff') }, [0, 1, 2, 3, 4, 5, 6].map(d => h('button.bk-chip', { type: 'button', 'aria-pressed': String(v.daysOff.includes(d)), onclick: e => { const on = !v.daysOff.includes(d); v.daysOff = on ? [...v.daysOff, d] : v.daysOff.filter(x => x !== d); e.currentTarget.setAttribute('aria-pressed', String(on)); } }, day('2023-01-0' + (d + 1), { weekday: 'short' }))));
    const dates = h('div.bk-chips'), pick = h('input.input', { type: 'date', min: MA.addDays(new Date(Date.now() + 108e5).toISOString().slice(0, 10), 0) });
    const paintDates = () => dates.replaceChildren(...v.datesOff.map(d => h('button.bk-chip', { type: 'button', 'aria-pressed': 'true', 'aria-label': t('removeDate', { date: day(d) }), onclick: () => { v.datesOff = v.datesOff.filter(x => x !== d); paintDates(); } }, day(d), h('span', { html: MA.icon('close', 'sm') })))); paintDates();
    const addDate = () => { if (pick.value && !v.datesOff.includes(pick.value)) { v.datesOff = [...v.datesOff, pick.value].sort(); paintDates(); } pick.value = ''; };
    const gaps = [...new Set([60, 90, 120, 150, 180, 240, 300, v.gap])].sort((a, b) => a - b).map(n => ({ value: n, label: t('hours', { n: MA.num(n / 60) }) }));
    ui.modal({ title: esc(p ? t('edit', { name: p.name }) : t('add')), initial: () => name, body: h('div.stack',
      ui.field(esc(t('name')), name, { hint: esc(t('nameHint')) }),
      h('div.bk-two', ui.field(esc(t('first')), ui.select(hours, v.first, x => { v.first = x; })), ui.field(esc(t('last')), ui.select(hours, v.last, x => { v.last = x; }))),
      ui.field(esc(t('gap')), ui.select(gaps, v.gap, x => { v.gap = +x; })),
      h('div.field', h('span.field-label', t('daysOff')), days), h('div.field', h('span.field-label', t('datesOff')), dates, h('div.row', h('div.grow', pick), ui.btn(t('addDate'), { onclick: addDate }))),
      ui.field(esc(t('member')), ui.select([{ value: '', label: t('nobody') }, ...MA.team.all().map(u => ({ value: u.id, label: u.name }))], v.userId || '', x => { v.userId = x || null; }), { hint: esc(t('memberHint')) }),
      ui.switch(v.active, x => { v.active = x; }, esc(t('active'))), err),
      actions: [{ label: MA.t('cancel'), kind: 'ghost' }, { label: MA.t('save'), kind: 'primary', run: async () => {
        addDate(); err.hidden = true;
        const { name: n, first, last, gap, daysOff, datesOff, active, userId } = v;
        try { await MA.hub.call(p ? 'PATCH' : 'POST', '/photographers' + (p ? '/' + p.id : ''), { name: n, first, last, gap, daysOff, datesOff, active, userId }); }
        catch (e) { err.textContent = e.message; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); return false; }
        MA.toast(esc(t('saved'))); await load();
      } }] });
  }

  const mod = {
    id: 'bookings', group: 'work', order: 40, icon: 'pl-shoot', perm: 'bookings', shortcut: 'g b', title: { en: 'Bookings', ar: 'الحجوزات', fa: 'رزروها' }, keywords: 'bookings photographer real estate shoot حجوزات مصور عقارات رزرو عکاس املاک', render,
    badge: () => { const n = waiting().length; return n ? { n, label: t('home', { n: MA.num(n), count: n }) } : null; },
    search(q) { const f = MA.fold(q).trim(); return !f ? [] : B.list.filter(b => [b.company, b.location, b.firstName + ' ' + b.lastName, b.ref, b.clientPhone, b.ownerPhone].some(s => MA.fold(s).includes(f))).slice(0, 8).map(b => ({ title: b.company, sub: [day(b.date), clock(b.time), t(b.status)].join(' · '), icon: 'pl-shoot', key: 'booking:' + b.id, run: () => open(b) })); },
  };
  MA.module(mod);
  /** For Home: one line when bookings wait for approval, else null. */
  MA.bookings = { homeLine() { const n = allowed() ? waiting().length : 0; return n ? h('a.bk-home', { href: '#/bookings', dataset: { fk: 'bookings' } }, h('span.hm-ti', { html: MA.icon('pl-shoot') }), h('b.grow', t('home', { n: MA.num(n), count: n })), h('span', { html: MA.icon('arrowRight') })) : null; } };
})();
