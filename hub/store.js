/* MIRAS Hub: the shared data (window.MA.hub) and who is signed in.
   Everything comes from the server in one answer (GET /hub/api/hub/state): people, plan items, departments, my notices, recent activity.
   While the page is open it asks again every 15 s; the server answers "same" when nothing changed.
   Changes show at once and are sent in order, one after the other. When the server refuses one, the page says so and goes back to what the server has.
   Events: 'plan', 'team', 'notify' after new data · 'hub:saved' when every change has reached the server. */
(() => {
  'use strict';
  const MA = window.MA, API = location.origin + '/hub/api/hub';
  const H = MA.hub = { me: null, users: [], items: [], depts: null, notices: [], log: [], categories: [], rev: 0, offline: false };

  /* ---------- talking to the server ---------- */
  /** → the answer, or throws an Error with .code ('unauthorised', 'invalid', 'not_found', 'conflict', 'server', 'offline'), .status and .reason. */
  H.call = async (method, path, body) => {
    let res, data = null;
    try { res = await fetch(API + path, { method, credentials: 'same-origin', cache: 'no-store', headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch (e) { throw Object.assign(new Error(MA.t('err.offline')), { code: 'offline' }); }
    try { data = await res.json(); } catch (e) {}
    if (res.ok && data) return data;
    throw Object.assign(new Error(serverText(data) || MA.t('err.server')), { code: data?.error || 'server', status: res.status, reason: data?.reason });
  };
  /** The server answers in English. Its known sentences are shown in the Hub's language. */
  const serverText = d => { if (!d?.message) return ''; const k = 'srv.' + d.message; return MA.i18n.has(k) ? MA.t(k) : d.message; };

  /* ---------- loading and refreshing ---------- */
  let pending = 0, chain = Promise.resolve(), failed = null, timer = 0, loading = null;
  const setOffline = on => { if (H.offline === on) return; H.offline = on; MA.ribbon?.(); };
  /** Loads what is new. force: even when the number of the last change is the same (after a refused change). */
  H.refresh = (force = false) => loading ||= (async () => {
    try {
      const was = pending, d = await H.call('GET', '/state' + (force || !H.rev ? '' : '?rev=' + H.rev));
      setOffline(false);
      if (d.same || pending || was) return; // changes on their way: load again once they are saved
      const could = H.me && JSON.stringify(H.me.can);
      const before = { users: JSON.stringify([H.users, H.me, H.categories]), items: JSON.stringify([H.items, H.depts, H.log]), notices: JSON.stringify(H.notices) };
      Object.assign(H, { rev: d.rev, me: d.me, users: d.users, items: d.items, depts: d.depts, notices: d.notices, log: d.log, categories: d.categories || [] });
      // what clients did is kept in this browser: when a page or a client was taken away from this person, that list starts again
      const had = MA.db.get('scope', null), can = d.me?.can || [], ids = d.me?.clientIds ?? null;
      const lost = !!had && (had.can.some(x => !can.includes(x)) || (!!ids && (!had.ids || had.ids.some(x => !ids.includes(x)))));
      if (lost) MA.db.del(LOCAL);
      MA.db.set('scope', { can, ids });
      if (could && (lost || could !== JSON.stringify(can))) MA.emit('access');
      if (JSON.stringify([H.users, H.me, H.categories]) !== before.users) MA.emit('team');
      if (JSON.stringify([H.items, H.depts, H.log]) !== before.items) MA.emit('plan', { type: 'load' });
      if (JSON.stringify(H.notices) !== before.notices) MA.emit('notify');
    } catch (e) {
      if (e.code === 'unauthorised' && e.status === 401) { signedOut(); return; }
      setOffline(true); throw e;
    } finally { loading = null; }
  })();
  const soon = MA.debounce(() => { if (H.me) H.refresh().catch(() => {}); }, 300);
  const poll = () => { clearInterval(timer); timer = setInterval(() => { if (H.me && document.visibilityState === 'visible') H.refresh().catch(() => {}); }, 15000); };
  addEventListener('focus', soon); addEventListener('online', soon);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') soon(); });
  addEventListener('beforeunload', e => { if (pending) e.preventDefault(); });

  /** Sends one change, after the earlier ones. */
  H.send = (method, path, body) => {
    pending++;
    chain = chain.then(async () => {
      try { await H.call(method, path, body); }
      catch (e) {
        failed = e;
        if (e.code === 'unauthorised' && e.status === 401) { signedOut(); return; }
        MA.toast(MA.esc(MA.t('notSaved')) + ' ' + MA.esc(e.message), { tone: 'bad', ms: 8000 });
      } finally {
        pending--;
        if (!pending) { if (H.me) await H.refresh(!!failed).catch(() => {}); if (!failed) MA.emit('hub:saved'); }
      }
    });
  };
  /** Waits until every change so far has reached the server. → true, or false when one was refused (the page is back to what the server has). */
  H.settled = async () => { failed = null; await chain; const ok = !failed; failed = null; return ok; };

  const FIELDS = ['title', 'kind', 'status', 'priority', 'date', 'time', 'end', 'location', 'channel', 'assignees', 'dept', 'client', 'tentative', 'notes', 'checklist', 'links'];
  /** plan.js calls these after it changed the list on the page. Only the fields that changed are sent, so two people can work on one item. */
  H.itemSaved = (item, before) => {
    if (!before) return H.send('POST', '/items', Object.fromEntries([['id', item.id], ...FIELDS.map(k => [k, item[k]])]));
    const patch = {}; for (const k of FIELDS) if (!MA.eq(item[k], before[k])) patch[k] = item[k];
    if (Object.keys(patch).length) H.send('PATCH', '/items/' + item.id, patch);
  };
  H.itemRemoved = id => H.send('DELETE', '/items/' + id);
  H.itemRestored = id => H.send('POST', '/items', { restore: id });
  H.newId = () => crypto.randomUUID();

  /* ---------- people ---------- */
  MA.team = {
    /** The people of the team now, by name. */
    all: () => H.users.filter(u => u.active),
    /** Anyone, also someone who was removed (old items keep the name). */
    get: id => H.users.find(u => u.id === id) || null,
    me: () => H.me,
    display: u => u?.name || '',
    name: id => MA.team.get(id)?.name || '',
  };

  /* ---------- the bell: my notices from the server, and what clients did (added by the Clients pages, kept in this browser) ---------- */
  const LOCAL = 'notifications', KIND = { assigned: ['n.assigned', 'user'], comment: ['n.comment', 'chat'], done: ['n.done', 'check'] };
  const local = () => MA.db.get(LOCAL, []);
  MA.notify = {
    list: () => [...H.notices.map(n => ({ id: 's:' + n.id, at: n.createdAt, read: n.read, key: KIND[n.kind][0], vars: { name: MA.team.name(n.byId), title: n.title }, text: n.body || '', icon: KIND[n.kind][1], tone: n.kind === 'done' ? 'good' : '', run: () => MA.openItem(n.itemId) })),
      ...local()].sort((a, b) => String(b.at).localeCompare(String(a.at))),
    unread: () => MA.notify.list().filter(n => !n.read).length,
    push(n) { const { run, ...keep } = n; MA.db.set(LOCAL, [{ id: MA.uid('n'), at: new Date().toISOString(), read: false, ...keep }, ...local()].slice(0, 80)); MA.emit('notify'); },
    read(id) {
      const mine = H.notices.filter(n => !n.read && (!id || 's:' + n.id === id));
      if (mine.length) { mine.forEach(n => { n.read = true; }); H.send('POST', '/notices/read', id ? { ids: mine.map(n => n.id) } : {}); }
      if (!String(id || '').startsWith('s:')) MA.db.set(LOCAL, local().map(n => !id || n.id === id ? { ...n, read: true } : n));
      MA.emit('notify');
    },
    text(n) {
      const wrap = o => Object.fromEntries(Object.entries(o || {}).map(([k, x]) => [k, k === 'date' ? MA.date(x) : typeof x === 'number' ? MA.num(x) : '\u2068' + String(x ?? '') + '\u2069']));
      return { title: n.key ? MA.t(n.key, wrap(n.vars)) : String(n.title ?? ''), text: n.textKey ? MA.t(n.textKey, wrap(n.textVars)) : String(n.text ?? '') };
    },
  };

  /* ---------- signed in, signed out ---------- */
  H.start = async () => {
    const join = /^#join=([\w-]{20,})$/.exec(location.hash);
    if (join) { history.replaceState(null, '', location.pathname); MA.signin.join(join[1]); return; }
    try {
      const s = await H.call('GET', '/session');
      if (s.user) await H.enter(); else MA.signin.show({ ready: s.ready });
    } catch (e) { MA.signin.unreachable(); }
  };
  /** After a sign-in: load everything, then draw the Hub. */
  H.enter = async () => { H.rev = 0; await H.refresh(true); if (!H.me) return; MA.signin.hide(); MA.mount(); poll(); };
  function signedOut() { if (!H.me) return; Object.assign(H, { me: null, users: [], items: [], notices: [], log: [], categories: [], rev: 0 }); clearInterval(timer); MA.unmount(); MA.signin.show({ ready: true, ended: true }); }
  H.signOut = async () => {
    await H.settled();
    try { await H.call('POST', '/logout', {}); } catch (e) { MA.toast(MA.esc(e.message), { tone: 'bad' }); return; }
    MA.db.del(LOCAL); location.reload(); // nothing of this person's work stays on the page
  };
  H.passwordDialog = () => {
    const { h, ui, esc } = MA, cur = h('input.input', { type: 'password', autocomplete: 'current-password' }), next = h('input.input', { type: 'password', autocomplete: 'new-password' }), err = h('p.err', { role: 'alert', hidden: true });
    ui.modal({ title: esc(MA.t('password')), body: h('div.stack', ui.field(esc(MA.t('pw.current')), cur), ui.field(esc(MA.t('pw.new')), next, { hint: esc(MA.t('pw.hint')) }), err),
      actions: [{ label: MA.t('cancel'), kind: 'ghost' }, { label: MA.t('save'), kind: 'primary', run: async () => {
        err.hidden = true;
        try { await H.call('POST', '/password', { current: cur.value, password: next.value }); MA.toast(esc(MA.t('pw.saved'))); }
        catch (e) { err.textContent = e.message; err.hidden = false; return false; }
      } }] });
  };

  /* ---------- the old Plan (it lived in one browser, in the admin) ---------- */
  /** Items of the old Plan in this browser that were not copied yet. Nothing in the old Plan is changed. */
  H.oldPlan = () => {
    let list = []; try { list = JSON.parse(localStorage.getItem('miras.admin.plan') || '[]'); } catch (e) {}
    const have = new Set(H.items.map(x => x.id)), skip = new Set(MA.db.get('oldPlan.done', []));
    return Array.isArray(list) ? list.filter(x => x && typeof x.id === 'string' && /^[\w-]{1,60}$/.test(x.id) && !x.sample && String(x.title || '').trim() && !have.has('old-' + x.id) && !skip.has(x.id)) : [];
  };
  /** Copies them to the Hub. People of the old Plan are matched by email or name. → how many were added */
  H.copyOldPlan = async () => {
    let old = []; try { old = JSON.parse(localStorage.getItem('miras.admin.team') || '[]') || []; } catch (e) {}
    const same = (a, b) => !!a && !!b && MA.fold(a).trim() === MA.fold(b).trim();
    const who = id => { const o = old.find(m => m.id === id); return !o ? '' : (MA.team.all().find(u => same(u.email, o.email) || same(u.name, o.name)) || (o.id === 'u-owner' ? H.me : null))?.id || ''; };
    const list = H.oldPlan(), clean = list.map(x => ({ ...Object.fromEntries(FIELDS.filter(k => x[k] != null).map(k => [k, x[k]])), id: x.id, client: x.client ? { label: typeof x.client === 'string' ? x.client : x.client.label } : null, assignees: (x.assignees || []).map(who).filter(Boolean) }));
    let added = 0;
    for (let i = 0; i < clean.length; i += 50) added += (await H.call('POST', '/import', { items: clean.slice(i, i + 50) })).added;
    MA.db.set('oldPlan.done', [...MA.db.get('oldPlan.done', []), ...list.map(x => x.id)]);
    await H.refresh(true); return added;
  };
})();
