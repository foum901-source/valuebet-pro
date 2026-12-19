---
name: uep-build
description: Implement a feature using risk-scaled planning, review and verified tests.
disable-model-invocation: true
---

# UEP build
Task or scope: $ARGUMENTS

1. Inspect project rules, repo status, architecture and tests. Translate the request into acceptance criteria; compare plausible approaches and flag irreversible choices.
2. Select the appropriate UEP specialists for substantial work (e.g. architect, data engineer, QA); assign focused read-only investigations. If unavailable, explicitly perform self-review.
3. Implement incrementally within scope. Add regression and failure-mode tests. Do not hide mocks or placeholders.
4. Ask uep-reviewer to inspect the actual diff for risky changes; use domain, security or performance specialists where needed. Resolve material findings and run appropriate tests, lint, types and build. Never claim checks ran unless they did.
5. Summarize changed files, results and residual risk. Stop at acceptance criteria. No deployment, live trades, wagers, commits or pushes unless separately authorized.
