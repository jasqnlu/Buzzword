// Adversarial tests for the Docs plumbing: flattening a Docs API document, mapping engine offsets
// back to document indexes, building suggestion requests, the Article Draft template scoping
// (notes hold sensitive source info and must never be read in a story check), and saved settings.

import { describe, expect, it } from 'vitest';
import { applySafeFixes, check } from '../engine/engine';
import { DEFAULT_SETTINGS, type Settings } from '../engine/types';
import { SAMPLE_DRAFT } from '../engine/fixtures/sample';
import { JAZZ_DRAFT } from '../engine/fixtures/jazz';
import { STORIES } from '../engine/fixtures/stories';
import { readSettings, storedSettings } from '../shared/settings';
import { BREAK, countWords, findStoryRegion, findTextRange, flattenDocument, textAt, type DocsDocument, type DocsStructuralElement } from './flatten';
import { EMPTY_STORE, buildSuggestRequests, collectSuggestionIds, finishCheck, planCheck, type CheckPlan, type DocStore } from './plan';

// ---------------------------------------------------------------- doc builder

type Run = string | { text: string; ins?: string; del?: string };
type Item = Run[] | string | { table: Array<string | Run[]>[] };

/** A Docs API-shaped document. Strings and run lists are paragraphs; tables are rows of cells. */
function makeDoc(items: Item[]): DocsDocument {
  let index = 1;
  const paragraph = (runs: Run[]): DocsStructuralElement => {
    const start = index;
    const elements = runs.map((r) => {
      const run = typeof r === 'string' ? { text: r } : r;
      const s = index;
      index += run.text.length;
      return {
        startIndex: s,
        endIndex: index,
        textRun: { content: run.text, ...(run.ins ? { suggestedInsertionIds: [run.ins] } : {}), ...(run.del ? { suggestedDeletionIds: [run.del] } : {}) },
      };
    });
    return { startIndex: start, endIndex: index, paragraph: { elements } };
  };
  const content: DocsStructuralElement[] = items.map((item) => {
    if (typeof item === 'string') return paragraph([`${item}\n`]);
    if (Array.isArray(item)) return paragraph(item);
    const start = index;
    index += 1; // table start
    const tableRows = item.table.map((row) => {
      index += 1; // row start
      return {
        tableCells: row.map((cell) => {
          index += 1; // cell start
          return { content: [paragraph(typeof cell === 'string' ? [`${cell}\n`] : cell)] };
        }),
      };
    });
    index += 1; // table end
    return { startIndex: start, endIndex: index, table: { tableRows } };
  });
  return { documentId: 'doc1', revisionId: 'rev1', body: { content } };
}

const HEADING = 'Article Draft';
const INSTRUCTION = 'Write your article here, do not indent and press enter instead.';
const NOTES_HEADING = 'Otter link + Notes';
/** Things a reporter writes in the notes: none of it may ever reach the engine in a story check. */
const SECRET_NOTES = [
  'https://otter.ai/u/abc123?towards=okay',
  'Source: Maya Brooks, 10th grader, cell 650-555-0134, maya.brooks@gmail.com',
  'Called her at 3:00 PM on October 5th; she said um, off the record, the advisor quit.',
  'Mr. Ortega (BHS) does not want his name used!!',
];

const TEMPLATE = (story: Item[], notes: Item[] = SECRET_NOTES): DocsDocument =>
  makeDoc([
    HEADING,
    { table: [['Title: Jazz on Oct. 5th'], ['Byline: Jordan Lee, 10th grader']] },
    HEADING,
    INSTRUCTION,
    ...story,
    NOTES_HEADING,
    ...notes,
  ]);

/** The document as one string, where position i holds the character at document index i. Gaps are \0. */
function docString(doc: DocsDocument): string {
  const chars: string[] = [];
  const visit = (content: DocsStructuralElement[] | undefined) => {
    for (const el of content ?? []) {
      for (const pe of el.paragraph?.elements ?? []) {
        const s = pe.startIndex ?? 0;
        const t = pe.textRun?.content ?? '';
        for (let k = 0; k < t.length; k++) chars[s + k] = t[k];
      }
      for (const row of el.table?.tableRows ?? []) for (const cell of row.tableCells ?? []) visit(cell.content);
    }
  };
  visit(doc.body?.content);
  return Array.from({ length: chars.length }, (_, i) => chars[i] ?? '\0').join('');
}

