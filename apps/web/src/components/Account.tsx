import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../api';
import { logout, signedIn, syncNow, useAuth } from '../sync/sync';

/** Top-bar button: avatar when signed in, "Войти" otherwise. Opens the account sheet. */
export function AccountButton() {
  const { status, me, sync } = useAuth();
  const [open, setOpen] = useState(false);
  if (status === 'loading' || status === 'offline') return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative flex h-9 items-center rounded-full border-2 border-slate-200 px-2 text-sm text-slate-500"
        title={me ? me.email : 'Войти, чтобы сохранять прогресс'}
      >
        {me ? (
          me.picture ? (
            <img src={me.picture} alt="" referrerPolicy="no-referrer" className="h-6 w-6 rounded-full" />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-xs text-white">
              {me.email[0].toUpperCase()}
            </span>
          )
        ) : (
          'Войти'
        )}
        {me && sync === 'error' && <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500" />}
      </button>
      {/* Portal: the top bar's backdrop blur would otherwise trap a fixed overlay inside it. */}
      {open && createPortal(<AccountSheet onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function AccountSheet({ onClose }: { onClose: () => void }) {
  const { status, me, config, sync, lastSynced } = useAuth();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-t-3xl bg-surface p-6 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Аккаунт"
      >
        {status === 'signedIn' && me ? (
          <>
            <p className="text-sm text-slate-500">Вы вошли как</p>
            <p className="mb-4 font-bold">{me.email}</p>
            <p className="mb-6 text-sm text-slate-500">
              {sync === 'syncing' && 'Синхронизация…'}
              {sync === 'synced' && lastSynced && `Прогресс сохранён ${new Date(lastSynced).toLocaleTimeString('ru')}`}
              {sync === 'error' && <span className="text-red-600">Не удалось сохранить. Попробуйте ещё раз.</span>}
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => void syncNow()} className="btn flex-1 border-slate-200 bg-surface py-2 text-slate-600">
                Синхронизировать
              </button>
              <button
                type="button"
                onClick={() => void logout().then(onClose)}
                className="btn flex-1 border-slate-200 bg-surface py-2 text-red-600"
              >
                Выйти
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="mb-1 text-xl font-extrabold">Вход</h2>
            <p className="mb-5 text-sm text-slate-500">
              Прогресс будет сохраняться в облаке и будет доступен на всех ваших устройствах.
            </p>
            {config?.googleClientId ? (
              <GoogleButton
                clientId={config.googleClientId}
                onCredential={(c) =>
                  api.googleLogin(c).then(
                    (me) => void signedIn(me).then(onClose),
                    (e) => setError(e.status === 403 ? 'Этот аккаунт не в списке разрешённых.' : 'Не удалось войти.'),
                  )
                }
              />
            ) : (
              <p className="text-sm text-amber-600">Вход через Google ещё не настроен на сервере.</p>
            )}
            {config?.devLogin && <DevLogin onDone={onClose} onError={setError} />}
            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
          </>
        )}
      </div>
    </div>
  );
}

// Google Identity Services: Google's own button. It gives us an ID token,
// which the C# API checks before it sets the session cookie.
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(o: { client_id: string; callback: (r: { credential: string }) => void }): void;
          renderButton(el: HTMLElement, o: Record<string, unknown>): void;
        };
      };
    };
  }
}

let gisScript: Promise<void> | null = null;
function loadGis(): Promise<void> {
  gisScript ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Google script failed to load'));
    document.head.append(s);
  });
  return gisScript;
}

function GoogleButton({ clientId, onCredential }: { clientId: string; onCredential: (c: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;

  useEffect(() => {
    let cancelled = false;
    loadGis().then(() => {
      if (cancelled || !ref.current || !window.google) return;
      window.google.accounts.id.initialize({ client_id: clientId, callback: (r) => cb.current(r.credential) });
      window.google.accounts.id.renderButton(ref.current, { theme: 'outline', size: 'large', locale: 'ru', width: 300 });
    });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  return <div ref={ref} className="flex min-h-11 justify-center" />;
}

/** Development only (the API offers it only when running locally). Signs in as a test account. */
function DevLogin({ onDone, onError }: { onDone: () => void; onError: (e: string) => void }) {
  return (
    <div className="mt-5 border-t border-dashed border-slate-200 pt-4">
      <p className="mb-2 text-xs font-bold uppercase text-slate-400">Для разработки</p>
      <button
        type="button"
        onClick={() => api.devLogin().then((me) => void signedIn(me).then(onDone), () => onError('Не удалось войти.'))}
        className="btn w-full border-slate-300 bg-slate-100 py-2 text-slate-600"
      >
        Войти как тестовый пользователь
      </button>
    </div>
  );
}
