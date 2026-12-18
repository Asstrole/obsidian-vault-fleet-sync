import { ItemView, Notice, WorkspaceLeaf } from "obsidian";
import type VaultFleetSyncPlugin from "./main";
import {
  AddVaultModal,
  SyncPreviewModal,
  VaultExclusionsModal,
} from "./previewModal";
import {
  appendSafeSvg,
  FLEET_TAB_BANNERS,
  FleetTabId,
  renderFleetTabBentoSVG,
} from "./bentoBanners";
import {
  buildSecretMatrixRows,
  hasSecretStorage,
  maskSecretSummary,
  SecretMatrixRow,
} from "./secretRelay";
import {
  DiscoveredVaultStatus,
  FleetPluginRow,
  FleetSnapshot,
} from "./types";

export const VIEW_TYPE_FLEET_MATRIX = "vault-fleet-matrix-view";

type MatrixTab = FleetTabId;
type DriftFilter = "all" | "drift" | "current";

export class FleetMatrixView extends ItemView {
  private plugin: VaultFleetSyncPlugin;
  private activeTab: MatrixTab = "plugins";
  private driftFilter: DriftFilter = "all";
  private searchQuery = "";
  private selectedSourceVaultPath = "";
  private selectedBackupVaultPath = "";
  private pendingScrollReset = false;

  constructor(leaf: WorkspaceLeaf, plugin: VaultFleetSyncPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.selectedSourceVaultPath = plugin.getCurrentVaultPath();
    this.selectedBackupVaultPath = plugin.getCurrentVaultPath();
  }

  public getViewType(): string {
    return VIEW_TYPE_FLEET_MATRIX;
  }

  public getDisplayText(): string {
    return "Vault Fleet Sync";
  }

  public getIcon(): string {
    return "layers";
  }

  public async onOpen(): Promise<void> {
    await Promise.resolve();
    this.registerEvent(
      this.app.workspace.on("css-change", () => this.render())
    );
    this.render();
  }

  public async onClose(): Promise<void> {
    await Promise.resolve();
    this.contentEl.empty();
  }

  public refresh(): void {
    this.render();
  }

  public setActiveTab(tab: MatrixTab): void {
    this.activeTab = tab;
    this.pendingScrollReset = true;
    this.render();
  }

  private render(): void {
    const { contentEl } = this;
    const savedTableScrolls = this.pendingScrollReset
      ? []
      : Array.from(
          contentEl.querySelectorAll<HTMLElement>(".vfs-table-wrap")
        ).map((el) => ({ top: el.scrollTop, left: el.scrollLeft }));
    const prevBodyEl = contentEl.querySelector<HTMLElement>(".vfs-body-scroll");
    const savedBodyScrollTop =
      this.pendingScrollReset || !prevBodyEl ? 0 : prevBodyEl.scrollTop;
    this.pendingScrollReset = false;

    contentEl.empty();
    contentEl.addClass("vfs-matrix-root");

    const state = this.plugin.getFleetState();
    const snapshot = this.plugin.getSyncEngine().buildFleetSnapshot(state);

    if (
      !this.selectedSourceVaultPath ||
      !snapshot.vaults.some((v) => v.config.path === this.selectedSourceVaultPath)
    ) {
      this.selectedSourceVaultPath = snapshot.currentVaultPath;
    }

    const activeVaults = snapshot.vaults.filter((v) => v.config.enabledInFleet);
    const driftedPlugins = snapshot.plugins.filter((p) => p.hasDrift).length;
    const driftedSnippets = snapshot.snippets.filter((s) => s.hasDrift).length;

    const header = contentEl.createDiv({ cls: "vfs-header" });
    const titleBlock = header.createDiv({ cls: "vfs-title-block" });
    titleBlock.createEl("h2", { text: "Vault Fleet Sync" });
    titleBlock.createSpan({
      cls:
        driftedPlugins + driftedSnippets > 0
          ? "vfs-badge vfs-badge-warn"
          : "vfs-badge vfs-badge-ok",
      text: `${activeVaults.length} active vaults · ${snapshot.plugins.length} plugins · ${driftedPlugins} plugin drift · ${driftedSnippets} snippet drift`,
    });

    const headerActions = header.createDiv({ cls: "vfs-btn-row" });

    const srcWrap = headerActions.createDiv({ cls: "vfs-source-picker" });
    srcWrap.createSpan({ cls: "vfs-muted", text: "Source:" });
    const srcSelect = srcWrap.createEl("select", { cls: "dropdown" });
    for (const v of snapshot.vaults) {
      const opt = srcSelect.createEl("option", {
        value: v.config.path,
        text: v.isCurrentVault ? `${v.config.name} (Current)` : v.config.name,
      });
      if (v.config.path === this.selectedSourceVaultPath) {
        opt.selected = true;
      }
    }
    srcSelect.addEventListener("change", () => {
      this.selectedSourceVaultPath = srcSelect.value;
      this.render();
    });

    const refreshBtn = headerActions.createEl("button", {
      cls: "vfs-btn",
      text: "Refresh",
    });
    refreshBtn.addEventListener("click", () => this.render());

    const bootstrapBtn = headerActions.createEl("button", {
      cls: "vfs-btn",
      text: "Bootstrap sync plugin",
      attr: {
        title: "Install or update this extension across all active fleet vaults",
      },
    });
    bootstrapBtn.addEventListener("click", () => {
      void (async () => {
        await this.plugin.bootstrapSelfAcrossFleet();
        this.render();
      })();
    });

    const syncAllBtn = headerActions.createEl("button", {
      cls: "mod-cta",
      text: "Preview & sync fleet...",
    });
    syncAllBtn.addEventListener("click", () => {
      const plan = this.plugin
        .getSyncEngine()
        .buildBulkSyncPlan(state, this.selectedSourceVaultPath);
      new SyncPreviewModal(
        this.app,
        plan,
        async (actions) => this.plugin.executeSyncActions(actions),
        () => this.render()
      ).open();
    });

    const secretRows = hasSecretStorage(this.app)
      ? buildSecretMatrixRows(
          this.app,
          this.plugin.getRegistry().getSecretRelayPath()
        )
      : [];

    const nav = contentEl.createDiv({ cls: "vfs-tabs" });
    const tabs: Array<{ id: MatrixTab; label: string }> = [
      {
        id: "plugins",
        label: `🧩 Community plugins (${snapshot.plugins.length})`,
      },
      {
        id: "appearance",
        label: `🎨 Snippets & themes (${snapshot.snippets.length + snapshot.themes.length})`,
      },
      {
        id: "core",
        label: `⚙️ Core & hotkeys (${snapshot.corePlugins.length})`,
      },
      {
        id: "secrets",
        label: `🔑 Secrets & keys (${secretRows.length})`,
      },
      {
        id: "vaults",
        label: `🗂️ Vault names & backups (${snapshot.vaults.length})`,
      },
    ];

    for (const tab of tabs) {
      const btn = nav.createEl("button", {
        cls: `vfs-tab-btn${this.activeTab === tab.id ? " is-active" : ""}`,
        text: tab.label,
      });
      btn.addEventListener("click", () => {
        this.activeTab = tab.id;
        this.pendingScrollReset = true;
        this.render();
      });
    }

    this.renderPageBanner(contentEl, this.activeTab);

    if (this.activeTab !== "vaults" && this.activeTab !== "secrets") {
      this.renderFilterToolbar(contentEl);
    }

    const isMatrixTab =
      this.activeTab === "plugins" || this.activeTab === "core";
    const body = contentEl.createDiv({
      cls: isMatrixTab
        ? "vfs-body vfs-body-matrix"
        : "vfs-body vfs-body-scroll",
    });
    if (this.activeTab === "plugins") {
      this.renderPluginsMatrix(body, snapshot, activeVaults);
    } else if (this.activeTab === "appearance") {
      this.renderAppearanceMatrix(body, snapshot, activeVaults);
    } else if (this.activeTab === "core") {
      this.renderCoreMatrix(body, snapshot, activeVaults);
    } else if (this.activeTab === "secrets") {
      this.renderSecretsTab(body, snapshot, activeVaults, secretRows);
    } else {
      this.renderVaultsAndBackups(body, snapshot);
    }

    if (!isMatrixTab && savedBodyScrollTop > 0) {
      body.scrollTop = savedBodyScrollTop;
    }
    if (savedTableScrolls.length > 0) {
      const nextTables =
        contentEl.querySelectorAll<HTMLElement>(".vfs-table-wrap");
      nextTables.forEach((el, idx) => {
        const saved = savedTableScrolls[idx];
        if (saved) {
          el.scrollTop = saved.top;
          el.scrollLeft = saved.left;
        }
      });
    }
  }

