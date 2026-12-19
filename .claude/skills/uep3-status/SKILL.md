---
name: uep3-status
description: Show evidence-based mission and agent configuration status plus efficiency recommendations.
disable-model-invocation: true
---
Inspect repo-local .claude/agents, .claude/rules and .claude/skills plus .uep2/mission.json and BOARD.md when present. Run python3 .uep3/cloud_check.py if a policy exists. List configured model aliases by agent, confirm actual discovered agents/skills and actual running model with /tasks or available session UI when possible; don't equate files with activation. Review /usage and /context if actually available; report only observed usage, no invented savings. Show completed, blocked, next task and evidence for each. Check for duplicate rules and force-model environment variable by name, never display secrets. Report configuration limitations and offer one concrete improvement.
