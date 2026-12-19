# Model routing and work distribution (UEP MAX V2 extension)
Applies with command-orchestration and adaptive-execution. Never overrides owner instructions, permissions, security or cost limits. Recorded from the owner (Noah) on 2026-12-19.

## Model per task (only models the session actually offers; check, do not assume)
- haiku: simple research, file search, log summaries, clearly defined routine tasks (agents: documentation, dependency-audit).
- sonnet: normal implementation, tests, refactoring, bounded bug fixes; default for specialists.
- opus/fable: complex architecture, critical decisions, math models, hard bugs, final quality review (agents: reviewer, security, sports-quant, sports-market, calibration, red-team, llm-evaluator, db-architect, release).
- Deterministic scripts instead of an LLM wherever a calculation or check can be automated (tests, gate, evaluators).
- The Agent tool accepts a per-call `model`; use it to override the agent file when a task is clearly easier or harder. If a model is not available, fall back to the session model and say so.

## Distribution
- Default maximum 3 parallel agents; independent work packages only; one writer per file area. No Agent Teams unless direct collaboration has a proven advantage.
- The main agent integrates, checks correctness and owns the final check. Agents are read-only reviewers; the main agent runs tests.
- Load only relevant context and skills; summarize long logs before passing them on.

## Skill overlap (V1 `uep-*` vs V2 `uep2-*`)
Prefer the V2 skill when both exist; use V1 only where V2 has no counterpart. Nothing is deleted without owner consent.

## Persistence
Save progress in `.uep2/mission.json` / BOARD.md and project notes; keep CI/gate results as evidence. Optimize for completed tasks, not for token count alone; never save cost at the expense of security, data integrity or core product quality.
