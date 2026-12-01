// The honeycomb board, as an HTML string (no DOM here, so it's easy to test).

import { RULE_INFO } from '../engine/engine';
import type { Category } from '../engine/types';
import { beeSvg, cellSvg, jarSvg } from './art';
import { renderControls } from './controls';
import { isGlowing, masteredCount } from './game';
import type { FlaggedMap, GamePrefs, HiveState, Level } from './types';

export interface CellView { ruleId: string; title: string; category: Category; level: Level; glowing: boolean }
export interface BoardView { cells: CellView[]; mastered: number; total: number; streakDays: number; honey: number; sound: boolean; prefs?: GamePrefs }

export const CATEGORY_ORDER: Category[] = ['Dates', 'Times', 'Numbers', 'Places', 'People', 'Quotes', 'Punctuation', 'Sports', 'Words'];

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function boardView(state: HiveState, flagged: FlaggedMap): BoardView {
  const cells = Object.values(RULE_INFO)
    .map((info) => ({
      ruleId: info.id,
      title: info.title,
      category: info.category,
      level: state.rules[info.id]?.level ?? 0,
      glowing: isGlowing(flagged[info.id], state.rules[info.id]),
    }))
    .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category));
  return {
    cells,
    mastered: masteredCount(state),
    total: cells.length,
    streakDays: state.streak.days,
    honey: state.honey,
    sound: state.sound,
    prefs: state.prefs,
  };
}

export function levelText(level: Level): string {
  if (level === 0) return 'empty';
  if (level === 3) return 'known by heart';
  return `${level} of 3 full`;
}

function cellButton(c: CellView): string {
  const label = `${c.title}: ${levelText(c.level)}${c.glowing ? ', flagged in your drafts' : ''}`;
  return `<button class="cell level-${c.level}${c.glowing ? ' glowing' : ''}" data-rule="${esc(c.ruleId)}" aria-label="${esc(label)}">
    ${cellSvg(c.level, c.glowing)}<span class="cell-title" aria-hidden="true">${esc(c.title)}</span>
  </button>`;
}

export function chips(v: { streakDays: number; honey: number; sound: boolean }): string {
  return `<div class="chips">
    ${v.streakDays ? `<span class="chip hot">🔥 ${v.streakDays}-day streak</span>` : ''}
    <span class="chip" aria-label="${v.honey} honey">🍯 ${v.honey}</span>
    <button class="chip chip-btn" data-act="sound" aria-pressed="${v.sound}" aria-label="Sound ${v.sound ? 'on' : 'off'}">${v.sound ? '🔊' : '🔇'}</button>
  </div>`;
}

export function renderBoard(v: BoardView): string {
  const combs = CATEGORY_ORDER
    .map((cat) => ({ cat, cells: v.cells.filter((c) => c.category === cat) }))
    .filter((g) => g.cells.length)
    .map((g) => `<section class="comb" aria-label="${g.cat}">
      <h2 class="comb-title">${g.cat}</h2>
      <div class="comb-cells">${g.cells.map(cellButton).join('')}</div>
    </section>`)
    .join('');
  const glowing = v.cells.filter((c) => c.glowing).length;
  return `<div class="hero">
      <header class="top">
        <div>
          <h1 class="title">The Hive</h1>
          <p class="sub">Fill every cell to know The B’s style by heart</p>
        </div>
        ${chips(v)}
      </header>
      <aside class="side" aria-label="Your progress">${jarSvg(v.mastered, v.total)}</aside>
      ${renderControls(v.prefs)}
      ${beeSvg('fly fly-1')}
    </div>
    <div class="board">
      <svg class="trails" viewBox="0 0 600 400" preserveAspectRatio="none" aria-hidden="true">
        <path d="M20 380 C120 330 90 250 190 230" /><path d="M590 30 C520 80 560 140 470 160" />
      </svg>
      <p class="board-lead">Or pick a cell to practice one rule.${glowing ? ` <span class="glow-note">Red glow: ${glowing} ${glowing === 1 ? 'rule' : 'rules'} from your drafts</span>` : ''}</p>
      <div class="combs">${combs}</div>
      ${beeSvg('fly fly-2')}${beeSvg('fly fly-3')}
    </div>`;
}
