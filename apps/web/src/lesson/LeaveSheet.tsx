import { useEffect, useRef } from 'react';
import { Mascot } from '../components/Mascot';

/** Asks before a started lesson is closed. A native modal dialog: it keeps the focus inside,
 * and Esc or the Android back gesture closes it, which means "stay". */
export function LeaveSheet({ done, total, onStay, onLeave }: { done: number; total: number; onStay: () => void; onLeave: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onStay}
      onClick={(e) => e.target === e.currentTarget && onStay()}
      aria-labelledby="leave-title"
      className="leave-sheet fixed inset-0 flex h-dvh max-h-none w-full max-w-none items-end justify-center bg-black/40 text-inherit sm:items-center"
    >
      <div className="w-full rounded-t-3xl bg-surface px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6 text-center sm:max-w-sm sm:rounded-3xl sm:pb-5">
        <div className="mb-3 flex justify-center">
          <Mascot mood="sad" size={104} />
        </div>
        <h2 id="leave-title" className="mb-2 text-xl font-extrabold">Выйти из урока?</h2>
        <p className="mb-6 text-slate-500">
          Вы прошли {done} из {total}. Если выйти сейчас, урок придётся начать сначала.
        </p>
        {/* First in the dialog, so it gets the focus and Enter means "stay". */}
        <button type="button" onClick={onStay} className="btn w-full border-brand-dark bg-brand text-white">
          Продолжить урок
        </button>
        <button type="button" onClick={onLeave} className="mt-2 w-full py-3 font-bold uppercase tracking-wide text-red-600">
          Выйти
        </button>
      </div>
    </dialog>
  );
}
