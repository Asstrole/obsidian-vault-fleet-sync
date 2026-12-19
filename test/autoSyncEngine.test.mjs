import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";
import { createRequire } from "node:module";
import esbuild from "esbuild";

const require = createRequire(import.meta.url);

const tmpBuildDir = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-autosync-build-"));
after(() => {
  fs.rmSync(tmpBuildDir, { recursive: true, force: true });
});

await esbuild.build({
  entryPoints: [
    "src/autoSyncEngine.ts",
    "src/syncEngine.ts",
    "src/vaultRegistry.ts",
    "src/bentoBanners.ts",
  ],
  outdir: tmpBuildDir,
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "es2021",
});

const {
  AUTO_SYNC_WATERMARK_PRUNE_MS,
  acquireAutoSyncLock,
  isInboundWatermarkMatch,
  makeWatermarkKey,
  planAutoSyncActions,
  readAutoSyncWatermarks,
  recordAutoSyncWatermarks,
  runAutoSyncPass,
  verifyPluginIntegrity,
  writeAutoSyncWatermarks,
} = require(path.join(tmpBuildDir, "autoSyncEngine.js"));
const { SyncEngine } = require(path.join(tmpBuildDir, "syncEngine.js"));
const {
  AUTO_SYNC_DEFAULT_DEBOUNCE_MS,
  AUTO_SYNC_MAX_DEBOUNCE_MS,
  AUTO_SYNC_MAX_LOG_ENTRIES,
  AUTO_SYNC_MIN_DEBOUNCE_MS,
  VaultRegistry,
} = require(path.join(tmpBuildDir, "vaultRegistry.js"));
const { renderAutoSyncBeaconSVG } = require(
  path.join(tmpBuildDir, "bentoBanners.js")
);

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
    JSON.stringify({ enabledCssSnippets: opts.enabledSnippets || [] }, null, 2)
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
    if (p.rawManifest !== undefined) {
      fs.writeFileSync(mfPath, p.rawManifest);
    } else {
      fs.writeFileSync(
        mfPath,
        JSON.stringify({
          id: p.id,
          name: p.name || p.id,
          version: p.version || "1.0.0",
          author: "Tester",
        })
      );
    }
    if (p.code !== null) {
      fs.writeFileSync(
        mainPath,
        p.code !== undefined ? p.code : "module.exports = {};"
      );
    }
    if (p.data) {
      fs.writeFileSync(
        path.join(pDir, "data.json"),
        JSON.stringify(p.data, null, 2)
      );
    }
    if (p.extraTempFile) {
      fs.writeFileSync(path.join(pDir, "main.js.vfs-tmp-999"), "partial");
    }
    if (p.mtimeMs) {
      const t = new Date(p.mtimeMs);
      fs.utimesSync(mfPath, t, t);
      if (fs.existsSync(mainPath)) {
        fs.utimesSync(mainPath, t, t);
      }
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
    fs.writeFileSync(cssPath, t.css ?? "body { color: inherit; }");
    if (t.mtimeMs) {
      const d = new Date(t.mtimeMs);
      fs.utimesSync(mfPath, d, d);
      fs.utimesSync(cssPath, d, d);
    }
  }

  return vDir;
}

function setupFleet(sandbox, vaults) {
  const obsJsonPath = path.join(sandbox, "obsidian.json");
  const map = {};
  vaults.forEach((vPath, idx) => {
    map[`v${idx + 1}`] = { path: vPath, open: idx === 0 };
  });
  fs.writeFileSync(obsJsonPath, JSON.stringify({ vaults: map }));
  const registry = new VaultRegistry({
    currentVaultPath: vaults[0],
    customObsidianJsonPaths: [obsJsonPath],
    customSharedStatePath: path.join(sandbox, "vault-fleet-sync.json"),
  });
  const engine = new SyncEngine(registry);
  const state = registry.loadState();
  return { registry, engine, state };
}

