import { realpathSync } from 'node:fs';
import { relative } from 'node:path';

// Another skill in the skill roots with the same name. Two skill roots can hold skills with the same name.
export function check(skill, context) {
  const field = skill.frontmatter.fields.get('name');
  if (!field?.value) return [];
  const dir = realpathSync(skill.dir);
  return context.skills
    .filter((other) => other.name === field.value && other.dir !== dir)
    .map((other) => ({ file: skill.skillFile, line: field.line, message: `${relative(process.cwd(), other.dir)} also has the name "${field.value}"` }));
}
