// Company details (phone, address, hours, licence…) live in one place: _partials/company.json.
// build.mjs calls applyCompany() first: every value listed under _old is replaced by the current value, in every
// format the site writes it (03-…, +81 3-…, +81-3-… in structured data, tel:+81…, the address inside map links),
// across the pages, llms.txt, README.md, site.js and, on this computer, the English translation tool next to the site.
// Nothing is changed while _old is empty, so the pages stay exactly as they are.
import fs from 'node:fs';
import path from 'node:path';

export const KEYS = ['phone', 'fax', 'email', 'line', 'line_id', 'hours', 'licence',
  'postal', 'street_ja', 'street_en', 'building_ja', 'building_en',
  'postal2', 'street2_ja', 'street2_en', 'building2_ja', 'building2_en'];

const text = v => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= 60 && !/[<>"\n\\]/.test(v);
const RULES = {
  phone: [/^0\d{1,4}-\d{1,4}-\d{3,4}$/, 'write it as 03-1234-5678'],
  fax: [/^0\d{1,4}-\d{1,4}-\d{3,4}$/, 'write it as 03-1234-5678'],
  email: [/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/, 'not an email address'],
  line: [/^https:\/\/lin\.ee\/[\w-]+$/, 'must start with https://lin.ee/'],
  line_id: [/^@[\w.-]+$/, 'must start with @'],
  hours: [/^\d{1,2}:\d{2}–\d{1,2}:\d{2}$/, 'write it as 10:00–19:00'],
  licence: [/^\d{12}$/, 'the 12-digit number only'],
  postal: [/^\d{3}-\d{4}$/, 'write it as 150-0034'],
  postal2: [/^\d{3}-\d{4}$/, 'write it as 150-0034'],
};

// the problem with one value, or '' when it is fine
export function checkOne(k, v) {
  if (!text(v)) return 'empty, too long or has < > " in it';
  if (RULES[k] && !RULES[k][0].test(v)) return RULES[k][1];
  return '';
}

// returns a list of problems, one line each ("phone: write it as 03-1234-5678")
export function check(values) {
  return KEYS.map(k => [k, checkOne(k, values[k])]).filter(x => x[1]).map(([k, why]) => `${k}: ${why}`);
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// lets "Cozy Place代官山" also match "Cozy Place 代官山": a space is optional where Latin letters meet Japanese
const loose = s => esc(s).replace(/([\x21-\x7e])(?=[^\x00-\x7f])|([^\x00-\x7f])(?=[\x21-\x7e])/g, '$&[ 　]?');
const intl = v => v.replace(/^0/, '');

// every way the site writes a value: [regex source, text for the new value]
function forms(key, v) {
  if (key === 'phone' || key === 'fax') {
    const f = [[`tel:\\+81${esc(intl(v).replace(/-/g, ''))}(?!\\d)`, n => `tel:+81${intl(n).replace(/-/g, '')}`],
      [`\\+81-${esc(intl(v))}(?!\\d)`, n => `+81-${intl(n)}`],
      [`\\+81 ${esc(intl(v))}(?!\\d)`, n => `+81 ${intl(n)}`],
      [`(?<![\\d+])${esc(v)}(?!\\d)`, n => n]];
    return key === 'fax' ? f.slice(1) : f;
  }
  if (key === 'licence' || key.startsWith('postal')) return [[`(?<!\\d)${esc(v)}(?!\\d)`, n => n]];
  if (key.startsWith('street') && key.endsWith('_ja')) return [[loose(v), n => n], [esc(encodeURIComponent(v)), n => encodeURIComponent(n)]];
  if (key === 'line' || key === 'email') return [[esc(v), n => n]];
  return [[loose(v), n => n]];
}

function files(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    if (e.name.startsWith('.') || e.name.startsWith('_docs') || e.name === 'node_modules' || e.name === 'img' || e.name === 'fonts') return [];
    const p = path.join(dir, e.name);
    return e.isDirectory() ? files(p, exts) : exts.test(e.name) ? [p] : [];
  });
}

export function loadCompany(root) {
  const data = JSON.parse(fs.readFileSync(path.join(root, '_partials', 'company.json'), 'utf8'));
  const bad = check(data);
  const old = data._old || {};
  for (const [k, list] of Object.entries(old)) {
    if (!KEYS.includes(k) || !Array.isArray(list)) { bad.push(`_old: ${k} is not a company detail`); continue; }
    for (const o of list) {
      if (!text(o)) bad.push(`_old.${k}: "${o}" is not usable`);
      else if (o === data[k]) bad.push(`_old.${k}: "${o}" is also the current value`);
    }
  }
  if (bad.length) throw new Error('company.json:\n  ' + bad.join('\n  '));
  return data;
}

// replaces old values with current ones; returns { file count, places per key }
export function applyCompany(root) {
  const data = loadCompany(root);
  const old = data._old || {};
  const tool = path.join(root, '..', 'tool');
  const list = [
    ...files(root, /\.html$/),
    ...['llms.txt', 'README.md', 'assets/js/site.js'].map(f => path.join(root, f)).filter(f => fs.existsSync(f)),
    ...files(tool, /\.(mjs|html)$/),
  ];
  const subs = [];
  for (const [k, values] of Object.entries(old)) for (const o of values) for (const [re, make] of forms(k, o)) subs.push({ k, re, to: make(data[k]) });
  const places = {};
  let changedFiles = 0, jsChanged = false;
  const all = subs.length ? new RegExp(subs.map(s => `(${s.re})`).join('|'), 'g') : null;
  const [opens, closes] = data.hours.split('–').map(t => t.padStart(5, '0'));
  for (const f of list) {
    const before = fs.readFileSync(f, 'utf8');
    let s = all ? before.replace(all, (...m) => {
      const i = m.slice(1, subs.length + 1).findIndex(x => x !== undefined);
      const { k, to } = subs[i], at = m[subs.length + 1];
      // already part of the new value (e.g. a room number added after the old building name): leave it
      const inNew = to.indexOf(m[0]);
      if (inNew >= 0 && before.substr(at - inNew, to.length) === to) return m[0];
      places[k] = (places[k] || 0) + 1;
      return to;
    }) : before;
    s = s.replace(/("opens":\s*")\d{2}:\d{2}(",\s*"closes":\s*")\d{2}:\d{2}"/g, `$1${opens}$2${closes}"`);
    if (s !== before) { fs.writeFileSync(f, s); changedFiles++; if (f.endsWith('site.js')) jsChanged = true; }
  }
  // site.js is cached by browsers: a new version number makes them load the new one
  if (jsChanged) {
    const head = path.join(root, '_partials', 'head.html');
    fs.writeFileSync(head, fs.readFileSync(head, 'utf8').replace(/\?v=c(\d+)/g, (m, n) => `?v=c${+n + 1}`));
  }
  return { changedFiles, places };
}
