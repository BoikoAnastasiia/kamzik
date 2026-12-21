// Copies the course into the web app as static files:
//   apps/web/public/content/course.json        levels, units, lessons (A2–B2)
//   apps/web/public/content/lessons/<id>.json  built exercises
// Until the backend exists, the app reads these. Run after build-exercises.
//   npm run export-content
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { LessonExercises } from '@sk/shared';
import { loadCurriculum } from './lib/lessons';

const OUT = 'apps/web/public/content';
const LEVELS = ['a2', 'b1', 'b2'];
mkdirSync(`${OUT}/lessons`, { recursive: true });

const c = loadCurriculum();
let lessons = 0;
const course = {
  levels: c.levels
    .filter((l) => LEVELS.includes(l.id))
    .map((level) => ({
      id: level.id,
      title: level.title,
      units: level.units.map((u) => ({
        id: u.id,
        order: u.order,
        title: u.title,
        lessons: u.lessons.map((l) => {
          const file = `data/exercises/${l.id}.json`;
          if (!existsSync(file)) throw new Error(`${file} missing: run build-exercises`);
          const ex = LessonExercises.parse(JSON.parse(readFileSync(file, 'utf8')));
          writeFileSync(`${OUT}/lessons/${l.id}.json`, JSON.stringify(ex));
          lessons++;
          return { id: l.id, order: l.order, title: l.title, kind: l.kind, exercises: ex.exercises.length };
        }),
      })),
    })),
};
writeFileSync(`${OUT}/course.json`, JSON.stringify(course));
console.log(`${lessons} lessons exported to ${OUT}`);
