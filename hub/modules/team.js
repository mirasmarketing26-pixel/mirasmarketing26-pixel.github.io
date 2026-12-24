/* MIRAS Hub: Team (#/team): who is working on what, and who has too much. #/team/<id>: one person, their work and their details.
   Owners and managers add people here. A new person gets a one-use link (7 days) and chooses a password; nobody else ever sees it. The Hub sends no emails: whoever adds a person sends them the link. */
(() => {
  'use strict';
  const MA = window.MA, h = MA.h, esc = MA.esc, ui = MA.ui, P = MA.plan;
  MA.i18n.add({
    en: {
      'tm.add': 'Add a person', 'tm.name': 'Name', 'tm.email': 'Username or email', 'tm.title': 'Job title', 'tm.titlePh': 'Designer, editor…', 'tm.role': 'Role', 'tm.color': 'Color',
      'tm.r.owner': 'Sees and changes everything, and adds managers and owners.', 'tm.r.manager': 'Sees and changes all the work and clients, and adds team members.', 'tm.r.member': 'Sees the schedule and client progress. Changes only their own tasks. Never sees client phone numbers or codes.',
      'tm.open': 'Open', 'tm.week': 'Next 7 days', 'tm.late': 'Late', 'tm.now': 'Working on now', 'tm.nothing': 'Nothing started.', 'tm.busy': 'Has a lot', 'tm.free': 'Has room', 'tm.hint': '“Has a lot” means much more work due in the next 7 days than the others, with late work counted too.', 'tm.wait': 'Has not joined yet', 'tm.linkOver': 'The link has expired', 'tm.noOne': 'Nobody has these yet', 'tm.see': 'See them',
      'tm.link': 'Link for {name}', 'tm.linkText': 'Send this link to {name} yourself, for example on WhatsApp. It works once, for 7 days. {name} chooses a password and is in.', 'tm.copy': 'Copy link', 'tm.copied': 'Link copied.', 'tm.newLink': 'New link', 'tm.newLinkText': 'Make a new link for {name}? They choose a new password with it. The old password works until then.', 'tm.make': 'Make the link',
      'tm.edit': 'Edit details', 'tm.remove': 'Remove from the team', 'tm.removeQ': 'Remove {name}?', 'tm.removeText': 'They can’t sign in any more, starting now. Their name stays on old work. You can add them again later.', 'tm.removed': '{name} was removed.', 'tm.saved': 'Saved.', 'tm.gone': 'This person is not in the team', 'tm.back': 'Back to Team', 'tm.seen': 'Last here {when}', 'tm.never': 'Not here yet', 'tm.work': 'Open work', 'tm.noWork': 'No open work.', 'tm.give': 'Give a task', 'tm.finished': 'Finished in the last 30 days: {n}', 'tm.you': 'You',
    },
    ar: {
      'tm.add': 'أضف شخصاً', 'tm.name': 'الاسم', 'tm.email': 'اسم المستخدم أو البريد الإلكتروني', 'tm.title': 'المسمى الوظيفي', 'tm.titlePh': 'مصمم، محرر…', 'tm.role': 'الدور', 'tm.color': 'اللون',
      'tm.r.owner': 'يرى كل شيء ويغيّره، ويضيف المديرين والمالكين.', 'tm.r.manager': 'يرى كل العمل والعملاء ويغيّرهم، ويضيف أعضاء الفريق.', 'tm.r.member': 'يرى الجدول وتقدّم العملاء، ويغيّر مهامه فقط. لا يرى أرقام هواتف العملاء ولا رموزهم.',
      'tm.open': 'مفتوح', 'tm.week': 'الأيام السبعة القادمة', 'tm.late': 'متأخر', 'tm.now': 'يعمل الآن على', 'tm.nothing': 'لم يبدأ شيئاً.', 'tm.busy': 'لديه الكثير', 'tm.free': 'لديه متسع', 'tm.hint': '«لديه الكثير» تعني أن عمله في الأيام السبعة القادمة، مع المتأخر، أكثر بكثير من غيره.', 'tm.wait': 'لم ينضم بعد', 'tm.linkOver': 'انتهت صلاحية الرابط', 'tm.noOne': 'مهام بلا مكلّف', 'tm.see': 'اعرضها',
      'tm.link': 'رابط {name}', 'tm.linkText': 'أرسل هذا الرابط إلى {name} بنفسك، عبر واتساب مثلاً. يعمل مرة واحدة خلال ٧ أيام، ومنه تُختار كلمة المرور.', 'tm.copy': 'نسخ الرابط', 'tm.copied': 'نُسخ الرابط.', 'tm.newLink': 'رابط جديد', 'tm.newLinkText': 'إنشاء رابط جديد لـ{name}؟ تُختار به كلمة مرور جديدة، وتبقى القديمة صالحة حتى ذلك الحين.', 'tm.make': 'أنشئ الرابط',
      'tm.edit': 'تعديل البيانات', 'tm.remove': 'إزالة من الفريق', 'tm.removeQ': 'إزالة {name}؟', 'tm.removeText': 'لن يمكنه تسجيل الدخول من الآن. يبقى اسمه على الأعمال القديمة، ويمكنك إضافته لاحقاً.', 'tm.removed': 'أُزيل {name}.', 'tm.saved': 'حُفظ.', 'tm.gone': 'هذا الشخص ليس في الفريق', 'tm.back': 'العودة إلى الفريق', 'tm.seen': 'آخر حضور {when}', 'tm.never': 'لم يحضر بعد', 'tm.work': 'العمل المفتوح', 'tm.noWork': 'لا عمل مفتوح.', 'tm.give': 'كلّفه بمهمة', 'tm.finished': 'أُنجز في آخر ٣٠ يوماً: {n}', 'tm.you': 'أنت',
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
          !u.joined ? ui.badge(t(u.linkOpen === false ? 'linkOver' : 'wait'), 'warn') : busy ? ui.badge(t('busy'), 'bad') : null),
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
    root.append(h('section.hm-card', h('header', h('h2.h4', t('work')), w.open.length ? h('span.hb-n', MA.num(w.open.length)) : null), w.open.length ? h('div.hb-rows', [...w.late, ...w.open.filter(it => !w.late.includes(it))].map(it => MA.itemRow(it, { stage: true, people: it.assignees.length > 1 }))) : h('p.hb-none', t('noWork'))));
    root.append(h('p.hint', t('finished', { n: MA.num(w.finished) })));
  }

  /* ================= adding and changing people ================= */
  /** Add (u = null) or change a person. You may change your own name, job title and color; an owner also changes roles. */
  function personDialog(u) {
    const me = u && u.id === MA.team.me().id, name = h('input.input', { value: u?.name || '', maxlength: 80, autocomplete: 'off', dir: 'auto' }), email = h('input.input', { type: 'text', autocapitalize: 'none', spellcheck: 'false', maxlength: 200, autocomplete: 'off', dir: 'ltr' }), title = h('input.input', { value: u?.title || '', maxlength: 80, placeholder: t('titlePh'), dir: 'auto' });
    let role = u?.role || 'member', color = u?.color || '';
    const roles = !u ? (isOwner() ? ['member', 'manager', 'owner'] : ['member']) : isOwner() ? ['member', 'manager', 'owner'] : [];
    const say = h('p.hint', t('r.' + role)), roleSel = ui.select(roles.map(r => ({ value: r, label: MA.t('role.' + r) })), role, v => { role = v; say.textContent = t('r.' + v); });
    const swatches = h('div.tm-colors', { role: 'group', 'aria-label': t('color') }, COLORS.map((c, i) => h('button', { type: 'button', style: `background:${c}`, 'aria-label': `${t('color')} ${MA.num(i + 1)}`, 'aria-pressed': String(c === color), onclick: e => { color = c; swatches.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } })));
    const err = h('p.err', { role: 'alert', hidden: true });
    ui.modal({
      title: esc(u ? t('edit') : t('add')), initial: () => name,
      body: h('div.stack', ui.field(esc(t('name')), name), u ? null : ui.field(esc(t('email')), email), ui.field(esc(t('title')), title), roles.length ? h('div', ui.field(esc(t('role')), roleSel), say) : null, u ? h('div', h('p.label', t('color')), swatches) : null, err),
      actions: [{ label: MA.t('cancel'), kind: 'ghost' }, { label: u ? MA.t('save') : t('make'), kind: 'primary', run: async () => {
        err.hidden = true;
        try {
          if (!u) { const r = await MA.hub.call('POST', '/users', { name: name.value, email: email.value, title: title.value, role }); await MA.hub.refresh().catch(() => {}); setTimeout(() => showLink(r.user.name, r.token), 60); return; }
          const patch = {}; if (name.value.trim() !== u.name) patch.name = name.value; if (title.value.trim() !== (u.title || '')) patch.title = title.value; if (color && color !== u.color) patch.color = color; if (roles.length && role !== u.role) patch.role = role;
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

  const mod = { id: 'team', group: 'team', order: 60, icon: 'team', shortcut: 'g m', title: { en: 'Team', ar: 'الفريق' }, keywords: 'team people workload الفريق الأشخاص', render,
    search: q => MA.team.all().filter(u => MA.fold([u.name, u.title].join(' ')).includes(MA.fold(q))).slice(0, 6).map(u => ({ title: u.name, sub: u.title || MA.t('role.' + u.role), icon: 'user', key: 'person:' + u.id, run: () => MA.go('#/team/' + u.id) })) };
  MA.module(mod);
})();
