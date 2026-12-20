import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import {
  BackupEntryRecord,
  BackupManifest,
  BulkSyncMode,
  BulkSyncOptions,
  DiscoveredVaultStatus,
  FleetCorePluginRow,
  FleetPluginRow,
  FleetSnapshot,
  FleetSnippetRow,
  FleetThemeRow,
  HotkeyActionMode,
  HotkeyChord,
  HotkeyCommandBuildMode,
  HotkeyMatrixRow,
  SecretScrubResult,
  SharedFleetState,
  SyncAction,
  SyncChangeKind,
  SyncExecutionResult,
  SyncPlan,
  VaultPluginInstance,
  VaultSnippetInstance,
  VaultHotkeyCell,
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

/**
 * Reads a JSON object that is about to be modified and written back.
 * Missing or empty files yield `{}`; malformed JSON throws instead of silently
 * resetting the file (which would wipe the user's existing configuration).
 */
function readJsonObjectForWrite(filePath: string): Record<string, unknown> {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  if (!raw.trim()) return {};
  let parsed: unknown;
  try {
    parsed = parseJsonUnknown(raw);
  } catch {
    throw new Error(
      `Refusing to overwrite malformed JSON in ${path.basename(filePath)} (fix or delete the file first)`
    );
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Refusing to overwrite ${path.basename(filePath)}: expected a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

function readJsonArrayForWrite(filePath: string): unknown[] {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf8");
  if (!raw.trim()) return [];
  let parsed: unknown;
  try {
    parsed = parseJsonUnknown(raw);
  } catch {
    throw new Error(
      `Refusing to overwrite malformed JSON in ${path.basename(filePath)} (fix or delete the file first)`
    );
  }
  if (!Array.isArray(parsed)) {
    throw new Error(`Refusing to overwrite ${path.basename(filePath)}: expected a JSON array`);
  }
  return parsed;
}

/** Guards filesystem deletes/copies against path traversal in item IDs. */
function assertSafeEntryName(name: string): void {
  if (
    !name ||
    name === "." ||
    name === ".." ||
    name.includes("/") ||
    name.includes("\\") ||
    name.includes("\0")
  ) {
    throw new Error(`Refusing unsafe item name: ${JSON.stringify(name)}`);
  }
}

function deepCopyJson<T>(value: T): T {
  return parseJsonUnknown(JSON.stringify(value)) as T;
}

function hasOwn(obj: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key) === true;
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

interface DirHashCacheEntry {
  sig: string;
  hash: string;
  newestMtimeMs: number;
}

const DIR_HASH_CACHE = new Map<string, DirHashCacheEntry>();
let dirHashCacheHits = 0;
let dirHashCacheMisses = 0;

export function clearDirectoryHashCache(): void {
  DIR_HASH_CACHE.clear();
  dirHashCacheHits = 0;
  dirHashCacheMisses = 0;
}

export function getDirectoryHashCacheStats(): {
  entries: number;
  hits: number;
  misses: number;
} {
  return {
    entries: DIR_HASH_CACHE.size,
    hits: dirHashCacheHits,
    misses: dirHashCacheMisses,
  };
}

export function hashDirectoryCode(
  dirPath: string,
  ignoreNames: Set<string> = IGNORED_PLUGIN_ENTRIES
): { hash: string; newestMtimeMs: number } {
  const files: { fullPath: string; relPath: string; size: number; mtimeMs: number }[] = [];
  let newestMtimeMs = 0;
  let totalBytes = 0;

  function collect(currentDir: string, relPrefix: string): void {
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
        collect(fullPath, relPath);
      } else if (entry.isFile()) {
        try {
          const stat = fs.statSync(fullPath);
          if (stat.mtimeMs > newestMtimeMs) {
            newestMtimeMs = stat.mtimeMs;
          }
          totalBytes += stat.size;
          files.push({ fullPath, relPath, size: stat.size, mtimeMs: stat.mtimeMs });
        } catch {
          // Ignore unreadable files
        }
      }
    }
  }

  collect(dirPath, "");
  const ignoreKey = Array.from(ignoreNames).sort().join(",");
  const cacheKey = `${path.resolve(dirPath)}::${ignoreKey}`;
  const sig = `${files.length}:${newestMtimeMs}:${totalBytes}:${files.map((f) => `${f.relPath}@${f.size}@${f.mtimeMs}`).join("|")}`;
  const cached = DIR_HASH_CACHE.get(cacheKey);
  if (cached && cached.sig === sig) {
    dirHashCacheHits++;
    return { hash: cached.hash, newestMtimeMs: cached.newestMtimeMs };
  }

  dirHashCacheMisses++;
  const hash = crypto.createHash("sha256");
  for (const f of files) {
    try {
      hash.update(`file:${f.relPath}\0`);
      hash.update(fs.readFileSync(f.fullPath));
      hash.update("\0");
    } catch {
      // Ignore unreadable files
    }
  }

  const result = {
    hash: hash.digest("hex").slice(0, 16),
    newestMtimeMs,
  };
  DIR_HASH_CACHE.set(cacheKey, { sig, ...result });
  if (DIR_HASH_CACHE.size > 512) {
    const oldestKey = DIR_HASH_CACHE.keys().next();
    if (!oldestKey.done) DIR_HASH_CACHE.delete(oldestKey.value);
  }
  return result;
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

/* --------------------------------------------------------------------------
   Hotkeys: pure helpers (normalization, formatting, comparison, matrix build)
   -------------------------------------------------------------------------- */

/** Command ID namespaces owned by Obsidian itself (not community plugins). */
export const BUILTIN_COMMAND_NAMESPACES: ReadonlySet<string> = new Set([
  "app",
  "editor",
  "workspace",
  "window",
  "file-explorer",
  "switcher",
  "graph",
  "backlink",
  "canvas",
  "bookmarks",
  "command-palette",
  "daily-notes",
  "markdown",
  "note-composer",
  "outline",
  "page-preview",
  "properties",
  "search",
  "starred",
  "sync",
  "tag-pane",
  "templates",
  "bases",
  "webviewer",
  "footnotes",
  // Additional built-in namespaces observed in Obsidian's command registry
  "global-search",
  "outgoing-links",
  "outgoing-link",
  "workspaces",
  "random-note",
  "slides",
  "audio-recorder",
  "file-recovery",
  "publish",
  "word-count",
  "open-with-default-app",
  "markdown-importer",
  "zk-prefixer",
  "insert-template",
  "insert-current-date",
  "insert-current-time",
  "slash-command",
  "editor-status",
  "theme",
]);

const MODIFIER_ORDER = ["Mod", "Ctrl", "Meta", "Alt", "Shift"];

const MAC_MODIFIER_LABELS: Record<string, string> = {
  Mod: "⌘",
  Meta: "⌘",
  Ctrl: "⌃",
  Alt: "⌥",
  Shift: "⇧",
};

const PC_MODIFIER_LABELS: Record<string, string> = {
  Mod: "Ctrl",
  Ctrl: "Ctrl",
  Meta: "Meta",
  Alt: "Alt",
  Shift: "Shift",
};

const KEY_LABELS: Record<string, string> = {
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  " ": "Space",
  Escape: "Esc",
  PageUp: "PgUp",
  PageDown: "PgDn",
  Delete: "Del",
};

function canonicalModifier(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  switch (trimmed.toLowerCase()) {
    case "mod":
      return "Mod";
    case "ctrl":
    case "control":
      return "Ctrl";
    case "meta":
    case "cmd":
    case "command":
      return "Meta";
    case "alt":
    case "option":
      return "Alt";
    case "shift":
      return "Shift";
    default:
      return trimmed;
  }
}

function modifierRank(mod: string): number {
  const idx = MODIFIER_ORDER.indexOf(mod);
  return idx === -1 ? MODIFIER_ORDER.length : idx;
}

function normalizeHotkeyChord(raw: unknown): HotkeyChord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as { modifiers?: unknown; key?: unknown };
  if (typeof obj.key !== "string" || obj.key.length === 0) return null;
  const mods = new Set<string>();
  if (Array.isArray(obj.modifiers)) {
    for (const m of obj.modifiers) {
      if (typeof m !== "string") continue;
      const canon = canonicalModifier(m);
      if (canon) mods.add(canon);
    }
  }
  const modifiers = Array.from(mods).sort(
    (a, b) => modifierRank(a) - modifierRank(b) || a.localeCompare(b)
  );
  const key = obj.key.length === 1 ? obj.key.toUpperCase() : obj.key;
  return { modifiers, key };
}

/** Stable identity string for a normalized chord (used for comparison and collision indexes). */
export function hotkeyChordKey(chord: HotkeyChord): string {
  const norm = normalizeHotkeyChord(chord) || chord;
  return [...norm.modifiers, norm.key].join("+");
}

/**
 * Normalizes one `hotkeys.json` value.
 * - `null` when the command is absent (or the value is unusable),
 * - `[]` when the command is explicitly unbound,
 * - otherwise a de-duplicated, sorted array of `{ modifiers, key }` chords.
 */
export function normalizeHotkeyBindings(raw: unknown): HotkeyChord[] | null {
  if (!Array.isArray(raw)) return null;
  if (raw.length === 0) return [];
  const byKey = new Map<string, HotkeyChord>();
  for (const item of raw) {
    const chord = normalizeHotkeyChord(item);
    if (!chord) continue;
    const k = hotkeyChordKey(chord);
    if (!byKey.has(k)) byKey.set(k, chord);
  }
  if (byKey.size === 0) return null;
  return Array.from(byKey.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, chord]) => chord);
}

