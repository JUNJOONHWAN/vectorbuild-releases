# VectorBuild 1.2 public releases

VectorBuild is a task-oriented coding harness built on Grok Build. This public
distribution repository contains verified platform packages, checksums,
benchmark reports, and runnable showcase applications. Source development and
release builds are performed in the authoritative VectorBuild source repository;
this repository is distribution-only.

## Latest compatibility update: v1.2.0-vectorbuild.20

[Download the v20 core update](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/tag/v1.2.0-vectorbuild.20)
for an existing macOS arm64 or Linux arm64 installation. It restores Grok
subscription inference that was rejected with HTTP 426 because the old client
reported version 1.0.3. The service compatibility version is now 1.0.62.

Both targets are built on macOS arm64. Real Grok 4.7 inference, file-tool use,
and tool-result continuation passed on macOS and DGX/Linux. Configuration,
authentication and native gateways are preserved by the update.

See the [v20 update guide](docs/releases/v1.2.0-vectorbuild.20.md) for checksums,
installation and validation details. This is a core-only update for existing
installations; it does not claim a full import of upstream 1.0.62 features.

## Full installers: v1.2.0-vectorbuild.19e

[`v1.2.0-vectorbuild.19e`](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/tag/v1.2.0-vectorbuild.19e)
is available for macOS arm64, Linux arm64, and Windows x86_64.

The three archives are the same validated artifacts published by the
authoritative release. Download the archive for your platform together with its
platform checksum, or use `SHA256SUMS-v1.2.0-vectorbuild.19e.txt`.

The packages are currently unsigned and are not Apple-notarized or Windows
code-signed. SHA-256 verification is therefore required before extraction.

The flawed public 19, 19a, 19b, and 19c packages and tags were withdrawn. Their
changes are accumulated below; they are not omitted from the history. 19d is
retained as a superseded historical release, while new installations should use
19e.

### v19e Scalar workspace-digest stability correction

- Scalar 0.4.2 no longer treats one unreadable workspace entry as a fatal
  bootstrap or scoring error. Permission-denied files, inaccessible directories,
  disappearing entries, and files changing during a read are skipped per entry.
- Office `~$` locks, LibreOffice `.~lock...#` files, and `.tmp`, `.temp`, `.swp`,
  `.swo`, `.part`, and `.crdownload` files are always excluded.
- Completed file bytes enter the workspace digest only after identity, size,
  mtime, and ctime are stable. Normal product-file changes therefore still
  invalidate stale scores.
- Skip details are bounded to a count, the first 64 path/reason entries, and a
  truncation flag. This is diagnostic evidence, not a second canonical state.
- Scalar and Ossature remain independent local MCPs, registered OFF by default.
  TodoGate, Vector Memory, final verification, immutable Receipt, workspace
  fencing, and rewind/recovery ownership are unchanged.

The final macOS arm64 archive was installed into an isolated home. Core and
Native Gateway version/source/protocol checks passed, Scalar reported version
0.4.2 and seven MCP tools, and an actual mode-000 Excel file was skipped as
`PermissionError` without changing the clean digest. Ossature 0.3.1 health also
passed. Linux arm64 and Windows x86_64 were cross-built and statically inspected
on the Mac; this does not claim physical target-host execution.

### Carried forward from v19d: Scalar structured-output correction

- Scalar's tool-free evaluator now receives a JSON Schema through the selected
  provider. Local OpenAI-compatible Qwen/vLLM/SGLang can use provider-native
  structured output without a Scalar-specific model pin.
- The host deterministically repairs the observed failure shape only when
  removing exactly one redundant closing brace produces a complete JSON object.
  The result must still cover every current root and criterion with evidence;
  missing values are never invented and stale scores are never substituted.
- Raw Scalar gate text now states the real contract: the evaluator only returns
  JSON, while the VectorBuild host alone calls `scalar_init`, rubric/policy
  mutation, and `scalar_close_round`. The evaluator must not query Markdown,
  SQLite, or a relative-path ledger.
- A live DGX `Qwen3.8-27B-NVFP4` vLLM canary accepted the JSON Schema and returned
  mechanically valid root 0 / criterion 0 / score 100 JSON with no reasoning
  tokens. This is a compatibility canary, not a model pin.

### Carried forward from v19c: Scalar Markdown ledger

- Scalar no longer keeps canonical state in a file-backed SQLite database.
  Its only durable state is the compact
  `.vectorbuild/scalar/manifest.md` plus immutable
  `.vectorbuild/scalar/rounds/NNNNNN-<event>.md` records.
- The short publish step uses a bounded cross-process lock, same-directory
  temporary file, `fsync`, and atomic rename. There is no persistent SQLite
  WAL, SHM, journal transition, or concurrent database reader/writer path.
- Each round stores deterministic changed rows and a SHA-256 link to the prior
  record. A truncated tail is preserved and skipped, then Scalar resumes from
  the last valid record.
- Existing 19a `.sqlite3` configuration remains accepted. If a legacy database
  exists, it is imported once in read-only mode and left untouched; unreadable
  legacy files are preserved and reported instead of blocking MCP bootstrap.
- Scalar 0.4.2 and Ossature 0.3.1 remain optional and OFF by default. TodoGate
  remains the only global NEXT/DONE authority; Vector Memory, final
  verification, immutable Receipt, workspace fencing, and rewind/recovery
  ownership are unchanged.

