import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import esbuild from "esbuild";

const require = createRequire(import.meta.url);
const projectRoot = process.cwd();

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vfs-deploy-"));
try {
  await esbuild.build({
    entryPoints: ["src/syncEngine.ts", "src/vaultRegistry.ts"],
    outdir: tmpDir,
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "es2021",
  });

  const { VaultRegistry } = require(path.join(tmpDir, "vaultRegistry.js"));
  const { SyncEngine, atomicWriteFile } = require(
    path.join(tmpDir, "syncEngine.js")
  );

  // Discover primary vault from OBSIDIAN_PRIMARY_VAULT or obsidian.json (preferring currently open / newest)
  const probeRegistry = new VaultRegistry({ currentVaultPath: projectRoot });
  const discovered = Array.from(probeRegistry.readObsidianJsonVaults().values());
  discovered.sort((a, b) => {
    if (Boolean(a.open) !== Boolean(b.open)) return a.open ? -1 : 1;
    return (b.ts || 0) - (a.ts || 0);
  });

  const primaryVault =
    process.env.OBSIDIAN_PRIMARY_VAULT || discovered[0]?.path;
  if (!primaryVault || !fs.existsSync(primaryVault)) {
    console.error(
      "Could not determine primary vault. Set OBSIDIAN_PRIMARY_VAULT=/path/to/vault."
    );
    process.exit(1);
  }

  const registry = new VaultRegistry({ currentVaultPath: primaryVault });
  const engine = new SyncEngine(registry);
  const state = registry.loadState();

  const pluginId = "vault-fleet-sync";
  const primaryPluginDir = path.join(
    primaryVault,
    ".obsidian",
    "plugins",
    pluginId
  );
  fs.mkdirSync(primaryPluginDir, { recursive: true });
  for (const file of ["manifest.json", "main.js", "styles.css"]) {
    atomicWriteFile(
      path.join(primaryPluginDir, file),
      fs.readFileSync(path.join(projectRoot, file))
    );
  }
  engine.togglePluginEnabledInVault(primaryVault, pluginId, true);

  const bootRes = engine.bootstrapSelfToFleet(state, pluginId, primaryVault);
  console.log(
    `[deploy] Bootstrapped ${pluginId} from ${path.basename(
      primaryVault
    )} across fleet (${bootRes.executedCount} target vault update(s)).`
  );

  const flagIdx = process.argv.indexOf("--sync-plugin");
  if (flagIdx !== -1 && process.argv[flagIdx + 1]) {
    const targetPluginId = process.argv[flagIdx + 1];
    const statuses = registry.getVaultStatuses(state);
    const targets = statuses
      .filter((v) => v.config.enabledInFleet && v.config.path !== primaryVault)
      .map((v) => v.config.path);
    const actions = engine.buildSingleItemActions(
      state,
      "plugin",
      targetPluginId,
      primaryVault,
      targets,
      true
    );
    const syncRes = engine.executeActions(state, actions);
    console.log(
      `[deploy] Synced ${targetPluginId} to ${syncRes.executedCount} target vault(s): ${actions
        .map((a) => a.targetVaultName)
        .join(", ")}`
    );
  }

  registry.saveState(state);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
