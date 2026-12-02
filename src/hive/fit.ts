// Keeps words inside their hexagon: shrink the text until nothing sticks out.

const MIN_PX = 9;

/** Does any word stick out of its box? */
const spills = (el: HTMLElement) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;

export function fitText(root: ParentNode): void {
  for (const el of root.querySelectorAll<HTMLElement>('.hex-text, .cell-title')) {
    el.style.fontSize = '';
    let px = parseFloat(getComputedStyle(el).fontSize);
    while (spills(el) && px > MIN_PX) el.style.fontSize = `${(px -= 0.5)}px`;
  }
}

/** The longest run of letters that can't wrap. Spaces and hyphens can. */
export function longestWord(text: string): number {
  return Math.max(0, ...text.split(/[\s-]+/).map((w) => w.length));
}

/** Fit again once the fonts arrive and whenever the window changes size. */
export function keepFitting(root: ParentNode): void {
  void document.fonts?.ready.then(() => fitText(root));
  window.addEventListener('resize', () => fitText(root));
}
