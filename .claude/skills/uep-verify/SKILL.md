---
name: uep-verify
description: Execute the repository's relevant test and validation commands and report evidence.
disable-model-invocation: true
---

# UEP verify
Task or scope: $ARGUMENTS

Inspect actual package manifests, CI and project instructions. Determine required checks for the change. Review commands for safety; use test or paper environments only. If .uep/gate.json is configured and reviewed, run the included .uep/quality_gate.py with that config from the project root; otherwise run the repo's real appropriate commands directly. Include test, lint, types and build where applicable; never treat absent checks as passing. Report commands, exit status, scope and skipped/failed checks. Fix only within authorized scope, and rerun.
