import { FileSystemAdapter, Notice, Plugin } from "obsidian";
import { FleetMatrixView, VIEW_TYPE_FLEET_MATRIX } from "./fleetMatrixView";
import { SyncPreviewModal } from "./previewModal";
import { VaultFleetSyncSettingTab } from "./settingsTab";
import { SyncEngine } from "./syncEngine";
import { SharedFleetState, SyncAction, SyncExecutionResult } from "./types";
import { normalizeVaultPath, VaultRegistry } from "./vaultRegistry";

interface InternalPluginsManager {
  loadManifests?: () => Promise<void>;
  enablePluginAndSave?: (id: string) => Promise<void>;
  disablePluginAndSave?: (id: string) => Promise<void>;
  enabledPlugins?: Set<string>;
}

export default class VaultFleetSyncPlugin extends Plugin {
  private registry!: VaultRegistry;
  private syncEngine!: SyncEngine;
  private fleetState!: SharedFleetState;
  private currentVaultPath = "";
  private statusBarEl: HTMLElement | null = null;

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
      name: "Preview and sync plugins across vaults",
      callback: () => {
        this.reloadStateFromDisk();
        const plan = this.syncEngine.buildBulkSyncPlan(
          this.fleetState,
          this.currentVaultPath
        );
        new SyncPreviewModal(
          this.app,
          plan,
          async (actions) => this.executeSyncActions(actions),
          () => this.refreshOpenViews()
        ).open();
      },
    });

    this.addCommand({
      id: "bootstrap-self-across-fleet",
      name: "Bootstrap sync extension across all vaults",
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

    this.addSettingTab(new VaultFleetSyncSettingTab(this.app, this));

    this.app.workspace.onLayoutReady(() => {
      this.updateStatusBar();
      if (this.fleetState.startupDriftCheck) {
        this.runDriftCheck(false);
      }
    });
  }

  public onunload(): void {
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

    this.updateStatusBar();
    this.refreshOpenViews();
    return res;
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
        `Bootstrapped Vault Fleet Sync to ${res.executedCount} vault(s).`
      );
    }
  }

  public async activateMatrixView(): Promise<void> {
    const { workspace } = this.app;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_FLEET_MATRIX);
    if (existing.length > 0) {
      await workspace.revealLeaf(existing[0]);
      const view = existing[0].view;
      if (view instanceof FleetMatrixView) {
        view.refresh();
      }
      return;
    }

    const leaf = workspace.getLeaf("tab");
    await leaf.setViewState({
      type: VIEW_TYPE_FLEET_MATRIX,
      active: true,
    });
    await workspace.revealLeaf(leaf);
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

  private getInternalPluginsManager(): InternalPluginsManager | null {
    const appWithPlugins = this.app as unknown as {
      plugins?: InternalPluginsManager;
    };
    return appWithPlugins.plugins || null;
  }
}
