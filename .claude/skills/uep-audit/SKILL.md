---
name: uep-audit
description: Review the existing app or specified area without making edits by default.
disable-model-invocation: true
---

# UEP audit
Task or scope: $ARGUMENTS

Read the actual code and tests, project rules and git diff. Define the scope and prioritize likely impact. Use uep-reviewer plus the 1–3 most relevant specialists if available. Evaluate functional correctness, data integrity, security, UX, reliability, test coverage and performance evidence. Return prioritized findings with reproduction, paths, verification steps and a realistic improvement plan. Keep observed facts separate from hypotheses. Do not edit by default; implement only if the user clearly requested remediation.
