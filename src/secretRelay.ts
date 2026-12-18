import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";

export interface SecretStorageLike {
  listSecrets?: () => string[];
  getSecret?: (id: string) => string | null;
  setSecret?: (id: string, secret: string) => void;
}

export interface AppWithSecretStorage {
  secretStorage?: SecretStorageLike;
}

export interface RelayVaultSyncRecord {
  syncedAt: string;
  fingerprint: string;
}

export interface RelaySecretEntry {
  id: string;
  value: string;
  updatedAt: string;
  sourceVaultPath: string;
  sourceVaultName: string;
  fingerprint: string;
  charLength: number;
  syncedVaults: Record<string, RelayVaultSyncRecord>;
}

export interface LocalSecretRelayFile {
  schemaVersion: number;
  updatedAt: string;
  secrets: Record<string, RelaySecretEntry>;
}

export interface LocalVaultSecretMeta {
  id: string;
  fingerprint: string;
  charLength: number;
}

export interface SecretMatrixRow {
  id: string;
  ownerLabel: string;
  localMeta: LocalVaultSecretMeta | null;
  relayEntry: Omit<RelaySecretEntry, "value"> | null;
  localMatchesRelay: boolean;
  needsPush: boolean;
  needsPull: boolean;
  localDiffersFromRelay: boolean;
}

export interface PullSecretsResult {
  pulledIds: string[];
  alreadySyncedIds: string[];
  skippedExistingIds: string[];
  unsupported: boolean;
}

export interface PushSecretsResult {
  pushedIds: string[];
  skippedEmptyIds: string[];
  unsupported: boolean;
}

let secretTmpCounter = 0;

export function hasSecretStorage(app: unknown): boolean {
  const candidate = app as AppWithSecretStorage | null | undefined;
  const ss = candidate?.secretStorage;
  return Boolean(
    ss &&
      typeof ss.listSecrets === "function" &&
      typeof ss.getSecret === "function" &&
      typeof ss.setSecret === "function"
  );
}

export function fingerprintSecret(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex").slice(0, 12);
}

/**
 * Deterministic per-vault stagger (350ms..1610ms) so multiple already-open
 * Obsidian windows do not collide when reacting to a relay file update.
 */
export function computeVaultWatchDelayMs(vaultPath: string): number {
  const hashHex = crypto
    .createHash("sha256")
    .update(String(vaultPath || ""), "utf8")
    .digest("hex");
  const slot = parseInt(hashHex.slice(0, 4), 16) % 8;
  return 350 + slot * 180;
}

export function maskSecretSummary(charLength: number, fingerprint?: string): string {
  const chars = charLength > 0 ? `${charLength} chars` : "empty";
  return fingerprint ? `•••••••• (${chars} · #${fingerprint.slice(0, 6)})` : `•••••••• (${chars})`;
}

export function inferSecretOwnerLabel(secretId: string): string {
  const lower = String(secretId || "").toLowerCase();
  if (lower.startsWith("taxonomy-pdf-triage-")) return "Taxonomy PDF Triage";
  if (lower.startsWith("taxonomy-constellation-")) return "Taxonomy Constellation";
  if (lower.startsWith("taxonomy-notetaker-")) return "Taxonomy Note-Taker";
  if (lower === "zoteroapikey" || lower.includes("zotflow")) return "ZotFlow / Zotero";
  if (lower.includes("gemini")) return "Gemini API";
  if (lower.includes("anthropic") || lower.includes("claude")) return "Anthropic API";
  if (lower.includes("openai")) return "OpenAI API";
  if (lower.includes("zotero")) return "Zotero API";
  return "Obsidian SecretStorage";
}

export function listLocalVaultSecrets(app: unknown): LocalVaultSecretMeta[] {
  if (!hasSecretStorage(app)) return [];
  const ss = (app as AppWithSecretStorage).secretStorage!;
  const ids = ss.listSecrets?.() || [];
  const result: LocalVaultSecretMeta[] = [];
  const seen = new Set<string>();

  for (const rawId of ids) {
    const id = String(rawId || "").trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const val = ss.getSecret?.(id);
    if (typeof val === "string" && val.length > 0) {
      result.push({
        id,
        fingerprint: fingerprintSecret(val),
        charLength: val.length,
      });
    }
  }

  result.sort((a, b) => a.id.localeCompare(b.id));
  return result;
}

