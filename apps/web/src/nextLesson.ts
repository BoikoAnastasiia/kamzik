/**
 * The lesson to highlight on the path: the first one not done after the furthest finished
 * lesson, so a lesson skipped earlier does not pull the learner back to the start.
 * When everything after it is done, the first skipped one.
 */
export function nextLesson(ids: string[], isDone: (id: string) => boolean): string | undefined {
  const furthest = ids.map(isDone).lastIndexOf(true);
  return ids[furthest + 1] ?? ids.find((id) => !isDone(id));
}