/** Run batchUpdate requests on the document string, checking each delete removes the card's original. */
function runRequests(plan: CheckPlan, doc: DocsDocument): string {
  let s = docString(doc);
  plan.requests.forEach((req, n) => {
    const card = plan.toSuggest[plan.owners[n]];
    const r = req as { insertText?: { text: string; location: { index: number } }; deleteContentRange?: { range: { startIndex: number; endIndex: number } } };
    if (r.insertText) {
      expect(r.insertText.location.index).toBe(card.docEnd);
      s = s.slice(0, r.insertText.location.index) + r.insertText.text + s.slice(r.insertText.location.index);
    } else {
      const { startIndex, endIndex } = r.deleteContentRange!.range;
      expect(s.slice(startIndex, endIndex)).toBe(card.original);
      s = s.slice(0, startIndex) + s.slice(endIndex);
    }
  });
  return s;
}

const story = (doc: DocsDocument, settings: Settings = DEFAULT_SETTINGS, store: DocStore = EMPTY_STORE) =>
  planCheck(doc, { mode: 'story', settings, store });
const selection = (doc: DocsDocument, range: { startIndex: number; endIndex: number }, settings: Settings = DEFAULT_SETTINGS) =>
  planCheck(doc, { mode: 'selection', range, settings, store: EMPTY_STORE });
const cards = (p: CheckPlan) => [...p.toSuggest, ...p.flags];
const paraStart = (doc: DocsDocument, startsWith: string) =>
  doc.body!.content!.find((c) => c.paragraph?.elements?.map((e) => e.textRun?.content ?? '').join('').startsWith(startsWith))!.startIndex!;

/** Every promise a plan makes about positions. */
function checkPlanPositions(doc: DocsDocument, plan: CheckPlan, range?: { startIndex: number; endIndex: number }) {
  for (const c of cards(plan)) {
    if (c.docStart === undefined) continue;
    expect(c.docEnd! - c.docStart).toBe(c.original.length);
    expect(textAt(doc, c.docStart, c.docEnd!)).toBe(c.original);
    if (range) {
      expect(c.docStart).toBeGreaterThanOrEqual(range.startIndex);
      expect(c.docEnd!).toBeLessThanOrEqual(range.endIndex);
    }
  }
  for (const c of plan.toSuggest) {
    expect(c.status).toBe('suggested');
    expect(c.replacement).not.toBeNull();
    expect(c.original).not.toContain('\n');
    expect(c.original).not.toContain(BREAK);
    expect(c.docStart).toBeDefined();
  }
  // Requests go back to front and never overlap.
  const sorted = [...plan.toSuggest].sort((a, b) => b.docStart! - a.docStart!);
  for (let i = 1; i < sorted.length; i++) expect(sorted[i].docEnd!).toBeLessThanOrEqual(sorted[i - 1].docStart!);
  // Running the requests gives exactly the document with each original swapped for its replacement.
  const before = docString(doc);
  let want = '';
  let at = 0;
  for (const c of [...plan.toSuggest].sort((a, b) => a.docStart! - b.docStart!)) {
    want += before.slice(at, c.docStart) + c.replacement;
    at = c.docEnd!;
  }
  want += before.slice(at);
  expect(runRequests(plan, doc)).toBe(want);
}

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- template scoping

