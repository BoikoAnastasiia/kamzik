// Runs the answer checker over every built lesson: each accepted answer must
// pass, each wrong gap form and wrong multiple-choice option must fail.
//   npm run check-answers
import { readdirSync, readFileSync } from 'node:fs';
import { checkAnswer, LessonExercises } from '@sk/shared';

const problems: string[] = [];
let checks = 0;
for (const f of readdirSync('data/exercises').filter((f) => f.endsWith('.json')).sort()) {
  const lesson = LessonExercises.parse(JSON.parse(readFileSync(`data/exercises/${f}`, 'utf8')));
  for (const ex of lesson.exercises) {
    const accepted = 'acceptedAnswers' in ex ? ex.acceptedAnswers : [];
    for (const a of accepted) {
      checks++;
      if (checkAnswer(a, accepted).verdict !== 'correct') problems.push(`${ex.id}: own answer fails: ${a}`);
    }
    const wrong =
      ex.type === 'fill_gap' ? ex.wrongForms : ex.type === 'multiple_choice' ? ex.options.filter((o) => o !== ex.answer) : [];
    const right = ex.type === 'multiple_choice' ? [ex.answer] : accepted;
    for (const w of wrong) {
      checks++;
      if (checkAnswer(w, right).verdict === 'correct') problems.push(`${ex.id}: wrong form passes: ${w}`);
    }
  }
}
for (const p of problems) console.log(p);
console.log(`${checks} checks, ${problems.length} problems`);
if (problems.length) process.exit(1);
