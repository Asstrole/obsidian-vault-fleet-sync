import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import { isItemExcludedForVault } from "./inheritance";
import { scrubSecretsFromJson, SyncEngine } from "./syncEngine";
import {
  BackupManifest,
  DiscoveredVaultStatus,
  FleetSuiteAssetRow,
  PortableFrontmatterMapConfig,
  PortableSuiteConfig,
  PortableUvChannelId,
  PortableUvLensConfig,
  PortableUvLensCustomTerm,
  SharedFleetState,
  SuiteAssetChannelId,
  SuiteAssetSyncAction,
  SuiteAssetSyncPlan,
  SuiteAssetVaultStatus,
} from "./types";

const MAX_BASE_FILE_BYTES = 512 * 1024;
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const DEFAULT_CONFIG_DIR = [".", "obsidian"].join("");
const ALLOWED_BASE_SUBDIRS = new Set(["_Triage_Reports", "_Constellation_Exports"]);
const FRONTMATTER_MAP_FILENAME = "aporia-frontmatter-map.json";
const UV_LENS_FILENAME = "aporia-uv-lens.json";
const FRONTMATTER_PRESETS = new Set(["clean", "namespaced", "legacy", "custom"]);
const SAFE_YAML_KEY_RE = /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/;
const SECRET_KEY_HINT_RE =
  /(?:api[_-]?key|token|secret|password|credential|bearer|oauth|private[_-]?key|github[_-]?pat|authorization|proxy)/i;
const SECRET_VALUE_HINT_RE =
  /(?:Bearer\s+[A-Za-z0-9._~+/-]{12,}|sk-(?:ant-|proj-)?[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{16,}|gsk_[A-Za-z0-9]{12,}|xai-[A-Za-z0-9_-]{12,}|pplx-[A-Za-z0-9_-]{12,}|hf_[A-Za-z0-9]{16,}|(?:AKIA|ASIA)[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})/i;
const UV_CHANNEL_IDS: readonly PortableUvChannelId[] = ["query", "study", "methods", "imrad"];
const UV_DEFAULT_COLORS: Record<PortableUvChannelId, string> = {
  query: "teal",
  study: "violet",
  methods: "amber",
  imrad: "sky",
};
const UV_NAMED_SWATCHES = new Set([
  "teal",
  "violet",
  "amber",
  "sky",
  "emerald",
  "rose",
  "lime",
  "indigo",
]);
const UV_DIM_PRESETS = new Set(["subtle", "balanced", "deep"]);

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
    label: "Literature & matrix .base views",
    description:
      "Obsidian Bases (.base) files in vault root, _Triage_Reports/, and _Constellation_Exports/ (validated relative paths, max 512 KB per file).",
    ownerPluginId: null,
  },
  {
    id: "frontmatter-map",
    label: "YAML frontmatter property map",
    description:
      "ADR-03 custom frontmatter property alias map (aporia-frontmatter-map.json in vault config folder, zero vendor lock-in).",
    ownerPluginId: null,
  },
  {
    id: "uv-lens",
    label: "UV Skim optical lens & palette",
    description:
      "4-channel UV Skim colors, dim strength, enabled channels, and pinned custom terms (aporia-uv-lens.json in vault config folder; never syncs transient queries or secrets).",
    ownerPluginId: null,
  },
];

export function isSafeRelativeBasePath(relPath: string): boolean {
  if (
    !relPath ||
    relPath.trim() !== relPath ||
    relPath.includes("\0") ||
    relPath.includes("\\")
  ) {
    return false;
  }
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
      lower.startsWith(DEFAULT_CONFIG_DIR) ||
      lower.includes("_irb_key_local_only") ||
      lower === "pseudonyms.json"
    ) {
      return false;
    }
  }
  if (parts.length === 2 && !ALLOWED_BASE_SUBDIRS.has(parts[0])) return false;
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
    { abs: path.join(vaultPath, "_Constellation_Exports"), prefix: "_Constellation_Exports/" },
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

