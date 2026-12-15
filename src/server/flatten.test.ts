// Regression tests for flatten.ts: re-checks with pending suggestions and template scoping.
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../engine/types';
import { countWords, findStoryRegion, flattenDocument, isNotesHeading, textAt, type DocsDocument, type DocsStructuralElement } from './flatten';
import { EMPTY_STORE, finishCheck, planCheck } from './plan';

type Run = string | { text: string; ins?: string; del?: string };

function makeDoc(items: Array<string | Run[]>): DocsDocument {
  let index = 1;
  const content: DocsStructuralElement[] = items.map((item) => {
    const runs = typeof item === 'string' ? [`${item}\n`] : item;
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
  });
  return { documentId: 'd', revisionId: 'r', body: { content } };
}

const INSTRUCTION = 'Write your article here, do not indent and press enter instead.';
const SECRET = ['https://otter.ai/u/abc123', 'Source: Maya Brooks, cell 650-555-0134', 'Called at 3:00 PM; off the record, um, the advisor quit.'];
const plan = (doc: DocsDocument, store = EMPTY_STORE) => planCheck(doc, { mode: 'story', settings: DEFAULT_SETTINGS, store });
const ruleIds = (p: ReturnType<typeof plan>) => [...p.toSuggest, ...p.flags].map((c) => c.ruleId);

describe('re-check with pending suggestions', () => {
  it('a pending time fix does not make the time before it look like it lacks a.m. or p.m.', () => {
    const before = makeDoc([INSTRUCTION, 'The fair runs from 3:30 to 4pm, and tickets are free.', 'Otter link']);
    const first = plan(before);
    expect(first.toSuggest.map((c) => c.original)).toEqual(['4pm']);
    expect(ruleIds(first)).not.toContain('ap.time-no-ampm');
    const { store } = finishCheck(first, [['s.1']], 'story', new Date(0));

    // Docs now holds the suggestion: "4pm" struck, "4 p.m." inserted.
    const after = makeDoc([
      INSTRUCTION,
      ['The fair runs from 3:30 to ', { text: '4pm', del: 's.1' }, { text: '4 p.m.', ins: 's.1' }, ', and tickets are free.\n'],
      'Otter link',
    ]);
    const second = plan(after, store);
    expect(ruleIds(second)).toEqual([]);
    expect(second.pendingEarlier).toBe(1);
    // The word count reads the story as it will read with the fix, not with holes in it.
    expect(second.wordCount).toBe(countWords('The fair runs from 3:30 to 4 p.m., and tickets are free.'));
    // Before the fix the pending words were dropped from the count.
    expect(second.wordCount).toBe(12);
    expect(first.wordCount).toBe(11); // "4pm" becomes "4 p.m.": one more word, as Docs counts it
  });

  it('a fix that would touch pending text is a card with no document position', () => {
    const doc = makeDoc([INSTRUCTION, ['It ends at 6', { text: 'pm', ins: 's.1' }, ' today.\n']]);
    const p = plan(doc);
    expect(p.toSuggest).toEqual([]);
    const card = p.flags.find((c) => c.ruleId === 'ap.times');
    expect(card?.docStart).toBeUndefined();
  });

  it('suggestions after a pending one still land on their own text', () => {
    const doc = makeDoc([INSTRUCTION, ['We ', { text: 'went', del: 's.1' }, { text: 'walked', ins: 's.1' }, ' at 6pm and paid 5 dollars.\n']]);
    const p = plan(doc);
    expect(p.toSuggest.map((c) => c.original)).toEqual(['6pm', '5 dollars']);
    for (const c of p.toSuggest) expect(textAt(doc, c.docStart!, c.docEnd!)).toBe(c.original);
  });

  it('counts p.m. and U.S. as one word each', () => {
    expect(countWords('At 4 p.m. the U.S. team won.')).toBe(7);
    expect(countWords('From 3:30 to 4 p.m., 1,000 fans came.')).toBe(8);
  });
});

describe('template scoping', () => {
  it('notes above the instruction line are left out and the story below is still checked', () => {
    const doc = makeDoc(['Otter link + Notes', ...SECRET, INSTRUCTION, 'The show is at 6pm.']);
    const flat = flattenDocument(doc, { mode: 'story' });
    expect(flat.text).toBe('The show is at 6pm.\n');
    expect(flat.foundTemplate).toBe(true);
  });

  it('notes above the instruction line and again below the story are both left out', () => {
    const doc = makeDoc(['Otter link', ...SECRET, INSTRUCTION, 'The show is at 6pm.', 'Notes', ...SECRET]);
    expect(flattenDocument(doc, { mode: 'story' }).text).toBe('The show is at 6pm.\n');
  });

  it.each(['Otter link', 'otter link + notes', 'Otter.ai link', 'Otter.ai Link + Notes', 'OTTER NOTES', 'Notes', 'Notes:', 'Reporter’s notes', 'Sources', 'Sources + notes', 'Transcript', 'Otter link: https://otter.ai/u/xyz', 'https://otter.ai/u/abc'])(
    'a notes heading "%s" after the story keeps the notes out',
    (heading) => {
      const doc = makeDoc([INSTRUCTION, 'The show is at 6pm.', heading, ...SECRET]);
      const flat = flattenDocument(doc, { mode: 'story' });
      expect(flat.text).toBe('The show is at 6pm.\n');
      for (const secret of ['650-555', 'otter.ai', 'off the record']) expect(flat.text).not.toContain(secret);
    },
  );

  it('ordinary story sentences are not mistaken for notes headings', () => {
    for (const t of [
      'Notes from the band director filled three pages, and the students read every one of them aloud.',
      'Otters at the zoo drew a crowd.',
      'Sources of funding for the trip included a bake sale and a car wash.',
      'The team won.',
    ]) expect(isNotesHeading(t)).toBe(false);
  });

  it('an empty story (instruction line with nothing below it) reads nothing', () => {
    const doc = makeDoc(['Otter link', ...SECRET, INSTRUCTION]);
    const flat = flattenDocument(doc, { mode: 'story' });
    expect(flat.text.trim()).toBe('');
    expect(plan(doc).wordCount).toBe(0);
    const region = findStoryRegion(doc);
    expect(region.end).toBeGreaterThanOrEqual(region.start);
  });
});
