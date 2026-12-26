import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { createDefaultGlobalPolicy, sanitizeGlobalPolicy } from "./inheritance";
import {
  AutoSyncLogEntry,
  DiscoveredVaultStatus,
  SharedFleetState,
  TrackedVaultConfig,
} from "./types";

export const AUTO_SYNC_DEFAULT_DEBOUNCE_MS = 3500;
export const AUTO_SYNC_MIN_DEBOUNCE_MS = 1500;
export const AUTO_SYNC_MAX_DEBOUNCE_MS = 15000;
export const AUTO_SYNC_MAX_LOG_ENTRIES = 20;

export function clampAutoSyncDebounceMs(ms: unknown): number {
  if (typeof ms !== "number" || !Number.isFinite(ms)) {
    return AUTO_SYNC_DEFAULT_DEBOUNCE_MS;
  }
  return Math.min(
    AUTO_SYNC_MAX_DEBOUNCE_MS,
    Math.max(AUTO_SYNC_MIN_DEBOUNCE_MS, Math.round(ms))
  );
}

function sanitizeAutoSyncLog(raw: unknown): AutoSyncLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: AutoSyncLogEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const rec = item as Partial<AutoSyncLogEntry>;
    if (typeof rec.timestamp !== "string" || typeof rec.sourceVaultName !== "string") {
      continue;
    }
    const targetVaultNames = Array.isArray(rec.targetVaultNames)
      ? rec.targetVaultNames.filter((x): x is string => typeof x === "string")
      : [];
    const items = Array.isArray(rec.items)
      ? rec.items.filter((x): x is string => typeof x === "string")
      : [];
    const actionsCount =
      typeof rec.actionsCount === "number" && Number.isFinite(rec.actionsCount)
        ? Math.max(0, Math.round(rec.actionsCount))
        : items.length;
    entries.push({
      timestamp: rec.timestamp,
      sourceVaultName: rec.sourceVaultName,
      targetVaultNames,
      items,
      actionsCount,
    });
    if (entries.length >= AUTO_SYNC_MAX_LOG_ENTRIES) break;
  }
  return entries;
}

export interface ObsidianRegistryEntry {
  id: string;
  path: string;
  ts?: number;
  open?: boolean;
}

export interface VaultRegistryOptions {
  currentVaultPath: string;
  currentConfigDirName?: string;
  customObsidianJsonPaths?: string[];
  customSharedStatePath?: string;
}

const DEFAULT_CONFIG_DIR_PARTS = ["", "obsidian"];

function defaultConfigFolderName(): string {
  return DEFAULT_CONFIG_DIR_PARTS.join(".");
}

function parseJsonUnknown(raw: string): unknown {
  return JSON.parse(raw) as unknown;
}

export function normalizeVaultPath(rawPath: string): string {
  const expanded =
    rawPath.startsWith("~/") || rawPath === "~"
      ? path.join(os.homedir(), rawPath.slice(1))
      : rawPath;
  const resolved = path.resolve(expanded);
  try {
    return fs.existsSync(resolved) ? fs.realpathSync(resolved) : resolved;
  } catch {
    return resolved;
  }
}

export function createDefaultFleetState(): SharedFleetState {
  return {
    schemaVersion: 2,
    vaults: {},
    globalPolicy: createDefaultGlobalPolicy(),
    syncCategories: {
      communityPlugins: true,
      enableSyncedPlugins: true,
      cssSnippets: true,
      enableSyncedSnippets: true,
      themes: true,
      corePlugins: false,
      hotkeysAdditive: false,
      dataJsonMode: "never",
      isolateStudyChroniclesPerVault: true,
    },
    secretSync: {
      enabled: false,
      autoPullOnOpen: true,
      autoPushOnSave: false,
      overwriteExisting: false,
      requireEncryption: true,
      preferredBackend: "auto",
    },
    autoSync: {
      enabled: false,
      communityPlugins: true,
      enableNewPlugins: false,
      cssSnippets: false,
      themes: false,
      debounceMs: AUTO_SYNC_DEFAULT_DEBOUNCE_MS,
      showToasts: true,
      recentLog: [],
    },
    startupDriftCheck: true,
    maxBackupsPerVault: 10,
    customSecretPatterns: [],
  };
}

