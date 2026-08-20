# VectorBuild 1.2

VectorBuild is a task-oriented coding harness built on Grok Build. This public
distribution repository contains verified release packages, checksums,
CycloneDX SBOMs, benchmark reports, and runnable showcase applications. The
release packages are built from the tagged source in the single authoritative
`vectorbuild` source repository; this repository is distribution-only.

## Latest release

[`v1.2.0-vectorbuild.16`](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/tag/v1.2.0-vectorbuild.16)
is built on one Mac arm64 host for:

- macOS arm64
- Linux arm64
- Windows x86_64

The Linux and Windows packages are cross-built on Mac. No GitHub-hosted runner
and no DGX build is used. Download the package for your platform together with
`SHA256SUMS-public.txt`, then verify it before extraction. The release also
provides package and source CycloneDX SBOMs plus `RELEASE-PROVENANCE.json`.

The binaries are currently distributed without Apple notarization or Windows
code signing because no release signing identity is configured. SHA-256 and
SBOM verification are therefore mandatory.

## Vector + Scalar quality backdrift

VectorBuild 1.2.16 installs and enables an isolated Scalar MCP and a fresh
`scalar-evaluator`. A single user prompt may drive repeated internal passes:

`Vector implementation -> turn-end hook -> Scalar evaluation -> gap/backdrift ledger -> priority reinjection -> same Vector loop`

The default handoff condition requires every dynamically derived quality root
to score at least 90 and the importance-weighted average to be at least 90.
Tighter, looser, or focused steering can revise targets and weights, while the
criteria remain frozen. Relaxing any root below 90 requires a recorded,
concrete concession reason naming the more important competing concern.
Scalar handoff stops only Scalar evaluation and injection; the Vector session
and Vector Memory continue independently.

## External embeddings and KNN

The release supports configurable external embedding batches from 1 through 32
(default 32) and uses a 15-second loopback probe to avoid falsely reporting
BM25-only mode during temporary Ollama contention. KNN is reported only after a
non-empty, correctly dimensioned embedding and a successful sqlite-vec probe.

For Ollama, `qwen3-embedding:0.6b` is documented as a 1024-dimensional external
embedding model. Embedding dimensions and inference-model context length are
separate settings: `262144` should be configured only when the selected model
server actually exposes that context length. Packages continue to include the
offline 384-dimensional `multilingual-e5-small` fallback.

## Benchmark

The fixed seven-task Grok 4.6 medium evaluation reports:

| Metric | Grok Build | VectorBuild | VectorBuild delta |
|---|---:|---:|---:|
| Mean quality | 96.71 | 97.14 | +0.43 |
| Wall time | 5,455.71 s | 4,901.89 s | -10.15% |
| Cost | $1.42049 | $1.10813 | -21.99% |
| Tokens | 10,586,963 | 7,927,682 | -25.12% |
| Model calls | 150 | 134 | -10.67% |

Read the self-contained Korean report:
[`GROK46_GROKBUILD_VS_VECTORBUILD_SEVEN_TASK_20260818.ko.html`](docs/GROK46_GROKBUILD_VS_VECTORBUILD_SEVEN_TASK_20260818.ko.html).
It includes quantitative results, detailed qualitative/code review, and
embedded screenshots of the three showcase applications. The multi-hour suite
was not rerun for the 1.2.16 quick release.

### Scalar airport observation

The 1.2.16 airport-app run verified a six-file offline PWA and initialization
of ten dynamically derived Scalar roots. It stopped before the evaluator closed
its first round, so there are no persisted Scalar scores, weighted average,
backdrift priorities, or 90/95-point claims. The Qwen TUI showed its weekly
limit at 0%, while the persisted event stream did not record an explicit 429.
See the [rate-limit interruption report](docs/SCALAR_AIRPORT_RATE_LIMIT_PARTIAL_20260820.ko.html)
for the observed/missing evidence split.

## Showcase applications

- [Volcano Dynamics Lab](showcase/volcano-dynamics-lab/index.html)
- [Airport Ground Operations Digital Twin](showcase/airport-ground-operations-digital-twin/index.html)
- [Starlight Story Garden](showcase/starlight-story-garden/index.html)

Each application is a static web app. Open its `index.html` locally or serve the
repository with any static file server.

## Native runtimes

The release includes the loopback Native gateway for subscription-authenticated
Codex and OpenCode integrations. Physical Windows runtime validation remains a
post-download platform gate.

## License and security

See [LICENSE](LICENSE), [NOTICE](NOTICE), [SECURITY.md](SECURITY.md), and
[PRIVACY.md](PRIVACY.md). Do not report secrets in public issues.