describe('template scoping: only the story body is read', () => {
  const CLEAN = [
    'The Blue Devils beat Aragon 2-1 on Friday, Dec. 4, after junior Tamsin Oduya scored in overtime.',
    '“I wasn’t going to pass it,” Oduya said.',
  ];

  it('a clean story with dirty header and secret notes gives no cards at all', () => {
    const doc = TEMPLATE(CLEAN);
    const plan = story(doc);
    expect(cards(plan).map((c) => `${c.ruleId} ${c.original}`)).toEqual([]);
    expect(plan.foundTemplate).toBe(true);
  });

  it('the flattened text holds the story and nothing from the notes or the header', () => {
    const flat = flattenDocument(TEMPLATE(CLEAN), { mode: 'story' });
    expect(flat.text).toBe(`${CLEAN.join('\n')}\n`);
    for (const secret of ['otter.ai', '650-555', 'maya.brooks', 'Source:', 'off the record', 'Byline', 'Title:', NOTES_HEADING, INSTRUCTION]) {
      expect(flat.text).not.toContain(secret);
    }
  });

  it('no card ever points into the notes or the header, even with a dirty story', () => {
    const doc = TEMPLATE(['The show is October 5th at 6pm.', 'It costs 5 dollars.']);
    const plan = story(doc);
    const notesAt = paraStart(doc, NOTES_HEADING);
    const storyAt = paraStart(doc, 'The show');
    expect(plan.toSuggest.map((c) => c.ruleId)).toEqual(['ap.date-ordinal', 'ap.times', 'ap.money']);
    for (const c of cards(plan)) {
      expect(c.docStart!).toBeGreaterThanOrEqual(storyAt);
      expect(c.docEnd!).toBeLessThanOrEqual(notesAt);
    }
    checkPlanPositions(doc, plan);
  });

  it('a full name in the header table does not count as the story’s first reference', () => {
    const doc = makeDoc([{ table: [['Byline: Maya Brooks']] }, INSTRUCTION, 'The team won. “We won,” Brooks said. Senior Maya Brooks, 17, ran.', NOTES_HEADING, 'Maya Brooks, senior, 650-555-0134']);
    expect(cards(story(doc)).map((c) => c.ruleId)).toContain('house.full-name-first');
  });

  it('a person named only in the notes gets no card in the story', () => {
    const doc = TEMPLATE(CLEAN, ['Maya Brooks said Brooks would call back. Brooks said no.']);
    expect(cards(story(doc))).toEqual([]);
  });

  it('a "says" in the notes does not make the story present tense, and vice versa', () => {
    const presentTense = ['Every Wednesday the club bakes. “It is fun,” Achebe says.', '“We love it,” Ybarra says.'];
    expect(cards(story(TEMPLATE(presentTense, ['She said she would call.']))).map((c) => c.ruleId)).not.toContain('house.says');
  });

  it('the story ends right before the notes heading: a fix in the last paragraph stays in it', () => {
    const doc = TEMPLATE(['First paragraph.', 'Doors open at 6pm']);
    const plan = story(doc);
    const [card] = plan.toSuggest;
    expect(card.original).toBe('6pm');
    expect(card.docEnd).toBe(paraStart(doc, NOTES_HEADING) - 1); // the paragraph's own newline comes last
    checkPlanPositions(doc, plan);
  });

  it('a fix at the very end of the story text (last character before the newline)', () => {
    const doc = TEMPLATE(['It ends at 6pm.']);
    const plan = story(doc);
    expect(plan.toSuggest.map((c) => [c.original, c.replacement])).toEqual([['6pm.', '6 p.m.']]);
    checkPlanPositions(doc, plan);
  });

  it('finds the headings whatever their case and spacing, and when split across runs', () => {
    const doc = makeDoc([
      HEADING,
      [{ text: 'Write your ' }, { text: 'article here, do not indent.\n' }],
      'The show is at 6pm.',
      [{ text: '  OTTER ' }, { text: 'LINK + notes  \n' }],
      ...SECRET_NOTES,
    ]);
    const flat = flattenDocument(doc, { mode: 'story' });
    expect(flat.foundTemplate).toBe(true);
    expect(flat.text).toBe('The show is at 6pm.\n');
  });

  it('a nonbreaking space or tab around the notes heading still counts', () => {
    const doc = makeDoc([INSTRUCTION, 'The show is at 6pm.', ' Otter link + Notes\t', ...SECRET_NOTES]);
    expect(flattenDocument(doc, { mode: 'story' }).text).toBe('The show is at 6pm.\n');
  });

  it('without the instruction line, the story starts at the top and the notes are still left out', () => {
    const doc = makeDoc([HEADING, 'The show is at 6pm.', NOTES_HEADING, ...SECRET_NOTES]);
    const flat = flattenDocument(doc, { mode: 'story' });
    expect(flat.foundTemplate).toBe(false);
    expect(flat.text).toBe(`${HEADING}\nThe show is at 6pm.\n`);
  });

  it('without any template, the whole doc minus tables is the story', () => {
    const doc = makeDoc(['The show is at 6pm.', { table: [['Caption at 7pm']] }, 'Second paragraph at 8pm.']);
    const flat = flattenDocument(doc, { mode: 'story' });
    expect(flat.foundTemplate).toBe(false);
    expect(flat.text).toBe('The show is at 6pm.\nSecond paragraph at 8pm.\n');
    checkPlanPositions(doc, story(doc));
  });

  it('a second instruction line inside the story is checked as story text, and the first one wins', () => {
    const doc = TEMPLATE(['The show is at 6pm.', INSTRUCTION, 'It ends at 9pm.']);
    const flat = flattenDocument(doc, { mode: 'story' });
    expect(flat.text).toBe(`The show is at 6pm.\n${INSTRUCTION}\nIt ends at 9pm.\n`);
  });

  it('a second notes heading further down changes nothing: the first one ends the story', () => {
    const doc = TEMPLATE(['The show is at 6pm.'], [...SECRET_NOTES, NOTES_HEADING, 'More notes at 9pm.']);
    expect(flattenDocument(doc, { mode: 'story' }).text).toBe('The show is at 6pm.\n');
  });

  it('a table inside the story body (a sidebar or photo) is skipped, and text after it still maps exactly', () => {
    const doc = TEMPLATE(['The show is at 6pm.', { table: [['Photo by Jordan Lee at 7pm', 'Caption'], ['Row 2 at 8pm', 'x']] }, 'Tickets cost 5 dollars.']);
    const plan = story(doc);
    expect(plan.toSuggest.map((c) => c.original)).toEqual(['6pm.', '5 dollars']);
    checkPlanPositions(doc, plan);
  });

  it('pending suggestions in the header table and notes are still seen as pending ids', () => {
    const doc = makeDoc([
      { table: [[[{ text: 'Title: old', del: 's.header' }, { text: '\n' }]]] },
      INSTRUCTION,
      'The show is at 6pm.',
      NOTES_HEADING,
      [{ text: 'secret', ins: 's.notes' }, { text: '\n' }],
    ]);
    const flat = flattenDocument(doc, { mode: 'story' });
    expect(flat.suggestionIds.has('s.header')).toBe(true);
    expect(flat.suggestionIds.has('s.notes')).toBe(true);
    expect(flat.text).toBe('The show is at 6pm.\n');
  });

  it('findStoryRegion gives the body between the instruction line and the notes heading', () => {
    const doc = TEMPLATE(['Body.']);
    const region = findStoryRegion(doc);
    expect(region.found).toBe(true);
    expect(textAt(doc, region.start, region.end)).toBe('Body.\n');
  });
});

