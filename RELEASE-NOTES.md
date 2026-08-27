# VectorBuild v1.2.0-vectorbuild.19

Public catch-up release containing the v18 Native Gateway recovery changes and
the v19 optional Scalar/Ossature package contract. All platform archives are
byte-identical to the validated authoritative v19 release at source commit
`d8bbd193f74e3d4a2af6d0ad0a18552363ae8115`.

## Native Gateway and compaction fixes inherited from v18

- Native Codex and Native OpenCode compaction requests omit unsupported
  `temperature`; ordinary inference sampling is unchanged.
- The Codex app-server JSONL limit derives from twice the public 8 MiB request
  limit instead of rejecting valid large-context requests at a 1 MiB boundary.
- Pending tool-call replay fingerprints the complete Responses request.
- Byte-identical retries replay the pending tool call without another paid
  inference.
- If compaction rewrites history under the same turn binding, the Gateway starts
  fresh inference instead of replaying a stale pre-compaction tool call.
- The behavior is shared by Native Codex and Native OpenCode without changing
  provider authentication, model routing, or ordinary continuation.

## Optional Scalar and Ossature package contract

- Includes Scalar and external pinned `vectorbuild-ossature-mcp v0.3.0` in all
  three platform packages.
- Registers both MCPs disabled by default and preserves existing configuration.
- Pins the Ossature bundle SHA-256 to
  `bee9a97a4743e5e52851ce76fba286cb3033b3dafa61cc38c5e28186191e0289`
  and upstream commit `47dc2af02afea4d705e4eb2f336092bcbe5c5c12`.
- Keeps SMD/AMD/VMD canonical and limits Ossature to bounded local operations.
- TodoGate remains the only global NEXT/DONE authority. Vector Memory remains
  evidence memory, VectorBuild performs final verification, and immutable
  Receipt remains final evidence.
- Every component uses the currently selected session model. v19 adds no Qwen,
  Luna, or subcomponent model pin.

## Quiet OFF behavior

- Disabled Scalar does not start an evaluator, wait for one, or print Scalar
  score/status/failure annotations during ordinary work.
- Installers add one compact summary only when creating new disabled sections.
- Explicit MCP status and doctor commands continue to show registrations.

## Benchmark summary

### Assignment Studio, Luna low

- Ossature only: 49/50, 184.78 seconds.
- Scalar + Ossature: 49/50, 395.78 seconds.
- Both-on added deeper review and backdrift evidence but no score increase.

### Airport Ground Operations Twin, Luna low

| Condition | Official /100 | Lexical adjustment | Time | Turns | Input tokens |
|---|---:|---:|---:|---:|---:|
| Both OFF | 81 | 95 | 287.950 s | 19 | 63,365 |
| Ossature only | 83 | 94 | 301.040 s | 32 | 123,578 |
| Scalar only | 83 | 97 | 2,147.141 s | 306 | 5,139,975 |
| Scalar + Ossature | 83 | 94 | 1,271.474 s | 165 | 1,792,173 |

The lexical adjustment only repairs confirmed evaluator misses. It does not
replace the official score and is not a code-quality score.

The final audit covered 24 unique files, eight screenshots, and 4,096 API
boundary calls. Ossature-only had the best practical balance; Scalar-only had
the strongest lifecycle but produced a negative KPI in 400/1,024 boundary
combinations; both-on had the strongest visual/model surface but reset/restore
state desynchronization; both-off remained the simplest baseline. These are
generated-app findings, not VectorBuild runtime defects.

## Selection guidance

- Default: both optional MCPs OFF.
- Practical structured-build opt-in: Ossature only.
- Unlimited time/tokens: Scalar only can pursue a higher refinement ceiling,
  but independent deterministic and browser verification remains mandatory.
- Both-on is an explicit deep-review mode, not a guaranteed best-quality path.

## Distribution and verification

- Three platform archives and four checksum files are promoted without rebuild
  from the validated v19 release.
- Packages are unsigned and not notarized. Verify SHA-256 before use.
- Publication does not stop existing VectorBuild tasks; installation affects
  new processes.

## Reports and evidence

- [Detailed Korean benchmark summary](https://github.com/JUNJOONHWAN/vectorbuild-releases/blob/main/docs/LUNA_LOW_AIRPORT_TWIN_FOUR_WAY_RESULT_AUDIT_20260827.ko.md)
- [Screenshot-rich full HTML audit](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/Airport_Twin_Luna_Low_4Way_Full_Result_Audit_20260827.html)
- [Full audit evidence bundle](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/Airport_Twin_Luna_Low_4Way_Evidence_20260827.zip)
- [Benchmark receipt JSON](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/benchmark-receipt.json)
- [Deep app audit JSON](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/deep-app-audit.json)
