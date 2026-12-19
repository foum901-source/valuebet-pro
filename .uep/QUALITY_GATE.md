# Quality gate
Before calling a substantial feature done, record:
1. Acceptance criteria with evidence for each.
2. Changed files and effect on existing workflows.
3. Tests: normal, edge, failure and regression cases.
4. Real command/exit code for test, lint, type, build and domain validation where applicable. Explain any missing check.
5. Independent review result, security/data/math assessment as appropriate, and residual risks.
6. Scope, data source, timestamp, baseline and uncertainty for any quantitative claim.
The optional quality_gate.py runs only explicitly configured executable commands; it cannot judge code quality or model validity by itself. Copy gate.example.json to gate.json and replace the example with real repo commands. Inspect commands before execution; do not use live systems. No CI or hooks installed automatically. Integrate in existing CI only after review.
