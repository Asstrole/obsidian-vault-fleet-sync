import * as fs from "fs";
import * as path from "path";
import { FileSystemAdapter, Notice, Plugin } from "obsidian";
import { FleetTabId } from "./bentoBanners";
import { FleetMatrixView, VIEW_TYPE_FLEET_MATRIX } from "./fleetMatrixView";
import { SyncPreviewModal } from "./previewModal";
import {
  buildSecretMatrixRows,
  computeVaultWatchDelayMs,
  hasSecretStorage,
  pullSecretsFromRelay,
  PullSecretsResult,
  pushSecretsToRelay,
  PushSecretsResult,
  removeSecretFromRelay,
  wipeSecretRelayFile,
} from "./secretRelay";
import { VaultFleetSyncSettingTab } from "./settingsTab";
import { SyncEngine } from "./syncEngine";
import {
  BulkSyncMode,
  SharedFleetState,
  SyncAction,
  SyncExecutionResult,
} from "./types";
import { normalizeVaultPath, VaultRegistry } from "./vaultRegistry";

interface InternalPluginsManager {
  loadManifests?: () => Promise<void>;
  enablePluginAndSave?: (id: string) => Promise<void>;
  disablePluginAndSave?: (id: string) => Promise<void>;
  enabledPlugins?: Set<string>;
}

interface InternalHotkeyManager {
  load?: () => Promise<void> | void;
}

export default class VaultFleetSyncPlugin extends Plugin {
  private registry!: VaultRegistry;
  private syncEngine!: SyncEngine;
  private fleetState!: SharedFleetState;
  private currentVaultPath = "";
  private statusBarEl: HTMLElement | null = null;
  private lastFocusSecretCheckMs = 0;
  private secretRelayWatcher: fs.FSWatcher | null = null;
  private secretRelayWatchTimer: number | null = null;
  private lastRelaySignature = "";

  public async onload(): Promise<void> {
    if (!(this.app.vault.adapter instanceof FileSystemAdapter)) {
      new Notice("Vault Fleet Sync requires the desktop filesystem adapter.");
      return;
    }

    this.currentVaultPath = normalizeVaultPath(
      this.app.vault.adapter.getBasePath()
    );
    const configDirName = this.app.vault.configDir;

    this.registry = new VaultRegistry({
      currentVaultPath: this.currentVaultPath,
      currentConfigDirName: configDirName,
    });
    this.syncEngine = new SyncEngine(this.registry, configDirName);

    const localFallback = (await this.loadData()) as Partial<SharedFleetState> | null;
    this.fleetState = this.registry.loadState(localFallback);
    await this.saveFleetState();

    this.registerView(
      VIEW_TYPE_FLEET_MATRIX,
      (leaf) => new FleetMatrixView(leaf, this)
    );

    this.addRibbonIcon("layers", "Open fleet matrix", async () => {
      await this.activateMatrixView();
    });

    this.statusBarEl = this.addStatusBarItem();
    this.statusBarEl.addClass("vfs-statusbar-item");
    this.statusBarEl.addEventListener("click", () => {
      void this.activateMatrixView();
    });

    this.addCommand({
      id: "open-fleet-matrix",
      name: "Open fleet matrix",
      callback: async () => {
        await this.activateMatrixView();
      },
    });

    this.addCommand({
      id: "preview-and-sync-fleet",
      name: "Sync from this vault to the fleet (preview first)",
      callback: () => {
        this.openSyncPreview(this.currentVaultPath);
      },
    });

    this.addCommand({
      id: "bootstrap-self-across-fleet",
      name: "Install or update this plugin in all active vaults",
      callback: async () => {
        await this.bootstrapSelfAcrossFleet();
      },
    });

    this.addCommand({
      id: "check-fleet-drift",
      name: "Check fleet plugin drift",
      callback: () => {
        this.runDriftCheck(true);
      },
    });

    this.addCommand({
      id: "open-secrets-manager",
      name: "Open secrets and keys manager",
      callback: async () => {
        await this.openSecretsTab();
      },
    });

    this.addCommand({
      id: "push-local-secrets",
      name: "Push local secrets to fleet relay",
      callback: () => {
        this.pushCurrentVaultSecretsToRelay(undefined, { silent: false, forceEnable: false });
      },
    });

    this.addCommand({
      id: "pull-shared-secrets",
      name: "Pull shared secrets into this vault",
      callback: () => {
        this.pullSharedSecretsIntoCurrentVault({ silent: false, force: true });
      },
    });

    this.addSettingTab(new VaultFleetSyncSettingTab(this.app, this));

    this.app.workspace.onLayoutReady(() => {
      this.updateStatusBar();
      this.runAutoSecretPullIfEnabled();
      this.startSecretRelayWatcher();
      if (this.fleetState.startupDriftCheck) {
        this.runDriftCheck(false);
      }

      const hostWin = this.app.workspace.containerEl?.win;
      if (hostWin) {
        this.registerDomEvent(hostWin, "focus", () => {
          const now = Date.now();
          if (now - this.lastFocusSecretCheckMs < 2000) return;
          this.lastFocusSecretCheckMs = now;
          this.runAutoSecretPullIfEnabled();
        });
      }
    });
  }

