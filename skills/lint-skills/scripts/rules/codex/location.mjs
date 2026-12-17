import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

// A skill in .claude/skills that the .agents/skills directory next to it does not contain. A directory or a link with
// the same name counts, and so does a link with another name to the skill.
export function check(skill) {
  const root = dirname(skill.dir);
  if (basename(root) !== 'skills' || basename(dirname(root)) !== '.claude') return [];
  const agentsRoot = join(dirname(dirname(root)), '.agents', 'skills');
  const dir = realpathSync(skill.dir);
  const contained =
    existsSync(join(agentsRoot, basename(skill.dir))) ||
    (existsSync(agentsRoot) && readdirSync(agentsRoot).some((name) => realTarget(join(agentsRoot, name)) === dir));
  if (contained) return [];
  return [{ file: skill.skillFile, line: 1, message: `Codex does not read .claude/skills, and .agents/skills does not contain ${basename(skill.dir)}` }];
}

// The real path of an entry, or undefined for a link whose target does not exist.
function realTarget(path) {
  try {
    return realpathSync(path);
  } catch {
    return undefined;
  }
}
