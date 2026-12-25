/* The portfolio on the site is a Google Drive folder. This file reads it and turns it into the list the pages show.

   The folder must be shared as "Anyone with the link: Viewer". It is read through Drive's own public folder view, so there is
   no Google key to set up or renew.

     MIRAS Website Portfolio/
       Websites/                      one folder per service (SERVICES below lists the names it understands, English or Arabic)
         Client Name | اسم العميل/    one folder per client or project; the part after | is the Arabic name
           photo.jpg, film.mp4, …     photos, videos and PDFs
           Links (a Google Doc)       one link per line (YouTube, Vimeo, Instagram, TikTok, a website…); other lines are the text
         Another film.mp4             a loose file is a project of its own, named after the file
         Links (a Google Doc)         here each line is a project: Client name https://…

   A file whose name starts with "cover" is the picture on the card. "01 Name", "02 Name" set the order; without numbers the
   newest comes first. */

export const FOLDER = process.env.MIRAS_PORTFOLIO_FOLDER || '';

// the tests point these at a stand-in for Google
const DRIVE = process.env.MIRAS_DRIVE_ORIGIN || 'https://drive.google.com';
const DOCS = process.env.MIRAS_DRIVE_ORIGIN || 'https://docs.google.com';

const MAX_PROJECTS = 120, MAX_PIECES = 40;
const UA = 'Mozilla/5.0 (compatible; PortfolioReader/1.0)';

const SERVICES = [
  ['websites', /web|موقع|مواقع/i],
  ['seo', /\bseo\b|search|بحث/i],
  ['social', /social|سوشيال|تواصل/i],
  ['ads', /\bads?\b|advert|campaign|إعلان|اعلان|حملات/i],
  ['content', /content|video|photo|film|reel|محتوى|فيديو|تصوير|صور/i],
  ['branding', /brand|logo|identity|هوية|علامة|شعار/i],
  ['strategy', /strateg|research|استراتيجي|بحوث/i],
];

/* ---------- reading ---------- */

class Busy extends Error {} // Google is slow or refusing for now: the caller keeps the last good list

async function get(url, { as = 'text', ms = 9000, tries = 2 } = {}) {
  for (let n = 1; ; n++) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'en' }, signal: AbortSignal.timeout(ms) });
      if (res.ok) return as === 'response' ? res : as === 'json' ? await res.json() : await res.text();
      if (res.status !== 429 && res.status < 500) return null; // not shared, or gone
      throw new Busy(`${res.status} from ${new URL(url).host}`);
    } catch (e) {
      if (n >= tries) throw e instanceof Busy ? e : new Busy(e.message);
      await new Promise(r => setTimeout(r, 400 * n));
    }
  }
}

const pool = async (items, run, size = 8) => {
  const out = Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => { while (next < items.length) { const i = next++; out[i] = await run(items[i], i); } }));
  return out;
};

const unescape = s => s.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&quot;/g, '"').replace(/&#x27;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();

const IMAGE = /\.(jpe?g|png|webp|gif|heic|heif|avif|tiff?|bmp)$/i, VIDEO = /\.(mp4|mov|m4v|webm|mkv|avi|mpe?g)$/i;

/** "12/20/26", or a clock time for something changed today, as a number that sorts */
const when = s => {
  if (/:\d\d/.test(s)) return Date.now();
  const m = /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s); if (m) return Date.UTC(+m[3] % 100 + 2000, m[1] - 1, +m[2]);
  return Date.parse(s) || 0;
};

