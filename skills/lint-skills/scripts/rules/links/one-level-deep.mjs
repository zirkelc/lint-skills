import { relative } from 'node:path';

// A Markdown file of the skill that a reference file links, but SKILL.md does not reference.
export function check(skill) {
  const findings = [];
  for (const [file, { links }] of skill.files) {
    if (file === skill.skillFile) continue;
    for (const { line, target } of links) {
      const local = target?.startsWith(skill.dir + '/') && target.endsWith('.md');
      if (local && target !== file && target !== skill.skillFile && !skill.referenced(target)) {
        findings.push({ file, line, message: `${relative(skill.dir, target)} is two levels deep from SKILL.md` });
      }
    }
  }
  return findings;
}
