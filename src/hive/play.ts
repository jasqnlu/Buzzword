// The round screen: pick a hex, drag the honey, type the fix, or fill the blanks.

import { RULE_INFO } from '../engine/engine';
import { cellSvg } from './art';
import { chips, esc } from './board';
import { dragChips, place, startPlacement, unplace, type Placement } from './drag';
import { isGlowing, localDay } from './game';
import { setRoundStarter, type HiveApp } from './page';
import { seededRng, shuffle } from './rng';
import { buildRound, type RoundQuestion } from './round';
import { answerQuestion, finishRound, type AnswerOutcome } from './session';

const ASK: Record<RoundQuestion['mode'], string> = {
  pick: 'Pick the one in our style',
  drag: 'Drag the honey into the blanks',
  type: 'Type the fix',
  blanks: 'Fill in the blanks',
};

/** Show doubled spaces so spacing questions can be seen. */
function show(text: string, ruleId: string): string {
  const safe = esc(text);
  return ruleId === 'house.one-space' ? safe.replace(/ {2,}/g, (m) => `<span class="space" aria-label="${m.length} spaces">${'·'.repeat(m.length)}</span>`) : safe;
}

function startRound(app: HiveApp, focusRule?: string) {
  const { root } = app;
  const rng = seededRng(Date.now() >>> 0);
  const round = buildRound({
    state: app.state, flagged: app.flagged, ruleIds: Object.keys(RULE_INFO), rng, settings: app.settings, focusRule, day: localDay(new Date()),
  });
  const flaggedAtStart = new Set(round.filter((q) => isGlowing(app.flagged[q.targetRule], app.state.rules[q.targetRule])).map((q) => q.targetRule));
  const changed = new Set<string>();
  let index = 0;
  let streak = 0;
  let earned = 0;
  let placement: Placement = startPlacement([], 0);
  let armed: string | null = null;
  let outcome: AnswerOutcome | null = null;
  const listeners = new AbortController();

  const rq = () => round[index];

  function sourceLine(q: RoundQuestion): string {
    const title = esc(RULE_INFO[q.targetRule]?.title ?? '');
    if (q.review) return `Review · <b>${title}</b>`;
    if (flaggedAtStart.has(q.targetRule)) return `From your draft · <b>${title}</b>`;
    if (focusRule) return `Practice · <b>${title}</b>`;
    return `<b>${title}</b>`;
  }

  function slotHtml(q: RoundQuestion, i: number): string {
    const slot = q.question.slots[i];
    const result = outcome?.slots[i];
    const mark = result ? (result.correct ? ' right' : ' wrong') : '';
    if (q.mode === 'pick' || q.mode === 'type') return `<mark>${show(slot.wrong, slot.ruleId)}</mark>`;
    if (q.mode === 'blanks') {
      return `<input class="blank${mark}" data-slot="${i}" value="${esc(slot.wrong)}" aria-label="Blank ${i + 1}: fix “${esc(slot.wrong)}”" autocomplete="off" spellcheck="false" ${outcome ? 'disabled' : ''}>`;
    }
    const chip = placement.blanks[i];
    const label = chip ? `Blank ${i + 1}: ${chip}. Activate to take it out.` : `Blank ${i + 1}: empty${armed ? `. Activate to place ${armed}.` : ''}`;
    return `<button class="blank drop${chip ? ' filled' : ''}${armed && !chip ? ' armed' : ''}${mark}" data-act="blank" data-slot="${i}" aria-label="${esc(label)}" ${outcome ? 'disabled' : ''}>${chip ? `<span class="chip-drop" data-chip="${esc(chip)}">${show(chip, slot.ruleId)}</span>` : '&nbsp;'}</button>`;
  }

  function sentence(q: RoundQuestion): string {
    return q.question.parts.map((p) => (typeof p === 'string' ? esc(p) : slotHtml(q, p))).join('');
  }

  function inputArea(q: RoundQuestion): string {
    const slot = q.question.slots[0];
    if (q.mode === 'pick') {
      const choices = shuffle(rng, [slot.answers[0], ...slot.options.slice(0, 2)]);
      return `<div class="hexes" role="group" aria-label="Choices">${choices.map((c) =>
        `<button class="hex" data-act="pick" data-value="${esc(c)}">${cellSvg(0, false)}<span>${show(c, slot.ruleId)}</span></button>`).join('')}</div>`;
    }
    if (q.mode === 'type') {
      return `<label class="qlabel" for="fix">Your fix for “${show(slot.wrong, slot.ruleId)}”</label>
        <input id="fix" class="blank" data-slot="0" value="${esc(slot.wrong)}" autocomplete="off" spellcheck="false">`;
    }
    if (q.mode === 'drag') {
      return `<div class="tray" role="group" aria-label="Honey chips">${placement.tray.map((c) =>
        `<button class="chip-drop${armed === c ? ' armed' : ''}" data-act="chip" data-chip="${esc(c)}" aria-pressed="${armed === c}">${show(c, q.question.slots[0].ruleId)}</button>`).join('')}</div>`;
    }
    return '';
  }

  function feedback(q: RoundQuestion, o: AnswerOutcome): string {
    const info = RULE_INFO[q.targetRule];
    const lines = q.question.slots.map((slot, i) => {
      const r = o.slots[i];
      if (r.correct) return '';
      return `<p class="hint-line">${q.question.slots.length > 1 ? `Blank ${i + 1}: ` : ''}It’s <b>${show(r.expected, slot.ruleId)}</b>${r.expected.endsWith('.') ? '' : '.'}${r.hint ? ` ${esc(r.hint)}` : ''}</p>`;
    }).join('');
    const head = o.correct ? `<b class="ok">Correct!${o.honey ? ` +${o.honey} 🍯` : ''}</b>` : `<b class="no">Not quite.${o.honey ? ` +${o.honey} 🍯 for the blanks you got` : ''}</b>`;
    return `<div class="why feedback" role="status">${head} ${esc(info?.why ?? '')}${lines}</div>`;
  }

  function render() {
    const q = rq();
    const last = index === round.length - 1;
    root.innerHTML = `<div class="round">
      <header class="top">
        <div>
          <h1 class="title">Question ${index + 1} of ${round.length}</h1>
          <p class="source">${sourceLine(q)}</p>
        </div>
        ${chips({ streakDays: app.state.streak.days, honey: app.state.honey, sound: app.state.sound })}
      </header>
      ${streak >= 3 ? `<p class="note">🔥 ${streak} in a row: double honey</p>` : ''}
      <p class="qlabel" style="margin-top:16px">${ASK[q.mode]}</p>
      <div class="question">${sentence(q)}</div>
      ${outcome ? '' : inputArea(q)}
      ${outcome ? feedback(q, outcome) : ''}
      <div class="answer-row">
        ${outcome
          ? `<button class="play" data-act="next">${last ? 'See your hive 🍯' : 'Next ▶'}</button>`
          : q.mode === 'pick' ? '' : `<button class="play" data-act="check" ${q.mode === 'drag' && placement.blanks.includes(null) ? 'disabled' : ''}>Check</button>`}
        <button class="link" data-act="quit">Back to the hive</button>
      </div>
    </div>`;
  }

  function begin() {
    outcome = null;
    armed = null;
    const q = rq();
    placement = q.mode === 'drag' ? startPlacement(dragChips(q, rng), q.question.slots.length) : startPlacement([], 0);
    render();
    const first = root.querySelector<HTMLElement>('input.blank, .hex, .chip-drop');
    first?.focus();
  }

  function values(q: RoundQuestion): string[] {
    if (q.mode === 'drag') return placement.blanks.map((b) => b ?? '');
    return q.question.slots.map((_, i) => root.querySelector<HTMLInputElement>(`input[data-slot="${i}"]`)?.value ?? '');
  }

  function check(vals: string[]) {
    const q = rq();
    const now = Date.now();
    const result = answerQuestion(app.state, q, vals, { day: localDay(new Date(now)), now, inRoundStreak: streak, settings: app.settings });
    app.state = result.state;
    outcome = result.outcome;
    streak = outcome.inRoundStreak;
    earned += outcome.honey;
    app.sounds.play(outcome.correct ? 'correct' : 'wrong');
    if (outcome.correct && streak >= 3) setTimeout(() => app.sounds.play('streak', streak), 350);
    outcome.levelChanges.forEach((c, i) => {
      if (c.to > c.from) {
        changed.add(c.ruleId);
        setTimeout(() => app.sounds.play(c.to === 3 ? 'full' : 'fill'), 600 + i * 250);
      }
    });
    void app.save();
    render();
    if (q.mode === 'pick') {
      const pickedRight = outcome.correct;
      root.querySelectorAll<HTMLElement>('.hex').forEach((h) => h.remove());
      root.querySelector('.question mark')?.classList.add(pickedRight ? 'right' : 'wrong');
    }
    root.querySelector<HTMLElement>('[data-act="next"]')?.focus();
  }

  function finish() {
    listeners.abort();
    app.state = finishRound(app.state, localDay(new Date()));
    void app.save();
    app.sounds.play('finish');
    app.showBoard([...changed]);
    if (earned) root.querySelector('.play-row .note')!.textContent = `Round done: +${earned} 🍯. Play again for more.`;
    root.querySelector<HTMLElement>('[data-act="play"]')?.focus();
  }

  // ---------------------------------------------------------------- input

  root.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!el) return;
    const q = rq();
    switch (el.dataset.act) {
      case 'pick':
        if (!outcome) check([el.dataset.value!]);
        break;
      case 'check':
        if (!outcome) check(values(q));
        break;
      case 'next':
        index += 1;
        if (index >= round.length) finish();
        else begin();
        break;
      case 'quit':
        listeners.abort();
        app.showBoard([...changed]);
        break;
      case 'chip': {
        if (suppressClick) return;
        const chip = el.dataset.chip!;
        armed = armed === chip ? null : chip;
        if (armed) app.sounds.play('pickup');
        render();
        root.querySelector<HTMLElement>(`.tray [data-chip="${CSS.escape(chip)}"]`)?.focus();
        break;
      }
      case 'blank': {
        if (suppressClick || outcome) return;
        const slot = Number(el.dataset.slot);
        if (armed) {
          placement = place(placement, armed, slot);
          armed = null;
          app.sounds.play('drop');
        } else if (placement.blanks[slot] !== null) {
          placement = unplace(placement, slot);
        }
        render();
        (root.querySelector<HTMLElement>('.tray .chip-drop') ?? root.querySelector<HTMLElement>('[data-act="check"]'))?.focus();
        break;
      }
    }
  }, { signal: listeners.signal });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.target as HTMLElement).matches('input.blank') && !outcome) {
      e.preventDefault();
      check(values(rq()));
    }
  }, { signal: listeners.signal });

  // Drag with a mouse, pen or finger. A press without movement is a click (arm the chip).
  let drag: { chip: string; from: number | null; x: number; y: number; ghost?: HTMLElement } | null = null;
  let suppressClick = false;
  root.addEventListener('pointerdown', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.chip-drop');
    if (!el || outcome || rq().mode !== 'drag') return;
    const from = el.closest<HTMLElement>('.blank')?.dataset.slot;
    drag = { chip: el.dataset.chip!, from: from === undefined ? null : Number(from), x: e.clientX, y: e.clientY };
    suppressClick = false;
  }, { signal: listeners.signal });
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      const ghost = document.createElement('span');
      ghost.className = 'chip-drop dragging';
      ghost.textContent = drag.chip;
      document.body.appendChild(ghost);
      drag.ghost = ghost;
      app.sounds.play('pickup');
    }
    drag.ghost.style.left = `${e.clientX - drag.ghost.offsetWidth / 2}px`;
    drag.ghost.style.top = `${e.clientY - drag.ghost.offsetHeight / 2}px`;
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.blank.drop');
    root.querySelectorAll('.blank.drop').forEach((b) => b.classList.toggle('armed', b === over));
  }, { signal: listeners.signal });
  window.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.ghost) return; // a click: handled by the click listener
    d.ghost.remove();
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.blank.drop');
    if (target) {
      placement = place(placement, d.chip, Number(target.dataset.slot));
      app.sounds.play('drop');
    } else if (d.from !== null) {
      placement = unplace(placement, d.from);
    }
    armed = null;
    render();
  }, { signal: listeners.signal });
  window.addEventListener('pointercancel', () => {
    drag?.ghost?.remove();
    drag = null;
  }, { signal: listeners.signal });

  begin();
}

setRoundStarter(startRound);
