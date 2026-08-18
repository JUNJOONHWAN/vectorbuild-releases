# VectorBuild privacy and data-flow notice

VectorBuild is a local coding-agent application and an independent Grok Build
fork. This notice describes the repository's release defaults; a configured
model provider, external CLI, MCP server, plugin, hook, embedding endpoint, or
organization policy can create additional data flows.

## Release defaults

- VectorBuild session state, memory indexes, configuration, and credentials
  are stored under the configured Grok home (normally `~/.grok`). File-system
  permissions and backups for that directory are the operator's responsibility.
- Repository-source telemetry is disabled when no telemetry sink is configured.
  Release builds must additionally pass the public-release checklist proving
  that no endpoint, API key, token, or Sentry DSN was embedded at build time.
- The inherited xAI automatic updater is disabled by default. It can only be
  enabled explicitly with `VECTORBUILD_ALLOW_XAI_AUTOUPDATER=1`; the older
  `GROK_DISABLE_AUTOUPDATER=1` and the CLI disable flag always take precedence.

## Provider and integration data

- Native xAI/Grok authentication and models send prompts, selected context,
  tool results, and related requests to the configured xAI service. xAI's own
  terms and privacy policy govern that service.
- OpenAI-compatible model or embedding endpoints receive the request content
  sent to their configured URLs. Operators must review the endpoint owner,
  retention policy, transport security, and credentials.
- Codex CLI, OpenCode, and other external CLI adapters run those installed
  programs with their own credential stores and privacy policies. VectorBuild
  does not convert their login into a VectorBuild credential.
- MCP servers, plugins, hooks, and terminal/file tools may access workspace
  content according to their capabilities and the permissions the operator
  grants.

The in-product `/privacy` coding-retention command is an upstream xAI service
control. It is not a global VectorBuild privacy switch and does not govern
third-party providers or local storage.

Do not include secrets or personal data in prompts, repositories, logs, or
memory indexes unless every configured destination is approved for that data.
Security vulnerabilities should be reported through [SECURITY.md](SECURITY.md).
