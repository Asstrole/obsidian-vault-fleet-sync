import * as fs from "fs";
import * as path from "path";
import { isItemExcludedForVault } from "./inheritance";
import { compareVersions, SyncEngine } from "./syncEngine";
import {
  AutoSyncLogEntry,
  FleetSnapshot,
  SharedFleetState,
  SyncAction,
  SyncExecutionResult,
} from "./types";
import {
  AUTO_SYNC_MAX_LOG_ENTRIES,
  normalizeVaultPath,
  VaultRegistry,
} from "./vaultRegistry";

export const AUTO_SYNC_LOCK_TTL_MS = 20_000;
export const AUTO_SYNC_MTIME_SKEW_MS = 1500;
export const AUTO_SYNC_WATERMARK_PRUNE_MS = 24 * 60 * 60 * 1000;

const STALE_CORRUPT_LOCK_MS = 2000;
const DEFAULT_CONFIG_DIR_PARTS = ["", "obsidian"];

let autoSyncTmpCounter = 0;

function defaultConfigDirName(): string {
  return DEFAULT_CONFIG_DIR_PARTS.join(".");
}

function parseJsonUnknown(raw: string): unknown {
  return JSON.parse(raw) as unknown;
}

function chmodOwnerOnly(filePath: string): void {
  if (process.platform === "win32") return;
  try {
    fs.chmodSync(filePath, 0o600);
  } catch {
    // Ignore filesystems that do not support POSIX chmod
  }
}

