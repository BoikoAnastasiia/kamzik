// Which Slovak phrases a built lesson says aloud, mirroring the web exercises
// (apps/web/src/lesson/exercises/*): pairs, Slovak prompts, word tiles, gap
// options. Dialog lines carry their own recordings and are left out.
import { readFileSync } from 'node:fs';
import { NORMAL, SLOW } from './audio';

export interface Phrase {
  text: string;
  rate: string;
}

type Ex = Record<string, any>;

export function lessonPhrases(file: string): Phrase[] {
  const { exercises } = JSON.parse(readFileSync(file, 'utf8')) as { exercises: Ex[] };
  const out = new Map<string, Phrase>();
  const add = (text: string | undefined, rate = NORMAL) => {
    if (text && /\p{L}/u.test(text)) out.set(`${rate}|${text}`, { text, rate });
  };
  for (const e of exercises) {
    switch (e.type) {
      case 'match_pairs':
        for (const p of e.pairs) add(p.sk);
        break;
      case 'multiple_choice':
        if (e.context) break; // a dialog turn: its lines have recordings of their own
        if (e.promptLang === 'sk') add(e.prompt);
        else if (!e.context) for (const o of e.options) add(o);
        break;
      case 'gap_choice':
        for (const o of [...e.options, ...(e.twin?.options ?? [])]) add(o);
        break;
      case 'word_bank':
        if (e.mode === 'dialog') break;
        if (e.mode === 'listen' || e.mode === 'sk_ru') {
          add(e.prompt);
          add(e.prompt, SLOW);
        }
        if (e.mode !== 'sk_ru') for (const t of [...e.answer, ...e.distractors]) add(t);
        break;
      case 'listen_type':
        add(e.sk);
        add(e.sk, SLOW);
        break;
      case 'translate_sk_ru':
        add(e.prompt);
        break;
    }
  }
  return [...out.values()];
}

/** The unit word list (apps/web/public/content/words/<unit>.json): every word, at normal speed. */
export function wordListPhrases(file: string): Phrase[] {
  const list = JSON.parse(readFileSync(file, 'utf8')) as { lessons: { groups: { words: { sk: string }[] }[] }[] };
  const out = new Map<string, Phrase>();
  for (const l of list.lessons)
    for (const g of l.groups) for (const w of g.words) if (/\p{L}/u.test(w.sk)) out.set(w.sk, { text: w.sk, rate: NORMAL });
  return [...out.values()];
}
