import * as fs from "fs";
import * as path from "path";
import { isItemExcludedForVault } from "./inheritance";
import {
  extractPortableSuiteConfig,
  isSafeRelativeBasePath,
  mergePortableSuiteConfigIntoVault,
  sanitizePortableFrontmatterMap,
  sanitizePortableUvLens,
  SUITE_ASSET_CHANNELS,
} from "./suiteSync";
import { scrubSecretsFromJson, SyncEngine } from "./syncEngine";
import {
  BlueprintApplyPlan,
  BlueprintApplyResult,
  FleetProfileBlueprint,
  HotkeyChord,
  PortableSuiteConfig,
  SharedFleetState,
  SuiteAssetChannelId,
  TrackedVaultConfig,
  VaultRoleProfile,
} from "./types";

const DEFAULT_CONFIG_DIR = [".", "obsidian"].join("");
const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const ALLOWED_SUITE_PLUGIN_CHANNELS = new Set([
  "palettes",
  "objectives",
  "templates",
  "blueprints",
]);
let bpTmpCounter = 0;

function isSafeId(raw: string): boolean {
  if (!raw || raw.trim() !== raw) return false;
  if (
    raw === "." ||
    raw === ".." ||
    raw.includes("..") ||
    raw.includes("/") ||
    raw.includes("\\") ||
    raw.includes("\0")
  ) {
    return false;
  }
  return !UNSAFE_KEYS.has(raw);
}

function isSafeBlueprintBasePath(relPath: string): boolean {
  return isSafeRelativeBasePath(relPath);
}

function validateSuiteConfig(
  raw: unknown
): { ok: true; suiteConfig: PortableSuiteConfig } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Blueprint suiteConfig must be a JSON object." };
  }
  const clean: PortableSuiteConfig = {};
  for (const [channelKey, channelVal] of Object.entries(raw as Record<string, unknown>)) {
    if (UNSAFE_KEYS.has(channelKey)) {
      return { ok: false, error: `Rejected unsafe suiteConfig channel: ${channelKey}` };
    }
    if (channelKey === "bases") {
      if (!channelVal || typeof channelVal !== "object" || Array.isArray(channelVal)) {
        return { ok: false, error: "Blueprint suiteConfig.bases must be a JSON object." };
      }
      const cleanBases: Record<string, string> = {};
      for (const [relPath, content] of Object.entries(channelVal as Record<string, unknown>)) {
        if (!isSafeBlueprintBasePath(relPath)) {
          return {
            ok: false,
            error: `Rejected unsafe .base path in suiteConfig.bases: ${relPath}`,
          };
        }
        if (typeof content !== "string") {
          return {
            ok: false,
            error: `Blueprint suiteConfig.bases["${relPath}"] content must be a string.`,
          };
        }
        cleanBases[relPath] = content;
      }
      clean.bases = cleanBases;
      continue;
    }

    if (channelKey === "frontmatter-map") {
      const cleanFm = sanitizePortableFrontmatterMap(channelVal);
      if (!cleanFm) {
        return {
          ok: false,
          error: "Blueprint suiteConfig[\"frontmatter-map\"] must be a valid frontmatter property alias map.",
        };
      }
      clean["frontmatter-map"] = cleanFm;
      continue;
    }

    if (channelKey === "uv-lens") {
      const cleanUv = sanitizePortableUvLens(channelVal);
      if (!cleanUv) {
        return {
          ok: false,
          error: "Blueprint suiteConfig[\"uv-lens\"] must be a valid UV Skim optical lens object.",
        };
      }
      clean["uv-lens"] = cleanUv;
      continue;
    }

    if (!ALLOWED_SUITE_PLUGIN_CHANNELS.has(channelKey)) {
      return { ok: false, error: `Rejected unknown suiteConfig channel: ${channelKey}` };
    }
    if (!channelVal || typeof channelVal !== "object" || Array.isArray(channelVal)) {
      return {
        ok: false,
        error: `Blueprint suiteConfig.${channelKey} must be a JSON object.`,
      };
    }
    const cleanPlugins: Record<string, Record<string, unknown>> = {};
    for (const [pluginId, pluginPayload] of Object.entries(
      channelVal as Record<string, unknown>
    )) {
      const lowerPid = pluginId.toLowerCase();
      if (
        !isSafeId(pluginId) ||
        lowerPid === DEFAULT_CONFIG_DIR ||
        lowerPid.includes("_irb_key_local_only") ||
        lowerPid === "pseudonyms.json"
      ) {
        return {
          ok: false,
          error: `Rejected unsafe plugin ID in suiteConfig.${channelKey}: ${pluginId}`,
        };
      }
      if (
        !pluginPayload ||
        typeof pluginPayload !== "object" ||
        Array.isArray(pluginPayload)
      ) {
        return {
          ok: false,
          error: `Blueprint suiteConfig.${channelKey}["${pluginId}"] must be a JSON object.`,
        };
      }
      const cleanPayload: Record<string, unknown> = {};
      for (const [pk, pv] of Object.entries(pluginPayload as Record<string, unknown>)) {
        if (UNSAFE_KEYS.has(pk)) {
          return {
            ok: false,
            error: `Rejected unsafe key "${pk}" in suiteConfig.${channelKey}["${pluginId}"]`,
          };
        }
        cleanPayload[pk] = pv;
      }
      cleanPlugins[pluginId] = cleanPayload;
    }
    clean[channelKey as "palettes" | "objectives" | "templates" | "blueprints"] =
      cleanPlugins;
  }
  return { ok: true, suiteConfig: clean };
}

