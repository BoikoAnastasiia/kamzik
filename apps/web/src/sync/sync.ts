// Keeps local progress and the server copy in step while signed in.
import { create } from 'zustand';
import { api, ApiError, type AuthConfig, type Me } from '../api';
import { dataOf, useProgress, type ProgressData } from '../store';
import { mergeProgress } from './merge';

type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface AuthState {
  /** offline = the API is not reachable; the app still works locally. */
  status: 'loading' | 'offline' | 'signedOut' | 'signedIn';
  me: Me | null;
  config: AuthConfig | null;
  sync: SyncStatus;
  lastSynced: number | null;
}

export const useAuth = create<AuthState>(() => ({
  status: 'loading',
  me: null,
  config: null,
  sync: 'idle',
  lastSynced: null,
}));

let running: Promise<void> | null = null;
let again = false;

/** Pull, merge, push. Retries when another device saved in between. */
export function syncNow(): Promise<void> {
  if (useAuth.getState().status !== 'signedIn') return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    useAuth.setState({ sync: 'syncing' });
    try {
      do {
        again = false;
        await syncOnce();
      } while (again);
      useAuth.setState({ sync: 'synced', lastSynced: Date.now() });
    } catch (e) {
      console.warn('Sync failed', e);
      if (e instanceof ApiError && e.status === 401) signedOut();
      else useAuth.setState({ sync: 'error' });
    } finally {
      running = null;
    }
  })();
  return running;
}

async function syncOnce() {
  let remote = await api.getProgress();
  for (let attempt = 0; attempt < 3; attempt++) {
    const local = dataOf(useProgress.getState());
    const merged: ProgressData = remote.progress ? mergeProgress(local, remote.progress) : local;
    useProgress.getState().replaceData(merged);
    try {
      await api.putProgress(remote.version, merged);
      return;
    } catch (e) {
      // Another device saved first: merge with what it saved and try again.
      if (e instanceof ApiError && e.status === 409) remote = e.body as typeof remote;
      else throw e;
    }
  }
  throw new Error('Too many sync conflicts');
}

function signedOut() {
  useAuth.setState({ status: 'signedOut', me: null, sync: 'idle', lastSynced: null });
}

export async function signedIn(me: Me) {
  useAuth.setState({ status: 'signedIn', me });
  await syncNow();
}

export async function logout() {
  await api.logout().catch(() => {});
  signedOut();
}

/** Called once at start-up. */
export async function initAuth() {
  try {
    const config = await api.config();
    useAuth.setState({ config });
  } catch {
    useAuth.setState({ status: 'offline' });
    return;
  }
  try {
    await signedIn(await api.me());
  } catch {
    signedOut();
  }
}

// Push local changes a moment after they happen (a lesson finished, a word practised…).
let timer: ReturnType<typeof setTimeout> | undefined;
useProgress.subscribe((s, prev) => {
  if (s.updatedAt === prev.updatedAt || useAuth.getState().status !== 'signedIn') return;
  clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), 1500);
});

// Catch up when the app comes back to the screen (e.g. after using it on another device).
addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void syncNow();
});
