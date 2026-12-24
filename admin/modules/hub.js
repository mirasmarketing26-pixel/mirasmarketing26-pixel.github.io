/* =====================================================================
   MIRAS admin — Team Hub (#/hub)
   The schedule, tasks, clients and team moved out of the admin to their own place: /hub/ (everyone signs in there with
   their own username or email, and password). This page opens it, and makes the owner's one-use sign-in link: the first one, or a new one
   when an owner forgot the password. Everyone else is added inside the Hub.
   Server: GET / POST /admin/api/admin/hub-owner (behind the admin's own sign-in).
   ===================================================================== */
(() => {
  'use strict';
  const MA = window.MA, h = MA.h, esc = MA.esc, ID = 'hub', API = '/admin/api/admin/hub-owner', HUB = '../hub/';

  const I = {
    title: ['Team Hub', 'مركز الفريق', 'هاب تیم'],
    sub: ['Schedule, tasks, clients and team. It has its own address and everyone has their own sign-in.', 'الجدول والمهام والعملاء والفريق. له عنوانه الخاص، ولكل شخص دخوله الخاص.', 'برنامه، کارها، مشتری‌ها و تیم. نشانی خودش را دارد و هر کس ورود خودش را.'],
    open: ['Open the Hub', 'افتح المركز', 'باز کردن هاب'],
    moved: ['Plan and Clients are in the Hub now.', 'الخطة والعملاء أصبحا في المركز الآن.', 'برنامه و مشتری‌ها حالا در هاب هستند.'],
    owners: ['Owner', 'المالك', 'مالک'],
    joined: ['Can sign in', 'يمكنه الدخول', 'می‌تواند وارد شود'],
    waiting: ['Link not used yet', 'لم يُستخدم الرابط بعد', 'هنوز از پیوند استفاده نشده'],
    newLink: ['New sign-in link', 'رابط دخول جديد', 'پیوند ورود تازه'],
    newLinkHint: ['Use this if the owner forgot the password. The old password works until the new link is used.', 'استخدمه إذا نسي المالك كلمة المرور. تبقى كلمة المرور القديمة صالحة حتى يُستخدم الرابط الجديد.', 'اگر مالک گذرواژه را فراموش کرده، از این استفاده کنید. گذرواژهٔ قبلی تا وقتی از پیوند تازه استفاده نشده کار می‌کند.'],
    first: ['Set up the Hub', 'جهّز المركز', 'راه‌اندازی هاب'],
    firstText: ['Write your name, and a username or your email. You get a link that works once: open it and choose your own password. Then add your team inside the Hub.', 'اكتب اسمك، واسم مستخدم أو بريدك. ستحصل على رابط يعمل مرة واحدة: افتحه واختر كلمة مرورك. بعدها أضف فريقك من داخل المركز.', 'نامتان و یک نام کاربری یا ایمیلتان را بنویسید. پیوندی می‌گیرید که یک بار کار می‌کند: بازش کنید و گذرواژهٔ خودتان را انتخاب کنید. بعد تیمتان را داخل هاب اضافه کنید.'],
    name: ['Your name', 'اسمك', 'نام شما'], email: ['Username or email', 'اسم المستخدم أو البريد', 'نام کاربری یا ایمیل'],
    make: ['Make my link', 'أنشئ رابطي', 'پیوند من را بساز'],
    linkTitle: ['Link for {name}', 'رابط {name}', 'پیوند {name}'],
    linkText: ['It works once, for 7 days. Do not share it: whoever opens it becomes the owner.', 'يعمل مرة واحدة لمدة 7 أيام. لا تشاركه: من يفتحه يصبح المالك.', 'یک بار و تا ۷ روز کار می‌کند. آن را به کسی ندهید: هر کس بازش کند مالک می‌شود.'],
    copy: ['Copy link', 'نسخ الرابط', 'کپی پیوند'], copied: ['Link copied.', 'تم نسخ الرابط.', 'پیوند کپی شد.'], openLink: ['Open the link', 'افتح الرابط', 'باز کردن پیوند'],
    needName: ['Write a name.', 'اكتب اسماً.', 'یک نام بنویسید.'], needEmail: ['Write a username (3 or more English letters or numbers, no spaces) or a full email.', 'اكتب اسم مستخدم (٣ أحرف إنجليزية أو أرقام أو أكثر، دون مسافات) أو بريداً كاملاً.', 'یک نام کاربری (۳ حرف انگلیسی یا عدد یا بیشتر، بدون فاصله) یا یک ایمیل کامل بنویسید.'],
    failed: ['The Hub’s server does not answer. Try again in a minute.', 'خادم المركز لا يستجيب. حاول بعد دقيقة.', 'سرور هاب پاسخ نمی‌دهد. یک دقیقهٔ دیگر دوباره امتحان کنید.'],
  };
  const pick = i => Object.fromEntries(Object.entries(I).map(([k, v]) => ['hub.' + k, v[i]]));
  MA.i18n.add({ en: pick(0), ar: pick(1), fa: pick(2) });
  // the right that used to belong to the Plan page now only covers the follower counts (Analytics)
  MA.i18n.add({ en: { 'team.p.plan.edit': 'Edit the follower counts', 'team.pd.plan.edit': 'Write the social media numbers on Analytics.' },
    ar: { 'team.p.plan.edit': 'تعديل أعداد المتابعين', 'team.pd.plan.edit': 'كتابة أرقام وسائل التواصل في التحليلات.' },
    fa: { 'team.p.plan.edit': 'ویرایش شمار دنبال‌کننده‌ها', 'team.pd.plan.edit': 'نوشتن عددهای شبکه‌های اجتماعی در آمار.' } });
  const t = (k, v) => MA.t('hub.' + k, v), tri = k => ({ en: I[k][0], ar: I[k][1], fa: I[k][2] });

  /* old bookmarks and saved start pages of the two pages that moved */
  const moved = () => { if (/^#\/(plan|clients)([/?]|$)/.test(location.hash)) history.replaceState(null, '', '#/' + ID); };
  moved(); addEventListener('hashchange', moved);
  if (['plan', 'clients'].includes(MA.prefs.get('home'))) MA.prefs.set('home', 'overview');
  /* the bell keeps no old client notices: the Hub has its own */
  const kept = MA.notify.list().filter(n => !/^#\/?(plan|clients)/.test(String(n.href || '')));
  if (kept.length !== MA.notify.list().length) MA.db.set('notifications', kept);

  async function call(method, body) {
    let r, d;
    try {
      r = await fetch(API, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
      d = await r.json();
    } catch (e) { throw new Error(t('failed')); }
    if (!r.ok) throw new Error(d?.message || t('failed'));
    return d;
  }

  /** The link is shown once: the server keeps only a scrambled copy of it. */
  function linkDialog(name, token, done) {
    const url = new URL(HUB, location.href).href + '#join=' + token;
    const box = h('input.input', { value: url, readonly: true, dir: 'ltr', spellcheck: 'false', 'aria-label': t('linkTitle', { name }), onfocus: e => e.target.select() });
    MA.ui.modal({ title: esc(t('linkTitle', { name })), body: h('div.stack', h('p', t('linkText')), box), onClose: done, actions: [
      { label: t('openLink'), kind: 'ghost', run: () => { window.open(url, '_blank', 'noopener'); } },
      { label: t('copy'), kind: 'primary', run: () => { MA.copy(url, t('copied')); return false; } },
    ] });
  }

  function ownerRow(o, again) {
    const btn = MA.ui.btn(t('newLink'), { icon: 'refresh', size: 'sm', onclick: async () => {
      btn.disabled = true;
      try { const d = await call('POST', { name: o.name, email: o.email }); linkDialog(o.name, d.token, again); } catch (e) { MA.toast(esc(e.message), { tone: 'bad' }); } finally { btn.disabled = false; }
    } });
    return h('div.row.between.wrap', h('div', h('b', { dir: 'auto' }, o.name), h('p.small.muted', { dir: 'ltr' }, o.email)), h('div.row.wrap', MA.ui.badge(t(o.joined ? 'joined' : 'waiting'), o.joined ? 'good' : 'warn'), btn));
  }

  function firstForm(again) {
    const name = h('input.input', { autocomplete: 'name', dir: 'auto', maxlength: 120 }), email = h('input.input', { type: 'text', autocapitalize: 'none', spellcheck: 'false', dir: 'ltr', autocomplete: 'username', maxlength: 200 });
    const err = h('p.err.small', { hidden: true, role: 'alert' }), btn = h('button.btn.primary', { type: 'submit' }, t('make'));
    const say = (msg, el) => { err.hidden = false; err.textContent = msg; el?.focus(); };
    return h('form.stack', { novalidate: true, onsubmit: async e => {
      e.preventDefault(); err.hidden = true;
      const n = name.value.trim(), m = email.value.trim();
      if (!n) return say(t('needName'), name);
      if (!/^([^@\s]+@[^@\s]+\.[^@\s]+|[a-z0-9][a-z0-9._-]{2,39})$/i.test(m)) return say(t('needEmail'), email);
      btn.disabled = true;
      try { const d = await call('POST', { name: n, email: m }); linkDialog(n, d.token, again); } catch (x) { say(x.message); } finally { btn.disabled = false; }
    } }, h('h2.h3', t('first')), h('p.muted', t('firstText')), h('div.grid.c2', MA.ui.field(t('name'), name), MA.ui.field(t('email'), email)), err, h('div', btn));
  }

  MA.module({
    id: ID, group: 'work', order: 22, icon: 'team', shortcut: 'g p', perm: 'admin.view', title: tri('title'),
    keywords: 'hub plan schedule tasks clients team portal الخطة الجدول المهام العملاء الفريق برنامه کارها مشتری‌ها',
    render(view) {
      let alive = true; MA.cleanup(() => { alive = false; });
      const box = h('section.card.pad', { 'aria-busy': 'true' }, h('div.skel', { style: 'height:64px' }));
      const paint = async () => {
        let d; try { d = await call('GET'); } catch (e) { if (alive) box.replaceChildren(h('div.stack', h('p', e.message), h('div', MA.ui.btn(MA.t('retry'), { icon: 'refresh', size: 'sm', onclick: paint })))); return; }
        if (!alive) return;
        box.removeAttribute('aria-busy');
        box.replaceChildren(d.owners.length ? h('div.stack', h('h2.h3', t('owners')), ...d.owners.map(o => ownerRow(o, paint)), h('p.small.muted', t('newLinkHint'))) : firstForm(paint));
      };
      view.append(h('div.stack', MA.ui.pageHead({ title: esc(t('title')), sub: esc(t('sub')), actions: [h('a.btn.primary', { href: HUB, target: '_blank', rel: 'noopener' }, MA.iconEl('external', 'sm'), t('open'))] }), h('p.muted', t('moved')), box));
      paint();
    },
  });
})();
