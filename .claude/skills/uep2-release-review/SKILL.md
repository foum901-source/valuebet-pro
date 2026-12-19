---
name: uep2-release-review
description: Evaluate a release against a concrete go/no-go checklist without deploying.
disable-model-invocation: true
---

# UEP MAX: release-review
Objective/scope: $ARGUMENTS

Run approved gate commands against current code; independently review security, failures, migrations, rollback, restore, monitoring, and key user journeys. Check current report and limitations. Give GO only for the reviewed scope and only if required evidence exists; otherwise BLOCKED with explicit criteria. Never deploy or push without separate owner consent.
Follow project instructions, permission rules, and the agreed scope. Report actual checks and unresolved issues in the user's language.
