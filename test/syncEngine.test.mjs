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
  SyncEngine,
  bindingsEqual,
  buildHotkeyMatrix,
  compareVersions,
  formatHotkeyChord,
  normalizeHotkeyBindings,
  resolveHotkeyOwnerPluginId,
  scrubSecretsFromJson,
} = require(path.join(tmpBuildDir, "syncEngine.js"));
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

    const alphaApp = makeMockApp({
      "sample-ai-gemini": "AIzaSyMockKeyForTestingOnly1234567890",
      "sample-ai-library": "LibraryMockKey987654321",
    });
    const betaApp = makeMockApp({});

    assert.equal(hasSecretStorage(alphaApp), true);
    assert.equal(hasSecretStorage({}), false);

    // Push from Alpha to local relay
    const pushRes = pushSecretsToRelay(alphaApp, relayPath, "/vaults/Alpha", "Alpha");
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
    const betaRowsBefore = buildSecretMatrixRows(betaApp, relayPath);
    assert.equal(betaRowsBefore.length, 2);
    assert.equal(betaRowsBefore[0].needsPull, true);
    assert.equal("value" in (betaRowsBefore[0].relayEntry || {}), false);
    assert.ok(
      maskSecretSummary(betaRowsBefore[0].relayEntry.charLength).startsWith("••••••••")
    );

    // Pull missing into Beta
    const pullRes = pullSecretsFromRelay(betaApp, relayPath, "/vaults/Beta");
    assert.deepEqual(pullRes.pulledIds.sort(), [
      "sample-ai-gemini",
      "sample-ai-library",
    ]);
    assert.equal(
      betaApp.secretStorage.getSecret("sample-ai-gemini"),
      "AIzaSyMockKeyForTestingOnly1234567890"
    );

    // Second pull detects identical fingerprints and skips redundant writes
    const pullAgain = pullSecretsFromRelay(betaApp, relayPath, "/vaults/Beta");
    assert.equal(pullAgain.pulledIds.length, 0);
    assert.equal(pullAgain.alreadySyncedIds.length, 2);

    // Non-overwrite protects differing target values unless overwriteExisting is true
    betaApp.secretStorage.setSecret("sample-ai-gemini", "CustomBetaOnlyKey");
    const pullSafe = pullSecretsFromRelay(betaApp, relayPath, "/vaults/Beta", {
      overwriteExisting: false,
    });
    assert.deepEqual(pullSafe.skippedExistingIds, ["sample-ai-gemini"]);
    assert.equal(
      betaApp.secretStorage.getSecret("sample-ai-gemini"),
      "CustomBetaOnlyKey"
    );

    const pullForce = pullSecretsFromRelay(betaApp, relayPath, "/vaults/Beta", {
      onlySecretIds: ["sample-ai-gemini"],
      overwriteExisting: true,
    });
    assert.deepEqual(pullForce.pulledIds, ["sample-ai-gemini"]);
    assert.equal(
      betaApp.secretStorage.getSecret("sample-ai-gemini"),
      "AIzaSyMockKeyForTestingOnly1234567890"
    );

    // Multi-vault pull preserves every vault's syncedVaults entry without clobbering
    const researchApp = makeMockApp({});
    const archiveApp = makeMockApp({});
    assert.equal(pullSecretsFromRelay(researchApp, relayPath, "/vaults/Research").pulledIds.length, 2);
    assert.equal(pullSecretsFromRelay(archiveApp, relayPath, "/vaults/Archive").pulledIds.length, 2);
    const afterMulti = readSecretRelayFile(relayPath);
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
    assert.equal(removeSecretFromRelay(relayPath, "sample-ai-library"), true);
    assert.equal(buildSecretMatrixRows(makeMockApp({}), relayPath).length, 1);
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

test("renderFleetTabBentoSVG renders valid pure-vector dark and light SVGs for all 5 tabs", () => {
  const tabIds = ["plugins", "appearance", "core", "secrets", "vaults"];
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
