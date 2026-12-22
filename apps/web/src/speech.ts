// Slovak voice. For now the browser's own speech engine (macOS, iOS and
// Android ship a Slovak voice); later this plays Azure MP3 files instead.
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

export function canSpeak(): boolean {
  return typeof speechSynthesis !== 'undefined';
}

// The same phrase asked for twice in a moment (React runs effects twice in
// development, a re-render can repeat one) is said only once.
let last = { text: '', slow: false, at: 0 };

export function speak(text: string, slow = false) {
  if (!canSpeak()) return;
  const now = Date.now();
  if (text === last.text && slow === last.slow && now - last.at < 600) return;
  last = { text, slow, at: now };
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'sk-SK';
  const v = slovakVoice();
  if (v) u.voice = v;
  u.rate = slow ? 0.6 : 0.95;
  speechSynthesis.speak(u);
}

// Recorded voices (MP3 from the trainer's cache, in /audio).
let current: HTMLAudioElement | null = null;
let queueId = 0;

export function stopAudio() {
  queueId++;
  current?.pause();
  current = null;
  if (canSpeak()) speechSynthesis.cancel();
}

/** Plays one recording; falls back to the browser voice if there is none. */
export function playLine(line: { sk: string; audio?: string }): Promise<void> {
  stopAudio();
  return playOne(line, queueId);
}

function playOne(line: { sk: string; audio?: string }, id: number): Promise<void> {
  if (id !== queueId) return Promise.resolve();
  if (!line.audio) {
    speak(line.sk);
    return new Promise((r) => setTimeout(r, 400 + line.sk.length * 70));
  }
  return new Promise((resolve) => {
    const a = new Audio(`${import.meta.env.BASE_URL}audio/${line.audio}`);
    current = a;
    a.onended = () => resolve();
    a.onerror = () => resolve();
    a.play().catch(() => resolve());
  });
}

/** Plays lines one after another; onLine tells which one is playing (-1 at the end). */
export async function playLines(lines: { sk: string; audio?: string }[], onLine?: (i: number) => void) {
  stopAudio();
  const id = queueId;
  for (let i = 0; i < lines.length; i++) {
    if (id !== queueId) return;
    onLine?.(i);
    await playOne(lines[i], id);
    await new Promise((r) => setTimeout(r, 350));
  }
  if (id === queueId) onLine?.(-1);
}
