// Phones show whatever sounds on a page as a music player on the lock screen. Here it gets
// our own picture and name, and goes away once the phrase is over.

/** Call when a recording starts. */
export function showCover() {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata ??= new MediaMetadata({
    title: 'Kamzík',
    artist: 'Учим словацкий на слух',
    artwork: [{ src: `${import.meta.env.BASE_URL}cover.png`, sizes: '512x512', type: 'image/png' }],
  });
}

/** Lets go of a finished or stopped recording: while an element holds one, the phone keeps the player. */
export function letGo(a: HTMLAudioElement) {
  // A moment later: letting go at once would drop its own "pause" event, and the mascots would go on talking.
  setTimeout(() => {
    a.removeAttribute('src');
    a.load();
  }, 100);
}
