// Drills on what Russian speakers mix up in Slovak (content/confusions.json):
// numbers with nouns, men's numerals, plural adjectives. Topics take turns,
// so lesson 1 gets one item of each of the first three topics, and so on.
import { readFileSync } from 'node:fs';
import type { Exercise } from '@sk/shared';
import { rng, shuffle } from './lessons';

interface Drill {
  ru: string;
  phrase?: boolean;
  before?: string;
  after?: string;
  options: string[];
  answer: string;
  /** One short line about this phrase. */
  note: string;
}
interface Item extends Drill {
  topic: string;
  /** A similar phrase, asked soon after a mistake. */
  twin?: Drill;
}
interface File {
  topics: string[];
  items: Item[];
}

const PER_LESSON = 3;
/** A note must fit in a line or two on a phone. */
const MAX_NOTE = 60;

function load(): Item[] {
  const f = JSON.parse(readFileSync('content/confusions.json', 'utf8')) as File;
  for (const it of f.items) {
    if (!f.topics.includes(it.topic)) throw new Error(`confusions: unknown topic ${it.topic}`);
    for (const d of it.twin ? [it, it.twin] : [it]) {
      if (!d.options.includes(d.answer)) throw new Error(`confusions: "${d.answer}" not among options (${d.ru})`);
      if (d.note.length > MAX_NOTE) throw new Error(`confusions: note over ${MAX_NOTE} characters (${d.ru})`);
    }
    if (it.twin && !it.twin.phrase !== !it.phrase) throw new Error(`confusions: twin of another kind (${it.ru})`);
  }
  // Round-robin over topics: num24, num5, masc, adj, num24, ...
  const byTopic = f.topics.map((t) => f.items.filter((i) => i.topic === t));
  const pool: Item[] = [];
  for (let i = 0; pool.length < f.items.length; i++) for (const list of byTopic) if (list[i]) pool.push(list[i]);
  return pool;
}

function exercise(d: Drill, id: string, rand: () => number) {
  const notes = Object.fromEntries(d.options.filter((o) => o !== d.answer).map((o) => [o.toLowerCase(), d.note]));
  const base = { id, words: [], options: shuffle(d.options, rand), answer: d.answer, notes };
  return d.phrase
    ? { ...base, type: 'spell_choice' as const, title: 'Как правильно сказать?', prompt: d.ru }
    : { ...base, type: 'gap_choice' as const, before: d.before ?? '', after: d.after ?? '', ru: d.ru, noteRu: d.note };
}

/** The drills of the n-th tap-only lesson (0-based). */
export function confusionsFor(n: number, lessonId: string, rand: () => number): Exercise[] {
  const pool = load();
  return Array.from({ length: PER_LESSON }, (_, k) => pool[(n * PER_LESSON + k) % pool.length]).map((it, k) => {
    const id = `${lessonId}:conf-${k + 1}`;
    // The twin has a shuffle of its own, so adding one leaves the rest of the lesson as it was.
    const twin = it.twin && exercise(it.twin, `${id}-twin`, rng(`${id}-twin`));
    return { ...exercise(it, id, rand), ...(twin && { twin }) } as Exercise;
  });
}
