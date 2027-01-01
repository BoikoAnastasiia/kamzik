// Draws the pictures phones show for the site, from the app's own characters:
//   cover-dialog.png     the player on the lock screen (dialogs and scenes): two of them talking
//   apple-touch-icon.png the iPhone home screen: the mascot in headphones
// Needs the dev server: npm run dev, then npx tsx scripts/make-cover.ts
import { chromium } from 'playwright';

const PUBLIC = 'apps/web/public';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 512, height: 512 }, reducedMotion: 'reduce' });
await page.goto('http://localhost:5173/#/about');
await page.locator('#root *').first().waitFor();

const bubble = (text: string, x: number, y: number, size: number, color: string) =>
  `<text x="${x}" y="${y}" font-family="Nunito,system-ui" font-weight="800" font-size="${size}" text-anchor="middle" fill="${color}">${text}</text>`;
const TALK = `<svg width="512" height="512">
  <path d="M52 60 h170 a30 30 0 0 1 30 30 v62 a30 30 0 0 1 -30 30 h-70 l-34 40 v-40 h-66 a30 30 0 0 1 -30 -30 v-62 a30 30 0 0 1 30 -30Z" fill="#fff"/>
  <path d="M322 104 h120 a28 28 0 0 1 28 28 v54 a28 28 0 0 1 -28 28 h-26 v36 l-34 -36 h-60 a28 28 0 0 1 -28 -28 v-54 a28 28 0 0 1 28 -28Z" fill="#16a34a"/>
  ${bubble('Ahoj!', 137, 143, 62, '#0284c7')}${bubble('Čau!', 382, 182, 58, '#fff')}</svg>`;

interface Part { file: string; name: string; props: object; css: string }
/** Puts the characters on a background. No rounded corners: the phone cuts them itself. */
async function draw(file: string, size: number, background: string, extra: string, parts: Part[]) {
  // A string, because the imports are paths of the dev server; React comes from where the app takes it.
  await page.evaluate(`(async () => {
    const code = await (await fetch('/src/components/Persona.tsx')).text();
    const jsx = code.match(/from "([^"]*react_jsx-dev-runtime[^"]*)"/)[1];
    const React = (await import(jsx.replace('react_jsx-dev-runtime', 'react'))).default;
    const dom = await import(jsx.replace('react_jsx-dev-runtime', 'react-dom_client'));
    document.body.innerHTML = ${JSON.stringify(
      `<style>*{animation:none!important;transition:none!important}#c>*{position:absolute}</style>
       <div id="c" style="position:fixed;inset:0;zoom:${size / 512};overflow:hidden;background:${background}">${extra}</div>`,
    )};
    for (const { file, name, props, css } of ${JSON.stringify(parts)}) {
      const at = document.createElement('div');
      document.getElementById('c').append(at);
      (dom.default ?? dom).createRoot(at).render(React.createElement((await import('/src/components/' + file))[name], props));
      while (!at.querySelector('svg')) await new Promise((r) => setTimeout(r, 20));
      at.querySelector('svg').setAttribute('style', 'position:absolute;overflow:visible;background:none;border-radius:0;' + css);
    }
  })()`);
  await page.setViewportSize({ width: size, height: size });
  await page.screenshot({ path: `${PUBLIC}/${file}` });
}

await draw('cover-dialog.png', 512, 'linear-gradient(#bae6fd,#e0f2fe)', TALK, [
  { file: 'Persona.tsx', name: 'Persona', props: { who: 'Tomáš', action: 'talk' }, css: 'width:270px;height:270px;left:-6px;top:246px' },
  { file: 'Persona.tsx', name: 'Persona', props: { who: 'Посетительница', left: true }, css: 'width:270px;height:270px;left:248px;top:246px' },
]);
await draw('apple-touch-icon.png', 180, 'linear-gradient(#4ade80,#16a34a)', '', [
  { file: 'Mascot.tsx', name: 'Mascot', props: { headphones: true }, css: 'width:624px;height:624px;left:-56px;top:-61px' },
]);
await browser.close();