test("loadState migrates legacy v1.4.0 state with autoSync disabled and safe defaults", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-as-migrate-"));
  try {
    const alpha = createMockVault(sandbox, "Alpha");
    const obsJsonPath = path.join(sandbox, "obsidian.json");
    fs.writeFileSync(
      obsJsonPath,
      JSON.stringify({ vaults: { v1: { path: alpha, open: true } } })
    );
    const sharedPath = path.join(sandbox, "vault-fleet-sync.json");
    fs.writeFileSync(
      sharedPath,
      JSON.stringify({
        schemaVersion: 1,
        vaults: {},
        syncCategories: { communityPlugins: true },
        secretSync: { enabled: false },
        startupDriftCheck: true,
        maxBackupsPerVault: 10,
      })
    );

    const registry = new VaultRegistry({
      currentVaultPath: alpha,
      customObsidianJsonPaths: [obsJsonPath],
      customSharedStatePath: sharedPath,
    });
    const migrated = registry.loadState();
    assert.equal(migrated.autoSync.enabled, false);
    assert.equal(migrated.autoSync.communityPlugins, true);
    assert.equal(migrated.autoSync.enableNewPlugins, false);
    assert.equal(migrated.autoSync.cssSnippets, false);
    assert.equal(migrated.autoSync.themes, false);
    assert.equal(migrated.autoSync.debounceMs, AUTO_SYNC_DEFAULT_DEBOUNCE_MS);
    assert.equal(migrated.autoSync.showToasts, true);
    assert.deepEqual(migrated.autoSync.recentLog, []);

    // Clamps debounce bounds and caps log length at 20
    const manyEntries = Array.from({ length: 28 }, (_, i) => ({
      timestamp: `2026-12-19T12:${String(i % 60).padStart(2, "0")}:00.000Z`,
      sourceVaultName: "Alpha",
      targetVaultNames: ["Beta"],
      items: [`sample-plugin@1.0.${i}`],
      actionsCount: 1,
    }));
    fs.writeFileSync(
      sharedPath,
      JSON.stringify({
        ...migrated,
        autoSync: {
          ...migrated.autoSync,
          debounceMs: 250,
          recentLog: manyEntries,
        },
      })
    );
    const clampedLow = registry.loadState();
    assert.equal(clampedLow.autoSync.debounceMs, AUTO_SYNC_MIN_DEBOUNCE_MS);
    assert.equal(clampedLow.autoSync.recentLog.length, AUTO_SYNC_MAX_LOG_ENTRIES);

    fs.writeFileSync(
      sharedPath,
      JSON.stringify({
        ...migrated,
        autoSync: {
          ...migrated.autoSync,
          debounceMs: 99999,
        },
      })
    );
    const clampedHigh = registry.loadState();
    assert.equal(clampedHigh.autoSync.debounceMs, AUTO_SYNC_MAX_DEBOUNCE_MS);
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("planAutoSyncActions enforces additive, newer-only, exclusion, and integrity invariants", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-as-plan-"));
  try {
    const baseTs = 1_700_000_000_000;
    const alpha = createMockVault(sandbox, "Alpha", {
      enabledPlugins: ["new-plug", "upgrade-plug", "downgrade-plug", "same-newer", "same-skew"],
      plugins: [
        {
          id: "new-plug",
          name: "New Plug",
          version: "1.0.0",
          code: "module.exports = 'new';",
          data: { apiKey: "secret-never-copy" },
        },
        {
          id: "upgrade-plug",
          name: "Upgrade Plug",
          version: "1.3.0",
          code: "module.exports = 'v1.3';",
        },
        {
          id: "downgrade-plug",
          name: "Downgrade Plug",
          version: "1.2.0",
          code: "module.exports = 'old';",
        },
        {
          id: "same-newer",
          name: "Same Newer",
          version: "2.0.0",
          code: "module.exports = 'alpha-newer';",
          mtimeMs: baseTs + 5000,
        },
        {
          id: "same-skew",
          name: "Same Skew",
          version: "2.0.0",
          code: "module.exports = 'alpha-skew';",
          mtimeMs: baseTs + 1000,
        },
        {
          id: "excluded-plug",
          name: "Excluded Plug",
          version: "1.0.0",
          code: "module.exports = 'excluded';",
        },
        {
          id: "bad-json",
          rawManifest: "{ not valid json",
          code: "module.exports = 'bad';",
        },
        {
          id: "zero-byte",
          name: "Zero Byte",
          version: "1.0.0",
          code: "",
        },
        {
          id: "missing-main",
          name: "Missing Main",
          version: "1.0.0",
          code: null,
        },
        {
          id: "temp-present",
          name: "Temp Present",
          version: "1.0.0",
          code: "module.exports = 'ok';",
          extraTempFile: true,
        },
      ],
      snippets: [
        { name: "new-snip", css: ".a { color: red; }", mtimeMs: baseTs + 5000 },
        { name: "upd-snip", css: ".b { color: blue; }", mtimeMs: baseTs + 5000 },
      ],
      themes: [
        { name: "Nordic", version: "2.0.0", css: "body { color: #000; }", mtimeMs: baseTs + 5000 },
        { name: "OlderTheme", version: "1.0.0", css: "body { color: #111; }", mtimeMs: baseTs + 5000 },
      ],
    });

    const beta = createMockVault(sandbox, "Beta", {
      enabledPlugins: ["upgrade-plug", "downgrade-plug", "beta-only"],
      plugins: [
        {
          id: "upgrade-plug",
          name: "Upgrade Plug",
          version: "1.2.0",
          code: "module.exports = 'v1.2';",
        },
        {
          id: "downgrade-plug",
          name: "Downgrade Plug",
          version: "1.3.0",
          code: "module.exports = 'newer';",
        },
        {
          id: "same-newer",
          name: "Same Newer",
          version: "2.0.0",
          code: "module.exports = 'beta-old';",
          mtimeMs: baseTs,
        },
        {
          id: "same-skew",
          name: "Same Skew",
          version: "2.0.0",
          code: "module.exports = 'beta-same';",
          mtimeMs: baseTs,
        },
        {
          id: "beta-only",
          name: "Beta Only",
          version: "1.0.0",
          code: "module.exports = 'keep';",
        },
      ],
      snippets: [
        { name: "upd-snip", css: ".b { color: green; }", mtimeMs: baseTs },
      ],
      themes: [
        { name: "Nordic", version: "1.5.0", css: "body { color: #222; }", mtimeMs: baseTs },
        { name: "OlderTheme", version: "2.0.0", css: "body { color: #333; }", mtimeMs: baseTs },
      ],
    });

    const research = createMockVault(sandbox, "Research");
    const archive = createMockVault(sandbox, "Archive");

    const { engine, state } = setupFleet(sandbox, [alpha, beta, research, archive]);
    const normA = fs.realpathSync(alpha);
    const normB = fs.realpathSync(beta);
    const normR = fs.realpathSync(research);
    const normAr = fs.realpathSync(archive);

    state.vaults[normB].excludedPlugins = ["excluded-plug"];
    state.vaults[normR].excludeFromAutoSync = true;
    state.vaults[normAr].enabledInFleet = false;

    const snap = engine.buildFleetSnapshot(state);

    // Off by default -> empty plan
    assert.deepEqual(planAutoSyncActions(snap, state, normA), []);

    // Armed with default plugins-only and enableNewPlugins: false
    state.autoSync.enabled = true;
    const actionsDefault = planAutoSyncActions(snap, state, normA);
    assert.ok(actionsDefault.every((a) => a.targetVaultPath === normB));
    assert.ok(actionsDefault.every((a) => a.operation !== "remove"));
    assert.ok(actionsDefault.every((a) => a.category === "plugin"));

    const byItem = Object.fromEntries(actionsDefault.map((a) => [a.itemId, a]));
    assert.equal(byItem["new-plug"].operation, "install");
    assert.equal(byItem["new-plug"].enableInTarget, false);
    assert.equal(byItem["upgrade-plug"].operation, "update");
    assert.equal(byItem["upgrade-plug"].changeKind, "upgrade");
    assert.equal(byItem["same-newer"].changeKind, "replace");
    assert.equal(byItem["same-skew"], undefined, "within 1500ms skew window is skipped");
    assert.equal(byItem["downgrade-plug"], undefined, "downgrade refused");
    assert.equal(byItem["beta-only"], undefined, "auto-delete refused");
    assert.equal(byItem["excluded-plug"], undefined, "excluded plugin skipped");
    assert.equal(byItem["bad-json"], undefined, "malformed manifest rejected");
    assert.equal(byItem["zero-byte"], undefined, "0-byte main.js rejected");
    assert.equal(byItem["missing-main"], undefined, "missing main.js rejected");
    assert.equal(byItem["temp-present"], undefined, "staging tmp file rejected");

    // Excluded vault cannot trigger auto-sync
    assert.deepEqual(planAutoSyncActions(snap, state, normR), []);

    // enableNewPlugins: true sets enableInTarget for installs only
    state.autoSync.enableNewPlugins = true;
    state.autoSync.cssSnippets = true;
    state.autoSync.themes = true;
    const actionsAll = planAutoSyncActions(snap, state, normA);
    const newPlugAct = actionsAll.find((a) => a.itemId === "new-plug");
    const upgPlugAct = actionsAll.find((a) => a.itemId === "upgrade-plug");
    assert.equal(newPlugAct.enableInTarget, true);
    assert.equal(upgPlugAct.enableInTarget, false);

    assert.ok(actionsAll.some((a) => a.category === "snippet" && a.itemId === "new-snip" && a.operation === "install"));
    assert.ok(actionsAll.some((a) => a.category === "snippet" && a.itemId === "upd-snip" && a.operation === "update"));
    assert.ok(actionsAll.some((a) => a.category === "theme" && a.itemId === "Nordic" && a.changeKind === "upgrade"));
    assert.ok(!actionsAll.some((a) => a.category === "theme" && a.itemId === "OlderTheme"));

    // Direct integrity check helper reasons
    assert.equal(
      verifyPluginIntegrity(path.join(alpha, ".obsidian", "plugins", "bad-json")).ok,
      false
    );
    assert.equal(
      verifyPluginIntegrity(path.join(alpha, ".obsidian", "plugins", "zero-byte")).ok,
      false
    );
    assert.equal(
      verifyPluginIntegrity(path.join(alpha, ".obsidian", "plugins", "new-plug")).ok,
      true
    );
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("watermarks prevent echo loops across windows and runAutoSyncPass creates rollback snapshots and logs", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-as-loop-"));
  try {
    const alpha = createMockVault(sandbox, "Alpha", {
      enabledPlugins: ["plugin-x"],
      plugins: [
        {
          id: "plugin-x",
          name: "Plugin X",
          version: "1.6.0",
          code: "module.exports = 'v1.6.0';",
          data: { token: "keep-local" },
        },
      ],
    });
    const beta = createMockVault(sandbox, "Beta");

    const { registry, engine, state } = setupFleet(sandbox, [alpha, beta]);
    const normA = fs.realpathSync(alpha);
    const normB = fs.realpathSync(beta);

    state.autoSync.enabled = true;
    state.autoSync.communityPlugins = true;
    registry.saveState(state);

    // Direct watermark helper test + 0600 mode check
    const wmPath = registry.getAutoSyncWatermarksPath();
    const t0 = 1_700_000_100_000;
    recordAutoSyncWatermarks(
      wmPath,
      [
        {
          vaultPath: normB,
          category: "plugin",
          itemId: "plugin-x",
          codeHash: "hash1",
          version: "1.0.0",
        },
      ],
      t0
    );
    if (process.platform !== "win32") {
      assert.equal(fs.statSync(wmPath).mode & 0o777, 0o600);
    }
    const readWm = readAutoSyncWatermarks(wmPath);
    assert.equal(
      isInboundWatermarkMatch(readWm, normB, "plugin", "plugin-x", "hash1"),
      true
    );
    assert.equal(
      isInboundWatermarkMatch(readWm, normB, "plugin", "plugin-x", "hash2"),
      false
    );

    // Prunes entries older than 24h
    const staleKey = makeWatermarkKey(normA, "plugin", "old-plug");
    writeAutoSyncWatermarks(
      wmPath,
      {
        ...readWm,
        [staleKey]: {
          codeHash: "stale",
          version: "0.1.0",
          writtenAt: t0 - AUTO_SYNC_WATERMARK_PRUNE_MS - 1000,
        },
      },
      t0
    );
    assert.equal(staleKey in readAutoSyncWatermarks(wmPath), false);

    // End-to-end auto-sync pass from Alpha -> Beta
    const run1 = runAutoSyncPass({
      registry,
      syncEngine: engine,
      triggerVaultPath: normA,
      now: t0,
    });
    assert.equal(run1.ran, true);
    assert.equal(run1.executedCount, 1);
    assert.equal(run1.failedCount, 0);
    assert.deepEqual(run1.items, ["plugin-x@1.6.0"]);
    assert.deepEqual(run1.targetVaultNames, ["Beta"]);
    assert.equal(
      fs.existsSync(path.join(normB, ".obsidian", "plugins", "plugin-x", "main.js")),
      true
    );
    assert.equal(
      fs.existsSync(path.join(normB, ".obsidian", "plugins", "plugin-x", "data.json")),
      false,
      "data.json is never copied by auto-sync"
    );
    assert.equal(
      engine.listVaultBackups(normB).length,
      1,
      "rollback snapshot created in target vault"
    );

    const savedState = registry.loadState();
    assert.equal(savedState.autoSync.recentLog.length, 1);
    assert.deepEqual(savedState.autoSync.recentLog[0].items, ["plugin-x@1.6.0"]);

    // Follow-up pass triggered by Beta sees matching inbound watermark and skips echoing back
    const run2 = runAutoSyncPass({
      registry,
      syncEngine: engine,
      triggerVaultPath: normB,
      now: t0 + 1000,
    });
    assert.equal(run2.ran, false);
    assert.equal(run2.skippedReason, "no-actions");
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("acquireAutoSyncLock enforces atomic exclusion, 0600 permissions, stale takeover, and safe release", () => {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-as-lock-"));
  try {
    const alpha = createMockVault(sandbox, "Alpha");
    const beta = createMockVault(sandbox, "Beta");
    const lockPath = path.join(sandbox, "vault-fleet-autosync.lock.json");

    const h1 = acquireAutoSyncLock(lockPath, alpha, { now: 1000, ttlMs: 5000, pid: 101 });
    assert.ok(h1, "first lock acquired");
    if (process.platform !== "win32") {
      assert.equal(fs.statSync(lockPath).mode & 0o777, 0o600);
    }

    const hBusy = acquireAutoSyncLock(lockPath, beta, { now: 2000, ttlMs: 5000, pid: 202 });
    assert.equal(hBusy, null, "active lock blocks second window");

    // Stale lock takeover after expiresAt <= now
    const h2 = acquireAutoSyncLock(lockPath, beta, { now: 7000, ttlMs: 5000, pid: 202 });
    assert.ok(h2, "stale lock taken over");

    // Old handle releasing MUST NOT delete the new holder's lock
    h1.release();
    assert.equal(fs.existsSync(lockPath), true);

    // New holder releasing cleans up the file
    h2.release();
    assert.equal(fs.existsSync(lockPath), false);

    // runAutoSyncPass skips with lock-busy when another window holds the lock
    const { registry, engine, state } = setupFleet(sandbox, [alpha, beta]);
    state.autoSync.enabled = true;
    registry.saveState(state);
    const activeLock = acquireAutoSyncLock(
      registry.getAutoSyncLockPath(),
      beta,
      { now: 50_000, ttlMs: 20_000, pid: 303 }
    );
    assert.ok(activeLock);
    const blockedRun = runAutoSyncPass({
      registry,
      syncEngine: engine,
      triggerVaultPath: alpha,
      now: 51_000,
    });
    assert.equal(blockedRun.ran, false);
    assert.equal(blockedRun.skippedReason, "lock-busy");
    activeLock.release();
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
});

test("renderAutoSyncBeaconSVG emits valid SVG for armed and standby states across themes and sizes", () => {
  for (const armed of [true, false]) {
    for (const theme of ["dark", "light"]) {
      for (const size of ["sm", "md"]) {
        const svg = renderAutoSyncBeaconSVG(armed, theme, size);
        const expectedPx = size === "sm" ? 18 : 28;
        assert.ok(svg.startsWith("<svg "));
        assert.ok(svg.endsWith("</svg>"));
        assert.ok(svg.includes('viewBox="0 0 32 32"'));
        assert.ok(svg.includes(`width="${expectedPx}" height="${expectedPx}"`));
        assert.ok(!/NaN|undefined|\u{1F338}/u.test(svg));
        if (armed) {
          assert.ok(svg.includes("vfs-beacon-ring-outer"));
          assert.ok(svg.includes("vfs-beacon-ring-inner"));
        } else {
          assert.ok(svg.includes("is-standby"));
        }
      }
    }
  }
});
