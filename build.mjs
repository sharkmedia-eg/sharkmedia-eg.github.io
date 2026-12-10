// يبني صفحات الموقع من src/*.html + content/*.json.
// بدون أي مكتبات: node build.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';

const root = dirname(new URL(import.meta.url).pathname);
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
const data = {};
for (const f of readdirSync(join(root, 'content'))) {
  if (!f.endsWith('.json')) continue;
  flatten(JSON.parse(readFileSync(join(root, 'content', f), 'utf8')), basename(f, '.json'), data);
}

const problems = [];
const soft = [];
const pages = readdirSync(join(root, 'src')).filter((f) => f.endsWith('.html'));
for (const page of pages) {
  const tpl = readFileSync(join(root, 'src', page), 'utf8');
  const out = tpl.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (m, key) => {
    if (key === 'base_url') return cfg.base_url;
    if (Object.prototype.hasOwnProperty.call(data, key)) return esc(data[key]);
    // حقول اللينكات اختيارية: اللوحة بتحذف الحقل الفاضي، فبنعامله كـ فاضي بدل ما البيلد يقف.
    if (key.startsWith('links.')) { soft.push(`${page}: {{${key}}}`); return ''; }
    problems.push(`${page}: لا توجد قيمة لـ {{${key}}}`);
    return m;
  });
  writeFileSync(join(root, page), out);
}
if (soft.length) {
  console.warn('حقول لينكات فاضية (اتعاملت كـ فاضي):\n' + [...new Set(soft)].join('\n'));
}
if (problems.length) {
  console.error('قيم ناقصة:\n' + problems.slice(0, 40).join('\n'));
  process.exit(1);
}
console.log(`تم بناء ${pages.length} صفحات`);
