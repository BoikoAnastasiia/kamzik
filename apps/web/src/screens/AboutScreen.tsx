// #/about: why the app exists, why the mascot is a chamois, where to send wishes.
import { navigate } from '../App';
import { Mascot } from '../components/Mascot';
import { DecorStrip, Sidebar } from '../components/Sidebar';

const EMAIL = 'nastasyah86@gmail.com';

const PLAYLISTS = [
  {
    title: 'Тренажёр словацкого языка — уроки 136+',
    note: 'Продолжаю тренажёр, который начал другой автор, — с 136-го урока',
    url: 'https://www.youtube.com/playlist?list=PLTGj_Gtnsr5U',
  },
  {
    title: 'Словацкий на слух — живые диалоги',
    note: 'Сценки из жизни, уровень A2–B1',
    url: 'https://www.youtube.com/playlist?list=PLYj9L9A_aaUo',
  },
];

export function AboutScreen() {
  return (
    <div className="min-h-full bg-white lg:pl-80 lg:pr-20">
      <Sidebar />
      <DecorStrip />
      <main className="mx-auto max-w-2xl px-4 pb-24 pt-6">
        <button type="button" onClick={() => navigate('')} className="mb-4 text-sm font-bold text-sky-500 hover:text-sky-600">
          ← К урокам
        </button>
        <div className="mb-8 flex items-center gap-4">
          <Mascot size={96} mood="happy" />
          <h1 className="text-3xl font-extrabold">О проекте</h1>
        </div>

        <section className="mb-8">
          <h2 className="mb-2 text-xl font-extrabold">Почему камзик</h2>
          <p className="mb-3 text-[17px] leading-relaxed text-slate-700">
            Kamzík по-словацки — серна. Татранская серна (kamzík vrchovský tatranský) — особый подвид, который живёт
            только в Татрах, высоко в горах. Её нет больше нигде в мире, поэтому она стала символом Татр и одной из
            визитных карточек Словакии: камзик даже на эмблеме Татранского национального парка.
          </p>
          <p className="text-[17px] leading-relaxed text-slate-700">
            Когда-то татранских серн оставалось совсем мало, но их взяли под охрану, и они снова прыгают по скалам.
            Нам показалось, что это хорошая компания для тех, кто тоже карабкается вверх — по словацкой грамматике.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-2 text-xl font-extrabold">Зачем это приложение</h2>
          <p className="mb-3 text-[17px] leading-relaxed text-slate-700">
            В Duolingo нет словацкого. А выучить его только на слух не получится: падежи, роды и окончания всё равно
            придётся понять, иначе фразы так и останутся заученными.
          </p>
          <p className="text-[17px] leading-relaxed text-slate-700">
            Поэтому здесь короткие уроки и живые диалоги идут вместе с грамматикой, а задания построены вокруг того, на
            чём чаще всего спотыкаются русскоговорящие и украинцы.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-2 text-xl font-extrabold">Видео на YouTube</h2>
          <p className="mb-3 text-[17px] leading-relaxed text-slate-700">Для тех, у кого уже есть хотя бы A2:</p>
          <div className="flex flex-col gap-3">
            {PLAYLISTS.map((p) => (
              <a
                key={p.url}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 rounded-2xl border-2 border-b-4 border-slate-200 p-4 hover:bg-slate-50"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white" aria-hidden>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
                <span>
                  <span className="block text-[17px] font-bold">{p.title}</span>
                  <span className="block text-sm text-slate-500">{p.note}</span>
                </span>
              </a>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border-2 border-slate-200 p-5">
          <h2 className="mb-2 text-xl font-extrabold">Есть пожелания?</h2>
          <p className="text-[17px] leading-relaxed text-slate-700">
            Нашли ошибку, хотите новую тему или просто есть идея — напишите:{' '}
            <a href={`mailto:${EMAIL}`} className="font-bold text-sky-500 hover:text-sky-600">
              {EMAIL}
            </a>
          </p>
        </section>
      </main>
    </div>
  );
}
