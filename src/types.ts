export type VaultRoleProfile = "full" | "lite" | "reference" | "custom";

export type DataJsonSyncMode = "never" | "seed-missing-scrubbed" | "overwrite-scrubbed";

export interface VaultPinnedIncludes {
  plugins?: string[];
  snippets?: string[];
  themes?: string[];
  corePlugins?: string[];
}

export interface RolePresetPolicy {
  label: string;
  inheritGlobal: boolean;
  excludedPlugins: string[];
  excludedSnippets: string[];
  excludedThemes: string[];
  excludedCorePlugins: string[];
}

export interface GlobalFleetPolicy {
  defaultExcludedPlugins: string[];
  defaultExcludedSnippets: string[];
  defaultExcludedThemes: string[];
  defaultExcludedCorePlugins: string[];
  rolePresets: Record<VaultRoleProfile, RolePresetPolicy>;
}

export interface TrackedVaultConfig {
  path: string;
  name: string;
  enabledInFleet: boolean;
  hidden?: boolean;
  excludeFromSecrets?: boolean;
  excludeFromAutoSync?: boolean;
  inheritGlobalPolicy?: boolean;
  isolatedVault?: boolean;
  pinnedIncludes?: VaultPinnedIncludes;
  profile: VaultRoleProfile;
  excludedPlugins: string[];
  excludedSnippets: string[];
  excludedThemes: string[];
  excludedCorePlugins: string[];
  configDir?: string;
  addedSource: "obsidian-json" | "parent-scan" | "manual";
}

export type SecretPreferredBackend =
  | "auto"
  | "safeStorage"
  | "secret-tool"
  | "file-0600";

export interface SecretSyncSettings {
  enabled: boolean;
  autoPullOnOpen: boolean;
  autoPushOnSave: boolean;
  overwriteExisting: boolean;
  requireEncryption?: boolean;
  preferredBackend?: SecretPreferredBackend;
}

export interface AutoSyncLogEntry {
  timestamp: string;
  sourceVaultName: string;
  targetVaultNames: string[];
  items: string[];
  actionsCount: number;
}

export interface AutoSyncSettings {
  enabled: boolean;
  communityPlugins: boolean;
  enableNewPlugins: boolean;
  cssSnippets: boolean;
  themes: boolean;
  debounceMs: number;
  showToasts: boolean;
  recentLog: AutoSyncLogEntry[];
}

export interface SyncCategorySettings {
  communityPlugins: boolean;
  enableSyncedPlugins: boolean;
  cssSnippets: boolean;
  enableSyncedSnippets: boolean;
  themes: boolean;
  corePlugins: boolean;
  hotkeysAdditive: boolean;
  dataJsonMode: DataJsonSyncMode;
  isolateStudyChroniclesPerVault?: boolean;
}

export interface SharedFleetState {
  schemaVersion: number;
  vaults: Record<string, TrackedVaultConfig>;
  globalPolicy?: GlobalFleetPolicy;
  syncCategories: SyncCategorySettings;
  secretSync: SecretSyncSettings;
  autoSync: AutoSyncSettings;
  startupDriftCheck: boolean;
  maxBackupsPerVault: number;
  customSecretPatterns: string[];
  lastSyncSummary?: {
    timestamp: string;
    sourceVaultName: string;
    actionsCount: number;
    targetVaultNames: string[];
  };
}

export interface DiscoveredVaultStatus {
  config: TrackedVaultConfig;
  exists: boolean;
  hasObsidianDir: boolean;
  configDirName: string;
  isOpenInObsidian: boolean;
  isCurrentVault: boolean;
  obsidianVaultId?: string;
  lastOpenedTs?: number;
  installedPluginCount: number;
  enabledPluginCount: number;
  snippetCount: number;
  themeCount: number;
}

export interface VaultPluginInstance {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  minAppVersion: string;
  isDesktopOnly: boolean;
  enabled: boolean;
  codeHash: string;
  hasDataJson: boolean;
  mtimeMs: number;
}

export interface FleetPluginRow {
  id: string;
  name: string;
  author: string;
  description: string;
  bestVaultPath: string;
  bestVersion: string;
  bestCodeHash: string;
  byVault: Record<string, VaultPluginInstance | null>;
  hasDrift: boolean;
}

export interface VaultSnippetInstance {
  name: string;
  enabled: boolean;
  hash: string;
  sizeBytes: number;
  mtimeMs: number;
}

export interface FleetSnippetRow {
  name: string;
  bestVaultPath: string;
  bestHash: string;
  byVault: Record<string, VaultSnippetInstance | null>;
  hasDrift: boolean;
}

