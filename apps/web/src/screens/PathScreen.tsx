import { useEffect, useRef, useState } from 'react';
import type { LessonKind } from '@sk/shared';
import { navigate } from '../App';
import { allLessons, lessonXp, loadCourse, type Course, type CourseLesson, type CourseUnit } from '../content';
import { useProgress, useStreak, useTodayXp } from '../store';
import { AccountButton } from '../components/Account';
import { DecorStrip, Sidebar } from '../components/Sidebar';

const KIND: Record<LessonKind, { icon: string; label: string }> = {
  vocabulary: { icon: '📖', label: 'Новые слова' },
  grammar: { icon: '🧩', label: 'Грамматика' },
  communication: { icon: '💬', label: 'Общение' },
  pronunciation: { icon: '🗣️', label: 'Произношение' },
  review: { icon: '🔁', label: 'Повторение' },
  test: { icon: '🏁', label: 'Тест' },
};

const ICON = { lesson: '✓', listen: '🎧', trophy: '🏆' } as const;

const LEVEL_COLORS: Record<string, { banner: string; node: string }> = {
  s1: { banner: 'bg-green-500 border-green-600', node: 'bg-green-500 border-green-700' },
  a2: { banner: 'bg-green-500 border-green-600', node: 'bg-green-500 border-green-700' },
  b1: { banner: 'bg-sky-500 border-sky-600', node: 'bg-sky-500 border-sky-700' },
  b2: { banner: 'bg-violet-500 border-violet-600', node: 'bg-violet-500 border-violet-700' },
};

// Horizontal offsets that make the path snake left and right.
const SNAKE = [0, 44, 66, 44, 0, -44, -66, -44];

