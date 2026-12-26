import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import { isItemExcludedForVault } from "./inheritance";
import { scrubSecretsFromJson, SyncEngine } from "./syncEngine";
import {
  BackupManifest,
  DiscoveredVaultStatus,
  FleetSuiteAssetRow,
  PortableSuiteConfig,
  SharedFleetState,
  SuiteAssetChannelId,
  SuiteAssetSyncAction,
  SuiteAssetSyncPlan,
  SuiteAssetVaultStatus,
} from "./types";

const MAX_BASE_FILE_BYTES = 512 * 1024;
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const DEFAULT_CONFIG_DIR = [".", "obsidian"].join("");

let suiteTmpCounter = 0;

export interface SuiteChannelSpec {
  id: SuiteAssetChannelId;
  label: string;
  description: string;
  ownerPluginId: string | null;
  pluginFiles?: Array<{
    pluginId: string;
    keys: string[];
  }>;
}

export const SUITE_ASSET_CHANNELS: SuiteChannelSpec[] = [
  {
    id: "palettes",
    label: "Taxonomy palettes & presets",
    description:
      "9-slot colors, labels, soft gray, background alpha, and custom presets for Taxonomy Note-Taker and Taxonomy Triage.",
    ownerPluginId: "taxonomy-notetaker",
    pluginFiles: [
      {
        pluginId: "taxonomy-notetaker",
        keys: [
          "slots",
          "softSlot",
          "activePalettePreset",
          "palettePresets",
          "backgroundAlpha",
          "underlineThickness",
        ],
      },
      {
        pluginId: "taxonomy-pdf-triage",
        keys: ["customTaxonomy", "savedPalettes"],
      },
      {
        pluginId: "qualitative-studio",
        keys: ["codeDefs"],
      },
    ],
  },
  {
    id: "objectives",
    label: "Research objectives & study packs",
    description:
      "Saved research objectives, study packs, and active pack selection for Taxonomy Triage Command Center.",
    ownerPluginId: "taxonomy-pdf-triage",
    pluginFiles: [
      {
        pluginId: "taxonomy-pdf-triage",
        keys: ["researchProfiles", "savedPacks", "activeStudyPackId"],
      },
    ],
  },
  {
    id: "templates",
    label: "Zotero Desk import templates",
    description:
      "Visual Import Template Studio layouts only (strictly excludes local-annotations.json, API keys, and sync cursors).",
    ownerPluginId: "taxonomy-zotero-sync",
    pluginFiles: [
      {
        pluginId: "taxonomy-zotero-sync",
        keys: ["importTemplates", "activeImportTemplateId"],
      },
    ],
  },
  {
    id: "blueprints",
    label: "Atelier Organon blueprints",
    description:
      "Custom visual prompt blueprints and active pack selection (strictly excludes API keys, threads, and local vocab paths).",
    ownerPluginId: "atelier-organon",
    pluginFiles: [
      {
        pluginId: "atelier-organon",
        keys: ["customBlueprints", "activeBlueprintPack"],
      },
    ],
  },
  {
    id: "bases",
    label: "Literature .base views",
    description:
      "Obsidian Bases (.base) files in vault root and _Triage_Reports/ (validated relative paths, max 512 KB per file).",
    ownerPluginId: null,
  },
];

function isSafeRelativeBasePath(relPath: string): boolean {
  if (!relPath || relPath.includes("\0") || relPath.includes("\\")) return false;
  if (path.isAbsolute(relPath) || relPath.startsWith("/") || /^[A-Za-z]:/.test(relPath)) {
    return false;
  }
  const parts = relPath.split("/");
  if (parts.length === 0 || parts.length > 2) return false;
  for (const part of parts) {
    const lower = part.toLowerCase();
    if (
      !part ||
      part === "." ||
      part === ".." ||
      UNSAFE_KEYS.has(part) ||
      lower === DEFAULT_CONFIG_DIR ||
      lower.includes("_irb_key_local_only") ||
      lower === "pseudonyms.json"
    ) {
      return false;
    }
  }
  if (parts.length === 2 && parts[0] !== "_Triage_Reports") return false;
  return relPath.endsWith(".base");
}

