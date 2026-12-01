import { buildStoryMap, type StoryMap } from './story';
import { textHelpers } from './text';
import type { TextContext } from './types';

export { findQuoteSpans } from './text';

export interface ContextOptions {
  story?: StoryMap;
  storyOffset?: number;
  names?: boolean;
}

export function createContext(text: string, options: ContextOptions = {}): TextContext {
  const { story = buildStoryMap(text), storyOffset = 0, names = true } = options;

  const endsSentence = (end: number): boolean => {
    const rest = text.slice(end);
    return /^(\s*\n|\s*$|[”"’)]*\s+[A-Z“"])/.test(rest);
  };

  return { ...textHelpers(text), endsSentence, story, storyOffset, names };
}
