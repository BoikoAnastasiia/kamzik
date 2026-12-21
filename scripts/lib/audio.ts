// Audio already voiced by the YouTube trainer (~/Documents/slovak_trainer):
// its .tts_cache holds one WAV per phrase, named md5("voice|rate|text").
// Builds check the cache file directly; content/audio-index.json is only a
// report of what is voiced (`npm run audio-index` refreshes it).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const TRAINER = process.env.TRAINER_DIR ?? join(homedir(), 'Documents/slovak_trainer');
export const CACHE = join(TRAINER, '.tts_cache');
export const INDEX_FILE = 'content/audio-index.json';
export const AUDIO_OUT = 'apps/web/public/audio';

export const VIKTORIA = 'sk-SK-ViktoriaNeural';
export const LUKAS = 'sk-SK-LukasNeural';
export const NORMAL = '+0%';
export const SLOW = '-35%';

/** What the voice reads: {shown=said} becomes "said", (notes) are dropped. Same as the trainer. */
export function speakable(text: string): string {
  return text
    .replace(/\{([^{}=]*)=([^{}]*)\}/g, (_, __, said: string) => said.trim())
    .replace(/\s*\([^)]*\)/g, '')
    .trim();
}

/** What is shown on screen: {shown=said} becomes "shown". */
export const shown = (text: string) => text.replace(/\{([^{}=]*)=([^{}]*)\}/g, (_, s: string) => s.trim());

export const cacheKey = (text: string, voice: string, rate = NORMAL) =>
  createHash('md5').update(`${voice}|${rate}|${speakable(text)}`).digest('hex');

export interface AudioIndex {
  generatedAt: string;
  /** speakable text -> "voice|rate" -> cache key */
  phrases: Record<string, Record<string, string>>;
}

/** Cache key of a voiced phrase, or undefined if it was never voiced. Looks
 * at the cache itself (file name = md5 of voice|rate|text), so it is never stale. */
export function findAudio(text: string, voice: string, rate = NORMAL): string | undefined {
  const key = cacheKey(text, voice, rate);
  return existsSync(join(CACHE, `${key}.wav`)) ? key : undefined;
}

/** Copies one cached WAV into the web app as MP3; returns the file name. */
export function exportAudio(key: string): string {
  const name = `${key}.mp3`;
  const out = join(AUDIO_OUT, name);
  if (!existsSync(out)) {
    mkdirSync(AUDIO_OUT, { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(CACHE, `${key}.wav`), '-b:a', '64k', out]);
  }
  return name;
}

export interface SceneLine {
  role: string;
  who: string;
  voice: string;
  sk: string;
  ru: string;
}
export interface Scene {
  number: number;
  title: string;
  lines: SceneLine[];
}

/** Reads scenes/scene_N/scene_N.txt of the trainer. */
export function readScene(n: number): Scene {
  const text = readFileSync(join(TRAINER, `scenes/scene_${n}/scene_${n}.txt`), 'utf8');
  const meta: Record<string, string> = {};
  const lines: SceneLine[] = [];
  let inScene = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line === '[scene]') {
      inScene = true;
      continue;
    }
    if (!inScene) {
      const m = /^(\w+):\s*(.*)$/.exec(line);
      if (m) meta[m[1]] = m[2];
      continue;
    }
    const m = /^(\w+):\s*(.+?)\s*\|\s*(.+)$/.exec(line);
    if (!m) continue;
    const role = m[1];
    lines.push({
      role,
      who: meta[`role_${role}`] ?? role,
      voice: meta[`voice_${role}`] ?? VIKTORIA,
      sk: m[2],
      ru: m[3],
    });
  }
  return { number: n, title: meta.title ?? `Сценка ${n}`, lines };
}
