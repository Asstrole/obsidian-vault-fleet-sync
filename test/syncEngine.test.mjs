import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createRequire } from "node:module";
import esbuild from "esbuild";

const require = createRequire(import.meta.url);

const tmpBuildDir = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-test-build-"));

await esbuild.build({
  entryPoints: [
    "src/syncEngine.ts",
    "src/vaultRegistry.ts",
    "src/bentoBanners.ts",
    "src/secretRelay.ts",
  ],
  outdir: tmpBuildDir,
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "es2021",
});

const { SyncEngine, compareVersions, scrubSecretsFromJson } = require(
  path.join(tmpBuildDir, "syncEngine.js")
);
const { VaultRegistry } = require(path.join(tmpBuildDir, "vaultRegistry.js"));
const { FLEET_TAB_BANNERS, renderFleetTabBentoSVG } = require(
  path.join(tmpBuildDir, "bentoBanners.js")
);
const {
  buildSecretMatrixRows,
  computeVaultWatchDelayMs,
  hasSecretStorage,
  maskSecretSummary,
  pullSecretsFromRelay,
  pushSecretsToRelay,
  readSecretRelayFile,
  removeSecretFromRelay,
  wipeSecretRelayFile,
} = require(path.join(tmpBuildDir, "secretRelay.js"));

function createMockVault(rootDir, name, opts = {}) {
  const vDir = path.join(rootDir, name);
  const obsDir = path.join(vDir, ".obsidian");
  fs.mkdirSync(path.join(obsDir, "plugins"), { recursive: true });
  fs.mkdirSync(path.join(obsDir, "snippets"), { recursive: true });

  fs.writeFileSync(
    path.join(obsDir, "community-plugins.json"),
    JSON.stringify(opts.enabledPlugins || [], null, 2)
  );
  fs.writeFileSync(
    path.join(obsDir, "appearance.json"),
    JSON.stringify({ enabledCssSnippets: opts.enabledSnippets || [] }, null, 2)
  );
  fs.writeFileSync(
    path.join(obsDir, "core-plugins.json"),
    JSON.stringify(opts.corePlugins || { bases: true }, null, 2)
  );

  for (const p of opts.plugins || []) {
    const pDir = path.join(obsDir, "plugins", p.id);
    fs.mkdirSync(pDir, { recursive: true });
    fs.writeFileSync(
      path.join(pDir, "manifest.json"),
      JSON.stringify({
        id: p.id,
        name: p.name || p.id,
        version: p.version || "1.0.0",
        author: "Tester",
      })
    );
    fs.writeFileSync(path.join(pDir, "main.js"), p.code || "module.exports = {};");
    if (p.data) {
      fs.writeFileSync(path.join(pDir, "data.json"), JSON.stringify(p.data, null, 2));
    }
  }

  for (const s of opts.snippets || []) {
    fs.writeFileSync(path.join(obsDir, "snippets", `${s.name}.css`), s.css);
  }

  return vDir;
}

test("compareVersions handles semver and pre-releases accurately", () => {
  assert.equal(compareVersions("1.10.0", "1.2.0"), 1);
  assert.equal(compareVersions("1.0.2", "1.0.2"), 0);
  assert.equal(compareVersions("2.0.0", "2.0.0-beta.1"), 1);
  assert.equal(compareVersions("0.9.5", "1.0.0"), -1);
});

test("scrubSecretsFromJson scrubs sensitive keys and preserves existing target secrets", () => {
  const src = {
    theme: "dark",
    serviceApiKey: "key-source-secret",
    nested: {
      oauthToken: "tok-123",
      pageSize: 50,
    },
  };

  const resEmpty = scrubSecretsFromJson(src, undefined);
  assert.equal(resEmpty.scrubbedData.theme, "dark");
  assert.equal(resEmpty.scrubbedData.serviceApiKey, "");
  assert.equal(resEmpty.scrubbedData.nested.oauthToken, "");
  assert.equal(resEmpty.scrubbedData.nested.pageSize, 50);
  assert.deepEqual(resEmpty.scrubbedKeyPaths, ["serviceApiKey", "nested.oauthToken"]);

  const tgt = { serviceApiKey: "key-target-own" };
  const resMerge = scrubSecretsFromJson(src, tgt);
  assert.equal(resMerge.scrubbedData.serviceApiKey, "key-target-own");
  assert.equal(resMerge.scrubbedData.nested.oauthToken, "");
});

