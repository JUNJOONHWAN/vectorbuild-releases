# VectorBuild 1.2 public releases

VectorBuild is a task-oriented coding harness built on Grok Build. This public
distribution repository contains verified platform packages, checksums,
benchmark reports, and runnable showcase applications. Source development and
release builds are performed in the authoritative VectorBuild source repository;
this repository is distribution-only.

## Latest release: v1.2.0-vectorbuild.19

[`v1.2.0-vectorbuild.19`](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/tag/v1.2.0-vectorbuild.19)
is available for macOS arm64, Linux arm64, and Windows x86_64.

The three archives are the same validated artifacts published by the
authoritative release. Download the archive for your platform together with its
platform checksum, or use `SHA256SUMS-v1.2.0-vectorbuild.19.txt`.

The packages are currently unsigned and are not Apple-notarized or Windows
code-signed. SHA-256 verification is therefore required before extraction.

## What changed after the prior public 17e release

Public v19 includes both the v18 Native Gateway recovery work and the v19
optional-MCP packaging work.

### Native Gateway, compaction, and recovery

- Native Codex and Native OpenCode compaction requests omit unsupported
  `temperature` fields while ordinary inference keeps its sampling defaults.
- The Codex app-server JSONL envelope accepts valid large-context requests that
  already passed the public 8 MiB gateway boundary.
- Pending tool-call replay fingerprints the complete Responses request. A
  byte-identical retry replays safely, while history rewritten by compaction
  starts fresh inference instead of looping on a stale tool call.
- Provider authentication, model selection, and ordinary tool-output
  continuation retain their existing contracts.

### Scalar and Ossature are included but default OFF

v19 packages both optional MCPs on all three platforms and registers both with
`enabled = false` on a fresh installation.

- **Scalar** performs quality, gap, and backdrift review only when TodoGate is
  entering a real internal continuation.
- **Ossature** keeps SMD/AMD/VMD canonical and provides bounded validate, audit,
  compile-unit, and unit-local verify/fix operations.
- Ossature remains an external pinned package. Its implementation is not copied
  into VectorBuild core.
- TodoGate remains the sole NEXT/DONE authority, Vector Memory remains evidence
  memory, VectorBuild performs final verification, and immutable Receipt remains
  final evidence.
- Primary, task, subagent, Scalar evaluator, and Ossature-guided work use the
  same model selected for the VectorBuild session. v19 adds no component model
  pin.
- Disabled Scalar does not start or wait for an evaluator and prints no Scalar
  score/status annotations during ordinary work.

Existing operator-owned Scalar and Ossature configuration is preserved.
Explicit MCP status and doctor commands still show disabled registrations.

## Luna low result summary

Two one-prompt benchmarks measured different products and must not be merged
into one score.

### Assignment Studio

| Condition | Independent score | Time | Main turns | Main input tokens |
|---|---:|---:|---:|---:|
| Ossature only | 49/50 | 184.78 s | 67 | 269,304 |
| Scalar + Ossature | 49/50 | 395.78 s | 81 | 381,315 |

Both-on added five Scalar review tasks and recovered a recorded UX backdrift,
but did not raise the independent product score.

### Airport Ground Operations Twin

The same Luna low model, one external prompt, Vector Mode ON, and no CLI turn
cap were used in all four conditions.

| Condition | Official /100 | Lexical adjustment | Time | Turns | Input tokens |
|---|---:|---:|---:|---:|---:|
| Both OFF | 81 | 95 | 287.950 s | 19 | 63,365 |
| Ossature only | 83 | 94 | 301.040 s | 32 | 123,578 |
| Scalar only | 83 | 97 | 2,147.141 s | 306 | 5,139,975 |
| Scalar + Ossature | 83 | 94 | 1,271.474 s | 165 | 1,792,173 |

The adjusted values repair confirmed evaluator word-matching misses for Korean
KPI labels, legends, and select presets. They are not code-quality scores. A
separate result audit read 24 unique files, reviewed eight desktop/mobile
captures, and executed 4,096 public-API boundary combinations.

- **Ossature only** had the best practical quality/cost balance, but its
  generated app still needed gate-utilization scaling, clock cleanup, and
  seed-contract fixes.
- **Scalar only** had the strongest accessibility and state lifecycle, but 400
  of 1,024 boundary combinations produced at least one negative KPI.
- **Both on** had the strongest visual identity and public model formula, but
  reset/restore left controls out of sync with internal state and one clock
  interval survived reset.
- **Both off** was the lowest-cost stable baseline, with a less faithful demand
  formula and mutable public API objects.

These are generated-app findings, not VectorBuild runtime defect claims.

Read the detailed Korean summary in
[`docs/LUNA_LOW_AIRPORT_TWIN_FOUR_WAY_RESULT_AUDIT_20260827.ko.md`](docs/LUNA_LOW_AIRPORT_TWIN_FOUR_WAY_RESULT_AUDIT_20260827.ko.md).
The release also provides the
[screenshot-rich HTML audit](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/Airport_Twin_Luna_Low_4Way_Full_Result_Audit_20260827.html)
and its
[evidence bundle](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/Airport_Twin_Luna_Low_4Way_Evidence_20260827.zip).

## Recommended defaults

- Fresh installation: Scalar OFF, Ossature OFF.
- Practical structured-build opt-in: Ossature only, followed by VectorBuild
  final verification and Receipt.
- If time and tokens are effectively unlimited: Scalar only can explore a
  higher refinement ceiling, but deterministic boundary and browser gates must
  override Scalar's internal score.
- Scalar + Ossature is not automatically best. In both measured tasks it added
  review cost without increasing the independent score.

## Existing reports and showcase apps

- [Grok Build vs VectorBuild seven-task report](docs/GROK46_GROKBUILD_VS_VECTORBUILD_SEVEN_TASK_20260818.ko.html)
- [Scalar airport rate-limit observation](docs/SCALAR_AIRPORT_RATE_LIMIT_PARTIAL_20260820.ko.html)
- [Volcano Dynamics Lab](showcase/volcano-dynamics-lab/index.html)
- [Airport Ground Operations Digital Twin](showcase/airport-ground-operations-digital-twin/index.html)
- [Starlight Story Garden](showcase/starlight-story-garden/index.html)

Each showcase is a static web app. Open `index.html` locally or serve the
repository with any static file server.

## License and security

See [LICENSE](LICENSE), [NOTICE](NOTICE), [SECURITY.md](SECURITY.md), and
[PRIVACY.md](PRIVACY.md). Do not report secrets in public issues.
