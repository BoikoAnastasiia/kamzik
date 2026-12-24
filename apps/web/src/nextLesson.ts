interface UnitLessons {
  lessons: { id: string; icon?: string }[];
}

/**
 * Lessons that count as done: the finished ones, and every lesson of a unit whose final
 * lesson (cup) is finished, because the final goes over the whole unit. Worked out from
 * the saved results each time, so it also holds for progress saved earlier.
 */
export function doneLessons(units: UnitLessons[], results: Record<string, unknown>): Set<string> {
  const done = new Set<string>();
  for (const { lessons } of units) {
    const passed = lessons.some((l) => l.icon === 'trophy' && results[l.id]);
    for (const l of lessons) if (passed || results[l.id]) done.add(l.id);
  }
  return done;
}

/**
 * The lesson to highlight on the path: the first one not done after the furthest finished
 * lesson, so a lesson skipped earlier does not pull the learner back to the start.
 * When everything after it is done, the first skipped one.
 */
export function nextLesson(ids: string[], isDone: (id: string) => boolean): string | undefined {
  const furthest = ids.map(isDone).lastIndexOf(true);
  return ids[furthest + 1] ?? ids.find((id) => !isDone(id));
}