/** Formats a chord for display: `Ctrl+Shift+R` on Linux/Windows, `⌘⇧R` on macOS. */
export function formatHotkeyChord(chord: HotkeyChord, isMac = false): string {
  const norm = normalizeHotkeyChord(chord) || chord;
  const labels = isMac ? MAC_MODIFIER_LABELS : PC_MODIFIER_LABELS;
  const modLabels: string[] = [];
  for (const m of norm.modifiers) {
    const label = labels[m] || m;
    if (!modLabels.includes(label)) modLabels.push(label);
  }
  const keyLabel = KEY_LABELS[norm.key] || norm.key;
  return isMac
    ? `${modLabels.join("")}${keyLabel}`
    : [...modLabels, keyLabel].join("+");
}

/** Formats a bindings list for compact display (`""` = not set, `"Unbound"` = explicit `[]`). */
export function formatHotkeyBindings(
  bindings: HotkeyChord[] | null,
  isMac = false
): string {
  if (bindings === null) return "";
  if (bindings.length === 0) return "Unbound";
  return bindings.map((c) => formatHotkeyChord(c, isMac)).join(", ");
}

export function describeHotkeyBindings(
  bindings: HotkeyChord[] | null,
  isMac = false
): string {
  if (bindings === null) return "Not set (Obsidian default)";
  if (bindings.length === 0) return "Unbound";
  return formatHotkeyBindings(bindings, isMac);
}

/** Order-insensitive comparison across chords and modifier arrays. */
export function bindingsEqual(
  a: HotkeyChord[] | null,
  b: HotkeyChord[] | null
): boolean {
  if (a === null || b === null) return a === b;
  const keysOf = (list: HotkeyChord[]): string[] =>
    Array.from(new Set(list.map((c) => hotkeyChordKey(c)))).sort();
  const ka = keysOf(a);
  const kb = keysOf(b);
  return ka.length === kb.length && ka.every((k, i) => k === kb[i]);
}

/** Returns the community plugin ID owning a command, or `null` for built-in commands. */
export function resolveHotkeyOwnerPluginId(
  commandId: string,
  extraBuiltinNamespaces?: ReadonlySet<string>
): string | null {
  const idx = commandId.indexOf(":");
  if (idx <= 0) return null;
  const prefix = commandId.slice(0, idx);
  if (BUILTIN_COMMAND_NAMESPACES.has(prefix)) return null;
  if (extraBuiltinNamespaces?.has(prefix)) return null;
  return prefix;
}

/** Command IDs (other than `excludeCommandId`) already bound to any of `chords` in one vault. */
export function findChordCollisions(
  chordIndex: Record<string, string[]> | undefined,
  chords: HotkeyChord[],
  excludeCommandId: string
): string[] {
  if (!chordIndex) return [];
  const hits = new Set<string>();
  for (const chord of chords) {
    for (const other of chordIndex[hotkeyChordKey(chord)] || []) {
      if (other !== excludeCommandId) hits.add(other);
    }
  }
  return Array.from(hits).sort();
}

export interface HotkeyMatrixVaultInput {
  path: string;
  /** Active vaults (enabled in fleet with a config dir) participate in drift/conflict detection. */
  active: boolean;
  hotkeys: Record<string, unknown>;
  installedPluginIds: ReadonlySet<string>;
}

/** Pure builder for the hotkeys diff matrix (no filesystem access). */
export function buildHotkeyMatrix(
  vaults: HotkeyMatrixVaultInput[],
  extraBuiltinNamespaces?: ReadonlySet<string>,
  isMac = false
): {
  rows: HotkeyMatrixRow[];
  chordIndexByVault: Record<string, Record<string, string[]>>;
} {
  const normByVault = new Map<string, Map<string, HotkeyChord[] | null>>();
  const chordIndexByVault: Record<string, Record<string, string[]>> = {};
  const allCommandIds = new Set<string>();

  for (const v of vaults) {
    const norm = new Map<string, HotkeyChord[] | null>();
    const index: Record<string, string[]> = {};
    for (const [commandId, raw] of Object.entries(v.hotkeys)) {
      allCommandIds.add(commandId);
      const bindings = normalizeHotkeyBindings(raw);
      norm.set(commandId, bindings);
      for (const chord of bindings || []) {
        const k = hotkeyChordKey(chord);
        if (!index[k]) index[k] = [];
        if (!index[k].includes(commandId)) index[k].push(commandId);
      }
    }
    for (const k of Object.keys(index)) index[k].sort();
    normByVault.set(v.path, norm);
    chordIndexByVault[v.path] = index;
  }

  const rows: HotkeyMatrixRow[] = [];
  for (const commandId of allCommandIds) {
    const ownerPluginId = resolveHotkeyOwnerPluginId(commandId, extraBuiltinNamespaces);
    const byVault: Record<string, VaultHotkeyCell> = {};
    let anyPresent = false;

    for (const v of vaults) {
      const bindings = normByVault.get(v.path)?.get(commandId) ?? null;
      if (bindings !== null) anyPresent = true;
      byVault[v.path] = {
        status: bindings === null ? "missing" : bindings.length === 0 ? "unbound" : "bound",
        bindings: bindings || [],
        formatted: formatHotkeyBindings(bindings, isMac),
        pluginInstalled:
          ownerPluginId === null || v.installedPluginIds.has(ownerPluginId),
        chordCollisions: findChordCollisions(
          chordIndexByVault[v.path],
          bindings || [],
          commandId
        ),
      };
    }
    if (!anyPresent) continue;

    const activeBindings = vaults
      .filter((v) => v.active)
      .map((v) => normByVault.get(v.path)?.get(commandId) ?? null);
    let hasDrift = false;
    let hasConflict = false;
    for (let i = 0; i < activeBindings.length; i++) {
      for (let j = i + 1; j < activeBindings.length; j++) {
        const a = activeBindings[i];
        const b = activeBindings[j];
        if (!bindingsEqual(a, b)) {
          hasDrift = true;
          if (a !== null && b !== null) hasConflict = true;
        }
      }
    }

    rows.push({ commandId, ownerPluginId, byVault, hasDrift, hasConflict });
  }

  const rank = (r: HotkeyMatrixRow): number =>
    r.hasConflict ? 0 : r.hasDrift ? 1 : 2;
  rows.sort((a, b) => rank(a) - rank(b) || a.commandId.localeCompare(b.commandId));
  return { rows, chordIndexByVault };
}

