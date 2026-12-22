// Saves one copy a day of each Instagram feed into assets/instagram/, and the pages read that copy.
// Why: Behold's free plan allows 1,200 views a month and counts every request for a feed. With the copy,
// only this script asks Behold (about 60 requests a month), however many visitors the site gets.
// Runs by itself on GitHub (.github/workflows/news.yml). The photos still come from Behold and Instagram.
//   node scripts/instagram-sync.mjs
// If a feed cannot be read, the last good copy stays and the next try is the following day.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FEEDS = {
  abby: 'https://feeds.behold.so/v96Yg5Hn5Mdod9QlzXiX', // @_abby0228_
  auction: 'https://feeds.behold.so/TOfC3VDT3docLmU1M5yi' // @abby_auction
};
const COUNT = 6; // as many as assets/js/instagram.js shows

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// only what assets/js/instagram.js reads
function slim(p) {
  const out = {};
  for (const k of ['permalink', 'mediaType', 'mediaUrl', 'thumbnailUrl']) if (p[k]) out[k] = p[k];
  const medium = p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl;
  if (medium) out.sizes = { medium: { mediaUrl: medium } };
  const caption = p.prunedCaption || p.caption;
  if (caption) out.prunedCaption = String(caption).split('\n')[0].slice(0, 200);
  return out;
}

export async function sync({ dir = path.join(root, 'assets', 'instagram'), today, get = fetch } = {}) {
  today = today || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // the day in Japan
  const state = path.join(dir, 'checked.json');
  let last = '';
  try { last = JSON.parse(fs.readFileSync(state, 'utf8')).day; } catch { /* first run */ }
  if (last === today) { console.log('Instagram: already checked today'); return; }
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, url] of Object.entries(FEEDS)) {
    try {
      const r = await get(url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      const posts = (Array.isArray(j) ? j : j.posts || []).slice(0, COUNT).map(slim).filter(p => p.permalink);
      if (!posts.length) throw new Error('the feed has no posts');
      fs.writeFileSync(path.join(dir, name + '.json'), JSON.stringify({ posts }, null, 1) + '\n');
      console.log(`Instagram: ${name}, ${posts.length} posts saved`);
    } catch (e) {
      console.log(`::warning::Instagram: the ${name} feed was not updated (${e.message}). The last copy stays.`);
    }
  }
  fs.writeFileSync(state, JSON.stringify({ day: today }) + '\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await sync();