// ---------------------------------------------------------------- offset mapping

describe('offset mapping to Docs ranges', () => {
  it('a fix split across formatting runs maps to one range', () => {
    const doc = TEMPLATE([['Doors open at ', { text: '6' }, { text: 'pm' }, ' and close at ', { text: 'Oct' }, { text: 'ober 5' }, '.\n']]);
    const plan = story(doc);
    expect(plan.toSuggest.map((c) => [c.original, c.replacement])).toEqual([['6pm', '6 p.m.'], ['October 5', 'Oct. 5']]);
    checkPlanPositions(doc, plan);
  });

  it('several fixes in several paragraphs all land on their own text', () => {
    const doc = TEMPLATE(SAMPLE_DRAFT.split('\n'));
    const plan = story(doc);
    expect(plan.toSuggest.length).toBeGreaterThan(3);
    checkPlanPositions(doc, plan);
  });

  it('a fix right next to a pending suggestion becomes a card, not a suggestion', () => {
    const doc = TEMPLATE([['It ends at 6', { text: 'x', del: 's.1' }, 'pm today.\n']]);
    const plan = story(doc);
    expect(plan.toSuggest).toEqual([]);
    checkPlanPositions(doc, plan);
  });

  it('a fix after a pending suggestion in the same paragraph maps past it', () => {
    const doc = TEMPLATE([['We ', { text: 'went', del: 's.1' }, { text: 'walked', ins: 's.1' }, ' at 6pm today.\n']]);
    const plan = story(doc);
    expect(plan.toSuggest.map((c) => c.original)).toEqual(['6pm']);
    checkPlanPositions(doc, plan);
  });

  it('emoji (two UTF-16 units each) before a fix do not shift it', () => {
    const doc = TEMPLATE(['🏀🏈👍🏽 The show is at 6pm.', '東京 and October 5.']);
    const plan = story(doc);
    expect(plan.toSuggest.map((c) => c.original)).toEqual(['6pm.', 'October 5']);
    checkPlanPositions(doc, plan);
  });

  it('a date across a paragraph break is never a suggestion (plan.ts guards the engine)', () => {
    const doc = TEMPLATE(['The trip was in October', '5 students went.']);
    const plan = story(doc);
    expect(plan.toSuggest).toEqual([]);
  });

  it('a filler deletion (empty replacement) is a delete request only', () => {
    const doc = TEMPLATE(['“I think, um, we won,” Ortega said.']);
    const plan = story(doc);
    expect(plan.toSuggest.map((c) => [c.ruleId, c.original, c.replacement])).toEqual([['house.fillers', ', um, ', ' ']]);
    const del = TEMPLATE(['“We did, um.” Ortega said.']);
    const p2 = story(del);
    expect(p2.toSuggest.map((c) => c.replacement)).toEqual(['']);
    expect(p2.requests).toEqual([{ deleteContentRange: { range: { startIndex: p2.toSuggest[0].docStart, endIndex: p2.toSuggest[0].docEnd } } }]);
    checkPlanPositions(del, p2);
  });

  it('collectSuggestionIds gives each card its own ids, skipping deletes-only cards correctly', () => {
    const doc = TEMPLATE(['“We did, um.” Ortega said at 6pm.', 'It costs 5 dollars.']);
    const plan = story(doc);
    const response = { suggestionResponses: plan.requests.map((_, n) => ({ createdSuggestionIds: [`s.${plan.owners[n]}`] })) };
    const ids = collectSuggestionIds(response, plan.owners, plan.toSuggest.length);
    expect(ids).toEqual(plan.toSuggest.map((_, i) => [`s.${i}`]));
    const { result } = finishCheck(plan, ids, 'story', new Date(0));
    expect(result.suggested.length).toBe(plan.toSuggest.length);
    expect(result.warning).toBeUndefined();
  });

  it('percent and filler settings reach the suggestions', () => {
    const doc = TEMPLATE(['About 45% voted. “I think, um, we won,” Ortega said.']);
    const word = story(doc, { percentStyle: 'word', fillerStyle: 'ellipsis' });
    expect(word.toSuggest.map((c) => c.replacement)).toEqual(['45 percent', ' ... ']);
    expect(story(doc).toSuggest.map((c) => c.replacement)).toEqual([' ']);
  });

  it('name rules are cards only, with document positions for “Suggest this fix”', () => {
    const doc = TEMPLATE(['Senior Ana Ruiz led. “We worked,” Ruiz said.', 'Ana Ruiz scored twice.']);
    const plan = story(doc);
    expect(plan.toSuggest).toEqual([]);
    const card = plan.flags.find((c) => c.ruleId === 'house.last-name-after')!;
    expect(textAt(doc, card.docStart!, card.docEnd!)).toBe('Ana Ruiz');
  });

  it('counts words without counting breaks as words', () => {
    expect(countWords(`One two${BREAK}three four’s 5`)).toBe(5);
    expect(countWords('')).toBe(0);
  });
});

