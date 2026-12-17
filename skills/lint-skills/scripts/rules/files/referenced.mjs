import { relative } from 'node:path';

// A Markdown file of the skill that no file of the skill links and SKILL.md does not name.
// A file that only another reference file links is a finding of links/one-level-deep instead.
export function check(skill) {
  const linked = new Set([...skill.files.values()].flatMap(({ links }) => links.map((link) => link.target)));
  return [...skill.files.keys()]
    .filter((file) => file !== skill.skillFile && !skill.referenced(file) && !linked.has(file))
    .map((file) => ({ file, message: `SKILL.md does not reference ${relative(skill.dir, file)}` }));
}
