import { useEffect, useRef, useState } from 'react';
import type { LessonKind } from '@sk/shared';
import { navigate } from '../App';
import { allLessons, lessonXp, loadCourse, type Course, type CourseLesson, type CourseUnit } from '../content';
import { doneLessons, nextLesson } from '../nextLesson';
import { useProgress, useStreak, useTodayXp } from '../store';
import { MenuButton } from '../components/MobileMenu';
import { DecorStrip, Sidebar } from '../components/Sidebar';
import { Icon } from '../components/Icon';

const KIND: Record<LessonKind, { label: string }> = {
  vocabulary: { label: 'Новые слова' },
  grammar: { label: 'Грамматика' },
  communication: { label: 'Общение' },
  pronunciation: { label: 'Произношение' },
  review: { label: 'Повторение' },
  test: { label: 'Тест' },
};

// Simple flat white icons for the path nodes.
const NODE_ICON: Record<NonNullable<CourseLesson['icon']>, React.ReactNode> = {
  lesson: (
    <path d="M5 12.5 L10 17.5 L19 7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  ),
  // Dialog: two speech bubbles — you answer for one of the speakers.
  dialog: (
    <>
      <path d="M2.5 4.5 h11 a2 2 0 0 1 2 2 v5 a2 2 0 0 1 -2 2 h-6 l-3.5 3 v-3 h-1.5 a2 2 0 0 1 -2 -2 v-5 a2 2 0 0 1 2 -2 Z" fill="currentColor" opacity="0.6" />
      <path d="M10.5 9.5 h10 a2 2 0 0 1 2 2 v5 a2 2 0 0 1 -2 2 h-1 v3 l-3.5 -3 h-5.5 a2 2 0 0 1 -2 -2 v-5 a2 2 0 0 1 2 -2 Z" fill="currentColor" />
      <circle cx="12.8" cy="14" r="1.1" fill="#000" opacity="0.3" />
      <circle cx="15.5" cy="14" r="1.1" fill="#000" opacity="0.3" />
      <circle cx="18.2" cy="14" r="1.1" fill="#000" opacity="0.3" />
    </>
  ),
  // Scene: a scroll — a short story told in parts.
  scene: (
    <>
      <path d="M6 4 h12 v15 a2 2 0 0 1 -2 2 h-12 a2 2 0 0 0 2 -2 Z" fill="currentColor" />
      <rect x="4" y="3" width="16" height="3.4" rx="1.7" fill="currentColor" />
      <circle cx="5.7" cy="4.7" r="1" fill="#000" opacity="0.25" />
      <path d="M9 10 h6.5 M9 13 h6.5 M9 16 h4" stroke="#000" strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />
      <path d="M2 19 a2 2 0 0 0 4 0 v-1.5 h-4 Z" fill="currentColor" />
    </>
  ),
  // Unit review: a simple cup.
  trophy: (
    <>
      <path d="M7 3.5 h10 v6 a5 5 0 0 1 -10 0 Z" fill="currentColor" />
      <path d="M7 5.5 h-2.5 v1.5 a3 3 0 0 0 3 3 M17 5.5 h2.5 v1.5 a3 3 0 0 1 -3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="10.8" y="14" width="2.4" height="3.5" fill="currentColor" />
      <rect x="7.5" y="17.5" width="9" height="3" rx="1" fill="currentColor" />
    </>
  ),
};

// Old-path "Чему мы научились" (review before the final test): two circling arrows.
const REPEAT_ICON = (
  <>
    <path d="M19 12 a7 7 0 0 1 -12.2 4.7" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M5 12 a7 7 0 0 1 12.2 -4.7" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M18.6 3.5 v4.6 h-4.6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5.4 20.5 v-4.6 h4.6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

const NODE_LABEL: Partial<Record<NonNullable<CourseLesson['icon']>, string>> = {
  dialog: 'Диалог · ответьте за героя',
  scene: 'История по частям',
  trophy: 'Закрепление',
};

// Colours of the sections, in order; after the last one they start again. Kept away from yellow
// (gold means "passed without mistakes") and never red or pink (red means "wrong").
const SECTION_COLORS = [
  { banner: 'bg-green-500 border-green-600', node: 'bg-green-500 border-green-700', ring: 'ring-green-500' },
  { banner: 'bg-sky-500 border-sky-600', node: 'bg-sky-500 border-sky-700', ring: 'ring-sky-500' },
  { banner: 'bg-violet-500 border-violet-600', node: 'bg-violet-500 border-violet-700', ring: 'ring-violet-500' },
  { banner: 'bg-teal-500 border-teal-600', node: 'bg-teal-500 border-teal-700', ring: 'ring-teal-500' },
  { banner: 'bg-indigo-500 border-indigo-600', node: 'bg-indigo-500 border-indigo-700', ring: 'ring-indigo-500' },
];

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

  // Every lesson stays playable: skipping ahead is fine. The old path (levels) is
  // not shown any more; its lessons are reused in new units later.
  const done = doneLessons((course.sections ?? []).flatMap((s) => s.units), lessons);
  const current = nextLesson(allLessons({ ...course, levels: [] }).map((l) => l.id), (id) => done.has(id));

  return (
    <div className="min-h-full bg-surface lg:pl-80 lg:pr-20 xl:pr-80">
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
              unit.planned ? (
                <PlannedUnit key={unit.id} title={unit.title} label={`Секция ${section.order}, раздел ${unit.order}`} />
              ) : (
                <UnitBlock key={unit.id} unit={unit} color={SECTION_COLORS[(section.order - 1) % SECTION_COLORS.length]} label={`Секция ${section.order}, раздел ${unit.order}`} current={current} done={done} />
              )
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
    <header className="sticky top-0 z-10 border-b-2 border-slate-100 bg-surface/95 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-xl items-center gap-4 px-4 py-3 font-bold">
        <Icon name="flagSk" size={30} title="Словацкий" />
        <span className={`flex items-center gap-1 text-lg ${streak.activeToday ? 'text-orange-500' : 'text-slate-400'}`} title="Дней подряд">
          <Icon name="flame" size={26} className={streak.activeToday ? '' : 'grayscale'} /> {streak.count}
        </span>
        <span className="flex items-center gap-1 text-lg text-amber-500" title="Всего опыта">
          <Icon name="bolt" size={26} /> {xp}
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
        <MenuButton />
      </div>
      {hasDone && (
        <div className="mx-auto max-w-xl px-4 pb-3">
          <button type="button" onClick={() => navigate('practice')} className="btn w-full border-amber-500 bg-amber-400 py-2 text-white">
            <Icon name="dumbbell" size={22} className="mr-2" /> Тренировка
          </button>
        </div>
      )}
    </header>
  );
}

// Every unit has the same six steps.
const PLANNED_STEPS: NonNullable<CourseLesson['icon']>[] = ['lesson', 'dialog', 'lesson', 'scene', 'lesson', 'trophy'];

/** A unit not built yet: grey banner and grey nodes that cannot be opened. */
function PlannedUnit({ title, label }: { title: string; label: string }) {
  return (
    <div className="mb-6" aria-disabled>
      <div className="rounded-2xl border-b-4 border-slate-300 bg-slate-200 p-4 text-slate-500">
        <p className="text-xs font-bold uppercase opacity-80">
          {label} · скоро · {PLANNED_STEPS.length} уроков
        </p>
        <h3 className="text-xl font-extrabold">{title}</h3>
      </div>
      <div className="flex flex-col items-center gap-5 pt-10 pb-8">
        {PLANNED_STEPS.map((icon, i) => (
          <div
            key={i}
            className="grid h-[72px] w-[72px] place-items-center rounded-full border-b-[6px] border-slate-200 bg-slate-100"
            style={{ transform: `translateX(${SNAKE[i % SNAKE.length]}px)` }}
          >
            <svg viewBox="0 0 24 24" width="32" height="32" className="text-slate-300" aria-hidden>
              {NODE_ICON[icon]}
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}

function UnitBlock({ unit, color: colors, label, current, done }: { unit: CourseUnit; color: (typeof SECTION_COLORS)[number]; label: string; current?: string; done: Set<string> }) {
  return (
    <div className="mb-6">
      {/* Sticky only on wide screens: on a phone the top bar already takes the room the "Начать" hint needs. */}
      <div className={`z-[5] flex lg:sticky lg:top-[60px] items-center gap-3 rounded-2xl border-b-4 ${colors.banner} p-4 text-white`}>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase opacity-80">
            {label} · {unit.lessons.filter((l) => done.has(l.id)).length}/{unit.lessons.length}
          </p>
          <h3 className="text-xl font-extrabold">{unit.title}</h3>
        </div>
        {unit.id.startsWith('s') && (
          <button
            type="button"
            onClick={() => navigate(`words/${unit.id}`)}
            className="flex shrink-0 items-center gap-2 rounded-xl border-2 border-white/40 px-3 py-2 text-sm font-extrabold uppercase hover:bg-white/10"
            title="Слова раздела с переводом"
          >
            <Icon name="book" size={20} /> Слова
          </button>
        )}
      </div>
      <div className="flex flex-col items-center gap-5 pt-14 pb-8">
        {unit.lessons.map((l, i) => (
          <LessonNode key={l.id} lesson={l} offset={SNAKE[i % SNAKE.length]} isCurrent={l.id === current} isDone={done.has(l.id)} color={colors.node} ring={colors.ring} />
        ))}
      </div>
    </div>
  );
}

function LessonNode({ lesson, offset, isCurrent, isDone, color, ring }: { lesson: CourseLesson; offset: number; isCurrent: boolean; isDone: boolean; color: string; ring: string }) {
  const result = useProgress((s) => s.lessons[lesson.id]);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const label = (lesson.icon && NODE_LABEL[lesson.icon]) ?? KIND[lesson.kind].label;
  // Old-path lessons have no icon: a test is the unit's final (cup), its review before it gets arrows.
  const art = lesson.icon
    ? NODE_ICON[lesson.icon]
    : lesson.kind === 'test'
      ? NODE_ICON.trophy
      : lesson.kind === 'review'
        ? REPEAT_ICON
        : NODE_ICON.lesson;
  const icon = (
    <svg viewBox="0 0 24 24" width="36" height="36" className={`mx-auto ${isDone || isCurrent ? 'text-white' : 'text-slate-400'}`} aria-hidden>
      {art}
    </svg>
  );

  useEffect(() => {
    if (isCurrent) ref.current?.scrollIntoView({ block: 'center' });
  }, [isCurrent]);

  useEffect(() => {
    if (!open) return;
    // The card opens under the node: near the bottom of the screen, bring it into view.
    card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    addEventListener('click', close);
    return () => removeEventListener('click', close);
  }, [open]);

  // Gold only for a lesson once passed without mistakes; passed with mistakes keeps the unit colour.
  // Done without a result: counted by the unit's final lesson.
  const nodeCls = isDone
    ? result && result.bestAccuracy >= 1
      ? 'bg-amber-400 border-amber-600'
      : color
    : isCurrent
      ? `${color} ring-[5px] ring-offset-[5px] ring-offset-surface ${ring}`
      : 'bg-slate-200 border-slate-300 grayscale';

  return (
    <div ref={ref} className={`relative flex flex-col items-center ${isCurrent ? 'mt-8 mb-2 first:mt-2' : ''} ${open ? 'z-30' : ''}`} style={{ transform: `translateX(${offset}px)` }}>
      {isCurrent && !open && (
        <span className="animate-bounce absolute -top-12 z-[1] whitespace-nowrap rounded-xl border-2 border-slate-200 bg-surface px-3 py-1 text-sm font-extrabold uppercase text-brand">
          Начать
        </span>
      )}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`h-[72px] w-[72px] cursor-pointer rounded-full border-b-[6px] text-3xl transition active:translate-y-1 active:border-b-2 ${nodeCls}`}
        aria-label={`${label}: ${lesson.title}`}
      >
        {icon}
      </button>
      {open && (
        <div ref={card} className="animate-pop absolute top-[90px] z-20 w-72 scroll-mb-8 rounded-2xl bg-[#1e293b] p-4 text-white shadow-xl">
          <p className="text-xs font-bold uppercase text-slate-400">
            {label} · {lesson.exercises} заданий
          </p>
          <p className="mb-3 text-lg font-bold leading-snug">{lesson.title}</p>
          {isDone && !result && <p className="-mt-2 mb-3 text-sm text-slate-300">Засчитан: вы прошли закрепление раздела.</p>}
          <button
            type="button"
            onClick={() => navigate(`lesson/${lesson.id}`)}
            className="btn w-full border-slate-300 bg-surface text-slate-800"
          >
            {result ? `Повторить · ${Math.round(result.bestAccuracy * 100)}%` : `Начать +${lessonXp(lesson)} XP`}
          </button>
        </div>
      )}
    </div>
  );
}