export function readSecretRelayFile(relayPath: string): LocalSecretRelayFile {
  const empty: LocalSecretRelayFile = {
    schemaVersion: 1,
    updatedAt: "",
    secrets: {},
  };
  try {
    if (!fs.existsSync(relayPath)) return empty;
    const parsed = JSON.parse(fs.readFileSync(relayPath, "utf8")) as Partial<LocalSecretRelayFile>;
    if (!parsed || typeof parsed !== "object" || !parsed.secrets || typeof parsed.secrets !== "object") {
      return empty;
    }
    const cleanSecrets: Record<string, RelaySecretEntry> = {};
    for (const [id, entry] of Object.entries(parsed.secrets)) {
      if (!entry || typeof entry !== "object" || typeof entry.value !== "string" || !entry.value) {
        continue;
      }
      cleanSecrets[id] = {
        id: String(entry.id || id),
        value: entry.value,
        updatedAt: String(entry.updatedAt || ""),
        sourceVaultPath: String(entry.sourceVaultPath || ""),
        sourceVaultName: String(entry.sourceVaultName || ""),
        fingerprint: String(entry.fingerprint || fingerprintSecret(entry.value)),
        charLength: typeof entry.charLength === "number" ? entry.charLength : entry.value.length,
        syncedVaults:
          entry.syncedVaults && typeof entry.syncedVaults === "object"
            ? { ...entry.syncedVaults }
            : {},
      };
    }
    return {
      schemaVersion: 1,
      updatedAt: String(parsed.updatedAt || ""),
      secrets: cleanSecrets,
    };
  } catch {
    return empty;
  }
}

