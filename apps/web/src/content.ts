import { LessonExercises, type LessonKind } from '@sk/shared';

export interface CourseLesson {
  id: string;
  order: number;
  title: string;
  kind: LessonKind;
  exercises: number;
}
export interface CourseUnit {
  id: string;
  order: number;
  title: string;
  lessons: CourseLesson[];
}
export interface CourseLevel {
  id: string;
  title: string;
  units: CourseUnit[];
}
export interface Course {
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

export function allLessons(course: Course): (CourseLesson & { unit: CourseUnit; level: CourseLevel })[] {
  return course.levels.flatMap((level) =>
    level.units.flatMap((unit) => unit.lessons.map((l) => ({ ...l, unit, level }))),
  );
}
