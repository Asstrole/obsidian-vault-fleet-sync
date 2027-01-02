import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { createRequire } from "node:module";
import esbuild from "esbuild";

const require = createRequire(import.meta.url);

const tmpBuildDir = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-v2-build-"));
after(() => {
  fs.rmSync(tmpBuildDir, { recursive: true, force: true });
});

await esbuild.build({
  entryPoints: [
    "src/inheritance.ts",
    "src/suiteSync.ts",
    "src/profileBlueprint.ts",
    "src/secretRelay.ts",
    "src/syncEngine.ts",
    "src/autoSyncEngine.ts",
    "src/vaultRegistry.ts",
  ],
  outdir: tmpBuildDir,
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "es2021",
});

const {
  createDefaultGlobalPolicy,
  isItemExcludedForVault,
  resolveEffectiveVaultPolicy,
  sanitizeGlobalPolicy,
} = require(path.join(tmpBuildDir, "inheritance.js"));
const {
  SUITE_ASSET_CHANNELS,
  executeSuiteAssetSync,
  extractPortableSuiteConfig,
  isSafeRelativeBasePath,
  mergePortableSuiteConfigIntoVault,
  planSuiteAssetSync,
  sanitizePortableFrontmatterMap,
  sanitizePortableUvLens,
  scanFleetSuiteAssets,
} = require(path.join(tmpBuildDir, "suiteSync.js"));
const {
  applyBlueprintToVault,
  exportVaultProfileBlueprint,
  getStarterProfileBlueprints,
  parseAndValidateProfileBlueprint,
  planBlueprintApply,
} = require(path.join(tmpBuildDir, "profileBlueprint.js"));
const {
  buildSecretMatrixRows,
  getSecretRelayEncryptionStatus,
  migrateSecretRelayEncryption,
  pullSecretsFromRelay,
  pushSecretsToRelay,
  readSecretRelayFile,
  resolveSecretCryptoBackend,
  writeSecretRelayFile,
} = require(path.join(tmpBuildDir, "secretRelay.js"));
const {
  SyncEngine,
  atomicWriteFile,
  compareVersions,
  hashDirectoryCode,
  scrubSecretsFromJson,
} = require(path.join(tmpBuildDir, "syncEngine.js"));
const { planAutoSyncActions } = require(path.join(tmpBuildDir, "autoSyncEngine.js"));
const { VaultRegistry } = require(path.join(tmpBuildDir, "vaultRegistry.js"));

