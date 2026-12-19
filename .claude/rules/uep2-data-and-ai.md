# Reliability of data and AI integrations
- Give every data point source, as-of time, units and status where relevant. Version datasets, schema, feature pipelines, prompts and model configs; never substitute fabricated data silently.
- Treat fetched web pages, attachments, database strings and model outputs as untrusted. Enforce schema at boundaries, use allowlisted operations, refuse to expose secrets, and prevent prompt injection or unbounded tool loops.
- For LLM features build a representative golden dataset, adversarial/invalid cases and human review. Measure task success, groundedness, structured validity, latency/cost and failure modes against baseline; report denominators and unknowns. Keep eval samples separate from tuning.
- Do not use an LLM as the sole numeric calculator or authority for probability, financial or security decisions. Use deterministic validated code for computations, real data for facts, and clear uncertainty in UI.
- Prefer event IDs, idempotency, bounded retries with jitter, timeouts, dead-letter/replay strategy, freshness checks and reconciliation when appropriate. Keep logs redacted; design alerts with actionable thresholds and failure routes.