// ---------------------------------------------------------------- fuzzed documents

const DIRTY_PARAGRAPHS = [
  ...SAMPLE_DRAFT.split('\n'),
  ...JAZZ_DRAFT.split('\n'),
  ...STORIES.flatMap((s) => s.text.split('\n')),
  'The show is October 5th at 6pm.', 'Tickets cost 5 dollars, or $0.50 for kids.', 'About 45 percent of the junior varsity team came.',
  '“I think, um, we won,” said Maya Brooks.', 'She lives at 123 Main Street in Fresno, Calif.', 'They met in Room 112  after school.',
  '🏀 Game at 7pm 🏈', 'José Núñez and the blue devils won 28 to 14.', '', ' ', '“Unclosed quote at 6pm',
];

describe('fuzz: random documents map every card to its own text', () => {
  const build = (r: () => number) => {
    const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
    const items: Item[] = [];
    const n = 1 + Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const p = pick(DIRTY_PARAGRAPHS);
      const roll = r();
      if (roll < 0.1) items.push({ table: [[pick(DIRTY_PARAGRAPHS), pick(DIRTY_PARAGRAPHS)]] });
      else if (roll < 0.55) {
        // Split into runs at random places, sometimes with a pending suggestion in the middle.
        const runs: Run[] = [];
        let rest = `${p}\n`;
        while (rest.length > 1 && r() < 0.6) {
          const cut = 1 + Math.floor(r() * (rest.length - 1));
          runs.push(rest.slice(0, cut));
          rest = rest.slice(cut);
          if (r() < 0.15) runs.push({ text: 'xyz', [r() < 0.5 ? 'ins' : 'del']: `s.${i}` });
        }
        runs.push(rest);
        items.push(runs);
      } else items.push(p);
    }
    return items;
  };

  it.each([1, 2, 3, 4])('story mode, seed %i (60 documents)', (seed) => {
    const r = rng(seed * 104729);
    let simple = 0;
    for (let k = 0; k < 60; k++) {
      const doc = r() < 0.8 ? TEMPLATE(build(r)) : makeDoc(build(r));
      const plan = story(doc);
      checkPlanPositions(doc, plan);
      // Nothing safe goes missing: every safe engine issue that maps cleanly became a suggestion.
      const flat = flattenDocument(doc, { mode: 'story' });
      const issues = check(flat.text);
      const mappable = issues.filter((i) => i.safe && !i.original.includes('\n') && flat.toDoc(i.start, i.end));
      expect(plan.toSuggest.length).toBe(mappable.length);
      expect(cards(plan).length).toBe(issues.length);
      // Applying the suggestions in the doc is the same as applying the engine's fixes to the text.
      // When the story is one unbroken stretch of the doc (no tables or pending suggestions inside),
      // the edited stretch must read exactly like the engine's own fixed text.
      const segs = flat.segments;
      const unbroken = !flat.text.includes(BREAK) && segs.length > 0 &&
        segs.every((sg, i) => i === 0 || (sg.docStart === segs[i - 1].docStart + segs[i - 1].length && sg.textStart === segs[i - 1].textStart + segs[i - 1].length));
      if (unbroken) {
        const fixed = applySafeFixes(flat.text, mappable);
        const after = runRequests(plan, doc);
        const from = segs[0].docStart;
        expect(after.slice(from, from + fixed.length)).toBe(fixed);
        simple++;
      }
      // Notes never reach the engine.
      for (const secret of ['650-555', 'maya.brooks@', 'otter.ai']) expect(flat.text).not.toContain(secret);
    }
    expect(simple).toBeGreaterThan(10);
  });

  it.each([1, 2, 3])('selection mode, seed %i (60 random selections)', (seed) => {
    const r = rng(seed * 7727);
    for (let k = 0; k < 60; k++) {
      const doc = TEMPLATE(build(r));
      const content = doc.body!.content!;
      const docEnd = content[content.length - 1].endIndex!;
      const a = 1 + Math.floor(r() * (docEnd - 1));
      const b = a + 1 + Math.floor(r() * (docEnd - a));
      const range = { startIndex: a, endIndex: b };
      const plan = selection(doc, range);
      checkPlanPositions(doc, plan, range);
    }
  });
});

