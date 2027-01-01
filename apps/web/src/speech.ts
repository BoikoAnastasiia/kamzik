import { useSyncExternalStore } from 'react';
import { letGo, letGoNow, showCover } from './nowPlaying';

// Slovak voice. Phrases recorded with Azure (content/voice.json maps a phrase
// to its MP3 in /audio) play as recordings; anything else falls back to the
// browser's own speech engine (macOS, iOS and Android ship a Slovak voice).
let voice: SpeechSynthesisVoice | null | undefined;

function slovakVoice(): SpeechSynthesisVoice | null {
  if (voice !== undefined && voice !== null) return voice;
  const voices = speechSynthesis.getVoices();
  voice = voices.find((v) => v.lang.toLowerCase().startsWith('sk')) ?? null;
  return voice;
}
if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.addEventListener?.('voiceschanged', () => {
    voice = undefined;
  });
}

/** Pause before a voice that follows the answer sound, so they do not overlap (ms). */
export const AFTER_SOUND = 650;

export function canSpeak(): boolean {
  return typeof speechSynthesis !== 'undefined';
}

// The same phrase asked for twice in a moment (React runs effects twice in
// development, a re-render can repeat one) is said only once.
let last = { text: '', slow: false, at: 0 };

type VoiceMap = Record<string, Record<string, string>>;
let recorded: VoiceMap = {};
fetch(`${import.meta.env.BASE_URL}content/voice.json`)
  .then((r) => (r.ok ? r.json() : {}))
  .then((m: VoiceMap) => (recorded = m))
  .catch(() => {});

/** MP3 file of a recorded phrase, if there is one. */
export function recordingOf(text: string, slow = false): string | undefined {
  return recorded[slow ? '-35%' : '+0%']?.[text];
}

// Where the MP3s live: /audio in development, a public Azure Blob container in
// the deployed site (VITE_AUDIO_BASE, set by npm run deploy).
const AUDIO_BASE: string = import.meta.env.VITE_AUDIO_BASE || `${import.meta.env.BASE_URL}audio/`;
const audioUrl = (file: string) => AUDIO_BASE + file;

/** The phrase heard at this moment: the mascots move their mouths and nod to it. */
export interface Sound {
  text: string;
  slow: boolean;
}
let sounding: Sound | null = null;
const listeners = new Set<() => void>();
function setSounding(s: Sound | null) {
  sounding = s;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useSounding = () => useSyncExternalStore(subscribe, () => sounding);

/** Reports a recording as heard from its real start to its end, pause or failure. */
function track(a: HTMLAudioElement, text: string, slow = false) {
  const mine: Sound = { text, slow };
  const over = () => {
    if (sounding === mine) setSounding(null);
  };
  a.addEventListener('playing', () => {
    setSounding(mine);
    showCover();
  });
  a.addEventListener('ended', () => letGo(a));
  for (const e of ['ended', 'pause', 'error']) a.addEventListener(e, over);
}

export function speak(text: string, slow = false) {
  const now = Date.now();
  if (text === last.text && slow === last.slow && now - last.at < 600) return;
  last = { text, slow, at: now };
  const file = recordingOf(text, slow);
  if (file) {
    halt();
    const a = new Audio(audioUrl(file));
    track(a, text, slow);
    current = a;
    a.play().catch(() => {});
    return;
  }
  if (!canSpeak()) return;
  halt();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'sk-SK';
  const v = slovakVoice();
  if (v) u.voice = v;
  u.rate = slow ? 0.6 : 0.95;
  const mine: Sound = { text, slow };
  u.onstart = () => setSounding(mine);
  u.onend = u.onerror = () => {
    if (sounding === mine) setSounding(null);
  };
  speechSynthesis.speak(u);
}

// Recorded voices (MP3 from the trainer's cache, in /audio).
let current: HTMLAudioElement | null = null;
let queueId = 0;

/** The dialog line being played, or held on pause: its bubble shows the pause or play icon. */
export interface PlayerLine {
  sk: string;
  paused: boolean;
}
let playerLine: PlayerLine | null = null;
function setPlayerLine(l: PlayerLine | null) {
  playerLine = l;
  listeners.forEach((f) => f());
}
export const usePlayerLine = () => useSyncExternalStore(subscribe, () => playerLine);

/** Tap on a line: pauses it while it plays, goes on from the same place when paused,
 * otherwise plays it. A queue of lines waits for the paused one and then goes on too. */
export function toggleLine(line: { sk: string; audio?: string }) {
  if (!current || playerLine?.sk !== line.sk) void playLine(line);
  else if (playerLine.paused) current.play().catch(() => {});
  else current.pause();
}

/** Silences whatever is playing, without cancelling a queue of lines. */
function halt() {
  if (current) {
    current.pause();
    letGo(current);
  }
  current = null;
  if (playerLine) setPlayerLine(null);
  if (canSpeak()) speechSynthesis.cancel();
}

// Locking the phone during an ordinary exercise: a single word is not worth a player on the
// lock screen. Dialogs and scenes may go on.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden') return;
  if (current && !playerLine) {
    halt();
    setSounding(null);
  }
  letGoNow();
});

export function stopAudio() {
  queueId++;
  halt();
}

/** URL of a line's recording, if it has one. */
export function lineAudioUrl(line: { sk: string; audio?: string }): string | undefined {
  const f = line.audio ?? recordingOf(line.sk);
  return f ? audioUrl(f) : undefined;
}

// The last single line played (e.g. the learner's reply after checking), so the next
// dialog step does not play it again at its start.
let lastLine = '';
export const lastPlayedLine = () => lastLine;

/** Plays one recording; falls back to the browser voice if there is none. */
export function playLine(line: { sk: string; audio?: string }): Promise<void> {
  lastLine = line.sk;
  stopAudio();
  return playOne(line, queueId);
}

function playOne(line: { sk: string; audio?: string }, id: number): Promise<void> {
  if (id !== queueId) return Promise.resolve();
  const audio = line.audio ?? recordingOf(line.sk);
  if (!audio) {
    speak(line.sk);
    return new Promise((r) => setTimeout(r, 400 + line.sk.length * 70));
  }
  return new Promise((resolve) => {
    const a = new Audio(audioUrl(audio));
    track(a, line.sk);
    current = a;
    setPlayerLine({ sk: line.sk, paused: false });
    const over = () => {
      if (current === a) setPlayerLine(null);
      resolve();
    };
    // From the events, so a pause made by the phone itself (a call) shows as well.
    a.onplay = () => current === a && setPlayerLine({ sk: line.sk, paused: false });
    a.onpause = () => current === a && !a.ended && setPlayerLine({ sk: line.sk, paused: true });
    a.onended = over;
    a.onerror = over;
    a.play().catch((e: DOMException) => {
      // Paused before the sound had loaded: still waiting, not over.
      if (e.name !== 'AbortError' || current !== a) over();
    });
  });
}

/** Plays lines one after another. */
export async function playLines(lines: { sk: string; audio?: string }[]) {
  stopAudio();
  const id = queueId;
  for (let i = 0; i < lines.length; i++) {
    if (id !== queueId) return;
    await playOne(lines[i], id);
    await new Promise((r) => setTimeout(r, 350));
  }
}