function atomicWriteOwnerOnly(filePath: string, content: string): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.vfs-as-${process.pid}-${Date.now()}-${++autoSyncTmpCounter}`;
  fs.writeFileSync(tmpPath, content, { encoding: "utf8", mode: 0o600 });
  chmodOwnerOnly(tmpPath);
  fs.renameSync(tmpPath, filePath);
}

export interface AutoSyncLockRecord {
  pid: number;
  vaultPath: string;
  startedAt: number;
  expiresAt: number;
}

export interface AutoSyncLockHandle {
  lockPath: string;
  record: AutoSyncLockRecord;
  release: () => void;
}

export type AutoSyncWatermarkCategory = "plugin" | "snippet" | "theme";

export interface AutoSyncWatermarkEntry {
  codeHash: string;
  version: string;
  writtenAt: number;
}

export type AutoSyncWatermarkMap = Record<string, AutoSyncWatermarkEntry>;

export interface PluginIntegrityCheck {
  ok: boolean;
  reason?: string;
}

export interface PlanAutoSyncOptions {
  checkPluginIntegrity?: (pluginDir: string) => PluginIntegrityCheck;
  checkSnippetIntegrity?: (snippetPath: string) => boolean;
  checkThemeIntegrity?: (themeDir: string) => boolean;
}

export interface AutoSyncRunOptions {
  registry: VaultRegistry;
  syncEngine: SyncEngine;
  triggerVaultPath: string;
  now?: number;
  lockTtlMs?: number;
}

export interface AutoSyncRunResult {
  ran: boolean;
  skippedReason?:
    | "disabled"
    | "trigger-ineligible"
    | "lock-busy"
    | "no-actions";
  executedCount: number;
  failedCount: number;
  targetVaultNames: string[];
  items: string[];
  logEntry?: AutoSyncLogEntry;
  executionResult?: SyncExecutionResult;
}

function readLockRecord(lockPath: string): AutoSyncLockRecord | null {
  try {
    const raw = fs.readFileSync(lockPath, "utf8");
    const parsed = parseJsonUnknown(raw) as Partial<AutoSyncLockRecord>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.pid !== "number" ||
      typeof parsed.vaultPath !== "string" ||
      typeof parsed.startedAt !== "number" ||
      typeof parsed.expiresAt !== "number"
    ) {
      return null;
    }
    return {
      pid: parsed.pid,
      vaultPath: parsed.vaultPath,
      startedAt: parsed.startedAt,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

function isLockStale(lockPath: string, now: number): boolean {
  const existing = readLockRecord(lockPath);
  if (existing) {
    return existing.expiresAt <= now;
  }
  try {
    const st = fs.statSync(lockPath);
    return st.mtimeMs + STALE_CORRUPT_LOCK_MS <= now;
  } catch {
    return true;
  }
}

export function acquireAutoSyncLock(
  lockPath: string,
  vaultPath: string,
  opts: { now?: number; ttlMs?: number; pid?: number } = {}
): AutoSyncLockHandle | null {
  const now = opts.now ?? Date.now();
  const ttlMs = opts.ttlMs ?? AUTO_SYNC_LOCK_TTL_MS;
  const pid = opts.pid ?? process.pid;
  const normVault = normalizeVaultPath(vaultPath);

  fs.mkdirSync(path.dirname(lockPath), { recursive: true });

  const record: AutoSyncLockRecord = {
    pid,
    vaultPath: normVault,
    startedAt: now,
    expiresAt: now + ttlMs,
  };
  const payload = JSON.stringify(record, null, 2) + "\n";

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      fs.writeFileSync(lockPath, payload, {
        encoding: "utf8",
        flag: "wx",
        mode: 0o600,
      });
      chmodOwnerOnly(lockPath);
      return {
        lockPath,
        record,
        release: () => {
          const current = readLockRecord(lockPath);
          if (
            current &&
            current.pid === record.pid &&
            current.startedAt === record.startedAt &&
            current.vaultPath === record.vaultPath
          ) {
            try {
              fs.unlinkSync(lockPath);
            } catch {
              // Ignore unlink race
            }
          }
        },
      };
    } catch (err) {
      const code = (err as NodeJS.ErrnoException | null)?.code;
      if (code !== "EEXIST") {
        return null;
      }
      if (attempt === 0 && isLockStale(lockPath, now)) {
        try {
          fs.unlinkSync(lockPath);
        } catch {
          // Another window may have cleared or replaced it
        }
        continue;
      }
      return null;
    }
  }

  return null;
}

export function makeWatermarkKey(
  vaultPath: string,
  category: AutoSyncWatermarkCategory,
  itemId: string
): string {
  return `${normalizeVaultPath(vaultPath)}|${category}|${itemId}`;
}

export function readAutoSyncWatermarks(
  watermarksPath: string
): AutoSyncWatermarkMap {
  try {
    if (!fs.existsSync(watermarksPath)) return {};
    const parsed = parseJsonUnknown(fs.readFileSync(watermarksPath, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const clean: AutoSyncWatermarkMap = {};
    for (const [key, raw] of Object.entries(parsed as Record<string, unknown>)) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
      const entry = raw as Partial<AutoSyncWatermarkEntry>;
      if (
        typeof entry.codeHash === "string" &&
        typeof entry.version === "string" &&
        typeof entry.writtenAt === "number" &&
        Number.isFinite(entry.writtenAt)
      ) {
        clean[key] = {
          codeHash: entry.codeHash,
          version: entry.version,
          writtenAt: entry.writtenAt,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function writeAutoSyncWatermarks(
  watermarksPath: string,
  entries: AutoSyncWatermarkMap,
  now = Date.now()
): void {
  const pruned: AutoSyncWatermarkMap = {};
  const cutoff = now - AUTO_SYNC_WATERMARK_PRUNE_MS;
  for (const [key, entry] of Object.entries(entries)) {
    if (entry.writtenAt >= cutoff) {
      pruned[key] = entry;
    }
  }
  atomicWriteOwnerOnly(watermarksPath, JSON.stringify(pruned, null, 2) + "\n");
}

export function recordAutoSyncWatermarks(
  watermarksPath: string,
  updates: Array<{
    vaultPath: string;
    category: AutoSyncWatermarkCategory;
    itemId: string;
    codeHash: string;
    version: string;
  }>,
  now = Date.now()
): AutoSyncWatermarkMap {
  const latest = readAutoSyncWatermarks(watermarksPath);
  for (const u of updates) {
    const key = makeWatermarkKey(u.vaultPath, u.category, u.itemId);
    latest[key] = {
      codeHash: u.codeHash,
      version: u.version,
      writtenAt: now,
    };
  }
  writeAutoSyncWatermarks(watermarksPath, latest, now);
  return latest;
}

export function isInboundWatermarkMatch(
  watermarks: AutoSyncWatermarkMap,
  vaultPath: string,
  category: AutoSyncWatermarkCategory,
  itemId: string,
  codeHash: string
): boolean {
  const key = makeWatermarkKey(vaultPath, category, itemId);
  const wm = watermarks[key];
  return Boolean(wm && wm.codeHash === codeHash);
}

export function verifyPluginIntegrity(pluginDir: string): PluginIntegrityCheck {
  try {
    if (!fs.existsSync(pluginDir) || !fs.statSync(pluginDir).isDirectory()) {
      return { ok: false, reason: "Plugin directory is missing" };
    }

    const entries = fs.readdirSync(pluginDir);
    if (entries.some((name) => name.includes(".vfs-tmp-"))) {
      return { ok: false, reason: "Staging temporary file present" };
    }

    const mfPath = path.join(pluginDir, "manifest.json");
    if (!fs.existsSync(mfPath) || !fs.statSync(mfPath).isFile()) {
      return { ok: false, reason: "Missing manifest.json" };
    }

    let parsed: unknown;
    try {
      parsed = parseJsonUnknown(fs.readFileSync(mfPath, "utf8"));
    } catch {
      return { ok: false, reason: "Malformed manifest.json" };
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, reason: "Invalid manifest.json structure" };
    }
    const mf = parsed as { id?: unknown; version?: unknown };
    if (
      typeof mf.id !== "string" ||
      !mf.id.trim() ||
      typeof mf.version !== "string" ||
      !mf.version.trim()
    ) {
      return { ok: false, reason: "manifest.json missing id or version" };
    }

    const mainPath = path.join(pluginDir, "main.js");
    if (!fs.existsSync(mainPath)) {
      return { ok: false, reason: "Missing main.js" };
    }
    const mainStat = fs.statSync(mainPath);
    if (!mainStat.isFile() || mainStat.size <= 0) {
      return { ok: false, reason: "main.js is empty or not a regular file" };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : String(err),
    };
  }
}

export function verifySnippetIntegrity(snippetPath: string): boolean {
  try {
    if (!fs.existsSync(snippetPath)) return false;
    const st = fs.statSync(snippetPath);
    return st.isFile() && st.size > 0;
  } catch {
    return false;
  }
}

export function verifyThemeIntegrity(themeDir: string): boolean {
  try {
    if (!fs.existsSync(themeDir) || !fs.statSync(themeDir).isDirectory()) {
      return false;
    }
    const mfPath = path.join(themeDir, "manifest.json");
    if (!fs.existsSync(mfPath) || !fs.statSync(mfPath).isFile()) {
      return false;
    }
    const parsed = parseJsonUnknown(fs.readFileSync(mfPath, "utf8")) as {
      name?: unknown;
      version?: unknown;
    };
    if (
      !parsed ||
      typeof parsed !== "object" ||
      Array.isArray(parsed) ||
      typeof parsed.name !== "string" ||
      !parsed.name.trim() ||
      typeof parsed.version !== "string" ||
      !parsed.version.trim()
    ) {
      return false;
    }
    const cssPath = path.join(themeDir, "theme.css");
    if (!fs.existsSync(cssPath)) return false;
    const cssStat = fs.statSync(cssPath);
    return cssStat.isFile() && cssStat.size > 0;
  } catch {
    return false;
  }
}

export function planAutoSyncActions(
  snapshot: FleetSnapshot,
  state: SharedFleetState,
  triggerVaultPath: string,
  watermarks: AutoSyncWatermarkMap = {},
  options: PlanAutoSyncOptions = {}
): SyncAction[] {
  const auto = state.autoSync;
  if (!auto || !auto.enabled) return [];

  const normTrigger = normalizeVaultPath(triggerVaultPath);
  const triggerVault = snapshot.vaults.find(
    (v) => v.config.path === normTrigger
  );
  if (
    !triggerVault ||
    !triggerVault.exists ||
    !triggerVault.hasObsidianDir ||
    !triggerVault.config.enabledInFleet ||
    triggerVault.config.hidden ||
    triggerVault.config.excludeFromAutoSync ||
    triggerVault.config.isolatedVault
  ) {
    return [];
  }

  const targets = snapshot.vaults.filter(
    (v) =>
      v.config.path !== normTrigger &&
      v.exists &&
      v.hasObsidianDir &&
      v.config.enabledInFleet &&
      !v.config.hidden &&
      !v.config.excludeFromAutoSync &&
      !v.config.isolatedVault
  );
  if (targets.length === 0) return [];

  const triggerObsDir = path.join(
    normTrigger,
    triggerVault.configDirName || defaultConfigDirName()
  );
  const checkPlugin = options.checkPluginIntegrity || verifyPluginIntegrity;
  const checkSnippet = options.checkSnippetIntegrity || verifySnippetIntegrity;
  const checkTheme = options.checkThemeIntegrity || verifyThemeIntegrity;
  const srcName = triggerVault.config.name;
  const actions: SyncAction[] = [];

  if (auto.communityPlugins) {
    for (const row of snapshot.plugins) {
      const srcInst = row.byVault[normTrigger];
      if (!srcInst) continue;

      if (
        isInboundWatermarkMatch(
          watermarks,
          normTrigger,
          "plugin",
          row.id,
          srcInst.codeHash
        )
      ) {
        continue;
      }

      const integrity = checkPlugin(path.join(triggerObsDir, "plugins", row.id));
      if (!integrity.ok) continue;

      for (const tgt of targets) {
        if (isItemExcludedForVault(state, tgt.config, "plugin", row.id)) continue;
        const tgtInst = row.byVault[tgt.config.path];
        if (!tgtInst) {
          const enable = Boolean(auto.enableNewPlugins);
          actions.push({
            id: `autosync:plugin:${row.id}:${tgt.config.path}`,
            category: "plugin",
            operation: "install",
            changeKind: "install",
            itemId: row.id,
            itemLabel: `${row.name} (${row.id})`,
            sourceVaultPath: normTrigger,
            sourceVaultName: srcName,
            targetVaultPath: tgt.config.path,
            targetVaultName: tgt.config.name,
            enableInTarget: enable,
            fromDetail: "Not installed",
            toDetail: `v${srcInst.version}${enable ? " (enabled)" : " (installed, off)"}`,
            targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
            selected: true,
          });
          continue;
        }

        if (tgtInst.codeHash === srcInst.codeHash) continue;

        const cmp = compareVersions(srcInst.version, tgtInst.version);
        if (cmp < 0) continue;

        if (cmp > 0) {
          actions.push({
            id: `autosync:plugin:${row.id}:${tgt.config.path}`,
            category: "plugin",
            operation: "update",
            changeKind: "upgrade",
            itemId: row.id,
            itemLabel: `${row.name} (${row.id})`,
            sourceVaultPath: normTrigger,
            sourceVaultName: srcName,
            targetVaultPath: tgt.config.path,
            targetVaultName: tgt.config.name,
            enableInTarget: false,
            fromDetail: `v${tgtInst.version} [${tgtInst.codeHash.slice(0, 7)}]`,
            toDetail: `v${srcInst.version} [${srcInst.codeHash.slice(0, 7)}]`,
            targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
            selected: true,
          });
        } else if (srcInst.mtimeMs > tgtInst.mtimeMs + AUTO_SYNC_MTIME_SKEW_MS) {
          actions.push({
            id: `autosync:plugin:${row.id}:${tgt.config.path}`,
            category: "plugin",
            operation: "update",
            changeKind: "replace",
            itemId: row.id,
            itemLabel: `${row.name} (${row.id})`,
            sourceVaultPath: normTrigger,
            sourceVaultName: srcName,
            targetVaultPath: tgt.config.path,
            targetVaultName: tgt.config.name,
            enableInTarget: false,
            fromDetail: `v${tgtInst.version} [${tgtInst.codeHash.slice(0, 7)}]`,
            toDetail: `v${srcInst.version} [${srcInst.codeHash.slice(0, 7)}]`,
            targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
            selected: true,
          });
        }
      }
    }
  }

  if (auto.cssSnippets) {
    for (const row of snapshot.snippets) {
      const srcInst = row.byVault[normTrigger];
      if (!srcInst) continue;

      if (
        isInboundWatermarkMatch(
          watermarks,
          normTrigger,
          "snippet",
          row.name,
          srcInst.hash
        )
      ) {
        continue;
      }

      const snippetPath = path.join(triggerObsDir, "snippets", `${row.name}.css`);
      if (!checkSnippet(snippetPath)) continue;

      for (const tgt of targets) {
        if (isItemExcludedForVault(state, tgt.config, "snippet", row.name)) continue;
        const tgtInst = row.byVault[tgt.config.path];
        if (!tgtInst) {
          actions.push({
            id: `autosync:snippet:${row.name}:${tgt.config.path}`,
            category: "snippet",
            operation: "install",
            changeKind: "install",
            itemId: row.name,
            itemLabel: `${row.name}.css`,
            sourceVaultPath: normTrigger,
            sourceVaultName: srcName,
            targetVaultPath: tgt.config.path,
            targetVaultName: tgt.config.name,
            enableInTarget: false,
            fromDetail: "Not installed",
            toDetail: `Hash ${srcInst.hash.slice(0, 7)}`,
            targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
            selected: true,
          });
        } else if (
          tgtInst.hash !== srcInst.hash &&
          srcInst.mtimeMs > tgtInst.mtimeMs + AUTO_SYNC_MTIME_SKEW_MS
        ) {
          actions.push({
            id: `autosync:snippet:${row.name}:${tgt.config.path}`,
            category: "snippet",
            operation: "update",
            changeKind: "replace",
            itemId: row.name,
            itemLabel: `${row.name}.css`,
            sourceVaultPath: normTrigger,
            sourceVaultName: srcName,
            targetVaultPath: tgt.config.path,
            targetVaultName: tgt.config.name,
            enableInTarget: false,
            fromDetail: `Hash ${tgtInst.hash.slice(0, 7)}`,
            toDetail: `Hash ${srcInst.hash.slice(0, 7)}`,
            targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
            selected: true,
          });
        }
      }
    }
  }

  if (auto.themes) {
    for (const row of snapshot.themes) {
      const srcInst = row.byVault[normTrigger];
      if (!srcInst) continue;

      if (
        isInboundWatermarkMatch(
          watermarks,
          normTrigger,
          "theme",
          row.name,
          srcInst.hash
        )
      ) {
        continue;
      }

      const themeDir = path.join(triggerObsDir, "themes", row.name);
      if (!checkTheme(themeDir)) continue;

      for (const tgt of targets) {
        if (isItemExcludedForVault(state, tgt.config, "theme", row.name)) continue;
        const tgtInst = row.byVault[tgt.config.path];
        if (!tgtInst) {
          actions.push({
            id: `autosync:theme:${row.name}:${tgt.config.path}`,
            category: "theme",
            operation: "install",
            changeKind: "install",
            itemId: row.name,
            itemLabel: `Theme: ${row.name}`,
            sourceVaultPath: normTrigger,
            sourceVaultName: srcName,
            targetVaultPath: tgt.config.path,
            targetVaultName: tgt.config.name,
            fromDetail: "Not installed",
            toDetail: `v${srcInst.version}`,
            targetIsOpenWarning: false,
            selected: true,
          });
          continue;
        }

        if (tgtInst.hash === srcInst.hash) continue;

        const cmp = compareVersions(srcInst.version, tgtInst.version);
        if (cmp < 0) continue;

        if (cmp > 0) {
          actions.push({
            id: `autosync:theme:${row.name}:${tgt.config.path}`,
            category: "theme",
            operation: "update",
            changeKind: "upgrade",
            itemId: row.name,
            itemLabel: `Theme: ${row.name}`,
            sourceVaultPath: normTrigger,
            sourceVaultName: srcName,
            targetVaultPath: tgt.config.path,
            targetVaultName: tgt.config.name,
            fromDetail: `v${tgtInst.version}`,
            toDetail: `v${srcInst.version}`,
            targetIsOpenWarning: false,
            selected: true,
          });
        } else if (srcInst.mtimeMs > tgtInst.mtimeMs + AUTO_SYNC_MTIME_SKEW_MS) {
          actions.push({
            id: `autosync:theme:${row.name}:${tgt.config.path}`,
            category: "theme",
            operation: "update",
            changeKind: "replace",
            itemId: row.name,
            itemLabel: `Theme: ${row.name}`,
            sourceVaultPath: normTrigger,
            sourceVaultName: srcName,
            targetVaultPath: tgt.config.path,
            targetVaultName: tgt.config.name,
            fromDetail: `v${tgtInst.version}`,
            toDetail: `v${srcInst.version}`,
            targetIsOpenWarning: false,
            selected: true,
          });
        }
      }
    }
  }

  return actions;
}

function summarizeActionItem(
  snapshot: FleetSnapshot,
  triggerVaultPath: string,
  action: SyncAction
): { label: string; codeHash: string; version: string } | null {
  if (action.category === "plugin") {
    const inst = snapshot.plugins
      .find((p) => p.id === action.itemId)
      ?.byVault[triggerVaultPath];
    if (!inst) return null;
    return {
      label: `${action.itemId}@${inst.version}`,
      codeHash: inst.codeHash,
      version: inst.version,
    };
  }
  if (action.category === "snippet") {
    const inst = snapshot.snippets
      .find((s) => s.name === action.itemId)
      ?.byVault[triggerVaultPath];
    if (!inst) return null;
    return {
      label: `${action.itemId}.css`,
      codeHash: inst.hash,
      version: inst.hash.slice(0, 7),
    };
  }
  if (action.category === "theme") {
    const inst = snapshot.themes
      .find((t) => t.name === action.itemId)
      ?.byVault[triggerVaultPath];
    if (!inst) return null;
    return {
      label: `theme:${action.itemId}@${inst.version}`,
      codeHash: inst.hash,
      version: inst.version,
    };
  }
  return null;
}

export function runAutoSyncPass(options: AutoSyncRunOptions): AutoSyncRunResult {
  const { registry, syncEngine } = options;
  const now = options.now ?? Date.now();
  const normTrigger = normalizeVaultPath(options.triggerVaultPath);

  const initialState = registry.loadState();
  if (!initialState.autoSync?.enabled) {
    return {
      ran: false,
      skippedReason: "disabled",
      executedCount: 0,
      failedCount: 0,
      targetVaultNames: [],
      items: [],
    };
  }

  const triggerCfg = initialState.vaults[normTrigger];
  if (
    !triggerCfg ||
    !triggerCfg.enabledInFleet ||
    triggerCfg.hidden ||
    triggerCfg.excludeFromAutoSync
  ) {
    return {
      ran: false,
      skippedReason: "trigger-ineligible",
      executedCount: 0,
      failedCount: 0,
      targetVaultNames: [],
      items: [],
    };
  }

  const lock = acquireAutoSyncLock(registry.getAutoSyncLockPath(), normTrigger, {
    now,
    ttlMs: options.lockTtlMs ?? AUTO_SYNC_LOCK_TTL_MS,
  });
  if (!lock) {
    return {
      ran: false,
      skippedReason: "lock-busy",
      executedCount: 0,
      failedCount: 0,
      targetVaultNames: [],
      items: [],
    };
  }

  try {
    const latestState = registry.loadState();
    if (!latestState.autoSync?.enabled) {
      return {
        ran: false,
        skippedReason: "disabled",
        executedCount: 0,
        failedCount: 0,
        targetVaultNames: [],
        items: [],
      };
    }

    const snapshot = syncEngine.buildFleetSnapshot(latestState);
    const watermarksPath = registry.getAutoSyncWatermarksPath();
    const watermarks = readAutoSyncWatermarks(watermarksPath);
    const actions = planAutoSyncActions(
      snapshot,
      latestState,
      normTrigger,
      watermarks
    );

    if (actions.length === 0) {
      return {
        ran: false,
        skippedReason: "no-actions",
        executedCount: 0,
        failedCount: 0,
        targetVaultNames: [],
        items: [],
      };
    }

    const execRes = syncEngine.executeActions(latestState, actions);
    const failedIds = new Set(execRes.failedActions.map((f) => f.action.id));
    const succeeded = actions.filter((a) => !failedIds.has(a.id));

    const watermarkUpdates: Array<{
      vaultPath: string;
      category: AutoSyncWatermarkCategory;
      itemId: string;
      codeHash: string;
      version: string;
    }> = [];
    const itemLabels = new Set<string>();
    const targetNames = new Set<string>();

    for (const act of succeeded) {
      if (
        act.category !== "plugin" &&
        act.category !== "snippet" &&
        act.category !== "theme"
      ) {
        continue;
      }
      const meta = summarizeActionItem(snapshot, normTrigger, act);
      if (!meta) continue;
      watermarkUpdates.push({
        vaultPath: act.targetVaultPath,
        category: act.category,
        itemId: act.itemId,
        codeHash: meta.codeHash,
        version: meta.version,
      });
      itemLabels.add(meta.label);
      targetNames.add(act.targetVaultName);
    }

    if (watermarkUpdates.length > 0) {
      recordAutoSyncWatermarks(watermarksPath, watermarkUpdates, now);
    }

    let logEntry: AutoSyncLogEntry | undefined;
    if (succeeded.length > 0) {
      const sourceVaultName =
        latestState.vaults[normTrigger]?.name || path.basename(normTrigger);
      logEntry = {
        timestamp: new Date(now).toISOString(),
        sourceVaultName,
        targetVaultNames: Array.from(targetNames),
        items: Array.from(itemLabels),
        actionsCount: succeeded.length,
      };
      const prevLog = Array.isArray(latestState.autoSync.recentLog)
        ? latestState.autoSync.recentLog
        : [];
      latestState.autoSync.recentLog = [logEntry, ...prevLog].slice(
        0,
        AUTO_SYNC_MAX_LOG_ENTRIES
      );
      registry.saveState(latestState);
    }

    return {
      ran: true,
      executedCount: execRes.executedCount,
      failedCount: execRes.failedActions.length,
      targetVaultNames: Array.from(targetNames),
      items: Array.from(itemLabels),
      logEntry,
      executionResult: execRes,
    };
  } finally {
    lock.release();
  }
}
