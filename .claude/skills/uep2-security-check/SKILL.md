---
name: uep2-security-check
description: Run safe local security review and redacted source scan.
disable-model-invocation: true
---

# UEP MAX: security-check
Objective/scope: $ARGUMENTS

Use security/privacy/dependency reviewers where relevant. Run .uep2/tools/scan.py on tracked repo source if available. Treat scan as heuristic, handle findings without printing secrets, and avoid retrieving or testing real credentials. Review auth, permissions and dependencies against actual evidence; no live attacks.
Follow project instructions, permission rules, and the agreed scope. Report actual checks and unresolved issues in the user's language.
