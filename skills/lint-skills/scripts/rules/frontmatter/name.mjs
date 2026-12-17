import { basename } from 'node:path';

export function check(skill) {
  if (skill.frontmatter.error) return [];
  const field = skill.frontmatter.fields.get('name');
  if (!field || field.value === '') return [{ file: skill.skillFile, message: 'name is missing' }];
  const name = field.value;
  const at = (message) => ({ file: skill.skillFile, line: field.line, message });
  const findings = [];
  if (name.length > 64) findings.push(at(`name has ${name.length} characters, the maximum is 64`));
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
    findings.push(at(`name "${name}" may only contain a-z, 0-9 and single hyphens, and must not start or end with a hyphen`));
  }
  if (name !== basename(skill.dir)) findings.push(at(`name "${name}" does not match the directory name "${basename(skill.dir)}"`));
  if (/anthropic|claude/.test(name)) findings.push(at(`name "${name}" contains a reserved word (anthropic, claude)`));
  return findings;
}