describe('selection mode', () => {
  it('reads a selection that starts and ends inside runs', () => {
    const doc = TEMPLATE(['Before. The game is October 5 at 6pm. After.']);
    const start = paraStart(doc, 'Before.') + 'Before. '.length;
    const range = { startIndex: start, endIndex: start + 'The game is October 5 at 6pm.'.length };
    const plan = selection(doc, range);
    expect(plan.toSuggest.map((c) => c.original)).toEqual(['October 5', '6pm.']);
    checkPlanPositions(doc, plan, range);
  });

  it('a selection that cuts a word in half never suggests on the half', () => {
    const doc = TEMPLATE(['The show is at 6pm today.']);
    const at = paraStart(doc, 'The show') + 'The show is at 6p'.length;
    const plan = selection(doc, { startIndex: at - 5, endIndex: at });
    expect(plan.toSuggest.map((c) => c.original)).toEqual([]);
  });

  it('reads table cells and maps fixes inside them', () => {
    const doc = makeDoc([{ table: [['Caption: the show is at 6pm.', 'Photo by Jordan Lee on October 5.']] }]);
    const range = { startIndex: 1, endIndex: doc.body!.content![0].endIndex! };
    const plan = selection(doc, range);
    expect(plan.toSuggest.map((c) => c.original)).toEqual(['6pm.', 'October 5']);
    checkPlanPositions(doc, plan, range);
  });
});

