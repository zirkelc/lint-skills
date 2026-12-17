export function check(skill) {
  const field = skill.frontmatter.fields.get('compatibility');
  if (!field || (field.value !== '' && field.value.length <= 500)) return [];
  return [{ file: skill.skillFile, line: field.line, message: `compatibility has ${field.value.length} characters, it must have 1 to 500` }];
}