/** This plugin's own ID: never disabled or uninstalled by mirror mode. */
export const SELF_PLUGIN_ID = "vault-fleet-sync";

interface ChangeVerdict {
  kind: SyncChangeKind;
  selected: boolean;
  reason: "" | "target-newer-version" | "target-newer-files";
}

/**
 * Classifies replacing a target copy with the source copy.
 * `versionCmp` = compareVersions(source, target) (0 for unversioned items).
 * Update mode leaves anything that would overwrite a newer target copy unchecked.
 */
export function classifyChange(
  versionCmp: number,
  sourceMtimeMs: number,
  targetMtimeMs: number,
  mirror: boolean
): ChangeVerdict {
  if (versionCmp > 0) return { kind: "upgrade", selected: true, reason: "" };
  if (versionCmp < 0) {
    return { kind: "downgrade", selected: mirror, reason: "target-newer-version" };
  }
  if (targetMtimeMs > sourceMtimeMs) {
    return { kind: "replace", selected: mirror, reason: "target-newer-files" };
  }
  return { kind: "replace", selected: true, reason: "" };
}

const INSTALL_VERDICT: ChangeVerdict = { kind: "install", selected: true, reason: "" };

function describeVerdict(
  verdict: ChangeVerdict,
  sourceName: string,
  targetName: string,
  targetLabel: string,
  versioned: boolean
): string | undefined {
  if (verdict.reason === "target-newer-version") {
    return verdict.selected
      ? `Mirror: replaces ${targetName}'s newer ${targetLabel} with ${sourceName}'s older copy.`
      : `${targetName} already has a newer version (${targetLabel}). Unchecked so it is not downgraded.`;
  }
  if (verdict.reason === "target-newer-files") {
    return verdict.selected
      ? `Mirror: replaces ${targetName}'s more recently modified copy with ${sourceName}'s.`
      : `${targetName}'s copy was modified more recently. Unchecked so it is not overwritten.`;
  }
  if (verdict.kind === "replace") {
    return versioned ? "Same version, different files." : "Contents differ.";
  }
  return undefined;
}

export class SyncEngine {
  private registry: VaultRegistry;
  private configDirName: string;
  private vaultConfigDirs = new Map<string, string>();

  constructor(registry: VaultRegistry, configDirName?: string) {
    this.registry = registry;
    this.configDirName = configDirName || registry.getConfigDirName();
  }

  public setVaultConfigDir(vaultPath: string, configDirName: string): void {
    const clean = String(configDirName || "").trim();
    if (clean) {
      this.vaultConfigDirs.set(normalizeVaultPath(vaultPath), clean);
    }
  }

  public getObsidianDir(vaultPath: string): string {
    const norm = normalizeVaultPath(vaultPath);
    const custom = this.vaultConfigDirs.get(norm);
    return path.join(norm, custom || this.configDirName);
  }

  public buildFleetSnapshot(state: SharedFleetState): FleetSnapshot {
    const vaults = this.registry.getVaultStatuses(state, false);
    for (const v of vaults) {
      const override = v.config.configDir?.trim() || v.configDirName?.trim();
      if (override) {
        this.vaultConfigDirs.set(normalizeVaultPath(v.config.path), override);
      }
    }
    const activeVaultPaths = new Set(
      vaults
        .filter((v) => v.config.enabledInFleet && v.hasObsidianDir)
        .map((v) => v.config.path)
    );

    const pluginsByVault = new Map<string, Map<string, VaultPluginInstance>>();
    const snippetsByVault = new Map<string, Map<string, VaultSnippetInstance>>();
    const themesByVault = new Map<string, Map<string, VaultThemeInstance>>();
    const coreByVault = new Map<string, Record<string, boolean>>();
    const hotkeysByVault = new Map<string, Record<string, unknown>>();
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
      hotkeysByVault.set(vPath, hkObj);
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

    const hotkeyMatrix = buildHotkeyMatrix(
      vaults.map((v) => ({
        path: v.config.path,
        active: activeVaultPaths.has(v.config.path),
        hotkeys: hotkeysByVault.get(v.config.path) || {},
        installedPluginIds: new Set(
          pluginsByVault.get(v.config.path)?.keys() || []
        ),
      })),
      allCoreIds,
      process.platform === "darwin"
    );

    return {
      generatedAt: Date.now(),
      currentVaultPath: this.registry.getCurrentVaultPath(),
      vaults,
      plugins,
      snippets,
      themes,
      corePlugins,
      hotkeyCountsByVault,
      hotkeys: hotkeyMatrix.rows,
      hotkeyChordIndexByVault: hotkeyMatrix.chordIndexByVault,
    };
  }

  /**
   * Builds per-command hotkey actions that flow through the standard
   * backup-then-atomic-write pipeline (`executeActions`).
   * - `push-missing`: copy the source binding only into targets with no custom binding.
   * - `overwrite`: copy the source binding into every target whose binding differs.
   * - `remove`: delete the command from each target's hotkeys.json (the source vault
   *   itself may be listed as a target for this mode).
   */
  public buildHotkeyCommandActions(
    state: SharedFleetState,
    commandId: string,
    sourceVaultPath: string,
    targetVaultPaths: string[],
    mode: HotkeyCommandBuildMode
  ): SyncAction[] {
    const normSource = normalizeVaultPath(sourceVaultPath);
    const vaults = this.registry.getVaultStatuses(state, false);
    const srcVault = vaults.find((v) => v.config.path === normSource);
    const srcName = srcVault?.config.name || path.basename(normSource);
    const isMac = process.platform === "darwin";

    const srcRaw = this.readVaultHotkeys(normSource);
    const srcBindings = normalizeHotkeyBindings(srcRaw[commandId]);
    if (mode !== "remove" && srcBindings === null) return [];

    const actions: SyncAction[] = [];
    const seen = new Set<string>();
    for (const rawTgt of targetVaultPaths) {
      const normTgt = normalizeVaultPath(rawTgt);
      if (seen.has(normTgt)) continue;
      seen.add(normTgt);
      if (normTgt === normSource && mode !== "remove") continue;

      const tgtVault = vaults.find((v) => v.config.path === normTgt);
      if (!tgtVault || !tgtVault.exists || !tgtVault.hasObsidianDir) continue;

      const tgtRaw = this.readVaultHotkeys(normTgt);
      const tgtBindings = normalizeHotkeyBindings(tgtRaw[commandId]);

      let hotkeyMode: HotkeyActionMode;
      let operation: SyncAction["operation"];
      let toDetail: string;
      if (mode === "push-missing") {
        if (tgtBindings !== null) continue;
        hotkeyMode = "set-command";
        operation = "install";
        toDetail = describeHotkeyBindings(srcBindings, isMac);
      } else if (mode === "overwrite") {
        if (bindingsEqual(srcBindings, tgtBindings)) continue;
        hotkeyMode = "set-command";
        operation = tgtBindings === null ? "install" : "update";
        toDetail = describeHotkeyBindings(srcBindings, isMac);
      } else {
        if (!hasOwn(tgtRaw, commandId)) continue;
        hotkeyMode = "remove-command";
        operation = "remove";
        toDetail = "Not set (Obsidian default)";
      }

      actions.push({
        id: `hotkey:${hotkeyMode}:${commandId}:${normTgt}`,
        category: "hotkeys",
        operation,
        itemId: commandId,
        itemLabel: `Hotkey: ${commandId}`,
        hotkeyCommandId: commandId,
        hotkeyMode,
        changeKind: hotkeyMode === "remove-command" ? "unset" : "set",
        sourceVaultPath: normSource,
        sourceVaultName: srcName,
        targetVaultPath: normTgt,
        targetVaultName: tgtVault.config.name,
        fromDetail: describeHotkeyBindings(tgtBindings, isMac),
        toDetail,
        targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
        selected: true,
      });
    }

    return actions;
  }