test("Full lifecycle: discovery, exclusions, sync, smart merge, and snapshot rollback", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-sandbox-"));
  try {
    const vaultA = createMockVault(sandbox, "Research", {
      enabledPlugins: ["bases-utilities", "citation-helper"],
      enabledSnippets: ["shared-callouts"],
      plugins: [
        {
          id: "bases-utilities",
          name: "Bases Utilities",
          version: "1.0.2",
          code: "console.log('bases v1.0.2');",
        },
        {
          id: "citation-helper",
          name: "Citation Helper",
          version: "1.2.0",
          code: "console.log('citations');",
        },
      ],
      snippets: [{ name: "shared-callouts", css: ".callout { border-radius: 8px; }" }],
    });

    const vaultB = createMockVault(sandbox, "Personal", {
      enabledPlugins: ["homepage"],
      enabledSnippets: ["personal-dashboard"],
      plugins: [
        { id: "homepage", name: "Homepage", version: "3.0.0", code: "// home" },
      ],
      snippets: [{ name: "personal-dashboard", css: ".home { color: green; }" }],
    });

    const obsJsonPath = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJsonPath,
      JSON.stringify({
        vaults: {
          v1: { path: vaultA, open: true },
          v2: { path: vaultB },
        },
      })
    );

    const sharedStatePath = path.join(sandbox, "vault-fleet-sync.json");
    const registry = new VaultRegistry({
      currentVaultPath: vaultA,
      customObsidianJsonPaths: [obsJsonPath],
      customSharedStatePath: sharedStatePath,
    });
    const engine = new SyncEngine(registry);
    const state = registry.loadState();

    const statuses = registry.getVaultStatuses(state);
    assert.equal(statuses.length, 2);

    const normB = fs.realpathSync(vaultB);
    state.vaults[normB].excludedPlugins = ["citation-helper"];
    registry.saveState(state);

    const plan = engine.buildBulkSyncPlan(state, vaultA);
    assert.equal(plan.skippedExcludedCount, 1);
    const actionIds = plan.actions.map((a) => `${a.category}:${a.itemId}`);
    assert.ok(actionIds.includes("plugin:bases-utilities"));
    assert.ok(actionIds.includes("snippet:shared-callouts"));
    assert.ok(!actionIds.includes("plugin:citation-helper"));

    const execRes = engine.executeActions(state, plan.actions);
    assert.equal(execRes.executedCount, 2);
    assert.equal(execRes.createdBackups.length, 1);

    const commB = JSON.parse(
      fs.readFileSync(path.join(vaultB, ".obsidian", "community-plugins.json"), "utf8")
    );
    assert.deepEqual(commB, ["homepage", "bases-utilities"]);

    const appB = JSON.parse(
      fs.readFileSync(path.join(vaultB, ".obsidian", "appearance.json"), "utf8")
    );
    assert.deepEqual(appB.enabledCssSnippets, [
      "personal-dashboard",
      "shared-callouts",
    ]);

    const backups = engine.listVaultBackups(vaultB);
    assert.equal(backups.length, 1);
    engine.restoreVaultBackup(vaultB, backups[0].backupId);

    const commBAfterRestore = JSON.parse(
      fs.readFileSync(path.join(vaultB, ".obsidian", "community-plugins.json"), "utf8")
    );
    assert.deepEqual(commBAfterRestore, ["homepage"]);
    assert.equal(
      fs.existsSync(path.join(vaultB, ".obsidian", "plugins", "bases-utilities")),
      false
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("secretRelay pushes, pulls, masks, respects overwrite policy, sets 0600, and wipes cleanly", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-secret-sandbox-"));
  try {
    const relayPath = path.join(sandbox, "vault-fleet-secrets.json");
    const makeMockApp = (initial = {}) => {
      const store = new Map(Object.entries(initial));
      return {
        secretStorage: {
          listSecrets: () => Array.from(store.keys()),
          getSecret: (id) => (store.has(id) ? store.get(id) : null),
          setSecret: (id, val) => {
            store.set(id, val);
          },
        },
        _store: store,
      };
    };

    const phdApp = makeMockApp({
      "taxonomy-pdf-triage-gemini": "AIzaSyMockKeyForTestingOnly1234567890",
      "taxonomy-pdf-triage-zotero": "ZoteroMockKey987654321",
    });
    const devApp = makeMockApp({});

    assert.equal(hasSecretStorage(phdApp), true);
    assert.equal(hasSecretStorage({}), false);

    // Push from PhD to local relay
    const pushRes = pushSecretsToRelay(phdApp, relayPath, "/vaults/PhD", "PhD");
    assert.equal(pushRes.unsupported, false);
    assert.deepEqual(pushRes.pushedIds.sort(), [
      "taxonomy-pdf-triage-gemini",
      "taxonomy-pdf-triage-zotero",
    ]);
    assert.equal(fs.existsSync(relayPath), true);
    if (process.platform !== "win32") {
      const mode = fs.statSync(relayPath).mode & 0o777;
      assert.equal(mode, 0o600);
    }

    // Matrix rows never expose plaintext secret values
    const devRowsBefore = buildSecretMatrixRows(devApp, relayPath);
    assert.equal(devRowsBefore.length, 2);
    assert.equal(devRowsBefore[0].needsPull, true);
    assert.equal("value" in (devRowsBefore[0].relayEntry || {}), false);
    assert.ok(
      maskSecretSummary(devRowsBefore[0].relayEntry.charLength).startsWith("••••••••")
    );

    // Pull missing into Dev
    const pullRes = pullSecretsFromRelay(devApp, relayPath, "/vaults/Dev");
    assert.deepEqual(pullRes.pulledIds.sort(), [
      "taxonomy-pdf-triage-gemini",
      "taxonomy-pdf-triage-zotero",
    ]);
    assert.equal(
      devApp.secretStorage.getSecret("taxonomy-pdf-triage-gemini"),
      "AIzaSyMockKeyForTestingOnly1234567890"
    );

    // Second pull detects identical fingerprints and skips redundant writes
    const pullAgain = pullSecretsFromRelay(devApp, relayPath, "/vaults/Dev");
    assert.equal(pullAgain.pulledIds.length, 0);
    assert.equal(pullAgain.alreadySyncedIds.length, 2);

    // Non-overwrite protects differing target values unless overwriteExisting is true
    devApp.secretStorage.setSecret("taxonomy-pdf-triage-gemini", "CustomDevOnlyKey");
    const pullSafe = pullSecretsFromRelay(devApp, relayPath, "/vaults/Dev", {
      overwriteExisting: false,
    });
    assert.deepEqual(pullSafe.skippedExistingIds, ["taxonomy-pdf-triage-gemini"]);
    assert.equal(
      devApp.secretStorage.getSecret("taxonomy-pdf-triage-gemini"),
      "CustomDevOnlyKey"
    );

    const pullForce = pullSecretsFromRelay(devApp, relayPath, "/vaults/Dev", {
      onlySecretIds: ["taxonomy-pdf-triage-gemini"],
      overwriteExisting: true,
    });
    assert.deepEqual(pullForce.pulledIds, ["taxonomy-pdf-triage-gemini"]);
    assert.equal(
      devApp.secretStorage.getSecret("taxonomy-pdf-triage-gemini"),
      "AIzaSyMockKeyForTestingOnly1234567890"
    );

    // Multi-vault pull preserves every vault's syncedVaults entry without clobbering
    const researchApp = makeMockApp({});
    const archiveApp = makeMockApp({});
    assert.equal(pullSecretsFromRelay(researchApp, relayPath, "/vaults/Research").pulledIds.length, 2);
    assert.equal(pullSecretsFromRelay(archiveApp, relayPath, "/vaults/Archive").pulledIds.length, 2);
    const afterMulti = readSecretRelayFile(relayPath);
    const syncedKeys = Object.keys(
      afterMulti.secrets["taxonomy-pdf-triage-gemini"].syncedVaults
    ).sort();
    assert.deepEqual(syncedKeys, [
      "/vaults/Archive",
      "/vaults/Dev",
      "/vaults/PhD",
      "/vaults/Research",
    ]);
    const delayA = computeVaultWatchDelayMs("/vaults/Dev");
    assert.ok(delayA >= 350 && delayA <= 1610);

    // Single remove + full wipe
    assert.equal(removeSecretFromRelay(relayPath, "taxonomy-pdf-triage-zotero"), true);
    assert.equal(buildSecretMatrixRows(makeMockApp({}), relayPath).length, 1);
    assert.equal(wipeSecretRelayFile(relayPath), true);
    assert.equal(fs.existsSync(relayPath), false);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("renderFleetTabBentoSVG renders valid pure-vector dark and light SVGs for all 5 tabs", () => {
  try {
    const tabIds = ["plugins", "appearance", "core", "secrets", "vaults"];
    for (const tabId of tabIds) {
      assert.ok(FLEET_TAB_BANNERS[tabId], `missing metadata for ${tabId}`);
      for (const theme of ["dark", "light"]) {
        const svg = renderFleetTabBentoSVG(tabId, theme);
        assert.ok(svg.startsWith("<svg "), `${tabId}/${theme} starts with <svg`);
        assert.ok(svg.endsWith("</svg>"), `${tabId}/${theme} ends with </svg>`);
        assert.ok(svg.includes('viewBox="0 0 144 62"'), `${tabId}/${theme} has 144x62 viewBox`);
        assert.ok(!/NaN|undefined|🌸/.test(svg), `${tabId}/${theme} contains no invalid tokens`);
      }
    }
  } finally {
    fs.rmSync(tmpBuildDir, { recursive: true, force: true });
  }
});
