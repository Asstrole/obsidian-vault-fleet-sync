import { execFileSync } from "child_process";
import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import type { SecretPreferredBackend } from "./types";

export interface SecretStorageLike {
  listSecrets?: () => string[];
  getSecret?: (id: string) => string | null;
  setSecret?: (id: string, secret: string) => void;
}

export interface AppWithSecretStorage {
  secretStorage?: SecretStorageLike;
}

export type SecretEncryptionBackendId =
  | "safeStorage"
  | "secret-tool-aes256gcm"
  | "plaintext-0600"
  | "unavailable";

export interface SecretCryptoBackend {
  id: SecretEncryptionBackendId;
  label: string;
  isEncrypted: boolean;
  encrypt(plaintext: string): string;
  decrypt(ciphertext: string): string;
}

export interface ElectronSafeStorageLike {
  isEncryptionAvailable?: () => boolean;
  encryptString?: (plainText: string) => Buffer;
  decryptString?: (encrypted: Buffer) => string;
}

export interface SecretToolRunner {
  lookup(): string | null;
  store(hexKey: string): boolean;
  isAvailable?(): boolean;
}

export interface SecretRelayCryptoOptions {
  preferredBackend?: SecretPreferredBackend;
  requireEncryption?: boolean;
  customBackend?: SecretCryptoBackend;
  electronSafeStorage?: ElectronSafeStorageLike | null;
  secretToolRunner?: SecretToolRunner | null;
}

export interface SecretRelayEncryptionStatus {
  backendId: SecretEncryptionBackendId;
  backendLabel: string;
  isEncrypted: boolean;
  hasLegacyPlaintext: boolean;
  encryptedCount: number;
  legacyPlaintextCount: number;
  locked: boolean;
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
  encryptionBackend?: SecretEncryptionBackendId;
  syncedVaults: Record<string, RelayVaultSyncRecord>;
}

interface DiskRelaySecretEntry {
  id: string;
  value?: string;
  encryptedValue?: string;
  encryptionBackend?: SecretEncryptionBackendId;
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
  hasLegacyPlaintext?: boolean;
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
  error?: string;
}

export interface PushSecretsResult {
  pushedIds: string[];
  skippedEmptyIds: string[];
  unsupported: boolean;
  encryptionBlocked?: boolean;
  backendId?: SecretEncryptionBackendId;
  error?: string;
}

export interface MigrateRelayResult {
  migratedCount: number;
  alreadyEncryptedCount: number;
  backendId: SecretEncryptionBackendId;
  blocked: boolean;
  error?: string;
}

const ENC_V2_SAFE_PREFIX = "enc:v2:safeStorage:";
const ENC_V2_GCM_PREFIX = "enc:v2:secret-tool-aes256gcm:";
const SECRET_TOOL_SERVICE = "obsidian-vault-fleet-sync";
const SECRET_TOOL_ACCOUNT = "relay-master-key";

let secretTmpCounter = 0;

function isValidHexKey(raw: string | null | undefined): raw is string {
  return typeof raw === "string" && /^[0-9a-f]{64}$/i.test(raw.trim());
}

function getRuntimeElectronSafeStorage(): ElectronSafeStorageLike | null {
  try {
    const g = globalThis as unknown as {
      require?: (id: string) => unknown;
      electron?: { safeStorage?: ElectronSafeStorageLike };
    };
    if (g.electron?.safeStorage) {
      return g.electron.safeStorage;
    }
    if (typeof g.require === "function") {
      const mod = g.require("electron") as {
        safeStorage?: ElectronSafeStorageLike;
        remote?: { safeStorage?: ElectronSafeStorageLike };
      } | null;
      return mod?.safeStorage || mod?.remote?.safeStorage || null;
    }
  } catch {
    return null;
  }
  return null;
}

function isBinaryOnPath(binaryName: string): boolean {
  const pathEnv = process.env.PATH || "";
  if (!pathEnv) return false;
  for (const dir of pathEnv.split(path.delimiter)) {
    if (!dir) continue;
    try {
      fs.accessSync(path.join(dir, binaryName), fs.constants.X_OK);
      return true;
    } catch {
      // Keep checking remaining PATH entries
    }
  }
  return false;
}