  /** Additive "merge all missing commands" hotkey actions (no plugin hashing required). */
  private buildHotkeyMergeActions(
    state: SharedFleetState,
    sourceVaultPath: string,
    targetVaultPaths: string[]
  ): SyncAction[] {
    const normSource = normalizeVaultPath(sourceVaultPath);
    const vaults = this.registry.getVaultStatuses(state, false);
    const srcName =
      vaults.find((v) => v.config.path === normSource)?.config.name ||
      path.basename(normSource);
    const srcHotkeys = this.readVaultHotkeys(normSource);
    const srcKeys = Object.keys(srcHotkeys);
    const actions: SyncAction[] = [];
    if (srcKeys.length === 0) return actions;

    const seen = new Set<string>();
    for (const rawTgt of targetVaultPaths) {
      const normTgt = normalizeVaultPath(rawTgt);
      if (normTgt === normSource || seen.has(normTgt)) continue;
      seen.add(normTgt);
      const tgtVault = vaults.find((v) => v.config.path === normTgt);
      if (!tgtVault || !tgtVault.exists || !tgtVault.hasObsidianDir) continue;

      const tgtHotkeys = this.readVaultHotkeys(normTgt);
      const missing = srcKeys.filter((k) => !hasOwn(tgtHotkeys, k));
      if (missing.length === 0) continue;
      actions.push({
        id: `hotkeys:${normTgt}`,
        category: "hotkeys",
        operation: "merge",
        itemId: "hotkeys.json",
        itemLabel: `Hotkeys (+${missing.length} missing binding${missing.length === 1 ? "" : "s"})`,
        hotkeyMode: "merge-all",
        changeKind: "merge",
        sourceVaultPath: normSource,
        sourceVaultName: srcName,
        targetVaultPath: normTgt,
        targetVaultName: tgtVault.config.name,
        fromDetail: `${Object.keys(tgtHotkeys).length} custom binding(s)`,
        toDetail: `+${missing.length} new binding(s)`,
        targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
        selected: true,
      });
    }
    return actions;
  }

