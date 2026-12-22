// #/achievements: all 20 badges by family, with progress to each.
import { useState } from 'react';
import { navigate } from '../App';
import { ACHIEVEMENTS, FAMILIES, goalText, useFamilyValues } from '../achievements';
import { Badge, MAKCEN_VARIANTS } from '../components/Badge';
import { DecorStrip, Sidebar } from '../components/Sidebar';

export function AchievementsScreen() {
  const values = useFamilyValues();
  const [showAll, setShowAll] = useState(false);
  const done = ACHIEVEMENTS.filter((a) => values[a.family] >= a.goal).length;

  return (
    <div className="min-h-full bg-white lg:pl-80 lg:pr-20">
      <Sidebar />
      <DecorStrip />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-6">
        <button type="button" onClick={() => navigate('')} className="mb-4 text-sm font-bold text-sky-500 hover:text-sky-600">
          ← К урокам
        </button>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold">Ачивки</h1>
            <p className="text-slate-500">
              Открыто {done} из {ACHIEVEMENTS.length}. Наведите на значок — он оживёт.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-500">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
            Показать все открытыми (предпросмотр)
          </label>
        </div>

        {FAMILIES.map((f) => {
          const list = ACHIEVEMENTS.filter((a) => a.family === f.id);
          return (
            <section key={f.id} className="mb-8">
              <h2 className="text-xl font-extrabold">{f.name}</h2>
              <p className="mb-3 max-w-2xl text-sm text-slate-500">{f.about}</p>
              {f.id === 'makcen' && (
                // Temporary: pick one of the three mäkčeň pictures.
                <div className="mb-3 rounded-2xl border-2 border-dashed border-pink-200 p-3">
                  <p className="mb-2 text-sm font-bold text-pink-700">Варианты рисунка — выберите один:</p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {MAKCEN_VARIANTS.map((v) => (
                      <div key={v.id} className="badge-card flex flex-col items-center rounded-2xl bg-pink-50/50 p-3 text-center">
                        <Badge family="makcen" goal={10} variant={v.id} />
                        <p className="mt-1 text-sm font-bold">{v.name}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {list.map((a) => {
                  const value = values[a.family];
                  const open = showAll || value >= a.goal;
                  return (
                    <div key={a.id} className="badge-card flex flex-col items-center rounded-2xl border-2 border-slate-100 p-3 text-center">
                      <Badge family={a.family} goal={a.goal} locked={!open} />
                      <p className="mt-1 text-sm font-bold leading-tight">
                        {goalText(a.family, a.goal)}
                      </p>
                      {open ? (
                        <p className="mt-1 text-xs font-bold text-green-600">Получено ✓</p>
                      ) : (
                        <div className="mt-2 w-full">
                          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                            <div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.min(100, (value / a.goal) * 100)}%` }} />
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {Math.min(value, a.goal)}/{a.goal}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
