import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import {
  BackupEntryRecord,
  BackupManifest,
  FleetCorePluginRow,
  FleetPluginRow,
  FleetSnapshot,
  FleetSnippetRow,
  FleetThemeRow,
  SecretScrubResult,
  SharedFleetState,
  SyncAction,
  SyncExecutionResult,
  SyncPlan,
  VaultPluginInstance,
  VaultSnippetInstance,
  VaultThemeInstance,
} from "./types";
import { normalizeVaultPath, VaultRegistry } from "./vaultRegistry";

const IGNORED_PLUGIN_ENTRIES = new Set([
  "data.json",
  ".git",
  "node_modules",
  ".DS_Store",
]);

const DEFAULT_SECRET_KEY_REGEX =
  /(api[_-]?key|secret|token|password|passwd|credential|oauth|bearer|private[_-]?key|client[_-]?secret|session[_-]?id|^pat$|[_-]pat$)/i;

let tmpCounter = 0;

function parseJsonUnknown(raw: string): unknown {
  return JSON.parse(raw) as unknown;
}

export function atomicWriteFile(destPath: string, content: string | Buffer): void {
  const dir = path.dirname(destPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${destPath}.vfs-tmp-${process.pid}-${Date.now()}-${++tmpCounter}`;
  fs.writeFileSync(tmpPath, content);
  fs.renameSync(tmpPath, destPath);
}

export function compareVersions(vA: string, vB: string): number {
  const cleanA = (vA || "0.0.0").replace(/^v/i, "").trim();
  const cleanB = (vB || "0.0.0").replace(/^v/i, "").trim();
  if (cleanA === cleanB) return 0;

  const [coreA, preA] = cleanA.split("-", 2);
  const [coreB, preB] = cleanB.split("-", 2);

  const partsA = coreA.split(".").map((n) => parseInt(n, 10) || 0);
  const partsB = coreB.split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(partsA.length, partsB.length);

  for (let i = 0; i < len; i++) {
    const a = partsA[i] ?? 0;
    const b = partsB[i] ?? 0;
    if (a > b) return 1;
    if (a < b) return -1;
  }

  if (!preA && preB) return 1;
  if (preA && !preB) return -1;
  if (preA && preB) return preA.localeCompare(preB);
  return 0;
}

export function hashBuffer(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 16);
}

export function hashDirectoryCode(
  dirPath: string,
  ignoreNames: Set<string> = IGNORED_PLUGIN_ENTRIES
): { hash: string; newestMtimeMs: number } {
  const hash = crypto.createHash("sha256");
  let newestMtimeMs = 0;

  function walk(currentDir: string, relPrefix: string): void {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (ignoreNames.has(entry.name) || entry.name.includes(".vfs-tmp-")) {
        continue;
      }
      const fullPath = path.join(currentDir, entry.name);
      const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        walk(fullPath, relPath);
      } else if (entry.isFile()) {
        try {
          const stat = fs.statSync(fullPath);
          if (stat.mtimeMs > newestMtimeMs) {
            newestMtimeMs = stat.mtimeMs;
          }
          hash.update(`file:${relPath}\0`);
          hash.update(fs.readFileSync(fullPath));
          hash.update("\0");
        } catch {
          // Ignore unreadable files
        }
      }
    }
  }

  walk(dirPath, "");
  return {
    hash: hash.digest("hex").slice(0, 16),
    newestMtimeMs,
  };
}

export function scrubSecretsFromJson(
  sourceData: unknown,
  existingTargetData?: unknown,
  customPatterns: string[] = []
): SecretScrubResult {
  const customRegexes: RegExp[] = [];
  for (const pat of customPatterns) {
    if (!pat.trim()) continue;
    try {
      customRegexes.push(new RegExp(pat.trim(), "i"));
    } catch {
      // Ignore invalid user regex
    }
  }

  const scrubbedKeyPaths: string[] = [];

  function isSensitiveKey(key: string): boolean {
    if (DEFAULT_SECRET_KEY_REGEX.test(key)) return true;
    return customRegexes.some((rx) => rx.test(key));
  }

  function visit(srcNode: unknown, tgtNode: unknown, keyPath: string): unknown {
    if (Array.isArray(srcNode)) {
      return srcNode.map((item, idx) =>
        visit(item, Array.isArray(tgtNode) ? tgtNode[idx] : undefined, `${keyPath}[${idx}]`)
      );
    }

    if (srcNode && typeof srcNode === "object") {
      const result: Record<string, unknown> = {};
      const tgtObj =
        tgtNode && typeof tgtNode === "object" && !Array.isArray(tgtNode)
          ? (tgtNode as Record<string, unknown>)
          : {};

      for (const [k, v] of Object.entries(srcNode as Record<string, unknown>)) {
        const nextPath = keyPath ? `${keyPath}.${k}` : k;
        if (isSensitiveKey(k) && v !== null && v !== "" && v !== false) {
          scrubbedKeyPaths.push(nextPath);
          if (Object.prototype.hasOwnProperty.call(tgtObj, k)) {
            result[k] = tgtObj[k];
          } else if (typeof v === "string") {
            result[k] = "";
          } else if (Array.isArray(v)) {
            result[k] = [];
          } else if (typeof v === "object") {
            result[k] = {};
          } else {
            result[k] = null;
          }
        } else {
          result[k] = visit(v, tgtObj[k], nextPath);
        }
      }
      return result;
    }

    return srcNode;
  }

  const scrubbedData = visit(sourceData, existingTargetData, "");
  return { scrubbedData, scrubbedKeyPaths };
}

export class SyncEngine {
  private registry: VaultRegistry;
  private configDirName: string;

  constructor(registry: VaultRegistry, configDirName?: string) {
    this.registry = registry;
    this.configDirName = configDirName || registry.getConfigDirName();
  }

  public getObsidianDir(vaultPath: string): string {
    return path.join(normalizeVaultPath(vaultPath), this.configDirName);
  }

  public buildFleetSnapshot(state: SharedFleetState): FleetSnapshot {
    const vaults = this.registry.getVaultStatuses(state, false);
    const activeVaultPaths = new Set(
      vaults
        .filter((v) => v.config.enabledInFleet && v.hasObsidianDir)
        .map((v) => v.config.path)
    );

    const pluginsByVault = new Map<string, Map<string, VaultPluginInstance>>();
    const snippetsByVault = new Map<string, Map<string, VaultSnippetInstance>>();
    const themesByVault = new Map<string, Map<string, VaultThemeInstance>>();
    const coreByVault = new Map<string, Record<string, boolean>>();
    const hotkeyCountsByVault: Record<string, number> = {};

    const allPluginIds = new Set<string>();
    const allSnippetNames = new Set<string>();
    const allThemeNames = new Set<string>();
    const allCoreIds = new Set<string>();

    for (const v of vaults) {
      const vPath = v.config.path;
      const pMap = this.scanVaultPlugins(vPath);
      const sMap = this.scanVaultSnippets(vPath);
      const tMap = this.scanVaultThemes(vPath);
      const cObj = this.readVaultCorePlugins(vPath);
      const hkObj = this.readVaultHotkeys(vPath);

      pluginsByVault.set(vPath, pMap);
      snippetsByVault.set(vPath, sMap);
      themesByVault.set(vPath, tMap);
      coreByVault.set(vPath, cObj);
      hotkeyCountsByVault[vPath] = Object.keys(hkObj).length;

      for (const id of pMap.keys()) allPluginIds.add(id);
      for (const name of sMap.keys()) allSnippetNames.add(name);
      for (const name of tMap.keys()) allThemeNames.add(name);
      for (const cid of Object.keys(cObj)) allCoreIds.add(cid);
    }

    const plugins: FleetPluginRow[] = [];
    for (const pluginId of Array.from(allPluginIds).sort()) {
      const byVault: Record<string, VaultPluginInstance | null> = {};
      let bestInstance: VaultPluginInstance | null = null;
      let bestVaultPath = "";

      for (const v of vaults) {
        const inst = pluginsByVault.get(v.config.path)?.get(pluginId) || null;
        byVault[v.config.path] = inst;
        if (inst) {
          if (!bestInstance) {
            bestInstance = inst;
            bestVaultPath = v.config.path;
          } else {
            const cmp = compareVersions(inst.version, bestInstance.version);
            if (cmp > 0 || (cmp === 0 && inst.mtimeMs > bestInstance.mtimeMs)) {
              bestInstance = inst;
              bestVaultPath = v.config.path;
            }
          }
        }
      }

      if (!bestInstance) continue;

      let hasDrift = false;
      for (const v of vaults) {
        if (!activeVaultPaths.has(v.config.path)) continue;
        if (v.config.excludedPlugins.includes(pluginId)) continue;
        const inst = byVault[v.config.path];
        if (!inst || inst.codeHash !== bestInstance.codeHash) {
          hasDrift = true;
          break;
        }
      }

      plugins.push({
        id: pluginId,
        name: bestInstance.name || pluginId,
        author: bestInstance.author || "",
        description: bestInstance.description || "",
        bestVaultPath,
        bestVersion: bestInstance.version,
        bestCodeHash: bestInstance.codeHash,
        byVault,
        hasDrift,
      });
    }

    plugins.sort((a, b) => a.name.localeCompare(b.name));

    const snippets: FleetSnippetRow[] = [];
    for (const sName of Array.from(allSnippetNames).sort()) {
      const byVault: Record<string, VaultSnippetInstance | null> = {};
      let bestInst: VaultSnippetInstance | null = null;
      let bestVaultPath = "";

      for (const v of vaults) {
        const inst = snippetsByVault.get(v.config.path)?.get(sName) || null;
        byVault[v.config.path] = inst;
        if (inst) {
          if (!bestInst || inst.mtimeMs > bestInst.mtimeMs) {
            bestInst = inst;
            bestVaultPath = v.config.path;
          }
        }
      }

      if (!bestInst) continue;

      let hasDrift = false;
      for (const v of vaults) {
        if (!activeVaultPaths.has(v.config.path)) continue;
        if (v.config.excludedSnippets.includes(sName)) continue;
        const inst = byVault[v.config.path];
        if (!inst || inst.hash !== bestInst.hash) {
          hasDrift = true;
          break;
        }
      }

      snippets.push({
        name: sName,
        bestVaultPath,
        bestHash: bestInst.hash,
        byVault,
        hasDrift,
      });
    }

    const themes: FleetThemeRow[] = [];
    for (const tName of Array.from(allThemeNames).sort()) {
      const byVault: Record<string, VaultThemeInstance | null> = {};
      let bestInst: VaultThemeInstance | null = null;
      let bestVaultPath = "";

      for (const v of vaults) {
        const inst = themesByVault.get(v.config.path)?.get(tName) || null;
        byVault[v.config.path] = inst;
        if (inst) {
          if (!bestInst) {
            bestInst = inst;
            bestVaultPath = v.config.path;
          } else {
            const cmp = compareVersions(inst.version, bestInst.version);
            if (cmp > 0 || (cmp === 0 && inst.mtimeMs > bestInst.mtimeMs)) {
              bestInst = inst;
              bestVaultPath = v.config.path;
            }
          }
        }
      }

      if (!bestInst) continue;

      let hasDrift = false;
      for (const v of vaults) {
        if (!activeVaultPaths.has(v.config.path)) continue;
        if (v.config.excludedThemes.includes(tName)) continue;
        const inst = byVault[v.config.path];
        if (!inst || inst.hash !== bestInst.hash) {
          hasDrift = true;
          break;
        }
      }

      themes.push({
        name: tName,
        author: bestInst.author,
        bestVaultPath,
        bestVersion: bestInst.version,
        bestHash: bestInst.hash,
        byVault,
        hasDrift,
      });
    }

    const corePlugins: FleetCorePluginRow[] = [];
    for (const cid of Array.from(allCoreIds).sort()) {
      const byVault: Record<string, boolean | undefined> = {};
      const seenValues = new Set<boolean>();

      for (const v of vaults) {
        const map = coreByVault.get(v.config.path) || {};
        const val = map[cid];
        byVault[v.config.path] = val;
        if (
          activeVaultPaths.has(v.config.path) &&
          !v.config.excludedCorePlugins.includes(cid) &&
          typeof val === "boolean"
        ) {
          seenValues.add(val);
        }
      }

      corePlugins.push({
        id: cid,
        byVault,
        hasDrift: seenValues.size > 1,
      });
    }

    return {
      generatedAt: Date.now(),
      currentVaultPath: this.registry.getCurrentVaultPath(),
      vaults,
      plugins,
      snippets,
      themes,
      corePlugins,
      hotkeyCountsByVault,
    };
  }

  public buildBulkSyncPlan(
    state: SharedFleetState,
    sourceVaultPath: string,
    explicitTargetPaths?: string[]
  ): SyncPlan {
    const normSource = normalizeVaultPath(sourceVaultPath);
    const snapshot = this.buildFleetSnapshot(state);
    const sourceStatus = snapshot.vaults.find((v) => v.config.path === normSource);
    const sourceName = sourceStatus?.config.name || path.basename(normSource);

    const targets = snapshot.vaults.filter((v) => {
      if (v.config.path === normSource) return false;
      if (!v.exists) return false;
      if (explicitTargetPaths) {
        return explicitTargetPaths.map(normalizeVaultPath).includes(v.config.path);
      }
      return v.config.enabledInFleet;
    });

    const actions: SyncAction[] = [];
    let skippedExcludedCount = 0;

    if (state.syncCategories.communityPlugins) {
      for (const row of snapshot.plugins) {
        const srcInst = row.byVault[normSource];
        if (!srcInst) continue;

        for (const tgt of targets) {
          if (tgt.config.excludedPlugins.includes(row.id)) {
            skippedExcludedCount++;
            continue;
          }
          const tgtInst = row.byVault[tgt.config.path];
          const shouldEnable =
            state.syncCategories.enableSyncedPlugins && srcInst.enabled;

          if (!tgtInst) {
            actions.push({
              id: `plugin:${row.id}:${tgt.config.path}`,
              category: "plugin",
              operation: "install",
              itemId: row.id,
              itemLabel: `${row.name} (${row.id})`,
              sourceVaultPath: normSource,
              sourceVaultName: sourceName,
              targetVaultPath: tgt.config.path,
              targetVaultName: tgt.config.name,
              enableInTarget: shouldEnable,
              fromDetail: "Not installed",
              toDetail: `v${srcInst.version}${shouldEnable ? " (enabled)" : " (installed off)"}`,
              targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
              selected: true,
            });
          } else if (tgtInst.codeHash !== srcInst.codeHash) {
            actions.push({
              id: `plugin:${row.id}:${tgt.config.path}`,
              category: "plugin",
              operation: "update",
              itemId: row.id,
              itemLabel: `${row.name} (${row.id})`,
              sourceVaultPath: normSource,
              sourceVaultName: sourceName,
              targetVaultPath: tgt.config.path,
              targetVaultName: tgt.config.name,
              enableInTarget: tgtInst.enabled || shouldEnable,
              fromDetail: `v${tgtInst.version} [${tgtInst.codeHash.slice(0, 7)}]`,
              toDetail: `v${srcInst.version} [${srcInst.codeHash.slice(0, 7)}]`,
              targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
              selected: true,
            });
          } else if (shouldEnable && !tgtInst.enabled) {
            actions.push({
              id: `plugin-enable:${row.id}:${tgt.config.path}`,
              category: "plugin",
              operation: "enable-state",
              itemId: row.id,
              itemLabel: `${row.name} (${row.id})`,
              sourceVaultPath: normSource,
              sourceVaultName: sourceName,
              targetVaultPath: tgt.config.path,
              targetVaultName: tgt.config.name,
              enableInTarget: true,
              fromDetail: `v${tgtInst.version} (disabled)`,
              toDetail: `v${tgtInst.version} (enabled)`,
              targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
              selected: true,
            });
          }

          if (srcInst.hasDataJson && state.syncCategories.dataJsonMode !== "never") {
            const needData =
              state.syncCategories.dataJsonMode === "overwrite-scrubbed" ||
              (state.syncCategories.dataJsonMode === "seed-missing-scrubbed" &&
                (!tgtInst || !tgtInst.hasDataJson));
            if (needData) {
              actions.push({
                id: `plugin-data:${row.id}:${tgt.config.path}`,
                category: "plugin-data",
                operation: tgtInst?.hasDataJson ? "update" : "install",
                itemId: row.id,
                itemLabel: `${row.name} settings (secret-scrubbed data.json)`,
                sourceVaultPath: normSource,
                sourceVaultName: sourceName,
                targetVaultPath: tgt.config.path,
                targetVaultName: tgt.config.name,
                fromDetail: tgtInst?.hasDataJson ? "Existing data.json" : "No data.json",
                toDetail: "Secret-scrubbed data.json",
                targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
                selected: true,
              });
            }
          }
        }
      }
    }

    if (state.syncCategories.cssSnippets) {
      for (const row of snapshot.snippets) {
        const srcInst = row.byVault[normSource];
        if (!srcInst) continue;

        for (const tgt of targets) {
          if (tgt.config.excludedSnippets.includes(row.name)) {
            skippedExcludedCount++;
            continue;
          }
          const tgtInst = row.byVault[tgt.config.path];
          const shouldEnable =
            state.syncCategories.enableSyncedSnippets && srcInst.enabled;

          if (!tgtInst || tgtInst.hash !== srcInst.hash) {
            actions.push({
              id: `snippet:${row.name}:${tgt.config.path}`,
              category: "snippet",
              operation: tgtInst ? "update" : "install",
              itemId: row.name,
              itemLabel: `${row.name}.css`,
              sourceVaultPath: normSource,
              sourceVaultName: sourceName,
              targetVaultPath: tgt.config.path,
              targetVaultName: tgt.config.name,
              enableInTarget: tgtInst ? tgtInst.enabled || shouldEnable : shouldEnable,
              fromDetail: tgtInst ? `Hash ${tgtInst.hash.slice(0, 7)}` : "Not installed",
              toDetail: `Hash ${srcInst.hash.slice(0, 7)}${shouldEnable ? " (enabled)" : ""}`,
              targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
              selected: true,
            });
          } else if (shouldEnable && !tgtInst.enabled) {
            actions.push({
              id: `snippet-enable:${row.name}:${tgt.config.path}`,
              category: "snippet",
              operation: "enable-state",
              itemId: row.name,
              itemLabel: `${row.name}.css`,
              sourceVaultPath: normSource,
              sourceVaultName: sourceName,
              targetVaultPath: tgt.config.path,
              targetVaultName: tgt.config.name,
              enableInTarget: true,
              fromDetail: "Disabled",
              toDetail: "Enabled",
              targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
              selected: true,
            });
          }
        }
      }
    }

    if (state.syncCategories.themes) {
      for (const row of snapshot.themes) {
        const srcInst = row.byVault[normSource];
        if (!srcInst) continue;

        for (const tgt of targets) {
          if (tgt.config.excludedThemes.includes(row.name)) {
            skippedExcludedCount++;
            continue;
          }
          const tgtInst = row.byVault[tgt.config.path];
          if (!tgtInst || tgtInst.hash !== srcInst.hash) {
            actions.push({
              id: `theme:${row.name}:${tgt.config.path}`,
              category: "theme",
              operation: tgtInst ? "update" : "install",
              itemId: row.name,
              itemLabel: `Theme: ${row.name}`,
              sourceVaultPath: normSource,
              sourceVaultName: sourceName,
              targetVaultPath: tgt.config.path,
              targetVaultName: tgt.config.name,
              fromDetail: tgtInst ? `v${tgtInst.version}` : "Not installed",
              toDetail: `v${srcInst.version}`,
              targetIsOpenWarning: false,
              selected: true,
            });
          }
        }
      }
    }

    if (state.syncCategories.corePlugins) {
      for (const row of snapshot.corePlugins) {
        const srcVal = row.byVault[normSource];
        if (typeof srcVal !== "boolean") continue;

        for (const tgt of targets) {
          if (tgt.config.excludedCorePlugins.includes(row.id)) {
            skippedExcludedCount++;
            continue;
          }
          const tgtVal = row.byVault[tgt.config.path];
          if (tgtVal !== srcVal) {
            actions.push({
              id: `core:${row.id}:${tgt.config.path}`,
              category: "core-plugin",
              operation: "enable-state",
              itemId: row.id,
              itemLabel: `Core plugin: ${row.id}`,
              sourceVaultPath: normSource,
              sourceVaultName: sourceName,
              targetVaultPath: tgt.config.path,
              targetVaultName: tgt.config.name,
              enableInTarget: srcVal,
              fromDetail: tgtVal === undefined ? "unset" : tgtVal ? "enabled" : "disabled",
              toDetail: srcVal ? "enabled" : "disabled",
              targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
              selected: true,
            });
          }
        }
      }
    }

    if (state.syncCategories.hotkeysAdditive) {
      const srcHotkeys = this.readVaultHotkeys(normSource);
      const srcKeys = Object.keys(srcHotkeys);
      if (srcKeys.length > 0) {
        for (const tgt of targets) {
          const tgtHotkeys = this.readVaultHotkeys(tgt.config.path);
          const missingCommands = srcKeys.filter((k) => !(k in tgtHotkeys));
          if (missingCommands.length > 0) {
            actions.push({
              id: `hotkeys:${tgt.config.path}`,
              category: "hotkeys",
              operation: "merge",
              itemId: "hotkeys.json",
              itemLabel: `Hotkeys (+${missingCommands.length} missing bindings)`,
              sourceVaultPath: normSource,
              sourceVaultName: sourceName,
              targetVaultPath: tgt.config.path,
              targetVaultName: tgt.config.name,
              fromDetail: `${Object.keys(tgtHotkeys).length} bindings`,
              toDetail: `+${missingCommands.length} new bindings`,
              targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
              selected: true,
            });
          }
        }
      }
    }

    return {
      sourceVaultPath: normSource,
      sourceVaultName: sourceName,
      actions,
      skippedExcludedCount,
    };
  }

  public buildSingleItemActions(
    state: SharedFleetState,
    category:
      | "plugin"
      | "plugin-data"
      | "snippet"
      | "theme"
      | "core-plugin"
      | "hotkeys",
    itemId: string,
    sourceVaultPath: string,
    targetVaultPaths: string[],
    respectExclusions = true
  ): SyncAction[] {
    const normSource = normalizeVaultPath(sourceVaultPath);
    const snapshot = this.buildFleetSnapshot(state);
    const srcVault = snapshot.vaults.find((v) => v.config.path === normSource);
    const srcName = srcVault?.config.name || path.basename(normSource);
    const actions: SyncAction[] = [];

    for (const rawTgt of targetVaultPaths) {
      const normTgt = normalizeVaultPath(rawTgt);
      if (normTgt === normSource) continue;
      const tgtVault = snapshot.vaults.find((v) => v.config.path === normTgt);
      if (!tgtVault || !tgtVault.exists) continue;

      if (category === "plugin") {
        if (respectExclusions && tgtVault.config.excludedPlugins.includes(itemId)) {
          continue;
        }
        const row = snapshot.plugins.find((p) => p.id === itemId);
        const srcInst = row?.byVault[normSource];
        if (!row || !srcInst) continue;
        const tgtInst = row.byVault[normTgt];
        const enable = tgtInst ? tgtInst.enabled || srcInst.enabled : srcInst.enabled;

        actions.push({
          id: `plugin:${itemId}:${normTgt}`,
          category: "plugin",
          operation: tgtInst ? "update" : "install",
          itemId,
          itemLabel: `${row.name} (${itemId})`,
          sourceVaultPath: normSource,
          sourceVaultName: srcName,
          targetVaultPath: normTgt,
          targetVaultName: tgtVault.config.name,
          enableInTarget: enable,
          fromDetail: tgtInst ? `v${tgtInst.version}` : "Not installed",
          toDetail: `v${srcInst.version}${enable ? " (enabled)" : ""}`,
          targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
          selected: true,
        });
      } else if (category === "plugin-data") {
        const row = snapshot.plugins.find((p) => p.id === itemId);
        const srcInst = row?.byVault[normSource];
        if (!row || !srcInst || !srcInst.hasDataJson) continue;
        const tgtInst = row.byVault[normTgt];
        actions.push({
          id: `plugin-data:${itemId}:${normTgt}`,
          category: "plugin-data",
          operation: tgtInst?.hasDataJson ? "update" : "install",
          itemId,
          itemLabel: `${row.name} settings (secret-scrubbed data.json)`,
          sourceVaultPath: normSource,
          sourceVaultName: srcName,
          targetVaultPath: normTgt,
          targetVaultName: tgtVault.config.name,
          fromDetail: tgtInst?.hasDataJson ? "Existing data.json" : "No data.json",
          toDetail: "Secret-scrubbed data.json",
          targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
          selected: true,
        });
      } else if (category === "snippet") {
        if (respectExclusions && tgtVault.config.excludedSnippets.includes(itemId)) {
          continue;
        }
        const row = snapshot.snippets.find((s) => s.name === itemId);
        const srcInst = row?.byVault[normSource];
        if (!row || !srcInst) continue;
        const tgtInst = row.byVault[normTgt];
        const enable = tgtInst ? tgtInst.enabled || srcInst.enabled : srcInst.enabled;
        actions.push({
          id: `snippet:${itemId}:${normTgt}`,
          category: "snippet",
          operation: tgtInst ? "update" : "install",
          itemId,
          itemLabel: `${itemId}.css`,
          sourceVaultPath: normSource,
          sourceVaultName: srcName,
          targetVaultPath: normTgt,
          targetVaultName: tgtVault.config.name,
          enableInTarget: enable,
          fromDetail: tgtInst ? `Hash ${tgtInst.hash.slice(0, 7)}` : "Not installed",
          toDetail: `Hash ${srcInst.hash.slice(0, 7)}${enable ? " (enabled)" : ""}`,
          targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
          selected: true,
        });
      } else if (category === "theme") {
        if (respectExclusions && tgtVault.config.excludedThemes.includes(itemId)) {
          continue;
        }
        const row = snapshot.themes.find((t) => t.name === itemId);
        const srcInst = row?.byVault[normSource];
        if (!row || !srcInst) continue;
        const tgtInst = row.byVault[normTgt];
        actions.push({
          id: `theme:${itemId}:${normTgt}`,
          category: "theme",
          operation: tgtInst ? "update" : "install",
          itemId,
          itemLabel: `Theme: ${itemId}`,
          sourceVaultPath: normSource,
          sourceVaultName: srcName,
          targetVaultPath: normTgt,
          targetVaultName: tgtVault.config.name,
          fromDetail: tgtInst ? `v${tgtInst.version}` : "Not installed",
          toDetail: `v${srcInst.version}`,
          targetIsOpenWarning: false,
          selected: true,
        });
      } else if (category === "core-plugin") {
        if (respectExclusions && tgtVault.config.excludedCorePlugins.includes(itemId)) {
          continue;
        }
        const row = snapshot.corePlugins.find((c) => c.id === itemId);
        const srcVal = row?.byVault[normSource];
        if (!row || typeof srcVal !== "boolean") continue;
        const tgtVal = row.byVault[normTgt];
        actions.push({
          id: `core:${itemId}:${normTgt}`,
          category: "core-plugin",
          operation: "enable-state",
          itemId,
          itemLabel: `Core plugin: ${itemId}`,
          sourceVaultPath: normSource,
          sourceVaultName: srcName,
          targetVaultPath: normTgt,
          targetVaultName: tgtVault.config.name,
          enableInTarget: srcVal,
          fromDetail: tgtVal === undefined ? "unset" : tgtVal ? "enabled" : "disabled",
          toDetail: srcVal ? "enabled" : "disabled",
          targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
          selected: true,
        });
      } else if (category === "hotkeys") {
        const srcHotkeys = this.readVaultHotkeys(normSource);
        const tgtHotkeys = this.readVaultHotkeys(normTgt);
        const missing = Object.keys(srcHotkeys).filter((k) => !(k in tgtHotkeys));
        if (missing.length > 0) {
          actions.push({
            id: `hotkeys:${normTgt}`,
            category: "hotkeys",
            operation: "merge",
            itemId: "hotkeys.json",
            itemLabel: `Hotkeys (+${missing.length} bindings)`,
            sourceVaultPath: normSource,
            sourceVaultName: srcName,
            targetVaultPath: normTgt,
            targetVaultName: tgtVault.config.name,
            fromDetail: `${Object.keys(tgtHotkeys).length} bindings`,
            toDetail: `+${missing.length} new bindings`,
            targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
            selected: true,
          });
        }
      }
    }

    return actions;
  }

  public executeActions(
    state: SharedFleetState,
    actions: SyncAction[]
  ): SyncExecutionResult {
    const selectedActions = actions.filter((a) => a.selected);
    const result: SyncExecutionResult = {
      executedCount: 0,
      failedActions: [],
      createdBackups: [],
      scrubbedKeysByTarget: {},
    };

    if (selectedActions.length === 0) {
      return result;
    }

    const byTarget = new Map<string, SyncAction[]>();
    for (const act of selectedActions) {
      const list = byTarget.get(act.targetVaultPath) || [];
      list.push(act);
      byTarget.set(act.targetVaultPath, list);
    }

    for (const [targetPath, targetActions] of byTarget.entries()) {
      try {
        const backup = this.createPreSyncBackup(
          targetPath,
          targetActions[0].targetVaultName,
          targetActions[0].sourceVaultName,
          targetActions,
          state.maxBackupsPerVault
        );
        if (backup) {
          result.createdBackups.push(backup);
        }
      } catch {
        // Proceed if backup prune fails
      }

      for (const action of targetActions) {
        try {
          this.applySingleAction(state, action, result);
          result.executedCount++;
        } catch (err) {
          result.failedActions.push({
            action,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }

    if (result.executedCount > 0) {
      const targetNames = Array.from(
        new Set(selectedActions.map((a) => a.targetVaultName))
      );
      state.lastSyncSummary = {
        timestamp: new Date().toISOString(),
        sourceVaultName: selectedActions[0].sourceVaultName,
        actionsCount: result.executedCount,
        targetVaultNames: targetNames,
      };
      this.registry.saveState(state);
    }

    return result;
  }

  public togglePluginEnabledInVault(
    vaultPath: string,
    pluginId: string,
    enabled: boolean
  ): void {
    const obsDir = this.getObsidianDir(vaultPath);
    const commPath = path.join(obsDir, "community-plugins.json");
    let list: string[] = [];
    if (fs.existsSync(commPath)) {
      try {
        const parsed = parseJsonUnknown(fs.readFileSync(commPath, "utf8"));
        if (Array.isArray(parsed)) {
          list = parsed.filter((x): x is string => typeof x === "string");
        }
      } catch {
        list = [];
      }
    }

    const has = list.includes(pluginId);
    if (enabled && !has) {
      list.push(pluginId);
      atomicWriteFile(commPath, JSON.stringify(list, null, 2) + "\n");
    } else if (!enabled && has) {
      const filtered = list.filter((id) => id !== pluginId);
      atomicWriteFile(commPath, JSON.stringify(filtered, null, 2) + "\n");
    }
  }

  public toggleSnippetEnabledInVault(
    vaultPath: string,
    snippetName: string,
    enabled: boolean
  ): void {
    const obsDir = this.getObsidianDir(vaultPath);
    const appPath = path.join(obsDir, "appearance.json");
    let obj: Record<string, unknown> = {};
    if (fs.existsSync(appPath)) {
      try {
        const parsed = parseJsonUnknown(fs.readFileSync(appPath, "utf8"));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          obj = parsed as Record<string, unknown>;
        }
      } catch {
        obj = {};
      }
    }

    const current = Array.isArray(obj.enabledCssSnippets)
      ? (obj.enabledCssSnippets as unknown[]).filter(
          (x): x is string => typeof x === "string"
        )
      : [];

    const has = current.includes(snippetName);
    if (enabled && !has) {
      current.push(snippetName);
      obj.enabledCssSnippets = current;
      atomicWriteFile(appPath, JSON.stringify(obj, null, 2) + "\n");
    } else if (!enabled && has) {
      obj.enabledCssSnippets = current.filter((x) => x !== snippetName);
      atomicWriteFile(appPath, JSON.stringify(obj, null, 2) + "\n");
    }
  }

  public setCorePluginInVault(
    vaultPath: string,
    corePluginId: string,
    enabled: boolean
  ): void {
    const obsDir = this.getObsidianDir(vaultPath);
    const corePath = path.join(obsDir, "core-plugins.json");
    let obj: Record<string, boolean> = {};
    if (fs.existsSync(corePath)) {
      try {
        const parsed = parseJsonUnknown(fs.readFileSync(corePath, "utf8"));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          obj = parsed as Record<string, boolean>;
        }
      } catch {
        obj = {};
      }
    }
    obj[corePluginId] = enabled;
    atomicWriteFile(corePath, JSON.stringify(obj, null, 2) + "\n");
  }

  public bootstrapSelfToFleet(
    state: SharedFleetState,
    selfPluginId: string,
    sourceVaultPath: string
  ): SyncExecutionResult {
    const normSource = normalizeVaultPath(sourceVaultPath);
    const vaults = this.registry.getVaultStatuses(state, false);
    const targetPaths = vaults
      .filter(
        (v) => v.config.enabledInFleet && v.exists && v.config.path !== normSource
      )
      .map((v) => v.config.path);

    const actions = this.buildSingleItemActions(
      state,
      "plugin",
      selfPluginId,
      normSource,
      targetPaths,
      false
    ).map((a) => ({ ...a, enableInTarget: true }));

    return this.executeActions(state, actions);
  }

  public listVaultBackups(vaultPath: string): BackupManifest[] {
    const backupsRoot = path.join(
      this.getObsidianDir(vaultPath),
      ".vault-fleet-backups"
    );
    if (!fs.existsSync(backupsRoot)) return [];

    const manifests: BackupManifest[] = [];
    try {
      const dirs = fs.readdirSync(backupsRoot, { withFileTypes: true });
      for (const d of dirs) {
        if (!d.isDirectory()) continue;
        const mfPath = path.join(backupsRoot, d.name, "backup-manifest.json");
        if (fs.existsSync(mfPath)) {
          try {
            const mf = parseJsonUnknown(
              fs.readFileSync(mfPath, "utf8")
            ) as BackupManifest;
            manifests.push(mf);
          } catch {
            // Skip unreadable backup manifest
          }
        }
      }
    } catch {
      return [];
    }

    manifests.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return manifests;
  }

  public restoreVaultBackup(vaultPath: string, backupId: string): void {
    const obsDir = this.getObsidianDir(vaultPath);
    const backupDir = path.join(obsDir, ".vault-fleet-backups", backupId);
    const mfPath = path.join(backupDir, "backup-manifest.json");
    if (!fs.existsSync(mfPath)) {
      throw new Error(`Backup snapshot not found: ${backupId}`);
    }

    const manifest = parseJsonUnknown(
      fs.readFileSync(mfPath, "utf8")
    ) as BackupManifest;
    for (const entry of manifest.entries) {
      const targetDest = path.join(obsDir, entry.relativePath);
      const savedCopy = path.join(backupDir, "files", entry.relativePath);

      if (!entry.existedBefore) {
        if (fs.existsSync(targetDest)) {
          fs.rmSync(targetDest, { recursive: true, force: true });
        }
      } else if (fs.existsSync(savedCopy)) {
        if (entry.isDirectory) {
          if (fs.existsSync(targetDest)) {
            fs.rmSync(targetDest, { recursive: true, force: true });
          }
          this.copyDirectoryRecursive(savedCopy, targetDest, new Set());
        } else {
          atomicWriteFile(targetDest, fs.readFileSync(savedCopy));
        }
      }
    }
  }

  private applySingleAction(
    state: SharedFleetState,
    action: SyncAction,
    result: SyncExecutionResult
  ): void {
    const srcObs = this.getObsidianDir(action.sourceVaultPath);
    const tgtObs = this.getObsidianDir(action.targetVaultPath);

    if (action.category === "plugin") {
      if (action.operation === "install" || action.operation === "update") {
        const srcPluginDir = path.join(srcObs, "plugins", action.itemId);
        const tgtPluginDir = path.join(tgtObs, "plugins", action.itemId);
        this.syncPluginDirectoryCode(srcPluginDir, tgtPluginDir);
      }
      if (action.enableInTarget) {
        this.togglePluginEnabledInVault(action.targetVaultPath, action.itemId, true);
      }
    } else if (action.category === "plugin-data") {
      const srcDataPath = path.join(srcObs, "plugins", action.itemId, "data.json");
      const tgtDataPath = path.join(tgtObs, "plugins", action.itemId, "data.json");
      if (!fs.existsSync(srcDataPath)) return;

      const rawSrc = parseJsonUnknown(fs.readFileSync(srcDataPath, "utf8"));
      let rawTgt: unknown = undefined;
      if (fs.existsSync(tgtDataPath)) {
        try {
          rawTgt = parseJsonUnknown(fs.readFileSync(tgtDataPath, "utf8"));
        } catch {
          rawTgt = undefined;
        }
      }

      const scrub = scrubSecretsFromJson(
        rawSrc,
        rawTgt,
        state.customSecretPatterns
      );
      if (scrub.scrubbedKeyPaths.length > 0) {
        const key = `${action.targetVaultName}:${action.itemId}`;
        result.scrubbedKeysByTarget[key] = scrub.scrubbedKeyPaths;
      }
      atomicWriteFile(
        tgtDataPath,
        JSON.stringify(scrub.scrubbedData, null, 2) + "\n"
      );
    } else if (action.category === "snippet") {
      if (action.operation === "install" || action.operation === "update") {
        const srcCss = path.join(srcObs, "snippets", `${action.itemId}.css`);
        const tgtCss = path.join(tgtObs, "snippets", `${action.itemId}.css`);
        atomicWriteFile(tgtCss, fs.readFileSync(srcCss));
      }
      if (action.enableInTarget) {
        this.toggleSnippetEnabledInVault(action.targetVaultPath, action.itemId, true);
      }
    } else if (action.category === "theme") {
      const srcThemeDir = path.join(srcObs, "themes", action.itemId);
      const tgtThemeDir = path.join(tgtObs, "themes", action.itemId);
      this.copyDirectoryRecursive(
        srcThemeDir,
        tgtThemeDir,
        new Set([".git", ".DS_Store"])
      );
    } else if (action.category === "core-plugin") {
      this.setCorePluginInVault(
        action.targetVaultPath,
        action.itemId,
        Boolean(action.enableInTarget)
      );
    } else if (action.category === "hotkeys") {
      const srcHk = this.readVaultHotkeys(action.sourceVaultPath);
      const tgtHk = this.readVaultHotkeys(action.targetVaultPath);
      const merged: Record<string, unknown> = { ...tgtHk };
      for (const [cmd, bindings] of Object.entries(srcHk)) {
        if (!(cmd in merged)) {
          merged[cmd] = bindings;
        }
      }
      atomicWriteFile(
        path.join(tgtObs, "hotkeys.json"),
        JSON.stringify(merged, null, 2) + "\n"
      );
    }
  }

  private syncPluginDirectoryCode(srcDir: string, tgtDir: string): void {
    fs.mkdirSync(tgtDir, { recursive: true });
    this.copyDirectoryRecursive(srcDir, tgtDir, IGNORED_PLUGIN_ENTRIES);

    const srcEntries = new Set(fs.readdirSync(srcDir));
    for (const tgtEntry of fs.readdirSync(tgtDir)) {
      if (IGNORED_PLUGIN_ENTRIES.has(tgtEntry) || tgtEntry.includes(".vfs-tmp-")) {
        continue;
      }
      if (!srcEntries.has(tgtEntry)) {
        fs.rmSync(path.join(tgtDir, tgtEntry), { recursive: true, force: true });
      }
    }
  }

  private copyDirectoryRecursive(
    srcDir: string,
    tgtDir: string,
    ignoreNames: Set<string>
  ): void {
    fs.mkdirSync(tgtDir, { recursive: true });
    const entries = fs.readdirSync(srcDir, { withFileTypes: true });
    for (const entry of entries) {
      if (ignoreNames.has(entry.name) || entry.name.includes(".vfs-tmp-")) {
        continue;
      }
      const srcFull = path.join(srcDir, entry.name);
      const tgtFull = path.join(tgtDir, entry.name);
      if (entry.isDirectory()) {
        this.copyDirectoryRecursive(srcFull, tgtFull, ignoreNames);
      } else if (entry.isFile()) {
        atomicWriteFile(tgtFull, fs.readFileSync(srcFull));
      }
    }
  }

  private createPreSyncBackup(
    targetVaultPath: string,
    targetVaultName: string,
    sourceVaultName: string,
    actions: SyncAction[],
    maxBackups: number
  ): BackupManifest | null {
    const obsDir = this.getObsidianDir(targetVaultPath);
    const backupId =
      new Date().toISOString().replace(/[:.]/g, "-") +
      "-" +
      Math.random().toString(36).slice(2, 6);
    const backupsRoot = path.join(obsDir, ".vault-fleet-backups");
    const backupDir = path.join(backupsRoot, backupId);
    const filesDir = path.join(backupDir, "files");

    const relPathsToTrack = new Map<string, boolean>();
    for (const act of actions) {
      if (act.category === "plugin") {
        if (act.operation === "install" || act.operation === "update") {
          relPathsToTrack.set(path.join("plugins", act.itemId), true);
        }
        relPathsToTrack.set("community-plugins.json", false);
      } else if (act.category === "plugin-data") {
        relPathsToTrack.set(path.join("plugins", act.itemId, "data.json"), false);
      } else if (act.category === "snippet") {
        if (act.operation === "install" || act.operation === "update") {
          relPathsToTrack.set(path.join("snippets", `${act.itemId}.css`), false);
        }
        relPathsToTrack.set("appearance.json", false);
      } else if (act.category === "theme") {
        relPathsToTrack.set(path.join("themes", act.itemId), true);
      } else if (act.category === "core-plugin") {
        relPathsToTrack.set("core-plugins.json", false);
      } else if (act.category === "hotkeys") {
        relPathsToTrack.set("hotkeys.json", false);
      }
    }

    if (relPathsToTrack.size === 0) return null;

    fs.mkdirSync(filesDir, { recursive: true });
    const entries: BackupEntryRecord[] = [];

    for (const [relPath, isDir] of relPathsToTrack.entries()) {
      const fullTarget = path.join(obsDir, relPath);
      const existedBefore = fs.existsSync(fullTarget);
      entries.push({ relativePath: relPath, existedBefore, isDirectory: isDir });

      if (existedBefore) {
        const destCopy = path.join(filesDir, relPath);
        if (isDir) {
          this.copyDirectoryRecursive(
            fullTarget,
            destCopy,
            new Set([".git", "node_modules"])
          );
        } else {
          atomicWriteFile(destCopy, fs.readFileSync(fullTarget));
        }
      }
    }

    const manifest: BackupManifest = {
      backupId,
      createdAt: new Date().toISOString(),
      sourceVaultName,
      targetVaultPath,
      targetVaultName,
      summary: `${actions.length} sync action(s) from ${sourceVaultName}`,
      entries,
    };

    atomicWriteFile(
      path.join(backupDir, "backup-manifest.json"),
      JSON.stringify(manifest, null, 2) + "\n"
    );

    this.pruneOldBackups(targetVaultPath, Math.max(1, maxBackups));
    return manifest;
  }

  private pruneOldBackups(vaultPath: string, maxBackups: number): void {
    const all = this.listVaultBackups(vaultPath);
    if (all.length <= maxBackups) return;

    const obsDir = this.getObsidianDir(vaultPath);
    for (const old of all.slice(maxBackups)) {
      const dir = path.join(obsDir, ".vault-fleet-backups", old.backupId);
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {
        // Ignore cleanup failure
      }
    }
  }

  private scanVaultPlugins(vaultPath: string): Map<string, VaultPluginInstance> {
    const map = new Map<string, VaultPluginInstance>();
    const obsDir = this.getObsidianDir(vaultPath);
    const pluginsDir = path.join(obsDir, "plugins");
    if (!fs.existsSync(pluginsDir)) return map;

    let enabledSet = new Set<string>();
    const commJson = path.join(obsDir, "community-plugins.json");
    if (fs.existsSync(commJson)) {
      try {
        const arr = parseJsonUnknown(fs.readFileSync(commJson, "utf8"));
        if (Array.isArray(arr)) {
          enabledSet = new Set(arr.filter((x): x is string => typeof x === "string"));
        }
      } catch {
        enabledSet = new Set();
      }
    }

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(pluginsDir, { withFileTypes: true });
    } catch {
      return map;
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const pDir = path.join(pluginsDir, entry.name);
      const mfPath = path.join(pDir, "manifest.json");
      if (!fs.existsSync(mfPath)) continue;

      try {
        const mf = parseJsonUnknown(fs.readFileSync(mfPath, "utf8")) as {
          id?: string;
          name?: string;
          version?: string;
          author?: string;
          description?: string;
          minAppVersion?: string;
          isDesktopOnly?: boolean;
        };
        const id = mf.id || entry.name;
        const { hash, newestMtimeMs } = hashDirectoryCode(
          pDir,
          IGNORED_PLUGIN_ENTRIES
        );
        const hasDataJson = fs.existsSync(path.join(pDir, "data.json"));

        map.set(id, {
          id,
          name: mf.name || id,
          version: mf.version || "0.0.0",
          author: mf.author || "",
          description: mf.description || "",
          minAppVersion: mf.minAppVersion || "",
          isDesktopOnly: Boolean(mf.isDesktopOnly),
          enabled: enabledSet.has(id),
          codeHash: hash,
          hasDataJson,
          mtimeMs: newestMtimeMs,
        });
      } catch {
        // Skip corrupted plugin manifest
      }
    }

    return map;
  }

  private scanVaultSnippets(vaultPath: string): Map<string, VaultSnippetInstance> {
    const map = new Map<string, VaultSnippetInstance>();
    const obsDir = this.getObsidianDir(vaultPath);
    const snippetsDir = path.join(obsDir, "snippets");
    if (!fs.existsSync(snippetsDir)) return map;

    let enabledSet = new Set<string>();
    const appJson = path.join(obsDir, "appearance.json");
    if (fs.existsSync(appJson)) {
      try {
        const parsed = parseJsonUnknown(fs.readFileSync(appJson, "utf8"));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const obj = parsed as { enabledCssSnippets?: unknown };
          if (Array.isArray(obj.enabledCssSnippets)) {
            enabledSet = new Set(
              obj.enabledCssSnippets.filter(
                (x: unknown): x is string => typeof x === "string"
              )
            );
          }
        }
      } catch {
        enabledSet = new Set();
      }
    }

    try {
      const files = fs.readdirSync(snippetsDir, { withFileTypes: true });
      for (const f of files) {
        if (!f.isFile() || !f.name.endsWith(".css")) continue;
        const sName = f.name.slice(0, -4);
        const full = path.join(snippetsDir, f.name);
        const stat = fs.statSync(full);
        const buf = fs.readFileSync(full);
        map.set(sName, {
          name: sName,
          enabled: enabledSet.has(sName),
          hash: hashBuffer(buf),
          sizeBytes: stat.size,
          mtimeMs: stat.mtimeMs,
        });
      }
    } catch {
      // Ignore read errors
    }

    return map;
  }

  private scanVaultThemes(vaultPath: string): Map<string, VaultThemeInstance> {
    const map = new Map<string, VaultThemeInstance>();
    const obsDir = this.getObsidianDir(vaultPath);
    const themesDir = path.join(obsDir, "themes");
    if (!fs.existsSync(themesDir)) return map;

    let activeTheme = "";
    const appJson = path.join(obsDir, "appearance.json");
    if (fs.existsSync(appJson)) {
      try {
        const parsed = parseJsonUnknown(fs.readFileSync(appJson, "utf8"));
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          const obj = parsed as { cssTheme?: unknown };
          if (typeof obj.cssTheme === "string") {
            activeTheme = obj.cssTheme;
          }
        }
      } catch {
        activeTheme = "";
      }
    }

    try {
      const dirs = fs.readdirSync(themesDir, { withFileTypes: true });
      for (const d of dirs) {
        if (!d.isDirectory()) continue;
        const tDir = path.join(themesDir, d.name);
        const mfPath = path.join(tDir, "manifest.json");
        if (!fs.existsSync(mfPath)) continue;
        const mf = parseJsonUnknown(fs.readFileSync(mfPath, "utf8")) as {
          name?: string;
          version?: string;
          author?: string;
        };
        const name = mf.name || d.name;
        const { hash, newestMtimeMs } = hashDirectoryCode(
          tDir,
          new Set([".git", ".DS_Store"])
        );
        map.set(d.name, {
          name,
          version: mf.version || "0.0.0",
          author: mf.author || "",
          hash,
          isActiveTheme: activeTheme === name || activeTheme === d.name,
          mtimeMs: newestMtimeMs,
        });
      }
    } catch {
      // Ignore read errors
    }

    return map;
  }

  private readVaultCorePlugins(vaultPath: string): Record<string, boolean> {
    const corePath = path.join(this.getObsidianDir(vaultPath), "core-plugins.json");
    if (!fs.existsSync(corePath)) return {};
    try {
      const parsed = parseJsonUnknown(fs.readFileSync(corePath, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const clean: Record<string, boolean> = {};
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (typeof v === "boolean") {
            clean[k] = v;
          }
        }
        return clean;
      }
    } catch {
      // Ignore malformed JSON
    }
    return {};
  }

  private readVaultHotkeys(vaultPath: string): Record<string, unknown> {
    const hkPath = path.join(this.getObsidianDir(vaultPath), "hotkeys.json");
    if (!fs.existsSync(hkPath)) return {};
    try {
      const parsed = parseJsonUnknown(fs.readFileSync(hkPath, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Ignore malformed JSON
    }
    return {};
  }
}
