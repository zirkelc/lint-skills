export function check(skill) {
  return ['description', 'when_to_use']
    .map((key) => [key, skill.frontmatter.fields.get(key)])
    .filter(([, field]) => field && /[<>]/.test(field.value))
    .map(([key, field]) => ({ file: skill.skillFile, line: field.line, message: `${key} contains < or >, which the skill listing shows as &lt; and &gt;` }));
}
