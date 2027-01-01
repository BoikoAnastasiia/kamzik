// Draws apps/web/public/cover.png (lock-screen player) and apple-touch-icon.png (home screen):
// the mascot in headphones on green. Needs the dev server: npm run dev, then npx tsx scripts/make-cover.ts
import { chromium } from 'playwright';

const SITE = 'http://localhost:5173';
const PUBLIC = 'apps/web/public';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 512, height: 512 }, reducedMotion: 'reduce' });
await page.goto(SITE);
// Any "assemble what you heard" exercise shows him with the headphones on.
await page.evaluate(async () => {
  const lesson = await (await fetch('/content/lessons/s1-1-1.json')).json();
  const ex = lesson.exercises.find((e: { type: string; mode?: string }) => e.type === 'word_bank' && e.mode === 'listen');
  const session = { id: 's1-1-1', total: 1, queue: [ex], step: 0, answer: null, fb: null, mistakes: [], seen: [], accentSlips: [] };
  sessionStorage.setItem('sk-lesson-session', JSON.stringify(session));
  location.hash = '#/lesson/s1-1-1';
});
await page.reload();
await page.locator('svg:has([class*="mascot"]), svg[class*="mascot"]').first().waitFor();
await page.evaluate(() => {
  const svg = document.querySelector('svg:has([class*="mascot"]), svg[class*="mascot"]')!.cloneNode(true) as SVGElement;
  svg.setAttribute('style', 'width:100%;height:100%;overflow:visible;transform:translateY(-1%) scale(1.22)');
  svg.setAttribute('class', svg.getAttribute('class')!.replace(/\b(sm:)?[hw]-\d+\b/g, ''));
  const box = document.createElement('div');
  // No rounded corners: the phone cuts them itself.
  box.style.cssText = 'position:fixed;inset:0;z-index:99;background:linear-gradient(#4ade80,#16a34a);';
  box.append(svg);
  document.body.append(box);
  const still = document.createElement('style');
  still.textContent = '*{animation:none!important;transition:none!important}';
  document.head.append(still);
});
// The same picture in both sizes, so he does not blink in one of them.
for (const [file, size] of [['cover', 512], ['apple-touch-icon', 180]] as const) {
  await page.setViewportSize({ width: size, height: size });
  await page.screenshot({ path: `${PUBLIC}/${file}.png` });
}
await browser.close();
