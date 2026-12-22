// Drills on what Russian speakers mix up in Slovak (content/confusions.json):
// numbers with nouns, men's numerals, plural adjectives. Topics take turns,
// so lesson 1 gets one item of each of the first three topics, and so on.
import { readFileSync } from 'node:fs';
import type { Exercise } from '@sk/shared';
import { shuffle } from './lessons';

interface Item {
  topic: string;
  ru: string;
  phrase?: boolean;
  before?: string;
  after?: string;
  options: string[];
  answer: string;
  note?: string;
}
interface File {
  topics: Record<string, string>;
  items: Item[];
}

const PER_LESSON = 3;

function load(): { topics: Record<string, string>; pool: Item[] } {
  const f = JSON.parse(readFileSync('content/confusions.json', 'utf8')) as File;
  for (const it of f.items) {
    if (!f.topics[it.topic]) throw new Error(`confusions: unknown topic ${it.topic}`);
    if (!it.options.includes(it.answer)) throw new Error(`confusions: "${it.answer}" not among options (${it.ru})`);
  }
  // Round-robin over topics: num24, num5, masc, adj, num24, ...
  const byTopic = Object.keys(f.topics).map((t) => f.items.filter((i) => i.topic === t));
  const pool: Item[] = [];
  for (let i = 0; pool.length < f.items.length; i++) for (const list of byTopic) if (list[i]) pool.push(list[i]);
  return { topics: f.topics, pool };
}

/** The drills of the n-th tap-only lesson (0-based). */
export function confusionsFor(n: number, lessonId: string, rand: () => number): Exercise[] {
  const { topics, pool } = load();
  return Array.from({ length: PER_LESSON }, (_, k) => pool[(n * PER_LESSON + k) % pool.length]).map((it, k) => {
    const rule = topics[it.topic];
    const why = it.note ? `${it.note}\n\n${rule}` : rule;
    const notes = Object.fromEntries(it.options.filter((o) => o !== it.answer).map((o) => [o.toLowerCase(), why]));
    const base = { id: `${lessonId}:conf-${k + 1}`, words: [], options: shuffle(it.options, rand), answer: it.answer, notes };
    return it.phrase
      ? { ...base, type: 'spell_choice', title: 'Как правильно сказать?', prompt: it.ru }
      : { ...base, type: 'gap_choice', before: it.before ?? '', after: it.after ?? '', ru: it.ru, noteRu: it.note ?? rule.split('\n')[0] };
  });
}
