// Builds content/audio-index.json: every Slovak phrase of the YouTube
// trainer's lessons and scenes whose voice is already in its .tts_cache.
// Then reports how many phrases of this course have no audio yet.
//   npm run audio-index            (summary)
//   npm run audio-index -- --list  (also list the missing phrases)
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CACHE,
  INDEX_FILE,
  LUKAS,
  NORMAL,
  SLOW,
  TRAINER,
  VIKTORIA,
  cacheKey,
  readScene,
  speakable,
  type AudioIndex,
} from './lib/audio';

if (!existsSync(CACHE)) throw new Error(`No voice cache at ${CACHE} (set TRAINER_DIR)`);
const cached = new Set(readdirSync(CACHE).filter((f) => f.endsWith('.wav')).map((f) => f.slice(0, -4)));

const index: AudioIndex = { generatedAt: new Date().toISOString(), phrases: {} };
const add = (text: string, voice: string, rate: string) => {
  const key = cacheKey(text, voice, rate);
  if (!cached.has(key)) return;
  (index.phrases[speakable(text)] ??= {})[`${voice}|${rate}`] = key;
};
/** Tries every voice and speed, so phrases voiced in any part of a video count. */
const addAll = (text: string) => {
  for (const voice of [VIKTORIA, LUKAS]) for (const rate of [NORMAL, SLOW]) add(text, voice, rate);
};

// Trainer lessons: "slovak | russian" lines.
let lessonFiles = 0;
for (const dir of readdirSync(join(TRAINER, 'lessons'))) {
  const file = join(TRAINER, 'lessons', dir, `${dir}.txt`);
  if (!existsSync(file)) continue;
  lessonFiles++;
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#') || !t.includes('|') || /^\w+:/.test(t)) continue;
    addAll(t.split('|')[0].trim());
  }
}

// Trainer scenes: "ROLE: slovak | russian" lines.
let sceneFiles = 0;
for (const dir of readdirSync(join(TRAINER, 'scenes'))) {
  const n = Number(dir.replace('scene_', ''));
  if (!n) continue;
  sceneFiles++;
  for (const l of readScene(n).lines) addAll(l.sk);
}

writeFileSync(INDEX_FILE, JSON.stringify(index, null, 1) + '\n');
const voiced = Object.keys(index.phrases).length;
console.log(`${voiced} voiced phrases from ${lessonFiles} lessons and ${sceneFiles} scenes → ${INDEX_FILE}`);

// This course: sentences and vocabulary without audio.
const have = (t: string) => Boolean(index.phrases[speakable(t)]);
const sentences = new Set<string>();
for (const f of readdirSync('content/sentences')) {
  const unit = JSON.parse(readFileSync(`content/sentences/${f}`, 'utf8'));
  for (const list of Object.values(unit.lessons) as { sk: string }[][]) for (const s of list) sentences.add(s.sk);
}
const vocab = new Set<string>();
if (existsSync('data/curriculum.json')) {
  const c = JSON.parse(readFileSync('data/curriculum.json', 'utf8'));
  for (const l of c.levels) for (const u of l.units) for (const x of u.lessons) for (const v of x.vocabulary) vocab.add(v.sk);
}
const missing = (set: Set<string>) => [...set].filter((t) => !have(t));
const ms = missing(sentences);
const mv = missing(vocab);
console.log(`Course sentences: ${sentences.size - ms.length}/${sentences.size} voiced; words: ${vocab.size - mv.length}/${vocab.size} voiced`);
if (process.argv.includes('--list')) for (const t of [...ms, ...mv]) console.log(`  ${t}`);
