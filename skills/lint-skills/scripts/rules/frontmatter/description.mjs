export function check(skill) {
  if (skill.frontmatter.error) return [];
  const field = skill.frontmatter.fields.get('description');
  if (!field || field.value === '') return [{ file: skill.skillFile, message: 'description is missing' }];
  const at = (message) => ({ file: skill.skillFile, line: field.line, message });
  const findings = [];
  if (field.value.length > 1024) findings.push(at(`description has ${field.value.length} characters, the maximum is 1024`));
  if (/<\/?[A-Za-z][^<>]*>/.test(field.value)) findings.push(at('description contains an XML tag'));
  return findings;
}
