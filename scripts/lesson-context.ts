// Prints what a sentence writer needs for one unit: each lesson's kind, title,
// grammar topic and words. Used when writing content/sentences/<unitId>.json.
//
//   npm run lesson-context -- a2-1
import { lessonContext, loadCurriculum } from './lib/lessons';

const unitId = process.argv[2];
if (!unitId || !/^(a1|a2|b1|b2)-\d+$/.test(unitId)) {
  console.error('Usage: npm run lesson-context -- <unitId>   e.g. a2-1');
  process.exit(1);
}
const c = loadCurriculum();
const unit = c.levels.flatMap((l) => l.units).find((u) => u.id === unitId);
if (!unit) {
  console.error(`No unit ${unitId}`);
  process.exit(1);
}

console.log(`UNIT ${unit.id} "${unit.title}" (level ${unit.level.toUpperCase()}), ${unit.lessons.length} lessons\n`);
const first = lessonContext(c, unit.lessons[0].id);
console.log(`Unit words (Slovak — Russian):`);
for (const w of first.lessonWords) console.log(`  ${w.sk} — ${w.ru}${w.gender ? ` [${w.gender}]` : ''}`);
console.log(`\nGrammar taught in the 5 units before this one (newest last):`);
const earlier = first.knownGrammar.slice(-40);
console.log(earlier.map((g) => `  - ${g}`).join('\n') || '  (none)');
console.log(`\nLessons:`);
for (const l of unit.lessons) {
  const topic = l.grammarTopic && l.grammarTopic !== l.title ? ` — topic: ${l.grammarTopic}` : '';
  const own = l.vocabulary.length ? ` (${l.vocabulary.length} new words, listed above)` : '';
  console.log(`  ${l.id}  [${l.kind}]  ${l.title}${topic}${own}`);
}