  public onunload(): void {
    this.stopSecretRelayWatcher();
    // Workspace leaves are preserved per Obsidian plugin guidelines
  }

  public getCurrentVaultPath(): string {
    return this.currentVaultPath;
  }

  public getRegistry(): VaultRegistry {
    return this.registry;
  }

  public getSyncEngine(): SyncEngine {
    return this.syncEngine;
  }

  public getFleetState(): SharedFleetState {
    this.reloadStateFromDisk();
    return this.fleetState;
  }

  public reloadStateFromDisk(): void {
    this.fleetState = this.registry.loadState(this.fleetState);
  }

  public async saveFleetState(): Promise<void> {
    try {
      this.registry.saveState(this.fleetState);
    } catch {
      // Fallback to vault-local plugin data.json if global config dir is read-only
    }
    await this.saveData(this.fleetState);
    this.updateStatusBar();
  }

  public async executeSyncActions(
    actions: SyncAction[]
  ): Promise<SyncExecutionResult> {
    const res = this.syncEngine.executeActions(this.fleetState, actions);
    await this.saveData(this.fleetState);

    const currentVaultPluginActions = actions.filter(
      (a) =>
        a.selected &&
        a.category === "plugin" &&
        a.targetVaultPath === this.currentVaultPath
    );
    if (currentVaultPluginActions.length > 0) {
      await this.hotReloadCurrentVaultPlugins(currentVaultPluginActions);
    }

    const touchedCurrentHotkeys = actions.some(
      (a) =>
        a.selected &&
        a.category === "hotkeys" &&
        a.targetVaultPath === this.currentVaultPath
    );
    if (touchedCurrentHotkeys) {
      await this.reloadCurrentVaultHotkeys();
    }

    if (res.failedActions.length > 0) {
      const first = res.failedActions[0];
      new Notice(
        `Vault Fleet Sync: ${res.failedActions.length} action(s) failed. ${first.action.targetVaultName}: ${first.error}`,
        9000
      );
    }

    this.updateStatusBar();
    this.refreshOpenViews();
    return res;
  }

  /**
   * Opens the bulk sync preview from `sourceVaultPath`, with a mode switch between
   * safe "Add & update" and "Mirror exactly". Nothing is written until confirmed.
   */
  public openSyncPreview(
    sourceVaultPath: string,
    opts: { targets?: string[]; mode?: BulkSyncMode; onAfterSync?: () => void } = {}
  ): void {
    this.reloadStateFromDisk();
    const build = (o: { mode: BulkSyncMode; uninstallExtras: boolean }) =>
      this.syncEngine.buildBulkSyncPlan(this.fleetState, sourceVaultPath, opts.targets, {
        mode: o.mode,
        uninstallExtras: o.uninstallExtras,
        protectedPluginIds: [this.manifest.id],
      });
    let plan;
    try {
      plan = build({ mode: opts.mode || "update", uninstallExtras: false });
    } catch (err) {
      new Notice(
        `Vault Fleet Sync: could not build the sync plan. ${err instanceof Error ? err.message : String(err)}`,
        8000
      );
      return;
    }
    new SyncPreviewModal(
      this.app,
      plan,
      async (actions) => this.executeSyncActions(actions),
      opts.onAfterSync || (() => this.refreshOpenViews()),
      build
    ).open();
  }

