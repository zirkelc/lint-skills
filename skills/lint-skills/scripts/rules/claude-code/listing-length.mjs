// Claude Code cuts description and when_to_use together after this many characters in the skill listing.
const LISTING_LIMIT = 1_536;

export function check(skill) {
  const { fields } = skill.frontmatter;
  const text = [fields.get('description')?.value, fields.get('when_to_use')?.value].filter(Boolean).join(' ');
  if (text.length <= LISTING_LIMIT) return [];
  return [{ file: skill.skillFile, line: fields.get('description')?.line, message: `description and when_to_use have ${text.length} characters, the listing shows ${LISTING_LIMIT}` }];
}
