// The Copy desk screen: edit a story line by line, then see what you caught.

import { QUIZ_INFO } from '../engine/engine';
import { chips, esc } from './board';
import { buildStory, gradeStory, type LineResult } from './copydesk';
import { localDay } from './game';
import type { HiveApp } from './page';
import { seededRng } from './rng';
import { finishRound } from './session';

export function startCopyDesk(app: HiveApp): void {
  const { root } = app;
  const rng = seededRng(Date.now() >>> 0);
  const lines = buildStory({
    state: app.state, flagged: app.flagged, ruleIds: Object.keys(QUIZ_INFO), rng, settings: app.settings, day: localDay(new Date()),
  });
  const errors = lines.filter((l) => !l.clean).length;
  const changed = new Set<string>();
  const listeners = new AbortController();
  let typed = lines.map((l) => l.text);
  let results: LineResult[] | null = null;

  function lineHtml(i: number): string {
    const r = results?.[i];
    if (!r) return `<li><textarea class="story-line" data-line="${i}" rows="2" spellcheck="false" aria-label="Line ${i + 1}">${esc(typed[i])}</textarea></li>`;
    const line = lines[i];
    const info = QUIZ_INFO[line.rq.targetRule];
    const verdict = r.correct ? (r.clean ? 'Right to leave it alone' : 'Caught it') : r.clean ? 'This line was already right' : 'Missed';
    const hints = [...new Set(r.outcome?.slots.map((s) => s.hint).filter(Boolean) as string[])];
    return `<li class="story-result ${r.correct ? 'right' : 'wrong'}">
      <p class="story-text">${esc(r.correct ? typed[i] : r.expected)}</p>
      <p class="hint-line"><b>${verdict}.</b>${r.clean ? '' : ` ${esc(info.title)}: ${esc(info.why)}`}${r.correct ? '' : ` ${esc(hints.join(' '))}`}</p>
      ${r.correct ? '' : `<p class="hint-line">You had: ${esc(typed[i])}</p>`}
    </li>`;
  }

  function render(honey = 0) {
    const caught = results?.filter((r) => r.correct && !r.clean).length ?? 0;
    root.innerHTML = `<div class="round">
      <header class="top">
        <div>
          <h1 class="title">Copy desk</h1>
          <p class="source">${results ? `You fixed <b>${caught} of ${errors}</b> errors · +${honey} 🍯` : `<b>${errors} lines</b> break our style. The rest are fine, so leave them alone.`}</p>
        </div>
        ${chips({ streakDays: app.state.streak.days, honey: app.state.honey, sound: app.state.sound })}
      </header>
      <ol class="story">${lines.map((_, i) => lineHtml(i)).join('')}</ol>
      <div class="answer-row">
        ${results ? '<button class="play" data-act="next">See your hive 🍯</button>' : '<button class="play" data-act="check">File the story</button>'}
        <button class="link" data-act="quit">Back to the hive</button>
      </div>
    </div>`;
    (root.querySelector<HTMLElement>('textarea') ?? root.querySelector<HTMLElement>('[data-act="next"]'))?.focus();
  }

  function check() {
    typed = lines.map((_, i) => root.querySelector<HTMLTextAreaElement>(`[data-line="${i}"]`)?.value ?? '');
    const now = Date.now();
    const graded = gradeStory(app.state, lines, typed, { day: localDay(new Date(now)), now, settings: app.settings });
    results = graded.results;
    app.state = finishRound(graded.state, localDay(new Date(now)));
    for (const r of results) for (const c of r.outcome?.levelChanges ?? []) if (c.to > c.from) changed.add(c.ruleId);
    app.sounds.play(results.every((r) => r.correct) ? 'full' : 'finish');
    void app.save();
    render(graded.honey);
  }

  root.addEventListener('click', (e) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'check') check();
    else if (act === 'next' || act === 'quit') {
      listeners.abort();
      app.showBoard([...changed]);
    }
  }, { signal: listeners.signal });
  render();
}