function readJsonRecord(filePath: string): Record<string, unknown> | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function atomicWriteText(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.vfs-suite-${process.pid}-${Date.now()}-${++suiteTmpCounter}`;
  try {
    fs.writeFileSync(tmpPath, content, "utf8");
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch {
      // Ignore cleanup failure
    }
    throw err;
  }
}

function canonicalHash(value: unknown): string {
  const json = JSON.stringify(value, (_k, v: unknown) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const sorted: Record<string, unknown> = {};
      for (const k of Object.keys(v).sort()) {
        sorted[k] = (v as Record<string, unknown>)[k];
      }
      return sorted;
    }
    return v;
  });
  return crypto.createHash("sha256").update(json || "", "utf8").digest("hex").slice(0, 16);
}

function readVaultBaseFiles(vaultPath: string): Record<string, string> {
  const out: Record<string, string> = {};
  const scanDirs: Array<{ abs: string; prefix: string }> = [
    { abs: vaultPath, prefix: "" },
    { abs: path.join(vaultPath, "_Triage_Reports"), prefix: "_Triage_Reports/" },
  ];

  for (const dir of scanDirs) {
    if (!fs.existsSync(dir.abs)) continue;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir.abs, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      if (!ent.isFile() || !ent.name.endsWith(".base")) continue;
      const rel = `${dir.prefix}${ent.name}`;
      if (!isSafeRelativeBasePath(rel)) continue;
      const abs = path.join(dir.abs, ent.name);
      try {
        const st = fs.statSync(abs);
        if (st.size > MAX_BASE_FILE_BYTES) continue;
        out[rel] = fs.readFileSync(abs, "utf8");
      } catch {
        // Skip unreadable .base files
      }
    }
  }
  return out;
}

function extractPluginChannel(
  vaultPath: string,
  configDirName: string,
  spec: SuiteChannelSpec,
  customSecretPatterns: string[]
): { payload: Record<string, Record<string, unknown>>; itemCount: number; summary: string } {
  const payload: Record<string, Record<string, unknown>> = {};
  let itemCount = 0;
  const parts: string[] = [];

  for (const pf of spec.pluginFiles || []) {
    const dataPath = path.join(vaultPath, configDirName, "plugins", pf.pluginId, "data.json");
    const data = readJsonRecord(dataPath);
    if (!data) continue;
    const picked: Record<string, unknown> = {};
    let pickedCount = 0;
    for (const key of pf.keys) {
      if (UNSAFE_KEYS.has(key) || !(key in data)) continue;
      const rawVal = data[key];
      const scrubbed = scrubSecretsFromJson(rawVal, null, customSecretPatterns);
      picked[key] = scrubbed.scrubbedData;
      pickedCount++;
      if (Array.isArray(rawVal)) {
        itemCount += rawVal.length;
        parts.push(`${rawVal.length} ${key}`);
      } else if (rawVal && typeof rawVal === "object") {
        const kLen = Object.keys(rawVal).length;
        itemCount += kLen;
        parts.push(`${kLen} ${key}`);
      } else if (rawVal !== undefined && rawVal !== null && rawVal !== "") {
        itemCount += 1;
      }
    }
    if (pickedCount > 0) {
      payload[pf.pluginId] = picked;
    }
  }

  let summary = "Not configured";
  if (Object.keys(payload).length > 0) {
    if (spec.id === "palettes") {
      const nt = payload["taxonomy-notetaker"];
      const slotsLen = Array.isArray(nt?.slots) ? nt.slots.length : 0;
      const presetsLen =
        nt?.palettePresets && typeof nt.palettePresets === "object"
          ? Object.keys(nt.palettePresets).length
          : 0;
      summary = slotsLen > 0 ? `${slotsLen} slots · ${presetsLen} preset(s)` : `${itemCount} setting(s)`;
    } else if (spec.id === "objectives") {
      const tt = payload["taxonomy-pdf-triage"];
      const objLen = Array.isArray(tt?.researchProfiles) ? tt.researchProfiles.length : 0;
      const packLen = Array.isArray(tt?.savedPacks) ? tt.savedPacks.length : 0;
      summary = `${objLen} objective(s) · ${packLen} pack(s)`;
    } else if (spec.id === "templates") {
      const zd = payload["taxonomy-zotero-sync"];
      const tLen = Array.isArray(zd?.importTemplates) ? zd.importTemplates.length : 0;
      summary = `${tLen} template(s)`;
    } else if (spec.id === "blueprints") {
      const ao = payload["atelier-organon"];
      const bLen = Array.isArray(ao?.customBlueprints) ? ao.customBlueprints.length : 0;
      summary = `${bLen} custom blueprint(s)`;
    } else {
      summary = parts.slice(0, 2).join(" · ") || `${itemCount} item(s)`;
    }
  }

  return { payload, itemCount, summary };
}

export function extractPortableSuiteConfig(
  vaultPath: string,
  configDirName = DEFAULT_CONFIG_DIR,
  customSecretPatterns: string[] = []
): PortableSuiteConfig {
  const out: PortableSuiteConfig = {};
  for (const spec of SUITE_ASSET_CHANNELS) {
    if (spec.id === "bases") {
      const bases = readVaultBaseFiles(vaultPath);
      if (Object.keys(bases).length > 0) {
        out.bases = bases;
      }
    } else {
      const res = extractPluginChannel(vaultPath, configDirName, spec, customSecretPatterns);
      if (Object.keys(res.payload).length > 0) {
        out[spec.id] = res.payload;
      }
    }
  }
  return out;
}

export function inspectVaultSuiteChannel(
  vaultPath: string,
  channelId: SuiteAssetChannelId,
  configDirName = DEFAULT_CONFIG_DIR,
  customSecretPatterns: string[] = []
): { status: SuiteAssetVaultStatus; payload: unknown } {
  if (channelId === "bases") {
    const bases = readVaultBaseFiles(vaultPath);
    const keys = Object.keys(bases).sort();
    return {
      status: {
        present: keys.length > 0,
        summary: keys.length > 0 ? `${keys.length} .base file(s)` : "No .base files",
        hash: keys.length > 0 ? canonicalHash(bases) : "",
        itemCount: keys.length,
      },
      payload: bases,
    };
  }
  const spec = SUITE_ASSET_CHANNELS.find((c) => c.id === channelId);
  if (!spec) {
    return {
      status: { present: false, summary: "Unknown channel", hash: "", itemCount: 0 },
      payload: {},
    };
  }
  const res = extractPluginChannel(vaultPath, configDirName, spec, customSecretPatterns);
  const present = Object.keys(res.payload).length > 0;
  return {
    status: {
      present,
      summary: res.summary,
      hash: present ? canonicalHash(res.payload) : "",
      itemCount: res.itemCount,
    },
    payload: res.payload,
  };
}

export function scanFleetSuiteAssets(
  vaults: DiscoveredVaultStatus[],
  configDirName = DEFAULT_CONFIG_DIR,
  customSecretPatterns: string[] = []
): FleetSuiteAssetRow[] {
  return SUITE_ASSET_CHANNELS.map((spec) => {
    const byVault: Record<string, SuiteAssetVaultStatus> = {};
    const activeHashes = new Set<string>();
    for (const v of vaults) {
      const inspected = inspectVaultSuiteChannel(
        v.config.path,
        spec.id,
        v.configDirName || configDirName,
        customSecretPatterns
      );
      byVault[v.config.path] = inspected.status;
      if (v.config.enabledInFleet && !v.config.isolatedVault && inspected.status.present) {
        activeHashes.add(inspected.status.hash);
      }
    }
    const activePresentCount = vaults.filter(
      (v) => v.config.enabledInFleet && !v.config.isolatedVault && byVault[v.config.path]?.present
    ).length;
    const activeEligibleCount = vaults.filter(
      (v) => v.config.enabledInFleet && !v.config.isolatedVault && v.exists && v.hasObsidianDir
    ).length;
    const hasDrift =
      activeHashes.size > 1 ||
      (activePresentCount > 0 && activePresentCount < activeEligibleCount);
    return {
      channelId: spec.id,
      label: spec.label,
      description: spec.description,
      ownerPluginId: spec.ownerPluginId,
      byVault,
      hasDrift,
    };
  });
}

export function planSuiteAssetSync(
  sourceVault: DiscoveredVaultStatus,
  targetVaults: DiscoveredVaultStatus[],
  channelIds: SuiteAssetChannelId[],
  state: SharedFleetState,
  configDirName = DEFAULT_CONFIG_DIR
): SuiteAssetSyncPlan {
  const actions: SuiteAssetSyncAction[] = [];
  let skippedIsolatedCount = 0;
  let skippedExcludedCount = 0;
  const customPatterns = state.customSecretPatterns || [];

  for (const tgt of targetVaults) {
    if (tgt.config.path === sourceVault.config.path) continue;
    if (!tgt.exists || !tgt.hasObsidianDir) continue;
    if (tgt.config.isolatedVault) {
      skippedIsolatedCount++;
      continue;
    }

    for (const chId of channelIds) {
      const spec = SUITE_ASSET_CHANNELS.find((c) => c.id === chId);
      if (!spec) continue;
      if (
        spec.ownerPluginId &&
        isItemExcludedForVault(state, tgt.config, "plugin", spec.ownerPluginId)
      ) {
        skippedExcludedCount++;
        continue;
      }

      const srcInfo = inspectVaultSuiteChannel(
        sourceVault.config.path,
        chId,
        sourceVault.configDirName || configDirName,
        customPatterns
      );
      if (!srcInfo.status.present) continue;

      const tgtInfo = inspectVaultSuiteChannel(
        tgt.config.path,
        chId,
        tgt.configDirName || configDirName,
        customPatterns
      );
      if (tgtInfo.status.present && tgtInfo.status.hash === srcInfo.status.hash) {
        continue;
      }

      actions.push({
        channelId: chId,
        label: spec.label,
        sourceVaultPath: sourceVault.config.path,
        sourceVaultName: sourceVault.config.name,
        targetVaultPath: tgt.config.path,
        targetVaultName: tgt.config.name,
        summary: srcInfo.status.summary,
        targetSummary: tgtInfo.status.summary,
        selected: true,
      });
    }
  }

  return {
    sourceVaultPath: sourceVault.config.path,
    sourceVaultName: sourceVault.config.name,
    actions,
    skippedIsolatedCount,
    skippedExcludedCount,
  };
}

export function mergePortableSuiteConfigIntoVault(
  suiteConfig: PortableSuiteConfig,
  targetVaultPath: string,
  configDirName: string,
  channelsToMerge?: SuiteAssetChannelId[],
  customSecretPatterns: string[] = []
): { mergedChannels: SuiteAssetChannelId[]; backupRelPaths: Array<{ relativePath: string; isDirectory?: boolean }> } {
  const allowed = channelsToMerge ? new Set(channelsToMerge) : null;
  const mergedChannels: SuiteAssetChannelId[] = [];
  const backupRelPaths: Array<{ relativePath: string; isDirectory?: boolean }> = [];

  for (const spec of SUITE_ASSET_CHANNELS) {
    if (allowed && !allowed.has(spec.id)) continue;
    if (spec.id === "bases") {
      const bases = suiteConfig.bases;
      if (!bases || typeof bases !== "object") continue;
      let wroteBase = false;
      for (const [relPath, content] of Object.entries(bases)) {
        if (!isSafeRelativeBasePath(relPath) || typeof content !== "string") continue;
        if (Buffer.byteLength(content, "utf8") > MAX_BASE_FILE_BYTES) continue;
        atomicWriteText(path.join(targetVaultPath, relPath), content);
        wroteBase = true;
      }
      if (wroteBase) mergedChannels.push("bases");
      continue;
    }

    const chPayload = suiteConfig[spec.id];
    if (!chPayload || typeof chPayload !== "object") continue;
    let wroteAny = false;
    for (const [pluginId, rawUpdates] of Object.entries(chPayload)) {
      if (
        UNSAFE_KEYS.has(pluginId) ||
        pluginId.includes("..") ||
        pluginId.includes("/") ||
        pluginId.includes("\\") ||
        pluginId.includes("\0")
      ) {
        continue;
      }
      const pfSpec = (spec.pluginFiles || []).find((p) => p.pluginId === pluginId);
      if (!pfSpec || !rawUpdates || typeof rawUpdates !== "object") continue;
      const relDataPath = path.join("plugins", pluginId, "data.json");
      const absDataPath = path.join(targetVaultPath, configDirName, relDataPath);
      const existing = readJsonRecord(absDataPath) || {};
      const next: Record<string, unknown> = { ...existing };

      let mutated = false;
      for (const key of pfSpec.keys) {
        if (UNSAFE_KEYS.has(key) || !(key in rawUpdates)) continue;
        const scrubbed = scrubSecretsFromJson(rawUpdates[key], existing[key], customSecretPatterns);
        next[key] = scrubbed.scrubbedData;
        mutated = true;
      }
      if (mutated) {
        backupRelPaths.push({ relativePath: relDataPath, isDirectory: false });
        atomicWriteText(absDataPath, JSON.stringify(next, null, 2) + "\n");
        wroteAny = true;
      }
    }
    if (wroteAny) mergedChannels.push(spec.id);
  }

  return { mergedChannels, backupRelPaths };
}

export function executeSuiteAssetSync(
  plan: SuiteAssetSyncPlan,
  syncEngine: SyncEngine,
  state: SharedFleetState,
  configDirName = DEFAULT_CONFIG_DIR
): { appliedCount: number; backups: BackupManifest[] } {
  const selected = plan.actions.filter((a) => a.selected);
  const byTarget = new Map<string, SuiteAssetSyncAction[]>();
  for (const act of selected) {
    const arr = byTarget.get(act.targetVaultPath) || [];
    arr.push(act);
    byTarget.set(act.targetVaultPath, arr);
  }

  let appliedCount = 0;
  const backups: BackupManifest[] = [];
  const customPatterns = state.customSecretPatterns || [];
  const srcConfig = extractPortableSuiteConfig(plan.sourceVaultPath, configDirName, customPatterns);

  for (const [targetPath, acts] of byTarget.entries()) {
    const rels: Array<{ relativePath: string; isDirectory?: boolean }> = [];
    for (const act of acts) {
      const spec = SUITE_ASSET_CHANNELS.find((c) => c.id === act.channelId);
      for (const pf of spec?.pluginFiles || []) {
        rels.push({ relativePath: path.join("plugins", pf.pluginId, "data.json"), isDirectory: false });
      }
    }
    const backup = syncEngine.createTargetBackup(
      targetPath,
      acts[0].targetVaultName,
      plan.sourceVaultName,
      `Suite sync: ${acts.map((a) => a.channelId).join(", ")}`,
      rels,
      state.maxBackupsPerVault
    );
    if (backup) backups.push(backup);

    const res = mergePortableSuiteConfigIntoVault(
      srcConfig,
      targetPath,
      configDirName,
      acts.map((a) => a.channelId),
      customPatterns
    );
    appliedCount += res.mergedChannels.length;
  }

  return { appliedCount, backups };
}
