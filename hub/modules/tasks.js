/* MIRAS Hub: Tasks (#/tasks). Every item of the plan as a board (To do, Working on it, On hold, Done) or as a table in groups.
   Same list and same item panel as Schedule (plan.js). Drag a card to another column to change its status; the keyboard and phone way is the card's menu.
   Also here: MA.itemRow(item), one line for an item, used by Home, Team and the table. */
(() => {
  'use strict';
  const MA = window.MA, h = MA.h, esc = MA.esc, ui = MA.ui, P = MA.plan;
  MA.i18n.add({
    en: {
      'tk.todo': 'To do', 'tk.working': 'Working on it', 'tk.hold': 'On hold', 'tk.done': 'Done', 'tk.view': 'View', 'tk.board': 'Board', 'tk.table': 'Table', 'tk.group': 'Group by', 'tk.g.stage': 'Status', 'tk.g.person': 'Person', 'tk.g.client': 'Client', 'tk.g.priority': 'Priority',
      'tk.all': 'Everyone', 'tk.me': 'Me', 'tk.who': 'Whose tasks', 'tk.allClients': 'All clients', 'tk.allKinds': 'All types', 'tk.kind': 'Type', 'tk.nobody': 'Nobody yet', 'tk.noClient': 'No client', 'tk.search': 'Search tasks', 'tk.quick': 'Add a task…', 'tk.quickIn': 'Add a task to {name}', 'tk.empty': 'Nothing here.', 'tk.more': { one: 'Show 1 more', other: 'Show {n} more' },
      'tk.tick': 'Mark “{name}” as done', 'tk.untick': 'Open “{name}” again', 'tk.comments': { one: '1 comment', other: '{n} comments' }, 'tk.menu': 'Actions for {name}', 'tk.none': 'No tasks yet', 'tk.noneText': 'Add the first one, and give it to someone.', 'tk.noMatch': 'Nothing matches', 'tk.noMatchText': 'Try another person, client or word.', 'tk.priority': 'Priority: {name}',
    },
    ar: {
      'tk.todo': 'للتنفيذ', 'tk.working': 'قيد العمل', 'tk.hold': 'متوقف مؤقتاً', 'tk.done': 'منجز', 'tk.view': 'العرض', 'tk.board': 'لوحة', 'tk.table': 'جدول', 'tk.group': 'التجميع حسب', 'tk.g.stage': 'الحالة', 'tk.g.person': 'الشخص', 'tk.g.client': 'العميل', 'tk.g.priority': 'الأولوية',
      'tk.all': 'الجميع', 'tk.me': 'أنا', 'tk.who': 'مهام من', 'tk.allClients': 'كل العملاء', 'tk.allKinds': 'كل الأنواع', 'tk.kind': 'النوع', 'tk.nobody': 'بلا مكلّف', 'tk.noClient': 'بلا عميل', 'tk.search': 'ابحث في المهام', 'tk.quick': 'أضف مهمة…', 'tk.quickIn': 'أضف مهمة إلى {name}', 'tk.empty': 'لا شيء هنا.', 'tk.more': 'اعرض {n} أخرى',
      'tk.tick': 'تحديد «{name}» كمنجزة', 'tk.untick': 'إعادة فتح «{name}»', 'tk.comments': 'التعليقات: {n}', 'tk.menu': 'إجراءات {name}', 'tk.none': 'لا مهام بعد', 'tk.noneText': 'أضف أول مهمة وكلّف بها أحداً.', 'tk.noMatch': 'لا نتائج مطابقة', 'tk.noMatchText': 'جرّب شخصاً أو عميلاً أو كلمة أخرى.', 'tk.priority': 'الأولوية: {name}',
    },
  });
  const t = (k, v) => MA.t('tk.' + k, v);
  const STAGES = ['todo', 'working', 'hold', 'done'], STAGE_ICON = { todo: 'inbox', working: 'pl-working', hold: 'pause', done: 'check' };
  const peopleOf = it => it.assignees.map(id => MA.team.get(id)).filter(Boolean);
  const avatars = (it, size = 'sm') => { const p = peopleOf(it); return p.length ? h('span.avatars', { title: p.map(MA.team.display).join(', ') }, p.slice(0, 3).map(m => ui.avatar(m, size)), p.length > 3 ? h('span.pl-fn', '+' + MA.num(p.length - 3)) : null, h('span.sr-only', p.map(MA.team.display).join(', '))) : null; };
  /** The date an item is due, red with a sign when it is late. '' when it has none. */
  const due = it => {
    const d = P.dueOf(it); if (!d) return null;
    const late = P.isOverdue(it), today = d === P.today();
    return h('span.hb-due', { class: late ? 'late' : today && P.stageOf(it) !== 'done' ? 'today' : null, html: late ? MA.icon('warn', 'sm') : '' }, h('span', (today ? MA.t('today') : P.shortDate(d)) + (it.time ? ' · ' + P.fmtTime(it.time) : '')), late ? h('span.sr-only', ' ' + MA.t('plan.overdue')) : null);
  };
  /** The round tick: one press finishes the item, one more opens it again. */
  const tick = it => {
    const done = P.stageOf(it) === 'done', label = t(done ? 'untick' : 'tick', { name: it.title });
    return h('button.hb-tick', { type: 'button', role: 'checkbox', 'aria-checked': String(done), 'aria-label': label, title: label, disabled: !P.canPatch(it), html: MA.icon('check', 'sm'), dataset: { fk: 'tick:' + it.id },
      onclick: e => { e.stopPropagation(); P.setStatus(it, P.statusFor(it, done ? 'working' : 'done')); } });
  };
  const facts = it => {
    const n = it.checklist.length, d = it.checklist.filter(c => c.done).length, out = [];
    if (n) out.push(h('span.hb-fact', { title: MA.t('plan.checkN', { done: MA.num(d), n: MA.num(n) }), html: MA.icon('list', 'sm') }, `${MA.num(d)}/${MA.num(n)}`));
    if (it.links.length) out.push(h('span.hb-fact', { title: MA.t('plan.fl.links'), html: MA.icon('link', 'sm') }, MA.num(it.links.length)));
    if (it.comments) out.push(h('span.hb-fact', { title: t('comments', { n: MA.num(it.comments), count: it.comments }), html: MA.icon('chat', 'sm') }, MA.num(it.comments)));
    return out;
  };
  const priority = it => h('span.pl-prib', { dataset: { pri: it.priority } }, h('span.pl-dot', { dataset: { pri: it.priority } }), h('span', P.priorityName(it.priority)));
  const kindIcon = it => h('span.pl-kind', { dataset: { kind: it.kind }, title: P.kindName(it.kind), html: MA.icon(P.KIND_ICON[it.kind], 'sm') });

  /** One line for an item: tick, title, client, priority, date, people, menu. opts: { people: false } hides who has it, { stage: true } shows its status. */
  MA.itemRow = (it, { people = true, stage = false } = {}) => h('div.hb-row', { dataset: { id: it.id, pri: it.priority }, class: P.stageOf(it) === 'done' ? 'done' : null }, tick(it),
    h('button.hb-main', { type: 'button', dataset: { fk: 'row:' + it.id }, onclick: () => MA.openItem(it.id) }, h('span.hb-title', { dir: 'auto' }, it.title), h('span.hb-sub', kindIcon(it), it.client?.label ? h('span.hb-cl', { dir: 'auto' }, it.client.label) : null, priority(it), stage ? h('span.hb-st', { dataset: { stage: P.stageOf(it) } }, P.statusName(it.status)) : null, facts(it))),
    due(it), people ? avatars(it) : null,
    ui.iconBtn('more', { tip: t('menu', { name: it.title }), size: 'sm', menu: true, onclick: e => P.itemMenu(e.currentTarget, it) }));

  /* ================= page ================= */
  const VIEW = 'tasks.view', GROUP = 'tasks.group';
  const ST = { view: MA.db.get(VIEW, 'board') === 'table' ? 'table' : 'board', group: ['stage', 'person', 'client', 'priority'].includes(MA.db.get(GROUP, 'stage')) ? MA.db.get(GROUP, 'stage') : 'stage', who: '', client: '', kind: '', q: '', full: new Set() };
  let S = null, dragEnd = 0;
  const NONE = '\u0000none';
  const list = () => P.list({ person: ST.who === NONE ? '' : ST.who, kind: ST.kind, q: ST.q }).filter(it => (ST.who !== NONE || !it.assignees.length) && (!ST.client || (ST.client === NONE ? !it.client?.label : MA.fold(it.client?.label || '') === MA.fold(ST.client))));
  const RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
  /** Open work: late first, then by date, then by priority. Done: the newest first. */
  const order = (a, b) => (P.isOverdue(b) - P.isOverdue(a)) || (P.dueOf(a) || '9999').localeCompare(P.dueOf(b) || '9999') || RANK[a.priority] - RANK[b.priority] || a.title.localeCompare(b.title);
  const newest = (a, b) => String(b.statusAt || b.updatedAt).localeCompare(String(a.statusAt || a.updatedAt));

  function render(view) {
    const root = h('div.m-tasks');
    view.append(root);
    const seg = ui.seg([{ value: 'board', label: t('board'), icon: 'board' }, { value: 'table', label: t('table'), icon: 'list' }], ST.view, v => { ST.view = v; MA.db.set(VIEW, v); draw(); }, { label: t('view') });
    const search = h('input.input.sm.pl-search', { type: 'search', placeholder: t('search'), 'aria-label': t('search'), value: ST.q, oninput: MA.debounce(e => { ST.q = e.target.value; draw(); }, 120) });
    const who = h('div.hb-who', { role: 'group', 'aria-label': t('who') }), picks = h('div.hb-picks'), body = h('div.hb-body');
    root.append(ui.pageHead({ title: esc(MA.L(mod.title)), actions: [seg] }), h('div.hb-bar', who, picks, search), body);
    S = { root, who, picks, body };
    let queued = false; const again = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; if (S?.root.isConnected && !document.body.classList.contains('pl-dragging')) draw(); }); };
    MA.onView('plan', again); MA.onView('team', again); MA.cleanup(() => { S = null; });
    draw();
  }
  function draw() {
    if (!S) return;
    const a = document.activeElement, fk = a?.closest?.('[data-fk]')?.dataset.fk, typed = a?.classList.contains('hb-quick') ? a.value : null, scroll = S.body.firstElementChild?.scrollLeft || 0;
    drawBar();
    const items = list(); S.body.innerHTML = '';
    if (!items.length && !(ST.view === 'board' && P.canEdit())) { const any = P.list().length; S.body.append(ui.empty({ title: esc(t(any ? 'noMatch' : 'none')), text: esc(t(any ? 'noMatchText' : 'noneText')), icon: 'board', compact: true })); return; }
    S.body.append(ST.view === 'board' ? board(items) : table(items));
    if (scroll) S.body.firstElementChild.scrollLeft = scroll;
    if (fk) { const el = S.root.querySelector(`[data-fk="${CSS.escape(fk)}"]`); if (el && document.activeElement !== el) { el.focus({ preventScroll: true }); if (typed) el.value = typed; } }
  }
  function drawBar() {
    const { who, picks } = S; who.innerHTML = ''; picks.innerHTML = '';
    const me = MA.team.me(), pick = (id, label, inner) => h('button.hb-pick', { type: 'button', 'aria-pressed': String(ST.who === id), title: label, 'aria-label': label, dataset: { fk: 'who:' + id }, onclick: () => { ST.who = ST.who === id ? '' : id; draw(); } }, inner);
    who.append(pick('', t('all'), h('span.hb-pt', t('all'))), pick(me.id, t('me'), [ui.avatar(me, 'sm'), h('span.hb-pt', t('me'))]));
    for (const m of MA.team.all()) if (m.id !== me.id) who.append(pick(m.id, m.name, ui.avatar(m, 'sm')));
    if (P.list().some(it => !it.assignees.length && P.stageOf(it) !== 'done')) who.append(pick(NONE, t('nobody'), h('span.hb-pt', t('nobody'))));
    const names = P.clients(); if (ST.client && ST.client !== NONE && !names.some(n => MA.fold(n) === MA.fold(ST.client))) ST.client = '';
    if (names.length) picks.append(ui.select([{ value: '', label: t('allClients') }, ...names.map(n => ({ value: n, label: n })), { value: NONE, label: t('noClient') }], ST.client, v => { ST.client = v; draw(); }, { cls: 'sm', label: t('g.client') }));
    picks.append(ui.select([{ value: '', label: t('allKinds') }, ...P.KINDS.map(k => ({ value: k, label: P.kindName(k) }))], ST.kind, v => { ST.kind = v; draw(); }, { cls: 'sm', label: t('kind') }));
    if (ST.view === 'table') picks.append(ui.select(['stage', 'person', 'client', 'priority'].map(g => ({ value: g, label: `${t('group')}: ${t('g.' + g)}` })), ST.group, v => { ST.group = v; MA.db.set(GROUP, v); draw(); }, { cls: 'sm', label: t('group') }));
  }

  /* ---- board ---- */
  const LIMIT = 15;
  function board(items) {
    const el = h('div.hb-board');
    for (const s of STAGES) {
      const all = items.filter(it => P.stageOf(it) === s).sort(s === 'done' ? newest : order), open = ST.full.has(s), shown = open || s !== 'done' ? all : all.slice(0, LIMIT);
      const col = h('section.hb-col', { dataset: { stage: s }, 'aria-label': `${t(s)}, ${MA.num(all.length)}` }, h('h2.hb-colh', h('span.hb-ci', { html: MA.icon(STAGE_ICON[s], 'sm') }), h('span', t(s)), h('span.hb-n', MA.num(all.length))));
      const box = h('div.hb-cards', shown.map(card));
      if (!all.length) box.append(h('p.hb-none', t('empty')));
      if (shown.length < all.length) { const n = all.length - shown.length; box.append(ui.btn(t('more', { n: MA.num(n), count: n }), { size: 'sm', kind: 'ghost', onclick: () => { ST.full.add(s); draw(); } })); }
      col.append(box);
      if (P.canEdit() && s !== 'done') col.append(quick(t(s), { stage: s }));
      el.append(col);
    }
    dragCards(el);
    return el;
  }
  function card(it) {
    const c = h('article.hb-card', { dataset: { id: it.id, pri: it.priority }, class: [P.stageOf(it) === 'done' && 'done', P.canPatch(it) && 'can'].filter(Boolean).join(' ') || null },
      h('div.hb-ch', h('button.hb-title', { type: 'button', dir: 'auto', dataset: { fk: 'card:' + it.id }, onclick: () => MA.openItem(it.id) }, it.title), ui.iconBtn('more', { tip: t('menu', { name: it.title }), size: 'sm', menu: true, onclick: e => { e.stopPropagation(); P.itemMenu(e.currentTarget, it); } })),
      h('div.hb-sub', kindIcon(it), it.client?.label ? h('span.hb-cl', { dir: 'auto' }, it.client.label) : null, priority(it)),
      h('div.hb-cf', due(it), facts(it), avatars(it)));
    // the whole card opens the item; its own buttons keep their job
    c.addEventListener('click', e => { if (!e.target.closest('button,a')) MA.openItem(it.id); });
    return c;
  }
  /** A line at the end of a column: type, press Enter, and it is there. The chosen person and client go with it. */
  function quick(name, { stage }) {
    const inp = h('input.input.sm.hb-quick', { placeholder: t('quick'), 'aria-label': t('quickIn', { name }), maxlength: 200, dir: 'auto', dataset: { fk: 'quick:' + stage } });
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault();
      const title = inp.value.trim(); if (!title) return;
      const kind = ST.kind || 'task'; inp.value = '';
      P.save({ title, kind, status: P.statusFor({ kind, status: '' }, stage), assignees: ST.who && ST.who !== NONE ? [ST.who] : [], client: ST.client && ST.client !== NONE ? { label: ST.client } : null });
    });
    return inp;
  }
  /** Drag with a mouse or a pen. On a phone a finger scrolls the board, so cards move with their menu. */
  function dragCards(root) {
    root.addEventListener('pointerdown', e => {
      const c = e.target.closest('.hb-card.can'); if (!c || e.button !== 0 || e.pointerType === 'touch' || e.target.closest('.icon-btn')) return;
      const x = e.clientX, y = e.clientY; let on = false, over = null;
      const hit = ev => document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.hb-col');
      const move = ev => {
        if (!on) { if (Math.hypot(ev.clientX - x, ev.clientY - y) < 6) return; on = true; c.classList.add('dragging'); c.style.width = c.offsetWidth + 'px'; c.style.pointerEvents = 'none'; document.body.classList.add('pl-dragging'); }
        c.style.transform = `translate(${ev.clientX - x}px,${ev.clientY - y}px) rotate(1.2deg)`;
        const o = hit(ev); if (o !== over) { over?.classList.remove('drop'); over = o; over?.classList.add('drop'); }
      };
      const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.body.classList.remove('pl-dragging'); };
      const up = ev => {
        off(); stop(); if (!on) return;
        dragEnd = Date.now(); over?.classList.remove('drop'); c.classList.remove('dragging'); c.style.cssText = '';
        const it = P.get(c.dataset.id), to = ev.type === 'pointerup' ? hit(ev)?.dataset.stage : null;
        if (it && to && to !== P.stageOf(it)) P.setStatus(it, P.statusFor(it, to)); else draw();
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      const off = MA.cleanup(stop);
    });
    root.addEventListener('click', e => { if (Date.now() - dragEnd < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---- table, in groups ---- */
  function groups(items) {
    const open = items.filter(it => P.stageOf(it) !== 'done').sort(order), done = items.filter(it => P.stageOf(it) === 'done').sort(newest);
    const all = [...open, ...done];
    if (ST.group === 'stage') return STAGES.map(s => ({ key: s, name: t(s), icon: STAGE_ICON[s], stage: s, items: all.filter(it => P.stageOf(it) === s) }));
    if (ST.group === 'priority') return P.PRIORITIES.map(p => ({ key: p, name: P.priorityName(p), pri: p, items: all.filter(it => it.priority === p) }));
    if (ST.group === 'client') return [...P.clients().map(n => ({ key: n, name: n, items: all.filter(it => MA.fold(it.client?.label || '') === MA.fold(n)) })), { key: NONE, name: t('noClient'), items: all.filter(it => !it.client?.label) }];
    return [...MA.team.all().map(m => ({ key: m.id, name: m.name, person: m, items: all.filter(it => it.assignees.includes(m.id)) })), { key: NONE, name: t('nobody'), items: all.filter(it => !peopleOf(it).length) }];
  }
  function table(items) {
    const el = h('div.hb-groups');
    for (const g of groups(items)) {
      if (!g.items.length) continue;
      const key = ST.group + ':' + g.key, shown = ST.full.has(key) ? g.items : g.items.slice(0, 25);
      el.append(h('section.hb-group', { dataset: { stage: g.stage, pri: g.pri } }, h('h2.hb-colh', g.person ? ui.avatar(g.person, 'sm') : g.icon ? h('span.hb-ci', { html: MA.icon(g.icon, 'sm') }) : g.pri ? h('span.pl-dot', { dataset: { pri: g.pri } }) : null, h('span', { dir: 'auto' }, g.name), h('span.hb-n', MA.num(g.items.length))),
        h('div.hb-rows', shown.map(it => MA.itemRow(it, { stage: ST.group !== 'stage', people: ST.group !== 'person' || it.assignees.length > 1 }))),
        shown.length < g.items.length ? ui.btn(t('more', { n: MA.num(g.items.length - shown.length), count: g.items.length - shown.length }), { size: 'sm', kind: 'ghost', onclick: () => { ST.full.add(key); draw(); } }) : null));
    }
    return el;
  }

  /** Opens Tasks with a person, or 'none' for tasks nobody has. */
  MA.showTasks = who => { Object.assign(ST, { who: who === 'none' ? NONE : who || '', client: '', kind: '', q: '' }); MA.go('#/tasks'); };
  const mod = {
    id: 'tasks', group: 'work', order: 30, icon: 'board', shortcut: 'g t', title: { en: 'Tasks', ar: 'المهام' }, keywords: 'tasks board todo working hold done مهام لوحة',
    badge() { const me = MA.team.me()?.id, n = P.overdue().filter(it => it.assignees.includes(me)).length; return n ? { n, label: MA.t('plan.badge', { n: MA.num(n), count: n }) } : null; },
    render,
  };
  MA.module(mod);
})();