export function parseFolder(html) {
  const out = [], seen = new Set();
  for (const c of html.split('<div class="flip-entry"').slice(1)) {
    const href = unescape(/<a href="([^"]+)"/.exec(c)?.[1] || '');
    // the address, not the row's own id: for a shortcut it is the real file
    const id = /\/(?:folders|d)\/([\w-]{10,})/.exec(href)?.[1] || /[?&]id=([\w-]{10,})/.exec(href)?.[1] || /^[^>]*id="entry-([\w-]{10,})"/.exec(c)?.[1];
    const name = unescape(/flip-entry-title">([^<]*)</.exec(c)?.[1] || '');
    if (!id || !name || seen.has(id)) continue;
    const mime = (/\/type\/([\w.+-]+\/[\w.+-]+)/.exec(c)?.[1] || '').toLowerCase();
    const type = /\/folders\//.test(href) || mime.endsWith('apps.folder') ? 'folder'
      : /\/document\/d\//.test(href) || mime.endsWith('apps.document') ? 'doc'
      : mime.startsWith('image/') || (!mime && IMAGE.test(name)) ? 'image'
      : mime.startsWith('video/') || VIDEO.test(name) ? 'video'
      : mime === 'application/pdf' || /\.pdf$/i.test(name) ? 'pdf'
      : mime === 'text/plain' || /\.txt$/i.test(name) ? 'txt' : IMAGE.test(name) ? 'image' : null;
    if (!type) continue;
    seen.add(id); out.push({ id, name, type, at: when(/last-modified"><div>([^<]*)</.exec(c)?.[1] || '') });
  }
  return out;
}

async function list(id) {
  const html = await get(`${DRIVE}/embeddedfolderview?id=${encodeURIComponent(id)}#list`);
  if (html == null) return null;
  if (!html.includes('flip-')) { if (/ServiceLogin|accounts\.google/.test(html)) return null; throw new Busy('not a folder page'); }
  return parseFolder(html);
}

const words = f => get(f.type === 'doc' ? `${DOCS}/document/d/${f.id}/export?format=txt` : `${DRIVE}/uc?export=download&id=${f.id}`).then(t => (t && !/^\s*<(!doctype|html)/i.test(t) ? t : ''));

/* ---------- names, order, text ---------- */

const AR = /[؀-ۿ]/;
const EXT = /\.(jpe?g|png|webp|gif|heic|heif|avif|tiff?|bmp|mp4|mov|m4v|webm|mkv|avi|mpe?g|pdf|txt)$/i;
/** names a camera, a phone or an app made up: shown as no name at all */
const MACHINE = /^(img|dsc|dscf|mvi|vid|pxl|gopr|dji|screen ?shot|screen ?recording|whatsapp|image|photo|video|untitled|copy of|cover|final|export|sequence)\b[\s\d._()-]*(at\b.*)?$|^[\d\s._:-]+$|^(?=.*\d)[\da-f-]{16,}$/i;

const tidy = s => s.replace(EXT, '').replace(/_+/g, ' ').replace(/^\s*\d{1,3}\s*[.)\-–]?\s+(?=\S)/, '').replace(/\s+/g, ' ').trim();
const order = s => { const m = /^\s*(\d{1,3})[\s.)\-–_]/.exec(s); return m ? +m[1] : null; };
/** "Name | الاسم" → both languages; one name serves both when only one is given */
export const naming = raw => {
  const [a, b] = tidy(raw).split(/\s*[|｜]\s*/);
  if (!a || MACHINE.test(a)) return { en: '', ar: '' };
  if (!b) return { en: a, ar: a };
  return AR.test(a) && !AR.test(b) ? { en: b, ar: a } : { en: a, ar: b };
};
const byOrder = (a, b) => {
  const x = order(a.name), y = order(b.name);
  if (x != null || y != null) return (x ?? 1e3) - (y ?? 1e3) || a.name.localeCompare(b.name, 'en', { numeric: true });
  return b.at - a.at || a.name.localeCompare(b.name, 'en', { numeric: true });
};
const byName = (a, b) => a.name.localeCompare(b.name, 'en', { numeric: true });
const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);