  public async togglePluginInVault(
    vaultPath: string,
    pluginId: string,
    enabled: boolean
  ): Promise<void> {
    if (vaultPath === this.currentVaultPath) {
      const mgr = this.getInternalPluginsManager();
      if (mgr) {
        if (enabled && mgr.enablePluginAndSave) {
          await mgr.enablePluginAndSave(pluginId);
          this.updateStatusBar();
          return;
        } else if (!enabled && mgr.disablePluginAndSave) {
          await mgr.disablePluginAndSave(pluginId);
          this.updateStatusBar();
          return;
        }
      }
    }
    this.syncEngine.togglePluginEnabledInVault(vaultPath, pluginId, enabled);
    this.updateStatusBar();
  }

  public async bootstrapSelfAcrossFleet(): Promise<void> {
    this.reloadStateFromDisk();
    const res = this.syncEngine.bootstrapSelfToFleet(
      this.fleetState,
      this.manifest.id,
      this.currentVaultPath
    );
    await this.saveData(this.fleetState);
    this.updateStatusBar();
    this.refreshOpenViews();

    if (res.executedCount === 0) {
      new Notice("Vault Fleet Sync is already up to date in all active vaults.");
    } else {
      new Notice(
        `Installed or updated Vault Fleet Sync in ${res.executedCount} vault(s).`
      );
    }
  }

  public async activateMatrixView(initialTab?: FleetTabId): Promise<void> {
    const { workspace } = this.app;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_FLEET_MATRIX);
    if (existing.length > 0) {
      await workspace.revealLeaf(existing[0]);
      const view = existing[0].view;
      if (view instanceof FleetMatrixView) {
        if (initialTab) {
          view.setActiveTab(initialTab);
        } else {
          view.refresh();
        }
      }
      return;
    }

