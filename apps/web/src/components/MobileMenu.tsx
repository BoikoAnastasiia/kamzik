// Phones only: the profile button in the top bar opens a panel with what the desktop sidebar
// shows (account, achievements, facts, theme, about, sign out).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { navigate } from '../App';
import { useAuth } from '../sync/sync';
import { AccountButton } from './Account';
import { Achievements, Facts, LogoutButton } from './Sidebar';
import { ThemeSwitch } from './ThemeSwitch';

/** Top-bar button on phones: the user's Google photo when signed in, a faceless figure for a guest. */
export function MenuButton() {
  const [open, setOpen] = useState(false);
  const { me, sync } = useAuth();
  return (
    <span className="relative">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 text-slate-400"
        aria-label={me ? `Профиль: ${me.email}` : 'Профиль: гость'}
        aria-expanded={open}
      >
        {me?.picture ? (
          <img src={me.picture} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
        ) : me ? (
          <span className="grid h-full w-full place-items-center bg-brand text-sm font-bold text-white">
            {(me.name ?? me.email)[0].toUpperCase()}
          </span>
        ) : (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden className="mt-1.5">
            <circle cx="12" cy="8" r="4.2" />
            <path d="M3.5 22c.6-4.9 4.1-8 8.5-8s7.9 3.1 8.5 8z" />
          </svg>
        )}
      </button>
      {me && sync === 'error' && (
        <span className="pointer-events-none absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface bg-red-500" />
      )}
      {open && createPortal(<Panel onClose={() => setOpen(false)} />, document.body)}
    </span>
  );
}

function Panel({ onClose }: { onClose: () => void }) {
  const me = useAuth((s) => s.me);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    // Any link inside (e.g. "Все ачивки") changes the route: close the menu then.
    addEventListener('hashchange', onClose);
    document.body.style.overflow = 'hidden';
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('hashchange', onClose);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose}>
      <nav
        className="animate-slide-in absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col gap-4 overflow-y-auto bg-surface px-5 py-5"
        onClick={(e) => e.stopPropagation()}
        aria-label="Меню"
      >
        <div className="flex items-center justify-between">
          <span className="text-xl font-extrabold">Меню</span>
          <button type="button" onClick={onClose} className="text-3xl leading-none text-slate-400" aria-label="Закрыть">
            ×
          </button>
        </div>

        <section className="flex items-center gap-3 rounded-2xl border-2 border-slate-200 p-4">
          <AccountButton />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{me?.name ?? 'Гость'}</p>
            <p className="truncate text-xs text-slate-400">{me?.email ?? 'Войдите, чтобы сохранять прогресс'}</p>
          </div>
        </section>

        <Achievements />
        <Facts />

        <section className="rounded-2xl border-2 border-slate-200 p-4">
          <ThemeSwitch />
        </section>

        <button type="button" onClick={() => navigate('about')} className="px-1 text-left font-bold text-slate-600">
          О проекте
        </button>
        {me && <LogoutButton className="px-1 text-left" />}
      </nav>
    </div>
  );
}
