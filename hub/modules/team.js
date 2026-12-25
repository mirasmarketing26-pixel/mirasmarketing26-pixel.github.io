/* MIRAS Hub: Team (#/team): who is working on what, and who has too much. #/team/<id>: one person, their work and their details.
   Owners and managers add people here; an owner ticks which pages and clients each person sees (the server enforces it: access.php). A new person gets a one-use link (7 days) and chooses a password; nobody else ever sees it. The Hub sends no emails: whoever adds a person sends them the link. */
(() => {
  'use strict';
  const MA = window.MA, h = MA.h, esc = MA.esc, ui = MA.ui, P = MA.plan;
  MA.i18n.add({
    en: {
      'tm.add': 'Add a person', 'tm.name': 'Name', 'tm.email': 'Username or email', 'tm.title': 'Job title', 'tm.titlePh': 'Designer, editor…', 'tm.role': 'Role', 'tm.color': 'Color',
      'tm.r.owner': 'Sees and changes everything, and adds managers and owners.', 'tm.r.manager': 'Changes the work and clients they can see, and adds team members.', 'tm.r.member': 'Sees only what you tick here. Changes only their own tasks. Never sees client phone numbers or codes.', 'tm.r.memberM': 'Changes only their own tasks. Never sees client phone numbers or codes.',
      'tm.a.pages': 'What can they open?', 'tm.a.clients': 'Which clients?', 'tm.a.all': 'All clients', 'tm.a.hint': 'Tick a category to include every client in it, also new ones. Or tick single clients.', 'tm.a.none': 'No access yet. This person sees nothing until you tick something.', 'tm.a.noPages': 'Tick at least one page, or this person sees nothing.', 'tm.a.noClients': 'No clients ticked. This person sees only tasks you give them.', 'tm.a.owner': 'This person sees nothing until an owner chooses what they can open.', 'tm.a.noCat': 'No category', 'tm.a.badge': 'No access yet', 'tm.a.sees': 'Can open: {pages}', 'tm.a.of': 'Clients: {clients}', 'tm.a.nobody': 'none', 'tm.a.fail': 'The clients could not load. Close this window and try again.',
      'tm.s.schedule': 'Schedule', 'tm.s.tasks': 'Tasks', 'tm.s.clients': 'Client details', 'tm.s.projects': 'Projects', 'tm.s.approvals': 'Client reviews', 'tm.s.messages': 'Client messages', 'tm.s.numbers': 'Numbers', 'tm.s.bookings': 'Bookings', 'tm.s.team': 'Team',
      'tm.open': 'Open', 'tm.week': 'Next 7 days', 'tm.late': 'Late', 'tm.now': 'Working on now', 'tm.nothing': 'Nothing started.', 'tm.busy': 'Has a lot', 'tm.free': 'Has room', 'tm.hint': '“Has a lot” means much more work due in the next 7 days than the others, with late work counted too.', 'tm.wait': 'Has not joined yet', 'tm.linkOver': 'The link has expired', 'tm.noOne': 'Nobody has these yet', 'tm.see': 'See them',
      'tm.link': 'Link for {name}', 'tm.linkText': 'Send this link to {name} yourself, for example on WhatsApp. It works once, for 7 days. {name} chooses a password and is in.', 'tm.copy': 'Copy link', 'tm.copied': 'Link copied.', 'tm.newLink': 'New link', 'tm.newLinkText': 'Make a new link for {name}? They choose a new password with it. The old password works until then.', 'tm.make': 'Make the link',
      'tm.edit': 'Edit details', 'tm.remove': 'Remove from the team', 'tm.removeQ': 'Remove {name}?', 'tm.removeText': 'They can’t sign in any more, starting now. Their name stays on old work. You can add them again later.', 'tm.removed': '{name} was removed.', 'tm.saved': 'Saved.', 'tm.gone': 'This person is not in the team', 'tm.back': 'Back to Team', 'tm.seen': 'Last here {when}', 'tm.never': 'Not here yet', 'tm.work': 'Open work', 'tm.noWork': 'No open work.', 'tm.give': 'Give a task', 'tm.finished': 'Finished in the last 30 days: {n}', 'tm.you': 'You',
    },
    ar: {
      'tm.add': 'أضف شخصاً', 'tm.name': 'الاسم', 'tm.email': 'اسم المستخدم أو البريد الإلكتروني', 'tm.title': 'المسمى الوظيفي', 'tm.titlePh': 'مصمم، محرر…', 'tm.role': 'الدور', 'tm.color': 'اللون',
      'tm.r.owner': 'يرى كل شيء ويغيّره، ويضيف المديرين والمالكين.', 'tm.r.manager': 'يغيّر العمل والعملاء المتاحين له، ويضيف أعضاء الفريق.', 'tm.r.member': 'يرى فقط ما تحدده هنا، ويغيّر مهامه فقط. لا يرى أرقام هواتف العملاء ولا رموزهم.', 'tm.r.memberM': 'يغيّر مهامه فقط. لا يرى أرقام هواتف العملاء ولا رموزهم.',
      'tm.a.pages': 'ما الذي يمكنه فتحه؟', 'tm.a.clients': 'أي عملاء؟', 'tm.a.all': 'كل العملاء', 'tm.a.hint': 'حدّد فئة لتشمل كل عملائها، ومن يُضاف إليها لاحقاً. أو حدّد عملاء بعينهم.', 'tm.a.none': 'لا وصول بعد. لن يرى هذا الشخص شيئاً حتى تحدد شيئاً.', 'tm.a.noPages': 'حدّد صفحة واحدة على الأقل، وإلا فلن يرى هذا الشخص شيئاً.', 'tm.a.noClients': 'لم تحدد أي عميل. سيرى هذا الشخص فقط المهام التي تكلّفه بها.', 'tm.a.owner': 'لن يرى هذا الشخص شيئاً حتى يحدد المالك ما يمكنه فتحه.', 'tm.a.noCat': 'بلا فئة', 'tm.a.badge': 'لا وصول بعد', 'tm.a.sees': 'يمكنه فتح: {pages}', 'tm.a.of': 'العملاء: {clients}', 'tm.a.nobody': 'لا أحد', 'tm.a.fail': 'تعذّر تحميل العملاء. أغلق هذه النافذة وحاول مجدداً.',
      'tm.s.schedule': 'الجدول', 'tm.s.tasks': 'المهام', 'tm.s.clients': 'بيانات العملاء', 'tm.s.projects': 'المشاريع', 'tm.s.approvals': 'مراجعات العملاء', 'tm.s.messages': 'رسائل العملاء', 'tm.s.numbers': 'الأرقام', 'tm.s.bookings': 'الحجوزات', 'tm.s.team': 'الفريق',
      'tm.open': 'مفتوح', 'tm.week': 'الأيام السبعة القادمة', 'tm.late': 'متأخر', 'tm.now': 'يعمل الآن على', 'tm.nothing': 'لم يبدأ شيئاً.', 'tm.busy': 'لديه الكثير', 'tm.free': 'لديه متسع', 'tm.hint': '«لديه الكثير» تعني أن عمله في الأيام السبعة القادمة، مع المتأخر، أكثر بكثير من غيره.', 'tm.wait': 'لم ينضم بعد', 'tm.linkOver': 'انتهت صلاحية الرابط', 'tm.noOne': 'مهام بلا مكلّف', 'tm.see': 'اعرضها',
      'tm.link': 'رابط {name}', 'tm.linkText': 'أرسل هذا الرابط إلى {name} بنفسك، عبر واتساب مثلاً. يعمل مرة واحدة خلال ٧ أيام، ومنه تُختار كلمة المرور.', 'tm.copy': 'نسخ الرابط', 'tm.copied': 'نُسخ الرابط.', 'tm.newLink': 'رابط جديد', 'tm.newLinkText': 'إنشاء رابط جديد لـ{name}؟ تُختار به كلمة مرور جديدة، وتبقى القديمة صالحة حتى ذلك الحين.', 'tm.make': 'أنشئ الرابط',
      'tm.edit': 'تعديل البيانات', 'tm.remove': 'إزالة من الفريق', 'tm.removeQ': 'إزالة {name}؟', 'tm.removeText': 'لن يمكنه تسجيل الدخول من الآن. يبقى اسمه على الأعمال القديمة، ويمكنك إضافته لاحقاً.', 'tm.removed': 'أُزيل {name}.', 'tm.saved': 'حُفظ.', 'tm.gone': 'هذا الشخص ليس في الفريق', 'tm.back': 'العودة إلى الفريق', 'tm.seen': 'آخر حضور {when}', 'tm.never': 'لم يحضر بعد', 'tm.work': 'العمل المفتوح', 'tm.noWork': 'لا عمل مفتوح.', 'tm.give': 'كلّفه بمهمة', 'tm.finished': 'أُنجز في آخر ٣٠ يوماً: {n}', 'tm.you': 'أنت',
    },
    fa: {
      'tm.add': 'افزودن شخص', 'tm.name': 'نام', 'tm.email': 'نام کاربری یا ایمیل', 'tm.title': 'سمت', 'tm.titlePh': 'طراح، تدوینگر…', 'tm.role': 'نقش', 'tm.color': 'رنگ',
      'tm.r.owner': 'همه‌چیز را می‌بیند و تغییر می‌دهد، و مدیر و مالک اضافه می‌کند.', 'tm.r.manager': 'کارها و مشتری‌هایی را که می‌بیند تغییر می‌دهد، و عضو تیم اضافه می‌کند.', 'tm.r.member': 'فقط آنچه اینجا تیک می‌زنید را می‌بیند. فقط کارهای خودش را تغییر می‌دهد. شماره تلفن و رمز مشتری‌ها را هرگز نمی‌بیند.', 'tm.r.memberM': 'فقط کارهای خودش را تغییر می‌دهد. شماره تلفن و رمز مشتری‌ها را هرگز نمی‌بیند.',
      'tm.a.pages': 'چه صفحه‌هایی را باز کند؟', 'tm.a.clients': 'کدام مشتری‌ها؟', 'tm.a.all': 'همهٔ مشتری‌ها', 'tm.a.hint': 'با تیک زدن یک دسته، همهٔ مشتری‌های آن اضافه می‌شوند، حتی مشتری‌های جدید. یا مشتری‌ها را تک‌تک تیک بزنید.', 'tm.a.none': 'هنوز دسترسی ندارد. تا چیزی را تیک نزنید، این شخص چیزی نمی‌بیند.', 'tm.a.noPages': 'دست‌کم یک صفحه را تیک بزنید، وگرنه این شخص چیزی نمی‌بیند.', 'tm.a.noClients': 'هیچ مشتری‌ای تیک نخورده. این شخص فقط کارهایی را می‌بیند که به او می‌سپارید.', 'tm.a.owner': 'تا مالک انتخاب نکند چه چیزهایی را باز کند، این شخص چیزی نمی‌بیند.', 'tm.a.noCat': 'بدون دسته', 'tm.a.badge': 'هنوز بدون دسترسی', 'tm.a.sees': 'می‌تواند باز کند: {pages}', 'tm.a.of': 'مشتری‌ها: {clients}', 'tm.a.nobody': 'هیچ‌کدام', 'tm.a.fail': 'مشتری‌ها بارگذاری نشدند. این پنجره را ببندید و دوباره تلاش کنید.',
      'tm.s.schedule': 'برنامه', 'tm.s.tasks': 'کارها', 'tm.s.clients': 'مشخصات مشتری‌ها', 'tm.s.projects': 'پروژه‌ها', 'tm.s.approvals': 'تأییدهای مشتری', 'tm.s.messages': 'پیام‌های مشتری', 'tm.s.numbers': 'آمار', 'tm.s.bookings': 'رزروها', 'tm.s.team': 'تیم',
      'tm.open': 'باز', 'tm.week': '۷ روز آینده', 'tm.late': 'عقب‌افتاده', 'tm.now': 'الان مشغول', 'tm.nothing': 'کاری شروع نشده.', 'tm.busy': 'سرش شلوغ است', 'tm.free': 'وقت دارد', 'tm.hint': '«سرش شلوغ است» یعنی کارهای ۷ روز آینده‌اش، همراه با کارهای عقب‌افتاده، خیلی بیشتر از بقیه است.', 'tm.wait': 'هنوز وارد نشده', 'tm.linkOver': 'لینک منقضی شده', 'tm.noOne': 'کارهای بدون مسئول', 'tm.see': 'دیدن آن‌ها',
      'tm.link': 'لینک {name}', 'tm.linkText': 'این لینک را خودتان برای {name} بفرستید، مثلاً در واتس‌اپ. یک بار و تا ۷ روز کار می‌کند. {name} یک رمز انتخاب می‌کند و وارد می‌شود.', 'tm.copy': 'کپی لینک', 'tm.copied': 'لینک کپی شد.', 'tm.newLink': 'لینک جدید', 'tm.newLinkText': 'برای {name} لینک جدید ساخته شود؟ با آن رمز جدید انتخاب می‌کند. تا آن وقت رمز قبلی کار می‌کند.', 'tm.make': 'ساختن لینک',
      'tm.edit': 'ویرایش مشخصات', 'tm.remove': 'حذف از تیم', 'tm.removeQ': '{name} حذف شود؟', 'tm.removeText': 'از همین الان دیگر نمی‌تواند وارد شود. نامش روی کارهای قدیمی می‌ماند. بعداً می‌توانید دوباره اضافه‌اش کنید.', 'tm.removed': '{name} حذف شد.', 'tm.saved': 'ذخیره شد.', 'tm.gone': 'این شخص در تیم نیست', 'tm.back': 'بازگشت به تیم', 'tm.seen': 'آخرین حضور: {when}', 'tm.never': 'هنوز نیامده', 'tm.work': 'کارهای باز', 'tm.noWork': 'کار بازی نیست.', 'tm.give': 'سپردن کار', 'tm.finished': 'تمام‌شده در ۳۰ روز گذشته: {n}', 'tm.you': 'شما',
    },
  });
  const t = (k, v) => MA.t('tm.' + k, v), iso = s => '\u2068' + s + '\u2069';
  const COLORS = ['#2B3BF0', '#B8360A', '#0F7A55', '#7A3FC2', '#0E7490', '#B4235A', '#8A5A00', '#4B5563'];
  const isOwner = () => MA.role() === 'owner', canManage = u => isOwner() || (MA.can('team.manage') && u.role === 'member');
  const joinLink = token => `${location.origin}/hub/#join=${token}`;

  /** What one person has now. load = late + due in the next 7 days. */
  function work(id) {
    const today = P.today(), end = MA.addDays(today, 7), all = P.list({ person: id }), open = all.filter(it => P.stageOf(it) !== 'done');
    const late = open.filter(it => P.isOverdue(it)), week = open.filter(it => { const d = P.dueOf(it); return d && d >= today && d <= end; }), since = new Date(Date.now() - 30 * 864e5).toISOString();
    return { open, late, week, now: open.filter(it => P.stageOf(it) === 'working'), load: late.length + week.length, finished: all.filter(it => P.stageOf(it) === 'done' && it.statusAt > since).length };
  }

  /* ================= everyone ================= */
  function render(view, ctx) {
    const root = h('div.m-team'); view.append(root);
    const id = ctx.sub[0]; let queued = false;
    const draw = () => { root.innerHTML = ''; id ? person(root, id) : everyone(root); };
    const again = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; if (root.isConnected) { const fk = document.activeElement?.closest?.('[data-fk]')?.dataset.fk; draw(); if (fk) root.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true }); } }); };
    MA.onView('plan', again); MA.onView('team', again);
    draw();
    if (ctx.query.has('add')) { MA.setQuery({ add: null }); if (MA.can('team.manage')) setTimeout(() => personDialog(null), 30); }
  }
  function everyone(root) {
    const people = MA.team.all().map(u => ({ u, w: work(u.id) })), avg = people.reduce((n, x) => n + x.w.load, 0) / (people.length || 1), max = Math.max(1, ...people.map(x => x.w.load));
    root.append(ui.pageHead({ title: esc(MA.L(mod.title)), actions: MA.can('team.manage') ? [ui.btn(t('add'), { icon: 'plus', kind: 'primary', onclick: () => personDialog(null) })] : [] }));
    const loose = P.list().filter(it => !it.assignees.some(a => MA.team.get(a)?.active) && P.stageOf(it) !== 'done').length;
    if (loose) root.append(h('div.hm-offer', h('b.grow', `${t('noOne')}: ${MA.num(loose)}`), ui.btn(t('see'), { size: 'sm', onclick: () => MA.showTasks('none') })));
    root.append(h('div.tm-grid', people.map(({ u, w }) => {
      const busy = people.length > 1 && w.load >= 5 && w.load >= avg * 1.5, num = (n, label, tone) => h('span.tm-num', { dataset: { tone: n ? tone : '' } }, h('b', MA.num(n)), h('span', label));
      const c = h('article.tm-card', { class: busy ? 'busy' : null },
        h('header', ui.avatar(u), h('div.grow', h('a.tm-name', { href: '#/team/' + u.id, dataset: { fk: 'p:' + u.id }, dir: 'auto' }, u.name), h('span.small.muted', { dir: 'auto' }, [u.id === MA.team.me().id ? t('you') : '', u.title || MA.t('role.' + u.role)].filter(Boolean).join(' · '))),
          isEmpty(u) ? ui.badge(t('a.badge'), 'warn') : !u.joined ? ui.badge(t(u.linkOpen === false ? 'linkOver' : 'wait'), 'warn') : busy ? ui.badge(t('busy'), 'bad') : null),
        h('div.tm-nums', num(w.late.length, t('late'), 'bad'), num(w.week.length, t('week')), num(w.open.length, t('open'))),
        h('span.hm-meter', { 'aria-hidden': 'true', dataset: { tone: busy ? 'bad' : '' } }, h('i', { style: `width:${Math.round(w.load / max * 100)}%` })),
        h('div.tm-now', h('span.label', t('now')), w.now.length ? w.now.slice(0, 3).map(it => h('button.tm-it', { type: 'button', dataset: { pri: it.priority, fk: `n:${u.id}:${it.id}` }, dir: 'auto', onclick: () => MA.openItem(it.id) }, h('span.pl-dot', { dataset: { pri: it.priority } }), h('span', it.title))) : h('span.small.muted', t('nothing'))));
      return c;
    })));
    if (people.length > 1) root.append(h('p.hint', t('hint')));
  }

  /* ================= one person ================= */
  function person(root, id) {
    const u = MA.team.get(id);
    if (!u?.active) { root.append(ui.empty({ title: esc(t('gone')), icon: 'user', actions: [ui.btn(t('back'), { href: '#/team' })] })); return; }
    MA.setCrumbs([{ label: u.name }]);
    const me = u.id === MA.team.me().id, w = work(id), acts = [];
    if (MA.can('plan.edit')) acts.push(ui.btn(t('give'), { icon: 'plus', kind: 'primary', onclick: () => MA.planForm(null, { assignees: [u.id] }) }));
    if (me || canManage(u)) acts.push(ui.btn(t('edit'), { icon: 'edit', onclick: () => personDialog(u) }));
    if (!me && canManage(u)) acts.push(ui.iconBtn('more', { tip: MA.t('plan.itemMenu', { name: u.name }), menu: true, onclick: e => ui.menu(e.currentTarget, [{ label: t('newLink'), icon: 'link', run: () => newLink(u) }, '-', { label: t('remove'), icon: 'trash', danger: true, run: () => remove(u) }], { align: 'end', label: u.name }) }));
    const facts = [MA.t('role.' + u.role), u.title, u.email, !u.joined ? t('wait') : u.lastSeen ? t('seen', { when: MA.ago(u.lastSeen) }) : ''].filter(Boolean);
    root.append(h('header.tm-head', ui.avatar(u, 'lg'), h('div.grow', h('h1.h1', { dir: 'auto' }, u.name), h('p.muted', facts.map((f, i) => [i ? ' · ' : '', h('bdi', f)]))), h('div.row', acts)));
    if (isOwner() && u.role !== 'owner') root.append(accessLine(u));
    root.append(h('section.hm-card', h('header', h('h2.h4', t('work')), w.open.length ? h('span.hb-n', MA.num(w.open.length)) : null), w.open.length ? h('div.hb-rows', [...w.late, ...w.open.filter(it => !w.late.includes(it))].map(it => MA.itemRow(it, { stage: true, people: it.assignees.length > 1 }))) : h('p.hb-none', t('noWork'))));
    root.append(h('p.hint', t('finished', { n: MA.num(w.finished) })));
  }

  /* ================= what a person may see ================= */
  const cats = () => MA.hub.categories || [], clientLabel = c => c.company || c.name || '';
  /** What is stored, or what "not set" means: a manager opens everything, a member from before opens all but Bookings. */
  const accessOf = u => u.access || { sections: MA.SECTIONS.filter(s => u.role !== 'member' || s !== 'bookings'), categories: ['*'], clients: [] };
  const isEmpty = u => u.role !== 'owner' && 'access' in u && !accessOf(u).sections.length;
  const EMPTY = { sections: [], categories: [], clients: [] };
  /** The ticks: pages, then clients by category. A category has three states: ticked (also covers clients added later), partly, empty. */
  function accessPicker(start) {
    let secs, all, cat, one, clients = null;
    const set = a => { secs = new Set(a.sections); all = a.categories.includes('*'); cat = new Set(a.categories.filter(id => cats().some(x => x.id === id))); one = new Set(a.clients); };
    set(start);
    const note = h('p.tm-none', { role: 'status' }), secBox = h('div.tm-secs', { role: 'group', 'aria-label': t('a.pages') }), cliBox = h('div.tm-cls', { role: 'group', 'aria-label': t('a.clients') });
    const ck = (key, label, on, part, change, extra) => { const i = h('input.check', { type: 'checkbox', checked: on, dataset: { fk: key }, onchange: () => { change(i.checked); draw(); } }); i.indeterminate = part; return h('label.tm-ck', i, label, extra); };
    const inCat = id => clients.filter(c => (cats().some(x => x.id === c.categoryId) ? c.categoryId : '') === id);
    const has = c => all || cat.has(c.categoryId) || one.has(c.id);
    /** Before one client is unticked, "all" or its category becomes a list of single ticks. */
    const split = id => { if (all) { all = false; cats().forEach(x => cat.add(x.id)); inCat('').forEach(c => one.add(c.id)); } if (id && cat.delete(id)) inCat(id).forEach(c => one.add(c.id)); };
    function draw() {
      const fk = document.activeElement?.dataset?.fk;
      secBox.replaceChildren(...MA.SECTIONS.map(s => ck('s:' + s, h('span', t('s.' + s)), secs.has(s), false, on => on ? secs.add(s) : secs.delete(s))));
      const nobody = !all && !cat.size && !one.size, msg = !secs.size ? (nobody ? 'a.none' : 'a.noPages') : nobody && [...secs].some(s => s !== 'team') ? 'a.noClients' : '';
      note.hidden = !msg; note.replaceChildren(MA.iconEl('info', 'sm'), h('span', msg ? t(msg) : ''));
      if (clients) {
        const groups = [...cats().map(x => ({ id: x.id, name: MA.L(x.name) })), { id: '', name: t('a.noCat') }].map(g => ({ ...g, list: inCat(g.id) })).filter(g => g.id || g.list.length);
        cliBox.replaceChildren(h('div.tm-all', ck('all', h('b', t('a.all')), all, !all && (cat.size > 0 || one.size > 0), on => { all = on; cat.clear(); one.clear(); })),
          ...groups.map(g => { const n = g.list.filter(has).length, on = all || (g.id ? cat.has(g.id) : n > 0 && n === g.list.length);
            return h('div.tm-cat', ck('c:' + g.id, h('b', { dir: 'auto' }, g.name), on, !on && n > 0, v => { split(''); g.list.forEach(c => one.delete(c.id)); if (g.id) v ? cat.add(g.id) : cat.delete(g.id); else if (v) g.list.forEach(c => one.add(c.id)); }, h('span.hb-n', MA.num(g.list.length))),
              g.list.length ? h('div.tm-kids', g.list.map(c => ck('o:' + c.id, h('span', { dir: 'auto' }, clientLabel(c)), has(c), false, v => { if (v) one.add(c.id); else { split(g.id); one.delete(c.id); } }))) : null); }));
      }
      if (fk) el.querySelector(`[data-fk="${CSS.escape(fk)}"]`)?.focus({ preventScroll: true });
    }
    const el = h('div.tm-acc', note, h('div', h('h3.h4', t('a.pages')), secBox), h('div', h('h3.h4', t('a.clients')), h('p.hint', t('a.hint')), cliBox));
    cliBox.append(h('div.skel', { style: 'height:60px' }));
    window.PortalAPI.admin.listClients().then(list => { clients = [...list].sort((a, b) => clientLabel(a).localeCompare(clientLabel(b), MA.locale())); one.forEach(id => { if (!clients.some(c => c.id === id)) one.delete(id); }); draw(); }, () => cliBox.replaceChildren(h('p.err', t('a.fail'))));
    draw();
    return { el, reset: a => { set(a); draw(); }, value: () => ({ sections: MA.SECTIONS.filter(s => secs.has(s)), categories: all ? ['*'] : [...cat], clients: all ? [] : [...one] }) };
  }
  /** One line for the person's page: the pages and the clients they have. */
  function accessLine(u) {
    const a = accessOf(u), list = MA.clientsData?.C.clients || [];
    const pages = a.sections.map(s => t('s.' + s)), who = a.categories.includes('*') ? [t('a.all')] : [...cats().filter(x => a.categories.includes(x.id)).map(x => MA.L(x.name)), ...list.filter(c => a.clients.includes(c.id)).map(clientLabel)];
    if (!pages.length) return h('p.tm-none.tm-sees', MA.iconEl('info', 'sm'), h('span', t('a.none')));
    const join = x => x.map(iso).join(MA.isRTL() ? '، ' : ', ');
    return h('p.muted.tm-sees', t('a.sees', { pages: join(pages) }), h('br'), t('a.of', { clients: who.length ? join(who) : t('a.nobody') }));
  }

  /* ================= adding and changing people ================= */
  /** Add (u = null) or change a person. You may change your own name, job title and color; an owner also changes roles. */
  function personDialog(u) {
    const me = u && u.id === MA.team.me().id, name = h('input.input', { value: u?.name || '', maxlength: 80, autocomplete: 'off', dir: 'auto' }), email = h('input.input', { type: 'text', autocapitalize: 'none', spellcheck: 'false', maxlength: 200, autocomplete: 'off', dir: 'ltr' }), title = h('input.input', { value: u?.title || '', maxlength: 80, placeholder: t('titlePh'), dir: 'auto' });
    let role = u?.role || 'member', color = u?.color || '';
    const roles = !u ? (isOwner() ? ['member', 'manager', 'owner'] : ['member']) : isOwner() ? ['member', 'manager', 'owner'] : [];
    // the owner ticks what this person sees; a new member starts with nothing, a manager with everything
    const full = { sections: [...MA.SECTIONS], categories: ['*'], clients: [] }, startOf = r => u && r === u.role ? accessOf(u) : r === 'member' ? EMPTY : full;
    const picker = isOwner() ? accessPicker(startOf(role)) : null, first = picker && JSON.stringify(picker.value());
    const roleText = r => t('r.' + (r === 'member' && !isOwner() ? 'memberM' : r));
    const say = h('p.hint', roleText(role)), roleSel = ui.select(roles.map(r => ({ value: r, label: MA.t('role.' + r) })), role, v => { role = v; say.textContent = roleText(v); if (picker) { picker.el.hidden = v === 'owner'; picker.reset(startOf(v)); } });
    if (picker) picker.el.hidden = role === 'owner';
    /** What to send: null = a manager with everything. */
    const accessNow = () => { const a = picker.value(); return role === 'manager' && a.sections.length === MA.SECTIONS.length && a.categories.includes('*') ? null : a; };
    const swatches = h('div.tm-colors', { role: 'group', 'aria-label': t('color') }, COLORS.map((c, i) => h('button', { type: 'button', style: `background:${c}`, 'aria-label': `${t('color')} ${MA.num(i + 1)}`, 'aria-pressed': String(c === color), onclick: e => { color = c; swatches.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } })));
    const err = h('p.err', { role: 'alert', hidden: true });
    ui.modal({
      title: esc(u ? t('edit') : t('add')), initial: () => name,
      body: h('div.stack', ui.field(esc(t('name')), name), u ? null : ui.field(esc(t('email')), email), ui.field(esc(t('title')), title), roles.length ? h('div', ui.field(esc(t('role')), roleSel), say) : null, u ? h('div', h('p.label', t('color')), swatches) : null, picker ? picker.el : !u ? h('p.tm-none', MA.iconEl('info', 'sm'), h('span', t('a.owner'))) : null, err),
      actions: [{ label: MA.t('cancel'), kind: 'ghost' }, { label: u ? MA.t('save') : t('make'), kind: 'primary', run: async () => {
        err.hidden = true;
        try {
          if (!u) { const r = await MA.hub.call('POST', '/users', { name: name.value, email: email.value, title: title.value, role, ...(picker && role !== 'owner' ? { access: accessNow() } : {}) }); await MA.hub.refresh().catch(() => {}); setTimeout(() => showLink(r.user.name, r.token), 60); return; }
          const patch = {}; if (name.value.trim() !== u.name) patch.name = name.value; if (title.value.trim() !== (u.title || '')) patch.title = title.value; if (color && color !== u.color) patch.color = color; if (roles.length && role !== u.role) patch.role = role;
          if (picker && role !== 'owner' && (role !== u.role || JSON.stringify(picker.value()) !== first)) patch.access = accessNow();
          if (Object.keys(patch).length) { await MA.hub.call('PATCH', '/users/' + u.id, patch); await MA.hub.refresh().catch(() => {}); }
          MA.toast(esc(t('saved')));
        } catch (e) { err.textContent = e.message; err.hidden = false; return false; }
      } }],
    });
  }
  function showLink(name, token) {
    const link = joinLink(token), inp = h('input.input', { value: link, readOnly: true, dir: 'ltr', 'aria-label': t('link', { name }), onfocus: e => e.target.select() });
    ui.modal({ title: esc(t('link', { name: iso(name) })), body: h('div.stack', h('p', t('linkText', { name: iso(name) })), inp), initial: () => inp, dismissable: false,
      actions: [{ label: MA.t('close'), kind: 'ghost' }, { label: t('copy'), kind: 'primary', run: async () => { await MA.copy(link, t('copied')); return false; } }] });
  }
  async function newLink(u) {
    if (!await ui.confirm(esc(t('newLink')), esc(t('newLinkText', { name: iso(u.name) })), { ok: t('make') })) return;
    try { const r = await MA.hub.call('POST', `/users/${u.id}/link`, {}); showLink(u.name, r.token); } catch (e) { MA.toast(esc(e.message), { tone: 'bad' }); }
  }
  async function remove(u) {
    if (!await ui.confirm(esc(t('removeQ', { name: iso(u.name) })), esc(t('removeText')), { ok: MA.t('remove'), danger: true })) return;
    try { await MA.hub.call('DELETE', '/users/' + u.id); await MA.hub.refresh().catch(() => {}); MA.toast(esc(t('removed', { name: iso(u.name) }))); MA.go('#/team'); } catch (e) { MA.toast(esc(e.message), { tone: 'bad' }); }
  }

  const mod = { id: 'team', group: 'team', order: 60, icon: 'team', perm: 'team', shortcut: 'g m', title: { en: 'Team', ar: 'الفريق', fa: 'تیم' }, keywords: 'team people workload الفريق الأشخاص تیم افراد', render,
    search: q => MA.team.all().filter(u => MA.fold([u.name, u.title].join(' ')).includes(MA.fold(q))).slice(0, 6).map(u => ({ title: u.name, sub: u.title || MA.t('role.' + u.role), icon: 'user', key: 'person:' + u.id, run: () => MA.go('#/team/' + u.id) })) };
  MA.module(mod);
})();
