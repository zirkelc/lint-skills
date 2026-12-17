// The spec recommends fewer than 5,000 tokens for the instructions. Four characters per token is an estimate.
const MAX_TOKENS = 5_000;
const CHARS_PER_TOKEN = 4;

export function check(skill) {
  const tokens = Math.round(skill.lines.slice(skill.frontmatter.end + 1).join('\n').length / CHARS_PER_TOKEN);
  return tokens > MAX_TOKENS ? [{ file: skill.skillFile, message: `the body has about ${tokens} tokens, keep it under ${MAX_TOKENS}` }] : [];
}