export interface VaultThemeInstance {
  name: string;
  version: string;
  author: string;
  hash: string;
  isActiveTheme: boolean;
  mtimeMs: number;
}

export interface FleetThemeRow {
  name: string;
  author: string;
  bestVaultPath: string;
  bestVersion: string;
  bestHash: string;
  byVault: Record<string, VaultThemeInstance | null>;
  hasDrift: boolean;
}

export interface FleetCorePluginRow {
  id: string;
  byVault: Record<string, boolean | undefined>;
  hasDrift: boolean;
}

/** A single normalized key chord as stored in Obsidian's `hotkeys.json`. */
export interface HotkeyChord {
  modifiers: string[];
  key: string;
}

/**
 * Per-vault state of one command's custom hotkey.
 * - `missing`: command ID absent from `hotkeys.json` (Obsidian default applies).
 * - `unbound`: command ID present with an explicit empty array `[]`.
 * - `bound`: command ID present with one or more chords.
 */
export type HotkeyCellStatus = "missing" | "bound" | "unbound";

export interface VaultHotkeyCell {
  status: HotkeyCellStatus;
  bindings: HotkeyChord[];
  formatted: string;
  pluginInstalled: boolean;
  chordCollisions: string[];
}

export interface HotkeyMatrixRow {
  commandId: string;
  ownerPluginId: string | null;
  byVault: Record<string, VaultHotkeyCell>;
  hasDrift: boolean;
  hasConflict: boolean;
}

export type HotkeyActionMode = "merge-all" | "set-command" | "remove-command";

export type HotkeyCommandBuildMode = "push-missing" | "overwrite" | "remove";

export interface FleetSnapshot {
  generatedAt: number;
  currentVaultPath: string;
  vaults: DiscoveredVaultStatus[];
  plugins: FleetPluginRow[];
  snippets: FleetSnippetRow[];
  themes: FleetThemeRow[];
  corePlugins: FleetCorePluginRow[];
  /** Kept for backwards compatibility: number of command IDs in each vault's hotkeys.json. */
  hotkeyCountsByVault: Record<string, number>;
  hotkeys: HotkeyMatrixRow[];
  /** vaultPath → canonical chord key → command IDs bound to that chord in that vault. */
  hotkeyChordIndexByVault: Record<string, Record<string, string[]>>;
}

export type SyncActionCategory =
  | "plugin"
  | "plugin-data"
  | "snippet"
  | "theme"
  | "core-plugin"
  | "hotkeys";

export type SyncOperationType =
  | "install"
  | "update"
  | "enable-state"
  | "merge"
  | "remove";

/** How a bulk sync treats differences between the source vault and each target. */
export type BulkSyncMode = "update" | "mirror";

export interface BulkSyncOptions {
  /** `update` (default): add missing items and upgrades only. `mirror`: make targets match the source. */
  mode?: BulkSyncMode;
  /** Mirror only: uninstall plugins/snippets/themes the source does not have (default: just turn them off). */
  uninstallExtras?: boolean;
  /** Plugin IDs that are never disabled or removed by mirror mode (defaults to this plugin). */
  protectedPluginIds?: string[];
}

/** Human-facing classification of a planned change (drives preview tags and notes). */
export type SyncChangeKind =
  | "install"
  | "upgrade"
  | "downgrade"
  | "replace"
  | "enable"
  | "disable"
  | "remove"
  | "merge"
  | "set"
  | "unset";

export interface SyncAction {
  id: string;
  category: SyncActionCategory;
  operation: SyncOperationType;
  itemId: string;
  itemLabel: string;
  sourceVaultPath: string;
  sourceVaultName: string;
  targetVaultPath: string;
  targetVaultName: string;
  enableInTarget?: boolean;
  /** Hotkeys only: command ID targeted by `set-command` / `remove-command`. */
  hotkeyCommandId?: string;
  /** Hotkeys only: defaults to `merge-all` (additive merge of missing commands). */
  hotkeyMode?: HotkeyActionMode;
  /** Plugins/snippets: set enabled state to exactly `enableInTarget` (mirror mode). */
  exactEnableState?: boolean;
  changeKind?: SyncChangeKind;
  /** One-line explanation shown under the action in the preview. */
  note?: string;
  fromDetail: string;
  toDetail: string;
  targetIsOpenWarning: boolean;
  selected: boolean;
}