export function getCandidateObsidianJsonPaths(customPaths?: string[]): string[] {
  if (customPaths && customPaths.length > 0) {
    return customPaths;
  }

  const home = os.homedir();
  const candidates: string[] = [];

  if (process.platform === "win32") {
    const appData = process.env.APPDATA || path.join(home, "AppData", "Roaming");
    candidates.push(path.join(appData, "obsidian", "obsidian.json"));
  } else if (process.platform === "darwin") {
    candidates.push(
      path.join(home, "Library", "Application Support", "obsidian", "obsidian.json")
    );
  } else {
    if (process.env.XDG_CONFIG_HOME) {
      candidates.push(
        path.join(process.env.XDG_CONFIG_HOME, "obsidian", "obsidian.json")
      );
    }
    candidates.push(
      path.join(
        home,
        ".var",
        "app",
        "md.obsidian.Obsidian",
        "config",
        "obsidian",
        "obsidian.json"
      )
    );
    candidates.push(path.join(home, ".config", "obsidian", "obsidian.json"));
    candidates.push(
      path.join(
        home,
        "snap",
        "obsidian",
        "current",
        ".config",
        "obsidian",
        "obsidian.json"
      )
    );
  }

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const candidate of candidates) {
    const norm = path.resolve(candidate);
    if (!seen.has(norm)) {
      seen.add(norm);
      unique.push(norm);
    }
  }
  return unique;
}

export class VaultRegistry {
  private currentVaultPath: string;
  private currentConfigDirName: string;
  private customObsidianJsonPaths?: string[];
  private customSharedStatePath?: string;

  constructor(options: VaultRegistryOptions) {
    this.currentVaultPath = normalizeVaultPath(options.currentVaultPath);
    this.currentConfigDirName =
      options.currentConfigDirName || defaultConfigFolderName();
    this.customObsidianJsonPaths = options.customObsidianJsonPaths;
    this.customSharedStatePath = options.customSharedStatePath;
  }

  public getCurrentVaultPath(): string {
    return this.currentVaultPath;
  }

  public getConfigDirName(): string {
    return this.currentConfigDirName;
  }

