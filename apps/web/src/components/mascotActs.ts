// What Kamzík does on his own: a short random act every few seconds, and a reaction to the answer.
import { createContext, useContext, useEffect, useState } from 'react';

/** Seconds each act takes; the same as in mascot.css. */
export const ACTS = {
  wave: 2.4,
  flag: 4,
  hop: 1.8,
  dance: 3.6,
  look: 3.2,
  butterfly: 5,
  munch: 3.6,
  hat: 3.8,
  yes: 1.5,
  oops: 2,
} as const;
export type Act = keyof typeof ACTS;

export const IDLE_ACTS: Act[] = ['wave', 'flag', 'hop', 'dance', 'look', 'butterfly', 'munch', 'hat'];

/** The verdict on the current answer, for the Kamzík standing in the task. */
export const MascotCue = createContext<'yes' | 'oops' | undefined>(undefined);

// One shuffled deck for the whole app: every act is seen once before any comes back.
let deck: Act[] = [];
let last: Act | undefined;
export function nextAct(headphones = false): Act {
  const fits = (a: Act) => a !== last && !(headphones && a === 'hat');
  if (!deck.some(fits)) {
    deck = [...IDLE_ACTS];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
  }
  last = deck.splice(deck.findIndex(fits), 1)[0];
  return last;
}

export function useAct(on: boolean, headphones: boolean): Act | undefined {
  const cue = useContext(MascotCue);
  const [act, setAct] = useState<Act>();
  useEffect(() => {
    if (!on || cue || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const rest = (ms: number) => {
      timer = setTimeout(() => {
        const a = nextAct(headphones);
        setAct(a);
        timer = setTimeout(() => {
          setAct(undefined);
          rest(5000 + Math.random() * 4000);
        }, ACTS[a] * 1000);
      }, ms);
    };
    rest(1200);
    return () => {
      clearTimeout(timer);
      setAct(undefined);
    };
  }, [on, cue, headphones]);
  return on ? (cue ?? act) : undefined;
}