function matchesCustomSecretPattern(text: string, customPatterns: string[]): boolean {
  const low = text.toLowerCase();
  for (const pat of customPatterns) {
    const clean = String(pat || "").trim().toLowerCase();
    if (clean && low.includes(clean)) return true;
  }
  return false;
}

export function sanitizePortableFrontmatterMap(
  raw: unknown,
  customSecretPatterns: string[] = []
): PortableFrontmatterMapConfig | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const rawPreset = typeof rec.preset === "string" ? rec.preset.trim().toLowerCase() : "";
  const preset = (
    FRONTMATTER_PRESETS.has(rawPreset) ? rawPreset : "custom"
  ) as PortableFrontmatterMapConfig["preset"];

  const rawKeysSource =
    rec.keys && typeof rec.keys === "object" && !Array.isArray(rec.keys)
      ? (rec.keys as Record<string, unknown>)
      : rec;
  const metaSkip = new Set(["schema", "preset", "updatedAt", "updatedAtISO"]);
  const scrubbed = scrubSecretsFromJson(rawKeysSource, null, customSecretPatterns);
  const scrubbedObj =
    scrubbed.scrubbedData && typeof scrubbed.scrubbedData === "object" && !Array.isArray(scrubbed.scrubbedData)
      ? (scrubbed.scrubbedData as Record<string, unknown>)
      : {};

  const keys: Record<string, string> = {};
  for (const [fieldId, rawAlias] of Object.entries(scrubbedObj)) {
    if (
      metaSkip.has(fieldId) ||
      UNSAFE_KEYS.has(fieldId) ||
      SECRET_KEY_HINT_RE.test(fieldId) ||
      !SAFE_YAML_KEY_RE.test(fieldId)
    ) {
      continue;
    }
    if (typeof rawAlias !== "string") continue;
    const cleanAlias = rawAlias.trim();
    if (
      !cleanAlias ||
      UNSAFE_KEYS.has(cleanAlias) ||
      !SAFE_YAML_KEY_RE.test(cleanAlias) ||
      SECRET_KEY_HINT_RE.test(cleanAlias) ||
      SECRET_VALUE_HINT_RE.test(cleanAlias) ||
      matchesCustomSecretPattern(cleanAlias, customSecretPatterns)
    ) {
      continue;
    }
    keys[fieldId] = cleanAlias;
  }

  if (Object.keys(keys).length === 0) return null;
  return {
    schema: "aa-frontmatter-map-v1",
    preset,
    keys,
  };
}

function sanitizeUvColorValue(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const clean = raw.trim().toLowerCase();
  if (UV_NAMED_SWATCHES.has(clean)) return clean;
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(clean)) return clean;
  return fallback;
}

