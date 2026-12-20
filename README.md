# Vault Fleet Sync

**Vault Fleet Sync** is a desktop Obsidian plugin for managing and synchronizing community plugins, CSS snippets, installed themes, core plugin toggles, and hotkeys across multiple local vaults from a single interactive **Vault × Extension Fleet Matrix**.

![Vault Fleet Sync Interactive 2D Matrix View](docs/fleet-matrix-screenshot.png)

## Why Vault Fleet Sync?

Obsidian isolates `.obsidian/` configurations per vault. Maintaining three or four specialized vaults (for example, an academic research vault, a knowledge base, a work vault, and a lightweight field-notes vault) normally forces repeated plugin installations, version updates, and manual snippet copying.

![Vault Fleet Sync 100% Offline Multi-Vault Synchronization Pipeline](docs/fleet-architecture.svg)

Vault Fleet Sync treats your local vaults as a managed fleet while respecting each vault's distinct identity:

- **Auto-Discovered "Vault Names" Roster**: Automatically reads Obsidian's `obsidian.json` registry across Linux (native XDG, Flatpak `md.obsidian.Obsidian`, Snap), macOS, and Windows. Easily toggle vaults active/paused, scan sibling vault folders in one click, add custom vault paths, or remove retired vaults.
- **Shared Fleet Registry**: Vault roster customizations and per-vault exclusion rules persist in a shared `vault-fleet-sync.json` inside Obsidian's global config directory so every vault in your fleet sees the same configuration immediately.
- **Interactive Fleet Matrix View** (with a theme-aware vector logo bento beside the **Vault Fleet Sync** title matching the per-tab bento banners):
  - **1-Click Cell Push / Pull / Toggle**: Click `+ Install` on any missing cell, `↻` on any outdated or code-drifted cell (verified via SHA-256 content hashes, not just `manifest.json` version strings), or `✓` to toggle enabled state.
  - **1-Click Push Newest**: Push the newest fleet copy of a single plugin, CSS snippet, or theme across all active vaults that need it—skipping already-matching and excluded vaults.
  - **Live Hot-Reload on Pull**: Pulling, updating, disabling, or removing a plugin in your currently open vault updates plugin state immediately without restarting Obsidian.
- **Beyond Community Plugins**:
  - **CSS Snippets** (`.obsidian/snippets/*.css` + additive `appearance.json` merge that preserves target-only snippets).
  - **Installed Themes** (`.obsidian/themes/*`).
  - **Core Plugin Toggles** (`core-plugins.json`, including `bases`, `canvas`, `bookmarks`, `workspaces`).
  - **Hotkeys Diff Matrix** (`hotkeys.json`): compare every custom hotkey across vaults side by side, then push, overwrite, or remove individual bindings (see below). The additive bulk merge copies missing bindings without overwriting target vault shortcuts.
- **Per-Vault Exclusions**: Pin plugins, CSS snippets, installed themes, or core plugins that should never be pushed to a lightweight vault (including a one-click *"Exclude plugins not currently in this vault"* preset).
- **Performance & Suite Integration (`v1.7.0`)**: Mtime/size-keyed SHA-256 directory hash caching, per-vault custom `configDir` support, debounced status bar refresh, rollback-backed single-cell toggles with live internal reloaders, peer-window hot-reload on Autopilot updates, and `window.__researcherSuiteRegistry` registration (`layer: "infra"`).
- **Secret-Safe `data.json` Policy & Opt-In Local SecretStorage Relay**: Per-vault `data.json` files remain isolated by default (with automatic secret-key scrubbing when settings sync is invoked). For modern plugins using Obsidian 1.11.4+ `SecretStorage` (such as API keys for Gemini, Anthropic, OpenAI, or Zotero), the **Secrets & keys** tab provides an optional, disabled-by-default device-local relay (`vault-fleet-secrets.json`, owner-only `0600`, strictly outside all vault folders) with one-click Push/Pull, automatic pull on vault open/focus, per-vault exclusions, and one-click relay wiping.
- **Atomic Writes & Automatic Rollback Snapshots**: Every write uses temporary staging files + atomic rename, and records a timestamped pre-sync backup in `.obsidian/.vault-fleet-backups/` with one-click snapshot restore.
- **Opt-In Live Fleet Auto-Sync ("Autopilot")**: Disabled by default behind a high-friction confirmation dialog; when armed, automatically propagates newly installed or updated plugins (plus optional CSS snippets and themes) across participating vaults with pulsing emerald live-status beacons inside crimson warning banners, a full-table crimson warning outline, a 1-click kill switch, multi-window lock + hash-watermark loop guards, and automatic rollback snapshots before every write.
- **1-Click Install in All Vaults**: Install or update Vault Fleet Sync itself across every active vault (and turn it on there) from Settings or the Fleet Matrix toolbar without touching your other plugins, settings, or notes.

