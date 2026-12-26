import * as fs from "fs";
import * as path from "path";
import { FileSystemAdapter, Notice, Plugin } from "obsidian";
import { runAutoSyncPass } from "./autoSyncEngine";
import { AutoSyncArmModal } from "./autoSyncModal";
import { FleetTabId } from "./bentoBanners";
import {
  copyTextInHostWindow,
  FleetMatrixView,
  VIEW_TYPE_FLEET_MATRIX,
} from "./fleetMatrixView";
import { FleetQuickGuideModal, SyncPreviewModal } from "./previewModal";
import {
  dismissActiveWorkspaceMenu,
  installSuiteMultiWindowMenuGuard,
  openModalInHostDoc,
  showWindowAwareNotice,
  teardownFloatingSuiteDocks,
  teardownSuiteMultiWindowMenuGuard,
  teardownSuiteWorkspaceHistoryIfEmpty,
} from "./ui/pipeline-guide-ui";
import {
  buildSecretMatrixRows,
  computeVaultWatchDelayMs,
  getSecretRelayEncryptionStatus,
  hasSecretStorage,
  migrateSecretRelayEncryption,
  MigrateRelayResult,
  pullSecretsFromRelay,
  PullSecretsResult,
  pushSecretsToRelay,
  PushSecretsResult,
  removeSecretFromRelay,
  SecretRelayCryptoOptions,
  SecretRelayEncryptionStatus,
  wipeSecretRelayFile,
} from "./secretRelay";
import { exportVaultProfileBlueprint } from "./profileBlueprint";
import { VaultFleetSyncSettingTab } from "./settingsTab";
import { SyncEngine } from "./syncEngine";
import {
  AutoSyncSettings,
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
  private sharedStateWatcher: fs.FSWatcher | null = null;
  private sharedStateWatchTimer: number | null = null;
  private lastSharedStateSignature = "";
  private autoSyncWatchers: fs.FSWatcher[] = [];
  private autoSyncWatchedPaths = new Set<string>();
  private autoSyncDebounceTimer: number | null = null;
  private autoSyncWatcherSignature = "";
  private autoSyncBusyRetries = 0;
  private lastSyncError: string | null = null;
  private statusBarTimer: number | null = null;
  private lastObservedSyncTimestamp = "";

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
    this.lastObservedSyncTimestamp = this.fleetState.lastSyncSummary?.timestamp || "";
    await this.saveFleetState();
    installSuiteMultiWindowMenuGuard(this.app, this.manifest.id || "vault-fleet-sync");
    this.registerWithSuiteRegistry();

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
      id: "open-suite-blueprints",
      name: "Open Aporia Atelier suite and blueprints tab",
      callback: async () => {
        await this.openSuiteTab();
      },
    });

    this.addCommand({
      id: "export-profile-blueprint",
      name: "Export researcher profile blueprint (.fleet-profile.json)",
      callback: async () => {
        const res = this.exportCurrentVaultBlueprint();
        const anchorEl =
          this.app.workspace.getMostRecentLeaf()?.view?.containerEl ?? null;
        const copied = await copyTextInHostWindow(anchorEl, res.json);
        if (copied) {
          showWindowAwareNotice(
            anchorEl?.ownerDocument || activeDocument,
            `Vault Fleet Sync: Copied blueprint "${res.blueprint.name}" (${res.scrubbedKeyCount} secret key(s) scrubbed).`
          );
          return;
        }
        showWindowAwareNotice(
          anchorEl?.ownerDocument || activeDocument,
          `Vault Fleet Sync: Generated blueprint "${res.blueprint.name}". Open Suite & blueprints to download.`
        );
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

    this.addCommand({
      id: "toggle-live-auto-sync",
      name: "Toggle live fleet auto-sync",
      callback: () => {
        if (this.isAutoSyncArmed()) {
          void this.disarmAutoSync(false);
        } else {
          this.openAutoSyncArmModal();
        }
      },
    });

    this.addCommand({
      id: "disarm-live-auto-sync",
      name: "Disarm live fleet auto-sync (kill switch)",
      callback: () => {
        if (this.isAutoSyncArmed()) {
          void this.disarmAutoSync(false);
        } else {
          new Notice("Live fleet auto-sync is already off.");
        }
      },
    });

    this.addCommand({
      id: "open-fleet-guide",
      name: "Open quick guide",
      callback: () => {
        this.openQuickGuideModal();
      },
    });

    this.addSettingTab(new VaultFleetSyncSettingTab(this.app, this));

    this.app.workspace.onLayoutReady(() => {
      this.updateStatusBar();
      this.runAutoSecretPullIfEnabled();
      this.startSecretRelayWatcher();
      this.startSharedStateWatcher();
      this.syncAutoSyncWatchers();
      if (this.fleetState.startupDriftCheck) {
        this.runDriftCheck(false);
      }

      const hostWin = this.app.workspace.containerEl?.win;
      if (hostWin) {
        this.registerDomEvent(hostWin, "focus", () => {
          const now = Date.now();
          if (now - this.lastFocusSecretCheckMs < 2000) return;
          this.lastFocusSecretCheckMs = now;
          this.reloadStateFromDisk();
          this.syncAutoSyncWatchers();
          this.updateStatusBar();
          this.runAutoSecretPullIfEnabled();
        });
      }
    });
  }

  public onunload(): void {
    try { dismissActiveWorkspaceMenu(null, this.app); } catch { /* noop */ }
    try { teardownFloatingSuiteDocks(this.app); } catch { /* noop */ }
    try { teardownSuiteWorkspaceHistoryIfEmpty(this.app); } catch { /* noop */ }
    try { teardownSuiteMultiWindowMenuGuard(this.app, this.manifest.id || "vault-fleet-sync"); } catch { /* noop */ }
    this.unregisterFromSuiteRegistry();
    if (this.statusBarTimer !== null) {
      window.clearTimeout(this.statusBarTimer);
      this.statusBarTimer = null;
    }
    this.stopSecretRelayWatcher();
    this.stopSharedStateWatcher();
    this.stopAutoSyncWatchers();
    // Workspace leaves are preserved per Obsidian plugin guidelines
  }

  private registerWithSuiteRegistry(): void {
    interface SuiteEntry {
      id: string;
      name: string;
      layer: string;
      version: string;
      getHealth: () => Record<string, unknown>;
      getActions: () => { label: string; run: () => void }[];
    }
    interface SuiteRegistry {
      registerPlugin?: (entry: SuiteEntry) => SuiteEntry;
      unregisterPlugin?: (id: string) => boolean | void;
      getPlugin: (id: string) => SuiteEntry | null;
      listPlugins?: () => SuiteEntry[];
      register?: (entry: SuiteEntry) => SuiteEntry;
      unregister?: (id: string) => boolean | void;
      list?: () => SuiteEntry[];
    }
    const win = window as unknown as { __researcherSuiteRegistry?: SuiteRegistry };
    if (!win.__researcherSuiteRegistry) {
      const plugins = new Map<string, SuiteEntry>();
      const registerPlugin = (entry: SuiteEntry): SuiteEntry => {
        if (entry && entry.id) plugins.set(entry.id, entry);
        return entry;
      };
      const unregisterPlugin = (id: string): boolean => plugins.delete(id);
      const getPlugin = (id: string): SuiteEntry | null => plugins.get(id) || null;
      const listPlugins = (): SuiteEntry[] => Array.from(plugins.values());
      win.__researcherSuiteRegistry = {
        registerPlugin,
        unregisterPlugin,
        getPlugin,
        listPlugins,
        register: registerPlugin,
        unregister: unregisterPlugin,
        list: listPlugins,
      };
    }
    const reg = win.__researcherSuiteRegistry;
    const registerFn = reg.registerPlugin ?? reg.register;
    if (!registerFn) return;
    registerFn.call(reg, {
      id: "vault-fleet-sync",
      name: "Vault Fleet Sync",
      layer: "infra",
      version: this.manifest.version,
      getHealth: () => ({
        id: "vault-fleet-sync",
        active: true,
        version: this.manifest.version,
        autoSyncEnabled: Boolean(this.fleetState.autoSync?.enabled),
        vaultCount: Object.values(this.fleetState.vaults).filter(
          (v) => v.enabledInFleet && !v.hidden
        ).length,
        lastSyncTimestamp: this.fleetState.lastSyncSummary?.timestamp || null,
        lastError: this.lastSyncError,
      }),
      getActions: () => [
        {
          label: "Open Fleet Matrix",
          run: () => {
            void this.activateMatrixView();
          },
        },
        {
          label: "Sync From This Vault",
          run: () => {
            this.openSyncPreview(this.currentVaultPath);
          },
        },
        {
          label: "Check Fleet Drift",
          run: () => {
            this.runDriftCheck(true);
          },
        },
      ],
    });
  }

  private unregisterFromSuiteRegistry(): void {
    const win = window as unknown as {
      __researcherSuiteRegistry?: {
        unregisterPlugin?: (id: string) => boolean | void;
        unregister?: (id: string) => boolean | void;
      };
    };
    const reg = win.__researcherSuiteRegistry;
    if (!reg) return;
    const unregisterFn = reg.unregisterPlugin ?? reg.unregister;
    unregisterFn?.call(reg, "vault-fleet-sync");
  }

  public reloadCurrentVaultAppearance(): void {
    try {
      const customCss = (
        this.app as unknown as { customCss?: { readCssFolders?: () => void } }
      ).customCss;
      customCss?.readCssFolders?.();
    } catch {
      // Non-fatal fallback
    }
  }

  public reloadCurrentVaultCorePlugin(coreId: string, enabled: boolean): void {
    try {
      const internalPlugins = (
        this.app as unknown as {
          internalPlugins?: {
            getPluginById?: (id: string) => {
              enable?: (save?: boolean) => void;
              disable?: (save?: boolean) => void;
            } | null;
          };
        }
      ).internalPlugins;
      const inst = internalPlugins?.getPluginById?.(coreId);
      if (inst) {
        if (enabled && inst.enable) inst.enable(true);
        else if (!enabled && inst.disable) inst.disable(true);
      }
    } catch {
      // Non-fatal fallback
    }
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
      this.lastSharedStateSignature = this.readFileSignature(
        this.registry.getSharedStatePath()
      );
    } catch {
      // Fallback to vault-local plugin data.json if global config dir is read-only
    }
    await this.saveData(this.fleetState);
    this.syncAutoSyncWatchers();
    this.updateStatusBar();
  }

  public isAutoSyncArmed(): boolean {
    return Boolean(this.fleetState.autoSync?.enabled);
  }

  public getAutoSyncEligibleVaultCount(): number {
    return this.registry
      .getVaultStatuses(this.fleetState, false)
      .filter(
        (v) =>
          v.config.enabledInFleet &&
          v.exists &&
          v.hasObsidianDir &&
          !v.config.excludeFromAutoSync &&
          !v.config.isolatedVault
      ).length;
  }

  public openAutoSyncArmModal(
    onComplete?: () => void,
    sourceEl?: HTMLElement | null
  ): void {
    openModalInHostDoc(new AutoSyncArmModal(this.app, this, onComplete), sourceEl);
  }

  public async armAutoSync(
    nextSettings: AutoSyncSettings,
    vaultExclusions: Record<string, boolean>
  ): Promise<void> {
    this.reloadStateFromDisk();
    for (const [vaultPath, excluded] of Object.entries(vaultExclusions)) {
      const cfg = this.fleetState.vaults[vaultPath];
      if (cfg) {
        cfg.excludeFromAutoSync = excluded;
      }
    }
    this.fleetState.autoSync = {
      ...nextSettings,
      enabled: true,
      recentLog: Array.isArray(this.fleetState.autoSync?.recentLog)
        ? this.fleetState.autoSync.recentLog
        : [],
    };
    this.lastSyncError = null;
    await this.saveFleetState();
    const eligible = this.getAutoSyncEligibleVaultCount();
    new Notice(
      `Live fleet auto-sync is now armed across ${eligible} vault(s).`,
      6000
    );
    this.refreshOpenViews();
  }

  public async disarmAutoSync(silent = false): Promise<void> {
    this.reloadStateFromDisk();
    this.fleetState.autoSync.enabled = false;
    this.lastSyncError = null;
    await this.saveFleetState();
    if (!silent) {
      new Notice("Live fleet auto-sync disarmed.");
    }
    this.refreshOpenViews();
  }

  public async clearAutoSyncLog(): Promise<void> {
    this.reloadStateFromDisk();
    this.fleetState.autoSync.recentLog = [];
    await this.saveFleetState();
    this.refreshOpenViews();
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
      this.lastSyncError = `${res.failedActions.length} sync action(s) failed (${first.action.targetVaultName}: ${first.error})`;
      new Notice(
        `Vault Fleet Sync: ${res.failedActions.length} action(s) failed. ${first.action.targetVaultName}: ${first.error}`,
        9000
      );
    } else if (res.executedCount > 0) {
      this.lastSyncError = null;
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
    opts: {
      targets?: string[];
      mode?: BulkSyncMode;
      onAfterSync?: () => void;
      sourceEl?: HTMLElement | null;
    } = {}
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
    openModalInHostDoc(
      new SyncPreviewModal(
        this.app,
        plan,
        async (actions) => this.executeSyncActions(actions),
        opts.onAfterSync || (() => this.refreshOpenViews()),
        build
      ),
      opts.sourceEl
    );
  }

  public openPluginSettingsTab(pluginId: string): void {
    const settingMgr = (
      this.app as unknown as {
        setting?: {
          open?: () => void;
          openTabById?: (id: string) => void;
        };
      }
    ).setting;
    if (!settingMgr?.open) return;
    try {
      settingMgr.open();
      if (pluginId && settingMgr.openTabById) {
        settingMgr.openTabById(pluginId);
      }
    } catch {
      // Ignore if Obsidian internal settings API is unavailable
    }
  }

  public async togglePluginInVault(
    vaultPath: string,
    pluginId: string,
    enabled: boolean
  ): Promise<void> {
    const vaultName = this.fleetState.vaults[vaultPath]?.name || path.basename(vaultPath);
    this.syncEngine.backupSingleCellChange(
      vaultPath,
      vaultName,
      "plugin",
      pluginId,
      this.fleetState.maxBackupsPerVault || 10
    );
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

  public async activateMatrixView(
    initialTab?: FleetTabId,
    sourceEl?: HTMLElement | null
  ): Promise<void> {
    if (this.lastSyncError) {
      this.lastSyncError = null;
      this.updateStatusBar();
    }
    const sourceDoc = sourceEl?.ownerDocument ?? null;
    const { workspace } = this.app;
    const existing = workspace.getLeavesOfType(VIEW_TYPE_FLEET_MATRIX);
    if (existing.length > 0) {
      await workspace.revealLeaf(existing[0]);
      const view = existing[0].view;
      try {
        const leafDoc = view?.containerEl?.ownerDocument;
        leafDoc?.defaultView?.focus?.();
        if (sourceDoc && leafDoc && sourceDoc !== leafDoc) {
          showWindowAwareNotice(
            sourceDoc,
            "Focused existing Vault Fleet Sync window.",
            2800
          );
        }
      } catch {
        // Non-fatal cross-window focus check
      }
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

  public async openSuiteTab(): Promise<void> {
    await this.activateMatrixView("suite");
  }

  public getSecretCryptoOptions(): SecretRelayCryptoOptions {
    return {
      preferredBackend: this.fleetState?.secretSync?.preferredBackend || "auto",
      requireEncryption: this.fleetState?.secretSync?.requireEncryption !== false,
    };
  }

  public getSecretEncryptionStatus(): SecretRelayEncryptionStatus {
    return getSecretRelayEncryptionStatus(
      this.registry.getSecretRelayPath(),
      this.getSecretCryptoOptions()
    );
  }

  public migrateSecretRelay(): MigrateRelayResult {
    const res = migrateSecretRelayEncryption(
      this.registry.getSecretRelayPath(),
      this.getSecretCryptoOptions()
    );
    if (res.blocked) {
      new Notice(`Vault Fleet Sync: ${res.error || "Keychain encryption backend unavailable."}`);
    } else if (res.migratedCount > 0) {
      new Notice(
        `Vault Fleet Sync: Encrypted ${res.migratedCount} legacy relay secret(s) with ${res.backendId}.`
      );
    } else {
      new Notice("Vault Fleet Sync: Secret relay is already encrypted.");
    }
    this.refreshOpenViews();
    return res;
  }

  public exportCurrentVaultBlueprint(name?: string): ReturnType<typeof exportVaultProfileBlueprint> {
    const currentCfg = this.fleetState.vaults[this.currentVaultPath];
    return exportVaultProfileBlueprint(this.currentVaultPath, {
      name: name || `${currentCfg?.name || this.app.vault.getName()} blueprint`,
      description: `Exported from ${currentCfg?.name || this.app.vault.getName()} (zero local paths, secret-scrubbed).`,
      roleProfile: currentCfg?.profile || "full",
      configDirName: this.app.vault.configDir,
      includeSuiteConfig: true,
      customSecretPatterns: this.fleetState.customSecretPatterns || [],
    });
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
      ? buildSecretMatrixRows(
          this.app,
          this.registry.getSecretRelayPath(),
          this.getSecretCryptoOptions()
        )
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
      secretIds,
      this.getSecretCryptoOptions()
    );
    if (!options.silent) {
      if (res.unsupported) {
        new Notice(
          "Vault Fleet Sync: Obsidian SecretStorage requires Obsidian 1.11.4 or newer."
        );
      } else if (res.encryptionBlocked) {
        new Notice(
          `Vault Fleet Sync: ${res.error || "OS keychain encryption unavailable; refusing to store plaintext secrets."}`
        );
      } else if (res.pushedIds.length > 0) {
        new Notice(
          `Vault Fleet Sync: Pushed ${res.pushedIds.length} secret(s) from ${vaultName} to the encrypted local relay.`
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
        cryptoOpts: this.getSecretCryptoOptions(),
      }
    );

    if (!options.silent) {
      if (res.unsupported) {
        new Notice(
          "Vault Fleet Sync: Obsidian SecretStorage requires Obsidian 1.11.4 or newer."
        );
      } else if (res.error) {
        new Notice(`Vault Fleet Sync: ${res.error}`);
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
      secretId,
      this.getSecretCryptoOptions()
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

  private readFileSignature(filePath: string): string {
    try {
      if (!fs.existsSync(filePath)) return "missing";
      const st = fs.statSync(filePath);
      return `${st.size}:${Math.trunc(st.mtimeMs)}`;
    } catch {
      return "unreadable";
    }
  }

  private readRelaySignature(relayPath: string): string {
    return this.readFileSignature(relayPath);
  }

  private startSharedStateWatcher(): void {
    this.stopSharedStateWatcher();
    const statePath = this.registry.getSharedStatePath();
    const stateDir = path.dirname(statePath);
    const stateBase = path.basename(statePath);

    try {
      fs.mkdirSync(stateDir, { recursive: true });
      this.lastSharedStateSignature = this.readFileSignature(statePath);

      this.sharedStateWatcher = fs.watch(
        stateDir,
        { persistent: false },
        (_eventType, filename) => {
          if (filename && String(filename) !== stateBase) return;
          if (this.sharedStateWatchTimer !== null) {
            window.clearTimeout(this.sharedStateWatchTimer);
          }
          this.sharedStateWatchTimer = window.setTimeout(() => {
            this.sharedStateWatchTimer = null;
            this.handleSharedStateChange();
          }, 250);
        }
      );
      this.sharedStateWatcher.on("error", () => {
        // Ignore transient OS watcher errors
      });
    } catch {
      // Non-fatal: focus handler still synchronizes state across windows
    }
  }

  private stopSharedStateWatcher(): void {
    if (this.sharedStateWatchTimer !== null) {
      window.clearTimeout(this.sharedStateWatchTimer);
      this.sharedStateWatchTimer = null;
    }
    if (this.sharedStateWatcher) {
      try {
        this.sharedStateWatcher.close();
      } catch {
        // Ignore close errors
      }
      this.sharedStateWatcher = null;
    }
  }

  private handleSharedStateChange(): void {
    try {
      const statePath = this.registry.getSharedStatePath();
      const nextSig = this.readFileSignature(statePath);
      if (nextSig === this.lastSharedStateSignature) return;
      this.lastSharedStateSignature = nextSig;

      this.reloadStateFromDisk();
      this.syncAutoSyncWatchers();
      this.updateStatusBar();
      this.refreshOpenViews();

      // Hot-reload peer open windows when another vault completes an Autopilot sync targeting this vault
      const summary = this.fleetState.lastSyncSummary;
      const myName = this.fleetState.vaults[this.currentVaultPath]?.name || "";
      if (
        summary &&
        summary.timestamp &&
        summary.timestamp !== this.lastObservedSyncTimestamp
      ) {
        this.lastObservedSyncTimestamp = summary.timestamp;
        if (myName && summary.targetVaultNames.includes(myName)) {
          this.reloadCurrentVaultAppearance();
          void this.reloadCurrentVaultHotkeys();
          void this.hotReloadCurrentVaultPlugins([]);
        }
      }
    } catch {
      // Ignore transient read races during atomic rename
    }
  }

  private shouldIgnoreAutoSyncFilename(rawFilename: string | Buffer | null): boolean {
    if (!rawFilename) return false;
    const normalized = String(rawFilename).replace(/\\/g, "/");
    const base = path.posix.basename(normalized);
    if (base === "data.json") return true;
    if (normalized.includes(".vfs-tmp-")) return true;
    if (normalized.includes(".vault-fleet-backups")) return true;
    return false;
  }

  private attachAutoSyncWatcher(
    dirPath: string,
    allowRecursive: boolean,
    watchSubdirsOnFallback: boolean
  ): void {
    if (this.autoSyncWatchedPaths.has(dirPath)) return;
    if (!fs.existsSync(dirPath)) return;

    const onEvent = (_eventType: string, filename: string | Buffer | null) => {
      if (this.shouldIgnoreAutoSyncFilename(filename)) return;
      if (watchSubdirsOnFallback && filename) {
        const candidate = path.join(dirPath, String(filename));
        try {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
            this.attachAutoSyncWatcher(candidate, false, false);
          }
        } catch {
          // Ignore transient path checks
        }
      }
      this.scheduleAutoSyncPass();
    };

    if (allowRecursive) {
      try {
        const watcher = fs.watch(
          dirPath,
          { persistent: false, recursive: true },
          onEvent
        );
        watcher.on("error", () => {
          // Ignore transient OS watcher errors
        });
        this.autoSyncWatchers.push(watcher);
        this.autoSyncWatchedPaths.add(dirPath);
        return;
      } catch {
        // Fall through to non-recursive root + immediate subdir watchers
      }
    }

    try {
      const watcher = fs.watch(dirPath, { persistent: false }, onEvent);
      watcher.on("error", () => {
        // Ignore transient OS watcher errors
      });
      this.autoSyncWatchers.push(watcher);
      this.autoSyncWatchedPaths.add(dirPath);
    } catch {
      return;
    }

    if (watchSubdirsOnFallback) {
      try {
        const entries = fs.readdirSync(dirPath, { withFileTypes: true });
        for (const entry of entries) {
          if (!entry.isDirectory()) continue;
          if (entry.name.startsWith(".vault-fleet-backups")) continue;
          this.attachAutoSyncWatcher(
            path.join(dirPath, entry.name),
            false,
            false
          );
        }
      } catch {
        // Ignore unreadable directories
      }
    }
  }

  private syncAutoSyncWatchers(): void {
    const auto = this.fleetState.autoSync;
    const currentCfg = this.fleetState.vaults[this.currentVaultPath];
    const eligible = Boolean(
      auto?.enabled &&
        currentCfg?.enabledInFleet &&
        !currentCfg.hidden &&
        !currentCfg.excludeFromAutoSync &&
        !currentCfg.isolatedVault
    );

    const obsDir = path.join(this.currentVaultPath, this.app.vault.configDir);
    const watchSpecs: Array<{ dir: string; nested: boolean }> = [];
    if (eligible && auto) {
      if (auto.communityPlugins) {
        watchSpecs.push({ dir: path.join(obsDir, "plugins"), nested: true });
      }
      if (auto.cssSnippets) {
        watchSpecs.push({ dir: path.join(obsDir, "snippets"), nested: false });
      }
      if (auto.themes) {
        watchSpecs.push({ dir: path.join(obsDir, "themes"), nested: true });
      }
    }

    const signature = JSON.stringify({
      eligible,
      debounceMs: auto?.debounceMs || 0,
      dirs: watchSpecs.map((s) => s.dir),
    });
    if (signature === this.autoSyncWatcherSignature) return;

    this.stopAutoSyncWatchers();
    this.autoSyncWatcherSignature = signature;

    if (!eligible || watchSpecs.length === 0) return;

    for (const spec of watchSpecs) {
      this.attachAutoSyncWatcher(spec.dir, spec.nested, spec.nested);
    }
  }

  private stopAutoSyncWatchers(): void {
    if (this.autoSyncDebounceTimer !== null) {
      window.clearTimeout(this.autoSyncDebounceTimer);
      this.autoSyncDebounceTimer = null;
    }
    this.autoSyncBusyRetries = 0;
    for (const watcher of this.autoSyncWatchers) {
      try {
        watcher.close();
      } catch {
        // Ignore close errors
      }
    }
    this.autoSyncWatchers = [];
    this.autoSyncWatchedPaths.clear();
    this.autoSyncWatcherSignature = "";
  }

  private scheduleAutoSyncPass(overrideDelayMs?: number): void {
    if (!this.fleetState.autoSync?.enabled) return;
    if (this.autoSyncDebounceTimer !== null) {
      window.clearTimeout(this.autoSyncDebounceTimer);
    }
    const delayMs = overrideDelayMs ?? this.fleetState.autoSync.debounceMs;
    this.autoSyncDebounceTimer = window.setTimeout(() => {
      this.autoSyncDebounceTimer = null;
      void this.executeAutoSyncPass();
    }, delayMs);
  }

  private async executeAutoSyncPass(): Promise<void> {
    try {
      const res = runAutoSyncPass({
        registry: this.registry,
        syncEngine: this.syncEngine,
        triggerVaultPath: this.currentVaultPath,
      });

      if (res.skippedReason === "lock-busy") {
        if (this.autoSyncBusyRetries < 2) {
          this.autoSyncBusyRetries++;
          this.scheduleAutoSyncPass(1500);
        } else {
          this.autoSyncBusyRetries = 0;
        }
        return;
      }
      this.autoSyncBusyRetries = 0;

      if (!res.ran) return;

      this.reloadStateFromDisk();
      this.lastSharedStateSignature = this.readFileSignature(
        this.registry.getSharedStatePath()
      );
      await this.saveData(this.fleetState);

      if (this.fleetState.autoSync?.showToasts && res.executedCount > 0) {
        new Notice(
          `Live auto-sync: pushed ${res.items.join(", ")} to ${res.targetVaultNames.join(", ")} (${res.executedCount} write(s), rollback saved).`,
          6000
        );
      }
      if (res.failedCount > 0) {
        this.lastSyncError = `${res.failedCount} auto-sync action(s) failed and were skipped.`;
        new Notice(
          `Live auto-sync: ${res.failedCount} action(s) failed and were skipped.`,
          7000
        );
      } else if (res.executedCount > 0) {
        this.lastSyncError = null;
      }

      this.updateStatusBar();
      this.refreshOpenViews();
    } catch {
      // Ignore transient filesystem races during plugin extraction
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
    if (this.statusBarTimer !== null) {
      window.clearTimeout(this.statusBarTimer);
    }
    this.statusBarTimer = window.setTimeout(() => {
      this.statusBarTimer = null;
      this.renderStatusBarNow();
    }, 60);
  }

  private renderStatusBarNow(): void {
    if (!this.statusBarEl) return;
    try {
      if (this.lastSyncError) {
        this.statusBarEl.empty();
        this.statusBarEl.removeClass("is-drift");
        this.statusBarEl.removeClass("is-synced");
        this.statusBarEl.removeClass("vfs-status-autosync-armed");
        this.statusBarEl.addClass("vfs-status-error");
        this.statusBarEl.createSpan({ cls: "vfs-status-led is-error" });
        this.statusBarEl.createSpan({
          cls: "vfs-status-autosync-label",
          text: "Fleet sync error",
        });
        this.statusBarEl.setAttribute(
          "aria-label",
          `Vault Fleet Sync error: ${this.lastSyncError} — click to inspect`
        );
        this.statusBarEl.setAttribute("data-tooltip-position", "top");
        return;
      }

      this.statusBarEl.removeClass("vfs-status-error");

      if (this.fleetState.autoSync?.enabled) {
        const eligible = this.getAutoSyncEligibleVaultCount();
        this.statusBarEl.empty();
        this.statusBarEl.removeClass("is-drift");
        this.statusBarEl.removeClass("is-synced");
        this.statusBarEl.addClass("vfs-status-autosync-armed");
        this.statusBarEl.createSpan({ cls: "vfs-status-led" });
        this.statusBarEl.createSpan({
          cls: "vfs-status-autosync-label",
          text: "Fleet auto-sync on",
        });
        this.statusBarEl.setAttribute(
          "aria-label",
          `Live auto-sync is active across ${eligible} vault(s) — click to inspect or disarm`
        );
        this.statusBarEl.setAttribute("data-tooltip-position", "top");
        return;
      }

      this.statusBarEl.removeClass("vfs-status-autosync-armed");
      this.statusBarEl.empty();
      this.statusBarEl.removeAttribute("aria-label");
      this.statusBarEl.removeAttribute("data-tooltip-position");

      const snap = this.syncEngine.buildFleetSnapshot(this.fleetState);
      const driftCount =
        snap.plugins.filter((p) => p.hasDrift).length +
        snap.snippets.filter((s) => s.hasDrift).length;
      if (driftCount === 0) {
        this.statusBarEl.removeClass("is-drift");
        this.statusBarEl.addClass("is-synced");
        this.statusBarEl.createSpan({ cls: "vfs-status-led is-steady" });
        this.statusBarEl.createSpan({
          cls: "vfs-status-autosync-label",
          text: "Fleet: in sync",
        });
      } else {
        this.statusBarEl.removeClass("is-synced");
        this.statusBarEl.setText(`Fleet: ${driftCount} drift`);
        this.statusBarEl.addClass("is-drift");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.statusBarEl.empty();
      this.statusBarEl.removeClass("is-drift");
      this.statusBarEl.removeClass("vfs-status-autosync-armed");
      this.statusBarEl.addClass("vfs-status-error");
      this.statusBarEl.createSpan({ cls: "vfs-status-led is-error" });
      this.statusBarEl.createSpan({
        cls: "vfs-status-autosync-label",
        text: "Fleet sync error",
      });
      this.statusBarEl.setAttribute(
        "aria-label",
        `Vault Fleet Sync error: ${msg} — click to inspect`
      );
      this.statusBarEl.setAttribute("data-tooltip-position", "top");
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

  public openQuickGuideModal(sourceEl?: HTMLElement | null): void {
    openModalInHostDoc(new FleetQuickGuideModal(this.app), sourceEl);
  }

  private getInternalPluginsManager(): InternalPluginsManager | null {
    const appWithPlugins = this.app as unknown as {
      plugins?: InternalPluginsManager;
    };
    return appWithPlugins.plugins || null;
  }
}