describe('findTextRange', () => {
  const doc = TEMPLATE(['First paragraph here.', 'The game is October 5 at 6pm.', '🏀 Last one.']);
  it.each([
    ['October 5 at 6pm', 'October 5 at 6pm'],
    ['here.\r\n\r\nThe game', 'here.\nThe game'],
    ['🏀 Last', '🏀 Last'],
    ['  The game is  ', 'The game is'],
  ])('finds %j', (selected, inDoc) => {
    const r = findTextRange(doc, selected)!;
    expect(textAt(doc, r.startIndex, r.endIndex)).toBe(inDoc);
  });
  it('never returns a wrong range when the doc has double spaces (returns null instead)', () => {
    const d = TEMPLATE(['The  game is October 5.']);
    const r = findTextRange(d, 'The game is October 5');
    if (r) expect(textAt(d, r.startIndex, r.endIndex).replace(/\s+/g, ' ')).toBe('The game is October 5');
  });
  it('returns null for whitespace-only selections', () => {
    expect(findTextRange(doc, ' \n\t ')).toBeNull();
  });
});

describe('store bookkeeping', () => {
  it('keeps at most 90 tracked, 120 ignored and 120 rejected entries, newest last', () => {
    const big: DocStore = {
      tracked: Array.from({ length: 200 }, (_, i) => ({ i: [`s.${i}`], f: `f${i}`, r: 'ap.times' })),
      ignored: Array.from({ length: 300 }, (_, i) => `i${i}`),
      rejected: Array.from({ length: 300 }, (_, i) => `r${i}`),
      stats: {},
    };
    const plan = planCheck(TEMPLATE(['Nothing to see.']), { mode: 'selection', range: { startIndex: 1, endIndex: 2 }, settings: DEFAULT_SETTINGS, store: big });
    expect(plan.store.tracked.length).toBe(90);
    expect(plan.store.tracked[plan.store.tracked.length - 1].f).toBe('f199');
    expect(plan.store.ignored.length).toBe(120);
    expect(plan.store.rejected[plan.store.rejected.length - 1]).toBe('r299');
  });
  it('does not change the store it was given', () => {
    const store: DocStore = { tracked: [{ i: ['gone'], f: 'abc', r: 'ap.times' }], ignored: [], rejected: [], stats: {} };
    const copy = JSON.parse(JSON.stringify(store));
    story(TEMPLATE(['It ends at 6pm.']), DEFAULT_SETTINGS, store);
    expect(store).toEqual(copy);
  });
  it('a selection check never decides accepted or rejected', () => {
    const store: DocStore = { tracked: [{ i: ['gone'], f: 'abc', r: 'ap.times' }], ignored: [], rejected: [], stats: {} };
    const plan = planCheck(TEMPLATE(['It ends at 6pm.']), { mode: 'selection', range: { startIndex: 1, endIndex: 5 }, settings: DEFAULT_SETTINGS, store });
    expect(plan.resolved).toEqual({ accepted: 0, rejected: 0 });
    expect(plan.store.tracked.length).toBe(1);
  });
  it('builds no requests for no cards', () => {
    expect(buildSuggestRequests([])).toEqual({ requests: [], owners: [] });
  });
});

