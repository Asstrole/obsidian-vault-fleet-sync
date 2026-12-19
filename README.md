# Vault Fleet Sync

**Vault Fleet Sync** is a desktop Obsidian plugin for managing and synchronizing community plugins, CSS snippets, installed themes, core plugin toggles, and hotkeys across multiple local vaults from a single interactive **Vault × Extension Fleet Matrix**.

![Vault Fleet Sync Interactive 2D Matrix View](docs/fleet-matrix-screenshot.png)

## Why Vault Fleet Sync?

Obsidian isolates `.obsidian/` configurations per vault. Maintaining three or four specialized vaults (for example, an academic research vault, a knowledge base, a work vault, and a lightweight field-notes vault) normally forces repeated plugin installations, version updates, and manual snippet copying.

![Vault Fleet Sync 100% Offline Multi-Vault Synchronization Pipeline](docs/fleet-architecture.svg)

Vault Fleet Sync treats your local vaults as a managed fleet while respecting each vault's distinct identity:

- **Auto-Discovered "Vault Names" Roster**: Automatically reads Obsidian's `obsidian.json` registry across Linux (native XDG, Flatpak `md.obsidian.Obsidian`, Snap), macOS, and Windows. Easily toggle vaults active/paused, scan sibling vault folders in one click, add custom vault paths, or remove retired vaults.
- **Shared Fleet Registry**: Vault roster customizations and per-vault exclusion rules persist in a shared `vault-fleet-sync.json` inside Obsidian's global config directory so every vault in your fleet sees the same configuration immediately.
- **Interactive Fleet Matrix View**:
  - **1-Click Cell Push / Pull / Toggle**: Click `+ Install` on any missing cell, `↻` on any outdated or code-drifted cell (verified via SHA-256 content hashes, not just `manifest.json` version strings), or `✓` to toggle enabled state.
  - **1-Click Row Broadcast**: Push a single newly installed plugin (such as `bases-utilities`) or an updated CSS snippet across all active vaults without running a full bulk sync.
  - **Live Hot-Reload on Pull**: Pulling or updating a plugin into your currently open vault reloads plugin manifests immediately without restarting Obsidian.
- **Beyond Community Plugins**:
  - **CSS Snippets** (`.obsidian/snippets/*.css` + additive `appearance.json` merge that preserves target-only snippets).
  - **Installed Themes** (`.obsidian/themes/*`).
  - **Core Plugin Toggles** (`core-plugins.json`, including `bases`, `canvas`, `bookmarks`, `workspaces`).
  - **Hotkeys Diff Matrix** (`hotkeys.json`): compare every custom hotkey across vaults side by side, then push, overwrite, or remove individual bindings (see below). The additive bulk merge copies missing bindings without overwriting target vault shortcuts.
- **Per-Vault Exclusions**: Pin plugins or snippets that should never be pushed to a lightweight vault (including a one-click *"Exclude plugins not currently in this vault"* preset).
- **Secret-Safe `data.json` Policy & Opt-In Local SecretStorage Relay**: Per-vault `data.json` files remain isolated by default (with automatic secret-key scrubbing when settings sync is invoked). For modern plugins using Obsidian 1.11.4+ `SecretStorage` (such as API keys for Gemini, Anthropic, OpenAI, or Zotero), the **Secrets & keys** tab provides an optional, disabled-by-default device-local relay (`vault-fleet-secrets.json`, owner-only `0600`, strictly outside all vault folders) with one-click Push/Pull, automatic pull on vault open/focus, per-vault exclusions, and one-click relay wiping.
- **Atomic Writes & Automatic Rollback Snapshots**: Every write uses temporary staging files + atomic rename, and records a timestamped pre-sync backup in `.obsidian/.vault-fleet-backups/` with one-click snapshot restore.
- **1-Click Self-Bootstrap**: Propagate Vault Fleet Sync itself to all active vaults from Settings or the Fleet Matrix toolbar.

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

## Usage

1. Click the **Layers** ribbon icon (or run **Vault Fleet Sync: Open fleet matrix** from the Command Palette).
2. Review your auto-discovered vaults under **Settings → Vault Fleet Sync → Vault names** (or the **Vault names & backups** tab in the matrix).
3. Use **Broadcast →** on any individual plugin row, click individual matrix cells, or click **Preview & sync fleet...** to review a dry-run diff before executing a bulk sync.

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
3. Reload Obsidian and enable **Vault Fleet Sync** (then click **Bootstrap to all vaults** to install it across the rest of your local vaults in one click).

## Network, Filesystem & Privacy Disclosure

- **100% Offline & Zero Telemetry**: Vault Fleet Sync makes **zero network requests**, transmits no telemetry or analytics, and connects to no external APIs or cloud services.
- **Cross-Vault Configuration Scope (`isDesktopOnly: true`)**: To synchronize extensions across your local vaults, this plugin reads Obsidian's desktop vault registry (`obsidian.json`), stores shared fleet roster and exclusion settings in `vault-fleet-sync.json` inside your local Obsidian configuration directory, and reads/writes `.obsidian/` configuration files (`plugins/`, `snippets/`, `themes/`, `community-plugins.json`, `appearance.json`, `core-plugins.json`, `hotkeys.json`, and rollback snapshots under `.obsidian/.vault-fleet-backups/`) across the local vault paths enabled in your fleet.
- **Note & Secret Isolation**: The plugin never reads or modifies your Markdown notes or vault attachments, and per-vault `data.json` files remain isolated by default (with automatic secret-key scrubbing when settings sync is explicitly invoked). When the opt-in **Local SecretStorage relay** is explicitly enabled by the user, selected Obsidian `SecretStorage` keys are staged strictly outside all vault directories in `vault-fleet-secrets.json` (mode `0600` on POSIX) inside your local Obsidian configuration directory so credentials never enter vault-synced `.obsidian/` folders, cloud backups, or Git repositories.

## License

MIT
