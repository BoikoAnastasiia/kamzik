// Phase 1 parse: data/raw/ (cached pages) -> data/curriculum.json.
// No network. Re-run freely after changing the parser.
import * as cheerio from 'cheerio';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import {
  LEVELS,
  Curriculum,
  type Gender,
  type Lesson,
  type LessonKind,
  type Level,
  type PartOfSpeech,
  type Unit,
  type VocabItem,
} from '@sk/shared';

const RAW = 'data/raw';
const OUT = 'data/curriculum.json';
const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/\s+([,.?!;:)])/g, '$1').replace(/\(\s+/g, '(').trim();

const GENDERS: Record<string, Gender> = {
  'Mž': 'masc_animate',
  'Mn': 'masc_inanimate',
  'Ž': 'fem',
  'S': 'neut',
  'mn. číslo': 'plural_only',
};

// Group heading on the site -> part of speech (Russian and Slovak headings).
const POS_RULES: [RegExp, PartOfSpeech][] = [
  [/существительн|podstatn/i, 'noun'],
  [/глагол|sloves/i, 'verb'],
  [/прилагательн|prídavn/i, 'adjective'],
  [/наречи|prísloв|príslov/i, 'adverb'],
  [/местоимени|zámen/i, 'pronoun'],
  [/числительн|čísloven/i, 'numeral'],
  [/предлог|predložk/i, 'preposition'],
  [/союз|spojk/i, 'conjunction'],
  [/частиц|častic/i, 'particle'],
  [/междомети|citoslov/i, 'interjection'],
  [/фраз|выражени|словосочетани|frázy|výraz|spojenia/i, 'phrase'],
];
const unknownGroups = new Map<string, number>();
function posOf(group: string): PartOfSpeech {
  for (const [re, pos] of POS_RULES) if (re.test(group)) return pos;
  unknownGroups.set(group, (unknownGroups.get(group) ?? 0) + 1);
  return 'other';
}
// Example tables inside grammar lessons have topic headings, not parts of speech:
// a multi-word entry there is an example sentence.
function posFor(group: string, sk: string): PartOfSpeech {
  const pos = posOf(group);
  return pos === 'other' && /\s/.test(sk) ? 'phrase' : pos;
}

// Lesson title -> kind (Russian titles; B2 titles are Slovak).
const KIND_RULES: [RegExp, LessonKind][] = [
  [/новые слова|nové slová|слова и выражения/i, 'vocabulary'],
  [/финальн|итоговый тест|заключительный тест|záverečn|test/i, 'test'],
  [/что мы выучили|чему мы научились|повторени|čo sme sa naučili|opakovanie/i, 'review'],
  [/ситуати|коммуникаци|komunikač|диалог|dialóg/i, 'communication'],
  [/произнош|výslovnos|ударени|алфавит|abeced|звук|quantity|долгот|слогообраз/i, 'pronunciation'],
];
function kindOf(title: string, unitTitle: string): LessonKind {
  for (const [re, kind] of KIND_RULES) if (re.test(title)) return kind;
  if (/произнош/i.test(unitTitle)) return 'pronunciation';
  return 'grammar';
}

function parseVocab($: cheerio.CheerioAPI, content: cheerio.Cheerio<any>): VocabItem[] {
  const items: VocabItem[] = [];
  content.find('div.row').each((_, row) => {
    const cols = $(row).children('div.col');
    if (cols.length !== 2) return;
    const right = cols.eq(1);
    if (clean(right.find('span.text-muted').first().text()) !== '=') return;
    const left = clean(cols.eq(0).text());
    const ru = clean(right.text()).replace(/^=\s*/, '');
    if (!left || !ru) return;

    const group = clean($(row).prevAll('h2, h3').first().text());
    const m = left.match(/^(.*?)\s*\((Mž|Mn|Ž|S|mn\. ?číslo)\)$/);
    const sk = m ? m[1] : left;
    const genderKey = m?.[2].replace(/mn\. ?číslo/, 'mn. číslo');
    const pos = posFor(group, sk);
    items.push({
      sk,
      ru,
      pos,
      group,
      ...(genderKey ? { gender: GENDERS[genderKey] } : {}),
    });
  });
  return items;
}

const levels: Level[] = [];
let missing = 0;

let partial = false;
for (const level of LEVELS) {
  if (!existsSync(`${RAW}/${level}.html`)) {
    partial = true;
    continue;
  }
  const $l = cheerio.load(await readFile(`${RAW}/${level}.html`, 'utf-8'));
  const levelTitle = clean($l('h1').first().text()) || level.toUpperCase();
  const units: Unit[] = [];

  $l('h2.text-warning').each((ui, h2) => {
    const unitTitle = clean($l(h2).text());
    const lessons: Lesson[] = [];
    $l(h2)
      .next()
      .find('a[href^="/courses/"]')
      .each((_, a) => {
        const href = $l(a).attr('href')!;
        const [, , , u, o] = href.split('/');
        const unitOrder = Number(u);
        const order = Number(o);
        const title = clean($l(a).find('.card-title').text()).replace(/^\d+\.\s*/, '');
        const file = `${RAW}/${level}/${u}-${o}.html`;
        if (!existsSync(file)) {
          missing++;
          return;
        }
        lessons.push({
          id: `${level}-${unitOrder}-${order}`,
          level,
          unitOrder,
          order,
          title,
          kind: kindOf(title, unitTitle),
          pageCount: 1,
          vocabulary: [],
          sourceUrl: `https://slovake.eu${href}`,
        });
      });
    if (lessons.length) {
      units.push({ id: `${level}-${lessons[0].unitOrder}`, level, order: lessons[0].unitOrder, title: unitTitle, lessons });
    }
  });

  for (const unit of units) {
    for (const lesson of unit.lessons) {
      const $ = cheerio.load(await readFile(`${RAW}/${level}/${lesson.unitOrder}-${lesson.order}.html`, 'utf-8'));
      const pager = $('ol:not(.breadcrumb)').first();
      lesson.pageCount = Math.max(1, pager.find('li').length);
      const content = pager.length ? pager.parent().nextAll('div').first() : $('main');
      lesson.vocabulary = parseVocab($, content);
      if (lesson.kind !== 'vocabulary') {
        const heading = clean(content.find('h2, h3').first().text());
        if (heading) lesson.grammarTopic = heading;
      }
    }
  }
  levels.push({ id: level, title: levelTitle, units });
}

partial ||= missing > 0;
const draft = { source: 'slovake.eu' as const, extractedAt: new Date().toISOString(), levels };
// While the download is still running, write a partial file without the full check.
const out = partial ? OUT.replace('.json', '.partial.json') : OUT;
const curriculum = partial ? draft : Curriculum.parse(draft);
await writeFile(out, JSON.stringify(curriculum, null, 2) + '\n');

const lessons = levels.flatMap((l) => l.units.flatMap((u) => u.lessons));
console.log(`Wrote ${out}: ${lessons.length} lessons${missing ? `, ${missing} not downloaded yet` : ''}`);
if (unknownGroups.size) console.log('Unmapped vocabulary groups:', Object.fromEntries(unknownGroups));
