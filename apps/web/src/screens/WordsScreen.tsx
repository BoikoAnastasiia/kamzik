// #/words/<unitId>: the words of a unit with translations, so learners can look them over
// before the lessons. Tap a row to hear the word.
import { useEffect, useState } from 'react';
import { navigate } from '../App';
import { loadWords, type UnitWords } from '../content';
import { Icon } from '../components/Icon';
import { DecorStrip, Sidebar } from '../components/Sidebar';
import { speak } from '../speech';

export function WordsScreen({ unitId }: { unitId: string }) {
  const [words, setWords] = useState<UnitWords | null | undefined>(undefined);
  useEffect(() => {
    loadWords(unitId).then(setWords, () => setWords(null));
  }, [unitId]);

  return (
    <div className="min-h-full bg-surface lg:pl-80 lg:pr-20 xl:pr-80">
      <Sidebar />
      <DecorStrip />
      <main className="mx-auto max-w-2xl px-4 pb-24 pt-6">
        <button type="button" onClick={() => navigate('')} className="mb-4 text-sm font-bold text-sky-500 hover:text-sky-600">
          ← К урокам
        </button>
        {words === undefined ? (
          <p className="text-slate-400">Загрузка…</p>
        ) : words === null ? (
          <p className="text-slate-500">Для этого раздела списка слов пока нет.</p>
        ) : (
          <>
            <p className="text-sm font-extrabold uppercase tracking-wider text-slate-400">Слова раздела</p>
            <h1 className="mb-1 text-3xl font-extrabold">{words.title}</h1>
            <p className="mb-6 text-slate-500">Просмотрите слова перед уроками. Нажмите на слово, чтобы его услышать.</p>
            {words.lessons.map((l) => (
              <section key={l.id} className="mb-8">
                <h2 className="mb-3 text-xl font-extrabold">{l.title}</h2>
                {l.groups.map((g) => (
                  <div key={g.name} className="mb-4">
                    {g.name && l.groups.length > 1 && <h3 className="mb-1 text-sm font-bold text-slate-400">{g.name}</h3>}
                    <ul className="divide-y-2 divide-slate-100 rounded-2xl border-2 border-slate-200">
                      {g.words.map((w) => (
                        <li key={w.sk}>
                          <button
                            type="button"
                            onClick={() => speak(w.sk)}
                            className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50"
                          >
                            <Icon name="speaker" size={20} className="text-sky-500" />
                            <span className="font-bold text-slate-800">{w.sk}</span>
                            <span className="ml-auto text-right text-slate-500">{w.ru}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
            <button type="button" onClick={() => navigate('')} className="btn w-full border-brand-dark bg-brand text-white">
              К урокам
            </button>
          </>
        )}
      </main>
    </div>
  );
}
