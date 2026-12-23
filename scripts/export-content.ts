// Copies the course into the web app as static files:
//   apps/web/public/content/course.json        levels, units, lessons (A2–B2)
//   apps/web/public/content/lessons/<id>.json  built exercises
// Until the backend exists, the app reads these. Run after build-exercises.
//   npm run export-content
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { LessonExercises } from '@sk/shared';
import { allLessons, loadCurriculum } from './lib/lessons';
import { VIKTORIA, exportAudio, findAudio } from './lib/audio';
import { lessonPhrases, wordListPhrases } from './lib/lesson-speech';
import type { UnitFile } from './build-units';

const OUT = 'apps/web/public/content';
const LEVELS = ['a2', 'b1', 'b2'];
mkdirSync(`${OUT}/lessons`, { recursive: true });
mkdirSync(`${OUT}/words`, { recursive: true });

const c = loadCurriculum();
let lessons = 0;
/** Copies a lesson's exercises; returns how many it has. */
function exportLesson(id: string): number {
  const file = `data/exercises/${id}.json`;
  if (!existsSync(file)) throw new Error(`${file} missing: run build-exercises / build-units`);
  const ex = LessonExercises.parse(JSON.parse(readFileSync(file, 'utf8')));
  writeFileSync(`${OUT}/lessons/${id}.json`, JSON.stringify(ex));
  lessons++;
  return ex.exercises.length;
}

// New path: sections of hand-made units (content/units). Their lessons leave the old path.
const byId = new Map(allLessons(c).map((l) => [l.id, l]));
const units = readdirSync('content/units')
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(`content/units/${f}`, 'utf8')) as UnitFile)
  .sort((a, b) => a.section.order - b.section.order || a.unit.order - b.unit.order);
const placed = new Set(units.flatMap((u) => u.lessons.map((l) => l.id)));
const sections: { id: string; order: number; title: string; units: unknown[] }[] = [];
for (const u of units) {
  // Word list of the unit ("Слова раздела"): the hand-made vocabulary of its regular lessons, by group.
  const wordLessons = u.lessons
    .map((l) => byId.get(l.id))
    .filter((l) => l !== undefined && l.vocabulary.length > 0)
    .map((l) => {
      const groups = new Map<string, { sk: string; ru: string }[]>();
      for (const w of l!.vocabulary) {
        const g = w.group ?? '';
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g)!.push({ sk: w.sk, ru: w.ru });
      }
      return { id: l!.id, title: l!.title, groups: [...groups].map(([name, words]) => ({ name, words })) };
    });
  if (wordLessons.length)
    writeFileSync(`${OUT}/words/${u.unit.id}.json`, JSON.stringify({ unit: u.unit.id, title: u.unit.title, lessons: wordLessons }));
  let s = sections.find((x) => x.id === u.section.id);
  if (!s) sections.push((s = { ...u.section, units: [] }));
  s.units.push({
    ...u.unit,
    lessons: u.lessons.map((l, i) => {
      const old = byId.get(l.id);
      return {
        id: l.id,
        order: i + 1,
        title: l.title ?? old?.title ?? l.id,
        kind: old?.kind ?? (l.icon === 'trophy' ? 'review' : 'communication'),
        icon: l.icon,
        exercises: exportLesson(l.id),
      };
    }),
  });
}

// Units of the plan that are not built yet: shown in grey with their title.
const plan = JSON.parse(readFileSync('content/path-plan.json', 'utf8')) as {
  sections: { id: string; order: number; title: string; units: { order: number; title: string }[] }[];
};
for (const ps of plan.sections) {
  let s = sections.find((x) => x.id === ps.id);
  if (!s) sections.push((s = { id: ps.id, order: ps.order, title: ps.title, units: [] }));
  const built = new Set((s.units as { order: number }[]).map((u) => u.order));
  for (const pu of ps.units)
    if (!built.has(pu.order)) s.units.push({ id: `${ps.id}-${pu.order}`, order: pu.order, title: pu.title, lessons: [], planned: true });
  (s.units as { order: number }[]).sort((a, b) => a.order - b.order);
}
sections.sort((a, b) => a.order - b.order);

const course = {
  sections,
  levels: c.levels
    .filter((l) => LEVELS.includes(l.id))
    .map((level) => ({
      id: level.id,
      title: level.title,
      units: level.units
        .map((u) => ({
          id: u.id,
          order: u.order,
          title: u.title,
          lessons: u.lessons
            .filter((l) => !placed.has(l.id))
            .map((l) => ({ id: l.id, order: l.order, title: l.title, kind: l.kind, exercises: exportLesson(l.id) })),
        }))
        .filter((u) => u.lessons.length > 0),
    })),
};
writeFileSync(`${OUT}/course.json`, JSON.stringify(course));
console.log(`${lessons} lessons exported to ${OUT}`);

// Recorded voice for the phrases lessons say aloud: rate -> text -> mp3 file.
// The web app plays these instead of the browser voice (apps/web/src/speech.ts).
const voice: Record<string, Record<string, string>> = {};
let voiced = 0;
const phraseLists = [
  ...readdirSync(`${OUT}/lessons`).map((f) => lessonPhrases(`${OUT}/lessons/${f}`)),
  ...readdirSync(`${OUT}/words`).map((f) => wordListPhrases(`${OUT}/words/${f}`)),
];
for (const list of phraseLists) {
  for (const p of list) {
    const key = findAudio(p.text, VIKTORIA, p.rate);
    if (!key || voice[p.rate]?.[p.text]) continue;
    (voice[p.rate] ??= {})[p.text] = exportAudio(key);
    voiced++;
  }
}
writeFileSync(`${OUT}/voice.json`, JSON.stringify(voice));
console.log(`${voiced} lesson phrases have a recorded voice (${OUT}/voice.json)`);
