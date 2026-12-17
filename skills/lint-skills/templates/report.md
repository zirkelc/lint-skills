# Skill lint: [mode]

[n] skills, [e] errors, [w] warnings, [s] suggestions. Base: [ref, in diff mode only]. Rules file: [path or none]. Harness: [name].

## [skill] ([e] errors, [w] warnings, [s] suggestions)

| # | Severity | Rule | Where | Finding | Fix |
|---|---|---|---|---|---|
| [n] | error | [rule] | [file:line, relative to the skill directory] | [one sentence] | [the exact new text, or "none:" and the reason] |
| [n] | suggestion | [rule] | [file:line, relative to the skill directory] | [one sentence] | [the target file and its section, then the exact new text] |

## Skills without findings

[skill], [skill]

## Count per rule

| Rule | Findings |
|---|---|
| [rule] | [n] |

## Next steps

- Pick the fixes by number, for example "fix 1, 3 and 5".
- Name a rule to turn it off for this project, or to change its severity or its fix. The change goes into `## Overrides` of [the rules file, or a new `skill-rules.md`].
