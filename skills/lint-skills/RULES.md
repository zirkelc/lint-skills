# Rules

The built-in rules of /lint-skills. Each rule has a severity, a fix and a source. The severities are `error`, `warning`, `suggestion` and `off`. The default severity is `error` when the source says "must" or when the error stops an agent from loading a file, and `warning` when the source says "should". A `suggestion` is for a skill that is correct, but where a change in another file makes the instructions better, for example in the instructions file of the project. A project rules file can change the severity and the fix of each rule in its `## Overrides` section. "Project rules" in [SKILL.md](SKILL.md) describes the project rules file. Keep this file free of project rules, so that other projects can use the skill.

The script checks each rule outside "Agent rules" with the module `scripts/rules/<prefix>/<name>.mjs`, and reads the severity and the fix of the rule from this file. These script rules are deterministic. The same files give the same findings on each run.

## Contents

- [Sources](#sources)
- [Core rules](#core-rules)
- [Harness rules](#harness-rules)
- [Agent rules](#agent-rules)

## Sources

- **Spec:** the Agent Skills specification, https://agentskills.io/specification
- **Anthropic:** Skill authoring best practices, https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
- **Claude Code:** Claude Code skills, https://code.claude.com/docs/en/skills
- **Claude Code memory:** Claude Code memory and CLAUDE.md files, https://code.claude.com/docs/en/memory
- **Codex:** Codex skills, https://developers.openai.com/codex/skills
- **pi:** pi skills, https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/skills.md

## Core rules

These rules apply to each agent.

### files/skill-md

- **Severity:** error
- **Source:** Spec (must)
- **Fix:** Rename the file to `SKILL.md`, in uppercase.

The name of the skill file is `SKILL.md`.

### frontmatter/present

- **Severity:** error
- **Source:** Spec (must), Claude Code
- **Fix:** Start the file with a `---` line, the YAML fields and a closing `---` line.

SKILL.md starts with a YAML frontmatter block between two `---` lines.

### frontmatter/name

- **Severity:** error
- **Source:** Spec (must), Anthropic (must)
- **Fix:** Use the directory name, in lowercase letters, numbers and single hyphens, without "anthropic" or "claude".

`name` exists, has 1 to 64 characters, contains only `a-z`, `0-9` and hyphens, does not start or end with a hyphen, has no `--`, and matches the directory name. It does not contain "anthropic" or "claude". Claude Code does not enforce these rules, but the spec, claude.ai and the Claude API do.

### frontmatter/description

- **Severity:** error
- **Source:** Spec (must), Anthropic (must)
- **Fix:** Write 1 to 1024 characters, and use square brackets instead of angle brackets.

`description` exists, has 1 to 1024 characters and contains no XML tags.

### frontmatter/compatibility

- **Severity:** error
- **Source:** Spec (must)
- **Fix:** Write 1 to 500 characters, or remove the key.

`compatibility`, if it exists, has 1 to 500 characters.

### frontmatter/unique-name

- **Severity:** warning
- **Source:** Codex (Where Codex loads local skills), pi (Write portable frontmatter)
- **Fix:** Give the skill a name that no other skill has, and use it as the directory name.

No two skills in the skill directories have the same `name`. Two skill directories, for example `.claude/skills` and `.agents/skills`, can hold skills with the same name. Codex then shows both skills, and pi loads only the first one.

### frontmatter/known-keys

- **Severity:** warning
- **Source:** Spec, Claude Code
- **Fix:** Correct the spelling of the key, or remove it.

Each frontmatter key is a key of the spec or of a known harness. An agent ignores an unknown key, so a key with a typo does nothing and gives no error.

### body/max-lines

- **Severity:** warning
- **Source:** Spec (should), Anthropic (should)
- **Fix:** Move detailed reference material to a separate file, and link it from SKILL.md.

The body of SKILL.md has fewer than 500 lines.

### body/max-tokens

- **Severity:** warning
- **Source:** Spec (should)
- **Fix:** Move detailed reference material to a separate file, and link it from SKILL.md.

The body of SKILL.md has fewer than about 5,000 tokens. The script estimates the tokens as the characters divided by 4.

### links/resolve

- **Severity:** error
- **Source:** Spec (file references)
- **Fix:** Correct the path or the anchor, or remove the link.

Each relative link, reference definition and anchor resolves. An agent cannot follow a link that does not resolve.

### links/one-level-deep

- **Severity:** warning
- **Source:** Spec (should), Anthropic (should)
- **Fix:** Link the file from SKILL.md, or name its path there.

SKILL.md references each Markdown file of the skill that another reference file links. A link or the relative path as text counts.

### links/forward-slashes

- **Severity:** warning
- **Source:** Anthropic (should)
- **Fix:** Replace each backslash in the path with a forward slash.

Link targets use forward slashes.

### files/referenced

- **Severity:** warning
- **Source:** Anthropic (should), Claude Code
- **Fix:** Link the file from SKILL.md and say when to read it, or remove the file.

SKILL.md references each Markdown file of the skill.

### files/table-of-contents

- **Severity:** warning
- **Source:** Anthropic (should)
- **Fix:** Add a list of links to the sections at the top of the file.

A reference file with more than 100 lines has a table of contents at the top.

## Harness rules

The script applies the rules of the harness that runs it. The harness is `claude-code` when the environment variable `CLAUDECODE` is `1`, `codex` when `CODEX_THREAD_ID` is set, else none. `--harness` sets it.

### claude-code/listing-length

- **Severity:** warning
- **Source:** Claude Code
- **Fix:** Shorten the text, and put the main use case first.

`description` and `when_to_use` together have 1,536 characters or fewer. The skill listing cuts the text after that.

### claude-code/angle-brackets

- **Severity:** warning
- **Source:** Claude Code
- **Fix:** Use square brackets for a placeholder.

`description` and `when_to_use` contain no `<` or `>`. The skill listing shows them as `&lt;` and `&gt;`.

### codex/location

- **Severity:** warning
- **Source:** Codex (Where Codex loads local skills)
- **Fix:** Move the skill to `.agents/skills`, or make `.agents/skills` a symbolic link to `.claude/skills`.

Codex reads skills from `.agents/skills`, not from `.claude/skills`. A skill in `.claude/skills` is available in Codex only when `.agents/skills` contains it as a directory or a symbolic link.

### codex/ignored-keys

- **Severity:** suggestion
- **Source:** Codex (Optional metadata)
- **Fix:** Give the effect of the key in `agents/openai.yaml`, or remove the key when no other harness needs it.

Codex reads `name`, `description` and `metadata` from the frontmatter, and ignores all other keys. A key that changes what another harness does has no effect in Codex. For `disable-model-invocation: true`, set `policy.allow_implicit_invocation: false` in `agents/openai.yaml`. `license` and `compatibility` give no finding, because they give information to people.

## Agent rules

The agent checks these rules, because they need judgment. These rules are not deterministic. Two runs can give different findings. A rule with the name of a harness as its prefix applies only in that harness.

### agent/description

- **Severity:** warning
- **Source:** Spec, Anthropic, Claude Code
- **Fix:** Say what the skill does and when to use it, in the third person, with the main use case first.

The description says what the skill does and when to use it. Write it in the third person, for example "Processes Excel files", not "I can help" or "You can use this". Put the main use case first, and include the words that a request for this task contains, so that the agent finds the skill.

### agent/concise

- **Severity:** warning
- **Source:** Anthropic ("Concise is key")
- **Fix:** Remove the paragraph or the sentence.

The skill adds only what the model does not know. Each paragraph must change what the model does. Remove an explanation of a common concept, a tool or a format that the model knows.

### agent/one-term

- **Severity:** warning
- **Source:** Anthropic
- **Fix:** Use the first term in all places.

Use the same word for the same thing in the whole skill. A second word for the same thing makes the reader ask whether it is a different thing.

### agent/no-dates

- **Severity:** warning
- **Source:** Anthropic
- **Fix:** Describe the current behavior, and move the old one to a collapsed "Old patterns" section.

The skill does not depend on a date, for example "before August 2025, use the old API".

### agent/freedom

- **Severity:** warning
- **Source:** Anthropic (degrees of freedom)
- **Fix:** Give an exact command for a fragile operation, and a goal with criteria for an open task.

Give exact commands for an operation that is fragile or must run in a fixed order. Give a goal and criteria for a task that has many correct solutions.

### agent/one-default

- **Severity:** warning
- **Source:** Anthropic
- **Fix:** Give one default and the condition for the alternative.

When there are several ways, the skill gives one default.

### agent/steps

- **Severity:** warning
- **Source:** Anthropic (workflows, feedback loops, examples)
- **Fix:** Write numbered steps, with a check that the agent runs until it passes.

A multi-step task has numbered steps that the agent can copy as a checklist. When the quality of the result matters, the skill has a check that the agent runs, fixes and runs again until it passes. Where the format of the result matters, the skill gives concrete input and output examples.

### agent/tools

- **Severity:** warning
- **Source:** Spec, Anthropic
- **Fix:** Say "Run" or "Read" for each script, name its packages, and name each MCP tool with its server.

Say whether the agent runs a script or reads it. Name the packages that a script needs. Name an MCP tool with its server, in the form `ServerName:tool_name`. Give files names that say what they hold.

### agent/scripts

- **Severity:** warning
- **Source:** Anthropic ("Solve, don't punt")
- **Fix:** Handle the error in the script, and give each constant a comment with its reason.

A script handles its errors and does not leave them to the agent. Each constant in a script has a reason.

### agent/instructions-file

- **Severity:** suggestion
- **Source:** Claude Code memory (When to add to CLAUDE.md)
- **Fix:** Move the rule or the fact to the instructions file of the project, and let the skill point to its section.

The instructions file of the project, `CLAUDE.md` or `AGENTS.md`, holds the facts that the agent needs in each session: build commands, conventions, the project layout and "always do X" rules. A skill holds what one task needs. When a skill states a rule or a fact that applies to all work in the project, and the instructions file does not have it, suggest to add it there. Give the file, the section and the exact text. When the instructions file already has it, the finding is a copy of it and not a suggestion.

### codex/name-says-task

- **Severity:** warning
- **Source:** Codex (Skill descriptions in Codex CLI)
- **Fix:** Rename the skill and its directory so that the name says the task, for example `write-release-notes` instead of `release`.

By default, Codex CLI gives the model only the name and the location of each skill, not the description. The model selects a skill only when its name matches the task. A task that only the description names does not select the skill.
