// The spec and Anthropic: keep the body of SKILL.md under 500 lines.
const MAX_LINES = 500;

export function check(skill) {
  const body = skill.lines.length - (skill.frontmatter.end + 1);
  return body >= MAX_LINES ? [{ file: skill.skillFile, message: `the body has ${body} lines, keep it under ${MAX_LINES}` }] : [];
}
