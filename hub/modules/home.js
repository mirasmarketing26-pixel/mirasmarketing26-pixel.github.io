/* MIRAS Hub: Home (#/home). What needs attention today: due today, late, waiting for a client; then this week, client progress and what the team did. */
(() => {
  'use strict';
  const MA = window.MA, h = MA.h, esc = MA.esc, ui = MA.ui, P = MA.plan;
  MA.i18n.add({
    en: {
      'hm.hi': 'Hello, {name}', 'hm.mine': 'Mine', 'hm.team': 'Whole team', 'hm.whose': 'Whose work', 'hm.today': 'Due today', 'hm.late': 'Late', 'hm.wait': 'Waiting for a client', 'hm.none.today': 'Nothing is due today.', 'hm.none.late': 'Nothing is late.', 'hm.week': 'Next 7 days', 'hm.none.week': 'Nothing is planned for the next 7 days.', 'hm.nodate': 'No date yet', 'hm.none.wait': 'No client has to answer now.',
      'hm.changes': 'Changes asked', 'hm.waiting': 'Waiting', 'hm.progress': 'Client progress', 'hm.none.progress': 'No open client projects.', 'hm.steps': '{done} of {n} steps', 'hm.due': 'Due {date}', 'hm.log': 'What the team did', 'hm.none.log': 'Nothing yet.', 'hm.all': 'See all', 'hm.failed': 'The clients could not load.', 'hm.nothing': 'Nothing is open to you yet', 'hm.nothingText': 'Ask the owner to choose what you can see.',
      'hm.old': { one: 'Your old Plan has 1 item in this browser', other: 'Your old Plan has {n} items in this browser' }, 'hm.oldText': 'Copy them here so the whole team sees them. The old Plan stays as it is.', 'hm.oldGo': 'Copy to the Hub', 'hm.oldNo': 'Not now', 'hm.oldDone': { one: '1 item copied.', other: '{n} items copied.' },
      'hm.start': 'Welcome to the Hub', 'hm.start1': 'Add your team', 'hm.start1t': 'Each person gets a link and chooses a password.', 'hm.start2': 'Add the first task', 'hm.start2t': 'Give it a person, a date and a color.', 'hm.start3': 'Add a client', 'hm.start3t': 'The client sees the progress on their own page.',
    },
    ar: {
      'hm.hi': 'أهلاً {name}', 'hm.mine': 'عملي', 'hm.team': 'كل الفريق', 'hm.whose': 'عمل من', 'hm.today': 'مستحق اليوم', 'hm.late': 'متأخر', 'hm.wait': 'بانتظار عميل', 'hm.none.today': 'لا شيء مستحق اليوم.', 'hm.none.late': 'لا شيء متأخر.', 'hm.week': 'الأيام السبعة القادمة', 'hm.none.week': 'لا شيء مخطط للأيام السبعة القادمة.', 'hm.nodate': 'بلا تاريخ بعد', 'hm.none.wait': 'لا ننتظر رد أي عميل الآن.',
      'hm.changes': 'طلب تعديلات', 'hm.waiting': 'بالانتظار', 'hm.progress': 'تقدّم العملاء', 'hm.none.progress': 'لا مشاريع مفتوحة للعملاء.', 'hm.steps': '{done} من {n} خطوات', 'hm.due': 'الموعد {date}', 'hm.log': 'ما أنجزه الفريق', 'hm.none.log': 'لا شيء بعد.', 'hm.all': 'عرض الكل', 'hm.failed': 'تعذّر تحميل العملاء.', 'hm.nothing': 'لا شيء متاح لك بعد', 'hm.nothingText': 'اطلب من المالك أن يحدد ما يمكنك رؤيته.',
      'hm.old': 'في هذا المتصفح عناصر من خطتك القديمة: {n}', 'hm.oldText': 'انسخها إلى هنا ليراها الفريق كله. تبقى الخطة القديمة كما هي.', 'hm.oldGo': 'انسخ إلى المركز', 'hm.oldNo': 'ليس الآن', 'hm.oldDone': 'العناصر المنسوخة: {n}.',
      'hm.start': 'أهلاً بك في المركز', 'hm.start1': 'أضف فريقك', 'hm.start1t': 'يصل كل شخص رابط ويختار كلمة مروره.', 'hm.start2': 'أضف أول مهمة', 'hm.start2t': 'حدّد لها شخصاً وتاريخاً ولوناً.', 'hm.start3': 'أضف عميلاً', 'hm.start3t': 'يرى العميل التقدّم في صفحته الخاصة.',
    },
    fa: {
      'hm.hi': 'سلام {name}', 'hm.mine': 'کارهای من', 'hm.team': 'همهٔ تیم', 'hm.whose': 'کار چه کسی', 'hm.today': 'موعد امروز', 'hm.late': 'عقب‌افتاده', 'hm.wait': 'منتظر مشتری', 'hm.none.today': 'امروز موعد کاری نیست.', 'hm.none.late': 'کار عقب‌افتاده‌ای نیست.', 'hm.week': '۷ روز آینده', 'hm.none.week': 'برای ۷ روز آینده برنامه‌ای نیست.', 'hm.nodate': 'هنوز بدون تاریخ', 'hm.none.wait': 'الان منتظر جواب هیچ مشتری‌ای نیستیم.',
      'hm.changes': 'درخواست اصلاح', 'hm.waiting': 'منتظر', 'hm.progress': 'پیشرفت مشتری‌ها', 'hm.none.progress': 'پروژهٔ بازی برای مشتری‌ها نیست.', 'hm.steps': '{done} از {n} مرحله', 'hm.due': 'موعد {date}', 'hm.log': 'کارهای تیم', 'hm.none.log': 'هنوز چیزی نیست.', 'hm.all': 'دیدن همه', 'hm.failed': 'مشتری‌ها بارگذاری نشدند.', 'hm.nothing': 'هنوز چیزی برای شما باز نیست', 'hm.nothingText': 'از مالک بخواهید انتخاب کند چه چیزهایی را ببینید.',
      'hm.old': 'برنامهٔ قدیمی شما در این مرورگر {n} مورد دارد', 'hm.oldText': 'آن‌ها را اینجا کپی کنید تا همهٔ تیم ببینند. برنامهٔ قدیمی دست نمی‌خورد.', 'hm.oldGo': 'کپی به هاب', 'hm.oldNo': 'الان نه', 'hm.oldDone': '{n} مورد کپی شد.',
      'hm.start': 'به هاب خوش آمدید', 'hm.start1': 'تیم خود را اضافه کنید', 'hm.start1t': 'هر نفر یک لینک می‌گیرد و رمز خودش را انتخاب می‌کند.', 'hm.start2': 'اولین کار را اضافه کنید', 'hm.start2t': 'برایش یک نفر، یک تاریخ و یک رنگ بگذارید.', 'hm.start3': 'یک مشتری اضافه کنید', 'hm.start3t': 'مشتری پیشرفت کار را در صفحهٔ خودش می‌بیند.',
    },
  });
  const t = (k, v) => MA.t('hm.' + k, v);
  let whose = null; // 'mine' | 'team'
  const CD = () => MA.clientsData;
  /** A client is known by the company; a person's name only when there is no company. */
  const nameOf = cid => { const c = CD().C.clients.find(x => x.id === cid); return c?.company || CD().clientName(cid); };

  function render(view) {
    whose ||= MA.db.get('home.whose', MA.can('plan.edit') ? 'team' : 'mine');
    const root = h('div.m-home'); view.append(root);
    const seg = ui.seg([{ value: 'team', label: t('team') }, { value: 'mine', label: t('mine') }], whose, v => { whose = v; MA.db.set('home.whose', v); draw(); }, { label: t('whose') });
    const body = h('div.hm-body');
    root.append(MA.mira(), ui.pageHead({ title: esc(t('hi', { name: '\u2068' + MA.team.me().name.split(/\s+/)[0] + '\u2069' })), sub: esc(MA.date(new Date(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Qatar' })), main: MA.newTaskBtn(), actions: MA.can(['schedule', 'tasks']) ? [seg] : [] }), body);
    let queued = false; const draw = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; if (body.isConnected) paint(body); }); };
    for (const e of ['plan', 'team', 'clients.loaded', 'bookings']) MA.onView(e, draw);
    paint(body);
  }
  const card = (title, kids, { count, href, tone, cls = '' } = {}) => h('section.hm-card', { class: cls || null, dataset: { tone } }, h('header', h('h2.h4', title), count ? h('span.hb-n', MA.num(count)) : null, href ? h('a.hm-all', { href }, t('all')) : null), kids);
  const none = text => h('p.hb-none', text);
  function paint(body) {
    const fk = document.activeElement?.closest?.('[data-fk]')?.dataset.fk;
    const today = P.today(), end = MA.addDays(today, 7), mine = whose === 'mine', open = P.list({ person: mine ? 'me' : '' }).filter(it => P.stageOf(it) !== 'done');
    const late = open.filter(it => P.isOverdue(it)), now = open.filter(it => P.dueOf(it) === today), week = open.filter(it => { const d = P.dueOf(it); return d > today && d <= end; }), undated = open.filter(it => !P.dueOf(it));
    const C = CD()?.C, waits = C?.ready ? CD().reviewItems() : [], changes = waits.filter(x => x.status === 'changes'), waiting = waits.filter(x => x.status === 'in_review');
    body.innerHTML = '';
    if (!MA.hub.me?.can?.length) { body.append(ui.empty({ title: esc(t('nothing')), text: esc(t('nothingText')), icon: 'lock' })); return; }
    const plan = MA.can(['schedule', 'tasks']), sched = MA.can('schedule'), appr = MA.can('approvals');
    offer(body);
    if (!P.list().length && C?.ready && !C.clients.length && MA.can('plan.edit')) body.append(start());
    const books = MA.bookings?.homeLine(); if (books) body.append(books); // bookings waiting for approval
    const tile = (n, label, icon, tone, go) => h('button.hm-tile', { type: 'button', dataset: { tone: n ? tone : '', fk: 'tile:' + label }, onclick: go }, h('span.hm-ti', { html: MA.icon(icon) }), h('b', MA.num(n)), h('span', label));
    const to = id => () => { const el = document.getElementById(id); el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); };
    if (plan || appr) body.append(h('div.hm-tiles', plan ? tile(now.length, t('today'), 'clock', 'info', to('hm-today')) : null, plan ? tile(late.length, t('late'), 'warn', 'bad', to('hm-late')) : null, appr ? tile(waiting.length, t('wait'), 'user', 'warn', () => MA.go('#/clients/approvals')) : null));
    const rows = list => h('div.hb-rows', list.slice(0, 12).map(it => MA.itemRow(it, { people: !mine || it.assignees.length > 1, stage: true })));
    const left = h('div.hm-col'), right = h('div.hm-col');
    if (plan) {
    if (late.length) left.append(card(t('late'), rows(late), { count: late.length, tone: 'bad', href: late.length > 12 ? (sched ? '#/schedule?view=list&f=overdue' + (mine ? '&mine=1' : '') : '#/tasks') : null }));
    left.append(card(t('today'), now.length ? rows(now) : none(t('none.today')), { count: now.length }));
    left.append(card(t('week'), week.length ? rows(week) : none(t('none.week')), { count: week.length, href: sched ? '#/schedule' : '#/tasks' }));
    if (undated.length) left.append(card(t('nodate'), rows(undated), { count: undated.length, href: MA.can('tasks') ? '#/tasks' : null }));
    if (late.length) left.children[0].id = 'hm-late';
    left.children[late.length ? 1 : 0].id = 'hm-today';
    }
    // clients
    const answer = [...changes, ...waiting];
    if (appr) right.append(card(t('wait'), !C || (!C.ready && !C.failed) ? h('div.skel', { style: 'height:60px' }) : C.failed && !C.ready ? none(t('failed')) : answer.length ? h('div.hm-lines', answer.slice(0, 8).map(x => h('a.hm-line', { href: CD().linkTo(x.p) }, h('span.grow', h('b', { dir: 'auto' }, x.d.title), h('span.small.muted', { dir: 'auto' }, nameOf(x.p.clientId) + ' · ' + MA.ago(new Date(x.since)))), ui.badge(t(x.status === 'changes' ? 'changes' : 'waiting'), x.status === 'changes' ? 'bad' : 'warn')))) : none(t('none.wait')), { count: answer.length, href: answer.length > 8 ? '#/clients/approvals' : null }));
    const ps = C?.ready ? C.projects.filter(p => p.status !== 'done').sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'))) : [];
    if (C?.ready && MA.can('projects')) right.append(card(t('progress'), ps.length ? h('div.hm-lines', ps.slice(0, 8).map(p => { const n = p.steps.length, d = CD().doneSteps(p), pct = n ? Math.round(d / n * 100) : 0;
      return h('a.hm-line.col', { href: CD().linkTo(p) }, h('span.row.between', h('b', { dir: 'auto' }, nameOf(p.clientId)), h('span.small', MA.pct(pct / 100))), h('span.small.muted', { dir: 'auto' }, p.title), h('span.hm-meter', { role: 'img', 'aria-label': t('steps', { done: MA.num(d), n: MA.num(n) }) }, h('i', { style: `width:${pct}%` })), h('span.row.between.small.muted', h('span', t('steps', { done: MA.num(d), n: MA.num(n) })), p.dueDate ? h('span', t('due', { date: P.shortDate(p.dueDate.slice(0, 10)) })) : null)); })) : none(t('none.progress')), { count: ps.length, href: '#/clients/projects' }));
    const log = MA.hub.log.slice(0, 12);
    if (plan) right.append(card(t('log'), log.length ? h('ul.pl-log', log.map(l => h('li', h('button.hm-log', { type: 'button', dataset: { fk: 'log:' + l.id }, onclick: () => MA.openItem(l.itemId) }, h('span', { dir: 'auto' }, P.logLine(l)), h('b', { dir: 'auto' }, l.title)), h('span.tiny.faint', MA.ago(l.createdAt))))) : none(t('none.log'))));
    if (left.childElementCount || right.childElementCount) body.append(h('div.hm-grid', { class: left.childElementCount && right.childElementCount ? null : 'one' }, left.childElementCount ? left : null, right.childElementCount ? right : null));
    if (!plan && !appr && !MA.can('projects')) { const first = document.querySelector('#nav .nav-item:not([href="#/home"])'); if (first) body.append(ui.btn(first.querySelector('.name').textContent, { href: first.getAttribute('href'), kind: 'primary', icon: 'arrowRight' })); }
    if (fk) body.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
  }

  /** The Plan used to live in one browser, in the admin. Offer to bring it here. */
  let later = false;
  function offer(body) {
    const n = MA.can('plan.edit') && !later ? MA.hub.oldPlan().length : 0; if (!n) return;
    const go = ui.btn(t('oldGo'), { kind: 'primary', icon: 'copy', onclick: async () => {
      go.disabled = true;
      try { const k = await MA.hub.copyOldPlan(); MA.toast(esc(t('oldDone', { n: MA.num(k), count: k }))); } catch (e) { MA.toast(esc(e.message), { tone: 'bad' }); go.disabled = false; }
    } });
    body.append(h('section.hm-offer', h('div.grow', h('b', t('old', { n: MA.num(n), count: n })), h('p.muted', t('oldText'))), go, ui.btn(t('oldNo'), { kind: 'ghost', onclick: () => { later = true; paint(body); } })));
  }
  const start = () => h('section.hm-card.hm-start', h('h2.h3', t('start')), h('div.hm-steps', [['team', 'start1', () => MA.go('#/team?add=1')], ['board', 'start2', () => MA.planForm(null)], ['user', 'start3', () => MA.go('#/clients')]].map(([icon, k, run]) => h('button.hm-step', { type: 'button', onclick: run }, h('span.hm-ti', { html: MA.icon(icon) }), h('b', t(k)), h('span.muted', t(k + 't'))))));

  MA.module({ id: 'home', group: 'work', order: 10, icon: 'grid', shortcut: 'g h', title: { en: 'Home', ar: 'الرئيسية', fa: 'خانه' }, keywords: 'home today late الرئيسية اليوم خانه امروز', render });
})();
