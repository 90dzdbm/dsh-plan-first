# Think twice (dsh-plan-first)

The package is published as `dsh-plan-first` because the original name `dsh-think-twice` is already taken on npm by an unrelated plugin; the in-app title stays "Think twice".

## What it is for

By default an agent starts building from a single sentence: it guesses the requirement, the stack and the acceptance criteria, then reworks after the mismatch shows up. This bundle adds a mandatory workflow to the system prompt so that clarifying and planning happen before any file is touched.

## Workflow

1. **Judge complexity.** The skip list is deliberately narrow: small talk, single-fact questions, and small changes where the user already stated goal and acceptance criteria. When unsure, treat the task as complex.
2. **Clarify with the question card.** Uses DSH's native `ask_user_question` tool — at most three questions at a time, prioritising the ones that change the plan (deliverable shape, scope boundaries, technical constraints, acceptance criteria), each with two to four options and their trade-offs. Profiles without that tool (read-only or chat presets) fall back to asking in plain text.
3. **Present a plan.** Goal and acceptance criteria, staged steps, files/commands/dependencies involved, risks and alternatives, expected deliverable. Short enough to read at a glance.
4. **Wait for the go-ahead.** Until the user explicitly says start / go ahead, only read-only investigation is allowed: no writes, no edits, no side-effecting commands. Requested changes update the plan and wait again.
5. **Follow the approved plan** and ask before widening the scope.
6. **Think in Chinese** — reasoning, questions, plans and explanations, except code and identifiers.

## Boundaries

- Applies to the direct conversation with the user only; subagents receive an already decomposed subtask and execute it without asking the user.
- An explicit "don't ask, just do it" from the user wins over the workflow.
- Prompt-only: it never intercepts tool calls, never changes permissions, never reads or writes anything.

## Implementation

`index.js` injects `systemPrompt`, registers exactly one section, and reads the optional `enabled / order / text` config.

- Section name `dsh-plan-first:workflow`, default `order: 700` — after `PLAN_POLICY(500)` and `TEAM_POLICY(600)`, before the tool docs starting at `PTC_ONLY(800)`, so behaviour guidance precedes tool manuals.
- `interpolate: false`, so a `{{...}}` sequence in an overridden `text` is inserted literally instead of failing variable resolution.
- No exported `Config` schema (the host validates exported schemas through the Standard Schema protocol, which rejects a plain JSON Schema); `resolveOptions()` validates and falls back instead.
- A failed registration only logs a warning, so it cannot break profile startup.

## Compatibility

`ctx.systemPrompt.section()` has the same signature in `@deepseek-ai/dsh-system-prompt@0.2.0-rc.2` and `0.3.0-rc.4`: `section({ name, order, text, interpolate? })` returning a disposer. The bundle therefore runs unchanged on 0.2.x and 0.3.x, and declares `engines.dsh: >=0.2.0`. A host without the `systemPrompt` service leaves the plugin inactive.

## Configuration

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `enabled` | boolean | `true` | Set `false` to switch the workflow off without uninstalling |
| `order` | number | `700` | Prompt section sort order; must be finite |
| `text` | string | built-in Chinese prompt | Replaces the prompt literally |

Invalid values fall back to defaults with a warning; unknown keys are ignored with a warning.