function createDefaultSecretToolRunner(): SecretToolRunner {
  return {
    isAvailable(): boolean {
      return isBinaryOnPath("secret-tool");
    },
    lookup(): string | null {
      try {
        const out = execFileSync(
          "secret-tool",
          ["lookup", "service", SECRET_TOOL_SERVICE, "account", SECRET_TOOL_ACCOUNT],
          { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 4000 }
        ).trim();
        return isValidHexKey(out) ? out : null;
      } catch {
        return null;
      }
    },
    store(hexKey: string): boolean {
      try {
        // Key is passed strictly over stdin, never via argv or a shell.
        execFileSync(
          "secret-tool",
          [
            "store",
            "--label=Vault Fleet Sync Relay Key",
            "service",
            SECRET_TOOL_SERVICE,
            "account",
            SECRET_TOOL_ACCOUNT,
          ],
          {
            input: hexKey,
            encoding: "utf8",
            stdio: ["pipe", "ignore", "ignore"],
            timeout: 5000,
          }
        );
        return true;
      } catch {
        return false;
      }
    },
  };
}

export function createElectronSafeStorageBackend(
  provided?: ElectronSafeStorageLike | null
): SecretCryptoBackend | null {
  const ss = provided === undefined ? getRuntimeElectronSafeStorage() : provided;
  if (
    !ss ||
    typeof ss.isEncryptionAvailable !== "function" ||
    typeof ss.encryptString !== "function" ||
    typeof ss.decryptString !== "function"
  ) {
    return null;
  }
  let avail = false;
  try {
    avail = Boolean(ss.isEncryptionAvailable());
  } catch {
    avail = false;
  }
  if (!avail) return null;

  return {
    id: "safeStorage",
    label: "Electron OS keychain (safeStorage)",
    isEncrypted: true,
    encrypt(plaintext: string): string {
      const buf = ss.encryptString?.(plaintext);
      if (!buf) throw new Error("safeStorage.encryptString returned empty buffer.");
      return `${ENC_V2_SAFE_PREFIX}${buf.toString("base64")}`;
    },
    decrypt(ciphertext: string): string {
      if (!ciphertext.startsWith(ENC_V2_SAFE_PREFIX)) {
        throw new Error("Unsupported safeStorage ciphertext prefix.");
      }
      const b64 = ciphertext.slice(ENC_V2_SAFE_PREFIX.length);
      const out = ss.decryptString?.(Buffer.from(b64, "base64"));
      if (typeof out !== "string") {
        throw new Error("safeStorage.decryptString failed.");
      }
      return out;
    },
  };
}