## Source vault, sync modes & push newest

- **Source vault**: Pick the reference vault from the **Source vault** dropdown in the matrix header (persisted across sessions). Its column is outlined with a `◆ Source` tag across every table, and a compact source strip under the header summarizes what it controls. Changing the source only updates the view—nothing is written until you confirm a sync.
- **Sync from `<Source>`… (two modes in the preview modal)**:
  - **Add & update (safe)** *(default)*: Installs items the source has that targets are missing, and upgrades older copies. Target-only extras are never removed or turned off. If a target already has a newer version or more recently modified files, that row is listed but **unchecked** by default (highlighted by an `N unchecked: target is newer` badge) so nothing up to date is downgraded unless you explicitly check it.
  - **Mirror `<Source>` exactly**: Brings each target into exact alignment with the source—same plugin, snippet, and theme versions, same enabled/disabled sets, same active theme, same core plugin toggles, and same custom hotkeys. Target-only extras are turned off by default, or uninstalled if you check **Also uninstall plugins, snippets, and themes that `<Source>` doesn't have**. Vault Fleet Sync itself is protected from being disabled or uninstalled, per-vault exclusions still apply, `data.json` follows your configured settings policy, and every modified or removed item is saved in a rollback snapshot first.
- **Match `<Source>`… (single-vault mirror)**: On any non-source card in the **Vault names & backups** tab, click **Match `<Source>`…** to preview mirroring the source into that vault alone (you can still switch back to safe **Add & update** mode inside the preview).
- **Push newest → (per-row button)**: On plugin, snippet, and theme rows, **Push newest →** always copies the newest copy anywhere in the fleet—regardless of which vault is picked as Source—into active vaults that are missing or behind. Its tooltip names the exact source and target vaults, and the button disables automatically when every active vault already matches.
- **Rescan vaults**: Re-reads all fleet vaults from disk and redraws the tables without writing anything.

## Matrix Cell States & Safe Bulk Sync

![Dry-Run Fleet Sync Preview Modal and Vault Roster with Rollback Snapshots](docs/preview-and-roster.svg)

| Matrix Cell Pill | Meaning | 1-Click Action |
| :--- | :--- | :--- |
| `✓ v1.12.0` | Installed, enabled, and byte-identical (SHA-256) to fleet latest | Toggle plugin/snippet off in that vault |
| `◐ v0.5.68 off` | Installed and up-to-date, currently disabled in that vault | Enable plugin/snippet in that vault |
| `↻ v1.10.0 → v1.12.0` / `↻ (drift)` | Older version or SHA-256 code drift at matching semver | Update vault cell directly from latest fleet copy |
| `+ Install` | Missing from that active vault | Install directly into that vault (with pre-sync backup) |
| `⊘ Excluded` | Pinned out of that vault via per-vault exclusions | Remove exclusion rule for that vault |

## Hotkeys Diff Matrix

Open **⚙️ Core & hotkeys → ⌨️ Hotkeys** to see each custom command binding from every vault's `hotkeys.json` as keycaps (`Ctrl+R` on Linux/Windows, `⌘R` on macOS). The source vault picked in the header is the reference column.

| Cell | Meaning | 1-Click Action |
| :--- | :--- | :--- |
| `Alt+F` (emerald) | Matches the source binding | — |
| `+ Alt+F` (dashed violet) | Source has a binding, this vault does not | Push only this hotkey to only this vault |
| `⚠ Alt+S` (amber) | Conflicts with the source binding | Confirm and overwrite with the source binding |
| `Alt+S` (neutral) | Only this vault has a binding | Pull it into the source vault |
| `⊘ Unbound` | Explicitly unbound (`[]`), distinct from not set | — |
| `— Not set` | No custom binding (Obsidian default applies) | — |

- `⚡` marks a chord collision with another command in that vault, and `⚠` marks a vault where the command's owner plugin is not installed.
- Row actions: **Push →** (only vaults missing the hotkey), **Overwrite →** (reviewed in the preview modal), and **✕** (reviewed removal).
- Shift-click a cell to remove that vault's binding, or right-click it for more options.
- Search matches command names, command IDs, or keys such as `Alt+F`.
- Every write saves a rollback snapshot of `hotkeys.json` first, and changes to the open vault apply immediately.

## Live Fleet Auto-Sync (Autopilot)

![Vault Fleet Sync Live Fleet Auto-Sync Armed Mode](docs/live-auto-sync-armed.svg)

**Live Fleet Auto-Sync** is an optional, **disabled-by-default** background watcher that keeps your local Obsidian vaults automatically synchronized whenever you install or update an extension in any participating vault—so adding a plugin in one vault seamlessly rolls it out across your entire fleet after a configurable quiet debounce (default `3.5s`).

