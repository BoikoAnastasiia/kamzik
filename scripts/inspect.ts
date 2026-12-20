// Phase 0 helper: open a few lesson pages with the saved session, save the
// rendered HTML to data/raw/inspect/ and list the data requests each page makes.
// Paths disallowed by robots.txt (*/translation/word, */translation/sentence,
// */fact) are blocked so the page never calls them.
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const urls = process.argv.slice(2);
const OUT = 'data/raw/inspect';
const DELAY_MS = 2000;
const DISALLOWED = /\/(translation\/(word|sentence)|fact)(\/|\?|$)/;

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({ storageState: '.auth/state.json' });
await context.route(DISALLOWED, (route) => route.abort());

for (const [i, url] of urls.entries()) {
  if (i > 0) await new Promise((r) => setTimeout(r, DELAY_MS));
  const page = await context.newPage();
  const requests: string[] = [];
  page.on('request', (req) => {
    const t = req.resourceType();
    if (t === 'xhr' || t === 'fetch' || t === 'document' || t === 'media') {
      requests.push(`${t} ${req.method()} ${req.url()}`);
    }
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  const name = new URL(url).pathname.replace(/^\/|\/$/g, '').replace(/\//g, '_');
  await writeFile(`${OUT}/${name}.html`, await page.content());
  await writeFile(`${OUT}/${name}.requests.txt`, requests.join('\n'));
  console.log(`${url} -> ${page.url()} (${requests.length} requests)`);
  await page.close();
}
await browser.close();