  private renderPageBanner(container: HTMLElement, tabId: MatrixTab): void {
    const meta = FLEET_TAB_BANNERS[tabId] || FLEET_TAB_BANNERS.plugins;
    const theme = container.ownerDocument.body.classList.contains("theme-light")
      ? "light"
      : "dark";

    const banner = container.createDiv({
      cls: `vfs-page-banner ${meta.bannerClass}`,
    });
    const graphicHost = banner.createDiv({ cls: "vfs-page-banner-graphic" });
    appendSafeSvg(graphicHost, renderFleetTabBentoSVG(tabId, theme));

    const copy = banner.createDiv({ cls: "vfs-page-banner-copy" });
    const head = copy.createDiv({ cls: "vfs-page-banner-head" });
    head.createSpan({ cls: "vfs-page-banner-kicker", text: meta.kicker });
    head.createEl("h3", { cls: "vfs-page-banner-title", text: meta.title });
    copy.createDiv({ cls: "vfs-page-banner-desc", text: meta.description });
  }

  private renderFilterToolbar(container: HTMLElement): void {
    const bar = container.createDiv({ cls: "vfs-filter-bar" });
    const search = bar.createEl("input", {
      type: "search",
      cls: "vfs-search-input",
      placeholder: "Filter by name or ID...",
    });
    search.value = this.searchQuery;
    search.addEventListener("input", () => {
      this.searchQuery = search.value;
      const body = this.contentEl.querySelector<HTMLElement>(".vfs-body");
      if (body) {
        const prevLefts = Array.from(
          body.querySelectorAll<HTMLElement>(".vfs-table-wrap")
        ).map((el) => el.scrollLeft);
        body.empty();
        const state = this.plugin.getFleetState();
        const snapshot = this.plugin.getSyncEngine().buildFleetSnapshot(state);
        const activeVaults = snapshot.vaults.filter((v) => v.config.enabledInFleet);
        if (this.activeTab === "plugins") {
          this.renderPluginsMatrix(body, snapshot, activeVaults);
        } else if (this.activeTab === "appearance") {
          this.renderAppearanceMatrix(body, snapshot, activeVaults);
        } else if (this.activeTab === "core") {
          this.renderCoreMatrix(body, snapshot, activeVaults);
        }
        body
          .querySelectorAll<HTMLElement>(".vfs-table-wrap")
          .forEach((el, idx) => {
            if (prevLefts[idx]) {
              el.scrollLeft = prevLefts[idx];
            }
          });
      }
    });

    const pills = bar.createDiv({ cls: "vfs-pill-group" });
    const filterOpts: Array<{ id: DriftFilter; label: string }> = [
      { id: "all", label: "All items" },
      { id: "drift", label: "Drifted / missing only" },
      { id: "current", label: "Present in current vault" },
    ];

    for (const opt of filterOpts) {
      const p = pills.createEl("button", {
        cls: `vfs-pill${this.driftFilter === opt.id ? " is-active" : ""}`,
        text: opt.label,
      });
      p.addEventListener("click", () => {
        this.driftFilter = opt.id;
        this.pendingScrollReset = true;
        this.render();
      });
    }

    bar.createSpan({
      cls: "vfs-hint",
      text: "Tip: Click any missing or outdated cell to push directly, or click an up-to-date cell to toggle on/off.",
    });
  }

  private renderPluginsMatrix(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[]
  ): void {
    const q = this.searchQuery.trim().toLowerCase();
    const rows = snapshot.plugins.filter((row) => {
      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (this.driftFilter === "drift" && !row.hasDrift) return false;
      if (
        this.driftFilter === "current" &&
        !row.byVault[snapshot.currentVaultPath]
      ) {
        return false;
      }
      return true;
    });

    if (rows.length === 0) {
      container.createDiv({
        cls: "vfs-empty",
        text: "No plugins match the current filter.",
      });
      return;
    }

    const tableWrap = container.createDiv({ cls: "vfs-table-wrap" });
    const table = tableWrap.createEl("table", { cls: "vfs-table" });
    const thead = table.createEl("thead");
    const hr = thead.createEl("tr");
    hr.createEl("th", { text: "Plugin" });
    hr.createEl("th", { text: "Row actions" });

    for (const v of vaultColumns) {
      const th = hr.createEl("th");
      th.createDiv({
        cls: "vfs-col-vault-name",
        text: v.isCurrentVault ? `${v.config.name} ★` : v.config.name,
      });
      th.createDiv({
        cls: "vfs-col-vault-sub",
        text: `${v.enabledPluginCount}/${v.installedPluginCount} on`,
      });
    }

    const tbody = table.createEl("tbody");
    for (const row of rows) {
      this.renderPluginRow(tbody, row, snapshot, vaultColumns);
    }
  }

