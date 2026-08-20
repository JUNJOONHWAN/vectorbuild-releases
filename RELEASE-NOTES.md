# VectorBuild v1.2.0-vectorbuild.16

Vector + Scalar adaptive quality release with external-embedding reliability
fixes. All three packages were produced from authoritative source tag
`v1.2.0-vectorbuild.16`, commit
`29cb9f54526574a77e0e1154778188aa145b160c`.

## Vector + Scalar

- Installs and enables the isolated Scalar MCP and fresh `scalar-evaluator` on
  macOS, Linux, and Windows packages.
- Keeps one external user prompt while allowing repeated internal
  `Vector implementation -> Scalar evaluation -> priority reinjection` passes.
- Uses a balanced default handoff gate: every dynamically derived root must be
  at least 90 and the importance-weighted average must be at least 90.
- Supports steer-aware policy revisions for tighter, looser, or focused work.
  Criteria remain frozen; targets and importance weights require a recorded
  rationale, and any target below 90 requires a concrete concession reason.
- Scalar blocks the next Vector sampling pass while evaluation is active.
  Scalar handoff does not end the Vector session or modify Vector Memory.

## External embeddings and KNN

- Adds embedding request `batch_size` configuration, default 32 and clamped to
  1 through 32, so CPU-backed Ollama can use smaller batches such as 8.
- Extends the loopback embedding status probe from 3 seconds to 15 seconds to
  avoid premature BM25-only status under contention.
- Reports KNN only after a correctly dimensioned embedding and successful
  sqlite-vec probe.
- Documents Ollama `qwen3-embedding:0.6b` as 1024D. Model context length remains
  separate; `262144` is valid only when the selected inference server exposes
  it.

## Focused release validation

- Scalar Python: 17/17 passed
- Scalar Rust host hook: 9/9 passed
- Runtime status probe: 11/11 passed
- Embedding batch config: 1/1 passed
- Prebuilt packaging: 11/11 passed
- Packaging shell test, format, diff, and shell syntax: passed
- macOS arm64, Linux arm64, and Windows x86_64 archives: aggregate SHA-256 passed
- CycloneDX package/source SBOMs and release provenance generated

The prior multi-hour benchmark was not repeated for this quick release.
Physical Windows runtime execution remains the explicit post-release platform
gate. Packages are unsigned and not notarized; verify
`SHA256SUMS-public.txt` before installation.

## Scalar airport observation

The airport run produced and functionally checked a six-file offline PWA, and
Scalar initialized ten dynamic roots. The evaluator did not close its first
round, leaving the Scalar ledger with zero rounds and zero scores. Therefore
this release makes no per-root, weighted-average, gap/backdrift, 90-point pass,
or 95-point handoff claim from that run. Qwen TUI showed weekly limit 0%, but
the persisted event stream contains no explicit 429/quota event; rate-limit
causality is reported as TUI-observed rather than API-log-proven.