| Safeguard | How It Protects Your Vaults |
| :--- | :--- |
| **High-Friction Opt-In** | Always opens an explicit warning & scope modal (`Community plugins`, opt-in `Enable newly pushed plugins`, `CSS snippets`, `Themes`, and per-vault inclusion checkboxes) before arming. |
| **Unmistakable Armed Signals** | Displays matching pulsing emerald radar lights in the status bar (`Fleet auto-sync on`, reserving red in the status bar strictly for sync errors), the crimson header pill (`AUTO-SYNC ARMED`), and the sticky crimson warning banner (with a live 20-entry Activity Log + **⏹ Disarm auto-sync** kill switch), alongside a glowing crimson warning frame around the entire Fleet Matrix table. |
| **Additive & Newer-Only** | **Never** auto-deletes extensions, **never** downgrades a newer version, and **never** touches `data.json` settings or secrets. |
| **Half-Write Integrity Gate** | Waits `3.5s` of filesystem quiet and verifies `manifest.json` parses cleanly + `main.js` is non-empty before copying. |
| **Multi-Window Loop Proof** | Device-local atomic lock (`vault-fleet-autosync.lock.json`, `20s` stale-lock recovery) and content-hash watermarks (`vault-fleet-autosync-watermarks.json`, mode `0600`, strictly outside vault folders) prevent concurrent write races and echo loops across open Obsidian windows. |
| **Always Reversible** | Every automatic push runs through the standard pre-write Rollback Snapshot pipeline, and can be disarmed instantly from the red banner, **Settings → Vault Fleet Sync**, or **Command Palette → Disarm live fleet auto-sync (kill switch)**. |

## Usage

1. Click the **Layers** ribbon icon (or run **Vault Fleet Sync: Open fleet matrix** from the Command Palette).
2. Review your auto-discovered vaults under **Settings → Vault Fleet Sync → Vault names** (or the **Vault names & backups** tab in the matrix).
3. Use **Push newest →** on any individual plugin, snippet, or theme row, click individual matrix cells, click **Match `<Source>`…** on a vault card, or click **Sync from `<Source>`…** to review a dry-run diff (in safe **Add & update** or **Mirror exactly** mode) before executing a bulk sync.

## Building from Source

```bash
npm install
npm run build
npm test
```

## Installation

### Via BRAT

1. Install the **BRAT** plugin from Obsidian Community Plugins.
2. Open **BRAT → Add Beta plugin** and enter `Asstrole/obsidian-vault-fleet-sync`.
3. Enable **Vault Fleet Sync** under **Settings → Community plugins**.

### Manual Installation

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest GitHub Release](https://github.com/Asstrole/obsidian-vault-fleet-sync/releases).
2. Place them inside `<your-vault>/.obsidian/plugins/vault-fleet-sync/`.
3. Reload Obsidian and enable **Vault Fleet Sync** (then click **Install in all vaults** to install it across the rest of your local vaults in one click).

## Network, Filesystem & Privacy Disclosure

- **100% Offline & Zero Telemetry**: Vault Fleet Sync makes **zero network requests**, transmits no telemetry or analytics, and connects to no external APIs or cloud services.
- **Cross-Vault Configuration Scope (`isDesktopOnly: true`)**: To synchronize extensions across your local vaults, this plugin reads Obsidian's desktop vault registry (`obsidian.json`), stores shared fleet roster and exclusion settings in `vault-fleet-sync.json` inside your local Obsidian configuration directory, and reads/writes `.obsidian/` configuration files (`plugins/`, `snippets/`, `themes/`, `community-plugins.json`, `appearance.json`, `core-plugins.json`, `hotkeys.json`, and rollback snapshots under `.obsidian/.vault-fleet-backups/`) across the local vault paths enabled in your fleet.
- **Note & Secret Isolation**: The plugin never reads or modifies your Markdown notes or vault attachments, and per-vault `data.json` files remain isolated by default (with automatic secret-key scrubbing when settings sync is explicitly invoked). When the opt-in **Local SecretStorage relay** is explicitly enabled by the user, selected Obsidian `SecretStorage` keys are staged strictly outside all vault directories in `vault-fleet-secrets.json` (mode `0600` on POSIX) inside your local Obsidian configuration directory so credentials never enter vault-synced `.obsidian/` folders, cloud backups, or Git repositories. When opt-in **Live Fleet Auto-Sync** is armed, device-local coordination files (`vault-fleet-autosync.lock.json` and `vault-fleet-autosync-watermarks.json`, mode `0600` on POSIX) are likewise kept strictly outside all vault directories inside Obsidian's local configuration directory.

## License

MIT
