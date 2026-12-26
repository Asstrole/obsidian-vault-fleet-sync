import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { createRequire } from "node:module";
import esbuild from "esbuild";

const require = createRequire(import.meta.url);

const tmpBuildDir = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-test-build-"));
after(() => {
  fs.rmSync(tmpBuildDir, { recursive: true, force: true });
});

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

const {
  SELF_PLUGIN_ID,
  SyncEngine,
  bindingsEqual,
  buildHotkeyMatrix,
  classifyChange,
  clearDirectoryHashCache,
  compareVersions,
  formatHotkeyChord,
  getDirectoryHashCacheStats,
  hashDirectoryCode,
  normalizeHotkeyBindings,
  resolveHotkeyOwnerPluginId,
  scrubSecretsFromJson,
} = require(path.join(tmpBuildDir, "syncEngine.js"));
const { VaultRegistry, normalizeVaultPath } = require(
  path.join(tmpBuildDir, "vaultRegistry.js")
);
const {
  FLEET_TAB_BANNERS,
  renderFleetLogoBentoSVG,
  renderFleetTabBentoSVG,
} = require(path.join(tmpBuildDir, "bentoBanners.js"));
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
  const appearance = { enabledCssSnippets: opts.enabledSnippets || [] };
  if (opts.activeTheme !== undefined) {
    appearance.cssTheme = opts.activeTheme;
  }
  fs.writeFileSync(
    path.join(obsDir, "appearance.json"),
    JSON.stringify(appearance, null, 2)
  );
  fs.writeFileSync(
    path.join(obsDir, "core-plugins.json"),
    JSON.stringify(opts.corePlugins || { bases: true }, null, 2)
  );

  for (const p of opts.plugins || []) {
    const pDir = path.join(obsDir, "plugins", p.id);
    fs.mkdirSync(pDir, { recursive: true });
    const mfPath = path.join(pDir, "manifest.json");
    const mainPath = path.join(pDir, "main.js");
    fs.writeFileSync(
      mfPath,
      JSON.stringify({
        id: p.id,
        name: p.name || p.id,
        version: p.version || "1.0.0",
        author: "Tester",
      })
    );
    fs.writeFileSync(mainPath, p.code || "module.exports = {};");
    if (p.data) {
      fs.writeFileSync(path.join(pDir, "data.json"), JSON.stringify(p.data, null, 2));
    }
    if (p.mtimeMs) {
      const t = new Date(p.mtimeMs);
      fs.utimesSync(mfPath, t, t);
      fs.utimesSync(mainPath, t, t);
    }
  }

  for (const s of opts.snippets || []) {
    const sPath = path.join(obsDir, "snippets", `${s.name}.css`);
    fs.writeFileSync(sPath, s.css);
    if (s.mtimeMs) {
      const t = new Date(s.mtimeMs);
      fs.utimesSync(sPath, t, t);
    }
  }

  for (const t of opts.themes || []) {
    const tDir = path.join(obsDir, "themes", t.name);
    fs.mkdirSync(tDir, { recursive: true });
    const mfPath = path.join(tDir, "manifest.json");
    const cssPath = path.join(tDir, "theme.css");
    fs.writeFileSync(
      mfPath,
      JSON.stringify({
        name: t.name,
        version: t.version || "1.0.0",
        author: t.author || "Tester",
      })
    );
    fs.writeFileSync(cssPath, t.css || "body {}");
    if (t.mtimeMs) {
      const d = new Date(t.mtimeMs);
      fs.utimesSync(mfPath, d, d);
      fs.utimesSync(cssPath, d, d);
    }
  }

  if (opts.hotkeys) {
    fs.writeFileSync(
      path.join(obsDir, "hotkeys.json"),
      JSON.stringify(opts.hotkeys, null, 2) + "\n"
    );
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

    const vaultB = createMockVault(sandbox, "Archive", {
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

    const mockGeminiKey = "AIza" + "SyMockKeyForTestingOnly1234567890";
    const alphaApp = makeMockApp({
      "sample-ai-gemini": mockGeminiKey,
      "sample-ai-library": "LibraryMockKey987654321",
    });
    const betaApp = makeMockApp({});

    assert.equal(hasSecretStorage(alphaApp), true);
    assert.equal(hasSecretStorage({}), false);

    const plaintextOpts = { requireEncryption: false, preferredBackend: "file-0600" };
    // Push from Alpha to local relay
    const pushRes = pushSecretsToRelay(alphaApp, relayPath, "/vaults/Alpha", "Alpha", undefined, plaintextOpts);
    assert.equal(pushRes.unsupported, false);
    assert.deepEqual(pushRes.pushedIds.sort(), [
      "sample-ai-gemini",
      "sample-ai-library",
    ]);
    assert.equal(fs.existsSync(relayPath), true);
    if (process.platform !== "win32") {
      const mode = fs.statSync(relayPath).mode & 0o777;
      assert.equal(mode, 0o600);
    }

    // Matrix rows never expose plaintext secret values
    const betaRowsBefore = buildSecretMatrixRows(betaApp, relayPath, plaintextOpts);
    assert.equal(betaRowsBefore.length, 2);
    assert.equal(betaRowsBefore[0].needsPull, true);
    assert.equal("value" in (betaRowsBefore[0].relayEntry || {}), false);
    assert.ok(
      maskSecretSummary(betaRowsBefore[0].relayEntry.charLength).startsWith("••••••••")
    );

    // Pull missing into Beta
    const pullRes = pullSecretsFromRelay(betaApp, relayPath, "/vaults/Beta", { cryptoOpts: plaintextOpts });
    assert.deepEqual(pullRes.pulledIds.sort(), [
      "sample-ai-gemini",
      "sample-ai-library",
    ]);
    assert.equal(
      betaApp.secretStorage.getSecret("sample-ai-gemini"),
      mockGeminiKey
    );

    // Second pull detects identical fingerprints and skips redundant writes
    const pullAgain = pullSecretsFromRelay(betaApp, relayPath, "/vaults/Beta", { cryptoOpts: plaintextOpts });
    assert.equal(pullAgain.pulledIds.length, 0);
    assert.equal(pullAgain.alreadySyncedIds.length, 2);

    // Non-overwrite protects differing target values unless overwriteExisting is true
    betaApp.secretStorage.setSecret("sample-ai-gemini", "CustomBetaOnlyKey");
    const pullSafe = pullSecretsFromRelay(betaApp, relayPath, "/vaults/Beta", {
      overwriteExisting: false,
      cryptoOpts: plaintextOpts,
    });
    assert.deepEqual(pullSafe.skippedExistingIds, ["sample-ai-gemini"]);
    assert.equal(
      betaApp.secretStorage.getSecret("sample-ai-gemini"),
      "CustomBetaOnlyKey"
    );

    const pullForce = pullSecretsFromRelay(betaApp, relayPath, "/vaults/Beta", {
      onlySecretIds: ["sample-ai-gemini"],
      overwriteExisting: true,
      cryptoOpts: plaintextOpts,
    });
    assert.deepEqual(pullForce.pulledIds, ["sample-ai-gemini"]);
    assert.equal(
      betaApp.secretStorage.getSecret("sample-ai-gemini"),
      mockGeminiKey
    );

    // Multi-vault pull preserves every vault's syncedVaults entry without clobbering
    const researchApp = makeMockApp({});
    const archiveApp = makeMockApp({});
    assert.equal(pullSecretsFromRelay(researchApp, relayPath, "/vaults/Research", { cryptoOpts: plaintextOpts }).pulledIds.length, 2);
    assert.equal(pullSecretsFromRelay(archiveApp, relayPath, "/vaults/Archive", { cryptoOpts: plaintextOpts }).pulledIds.length, 2);
    const afterMulti = readSecretRelayFile(relayPath, plaintextOpts);
    const syncedKeys = Object.keys(
      afterMulti.secrets["sample-ai-gemini"].syncedVaults
    ).sort();
    assert.deepEqual(syncedKeys, [
      "/vaults/Alpha",
      "/vaults/Archive",
      "/vaults/Beta",
      "/vaults/Research",
    ]);
    const delayA = computeVaultWatchDelayMs("/vaults/Beta");
    assert.ok(delayA >= 350 && delayA <= 1610);

    // Single remove + full wipe
    assert.equal(removeSecretFromRelay(relayPath, "sample-ai-library", plaintextOpts), true);
    assert.equal(buildSecretMatrixRows(makeMockApp({}), relayPath, plaintextOpts).length, 1);
    assert.equal(wipeSecretRelayFile(relayPath), true);
    assert.equal(fs.existsSync(relayPath), false);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

const chord = (modifiers, key) => ({ modifiers, key });

test("normalizeHotkeyBindings distinguishes missing, unbound, and bound values", () => {
  assert.equal(normalizeHotkeyBindings(undefined), null);
  assert.equal(normalizeHotkeyBindings(null), null);
  assert.equal(normalizeHotkeyBindings({ modifiers: [], key: "A" }), null);
  assert.equal(normalizeHotkeyBindings([{ bogus: true }]), null);
  assert.deepEqual(normalizeHotkeyBindings([]), []);
  assert.deepEqual(
    normalizeHotkeyBindings([
      { modifiers: ["Shift", "Mod", "Shift"], key: "p" },
      { modifiers: ["Alt"], key: "F" },
      { modifiers: ["Mod", "Shift"], key: "P" },
      { bogus: true },
    ]),
    [chord(["Alt"], "F"), chord(["Mod", "Shift"], "P")]
  );
});

test("formatHotkeyChord maps Mod to Ctrl on Linux/Windows and to the command symbol on macOS", () => {
  assert.equal(formatHotkeyChord(chord(["Mod"], "R")), "Ctrl+R");
  assert.equal(formatHotkeyChord(chord(["Mod"], "R"), false), "Ctrl+R");
  assert.equal(formatHotkeyChord(chord(["Alt"], "f")), "Alt+F");
  assert.equal(formatHotkeyChord(chord(["Shift", "Mod"], "P")), "Ctrl+Shift+P");
  assert.equal(formatHotkeyChord(chord(["Mod", "Ctrl"], "K")), "Ctrl+K");
  assert.equal(formatHotkeyChord(chord(["Alt"], "ArrowUp")), "Alt+\u2191");
  assert.equal(formatHotkeyChord(chord(["Mod"], "R"), true), "\u2318R");
  assert.equal(formatHotkeyChord(chord(["Shift", "Mod"], "P"), true), "\u2318\u21e7P");
});

test("bindingsEqual is order-insensitive and keeps missing (null) distinct from unbound ([])", () => {
  const a = [chord(["Shift", "Mod"], "P"), chord(["Alt"], "F")];
  const b = [chord(["Alt"], "f"), chord(["Mod", "Shift"], "P")];
  assert.equal(bindingsEqual(a, b), true);
  assert.equal(bindingsEqual(null, null), true);
  assert.equal(bindingsEqual([], []), true);
  assert.equal(bindingsEqual(null, []), false);
  assert.equal(bindingsEqual([], [chord(["Alt"], "F")]), false);
  assert.equal(bindingsEqual([chord(["Alt"], "F")], [chord(["Alt"], "S")]), false);
  assert.equal(bindingsEqual([chord(["Alt"], "F")], [chord(["Alt", "Shift"], "F")]), false);
});

test("resolveHotkeyOwnerPluginId skips built-in command namespaces", () => {
  assert.equal(resolveHotkeyOwnerPluginId("app:reload"), null);
  assert.equal(resolveHotkeyOwnerPluginId("editor:toggle-bold"), null);
  assert.equal(resolveHotkeyOwnerPluginId("random-note"), null);
  assert.equal(resolveHotkeyOwnerPluginId("sample-tools:open-panel"), "sample-tools");
  assert.equal(
    resolveHotkeyOwnerPluginId("custom-core:run", new Set(["custom-core"])),
    null
  );
});

test("buildHotkeyMatrix detects statuses, conflicts, chord collisions, and sorts rows", () => {
  const { rows, chordIndexByVault } = buildHotkeyMatrix([
    {
      path: "/v/Alpha",
      active: true,
      installedPluginIds: new Set(["sample-tools"]),
      hotkeys: {
        "app:reload": [{ modifiers: ["Mod"], key: "R" }],
        "editor:toggle-bold": [],
        "sample-tools:open-panel": [{ modifiers: ["Alt"], key: "F" }],
        "workspace:toggle-pin": [{ modifiers: ["Alt"], key: "F" }],
        "app:open-help": [{ modifiers: ["Mod"], key: "H" }],
      },
    },
    {
      path: "/v/Beta",
      active: true,
      installedPluginIds: new Set(),
      hotkeys: {
        "sample-tools:open-panel": [{ modifiers: ["Alt"], key: "S" }],
        "editor:toggle-bold": [{ modifiers: ["Mod"], key: "B" }],
        "app:open-help": [{ modifiers: ["Mod"], key: "h" }],
      },
    },
    {
      path: "/v/Research",
      active: true,
      installedPluginIds: new Set(),
      hotkeys: { "app:open-help": [{ modifiers: ["Mod"], key: "H" }] },
    },
    {
      path: "/v/Archive",
      active: false,
      installedPluginIds: new Set(),
      hotkeys: { "app:open-help": [{ modifiers: ["Alt"], key: "H" }] },
    },
  ]);

  const byId = Object.fromEntries(rows.map((r) => [r.commandId, r]));

  const bold = byId["editor:toggle-bold"];
  assert.equal(bold.byVault["/v/Alpha"].status, "unbound");
  assert.equal(bold.byVault["/v/Alpha"].formatted, "Unbound");
  assert.equal(bold.byVault["/v/Beta"].status, "bound");
  assert.equal(bold.byVault["/v/Research"].status, "missing");
  assert.equal(bold.ownerPluginId, null);
  assert.equal(bold.hasConflict, true, "unbound vs bound is a conflict");

  const panel = byId["sample-tools:open-panel"];
  assert.equal(panel.ownerPluginId, "sample-tools");
  assert.equal(panel.hasConflict, true);
  assert.equal(panel.byVault["/v/Alpha"].formatted, "Alt+F");
  assert.equal(panel.byVault["/v/Beta"].formatted, "Alt+S");
  assert.equal(panel.byVault["/v/Alpha"].pluginInstalled, true);
  assert.equal(panel.byVault["/v/Beta"].pluginInstalled, false);
  assert.deepEqual(panel.byVault["/v/Alpha"].chordCollisions, ["workspace:toggle-pin"]);
  assert.deepEqual(byId["workspace:toggle-pin"].byVault["/v/Alpha"].chordCollisions, [
    "sample-tools:open-panel",
  ]);
  assert.deepEqual(panel.byVault["/v/Beta"].chordCollisions, []);

  assert.equal(byId["app:reload"].hasDrift, true);
  assert.equal(byId["app:reload"].hasConflict, false, "missing elsewhere is drift, not conflict");

  const help = byId["app:open-help"];
  assert.equal(help.hasDrift, false, "inactive vaults do not create drift");
  assert.equal(help.hasConflict, false);

  assert.deepEqual(
    rows.map((r) => r.commandId),
    [
      "editor:toggle-bold",
      "sample-tools:open-panel",
      "app:reload",
      "workspace:toggle-pin",
      "app:open-help",
    ]
  );
  assert.deepEqual(chordIndexByVault["/v/Alpha"]["Alt+F"], [
    "sample-tools:open-panel",
    "workspace:toggle-pin",
  ]);
});

test("Hotkey command actions push, overwrite, and remove single bindings with pre-write backups", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-hotkey-sandbox-"));
  try {
    const alpha = createMockVault(sandbox, "Alpha", {
      plugins: [{ id: "sample-tools", name: "Sample Tools" }],
      enabledPlugins: ["sample-tools"],
      hotkeys: {
        "app:reload": [{ modifiers: ["Mod"], key: "R" }],
        "editor:toggle-bold": [],
        "sample-tools:open-panel": [{ modifiers: ["Alt"], key: "F" }],
      },
    });
    const beta = createMockVault(sandbox, "Beta", {
      hotkeys: {
        "sample-tools:open-panel": [{ modifiers: ["Alt"], key: "S" }],
        "app:toggle-left-sidebar": [{ modifiers: ["Mod"], key: "L" }],
      },
    });
    const research = createMockVault(sandbox, "Research", {});

    const obsJsonPath = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJsonPath,
      JSON.stringify({
        vaults: {
          v1: { path: alpha, open: true },
          v2: { path: beta },
          v3: { path: research },
        },
      })
    );
    const registry = new VaultRegistry({
      currentVaultPath: alpha,
      customObsidianJsonPaths: [obsJsonPath],
      customSharedStatePath: path.join(sandbox, "vault-fleet-sync.json"),
    });
    const engine = new SyncEngine(registry);
    const state = registry.loadState();

    const A = fs.realpathSync(alpha);
    const B = fs.realpathSync(beta);
    const R = fs.realpathSync(research);
    const betaHk = path.join(B, ".obsidian", "hotkeys.json");
    const researchHk = path.join(R, ".obsidian", "hotkeys.json");
    const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8"));

    // Snapshot exposes the matrix while keeping legacy counts intact
    const snap = engine.buildFleetSnapshot(state);
    assert.equal(snap.hotkeyCountsByVault[A], 3);
    assert.equal(snap.hotkeyCountsByVault[B], 2);
    assert.equal(snap.hotkeyCountsByVault[R], 0);
    const panelRow = snap.hotkeys.find((r) => r.commandId === "sample-tools:open-panel");
    assert.equal(panelRow.hasConflict, true);
    assert.equal(panelRow.byVault[A].pluginInstalled, true);
    assert.equal(panelRow.byVault[B].pluginInstalled, false);
    assert.equal(panelRow.byVault[R].status, "missing");
    assert.equal(snap.hotkeys[0].hasConflict, true, "conflicts sort first");

    // push-missing: only vaults without the command receive it; source is skipped
    const pushActions = engine.buildHotkeyCommandActions(
      state,
      "app:reload",
      A,
      [B, R, A],
      "push-missing"
    );
    assert.equal(pushActions.length, 2);
    assert.ok(pushActions.every((a) => a.hotkeyMode === "set-command" && a.operation === "install"));
    assert.equal(
      engine.buildHotkeyCommandActions(state, "sample-tools:open-panel", A, [B], "push-missing")
        .length,
      0,
      "push-missing never touches a conflicting target binding"
    );

    const betaBefore = fs.readFileSync(betaHk, "utf8");
    const pushRes = engine.executeActions(state, pushActions);
    assert.equal(pushRes.executedCount, 2);
    assert.equal(pushRes.failedActions.length, 0);
    assert.equal(pushRes.createdBackups.length, 2);

    const betaBackup = pushRes.createdBackups.find((b) => b.targetVaultPath === B);
    assert.deepEqual(betaBackup.entries, [
      { relativePath: "hotkeys.json", existedBefore: true, isDirectory: false },
    ]);
    assert.equal(
      fs.readFileSync(
        path.join(B, ".obsidian", ".vault-fleet-backups", betaBackup.backupId, "files", "hotkeys.json"),
        "utf8"
      ),
      betaBefore,
      "pre-write backup holds the untouched original"
    );
    const researchBackup = pushRes.createdBackups.find((b) => b.targetVaultPath === R);
    assert.equal(researchBackup.entries[0].existedBefore, false);

    const betaAfterPush = readJson(betaHk);
    assert.deepEqual(Object.keys(betaAfterPush), [
      "sample-tools:open-panel",
      "app:toggle-left-sidebar",
      "app:reload",
    ]);
    assert.deepEqual(betaAfterPush["app:reload"], [{ modifiers: ["Mod"], key: "R" }]);
    assert.deepEqual(betaAfterPush["sample-tools:open-panel"], [{ modifiers: ["Alt"], key: "S" }]);
    assert.deepEqual(betaAfterPush["app:toggle-left-sidebar"], [{ modifiers: ["Mod"], key: "L" }]);
    assert.equal(
      fs.readFileSync(betaHk, "utf8"),
      JSON.stringify(betaAfterPush, null, 2) + "\n",
      "pretty-printed JSON with trailing newline"
    );

    // Explicitly unbound ([]) bindings copy as [] (distinct from missing)
    const unboundActions = engine.buildHotkeyCommandActions(
      state,
      "editor:toggle-bold",
      A,
      [R],
      "push-missing"
    );
    assert.equal(unboundActions[0].toDetail, "Unbound");
    engine.executeActions(state, unboundActions);
    assert.deepEqual(readJson(researchHk)["editor:toggle-bold"], []);

    // overwrite: only differing targets are planned
    const overwriteAll = engine.buildHotkeyCommandActions(
      state,
      "sample-tools:open-panel",
      A,
      [B, R],
      "overwrite"
    );
    assert.deepEqual(
      overwriteAll.map((a) => [a.targetVaultPath, a.operation]).sort(),
      [
        [B, "update"],
        [R, "install"],
      ].sort()
    );
    const overwriteBeta = overwriteAll.filter((a) => a.targetVaultPath === B);
    assert.equal(overwriteBeta[0].fromDetail, "Alt+S");
    assert.equal(overwriteBeta[0].toDetail, "Alt+F");
    const owRes = engine.executeActions(state, overwriteBeta);
    assert.equal(owRes.executedCount, 1);
    assert.equal(owRes.createdBackups.length, 1);
    const betaAfterOverwrite = readJson(betaHk);
    assert.deepEqual(betaAfterOverwrite["sample-tools:open-panel"], [
      { modifiers: ["Alt"], key: "F" },
    ]);
    assert.deepEqual(betaAfterOverwrite["app:toggle-left-sidebar"], [{ modifiers: ["Mod"], key: "L" }]);
    assert.deepEqual(betaAfterOverwrite["app:reload"], [{ modifiers: ["Mod"], key: "R" }]);
    assert.equal(
      engine.buildHotkeyCommandActions(state, "sample-tools:open-panel", A, [B], "overwrite").length,
      0,
      "matching targets are skipped"
    );

    // remove: may target the source vault itself; execute only the Beta action
    const removeActions = engine.buildHotkeyCommandActions(
      state,
      "sample-tools:open-panel",
      A,
      [B, A],
      "remove"
    );
    assert.equal(removeActions.length, 2);
    assert.ok(removeActions.every((a) => a.hotkeyMode === "remove-command" && a.operation === "remove"));
    const rmRes = engine.executeActions(
      state,
      removeActions.filter((a) => a.targetVaultPath === B)
    );
    assert.equal(rmRes.executedCount, 1);
    assert.equal(rmRes.createdBackups[0].entries[0].relativePath, "hotkeys.json");
    const betaAfterRemove = readJson(betaHk);
    assert.equal("sample-tools:open-panel" in betaAfterRemove, false);
    assert.deepEqual(Object.keys(betaAfterRemove), ["app:toggle-left-sidebar", "app:reload"]);
    assert.ok("sample-tools:open-panel" in readJson(path.join(A, ".obsidian", "hotkeys.json")));
    assert.equal(
      engine.buildHotkeyCommandActions(state, "sample-tools:open-panel", A, [B], "remove").length,
      0
    );

    // Rolling back the removal snapshot restores the prior binding
    engine.restoreVaultBackup(B, rmRes.createdBackups[0].backupId);
    assert.deepEqual(readJson(betaHk)["sample-tools:open-panel"], [
      { modifiers: ["Alt"], key: "F" },
    ]);

    // Malformed target hotkeys.json is never clobbered
    fs.writeFileSync(researchHk, "{ not json");
    const badActions = engine.buildHotkeyCommandActions(state, "app:reload", A, [R], "overwrite");
    assert.equal(badActions.length, 1);
    const badRes = engine.executeActions(state, badActions);
    assert.equal(badRes.executedCount, 0);
    assert.equal(badRes.failedActions.length, 1);
    assert.match(badRes.failedActions[0].error, /malformed JSON/);
    assert.equal(fs.readFileSync(researchHk, "utf8"), "{ not json");

    // Legacy additive merge-all still works and never overwrites existing bindings
    fs.writeFileSync(researchHk, JSON.stringify({ "app:reload": [{ modifiers: ["Alt"], key: "R" }] }));
    const mergeActions = engine.buildSingleItemActions(state, "hotkeys", "hotkeys.json", A, [R], false);
    assert.equal(mergeActions.length, 1);
    assert.equal(mergeActions[0].hotkeyMode, "merge-all");
    engine.executeActions(state, mergeActions);
    const researchMerged = readJson(researchHk);
    assert.deepEqual(researchMerged["app:reload"], [{ modifiers: ["Alt"], key: "R" }]);
    assert.deepEqual(researchMerged["editor:toggle-bold"], []);
    assert.deepEqual(researchMerged["sample-tools:open-panel"], [{ modifiers: ["Alt"], key: "F" }]);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("renderFleetTabBentoSVG renders valid pure-vector dark and light SVGs for all 6 tabs", () => {
  const tabIds = ["plugins", "appearance", "core", "suite", "secrets", "vaults"];
  for (const tabId of tabIds) {
    assert.ok(FLEET_TAB_BANNERS[tabId], `missing metadata for ${tabId}`);
    for (const theme of ["dark", "light"]) {
      const svg = renderFleetTabBentoSVG(tabId, theme);
      assert.ok(svg.startsWith("<svg "), `${tabId}/${theme} starts with <svg`);
      assert.ok(svg.endsWith("</svg>"), `${tabId}/${theme} ends with </svg>`);
      assert.ok(svg.includes('viewBox="0 0 144 62"'), `${tabId}/${theme} has 144x62 viewBox`);
      assert.ok(!/NaN|undefined|\u{1F338}/u.test(svg), `${tabId}/${theme} contains no invalid tokens`);
    }
  }
});

test("renderFleetLogoBentoSVG produces valid SVG for dark and light themes", () => {
  const svgs = {};
  for (const theme of ["dark", "light"]) {
    const svg = renderFleetLogoBentoSVG(theme);
    svgs[theme] = svg;
    assert.ok(svg.startsWith("<svg "), `logo/${theme} starts with <svg`);
    assert.ok(svg.endsWith("</svg>"), `logo/${theme} ends with </svg>`);
    assert.ok(svg.includes('viewBox="0 0 76 46"'), `logo/${theme} has 76x46 viewBox`);
    assert.ok(svg.includes(`vfs-logo-hub-${theme}`), `logo/${theme} has themed gradient id`);
    assert.ok(!/NaN|undefined|\u{1F338}/u.test(svg), `logo/${theme} contains no invalid tokens`);
  }
  assert.notEqual(svgs.dark, svgs.light);
});

test("Update mode installs missing, upgrades older, leaves newer target unchecked, and keeps extras", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-update-mode-"));
  try {
    const olderTs = 1700000000000;
    const newerTs = 1700001000000;

    const alpha = createMockVault(sandbox, "Alpha", {
      enabledPlugins: ["missing-plug", "upgrade-plug", "downgrade-plug", "drift-plug"],
      enabledSnippets: ["shared-style"],
      plugins: [
        { id: "missing-plug", name: "Missing Plug", version: "1.0.0", code: "// missing" },
        { id: "upgrade-plug", name: "Upgrade Plug", version: "2.0.0", code: "// v2" },
        { id: "downgrade-plug", name: "Downgrade Plug", version: "1.0.0", code: "// old v1" },
        {
          id: "drift-plug",
          name: "Drift Plug",
          version: "1.5.0",
          code: "// alpha copy",
          mtimeMs: olderTs,
        },
      ],
      snippets: [
        { name: "shared-style", css: ".a { color: red; }", mtimeMs: olderTs },
      ],
    });

    const beta = createMockVault(sandbox, "Beta", {
      enabledPlugins: ["upgrade-plug", "downgrade-plug", "drift-plug", "beta-only-plug"],
      enabledSnippets: ["shared-style", "beta-only-snippet"],
      plugins: [
        { id: "upgrade-plug", name: "Upgrade Plug", version: "1.1.0", code: "// v1.1" },
        { id: "downgrade-plug", name: "Downgrade Plug", version: "2.5.0", code: "// newer v2.5" },
        {
          id: "drift-plug",
          name: "Drift Plug",
          version: "1.5.0",
          code: "// beta newer edit",
          mtimeMs: newerTs,
        },
        { id: "beta-only-plug", name: "Beta Only", version: "1.0.0", code: "// extra" },
      ],
      snippets: [
        { name: "shared-style", css: ".a { color: blue; }", mtimeMs: newerTs },
        { name: "beta-only-snippet", css: ".b { color: green; }" },
      ],
    });

    const obsJsonPath = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJsonPath,
      JSON.stringify({ vaults: { v1: { path: alpha, open: true }, v2: { path: beta } } })
    );
    const registry = new VaultRegistry({
      currentVaultPath: alpha,
      customObsidianJsonPaths: [obsJsonPath],
      customSharedStatePath: path.join(sandbox, "vault-fleet-sync.json"),
    });
    const engine = new SyncEngine(registry);
    const state = registry.loadState();

    // classifyChange unit check
    assert.equal(classifyChange(1, olderTs, newerTs, false).kind, "upgrade");
    assert.equal(classifyChange(-1, newerTs, olderTs, false).selected, false);
    assert.equal(classifyChange(-1, newerTs, olderTs, true).selected, true);

    const plan = engine.buildBulkSyncPlan(state, alpha, undefined, { mode: "update" });
    assert.equal(plan.mode, "update");
    assert.equal(plan.uncheckedOlderCount, 3, "downgrade-plug, drift-plug, and newer snippet are unchecked");

    const byId = Object.fromEntries(plan.actions.map((a) => [`${a.category}:${a.itemId}`, a]));
    assert.equal(byId["plugin:missing-plug"].changeKind, "install");
    assert.equal(byId["plugin:missing-plug"].selected, true);

    assert.equal(byId["plugin:upgrade-plug"].changeKind, "upgrade");
    assert.equal(byId["plugin:upgrade-plug"].selected, true);

    assert.equal(byId["plugin:downgrade-plug"].changeKind, "downgrade");
    assert.equal(byId["plugin:downgrade-plug"].selected, false);

    assert.equal(byId["plugin:drift-plug"].changeKind, "replace");
    assert.equal(byId["plugin:drift-plug"].selected, false);

    assert.equal(byId["snippet:shared-style"].changeKind, "replace");
    assert.equal(byId["snippet:shared-style"].selected, false);

    // Target-only extras are untouched
    assert.equal(byId["plugin:beta-only-plug"], undefined);
    assert.equal(byId["snippet:beta-only-snippet"], undefined);

    // Executing the plan with default selection installs missing + upgrades older,
    // without touching newer targets or target-only extras.
    const res = engine.executeActions(state, plan.actions);
    assert.equal(res.executedCount, 2);
    assert.equal(
      fs.existsSync(path.join(beta, ".obsidian", "plugins", "missing-plug", "main.js")),
      true
    );
    assert.equal(
      JSON.parse(
        fs.readFileSync(path.join(beta, ".obsidian", "plugins", "upgrade-plug", "manifest.json"), "utf8")
      ).version,
      "2.0.0"
    );
    assert.equal(
      JSON.parse(
        fs.readFileSync(path.join(beta, ".obsidian", "plugins", "downgrade-plug", "manifest.json"), "utf8")
      ).version,
      "2.5.0"
    );
    assert.equal(
      fs.readFileSync(path.join(beta, ".obsidian", "snippets", "shared-style.css"), "utf8"),
      ".a { color: blue; }"
    );
    const commB = JSON.parse(
      fs.readFileSync(path.join(beta, ".obsidian", "community-plugins.json"), "utf8")
    );
    assert.ok(commB.includes("beta-only-plug"));
    assert.ok(commB.includes("missing-plug"));
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("Mirror mode matches versions, exact enable states, active theme, core plugins, hotkeys, protects self, and backs up removals", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-mirror-mode-"));
  try {
    const alpha = createMockVault(sandbox, "Alpha", {
      enabledPlugins: ["shared-on"],
      enabledSnippets: ["snip-on"],
      activeTheme: "Nordic",
      corePlugins: { bases: true, canvas: false },
      plugins: [
        { id: "shared-on", name: "Shared On", version: "1.0.0", code: "// v1" },
        { id: "shared-off", name: "Shared Off", version: "1.0.0", code: "// off" },
      ],
      snippets: [
        { name: "snip-on", css: ".on { display: block; }" },
        { name: "snip-off", css: ".off { display: none; }" },
      ],
      themes: [{ name: "Nordic", version: "1.2.0", css: "body { color: #111; }" }],
      hotkeys: {
        "app:reload": [{ modifiers: ["Mod"], key: "R" }],
        "editor:toggle-bold": [{ modifiers: ["Mod"], key: "B" }],
      },
    });

    const beta = createMockVault(sandbox, "Beta", {
      enabledPlugins: [SELF_PLUGIN_ID, "shared-on", "shared-off", "extra-plug"],
      enabledSnippets: ["snip-off", "extra-snip"],
      activeTheme: "OldTheme",
      corePlugins: { bases: false, canvas: true },
      plugins: [
        { id: SELF_PLUGIN_ID, name: "Vault Fleet Sync", version: "1.4.0", code: "// self" },
        { id: "shared-on", name: "Shared On", version: "2.0.0", code: "// newer v2" },
        { id: "shared-off", name: "Shared Off", version: "1.0.0", code: "// off" },
        {
          id: "extra-plug",
          name: "Extra Plug",
          version: "1.0.0",
          code: "// extra",
          data: { setting: "keep-in-backup" },
        },
      ],
      snippets: [
        { name: "snip-on", css: ".on { display: block; }" },
        { name: "snip-off", css: ".off { display: none; }" },
        { name: "extra-snip", css: ".extra { color: pink; }" },
      ],
      themes: [{ name: "OldTheme", version: "1.0.0", css: "body { color: #999; }" }],
      hotkeys: {
        "app:reload": [{ modifiers: ["Alt"], key: "R" }],
        "app:toggle-left-sidebar": [{ modifiers: ["Mod"], key: "L" }],
      },
    });

    const obsJsonPath = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJsonPath,
      JSON.stringify({ vaults: { v1: { path: alpha, open: true }, v2: { path: beta } } })
    );
    const registry = new VaultRegistry({
      currentVaultPath: alpha,
      customObsidianJsonPaths: [obsJsonPath],
      customSharedStatePath: path.join(sandbox, "vault-fleet-sync.json"),
    });
    const engine = new SyncEngine(registry);
    const state = registry.loadState();
    // Turn off category toggles to verify mirror mode ignores them
    state.syncCategories.corePlugins = false;
    state.syncCategories.hotkeysAdditive = false;
    state.syncCategories.themes = false;

    const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(beta, ".obsidian", rel), "utf8"));

    // 1. Default mirror (uninstallExtras: false) turns extras off without deleting files
    const planSoft = engine.buildBulkSyncPlan(state, alpha, [beta], {
      mode: "mirror",
      uninstallExtras: false,
    });
    assert.equal(planSoft.mode, "mirror");
    assert.equal(planSoft.uncheckedOlderCount, 0);
    assert.ok(planSoft.actions.every((a) => a.selected), "all mirror actions start selected");

    const softByKey = Object.fromEntries(planSoft.actions.map((a) => [a.id, a]));
    const normB = fs.realpathSync(beta);
    assert.equal(softByKey[`plugin:shared-on:${normB}`].changeKind, "downgrade");
    assert.equal(softByKey[`plugin-enable:shared-off:${normB}`].changeKind, "disable");
    assert.equal(softByKey[`plugin-enable:extra-plug:${normB}`].changeKind, "disable");
    assert.equal(softByKey[`plugin-enable:${SELF_PLUGIN_ID}:${normB}`], undefined, "self plugin is protected");
    assert.equal(softByKey[`plugin-remove:${SELF_PLUGIN_ID}:${normB}`], undefined);
    assert.equal(softByKey[`snippet-enable:snip-on:${normB}`].changeKind, "enable");
    assert.equal(softByKey[`snippet-enable:snip-off:${normB}`].changeKind, "disable");
    assert.equal(softByKey[`snippet-enable:extra-snip:${normB}`].changeKind, "disable");
    assert.equal(softByKey[`theme:Nordic:${normB}`].changeKind, "install");
    assert.equal(softByKey[`theme-active:${normB}`].toDetail, "Nordic");
    assert.equal(softByKey[`theme-remove:OldTheme:${normB}`], undefined);
    assert.equal(softByKey[`core:bases:${normB}`].enableInTarget, true);
    assert.equal(softByKey[`core:canvas:${normB}`].enableInTarget, false);
    assert.equal(softByKey[`hotkey:set-command:app:reload:${normB}`].changeKind, "set");
    assert.equal(softByKey[`hotkey:set-command:editor:toggle-bold:${normB}`].changeKind, "set");
    assert.equal(softByKey[`hotkey:remove-command:app:toggle-left-sidebar:${normB}`].changeKind, "unset");

    const softRes = engine.executeActions(state, planSoft.actions);
    assert.equal(softRes.failedActions.length, 0);
    assert.equal(
      JSON.parse(fs.readFileSync(path.join(beta, ".obsidian", "plugins", "shared-on", "manifest.json"), "utf8")).version,
      "1.0.0"
    );
    assert.deepEqual(readJson("community-plugins.json").sort(), ["shared-on", SELF_PLUGIN_ID].sort());
    assert.equal(fs.existsSync(path.join(beta, ".obsidian", "plugins", "extra-plug")), true);
    assert.deepEqual(readJson("appearance.json").enabledCssSnippets, ["snip-on"]);
    assert.equal(readJson("appearance.json").cssTheme, "Nordic");
    assert.equal(fs.existsSync(path.join(beta, ".obsidian", "snippets", "extra-snip.css")), true);
    assert.deepEqual(readJson("core-plugins.json"), { bases: true, canvas: false });
    assert.deepEqual(readJson("hotkeys.json"), {
      "app:reload": [{ modifiers: ["Mod"], key: "R" }],
      "editor:toggle-bold": [{ modifiers: ["Mod"], key: "B" }],
    });

    // 2. Mirror with uninstallExtras: true removes extra plugin, snippet, and theme, and backup restores them
    const planHard = engine.buildBulkSyncPlan(state, alpha, [beta], {
      mode: "mirror",
      uninstallExtras: true,
    });
    const hardIds = planHard.actions.map((a) => `${a.category}:${a.operation}:${a.itemId}`);
    assert.ok(hardIds.includes("plugin:remove:extra-plug"));
    assert.ok(hardIds.includes("snippet:remove:extra-snip"));
    assert.ok(hardIds.includes("theme:remove:OldTheme"));
    assert.ok(!hardIds.some((id) => id.includes(SELF_PLUGIN_ID)), "self plugin never uninstalled");

    const hardRes = engine.executeActions(state, planHard.actions);
    assert.equal(hardRes.failedActions.length, 0);
    assert.equal(fs.existsSync(path.join(beta, ".obsidian", "plugins", "extra-plug")), false);
    assert.equal(fs.existsSync(path.join(beta, ".obsidian", "snippets", "extra-snip.css")), false);
    assert.equal(fs.existsSync(path.join(beta, ".obsidian", "themes", "OldTheme")), false);

    // Restoring the removal backup brings back extra-plug (with its data.json), extra-snip, and OldTheme
    engine.restoreVaultBackup(beta, hardRes.createdBackups[0].backupId);
    assert.equal(
      JSON.parse(fs.readFileSync(path.join(beta, ".obsidian", "plugins", "extra-plug", "data.json"), "utf8")).setting,
      "keep-in-backup"
    );
    assert.equal(
      fs.readFileSync(path.join(beta, ".obsidian", "snippets", "extra-snip.css"), "utf8"),
      ".extra { color: pink; }"
    );
    assert.equal(
      fs.existsSync(path.join(beta, ".obsidian", "themes", "OldTheme", "theme.css")),
      true
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("buildSingleItemActions skips identical targets and emits only enable when needed", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-single-item-"));
  try {
    const research = createMockVault(sandbox, "Research", {
      enabledPlugins: ["tool-a"],
      enabledSnippets: ["snip-a"],
      plugins: [{ id: "tool-a", name: "Tool A", version: "1.2.0", code: "// same" }],
      snippets: [{ name: "snip-a", css: ".x { color: red; }" }],
      themes: [{ name: "Prism", version: "2.0.0", css: "body { margin: 0; }" }],
    });
    const archive = createMockVault(sandbox, "Archive", {
      enabledPlugins: ["tool-a"],
      enabledSnippets: ["snip-a"],
      plugins: [{ id: "tool-a", name: "Tool A", version: "1.2.0", code: "// same" }],
      snippets: [{ name: "snip-a", css: ".x { color: red; }" }],
      themes: [{ name: "Prism", version: "2.0.0", css: "body { margin: 0; }" }],
    });
    const beta = createMockVault(sandbox, "Beta", {
      enabledPlugins: [],
      enabledSnippets: [],
      plugins: [{ id: "tool-a", name: "Tool A", version: "1.2.0", code: "// same" }],
      snippets: [{ name: "snip-a", css: ".x { color: red; }" }],
      themes: [{ name: "Prism", version: "1.0.0", css: "body { margin: 4px; }" }],
    });

    const obsJsonPath = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJsonPath,
      JSON.stringify({
        vaults: {
          v1: { path: research, open: true },
          v2: { path: archive },
          v3: { path: beta },
        },
      })
    );
    const registry = new VaultRegistry({
      currentVaultPath: research,
      customObsidianJsonPaths: [obsJsonPath],
      customSharedStatePath: path.join(sandbox, "vault-fleet-sync.json"),
    });
    const engine = new SyncEngine(registry);
    const state = registry.loadState();
    const normBeta = fs.realpathSync(beta);

    // Archive is identical + enabled -> skipped; Beta has identical code but is off -> enable-state only
    const plugActions = engine.buildSingleItemActions(
      state,
      "plugin",
      "tool-a",
      research,
      [archive, beta],
      true
    );
    assert.equal(plugActions.length, 1);
    assert.equal(plugActions[0].targetVaultPath, normBeta);
    assert.equal(plugActions[0].operation, "enable-state");
    assert.equal(plugActions[0].changeKind, "enable");

    const snipActions = engine.buildSingleItemActions(
      state,
      "snippet",
      "snip-a",
      research,
      [archive, beta],
      true
    );
    assert.equal(snipActions.length, 1);
    assert.equal(snipActions[0].targetVaultPath, normBeta);
    assert.equal(snipActions[0].operation, "enable-state");
    assert.equal(snipActions[0].changeKind, "enable");

    // Archive has identical theme hash -> skipped; Beta has v1.0.0 -> upgrade
    const themeActions = engine.buildSingleItemActions(
      state,
      "theme",
      "Prism",
      research,
      [archive, beta],
      true
    );
    assert.equal(themeActions.length, 1);
    assert.equal(themeActions[0].targetVaultPath, normBeta);
    assert.equal(themeActions[0].operation, "update");
    assert.equal(themeActions[0].changeKind, "upgrade");
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("Renamed or missing vaults are skipped during obsidian.json discovery, pruned cleanly, and never resurrected", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-missing-vault-"));
  try {
    const alpha = createMockVault(sandbox, "Alpha", {
      enabledPlugins: ["plug-a"],
      plugins: [{ id: "plug-a", name: "Plug A", version: "1.0.0", code: "// a" }],
    });
    const oldFolder = createMockVault(sandbox, "OldFolder", {
      enabledPlugins: ["plug-a"],
      plugins: [{ id: "plug-a", name: "Plug A", version: "1.0.0", code: "// a" }],
    });
    const ghostFolder = path.join(sandbox, "NeverExisted");

    const obsJsonPath = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJsonPath,
      JSON.stringify({
        vaults: {
          v1: { path: alpha, open: true },
          v2: { path: oldFolder, open: false },
          v3: { path: ghostFolder, open: false },
        },
      }),
      "utf8"
    );

    const reg = new VaultRegistry({
      currentVaultPath: alpha,
      customObsidianJsonPaths: [obsJsonPath],
      customSharedStatePath: path.join(sandbox, "vault-fleet-sync.json"),
    });
    const state = reg.loadState();
    reg.reconcileDiscoveredVaults(state);

    // Non-existent obsidian.json entry must NOT be auto-added
    assert.ok(state.vaults[normalizeVaultPath(alpha)]);
    assert.ok(state.vaults[normalizeVaultPath(oldFolder)]);
    assert.equal(state.vaults[normalizeVaultPath(ghostFolder)], undefined);

    // Simulate user renaming OldFolder -> RenamedFolder in their file manager
    const renamedFolder = path.join(sandbox, "RenamedFolder");
    fs.renameSync(oldFolder, renamedFolder);
    fs.writeFileSync(
      obsJsonPath,
      JSON.stringify({
        vaults: {
          v1: { path: alpha, open: true },
          v2: { path: oldFolder, open: false },
          v4: { path: renamedFolder, open: true },
        },
      }),
      "utf8"
    );

    reg.reconcileDiscoveredVaults(state);
    assert.ok(state.vaults[normalizeVaultPath(renamedFolder)]);

    const pruned = reg.pruneMissingVaults(state);
    assert.deepEqual(pruned, ["OldFolder"]);
    assert.equal(state.vaults[normalizeVaultPath(oldFolder)].hidden, true);
    assert.equal(state.vaults[normalizeVaultPath(oldFolder)].enabledInFleet, false);

    // Restoring hidden vaults must NOT resurrect folders that don't exist on disk
    const restoredCount = reg.restoreHiddenVaults(state);
    assert.equal(restoredCount, 0);
    assert.equal(state.vaults[normalizeVaultPath(oldFolder)].hidden, true);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("deleteVaultBackup and clearVaultBackups remove snapshots safely and reject path traversal", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-del-backup-"));
  try {
    const src = createMockVault(sandbox, "Src", {
      enabledPlugins: ["plug-a", "plug-b"],
      plugins: [
        { id: "plug-a", name: "Plug A", version: "2.0.0", code: "// a2" },
        { id: "plug-b", name: "Plug B", version: "1.0.0", code: "// b1" },
      ],
    });
    const tgt = createMockVault(sandbox, "Tgt", {
      enabledPlugins: ["plug-a"],
      plugins: [{ id: "plug-a", name: "Plug A", version: "1.0.0", code: "// a1" }],
    });

    const obsJson = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJson,
      JSON.stringify({ vaults: { a: { path: src }, b: { path: tgt } } }),
      "utf8"
    );

    const reg = new VaultRegistry({
      currentVaultPath: src,
      customObsidianJsonPaths: [obsJson],
      customSharedStatePath: path.join(sandbox, "state.json"),
    });
    const state = reg.loadState();
    const engine = new SyncEngine(reg);

    // Create two distinct rollback snapshots on Tgt
    const act1 = engine.buildSingleItemActions(state, "plugin", "plug-a", src, [tgt], false);
    engine.executeActions(state, act1);
    const act2 = engine.buildSingleItemActions(state, "plugin", "plug-b", src, [tgt], false);
    engine.executeActions(state, act2);

    const before = engine.listVaultBackups(tgt);
    assert.equal(before.length, 2);

    // Path traversal must throw
    assert.throws(() => engine.deleteVaultBackup(tgt, "../plugins"));
    assert.throws(() => engine.deleteVaultBackup(tgt, "foo/bar"));

    // Delete one specific snapshot
    assert.equal(engine.deleteVaultBackup(tgt, before[0].backupId), true);
    assert.equal(engine.deleteVaultBackup(tgt, before[0].backupId), false);
    assert.equal(engine.listVaultBackups(tgt).length, 1);

    // Clear remaining snapshots
    assert.equal(engine.clearVaultBackups(tgt), 1);
    assert.equal(engine.listVaultBackups(tgt).length, 0);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("buildBulkToggleActions and buildUninstallActions toggle/remove across vaults with self-protection and rollback", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-bulk-toggle-"));
  try {
    const v1 = createMockVault(sandbox, "V1", {
      enabledPlugins: ["plug-a", SELF_PLUGIN_ID],
      plugins: [
        { id: "plug-a", name: "Plug A", version: "1.0.0", code: "// a" },
        { id: SELF_PLUGIN_ID, name: "Vault Fleet Sync", version: "1.6.0", code: "// self" },
      ],
      enabledSnippets: ["snip-1"],
      snippets: [{ name: "snip-1", css: "body { color: red; }" }],
      activeTheme: "Nord",
      themes: [{ name: "Nord", version: "1.0.0", css: "/* nord */" }],
      corePlugins: { "daily-notes": true },
    });
    const v2 = createMockVault(sandbox, "V2", {
      enabledPlugins: [SELF_PLUGIN_ID],
      plugins: [
        { id: "plug-a", name: "Plug A", version: "1.0.0", code: "// a" },
        { id: SELF_PLUGIN_ID, name: "Vault Fleet Sync", version: "1.6.0", code: "// self" },
      ],
      enabledSnippets: [],
      snippets: [{ name: "snip-1", css: "body { color: red; }" }],
      activeTheme: "",
      themes: [{ name: "Nord", version: "1.0.0", css: "/* nord */" }],
      corePlugins: { "daily-notes": false },
    });

    const obsJson = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJson,
      JSON.stringify({ vaults: { a: { path: v1 }, b: { path: v2 } } }),
      "utf8"
    );
    const reg = new VaultRegistry({
      currentVaultPath: v1,
      customObsidianJsonPaths: [obsJson],
      customSharedStatePath: path.join(sandbox, "state.json"),
    });
    const state = reg.loadState();
    const engine = new SyncEngine(reg);

    // Self plugin cannot be bulk-disabled or uninstalled
    assert.equal(
      engine.buildBulkToggleActions(state, "plugin", SELF_PLUGIN_ID, [v1, v2], false).length,
      0
    );
    assert.equal(
      engine.buildUninstallActions(state, "plugin", SELF_PLUGIN_ID, [v1, v2]).length,
      0
    );

    // Enable plug-a across all installed vaults (only V2 needs it)
    const onActs = engine.buildBulkToggleActions(state, "plugin", "plug-a", [v1, v2], true);
    assert.equal(onActs.length, 1);
    engine.executeActions(state, onActs);
    let snap = engine.buildFleetSnapshot(state);
    const plugRow = snap.plugins.find((p) => p.id === "plug-a");
    assert.equal(plugRow.byVault[normalizeVaultPath(v1)].enabled, true);
    assert.equal(plugRow.byVault[normalizeVaultPath(v2)].enabled, true);

    // Disable plug-a across all installed vaults (both V1 and V2)
    const offActs = engine.buildBulkToggleActions(state, "plugin", "plug-a", [v1, v2], false);
    assert.equal(offActs.length, 2);
    engine.executeActions(state, offActs);
    snap = engine.buildFleetSnapshot(state);
    assert.equal(snap.plugins.find((p) => p.id === "plug-a").byVault[normalizeVaultPath(v1)].enabled, false);
    assert.equal(snap.plugins.find((p) => p.id === "plug-a").byVault[normalizeVaultPath(v2)].enabled, false);

    // Bulk toggle snippet off + core plugin on + theme active then reset to default
    const snipOff = engine.buildBulkToggleActions(state, "snippet", "snip-1", [v1, v2], false);
    assert.equal(snipOff.length, 1);
    engine.executeActions(state, snipOff);

    const coreOn = engine.buildBulkToggleActions(state, "core-plugin", "daily-notes", [v1, v2], true);
    assert.equal(coreOn.length, 1);
    engine.executeActions(state, coreOn);

    const themeOn = engine.buildBulkToggleActions(state, "theme", "Nord", [v1, v2], true);
    assert.equal(themeOn.length, 1);
    engine.executeActions(state, themeOn);
    snap = engine.buildFleetSnapshot(state);
    assert.equal(snap.themes.find((t) => t.name === "Nord").byVault[normalizeVaultPath(v2)].isActiveTheme, true);

    // Uninstalling active theme clears cssTheme cleanly and saves rollback snapshot
    const rmTheme = engine.buildUninstallActions(state, "theme", "Nord", [v1]);
    assert.equal(rmTheme.length, 1);
    const rmRes = engine.executeActions(state, rmTheme);
    assert.equal(rmRes.executedCount, 1);
    assert.equal(rmRes.createdBackups.length, 1);
    const appJson = JSON.parse(fs.readFileSync(path.join(v1, ".obsidian", "appearance.json"), "utf8"));
    assert.equal(appJson.cssTheme, "");

    // Rollback restores both Nord theme files and active cssTheme setting
    engine.restoreVaultBackup(v1, rmRes.createdBackups[0].backupId);
    const appJsonRestored = JSON.parse(fs.readFileSync(path.join(v1, ".obsidian", "appearance.json"), "utf8"));
    assert.equal(appJsonRestored.cssTheme, "Nord");
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("v1.7.0 hashDirectoryCode mtime/size cache reuse/invalidation and per-vault configDir", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-v170-"));
  try {
    const plugDir = path.join(sandbox, "v-custom", ".obsidian-alt", "plugins", "demo");
    fs.mkdirSync(plugDir, { recursive: true });
    const mainFile = path.join(plugDir, "main.js");
    fs.writeFileSync(mainFile, "console.log('v1');\n");

    clearDirectoryHashCache();
    const first = hashDirectoryCode(plugDir);
    const second = hashDirectoryCode(plugDir);
    assert.equal(first.hash, second.hash);
    assert.equal(getDirectoryHashCacheStats().misses, 1);
    assert.equal(getDirectoryHashCacheStats().hits, 1);

    // Mutate file size/content so cache invalidates
    fs.writeFileSync(mainFile, "console.log('v2-longer');\n");
    const third = hashDirectoryCode(plugDir);
    assert.notEqual(third.hash, first.hash);
    assert.equal(getDirectoryHashCacheStats().misses, 2);

    // Verify per-vault custom configDir override
    const reg = new VaultRegistry({
      currentVaultPath: path.join(sandbox, "v-main"),
      currentConfigDirName: ".obsidian",
    });
    const engine = new SyncEngine(reg, ".obsidian");
    engine.setVaultConfigDir(path.join(sandbox, "v-custom"), ".obsidian-alt");
    assert.equal(
      engine.getObsidianDir(path.join(sandbox, "v-custom")),
      path.join(normalizeVaultPath(path.join(sandbox, "v-custom")), ".obsidian-alt")
    );
    assert.equal(
      engine.getObsidianDir(path.join(sandbox, "v-main")),
      path.join(normalizeVaultPath(path.join(sandbox, "v-main")), ".obsidian")
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("1.8.0 ignores Zotero Desk per-vault caches and maps suite secret owner labels", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-zd-ignore-"));
  try {
    const plugDir = path.join(sandbox, "taxonomy-zotero-sync");
    fs.mkdirSync(plugDir, { recursive: true });
    fs.writeFileSync(path.join(plugDir, "main.js"), "console.log('zd');\n");
    fs.writeFileSync(path.join(plugDir, "manifest.json"), '{"id":"taxonomy-zotero-sync","version":"1.10.2"}');
    const base = hashDirectoryCode(plugDir).hash;
    fs.writeFileSync(path.join(plugDir, "sync-index.json"), '{"libraries":[{"apiPath":"users/0","items":[1,2,3]}]}');
    fs.writeFileSync(path.join(plugDir, "index-cache.json"), '{"libraries":[]}');
    fs.writeFileSync(path.join(plugDir, "local-annotations.json"), '{"byAttachment":{}}');
    const afterCaches = hashDirectoryCode(plugDir).hash;
    assert.equal(afterCaches, base, "sync-index.json, index-cache.json, and local-annotations.json must not affect plugin code hash");

    // Per-vault local endpoint/storage/cursor keys (e.g. sandbox :23129) never overwrite production :23119 vaults
    const vSandbox = path.join(sandbox, "VaultAlpha");
    const vMain = path.join(sandbox, "VaultBeta");
    const vFresh = path.join(sandbox, "VaultGamma");
    for (const vp of [vSandbox, vMain, vFresh]) {
      fs.mkdirSync(path.join(vp, ".obsidian", "plugins", "taxonomy-zotero-sync"), { recursive: true });
      fs.writeFileSync(path.join(vp, ".obsidian", "community-plugins.json"), '["taxonomy-zotero-sync"]\n');
      fs.writeFileSync(
        path.join(vp, ".obsidian", "plugins", "taxonomy-zotero-sync", "manifest.json"),
        '{"id":"taxonomy-zotero-sync","name":"Zotero Desk","version":"1.10.2"}\n'
      );
      fs.writeFileSync(path.join(vp, ".obsidian", "plugins", "taxonomy-zotero-sync", "main.js"), "console.log('zd');\n");
    }
    fs.writeFileSync(
      path.join(vSandbox, ".obsidian", "plugins", "taxonomy-zotero-sync", "data.json"),
      JSON.stringify({
        localPort: 23129,
        zoteroStoragePath: "/opt/zotero-sandbox/storage",
        libraryCursors: { "users/0": 53975 },
        lastSyncIso: "2026-12-25T22:00:00Z",
        literatureFolder: "_Literature_Notes",
        compactMode: true,
      }, null, 2)
    );
    fs.writeFileSync(
      path.join(vMain, ".obsidian", "plugins", "taxonomy-zotero-sync", "data.json"),
      JSON.stringify({
        localPort: 23119,
        zoteroStoragePath: "",
        libraryCursors: { "users/0": 51000 },
        lastSyncIso: "2026-12-24T12:00:00Z",
        literatureFolder: "_Literature_Notes",
        compactMode: false,
      }, null, 2)
    );
    const obsJson = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJson,
      JSON.stringify({ vaults: { alpha: { path: vSandbox }, beta: { path: vMain }, gamma: { path: vFresh } } }),
      "utf8"
    );
    const reg = new VaultRegistry({
      currentVaultPath: vSandbox,
      customObsidianJsonPaths: [obsJson],
      customSharedStatePath: path.join(sandbox, "fleet-state.json"),
    });
    const state = reg.loadState();
    const engine = new SyncEngine(reg);
    const dataActs = engine.buildSingleItemActions(
      state,
      "plugin-data",
      "taxonomy-zotero-sync",
      vSandbox,
      [vMain, vFresh],
      false
    );
    assert.equal(dataActs.length, 2);
    engine.executeActions(state, dataActs);

    const mainAfter = JSON.parse(fs.readFileSync(path.join(vMain, ".obsidian", "plugins", "taxonomy-zotero-sync", "data.json"), "utf8"));
    assert.equal(mainAfter.compactMode, true, "shared UI setting synced");
    assert.equal(mainAfter.localPort, 23119, "target production localPort preserved");
    assert.equal(mainAfter.zoteroStoragePath, "", "target zoteroStoragePath preserved");
    assert.deepEqual(mainAfter.libraryCursors, { "users/0": 51000 }, "target libraryCursors preserved");

    const freshAfter = JSON.parse(fs.readFileSync(path.join(vFresh, ".obsidian", "plugins", "taxonomy-zotero-sync", "data.json"), "utf8"));
    assert.equal(freshAfter.compactMode, true, "shared UI setting synced to fresh vault");
    assert.equal("localPort" in freshAfter, false, "sandbox localPort omitted so fresh vault uses DEFAULT_SETTINGS 23119");
    assert.equal("zoteroStoragePath" in freshAfter, false, "sandbox storage path omitted on fresh vault");

    // Once shared settings match, differing localPort (23129 vs 23119) must not report settings drift
    const postActs = engine.buildSingleItemActions(state, "plugin-data", "taxonomy-zotero-sync", vSandbox, [vMain, vFresh], false);
    assert.equal(postActs.length, 0, "per-vault localPort/storage differences must not trigger settings drift");

    const { inferSecretOwnerLabel } = require(path.join(tmpBuildDir, "secretRelay.js"));
    assert.equal(inferSecretOwnerLabel("taxonomy-zotero-sync-api-key"), "Zotero Desk");
    assert.equal(inferSecretOwnerLabel("taxonomy-pdf-triage-gemini"), "Taxonomy Triage");
    assert.equal(inferSecretOwnerLabel("evidence-loom-key"), "Evidence Loom");
    assert.equal(inferSecretOwnerLabel("citation-provenance-key"), "Citation Provenance Auditor");
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});