export function PathScreen() {
  const [course, setCourse] = useState<Course | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lessons = useProgress((s) => s.lessons);

  useEffect(() => {
    loadCourse().then(setCourse, (e: Error) => setError(e.message));
  }, []);

  if (error) return <p className="p-8 text-center text-red-600">{error}</p>;
  if (!course) return <p className="animate-pulse p-8 text-center text-slate-400">Загрузка…</p>;

  // The current lesson is the first one not done yet. Every lesson stays
  // playable: this is a personal app, skipping ahead is fine.
  const current = allLessons(course).find((l) => !lessons[l.id])?.id;

  return (
    <div className="min-h-full bg-white lg:pl-80 lg:pr-20">
      <Sidebar />
      <DecorStrip />
      <TopBar />
      <main className="mx-auto max-w-xl px-4 pb-24 lg:pt-6">
        {(course.sections ?? []).map((section) => (
          <section key={section.id}>
            <h2 className="mt-8 mb-2 text-center text-sm font-extrabold uppercase tracking-widest text-slate-400">
              Секция {section.order} · {section.title}
            </h2>
            {section.units.map((unit) => (
              <UnitBlock key={unit.id} unit={unit} levelId={section.id} label={`Секция ${section.order}, раздел ${unit.order}`} current={current} />
            ))}
          </section>
        ))}
        {course.levels.map((level) => (
          <section key={level.id}>
            <h2 className="mt-8 mb-2 text-center text-sm font-extrabold uppercase tracking-widest text-slate-400">
              Уровень {level.id.toUpperCase()} · старый путь
            </h2>
            {level.units.map((unit) => (
              <UnitBlock key={unit.id} unit={unit} levelId={level.id} label={`${level.id.toUpperCase()} · Раздел ${unit.order}`} current={current} />
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}

function TopBar() {
  const streak = useStreak();
  const xp = useProgress((s) => s.xp);
  const goal = useProgress((s) => s.dailyGoal);
  const setGoal = useProgress((s) => s.setDailyGoal);
  const todayXp = useTodayXp();
  const hasDone = useProgress((s) => Object.keys(s.lessons).length > 0);
  const nextGoal = { 10: 20, 20: 30, 30: 50, 50: 10 }[goal] ?? 30;

  return (
    <header className="sticky top-0 z-10 border-b-2 border-slate-100 bg-white/95 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-xl items-center gap-4 px-4 py-3 font-bold">
        <span className="text-2xl" title="Slovenčina">
          🇸🇰
        </span>
        <span className={streak.activeToday ? 'text-orange-500' : 'text-slate-400'} title="Дней подряд">
          🔥 {streak.count}
        </span>
        <span className="text-amber-500" title="Всего опыта">
          ⚡ {xp}
        </span>
        <button
          type="button"
          onClick={() => setGoal(nextGoal)}
          className="ml-auto flex items-center gap-2 text-xs text-slate-500"
          title="Дневная цель (нажмите, чтобы изменить)"
        >
          <span className="h-2.5 w-20 overflow-hidden rounded-full bg-slate-200">
            <span className="block h-full rounded-full bg-amber-400" style={{ width: `${Math.min(100, (todayXp / goal) * 100)}%` }} />
          </span>
          {todayXp}/{goal}
        </button>
        <AccountButton />
      </div>
      {hasDone && (
        <div className="mx-auto max-w-xl px-4 pb-3">
          <button type="button" onClick={() => navigate('practice')} className="btn w-full border-amber-500 bg-amber-400 py-2 text-white">
            🏋️ Тренировка
          </button>
        </div>
      )}
    </header>
  );
}

function UnitBlock({ unit, levelId, label, current }: { unit: CourseUnit; levelId: string; label: string; current?: string }) {
  const colors = LEVEL_COLORS[levelId] ?? LEVEL_COLORS.a2;
  const done = useProgress((s) => unit.lessons.filter((l) => s.lessons[l.id]).length);
  return (
    <div className="mb-6">
      <div className={`sticky top-[60px] z-[5] rounded-2xl border-b-4 ${colors.banner} p-4 text-white`}>
        <p className="text-xs font-bold uppercase opacity-80">
          {label} · {done}/{unit.lessons.length}
        </p>
        <h3 className="text-xl font-extrabold">{unit.title}</h3>
      </div>
      <div className="flex flex-col items-center gap-5 pt-14 pb-8">
        {unit.lessons.map((l, i) => (
          <LessonNode key={l.id} lesson={l} offset={SNAKE[i % SNAKE.length]} isCurrent={l.id === current} color={colors.node} />
        ))}
      </div>
    </div>
  );
}

function LessonNode({ lesson, offset, isCurrent, color }: { lesson: CourseLesson; offset: number; isCurrent: boolean; color: string }) {
  const result = useProgress((s) => s.lessons[lesson.id]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const kind = lesson.icon === 'listen' ? { icon: '🎧', label: 'На слух' } : lesson.icon === 'trophy' ? { icon: '🏆', label: 'Закрепление' } : KIND[lesson.kind];
  const icon = lesson.icon ? ICON[lesson.icon] : result ? '★' : kind.icon;

  useEffect(() => {
    if (isCurrent) ref.current?.scrollIntoView({ block: 'center' });
  }, [isCurrent]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    addEventListener('click', close);
    return () => removeEventListener('click', close);
  }, [open]);

  const nodeCls = result
    ? 'bg-amber-400 border-amber-600'
    : isCurrent
      ? `${color} ring-8 ring-offset-0 ring-slate-100`
      : 'bg-slate-200 border-slate-300 grayscale';

  return (
    <div ref={ref} className={`relative flex flex-col items-center ${open ? 'z-30' : ''}`} style={{ transform: `translateX(${offset}px)` }}>
      {isCurrent && !open && (
        <span className="animate-bounce absolute -top-10 z-[1] whitespace-nowrap rounded-xl border-2 border-slate-200 bg-white px-3 py-1 text-sm font-extrabold uppercase text-brand">
          Начать
        </span>
      )}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`h-[72px] w-[72px] rounded-full border-b-[6px] text-3xl transition active:translate-y-1 active:border-b-2 ${nodeCls}`}
        aria-label={`${kind.label}: ${lesson.title}`}
      >
        <span className={lesson.icon === 'lesson' ? 'font-black text-white' : ''}>{icon}</span>
      </button>
      {open && (
        <div className="animate-pop absolute top-[84px] z-20 w-72 rounded-2xl bg-slate-800 p-4 text-white shadow-xl">
          <p className="text-xs font-bold uppercase text-slate-400">
            {kind.icon} {kind.label} · {lesson.exercises} заданий
          </p>
          <p className="mb-3 text-lg font-bold leading-snug">{lesson.title}</p>
          <button
            type="button"
            onClick={() => navigate(`lesson/${lesson.id}`)}
            className="btn w-full border-slate-300 bg-white text-slate-800"
          >
            {result ? `Повторить · ${Math.round(result.bestAccuracy * 100)}%` : `Начать +${lessonXp(lesson)} XP`}
          </button>
        </div>
      )}
    </div>
  );
}
