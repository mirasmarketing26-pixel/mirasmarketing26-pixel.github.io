/* MIRAS Hub: the pages before the Hub: sign in, join with a link (choose a password), or "can't reach the Hub". */
(() => {
  'use strict';
  const MA = window.MA, h = MA.h, esc = MA.esc, ui = MA.ui, t = MA.t;
  let again = null; // draws the current page again in another language
  const frame = (title, sub, ...kids) => {
    MA.signin.hide();
    const langs = ui.seg(MA.LANGS.map(l => ({ value: l.id, label: l.name })), MA.lang(), v => MA.setLang(v), { size: 'sm', label: t('language') });
    MA.LANGS.forEach((l, i) => { langs.children[i].lang = l.id; });
    document.body.append(h('div.gate#gate', h('main.gate-card',
      h('div.gate-top', h('span.brandmark', h('span.mono-mask'), h('span.word', h('b', 'MIRAS'), h('span', 'Hub'))), h('div.gate-set', langs, MA.themeBtn())),
      h('div.gate-hi', h('h1.h1', title), MA.mira()), sub ? h('p.muted', sub) : null, ...kids)));
    document.title = `${title} · MIRAS Hub`;
  };
  /** A form that shows the server's answer under the fields and stays off while it waits. */
  const form = (fields, label, run) => {
    const err = h('p.err', { role: 'alert', hidden: true }), btn = h('button.btn.primary.lg', { type: 'submit' }, label);
    return h('form.stack', { onsubmit: async e => {
      e.preventDefault(); if (btn.disabled) return;
      err.hidden = true; btn.disabled = true;
      try { await run(); } catch (x) { err.textContent = x.message; err.hidden = false; } finally { btn.disabled = false; }
    } }, fields, err, btn);
  };
  MA.signin = {
    hide() { document.getElementById('gate')?.remove(); },
    show({ ready = true, ended = false } = {}) {
      again = () => MA.signin.show({ ready, ended });
      const email = h('input.input', { type: 'text', autocapitalize: 'none', spellcheck: 'false', autocomplete: 'username', required: true, dir: 'ltr' }), pw = h('input.input', { type: 'password', autocomplete: 'current-password', required: true });
      frame(t('in.title'), t(!ready ? 'in.notReady' : ended ? 'in.ended' : 'in.sub'),
        form([ui.field(esc(t('in.email')), email), ui.field(esc(t('in.password')), pw)], t('in.go'), async () => {
          await MA.hub.call('POST', '/login', { email: email.value, password: pw.value });
          again = null; await MA.hub.enter();
        }), h('p.hint', t('in.forgot')));
      email.focus();
    },
    async join(token) {
      again = () => MA.signin.join(token);
      let who; try { who = await MA.hub.call('POST', '/invite', { token }); } catch (e) {
        again = null; frame(t(e.code === 'not_found' ? 'join.dead' : 'in.unreachable'), e.message, h('a.btn.primary', { href: './', onclick: e2 => { e2.preventDefault(); location.replace(location.pathname); } }, t('in.title'))); return; }
      const user = h('input.input', { type: 'text', autocapitalize: 'none', spellcheck: 'false', autocomplete: 'username', value: who.email, required: true, maxlength: 200, dir: 'ltr' });
      const a = h('input.input', { type: 'password', autocomplete: 'new-password', required: true, minlength: 10 }), b = h('input.input', { type: 'password', autocomplete: 'new-password', required: true });
      frame(t(who.joined ? 'join.again' : 'join.title', { name: who.name }), t('join.sub'),
        form([ui.field(esc(t('in.email')), user, { hint: esc(t('join.nameHint')) }), ui.field(esc(t('pw.new')), a, { hint: esc(t('pw.hint')) }), ui.field(esc(t('pw.repeat')), b)], t('join.go'), async () => {
          if (a.value !== b.value) throw new Error(t('pw.differ'));
          await MA.hub.call('POST', '/join', { token, email: user.value, password: a.value });
          again = null; await MA.hub.enter();
        }));
      a.focus();
    },
    unreachable() { again = MA.signin.unreachable; frame(t('in.unreachable'), t('err.offline'), ui.btn(t('retry'), { kind: 'primary', icon: 'refresh', onclick: () => location.reload() })); },
  };
  MA.on('lang', () => { if (!MA.mounted() && again) again(); });
})();
