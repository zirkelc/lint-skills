import { hasTableOfContents } from '../../lib/markdown.mjs';

// Anthropic: a reference file with more than 100 lines has a table of contents at the top.
const MAX_LINES = 100;

export function check(skill) {
  return [...skill.files]
    .filter(([file, { lines }]) => file !== skill.skillFile && lines.length > MAX_LINES && !hasTableOfContents(lines))
    .map(([file, { lines }]) => ({ file, message: `${lines.length} lines and no table of contents at the top` }));
}