export interface SyncPlan {
  sourceVaultPath: string;
  sourceVaultName: string;
  actions: SyncAction[];
  skippedExcludedCount: number;
  mode?: BulkSyncMode;
  uninstallExtras?: boolean;
  /** Changes left unchecked because the target already has a newer copy. */
  uncheckedOlderCount?: number;
}

export interface BackupEntryRecord {
  relativePath: string;
  existedBefore: boolean;
  isDirectory?: boolean;
}

export interface BackupManifest {
  backupId: string;
  createdAt: string;
  sourceVaultName: string;
  targetVaultPath: string;
  targetVaultName: string;
  summary: string;
  entries: BackupEntryRecord[];
}

export interface SecretScrubResult {
  scrubbedData: unknown;
  scrubbedKeyPaths: string[];
}

export interface SyncExecutionResult {
  executedCount: number;
  failedActions: Array<{ action: SyncAction; error: string }>;
  createdBackups: BackupManifest[];
  scrubbedKeysByTarget: Record<string, string[]>;
}

// ── v2.0.0 Suite Sync & Researcher Profile Blueprint Types ──────────────────

export type SuiteAssetChannelId =
  | "palettes"
  | "objectives"
  | "templates"
  | "blueprints"
  | "bases"
  | "frontmatter-map"
  | "uv-lens";

export interface SuiteAssetVaultStatus {
  present: boolean;
  summary: string;
  hash: string;
  itemCount: number;
}

export interface FleetSuiteAssetRow {
  channelId: SuiteAssetChannelId;
  label: string;
  description: string;
  ownerPluginId: string | null;
  byVault: Record<string, SuiteAssetVaultStatus>;
  hasDrift: boolean;
}

export interface SuiteAssetSyncAction {
  channelId: SuiteAssetChannelId;
  label: string;
  sourceVaultPath: string;
  sourceVaultName: string;
  targetVaultPath: string;
  targetVaultName: string;
  summary: string;
  targetSummary: string;
  selected: boolean;
}

export interface SuiteAssetSyncPlan {
  sourceVaultPath: string;
  sourceVaultName: string;
  actions: SuiteAssetSyncAction[];
  skippedIsolatedCount: number;
  skippedExcludedCount: number;
}

export interface PortableFrontmatterMapConfig {
  schema: "aa-frontmatter-map-v1";
  preset: "clean" | "namespaced" | "legacy" | "custom";
  keys: Record<string, string>;
}

export type PortableUvChannelId = "query" | "study" | "methods" | "imrad";

export type PortableUvLensCustomTerm =
  | string
  | { label: string; channel: PortableUvChannelId };

export interface PortableUvLensConfig {
  schema: "aporia-uv-lens-v1";
  uvEnabled: boolean;
  channels: Record<PortableUvChannelId, boolean>;
  enabledChannels: Record<PortableUvChannelId, boolean>;
  channelColors: Record<PortableUvChannelId, string>;
  dimStrength: "subtle" | "balanced" | "deep";
  customTerms: PortableUvLensCustomTerm[];
}

export interface PortableSuiteConfig {
  palettes?: Record<string, Record<string, unknown>>;
  objectives?: Record<string, Record<string, unknown>>;
  templates?: Record<string, Record<string, unknown>>;
  blueprints?: Record<string, Record<string, unknown>>;
  bases?: Record<string, string>;
  "frontmatter-map"?: PortableFrontmatterMapConfig;
  "uv-lens"?: PortableUvLensConfig;
}

export interface FleetProfileBlueprint {
  format: "aporia-fleet-profile-v1";
  schemaVersion: 1;
  name: string;
  description: string;
  roleProfile: VaultRoleProfile;
  exportedAt: string;
  plugins: {
    installedIds: string[];
    enabledIds: string[];
  };
  snippets: {
    files: Record<string, string>;
    enabledNames: string[];
  };
  themes: {
    names: string[];
    activeTheme: string;
  };
  corePlugins: Record<string, boolean>;
  hotkeys: Record<string, HotkeyChord[]>;
  suiteConfig?: PortableSuiteConfig;
}

export interface BlueprintApplyPlan {
  blueprintName: string;
  targetVaultPath: string;
  targetVaultName: string;
  isolatedBlocked: boolean;
  pluginsToEnable: string[];
  pluginsMissingLocally: string[];
  snippetsToWrite: string[];
  corePluginChanges: string[];
  hotkeyChanges: string[];
  suiteChannelsToMerge: SuiteAssetChannelId[];
  skippedExcluded: string[];
}

export interface BlueprintApplyResult {
  backup: BackupManifest | null;
  appliedCount: number;
  skippedExcluded: string[];
  missingPlugins: string[];
  warnings: string[];
}
