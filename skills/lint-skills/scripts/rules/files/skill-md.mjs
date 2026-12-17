import { basename } from 'node:path';

export function check(skill) {
  const name = basename(skill.skillFile);
  return name === 'SKILL.md' ? [] : [{ file: skill.skillFile, message: `the file is named ${name}, not SKILL.md` }];
}