// ---------------------------------------------------------------- saved settings

describe('shared/settings', () => {
  const COMBOS: Settings[] = [
    { percentStyle: 'symbol', fillerStyle: 'delete' },
    { percentStyle: 'symbol', fillerStyle: 'ellipsis' },
    { percentStyle: 'word', fillerStyle: 'delete' },
    { percentStyle: 'word', fillerStyle: 'ellipsis' },
  ];
  it.each(COMBOS)('round-trips %o through storage', (s) => {
    const stored = storedSettings(s);
    expect(stored.v).toBe(2);
    expect(readSettings(stored)).toEqual(s);
    expect(readSettings(JSON.parse(JSON.stringify(stored)))).toEqual(s);
    expect(storedSettings(readSettings(stored))).toEqual(stored);
  });
  it('the default is % and delete', () => {
    expect(readSettings(undefined)).toEqual({ percentStyle: 'symbol', fillerStyle: 'delete' });
    expect(readSettings({})).toEqual(DEFAULT_SETTINGS);
  });
  it.each([1, 3, '2', null, undefined])('a stored "word" from version %j goes back to %', (v) => {
    expect(readSettings({ percentStyle: 'word', fillerStyle: 'ellipsis', v }).percentStyle).toBe('symbol');
  });
  it('keeps the filler choice whatever the version', () => {
    expect(readSettings({ fillerStyle: 'ellipsis' }).fillerStyle).toBe('ellipsis');
    expect(readSettings({ fillerStyle: 'ellipsis', v: 1 }).fillerStyle).toBe('ellipsis');
  });
  it('never returns anything but the four valid combinations, whatever is stored', () => {
    const junk = [undefined, null, 0, 1, '', 'word', [], ['word'], () => 1, { percentStyle: 'WORD', v: 2 }, { percentStyle: 'percent', v: 2 },
      { fillerStyle: 'Ellipsis' }, { fillerStyle: 'delete ', percentStyle: 'word ', v: 2 }, { percentStyle: 'word', v: 2, extra: 'x' }, Object.create(null)];
    for (const raw of junk) {
      const s = readSettings(raw);
      expect(Object.keys(s).sort()).toEqual(['fillerStyle', 'percentStyle']);
      expect(COMBOS).toContainEqual(s);
    }
  });
  it('drops extra keys when storing', () => {
    expect(storedSettings({ percentStyle: 'word', fillerStyle: 'delete', extra: 1 } as unknown as Settings)).toEqual({ percentStyle: 'word', fillerStyle: 'delete', v: 2 });
  });
});

// ---------------------------------------------------------------- KNOWN BUGS / open questions

describe('KNOWN BUGS', () => {
  // OPEN QUESTION (privacy). Notes are only found by a paragraph starting "Otter link". If a reporter
  // renames or deletes that heading, a story check reads the notes as story text.
  it('notes under a renamed heading ("Otter.ai link + Notes") are not read', () => {
    const doc = TEMPLATE(['The show is at 6 p.m.'], []);
    const renamed = makeDoc([INSTRUCTION, 'The show is at 6 p.m.', 'Otter.ai link + Notes', ...SECRET_NOTES]);
    expect(flattenDocument(renamed, { mode: 'story' }).text).toBe(flattenDocument(doc, { mode: 'story' }).text);
  });

  // flatten.ts findStoryRegion: if "Otter link" comes before the instruction line, the region ends
  // before it starts and the story check reads nothing at all (and says nothing).
  it('a template with the notes heading above the instruction line still checks the story', () => {
    const doc = makeDoc([NOTES_HEADING, 'Secret note.', INSTRUCTION, 'The show is at 6pm.']);
    expect(flattenDocument(doc, { mode: 'story' }).text).toBe('The show is at 6pm.\n');
  });
});
