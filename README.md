# VectorBuild 1.2

VectorBuild is a task-oriented coding harness built on Grok Build. This public
distribution repository contains the verified release packages, checksums,
CycloneDX SBOMs, the seven-task benchmark report, and three runnable showcase
applications.

## Latest release

[`v1.2.0-vectorbuild.14`](https://github.com/JUNJOONHWAN/vectorbuild-releases/releases/tag/v1.2.0-vectorbuild.14)
is built on one Mac arm64 host for:

- macOS arm64
- Linux arm64
- Windows x86_64

The Linux and Windows packages are cross-built on Mac. No GitHub hosted runner
and no DGX build is used. The Mac and Linux packages were installed and tested;
physical Windows runtime validation is intentionally left to the Windows
evaluation after download.

Download the package for your platform together with `SHA256SUMS-public.txt`,
then verify it before extraction. The release also provides package and source
CycloneDX SBOMs plus `RELEASE-PROVENANCE.json`.

The binaries are currently distributed without Apple notarization or Windows
code signing because no release signing identity is configured. SHA-256 and
SBOM verification are therefore mandatory.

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
It includes quantitative results, detailed qualitative/code review, and embedded
screenshots of the three showcase applications.

## Showcase applications

- [Volcano Dynamics Lab](showcase/volcano-dynamics-lab/index.html)
- [Airport Ground Operations Digital Twin](showcase/airport-ground-operations-digital-twin/index.html)
- [Starlight Story Garden](showcase/starlight-story-garden/index.html)

Each application is a static web app. Open its `index.html` locally or serve the
repository with any static file server.

## Native runtimes

The release includes the loopback Native gateway for subscription-authenticated
Codex 0.144.1 and OpenCode 1.17.18 integrations. Grok 4.6 medium Native, Codex
Native health, OpenCode Native health, function/tool/Task/image paths, graceful
shutdown, and offline `multilingual-e5-small` 384-dimensional embeddings are
covered by the release gates described in `RELEASE-PROVENANCE.json`.

## License and security

See [LICENSE](LICENSE), [NOTICE](NOTICE), [SECURITY.md](SECURITY.md), and
[PRIVACY.md](PRIVACY.md). Do not report secrets in public issues.
