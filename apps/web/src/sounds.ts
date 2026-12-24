// Short sounds for answers and the end of a lesson, made in the browser (no files).
// A soft wooden tone, like a marimba: a sine with a quiet, quickly fading overtone.

export type Sound = 'correct' | 'almost' | 'wrong' | 'finish' | 'perfect';

interface Note {
  /** Seconds from the start. */
  at: number;
  /** Pitch as a MIDI number (60 = C4). */
  n: number;
  /** How long it rings, seconds. */
  len: number;
  vol: number;
}

const note = (at: number, n: number, len = 0.4, vol = 0.2): Note => ({ at, n, len, vol });

const FINISH = [
  note(0, 67), note(0.11, 72), note(0.22, 76), note(0.33, 79, 0.5),
  // A short breath, then the closing chord.
  note(0.56, 72, 1.3, 0.13), note(0.56, 76, 1.3, 0.13), note(0.56, 79, 1.3, 0.13), note(0.56, 84, 1.5, 0.16),
];

export const SOUNDS: Record<Sound, Note[]> = {
  // Three quick hops up.
  correct: [note(0, 67, 0.3, 0.17), note(0.075, 72, 0.35, 0.19), note(0.15, 76, 0.5, 0.2)],
  // One step up, left hanging like a question.
  almost: [note(0, 72, 0.3, 0.17), note(0.14, 74, 0.5, 0.17)],
  // Two low, quiet steps down.
  wrong: [note(0, 67, 0.25, 0.17), note(0.15, 63, 0.5, 0.18)],
  finish: FINISH,
  // No mistakes: a few sparkles on top.
  perfect: [...FINISH, note(0.8, 88, 0.5, 0.07), note(0.92, 91, 0.5, 0.06), note(1.04, 96, 0.8, 0.05)],
};

/** Puts the notes of a sound on an audio context (live, or offline in a check). */
export function schedule(ctx: BaseAudioContext, sound: Sound, start = ctx.currentTime) {
  for (const { at, n, len, vol } of SOUNDS[sound]) {
    const f = 440 * 2 ** ((n - 69) / 12);
    const t = start + at;
    for (const [ratio, level, ring] of [[1, vol, len], [4, vol * 0.12, len * 0.25]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = f * ratio;
      // A 6 ms start instead of an instant one: no click.
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(level, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + ring);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + ring + 0.02);
    }
  }
}

let ctx: AudioContext | undefined;

/** Phones allow sound only after a tap: the first one wakes the audio up. */
function wake(): AudioContext | undefined {
  if (typeof AudioContext === 'undefined') return undefined;
  if (!ctx) {
    // iPhone: play like the voices do, also with the ringer switched off.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    ctx = new AudioContext();
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
  return ctx;
}
if (typeof document !== 'undefined') {
  for (const e of ['pointerup', 'keydown']) document.addEventListener(e, () => wake(), { capture: true });
}

export function playSound(sound: Sound) {
  const c = wake();
  if (c) schedule(c, sound, c.currentTime + 0.02);
}
