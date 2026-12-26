# Contributing to Vault Fleet Sync

Thank you for contributing to **Vault Fleet Sync** (Layer 5 · Multi-Vault Fleet Matrix & Secret Relay of the **Aporia Atelier** Scholarly Research Suite).

## Reporting Bugs & Feature Suggestions

- **Recommended (1-Click Scrubbed Diagnostics):** Press **`F4`** (or click the emerald Stethoscope **Suite Doctor** / **`BETA`** header button) inside Obsidian or Zotero to run `$0.00` offline diagnostics, optionally attach `160+`/`110+`-selector privacy-blurred screenshots via **Capture Cart 2.0** (pasted/attached images display an explicit **`⚠️ Unredacted`** badge until scrubbed in 1 click via batch **`✨ Smart Black-out (N)`**), and click **`↗ Open Pre-Filled on GitHub`**. Suite Doctor automatically strips API keys, filesystem paths, emails, library IDs, and note prose.
- **Manual GitHub Issue:** Include your OS, Obsidian or Zotero version, plugin version, and minimal anonymized steps to reproduce (never paste API keys, real participant names, or private manuscript prose).

## Local Development & Verification

```bash
git clone https://github.com/Asstrole/obsidian-vault-fleet-sync.git
cd obsidian-vault-fleet-sync
npm ci
npm run build
npm run lint
npm test
```

## Architecture & Quality Guidelines

- Keep all filesystem writes atomic (temporary staging + rename) and covered by pre-write rollback snapshot tests in `test/syncEngine.test.mjs`.
- Preserve strict per-vault isolation for `_Study_Chronicles/` (`isolateStudyChroniclesPerVault: true`), `_IRB_Key_Local_Only/`, and `data.json` secrets, and keep `vault-fleet-secrets.json` (`0600`, AES-256-GCM / OS keychain) strictly outside all vault folders.
- Avoid `!important` in `styles.css`; scope selectors under `.vfs-matrix-root` or `.modal.vfs-modal-wide`.
- **Shared Module Byte-Parity (`cmp -s`):** Shared pure-JS cores and cross-app `pipeline-guide-*` modules across the 16-repository Aporia Atelier suite must remain byte-identical across every consuming repository and pass all unit tests + Zero-PII checks before opening a pull request.

## Pull Requests

1. Fork the repository and create a focused branch from `main`.
2. Add or update unit tests using synthetic, zero-PII fixtures for any behavioral change.
3. Verify all build, test, and privacy checks above pass with zero errors before submitting your pull request.
