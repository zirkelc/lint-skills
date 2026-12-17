export function check(skill) {
  return skill.frontmatter.error ? [{ file: skill.skillFile, message: skill.frontmatter.error }] : [];
}
