---
name: uep3-route
description: Automatically choose direct work, a cheaper subagent, isolated parallel work, or stronger independent review when a development task needs efficient delegation.
---
Classify current task by kind and risk. Run from repo root: python3 .uep3/router.py --kind search|implementation|review|architecture|data|deterministic --risk low|medium|high (pick ONE valid value per flag). Add --parallel only when tasks have independent ownership and meaningful speed benefit. Add --worktree-ok only after checking Git, isolation availability and no overlapping writer. This helper returns a recommendation, not automatic API calls.
Use existing UEP2 specialist appropriate to domain with its configured model, or use uep3-scout/worker/review as suggested. Do not delegate critical judgment to Haiku. Verify actual model availability and permissions before Agent call; one worker per independent task and bounded concurrency. Main independently checks acceptance and resolves results. For a small task don't launch agents just to use this skill. Report actual model/tool use, otherwise say unavailable. Follow existing project/mission rules.