export function createLinuxSecretToolBackend(
  runner?: SecretToolRunner | null,
  opts: { allowCreate?: boolean } = {}
): SecretCryptoBackend | null {
  const effRunner =
    runner === undefined
      ? process.platform === "linux"
        ? createDefaultSecretToolRunner()
        : null
      : runner;
  if (!effRunner) return null;

  let keyHex = effRunner.lookup();
  if (!isValidHexKey(keyHex) && opts.allowCreate !== false) {
    const generated = crypto.randomBytes(32).toString("hex");
    if (effRunner.store(generated)) {
      keyHex = effRunner.lookup() || generated;
    }
  }
  if (!isValidHexKey(keyHex)) return null;
  const keyBuf = Buffer.from(keyHex.trim(), "hex");

  return {
    id: "secret-tool-aes256gcm",
    label: "Linux keyring (secret-tool + AES-256-GCM)",
    isEncrypted: true,
    encrypt(plaintext: string): string {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv("aes-256-gcm", keyBuf, iv);
      const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
      const tag = cipher.getAuthTag();
      return `${ENC_V2_GCM_PREFIX}${iv.toString("hex")}:${tag.toString("hex")}:${ct.toString("hex")}`;
    },
    decrypt(ciphertext: string): string {
      if (!ciphertext.startsWith(ENC_V2_GCM_PREFIX)) {
        throw new Error("Unsupported AES-256-GCM ciphertext prefix.");
      }
      const body = ciphertext.slice(ENC_V2_GCM_PREFIX.length);
      const parts = body.split(":");
      if (parts.length !== 3 || parts[0].length !== 24 || parts[1].length !== 32) {
        throw new Error("Malformed AES-256-GCM ciphertext envelope.");
      }
      const iv = Buffer.from(parts[0], "hex");
      const tag = Buffer.from(parts[1], "hex");
      const ct = Buffer.from(parts[2], "hex");
      const decipher = crypto.createDecipheriv("aes-256-gcm", keyBuf, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
    },
  };
}

function createPlaintextBackend(): SecretCryptoBackend {
  return {
    id: "plaintext-0600",
    label: "Plaintext 0600 fallback (explicit opt-out)",
    isEncrypted: false,
    encrypt: (s) => s,
    decrypt: (s) => s,
  };
}

function createUnavailableBackend(): SecretCryptoBackend {
  return {
    id: "unavailable",
    label: "OS keychain unavailable — relay locked",
    isEncrypted: false,
    encrypt: () => {
      throw new Error("No OS keychain backend available; refusing to write plaintext secrets.");
    },
    decrypt: () => {
      throw new Error("No OS keychain backend available to decrypt relay secrets.");
    },
  };
}

export function resolveSecretCryptoBackend(
  opts: SecretRelayCryptoOptions = {},
  allowCreateKey = true
): SecretCryptoBackend {
  if (opts.customBackend) {
    return opts.customBackend;
  }
  const preferred = opts.preferredBackend || "auto";
  const requireEncryption = opts.requireEncryption !== false;

  if (preferred === "file-0600") {
    if (!requireEncryption) {
      return createPlaintextBackend();
    }
    return createUnavailableBackend();
  }

  if (preferred === "safeStorage" || preferred === "auto") {
    const safe = createElectronSafeStorageBackend(opts.electronSafeStorage);
    if (safe) return safe;
    if (preferred === "safeStorage") {
      return requireEncryption ? createUnavailableBackend() : createPlaintextBackend();
    }
  }

  if (preferred === "secret-tool" || preferred === "auto") {
    const linux = createLinuxSecretToolBackend(opts.secretToolRunner, {
      allowCreate: allowCreateKey,
    });
    if (linux) return linux;
  }

  return requireEncryption ? createUnavailableBackend() : createPlaintextBackend();
}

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
  if (lower.startsWith("taxonomy-zotero-sync-")) return "Zotero Desk";
  if (lower.startsWith("taxonomy-pdf-triage-")) return "Taxonomy Triage";
  if (lower.startsWith("taxonomy-constellation-")) return "Taxonomy Constellation";
  if (lower.startsWith("taxonomy-notetaker-")) return "Taxonomy Note-Taker";
  if (lower.startsWith("evidence-loom-")) return "Evidence Loom";
  if (lower.startsWith("citation-provenance-")) return "Citation Provenance Auditor";
  if (lower.startsWith("atelier-organon-")) return "Atelier Organon";
  if (lower.startsWith("qualitative-studio-")) return "Qualitative Studio";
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

function decryptEntryWithBackends(
  raw: DiskRelaySecretEntry,
  cryptoOpts: SecretRelayCryptoOptions
): { value: string; backendId: SecretEncryptionBackendId; isLegacy: boolean } | null {
  if (typeof raw.encryptedValue === "string" && raw.encryptedValue.length > 0) {
    const enc = raw.encryptedValue;
    if (cryptoOpts.customBackend && (raw.encryptionBackend === cryptoOpts.customBackend.id || !enc.startsWith("enc:v2:"))) {
      return {
        value: cryptoOpts.customBackend.decrypt(enc),
        backendId: cryptoOpts.customBackend.id,
        isLegacy: false,
      };
    }
    if (enc.startsWith(ENC_V2_SAFE_PREFIX)) {
      const safe =
        cryptoOpts.customBackend?.id === "safeStorage"
          ? cryptoOpts.customBackend
          : createElectronSafeStorageBackend(cryptoOpts.electronSafeStorage);
      if (!safe) return null;
      return { value: safe.decrypt(enc), backendId: "safeStorage", isLegacy: false };
    }
    if (enc.startsWith(ENC_V2_GCM_PREFIX)) {
      const linux =
        cryptoOpts.customBackend?.id === "secret-tool-aes256gcm"
          ? cryptoOpts.customBackend
          : createLinuxSecretToolBackend(cryptoOpts.secretToolRunner, { allowCreate: false });
      if (!linux) return null;
      return { value: linux.decrypt(enc), backendId: "secret-tool-aes256gcm", isLegacy: false };
    }
    return null;
  }
  if (typeof raw.value === "string" && raw.value.length > 0) {
    return { value: raw.value, backendId: "plaintext-0600", isLegacy: true };
  }
  return null;
}

export function readSecretRelayFile(
  relayPath: string,
  cryptoOpts: SecretRelayCryptoOptions = {}
): LocalSecretRelayFile {
  const empty: LocalSecretRelayFile = {
    schemaVersion: 2,
    updatedAt: "",
    secrets: {},
    hasLegacyPlaintext: false,
  };
  try {
    if (!fs.existsSync(relayPath)) return empty;
    const parsed = JSON.parse(fs.readFileSync(relayPath, "utf8")) as {
      schemaVersion?: number;
      updatedAt?: string;
      secrets?: Record<string, DiskRelaySecretEntry>;
    };
    if (!parsed || typeof parsed !== "object" || !parsed.secrets || typeof parsed.secrets !== "object") {
      return empty;
    }
    const UNSAFE_SECRET_IDS = new Set(["__proto__", "constructor", "prototype"]);
    const cleanSecrets = Object.create(null) as Record<string, RelaySecretEntry>;
    let hasLegacyPlaintext = false;
    for (const [id, entry] of Object.entries(parsed.secrets)) {
      if (UNSAFE_SECRET_IDS.has(id) || !entry || typeof entry !== "object") continue;
      let decoded: { value: string; backendId: SecretEncryptionBackendId; isLegacy: boolean } | null = null;
      try {
        decoded = decryptEntryWithBackends(entry, cryptoOpts);
      } catch {
        // Tampered or unreadable encrypted entry is safely skipped rather than crashing UI.
        decoded = null;
      }
      if (!decoded || !decoded.value) continue;
      if (decoded.isLegacy) hasLegacyPlaintext = true;
      cleanSecrets[id] = {
        id: String(entry.id || id),
        value: decoded.value,
        updatedAt: String(entry.updatedAt || ""),
        sourceVaultPath: String(entry.sourceVaultPath || ""),
        sourceVaultName: String(entry.sourceVaultName || ""),
        fingerprint: String(entry.fingerprint || fingerprintSecret(decoded.value)),
        charLength: typeof entry.charLength === "number" ? entry.charLength : decoded.value.length,
        encryptionBackend: decoded.backendId,
        syncedVaults:
          entry.syncedVaults && typeof entry.syncedVaults === "object"
            ? { ...entry.syncedVaults }
            : {},
      };
    }
    return {
      schemaVersion: typeof parsed.schemaVersion === "number" ? parsed.schemaVersion : 2,
      updatedAt: String(parsed.updatedAt || ""),
      secrets: cleanSecrets,
      hasLegacyPlaintext,
    };
  } catch {
    return empty;
  }
}

export function writeSecretRelayFile(
  relayPath: string,
  data: LocalSecretRelayFile,
  cryptoOpts: SecretRelayCryptoOptions = { requireEncryption: false, preferredBackend: "file-0600" }
): SecretEncryptionBackendId {
  const backend = resolveSecretCryptoBackend(cryptoOpts, true);
  if (backend.id === "unavailable") {
    throw new Error("No OS keychain backend available; refusing to write plaintext secrets.");
  }

  const UNSAFE_SECRET_IDS = new Set(["__proto__", "constructor", "prototype"]);
  const diskSecrets: Record<string, DiskRelaySecretEntry> = {};
  for (const [id, entry] of Object.entries(data.secrets)) {
    if (UNSAFE_SECRET_IDS.has(id) || !entry || !entry.value) continue;
    const base: DiskRelaySecretEntry = {
      id: entry.id || id,
      updatedAt: entry.updatedAt,
      sourceVaultPath: entry.sourceVaultPath,
      sourceVaultName: entry.sourceVaultName,
      fingerprint: entry.fingerprint || fingerprintSecret(entry.value),
      charLength: entry.charLength || entry.value.length,
      encryptionBackend: backend.id,
      syncedVaults: { ...entry.syncedVaults },
    };
    if (backend.isEncrypted) {
      base.encryptedValue = backend.encrypt(entry.value);
    } else {
      base.value = entry.value;
    }
    diskSecrets[id] = base;
  }

  const dir = path.dirname(relayPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${relayPath}.vfs-sec-${process.pid}-${Date.now()}-${++secretTmpCounter}`;
  const payload =
    JSON.stringify(
      {
        schemaVersion: backend.isEncrypted ? 2 : 1,
        updatedAt: data.updatedAt,
        encryptionBackend: backend.id,
        secrets: diskSecrets,
      },
      null,
      2
    ) + "\n";
  fs.writeFileSync(tmpPath, payload, { encoding: "utf8", mode: 0o600 });
  if (process.platform !== "win32") {
    try {
      fs.chmodSync(tmpPath, 0o600);
    } catch {
      // Ignore filesystems that do not support POSIX chmod
    }
  }
  fs.renameSync(tmpPath, relayPath);
  return backend.id;
}

export function getSecretRelayEncryptionStatus(
  relayPath: string,
  cryptoOpts: SecretRelayCryptoOptions = {}
): SecretRelayEncryptionStatus {
  const backend = resolveSecretCryptoBackend(cryptoOpts, false);
  let encryptedCount = 0;
  let legacyPlaintextCount = 0;
  try {
    if (fs.existsSync(relayPath)) {
      const parsed = JSON.parse(fs.readFileSync(relayPath, "utf8")) as {
        secrets?: Record<string, DiskRelaySecretEntry>;
      };
      for (const entry of Object.values(parsed?.secrets || {})) {
        if (!entry || typeof entry !== "object") continue;
        if (typeof entry.encryptedValue === "string" && entry.encryptedValue.length > 0) {
          encryptedCount++;
        } else if (typeof entry.value === "string" && entry.value.length > 0) {
          legacyPlaintextCount++;
        }
      }
    }
  } catch {
    // Ignore parse error; reported as empty counts
  }

  let backendId: SecretEncryptionBackendId = backend.id;
  let backendLabel = backend.label;
  let isEncrypted = backend.isEncrypted;
  let locked = backend.id === "unavailable";

  const preferred = cryptoOpts.preferredBackend || "auto";
  if (backend.id === "unavailable" && (preferred === "auto" || preferred === "secret-tool")) {
    const effRunner =
      cryptoOpts.secretToolRunner === undefined
        ? process.platform === "linux"
          ? createDefaultSecretToolRunner()
          : null
        : cryptoOpts.secretToolRunner;
    if (
      effRunner !== null &&
      (typeof effRunner.isAvailable === "function" ? effRunner.isAvailable() : true)
    ) {
      backendId = "secret-tool-aes256gcm";
      backendLabel = "Linux keyring (secret-tool + AES-256-GCM · ready)";
      isEncrypted = true;
      locked = false;
    }
  }

  return {
    backendId,
    backendLabel,
    isEncrypted,
    hasLegacyPlaintext: legacyPlaintextCount > 0,
    encryptedCount,
    legacyPlaintextCount,
    locked,
  };
}

export function migrateSecretRelayEncryption(
  relayPath: string,
  cryptoOpts: SecretRelayCryptoOptions = {}
): MigrateRelayResult {
  const backend = resolveSecretCryptoBackend(
    { ...cryptoOpts, requireEncryption: true },
    true
  );
  if (!backend.isEncrypted) {
    return {
      migratedCount: 0,
      alreadyEncryptedCount: 0,
      backendId: backend.id,
      blocked: true,
      error: "No OS keychain encryption backend is available to migrate the relay.",
    };
  }
  if (!fs.existsSync(relayPath)) {
    return { migratedCount: 0, alreadyEncryptedCount: 0, backendId: backend.id, blocked: false };
  }

  const beforeStatus = getSecretRelayEncryptionStatus(relayPath, cryptoOpts);
  const relay = readSecretRelayFile(relayPath, cryptoOpts);
  const expectedTotal = beforeStatus.encryptedCount + beforeStatus.legacyPlaintextCount;
  if (Object.keys(relay.secrets).length < expectedTotal) {
    return {
      migratedCount: 0,
      alreadyEncryptedCount: beforeStatus.encryptedCount,
      backendId: backend.id,
      blocked: true,
      error: "One or more encrypted relay entries could not be unlocked; refusing to overwrite.",
    };
  }
  if (Object.keys(relay.secrets).length === 0) {
    return {
      migratedCount: 0,
      alreadyEncryptedCount: beforeStatus.encryptedCount,
      backendId: backend.id,
      blocked: false,
    };
  }

  relay.updatedAt = new Date().toISOString();
  writeSecretRelayFile(relayPath, relay, { ...cryptoOpts, customBackend: backend, requireEncryption: true });
  return {
    migratedCount: beforeStatus.legacyPlaintextCount,
    alreadyEncryptedCount: beforeStatus.encryptedCount,
    backendId: backend.id,
    blocked: false,
  };
}

export function pushSecretsToRelay(
  app: unknown,
  relayPath: string,
  sourceVaultPath: string,
  sourceVaultName: string,
  onlySecretIds?: string[],
  cryptoOpts: SecretRelayCryptoOptions = {}
): PushSecretsResult {
  if (!hasSecretStorage(app)) {
    return { pushedIds: [], skippedEmptyIds: [], unsupported: true };
  }
  const backend = resolveSecretCryptoBackend(cryptoOpts, true);
  if (backend.id === "unavailable") {
    return {
      pushedIds: [],
      skippedEmptyIds: [],
      unsupported: false,
      encryptionBlocked: true,
      backendId: backend.id,
      error: "OS keychain encryption backend is unavailable; refusing to write plaintext secrets.",
    };
  }

  const ss = (app as AppWithSecretStorage).secretStorage!;
  const allIds =
    onlySecretIds && onlySecretIds.length > 0 ? onlySecretIds : ss.listSecrets?.() || [];

  const relay = readSecretRelayFile(relayPath, { ...cryptoOpts, customBackend: backend });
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
      encryptionBackend: backend.id,
      syncedVaults: preservedSyncMap,
    };
    pushedIds.push(id);
  }

  if (pushedIds.length > 0) {
    relay.updatedAt = now;
    writeSecretRelayFile(relayPath, relay, { ...cryptoOpts, customBackend: backend });
  }

  return { pushedIds, skippedEmptyIds, unsupported: false, backendId: backend.id };
}

export function pullSecretsFromRelay(
  app: unknown,
  relayPath: string,
  targetVaultPath: string,
  options: { onlySecretIds?: string[]; overwriteExisting?: boolean; cryptoOpts?: SecretRelayCryptoOptions } = {}
): PullSecretsResult {
  if (!hasSecretStorage(app)) {
    return {
      pulledIds: [],
      alreadySyncedIds: [],
      skippedExistingIds: [],
      unsupported: true,
    };
  }
  const cOpts = options.cryptoOpts || {};
  const ss = (app as AppWithSecretStorage).secretStorage!;
  const relay = readSecretRelayFile(relayPath, cOpts);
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
    const writeBackend = resolveSecretCryptoBackend(cOpts, false);
    if (writeBackend.id !== "unavailable") {
      const latest = readSecretRelayFile(relayPath, cOpts);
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
        writeSecretRelayFile(relayPath, latest, { ...cOpts, customBackend: writeBackend });
      }
    }
  }

  return {
    pulledIds,
    alreadySyncedIds,
    skippedExistingIds,
    unsupported: false,
  };
}

export function removeSecretFromRelay(
  relayPath: string,
  secretId: string,
  cryptoOpts: SecretRelayCryptoOptions = {}
): boolean {
  const relay = readSecretRelayFile(relayPath, cryptoOpts);
  if (!relay.secrets[secretId]) return false;
  delete relay.secrets[secretId];
  if (Object.keys(relay.secrets).length === 0) {
    wipeSecretRelayFile(relayPath);
  } else {
    relay.updatedAt = new Date().toISOString();
    writeSecretRelayFile(relayPath, relay, cryptoOpts);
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
  relayPath: string,
  cryptoOpts: SecretRelayCryptoOptions = {}
): SecretMatrixRow[] {
  const localSecrets = listLocalVaultSecrets(app);
  const localById = new Map<string, LocalVaultSecretMeta>();
  for (const item of localSecrets) {
    localById.set(item.id, item);
  }

  const relay = readSecretRelayFile(relayPath, cryptoOpts);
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