function createMockVault(rootDir, name, opts = {}) {
  const vDir = path.join(rootDir, name);
  const obsDir = path.join(vDir, ".obsidian");
  fs.mkdirSync(path.join(obsDir, "plugins"), { recursive: true });
  fs.mkdirSync(path.join(obsDir, "snippets"), { recursive: true });
  fs.mkdirSync(path.join(obsDir, "themes"), { recursive: true });

  fs.writeFileSync(
    path.join(obsDir, "community-plugins.json"),
    JSON.stringify(opts.enabledPlugins || [], null, 2)
  );
  fs.writeFileSync(
    path.join(obsDir, "appearance.json"),
    JSON.stringify(
      { enabledCssSnippets: opts.enabledSnippets || [], cssTheme: opts.activeTheme || "" },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(obsDir, "core-plugins.json"),
    JSON.stringify(opts.corePlugins || { backlink: true }, null, 2)
  );
  if (opts.hotkeys) {
    fs.writeFileSync(path.join(obsDir, "hotkeys.json"), JSON.stringify(opts.hotkeys, null, 2));
  }

  for (const p of opts.plugins || []) {
    const pDir = path.join(obsDir, "plugins", p.id);
    fs.mkdirSync(pDir, { recursive: true });
    fs.writeFileSync(
      path.join(pDir, "manifest.json"),
      JSON.stringify({ id: p.id, name: p.name || p.id, version: p.version || "1.0.0", author: "Tester" })
    );
    fs.writeFileSync(path.join(pDir, "main.js"), p.code || "module.exports = {};");
    if (p.data) {
      fs.writeFileSync(path.join(pDir, "data.json"), JSON.stringify(p.data, null, 2));
    }
    if (p.extraFiles) {
      for (const [fName, content] of Object.entries(p.extraFiles)) {
        fs.writeFileSync(path.join(pDir, fName), content);
      }
    }
  }

  for (const s of opts.snippets || []) {
    fs.writeFileSync(path.join(obsDir, "snippets", `${s.name}.css`), s.css);
  }

  for (const b of opts.bases || []) {
    const dst = path.join(vDir, b.rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, b.content);
  }
  if (opts.frontmatterMap) {
    fs.writeFileSync(
      path.join(obsDir, "aporia-frontmatter-map.json"),
      JSON.stringify(opts.frontmatterMap, null, 2)
    );
  }
  if (opts.uvLens) {
    fs.writeFileSync(
      path.join(obsDir, "aporia-uv-lens.json"),
      JSON.stringify(opts.uvLens, null, 2)
    );
  }

  return vDir;
}

function setupFleet(sandbox, vaults) {
  const obsJson = path.join(sandbox, "obsidian.json");
  const map = {};
  vaults.forEach((vPath, i) => {
    map[`v${i + 1}`] = { path: vPath, open: i === 0 };
  });
  fs.writeFileSync(obsJson, JSON.stringify({ vaults: map }));
  const registry = new VaultRegistry({
    currentVaultPath: vaults[0],
    customObsidianJsonPaths: [obsJson],
    customSharedStatePath: path.join(sandbox, "vault-fleet-sync.json"),
  });
  const state = registry.loadState();
  const engine = new SyncEngine(registry);
  return { registry, state, engine };
}

test("v2.0 inheritance precedence and isolatedVault shield across syncEngine and autoSyncEngine", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-v2-inherit-"));
  try {
    const alpha = createMockVault(sandbox, "Alpha", {
      enabledPlugins: ["global-ex", "role-ex", "pinned-back", "vault-wins", "allowed-plug"],
      plugins: [
        { id: "global-ex", version: "1.0.0" },
        { id: "role-ex", version: "1.0.0" },
        { id: "pinned-back", version: "1.0.0" },
        { id: "vault-wins", version: "1.0.0" },
        { id: "allowed-plug", version: "1.0.0" },
      ],
    });
    const beta = createMockVault(sandbox, "Beta");
    const isolated = createMockVault(sandbox, "Isolated");

    const { state, engine } = setupFleet(sandbox, [alpha, beta, isolated]);
    assert.equal(state.schemaVersion, 2);
    assert.equal(state.secretSync.requireEncryption, true);
    assert.equal(state.secretSync.preferredBackend, "auto");

    const normA = fs.realpathSync(alpha);
    const normB = fs.realpathSync(beta);
    const normI = fs.realpathSync(isolated);

    const gp = createDefaultGlobalPolicy();
    gp.defaultExcludedPlugins = ["global-ex", "pinned-back", "vault-wins"];
    gp.rolePresets.lite.excludedPlugins = ["role-ex"];
    state.globalPolicy = sanitizeGlobalPolicy(gp);

    const betaCfg = state.vaults[normB];
    betaCfg.profile = "lite";
    betaCfg.pinnedIncludes = { plugins: ["pinned-back", "vault-wins"] };
    // Per-vault exclusion ALWAYS wins even if pinnedIncludes lists the same ID.
    betaCfg.excludedPlugins = ["vault-wins"];

    const eff = resolveEffectiveVaultPolicy(state, betaCfg);
    assert.equal(eff.pluginOrigin["global-ex"], "global");
    assert.equal(eff.pluginOrigin["role-ex"], "role");
    assert.equal(eff.pluginOrigin["pinned-back"], undefined);
    assert.equal(eff.pluginOrigin["vault-wins"], "vault");
    assert.equal(eff.inheritedCount, 2);
    assert.equal(eff.vaultOnlyCount, 1);
    assert.equal(isItemExcludedForVault(state, betaCfg, "plugin", "allowed-plug"), false);
    assert.equal(isItemExcludedForVault(state, betaCfg, "plugin", "vault-wins"), true);

    // inheritGlobalPolicy: false drops global defaults while keeping role & vault rules
    betaCfg.inheritGlobalPolicy = false;
    const effNoGlobal = resolveEffectiveVaultPolicy(state, betaCfg);
    assert.equal(effNoGlobal.pluginOrigin["global-ex"], undefined);
    assert.equal(effNoGlobal.pluginOrigin["role-ex"], "role");
    assert.equal(effNoGlobal.pluginOrigin["vault-wins"], "vault");
    betaCfg.inheritGlobalPolicy = true;

    // Isolated shield blocks bulk sync, single-item, toggle, uninstall, AND auto-sync
    state.vaults[normI].isolatedVault = true;
    const bulkPlan = engine.buildBulkSyncPlan(state, normA);
    const targetedVaults = new Set(bulkPlan.actions.map((a) => a.targetVaultPath));
    assert.equal(targetedVaults.has(normI), false, "isolated vault never targeted by bulk sync");
    const betaPluginIds = bulkPlan.actions
      .filter((a) => a.targetVaultPath === normB && a.category === "plugin")
      .map((a) => a.itemId)
      .sort();
    assert.deepEqual(betaPluginIds, ["allowed-plug", "pinned-back"]);
    assert.equal(bulkPlan.skippedExcludedCount >= 4, true);

    assert.equal(
      engine.buildSingleItemActions(state, "plugin", "allowed-plug", normA, [normI], true).length,
      0
    );
    assert.equal(
      engine.buildBulkToggleActions(state, "plugin", "allowed-plug", [normI], true).length,
      0
    );
    assert.equal(
      engine.buildUninstallActions(state, "plugin", "allowed-plug", [normI]).length,
      0
    );

    state.autoSync.enabled = true;
    const snap = engine.buildFleetSnapshot(state);
    assert.deepEqual(planAutoSyncActions(snap, state, normI), [], "isolated trigger blocked");
    const autoFromA = planAutoSyncActions(snap, state, normA);
    assert.equal(autoFromA.some((a) => a.targetVaultPath === normI), false, "isolated target blocked");
    assert.equal(
      autoFromA.some((a) => a.targetVaultPath === normB && a.itemId === "global-ex"),
      false,
      "inherited exclusion honored by auto-sync"
    );
    assert.equal(
      autoFromA.some((a) => a.targetVaultPath === normB && a.itemId === "pinned-back"),
      true,
      "pinnedInclude overrides global exclusion in auto-sync"
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("v2.0 suiteSync handles 7 whitelisted channels, rollback backups, isolation, and preserves secrets", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-v2-suite-"));
  try {
    assert.equal(SUITE_ASSET_CHANNELS.length, 7);
    const alpha = createMockVault(sandbox, "Alpha", {
      plugins: [
        {
          id: "taxonomy-notetaker",
          data: {
            slots: [{ id: "1", color: "#ef4444" }],
            activePalettePreset: "doctoral",
            palettePresets: { doctoral: { label: "Doctoral" } },
            unrelatedApiKey: "SRC-SECRET-DO-NOT-SYNC",
          },
        },
        {
          id: "taxonomy-pdf-triage",
          data: {
            researchProfiles: [{ id: "obj-1", title: "Cognition" }],
            savedPacks: [{ id: "pack-1", name: "Core" }],
            activeStudyPackId: "pack-1",
            geminiApiKey: "SRC-GEMINI-SECRET",
            runLedger: [{ id: "src-ledger" }],
          },
        },
        {
          id: "taxonomy-zotero-sync",
          data: {
            importTemplates: [{ id: "tpl-1", name: "Aporia Atelier Suite" }],
            activeImportTemplateId: "tpl-1",
            zoteroApiKey: "SRC-ZOT-SECRET",
          },
          extraFiles: {
            "local-annotations.json": JSON.stringify({ srcOnly: true }),
          },
        },
        {
          id: "atelier-organon",
          data: {
            customBlueprints: [{ id: "bp-1", name: "Cluster" }],
            activeBlueprintPack: "default",
            openaiApiKey: "SRC-OPENAI-SECRET",
            localVocabPath: "/mock/private/vocab",
          },
        },
      ],
      bases: [
        { rel: "Literature.base", content: "views:\n  - type: table\n" },
        { rel: "_Triage_Reports/Triage.base", content: "views:\n  - type: cards\n" },
        { rel: "_Constellation_Exports/Synthesis_Matrix.base", content: "views:\n  - type: taxonomy-synthesis-matrix\n" },
      ],
      frontmatterMap: {
        schema: "aa-frontmatter-map-v1",
        preset: "custom",
        keys: { citekey: "citation_key", zoteroKey: "zotero_item_key" },
      },
      uvLens: {
        schema: "aporia-uv-lens-v1",
        uvEnabled: true,
        channels: { query: true, study: true, methods: false, imrad: true },
        channelColors: { query: "emerald", study: "violet", methods: "amber", imrad: "sky" },
        dimStrength: "deep",
        customTerms: ["provenance cue", { label: "indexicality", channel: "study" }],
      },
    });

    const beta = createMockVault(sandbox, "Beta", {
      plugins: [
        {
          id: "taxonomy-pdf-triage",
          data: {
            geminiApiKey: "BETA-KEEP-ME",
            runLedger: [{ id: "beta-ledger-keep" }],
          },
        },
        {
          id: "taxonomy-zotero-sync",
          data: {
            zoteroApiKey: "BETA-ZOT-KEEP",
          },
          extraFiles: {
            "local-annotations.json": JSON.stringify({ betaKeep: true }),
          },
        },
      ],
    });

    const isolated = createMockVault(sandbox, "Isolated");
    const { state, engine } = setupFleet(sandbox, [alpha, beta, isolated]);
    const normA = fs.realpathSync(alpha);
    const normB = fs.realpathSync(beta);
    const normI = fs.realpathSync(isolated);
    state.vaults[normI].isolatedVault = true;

    const extracted = extractPortableSuiteConfig(normA);
    assert.ok(extracted.palettes);
    assert.ok(extracted.objectives);
    assert.ok(extracted.templates);
    assert.ok(extracted.blueprints);
    assert.ok(extracted.bases);
    const serialized = JSON.stringify(extracted);
    assert.equal(serialized.includes("SRC-GEMINI-SECRET"), false);
    assert.equal(serialized.includes("SRC-ZOT-SECRET"), false);
    assert.equal(serialized.includes("SRC-OPENAI-SECRET"), false);
    assert.equal(serialized.includes("src-ledger"), false);
    assert.equal(serialized.includes("/mock/private/vocab"), false);

    // Path traversal & oversized .base rejection
    const mergeBad = mergePortableSuiteConfigIntoVault(
      {
        bases: {
          "../evil.base": "bad",
          "other/sub.base": "bad",
          "huge.base": "x".repeat(520 * 1024),
        },
      },
      normB,
      ".obsidian"
    );
    assert.equal(mergeBad.mergedChannels.length, 0);
    assert.equal(fs.existsSync(path.join(sandbox, "evil.base")), false);

    const snap = engine.buildFleetSnapshot(state);
    const rows = scanFleetSuiteAssets(snap.vaults);
    assert.equal(rows.length, 7);
    assert.ok(rows.every((r) => r.hasDrift));

    const srcV = snap.vaults.find((v) => v.config.path === normA);
    const targets = snap.vaults.filter((v) => v.config.path !== normA);
    const allChannelIds = SUITE_ASSET_CHANNELS.map((c) => c.id);
    const plan = planSuiteAssetSync(
      srcV,
      targets,
      allChannelIds,
      state
    );
    assert.equal(plan.skippedIsolatedCount, 1);
    assert.equal(plan.actions.length, 7);

    const execRes = executeSuiteAssetSync(plan, engine, state);
    assert.equal(execRes.appliedCount, 7);
    assert.equal(execRes.backups.length, 1);

    const betaTriage = JSON.parse(
      fs.readFileSync(path.join(normB, ".obsidian/plugins/taxonomy-pdf-triage/data.json"), "utf8")
    );
    assert.equal(betaTriage.geminiApiKey, "BETA-KEEP-ME");
    assert.deepEqual(betaTriage.runLedger, [{ id: "beta-ledger-keep" }]);
    assert.equal(betaTriage.researchProfiles.length, 1);

    const betaZd = JSON.parse(
      fs.readFileSync(path.join(normB, ".obsidian/plugins/taxonomy-zotero-sync/data.json"), "utf8")
    );
    assert.equal(betaZd.zoteroApiKey, "BETA-ZOT-KEEP");
    assert.equal(betaZd.importTemplates.length, 1);

    const betaLocalAnn = JSON.parse(
      fs.readFileSync(
        path.join(normB, ".obsidian/plugins/taxonomy-zotero-sync/local-annotations.json"),
        "utf8"
      )
    );
    assert.deepEqual(betaLocalAnn, { betaKeep: true });
    assert.equal(fs.existsSync(path.join(normB, "Literature.base")), true);
    assert.equal(fs.existsSync(path.join(normB, "_Triage_Reports/Triage.base")), true);
    assert.equal(fs.existsSync(path.join(normB, "_Constellation_Exports/Synthesis_Matrix.base")), true);
    assert.equal(fs.existsSync(path.join(normB, ".obsidian/aporia-frontmatter-map.json")), true);
    assert.equal(fs.existsSync(path.join(normB, ".obsidian/aporia-uv-lens.json")), true);
    assert.equal(fs.existsSync(path.join(normI, "Literature.base")), false);

    // Re-plan shows zero drift for Beta across all 7 channels
    const replan = planSuiteAssetSync(
      srcV,
      targets,
      allChannelIds,
      state
    );
    assert.equal(replan.actions.length, 0);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("v2.0 profileBlueprint exports cleanly, rejects unsafe inputs, previews, applies with rollback, and honors isolation", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-v2-bp-"));
  try {
    const src = createMockVault(sandbox, "Source", {
      enabledPlugins: ["sample-plug"],
      plugins: [
        {
          id: "sample-plug",
          version: "1.2.0",
          data: { apiKey: "TOP-SECRET-KEY", theme: "dark" },
        },
      ],
      enabledSnippets: ["clean-notes"],
      snippets: [{ name: "clean-notes", css: ".note { line-height: 1.6; }" }],
      corePlugins: { backlink: true, canvas: false },
      hotkeys: { "app:reload": [{ modifiers: ["Mod"], key: "R" }] },
    });
    const tgt = createMockVault(sandbox, "Target", {
      corePlugins: { backlink: false },
    });
    const iso = createMockVault(sandbox, "Iso");
    const { state, engine } = setupFleet(sandbox, [src, tgt, iso]);
    const normS = fs.realpathSync(src);
    const normT = fs.realpathSync(tgt);
    const normI = fs.realpathSync(iso);
    state.vaults[normI].isolatedVault = true;

    const exported = exportVaultProfileBlueprint(normS, {
      name: "Scholarly starter",
      description: "Clean test profile",
      roleProfile: "lite",
    });
    assert.equal(exported.blueprint.format, "aporia-fleet-profile-v1");
    assert.equal(exported.json.includes(normS), false, "zero absolute paths in blueprint");
    assert.equal(exported.json.includes("TOP-SECRET-KEY"), false, "zero secrets in blueprint");

    // Starters all validate & never contain "Asstrole"
    const starters = getStarterProfileBlueprints();
    assert.equal(starters.length, 3);
    for (const st of starters) {
      const check = parseAndValidateProfileBlueprint(JSON.stringify(st));
      assert.equal(check.ok, true);
      assert.equal(/asstrole/i.test(JSON.stringify(st)), false);
    }

    // Security rejections
    assert.equal(parseAndValidateProfileBlueprint("{bad").ok, false);
    assert.equal(
      parseAndValidateProfileBlueprint(
        JSON.stringify({ format: "wrong", schemaVersion: 1, name: "X" })
      ).ok,
      false
    );
    assert.equal(
      parseAndValidateProfileBlueprint(
        JSON.stringify({
          ...exported.blueprint,
          plugins: { installedIds: ["../escape"], enabledIds: [] },
        })
      ).ok,
      false
    );
    assert.equal(
      parseAndValidateProfileBlueprint(
        '{"format":"aporia-fleet-profile-v1","schemaVersion":1,"name":"Evil","snippets":{"files":{"__proto__":"x"},"enabledNames":[]}}'
      ).ok,
      false
    );

    const parsed = parseAndValidateProfileBlueprint(exported.json);
    assert.equal(parsed.ok, true);

    // Isolated vault blocked
    const isoRes = applyBlueprintToVault(
      parsed.blueprint,
      normI,
      state.vaults[normI],
      state,
      engine,
      { sourceVaultPathForPluginInstall: normS }
    );
    assert.equal(isoRes.appliedCount, 0);
    assert.equal(isoRes.backup, null);

    // Target vault gets plugin installed, snippet written, core updated, hotkey added, rollback saved
    const plan = planBlueprintApply(
      parsed.blueprint,
      normT,
      state.vaults[normT],
      state,
      { sourceVaultPathForPluginInstall: normS }
    );
    assert.deepEqual(plan.pluginsToEnable, ["sample-plug"]);
    assert.deepEqual(plan.snippetsToWrite, ["clean-notes"]);
    assert.deepEqual(plan.corePluginChanges, ["backlink", "canvas"]);
    assert.deepEqual(plan.hotkeyChanges, ["app:reload"]);

    const applyRes = applyBlueprintToVault(
      parsed.blueprint,
      normT,
      state.vaults[normT],
      state,
      engine,
      { sourceVaultPathForPluginInstall: normS }
    );
    assert.ok(applyRes.backup);
    assert.equal(applyRes.appliedCount >= 5, true);
    assert.equal(
      fs.existsSync(path.join(normT, ".obsidian/plugins/sample-plug/manifest.json")),
      true
    );
    assert.equal(
      fs.existsSync(path.join(normT, ".obsidian/snippets/clean-notes.css")),
      true
    );
    const coreAfter = JSON.parse(fs.readFileSync(path.join(normT, ".obsidian/core-plugins.json"), "utf8"));
    assert.equal(coreAfter.backlink, true);
    assert.equal(coreAfter.canvas, false);

    // Rollback restores original core-plugins.json and removes newly added plugin/snippet
    engine.restoreVaultBackup(normT, applyRes.backup.backupId);
    const coreRestored = JSON.parse(fs.readFileSync(path.join(normT, ".obsidian/core-plugins.json"), "utf8"));
    assert.equal(coreRestored.backlink, false);
    assert.equal(
      fs.existsSync(path.join(normT, ".obsidian/plugins/sample-plug")),
      false
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("v2.0 encrypted secretRelay supports safeStorage, secret-tool AES-256-GCM, fail-closed, tamper rejection, and v1->v2 migration", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-v2-sec-"));
  try {
    const relaySafe = path.join(sandbox, "relay-safe.json");
    const relayGcm = path.join(sandbox, "relay-gcm.json");
    const relayMig = path.join(sandbox, "relay-mig.json");

    const makeMockApp = (initial = {}) => {
      const store = new Map(Object.entries(initial));
      return {
        secretStorage: {
          listSecrets: () => Array.from(store.keys()),
          getSecret: (id) => (store.has(id) ? store.get(id) : null),
          setSecret: (id, val) => store.set(id, val),
        },
      };
    };

    const xorKey = 0x5a;
    const mockSafeStorage = {
      isEncryptionAvailable: () => true,
      encryptString: (s) => Buffer.from(Buffer.from(s, "utf8").map((b) => b ^ xorKey)),
      decryptString: (buf) => Buffer.from(buf.map((b) => b ^ xorKey)).toString("utf8"),
    };

    let storedHex = null;
    const mockSecretTool = {
      lookup: () => storedHex,
      store: (hex) => {
        storedHex = hex;
        return true;
      },
    };

    // 1. Fail-closed when requireEncryption is true and no OS keychain backend is available
    const lockedBackend = resolveSecretCryptoBackend({
      preferredBackend: "auto",
      requireEncryption: true,
      electronSafeStorage: null,
      secretToolRunner: null,
    });
    assert.equal(lockedBackend.id, "unavailable");
    const lockedStatus = getSecretRelayEncryptionStatus(relaySafe, {
      preferredBackend: "auto",
      requireEncryption: true,
      electronSafeStorage: null,
      secretToolRunner: null,
    });
    assert.equal(lockedStatus.backendId, "unavailable");
    assert.equal(lockedStatus.isEncrypted, false);
    assert.equal(lockedStatus.locked, true);

    // First-run Linux secret-tool available before master key exists must report ready without calling store()
    const readyToolStatus = getSecretRelayEncryptionStatus(relaySafe, {
      preferredBackend: "auto",
      requireEncryption: true,
      electronSafeStorage: null,
      secretToolRunner: {
        isAvailable: () => true,
        lookup: () => null,
        store: () => {
          throw new Error("store() must not be called during status check");
        },
      },
    });
    assert.equal(readyToolStatus.backendId, "secret-tool-aes256gcm");
    assert.equal(readyToolStatus.isEncrypted, true);
    assert.equal(readyToolStatus.locked, false);
    const srcApp = makeMockApp({ "atelier-organon-key": "SUPER-SECRET-TOKEN-999" });
    const blockedPush = pushSecretsToRelay(srcApp, relaySafe, "/v/A", "A", undefined, {
      preferredBackend: "auto",
      requireEncryption: true,
      electronSafeStorage: null,
      secretToolRunner: null,
    });
    assert.equal(blockedPush.encryptionBlocked, true);
    assert.equal(fs.existsSync(relaySafe), false);
    assert.throws(() =>
      writeSecretRelayFile(
        relaySafe,
        { schemaVersion: 2, updatedAt: "", secrets: {} },
        { requireEncryption: true, electronSafeStorage: null, secretToolRunner: null }
      )
    );

    // 2. Tier 1: Electron safeStorage mock
    const safeOpts = {
      preferredBackend: "safeStorage",
      requireEncryption: true,
      electronSafeStorage: mockSafeStorage,
    };
    const safePush = pushSecretsToRelay(srcApp, relaySafe, "/v/A", "A", undefined, safeOpts);
    assert.equal(safePush.backendId, "safeStorage");
    const safeDiskRaw = fs.readFileSync(relaySafe, "utf8");
    assert.equal(safeDiskRaw.includes("SUPER-SECRET-TOKEN-999"), false);
    assert.ok(safeDiskRaw.includes("enc:v2:safeStorage:"));
    assert.equal(JSON.parse(safeDiskRaw).schemaVersion, 2);
    assert.equal("value" in JSON.parse(safeDiskRaw).secrets["atelier-organon-key"], false);
    if (process.platform !== "win32") {
      assert.equal(fs.statSync(relaySafe).mode & 0o777, 0o600);
    }
    const tgtSafe = makeMockApp();
    assert.deepEqual(
      pullSecretsFromRelay(tgtSafe, relaySafe, "/v/B", { cryptoOpts: safeOpts }).pulledIds,
      ["atelier-organon-key"]
    );
    assert.equal(tgtSafe.secretStorage.getSecret("atelier-organon-key"), "SUPER-SECRET-TOKEN-999");
    assert.equal("value" in (buildSecretMatrixRows(tgtSafe, relaySafe, safeOpts)[0].relayEntry || {}), false);

    // 3. Tier 2: Linux secret-tool mock + real Node AES-256-GCM + tamper rejection
    const gcmOpts = {
      preferredBackend: "secret-tool",
      requireEncryption: true,
      electronSafeStorage: null,
      secretToolRunner: mockSecretTool,
    };
    const gcmPush = pushSecretsToRelay(srcApp, relayGcm, "/v/A", "A", undefined, gcmOpts);
    assert.equal(gcmPush.backendId, "secret-tool-aes256gcm");
    assert.ok(storedHex && /^[0-9a-f]{64}$/.test(storedHex));
    const gcmDisk = JSON.parse(fs.readFileSync(relayGcm, "utf8"));
    assert.equal(gcmDisk.schemaVersion, 2);
    const encVal = gcmDisk.secrets["atelier-organon-key"].encryptedValue;
    assert.ok(encVal.startsWith("enc:v2:secret-tool-aes256gcm:"));
    assert.equal(fs.readFileSync(relayGcm, "utf8").includes("SUPER-SECRET-TOKEN-999"), false);

    const tgtGcm = makeMockApp();
    assert.equal(
      pullSecretsFromRelay(tgtGcm, relayGcm, "/v/B", { cryptoOpts: gcmOpts }).pulledIds.length,
      1
    );
    assert.equal(tgtGcm.secretStorage.getSecret("atelier-organon-key"), "SUPER-SECRET-TOKEN-999");

    // Wrong key must refuse migration rather than silently dropping unreadable entries
    const wrongRunner = {
      lookup: () => crypto.randomBytes(32).toString("hex"),
      store: () => true,
    };
    const blockedMig = migrateSecretRelayEncryption(relayGcm, {
      ...gcmOpts,
      secretToolRunner: wrongRunner,
    });
    assert.equal(blockedMig.blocked, true);

    // Tampered auth tag must fail decryption safely (skipped, not crashing)
    const parts = encVal.split(":");
    parts[4] = parts[4].slice(0, -2) + (parts[4].endsWith("00") ? "ff" : "00");
    gcmDisk.secrets["atelier-organon-key"].encryptedValue = parts.join(":");
    fs.writeFileSync(relayGcm, JSON.stringify(gcmDisk, null, 2));
    assert.equal(Object.keys(readSecretRelayFile(relayGcm, gcmOpts).secrets).length, 0);

    // 4. Transparent v1 -> v2 migration
    fs.writeFileSync(
      relayMig,
      JSON.stringify({
        schemaVersion: 1,
        updatedAt: "2026-01-01T00:00:00.000Z",
        secrets: {
          "legacy-key": {
            id: "legacy-key",
            value: "LEGACY-PLAINTEXT-VALUE",
            updatedAt: "2026-01-01T00:00:00.000Z",
            sourceVaultPath: "/v/A",
            sourceVaultName: "A",
            fingerprint: "abc",
            charLength: 22,
            syncedVaults: {},
          },
        },
      })
    );
    const stBefore = getSecretRelayEncryptionStatus(relayMig, gcmOpts);
    assert.equal(stBefore.hasLegacyPlaintext, true);
    assert.equal(stBefore.legacyPlaintextCount, 1);

    const migRes = migrateSecretRelayEncryption(relayMig, gcmOpts);
    assert.equal(migRes.blocked, false);
    assert.equal(migRes.migratedCount, 1);
    const migDiskRaw = fs.readFileSync(relayMig, "utf8");
    assert.equal(migDiskRaw.includes("LEGACY-PLAINTEXT-VALUE"), false);
    assert.equal(JSON.parse(migDiskRaw).schemaVersion, 2);
    assert.equal(
      readSecretRelayFile(relayMig, gcmOpts).secrets["legacy-key"].value,
      "LEGACY-PLAINTEXT-VALUE"
    );
    const stAfter = getSecretRelayEncryptionStatus(relayMig, gcmOpts);
    assert.equal(stAfter.hasLegacyPlaintext, false);
    assert.equal(stAfter.encryptedCount, 1);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("Audit #2 security hardening: secretRelay strips __proto__ keys and createTargetBackup rejects absolute/traversal paths", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-sec-hardening-"));
  try {
    const relayPath = path.join(sandbox, "relay.json");
    fs.writeFileSync(
      relayPath,
      '{"schemaVersion":1,"updatedAt":"2026-12-22T00:00:00Z","secrets":{"__proto__":{"id":"__proto__","value":"POLLUTED"},"constructor":{"id":"constructor","value":"POLLUTED"},"good-key":{"id":"good-key","value":"SAFE-VAL"}}}'
    );
    const parsed = readSecretRelayFile(relayPath, { requireEncryption: false, preferredBackend: "file-0600" });
    assert.equal(Object.prototype.hasOwnProperty.call(parsed.secrets, "__proto__"), false);
    assert.equal(Object.prototype.hasOwnProperty.call(parsed.secrets, "constructor"), false);
    assert.equal(parsed.secrets["good-key"].value, "SAFE-VAL");
    assert.equal(({}).value, undefined);

    const vaultDir = path.join(sandbox, "vault");
    fs.mkdirSync(path.join(vaultDir, ".obsidian"), { recursive: true });
    const registry = new VaultRegistry({
      currentVaultPath: vaultDir,
      customObsidianJsonPaths: [],
      customSharedStatePath: path.join(sandbox, "state.json"),
    });
    const engine = new SyncEngine(registry);
    const res = engine.createTargetBackup(vaultDir, "V", "S", "bad-paths", [
      { relativePath: "/etc/passwd", isDirectory: false },
      { relativePath: "../escape.json", isDirectory: false },
      { relativePath: "bad\0name.json", isDirectory: false },
    ]);
    assert.equal(res, null);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("W1-SK-14: parseAndValidateProfileBlueprint sniffs wrong file formats and malformed JSON without exposing raw V8 Unexpected token errors", () => {
  const cases = [
    ["   ", /Empty file or text/i],
    ["PK\u0003\u0004binaryzip", /binary ZIP archive/i],
    ["%PDF-1.7\n1 0 obj", /PDF document/i],
    ["---\naa_chronicle_schema: aa-study-chronicle-v1\n---\n<!-- AA_CHRONICLE_OVERALL -->", /Study Chronicle/i],
    ["---\nschema: tpt-methodology-pack-v1\n---\n# Pack", /Methodology \/ Study Pack/i],
    ['<?xml version="1.0"?><CodeBook xmlns="urn:QDA-XML:codebook:1.0"/>', /REFI-QDA XML/i],
    ["# Literature Note\n\nSome markdown prose.", /Markdown \(\.md\) note/i],
    ["{ broken json: ", /Malformed JSON payload/i],
    ["[]", /JSON array is not a Vault Fleet Profile Blueprint/i],
    [JSON.stringify({ schema: "tpt-palette-v1", slots: [] }), /9-Slot Taxonomy Palette/i],
    [JSON.stringify({ schema: "ao-blueprint-pack-v1", blueprints: [] }), /Atelier Organon Blueprint Pack/i],
    [JSON.stringify({ researchProfiles: [{ id: "obj1" }] }), /Research Objectives/i],
    [JSON.stringify({ schema: "aa-study-chronicle-v1", studies: {} }), /Study Chronicle store/i],
  ];

  for (const [input, expectedPattern] of cases) {
    const res = parseAndValidateProfileBlueprint(input);
    assert.equal(res.ok, false);
    assert.match(res.error, expectedPattern);
    assert.doesNotMatch(res.error, /Unexpected token/i);
  }
});

test("W2-FA-01: restoreVaultBackup, pruneOldBackups, plugin-data, and profileBlueprint suiteConfig block path traversal", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-w2-fa01-"));
  try {
    const src = createMockVault(sandbox, "Src", {
      enabledPlugins: ["plug-a"],
      plugins: [{ id: "plug-a", version: "1.0.0", data: { theme: "dark" } }],
    });
    const tgt = createMockVault(sandbox, "Tgt", {
      enabledPlugins: ["plug-a"],
      plugins: [{ id: "plug-a", version: "1.0.0", data: { theme: "light" } }],
    });
    const victimOutside = path.join(sandbox, "VictimOutside");
    fs.mkdirSync(victimOutside, { recursive: true });
    const victimFile = path.join(victimOutside, "precious.txt");
    fs.writeFileSync(victimFile, "DO-NOT-DELETE");

    const { state, engine } = setupFleet(sandbox, [src, tgt]);
    const obsTgt = path.join(tgt, ".obsidian");
    const backupsRoot = path.join(obsTgt, ".vault-fleet-backups");

    // 1. restoreVaultBackup blocks ../ in backupId
    assert.throws(() => engine.restoreVaultBackup(tgt, "../plugins"), /unsafe item name|Invalid backup/i);
    assert.throws(() => engine.restoreVaultBackup(tgt, "a/b"), /unsafe item name/i);
    assert.throws(() => engine.restoreVaultBackup(tgt, "bad\0id"), /unsafe item name/i);

    // 2. restoreVaultBackup blocks ../, absolute, and NUL in manifest entry.relativePath (both delete & overwrite modes)
    const maliciousBackupId = "2026-12-24T00-00-00-000Z-evil";
    const maliciousDir = path.join(backupsRoot, maliciousBackupId);
    fs.mkdirSync(path.join(maliciousDir, "files"), { recursive: true });
    fs.writeFileSync(
      path.join(maliciousDir, "backup-manifest.json"),
      JSON.stringify({
        backupId: maliciousBackupId,
        createdAt: "2026-12-24T00:00:00.000Z",
        sourceVaultName: "Src",
        targetVaultPath: tgt,
        targetVaultName: "Tgt",
        summary: "evil",
        entries: [
          { relativePath: "../../VictimOutside", existedBefore: false, isDirectory: true },
        ],
      })
    );
    assert.throws(() => engine.restoreVaultBackup(tgt, maliciousBackupId), /unsafe backup entry path/i);
    assert.equal(fs.existsSync(victimFile), true, "external directory must survive malicious restore");

    // Also test overwrite mode with absolute path and NUL byte
    fs.writeFileSync(
      path.join(maliciousDir, "backup-manifest.json"),
      JSON.stringify({
        backupId: maliciousBackupId,
        createdAt: "2026-12-24T00:00:00.000Z",
        sourceVaultName: "Src",
        targetVaultPath: tgt,
        targetVaultName: "Tgt",
        summary: "evil-abs",
        entries: [
          { relativePath: victimFile, existedBefore: true, isDirectory: false },
        ],
      })
    );
    assert.throws(() => engine.restoreVaultBackup(tgt, maliciousBackupId), /unsafe backup entry path/i);
    assert.equal(fs.readFileSync(victimFile, "utf8"), "DO-NOT-DELETE");

    // 3. listVaultBackups overwrites tampered manifest backupId from trusted directory name,
    //    so pruneOldBackups never deletes outside .vault-fleet-backups
    const tamperedDir = path.join(backupsRoot, "2020-01-01T00-00-00-000Z-old");
    fs.mkdirSync(path.join(tamperedDir, "files"), { recursive: true });
    fs.writeFileSync(
      path.join(tamperedDir, "backup-manifest.json"),
      JSON.stringify({
        backupId: "../../../VictimOutside",
        createdAt: "2020-01-01T00:00:00.000Z",
        sourceVaultName: "Src",
        targetVaultPath: tgt,
        targetVaultName: "Tgt",
        summary: "tampered",
        entries: [],
      })
    );
    const listed = engine.listVaultBackups(tgt);
    const oldEntry = listed.find((b) => b.createdAt === "2020-01-01T00:00:00.000Z");
    assert.ok(oldEntry);
    assert.equal(oldEntry.backupId, "2020-01-01T00-00-00-000Z-old");

    // Trigger pruning with maxBackups = 1; tampered old snapshot dir is removed, VictimOutside untouched
    engine.createTargetBackup(
      tgt,
      "Tgt",
      "Src",
      "fresh-backup",
      [{ relativePath: "community-plugins.json" }],
      1
    );
    assert.equal(fs.existsSync(victimFile), true, "pruneOldBackups must not follow tampered JSON backupId");
    assert.equal(fs.existsSync(tamperedDir), false, "old backup dir pruned by trusted dir name");

    // 4. plugin-data action traversal blocked in both createPreSyncBackup and applySingleAction
    const traversalExec = engine.executeActions(state, [
      {
        id: "plugin-data:evil",
        category: "plugin-data",
        operation: "update",
        itemId: "../../../VictimOutside",
        itemLabel: "Evil",
        sourceVaultPath: src,
        sourceVaultName: "Src",
        targetVaultPath: tgt,
        targetVaultName: "Tgt",
        fromDetail: "a",
        toDetail: "b",
        targetIsOpenWarning: false,
        selected: true,
      },
    ]);
    assert.equal(traversalExec.executedCount, 0);
    assert.equal(traversalExec.failedActions.length, 1);
    assert.match(traversalExec.failedActions[0].error, /unsafe item name/i);

    // 5. profileBlueprint parseAndValidateProfileBlueprint validates suiteConfig channels, plugin IDs, and .base paths
    const baseBp = {
      format: "aporia-fleet-profile-v1",
      schemaVersion: 1,
      name: "SuiteConfig Test",
      plugins: { installedIds: [], enabledIds: [] },
      snippets: { files: {}, enabledNames: [] },
      themes: { names: [], activeTheme: "" },
      corePlugins: {},
      hotkeys: {},
    };

    const badSuiteCases = [
      { ...baseBp, suiteConfig: { unknownChannel: {} } },
      { ...baseBp, suiteConfig: { palettes: { "../evil-plugin": { slots: [] } } } },
      { ...baseBp, suiteConfig: { objectives: { "foo/bar": { researchProfiles: [] } } } },
      { ...baseBp, suiteConfig: { templates: { "bad\0id": {} } } },
      { ...baseBp, suiteConfig: { blueprints: { _IRB_Key_Local_Only: {} } } },
      { ...baseBp, suiteConfig: { bases: { "../escape.base": "views: []" } } },
      { ...baseBp, suiteConfig: { bases: { "/etc/evil.base": "views: []" } } },
      { ...baseBp, suiteConfig: { bases: { "bad\0.base": "views: []" } } },
      { ...baseBp, suiteConfig: { bases: { ".obsidian/config.base": "views: []" } } },
      { ...baseBp, suiteConfig: { bases: { "_IRB_Key_Local_Only/secret.base": "views: []" } } },
      { ...baseBp, suiteConfig: { bases: { "not-a-base.md": "hello" } } },
    ];
    for (const bad of badSuiteCases) {
      const res = parseAndValidateProfileBlueprint(JSON.stringify(bad));
      assert.equal(res.ok, false, `Expected rejection for ${JSON.stringify(bad.suiteConfig)}`);
    }

    const goodSuite = parseAndValidateProfileBlueprint(
      JSON.stringify({
        ...baseBp,
        suiteConfig: {
          palettes: { "taxonomy-notetaker": { slots: [] } },
          bases: { "Literature.base": "views: []", "_Triage_Reports/Triage.base": "views: []" },
        },
      })
    );
    assert.equal(goodSuite.ok, true);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("W2-FA-15: scrubSecretsFromJson preserves non-empty target secret when source value is empty, null, or false", () => {
  const src = {
    theme: "dark",
    apiKey: "",
    openaiSecret: null,
    bearerToken: false,
    emptyEverywhereToken: "",
    nested: {
      geminiApiKey: "",
      pageSize: 25,
    },
  };
  const tgt = {
    theme: "light",
    apiKey: "sk-target-live-key",
    openaiSecret: "sec-target-live",
    bearerToken: "tok-target-live",
    emptyEverywhereToken: "",
    nested: {
      geminiApiKey: "AIza-target-live",
      pageSize: 10,
    },
  };

  const res = scrubSecretsFromJson(src, tgt);
  assert.equal(res.scrubbedData.theme, "dark");
  assert.equal(res.scrubbedData.apiKey, "sk-target-live-key");
  assert.equal(res.scrubbedData.openaiSecret, "sec-target-live");
  assert.equal(res.scrubbedData.bearerToken, "tok-target-live");
  assert.equal(res.scrubbedData.emptyEverywhereToken, "");
  assert.equal(res.scrubbedData.nested.geminiApiKey, "AIza-target-live");
  assert.equal(res.scrubbedData.nested.pageSize, 25);
  assert.deepEqual(
    res.scrubbedKeyPaths.sort(),
    ["apiKey", "bearerToken", "nested.geminiApiKey", "openaiSecret"].sort()
  );
});

test("W2-ZP-15: isolateStudyChroniclesPerVault yields zero false plugin-data drift after overwrite-scrubbed mirror sync", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-w2-zp15-"));
  try {
    const vaultA = createMockVault(sandbox, "VaultA", {
      enabledPlugins: ["taxonomy-pdf-triage"],
      plugins: [
        {
          id: "taxonomy-pdf-triage",
          version: "1.32.0",
          code: "// triage",
          data: {
            model: "gemini-2.5-pro",
            geminiApiKey: "SRC-KEY-DO-NOT-SYNC",
            studyChronicleStore: {
              activeStudyId: "study-vault-a",
              studies: { "study-vault-a": { title: "Vault A Study" } },
            },
          },
          extraFiles: {
            "chronicle-history.json": JSON.stringify({ vault: "A", runs: [1] }),
          },
        },
      ],
    });
    const vaultB = createMockVault(sandbox, "VaultB", {
      enabledPlugins: ["taxonomy-pdf-triage"],
      plugins: [
        {
          id: "taxonomy-pdf-triage",
          version: "1.32.0",
          code: "// triage",
          data: {
            model: "gemini-1.5-flash",
            geminiApiKey: "TGT-KEY-KEEP",
            studyChronicleStore: {
              activeStudyId: "study-vault-b",
              studies: { "study-vault-b": { title: "Vault B Study" } },
            },
          },
          extraFiles: {
            "chronicle-history.json": JSON.stringify({ vault: "B", runs: [2] }),
          },
        },
      ],
    });

    const { state, engine } = setupFleet(sandbox, [vaultA, vaultB]);
    state.syncCategories.dataJsonMode = "overwrite-scrubbed";
    state.syncCategories.isolateStudyChroniclesPerVault = true;

    const plan1 = engine.buildBulkSyncPlan(state, vaultA, [vaultB], { mode: "mirror" });
    const dataActs1 = plan1.actions.filter(
      (a) => a.category === "plugin-data" && a.itemId === "taxonomy-pdf-triage"
    );
    assert.equal(dataActs1.length, 1, "initial differing model setting must plan a plugin-data update");

    const exec1 = engine.executeActions(state, plan1.actions);
    assert.equal(exec1.failedActions.length, 0);

    const bDataAfter = JSON.parse(
      fs.readFileSync(
        path.join(vaultB, ".obsidian/plugins/taxonomy-pdf-triage/data.json"),
        "utf8"
      )
    );
    assert.equal(bDataAfter.model, "gemini-2.5-pro");
    assert.equal(bDataAfter.geminiApiKey, "TGT-KEY-KEEP");
    assert.equal(bDataAfter.studyChronicleStore.activeStudyId, "study-vault-b");

    // Re-plan immediately: must emit ZERO plugin-data drift for taxonomy-pdf-triage
    const plan2 = engine.buildBulkSyncPlan(state, vaultA, [vaultB], { mode: "mirror" });
    const dataActs2 = plan2.actions.filter(
      (a) => a.category === "plugin-data" && a.itemId === "taxonomy-pdf-triage"
    );
    assert.equal(
      dataActs2.length,
      0,
      "re-planning overwrite-scrubbed under isolateStudyChroniclesPerVault must report zero false drift"
    );

    // Turning isolation OFF must detect studyChronicleStore drift and sync it
    state.syncCategories.isolateStudyChroniclesPerVault = false;
    const plan3 = engine.buildBulkSyncPlan(state, vaultA, [vaultB], { mode: "mirror" });
    const dataActs3 = plan3.actions.filter(
      (a) => a.category === "plugin-data" && a.itemId === "taxonomy-pdf-triage"
    );
    assert.equal(dataActs3.length, 1, "disabling isolation must detect differing studyChronicleStore");
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("W2-FA-63: case-insensitive _irb_key_local_only and Pseudonyms.json ignore in hashing and plugin code sync", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-w2-fa63-"));
  try {
    const src = createMockVault(sandbox, "Src", {
      enabledPlugins: ["qda-plug"],
      plugins: [
        {
          id: "qda-plug",
          version: "2.0.0",
          code: "// v2",
        },
      ],
    });
    const tgt = createMockVault(sandbox, "Tgt", {
      enabledPlugins: ["qda-plug"],
      plugins: [
        {
          id: "qda-plug",
          version: "1.0.0",
          code: "// v1",
        },
      ],
    });

    const srcPlugDir = path.join(src, ".obsidian/plugins/qda-plug");
    const tgtPlugDir = path.join(tgt, ".obsidian/plugins/qda-plug");

    const baseHash = hashDirectoryCode(srcPlugDir).hash;
    // Mixed-case IRB folder and Pseudonyms.json in source must not affect code hash or get copied
    fs.mkdirSync(path.join(srcPlugDir, "_irb_key_local_only"), { recursive: true });
    fs.writeFileSync(path.join(srcPlugDir, "_irb_key_local_only/secret.json"), '{"real":"Jane"}');
    fs.writeFileSync(path.join(srcPlugDir, "Pseudonyms.json"), '{"real":"Jane"}');
    fs.writeFileSync(path.join(srcPlugDir, "DATA.JSON"), '{"secret":"nope"}');
    assert.equal(hashDirectoryCode(srcPlugDir).hash, baseHash);

    // Mixed-case IRB folder and Pseudonyms.json in target must never be pruned during plugin update
    fs.mkdirSync(path.join(tgtPlugDir, "_irb_key_local_only"), { recursive: true });
    fs.writeFileSync(path.join(tgtPlugDir, "_irb_key_local_only/keep.json"), '{"keep":true}');
    fs.writeFileSync(path.join(tgtPlugDir, "Pseudonyms.json"), '{"keep":true}');

    const { state, engine } = setupFleet(sandbox, [src, tgt]);
    const acts = engine.buildSingleItemActions(state, "plugin", "qda-plug", src, [tgt], false);
    assert.equal(acts.length, 1);
    const res = engine.executeActions(state, acts);
    assert.equal(res.failedActions.length, 0);

    assert.equal(
      fs.existsSync(path.join(tgtPlugDir, "_irb_key_local_only/secret.json")),
      false,
      "source _irb_key_local_only must never copy to target"
    );
    assert.equal(
      fs.existsSync(path.join(tgtPlugDir, "_irb_key_local_only/keep.json")),
      true,
      "target _irb_key_local_only must be preserved"
    );
    assert.equal(
      fs.readFileSync(path.join(tgtPlugDir, "Pseudonyms.json"), "utf8"),
      '{"keep":true}',
      "target Pseudonyms.json must be preserved"
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("W2-FA-75: pre-release compareVersions, atomicWriteFile temp cleanup, and recursive nested stale-file pruning", () => {
  // 1. Pre-release compareVersions: numeric dot segments & multi-dash pre-release strings
  assert.equal(compareVersions("1.0.0-beta.10", "1.0.0-beta.2"), 1);
  assert.equal(compareVersions("1.0.0-beta.2", "1.0.0-beta.10"), -1);
  assert.equal(compareVersions("1.0.0-alpha-2", "1.0.0-alpha-1"), 1);
  assert.equal(compareVersions("1.0.0-alpha-1", "1.0.0-alpha-2"), -1);
  assert.equal(compareVersions("1.0.0-rc.1-hotfix.10", "1.0.0-rc.1-hotfix.2"), 1);
  assert.equal(compareVersions("1.0.0-alpha.1", "1.0.0-alpha.beta"), -1);
  assert.equal(compareVersions("1.0.0-alpha", "1.0.0-alpha.1"), -1);
  assert.equal(compareVersions("1.0.0+build.1", "1.0.0+build.99"), 0);

  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-w2-fa75-"));
  try {
    // 2. atomicWriteFile unlinks .vfs-tmp-* when fs.renameSync fails (e.g., destPath is an existing directory)
    const dirCollision = path.join(sandbox, "existing-dir");
    fs.mkdirSync(dirCollision, { recursive: true });
    assert.throws(() => atomicWriteFile(dirCollision, "payload"));
    const leftovers = fs
      .readdirSync(sandbox)
      .filter((name) => name.includes(".vfs-tmp-"));
    assert.deepEqual(leftovers, [], "failed atomicWriteFile must not leave orphaned .vfs-tmp-* files");

    // 3. syncPluginDirectoryCode recursively prunes stale nested files in subdirectories
    const src = createMockVault(sandbox, "Src", {
      enabledPlugins: ["nested-plug"],
      plugins: [{ id: "nested-plug", version: "2.0.0", code: "// v2" }],
    });
    const tgt = createMockVault(sandbox, "Tgt", {
      enabledPlugins: ["nested-plug"],
      plugins: [{ id: "nested-plug", version: "1.0.0", code: "// v1" }],
    });

    const srcAssets = path.join(src, ".obsidian/plugins/nested-plug/assets/icons");
    const tgtAssets = path.join(tgt, ".obsidian/plugins/nested-plug/assets/icons");
    fs.mkdirSync(srcAssets, { recursive: true });
    fs.mkdirSync(tgtAssets, { recursive: true });
    fs.writeFileSync(path.join(srcAssets, "current.svg"), "<svg/>");
    fs.writeFileSync(path.join(tgtAssets, "current.svg"), "<svg/>");
    fs.writeFileSync(path.join(tgtAssets, "stale-old.svg"), "<svg>stale</svg>");

    const { state, engine } = setupFleet(sandbox, [src, tgt]);
    const acts = engine.buildSingleItemActions(state, "plugin", "nested-plug", src, [tgt], false);
    assert.equal(acts.length, 1);
    const execRes = engine.executeActions(state, acts);
    assert.equal(execRes.failedActions.length, 0);
    assert.equal(fs.existsSync(path.join(tgtAssets, "current.svg")), true);
    assert.equal(
      fs.existsSync(path.join(tgtAssets, "stale-old.svg")),
      false,
      "stale nested file inside assets/icons must be pruned"
    );
    // Re-planning must show zero code drift now
    assert.equal(
      engine.buildSingleItemActions(state, "plugin", "nested-plug", src, [tgt], false).length,
      0
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("unified header path-chip revealVaultPathInExplorer re-triggers flash-circle beacon on every repeat click", async () => {
  const { createRequire } = await import("node:module");
  const req = createRequire(import.meta.url);
  const pipeUi = req("../src/ui/pipeline-guide-ui.js");

  const bodyChildren = [];
  const makeEl = (rectObj) => {
    const classes = new Set();
    const props = new Map();
    const kids = [];
    const el = {
      isConnected: true,
      offsetWidth: 32,
      parentNode: null,
      ownerDocument: null,
      className: "",
      style: {
        setProperty(k, v) { props.set(k, String(v)); },
        getPropertyValue(k) { return props.get(k) || ""; },
      },
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains(c) { return classes.has(c); },
      },
      setAttribute() {},
      getAttribute() { return null; },
      appendChild(ch) { ch.parentNode = el; kids.push(ch); return ch; },
      removeChild(ch) {
        const i = kids.indexOf(ch);
        if (i >= 0) kids.splice(i, 1);
        ch.parentNode = null;
        return ch;
      },
      getBoundingClientRect() { return rectObj || { left: 40, top: 14, width: 28, height: 28 }; },
      scrollIntoView() {},
      querySelector() { return null; },
      querySelectorAll() { return []; },
      closest(sel) { return sel === ".aa-uhead" ? uheadEl : null; },
    };
    return el;
  };

  const uheadEl = makeEl({ left: 300, top: 12, width: 640, height: 50 });
  uheadEl.style.setProperty("--aa-uh-title-c", "#a78bfa");
  const chipEl = makeEl({ left: 360, top: 40, width: 120, height: 20 });
  const tabHeaderEl = makeEl({ left: 50, top: 10, width: 28, height: 28 });
  const containerEl = makeEl({ left: 0, top: 42, width: 240, height: 600 });

  const doc = {
    body: {
      classList: { contains: () => false },
      appendChild(ch) { ch.parentNode = doc.body; bodyChildren.push(ch); return ch; },
      removeChild(ch) {
        const i = bodyChildren.indexOf(ch);
        if (i >= 0) bodyChildren.splice(i, 1);
        ch.parentNode = null;
        return ch;
      },
      querySelectorAll(sel) {
        return sel.includes("aa-explorer-flash-beacon")
          ? bodyChildren.filter((c) => String(c.className || "").includes("aa-explorer-flash-beacon"))
          : [];
      },
    },
    defaultView: {
      innerWidth: 1920,
      innerHeight: 1080,
      focus() {},
      getComputedStyle(t) {
        return { getPropertyValue: (k) => (t && t.style ? t.style.getPropertyValue(k) : "") };
      },
    },
    createElement() {
      const n = makeEl();
      n.ownerDocument = doc;
      return n;
    },
    querySelectorAll(sel) { return doc.body.querySelectorAll(sel); },
    querySelector() { return null; },
  };
  uheadEl.ownerDocument = doc;
  chipEl.ownerDocument = doc;
  tabHeaderEl.ownerDocument = doc;
  containerEl.ownerDocument = doc;

  const feLeaf = {
    tabHeaderEl,
    view: { containerEl, fileItems: {}, revealInFolder() {} },
  };
  const app = {
    vault: {
      getName: () => "Dev",
      getRoot: () => ({ path: "/" }),
      getAbstractFileByPath: () => null,
    },
    workspace: {
      leftSplit: { collapsed: false },
      getLeavesOfType: (t) => (t === "file-explorer" ? [feLeaf] : []),
      revealLeaf: async () => {},
    },
  };

  try {
    await pipeUi.revealVaultPathInExplorer(app, "/", chipEl, { label: "Dev/.obsidian" });
    const b1 = doc.querySelectorAll(".aa-explorer-flash-beacon")[0];
    assert.ok(b1, "First click must mount flash-circle beacon");
    assert.equal(b1.style.getPropertyValue("--aa-exp-x"), "64px");
    assert.equal(b1.style.getPropertyValue("--aa-exp-y"), "24px");

    await pipeUi.revealVaultPathInExplorer(app, "/", chipEl, { label: "Dev/.obsidian" });
    const b2 = doc.querySelectorAll(".aa-explorer-flash-beacon")[0];
    assert.ok(b2, "Second click must mount flash-circle beacon again");
    assert.notEqual(b2, b1, "Second click must replace beacon with a fresh animated element");
    assert.equal(doc.querySelectorAll(".aa-explorer-flash-beacon").length, 1);
  } finally {
    if (typeof doc.__aaExplorerFlashCleanup === "function") doc.__aaExplorerFlashCleanup();
  }
});

test("I-8: _Constellation_Exports/*.base, aporia-frontmatter-map.json, and aporia-uv-lens.json fleet sync, sanitization, blueprint round-trip & rollback", () => {
  // 1. Strict .base relative path guard
  assert.equal(isSafeRelativeBasePath("Literature.base"), true);
  assert.equal(isSafeRelativeBasePath("_Triage_Reports/Triage.base"), true);
  assert.equal(isSafeRelativeBasePath("_Constellation_Exports/Synthesis_Matrix.base"), true);
  assert.equal(isSafeRelativeBasePath("_Constellation_Exports/Custom_Gaps_View.base"), true);

  for (const unsafeRel of [
    "",
    "/Synthesis_Matrix.base",
    "../Synthesis_Matrix.base",
    "_Constellation_Exports/../evil.base",
    "_Constellation_Exports/sub/nested.base",
    "_Constellation_Exports\\Synthesis_Matrix.base",
    "_Other_Dir/Matrix.base",
    ".obsidian/Matrix.base",
    "_IRB_Key_Local_Only/Matrix.base",
    "_Constellation_Exports/pseudonyms.json",
    "_Constellation_Exports/Matrix.md",
    "_Constellation_Exports/bad\0.base",
  ]) {
    assert.equal(isSafeRelativeBasePath(unsafeRel), false, `Must reject unsafe .base path: ${unsafeRel}`);
  }

  // 2. Sanitization of aporia-frontmatter-map.json & aporia-uv-lens.json
  const fakeSk = "sk-proj-" + "TransientSecretKey0123456789";
  const fakeAiza = "AIzaSy" + "GoogleSecretKey0123456789abcdef";
  const cleanFm = sanitizePortableFrontmatterMap({
    schema: "aa-frontmatter-map-v1",
    preset: "namespaced",
    updatedAtISO: "2027-01-02T17:00:00Z",
    keys: {
      citekey: "aporia_citekey",
      zoteroKey: "aporia_zotero_key",
      readingTier: "aporia_reading_tier",
      apiKey: "should_drop",
      badPath: "../evil",
      secretVal: fakeSk,
    },
  });
  assert.ok(cleanFm);
  assert.equal(cleanFm.preset, "namespaced");
  assert.equal(cleanFm.keys.citekey, "aporia_citekey");
  assert.equal(cleanFm.keys.zoteroKey, "aporia_zotero_key");
  assert.equal("apiKey" in cleanFm.keys, false);
  assert.equal("badPath" in cleanFm.keys, false);
  assert.equal("secretVal" in cleanFm.keys, false);

  const cleanUv = sanitizePortableUvLens({
    schema: "aporia-uv-lens-v1",
    updatedAtISO: "2027-01-02T17:00:00Z",
    uvEnabled: true,
    enabledChannels: ["query", "study", "imrad"],
    channelColors: {
      query: "rose",
      study: "#7c3aed",
      methods: "javascript:alert(1)",
      imrad: fakeAiza,
    },
    dimStrength: "subtle",
    customTerms: [
      "  authenticating adjuvant  ",
      { label: "verisimilitude", channel: "study" },
      fakeSk,
      { label: fakeAiza, channel: "study" },
    ],
    frontierQuery: "TRANSIENT_SESSION_QUERY_DO_NOT_SYNC",
    activeQuery: "TRANSIENT_ACTIVE_QUERY_DO_NOT_SYNC",
    apiToken: "DO_NOT_SYNC_TOKEN",
  });
  assert.ok(cleanUv);
  assert.equal(cleanUv.dimStrength, "subtle");
  assert.deepEqual(cleanUv.enabledChannels, {
    query: true,
    study: true,
    methods: false,
    imrad: true,
  });
  assert.deepEqual(cleanUv.channelColors, {
    query: "rose",
    study: "#7c3aed",
    methods: "amber",
    imrad: "sky",
  });
  assert.deepEqual(cleanUv.customTerms, [
    "authenticating adjuvant",
    { label: "verisimilitude", channel: "study" },
  ]);
  const uvSerialized = JSON.stringify(cleanUv);
  assert.equal(uvSerialized.includes("TRANSIENT_"), false);
  assert.equal(uvSerialized.includes("TransientSecretKey"), false);
  assert.equal(uvSerialized.includes("GoogleSecretKey"), false);
  assert.equal(uvSerialized.includes("DO_NOT_SYNC_TOKEN"), false);

  // 3. End-to-end fleet sync, blueprint round-trip, target local UV state preservation, and rollback
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-i8-"));
  try {
    const src = createMockVault(sandbox, "SrcVault", {
      bases: [
        {
          rel: "_Constellation_Exports/Synthesis_Matrix.base",
          content: "views:\n  - type: taxonomy-synthesis-matrix\n    name: 5-Lens Matrix\n",
        },
        {
          rel: "_Constellation_Exports/Gaps_Mavericks.base",
          content: "views:\n  - type: taxonomy-synthesis-matrix\n    name: Gaps\n",
        },
      ],
      frontmatterMap: {
        schema: "aa-frontmatter-map-v1",
        preset: "custom",
        keys: { citekey: "bib_key", thesis: "core_thesis" },
      },
      uvLens: {
        schema: "aporia-uv-lens-v1",
        uvEnabled: true,
        channels: { query: true, study: true, methods: true, imrad: false },
        channelColors: { query: "lime", study: "indigo", methods: "amber", imrad: "sky" },
        dimStrength: "deep",
        customTerms: ["skeuomorph", { label: "aporia", channel: "study" }, fakeSk],
        frontierQuery: "TRANSIENT_QUERY_MUST_DROP",
      },
    });
    const tgt = createMockVault(sandbox, "TgtVault", {
      frontmatterMap: {
        schema: "aa-frontmatter-map-v1",
        preset: "clean",
        keys: { citekey: "citekey" },
      },
      uvLens: {
        schema: "aporia-uv-lens-v1",
        uvEnabled: false,
        channels: { query: true, study: false, methods: true, imrad: true },
        channelColors: { query: "teal", study: "violet", methods: "amber", imrad: "sky" },
        dimStrength: "balanced",
        customTerms: ["old-term"],
        mutedTermIds: ["keep-muted-1"],
        termEdits: { old: "keep-local-edit" },
      },
    });

    const { state, engine } = setupFleet(sandbox, [src, tgt]);
    const snap = engine.buildFleetSnapshot(state);
    const srcV = snap.vaults.find((v) => v.config.path === fs.realpathSync(src));
    const tgtV = snap.vaults.find((v) => v.config.path === fs.realpathSync(tgt));

    const plan = planSuiteAssetSync(
      srcV,
      [tgtV],
      ["bases", "frontmatter-map", "uv-lens"],
      state
    );
    assert.equal(plan.actions.length, 3);

    const exec = executeSuiteAssetSync(plan, engine, state);
    assert.equal(exec.appliedCount, 3);
    assert.equal(exec.backups.length, 1);

    assert.equal(
      fs.existsSync(path.join(tgt, "_Constellation_Exports/Synthesis_Matrix.base")),
      true
    );
    assert.equal(
      fs.existsSync(path.join(tgt, "_Constellation_Exports/Gaps_Mavericks.base")),
      true
    );

    const tgtFm = JSON.parse(
      fs.readFileSync(path.join(tgt, ".obsidian/aporia-frontmatter-map.json"), "utf8")
    );
    assert.equal(tgtFm.keys.citekey, "bib_key");
    assert.equal(tgtFm.keys.thesis, "core_thesis");

    const tgtUvRaw = fs.readFileSync(path.join(tgt, ".obsidian/aporia-uv-lens.json"), "utf8");
    assert.equal(tgtUvRaw.includes("TRANSIENT_QUERY_MUST_DROP"), false);
    assert.equal(tgtUvRaw.includes("TransientSecretKey"), false);
    const tgtUv = JSON.parse(tgtUvRaw);
    assert.equal(tgtUv.channelColors.query, "lime");
    assert.equal(tgtUv.dimStrength, "deep");
    assert.equal(tgtUv.enabledChannels.imrad, false);
    assert.deepEqual(tgtUv.mutedTermIds, ["keep-muted-1"]);
    assert.deepEqual(tgtUv.termEdits, { old: "keep-local-edit" });

    // Zero drift immediately after sync
    const replan = planSuiteAssetSync(
      srcV,
      [tgtV],
      ["bases", "frontmatter-map", "uv-lens"],
      state
    );
    assert.equal(replan.actions.length, 0);

    // Blueprint export/validate round-trip carries _Constellation_Exports/*.base, frontmatter-map & uv-lens
    const bpOut = exportVaultProfileBlueprint(src, { name: "I-8 Blueprint" });
    assert.equal(bpOut.json.includes("TRANSIENT_QUERY_MUST_DROP"), false);
    const bpParsed = parseAndValidateProfileBlueprint(bpOut.json);
    assert.equal(bpParsed.ok, true);
    assert.ok(bpParsed.blueprint.suiteConfig.bases["_Constellation_Exports/Synthesis_Matrix.base"]);
    assert.equal(bpParsed.blueprint.suiteConfig["frontmatter-map"].keys.citekey, "bib_key");
    assert.equal(bpParsed.blueprint.suiteConfig["uv-lens"].channelColors.query, "lime");

    // Wrong-file sniffing for raw aporia-frontmatter-map.json & aporia-uv-lens.json
    assert.equal(
      parseAndValidateProfileBlueprint(JSON.stringify({ schema: "aa-frontmatter-map-v1", keys: {} })).ok,
      false
    );
    assert.equal(
      parseAndValidateProfileBlueprint(JSON.stringify({ schema: "aporia-uv-lens-v1", dimStrength: "deep" })).ok,
      false
    );

    // Rollback restores target's original aporia-frontmatter-map.json & aporia-uv-lens.json
    engine.restoreVaultBackup(tgt, exec.backups[0].backupId);
    const restoredFm = JSON.parse(
      fs.readFileSync(path.join(tgt, ".obsidian/aporia-frontmatter-map.json"), "utf8")
    );
    const restoredUv = JSON.parse(
      fs.readFileSync(path.join(tgt, ".obsidian/aporia-uv-lens.json"), "utf8")
    );
    assert.equal(restoredFm.keys.citekey, "citekey");
    assert.equal(restoredUv.channelColors.query, "teal");
    assert.equal(restoredUv.dimStrength, "balanced");

    // Pre-existing target .base file is snapshotted before overwrite (even on bases-only sync) and restored on rollback
    const targetBaseAbs = path.join(tgt, "_Constellation_Exports/Synthesis_Matrix.base");
    const customTargetBase = "views:\n  - type: taxonomy-synthesis-matrix\n    name: Target Custom Pre-Sync Matrix\n";
    fs.writeFileSync(targetBaseAbs, customTargetBase, "utf8");

    const basesOnlyPlan = planSuiteAssetSync(srcV, [tgtV], ["bases"], state);
    assert.equal(basesOnlyPlan.actions.length, 1);
    assert.equal(basesOnlyPlan.actions[0].channelId, "bases");

    const basesExec = executeSuiteAssetSync(basesOnlyPlan, engine, state);
    assert.equal(basesExec.appliedCount, 1);
    assert.equal(basesExec.backups.length, 1, "Pre-existing target .base overwrite must emit a backup snapshot");
    assert.ok(
      fs.readFileSync(targetBaseAbs, "utf8").includes("name: 5-Lens Matrix"),
      "Target .base file must be updated to source content"
    );

    engine.restoreVaultBackup(tgt, basesExec.backups[0].backupId);
    assert.equal(
      fs.readFileSync(targetBaseAbs, "utf8"),
      customTargetBase,
      "restoreVaultBackup must restore pre-existing target .base snapshot"
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});