function readJsonUnknown(filePath: string): unknown {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
  } catch {
    return null;
  }
}

function atomicWriteText(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.vfs-bp-${process.pid}-${Date.now()}-${++bpTmpCounter}`;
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

function sanitizeHotkeyMap(raw: unknown): Record<string, HotkeyChord[]> {
  const out: Record<string, HotkeyChord[]> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [cmdId, chords] of Object.entries(raw as Record<string, unknown>)) {
    if (UNSAFE_KEYS.has(cmdId) || !cmdId.trim()) continue;
    if (!Array.isArray(chords)) continue;
    const clean: HotkeyChord[] = [];
    for (const ch of chords) {
      if (!ch || typeof ch !== "object") continue;
      const rec = ch as { modifiers?: unknown; key?: unknown };
      if (typeof rec.key !== "string" || !rec.key) continue;
      const mods = Array.isArray(rec.modifiers)
        ? rec.modifiers.filter((m): m is string => typeof m === "string")
        : [];
      clean.push({ modifiers: mods, key: rec.key });
    }
    out[cmdId] = clean;
  }
  return out;
}

export function exportVaultProfileBlueprint(
  sourceVaultPath: string,
  opts: {
    name: string;
    description?: string;
    roleProfile?: VaultRoleProfile;
    configDirName?: string;
    includeSuiteConfig?: boolean;
    customSecretPatterns?: string[];
  }
): { blueprint: FleetProfileBlueprint; json: string; scrubbedKeyCount: number } {
  const cfgDir = opts.configDirName || DEFAULT_CONFIG_DIR;
  const obsDir = path.join(sourceVaultPath, cfgDir);
  let scrubbedKeyCount = 0;

  const installedIds: string[] = [];
  const pluginsDir = path.join(obsDir, "plugins");
  if (fs.existsSync(pluginsDir)) {
    try {
      for (const ent of fs.readdirSync(pluginsDir, { withFileTypes: true })) {
        if (!ent.isDirectory() || !isSafeId(ent.name)) continue;
        if (fs.existsSync(path.join(pluginsDir, ent.name, "manifest.json"))) {
          installedIds.push(ent.name);
        }
      }
    } catch {
      // Ignore unreadable plugins directory
    }
  }
  installedIds.sort((a, b) => a.localeCompare(b));

  const rawEnabled = readJsonUnknown(path.join(obsDir, "community-plugins.json"));
  const enabledIds = Array.isArray(rawEnabled)
    ? rawEnabled
        .filter((x): x is string => typeof x === "string" && isSafeId(x))
        .sort((a, b) => a.localeCompare(b))
    : [];

  const snippetFiles: Record<string, string> = {};
  const snippetsDir = path.join(obsDir, "snippets");
  if (fs.existsSync(snippetsDir)) {
    try {
      for (const ent of fs.readdirSync(snippetsDir, { withFileTypes: true })) {
        if (!ent.isFile() || !ent.name.endsWith(".css")) continue;
        const base = ent.name.slice(0, -4);
        if (!isSafeId(base)) continue;
        snippetFiles[base] = fs.readFileSync(path.join(snippetsDir, ent.name), "utf8");
      }
    } catch {
      // Ignore unreadable snippets directory
    }
  }

  const rawAppearance = readJsonUnknown(path.join(obsDir, "appearance.json"));
  const appearance =
    rawAppearance && typeof rawAppearance === "object" && !Array.isArray(rawAppearance)
      ? (rawAppearance as Record<string, unknown>)
      : {};
  const enabledSnippets = Array.isArray(appearance.enabledCssSnippets)
    ? appearance.enabledCssSnippets
        .filter((x): x is string => typeof x === "string" && isSafeId(x))
        .sort((a, b) => a.localeCompare(b))
    : [];
  const activeTheme =
    typeof appearance.cssTheme === "string" && isSafeId(appearance.cssTheme)
      ? appearance.cssTheme
      : "";

  const themeNames: string[] = [];
  const themesDir = path.join(obsDir, "themes");
  if (fs.existsSync(themesDir)) {
    try {
      for (const ent of fs.readdirSync(themesDir, { withFileTypes: true })) {
        if (!ent.isDirectory() || !isSafeId(ent.name)) continue;
        if (fs.existsSync(path.join(themesDir, ent.name, "manifest.json"))) {
          themeNames.push(ent.name);
        }
      }
    } catch {
      // Ignore unreadable themes directory
    }
  }
  themeNames.sort((a, b) => a.localeCompare(b));

  const corePlugins: Record<string, boolean> = {};
  const rawCore = readJsonUnknown(path.join(obsDir, "core-plugins.json"));
  if (rawCore && typeof rawCore === "object" && !Array.isArray(rawCore)) {
    const scrubbed = scrubSecretsFromJson(rawCore, null, opts.customSecretPatterns || []);
    scrubbedKeyCount += scrubbed.scrubbedKeyPaths.length;
    for (const [k, v] of Object.entries(scrubbed.scrubbedData as Record<string, unknown>)) {
      if (!UNSAFE_KEYS.has(k) && typeof v === "boolean") corePlugins[k] = v;
    }
  }

  const rawHotkeys = readJsonUnknown(path.join(obsDir, "hotkeys.json"));
  const hotkeys = sanitizeHotkeyMap(rawHotkeys);

  const suiteConfig =
    opts.includeSuiteConfig !== false
      ? extractPortableSuiteConfig(sourceVaultPath, cfgDir, opts.customSecretPatterns || [])
      : undefined;

  // Never store absolute vault paths inside portable blueprints.
  const blueprint: FleetProfileBlueprint = {
    format: "aporia-fleet-profile-v1",
    schemaVersion: 1,
    name: opts.name.trim() || "Researcher blueprint",
    description: (opts.description || "").trim(),
    roleProfile: opts.roleProfile || "full",
    exportedAt: new Date().toISOString(),
    plugins: { installedIds, enabledIds },
    snippets: { files: snippetFiles, enabledNames: enabledSnippets },
    themes: { names: themeNames, activeTheme },
    corePlugins,
    hotkeys,
    ...(suiteConfig && Object.keys(suiteConfig).length > 0 ? { suiteConfig } : {}),
  };

  return {
    blueprint,
    json: JSON.stringify(blueprint, null, 2) + "\n",
    scrubbedKeyCount,
  };
}

export function parseAndValidateProfileBlueprint(
  rawJson: string
): { ok: true; blueprint: FleetProfileBlueprint } | { ok: false; error: string } {
  const src = typeof rawJson === "string" ? rawJson : String(rawJson ?? "");
  const trimmed = src.trim();
  if (!trimmed) {
    return {
      ok: false,
      error:
        "Empty file or text — paste or load a Vault Fleet Sync Profile Blueprint (.fleet-profile.json).",
    };
  }
  const isZipMagic =
    trimmed.length >= 4 &&
    trimmed.charCodeAt(0) === 0x50 &&
    trimmed.charCodeAt(1) === 0x4b &&
    (trimmed.charCodeAt(2) === 3 || trimmed.charCodeAt(2) === 5 || trimmed.charCodeAt(2) === 7) &&
    (trimmed.charCodeAt(3) === 4 || trimmed.charCodeAt(3) === 6 || trimmed.charCodeAt(3) === 8);
  if (isZipMagic) {
    return {
      ok: false,
      error:
        "This is a binary ZIP archive (.zip / .qdpx / .docx), not a Vault Fleet Profile Blueprint (.fleet-profile.json). Open Colleague Share Kit .zip files in Command Center → Share & Diff, .qdpx in Qualitative Studio, or .docx in Evidence Loom.",
    };
  }
  if (trimmed.startsWith("%PDF-")) {
    return {
      ok: false,
      error:
        "This is a PDF document (.pdf), not a Vault Fleet Profile Blueprint (.fleet-profile.json). Choose a .fleet-profile.json file exported from Vault Fleet Sync.",
    };
  }
  if (/<!--\s*AA_CHRONICLE_|^aa_chronicle_schema\s*:/im.test(trimmed)) {
    return {
      ok: false,
      error:
        "This file is a Study Chronicle (.md), not a Vault Fleet Profile Blueprint (.fleet-profile.json). Open it in Command Center → Study Chronicle.",
    };
  }
  if (/tpt-methodology-pack-v1|tpt-study-pack-v1|#methodology-pack|#research-objective/i.test(trimmed)) {
    return {
      ok: false,
      error:
        "This file is a Methodology / Study Pack (.md), not a Vault Fleet Profile Blueprint (.fleet-profile.json). Open it in Command Center → Share & Diff or Study Packs.",
    };
  }
  if (/^\s*<\?xml\b|<CodeBook\b|<Project\b[^>]*QDA-XML/i.test(trimmed)) {
    return {
      ok: false,
      error:
        "This file is a REFI-QDA XML codebook (.qdc/.qde), not a Vault Fleet Profile Blueprint (.fleet-profile.json). Import it in Qualitative Studio → REFI-QDA (.qdpx) or Command Center → Share & Diff.",
    };
  }
  if (/^---\r?\n|^#\s+\S/m.test(trimmed) && trimmed[0] !== "{" && trimmed[0] !== "[") {
    return {
      ok: false,
      error:
        "This is a Markdown (.md) note, not a Vault Fleet Profile Blueprint (.fleet-profile.json). Choose a .fleet-profile.json file exported from Vault Fleet Sync.",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed) as unknown;
  } catch {
    return {
      ok: false,
      error:
        "Malformed JSON payload — could not parse as a Vault Fleet Profile Blueprint (.fleet-profile.json). Verify the file is complete, valid JSON.",
    };
  }
  if (Array.isArray(parsed)) {
    return {
      ok: false,
      error:
        "This JSON array is not a Vault Fleet Profile Blueprint (.fleet-profile.json). If this is a legacy Chat_Commands.json array, import it in Atelier Organon → Visual Blueprint Studio.",
    };
  }
  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "Blueprint must be a JSON object." };
  }
  const rec = parsed as Record<string, unknown>;
  if (rec.schema === "tpt-palette-v1" || Array.isArray(rec.slots)) {
    return {
      ok: false,
      error:
        "This JSON file is a 9-Slot Taxonomy Palette, not a Vault Fleet Profile Blueprint (.fleet-profile.json). Import palettes in Command Center → Palettes or Share & Diff.",
    };
  }
  if (rec.schema === "ao-blueprint-pack-v1" || Array.isArray(rec.blueprints)) {
    return {
      ok: false,
      error:
        "This JSON file is an Atelier Organon Blueprint Pack (ao-blueprint-pack-v1), not a Vault Fleet Profile Blueprint (.fleet-profile.json). Import it in Atelier Organon → Visual Blueprint Studio.",
    };
  }
  if (Array.isArray(rec.researchProfiles) || Array.isArray(rec.objectives)) {
    return {
      ok: false,
      error:
        "This JSON file contains Research Objectives, not a Vault Fleet Profile Blueprint (.fleet-profile.json). Import objectives in Command Center → Objectives or Share & Diff.",
    };
  }
  if (rec.schema === "aa-study-chronicle-v1" || rec.studies) {
    return {
      ok: false,
      error:
        "This JSON file is a Study Chronicle store, not a Vault Fleet Profile Blueprint (.fleet-profile.json). Open Study Chronicles in Command Center → Study Chronicle.",
    };
  }
  if (rec.schema === "aa-frontmatter-map-v1") {
    return {
      ok: false,
      error:
        "This JSON file is a YAML Frontmatter Property Map (aporia-frontmatter-map.json), not a Vault Fleet Profile Blueprint (.fleet-profile.json).",
    };
  }
  if (rec.schema === "aporia-uv-lens-v1") {
    return {
      ok: false,
      error:
        "This JSON file is a UV Skim Optical Lens file (aporia-uv-lens.json), not a Vault Fleet Profile Blueprint (.fleet-profile.json).",
    };
  }
  const obj = parsed as Partial<FleetProfileBlueprint>;
  if (obj.format !== "aporia-fleet-profile-v1" || obj.schemaVersion !== 1) {
    return {
      ok: false,
      error: 'Unsupported blueprint format (expected "aporia-fleet-profile-v1", schemaVersion 1).',
    };
  }
  if (typeof obj.name !== "string" || !obj.name.trim()) {
    return { ok: false, error: "Blueprint name is required." };
  }

  const installedIds = Array.isArray(obj.plugins?.installedIds) ? obj.plugins.installedIds : [];
  const enabledIds = Array.isArray(obj.plugins?.enabledIds) ? obj.plugins.enabledIds : [];
  for (const id of [...installedIds, ...enabledIds]) {
    if (typeof id !== "string" || !isSafeId(id)) {
      return { ok: false, error: `Rejected unsafe plugin ID in blueprint: ${String(id)}` };
    }
  }

  const snippetFiles: Record<string, string> = {};
  if (obj.snippets?.files && typeof obj.snippets.files === "object") {
    for (const [name, content] of Object.entries(obj.snippets.files)) {
      if (!isSafeId(name)) {
        return { ok: false, error: `Rejected unsafe snippet name in blueprint: ${name}` };
      }
      if (typeof content !== "string") {
        return { ok: false, error: `Snippet "${name}" content must be a string.` };
      }
      snippetFiles[name] = content;
    }
  }
  const enabledSnippets = Array.isArray(obj.snippets?.enabledNames)
    ? obj.snippets.enabledNames
    : [];
  for (const s of enabledSnippets) {
    if (typeof s !== "string" || !isSafeId(s)) {
      return { ok: false, error: `Rejected unsafe snippet name: ${String(s)}` };
    }
  }

  const themeNames = Array.isArray(obj.themes?.names) ? obj.themes.names : [];
  for (const t of themeNames) {
    if (typeof t !== "string" || !isSafeId(t)) {
      return { ok: false, error: `Rejected unsafe theme name: ${String(t)}` };
    }
  }

  const corePlugins: Record<string, boolean> = {};
  if (obj.corePlugins && typeof obj.corePlugins === "object" && !Array.isArray(obj.corePlugins)) {
    for (const [k, v] of Object.entries(obj.corePlugins)) {
      if (UNSAFE_KEYS.has(k)) {
        return { ok: false, error: `Rejected unsafe core plugin key: ${k}` };
      }
      if (typeof v === "boolean") corePlugins[k] = v;
    }
  }

  let validatedSuiteConfig: PortableSuiteConfig | undefined;
  if (obj.suiteConfig !== undefined) {
    const suiteCheck = validateSuiteConfig(obj.suiteConfig);
    if (!suiteCheck.ok) {
      return suiteCheck;
    }
    validatedSuiteConfig = suiteCheck.suiteConfig;
  }

  const blueprint: FleetProfileBlueprint = {
    format: "aporia-fleet-profile-v1",
    schemaVersion: 1,
    name: obj.name.trim(),
    description: typeof obj.description === "string" ? obj.description : "",
    roleProfile:
      obj.roleProfile === "full" ||
      obj.roleProfile === "lite" ||
      obj.roleProfile === "reference" ||
      obj.roleProfile === "custom"
        ? obj.roleProfile
        : "custom",
    exportedAt: typeof obj.exportedAt === "string" ? obj.exportedAt : new Date().toISOString(),
    plugins: { installedIds, enabledIds },
    snippets: { files: snippetFiles, enabledNames: enabledSnippets },
    themes: {
      names: themeNames,
      activeTheme:
        typeof obj.themes?.activeTheme === "string" && isSafeId(obj.themes.activeTheme)
          ? obj.themes.activeTheme
          : "",
    },
    corePlugins,
    hotkeys: sanitizeHotkeyMap(obj.hotkeys),
    ...(validatedSuiteConfig ? { suiteConfig: validatedSuiteConfig } : {}),
  };

  return { ok: true, blueprint };
}

export function getStarterProfileBlueprints(): FleetProfileBlueprint[] {
  const now = "2026-01-01T00:00:00.000Z";
  return [
    {
      format: "aporia-fleet-profile-v1",
      schemaVersion: 1,
      name: "Aporia Atelier — full doctoral workstation",
      description:
        "All scholarly research plugins enabled with backlinks, canvases, bookmarks, and graph view ready.",
      roleProfile: "full",
      exportedAt: now,
      plugins: {
        installedIds: [
          "taxonomy-notetaker",
          "taxonomy-pdf-triage",
          "taxonomy-constellation",
          "citation-provenance",
          "taxonomy-zotero-sync",
          "evidence-loom",
          "atelier-organon",
          "vault-fleet-sync",
          "qualitative-studio",
        ],
        enabledIds: [
          "taxonomy-notetaker",
          "taxonomy-pdf-triage",
          "taxonomy-constellation",
          "citation-provenance",
          "taxonomy-zotero-sync",
          "evidence-loom",
          "atelier-organon",
          "vault-fleet-sync",
          "qualitative-studio",
        ],
      },
      snippets: { files: {}, enabledNames: [] },
      themes: { names: [], activeTheme: "" },
      corePlugins: {
        backlink: true,
        bookmarks: true,
        canvas: true,
        graph: true,
        "page-preview": true,
        "tag-pane": true,
      },
      hotkeys: {},
    },
    {
      format: "aporia-fleet-profile-v1",
      schemaVersion: 1,
      name: "Aporia Atelier — clean reading and literature vault",
      description:
        "Focused literature reading stack (Note-Taker, Zotero Desk, Citation Provenance) with minimal core chrome.",
      roleProfile: "lite",
      exportedAt: now,
      plugins: {
        installedIds: [
          "taxonomy-notetaker",
          "taxonomy-zotero-sync",
          "citation-provenance",
          "vault-fleet-sync",
        ],
        enabledIds: [
          "taxonomy-notetaker",
          "taxonomy-zotero-sync",
          "citation-provenance",
          "vault-fleet-sync",
        ],
      },
      snippets: { files: {}, enabledNames: [] },
      themes: { names: [], activeTheme: "" },
      corePlugins: {
        backlink: true,
        bookmarks: true,
        canvas: false,
        graph: false,
        "tag-pane": true,
      },
      hotkeys: {},
    },
    {
      format: "aporia-fleet-profile-v1",
      schemaVersion: 1,
      name: "Minimal distraction-free drafting vault",
      description:
        "Pure prose drafting profile enabling only outline, backlinks, and word count with zero AI clutter.",
      roleProfile: "reference",
      exportedAt: now,
      plugins: {
        installedIds: ["vault-fleet-sync"],
        enabledIds: ["vault-fleet-sync"],
      },
      snippets: { files: {}, enabledNames: [] },
      themes: { names: [], activeTheme: "" },
      corePlugins: {
        backlink: true,
        outline: true,
        "word-count": true,
        canvas: false,
        graph: false,
      },
      hotkeys: {},
    },
  ];
}

export function planBlueprintApply(
  blueprint: FleetProfileBlueprint,
  targetVaultPath: string,
  targetConfig: TrackedVaultConfig,
  state: SharedFleetState,
  opts: { configDirName?: string; sourceVaultPathForPluginInstall?: string; applySuiteConfig?: boolean } = {}
): BlueprintApplyPlan {
  const cfgDir = opts.configDirName || DEFAULT_CONFIG_DIR;
  const obsDir = path.join(targetVaultPath, cfgDir);
  const isolatedBlocked = Boolean(targetConfig.isolatedVault);
  const skippedExcluded: string[] = [];
  const pluginsToEnable: string[] = [];
  const pluginsMissingLocally: string[] = [];

  const rawEnabled = readJsonUnknown(path.join(obsDir, "community-plugins.json"));
  const enabledSet = new Set(
    Array.isArray(rawEnabled) ? rawEnabled.filter((x): x is string => typeof x === "string") : []
  );

  for (const id of blueprint.plugins.enabledIds) {
    if (isItemExcludedForVault(state, targetConfig, "plugin", id)) {
      skippedExcluded.push(`plugin:${id}`);
      continue;
    }
    const targetExists = fs.existsSync(path.join(obsDir, "plugins", id, "manifest.json"));
    const sourceExists = Boolean(
      opts.sourceVaultPathForPluginInstall &&
        fs.existsSync(path.join(opts.sourceVaultPathForPluginInstall, cfgDir, "plugins", id, "manifest.json"))
    );
    if (!targetExists && !sourceExists) {
      pluginsMissingLocally.push(id);
    } else if (!enabledSet.has(id) || !targetExists) {
      pluginsToEnable.push(id);
    }
  }

  const snippetsToWrite: string[] = [];
  for (const [name, content] of Object.entries(blueprint.snippets.files)) {
    if (isItemExcludedForVault(state, targetConfig, "snippet", name)) {
      skippedExcluded.push(`snippet:${name}`);
      continue;
    }
    const dst = path.join(obsDir, "snippets", `${name}.css`);
    const existing = fs.existsSync(dst) ? fs.readFileSync(dst, "utf8") : null;
    if (existing !== content) {
      snippetsToWrite.push(name);
    }
  }

  const rawCore = readJsonUnknown(path.join(obsDir, "core-plugins.json"));
  const coreNow =
    rawCore && typeof rawCore === "object" && !Array.isArray(rawCore)
      ? (rawCore as Record<string, boolean>)
      : {};
  const corePluginChanges: string[] = [];
  for (const [cid, val] of Object.entries(blueprint.corePlugins)) {
    if (isItemExcludedForVault(state, targetConfig, "core-plugin", cid)) {
      skippedExcluded.push(`core:${cid}`);
      continue;
    }
    if (coreNow[cid] !== val) corePluginChanges.push(cid);
  }

  const rawHk = readJsonUnknown(path.join(obsDir, "hotkeys.json"));
  const hkNow = sanitizeHotkeyMap(rawHk);
  const hotkeyChanges = Object.keys(blueprint.hotkeys).filter((cmd) => !(cmd in hkNow));

  const suiteChannelsToMerge: SuiteAssetChannelId[] = [];
  if (opts.applySuiteConfig !== false && blueprint.suiteConfig) {
    for (const spec of SUITE_ASSET_CHANNELS) {
      if (blueprint.suiteConfig[spec.id]) suiteChannelsToMerge.push(spec.id);
    }
  }

  return {
    blueprintName: blueprint.name,
    targetVaultPath,
    targetVaultName: targetConfig.name,
    isolatedBlocked,
    pluginsToEnable,
    pluginsMissingLocally,
    snippetsToWrite,
    corePluginChanges,
    hotkeyChanges,
    suiteChannelsToMerge,
    skippedExcluded,
  };
}

export function applyBlueprintToVault(
  blueprint: FleetProfileBlueprint,
  targetVaultPath: string,
  targetConfig: TrackedVaultConfig,
  state: SharedFleetState,
  syncEngine: SyncEngine,
  opts: {
    configDirName?: string;
    sourceVaultPathForPluginInstall?: string;
    applySuiteConfig?: boolean;
    overrideIsolation?: boolean;
  } = {}
): BlueprintApplyResult {
  const cfgDir = opts.configDirName || DEFAULT_CONFIG_DIR;
  const obsDir = path.join(targetVaultPath, cfgDir);
  const plan = planBlueprintApply(blueprint, targetVaultPath, targetConfig, state, opts);

  if (plan.isolatedBlocked && !opts.overrideIsolation) {
    return {
      backup: null,
      appliedCount: 0,
      skippedExcluded: plan.skippedExcluded,
      missingPlugins: plan.pluginsMissingLocally,
      warnings: [`Vault "${targetConfig.name}" is isolated — blueprint apply blocked.`],
    };
  }

  const backupPaths: Array<{ relativePath: string; isDirectory?: boolean }> = [
    { relativePath: "community-plugins.json" },
    { relativePath: "appearance.json" },
    { relativePath: "core-plugins.json" },
    { relativePath: "hotkeys.json" },
  ];
  for (const s of plan.snippetsToWrite) {
    backupPaths.push({ relativePath: path.join("snippets", `${s}.css`) });
  }
  for (const id of plan.pluginsToEnable) {
    if (!fs.existsSync(path.join(obsDir, "plugins", id, "manifest.json"))) {
      backupPaths.push({ relativePath: path.join("plugins", id), isDirectory: true });
    }
  }
  if (opts.applySuiteConfig !== false && blueprint.suiteConfig) {
    for (const ch of ["palettes", "objectives", "templates", "blueprints"] as const) {
      const chData = blueprint.suiteConfig[ch];
      if (!chData) continue;
      for (const pid of Object.keys(chData)) {
        if (!isSafeId(pid)) continue;
        backupPaths.push({ relativePath: path.join("plugins", pid, "data.json") });
      }
    }
    if (blueprint.suiteConfig["frontmatter-map"]) {
      backupPaths.push({ relativePath: "aporia-frontmatter-map.json" });
    }
    if (blueprint.suiteConfig["uv-lens"]) {
      backupPaths.push({ relativePath: "aporia-uv-lens.json" });
    }
  }

  const backup = syncEngine.createTargetBackup(
    targetVaultPath,
    targetConfig.name,
    `Blueprint: ${blueprint.name}`,
    `Applied blueprint "${blueprint.name}"`,
    backupPaths,
    state.maxBackupsPerVault
  );

  let appliedCount = 0;
  const warnings: string[] = [];

  // 1. Install missing plugins from source vault if available & enable non-excluded plugins
  const rawEnabled = readJsonUnknown(path.join(obsDir, "community-plugins.json"));
  const enabledList = Array.isArray(rawEnabled)
    ? rawEnabled.filter((x): x is string => typeof x === "string")
    : [];
  const enabledSet = new Set(enabledList);
  let enabledChanged = false;
  for (const id of plan.pluginsToEnable) {
    const targetExists = fs.existsSync(path.join(obsDir, "plugins", id, "manifest.json"));
    if (!targetExists && opts.sourceVaultPathForPluginInstall) {
      const copied = syncEngine.installPluginFromVault(
        opts.sourceVaultPathForPluginInstall,
        targetVaultPath,
        id
      );
      if (!copied) {
        warnings.push(`Could not install missing plugin "${id}".`);
        continue;
      }
      appliedCount++;
    }
    if (!enabledSet.has(id)) {
      enabledList.push(id);
      enabledSet.add(id);
      enabledChanged = true;
      appliedCount++;
    }
  }
  if (enabledChanged) {
    atomicWriteText(path.join(obsDir, "community-plugins.json"), JSON.stringify(enabledList, null, 2) + "\n");
  }

  // 2. Write snippets & merge appearance.json enabledCssSnippets
  if (plan.snippetsToWrite.length > 0 || blueprint.snippets.enabledNames.length > 0) {
    for (const sName of plan.snippetsToWrite) {
      atomicWriteText(
        path.join(obsDir, "snippets", `${sName}.css`),
        blueprint.snippets.files[sName]
      );
      appliedCount++;
    }
    const rawApp = readJsonUnknown(path.join(obsDir, "appearance.json"));
    const appObj =
      rawApp && typeof rawApp === "object" && !Array.isArray(rawApp)
        ? { ...(rawApp as Record<string, unknown>) }
        : {};
    const curSnip = Array.isArray(appObj.enabledCssSnippets)
      ? appObj.enabledCssSnippets.filter((x): x is string => typeof x === "string")
      : [];
    const snipSet = new Set(curSnip);
    let appChanged = false;
    for (const sName of blueprint.snippets.enabledNames) {
      if (isItemExcludedForVault(state, targetConfig, "snippet", sName)) continue;
      if (!snipSet.has(sName)) {
        curSnip.push(sName);
        snipSet.add(sName);
        appChanged = true;
      }
    }
    if (appChanged) {
      appObj.enabledCssSnippets = curSnip;
      atomicWriteText(path.join(obsDir, "appearance.json"), JSON.stringify(appObj, null, 2) + "\n");
    }
  }

  // 3. Merge core-plugins.json
  if (plan.corePluginChanges.length > 0) {
    const rawCore = readJsonUnknown(path.join(obsDir, "core-plugins.json"));
    const coreObj =
      rawCore && typeof rawCore === "object" && !Array.isArray(rawCore)
        ? { ...(rawCore as Record<string, boolean>) }
        : {};
    for (const cid of plan.corePluginChanges) {
      coreObj[cid] = blueprint.corePlugins[cid];
      appliedCount++;
    }
    atomicWriteText(path.join(obsDir, "core-plugins.json"), JSON.stringify(coreObj, null, 2) + "\n");
  }

  // 4. Additively merge missing hotkeys
  if (plan.hotkeyChanges.length > 0) {
    const rawHk = readJsonUnknown(path.join(obsDir, "hotkeys.json"));
    const hkObj =
      rawHk && typeof rawHk === "object" && !Array.isArray(rawHk)
        ? { ...(rawHk as Record<string, unknown>) }
        : {};
    for (const cmd of plan.hotkeyChanges) {
      hkObj[cmd] = blueprint.hotkeys[cmd];
      appliedCount++;
    }
    atomicWriteText(path.join(obsDir, "hotkeys.json"), JSON.stringify(hkObj, null, 2) + "\n");
  }

  // 5. Merge portable suite config if requested
  if (opts.applySuiteConfig !== false && blueprint.suiteConfig) {
    const mRes = mergePortableSuiteConfigIntoVault(
      blueprint.suiteConfig,
      targetVaultPath,
      cfgDir,
      undefined,
      state.customSecretPatterns || []
    );
    appliedCount += mRes.mergedChannels.length;
  }

  return {
    backup,
    appliedCount,
    skippedExcluded: plan.skippedExcluded,
    missingPlugins: plan.pluginsMissingLocally,
    warnings,
  };
}
