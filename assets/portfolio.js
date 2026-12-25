/* MIRAS: client work on the pages. It asks /api/work for the list (the shared Google Drive folder, see api/_portfolio.mjs) and
   fills every place that asks for it:

     <div data-work="websites" data-work-view="shelf|wall" data-work-max="6"></div>      a service, or "all"
     data-work-section on a parent                                                       hidden in the page until it has work

   A card opens the project in a full-screen viewer; a project that is only a website opens the website. Nothing is asked of
   Google, YouTube, Instagram or TikTok until a visitor presses play. */
(() => {
  const D = document, html = D.documentElement;
  const BASE = (() => { try { return new URL('..', D.currentScript.src); } catch (e) { return new URL('/', location.href); } })();
  const WORDS = {
    en: { watch: 'Watch', visit: 'Visit website', photos: 'See the photos', look: 'See the picture', open: 'See the project', pdf: 'Open the PDF', post: 'See the post', play: 'Play', close: 'Close', back: 'Earlier work', on: 'More work', all: 'All', new: 'opens in a new tab', on_ig: 'Open on Instagram', on_tt: 'Open on TikTok',
      websites: 'Website design', seo: 'SEO', social: 'Social media', ads: 'Paid ads', content: 'Content', branding: 'Branding', strategy: 'Strategy' },
    ar: { watch: 'شاهد', visit: 'زيارة الموقع', photos: 'شاهد الصور', look: 'شاهد الصورة', open: 'شاهد المشروع', pdf: 'افتح الملف', post: 'شاهد المنشور', play: 'تشغيل', close: 'إغلاق', back: 'الأعمال السابقة', on: 'المزيد من الأعمال', all: 'الكل', new: 'يُفتح في نافذة جديدة', on_ig: 'افتح في إنستقرام', on_tt: 'افتح في تيك توك',
      websites: 'تصميم المواقع', seo: 'تحسين محركات البحث', social: 'السوشيال ميديا', ads: 'الإعلانات الممولة', content: 'المحتوى', branding: 'العلامة التجارية', strategy: 'الاستراتيجية' },
  };
  const SERVICES = ['strategy', 'branding', 'websites', 'seo', 'content', 'social', 'ads'];
  const FILM = new Set(['video', 'youtube', 'playlist', 'vimeo', 'tiktok']);
  const lang = () => (html.lang === 'ar' ? 'ar' : 'en');
  const t = k => WORDS[lang()][k] ?? WORDS.en[k];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const web = u => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; } };
  const ARROW = '<span class="arrow" aria-hidden="true">→</span>';
  const PLAY = '<svg class="pf-play" viewBox="0 0 44 44" aria-hidden="true"><path d="M16 12.5v19L32 22z" fill="currentColor"/></svg>';

  /* ---------- the list ---------- */
  const KEY = 'miras-work-1';
  let list = [], asked = null;
  const kept = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  function load() {
    return asked ||= fetch(new URL('api/work', BASE)).then(r => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then(d => { list = d.ok ? d.projects : []; try { sessionStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} return list; })
      .catch(() => (list = kept()));
  }
  // one service keeps the folder's own order (numbers first, then newest); a mix of services is newest first
  const of = s => (s === 'all' || s.includes(' ') ? list.filter(p => s === 'all' || s.split(' ').includes(p.service)).sort((a, b) => b.at - a.at) : list.filter(p => p.service === s));
  const nameOf = p => p.name[lang()] || p.name.en || p.name.ar || '';

  /* ---------- pictures ---------- */
  const src = (s, w) => esc(new URL(s + '&w=' + w, BASE).href);
  const img = (s, sizes, alt = '', eager) => `<img src="${src(s, 960)}" srcset="${src(s, 480)} 480w, ${src(s, 960)} 960w, ${src(s, 1600)} 1600w" sizes="${sizes}" alt="${esc(alt)}" ${eager ? '' : 'loading="lazy" '}decoding="async" draggable="false">`;

  /* ---------- a card ---------- */
  function action(p) {
    const k = p.pieces.map(x => x.kind), only = k.length === 1 ? p.pieces[0] : null;
    if (only?.kind === 'site') return 'visit';
    if (k.every(x => FILM.has(x)) || (only?.kind === 'instagram' && only.h > only.w * 1.4)) return 'watch';
    if (only?.kind === 'instagram') return 'post';
    if (only?.kind === 'pdf') return 'pdf';
    if (k.every(x => x === 'image')) return only ? 'look' : 'photos';
    return 'open';
  }
  function card(p) {
    const a = action(p), name = nameOf(p), out = a === 'visit' ? web(p.pieces[0].url) : null;
    const film = p.pieces.some(x => FILM.has(x.kind)), href = out || new URL(`work.html?p=${encodeURIComponent(p.slug)}${lang() === 'ar' ? '&lang=ar' : ''}`, BASE).href;
    return `<li class="pf" style="--r:${+p.ratio || 1.333}"><a href="${esc(href)}" data-p="${esc(p.slug)}"${out ? ' target="_blank" rel="noopener"' : ''}>`
      + `<span class="pf-pic${p.cover ? '' : ' is-drawn'}">${p.cover ? img(p.cover, `(max-width:759px) 60vw, ${Math.round(Math.min(900, 460 * (p.ratio || 1.3)))}px`) : `<span class="pf-word" aria-hidden="true">${esc(name || t(p.service || 'open'))}</span>`}${film ? PLAY : ''}</span>`
      + `<span class="pf-t"><span class="pf-n">${esc(name || t(p.service || 'open'))}</span><span class="pf-a">${esc(t(a))}${ARROW}</span></span>${out ? `<span class="sr-only"> (${esc(t('new'))})</span>` : ''}</a></li>`;
  }

  /* ---------- the places on the page ---------- */
  function fill(el) {
    const max = +el.dataset.workMax || 60, view = el.dataset.workView || 'shelf', items = of(el.dataset.work).slice(0, max), box = el.closest('[data-work-section]');
    el.hidden = !items.length; if (box) box.hidden = !items.length; el.parentElement.classList.toggle('has-work', !!items.length);
    if (!items.length) { el.innerHTML = ''; return; }
    el.className = `pf-${view}`;
    el.innerHTML = `<ul class="pf-row">${items.map(card).join('')}</ul>` + (view === 'shelf' ? `<div class="pf-nav" hidden><button type="button" data-go="-1" aria-label="${esc(t('back'))}">${ARROW}</button><button type="button" data-go="1" aria-label="${esc(t('on'))}">${ARROW}</button></div>` : '');
    if (view === 'shelf') shelf(el);
    el.querySelectorAll('img').forEach(i => i.addEventListener('error', () => { const s = i.parentElement; s.classList.add('is-drawn'); i.replaceWith(Object.assign(D.createElement('span'), { className: 'pf-word', textContent: s.nextElementSibling?.querySelector('.pf-n')?.textContent || '' })); }, { once: true }));
  }
  function shelf(el) {
    const row = el.querySelector('.pf-row'), nav = el.querySelector('.pf-nav'), [a, b] = nav.children;
    const at = () => { const room = row.scrollWidth - row.clientWidth, x = Math.abs(row.scrollLeft); nav.hidden = room < 8; a.disabled = x < 8; b.disabled = x > room - 8; };
    row.addEventListener('scroll', at, { passive: true }); if ('ResizeObserver' in window) new ResizeObserver(at).observe(row); at();
    nav.addEventListener('click', e => { const g = e.target.closest('button'); if (g) row.scrollBy({ left: g.dataset.go * (html.dir === 'rtl' ? -1 : 1) * row.clientWidth * .7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  }
  const places = () => D.querySelectorAll('[data-work]');
  const draw = () => { places().forEach(fill); if (view.open && now) show(now, true); D.dispatchEvent(new CustomEvent('miras:work', { detail: { list } })); };

  /* ---------- the viewer ---------- */
  const view = D.createElement('dialog'); view.className = 'pv'; let now = null, from = null, pushed = false;
  const shape = x => (x.w && x.h ? x.w / x.h : 16 / 9).toFixed(4);
  function player(x) {
    const id = encodeURIComponent(x.id);
    return { video: `https://drive.google.com/file/d/${id}/preview`, youtube: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`, playlist: `https://www.youtube-nocookie.com/embed/videoseries?list=${id}&autoplay=1`,
      vimeo: `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1${x.hash ? '&h=' + encodeURIComponent(x.hash) : ''}`, tiktok: `https://www.tiktok.com/player/v1/${id}?autoplay=1`, instagram: `https://www.instagram.com/p/${id}/embed/` }[x.kind];
  }
  function piece(x, i, p) {
    const name = nameOf(p), label = x.title && x.title !== name ? x.title : '', cap = label ? `<figcaption>${esc(label)}</figcaption>` : '';
    if (x.kind === 'image') return `<figure class="pv-pic">${img(x.src, '(max-width:900px) 100vw, 1200px', label || name, i < 2)}${cap}</figure>`;
    if (x.kind === 'site') {
      const u = web(x.url); if (!u) return '';
      return `<figure class="pv-site">${x.src ? `<a href="${esc(u)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${img(x.src, '(max-width:900px) 100vw, 1200px')}</a>` : ''}<figcaption><span dir="ltr">${esc(x.host)}</span><a class="pill flare" href="${esc(u)}" target="_blank" rel="noopener">${esc(t('visit'))}<span class="sr-only"> (${esc(t('new'))})</span></a></figcaption></figure>`;
    }
    if (x.kind === 'pdf') return `<figure class="pv-pic">${x.src ? img(x.src, '(max-width:900px) 100vw, 1200px') : ''}<figcaption><a class="pill flare" href="https://drive.google.com/file/d/${encodeURIComponent(x.id)}/view" target="_blank" rel="noopener">${esc(t('pdf'))}<span class="sr-only"> (${esc(t('new'))})</span></a></figcaption></figure>`;
    const go = x.kind === 'instagram' ? 'on_ig' : x.kind === 'tiktok' ? 'on_tt' : null, u = go && web(x.url);
    // a film's own frame gives the box its shape; the player takes the same box when it is pressed
    return `<figure class="pv-film" data-i="${i}" style="--r:${shape(x)}"><div class="pv-box">${`<button type="button" class="pv-go" aria-label="${esc(`${t(x.kind === 'instagram' && x.h < x.w * 1.4 ? 'look' : 'play')} ${label || name}`)}">${x.src ? img(x.src, '(max-width:900px) 100vw, 1200px', '', true) : `<span class="pf-word">${esc(label || name)}</span>`}${PLAY}</button>`}</div>`
      + (label || u ? `<figcaption>${label ? `<span>${esc(label)}</span>` : ''}${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t(go))}</a>` : ''}</figcaption>` : '') + '</figure>';
  }
  function show(p, again) {
    now = p; const l = lang(), text = p.text[l] || p.text.en || p.text.ar || '', of = p.service && nameOf(p) ? t(p.service) : '';
    view.setAttribute('aria-label', nameOf(p) || t('open')); view.classList.toggle('is-tall', p.ratio < 1);
    view.innerHTML = `<div class="pv-top"><button type="button" class="pv-x">${esc(t('close'))}</button></div><div class="pv-in" tabindex="-1"><header><h2>${esc(nameOf(p) || t(p.service || 'open'))}</h2>${of ? `<p class="pv-s">${esc(of)}</p>` : ''}${text ? `<div class="pv-text" dir="auto">${text.split(/\n+/).map(s => `<p>${esc(s)}</p>`).join('')}</div>` : ''}</header><div class="pv-list">${p.pieces.map((x, i) => piece(x, i, p)).join('')}</div></div>`;
    view.querySelectorAll('.pv-film .pv-go img').forEach(i => { const fit = () => { if (i.naturalWidth) i.closest('figure').style.setProperty('--r', (i.naturalWidth / i.naturalHeight).toFixed(4)); }; const x = p.pieces[+i.closest('figure').dataset.i]; if (x.kind === 'video') i.complete ? fit() : i.addEventListener('load', fit, { once: true }); i.addEventListener('error', () => i.remove(), { once: true }); });
    if (!again && !view.open) { if (!view.isConnected) D.body.append(view); view.showModal(); }
    view.querySelector('.pv-in').scrollTop = 0;
  }
  function open(slug, push) {
    const p = list.find(x => x.slug === slug); if (!p) return false;
    from = D.activeElement; show(p);
    if (push && onWork) { const u = new URL(location.href); u.searchParams.set('p', slug); history.pushState({ pv: 1 }, '', u); pushed = true; }
    return true;
  }
  const onWork = /\/work(\.html)?$/.test(location.pathname);
  view.addEventListener('click', e => {
    if (e.target === view || e.target.closest('.pv-x')) return view.close();
    const go = e.target.closest('.pv-go'); if (!go) return;
    const x = now.pieces[+go.closest('figure').dataset.i], url = player(x); if (!url) return;
    view.querySelectorAll('iframe').forEach(f => { const b = f.closest('.pv-box'); b.innerHTML = b._was; }); // one film at a time
    const b = go.closest('.pv-box'); b._was = b.innerHTML;
    b.innerHTML = `<iframe src="${esc(url)}" title="${esc(x.title || nameOf(now) || t('play'))}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; b.firstChild.focus();
  });
  view.addEventListener('close', () => {
    view.innerHTML = ''; now = null; if (from?.isConnected) from.focus({ preventScroll: true });
    if (onWork && new URL(location.href).searchParams.has('p')) { if (pushed) history.back(); else { const u = new URL(location.href); u.searchParams.delete('p'); history.replaceState(null, '', u); } } pushed = false;
  });
  addEventListener('popstate', () => { if (!onWork) return; const s = new URL(location.href).searchParams.get('p'); pushed = false; if (s) open(s); else if (view.open) view.close(); });
  D.addEventListener('click', e => {
    const a = e.target.closest('a[data-p]'); if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (open(a.dataset.p, true)) e.preventDefault();
  });

  /* ---------- start ---------- */
  new MutationObserver(draw).observe(html, { attributes: true, attributeFilter: ['lang'] });
  const early = kept(); if (early.length) { list = early; draw(); }
  const ready = load().then(() => { draw(); const s = onWork && new URL(location.href).searchParams.get('p'); if (s) open(s); return list; });
  window.PORTFOLIO = { ready, get list() { return list; }, of, fill, services: SERVICES, word: t };
})();