  private renderPluginRow(
    tbody: HTMLElement,
    row: FleetPluginRow,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[]
  ): void {
    const tr = tbody.createEl("tr");

    const metaTd = tr.createEl("td", { cls: "vfs-meta-cell" });
    const titleLine = metaTd.createDiv({ cls: "vfs-plugin-title-line" });
    titleLine.createSpan({ cls: "vfs-plugin-name", text: row.name });
    titleLine.createSpan({ cls: "vfs-plugin-id", text: row.id });
    if (row.hasDrift) {
      titleLine.createSpan({
        cls: "vfs-dot-drift",
        attr: { title: "Fleet drift detected" },
      });
    }
    if (row.description) {
      metaTd.createDiv({ cls: "vfs-plugin-desc", text: row.description });
    }

    const actTd = tr.createEl("td", { cls: "vfs-actions-cell" });
    const actWrap = actTd.createDiv({ cls: "vfs-btn-row" });

    const preferredSrc =
      row.byVault[this.selectedSourceVaultPath]?.codeHash === row.bestCodeHash
        ? this.selectedSourceVaultPath
        : row.bestVaultPath;

    const broadcastBtn = actWrap.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Broadcast →",
      attr: {
        title: `Push ${row.name} (v${row.bestVersion}) to all active non-excluded vaults`,
      },
    });
    broadcastBtn.addEventListener("click", () => {
      void (async () => {
        const targetPaths = vaultColumns
          .map((v) => v.config.path)
          .filter((p) => p !== preferredSrc);
        const actions = this.plugin
          .getSyncEngine()
          .buildSingleItemActions(
            this.plugin.getFleetState(),
            "plugin",
            row.id,
            preferredSrc,
            targetPaths,
            true
          );
        if (actions.length === 0) {
          new Notice(`${row.name} is already synced across all active vaults.`);
          return;
        }
        const res = await this.plugin.executeSyncActions(actions);
        new Notice(`Broadcast ${row.name} to ${res.executedCount} vault(s).`);
        this.render();
      })();
    });

    const srcInst = row.byVault[preferredSrc];
    if (srcInst?.hasDataJson) {
      const dataBtn = actWrap.createEl("button", {
        cls: "vfs-mini-btn",
        text: "Settings",
        attr: {
          title: `Push secret-scrubbed data.json for ${row.name} to active vaults`,
        },
      });
      dataBtn.addEventListener("click", () => {
        const targetPaths = vaultColumns
          .filter(
            (v) =>
              v.config.path !== preferredSrc &&
              !v.config.excludedPlugins.includes(row.id)
          )
          .map((v) => v.config.path);
        const actions = this.plugin
          .getSyncEngine()
          .buildSingleItemActions(
            this.plugin.getFleetState(),
            "plugin-data",
            row.id,
            preferredSrc,
            targetPaths,
            true
          );
        const plan = {
          sourceVaultPath: preferredSrc,
          sourceVaultName:
            snapshot.vaults.find((v) => v.config.path === preferredSrc)?.config
              .name || "Source",
          actions,
          skippedExcludedCount: 0,
        };
        new SyncPreviewModal(
          this.app,
          plan,
          async (chosen) => this.plugin.executeSyncActions(chosen),
          () => this.render()
        ).open();
      });
    }

    for (const v of vaultColumns) {
      const td = tr.createEl("td", { cls: "vfs-status-cell" });
      const isExcluded = v.config.excludedPlugins.includes(row.id);
      const inst = row.byVault[v.config.path];

      if (isExcluded) {
        const btn = td.createEl("button", {
          cls: "vfs-cell-pill is-excluded",
          text: "⊘ Excluded",
          attr: { title: "Click to remove exclusion for this vault" },
        });
        btn.addEventListener("click", () => {
          void (async () => {
            v.config.excludedPlugins = v.config.excludedPlugins.filter(
              (x) => x !== row.id
            );
            await this.plugin.saveFleetState();
            this.render();
          })();
        });
      } else if (!inst) {
        const btn = td.createEl("button", {
          cls: "vfs-cell-pill is-missing",
          text: "+ Install",
          attr: {
            title: `Click to install ${row.name} v${row.bestVersion} into ${v.config.name}`,
          },
        });
        btn.addEventListener("click", () => {
          void (async () => {
            const actions = this.plugin
              .getSyncEngine()
              .buildSingleItemActions(
                this.plugin.getFleetState(),
                "plugin",
                row.id,
                preferredSrc,
                [v.config.path],
                false
              );
            await this.plugin.executeSyncActions(actions);
            new Notice(`Installed ${row.name} into ${v.config.name}.`);
            this.render();
          })();
        });
      } else if (inst.codeHash !== row.bestCodeHash) {
        const label =
          inst.version !== row.bestVersion
            ? `↻ v${inst.version} → v${row.bestVersion}`
            : `↻ v${inst.version} (drift)`;
        const btn = td.createEl("button", {
          cls: "vfs-cell-pill is-outdated",
          text: label,
          attr: {
            title: `Click to update ${v.config.name} to latest fleet copy (v${row.bestVersion})`,
          },
        });
        btn.addEventListener("click", () => {
          void (async () => {
            const actions = this.plugin
              .getSyncEngine()
              .buildSingleItemActions(
                this.plugin.getFleetState(),
                "plugin",
                row.id,
                row.bestVaultPath,
                [v.config.path],
                false
              );
            await this.plugin.executeSyncActions(actions);
            new Notice(`Updated ${row.name} in ${v.config.name}.`);
            this.render();
          })();
        });
      } else {
        const btn = td.createEl("button", {
          cls: `vfs-cell-pill ${inst.enabled ? "is-ok" : "is-disabled"}`,
          text: inst.enabled ? `✓ v${inst.version}` : `◐ v${inst.version} off`,
          attr: {
            title: inst.enabled
              ? `Enabled in ${v.config.name} (click to disable)`
              : `Disabled in ${v.config.name} (click to enable)`,
          },
        });
        btn.addEventListener("click", () => {
          void (async () => {
            await this.plugin.togglePluginInVault(
              v.config.path,
              row.id,
              !inst.enabled
            );
            this.render();
          })();
        });
      }
    }
  }

  private renderAppearanceMatrix(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[]
  ): void {
    const q = this.searchQuery.trim().toLowerCase();

    container.createEl("h3", { cls: "vfs-section-heading", text: "CSS snippets" });
    const snippetRows = snapshot.snippets.filter((s) => {
      if (q && !s.name.toLowerCase().includes(q)) return false;
      if (this.driftFilter === "drift" && !s.hasDrift) return false;
      if (
        this.driftFilter === "current" &&
        !s.byVault[snapshot.currentVaultPath]
      ) {
        return false;
      }
      return true;
    });

    if (snippetRows.length === 0) {
      container.createDiv({ cls: "vfs-empty", text: "No CSS snippets match filter." });
    } else {
      const wrap = container.createDiv({ cls: "vfs-table-wrap" });
      const table = wrap.createEl("table", { cls: "vfs-table" });
      const hr = table.createEl("thead").createEl("tr");
      hr.createEl("th", { text: "Snippet (.css)" });
      hr.createEl("th", { text: "Row actions" });
      for (const v of vaultColumns) {
        hr.createEl("th", {
          text: v.isCurrentVault ? `${v.config.name} ★` : v.config.name,
        });
      }

      const tbody = table.createEl("tbody");
      for (const s of snippetRows) {
        const tr = tbody.createEl("tr");
        const meta = tr.createEl("td", { cls: "vfs-meta-cell" });
        meta.createSpan({ cls: "vfs-plugin-name", text: `${s.name}.css` });
        if (s.hasDrift) {
          meta.createSpan({ cls: "vfs-dot-drift" });
        }

        const preferredSrc =
          s.byVault[this.selectedSourceVaultPath]?.hash === s.bestHash
            ? this.selectedSourceVaultPath
            : s.bestVaultPath;

        const actTd = tr.createEl("td", { cls: "vfs-actions-cell" });
        const bBtn = actTd.createEl("button", {
          cls: "vfs-mini-btn",
          text: "Broadcast →",
        });
        bBtn.addEventListener("click", () => {
          void (async () => {
            const targets = vaultColumns
              .map((v) => v.config.path)
              .filter((p) => p !== preferredSrc);
            const actions = this.plugin
              .getSyncEngine()
              .buildSingleItemActions(
                this.plugin.getFleetState(),
                "snippet",
                s.name,
                preferredSrc,
                targets,
                true
              );
            const res = await this.plugin.executeSyncActions(actions);
            new Notice(`Broadcast ${s.name}.css to ${res.executedCount} vault(s).`);
            this.render();
          })();
        });

        for (const v of vaultColumns) {
          const td = tr.createEl("td", { cls: "vfs-status-cell" });
          const excluded = v.config.excludedSnippets.includes(s.name);
          const inst = s.byVault[v.config.path];

          if (excluded) {
            const btn = td.createEl("button", {
              cls: "vfs-cell-pill is-excluded",
              text: "⊘ Excluded",
            });
            btn.addEventListener("click", () => {
              void (async () => {
                v.config.excludedSnippets = v.config.excludedSnippets.filter(
                  (x) => x !== s.name
                );
                await this.plugin.saveFleetState();
                this.render();
              })();
            });
          } else if (!inst) {
            const btn = td.createEl("button", {
              cls: "vfs-cell-pill is-missing",
              text: "+ Install",
            });
            btn.addEventListener("click", () => {
              void (async () => {
                const actions = this.plugin
                  .getSyncEngine()
                  .buildSingleItemActions(
                    this.plugin.getFleetState(),
                    "snippet",
                    s.name,
                    preferredSrc,
                    [v.config.path],
                    false
                  );
                await this.plugin.executeSyncActions(actions);
                new Notice(`Synced ${s.name}.css to ${v.config.name}.`);
                this.render();
              })();
            });
          } else if (inst.hash !== s.bestHash) {
            const btn = td.createEl("button", {
              cls: "vfs-cell-pill is-outdated",
              text: `↻ Drift (${inst.hash.slice(0, 6)})`,
            });
            btn.addEventListener("click", () => {
              void (async () => {
                const actions = this.plugin
                  .getSyncEngine()
                  .buildSingleItemActions(
                    this.plugin.getFleetState(),
                    "snippet",
                    s.name,
                    s.bestVaultPath,
                    [v.config.path],
                    false
                  );
                await this.plugin.executeSyncActions(actions);
                new Notice(`Updated ${s.name}.css in ${v.config.name}.`);
                this.render();
              })();
            });
          } else {
            const btn = td.createEl("button", {
              cls: `vfs-cell-pill ${inst.enabled ? "is-ok" : "is-disabled"}`,
              text: inst.enabled ? "✓ Enabled" : "◐ Off",
            });
            btn.addEventListener("click", () => {
              this.plugin
                .getSyncEngine()
                .toggleSnippetEnabledInVault(
                  v.config.path,
                  s.name,
                  !inst.enabled
                );
              this.render();
            });
          }
        }
      }
    }

    container.createEl("h3", {
      cls: "vfs-section-heading vfs-mt-18",
      text: "Installed themes",
    });
    if (snapshot.themes.length === 0) {
      container.createDiv({
        cls: "vfs-empty",
        text: "Using built-in Obsidian default theme across all vaults (no custom themes installed).",
      });
    } else {
      const wrap = container.createDiv({ cls: "vfs-table-wrap" });
      const table = wrap.createEl("table", { cls: "vfs-table" });
      const hr = table.createEl("thead").createEl("tr");
      hr.createEl("th", { text: "Theme" });
      hr.createEl("th", { text: "Row actions" });
      for (const v of vaultColumns) {
        hr.createEl("th", {
          text: v.isCurrentVault ? `${v.config.name} ★` : v.config.name,
        });
      }
      const tbody = table.createEl("tbody");
      for (const t of snapshot.themes) {
        const tr = tbody.createEl("tr");
        tr.createEl("td", {
          cls: "vfs-meta-cell",
          text: `${t.name} (v${t.bestVersion})`,
        });
        const actTd = tr.createEl("td", { cls: "vfs-actions-cell" });
        const bBtn = actTd.createEl("button", {
          cls: "vfs-mini-btn",
          text: "Broadcast →",
        });
        bBtn.addEventListener("click", () => {
          void (async () => {
            const targets = vaultColumns
              .map((v) => v.config.path)
              .filter((p) => p !== t.bestVaultPath);
            const actions = this.plugin
              .getSyncEngine()
              .buildSingleItemActions(
                this.plugin.getFleetState(),
                "theme",
                t.name,
                t.bestVaultPath,
                targets,
                true
              );
            const res = await this.plugin.executeSyncActions(actions);
            new Notice(`Broadcast theme ${t.name} to ${res.executedCount} vault(s).`);
            this.render();
          })();
        });

        for (const v of vaultColumns) {
          const td = tr.createEl("td", { cls: "vfs-status-cell" });
          const inst = t.byVault[v.config.path];
          if (!inst) {
            const btn = td.createEl("button", {
              cls: "vfs-cell-pill is-missing",
              text: "+ Install",
            });
            btn.addEventListener("click", () => {
              void (async () => {
                const actions = this.plugin
                  .getSyncEngine()
                  .buildSingleItemActions(
                    this.plugin.getFleetState(),
                    "theme",
                    t.name,
                    t.bestVaultPath,
                    [v.config.path],
                    false
                  );
                await this.plugin.executeSyncActions(actions);
                this.render();
              })();
            });
          } else {
            td.createSpan({
              cls: "vfs-cell-pill is-ok",
              text: inst.isActiveTheme
                ? `✓ v${inst.version} (active)`
                : `✓ v${inst.version}`,
            });
          }
        }
      }
    }
  }

  private renderCoreMatrix(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[]
  ): void {
    const hkCard = container.createDiv({ cls: "vfs-callout" });
    const hkTop = hkCard.createDiv({ cls: "vfs-preview-toolbar" });
    const countsText = vaultColumns
      .map(
        (v) =>
          `${v.config.name}: ${snapshot.hotkeyCountsByVault[v.config.path] || 0} custom hotkey(s)`
      )
      .join(" · ");
    const hkInfo = hkTop.createDiv();
    hkInfo.createEl("strong", { text: "Additive hotkeys sync" });
    hkInfo.createDiv({ cls: "vfs-muted", text: countsText });

    const hkBtn = hkTop.createEl("button", {
      cls: "vfs-btn",
      text: "Merge source hotkeys → fleet",
    });
    hkBtn.addEventListener("click", () => {
      void (async () => {
        const targets = vaultColumns
          .map((v) => v.config.path)
          .filter((p) => p !== this.selectedSourceVaultPath);
        const actions = this.plugin
          .getSyncEngine()
          .buildSingleItemActions(
            this.plugin.getFleetState(),
            "hotkeys",
            "hotkeys.json",
            this.selectedSourceVaultPath,
            targets,
            false
          );
        if (actions.length === 0) {
          new Notice("All target vaults already contain source hotkey commands.");
          return;
        }
        const res = await this.plugin.executeSyncActions(actions);
        new Notice(`Merged missing hotkeys into ${res.executedCount} vault(s).`);
        this.render();
      })();
    });

    const q = this.searchQuery.trim().toLowerCase();
    const coreRows = snapshot.corePlugins.filter((c) => {
      if (q && !c.id.toLowerCase().includes(q)) return false;
      if (this.driftFilter === "drift" && !c.hasDrift) return false;
      if (
        this.driftFilter === "current" &&
        !c.byVault[snapshot.currentVaultPath]
      ) {
        return false;
      }
      return true;
    });

    const wrap = container.createDiv({ cls: "vfs-table-wrap vfs-mt-12" });
    const table = wrap.createEl("table", { cls: "vfs-table" });
    const hr = table.createEl("thead").createEl("tr");
    hr.createEl("th", { text: "Core plugin" });
    hr.createEl("th", { text: "Broadcast source state" });
    for (const v of vaultColumns) {
      hr.createEl("th", {
        text: v.isCurrentVault ? `${v.config.name} ★` : v.config.name,
      });
    }

    const tbody = table.createEl("tbody");
    for (const c of coreRows) {
      const tr = tbody.createEl("tr");
      const meta = tr.createEl("td", { cls: "vfs-meta-cell" });
      meta.createSpan({ cls: "vfs-plugin-name", text: c.id });
      if (c.hasDrift) meta.createSpan({ cls: "vfs-dot-drift" });

      const actTd = tr.createEl("td", { cls: "vfs-actions-cell" });
      const bBtn = actTd.createEl("button", {
        cls: "vfs-mini-btn",
        text: "Match source →",
      });
      bBtn.addEventListener("click", () => {
        void (async () => {
          const targets = vaultColumns
            .map((v) => v.config.path)
            .filter((p) => p !== this.selectedSourceVaultPath);
          const actions = this.plugin
            .getSyncEngine()
            .buildSingleItemActions(
              this.plugin.getFleetState(),
              "core-plugin",
              c.id,
              this.selectedSourceVaultPath,
              targets,
              true
            );
          const res = await this.plugin.executeSyncActions(actions);
          new Notice(
            `Matched core plugin "${c.id}" across ${res.executedCount} vault(s).`
          );
          this.render();
        })();
      });

      for (const v of vaultColumns) {
        const td = tr.createEl("td", { cls: "vfs-status-cell" });
        const val = c.byVault[v.config.path];
        const btn = td.createEl("button", {
          cls: `vfs-cell-pill ${val ? "is-ok" : "is-disabled"}`,
          text: val === undefined ? "— unset" : val ? "✓ On" : "◐ Off",
        });
        btn.addEventListener("click", () => {
          this.plugin
            .getSyncEngine()
            .setCorePluginInVault(v.config.path, c.id, !val);
          this.render();
        });
      }
    }
  }

  private renderVaultsAndBackups(
    container: HTMLElement,
    snapshot: FleetSnapshot
  ): void {
    const state = this.plugin.getFleetState();

    const topBar = container.createDiv({ cls: "vfs-preview-toolbar" });
    topBar.createEl("h3", {
      cls: "vfs-section-heading",
      text: "Vault names (fleet roster)",
    });

    const rosterBtns = topBar.createDiv({ cls: "vfs-btn-row" });
    const scanBtn = rosterBtns.createEl("button", {
      cls: "vfs-btn",
      text: "Scan parent folder",
    });
    scanBtn.addEventListener("click", () => {
      void (async () => {
        const added = this.plugin.getRegistry().scanParentFolderForVaults(state);
        await this.plugin.saveFleetState();
        new Notice(
          added.length > 0
            ? `Discovered vault(s): ${added.join(", ")}`
            : "No additional sibling vaults found in parent directory."
        );
        this.render();
      })();
    });

    const addBtn = rosterBtns.createEl("button", {
      cls: "vfs-btn",
      text: "+ Add vault",
    });
    addBtn.addEventListener("click", () => {
      new AddVaultModal(this.app, async (rawPath, customName) => {
        const res = this.plugin
          .getRegistry()
          .addManualVault(state, rawPath, customName);
        if (res.ok) {
          await this.plugin.saveFleetState();
          this.render();
        }
        return res;
      }).open();
    });

    const hiddenCount = Object.values(state.vaults).filter((v) => v.hidden).length;
    if (hiddenCount > 0) {
      const restoreHiddenBtn = rosterBtns.createEl("button", {
        cls: "vfs-mini-btn",
        text: `Restore ${hiddenCount} hidden vault(s)`,
      });
      restoreHiddenBtn.addEventListener("click", () => {
        void (async () => {
          this.plugin.getRegistry().restoreHiddenVaults(state);
          await this.plugin.saveFleetState();
          this.render();
        })();
      });
    }

    const rosterGrid = container.createDiv({ cls: "vfs-vault-cards" });
    for (const v of snapshot.vaults) {
      const card = rosterGrid.createDiv({
        cls: `vfs-vault-card${v.config.enabledInFleet ? "" : " is-paused"}`,
      });

      const cardTop = card.createDiv({ cls: "vfs-vault-card-top" });
      const nameInput = cardTop.createEl("input", {
        type: "text",
        cls: "vfs-vault-name-input",
        value: v.config.name,
        attr: { title: "Edit vault display name" },
      });
      nameInput.addEventListener("change", () => {
        void (async () => {
          const trimmed = nameInput.value.trim();
          if (trimmed) {
            v.config.name = trimmed;
            await this.plugin.saveFleetState();
            this.render();
          }
        })();
      });

      const badges = cardTop.createDiv({ cls: "vfs-btn-row" });
      if (v.isCurrentVault) {
        badges.createSpan({ cls: "vfs-badge vfs-badge-ok", text: "Current" });
      } else if (v.isOpenInObsidian) {
        badges.createSpan({ cls: "vfs-badge vfs-badge-warn", text: "Open window" });
      }

      card.createDiv({ cls: "vfs-vault-path", text: v.config.path });
      card.createDiv({
        cls: "vfs-muted",
        text: `${v.enabledPluginCount} enabled / ${v.installedPluginCount} installed plugins · ${v.snippetCount} snippet(s)`,
      });

      const cardActions = card.createDiv({ cls: "vfs-vault-card-actions" });

      const toggleLabel = cardActions.createEl("label", {
        cls: "vfs-inline-toggle",
      });
      const cb = toggleLabel.createEl("input", { type: "checkbox" });
      cb.checked = v.config.enabledInFleet;
      cb.disabled = v.isCurrentVault;
      cb.addEventListener("change", () => {
        void (async () => {
          v.config.enabledInFleet = cb.checked;
          await this.plugin.saveFleetState();
          this.render();
        })();
      });
      toggleLabel.createSpan({
        text: v.config.enabledInFleet ? "Active in fleet" : "Paused",
      });

      const rightBtns = cardActions.createDiv({ cls: "vfs-btn-row" });
      const exclCount =
        v.config.excludedPlugins.length +
        v.config.excludedSnippets.length +
        v.config.excludedThemes.length +
        v.config.excludedCorePlugins.length;

      const exclBtn = rightBtns.createEl("button", {
        cls: "vfs-mini-btn",
        text: `Exclusions (${exclCount})`,
      });
      exclBtn.addEventListener("click", () => {
        new VaultExclusionsModal(this.app, v.config, snapshot, async () => {
          await this.plugin.saveFleetState();
          this.render();
        }).open();
      });

      if (!v.isCurrentVault) {
        const rmBtn = rightBtns.createEl("button", {
          cls: "vfs-mini-btn vfs-btn-danger",
          text: "Remove",
        });
        rmBtn.addEventListener("click", () => {
          void (async () => {
            this.plugin.getRegistry().removeOrHideVault(state, v.config.path);
            await this.plugin.saveFleetState();
            this.render();
          })();
        });
      }
    }

    const bkHeader = container.createDiv({
      cls: "vfs-preview-toolbar vfs-mt-18",
    });
    bkHeader.createEl("h3", {
      cls: "vfs-section-heading",
      text: "Rollback snapshots",
    });

    const bkSelect = bkHeader.createEl("select", { cls: "dropdown" });
    for (const v of snapshot.vaults) {
      const opt = bkSelect.createEl("option", {
        value: v.config.path,
        text: v.config.name,
      });
      if (v.config.path === this.selectedBackupVaultPath) {
        opt.selected = true;
      }
    }
    bkSelect.addEventListener("change", () => {
      this.selectedBackupVaultPath = bkSelect.value;
      this.render();
    });

    const backups = this.plugin
      .getSyncEngine()
      .listVaultBackups(this.selectedBackupVaultPath);
    if (backups.length === 0) {
      container.createDiv({
        cls: "vfs-empty",
        text: "No sync snapshots recorded yet for this vault.",
      });
    } else {
      const bkList = container.createDiv({ cls: "vfs-preview-group" });
      for (const bk of backups) {
        const row = bkList.createDiv({ cls: "vfs-preview-row" });
        const info = row.createDiv({ cls: "vfs-preview-row-main" });
        info.createSpan({
          cls: "vfs-item-title",
          text: `${new Date(bk.createdAt).toLocaleString()} — ${bk.summary}`,
        });
        info.createSpan({
          cls: "vfs-item-diff",
          text: `${bk.entries.length} tracked path(s)`,
        });
        const restoreBtn = row.createEl("button", {
          cls: "vfs-mini-btn",
          text: "Restore snapshot",
        });
        restoreBtn.addEventListener("click", () => {
          this.plugin
            .getSyncEngine()
            .restoreVaultBackup(this.selectedBackupVaultPath, bk.backupId);
          new Notice(`Restored snapshot ${bk.backupId} for ${bk.targetVaultName}.`);
          this.render();
        });
      }
    }
  }

  private renderSecretsTab(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    activeVaults: DiscoveredVaultStatus[],
    rows: SecretMatrixRow[]
  ): void {
    const state = this.plugin.getFleetState();
    const relayPath = this.plugin.getRegistry().getSecretRelayPath();
    const supported = hasSecretStorage(this.app);
    const currentVault = snapshot.vaults.find((v) => v.isCurrentVault);
    const currentVaultName = currentVault?.config.name || this.app.vault.getName();
    const currentExcluded = Boolean(currentVault?.config.excludeFromSecrets);

    if (!supported) {
      container.createDiv({
        cls: "vfs-callout vfs-callout-warn",
        text: "Obsidian SecretStorage is unavailable in this Obsidian version. Upgrade to Obsidian 1.11.4 or newer to share API keys via the local SecretStorage relay.",
      });
      return;
    }

    const securityBox = container.createDiv({
      cls: state.secretSync.enabled
        ? "vfs-callout vfs-callout-ok"
        : "vfs-callout",
    });
    securityBox.createDiv({
      cls: "vfs-item-title",
      text: state.secretSync.enabled
        ? "Local SecretStorage relay is enabled on this machine"
        : "Local SecretStorage relay is off by default",
    });
    securityBox.createDiv({
      cls: "vfs-muted",
      text: `Uses only Obsidian's native SecretStorage API. Shared keys are staged owner-only (0600) outside all vault folders at ${relayPath}, so Syncthing, Google Drive, iCloud, Obsidian Sync, and Git never see them. Plaintext keys are never shown here.`,
    });

    const controlsCard = container.createDiv({ cls: "vfs-secrets-controls" });
    const togglesRow = controlsCard.createDiv({ cls: "vfs-secrets-toggles" });

    const makeToggle = (
      label: string,
      checked: boolean,
      disabled: boolean,
      onChange: (val: boolean) => Promise<void>
    ): void => {
      const wrap = togglesRow.createEl("label", {
        cls: `vfs-inline-toggle${disabled ? " is-disabled" : ""}`,
      });
      const cb = wrap.createEl("input", { type: "checkbox" });
      cb.checked = checked;
      cb.disabled = disabled;
      cb.addEventListener("change", () => {
        void onChange(cb.checked);
      });
      wrap.createSpan({ text: label });
    };

    makeToggle(
      "Enable local SecretStorage relay",
      state.secretSync.enabled,
      false,
      async (val) => {
        state.secretSync.enabled = val;
        await this.plugin.saveFleetState();
        this.render();
      }
    );

    makeToggle(
      "Auto-pull missing keys when opening or focusing a vault",
      state.secretSync.autoPullOnOpen,
      !state.secretSync.enabled,
      async (val) => {
        state.secretSync.autoPullOnOpen = val;
        await this.plugin.saveFleetState();
        this.render();
      }
    );

    makeToggle(
      "Auto-push when saving keys in supported plugins",
      state.secretSync.autoPushOnSave,
      !state.secretSync.enabled,
      async (val) => {
        state.secretSync.autoPushOnSave = val;
        await this.plugin.saveFleetState();
        this.render();
      }
    );

    makeToggle(
      "Overwrite differing keys during bulk pull",
      state.secretSync.overwriteExisting,
      !state.secretSync.enabled,
      async (val) => {
        state.secretSync.overwriteExisting = val;
        await this.plugin.saveFleetState();
        this.render();
      }
    );

    const localCount = rows.filter((r) => Boolean(r.localMeta)).length;
    const relayCount = rows.filter((r) => Boolean(r.relayEntry)).length;
    const pullableCount = rows.filter(
      (r) =>
        Boolean(r.relayEntry) &&
        (!r.localMeta || (state.secretSync.overwriteExisting && r.localDiffersFromRelay))
    ).length;

    const actionBar = controlsCard.createDiv({ cls: "vfs-btn-row" });

    const pushAllBtn = actionBar.createEl("button", {
      cls: "mod-cta",
      text: `Push all from ${currentVaultName} → Relay (${localCount})`,
    });
    pushAllBtn.disabled =
      !state.secretSync.enabled || currentExcluded || localCount === 0;
    pushAllBtn.addEventListener("click", () => {
      this.plugin.pushCurrentVaultSecretsToRelay(undefined, { silent: false });
      this.render();
    });

    const pullAllBtn = actionBar.createEl("button", {
      cls: "vfs-btn",
      text: `Pull missing into ${currentVaultName} (${pullableCount})`,
    });
    pullAllBtn.disabled =
      !state.secretSync.enabled || currentExcluded || relayCount === 0;
    pullAllBtn.addEventListener("click", () => {
      this.plugin.pullSharedSecretsIntoCurrentVault({
        silent: false,
        force: true,
      });
      this.render();
    });

    const wipeBtn = actionBar.createEl("button", {
      cls: "vfs-btn vfs-btn-danger",
      text: "Wipe relay file",
      attr: {
        title:
          "Deletes the device-local relay file immediately without deleting keys already saved inside your vaults",
      },
    });
    wipeBtn.disabled = relayCount === 0;
    wipeBtn.addEventListener("click", () => {
      this.plugin.wipeSharedSecretRelay();
      this.render();
    });

    if (currentExcluded) {
      container.createDiv({
        cls: "vfs-callout vfs-callout-warn",
        text: `${currentVaultName} is currently excluded from local secret sync. Allow it in the vault access bar below to push or pull keys.`,
      });
    }

    if (rows.length === 0) {
      container.createDiv({
        cls: "vfs-empty",
        text: `No Obsidian SecretStorage keys found in ${currentVaultName} or the local relay yet. Open the vault where your API keys are saved (for example PhD), enable the relay, and click Push all → Relay.`,
      });
    } else {
      const tableWrap = container.createDiv({ cls: "vfs-table-wrap vfs-secrets-table-wrap" });
      const table = tableWrap.createEl("table", { cls: "vfs-matrix-table" });
      const thead = table.createEl("thead");
      const headRow = thead.createEl("tr");
      headRow.createEl("th", { cls: "vfs-col-item", text: "Secret ID" });
      headRow.createEl("th", { cls: "vfs-col-secret-meta", text: "Status & source" });
      headRow.createEl("th", { cls: "vfs-col-actions", text: "Row actions" });

      for (const v of activeVaults) {
        const th = headRow.createEl("th", { cls: "vfs-col-vault" });
        th.createDiv({
          cls: "vfs-vault-th-name",
          text: v.isCurrentVault ? `${v.config.name} ★` : v.config.name,
        });
        th.createDiv({
          cls: "vfs-vault-th-sub",
          text: v.config.excludeFromSecrets
            ? "Excluded"
            : v.isCurrentVault
            ? "This vault"
            : "Fleet target",
        });
      }

      const tbody = table.createEl("tbody");
      for (const row of rows) {
        const tr = tbody.createEl("tr");

        const tdId = tr.createEl("td", { cls: "vfs-col-item" });
        const titleLine = tdId.createDiv({ cls: "vfs-plugin-title-line" });
        titleLine.createSpan({ cls: "vfs-secret-id-code", text: row.id });
        tdId.createDiv({ cls: "vfs-plugin-id", text: row.ownerLabel });

        const tdMeta = tr.createEl("td", { cls: "vfs-col-secret-meta" });
        if (row.relayEntry) {
          tdMeta.createDiv({
            cls: "vfs-item-diff",
            text: maskSecretSummary(
              row.relayEntry.charLength,
              row.relayEntry.fingerprint
            ),
          });
          const stamp = row.relayEntry.updatedAt
            ? new Date(row.relayEntry.updatedAt).toLocaleString()
            : "";
          tdMeta.createDiv({
            cls: "vfs-muted",
            text: `From ${row.relayEntry.sourceVaultName || "local vault"}${stamp ? ` · ${stamp}` : ""}`,
          });
        } else if (row.localMeta) {
          tdMeta.createDiv({
            cls: "vfs-item-diff",
            text: maskSecretSummary(
              row.localMeta.charLength,
              row.localMeta.fingerprint
            ),
          });
          tdMeta.createDiv({
            cls: "vfs-muted",
            text: `Only in ${currentVaultName} (not pushed to relay)`,
          });
        }

        const tdAct = tr.createEl("td", { cls: "vfs-col-actions" });
        const actBtns = tdAct.createDiv({ cls: "vfs-btn-row" });

        if (row.localMeta) {
          const pushBtn = actBtns.createEl("button", {
            cls: "vfs-mini-btn",
            text: row.localMatchesRelay ? "Re-push →" : "Push →",
          });
          pushBtn.disabled = !state.secretSync.enabled || currentExcluded;
          pushBtn.addEventListener("click", () => {
            this.plugin.pushCurrentVaultSecretsToRelay([row.id], {
              silent: false,
            });
            this.render();
          });
        }

        if (row.relayEntry && !row.localMatchesRelay) {
          const pullBtn = actBtns.createEl("button", {
            cls: "vfs-mini-btn",
            text: row.localDiffersFromRelay ? "Overwrite ←" : "Pull ←",
          });
          pullBtn.disabled = !state.secretSync.enabled || currentExcluded;
          pullBtn.addEventListener("click", () => {
            this.plugin.pullSharedSecretsIntoCurrentVault({
              secretIds: [row.id],
              silent: false,
              force: true,
              overwriteExisting: true,
            });
            this.render();
          });
        }

        if (row.relayEntry) {
          const rmBtn = actBtns.createEl("button", {
            cls: "vfs-mini-btn vfs-btn-danger",
            text: "Remove",
            attr: {
              title: "Remove this key from the relay file (keeps local vault copies)",
            },
          });
          rmBtn.addEventListener("click", () => {
            this.plugin.removeSharedSecretFromRelay(row.id);
            this.render();
          });
        }

        for (const v of activeVaults) {
          const td = tr.createEl("td", { cls: "vfs-col-vault" });
          if (v.config.excludeFromSecrets) {
            td.createSpan({
              cls: "vfs-cell-pill vfs-cell-excluded",
              text: "⊘ Excluded",
            });
            continue;
          }

          if (v.isCurrentVault) {
            if (row.localMatchesRelay) {
              td.createSpan({
                cls: "vfs-cell-pill vfs-cell-ok",
                text: "✓ Synced",
              });
            } else if (row.localDiffersFromRelay) {
              const pill = td.createEl("button", {
                cls: "vfs-cell-pill vfs-cell-drift",
                text: "↻ Differs",
                attr: { title: "Click to pull relay value into this vault" },
              });
              pill.disabled = !state.secretSync.enabled;
              pill.addEventListener("click", () => {
                this.plugin.pullSharedSecretsIntoCurrentVault({
                  secretIds: [row.id],
                  silent: false,
                  force: true,
                  overwriteExisting: true,
                });
                this.render();
              });
            } else if (row.localMeta) {
              const pill = td.createEl("button", {
                cls: "vfs-cell-pill vfs-cell-drift",
                text: "↑ Local only",
                attr: { title: "Click to push this secret to the local relay" },
              });
              pill.disabled = !state.secretSync.enabled;
              pill.addEventListener("click", () => {
                this.plugin.pushCurrentVaultSecretsToRelay([row.id], {
                  silent: false,
                });
                this.render();
              });
            } else if (row.relayEntry) {
              const pill = td.createEl("button", {
                cls: "vfs-cell-pill vfs-cell-missing",
                text: "↓ Pull key",
                attr: { title: "Click to pull this secret into this vault" },
              });
              pill.disabled = !state.secretSync.enabled;
              pill.addEventListener("click", () => {
                this.plugin.pullSharedSecretsIntoCurrentVault({
                  secretIds: [row.id],
                  silent: false,
                  force: true,
                });
                this.render();
              });
            }
          } else {
            const syncRec = row.relayEntry?.syncedVaults?.[v.config.path];
            if (!row.relayEntry) {
              td.createSpan({ cls: "vfs-muted", text: "—" });
            } else if (syncRec && syncRec.fingerprint === row.relayEntry.fingerprint) {
              td.createSpan({
                cls: "vfs-cell-pill vfs-cell-ok",
                text: "✓ Synced",
              });
            } else if (syncRec) {
              td.createSpan({
                cls: "vfs-cell-pill vfs-cell-drift",
                text: "↻ Update ready",
              });
            } else {
              td.createSpan({
                cls: "vfs-cell-pill vfs-cell-missing",
                text: "↓ Waiting",
                attr: {
                  title: `Open or focus ${v.config.name} to auto-pull this key into its SecretStorage`,
                },
              });
            }
          }
        }
      }
    }

    const accessHeader = container.createDiv({
      cls: "vfs-preview-toolbar vfs-mt-18",
    });
    accessHeader.createEl("h3", {
      cls: "vfs-section-heading",
      text: "Per-vault secret sync access",
    });
    accessHeader.createSpan({
      cls: "vfs-muted",
      text: "Exclude shared or work vaults if they should never send or receive personal API keys.",
    });

    const accessStrip = container.createDiv({ cls: "vfs-secrets-vault-strip" });
    for (const v of snapshot.vaults) {
      const chip = accessStrip.createEl("label", {
        cls: `vfs-secret-vault-chip${v.config.excludeFromSecrets ? " is-excluded" : ""}`,
      });
      const cb = chip.createEl("input", { type: "checkbox" });
      cb.checked = !v.config.excludeFromSecrets;
      cb.addEventListener("change", () => {
        void (async () => {
          v.config.excludeFromSecrets = !cb.checked;
          await this.plugin.saveFleetState();
          this.render();
        })();
      });
      chip.createSpan({
        text: `${v.config.name}${v.isCurrentVault ? " (Current)" : ""}`,
      });
    }
  }
}
