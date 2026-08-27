# VectorBuild v1.2.0-vectorbuild.19a

Hotfix release for local Scalar/Ossature operation on macOS, Linux, and Windows.
The authoritative source commit is `0f437b4298d7efd94e6a3d78a9f44c1bc5e1e5af`.

## Scalar on contended local machines

- Fast read-only Scalar MCP stages retain a 5-second timeout.
- Canonical ledger writes (`scalar_init`, policy/rubric mutation, and
  `scalar_close_round`) use a bounded 45-second timeout, consistent with the
  SQLite 30-second writer wait.
- Workspace digest calculation occurs outside the ledger connection, followed
  by canonical revision validation immediately before commit.
- The Scalar evaluator still uses the same model selected for the main Vector
  session and tasks. On Chat Completions routes it requests
  `enable_thinking=false` for the one bounded JSON judgment, preventing local
  Qwen/SGLang from consuming the full score grant in reasoning. Responses API
  routing is unchanged, and no Scalar model pin is introduced.

## Offline optional MCPs

- Packages pin independent private `vectorbuild-ossature-mcp v0.3.1` by exact
  SHA-256. Its installed runtime has no third-party Python dependencies.
- macOS and Linux install from the bundled source with local Python 3.11+ and no
  network package download.
- Windows supports CMD plus local Python; PowerShell is optional.
- New Scalar and Ossature registrations are both OFF. Disabled runs do not start
  evaluators or emit ordinary Scalar/Ossature progress noise.

## Preserved authority

- TodoGate alone decides global NEXT/DONE.
- Vector Memory remains retrieval/evidence memory.
- VectorBuild performs final verification and immutable Receipt remains final
  evidence.
- Workspace fencing and recovery behavior are unchanged.

## Validation boundary

- Production builds are created on macOS for macOS arm64, Linux arm64, and
  Windows x86_64.
- Actual Qwen 27B runtime canaries run on macOS. Linux and Windows assets receive
  package/static validation; native Windows execution remains a Windows-host
  gate.
- The isolated final macOS package reported `grok v1.2.0-vectorbuild.19a
  (0f437b42)`. In the Scalar-only canary, Qwen repaired two failed checks and the
  final Node verifier passed 42/42; Scalar persisted one round with three scored
  roots. In the both-on canary, Qwen repaired its initial VMD syntax, deterministic
  SMD/AMD/VMD validation passed, the generated app reported `VERIFY PASS`, and
  Scalar persisted one round with four scored roots.
- The request probe observed Scalar's bounded evaluator requests carrying
  `chat_template_kwargs={"enable_thinking":false}` at 1,536/1,024-token grants,
  while the selected model remained `Qwen3.8-27B-NVFP4`. The probe supplied the
  same setting only to main-agent requests because this SGLang route ignored the
  textual `/no_think` marker; it did not manufacture the Scalar setting.

Detailed macOS Qwen measurements, the VectorBuild/Scalar/Ossature authority
diagram, and the cross-benchmark token-efficiency analysis are published in
[`docs/VECTORBUILD_19A_MAC_QWEN_MCP_ARCHITECTURE_TOKEN_EFFICIENCY_20260827.ko.md`](docs/VECTORBUILD_19A_MAC_QWEN_MCP_ARCHITECTURE_TOKEN_EFFICIENCY_20260827.ko.md).

---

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
- Final refinement workflow: Ossature first for bounded build-unit convergence,
  then Scalar for whole-product gap, contradiction, backdrift, and correction.
- VectorBuild performs the final independent regression/browser/API verification,
  immutable Receipt is the evidence, and TodoGate alone decides NEXT/DONE.
- Repeat the same Ossature -> Scalar ordering only when verified residual defects
  remain. This is staged use, not an always-concurrent both-on loop.
- In the measured concurrent run, adding Ossature to Scalar reduced time by
  40.8%, turns by 46.1%, and input tokens by 65.1%. The sequential ordering is a
  design recommendation derived from those results and has not yet been measured
  as a fifth benchmark condition.

## Distribution and verification

- Three platform archives and four checksum files are promoted without rebuild
  from the validated v19 release.
- Packages are unsigned and not notarized. Verify SHA-256 before use.
- Publication does not stop existing VectorBuild tasks; installation affects
  new processes.

## Reports and evidence

- [Detailed Korean benchmark summary](https://github.com/JUNJOONHWAN/vectorbuild-releases/blob/main/docs/LUNA_LOW_AIRPORT_TWIN_FOUR_WAY_RESULT_AUDIT_20260827.ko.md)
- [One-page final strategy report](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/Airport_Twin_Luna_Low_4Way_Full_Result_Audit_20260827.html)
- [Full audit evidence bundle](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/Airport_Twin_Luna_Low_4Way_Evidence_20260827.zip)
- [Benchmark receipt JSON](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/benchmark-receipt.json)
- [Deep app audit JSON](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19/deep-app-audit.json)