export function writeSecretRelayFile(relayPath: string, data: LocalSecretRelayFile): void {
  const dir = path.dirname(relayPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${relayPath}.vfs-sec-${process.pid}-${Date.now()}-${++secretTmpCounter}`;
  const payload = JSON.stringify(data, null, 2) + "\n";
  fs.writeFileSync(tmpPath, payload, { encoding: "utf8", mode: 0o600 });
  if (process.platform !== "win32") {
    try {
      fs.chmodSync(tmpPath, 0o600);
    } catch {
      // Ignore filesystems that do not support POSIX chmod
    }
  }
  fs.renameSync(tmpPath, relayPath);
}

export function pushSecretsToRelay(
  app: unknown,
  relayPath: string,
  sourceVaultPath: string,
  sourceVaultName: string,
  onlySecretIds?: string[]
): PushSecretsResult {
  if (!hasSecretStorage(app)) {
    return { pushedIds: [], skippedEmptyIds: [], unsupported: true };
  }
  const ss = (app as AppWithSecretStorage).secretStorage!;
  const allIds = onlySecretIds && onlySecretIds.length > 0
    ? onlySecretIds
    : ss.listSecrets?.() || [];

  const relay = readSecretRelayFile(relayPath);
  const now = new Date().toISOString();
  const pushedIds: string[] = [];
  const skippedEmptyIds: string[] = [];

  for (const rawId of allIds) {
    const id = String(rawId || "").trim();
    if (!id) continue;
    const val = ss.getSecret?.(id);
    if (typeof val !== "string" || val.length === 0) {
      skippedEmptyIds.push(id);
      continue;
    }

    const fp = fingerprintSecret(val);
    const existing = relay.secrets[id];
    const preservedSyncMap =
      existing && existing.fingerprint === fp ? { ...existing.syncedVaults } : {};
    preservedSyncMap[sourceVaultPath] = { syncedAt: now, fingerprint: fp };

    relay.secrets[id] = {
      id,
      value: val,
      updatedAt: now,
      sourceVaultPath,
      sourceVaultName,
      fingerprint: fp,
      charLength: val.length,
      syncedVaults: preservedSyncMap,
    };
    pushedIds.push(id);
  }

  if (pushedIds.length > 0) {
    relay.updatedAt = now;
    writeSecretRelayFile(relayPath, relay);
  }

  return { pushedIds, skippedEmptyIds, unsupported: false };
}

export function pullSecretsFromRelay(
  app: unknown,
  relayPath: string,
  targetVaultPath: string,
  options: { onlySecretIds?: string[]; overwriteExisting?: boolean } = {}
): PullSecretsResult {
  if (!hasSecretStorage(app)) {
    return {
      pulledIds: [],
      alreadySyncedIds: [],
      skippedExistingIds: [],
      unsupported: true,
    };
  }
  const ss = (app as AppWithSecretStorage).secretStorage!;
  const relay = readSecretRelayFile(relayPath);
  const now = new Date().toISOString();
  const filterSet =
    options.onlySecretIds && options.onlySecretIds.length > 0
      ? new Set(options.onlySecretIds)
      : null;

  const pulledIds: string[] = [];
  const alreadySyncedIds: string[] = [];
  const skippedExistingIds: string[] = [];
  const updatedSyncById = new Map<string, RelayVaultSyncRecord>();

  for (const entry of Object.values(relay.secrets)) {
    if (filterSet && !filterSet.has(entry.id)) continue;
    if (!entry.value) continue;

    const currentVal = ss.getSecret?.(entry.id);
    const currentNonEmpty = typeof currentVal === "string" && currentVal.length > 0;
    const currentFp = currentNonEmpty ? fingerprintSecret(currentVal) : "";

    if (currentNonEmpty && currentFp === entry.fingerprint) {
      alreadySyncedIds.push(entry.id);
      if (entry.syncedVaults[targetVaultPath]?.fingerprint !== entry.fingerprint) {
        updatedSyncById.set(entry.id, {
          syncedAt: now,
          fingerprint: entry.fingerprint,
        });
      }
      continue;
    }

    if (currentNonEmpty && !options.overwriteExisting) {
      skippedExistingIds.push(entry.id);
      continue;
    }

    ss.setSecret?.(entry.id, entry.value);
    updatedSyncById.set(entry.id, {
      syncedAt: now,
      fingerprint: entry.fingerprint,
    });
    pulledIds.push(entry.id);
  }

  if (updatedSyncById.size > 0) {
    // Re-read right before writing so concurrent pulls from other open vault windows
    // preserve every vault's syncedVaults record without clobbering.
    const latest = readSecretRelayFile(relayPath);
    let wroteAny = false;
    for (const [id, rec] of updatedSyncById.entries()) {
      const latestEntry = latest.secrets[id];
      if (!latestEntry) continue;
      if (latestEntry.fingerprint === rec.fingerprint) {
        latestEntry.syncedVaults[targetVaultPath] = rec;
        wroteAny = true;
      }
    }
    if (wroteAny) {
      writeSecretRelayFile(relayPath, latest);
    }
  }

  return {
    pulledIds,
    alreadySyncedIds,
    skippedExistingIds,
    unsupported: false,
  };
}

export function removeSecretFromRelay(relayPath: string, secretId: string): boolean {
  const relay = readSecretRelayFile(relayPath);
  if (!relay.secrets[secretId]) return false;
  delete relay.secrets[secretId];
  if (Object.keys(relay.secrets).length === 0) {
    wipeSecretRelayFile(relayPath);
  } else {
    relay.updatedAt = new Date().toISOString();
    writeSecretRelayFile(relayPath, relay);
  }
  return true;
}

export function wipeSecretRelayFile(relayPath: string): boolean {
  try {
    if (fs.existsSync(relayPath)) {
      fs.unlinkSync(relayPath);
      return true;
    }
  } catch {
    // Ignore unlink race
  }
  return false;
}

export function buildSecretMatrixRows(
  app: unknown,
  relayPath: string
): SecretMatrixRow[] {
  const localSecrets = listLocalVaultSecrets(app);
  const localById = new Map<string, LocalVaultSecretMeta>();
  for (const item of localSecrets) {
    localById.set(item.id, item);
  }

  const relay = readSecretRelayFile(relayPath);
  const allIds = new Set<string>([
    ...localById.keys(),
    ...Object.keys(relay.secrets),
  ]);

  const rows: SecretMatrixRow[] = [];
  for (const id of Array.from(allIds).sort((a, b) => a.localeCompare(b))) {
    const localMeta = localById.get(id) || null;
    const rawRelay = relay.secrets[id] || null;
    let safeRelay: Omit<RelaySecretEntry, "value"> | null = null;
    if (rawRelay) {
      const { value: _omitted, ...metaOnly } = rawRelay;
      void _omitted;
      safeRelay = metaOnly;
    }

    const localMatchesRelay = Boolean(
      localMeta && safeRelay && localMeta.fingerprint === safeRelay.fingerprint
    );
    const localDiffersFromRelay = Boolean(
      localMeta && safeRelay && localMeta.fingerprint !== safeRelay.fingerprint
    );

    rows.push({
      id,
      ownerLabel: inferSecretOwnerLabel(id),
      localMeta,
      relayEntry: safeRelay,
      localMatchesRelay,
      needsPush: Boolean(localMeta && (!safeRelay || localDiffersFromRelay)),
      needsPull: Boolean(safeRelay && (!localMeta || localDiffersFromRelay)),
      localDiffersFromRelay,
    });
  }

  return rows;
}