export function sanitizePortableUvLens(
  raw: unknown,
  customSecretPatterns: string[] = []
): PortableUvLensConfig | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  if (typeof rec.schema === "string" && rec.schema && rec.schema !== "aporia-uv-lens-v1") {
    return null;
  }

  // Require at least one recognized UV lens configuration property so empty/unrelated objects are rejected
  const hasRecognizedKey =
    "channelColors" in rec ||
    "dimStrength" in rec ||
    "channels" in rec ||
    "enabledChannels" in rec ||
    "customTerms" in rec ||
    "uvEnabled" in rec ||
    rec.schema === "aporia-uv-lens-v1";
  if (!hasRecognizedKey) return null;

  const rawDim = typeof rec.dimStrength === "string" ? rec.dimStrength.trim().toLowerCase() : "balanced";
  const dimStrength = (
    UV_DIM_PRESETS.has(rawDim) ? rawDim : "balanced"
  ) as PortableUvLensConfig["dimStrength"];

  const enabledChannels: Record<PortableUvChannelId, boolean> = {
    query: true,
    study: true,
    methods: true,
    imrad: true,
  };
  if (rec.channels && typeof rec.channels === "object" && !Array.isArray(rec.channels)) {
    const chObj = rec.channels as Record<string, unknown>;
    for (const ch of UV_CHANNEL_IDS) {
      if (ch in chObj) enabledChannels[ch] = chObj[ch] !== false;
    }
  } else if (Array.isArray(rec.enabledChannels)) {
    const set = new Set(
      rec.enabledChannels
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.trim().toLowerCase())
    );
    for (const ch of UV_CHANNEL_IDS) {
      enabledChannels[ch] = set.has(ch);
    }
  } else if (
    rec.enabledChannels &&
    typeof rec.enabledChannels === "object" &&
    !Array.isArray(rec.enabledChannels)
  ) {
    const chObj = rec.enabledChannels as Record<string, unknown>;
    for (const ch of UV_CHANNEL_IDS) {
      if (ch in chObj) enabledChannels[ch] = chObj[ch] !== false;
    }
  }

  const colSrc =
    rec.channelColors && typeof rec.channelColors === "object" && !Array.isArray(rec.channelColors)
      ? (rec.channelColors as Record<string, unknown>)
      : {};
  const channelColors: Record<PortableUvChannelId, string> = {
    query: sanitizeUvColorValue(colSrc.query, UV_DEFAULT_COLORS.query),
    study: sanitizeUvColorValue(colSrc.study, UV_DEFAULT_COLORS.study),
    methods: sanitizeUvColorValue(colSrc.methods, UV_DEFAULT_COLORS.methods),
    imrad: sanitizeUvColorValue(colSrc.imrad, UV_DEFAULT_COLORS.imrad),
  };

  const customTerms: PortableUvLensCustomTerm[] = [];
  const seenTerms = new Set<string>();
  const rawCustom = Array.isArray(rec.customTerms) ? rec.customTerms : [];
  for (const entry of rawCustom) {
    if (customTerms.length >= 40) break;
    let rawLabel = "";
    let channel: PortableUvChannelId | null = null;
    if (typeof entry === "string") {
      rawLabel = entry;
    } else if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const eObj = entry as Record<string, unknown>;
      rawLabel = typeof eObj.label === "string" ? eObj.label : typeof eObj.term === "string" ? eObj.term : "";
      const rawCh = typeof eObj.channel === "string" ? eObj.channel.trim().toLowerCase() : "";
      if ((UV_CHANNEL_IDS as readonly string[]).includes(rawCh) && rawCh !== "query") {
        channel = rawCh as PortableUvChannelId;
      }
    }
    let strippedCtrl = "";
    for (let idx = 0; idx < rawLabel.length; idx++) {
      const code = rawLabel.charCodeAt(idx);
      strippedCtrl += code <= 0x1f || code === 0x7f ? " " : rawLabel[idx];
    }
    const cleanLabel = strippedCtrl.replace(/\s+/g, " ").trim().slice(0, 120);
    if (!cleanLabel) continue;
    if (
      SECRET_VALUE_HINT_RE.test(cleanLabel) ||
      matchesCustomSecretPattern(cleanLabel, customSecretPatterns)
    ) {
      continue;
    }
    const dedupeKey = `${channel || "query"}::${cleanLabel.toLowerCase()}`;
    if (seenTerms.has(dedupeKey)) continue;
    seenTerms.add(dedupeKey);
    customTerms.push(channel ? { label: cleanLabel, channel } : cleanLabel);
  }

  return {
    schema: "aporia-uv-lens-v1",
    uvEnabled: rec.uvEnabled !== false,
    channels: { ...enabledChannels },
    enabledChannels: { ...enabledChannels },
    channelColors,
    dimStrength,
    customTerms,
  };
}

function readVaultFrontmatterMap(
  vaultPath: string,
  configDirName: string,
  customSecretPatterns: string[]
): PortableFrontmatterMapConfig | null {
  const raw = readJsonRecord(path.join(vaultPath, configDirName, FRONTMATTER_MAP_FILENAME));
  return sanitizePortableFrontmatterMap(raw, customSecretPatterns);
}

