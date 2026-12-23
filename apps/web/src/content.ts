import { LessonExercises, type LessonKind } from '@sk/shared';

export interface CourseLesson {
  id: string;
  order: number;
  title: string;
  kind: LessonKind;
  /** Node icon on the new path: regular lesson, dialog, scene (story), unit review. */
  icon?: 'lesson' | 'dialog' | 'scene' | 'trophy';
  exercises: number;
}
export interface CourseUnit {
  id: string;
  order: number;
  title: string;
  lessons: CourseLesson[];
  /** Not built yet: shown in grey on the path (content/path-plan.json). */
  planned?: boolean;
}
export interface CourseLevel {
  id: string;
  title: string;
  units: CourseUnit[];
}
/** A section of the new path: units made by hand (content/units). */
export interface CourseSection {
  id: string;
  order: number;
  title: string;
  units: CourseUnit[];
}
export interface Course {
  sections: CourseSection[];
  /** Lessons not yet moved into a section, as on slovake.eu. */
  levels: CourseLevel[];
}

const base = `${import.meta.env.BASE_URL}content`;
let coursePromise: Promise<Course> | undefined;

export function loadCourse(): Promise<Course> {
  coursePromise ??= fetch(`${base}/course.json`).then((r) => {
    if (!r.ok) throw new Error('Не удалось загрузить курс');
    return r.json() as Promise<Course>;
  });
  return coursePromise;
}

const lessonCache = new Map<string, Promise<LessonExercises>>();
export function loadLesson(id: string): Promise<LessonExercises> {
  let p = lessonCache.get(id);
  if (!p) {
    p = fetch(`${base}/lessons/${id}.json`).then(async (r) => {
      if (!r.ok) throw new Error(`Урок ${id} не найден`);
      return LessonExercises.parse(await r.json());
    });
    lessonCache.set(id, p);
  }
  return p;
}

/** Every lesson in path order: sections first, then the old levels. */
export function allLessons(course: Course): (CourseLesson & { unit: CourseUnit })[] {
  return [...(course.sections ?? []), ...course.levels].flatMap((group) =>
    group.units.flatMap((unit) => unit.lessons.map((l) => ({ ...l, unit }))),
  );
}

/** XP for finishing a lesson: listening lessons are easy, unit reviews and tests are big. */
export function lessonXp(lesson: Pick<CourseLesson, 'kind' | 'icon'>): number {
  if (lesson.icon === 'dialog' || lesson.icon === 'scene') return 10;
  if (lesson.icon === 'trophy' || lesson.kind === 'review' || lesson.kind === 'test') return 50;
  return 20;
}
/** Bonus XP for a lesson with no mistakes. */
export const PERFECT_BONUS = 5;
/** XP for a practice session (тренировка). */
export const PRACTICE_XP = 10;

/** "Слова раздела": the words of a unit's lessons with translations, by group. */
export interface UnitWords {
  unit: string;
  title: string;
  lessons: { id: string; title: string; groups: { name: string; words: { sk: string; ru: string }[] }[] }[];
}

const wordsCache = new Map<string, Promise<UnitWords | null>>();
/** null when the unit has no word list (dialog-only or planned units). */
export function loadWords(unitId: string): Promise<UnitWords | null> {
  let p = wordsCache.get(unitId);
  if (!p) {
    p = fetch(`${base}/words/${unitId}.json`).then((r) => (r.ok ? (r.json() as Promise<UnitWords>) : null));
    wordsCache.set(unitId, p);
  }
  return p;
}
