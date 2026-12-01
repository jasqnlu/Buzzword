// Drawings for the Hive: glossy honey cells, the honey jar and the bees.
// Cell shapes follow the approved mockup (hive-look-v2). Ids start with "hv-"
// so they never clash with the mascot's own ids.

import { MASCOT_SVG } from '../sidebar/mascot';
import type { Level } from './types';

const HEX = '50,3 97,30 97,85 50,112 3,85 3,30';

/** Put once in the page: shapes the cells reuse with <use>. */
export const CELL_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <defs>
    <clipPath id="hv-hexclip"><polygon points="${HEX}"/></clipPath>
    <g id="hv-gloss">
      <path d="M17 70 Q19 88 38 97" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="47" cy="99" rx="5" ry="2.6" fill="#fff" fill-opacity=".6"/>
      <ellipse cx="58" cy="100" rx="3" ry="2" fill="#fff" fill-opacity=".6"/>
    </g>
    <g id="hv-empty">
      <polygon points="${HEX}" fill="#fff3c4" stroke="#c08a1e" stroke-width="5" stroke-linejoin="round"/>
      <polygon points="50,14 87,35 87,80 50,101 13,80 13,35" fill="none" stroke="#f6e3a3" stroke-width="2"/>
    </g>
    <g id="hv-fill1">
      <use href="#hv-empty"/>
      <g clip-path="url(#hv-hexclip)"><rect class="honey-level" x="0" y="78" width="100" height="40" fill="#f59e0b"/><path d="M0 78 Q25 72 50 78 T100 78 V84 H0 Z" fill="#fbb424"/></g>
      <polygon points="${HEX}" fill="none" stroke="#fbd65a" stroke-width="5" stroke-linejoin="round"/>
    </g>
    <g id="hv-fill2">
      <use href="#hv-empty"/>
      <g clip-path="url(#hv-hexclip)"><rect x="0" y="45" width="100" height="72" fill="#f59e0b"/><path d="M0 45 Q25 39 50 45 T100 45 V52 H0 Z" fill="#fbb424"/></g>
      <use href="#hv-gloss"/>
      <polygon points="${HEX}" fill="none" stroke="#fbd65a" stroke-width="5" stroke-linejoin="round"/>
    </g>
    <g id="hv-full">
      <polygon points="${HEX}" fill="#f59e0b" stroke="#fbd65a" stroke-width="5" stroke-linejoin="round"/>
      <ellipse cx="50" cy="52" rx="37" ry="31" fill="#fbb424"/>
      <use href="#hv-gloss"/>
    </g>
  </defs>
</svg>`;

const SHAPE: Record<Level, string> = { 0: 'empty', 1: 'fill1', 2: 'fill2', 3: 'full' };

export function cellSvg(level: Level, glowing: boolean): string {
  return `<svg class="cell-art${glowing ? ' is-glowing' : ''}" viewBox="-4 -4 108 123" aria-hidden="true" focusable="false"><use href="#hv-${SHAPE[level]}"/></svg>`;
}

export function jarSvg(mastered: number, total: number): string {
  const share = total ? Math.min(1, mastered / total) : 0;
  const top = Math.round(158 - 132 * share); // honey line: 158 = empty, 26 = full
  return `<svg class="jar" viewBox="0 0 110 166" role="img" aria-label="Honey jar: ${mastered} of ${total} rules known by heart">
  <defs><clipPath id="hv-jarclip"><path d="M12 26 Q12 22 18 22 H92 Q98 22 98 26 V150 Q98 160 88 160 H22 Q12 160 12 150 Z"/></clipPath></defs>
  <rect x="18" y="0" width="74" height="16" rx="5" fill="#e0262d" stroke="#2b1d00" stroke-width="2.5"/>
  <rect x="12" y="14" width="86" height="8" rx="3" fill="#b81d23" stroke="#2b1d00" stroke-width="2"/>
  <path d="M10 26 Q10 20 18 20 H92 Q100 20 100 26 V150 Q100 162 88 162 H22 Q10 162 10 150 Z" fill="#fffaf0" fill-opacity=".7" stroke="#2b1d00" stroke-width="2.5"/>
  <g clip-path="url(#hv-jarclip)">
    <rect class="jar-honey" x="0" y="${top}" width="110" height="${170 - top}" fill="#f59e0b"/>
    <path d="M0 ${top} Q27 ${top - 8} 55 ${top} T110 ${top} V${top + 8} H0 Z" fill="#fbb424"/>
  </g>
  <path d="M30 22 C30 34 26 40 30 44 C34 40 32 34 34 22 Z" fill="#f59e0b"/>
  <circle cx="55" cy="74" r="26" fill="#fff" stroke="#2b1d00" stroke-width="2"/>
  <text x="55" y="74" font-size="13" font-weight="800" text-anchor="middle" fill="#2b1d00">${mastered}/${total}</text>
  <text x="55" y="86" font-size="7.5" font-weight="700" text-anchor="middle" fill="#6b4e00">BY HEART</text>
  <path d="M22 40 V140" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round"/>
</svg>`;
}

/** Buzz, happy, as decoration (hidden from screen readers). */
export function beeSvg(extraClass = ''): string {
  return MASCOT_SVG
    .replace('<svg class="bee"', `<svg class="bee is-ready ${extraClass}"`.trimEnd())
    .replace(/role="img" aria-labelledby="bee-title"/, 'aria-hidden="true" focusable="false"')
    .replace(/<title[^>]*>.*?<\/title>/, '');
}
