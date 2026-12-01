import type { MarkedStory } from './fixtures/stories';
import type { Issue } from './types';

export interface Score {
  /** Alerts on text that isn't marked as a mistake. */
  wrongAlerts: string[];
  /** Marked mistakes that nothing flagged. */
  misses: string[];
  /** Automatic suggestions on text that isn't marked as a mistake. */
  wrongSuggestions: string[];
}

/** Compare what check reports with the mistakes marked by hand. */
export function score(stories: MarkedStory[], check: (text: string) => Issue[]): Score {
  const result: Score = { wrongAlerts: [], misses: [], wrongSuggestions: [] };
  for (const { title, text, mistakes } of stories) {
    const issues = check(text);
    const marks = mistakes.map((m, i) => {
      const start = nthIndex(text, m.phrase, m.nth ?? 1);
      // The title is in the error, never the story text: held stories stay unseen.
      if (start < 0) throw new Error(`${title}: mark ${i + 1} is not in the story`);
      return { ...m, start, end: start + m.phrase.length };
    });
    const matches = (issue: Issue, mark: (typeof marks)[number]) =>
      issue.ruleId === mark.ruleId && issue.start < mark.end && mark.start < issue.end;

    for (const issue of issues) {
      if (marks.some((mark) => matches(issue, mark))) continue;
      (issue.safe ? result.wrongSuggestions : result.wrongAlerts).push(`${title}: ${issue.ruleId} "${issue.original}"`);
    }
    for (const mark of marks) {
      if (!issues.some((issue) => matches(issue, mark))) result.misses.push(`${title}: ${mark.ruleId} "${mark.phrase}"`);
    }
  }
  return result;
}

function nthIndex(text: string, phrase: string, nth: number): number {
  let at = -1;
  for (let i = 0; i < nth; i++) {
    at = text.indexOf(phrase, at + 1);
    if (at < 0) return -1;
  }
  return at;
}
