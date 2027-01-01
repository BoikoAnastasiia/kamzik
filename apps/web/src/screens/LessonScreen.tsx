import { Mascot } from '../components/Mascot';
import { useEffect, useState } from 'react';
import type { Exercise } from '@sk/shared';
import { navigate } from '../App';
import { allLessons, lessonXp, loadCourse, loadLesson, PERFECT_BONUS, PRACTICE_XP } from '../content';
import { LessonPlayer, type SessionStats } from '../lesson/LessonPlayer';
import { buildMistakes, buildPractice } from '../lesson/practice';
import { loadSession } from '../lesson/session';
import { playSound } from '../sounds';
import { stopAudio } from '../speech';
import { useProgress, useStreak } from '../store';
import { Icon } from '../components/Icon';

type Mode = { kind: 'lesson'; lessonId: string } | { kind: 'practice' } | { kind: 'mistakes' };

/** What a reload resumes: the lesson's id, "practice" or "mistakes". */
const sessionIdOf = (mode: Mode) => (mode.kind === 'lesson' ? mode.lessonId : mode.kind);

async function exercisesOf(mode: Mode): Promise<Exercise[]> {
  const { words, lessons, mistakes, closeMistakes } = useProgress.getState();
  if (mode.kind === 'lesson') return (await loadLesson(mode.lessonId)).exercises;
  if (mode.kind === 'practice') return buildPractice(words, lessons);
  // After a reload the last mistake may be fixed already: the saved session still has its steps.
  const saved = loadSession('mistakes');
  if (saved) return saved.queue;
  const { exercises, closed } = await buildMistakes(mistakes);
  closeMistakes(closed);
  return exercises;
}

export function LessonScreen({ mode }: { mode: Mode }) {
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(SessionStats & { xp: number }) | null>(null);
  const finishSession = useProgress((s) => s.finishSession);

  useEffect(() => {
    exercisesOf(mode)
      .then((ex) => {
        if (ex.length) setExercises(ex);
        else setError(mode.kind === 'mistakes' ? 'Ошибок нет, всё исправлено!' : 'Пока нечего повторять: сначала пройдите урок.');
      })
      .catch((e: Error) => setError(e.message));
  }, [mode]);

  const finish = async (s: SessionStats) => {
    stopAudio();
    playSound(s.mistakes === 0 ? 'perfect' : 'finish');
    let base = PRACTICE_XP;
    if (mode.kind === 'lesson') {
      const lesson = allLessons(await loadCourse()).find((l) => l.id === mode.lessonId);
      base = lesson ? lessonXp(lesson) : 20;
    }
    const xp = base + (s.mistakes === 0 ? PERFECT_BONUS : 0);
    finishSession({
      lessonId: mode.kind === 'lesson' ? mode.lessonId : undefined,
      xp,
      accuracy: (s.total - s.mistakes) / s.total,
    });
    setResult({ ...s, xp });
  };

  if (error)
    return (
      <Centered>
        <p className="text-lg">{error}</p>
        <button type="button" onClick={() => navigate('')} className="btn border-brand-dark bg-brand text-white">
          На главную
        </button>
      </Centered>
    );
  if (result) return <Result {...result} />;
  if (!exercises)
    return (
      <Centered>
        <p className="animate-pulse text-slate-400">Загрузка…</p>
      </Centered>
    );
  return <LessonPlayer sessionId={sessionIdOf(mode)} exercises={exercises} onFinish={finish} onExit={() => navigate('')} />;
}

function Result({ total, mistakes, xp }: SessionStats & { xp: number }) {
  const streak = useStreak();
  const accuracy = Math.round(((total - mistakes) / total) * 100);
  return (
    <Centered>
      <Mascot size={140} mood="happy" />
      <h1 className="text-3xl font-extrabold text-amber-500">{mistakes === 0 ? 'Без ошибок!' : 'Урок пройден!'}</h1>
      <div className="grid w-full max-w-sm grid-cols-3 gap-3">
        <Stat label="Опыт" value={`+${xp}`} color="border-amber-400 text-amber-500" />
        <Stat label="Точность" value={`${accuracy}%`} color="border-green-500 text-green-600" />
        <Stat label="Серия" value={<>{streak.count} <Icon name="flame" size={26} /></>} color="border-orange-400 text-orange-500" />
      </div>
      <button type="button" autoFocus onClick={() => navigate('')} className="btn w-full max-w-sm border-brand-dark bg-brand text-white">
        Продолжить
      </button>
    </Centered>
  );
}

function Stat({ label, value, color }: { label: string; value: React.ReactNode; color: string }) {
  return (
    <div className={`rounded-2xl border-2 ${color} p-3 text-center`}>
      <div className="text-xs font-bold uppercase">{label}</div>
      <div className="flex items-center justify-center gap-1 text-2xl font-extrabold">{value}</div>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex h-full flex-col items-center justify-center gap-6 p-6 text-center">{children}</div>;
}
