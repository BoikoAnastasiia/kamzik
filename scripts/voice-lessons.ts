// Voices the Slovak phrases of built lessons with Azure (Viktoria) into the
// shared cache (slovak_trainer/.tts_cache), named md5("voice|rate|text") like
// the trainer, so nothing is ever voiced twice.
//
//   npm run voice-lessons -- s1-1-1 s1-1-2      (only count what is missing)
//   npm run voice-lessons -- --go s1-1-1 ...    (voice it)
//
// Reads AZURE_SPEECH_KEY / AZURE_SPEECH_REGION from .env (never printed).
// Free tier allows 20 requests a minute, so one request every 3.2 s.
// Afterwards run `npm run audio-sync` to copy the new files to the cloud.
import { existsSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CACHE, VIKTORIA, cacheKey, findAudio, speakable } from './lib/audio';
import { existsSync } from 'node:fs';
import { lessonPhrases, wordListPhrases, type Phrase } from './lib/lesson-speech';

const go = process.argv.includes('--go');
const lessons = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!lessons.length) {
  console.error('Usage: npm run voice-lessons -- [--go] <lessonId>...');
  process.exit(1);
}

const todo = new Map<string, Phrase>();
let total = 0;
for (const id of lessons) {
  // A lesson id, or a unit id (s1-1) for the unit word list.
  const lessonFile = `apps/web/public/content/lessons/${id}.json`;
  const phrases = existsSync(lessonFile) ? lessonPhrases(lessonFile) : wordListPhrases(`apps/web/public/content/words/${id}.json`);
  const missing = phrases.filter((p) => !findAudio(p.text, VIKTORIA, p.rate));
  total += phrases.length;
  for (const p of missing) todo.set(cacheKey(p.text, VIKTORIA, p.rate), p);
  console.log(`${id}: ${phrases.length} phrases, ${missing.length} not voiced`);
}
const chars = [...todo.values()].reduce((n, p) => n + speakable(p.text).length, 0);
console.log(`To voice: ${todo.size} of ${total} (unique), ~${chars} characters, ~${Math.ceil((todo.size * 3.2) / 60)} min.`);
if (!go || !todo.size) process.exit(0);

if (existsSync('.env')) process.loadEnvFile('.env');
const key = process.env.AZURE_SPEECH_KEY;
const region = process.env.AZURE_SPEECH_REGION ?? 'northeurope';
if (!key) {
  console.error('AZURE_SPEECH_KEY is missing in .env.');
  process.exit(1);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function synth(text: string, rate: string): Promise<Buffer> {
  const ssml =
    `<speak version="1.0" xml:lang="sk-SK" xmlns="http://www.w3.org/2001/10/synthesis">` +
    `<voice name="${VIKTORIA}"><prosody rate="${rate}">${esc(text)}</prosody></voice></speak>`;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key!,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
        'User-Agent': 'kamzik',
      },
      body: ssml,
    }).catch(() => null);
    if (res?.ok) {
      const wav = Buffer.from(await res.arrayBuffer());
      if (wav.length > 1000) return wav; // a bare 44-byte header means nothing was said
      throw new Error(`Azure returned no sound for "${text}"`);
    }
    if (res?.status === 401) throw new Error('Azure did not accept the key (401): check AZURE_SPEECH_KEY and region.');
    if (attempt >= 5) throw new Error(`Azure failed: ${res?.status ?? 'network error'}`);
    await sleep(3000 + attempt * 4000);
  }
}

let done = 0;
for (const [k, p] of todo) {
  const started = Date.now();
  const wav = join(CACHE, `${k}.wav`);
  writeFileSync(`${wav}.part`, await synth(speakable(p.text), p.rate));
  renameSync(`${wav}.part`, wav);
  if (++done % 20 === 0 || done === todo.size) console.log(`  ${done}/${todo.size}`);
  await sleep(Math.max(0, 3200 - (Date.now() - started)));
}
console.log(`Done: ${done} phrases voiced. Now: npm run audio-sync`);