    const leaf = workspace.getLeaf("tab");
    await leaf.setViewState({
      type: VIEW_TYPE_FLEET_MATRIX,
      active: true,
    });
    await workspace.revealLeaf(leaf);
    if (initialTab && leaf.view instanceof FleetMatrixView) {
      leaf.view.setActiveTab(initialTab);
    }
  }

  public async openSecretsTab(): Promise<void> {
    await this.activateMatrixView("secrets");
  }

  public getSecretRelayStatus(): {
    supported: boolean;
    enabled: boolean;
    autoPullOnOpen: boolean;
    autoPushOnSave: boolean;
    currentVaultExcluded: boolean;
    localCount: number;
    relayCount: number;
    pullableCount: number;
  } {
    this.reloadStateFromDisk();
    const supported = hasSecretStorage(this.app);
    const currentCfg = this.fleetState.vaults[this.currentVaultPath];
    const rows = supported
      ? buildSecretMatrixRows(this.app, this.registry.getSecretRelayPath())
      : [];
    return {
      supported,
      enabled: Boolean(this.fleetState.secretSync?.enabled),
      autoPullOnOpen: Boolean(this.fleetState.secretSync?.autoPullOnOpen),
      autoPushOnSave: Boolean(this.fleetState.secretSync?.autoPushOnSave),
      currentVaultExcluded: Boolean(currentCfg?.excludeFromSecrets),
      localCount: rows.filter((r) => Boolean(r.localMeta)).length,
      relayCount: rows.filter((r) => Boolean(r.relayEntry)).length,
      pullableCount: rows.filter((r) => r.needsPull).length,
    };
  }

  public pushCurrentVaultSecretsToRelay(
    secretIds?: string[],
    options: { silent?: boolean; forceEnable?: boolean } = {}
  ): PushSecretsResult & { relayEnabled: boolean; excluded: boolean } {
    this.reloadStateFromDisk();
    const currentCfg = this.fleetState.vaults[this.currentVaultPath];
    const vaultName = currentCfg?.name || this.app.vault.getName();
    if (currentCfg?.excludeFromSecrets) {
      if (!options.silent) {
        new Notice(
          `Vault Fleet Sync: "${vaultName}" is excluded from local secret sync.`
        );
      }
      return {
        pushedIds: [],
        skippedEmptyIds: [],
        unsupported: false,
        relayEnabled: Boolean(this.fleetState.secretSync?.enabled),
        excluded: true,
      };
    }

    if (!this.fleetState.secretSync?.enabled && !options.forceEnable) {
      if (!options.silent) {
        new Notice(
          "Vault Fleet Sync: Enable the local SecretStorage relay in Secrets & keys first."
        );
      }
      return {
        pushedIds: [],
        skippedEmptyIds: [],
        unsupported: false,
        relayEnabled: false,
        excluded: false,
      };
    }

    const res = pushSecretsToRelay(
      this.app,
      this.registry.getSecretRelayPath(),
      this.currentVaultPath,
      vaultName,
      secretIds
    );
    if (!options.silent) {
      if (res.unsupported) {
        new Notice(
          "Vault Fleet Sync: Obsidian SecretStorage requires Obsidian 1.11.4 or newer."
        );
      } else if (res.pushedIds.length > 0) {
        new Notice(
          `Vault Fleet Sync: Pushed ${res.pushedIds.length} secret(s) from ${vaultName} to the local relay.`
        );
      } else {
        new Notice(`Vault Fleet Sync: No non-empty secrets found in ${vaultName}.`);
      }
    }
    this.refreshOpenViews();
    return {
      ...res,
      relayEnabled: Boolean(this.fleetState.secretSync?.enabled),
      excluded: false,
    };
  }

  public pullSharedSecretsIntoCurrentVault(
    options: {
      secretIds?: string[];
      silent?: boolean;
      force?: boolean;
      overwriteExisting?: boolean;
    } = {}
  ): PullSecretsResult & { relayEnabled: boolean; excluded: boolean } {
    this.reloadStateFromDisk();
    const currentCfg = this.fleetState.vaults[this.currentVaultPath];
    const vaultName = currentCfg?.name || this.app.vault.getName();
    if (currentCfg?.excludeFromSecrets) {
      if (!options.silent) {
        new Notice(
          `Vault Fleet Sync: "${vaultName}" is excluded from local secret sync.`
        );
      }
      return {
        pulledIds: [],
        alreadySyncedIds: [],
        skippedExistingIds: [],
        unsupported: false,
        relayEnabled: Boolean(this.fleetState.secretSync?.enabled),
        excluded: true,
      };
    }

    const relayEnabled = Boolean(this.fleetState.secretSync?.enabled);
    if (!relayEnabled && !options.force) {
      return {
        pulledIds: [],
        alreadySyncedIds: [],
        skippedExistingIds: [],
        unsupported: false,
        relayEnabled: false,
        excluded: false,
      };
    }

    const overwrite =
      options.overwriteExisting !== undefined
        ? options.overwriteExisting
        : Boolean(this.fleetState.secretSync?.overwriteExisting);

    const res = pullSecretsFromRelay(
      this.app,
      this.registry.getSecretRelayPath(),
      this.currentVaultPath,
      {
        onlySecretIds: options.secretIds,
        overwriteExisting: overwrite,
      }
    );

    if (!options.silent) {
      if (res.unsupported) {
        new Notice(
          "Vault Fleet Sync: Obsidian SecretStorage requires Obsidian 1.11.4 or newer."
        );
      } else if (res.pulledIds.length > 0) {
        new Notice(
          `Vault Fleet Sync: Pulled ${res.pulledIds.length} shared secret(s) into ${vaultName}.`
        );
      } else if (options.force) {
        if (res.skippedExistingIds.length > 0) {
          new Notice(
            `Vault Fleet Sync: ${res.skippedExistingIds.length} secret(s) already exist with different values in ${vaultName}. Enable overwrite or click Pull on individual rows.`
          );
        } else {
          new Notice(
            `Vault Fleet Sync: All shared secrets are already up to date in ${vaultName}.`
          );
        }
      }
    }

    if (res.pulledIds.length > 0) {
      this.refreshOpenViews();
    }
    return {
      ...res,
      relayEnabled,
      excluded: false,
    };
  }

  public removeSharedSecretFromRelay(secretId: string): boolean {
    const removed = removeSecretFromRelay(
      this.registry.getSecretRelayPath(),
      secretId
    );
    if (removed) {
      new Notice(`Removed "${secretId}" from the local fleet secret relay.`);
      this.refreshOpenViews();
    }
    return removed;
  }

  public wipeSharedSecretRelay(): boolean {
    const wiped = wipeSecretRelayFile(this.registry.getSecretRelayPath());
    new Notice(
      wiped
        ? "Deleted the local fleet secret relay file. Existing vault secrets remain intact."
        : "Local fleet secret relay file is already empty."
    );
    this.refreshOpenViews();
    return wiped;
  }

  private readRelaySignature(relayPath: string): string {
    try {
      if (!fs.existsSync(relayPath)) return "missing";
      const st = fs.statSync(relayPath);
      return `${st.size}:${Math.trunc(st.mtimeMs)}`;
    } catch {
      return "unreadable";
    }
  }

  private startSecretRelayWatcher(): void {
    this.stopSecretRelayWatcher();
    const relayPath = this.registry.getSecretRelayPath();
    const relayDir = path.dirname(relayPath);
    const relayBase = path.basename(relayPath);

    try {
      fs.mkdirSync(relayDir, { recursive: true });
      this.lastRelaySignature = this.readRelaySignature(relayPath);
      const delayMs = computeVaultWatchDelayMs(this.currentVaultPath);

      this.secretRelayWatcher = fs.watch(
        relayDir,
        { persistent: false },
        (_eventType, filename) => {
          if (filename && String(filename) !== relayBase) return;
          if (this.secretRelayWatchTimer !== null) {
            window.clearTimeout(this.secretRelayWatchTimer);
          }
          this.secretRelayWatchTimer = window.setTimeout(() => {
            this.secretRelayWatchTimer = null;
            this.handleRelayFileChange();
          }, delayMs);
        }
      );
      this.secretRelayWatcher.on("error", () => {
        // Ignore transient OS watcher errors; focus/startup pull remains active
      });
    } catch {
      // Non-fatal: focus/startup pull remains active if directory watch is unavailable
    }
  }

  private stopSecretRelayWatcher(): void {
    if (this.secretRelayWatchTimer !== null) {
      window.clearTimeout(this.secretRelayWatchTimer);
      this.secretRelayWatchTimer = null;
    }
    if (this.secretRelayWatcher) {
      try {
        this.secretRelayWatcher.close();
      } catch {
        // Ignore close errors
      }
      this.secretRelayWatcher = null;
    }
  }

  private handleRelayFileChange(): void {
    try {
      const relayPath = this.registry.getSecretRelayPath();
      const nextSig = this.readRelaySignature(relayPath);
      if (nextSig === this.lastRelaySignature) return;
      this.lastRelaySignature = nextSig;

      const pulledCount = this.runAutoSecretPullIfEnabled();
      // Refresh open Fleet Matrix views even when this vault was the source (0 pulled)
      // so "Waiting" badges flip to "Synced" live as peer windows complete their pulls.
      if (pulledCount === 0) {
        this.refreshOpenViews();
      } else {
        this.lastRelaySignature = this.readRelaySignature(relayPath);
      }
    } catch {
      // Ignore transient read races during atomic rename
    }
  }

  private runAutoSecretPullIfEnabled(): number {
    try {
      this.reloadStateFromDisk();
      if (
        !this.fleetState.secretSync?.enabled ||
        !this.fleetState.secretSync?.autoPullOnOpen
      ) {
        return 0;
      }
      const res = this.pullSharedSecretsIntoCurrentVault({
        silent: true,
        force: false,
      });
      if (res.pulledIds.length > 0) {
        const currentCfg = this.fleetState.vaults[this.currentVaultPath];
        const vaultName = currentCfg?.name || this.app.vault.getName();
        new Notice(
          `Vault Fleet Sync: Synced ${res.pulledIds.length} shared secret(s) into ${vaultName}.`,
          5000
        );
      }
      return res.pulledIds.length;
    } catch {
      // Ignore startup/focus race conditions
      return 0;
    }
  }

  public refreshOpenViews(): void {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_FLEET_MATRIX)) {
      if (leaf.view instanceof FleetMatrixView) {
        leaf.view.refresh();
      }
    }
  }

  private updateStatusBar(): void {
    if (!this.statusBarEl) return;
    try {
      const snap = this.syncEngine.buildFleetSnapshot(this.fleetState);
      const driftCount =
        snap.plugins.filter((p) => p.hasDrift).length +
        snap.snippets.filter((s) => s.hasDrift).length;
      if (driftCount === 0) {
        this.statusBarEl.setText("Fleet: in sync");
        this.statusBarEl.removeClass("is-drift");
      } else {
        this.statusBarEl.setText(`Fleet: ${driftCount} drift`);
        this.statusBarEl.addClass("is-drift");
      }
    } catch {
      this.statusBarEl.setText("Fleet");
    }
  }

  private runDriftCheck(alwaysNotify: boolean): void {
    try {
      this.reloadStateFromDisk();
      const snap = this.syncEngine.buildFleetSnapshot(this.fleetState);
      const behindHere = snap.plugins.filter((p) => {
        const current = p.byVault[this.currentVaultPath];
        return current && current.codeHash !== p.bestCodeHash;
      });
      const totalDrift = snap.plugins.filter((p) => p.hasDrift).length;

      if (behindHere.length > 0) {
        new Notice(
          `Vault Fleet Sync: ${behindHere.length} plugin(s) in this vault have newer versions in another vault. Click "Fleet" in the status bar to update.`,
          7000
        );
      } else if (alwaysNotify) {
        new Notice(
          totalDrift > 0
            ? `Vault Fleet Sync: ${totalDrift} plugin(s) differ across your active vaults.`
            : "Vault Fleet Sync: All active vaults are in sync."
        );
      }
    } catch {
      // Ignore startup race conditions
    }
  }

  private async hotReloadCurrentVaultPlugins(
    actions: SyncAction[]
  ): Promise<void> {
    const mgr = this.getInternalPluginsManager();
    if (!mgr) return;

    try {
      if (mgr.loadManifests) {
        await mgr.loadManifests();
      }
      for (const act of actions) {
        const turnsOff =
          act.operation === "remove" ||
          ((act.operation === "enable-state" || act.exactEnableState) && !act.enableInTarget);
        if (turnsOff) {
          if (mgr.enabledPlugins?.has(act.itemId) && mgr.disablePluginAndSave) {
            await mgr.disablePluginAndSave(act.itemId);
          }
          continue;
        }
        if (act.enableInTarget && mgr.enablePluginAndSave) {
          if (mgr.enabledPlugins?.has(act.itemId) && mgr.disablePluginAndSave) {
            await mgr.disablePluginAndSave(act.itemId);
          }
          await mgr.enablePluginAndSave(act.itemId);
        }
      }
    } catch {
      // If internal hot-reload API changes, reload vault applies changes cleanly
    }
  }

  /**
   * Re-reads hotkeys.json for the open vault so pushed/removed bindings apply
   * immediately and are not overwritten later by Obsidian's in-memory copy.
   */
  public async reloadCurrentVaultHotkeys(): Promise<void> {
    const mgr = (this.app as unknown as { hotkeyManager?: InternalHotkeyManager })
      .hotkeyManager;
    if (!mgr?.load) return;
    try {
      await mgr.load();
    } catch {
      // Internal API changed: reloading the vault window applies the new hotkeys.
    }
  }

  private getInternalPluginsManager(): InternalPluginsManager | null {
    const appWithPlugins = this.app as unknown as {
      plugins?: InternalPluginsManager;
    };
    return appWithPlugins.plugins || null;
  }
}
