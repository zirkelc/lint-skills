# Project rules for skills

The rules of this project for skills. /lint-skills applies them in addition to its built-in rules. Save this file as `skill-rules.md` in the root of the repository, in `.agents/` or in `.claude/`.

The rules below are examples. Each example shows a different severity or field. Replace them with the rules of your project.

## Sources

- **Instructions:** the instructions file of the project, `CLAUDE.md` or `AGENTS.md`
- **Style guide:** the writing style guide of the team, `docs/style.md`

## Rules

### acme/internal-links

- **Severity:** error
- **Source:** Instructions (Security)
- **Fix:** Remove the link, or link the public page.

Other teams use the skills outside the company network. A skill has no link to a host of the internal network.

### acme/product-name

- **Severity:** warning
- **Source:** Instructions (Naming)
- **Fix:** Write "AcmeApp".

The product name has one form, so that a search finds each use.

### acme/spelling

- **Source:** Style guide (Spelling)
- **Fix:** Use the American spelling.

The skills use American English. This rule has no severity, so its severity is `warning`.

### acme/tone

- **Severity:** warning
- **Source:** Style guide (Instructions)
- **Fix:** Rewrite the sentence in the imperative.

Each instruction in a skill is in the imperative.

### acme/glossary

- **Severity:** suggestion
- **Source:** Style guide (Glossary)
- **Fix:** Add the term and its meaning to `docs/glossary.md`, and remove the explanation from the skill.

When a skill explains a term of the project that the glossary does not have, suggest to add the term to the glossary. Then each skill can use the term without an explanation.

## Overrides

### body/max-tokens

- **Severity:** off

The skills of this project hold large reference tables in SKILL.md.

### agent/no-dates

- **Severity:** error

### files/table-of-contents

- **Fix:** Add a `## Contents` section with a link to each section at the top of the file.
