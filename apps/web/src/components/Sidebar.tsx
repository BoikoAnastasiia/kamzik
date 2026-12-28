// Desktop only (lg and up): profile, practice, achievements, facts about Slovakia
// on the left; a decorative strip on the right. On phones the top bar does this job.
import { useState } from 'react';
import { navigate } from '../App';
import { FACTS, factOfDay } from '../facts';
import { useProgress, useStreak, useTodayXp } from '../store';
import { logout, useAuth } from '../sync/sync';
import { ThemeSwitch } from './ThemeSwitch';
import { AccountButton } from './Account';
import { Mascot } from './Mascot';
import { Badge } from './Badge';
import { ACHIEVEMENTS, FAMILIES, goalText, useFamilyValues, type Achievement } from '../achievements';
import { Icon } from './Icon';

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-80 flex-col gap-4 overflow-y-auto border-r-2 border-slate-100 bg-surface px-5 py-6 lg:flex">
      <div className="flex items-center gap-2 px-1">
        <Mascot size={44} />
        <span className="text-2xl font-extrabold tracking-tight text-brand">kamzík</span>
      </div>
      <Profile />
      <Achievements />
      <Facts />
      <button type="button" onClick={() => navigate('about')} className="px-1 text-left text-sm font-bold text-slate-400 hover:text-slate-600">
        О проекте
      </button>
    </aside>
  );
}

export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border-2 border-slate-200 p-4">
      {title && <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-slate-400">{title}</h3>}
      {children}
    </section>
  );
}

function Profile() {
  const me = useAuth((s) => s.me);
  const streak = useStreak();
  const xp = useProgress((s) => s.xp);
  const goal = useProgress((s) => s.dailyGoal);
  const setGoal = useProgress((s) => s.setDailyGoal);
  const todayXp = useTodayXp();
  const hasDone = useProgress((s) => Object.keys(s.lessons).length > 0);
  const nextGoal = { 10: 20, 20: 30, 30: 50, 50: 10 }[goal] ?? 30;

  return (
    <Card>
      <div className="mb-4 flex items-center gap-3">
        <AccountButton />
        <div className="min-w-0">
          <p className="truncate font-bold">{me?.name ?? 'Гость'}</p>
          <p className="truncate text-xs text-slate-400">{me?.email ?? 'Войдите, чтобы сохранять прогресс'}</p>
        </div>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl border-2 border-slate-100 px-3 py-2">
          <p className={`flex items-center gap-1.5 text-xl font-extrabold ${streak.activeToday ? 'text-orange-500' : 'text-slate-400'}`}>
            <Icon name="flame" size={28} className={streak.activeToday ? '' : 'grayscale'} /> {streak.count}
          </p>
          <p className="text-xs text-slate-400">дней подряд</p>
        </div>
        <div className="rounded-xl border-2 border-slate-100 px-3 py-2">
          <p className="flex items-center gap-1.5 text-xl font-extrabold text-amber-500">
            <Icon name="bolt" size={28} /> {xp}
          </p>
          <p className="text-xs text-slate-400">всего опыта</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setGoal(nextGoal)}
        className="mb-4 w-full text-left"
        title="Дневная цель (нажмите, чтобы изменить)"
      >
        <span className="mb-1 flex justify-between text-xs font-bold text-slate-500">
          <span>Цель на сегодня</span>
          <span>
            {todayXp}/{goal} XP
          </span>
        </span>
        <span className="block h-3 overflow-hidden rounded-full bg-slate-200">
          <span className="block h-full rounded-full bg-amber-400" style={{ width: `${Math.min(100, (todayXp / goal) * 100)}%` }} />
        </span>
      </button>
      {hasDone && (
        <button type="button" onClick={() => navigate('practice')} className="btn w-full border-amber-500 bg-amber-400 py-2 text-white">
          <Icon name="dumbbell" size={22} className="mr-2" /> Тренировка
        </button>
      )}
      <div className="mt-4">
        <ThemeSwitch />
      </div>
      {me && <LogoutButton className="mt-3" />}
    </Card>
  );
}

/** Earned badges in colour, the hardest first; the next ones to get (grey) only while there are none. */
export function Achievements() {
  const values = useFamilyValues();
  const earned = ACHIEVEMENTS.filter((a) => values[a.family] >= a.goal);
  const step = (a: Achievement) => ACHIEVEMENTS.filter((b) => b.family === a.family && b.goal < a.goal).length;
  const shown = (
    earned.length > 0
      ? [...earned].sort((a, b) => step(b) - step(a))
      : FAMILIES.flatMap((f) => ACHIEVEMENTS.find((a) => a.family === f.id) ?? [])
  ).slice(0, 4);
  return (
    <Card title="Ачивки">
      <div className={`flex ${shown.length === 4 ? 'justify-between' : 'gap-4'}`}>
        {shown.map((a) => (
          <span key={a.id} className="badge-card" title={goalText(a.family, a.goal)}>
            <Badge family={a.family} goal={a.goal} locked={earned.length === 0} size={56} />
          </span>
        ))}
      </div>
      <button type="button" onClick={() => navigate('achievements')} className="mt-3 text-sm font-bold text-sky-500 hover:text-sky-600">
        Все ачивки ({earned.length}/{ACHIEVEMENTS.length}) →
      </button>
    </Card>
  );
}

export function Facts() {
  const [i, setI] = useState(factOfDay);
  return (
    <Card title="Факты о Словакии">
      <p className="mb-3 min-h-24 text-[15px] leading-relaxed text-slate-700">{FACTS[i]}</p>
      <button type="button" onClick={() => setI((i + 1) % FACTS.length)} className="text-sm font-bold text-sky-500 hover:text-sky-600">
        Ещё факт →
      </button>
    </Card>
  );
}

export function LogoutButton({ className = '' }: { className?: string }) {
  return (
    <button type="button" onClick={() => void logout()} className={`text-sm font-bold text-red-600 hover:text-red-700 ${className}`}>
      Выйти
    </button>
  );
}

/** Right edge: a strip of little Tatra peaks in the flag's colours. */
export function DecorStrip() {
  return <div aria-hidden className="decor-strip fixed inset-y-0 right-0 hidden w-20 border-l-2 xl:w-80 lg:block" />;
}
