export function check(skill) {
  const findings = [];
  for (const [file, { links }] of skill.files) {
    for (const link of links) {
      if (link.invalid) findings.push({ file, line: link.line, message: `link target "${link.path}" is not a valid URL path` });
      if (link.missing) findings.push({ file, line: link.line, message: `link target "${link.path}" does not exist` });
      if (link.missingAnchor !== undefined) {
        findings.push({ file, line: link.line, message: `anchor "#${link.missingAnchor}" does not exist in ${link.targetName}` });
      }
    }
  }
  return findings;
}
