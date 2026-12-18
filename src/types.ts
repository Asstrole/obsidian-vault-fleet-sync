export type VaultRoleProfile = "full" | "lite" | "reference" | "custom";

export type DataJsonSyncMode = "never" | "seed-missing-scrubbed" | "overwrite-scrubbed";

export interface TrackedVaultConfig {
  path: string;
  name: string;
  enabledInFleet: boolean;
  hidden?: boolean;
  excludeFromSecrets?: boolean;
  profile: VaultRoleProfile;
  excludedPlugins: string[];
  excludedSnippets: string[];
  excludedThemes: string[];
  excludedCorePlugins: string[];
  addedSource: "obsidian-json" | "parent-scan" | "manual";
}

export interface SecretSyncSettings {
  enabled: boolean;
  autoPullOnOpen: boolean;
  autoPushOnSave: boolean;
  overwriteExisting: boolean;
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
}

export interface SharedFleetState {
  schemaVersion: number;
  vaults: Record<string, TrackedVaultConfig>;
  syncCategories: SyncCategorySettings;
  secretSync: SecretSyncSettings;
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

export interface FleetSnapshot {
  generatedAt: number;
  currentVaultPath: string;
  vaults: DiscoveredVaultStatus[];
  plugins: FleetPluginRow[];
  snippets: FleetSnippetRow[];
  themes: FleetThemeRow[];
  corePlugins: FleetCorePluginRow[];
  hotkeyCountsByVault: Record<string, number>;
}

export type SyncActionCategory =
  | "plugin"
  | "plugin-data"
  | "snippet"
  | "theme"
  | "core-plugin"
  | "hotkeys";

export type SyncOperationType = "install" | "update" | "enable-state" | "merge";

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
