# Command orchestration (UEP MAX V2 extension)
Applies together with uep-core, uep2-enterprise and the sports rules. It never overrides project owner instructions, permissions, security or cost limits.

## Principle
Pick the cheapest tool that gives verifiable added value. Do not run a command, skill or agent for show. Never report a command as executed unless a tool result proves it. Slash commands typed by the user run in the client, not in the model: if one is only manual, say so and recommend the exact command.

## Availability must be checked, not assumed
At the start of substantial work, check what the session actually offers (tool list, skill list, agent list). Classify each item as: AVAILABLE (callable by Claude), MANUAL (user must type it in the client), UNVERIFIED (unknown here), UNAVAILABLE. Re-check after a session restart or skill reload. Do not claim a capability from a README or a memory.

## Routing by task (use what is AVAILABLE, otherwise the fallback)
- Planning: /plan or plan mode for risky or cross-cutting work; /goal (MANUAL, set by the user) for a stop condition; research of competing options: deep-research skill if listed and a subagent tool exists, else targeted web search. Small tasks: no planning ceremony.
- Development: implement directly for small changes. Parallel or batch work only for independent areas; one writer per overlapping area. Simplification pass (/simplify or manual) only after a feature works. /effort and heavy reasoning only for complex, high-risk or analytical-accuracy work; keep routine work cheap.
- Quality: after every change run typecheck, tests and build. For significant changes use an independent reviewer (agent or /code-review) on the real diff; for security-relevant changes /security-review or the uep2 security check. /verify, /debug, /run only when they add real evidence. If no independent reviewer exists, label the review as self-review.
- Design and data visualization: use the design-related skill or artifact type listed in the session (frontend-design, dataviz); verify visuals with real screenshots when tools exist, otherwise say they were not inspected.
- System health: /doctor, /context, /compact, /usage are MANUAL; recommend them when context is long, skills do not load or cost matters. /skills and /reload-skills are MANUAL; recommend after installing or changing skills.
- Project management: use the task list tool for any multi-step work. /schedule or scheduling tools only with explicit user consent, never silently.

## Cost discipline
Read only relevant files. Do not repeat checks that already passed on an unchanged tree. Prefer one focused agent over many. Spend maximum compute only on complex, important decisions (model changes, security, data correctness, release gates).

## Reporting
State what ran, what was only recommended, and what could not run. Keep unverified names (for example commands not seen in the session) out of claims.
