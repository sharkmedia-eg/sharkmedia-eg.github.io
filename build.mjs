// يبني صفحات الموقع من src/*.html + content/*.json.
// بدون أي مكتبات: node build.mjs
//
// اللوپ: {{#each prices.single}} ... {{/each}} — جوه اللوپ تقدر تستخدم {{name}} أو {{prices.kicker}}
// الشرط: {{#if old_price}} ... {{/if}} و{{#unless old_price}} ... {{/unless}}
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, basename } from 'node:path';

const root = dirname(new URL(import.meta.url).pathname);

// ---------- بصمة الملفات (cache busting) ----------
// بنحط ?v=<هاش المحتوى> على كل ملف محلي (CSS/JS/صور) في الـHTML،
// علشان أي متصفح أو كاش عنده نسخة قديمة ياخد النسخة الجديدة على طول.
const hashCache = new Map();
function assetHash(rel) {
  if (hashCache.has(rel)) return hashCache.get(rel);
  let h = null;
  try {
    h = createHash('sha1').update(readFileSync(join(root, rel))).digest('hex').slice(0, 8);
  } catch {
    h = null; // ملف مش موجود: نسيبه زي ما هو
  }
  hashCache.set(rel, h);
  return h;
}

const ASSET_EXT = /\.(?:css|js|mjs|mp4|webm|m4v|m4a|mp3|ogg|webp|png|jpe?g|gif|svg|avif|ico|woff2?|webmanifest)$/i;
const EXTERNAL = /^(?:[a-z]+:|\/\/|#)/i;

function stampOne(url) {
  const clean = url.trim();
  if (!clean || EXTERNAL.test(clean) || clean.includes('?')) return url;
  const path = clean.replace(/^\.?\//, '');
  if (!ASSET_EXT.test(path)) return url;
  const h = assetHash(decodeURIComponent(path));
  return h ? url.replace(clean, `${clean}?v=${h}`) : url;
}

function stampUrls(html) {
  return html.replace(/\b(href|src|srcset|poster|data-src|data-src-small|data-poster|data-audio)="([^"]*)"/g, (all, attr, value) => {
    if (!value || EXTERNAL.test(value.trim())) return all;
    const next = value
      .split(',')
      .map((part) => {
        const m = part.match(/^(\s*)(\S+)([\s\S]*)$/);
        if (!m) return part;
        return `${m[1]}${stampOne(m[2])}${m[3]}`;
      })
      .join(',');
    return `${attr}="${next}"`;
  });
}
const cfg = JSON.parse(readFileSync(join(root, 'site.config.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function flatten(obj, prefix, out) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

// كل ملف content/<name>.json بيبقى مساحة أسماء <name>.*
const rawContent = {};
for (const f of readdirSync(join(root, 'content'))) {
  if (!f.endsWith('.json')) continue;
  rawContent[basename(f, '.json')] = JSON.parse(readFileSync(join(root, 'content', f), 'utf8'));
}

// النسخة الإنجليزية: content/en/overlay.json فيه نفس مساحات الأسماء، وبيتدمج فوق العربي.
// المصفوفات بتتطابق بالـid لو موجود، وإلا بالترتيب.
function deepMerge(base, over) {
  if (Array.isArray(base) && Array.isArray(over)) {
    const out = base.slice();
    over.forEach((o, i) => {
      let idx = i;
      if (o && typeof o === 'object' && o.id != null) {
        const found = out.findIndex((x) => x && typeof x === 'object' && x.id === o.id);
        if (found >= 0) idx = found;
      }
      out[idx] = idx in out ? deepMerge(out[idx], o) : o;
    });
    return out;
  }
  if (base && typeof base === 'object' && over && typeof over === 'object') {
    const out = Object.assign({}, base);
    for (const [k, v] of Object.entries(over)) out[k] = k in base ? deepMerge(base[k], v) : v;
    return out;
  }
  return over;
}

// كروت الأسعار: بنعرّض كل كارت باسم معرّفه الثابت كمان (prices.byId.reel.price)
// علشان صفحة الخدمات تقرا نفس النص من غير تكرار.
const problems = [];

// الحقول الاختيارية: لو اللوحة شالت الحقل وهو فاضي، بنعامله كـ فاضي بدل ما البيلد يقف.
const OPTIONAL_CARD_FIELDS = ['currency', 'unit', 'old_label', 'old_price', 'old_currency', 'line', 'detail', 'note', 'work_label', 'work_text', 'work_url', 'work_domain'];

function prepPrices(data) {
// الباكات بتتعلّم لوحدها (مش حقل في اللوحة)
for (const card of data['prices.packs'] || []) card.is_pack = true;

if (Array.isArray(data['prices.single']) || Array.isArray(data['prices.packs']) || Array.isArray(data['prices.lectures'])) {
  const cards = [].concat(data['prices.single'] || [], data['prices.lectures'] || [], data['prices.packs'] || []);
  const seen = new Set();
  cards.forEach((card, i) => {
    if (!card || typeof card !== 'object') { problems.push(`كارت سعر رقم ${i + 1} مش مظبوط`); return; }
    for (const k of OPTIONAL_CARD_FIELDS) {
      if (card[k] === undefined || card[k] === null) card[k] = '';
    }
    if (!Array.isArray(card.bullets)) card.bullets = [];
    const id = String(card.id == null ? '' : card.id).trim();
    card.id = id;
    const name = String(card.name == null ? '' : card.name).trim();
    if (!id) problems.push(`كارت "${name || 'من غير اسم'}" من غير معرّف ثابت`);
    else {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) problems.push(`معرّف الكارت "${id}" لازم حروف إنجليزي صغيرة وأرقام وشرطة بس`);
      if (seen.has(id)) problems.push(`معرّف الكارت "${id}" مكرر — كل كارت لازم معرّف مختلف`);
      seen.add(id);
    }
    if (!name) problems.push(`الكارت "${id || i + 1}" من غير اسم خدمة`);
    if (!String(card.price == null ? '' : card.price).trim()) problems.push(`الكارت "${name || id}" من غير سعر`);
    if (!id) return;
    data[`prices.byId.${id}`] = true;
    for (const [k, v] of Object.entries(card)) {
      data[`prices.byId.${id}.${k}`] = v;
    }
    data[`prices.byId.${id}.is_number`] = isNumber(card.price);
  });
  }
}

// ستور مستقل لكل لغة: العربي من غير overlay، والإنجليزي بالدمج.
function loadStore(overlay) {
  const store = {};
  for (const [scope, obj] of Object.entries(rawContent)) {
    const merged = overlay && overlay[scope] ? deepMerge(obj, overlay[scope]) : obj;
    Object.assign(store, flatten(merged, scope, {}));
  }
  prepPrices(store);
  return store;
}

const data = loadStore(null);
const enOverlayPath = join(root, 'content', 'en', 'overlay.json');
const enOverlay = existsSync(enOverlayPath) ? JSON.parse(readFileSync(enOverlayPath, 'utf8')) : {};
const dataEn = loadStore(enOverlay);

function isNumber(v) {
  return /^[0-9][0-9,.\u0660-\u0669]*$/.test(String(v == null ? '' : v).trim());
}

function truthy(v) {
  if (v === undefined || v === null || v === false || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

function lookup(key, scopes) {
  if (key === '.' || key === 'this') return scopes[scopes.length - 1];
  for (let i = scopes.length - 1; i >= 0; i--) {
    const s = scopes[i];
    if (s && typeof s === 'object' && !Array.isArray(s) && Object.prototype.hasOwnProperty.call(s, key)) return s[key];
  }
  return undefined;
}

function findBlockEnd(tpl, from, name) {
  const re = /\{\{([#/])\s*([a-zA-Z]+)\b/g;
  re.lastIndex = from;
  const stack = [name];
  let m;
  while ((m = re.exec(tpl))) {
    if (m[1] === '#') { stack.push(m[2]); continue; }
    const top = stack.pop();
    if (top !== m[2]) throw new Error(`بلوك متقفل غلط: متوقع ${top} ولاقى ${m[2]}`);
    if (!stack.length) {
      return { innerEnd: m.index, after: tpl.indexOf('}}', m.index) + 2 };
    }
  }
  throw new Error('بلوك مش مقفول: ' + name);
}

function itemScope(item) {
  if (item && typeof item === 'object' && !Array.isArray(item)) {
    const sc = Object.assign({}, item);
    sc.is_number = isNumber(item.price);
    return sc;
  }
  return item;
}

const partials = {};
function partial(name) {
  if (!(name in partials)) {
    partials[name] = readFileSync(join(root, 'src', 'partials', name + '.html'), 'utf8');
  }
  return partials[name];
}

function render(tpl, scopes, page, problems) {
  let out = '';
  let i = 0;
  while (i < tpl.length) {
    const open = tpl.indexOf('{{', i);
    if (open < 0) { out += tpl.slice(i); break; }
    out += tpl.slice(i, open);
    const close = tpl.indexOf('}}', open);
    if (close < 0) { out += tpl.slice(open); break; }
    const tag = tpl.slice(open + 2, close).trim();

    if (tag.startsWith('#each ')) {
      const key = tag.slice(6).trim();
      const { innerEnd, after } = findBlockEnd(tpl, close + 2, 'each');
      const inner = tpl.slice(close + 2, innerEnd);
      const list = lookup(key, scopes);
      if (Array.isArray(list)) {
        for (const item of list) out += render(inner, scopes.concat([itemScope(item)]), page, problems);
      } else if (list && typeof list === 'object') {
        for (const k of Object.keys(list)) out += render(inner, scopes.concat([itemScope(list[k])]), page, problems);
      } else if (list !== undefined) {
        problems.push(`${page}: {{#each ${key}}} مش ليستة`);
      }
      i = after;
      continue;
    }

    if (tag.startsWith('#if ') || tag.startsWith('#unless ')) {
      const neg = tag.startsWith('#unless ');
      const name = neg ? 'unless' : 'if';
      const key = tag.slice(neg ? 8 : 4).trim();
      const { innerEnd, after } = findBlockEnd(tpl, close + 2, name);
      const inner = tpl.slice(close + 2, innerEnd);
      const ok = truthy(lookup(key, scopes));
      if (neg ? !ok : ok) out += render(inner, scopes, page, problems);
      i = after;
      continue;
    }

    if (tag.startsWith('/')) { i = close + 2; continue; } // مقفول من غير فتح: نتخطاه

    if (tag.startsWith('>')) {
      // {{> price-card}} — بلوك جاهز من src/partials/
      out += render(partial(tag.slice(1).trim()), scopes, page, problems);
      i = close + 2;
      continue;
    }

    if (tag === 'base_url') { out += cfg.base_url; i = close + 2; continue; }
    const val = lookup(tag, scopes);
    if (val !== undefined) {
      out += esc(val);
    } else if (tag.startsWith('links.')) {
      // حقول اللينكات اختيارية: اللوحة بتحذف الحقل الفاضي، فبنعامله كـ فاضي بدل ما البيلد يقف.
      problems.push(`SOFT ${page}: {{${tag}}}`);
    } else {
      problems.push(`${page}: لا توجد قيمة لـ {{${tag}}}`);
      out += '{{' + tag + '}}';
    }
    i = close + 2;
  }
  return out;
}

// ---------- النسخة الإنجليزية: /en/<page>.html ----------
const enDir = join(root, 'en');
mkdirSync(enDir, { recursive: true });

// نصوص الهيكل (الناف بار والفوتر والـaria) اللي مكتوبة عربي جوه القوالب.
const chromePath = join(root, 'content', 'en', 'chrome.json');
const chrome = existsSync(chromePath) ? JSON.parse(readFileSync(chromePath, 'utf8')) : {};
const chromeKeys = Object.keys(chrome).sort((a, b) => b.length - a.length);

function applyChrome(html) {
  let out = html;
  for (const ar of chromeKeys) {
    if (out.includes(ar)) out = out.split(ar).join(chrome[ar]);
  }
  return out;
}

// مسارات الملفات المحلية (css/js/صور) في /en/ بتحتاج خطوة لفوق.
function prefixAssets(html) {
  return html.replace(/\b(href|src|srcset|poster|data-src|data-src-small|data-poster|data-audio)="([^"]*)"/g, (all, attr, value) => {
    if (!value || EXTERNAL.test(value.trim())) return all;
    const parts = value.split(',').map((part) => {
      const m = part.match(/^(\s*)(\S+)([\s\S]*)$/);
      if (!m) return part;
      const bare = m[2].split('?')[0].replace(/^\.?\//, '');
      return ASSET_EXT.test(bare) ? `${m[1]}../${m[2]}${m[3]}` : part;
    });
    return `${attr}="${parts.join(',')}"`;
  });
}

const ARABIC = /[\u0600-\u06FF][^<]*/g;

function pageVars(lang, page) {
  return {
    'page.lang': lang,
    'page.dir': lang === 'en' ? 'ltr' : 'rtl',
    'page.slug': page,
    'page.self_label': lang === 'en' ? 'EN' : 'AR',
    'page.alt_label': lang === 'en' ? 'AR' : 'EN',
    'page.alt_lang': lang === 'en' ? 'ar' : 'en',
    'page.alt_href': lang === 'en' ? '../' + page : 'en/' + page,
    'page.self_url': lang === 'en'
      ? cfg.base_url + '/en/' + (page === 'index.html' ? '' : page)
      : cfg.base_url + '/' + (page === 'index.html' ? '' : page),
    'page.url_ar': cfg.base_url + '/' + (page === 'index.html' ? '' : page),
    'page.url_en': cfg.base_url + '/en/' + (page === 'index.html' ? '' : page),
  };
}

const pages = readdirSync(join(root, 'src')).filter((f) => f.endsWith('.html'));
for (const page of pages) {
  const CSP_META = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com https://www.youtube-nocookie.com https://www.youtube.com; font-src 'self' data:; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://www.youtube.com; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://wa.me; upgrade-insecure-requests">`;
  // شات الموقع اتشال (٢١ ديسمبر ٢٠٢٦) — بنشيل أي وسم للويدجت من الصفحات وقت البناء.
  const WIDGET_RX = /<script>window\.SHARK_BOT=[\s\S]*?<\/script>\s*<script[^>]*workers\.dev\/widget\.js[^>]*><\/script>\s*/g;
  const tpl = readFileSync(join(root, 'src', page), 'utf8')
    .replace(WIDGET_RX, '')
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + CSP_META);
  writeFileSync(join(root, page), stampUrls(render(tpl, [data, pageVars('ar', page)], page, problems)));

  const en = applyChrome(render(tpl, [dataEn, pageVars('en', page)], page, problems));
  const left = en.match(ARABIC);
  if (left) problems.push(`${page} (EN): عربي لسه في الصفحة: ${left.slice(0, 8).map((s) => s.trim().slice(0, 40)).join(' | ')}`);
  writeFileSync(join(enDir, page), prefixAssets(stampUrls(en)));
}

const hard = problems.filter((p) => !p.startsWith('SOFT '));
const soft = problems.filter((p) => p.startsWith('SOFT ')).map((p) => p.slice(5));
if (soft.length) {
  console.warn('حقول لينكات فاضية (اتعاملت كـ فاضي):\n' + [...new Set(soft)].join('\n'));
}
if (hard.length) {
  console.error('قيم ناقصة:\n' + hard.slice(0, 40).join('\n'));
  process.exit(1);
}
// ---------- بصمة الخطوط جوه style.css ----------
// الخطوط مش بتتبصم من الصفحات لأنها متكتوبة في الـCSS، فبنبصمها هنا.
const cssPath = join(root, 'style.css');
const cssBefore = readFileSync(cssPath, 'utf8');
const cssAfter = cssBefore.replace(/url\("?(fonts\/[^"')?]+\.woff2)"?\)/g, (all, rel) => {
  const h = assetHash(rel);
  return h ? `url("${rel}?v=${h}")` : all;
});
if (cssAfter !== cssBefore) writeFileSync(cssPath, cssAfter);

console.log(`تم بناء ${pages.length} صفحات`);
