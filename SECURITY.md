# Security Policy — Vault Fleet Sync

## Supported Versions

| Version | Status |
| :--- | :--- |
| `2.0.x` (Public Beta) | Supported with active security & privacy updates |
| `< 2.0.0` | Upgrade to the latest release |

## Local-First & Privacy Architecture

- **Zero Telemetry:** **Vault Fleet Sync** collects zero analytics, crash telemetry, or background usage data.
- **Explicit Network Boundaries:** Core local workflows run offline. Any optional external API call (such as user-configured BYOK LLM endpoints or opt-in DOI/dictionary lookups) fires strictly on explicit user action and never uploads vault configurations or credentials.
- **Credential & IRB Isolation:** Secrets stay confined to platform credential stores (Obsidian `SecretStorage`, local Zotero `prefs.js`, or `0600` local config files outside vault directories), and active `_IRB_Key_Local_Only/pseudonyms.json` mappings fail closed across exports, Share Kits, MCP outputs, and Suite Doctor reports.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for suspected security, credential-exposure, XSS, path-traversal, CSRF/loopback, or IRB-scrubbing vulnerabilities.

1. Use **GitHub Private Vulnerability Reporting** on this repository: open the [**Security → Advisories → Report a vulnerability**](https://github.com/Asstrole/obsidian-vault-fleet-sync/security/advisories/new) tab.
2. Include the affected plugin/server version, a minimal proof-of-concept using synthetic data only (never attach real API keys, tokens, or unredacted participant data), and the impact scope.
3. We aim to acknowledge private vulnerability reports within **72 hours** and ship verified fixes promptly across all affected Aporia Atelier repositories.
