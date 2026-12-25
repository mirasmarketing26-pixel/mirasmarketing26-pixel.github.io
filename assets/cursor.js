/* MIRAS: a small, flat pointer that leaves a wave behind it, and turns into Mira riding a wave when it rests.
   - The pointer is a real system cursor (assets/cursor.css), so it never lags. One flat colour, no outline: blue on light
     grounds, cream on dark ones. Over anything you can press it grows and turns orange.
   - Moving: a thin wave trails it and flows back into it as it stops.
   - Resting: the pointer dives, a wave swells on the same spot and a tiny Mira rides it: the water runs under her, she takes off
     once, lands, and the crest rolls over in front of her. Then she lifts one finger and calls a wave out of the water:
     it turns around her, behind her and in front, and gathers into a drop on her fingertip. Then everything is still.
   - Over small words she makes a short ride, half the size, and the pointer is back. Over a link the pointer stays a pointer.
   The next move, scroll, key or click turns her back into the pointer at once.
   Mouse only, never with reduced motion, and no work at all while nothing moves. One SVG layer, no canvas.
   Her head is redrawn from assets/mira-arrive.png at three times its size (units); her body is a stream that becomes her wake. */
(() => {
  'use strict';
  if (window.MIRAS_CURSOR || /[?&]cms=/.test(location.search)) return;
  const D = document, html = D.documentElement, NS = 'http://www.w3.org/2000/svg', SRC = (D.currentScript || {}).src || '';
  const fine = matchMedia('(hover: hover) and (pointer: fine)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const { min, max, abs, sin, cos, exp, hypot, atan2, PI } = Math, TAU = PI * 2, RAD = PI / 180;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
  const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1), out3 = x => 1 - (1 - x) ** 3, ease = x => x * x * x * (x * (x * 6 - 15) + 10);
  const f1 = v => Math.round(v * 10) / 10, f2 = v => Math.round(v * 100) / 100, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

  /* ================= colours: by what is really under the pointer. b = light ground, c = dark, d = orange ================= */
  const INK = { // ribbon: the strand behind, the strand in front · mira: body, shade, light, eyes
    b: { ribbon: ['#8098FD', '#2B3BF0'], wave: ['#8098FD', '#2B3BF0', '#BFF0DD'], bead: '#8098FD', mira: ['#2B3BF0', '#2329D9', '#8098FD', '#B4E4FB'] },
    c: { ribbon: ['#8098FD', '#F2EADB'], wave: ['#8098FD', '#F2EADB', '#BFF0DD'], bead: '#8098FD', mira: ['#F2EADB', '#DBCFB8', '#FFFFFF', '#2B3BF0'] },
    d: { ribbon: ['#0D0F2E', '#F2EADB'], wave: ['#F2EADB', '#2B3BF0', '#BFF0DD'], bead: '#2B3BF0', mira: ['#F2EADB', '#DBCFB8', '#FFFFFF', '#2B3BF0'] },
  };
  const FIELD = '.t-tide,.t-shore,.t-deep,.t-foam,.t-flare,.sea', SHAPE = /^(path|rect|circle|ellipse|polygon)$/;
  const lum = c => { const [r, g, b] = c.map(v => (v / 255) ** 2.2); return .2126 * r + .7152 * g + .0722 * b; };
  const toneOf = c => { const l = lum(c); return l > .5 ? 'b' : l > .19 ? 'd' : 'c'; };
  const ink = s => { const m = /^rgba?\(([\d.]+),? ([\d.]+),? ([\d.]+)(?:,? ?\/? ?([\d.]+))?/.exec(s); return m && (m[4] === undefined || +m[4] > .5) ? [+m[1], +m[2], +m[3]] : null; };
  // a picture: the average colour around the pointer, read once from a small copy of it (never from a film or a canvas: too slow)
  const copies = new WeakMap(), PX = 40;
  function sample(el, x, y) {
    const nw = el.naturalWidth, nh = el.naturalHeight, r = el.getBoundingClientRect(); if (!nw || !nh || !r.width) return null;
    let c = copies.get(el);
    if (!c || c.src !== el.currentSrc) {
      const v = D.createElement('canvas'), g = v.getContext('2d', { willReadFrequently: true }); v.width = v.height = PX;
      c = { src: el.currentSrc, px: null };
      try { g.drawImage(el, 0, 0, PX, PX); c.px = g.getImageData(0, 0, PX, PX).data; } catch (e) { /* a picture from another site */ }
      copies.set(el, c);
    }
    if (!c.px) return null;
    const cover = getComputedStyle(el).objectFit === 'cover', k = cover ? max(r.width / nw, r.height / nh) : 0, w = cover ? nw * k : r.width, h = cover ? nh * k : r.height;
    const u = (x - r.left - (r.width - w) / 2) / w * PX | 0, t = (y - r.top - (r.height - h) / 2) / h * PX | 0, s = [0, 0, 0, 0];
    for (let j = t - 1; j <= t + 1; j++) for (let i = u - 1; i <= u + 1; i++) { if (i < 0 || j < 0 || i >= PX || j >= PX) continue; const o = (j * PX + i) * 4; if (c.px[o + 3] < 128) continue; for (let q = 0; q < 3; q++) s[q] += c.px[o + q]; s[3]++; }
    return s[3] ? s.slice(0, 3).map(v => v / s[3]) : null;
  }
  // the home film is light or dark by the frame: ask it (index.html)
  function look(el, x, y) {
    const sea = el.closest && el.closest('.sea');
    if (sea) {
      let day = false; try { day = !!window.MIRAS_FILM.light(x - 40, y - 40, x + 40, y + 40); } catch (e) { /* no film */ }
      if (sea.classList.contains('mc-day') !== day) sea.classList.toggle('mc-day', day);
      return day ? 'b' : 'c';
    }
    for (const n of D.elementsFromPoint(x, y)) {
      if (n === root || n === D.body || n === html) continue;
      if (n.tagName === 'CANVAS') continue; if (n.tagName === 'VIDEO') return 'c'; if (n.tagName === 'IMG') { const c = sample(n, x, y); if (c) return toneOf(c); continue; }
      const cs = getComputedStyle(n), c = SHAPE.test(n.tagName) ? +cs.fillOpacity > .5 && +cs.opacity > .5 && ink(cs.fill) : ink(cs.backgroundColor);
      if (c) return toneOf(c);
    }
    return 'b';
  }
  let ground = null, lookAt = 0;
  function tint(el, now, x, y) { // the system cursor follows the field by itself (cursor.css); here only what differs from it
    if (!el || !el.closest) return;
    if (el === ground && now - lookAt < (el.tagName === 'IMG' || el.closest('.sea') ? 90 : 1e9)) return;
    const t = look(el, x, y); lookAt = now;
    if (ground) ground.classList.remove('mc-b', 'mc-c', 'mc-d');
    ground = el; tone = t;
    const f = el.closest(FIELD), own = !f || f.matches('.sea') ? null : f.matches('.t-shore,.t-foam') ? 'b' : f.matches('.t-flare') ? 'd' : 'c';
    if (own && own !== t) el.classList.add('mc-' + t);
  }

  /* ================= the layer ================= */
  const FIN = 'M1.28 2.37C1.19 1.45 1.6 1.21 2.37 1.72C2.37 1.72 11.02 7.5 11.02 7.5C12.67 8.6 12.47 9.4 10.5 9.6C10.5 9.6 7.06 9.94 7.06 9.94C6.78 9.97 6.5 10.14 6.34 10.37C6.34 10.37 4.43 13.25 4.43 13.25C3.32 14.9 2.53 14.7 2.33 12.72C2.33 12.72 1.28 2.37 1.28 2.37Z'; // the same pointer as the system cursor
  // a drawing as commands and points, so her hair can bend
  const parse = d => d.match(/[MCZ]|-?[\d.]+ -?[\d.]+/g).map(q => /[MCZ]/.test(q) ? q : q.split(' ').map(Number));
  const HEAD = parse('M757 953C640 925 530 870 450 795C390 735 345 655 300 548C272 480 222 416 160 416C118 416 98 440 98 465C98 485 112 496 128 496C140 496 143 488 150 489C156 500 148 546 95 546C40 546 9 500 9 440C9 350 90 284 195 284C250 284 285 286 320 276C400 255 450 205 530 145C630 65 760 8 905 8C1200 8 1437 230 1437 515C1437 760 1230 972 968 972C890 972 820 968 757 953Z');
  const LIGHTS = ['M60 535C20 500 15 430 45 395C75 360 110 352 150 352C215 352 265 390 320 430C355 456 385 456 415 478C470 520 480 590 510 670C550 770 610 840 690 890C750 925 800 945 872 967C760 958 560 900 450 795C390 735 345 655 300 548C272 480 222 416 160 416C118 416 98 440 98 458C88 480 62 485 60 495C54 510 55 525 60 535Z',
    'M248 333C330 375 400 370 470 335C580 280 660 195 857 209C770 220 710 260 660 310C590 380 530 443 445 443C360 440 310 390 248 333Z'].map(parse);
  const bend = (G, a) => { // the hair, left of the face, turns more and more towards its tip
    let s = '';
    for (const q of G) {
      if (q.length === 1) { s += q; continue; }
      let [x, y] = q; if (x < 700) { const w = a * ((700 - x) / 700) ** 1.5, c = cos(w), n = sin(w), X = x - 700, Y = y - 330; x = 700 + X * c - Y * n; y = 330 + X * n + Y * c; }
      s += Math.round(x) + ' ' + Math.round(y) + ' ';
    }
    return s;
  };
  let root = null, E = null;
  const mk = (tag, attrs, parent) => { const n = D.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.append(n); return n; };
  function build() {
    const css = D.createElement('style');
    css.textContent = '.mira-cursor{position:fixed;inset:0;width:100%;height:100%;z-index:45;pointer-events:none;overflow:hidden;contain:strict}@media print{.mira-cursor{display:none}}';
    D.head.append(css);
    root = mk('svg', { class: 'mira-cursor', 'aria-hidden': 'true', focusable: 'false' });
    mk('rect', { x: -300, y: -400, width: 600, height: 400.4 }, mk('clipPath', { id: 'mc-air' }, mk('defs', {}, root))); // what is above the water shows
    const rib = [0, 1].map(() => mk('path', {}, root)), rings = [0, 1].map(() => mk('ellipse', { fill: 'none' }, root));
    const stage = mk('g', { display: 'none' }, root), air = mk('g', { 'clip-path': 'url(#mc-air)' }, stage), world = mk('g', {}, stage), P = (c, g, d) => mk('path', { d: d || '', 'data-c': c }, g);
    const ripple = mk('ellipse', { fill: 'none', 'data-s': 0, cx: 0, cy: 0 }, world), behind = P(2, world), turnFar = [0, 1, 2].map(() => mk('path', {}, world)), her = mk('g', { 'clip-path': 'url(#mc-air)' }, world);
    const limb = g => [150, 196].map(w => mk('path', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'data-w': w, 'data-s': 0 }, g));
    const far = limb(her), body = P(0, her), glow = P(2, her), neck = P(1, her), head = mk('g', {}, her);
    const skull = P(0, head), hair = LIGHTS.map(() => P(2, head));
    mk('ellipse', { cx: 958, cy: 638, rx: 330, ry: 284, 'data-c': 1 }, head);
    const face = mk('g', {}, head), eyes = [[840, 664, 75, 128, 0], [1255, 677, 54, 121, 10]].map(e => mk('ellipse', { rx: e[2], ry: e[3], 'data-c': 3 }, mk('g', { transform: `translate(${e[0]} ${e[1]}) rotate(${e[4]})` }, face)));
    P(3, face, 'M977 829C1010 848 1060 852 1097 834C1070 868 1008 874 977 829Z');
    const near = limb(her), roll = mk('g', { 'clip-path': 'url(#mc-air)' }, world), crest = P(0, roll), foam = P(2, roll), swell = P(0, world), streaks = [0, 1, 2].map(() => P(2, world)), hand = mk('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'data-s': 0, display: 'none' }, world), bead = mk('g', { display: 'none' }, world);
    for (const w of [176, 72, 74, 70, 72]) mk('path', { 'stroke-width': w }, hand); // palm, index, middle, ring, thumb
    mk('circle', { r: 3.6 }, bead); mk('path', { d: 'M-2 -.2C-1.9 -1.35 -1.2 -1.95 -.2 -2.05', fill: 'none', stroke: '#FFFFFF', 'stroke-width': .95, 'stroke-linecap': 'round' }, bead);
    const drops = Array.from({ length: 16 }, (_, i) => mk('circle', { 'data-c': i % 4 === 3 ? 2 : 0 }, world)), turnNear = [0, 1, 2].map(() => mk('path', {}, world)), fin = P(0, air, FIN);
    E = { rib, rings, stage, world, ripple, behind, far, body, glow, neck, near, head, skull, hair, face, eyes, hand, bead, turnFar, turnNear, crest, foam, swell, streaks, drops, fin };
    D.body.append(root);
  }
  function paint(t) {
    E.stage.querySelectorAll('[data-c]').forEach(n => n.setAttribute('fill', INK[t].mira[n.dataset.c]));
    E.stage.querySelectorAll('[data-s]').forEach(n => n.setAttribute('stroke', INK[t].mira[n.dataset.s]));
    for (const g of [E.turnFar, E.turnNear]) g.forEach((n, j) => n.setAttribute('fill', INK[t].wave[j]));
    E.bead.firstChild.setAttribute('fill', INK[t].bead);
  }

  /* ================= the ribbon: a chain that trails the cursor, two thin strands of one wave ================= */
  const N = 32, LINK = 58, chain = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
  const LAYERS = [{ w: 6.4, a: 1.25, p: .75 }, { w: 5.4, a: 1, p: 0 }];
  const SIZE = 15, BELLY = { x: 3.6, y: 5.9 }; // how tall it is; from the tip, which is the hot spot, to the middle of it
  let ptr = { x: -1, y: -1 }, headP = { x: 0, y: 0 }, seeded = false, tone = 'b', inks = null, sway = 0, ribOn = false;
  const belly = () => ({ x: ptr.x + BELLY.x, y: ptr.y + BELLY.y });
  const seed = () => { const b = belly(); for (const c of chain) { c.x = b.x; c.y = b.y; } headP = b; seeded = true; };
  const wipe = () => { if (ribOn) { ribOn = false; for (const r of E.rib) r.setAttribute('d', ''); } };
  function ribbon(dt) {
    Object.assign(chain[0], headP);
    const k = 1 - exp(-dt * LINK);
    for (let i = 1; i < N; i++) { const c = chain[i], b = chain[i - 1]; c.x += (b.x - c.x) * k; c.y += (b.y - c.y) * k; }
    const s = [0]; for (let i = 1; i < N; i++) s.push(s[i - 1] + hypot(chain[i].x - chain[i - 1].x, chain[i].y - chain[i - 1].y));
    const L = s[N - 1];
    if (L < 2.5) { wipe(); return L; }
    ribOn = true; sway += dt * 6.5;
    // its colours cross over with the ground under the pointer
    const goal = INK[tone].ribbon.map(rgb), m = inks ? 1 - exp(-dt * 12) : 1; inks = goal.map((c, j) => c.map((v, i) => inks ? lerp(inks[j][i], v, m) : v));
    const full = clamp(L / 190, 0, 1), amp = 7.5 * full, wl = 13 + 9 * clamp(L / 700, 0, 1);
    LAYERS.forEach((Y, j) => {
      const A = [], B = [];
      for (let i = 0; i < N; i++) {
        const a = chain[max(0, i - 1)], b = chain[min(N - 1, i + 1)], q = hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / q, ny = (b.x - a.x) / q;
        const u = s[i] / L, o = amp * Y.a * sin(PI * u ** .8) * sin(s[i] / wl - sway + Y.p), w = Y.w * full * sin(PI * u ** .55) * .5 + (i === 0 || i === N - 1 ? 0 : .12);
        A.push([chain[i].x + nx * (o + w), chain[i].y + ny * (o + w)]); B.push([chain[i].x + nx * (o - w), chain[i].y + ny * (o - w)]);
      }
      E.rib[j].setAttribute('d', loop(A, B)); E.rib[j].setAttribute('fill', `rgb(${inks[j].map(v => v | 0)})`);
    });
    return L;
  }
  // a smooth line through points: quadratics that meet at the midpoints
  function soft(p) {
    let d = ''; const n = p.length;
    for (let i = 1; i < n - 1; i++) d += 'Q' + f2(p[i][0]) + ' ' + f2(p[i][1]) + ' ' + f2((p[i][0] + p[i + 1][0]) / 2) + ' ' + f2((p[i][1] + p[i + 1][1]) / 2);
    return d + 'L' + f2(p[n - 1][0]) + ' ' + f2(p[n - 1][1]);
  }
  const loop = (A, B) => { B.reverse(); return 'M' + f2(A[0][0]) + ' ' + f2(A[0][1]) + soft(A) + 'L' + f2(B[0][0]) + ' ' + f2(B[0][1]) + soft(B) + 'Z'; };
  // two rings open on the water where the pointer presses; they thin out to nothing
  let ringAt = -1, ringP = { x: 0, y: 0 };
  function rings(now) {
    if (ringAt < 0) return false;
    let live = false;
    E.rings.forEach((r, i) => {
      const u = span(now, ringAt + i * 130, ringAt + 800 + i * 130), e = out3(u); if (u < 1) live = true;
      r.setAttribute('cx', ringP.x); r.setAttribute('cy', ringP.y); r.setAttribute('rx', f1(3 + e * (26 - i * 9))); r.setAttribute('ry', f1((3 + e * (26 - i * 9)) * .34));
      r.setAttribute('stroke-width', u > 0 && u < 1 ? (1.8 * (1 - u)).toFixed(2) : 0);
    });
    if (!live) ringAt = -1;
    return live;
  }
  function ring(now, x, y) { ringAt = now; ringP = { x: f1(x), y: f1(y) }; const c = INK[tone].ribbon; E.rings[0].setAttribute('stroke', c[1]); E.rings[1].setAttribute('stroke', c[0]); wake(); }

  /* ================= room: small words and controls must stay readable ================= */
  const HOT = 'a[href],button,summary,select,input,textarea,label,[role=button],[contenteditable=true],tspan[data-swell],iframe,video[controls]';
  const WORDS = 'h1,h2,h3,h4,p,li,dt,dd,label,figcaption,a,button,summary,legend,td,th,time,span', CONTROLS = 'button,input,select,textarea,label,.pill';
  function words(x0, y0, x1, y1) { // the boxes of the small words and the controls that touch this part of the window
    const list = [], range = D.createRange(), hit = r => r.width > 3 && r.right > x0 && r.left < x1 && r.bottom > y0 && r.top < y1;
    const seen = el => hit(el.getBoundingClientRect()) && !el.closest('[inert],[hidden],.mnav,.sr-only') && (!el.checkVisibility || el.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
    for (const el of D.querySelectorAll(WORDS)) { if (!seen(el)) continue; range.selectNodeContents(el); for (const r of range.getClientRects()) if (hit(r) && r.height < 58) list.push(r); }
    for (const el of D.querySelectorAll(CONTROLS)) if (seen(el)) list.push(el.getBoundingClientRect());
    return list;
  }

  /* ================= she rides a wave. Pixels from the middle of the foot of the wave, up is negative, always drawn as if she
     rides to the right (to the left is mirrored). The wave runs under her, so she stays where the cursor was ================= */
  const U = .03, LONG = 1450, M = 15, HOP = .42; // pixels per unit of her drawing; how long her body is, in units; points along it; the pointer dives
  const RIDE = { grow: [.26, 1.05], rise: .4, run: [.5, 1], calm: [2.6, 3.9], air: [1.62, 2.42], hand: 3.4, end: 7.5 }, SHORT = { ...RIDE, hand: 0, calm: [9, 10], air: [9, 10], sink: [1.35, 1.9], back: 1.75, end: 2.15 };
  // how far the water has run at the time t: it gathers speed, then slows to a stop
  const SPEED = 78, runOf = (R, t) => { const [a, b] = R.run, [c, d] = R.calm, I = x => x * x * x * x * (x * x - 3 * x + 2.5); // I: the area under ease()
    const up = t < b ? (b - a) * I(span(t, a, b)) : (b - a) / 2 + min(t, c) - b; return SPEED * (t <= c ? up : up + (d - c) * (span(t, c, d) - I(span(t, c, d)))); };
  const bell = x => sin(PI * clamp(x, 0, 1)) ** 2;
  // the stream of her body: half its width at a distance behind the neck, in units
  const WIDE = [[0, 118], [130, 192], [330, 212], [600, 200], [850, 150], [1150, 74], [1450, 0]];
  const wide = d => { let i = 1; while (i < WIDE.length - 1 && WIDE[i][0] < d) i++; const [a, b] = [WIDE[i - 1], WIDE[i]], u = clamp((d - a[0]) / (b[0] - a[0]), 0, 1); return lerp(a[1], b[1], u * u * (3 - 2 * u)); };

  function sea(R, t) { // the wave at the time t
    const run = runOf(R, t), sink = R.sink ? 1 - ease(span(t, ...R.sink)) : 1, g = ease(span(t, ...R.grow)) * sink, calmly = 1 - ease(span(t, R.calm[0], R.calm[1])), chop = 5 * g * calmly;
    const curl = (.42 * ease(span(t, .75, 1.6)) + .58 * ease(span(t, 2.2, 3.7))) * sink;
    const env = x => ease(span(x, -46, -6)) * (1 - span(x, -2, 44)) ** 1.35;
    const top = x => -env(x) * ((12 + 4 * curl) * g + chop * sin(TAU * (x + run) / 66 - 1.1));
    return { run, g, curl, calmly, env, top };
  }
  function pose(R, t) { // everything about her at the time t
    const W = sea(R, t), at = q => { const w = sea(R, q), x = -13 + 6 * sin(TAU * .42 * (q - .5)) * ease(span(q, .7, 1.3)) * w.calmly; return [x, w.top(x)]; };
    const [x, y0] = at(t), a = at(t - .06), b = at(t + .06), heave = (a[1] + b[1] - 2 * y0) / .0036, air = bell(span(t, ...R.air)) * 13;
    const s = max(0, t - R.rise), up = 1 - exp(-5.6 * s) * (cos(4.2 * s) + 5.6 / 4.2 * sin(4.2 * s)), down = R.sink ? ease(span(t, ...R.sink)) : 0; // out of the water, with one soft swell past her place
    const y = y0 - air + 64 * (1 - up) + 64 * down, slope = Math.atan((W.top(x + 7) - W.top(x - 7)) / 14), sway = sin(TAU * W.run / 132) * W.calmly;
    const lean = slope * .4 + .4 + sway * .08 - .2 * bell(span(t, R.air[0] - .15, R.air[1] - .1)) , low = .13 * Math.tanh(-heave * .0042) + .16 * bell(span(t, R.air[0] - .42, R.air[0] + .12)) + .2 * bell(span(t, R.air[1] - .22, R.air[1] + .4)); // she bends her knees
    const tall = 25.5 * (1 - low), nx = x + sin(lean) * tall + 1.5, ny = y - cos(lean) * tall, fx = x - 5, fy = y + 1.4;
    // her body: down from the neck, then back along the water, where it becomes her wake
    const line = [], c1 = [nx - 1 - sin(lean) * 5, ny + 11], c2 = [x + 5.5, y - 4];
    for (let i = 0; i <= 18; i++) { const u = i / 18, v = 1 - u; line.push([v * v * v * nx + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * fx, v * v * v * ny + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * fy]); }
    const lift = (fy - W.top(fx)); for (let i = 1; i <= 14; i++) { const u = i / 14, X = fx - 34 * u; line.push([X, W.top(X) + lerp(lift, 1.2, ease(min(1, u * 1.5)))]); }
    const B = [line[0]]; let k = 0, run = 0; for (let m = 1; m < M; m++) { const want = LONG * U * m / (M - 1); let l = 0; while (k < line.length - 2 && run + (l = hypot(line[k + 1][0] - line[k][0], line[k + 1][1] - line[k][1])) < want) { run += l; k++; } l = hypot(line[k + 1][0] - line[k][0], line[k + 1][1] - line[k][1]) || 1; const u = clamp((want - run) / l, 0, 1); B.push([lerp(line[k][0], line[k + 1][0], u), lerp(line[k][1], line[k + 1][1], u)]); }
    const wing = ease(span(t, .75, 1.25)) * (1 - down), aloft = bell(span(t, R.air[0] - .05, R.air[1] + .1));
    return { W, B, feet: [x, y], out: up > .05 && down < .98, turn: (lean - .4) * .7 + .06 + slope * .15, hair: (sin(TAU * W.run / 88) * .1 + .06) * W.calmly - clamp((up - 1) * -.6, 0, .7) + aloft * .14,
      arms: [lerp(158, 84, wing) - sway * 13 - aloft * 22, lerp(158, 66, wing) - sway * 11 - aloft * 18], long: [lerp(300, 520, wing), lerp(300, 650, wing)], look: [.8, .15 * W.calmly],
      wink: max(1 - span(t, .5, .66), bell(span(t, 6.15, 6.35))), hand: R.hand && t > R.hand ? gesture(t - R.hand) : null };
  }
  // after the ride she lifts one finger and calls a wave out of the water. It turns around her, behind her and in front, and
  // gathers into a drop on her fingertip. Seconds from the moment her hand begins to move
  const BIG = 1.75, FINGERS = [{ o: 56, a: -15, l: 160 }, { o: 2, a: 3, l: 176 }, { o: -52, a: 21, l: 148 }, { o: 58, a: -66, l: 118 }]; // index, middle, ring, thumb: where it grows, its way, its length
  const CALL = { turn: [.5, 2.6], gather: [2.4, 3.05], bead: [2.7, 3.7] }, ROUND = 38, CROWN = [-2.3, -12.5]; // CROWN: the middle of her head, from her neck
  const smooth = x => x * x * x * (x * (x * 6 - 15) + 10);
  function around(t) { // the head of the wave: pixels from the middle of her head; z is behind (-) or in front (+)
    const u = span(t, ...CALL.turn), e = lerp(u, u * u * (3 - 2 * u), .55), a = PI * .5 + 1.75 * TAU * e, R = ROUND * out3(span(u, 0, .3));
    const y = lerp(36, -1.2, smooth(e)); // out of the water, up to her hand
    return { x: cos(a) * R + 1.8, y: y + sin(a) * R * .34, z: sin(a) + .05 };
  }
  function gesture(t) { // her hand, measured from her neck; it follows the wave a little
    const w = around(t), v = smooth(span(t, ...CALL.gather)), hold = ease(span(t, CALL.turn[0] - .1, CALL.turn[0] + .4)) * (1 - v), cx = w.x / ROUND, open = 1 - ease(span(t, .22, .62));
    return { t, w, v, hold, come: ease(span(t, 0, .6)), aim: 1, fold: [open, .9, .95, max(open, .22)], dir: lerp(-72, -80, v) + cx * 13 * hold, palm: [lerp(26, 27.5, v) + cx * 3.6 * hold, lerp(.5, 3, v) + w.z * 2.7 * hold] };
  }
  const tipOf = H => { const q = hand(H, H.dir)[0], k = U * lerp(.8, BIG, H.come); return [H.palm[0] + q[0] * k, H.palm[1] + q[1] * k]; };
  function lead(t) { // the same from her neck, on its way to her fingertip
    const w = around(t), v = smooth(span(t, ...CALL.gather)), x = w.x + CROWN[0], y = w.y + CROWN[1]; if (!v) return { x, y, z: w.z };
    const q = tipOf(gesture(t)); return { x: lerp(x, q[0], v), y: lerp(y, q[1] - 1.8, v), z: lerp(w.z, 1, v) };
  }
  const SWIRL = [{ w: 7.2, a: 1.3, p: 1 }, { w: 5.2, a: 1, p: 0 }, { w: 1.6, a: .85, p: -.7 }], T = 34;
  function swirl(H, neck) {
    const ways = [...E.turnFar, ...E.turnNear], C = []; if (!H || H.t < CALL.turn[0]) { ways.forEach(n => hide(n, true)); hide(E.bead, true); return; }
    for (let i = 0; i < T; i++) { const c = lead(H.t - i * .0262); C.push({ x: c.x + neck[0], y: c.y + neck[1], z: c.z }); } // each point is where the head was a moment ago
    const s = [0]; for (let i = 1; i < T; i++) s.push(s[i - 1] + hypot(C[i].x - C[i - 1].x, C[i].y - C[i - 1].y));
    const L = s[T - 1], off = L < 1.6; ways.forEach(n => hide(n, off));
    if (!off) {
      const full = clamp(L / 120, 0, 1), fat = clamp(L / 52, 0, 1), amp = 3.1 * full, wl = 7 + 4.6 * clamp(L / 450, 0, 1);
      const runs = []; for (let i = 0, a = 0; i < T; i++) if (i === T - 1 || (C[i + 1].z < 0) !== (C[a].z < 0)) { runs.push([a, min(T - 1, i + 1), C[a].z < 0]); a = i + 1; } // where it goes behind her
      SWIRL.forEach((Y, j) => {
        const A = [], B = [], d = ['', ''];
        for (let i = 0; i < T; i++) {
          const a = C[max(0, i - 1)], b = C[min(T - 1, i + 1)], q = hypot(b.x - a.x, b.y - a.y) || 1, nx = -(b.y - a.y) / q, ny = (b.x - a.x) / q, u = s[i] / L;
          const o = amp * Y.a * sin(PI * u ** .8) * sin(s[i] / wl - H.t * 7 + Y.p), w = Y.w * fat * sin(PI * u ** .62) * .5 + (i === 0 || i === T - 1 ? 0 : .1);
          A.push([C[i].x + nx * (o + w), C[i].y + ny * (o + w)]); B.push([C[i].x + nx * (o - w), C[i].y + ny * (o - w)]);
        }
        for (const [a, b, back] of runs) if (b > a) d[back ? 0 : 1] += loop(A.slice(a, b + 1), B.slice(a, b + 1));
        E.turnFar[j].setAttribute('d', d[0]); E.turnNear[j].setAttribute('d', d[1]);
      });
    }
    const k = out3(span(H.t, ...CALL.bead)), q = tipOf(H); hide(E.bead, k < .02); // the drop grows as the wave runs into it
    if (k >= .02) E.bead.setAttribute('transform', `translate(${f2(neck[0] + q[0])} ${f2(neck[1] + q[1] - 1.8 - 3.1 * k)}) scale(${k.toFixed(3)})`);
  }
  // the fingers for a palm at 0 0, in units: [tip, root, knuckle]
  const hand = (H, dir) => FINGERS.map((F, i) => {
    const a = dir * RAD, ux = cos(a), uy = sin(a), px = uy, py = -ux, thumb = i === 3, c = H.fold[i], an = (dir + F.a * (1 - .5 * H.aim * !i)) * RAD, l = F.l * (1 - .8 * c) + (i ? 0 : H.aim * 40), o = F.o, up = thumb ? -4 : 46;
    const bx = ux * up + px * o, by = uy * up + py * o, mx = bx + cos(an) * l * .52, my = by + sin(an) * l * .52, e = an + c * .22; return [mx + cos(e) * l * .48, my + sin(e) * l * .48, bx, by, mx, my];
  });
  function fingers(H, x, y, dir) { // draws the hand around the end of her arm
    const k = U * lerp(.8, BIG, H.come), a = dir * RAD, c = cos(a), n = sin(a); E.hand.setAttribute('transform', `translate(${f2(x)} ${f2(y)}) scale(${k.toFixed(5)})`);
    [`M${f1(-c * 14)} ${f1(-n * 14)}L${f1(c * 16)} ${f1(n * 16)}`, ...hand(H, dir).map(p => `M${f1(p[2])} ${f1(p[3])}Q${f1(p[4])} ${f1(p[5])} ${f1(p[0])} ${f1(p[1])}`)].forEach((v, i) => E.hand.children[i].setAttribute('d', v));
  }
  function arm(g, side, B, deg, long, H) { // from the shoulder; 0 degrees = up along her body, 180 = down along it
    const [x, y] = B[1], fx = B[0][0] - B[2][0], fy = B[0][1] - B[2][1], l = hypot(fx, fy) || 1, ux = fx / l, uy = fy / l, nx = -uy * side, ny = ux * side, w = 120 * U, len = long * U;
    const sx = x + ux * .6 + nx * w, sy = y + uy * .6 + ny * w, a = deg * RAD, dx = ux * cos(a) + nx * sin(a), dy = uy * cos(a) + ny * sin(a); let hx = sx + dx * len, hy = sy + dy * len;
    if (H) { hx = lerp(hx, B[0][0] + H.palm[0], H.come); hy = lerp(hy, B[0][1] + H.palm[1], H.come); fingers(H, hx, hy, lerp(atan2(dy, dx) / RAD, H.dir, H.come)); } // the palm goes up beside her face
    if (side > 0) hide(E.hand, !H);
    const bow = lerp(len * .16, 5.5, H ? H.come : 0), mx = (sx + hx) / 2 - ux * bow, my = (sy + hy) / 2 - uy * bow; // a soft elbow
    g[0].setAttribute('d', `M${f2(sx)} ${f2(sy)}Q${f2(mx)} ${f2(my)} ${f2(hx)} ${f2(hy)}`);
    const ex = hx - mx, ey = hy - my, m = hypot(ex, ey) || 1; g[1].setAttribute('d', `M${f2(hx - ex / m * 1.4)} ${f2(hy - ey / m * 1.4)}L${f2(hx + ex / m * .6)} ${f2(hy + ey / m * .6)}`);
  }
  const hide = (n, v) => { const s = v ? 'none' : 'inline'; if (n.getAttribute('display') !== s) n.setAttribute('display', s); };
  function wave(W) {
    const { top, env, g, curl, run } = W, A = [], B = [], C = [], D2 = [];
    for (let x = -46; x <= 45; x += 3.5) { const y = top(x); A.push([x, y]); B.push([x, 2.4 * env(x) ** .5 * g]); C.push([x - 6, y * 1.1 - 2 * env(x) * g]); D2.push([x - 6, 0]); }
    E.swell.setAttribute('d', loop(A, B)); E.behind.setAttribute('d', loop(C, D2));
    // the crest: a stream that rises out of the wave in front of her and rolls over
    const n = 22, len = lerp(12, 59, curl), turn = lerp(24, 232, curl) * RAD, L = [], R = [], G = [[], []]; let x = 0, y = top(0) + 8, a = -lerp(14, 50, curl) * RAD, sum = 0;
    const roll = u => .1 + ease(span(u, .3, .62)); for (let i = 0; i < n; i++) sum += roll(i / (n - 1)); // straight up first, then round and round
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), w = lerp(4, 9.5, curl) * (1 - u) ** .9 * (1 - .25 * sin(PI * u)) + 1.5 * (1 - u ** 6), nx = -sin(a), ny = cos(a);
      L.push([x - nx * w, y - ny * w]); R.push([x + nx * w, y + ny * w]); const v = span(u, .2, 1), q = sin(PI * v ** .8) * .7; G[0].push([x - nx * w * .99, y - ny * w * .99]); G[1].push([x - nx * w * (.99 - q), y - ny * w * (.99 - q)]);
      a += turn * roll(u) / sum; x += cos(a) * len / n; y += sin(a) * len / n;
    }
    hide(E.crest, g < .05); hide(E.foam, curl < .05); E.crest.setAttribute('d', loop(L, R)); E.foam.setAttribute('d', loop(G[0], G[1]));
    // light on the water runs with it, so the wave is seen to move
    E.streaks.forEach((s, i) => {
      const span0 = 74, c = ((i * span0 / 3 + 20 - run) % span0 + span0) % span0 - 42, l = 9.5, P = [], Q = [], deep = [4.2, 7.6, 5.4][i];
      for (let j = 0; j <= 8; j++) { const u = j / 8, X = c + (u * 2 - 1) * l, h = min(-top(X), 16), y = top(X) + deep * h / 12, w = 1.15 * sin(PI * u) * clamp(h / 9, 0, 1) + .02; P.push([X, y - w]); Q.push([X, y + w]); }
      s.setAttribute('d', loop(P, Q));
    });
  }
  function draw(p) {
    const { B } = p, L = [], R = [], G = [[], []], nrm = [];
    wave(p.W); [...E.far, E.body, E.glow, E.neck, ...E.near, E.head].forEach(n => hide(n, !p.out)); if (!p.out) { hide(E.hand, true); swirl(null); return; }
    for (let i = 0; i < M; i++) {
      const a = B[max(0, i - 1)], b = B[min(M - 1, i + 1)], q = hypot(a[0] - b[0], a[1] - b[1]) || 1, nx = -(a[1] - b[1]) / q, ny = (a[0] - b[0]) / q, d = i / (M - 1) * LONG, w = wide(d) * U; nrm.push([nx, ny]);
      L.push([B[i][0] - nx * w, B[i][1] - ny * w]); R.push([B[i][0] + nx * w, B[i][1] + ny * w]);
      const u = span(d, 180, 1350), g = sin(PI * u ** .8) * .7; G[0].push([B[i][0] - nx * w * .99, B[i][1] - ny * w * .99]); G[1].push([B[i][0] - nx * w * (.99 - g), B[i][1] - ny * w * (.99 - g)]);
    }
    E.body.setAttribute('d', loop(L, R)); E.glow.setAttribute('d', loop(G[0], G[1]));
    // the shade her head throws on her chest
    const c = B[0], n = nrm[0], b = B[3], nb = nrm[3], w0 = 118 * U, m = B[2], nm = nrm[2];
    E.neck.setAttribute('d', `M${f2(c[0] - n[0] * w0)} ${f2(c[1] - n[1] * w0)}Q${f2(m[0] + nm[0] * .8)} ${f2(m[1] + nm[1] * .8)} ${f2(b[0] - nb[0] * .4)} ${f2(b[1] - nb[1] * .4)}Q${f2(m[0] + nm[0] * 4.8)} ${f2(m[1] + nm[1] * 4.8)} ${f2(c[0] + n[0] * w0)} ${f2(c[1] + n[1] * w0)}Z`);
    arm(E.far, -1, B, p.arms[0], p.long[0]); arm(E.near, 1, B, p.arms[1], p.long[1], p.hand); swirl(p.hand, c);
    if (p.hand) {
      const H = p.hand, l = lead(H.t), lx = l.x - CROWN[0], ly = l.y - CROWN[1], m = max(9, hypot(lx, ly)), go = ease(span(H.t, .15, .65));
      p.look = [lerp(p.look[0], clamp(lx / m * 46, -52, 30) / 34, go), lerp(p.look[1], clamp(ly / m * 30, -30, 22) / 40, go)]; p.turn += H.hold * H.w.x * .0019;
    }
    E.head.setAttribute('transform', `translate(${f2(c[0])} ${f2(c[1])}) rotate(${f2(p.turn / RAD)}) scale(${U}) translate(-868 -938)`);
    E.skull.setAttribute('d', bend(HEAD, p.hair)); E.hair.forEach((h, i) => h.setAttribute('d', bend(LIGHTS[i], p.hair)));
    E.face.setAttribute('transform', `translate(${f1(p.look[0] * 34)} ${f1(p.look[1] * 40)})`); E.eyes.forEach(e => e.setAttribute('transform', `scale(1 ${max(.05, 1 - p.wink * .95).toFixed(3)})`));
  }
  // drops fly off behind her while the water runs, and a few more where she lands
  const SPRAY = Array.from({ length: 16 }, (_, i) => { const r = q => { const v = sin((i + 1) * q) * 43758.5; return v - Math.floor(v); }; return { at: i < 11 ? .95 + i * .165 : 0, x: i < 11 ? -14 - 6 * r(12.9) : -6 + (i - 13) * 5, vx: i < 11 ? -26 - 26 * r(78.2) : (i - 13) * 20 - 12, vy: 44 + 38 * r(37.7), r: .75 + .75 * r(93.9) }; });
  function spray(R, t) {
    E.drops.forEach((n, i) => { const e = SPRAY[i], t0 = e.at || R.air[1] - .1, u = t - t0, y = u > 0 ? sea(R, t0).top(e.x) - e.vy * u + 150 * u * u : 0, x = e.x + e.vx * u, on = u > 0 && u < .8 && (!R.sink || t0 < R.sink[0] - .3) && y < sea(R, t).top(x) + 1; hide(n, !on); if (on) { n.setAttribute('cx', f2(x)); n.setAttribute('cy', f2(y)); n.setAttribute('r', f2(e.r * min(1, u * 16) * (1 - .4 * u))); } });
    const u = span(t, HOP - .1, HOP + .7), on = u > 0 && u < 1, k = out3(u); hide(E.ripple, !on); if (on) { E.ripple.setAttribute('rx', f2(3 + 34 * k)); E.ripple.setAttribute('ry', f2((3 + 34 * k) * .2)); E.ripple.setAttribute('stroke-width', f2(1.7 * (1 - u) ** 1.3)); }
  }

  let S = null; // the visit in progress
  function visit(now) {
    const el = D.elementFromPoint(ptr.x, ptr.y); if (!el || el.closest(HOT)) return false;
    lookAt = -1e9; tint(el, now, ptr.x, ptr.y); // the film or a picture may have changed since the last move
    const W = innerWidth, H = innerHeight, q = clamp(H / 1000, .82, .98), b = belly(), wet = b.y + 29 * q;
    // where the wave stands, around the pointer; it may move a few pixels to keep clear of small words, never further
    const near = words(b.x - 90, b.y - 90, b.x + 90, b.y + 90); let at = null;
    for (const [dx, dy] of [[0, 0], [0, -14], [0, 14], [-14, 0], [14, 0], [-14, -14], [14, -14], [-14, 14], [14, 14]]) {
      const x = clamp(b.x + dx, 48 * q, W - 48 * q), y = clamp(wet + dy, 80 * q, H - 6);
      if (!near.some(r => min(x + 38 * q, r.right) - max(x - 38 * q, r.left) > 1 && min(y + 3 * q, r.bottom) - max(y - 62 * q, r.top) > 3)) { at = { x, y }; break; }
    }
    const mini = !at;
    S = { t0: now, out: -1, stop: 0, mini, at: at || { x: clamp(b.x, 30, W - 30), y: clamp(b.y + 14, 46, H - 4) }, tip: { ...ptr }, q: mini ? .56 : q, plan: mini ? SHORT : RIDE, el };
    paint(tone); E.world.setAttribute('transform', visits % 2 ? 'scale(-1 1)' : 'scale(1 1)'); for (const n of [...E.far, ...E.near]) n.setAttribute('stroke-width', f2(n.dataset.w * U));
    el.style.setProperty('cursor', 'none', 'important'); return true;
  }
  // the pointer hops up, turns over and dives; after a short ride over words it comes back the same way
  function hop(t) {
    const P = S.plan, back = P.back && t >= P.back, u = back ? P.back + .4 - t : t, on = u < HOP && u >= 0; hide(E.fin, !on); if (!on) return;
    const q = S.q, x0 = (S.tip.x - S.at.x) / q, y0 = (S.tip.y - S.at.y) / q, a = .17, deep = -y0 + 9;
    const y = back ? lerp(0, deep, (u / .4) ** 2) : u < a ? -8 / q * ease(u / a) : lerp(-8 / q, deep, ((u - a) / (HOP - a)) ** 2), turn = back ? 0 : -154 * ease(span(u, .06, HOP - .02)), k = SIZE / 14.7 / q;
    E.fin.setAttribute('transform', `translate(${f2(x0 + BELLY.x / q)} ${f2(y0 + BELLY.y / q + y)}) rotate(${f2(turn)}) scale(${k.toFixed(4)}) translate(${-1 - BELLY.x / SIZE * 14.7} ${-1 - BELLY.y / SIZE * 14.7})`);
  }
  function play(now) {
    const t = S.out < 0 ? (now - S.t0) / 1000 : S.stop, gone = S.out < 0 ? 0 : span(now, S.out, S.out + 170); if (gone >= 1) { end(); return false; }
    const g = belly(), e = ease(gone), k = S.q * (1 - e), my = -27 * S.q; // she shrinks back into the pointer, around her middle
    E.stage.removeAttribute('display'); E.stage.setAttribute('transform', `translate(${f2(lerp(S.at.x, g.x, e))} ${f2(lerp(S.at.y + my, g.y, e) - my * (1 - e))}) scale(${k.toFixed(4)})`);
    if (S.out < 0 || !S.held) { draw(pose(S.plan, t)); spray(S.plan, t); hop(t); S.held = S.out >= 0; }
    if (S.out < 0 && t >= S.plan.end && S.mini) { end(); return false; }
    return S.out >= 0 || t < S.plan.end;
  }
  function show() { if (S && S.el) { S.el.style.removeProperty('cursor'); S.el = null; } } // the system cursor is back
  function leave(now) { if (!S || S.out >= 0) return; S.stop = (now - S.t0) / 1000; S.out = now; show(); }
  function end() { show(); S = null; if (E) E.stage.setAttribute('display', 'none'); }

  /* ================= over anything you can press the pointer grows and turns orange, and back ================= */
  let hot = null, step = 0, on = null, stepT = 0;
  const bare = () => { if (on) { on.style.removeProperty('cursor'); on = null; } };
  function morph(el, dir) {
    clearTimeout(stepT); bare(); on = el;
    const go = () => { step += dir; if (step <= 0 || step >= 5) { step = clamp(step, 0, 5); bare(); return; } el.style.setProperty('cursor', `var(--h${step})`, 'important'); stepT = setTimeout(go, 22); };
    go();
  }
  function over(e) {
    if (e.pointerType && e.pointerType !== 'mouse' || !e.target.closest) return;
    tint(e.target, performance.now(), e.clientX, e.clientY);
    if (!html.classList.contains('mc')) return;
    const h = e.target.closest('a[href],button:not(:disabled,[aria-disabled=true]),summary,[role=button],label'); if (h === hot) return;
    const was = hot; hot = h; if (h && was) { clearTimeout(stepT); bare(); step = 5; } else if (h) morph(h, 1); else morph(e.target, -1);
  }

  /* ================= the clock: runs while something moves, then stops ================= */
  let raf = 0, last = 0, armed = false, restT = 0, visits = 0, freeAt = 0, anchor = { x: 0, y: 0 };
  function tick(now) {
    raf = 0; const dt = clamp((now - last) / 1000, .001, .05); last = now;
    const p = S ? play(now) : false, g = belly(), k = hypot(headP.x - g.x, headP.y - g.y) > 90 ? 1 - exp(-dt * 26) : 1;
    headP = { x: headP.x + (g.x - headP.x) * k, y: headP.y + (g.y - headP.y) * k };
    const L = ribbon(dt), r = rings(now);
    if (L > 2.5 || r || p || hypot(headP.x - g.x, headP.y - g.y) > .5) wake();
  }
  function wake() { if (!raf) { if (performance.now() - last > 60) last = performance.now() - 16; raf = requestAnimationFrame(tick); } }

  const busy = () => { const a = D.activeElement; return D.hidden || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || !!D.querySelector('dialog[open],.mnav.open,[aria-modal=true]:not([hidden])') || !!String(getSelection() || '').trim(); };
  function rest() {
    if (S || !armed || busy()) return;
    const now = performance.now(); if (now < freeAt) { restT = setTimeout(rest, freeAt - now + 20); return; }
    armed = false; let ok = false; try { ok = visit(now); } catch (e) { end(); }
    if (ok) { visits++; anchor = { x: ptr.x, y: ptr.y }; wake(); }
  }
  function dismiss(cool) { clearTimeout(restT); if (S && S.out < 0) { const n = performance.now(); leave(n); freeAt = n + cool; wake(); } }
  function move(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (!root) build();
    const now = performance.now(), x = e.clientX, y = e.clientY;
    // a hand resting on the mouse still trembles: she stays until it really moves
    if (S && S.out < 0 && hypot(x - anchor.x, y - anchor.y) < 6) return;
    ptr = { x, y }; if (!seeded) seed();
    tint(e.target, now, x, y); dismiss(500);
    armed = true; restT = setTimeout(rest, 460);
    wake();
  }
  const still = () => { armed = false; dismiss(500); };
  const press = e => { still(); if (root && (!e.pointerType || e.pointerType === 'mouse')) ring(performance.now(), e.clientX, e.clientY); };
  const away = () => { still(); seeded = false; if (root) wipe(); };
  const unseen = () => { if (D.hidden) still(); };
  const CALM = ['scroll', 'wheel', 'keydown', 'blur', 'resize'], quiet = { passive: true };
  function start() {
    addEventListener('pointermove', move, quiet); addEventListener('pointerdown', press, quiet); D.addEventListener('pointerover', over, quiet);
    for (const e of CALM) addEventListener(e, still, quiet);
    html.addEventListener('mouseleave', away); D.addEventListener('visibilitychange', unseen); dress();
  }
  function stop() {
    removeEventListener('pointermove', move); removeEventListener('pointerdown', press); D.removeEventListener('pointerover', over);
    for (const e of CALM) removeEventListener(e, still);
    html.removeEventListener('mouseleave', away); D.removeEventListener('visibilitychange', unseen);
    html.classList.remove('mc'); clearTimeout(stepT); bare(); if (ground) { ground.classList.remove('mc-b', 'mc-c', 'mc-d'); ground = null; } away(); if (root) end();
  }
  // the cursor pictures: a style sheet of their own. They show once all of them are ready, so the pointer never blinks
  let sheet = null;
  function dress() {
    if (!SRC || !(window.CSS && CSS.supports('cursor', 'image-set(url("a.png") 2x) 3 3,default'))) return;
    if (sheet) { if (sheet.ready) html.classList.add('mc'); return; }
    sheet = D.createElement('link'); sheet.rel = 'stylesheet'; sheet.href = SRC.replace('cursor.js', 'cursor.css');
    sheet.onload = () => { sheet.ready = true; if (fine.matches && !calm.matches) html.classList.add('mc'); };
    D.head.append(sheet);
  }
  window.MIRAS_CURSOR = { stop, start };
  const set = () => { stop(); if (fine.matches && !calm.matches) start(); };
  fine.addEventListener?.('change', set); calm.addEventListener?.('change', set);
  if (fine.matches && !calm.matches) start();
})();