  public getPrimaryConfigDir(): string {
    const candidates = getCandidateObsidianJsonPaths(this.customObsidianJsonPaths);
    let newestPath: string | null = null;
    let newestMtime = -1;

    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate)) {
          const stat = fs.statSync(candidate);
          if (stat.mtimeMs > newestMtime) {
            newestMtime = stat.mtimeMs;
            newestPath = candidate;
          }
        }
      } catch {
        // Ignore inaccessible paths
      }
    }

    if (newestPath) {
      return path.dirname(newestPath);
    }
    return path.dirname(candidates[0]);
  }

  public getSharedStatePath(): string {
    if (this.customSharedStatePath) {
      return this.customSharedStatePath;
    }
    return path.join(this.getPrimaryConfigDir(), "vault-fleet-sync.json");
  }

  public getSecretRelayPath(): string {
    return path.join(path.dirname(this.getSharedStatePath()), "vault-fleet-secrets.json");
  }

  public getAutoSyncLockPath(): string {
    return path.join(
      path.dirname(this.getSharedStatePath()),
      "vault-fleet-autosync.lock.json"
    );
  }

  public getAutoSyncWatermarksPath(): string {
    return path.join(
      path.dirname(this.getSharedStatePath()),
      "vault-fleet-autosync-watermarks.json"
    );
  }

  public readObsidianJsonVaults(): Map<string, ObsidianRegistryEntry> {
    const candidates = getCandidateObsidianJsonPaths(this.customObsidianJsonPaths);
    const existingFiles: Array<{ filePath: string; mtimeMs: number }> = [];

    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate)) {
          const stat = fs.statSync(candidate);
          existingFiles.push({ filePath: candidate, mtimeMs: stat.mtimeMs });
        }
      } catch {
        // Ignore inaccessible files
      }
    }

    existingFiles.sort((a, b) => a.mtimeMs - b.mtimeMs);

    const map = new Map<string, ObsidianRegistryEntry>();
    for (const item of existingFiles) {
      try {
        const raw = fs.readFileSync(item.filePath, "utf8");
        const parsed = parseJsonUnknown(raw) as {
          vaults?: Record<string, { path?: string; ts?: number; open?: boolean }>;
        };
        if (parsed && parsed.vaults && typeof parsed.vaults === "object") {
          for (const [id, info] of Object.entries(parsed.vaults)) {
            if (info && typeof info.path === "string" && info.path.trim()) {
              const normPath = normalizeVaultPath(info.path.trim());
              map.set(normPath, {
                id,
                path: normPath,
                ts: typeof info.ts === "number" ? info.ts : undefined,
                open: Boolean(info.open),
              });
            }
          }
        }
      } catch {
        // Skip malformed obsidian.json
      }
    }

    return map;
  }

  public loadState(fallbackState?: Partial<SharedFleetState> | null): SharedFleetState {
    const defaults = createDefaultFleetState();
    let loaded: Partial<SharedFleetState> | null = null;

    const sharedPath = this.getSharedStatePath();
    try {
      if (fs.existsSync(sharedPath)) {
        loaded = parseJsonUnknown(
          fs.readFileSync(sharedPath, "utf8")
        ) as Partial<SharedFleetState>;
      }
    } catch {
      loaded = null;
    }

    const source = loaded || fallbackState || {};
    const rawAuto =
      source.autoSync && typeof source.autoSync === "object" && !Array.isArray(source.autoSync)
        ? source.autoSync
        : undefined;
    const merged: SharedFleetState = {
      ...defaults,
      ...source,
      globalPolicy: sanitizeGlobalPolicy(source.globalPolicy),
      syncCategories: {
        ...defaults.syncCategories,
        ...(source.syncCategories || {}),
      },
      secretSync: {
        ...defaults.secretSync,
        ...(source.secretSync || {}),
        requireEncryption:
          typeof source.secretSync?.requireEncryption === "boolean"
            ? source.secretSync.requireEncryption
            : true,
        preferredBackend:
          source.secretSync?.preferredBackend === "safeStorage" ||
          source.secretSync?.preferredBackend === "secret-tool" ||
          source.secretSync?.preferredBackend === "file-0600"
            ? source.secretSync.preferredBackend
            : "auto",
      },
      autoSync: {
        enabled: Boolean(rawAuto?.enabled),
        communityPlugins:
          typeof rawAuto?.communityPlugins === "boolean"
            ? rawAuto.communityPlugins
            : defaults.autoSync.communityPlugins,
        enableNewPlugins: Boolean(rawAuto?.enableNewPlugins),
        cssSnippets: Boolean(rawAuto?.cssSnippets),
        themes: Boolean(rawAuto?.themes),
        debounceMs: clampAutoSyncDebounceMs(rawAuto?.debounceMs),
        showToasts:
          typeof rawAuto?.showToasts === "boolean"
            ? rawAuto.showToasts
            : defaults.autoSync.showToasts,
        recentLog: sanitizeAutoSyncLog(rawAuto?.recentLog),
      },
      vaults: { ...(source.vaults || {}) },
      customSecretPatterns: Array.isArray(source.customSecretPatterns)
        ? source.customSecretPatterns
        : [],
    };

    this.reconcileDiscoveredVaults(merged);
    return merged;
  }

  public saveState(state: SharedFleetState): void {
    const sharedPath = this.getSharedStatePath();
    const dir = path.dirname(sharedPath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${sharedPath}.vfs-tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2) + "\n", "utf8");
    fs.renameSync(tmpPath, sharedPath);
  }

  public reconcileDiscoveredVaults(state: SharedFleetState): boolean {
    let changed = false;
    const obsVaults = this.readObsidianJsonVaults();

    if (!obsVaults.has(this.currentVaultPath)) {
      obsVaults.set(this.currentVaultPath, {
        id: "current",
        path: this.currentVaultPath,
        open: true,
      });
    }

    for (const [normPath] of obsVaults.entries()) {
      if (!state.vaults[normPath]) {
        const dirExists =
          normPath === this.currentVaultPath ||
          (fs.existsSync(normPath) &&
            (() => {
              try {
                return fs.statSync(normPath).isDirectory();
              } catch {
                return false;
              }
            })());
        if (!dirExists) {
          continue;
        }
        state.vaults[normPath] = this.makeDefaultVaultConfig(
          normPath,
          "obsidian-json"
        );
        changed = true;
      }
    }

    return changed;
  }

  public pruneMissingVaults(state: SharedFleetState): string[] {
    const pruned: string[] = [];
    for (const [rawPath, cfg] of Object.entries(state.vaults)) {
      if (cfg.hidden) continue;
      const norm = normalizeVaultPath(rawPath);
      if (norm === this.currentVaultPath) continue;
      let validDir = false;
      try {
        const obsDir = path.join(norm, this.currentConfigDirName);
        validDir =
          fs.existsSync(norm) &&
          fs.statSync(norm).isDirectory() &&
          fs.existsSync(obsDir) &&
          fs.statSync(obsDir).isDirectory();
      } catch {
        validDir = false;
      }
      if (!validDir) {
        const displayName = cfg.name || path.basename(norm) || norm;
        this.removeOrHideVault(state, norm);
        pruned.push(displayName);
      }
    }
    return pruned;
  }

  public scanParentFolderForVaults(state: SharedFleetState, parentDir?: string): string[] {
    const targetParent = parentDir
      ? normalizeVaultPath(parentDir)
      : path.dirname(this.currentVaultPath);
    const newlyAdded: string[] = [];

    try {
      if (!fs.existsSync(targetParent)) return newlyAdded;
      const entries = fs.readdirSync(targetParent, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
        const candidatePath = normalizeVaultPath(
          path.join(targetParent, entry.name)
        );
        const obsDir = path.join(candidatePath, this.currentConfigDirName);
        if (fs.existsSync(obsDir) && fs.statSync(obsDir).isDirectory()) {
          const existing = state.vaults[candidatePath];
          if (!existing) {
            state.vaults[candidatePath] = this.makeDefaultVaultConfig(
              candidatePath,
              "parent-scan"
            );
            newlyAdded.push(state.vaults[candidatePath].name);
          } else if (existing.hidden) {
            existing.hidden = false;
            existing.enabledInFleet = true;
            newlyAdded.push(existing.name);
          }
        }
      }
    } catch {
      // Ignore permission errors
    }

    return newlyAdded;
  }

  public addManualVault(
    state: SharedFleetState,
    rawVaultPath: string,
    customName?: string
  ): { ok: boolean; error?: string; vault?: TrackedVaultConfig } {
    if (!rawVaultPath || !rawVaultPath.trim()) {
      return { ok: false, error: "Vault path cannot be empty." };
    }
    const normPath = normalizeVaultPath(rawVaultPath.trim());
    if (!fs.existsSync(normPath) || !fs.statSync(normPath).isDirectory()) {
      return { ok: false, error: `Directory does not exist: ${normPath}` };
    }

    const obsDir = path.join(normPath, this.currentConfigDirName);
    if (!fs.existsSync(obsDir)) {
      fs.mkdirSync(obsDir, { recursive: true });
    }

    const existing = state.vaults[normPath];
    if (existing) {
      existing.hidden = false;
      existing.enabledInFleet = true;
      if (customName && customName.trim()) {
        existing.name = customName.trim();
      }
      return { ok: true, vault: existing };
    }

    const created = this.makeDefaultVaultConfig(normPath, "manual");
    if (customName && customName.trim()) {
      created.name = customName.trim();
    }
    state.vaults[normPath] = created;
    return { ok: true, vault: created };
  }

  public removeOrHideVault(state: SharedFleetState, vaultPath: string): void {
    const norm = normalizeVaultPath(vaultPath);
    if (norm === this.currentVaultPath) {
      if (state.vaults[norm]) {
        state.vaults[norm].enabledInFleet = true;
      }
      return;
    }

    const entry = state.vaults[norm];
    if (!entry) return;

    if (entry.addedSource === "obsidian-json") {
      entry.hidden = true;
      entry.enabledInFleet = false;
    } else {
      delete state.vaults[norm];
    }
  }

  public restoreHiddenVaults(state: SharedFleetState): number {
    let restored = 0;
    for (const [rawPath, cfg] of Object.entries(state.vaults)) {
      if (cfg.hidden) {
        const norm = normalizeVaultPath(rawPath);
        let dirExists = false;
        try {
          dirExists = fs.existsSync(norm) && fs.statSync(norm).isDirectory();
        } catch {
          dirExists = false;
        }
        if (!dirExists) continue;
        cfg.hidden = false;
        cfg.enabledInFleet = true;
        restored++;
      }
    }
    return restored;
  }

  public getVaultStatuses(
    state: SharedFleetState,
    includeHidden = false
  ): DiscoveredVaultStatus[] {
    const obsVaults = this.readObsidianJsonVaults();
    const statuses: DiscoveredVaultStatus[] = [];

    for (const [normPath, cfg] of Object.entries(state.vaults)) {
      if (cfg.hidden && !includeHidden) continue;

      const obsInfo = obsVaults.get(normPath);
      const isCurrent = normPath === this.currentVaultPath;
      const exists = fs.existsSync(normPath);
      const obsDir = path.join(normPath, this.currentConfigDirName);
      const hasObsidianDir = exists && fs.existsSync(obsDir);

      let installedPluginCount = 0;
      let enabledPluginCount = 0;
      let snippetCount = 0;
      let themeCount = 0;

      if (hasObsidianDir) {
        const pluginsDir = path.join(obsDir, "plugins");
        if (fs.existsSync(pluginsDir)) {
          try {
            installedPluginCount = fs
              .readdirSync(pluginsDir, { withFileTypes: true })
              .filter(
                (d) =>
                  d.isDirectory() &&
                  fs.existsSync(path.join(pluginsDir, d.name, "manifest.json"))
              ).length;
          } catch {
            installedPluginCount = 0;
          }
        }

        const commJsonPath = path.join(obsDir, "community-plugins.json");
        if (fs.existsSync(commJsonPath)) {
          try {
            const arr = parseJsonUnknown(fs.readFileSync(commJsonPath, "utf8"));
            if (Array.isArray(arr)) {
              enabledPluginCount = arr.length;
            }
          } catch {
            enabledPluginCount = 0;
          }
        }

        const snippetsDir = path.join(obsDir, "snippets");
        if (fs.existsSync(snippetsDir)) {
          try {
            snippetCount = fs
              .readdirSync(snippetsDir, { withFileTypes: true })
              .filter((f) => f.isFile() && f.name.endsWith(".css")).length;
          } catch {
            snippetCount = 0;
          }
        }

        const themesDir = path.join(obsDir, "themes");
        if (fs.existsSync(themesDir)) {
          try {
            themeCount = fs
              .readdirSync(themesDir, { withFileTypes: true })
              .filter(
                (d) =>
                  d.isDirectory() &&
                  fs.existsSync(path.join(themesDir, d.name, "manifest.json"))
              ).length;
          } catch {
            themeCount = 0;
          }
        }
      }

      statuses.push({
        config: cfg,
        exists,
        hasObsidianDir,
        configDirName: this.currentConfigDirName,
        isOpenInObsidian: isCurrent || Boolean(obsInfo?.open),
        isCurrentVault: isCurrent,
        obsidianVaultId: obsInfo?.id,
        lastOpenedTs: obsInfo?.ts,
        installedPluginCount,
        enabledPluginCount,
        snippetCount,
        themeCount,
      });
    }

    statuses.sort((a, b) => {
      if (a.isCurrentVault !== b.isCurrentVault) {
        return a.isCurrentVault ? -1 : 1;
      }
      if (a.config.enabledInFleet !== b.config.enabledInFleet) {
        return a.config.enabledInFleet ? -1 : 1;
      }
      return a.config.name.localeCompare(b.config.name);
    });

    return statuses;
  }

  private makeDefaultVaultConfig(
    normPath: string,
    addedSource: TrackedVaultConfig["addedSource"]
  ): TrackedVaultConfig {
    return {
      path: normPath,
      name: path.basename(normPath) || normPath,
      enabledInFleet: true,
      hidden: false,
      profile: "full",
      excludedPlugins: [],
      excludedSnippets: [],
      excludedThemes: [],
      excludedCorePlugins: [],
      addedSource,
    };
  }
}
