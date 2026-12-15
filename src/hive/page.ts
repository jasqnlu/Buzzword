// The Hive page (hive.html): loads progress, draws the board, and runs rounds.

import { QUIZ_INFO } from '../engine/engine';
import { DEFAULT_SETTINGS, type Settings } from '../engine/types';
import { CELL_DEFS } from './art';
import { boardView, esc, levelText, renderBoard } from './board';
import { fitText, keepFitting } from './fit';
import { mergeStates } from './game';
import { createSounds } from './sound';
import { chromeSync, loadHive, localKV, saveHive, type KeyValue } from './store';
import { changePrefs, renderControls } from './controls';
import { DEFAULT_PREFS, type FlaggedMap, type GamePrefs, type HiveState } from './types';

export interface HiveApp {
  root: HTMLElement;
  kv: KeyValue;
  state: HiveState;
  flagged: FlaggedMap;
  settings: Settings;
  sounds: ReturnType<typeof createSounds>;
  /** Save progress; shows a note if storage fails, and keeps going. */
  save(): Promise<void>;
  showBoard(changed?: string[]): void;
}

type StartRound = (app: HiveApp, focusRule?: string, prefs?: GamePrefs) => void;
let startRound: StartRound = () => undefined;
/** play.ts plugs the round screen in here. */
export function setRoundStarter(fn: StartRound) { startRound = fn; }

const ruleIds = Object.keys(QUIZ_INFO);
const hasChromeStorage = typeof chrome !== 'undefined' && !!chrome.storage?.sync;

export async function boot(root: HTMLElement): Promise<void> {
  const kv = hasChromeStorage ? chromeSync : localKV();
  const loaded = await loadHive(kv, ruleIds).catch(() => null);
  const app: HiveApp = {
    root,
    kv,
    state: loaded?.state ?? (await import('./game')).emptyState(),
    flagged: loaded?.flagged ?? {},
    settings: loaded?.settings ?? { ...DEFAULT_SETTINGS },
    sounds: createSounds(loaded?.state.sound ?? true),
    async save() {
      try {
        const saved = await saveHive(kv, app.state, ruleIds);
        app.state = mergeStates(saved, app.state); // keep anything answered while the save was running
        root.querySelector('.save-note')?.remove();
      } catch {
        if (!root.querySelector('.save-note')) {
          root.insertAdjacentHTML('afterbegin', '<p class="save-note" role="status">Progress not saved. Chrome storage is full or unavailable.</p>');
        }
      }
    },
    showBoard(changed = []) {
      root.innerHTML = renderBoard(boardView(app.state, app.flagged));
      fitText(root);
      for (const id of changed) root.querySelector(`[data-rule="${CSS.escape(id)}"]`)?.classList.add('just-filled');
      if (changed.length) root.querySelector('.fly-1')?.classList.add('is-celebrating');
    },
  };

  document.body.insertAdjacentHTML('afterbegin', CELL_DEFS);
  keepFitting(root);
  root.addEventListener('click', (event) => {
    const el = (event.target as HTMLElement).closest<HTMLElement>('[data-act], [data-rule]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'sound') {
      app.state = { ...app.state, sound: !app.state.sound };
      app.sounds.setEnabled(app.state.sound);
      el.setAttribute('aria-pressed', String(app.state.sound));
      el.setAttribute('aria-label', `Sound ${app.state.sound ? 'on' : 'off'}`);
      el.textContent = app.state.sound ? '🔊' : '🔇';
      app.sounds.play('drop');
      void app.save();
    } else if (act === 'play') {
      startRound(app, undefined, app.state.prefs ?? DEFAULT_PREFS);
    } else if (act === 'practice') {
      closeSheet(false);
      startRound(app, el.dataset.target);
    } else if (act === 'close-sheet') {
      closeSheet();
    } else if (el.dataset.rule && el.classList.contains('cell')) {
      openSheet(el.dataset.rule);
    }
  });
  root.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    const setup = input.closest('.setup');
    if (!setup) return;
    app.state = { ...app.state, prefs: changePrefs(app.state.prefs ?? DEFAULT_PREFS, input.name, input.value) };
    setup.outerHTML = renderControls(app.state.prefs);
    root.querySelector<HTMLElement>(`.setup input[name="${input.name}"][value="${CSS.escape(input.value)}"]`)?.focus();
    void app.save();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.querySelector('.sheet')) closeSheet(); });

  /** The rule whose cell opened the sheet, so closing it puts focus back on that cell. */
  let sheetRule: string | null = null;

  function openSheet(ruleId: string) {
    const info = QUIZ_INFO[ruleId];
    if (!info) return;
    closeSheet(false);
    sheetRule = ruleId;
    const level = app.state.rules[ruleId]?.level ?? 0;
    root.insertAdjacentHTML('beforeend', `<div class="sheet-backdrop" data-act="close-sheet"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <p class="qlabel">${esc(info.category)} · ${info.pack === 'ap' ? 'AP' : 'The B'}</p>
        <h2 id="sheet-title">${esc(info.title)}</h2>
        <p>${esc(info.reason)}</p>
        <p class="why">${esc(info.why)}</p>
        <p class="note">This cell is ${levelText(level)}.</p>
        <div class="sheet-actions">
          <button class="play" data-act="practice" data-target="${esc(ruleId)}">Practice this one 🐝</button>
          <button class="link" data-act="close-sheet">Close</button>
        </div>
      </div>`);
    root.querySelector<HTMLElement>('.sheet .play')?.focus();
  }
  /** Close the rule sheet; unless a round is about to replace the board, focus returns to the cell that opened it. */
  function closeSheet(restoreFocus = true) {
    const wasOpen = !!root.querySelector('.sheet');
    root.querySelectorAll('.sheet, .sheet-backdrop').forEach((n) => n.remove());
    const rule = sheetRule;
    sheetRule = null;
    if (wasOpen && restoreFocus && rule) root.querySelector<HTMLElement>(`.cell[data-rule="${CSS.escape(rule)}"]`)?.focus();
  }

  const focus = new URLSearchParams(location.search).get('rule');
  if (focus && QUIZ_INFO[focus]) startRound(app, focus);
  else app.showBoard();
}
