export function check(skill) {
  return [...skill.files].flatMap(([file, { links }]) =>
    links.filter((link) => link.backslash).map((link) => ({ file, line: link.line, message: `the link target "${link.href}" has a backslash` })),
  );
}
