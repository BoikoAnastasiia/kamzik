import { useEffect, useState, type RefObject } from 'react';

/** Is a part hidden below? The last 16 px are only padding; less than half a tile below them does not count. */
const hiddenBelow = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight > 40;

/** Goes down to the words hidden below (where the arrow points), as far as `answer` stays in view. */
export function showWordsBelow(answer: HTMLElement | null) {
  const el = answer?.closest('main');
  if (!answer || !el || !hiddenBelow(el)) return;
  const keep = el.scrollTop + answer.getBoundingClientRect().top - el.getBoundingClientRect().top - 8;
  const top = Math.min(el.scrollHeight - el.clientHeight, keep);
  if (top > el.scrollTop) el.scrollTo({ top, behavior: 'smooth' });
}

/** A bouncing arrow while a part of the exercise is hidden below the button bar; tap to go there. */
export function ScrollHint({ target }: { target: RefObject<HTMLElement | null> }) {
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const update = () => setMore(hiddenBelow(el));
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, [target]);

  if (!more) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
      <button
        type="button"
        onClick={() => target.current?.scrollTo({ top: target.current.scrollHeight, behavior: 'smooth' })}
        className="pointer-events-auto grid h-11 w-11 animate-bounce place-items-center rounded-full bg-sky-500 text-white shadow-lg"
        aria-label="Ниже есть ещё"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 5v14M6 13l6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}