The final macOS arm64 package was installed into an isolated home and both
optional MCP registrations were confirmed disabled. The packaged Scalar server
completed an actual MCP stdio initialize/tools handshake and reported version
0.4.2 with `storage.backend=markdown` and the exact workspace-local state path.
Linux arm64 and Windows x86_64 were cross-built and statically inspected
on the Mac; this does not claim target-host execution.

### Carried forward from v19b: Native Codex continuation auth refresh

- Dynamic-tool continuation resume reconciles cached ChatGPT account state
  before delivering tool output.
- A stale account performs exactly one forced token refresh and must then pass
  the existing ChatGPT-only validation.
- Token material remains inside the isolated Native Gateway runtime boundary.

### Carried forward from v19a: local-MCP reliability hotfix

- At the 19a stage, Scalar read calls kept a 5-second bound while its then-
  canonical SQLite ledger writes received 45 seconds, so a valid 30-second
  writer wait was not misreported as an MCP bootstrap timeout. The 19c Markdown
  ledger subsequently superseded that SQLite writer path.
- Workspace hashing no longer holds the Scalar ledger connection; canonical
  revisions are rechecked immediately before commit.
- The host-owned Scalar evaluator keeps the session's currently selected model,
  but asks compatible Chat Completions providers for a short non-thinking JSON
  judgment. This fixes local Qwen/SGLang score runs that previously spent the
  entire bounded output grant on reasoning. It is request shaping, not a
  Scalar-specific model pin.
- Ossature is pinned to the independent private v0.3.1 zero-runtime-dependency
  bundle and installs locally without GitHub or PyPI downloads.
- macOS/Linux use local Python 3.11+; Windows can install with `install.cmd` and
  Python alone, with no PowerShell requirement.
- Fresh Scalar and Ossature registrations remain OFF and quiet. TodoGate, Vector
  Memory, final verification, immutable Receipt, workspace fencing, and recovery
  ownership are unchanged.

The final macOS package was also installed into an isolated home and exercised
against the selected local Qwen 27B route. Scalar-only repaired two verifier
failures and reached 42/42 assertions with one persisted score round. With both
MCPs enabled, Qwen produced and repaired canonical SMD/AMD/VMD, passed Ossature's
deterministic validation, produced a `VERIFY PASS` app, and persisted a Scalar
round. Linux and Windows archives were cross-built and statically inspected on
the Mac; those statements do not claim target-host execution.

## v19 foundation: what changed after the prior public 17e release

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
The release-specific macOS Qwen measurements, three-component architecture, and
token-efficiency analysis are in
[`docs/VECTORBUILD_19A_MAC_QWEN_MCP_ARCHITECTURE_TOKEN_EFFICIENCY_20260827.ko.md`](docs/VECTORBUILD_19A_MAC_QWEN_MCP_ARCHITECTURE_TOKEN_EFFICIENCY_20260827.ko.md).
The release also provides the
[one-page final strategy report](docs/Airport_Twin_Luna_Low_4Way_Full_Result_Audit_20260827.html)
and its
[evidence bundle](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/download/v1.2.0-vectorbuild.19e/Airport_Twin_Luna_Low_4Way_Evidence_20260827.zip).

## Recommended defaults

- Fresh installation: Scalar OFF, Ossature OFF.
- Final refinement workflow: run Ossature first to converge small, explicit
  build units; then run Scalar as the second whole-product quality and correction
  pass; finally let VectorBuild perform independent verification and issue the
  immutable Receipt.
- This is a staged hybrid, not an always-concurrent both-on loop. TodoGate alone
  decides whether verified residual failures require another Ossature -> Scalar
  cycle or the work is DONE.
- The Airport Twin concurrent run showed that adding Ossature to Scalar reduced observed
  time by 40.8%, turns by 46.1%, and input tokens by 65.1%. The staged ordering
  was then measured separately: Ossature first and Scalar second used 879.489
  seconds, 116 turns, and 704,542 input tokens. It removed all 512 observed API
  boundary failures but still finished at an independent 82/100 because UI
  synchronization and accessibility defects remained.

## Existing reports and showcase apps

- [Grok Build vs VectorBuild seven-task report](docs/GROK46_GROKBUILD_VS_VECTORBUILD_SEVEN_TASK_20260818.ko.html)
- [Scalar airport rate-limit observation](docs/SCALAR_AIRPORT_RATE_LIMIT_PARTIAL_20260820.ko.html)
- [VectorBuild 19a macOS Qwen MCP architecture and token-efficiency report](docs/VECTORBUILD_19A_MAC_QWEN_MCP_ARCHITECTURE_TOKEN_EFFICIENCY_20260827.ko.md)
- [Volcano Dynamics Lab](showcase/volcano-dynamics-lab/index.html)
- [Airport Ground Operations Digital Twin](showcase/airport-ground-operations-digital-twin/index.html)
- [Starlight Story Garden](showcase/starlight-story-garden/index.html)

Each showcase is a static web app. Open `index.html` locally or serve the
repository with any static file server.

## License and security

See [LICENSE](LICENSE), [NOTICE](NOTICE), [SECURITY.md](SECURITY.md), and
[PRIVACY.md](PRIVACY.md). Do not report secrets in public issues.