  /**
   * Builds the bulk "sync from source" plan.
   *
   * - `update` mode (default, safe): installs what the source has and the target is
   *   missing, and upgrades older copies. Never removes anything. Changes that would
   *   replace a newer target copy with an older source copy are planned but unchecked.
   * - `mirror` mode: makes each target match the source exactly (same versions, same
   *   enabled set, same active theme, same custom hotkeys). Items the source does not
   *   have are turned off, or uninstalled when `uninstallExtras` is set.
   *
   * Per-vault exclusions are always respected, and data.json follows `dataJsonMode`.
   */
  public buildBulkSyncPlan(
    state: SharedFleetState,
    sourceVaultPath: string,
    explicitTargetPaths?: string[],
    options: BulkSyncOptions = {}
  ): SyncPlan {
    const mode: BulkSyncMode = options.mode || "update";
    const mirror = mode === "mirror";
    const uninstall = mirror && Boolean(options.uninstallExtras);
    const protectedIds = new Set(options.protectedPluginIds || [SELF_PLUGIN_ID]);
    const isMac = process.platform === "darwin";

    const normSource = normalizeVaultPath(sourceVaultPath);
    const snapshot = this.buildFleetSnapshot(state);
    const sourceStatus = snapshot.vaults.find((v) => v.config.path === normSource);
    const sourceName = sourceStatus?.config.name || path.basename(normSource);
    const explicit = explicitTargetPaths?.map(normalizeVaultPath);

    const targets = snapshot.vaults.filter((v) => {
      if (v.config.path === normSource) return false;
      if (!v.exists || !v.hasObsidianDir) return false;
      if (explicit) return explicit.includes(v.config.path);
      return v.config.enabledInFleet;
    });

    const cats = state.syncCategories;
    const actions: SyncAction[] = [];
    let skippedExcludedCount = 0;
    let uncheckedOlderCount = 0;

    const base = (tgt: DiscoveredVaultStatus) => ({
      sourceVaultPath: normSource,
      sourceVaultName: sourceName,
      targetVaultPath: tgt.config.path,
      targetVaultName: tgt.config.name,
      targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
    });

    for (const tgt of targets) {
      const tName = tgt.config.name;

      /* ---------------- Community plugins ---------------- */
      if (mirror || cats.communityPlugins) {
        for (const row of snapshot.plugins) {
          const srcInst = row.byVault[normSource];
          const tgtInst = row.byVault[tgt.config.path];
          if (!srcInst && !tgtInst) continue;
          if (tgt.config.excludedPlugins.includes(row.id)) {
            if (srcInst) skippedExcludedCount++;
            continue;
          }
          const label = `${row.name} (${row.id})`;

          if (srcInst) {
            const wantEnabled = mirror
              ? srcInst.enabled
              : cats.enableSyncedPlugins && srcInst.enabled;

            if (!tgtInst) {
              actions.push({
                ...base(tgt),
                id: `plugin:${row.id}:${tgt.config.path}`,
                category: "plugin",
                operation: "install",
                changeKind: "install",
                itemId: row.id,
                itemLabel: label,
                enableInTarget: wantEnabled,
                exactEnableState: mirror,
                fromDetail: "Not installed",
                toDetail: `v${srcInst.version}${wantEnabled ? " (enabled)" : " (installed, off)"}`,
                selected: true,
              });
            } else if (tgtInst.codeHash !== srcInst.codeHash) {
              const verdict = classifyChange(
                compareVersions(srcInst.version, tgtInst.version),
                srcInst.mtimeMs,
                tgtInst.mtimeMs,
                mirror
              );
              if (!verdict.selected) uncheckedOlderCount++;
              actions.push({
                ...base(tgt),
                id: `plugin:${row.id}:${tgt.config.path}`,
                category: "plugin",
                operation: "update",
                changeKind: verdict.kind,
                note: describeVerdict(verdict, sourceName, tName, `v${tgtInst.version}`, true),
                itemId: row.id,
                itemLabel: label,
                enableInTarget: mirror ? srcInst.enabled : tgtInst.enabled || wantEnabled,
                exactEnableState: mirror,
                fromDetail: `v${tgtInst.version} [${tgtInst.codeHash.slice(0, 7)}]`,
                toDetail: `v${srcInst.version} [${srcInst.codeHash.slice(0, 7)}]`,
                selected: verdict.selected,
              });
            } else if (
              mirror ? srcInst.enabled !== tgtInst.enabled : wantEnabled && !tgtInst.enabled
            ) {
              const enable = mirror ? srcInst.enabled : true;
              actions.push({
                ...base(tgt),
                id: `plugin-enable:${row.id}:${tgt.config.path}`,
                category: "plugin",
                operation: "enable-state",
                changeKind: enable ? "enable" : "disable",
                itemId: row.id,
                itemLabel: label,
                enableInTarget: enable,
                fromDetail: `v${tgtInst.version} (${tgtInst.enabled ? "enabled" : "off"})`,
                toDetail: `v${tgtInst.version} (${enable ? "enabled" : "off"})`,
                selected: true,
              });
            }

            if (srcInst.hasDataJson && cats.dataJsonMode !== "never") {
              const needData =
                cats.dataJsonMode === "overwrite-scrubbed" ||
                (cats.dataJsonMode === "seed-missing-scrubbed" &&
                  (!tgtInst || !tgtInst.hasDataJson));
              if (needData) {
                actions.push({
                  ...base(tgt),
                  id: `plugin-data:${row.id}:${tgt.config.path}`,
                  category: "plugin-data",
                  operation: tgtInst?.hasDataJson ? "update" : "install",
                  changeKind: tgtInst?.hasDataJson ? "replace" : "install",
                  itemId: row.id,
                  itemLabel: `${row.name} settings (secret-scrubbed data.json)`,
                  fromDetail: tgtInst?.hasDataJson ? "Existing data.json" : "No data.json",
                  toDetail: "Secret-scrubbed data.json",
                  selected: true,
                });
              }
            }
          } else if (mirror && tgtInst && !protectedIds.has(row.id)) {
            if (uninstall) {
              actions.push({
                ...base(tgt),
                id: `plugin-remove:${row.id}:${tgt.config.path}`,
                category: "plugin",
                operation: "remove",
                changeKind: "remove",
                note: `${sourceName} does not have this plugin. Its folder (including settings) is saved in the rollback snapshot.`,
                itemId: row.id,
                itemLabel: label,
                fromDetail: `v${tgtInst.version}${tgtInst.enabled ? " (enabled)" : " (off)"}`,
                toDetail: "Uninstalled",
                selected: true,
              });
            } else if (tgtInst.enabled) {
              actions.push({
                ...base(tgt),
                id: `plugin-enable:${row.id}:${tgt.config.path}`,
                category: "plugin",
                operation: "enable-state",
                changeKind: "disable",
                note: `${sourceName} does not have this plugin. It stays installed in ${tName} but is turned off.`,
                itemId: row.id,
                itemLabel: label,
                enableInTarget: false,
                fromDetail: `v${tgtInst.version} (enabled)`,
                toDetail: `v${tgtInst.version} (off)`,
                selected: true,
              });
            }
          }
        }
      }

      /* ---------------- CSS snippets ---------------- */
      if (mirror || cats.cssSnippets) {
        for (const row of snapshot.snippets) {
          const srcInst = row.byVault[normSource];
          const tgtInst = row.byVault[tgt.config.path];
          if (!srcInst && !tgtInst) continue;
          if (tgt.config.excludedSnippets.includes(row.name)) {
            if (srcInst) skippedExcludedCount++;
            continue;
          }
          const label = `${row.name}.css`;

          if (srcInst) {
            const wantEnabled = mirror
              ? srcInst.enabled
              : cats.enableSyncedSnippets && srcInst.enabled;
            if (!tgtInst || tgtInst.hash !== srcInst.hash) {
              const verdict = tgtInst
                ? classifyChange(0, srcInst.mtimeMs, tgtInst.mtimeMs, mirror)
                : INSTALL_VERDICT;
              if (!verdict.selected) uncheckedOlderCount++;
              actions.push({
                ...base(tgt),
                id: `snippet:${row.name}:${tgt.config.path}`,
                category: "snippet",
                operation: tgtInst ? "update" : "install",
                changeKind: verdict.kind,
                note: tgtInst
                  ? describeVerdict(verdict, sourceName, tName, "its copy", false)
                  : undefined,
                itemId: row.name,
                itemLabel: label,
                enableInTarget: mirror
                  ? srcInst.enabled
                  : tgtInst
                  ? tgtInst.enabled || wantEnabled
                  : wantEnabled,
                exactEnableState: mirror,
                fromDetail: tgtInst ? `Hash ${tgtInst.hash.slice(0, 7)}` : "Not installed",
                toDetail: `Hash ${srcInst.hash.slice(0, 7)}${wantEnabled ? " (enabled)" : ""}`,
                selected: verdict.selected,
              });
            } else if (
              mirror ? srcInst.enabled !== tgtInst.enabled : wantEnabled && !tgtInst.enabled
            ) {
              const enable = mirror ? srcInst.enabled : true;
              actions.push({
                ...base(tgt),
                id: `snippet-enable:${row.name}:${tgt.config.path}`,
                category: "snippet",
                operation: "enable-state",
                changeKind: enable ? "enable" : "disable",
                itemId: row.name,
                itemLabel: label,
                enableInTarget: enable,
                fromDetail: tgtInst.enabled ? "Enabled" : "Off",
                toDetail: enable ? "Enabled" : "Off",
                selected: true,
              });
            }
          } else if (mirror && tgtInst) {
            if (uninstall) {
              actions.push({
                ...base(tgt),
                id: `snippet-remove:${row.name}:${tgt.config.path}`,
                category: "snippet",
                operation: "remove",
                changeKind: "remove",
                note: `${sourceName} does not have this snippet. The file is saved in the rollback snapshot.`,
                itemId: row.name,
                itemLabel: label,
                fromDetail: tgtInst.enabled ? "Enabled" : "Off",
                toDetail: "Deleted",
                selected: true,
              });
            } else if (tgtInst.enabled) {
              actions.push({
                ...base(tgt),
                id: `snippet-enable:${row.name}:${tgt.config.path}`,
                category: "snippet",
                operation: "enable-state",
                changeKind: "disable",
                note: `${sourceName} does not have this snippet. The file stays in ${tName} but is turned off.`,
                itemId: row.name,
                itemLabel: label,
                enableInTarget: false,
                fromDetail: "Enabled",
                toDetail: "Off",
                selected: true,
              });
            }
          }
        }
      }

      /* ---------------- Themes ---------------- */
      if (mirror || cats.themes) {
        for (const row of snapshot.themes) {
          const srcInst = row.byVault[normSource];
          const tgtInst = row.byVault[tgt.config.path];
          if (!srcInst && !tgtInst) continue;
          if (tgt.config.excludedThemes.includes(row.name)) {
            if (srcInst) skippedExcludedCount++;
            continue;
          }
          if (srcInst) {
            if (!tgtInst || tgtInst.hash !== srcInst.hash) {
              const verdict = tgtInst
                ? classifyChange(
                    compareVersions(srcInst.version, tgtInst.version),
                    srcInst.mtimeMs,
                    tgtInst.mtimeMs,
                    mirror
                  )
                : INSTALL_VERDICT;
              if (!verdict.selected) uncheckedOlderCount++;
              actions.push({
                ...base(tgt),
                id: `theme:${row.name}:${tgt.config.path}`,
                category: "theme",
                operation: tgtInst ? "update" : "install",
                changeKind: verdict.kind,
                note: tgtInst
                  ? describeVerdict(verdict, sourceName, tName, `v${tgtInst.version}`, true)
                  : undefined,
                itemId: row.name,
                itemLabel: `Theme: ${row.name}`,
                fromDetail: tgtInst ? `v${tgtInst.version}` : "Not installed",
                toDetail: `v${srcInst.version}`,
                targetIsOpenWarning: false,
                selected: verdict.selected,
              });
            }
          } else if (mirror && uninstall && tgtInst) {
            actions.push({
              ...base(tgt),
              id: `theme-remove:${row.name}:${tgt.config.path}`,
              category: "theme",
              operation: "remove",
              changeKind: "remove",
              note: `${sourceName} does not have this theme. Its folder is saved in the rollback snapshot.`,
              itemId: row.name,
              itemLabel: `Theme: ${row.name}`,
              fromDetail: `v${tgtInst.version}${tgtInst.isActiveTheme ? " (active)" : ""}`,
              toDetail: "Uninstalled",
              selected: true,
            });
          }
        }

        if (mirror) {
          const srcActive = this.readVaultActiveTheme(normSource);
          const tgtActive = this.readVaultActiveTheme(tgt.config.path);
          if (srcActive !== tgtActive && !tgt.config.excludedThemes.includes(srcActive)) {
            actions.push({
              ...base(tgt),
              id: `theme-active:${tgt.config.path}`,
              category: "theme",
              operation: "enable-state",
              changeKind: "set",
              itemId: srcActive,
              itemLabel: "Active theme",
              fromDetail: tgtActive || "Default",
              toDetail: srcActive || "Default",
              selected: true,
            });
          }
        }
      }

      /* ---------------- Core plugins ---------------- */
      if (mirror || cats.corePlugins) {
        for (const row of snapshot.corePlugins) {
          const srcVal = row.byVault[normSource];
          if (typeof srcVal !== "boolean") continue;
          if (tgt.config.excludedCorePlugins.includes(row.id)) {
            skippedExcludedCount++;
            continue;
          }
          const tgtVal = row.byVault[tgt.config.path];
          if (tgtVal === srcVal) continue;
          actions.push({
            ...base(tgt),
            id: `core:${row.id}:${tgt.config.path}`,
            category: "core-plugin",
            operation: "enable-state",
            changeKind: srcVal ? "enable" : "disable",
            itemId: row.id,
            itemLabel: `Core plugin: ${row.id}`,
            enableInTarget: srcVal,
            fromDetail: tgtVal === undefined ? "unset" : tgtVal ? "enabled" : "off",
            toDetail: srcVal ? "enabled" : "off",
            selected: true,
          });
        }
      }

      /* ---------------- Hotkeys ---------------- */
      if (mirror) {
        const srcRaw = this.readVaultHotkeys(normSource);
        const tgtRaw = this.readVaultHotkeys(tgt.config.path);
        for (const commandId of Object.keys(srcRaw).sort()) {
          const sb = normalizeHotkeyBindings(srcRaw[commandId]);
          if (sb === null) continue;
          const tb = normalizeHotkeyBindings(tgtRaw[commandId]);
          if (bindingsEqual(sb, tb)) continue;
          actions.push({
            ...base(tgt),
            id: `hotkey:set-command:${commandId}:${tgt.config.path}`,
            category: "hotkeys",
            operation: tb === null ? "install" : "update",
            changeKind: "set",
            itemId: commandId,
            itemLabel: `Hotkey: ${commandId}`,
            hotkeyCommandId: commandId,
            hotkeyMode: "set-command",
            fromDetail: describeHotkeyBindings(tb, isMac),
            toDetail: describeHotkeyBindings(sb, isMac),
            selected: true,
          });
        }
        for (const commandId of Object.keys(tgtRaw).sort()) {
          if (hasOwn(srcRaw, commandId)) continue;
          actions.push({
            ...base(tgt),
            id: `hotkey:remove-command:${commandId}:${tgt.config.path}`,
            category: "hotkeys",
            operation: "remove",
            changeKind: "unset",
            note: `${sourceName} has no custom hotkey for this command, so Obsidian's default applies.`,
            itemId: commandId,
            itemLabel: `Hotkey: ${commandId}`,
            hotkeyCommandId: commandId,
            hotkeyMode: "remove-command",
            fromDetail: describeHotkeyBindings(
              normalizeHotkeyBindings(tgtRaw[commandId]),
              isMac
            ),
            toDetail: "Not set (Obsidian default)",
            selected: true,
          });
        }
      } else if (cats.hotkeysAdditive) {
        actions.push(
          ...this.buildHotkeyMergeActions(state, normSource, [tgt.config.path])
        );
      }
    }

    return {
      sourceVaultPath: normSource,
      sourceVaultName: sourceName,
      actions,
      skippedExcludedCount,
      mode,
      uninstallExtras: uninstall,
      uncheckedOlderCount,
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
    if (category === "hotkeys") {
      // Hotkey merges only read hotkeys.json; skip the expensive full fleet snapshot.
      return this.buildHotkeyMergeActions(state, sourceVaultPath, targetVaultPaths);
    }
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

        if (tgtInst && tgtInst.codeHash === srcInst.codeHash) {
          // Identical files: only an enable may be needed (never re-copy).
          if (enable && !tgtInst.enabled) {
            actions.push({
              id: `plugin-enable:${itemId}:${normTgt}`,
              category: "plugin",
              operation: "enable-state",
              changeKind: "enable",
              itemId,
              itemLabel: `${row.name} (${itemId})`,
              sourceVaultPath: normSource,
              sourceVaultName: srcName,
              targetVaultPath: normTgt,
              targetVaultName: tgtVault.config.name,
              enableInTarget: true,
              fromDetail: `v${tgtInst.version} (off)`,
              toDetail: `v${tgtInst.version} (enabled)`,
              targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
              selected: true,
            });
          }
          continue;
        }

        actions.push({
          id: `plugin:${itemId}:${normTgt}`,
          category: "plugin",
          operation: tgtInst ? "update" : "install",
          changeKind: tgtInst
            ? classifyChange(
                compareVersions(srcInst.version, tgtInst.version),
                srcInst.mtimeMs,
                tgtInst.mtimeMs,
                true
              ).kind
            : "install",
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
        if (tgtInst && tgtInst.hash === srcInst.hash) {
          if (enable && !tgtInst.enabled) {
            actions.push({
              id: `snippet-enable:${itemId}:${normTgt}`,
              category: "snippet",
              operation: "enable-state",
              changeKind: "enable",
              itemId,
              itemLabel: `${itemId}.css`,
              sourceVaultPath: normSource,
              sourceVaultName: srcName,
              targetVaultPath: normTgt,
              targetVaultName: tgtVault.config.name,
              enableInTarget: true,
              fromDetail: "Off",
              toDetail: "Enabled",
              targetIsOpenWarning: tgtVault.isOpenInObsidian && !tgtVault.isCurrentVault,
              selected: true,
            });
          }
          continue;
        }
        actions.push({
          id: `snippet:${itemId}:${normTgt}`,
          category: "snippet",
          operation: tgtInst ? "update" : "install",
          changeKind: tgtInst ? "replace" : "install",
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
        if (tgtInst && tgtInst.hash === srcInst.hash) continue;
        actions.push({
          id: `theme:${itemId}:${normTgt}`,
          category: "theme",
          operation: tgtInst ? "update" : "install",
          changeKind: tgtInst
            ? classifyChange(
                compareVersions(srcInst.version, tgtInst.version),
                srcInst.mtimeMs,
                tgtInst.mtimeMs,
                true
              ).kind
            : "install",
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
      }
    }

    return actions;
  }

  public buildBulkToggleActions(
    state: SharedFleetState,
    category: "plugin" | "snippet" | "theme" | "core-plugin",
    itemId: string,
    targetVaultPaths: string[],
    enabled: boolean,
    respectExclusions = true,
    protectedPluginIds: string[] = [SELF_PLUGIN_ID]
  ): SyncAction[] {
    const snapshot = this.buildFleetSnapshot(state);
    const protectedSet = new Set(protectedPluginIds);
    if (category === "plugin" && !enabled && protectedSet.has(itemId)) {
      return [];
    }

    const actions: SyncAction[] = [];
    for (const rawTgt of targetVaultPaths) {
      const tgtPath = normalizeVaultPath(rawTgt);
      const tgt = snapshot.vaults.find((v) => v.config.path === tgtPath);
      if (!tgt || !tgt.hasObsidianDir) continue;

      if (category === "plugin") {
        if (respectExclusions && tgt.config.excludedPlugins.includes(itemId)) continue;
        const row = snapshot.plugins.find((p) => p.id === itemId);
        const inst = row?.byVault[tgtPath];
        if (!row || !inst || inst.enabled === enabled) continue;
        actions.push({
          id: `toggle:plugin:${itemId}:${tgtPath}:${enabled ? "on" : "off"}`,
          category: "plugin",
          itemId,
          itemLabel: row.name,
          operation: "enable-state",
          sourceVaultPath: tgtPath,
          sourceVaultName: tgt.config.name,
          targetVaultPath: tgtPath,
          targetVaultName: tgt.config.name,
          fromDetail: inst.enabled ? `v${inst.version} (on)` : `v${inst.version} (off)`,
          toDetail: enabled ? `v${inst.version} (on)` : `v${inst.version} (off)`,
          enableInTarget: enabled,
          exactEnableState: true,
          selected: true,
          targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
        });
      } else if (category === "snippet") {
        if (respectExclusions && tgt.config.excludedSnippets.includes(itemId)) continue;
        const row = snapshot.snippets.find((s) => s.name === itemId);
        const inst = row?.byVault[tgtPath];
        if (!row || !inst || inst.enabled === enabled) continue;
        actions.push({
          id: `toggle:snippet:${itemId}:${tgtPath}:${enabled ? "on" : "off"}`,
          category: "snippet",
          itemId,
          itemLabel: `${itemId}.css`,
          operation: "enable-state",
          sourceVaultPath: tgtPath,
          sourceVaultName: tgt.config.name,
          targetVaultPath: tgtPath,
          targetVaultName: tgt.config.name,
          fromDetail: inst.enabled ? "Enabled" : "Off",
          toDetail: enabled ? "Enabled" : "Off",
          enableInTarget: enabled,
          exactEnableState: true,
          selected: true,
          targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
        });
      } else if (category === "theme") {
        if (respectExclusions && tgt.config.excludedThemes.includes(itemId)) continue;
        const row = snapshot.themes.find((t) => t.name === itemId);
        const inst = row?.byVault[tgtPath];
        if (!row || !inst) continue;
        if (enabled && inst.isActiveTheme) continue;
        if (!enabled && !inst.isActiveTheme) continue;
        actions.push({
          id: `toggle:theme:${itemId}:${tgtPath}:${enabled ? "on" : "off"}`,
          category: "theme",
          itemId: enabled ? itemId : "",
          itemLabel: enabled ? itemId : "Default theme",
          operation: "enable-state",
          sourceVaultPath: tgtPath,
          sourceVaultName: tgt.config.name,
          targetVaultPath: tgtPath,
          targetVaultName: tgt.config.name,
          fromDetail: inst.isActiveTheme ? `${itemId} (active)` : "Inactive",
          toDetail: enabled ? `${itemId} (active)` : "Default theme",
          enableInTarget: enabled,
          exactEnableState: true,
          selected: true,
          targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
        });
      } else if (category === "core-plugin") {
        if (respectExclusions && tgt.config.excludedCorePlugins.includes(itemId)) continue;
        const row = snapshot.corePlugins.find((c) => c.id === itemId);
        const curVal = Boolean(row?.byVault[tgtPath]);
        if (curVal === enabled) continue;
        actions.push({
          id: `toggle:core:${itemId}:${tgtPath}:${enabled ? "on" : "off"}`,
          category: "core-plugin",
          itemId,
          itemLabel: itemId,
          operation: "enable-state",
          sourceVaultPath: tgtPath,
          sourceVaultName: tgt.config.name,
          targetVaultPath: tgtPath,
          targetVaultName: tgt.config.name,
          fromDetail: curVal ? "Enabled" : "Disabled",
          toDetail: enabled ? "Enabled" : "Disabled",
          enableInTarget: enabled,
          exactEnableState: true,
          selected: true,
          targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
        });
      }
    }
    return actions;
  }

  public buildUninstallActions(
    state: SharedFleetState,
    category: "plugin" | "snippet" | "theme",
    itemId: string,
    targetVaultPaths: string[],
    respectExclusions = false,
    protectedPluginIds: string[] = [SELF_PLUGIN_ID]
  ): SyncAction[] {
    const snapshot = this.buildFleetSnapshot(state);
    if (category === "plugin" && protectedPluginIds.includes(itemId)) {
      return [];
    }

    const actions: SyncAction[] = [];
    for (const rawTgt of targetVaultPaths) {
      const tgtPath = normalizeVaultPath(rawTgt);
      const tgt = snapshot.vaults.find((v) => v.config.path === tgtPath);
      if (!tgt || !tgt.hasObsidianDir) continue;

      if (category === "plugin") {
        if (respectExclusions && tgt.config.excludedPlugins.includes(itemId)) continue;
        const row = snapshot.plugins.find((p) => p.id === itemId);
        const inst = row?.byVault[tgtPath];
        if (!row || !inst) continue;
        actions.push({
          id: `remove:plugin:${itemId}:${tgtPath}`,
          category: "plugin",
          itemId,
          itemLabel: row.name,
          operation: "remove",
          changeKind: "remove",
          sourceVaultPath: tgtPath,
          sourceVaultName: tgt.config.name,
          targetVaultPath: tgtPath,
          targetVaultName: tgt.config.name,
          fromDetail: `v${inst.version}`,
          toDetail: "Uninstalled",
          enableInTarget: false,
          selected: true,
          targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
        });
      } else if (category === "snippet") {
        if (respectExclusions && tgt.config.excludedSnippets.includes(itemId)) continue;
        const row = snapshot.snippets.find((s) => s.name === itemId);
        const inst = row?.byVault[tgtPath];
        if (!row || !inst) continue;
        actions.push({
          id: `remove:snippet:${itemId}:${tgtPath}`,
          category: "snippet",
          itemId,
          itemLabel: `${itemId}.css`,
          operation: "remove",
          changeKind: "remove",
          sourceVaultPath: tgtPath,
          sourceVaultName: tgt.config.name,
          targetVaultPath: tgtPath,
          targetVaultName: tgt.config.name,
          fromDetail: inst.enabled ? "Enabled" : "Off",
          toDetail: "Deleted",
          enableInTarget: false,
          selected: true,
          targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
        });
      } else if (category === "theme") {
        if (respectExclusions && tgt.config.excludedThemes.includes(itemId)) continue;
        const row = snapshot.themes.find((t) => t.name === itemId);
        const inst = row?.byVault[tgtPath];
        if (!row || !inst) continue;
        actions.push({
          id: `remove:theme:${itemId}:${tgtPath}`,
          category: "theme",
          itemId,
          itemLabel: itemId,
          operation: "remove",
          changeKind: "remove",
          sourceVaultPath: tgtPath,
          sourceVaultName: tgt.config.name,
          targetVaultPath: tgtPath,
          targetVaultName: tgt.config.name,
          fromDetail: `v${inst.version}`,
          toDetail: "Uninstalled",
          enableInTarget: false,
          selected: true,
          targetIsOpenWarning: tgt.isOpenInObsidian && !tgt.isCurrentVault,
        });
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
      } catch (err) {
        // Never write without a rollback snapshot: skip this target entirely.
        const reason = `Pre-sync backup failed, no changes written: ${
          err instanceof Error ? err.message : String(err)
        }`;
        for (const action of targetActions) {
          result.failedActions.push({ action, error: reason });
        }
        continue;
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

  public backupSingleCellChange(
    vaultPath: string,
    vaultName: string,
    category: "plugin" | "snippet" | "core-plugin" | "theme",
    itemId: string,
    maxBackups = 10
  ): BackupManifest | null {
    try {
      const synthetic: SyncAction = {
        id: `toggle-${category}-${itemId}`,
        category,
        itemId,
        itemLabel: itemId,
        operation: "enable-state",
        sourceVaultPath: vaultPath,
        sourceVaultName: vaultName,
        targetVaultPath: vaultPath,
        targetVaultName: vaultName,
        note: "Single-cell toggle rollback snapshot",
        fromDetail: "before",
        toDetail: "after",
        targetIsOpenWarning: false,
        selected: true,
      };
      return this.createPreSyncBackup(
        vaultPath,
        vaultName,
        vaultName,
        [synthetic],
        maxBackups
      );
    } catch {
      return null;
    }
  }

  public togglePluginEnabledInVault(
    vaultPath: string,
    pluginId: string,
    enabled: boolean
  ): void {
    const obsDir = this.getObsidianDir(vaultPath);
    const commPath = path.join(obsDir, "community-plugins.json");
    const list: string[] = readJsonArrayForWrite(commPath).filter(
      (x): x is string => typeof x === "string"
    );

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
    const obj = readJsonObjectForWrite(appPath);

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
    const obj = readJsonObjectForWrite(corePath);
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

  public deleteVaultBackup(vaultPath: string, backupId: string): boolean {
    assertSafeEntryName(backupId);
    const backupsRoot = path.resolve(
      this.getObsidianDir(vaultPath),
      ".vault-fleet-backups"
    );
    const targetDir = path.resolve(backupsRoot, backupId);
    if (
      targetDir === backupsRoot ||
      !targetDir.startsWith(`${backupsRoot}${path.sep}`)
    ) {
      throw new Error(`Invalid backup snapshot ID: ${backupId}`);
    }
    if (!fs.existsSync(targetDir)) return false;
    fs.rmSync(targetDir, { recursive: true, force: true });
    return true;
  }

  public clearVaultBackups(vaultPath: string): number {
    const backups = this.listVaultBackups(vaultPath);
    let deleted = 0;
    for (const bk of backups) {
      if (this.deleteVaultBackup(vaultPath, bk.backupId)) {
        deleted++;
      }
    }
    return deleted;
  }

  private applySingleAction(
    state: SharedFleetState,
    action: SyncAction,
    result: SyncExecutionResult
  ): void {
    const srcObs = this.getObsidianDir(action.sourceVaultPath);
    const tgtObs = this.getObsidianDir(action.targetVaultPath);

    if (action.category === "plugin") {
      assertSafeEntryName(action.itemId);
      const tgtPluginDir = path.join(tgtObs, "plugins", action.itemId);
      if (action.operation === "remove") {
        this.togglePluginEnabledInVault(action.targetVaultPath, action.itemId, false);
        fs.rmSync(tgtPluginDir, { recursive: true, force: true });
        return;
      }
      if (action.operation === "install" || action.operation === "update") {
        const srcPluginDir = path.join(srcObs, "plugins", action.itemId);
        this.syncPluginDirectoryCode(srcPluginDir, tgtPluginDir);
      }
      if (action.operation === "enable-state" || action.exactEnableState) {
        this.togglePluginEnabledInVault(
          action.targetVaultPath,
          action.itemId,
          Boolean(action.enableInTarget)
        );
      } else if (action.enableInTarget) {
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
      assertSafeEntryName(action.itemId);
      const tgtCss = path.join(tgtObs, "snippets", `${action.itemId}.css`);
      if (action.operation === "remove") {
        this.toggleSnippetEnabledInVault(action.targetVaultPath, action.itemId, false);
        fs.rmSync(tgtCss, { force: true });
        return;
      }
      if (action.operation === "install" || action.operation === "update") {
        const srcCss = path.join(srcObs, "snippets", `${action.itemId}.css`);
        atomicWriteFile(tgtCss, fs.readFileSync(srcCss));
      }
      if (action.operation === "enable-state" || action.exactEnableState) {
        this.toggleSnippetEnabledInVault(
          action.targetVaultPath,
          action.itemId,
          Boolean(action.enableInTarget)
        );
      } else if (action.enableInTarget) {
        this.toggleSnippetEnabledInVault(action.targetVaultPath, action.itemId, true);
      }
    } else if (action.category === "theme") {
      if (action.operation === "enable-state") {
        this.setActiveThemeInVault(action.targetVaultPath, action.itemId);
        return;
      }
      assertSafeEntryName(action.itemId);
      const tgtThemeDir = path.join(tgtObs, "themes", action.itemId);
      if (action.operation === "remove") {
        const appPath = path.join(tgtObs, "appearance.json");
        if (fs.existsSync(appPath)) {
          const obj = readJsonObjectForWrite(appPath);
          if (obj.cssTheme === action.itemId) {
            this.setActiveThemeInVault(action.targetVaultPath, "");
          }
        }
        fs.rmSync(tgtThemeDir, { recursive: true, force: true });
        return;
      }
      const srcThemeDir = path.join(srcObs, "themes", action.itemId);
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
      this.applyHotkeyAction(action);
    }
  }

  private applyHotkeyAction(action: SyncAction): void {
    const tgtHkPath = path.join(this.getObsidianDir(action.targetVaultPath), "hotkeys.json");
    const tgtObj = readJsonObjectForWrite(tgtHkPath);
    const mode: HotkeyActionMode = action.hotkeyMode || "merge-all";
    const commandId = action.hotkeyCommandId || action.itemId;
    let next: Record<string, unknown>;

    if (mode === "remove-command") {
      if (!hasOwn(tgtObj, commandId)) return;
      next = {};
      for (const [k, v] of Object.entries(tgtObj)) {
        if (k !== commandId) next[k] = v;
      }
    } else {
      const srcObj = readJsonObjectForWrite(
        path.join(this.getObsidianDir(action.sourceVaultPath), "hotkeys.json")
      );
      next = tgtObj;
      if (mode === "set-command") {
        const srcVal = srcObj[commandId];
        if (!Array.isArray(srcVal)) {
          throw new Error(
            `${action.sourceVaultName} no longer has a custom hotkey for ${commandId}`
          );
        }
        next[commandId] = deepCopyJson(srcVal);
      } else {
        let changed = false;
        for (const [cmd, bindings] of Object.entries(srcObj)) {
          if (!hasOwn(next, cmd)) {
            next[cmd] = deepCopyJson(bindings);
            changed = true;
          }
        }
        if (!changed) return;
      }
    }

    atomicWriteFile(tgtHkPath, JSON.stringify(next, null, 2) + "\n");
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
        if (
          act.operation === "install" ||
          act.operation === "update" ||
          act.operation === "remove"
        ) {
          relPathsToTrack.set(path.join("plugins", act.itemId), true);
        }
        relPathsToTrack.set("community-plugins.json", false);
      } else if (act.category === "plugin-data") {
        relPathsToTrack.set(path.join("plugins", act.itemId, "data.json"), false);
      } else if (act.category === "snippet") {
        if (
          act.operation === "install" ||
          act.operation === "update" ||
          act.operation === "remove"
        ) {
          relPathsToTrack.set(path.join("snippets", `${act.itemId}.css`), false);
        }
        relPathsToTrack.set("appearance.json", false);
      } else if (act.category === "theme") {
        if (act.operation === "enable-state") {
          relPathsToTrack.set("appearance.json", false);
        } else {
          relPathsToTrack.set(path.join("themes", act.itemId), true);
          if (act.operation === "remove") {
            relPathsToTrack.set("appearance.json", false);
          }
        }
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

  /** Active community theme name from appearance.json (`""` = Obsidian default theme). */
  public readVaultActiveTheme(vaultPath: string): string {
    const appPath = path.join(this.getObsidianDir(vaultPath), "appearance.json");
    if (!fs.existsSync(appPath)) return "";
    try {
      const parsed = parseJsonUnknown(fs.readFileSync(appPath, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const val = (parsed as { cssTheme?: unknown }).cssTheme;
        return typeof val === "string" ? val : "";
      }
    } catch {
      // Ignore malformed JSON
    }
    return "";
  }

  public setActiveThemeInVault(vaultPath: string, themeName: string): void {
    const appPath = path.join(this.getObsidianDir(vaultPath), "appearance.json");
    const obj = readJsonObjectForWrite(appPath);
    obj.cssTheme = themeName;
    atomicWriteFile(appPath, JSON.stringify(obj, null, 2) + "\n");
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