function readVaultUvLens(
  vaultPath: string,
  configDirName: string,
  customSecretPatterns: string[]
): PortableUvLensConfig | null {
  const raw = readJsonRecord(path.join(vaultPath, configDirName, UV_LENS_FILENAME));
  return sanitizePortableUvLens(raw, customSecretPatterns);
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
    } else if (spec.id === "frontmatter-map") {
      const fm = readVaultFrontmatterMap(vaultPath, configDirName, customSecretPatterns);
      if (fm) {
        out["frontmatter-map"] = fm;
      }
    } else if (spec.id === "uv-lens") {
      const uv = readVaultUvLens(vaultPath, configDirName, customSecretPatterns);
      if (uv) {
        out["uv-lens"] = uv;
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
  if (channelId === "frontmatter-map") {
    const fm = readVaultFrontmatterMap(vaultPath, configDirName, customSecretPatterns);
    const keyCount = fm ? Object.keys(fm.keys).length : 0;
    return {
      status: {
        present: Boolean(fm),
        summary: fm ? `${fm.preset} preset · ${keyCount} key(s)` : "Not configured",
        hash: fm ? canonicalHash(fm) : "",
        itemCount: keyCount,
      },
      payload: fm || {},
    };
  }
  if (channelId === "uv-lens") {
    const uv = readVaultUvLens(vaultPath, configDirName, customSecretPatterns);
    const enabledCount = uv
      ? UV_CHANNEL_IDS.filter((ch) => uv.enabledChannels[ch]).length
      : 0;
    return {
      status: {
        present: Boolean(uv),
        summary: uv
          ? `${enabledCount}/4 ch · ${uv.dimStrength} · ${uv.customTerms.length} term(s)`
          : "Not configured",
        hash: uv ? canonicalHash(uv) : "",
        itemCount: uv ? 4 + uv.customTerms.length : 0,
      },
      payload: uv || {},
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
        const absBasePath = path.join(targetVaultPath, relPath);
        if (fs.existsSync(absBasePath)) {
          backupRelPaths.push({ relativePath: relPath, isDirectory: false });
        }
        atomicWriteText(absBasePath, content);
        wroteBase = true;
      }
      if (wroteBase) mergedChannels.push("bases");
      continue;
    }

    if (spec.id === "frontmatter-map") {
      const cleanFm = sanitizePortableFrontmatterMap(
        suiteConfig["frontmatter-map"],
        customSecretPatterns
      );
      if (!cleanFm) continue;
      backupRelPaths.push({ relativePath: FRONTMATTER_MAP_FILENAME, isDirectory: false });
      atomicWriteText(
        path.join(targetVaultPath, configDirName, FRONTMATTER_MAP_FILENAME),
        JSON.stringify(cleanFm, null, 2) + "\n"
      );
      mergedChannels.push("frontmatter-map");
      continue;
    }

    if (spec.id === "uv-lens") {
      const cleanUv = sanitizePortableUvLens(suiteConfig["uv-lens"], customSecretPatterns);
      if (!cleanUv) continue;
      const absUvPath = path.join(targetVaultPath, configDirName, UV_LENS_FILENAME);
      const existingUv = readJsonRecord(absUvPath) || {};
      const keepStrList = (rawArr: unknown, cap: number): string[] =>
        Array.isArray(rawArr)
          ? rawArr
              .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
              .slice(0, cap)
          : [];
      const keepTermEdits = (rawEdits: unknown): Record<string, string> => {
        const out: Record<string, string> = {};
        if (!rawEdits || typeof rawEdits !== "object" || Array.isArray(rawEdits)) return out;
        for (const [k, v] of Object.entries(rawEdits as Record<string, unknown>)) {
          if (UNSAFE_KEYS.has(k) || typeof v !== "string") continue;
          const ks = k.trim().slice(0, 120);
          const vs = v.trim().slice(0, 120);
          if (ks && vs && !SECRET_VALUE_HINT_RE.test(vs)) out[ks] = vs;
        }
        return out;
      };
      const nextUv = {
        schema: "aporia-uv-lens-v1" as const,
        updatedAtISO: new Date().toISOString(),
        uvEnabled: cleanUv.uvEnabled,
        channels: { ...cleanUv.channels },
        enabledChannels: { ...cleanUv.enabledChannels },
        channelColors: { ...cleanUv.channelColors },
        dimStrength: cleanUv.dimStrength,
        customTerms: cleanUv.customTerms,
        mutedTermIds: keepStrList(existingUv.mutedTermIds, 100),
        dismissedAutoIds: keepStrList(existingUv.dismissedAutoIds, 100),
        termEdits: keepTermEdits(existingUv.termEdits),
      };
      backupRelPaths.push({ relativePath: UV_LENS_FILENAME, isDirectory: false });
      atomicWriteText(absUvPath, JSON.stringify(nextUv, null, 2) + "\n");
      mergedChannels.push("uv-lens");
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

const SAFE_BACKUP_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const hookedSyncEngines = new WeakSet<SyncEngine>();

export function restoreSuiteBaseSnapshots(
  vaultPath: string,
  backupId: string,
  configDirName = DEFAULT_CONFIG_DIR
): number {
  if (!SAFE_BACKUP_ID_RE.test(backupId) || backupId.includes("..")) {
    return 0;
  }
  const candidateCfgDirs =
    configDirName === DEFAULT_CONFIG_DIR ? [configDirName] : [configDirName, DEFAULT_CONFIG_DIR];
  for (const cfgDir of candidateCfgDirs) {
    const backupsRoot = path.resolve(vaultPath, cfgDir, ".vault-fleet-backups");
    const backupDir = path.resolve(backupsRoot, backupId);
    if (backupDir === backupsRoot || !backupDir.startsWith(`${backupsRoot}${path.sep}`)) {
      continue;
    }
    const mfPath = path.join(backupDir, "backup-manifest.json");
    const mf = readJsonRecord(mfPath);
    if (!mf || !Array.isArray(mf.vaultBaseEntries)) continue;
    const vaultBasesRoot = path.resolve(backupDir, "vault-bases");
    const resolvedVault = path.resolve(vaultPath);
    let restored = 0;
    for (const rawEntry of mf.vaultBaseEntries) {
      if (!rawEntry || typeof rawEntry !== "object") continue;
      const rec = rawEntry as Record<string, unknown>;
      const rp = typeof rec.relativePath === "string" ? rec.relativePath : "";
      if (!isSafeRelativeBasePath(rp)) continue;
      const savedCopy = path.resolve(vaultBasesRoot, rp);
      const targetDest = path.resolve(resolvedVault, rp);
      if (
        savedCopy === vaultBasesRoot ||
        !savedCopy.startsWith(`${vaultBasesRoot}${path.sep}`) ||
        targetDest === resolvedVault ||
        !targetDest.startsWith(`${resolvedVault}${path.sep}`)
      ) {
        continue;
      }
      if (rec.existedBefore !== false && fs.existsSync(savedCopy)) {
        atomicWriteText(targetDest, fs.readFileSync(savedCopy, "utf8"));
        restored++;
      }
    }
    return restored;
  }
  return 0;
}

function ensureSuiteBaseRestoreHook(syncEngine: SyncEngine, configDirName: string): void {
  if (!syncEngine || hookedSyncEngines.has(syncEngine)) return;
  const origRestore = syncEngine.restoreVaultBackup.bind(syncEngine) as (
    vaultPath: string,
    backupId: string
  ) => void;
  syncEngine.restoreVaultBackup = (vaultPath: string, backupId: string): void => {
    origRestore(vaultPath, backupId);
    restoreSuiteBaseSnapshots(vaultPath, backupId, configDirName);
  };
  hookedSyncEngines.add(syncEngine);
}

export function executeSuiteAssetSync(
  plan: SuiteAssetSyncPlan,
  syncEngine: SyncEngine,
  state: SharedFleetState,
  configDirName = DEFAULT_CONFIG_DIR
): { appliedCount: number; backups: BackupManifest[] } {
  ensureSuiteBaseRestoreHook(syncEngine, configDirName);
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
    const existingBaseSnapshots = new Map<string, string>();
    const resolvedVault = path.resolve(targetPath);

    for (const act of acts) {
      if (act.channelId === "bases") {
        const srcBases = srcConfig.bases;
        if (srcBases && typeof srcBases === "object") {
          for (const [baseRel, baseContent] of Object.entries(srcBases)) {
            if (!isSafeRelativeBasePath(baseRel) || typeof baseContent !== "string") continue;
            if (Buffer.byteLength(baseContent, "utf8") > MAX_BASE_FILE_BYTES) continue;
            const absTargetBase = path.resolve(resolvedVault, baseRel);
            if (!absTargetBase.startsWith(`${resolvedVault}${path.sep}`)) continue;
            try {
              if (fs.existsSync(absTargetBase) && fs.statSync(absTargetBase).isFile()) {
                existingBaseSnapshots.set(baseRel, fs.readFileSync(absTargetBase, "utf8"));
              }
            } catch {
              // Skip unreadable pre-existing .base file
            }
          }
        }
        continue;
      }
      if (act.channelId === "frontmatter-map") {
        rels.push({ relativePath: FRONTMATTER_MAP_FILENAME, isDirectory: false });
        continue;
      }
      if (act.channelId === "uv-lens") {
        rels.push({ relativePath: UV_LENS_FILENAME, isDirectory: false });
        continue;
      }
      const spec = SUITE_ASSET_CHANNELS.find((c) => c.id === act.channelId);
      for (const pf of spec?.pluginFiles || []) {
        rels.push({ relativePath: path.join("plugins", pf.pluginId, "data.json"), isDirectory: false });
      }
    }

    const summary = `Suite sync: ${acts.map((a) => a.channelId).join(", ")}`;
    let backup = syncEngine.createTargetBackup(
      targetPath,
      acts[0].targetVaultName,
      plan.sourceVaultName,
      summary,
      rels,
      state.maxBackupsPerVault
    );

    if (existingBaseSnapshots.size > 0) {
      const obsDir = path.resolve(targetPath, configDirName);
      const backupsRoot = path.join(obsDir, ".vault-fleet-backups");
      const createdStandaloneBackup = !backup;
      if (!backup) {
        const backupId =
          new Date().toISOString().replace(/[:.]/g, "-") +
          "-" +
          Math.random().toString(36).slice(2, 6);
        fs.mkdirSync(path.join(backupsRoot, backupId, "files"), { recursive: true });
        backup = {
          backupId,
          createdAt: new Date().toISOString(),
          sourceVaultName: plan.sourceVaultName,
          targetVaultPath: targetPath,
          targetVaultName: acts[0].targetVaultName,
          summary,
          entries: [],
        };
      }
      const backupDir = path.join(backupsRoot, backup.backupId);
      const vaultBasesDir = path.join(backupDir, "vault-bases");
      for (const [baseRel, prevContent] of existingBaseSnapshots.entries()) {
        atomicWriteText(path.join(vaultBasesDir, baseRel), prevContent);
      }
      const mfPath = path.join(backupDir, "backup-manifest.json");
      const existingMf = readJsonRecord(mfPath) || { ...backup };
      const vaultBaseEntries = Array.from(existingBaseSnapshots.keys()).map((rp) => ({
        relativePath: rp,
        existedBefore: true,
        isDirectory: false,
      }));
      atomicWriteText(
        mfPath,
        JSON.stringify({ ...existingMf, vaultBaseEntries }, null, 2) + "\n"
      );
      if (createdStandaloneBackup) {
        const maxKeep = Math.max(1, state.maxBackupsPerVault || 10);
        const allBackups = syncEngine.listVaultBackups(targetPath);
        for (const old of allBackups.slice(maxKeep)) {
          try {
            syncEngine.deleteVaultBackup(targetPath, old.backupId);
          } catch {
            // Ignore cleanup error
          }
        }
      }
    }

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