/** a note's lines: links (with whatever is written beside them as their label) and the text around them */
export function readNote(text) {
  const links = [], en = [], ar = [];
  for (const line of String(text).replace(/^﻿/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean)) {
    const urls = line.match(/https?:\/\/[^\s<>"')\]]+/g);
    if (!urls) { if (line.length > 2 && !/^links?$|^روابط$/i.test(line)) (AR.test(line) ? ar : en).push(line); continue; }
    const label = line.replace(/https?:\/\/\S+/g, ' ').replace(/^[\s*•\-–—:|,.]+|[\s*•\-–—:|,(]+$/g, '').replace(/\s+/g, ' ').trim();
    for (const u of urls) links.push({ url: u.replace(/[.,;]+$/, ''), label });
  }
  return { links, text: { en: en.join('\n').slice(0, 1200), ar: ar.join('\n').slice(0, 1200) } };
}

/* ---------- pieces ---------- */

const file = k => `/api/work-file?k=${encodeURIComponent(k)}`;
const b64 = s => Buffer.from(s).toString('base64url');

/** what a link is, from its address alone */
export function readLink(url) {
  let u; try { u = new URL(url); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^(www|m|mobile)\./, ''), path = u.pathname;
  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'music.youtube.com') {
    const id = host === 'youtu.be' ? path.slice(1).split('/')[0] : u.searchParams.get('v') || /^\/(?:shorts|embed|live|v)\/([\w-]{11})/.exec(path)?.[1];
    const listId = u.searchParams.get('list');
    if (/^[\w-]{11}$/.test(id || '')) return { kind: 'youtube', id, tall: path.startsWith('/shorts/') };
    if (listId && /^[\w-]{10,}$/.test(listId)) return { kind: 'playlist', id: listId };
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') { const m = /\/(?:video\/)?(\d{6,})(?:\/([\da-f]{8,}))?/.exec(path); if (m) return { kind: 'vimeo', id: m[1], hash: m[2] || u.searchParams.get('h') || '' }; }
  if (host === 'instagram.com') { const m = /\/(p|reels?|tv)\/([\w-]{5,})/.exec(path); if (m) return { kind: 'instagram', id: m[2], tall: m[1].startsWith('reel') }; }
  if (host === 'tiktok.com') { const m = /\/video\/(\d{8,})/.exec(path); if (m) return { kind: 'tiktok', id: m[1], tall: true }; }
  if (host === 'drive.google.com') {
    const m = /\/file\/d\/([\w-]{10,})/.exec(path)?.[1] || (/^\/(open|uc)/.test(path) && u.searchParams.get('id')); if (m) return { kind: 'drive', id: m };
    const f = /\/folders\/([\w-]{10,})/.exec(path)?.[1]; if (f) return { kind: 'folder', id: f };
  }
  return { kind: 'site', host };
}

const publicHost = h => /\.[a-z]{2,}$/i.test(h) && !/(^|\.)(localhost|local|internal|test|invalid)$/i.test(h) && !/^\d+(\.\d+){3}$/.test(h);

/** a website's own share picture, for a link that comes without one */
async function sitePicture(url) {
  const u = new URL(url); if (u.protocol !== 'https:' || !publicHost(u.hostname)) return null;
  const res = await get(url, { as: 'response', ms: 5000, tries: 1 }).catch(() => null); if (!res || !/html/.test(res.headers.get('content-type') || '')) return null;
  const html = (await res.text().catch(() => '')).slice(0, 400000);
  const tag = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["'][^>]*>/i)?.[0];
  const src = unescape(/content=["']([^"']+)["']/i.exec(tag || '')?.[1] || ''); if (!src) return null;
  try { const p = new URL(src, res.url); return p.protocol === 'https:' && publicHost(p.hostname) ? p.href : null; } catch (e) { return null; }
}

async function linkPiece({ url, label }) {
  const l = readLink(url); if (!l || l.kind === 'folder') return null;
  const title = label || '';
  if (l.kind === 'drive') return { kind: 'video', id: l.id, title, src: file('d.' + l.id) };
  if (l.kind === 'youtube') {
    const o = await get(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://youtu.be/' + l.id)}`, { as: 'json', ms: 5000, tries: 1 }).catch(() => null);
    return { kind: 'youtube', id: l.id, title: title || o?.title || '', src: file((l.tall ? 's.' : 'y.') + l.id), w: l.tall ? 9 : 16, h: l.tall ? 16 : 9 };
  }
  if (l.kind === 'vimeo') {
    const o = await get(`https://vimeo.com/api/oembed.json?width=1280&url=${encodeURIComponent(url)}`, { as: 'json', ms: 5000, tries: 1 }).catch(() => null);
    return { kind: 'vimeo', id: l.id, hash: l.hash, title: title || o?.title || '', src: o?.thumbnail_url ? file('u.' + b64(o.thumbnail_url)) : null, w: o?.width || 16, h: o?.height || 9 };
  }
  if (l.kind === 'site') { const p = await sitePicture(url).catch(() => null); return { kind: 'site', url, host: l.host, title, src: p ? file('u.' + b64(p)) : null }; }
  return { kind: l.kind, id: l.id, url, title, src: null, w: l.tall ? 9 : l.kind === 'playlist' ? 16 : 4, h: l.tall ? 16 : l.kind === 'playlist' ? 9 : 5 };
}

const filePiece = f => ({ kind: f.type, id: f.id, title: '', name: f.name, src: file('d.' + f.id) });

/** width and height from the first bytes of a JPEG, PNG, WebP or GIF */
export function sizeOf(b) {
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.length > 10 && b.toString('latin1', 0, 3) === 'GIF') return [b.readUInt16LE(6), b.readUInt16LE(8)];
  if (b.length > 30 && b.toString('latin1', 8, 12) === 'WEBP') {
    const t = b.toString('latin1', 12, 16);
    if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (t === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  }
  if (b.length > 4 && b.readUInt16BE(0) === 0xffd8) for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    if (m === 0xff || m === 0x01 || (m >= 0xd0 && m <= 0xd9)) { i += m === 0xff ? 1 : 2; continue; }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

/** where a picture key is fetched from: d = Drive, y = YouTube, s = a YouTube Short, u = an address from a link */
export function sourcesOf(k, w) {
  const id = k.slice(2);
  if (k.startsWith('d.') && /^[\w-]{10,}$/.test(id)) return [`${DRIVE}/thumbnail?id=${id}&sz=w${w}`];
  if (/^[ys]\./.test(k) && /^[\w-]{11}$/.test(id)) return (k[0] === 's' ? ['oar2', 'maxresdefault', 'hqdefault'] : ['maxresdefault', 'sddefault', 'hqdefault']).map(n => `https://i.ytimg.com/vi/${id}/${n}.jpg`);
  if (k.startsWith('u.')) { const u = Buffer.from(id, 'base64url').toString(); if (/^https:\/\//.test(u)) return [u]; }
  return [];
}

export async function picture(k, w) {
  for (const src of sourcesOf(k, w)) {
    const res = await get(src, { as: 'response', ms: 9000 }).catch(() => null);
    const type = res?.headers.get('content-type') || '';
    if (!/^image\/(jpeg|png|webp|gif|avif)/.test(type)) continue;
    const body = Buffer.from(await res.arrayBuffer());
    if (body.length > 0 && body.length < 4_300_000) return { type, body };
  }
  return null;
}

const keyOf = src => { try { return new URL(src, 'https://x').searchParams.get('k'); } catch (e) { return null; } };

/* ---------- the list ---------- */

async function clientFolder(f, service) {
  const all = (await list(f.id)) || [];
  // one level deeper is allowed ("Reels", "Photos" inside a client): its files join the client's
  const subs = await pool(all.filter(x => x.type === 'folder').sort(byName).slice(0, 6), x => list(x.id));
  const files = [...all, ...subs.flatMap(s => s || [])];
  const note = readNote((await pool(files.filter(x => x.type === 'doc' || x.type === 'txt').slice(0, 4), words)).join('\n'));
  const media = files.filter(x => ['image', 'video', 'pdf'].includes(x.type)).sort(byName);
  const cover = media.find(x => /^cover\b/i.test(tidy(x.name)));
  const links = (await pool(note.links.slice(0, MAX_PIECES), linkPiece)).filter(Boolean);
  // films first, then a website, then the pictures: what a visitor would open
  const shown = media.filter(x => x !== cover || (x.type === 'image' && media.length === 1 && !links.length)).map(filePiece);
  const rank = p => ({ image: 2, pdf: 3, site: 1 })[p.kind] ?? 0;
  const pieces = [...links, ...shown].sort((a, b) => rank(a) - rank(b)).slice(0, MAX_PIECES);
  if (!pieces.length && !cover) return null;
  return { name: naming(f.name), raw: f, service, text: note.text, pieces: pieces.length ? pieces : [filePiece(cover)], cover: cover ? file('d.' + cover.id) : null };
}

const looseFile = (f, service) => ({ name: naming(f.name), raw: f, service, text: { en: '', ar: '' }, pieces: [filePiece(f)], cover: null });

/** a note in a service folder: every line is a project, and lines with the same client name are one project */
async function looseLinks(f, service) {
  const { links } = readNote(await words(f)), groups = new Map();
  for (const l of links) { const key = l.label || l.url; groups.has(key) ? groups.get(key).push(l) : groups.set(key, [l]); }
  return pool([...groups.values()], async (g, i) => {
    const pieces = (await pool(g.map(l => ({ url: l.url, label: '' })), linkPiece)).filter(Boolean); if (!pieces.length) return null;
    const raw = { id: `${f.id}-${i}`, name: g[0].label, at: f.at - i };
    return { name: g[0].label ? naming(g[0].label) : { en: pieces[0].title || pieces[0].host || '', ar: pieces[0].title || pieces[0].host || '' }, raw, service, text: { en: '', ar: '' }, pieces, cover: null };
  });
}

async function serviceFolder(f, service) {
  const all = (await list(f.id)) || [];
  const groups = await Promise.all([
    pool(all.filter(x => x.type === 'folder'), x => clientFolder(x, service), 5),
    Promise.all(all.filter(x => x.type === 'doc' || x.type === 'txt').slice(0, 3).filter(x => !/how it works|read ?me/i.test(x.name)).map(x => looseLinks(x, service))).then(r => r.flat()),
  ]);
  return [...groups.flat().filter(Boolean), ...all.filter(x => ['image', 'video', 'pdf'].includes(x.type)).map(x => looseFile(x, service))].sort((a, b) => byOrder(a.raw, b.raw));
}

export async function portfolio(folder = FOLDER) {
  if (!folder) return { ok: false, reason: 'no folder yet', projects: [] };
  const root = await list(folder);
  if (!root) return { ok: false, reason: 'the folder is not shared', projects: [] };
  const found = await pool(root.filter(x => x.type === 'folder').sort(byName), async f => {
    const service = SERVICES.find(([, re]) => re.test(f.name))?.[0];
    // a client folder left at the top still shows: on the Work page, under no service
    return service ? serviceFolder(f, service) : [await clientFolder(f, null)];
  }, 4);
  const projects = found.flat().filter(Boolean).slice(0, MAX_PROJECTS), slugs = new Set();
  for (const p of projects) {
    p.pieces = p.pieces.filter((x, i, l) => l.findIndex(y => y.kind === x.kind && (y.id || y.url) === (x.id || x.url)) === i); // a link pasted twice shows once
    let s = slugify(p.name.en) || slugify(p.raw.id).slice(0, 10); while (slugs.has(s)) s += '-2'; slugs.add(s); p.slug = s;
  }
  // the card needs its picture's shape before the picture arrives, so nothing on the page jumps
  await pool(projects, async p => {
    // a new video has no preview until Drive has worked on it: the project's next picture stands in, and without any the card is drawn
    const tries = [...new Set([p.cover, ...p.pieces.map(x => x.src)].filter(Boolean))].slice(0, 4); let size = null; p.cover = null;
    for (const src of tries) {
      const own = p.pieces.find(x => x.src === src && x.w), at = own ? null : await picture(keyOf(src), 320).catch(() => null);
      size = own ? [own.w, own.h] : at && sizeOf(at.body);
      if (size) { p.cover = src; break; }
    }
    const first = p.pieces[0], [w, h] = size || [first.w || 4, first.h || 3];
    p.ratio = Math.round(Math.min(2.4, Math.max(.5, w / h)) * 1000) / 1000;
  });
  return {
    ok: true,
    projects: projects.map(({ slug, name, service, text, cover, ratio, pieces, raw }) => ({
      slug, name, service, text, cover, ratio, at: raw.at || 0,
      pieces: pieces.map(({ name: _, ...x }) => x),
    })),
  };
}

/** every picture key the list uses: the only ones /api/work-file will fetch */
export const keysOf = data => new Set(data.projects.flatMap(p => [p.cover, ...p.pieces.map(x => x.src)]).filter(Boolean).map(keyOf));
