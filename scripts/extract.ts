// Phase 1 download: level pages + page 1 of every lesson from slovake.eu,
// using the session saved by `npm run login`. Plain HTTP GETs (no JS runs),
// so the robots.txt-disallowed translation/fact endpoints are never called.
//
// - at most 1 request every 2 seconds
// - every page cached under data/raw/ (gitignored); cached pages are skipped,
//   so the script can be stopped and re-run at any time
// - stops if the session has expired (redirect to /login)
import { request } from 'playwright';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { LEVELS } from '@sk/shared';

const BASE = 'https://slovake.eu';
const RAW = 'data/raw';
const MIN_GAP_MS = 2000;
const STATE = '.auth/state.json';

if (!existsSync(STATE)) {
  console.error('No session. Run `npm run login` first.');
  process.exit(1);
}

const api = await request.newContext({ baseURL: BASE, storageState: STATE });
let lastRequestAt = 0;
let fetched = 0;
let cached = 0;

async function get(path: string, file: string): Promise<string> {
  if (existsSync(file)) {
    cached++;
    return readFile(file, 'utf-8');
  }
  const wait = lastRequestAt + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequestAt = Date.now();

  const res = await api.get(`${path}?hl=ru`);
  const finalPath = new URL(res.url()).pathname;
  if (finalPath.startsWith('/login')) {
    console.error(`\nSession expired at ${path}. Run \`npm run login\`, then re-run this script.`);
    process.exit(2);
  }
  if (!res.ok()) throw new Error(`${path}: HTTP ${res.status()}`);
  const html = await res.text();
  await writeFile(file, html);
  fetched++;
  return html;
}

for (const level of LEVELS) {
  await mkdir(`${RAW}/${level}`, { recursive: true });
  const levelHtml = await get(`/courses/${level}`, `${RAW}/${level}.html`);
  const paths = [
    ...new Set(
      [...levelHtml.matchAll(new RegExp(`href="(/courses/${level}/\\d+/\\d+)"`, 'g'))].map((m) => m[1]),
    ),
  ];
  console.log(`${level.toUpperCase()}: ${paths.length} lessons`);

  for (const [i, path] of paths.entries()) {
    const [, , , unit, lesson] = path.split('/');
    await get(path, `${RAW}/${level}/${unit}-${lesson}.html`);
    if ((i + 1) % 25 === 0 || i + 1 === paths.length) {
      console.log(`  ${i + 1}/${paths.length}  (downloaded ${fetched}, from cache ${cached})`);
    }
  }
}

await api.dispose();
console.log(`Done. Downloaded ${fetched} pages, ${cached} from cache.`);
