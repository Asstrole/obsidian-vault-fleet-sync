import {
  ItemView,
  Menu,
  Modal,
  Notice,
  Platform,
  setIcon,
  ViewStateResult,
  WorkspaceLeaf,
} from "obsidian";
import type VaultFleetSyncPlugin from "./main";
import {
  AddVaultModal,
  ConfirmActionModal,
  SuiteSyncPreviewModal,
  SyncPreviewModal,
  VaultExclusionsModal,
} from "./previewModal";
import {
  appendAporiaAtelierMark,
  appendSafeSvg,
  FLEET_TAB_BANNERS,
  FleetTabId,
  renderAporiaAtelierEmblemSVG,
  renderAporiaAtelierOrbSVG,
  renderAutoSyncBeaconSVG,
  renderChronicleIsolationShieldSVG,
  renderFleetLogoBentoSVG,
  renderFleetTabBentoSVG,
} from "./bentoBanners";
import { resolveEffectiveVaultPolicy, sanitizeGlobalPolicy } from "./inheritance";
import {
  applyBlueprintToVault,
  exportVaultProfileBlueprint,
  getStarterProfileBlueprints,
  parseAndValidateProfileBlueprint,
  planBlueprintApply,
} from "./profileBlueprint";
import {
  buildSecretMatrixRows,
  hasSecretStorage,
  maskSecretSummary,
  SecretMatrixRow,
} from "./secretRelay";
import {
  executeSuiteAssetSync,
  planSuiteAssetSync,
  scanFleetSuiteAssets,
  SUITE_ASSET_CHANNELS,
} from "./suiteSync";
import {
  appendSuiteDoctorButton,
  appendBetaBadge,
  mountGuideQuestionIcon,
  openModalInHostDoc,
  showWindowAwareNotice,
  openWorkspaceMoreMenu,
  renderUnifiedHeader,
} from "./ui/pipeline-guide-ui";
import {
  createAvionicsRockerSwitch,
  createAvionicsSelect,
} from "./avionicsUi";
import {
  bindingsEqual,
  findChordCollisions,
  formatHotkeyChord,
} from "./syncEngine";
import {
  DiscoveredVaultStatus,
  FleetPluginRow,
  FleetProfileBlueprint,
  FleetSnapshot,
  HotkeyChord,
  HotkeyMatrixRow,
  SuiteAssetChannelId,
  SyncAction,
  VaultHotkeyCell,
  VaultRoleProfile,
} from "./types";

export const VIEW_TYPE_FLEET_MATRIX = "vault-fleet-matrix-view";

const APORIA_SUITE_PLUGIN_IDS: ReadonlySet<string> = new Set([
  "taxonomy-zotero-sync",
  "taxonomy-notetaker",
  "qualitative-studio",
  "taxonomy-pdf-triage",
  "taxonomy-constellation",
  "evidence-loom",
  "citation-provenance",
  "atelier-organon",
  "vault-fleet-sync",
]);

type MatrixTab = FleetTabId;
type DriftFilter = "all" | "drift" | "current";
type CoreSubTab = "hotkeys" | "core";
type TooltipPosition = "top" | "bottom" | "left" | "right";

/** Native Obsidian tooltip + accessible name (no `title` attributes). */
function setTip(
  el: HTMLElement,
  text: string,
  position: TooltipPosition = "top"
): void {
  el.setAttribute("aria-label", text);
  el.setAttribute("data-tooltip-position", position);
}

/**
 * Popout-safe clipboard writer using the anchor element's host window first,
 * falling back to a temporary `<textarea>` mounted in the host document.
 */
export async function copyTextInHostWindow(
  el: HTMLElement | null | undefined,
  text: string
): Promise<boolean> {
  const hostDoc = el?.ownerDocument || activeDocument;
  const hostWin = hostDoc.defaultView || activeWindow;
  try {
    if (hostWin.navigator?.clipboard?.writeText) {
      await hostWin.navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to host-document textarea fallback
  }
  try {
    if (!hostDoc.body) return false;
    const ta = hostDoc.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.setAttribute("aria-hidden", "true");
    ta.tabIndex = -1;
    hostDoc.body.appendChild(ta);
    try {
      ta.focus({ preventScroll: true });
      ta.select();
      const execCmd = (
        hostDoc as unknown as { execCommand?: (cmd: string) => boolean }
      ).execCommand;
      return typeof execCmd === "function"
        ? Boolean(execCmd.call(hostDoc, "copy"))
        : false;
    } finally {
      ta.remove();
    }
  } catch {
    return false;
  }
}

/** `missing` → null, `unbound` → [], `bound` → chords (mirrors normalizeHotkeyBindings). */
function cellBindings(cell: VaultHotkeyCell | undefined): HotkeyChord[] | null {
  if (!cell || cell.status === "missing") return null;
  return cell.status === "unbound" ? [] : cell.bindings;
}

function prettifyCommandId(commandId: string): string {
  const idx = commandId.indexOf(":");
  let rest = idx >= 0 ? commandId.slice(idx + 1) : commandId;
  if (rest.includes("/")) {
    rest = rest.slice(rest.lastIndexOf("/") + 1);
  }
  rest = rest.replace(/\.md$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  if (!rest) return commandId;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function isTemplaterTemplateCommand(commandId: string): boolean {
  if (!commandId.startsWith("templater-obsidian:")) return false;
  const rest = commandId.slice("templater-obsidian:".length);
  return rest.includes("/") || /\.md$/i.test(rest);
}

export class FleetMatrixView extends ItemView {
  private plugin: VaultFleetSyncPlugin;
  private activeTab: MatrixTab = "plugins";
  private coreSubTab: CoreSubTab = "hotkeys";
  private driftFilter: DriftFilter = "all";
  private searchQuery = "";
  private selectedSourceVaultPath = "";
  private selectedBackupVaultPath = "";
  private selectedSuiteChannels = new Set<SuiteAssetChannelId>(
    SUITE_ASSET_CHANNELS.map((c) => c.id)
  );
  private blueprintDraftJson = "";
  private blueprintTargetVaultPath = "";
  private pendingScrollReset = false;
  private lastSnapshot: FleetSnapshot | null = null;
  private searchDebounceTimer: number | null = null;
  private showAutoSyncLog = false;
  private tableResizeObservers: ResizeObserver[] = [];

  constructor(leaf: WorkspaceLeaf, plugin: VaultFleetSyncPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.selectedSourceVaultPath = plugin.getCurrentVaultPath();
    this.selectedBackupVaultPath = plugin.getCurrentVaultPath();
    this.blueprintTargetVaultPath = plugin.getCurrentVaultPath();
  }

  private openHostModal<T extends Modal>(
    modal: T,
    sourceEl?: HTMLElement | null
  ): T {
    return openModalInHostDoc(modal, sourceEl ?? this.contentEl);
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

  private clearTableResizeObservers(): void {
    for (const ro of this.tableResizeObservers) {
      try {
        ro.disconnect();
      } catch {
        // Ignore observer teardown errors on detached windows
      }
    }
    this.tableResizeObservers = [];
  }

  public async onClose(): Promise<void> {
    await Promise.resolve();
    this.clearTableResizeObservers();
    if (this.searchDebounceTimer !== null) {
      window.clearTimeout(this.searchDebounceTimer);
      this.searchDebounceTimer = null;
    }
    this.lastSnapshot = null;
    this.contentEl.empty();
  }

  public refresh(): void {
    this.render();
  }

  public getState(): Record<string, unknown> {
    return {
      ...super.getState(),
      sourceVaultPath: this.selectedSourceVaultPath,
      activeTab: this.activeTab,
      coreSubTab: this.coreSubTab,
    };
  }

  public async setState(state: unknown, result: ViewStateResult): Promise<void> {
    if (state && typeof state === "object") {
      const st = state as {
        sourceVaultPath?: unknown;
        activeTab?: unknown;
        coreSubTab?: unknown;
      };
      if (typeof st.sourceVaultPath === "string" && st.sourceVaultPath) {
        this.selectedSourceVaultPath = st.sourceVaultPath;
      }
      if (typeof st.activeTab === "string" && st.activeTab in FLEET_TAB_BANNERS) {
        this.activeTab = st.activeTab as MatrixTab;
      }
      if (st.coreSubTab === "hotkeys" || st.coreSubTab === "core") {
        this.coreSubTab = st.coreSubTab;
      }
    }
    await super.setState(state, result);
    if (this.contentEl.isConnected) this.render();
  }

  public setActiveTab(tab: MatrixTab): void {
    this.activeTab = tab;
    this.pendingScrollReset = true;
    this.app.workspace.requestSaveLayout();
    this.render(true);
  }

  private render(reuseSnapshot = false): void {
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
    this.clearTableResizeObservers();

    contentEl.empty();
    contentEl.addClass("vfs-matrix-root");

    const state = this.plugin.getFleetState();
    const snapshot =
      reuseSnapshot && this.lastSnapshot
        ? this.lastSnapshot
        : this.plugin.getSyncEngine().buildFleetSnapshot(state);
    this.lastSnapshot = snapshot;
    const existingVaults = snapshot.vaults.filter(
      (v) => v.exists && v.hasObsidianDir
    );
    const missingVaults = snapshot.vaults.filter(
      (v) => !v.exists || !v.hasObsidianDir
    );
    if (
      !this.selectedSourceVaultPath ||
      !existingVaults.some((v) => v.config.path === this.selectedSourceVaultPath)
    ) {
      this.selectedSourceVaultPath = snapshot.currentVaultPath;
    }

    const activeVaults = existingVaults.filter((v) => v.config.enabledInFleet);
    const driftedPlugins = snapshot.plugins.filter((p) => p.hasDrift).length;
    const driftedSnippets = snapshot.snippets.filter((s) => s.hasDrift).length;
    const sourceVault = snapshot.vaults.find(
      (v) => v.config.path === this.selectedSourceVaultPath
    );
    const sourceName = sourceVault?.config.name || "source";
    const uiTheme = contentEl.ownerDocument.body.classList.contains("theme-light")
      ? "light"
      : "dark";

    const header = contentEl.createDiv({ cls: "vfs-header" });
    const titleBlock = header.createDiv({ cls: "vfs-title-block" });
    const vfsSourcePath = sourceVault?.config.path || this.selectedSourceVaultPath || sourceName;
    const vfsCfgDir = sourceVault?.config.configDir || this.app.vault.configDir || ".obsidian";
    const uhead = renderUnifiedHeader(titleBlock, this.app, {
      variant: "workspace",
      extraClass: "vfs-title-top",
      logoClass: "vfs-logo-graphic",
      rightClass: "vfs-brand-right",
      dockClass: "vfs-suite-dock",
      tone: "fleet",
      stageId: "l5-fleet",
      selfTarget: "vault-fleet-sync",
      bentoSvg: renderFleetLogoBentoSVG(uiTheme),
      title: "Vault Fleet Sync",
      pathChip: {
        path: "/",
        label: `${sourceName}/${vfsCfgDir}`,
        icon: "folder",
        copyText: vfsSourcePath,
        tip: `Source vault: ${sourceName} (${vfsCfgDir}) · Click to reveal in File Explorer · Right-click or Alt+click to copy vault path`,
      },
      navView: this,
      navOpts: {
        getCurrentState: () => this.activeTab,
        onRestoreState: (st) => {
          if (st in FLEET_TAB_BANNERS) {
            this.setActiveTab(st as MatrixTab);
          }
        },
      },
    });
    const topRight = uhead.rightEl;
    appendBetaBadge(topRight, this.app, {
      sourcePluginId: "vault-fleet-sync",
      sourcePluginName: "Vault Fleet Sync",
    });
    appendSuiteDoctorButton(topRight, this.app, {
      compact: true,
      sourcePluginId: "vault-fleet-sync",
      sourcePluginName: "Vault Fleet Sync",
      getContext: () => ({ activeTab: this.activeTab }),
    });
    const guideBtn = topRight.createEl("button", {
      type: "button",
      cls: "aa-guide-icon-btn is-compact",
    });
    guideBtn.setAttribute(
      "aria-label",
      "Open the 60-Second Vault Fleet Sync, Profile Blueprints & Encrypted Secret Relay Guide."
    );
    mountGuideQuestionIcon(guideBtn, 13);
    setTip(
      guideBtn,
      "Open the 60-Second Vault Fleet Sync, Profile Blueprints & Encrypted Secret Relay Guide.",
      "bottom"
    );
    guideBtn.addEventListener("click", () => {
      this.plugin.openQuickGuideModal(guideBtn);
    });
    appendAporiaAtelierMark(topRight, "Vault Fleet Sync", { iconOnly: true, sealParent: topRight });

    const moreBtn = topRight.createEl("button", { type: "button", cls: "vfs-header-more-btn aa-ws-nav-btn" });
    moreBtn.setAttribute("aria-label", "More options");
    setIcon(moreBtn, "more-vertical");
    setTip(moreBtn, "More options (view & pane actions)", "bottom");
    moreBtn.addEventListener("click", (ev) => {
      openWorkspaceMoreMenu(this.app, this, ev, {
        anchorEl: moreBtn,
        sourcePluginId: "vault-fleet-sync",
        sourcePluginName: "Vault Fleet Sync",
        activeTab: this.activeTab,
        onOpenGuide: () => this.plugin.openQuickGuideModal(moreBtn),
        items: [
          { title: "Refresh Fleet Matrix", icon: "refresh-cw", onClick: () => this.refresh() },
          { title: "Vaults & Backups Tab", icon: "folder-sync", onClick: () => this.setActiveTab("vaults") },
          { title: "Aporia Suite & Blueprints Tab", icon: "sparkles", onClick: () => this.setActiveTab("suite") },
        ],
      });
    });

    const headerActions = header.createDiv({ cls: "vfs-btn-row" });

    const srcWrap = headerActions.createDiv({ cls: "vfs-source-picker" });
    srcWrap.createSpan({ cls: "vfs-muted", text: "Source vault:" });
    createAvionicsSelect(srcWrap, {
      app: this.app,
      cls: "vfs-avio-select",
      compact: true,
      kicker: "SOURCE",
      heading: "REFERENCE SOURCE VAULT",
      ariaLabel: "Reference source vault",
      tip: "The reference vault. Sync copies from it into the other active vaults, Match source and the hotkeys matrix compare against it, and its column is outlined in every table. Changing it only changes the view. Nothing is written until you sync.",
      tipPos: "bottom",
      value: this.selectedSourceVaultPath,
      options: existingVaults.map((v) => ({
        value: v.config.path,
        label: v.isCurrentVault ? `${v.config.name} (this vault)` : v.config.name,
        badge: v.isCurrentVault ? "CURRENT" : v.config.profile.toUpperCase(),
      })),
      onChange: (val) => {
        this.selectedSourceVaultPath = val;
        this.app.workspace.requestSaveLayout();
        this.render();
      },
    });

    const autoArmed = Boolean(state.autoSync?.enabled);
    const autoPill = headerActions.createEl("button", {
      type: "button",
      cls: autoArmed
        ? "vfs-autosync-pill is-armed"
        : "vfs-autosync-pill is-off",
      attr: {
        "aria-pressed": autoArmed ? "true" : "false",
      },
    });
    const autoPillIcon = autoPill.createSpan({ cls: "vfs-autosync-pill-icon" });
    appendSafeSvg(
      autoPillIcon,
      renderAutoSyncBeaconSVG(autoArmed, uiTheme, "sm")
    );
    autoPill.createSpan({
      cls: autoArmed ? "vfs-autosync-pill-label" : "vfs-autosync-pill-text",
      text: "Auto-Sync",
    });
    autoPill.createSpan({
      cls: "vfs-autosync-pill-state",
      text: autoArmed ? "ARMED" : "OFF",
    });
    setTip(
      autoPill,
      autoArmed
        ? "Live fleet auto-sync is armed. Click to configure or disarm."
        : "Open the confirmation dialog to configure and arm opt-in live fleet auto-sync.",
      "bottom"
    );
    autoPill.addEventListener("click", () => {
      this.plugin.openAutoSyncArmModal(() => this.render());
    });

    const rescanBtn = headerActions.createEl("button", {
      cls: "vfs-btn",
      text: "Rescan vaults",
    });
    setTip(
      rescanBtn,
      "Re-read every fleet vault from disk (plugins, snippets, themes, core plugins, hotkeys) and redraw the tables. Use it after changing something in another Obsidian window or outside Obsidian. Nothing is written.",
      "bottom"
    );
    rescanBtn.addEventListener("click", () => this.render());

    const installSelfBtn = headerActions.createEl("button", {
      type: "button",
      cls: "vfs-btn vfs-btn-install-fleet",
    });
    const installSelfOrb = installSelfBtn.createSpan({
      cls: "vfs-btn-install-fleet-orb",
      attr: { "aria-hidden": "true" },
    });
    appendSafeSvg(installSelfOrb, renderAporiaAtelierOrbSVG(16));
    installSelfBtn.createSpan({
      cls: "vfs-btn-install-fleet-label",
      text: "Install in all vaults",
    });
    setTip(
      installSelfBtn,
      `Installs or updates Vault Fleet Sync itself (v${this.plugin.manifest.version}) in every active vault and turns it on there, so this matrix opens from any vault. Your other plugins, settings, and notes are not touched.`,
      "bottom"
    );
    installSelfBtn.addEventListener("click", () => {
      void (async () => {
        await this.plugin.bootstrapSelfAcrossFleet();
        this.render();
      })();
    });

    const syncAllBtn = headerActions.createEl("button", {
      cls: "mod-cta",
      text: `Sync from ${sourceName}…`,
    });
    setTip(
      syncAllBtn,
      `Preview what ${sourceName} would copy into the other active vaults. Choose "Add & update" (safe: never removes or downgrades) or "Mirror exactly" (make vaults match ${sourceName}). Nothing is written until you confirm.`,
      "bottom"
    );
    syncAllBtn.addEventListener("click", () => {
      this.plugin.openSyncPreview(this.selectedSourceVaultPath, {
        onAfterSync: () => this.render(),
      });
    });

    const strip = contentEl.createDiv({ cls: "vfs-source-strip" });
    const stripChips = strip.createDiv({ cls: "vfs-source-strip-chips" });
    stripChips.createSpan({ cls: "vfs-source-chip", text: `◆ Source: ${sourceName}` });
    const statusBadge = stripChips.createSpan({
      cls:
        driftedPlugins + driftedSnippets > 0
          ? "vfs-badge vfs-badge-warn"
          : "vfs-badge vfs-badge-ok",
      text: `${activeVaults.length} active vaults · ${snapshot.plugins.length} plugins · ${driftedPlugins} plugin drift · ${driftedSnippets} snippet drift`,
    });
    setTip(
      statusBadge,
      "Drift means an item is missing from, or different in, at least one active vault.",
      "bottom"
    );
    strip.createSpan({
      cls: "vfs-source-strip-text",
      text: `Reference for "Sync from ${sourceName}…", "Match source", and the hotkeys matrix. Its column is outlined below. Row "Push newest →" buttons always copy the newest version in the fleet, whichever vault has it.`,
    });

    const secretRows = hasSecretStorage(this.app)
      ? buildSecretMatrixRows(
          this.app,
          this.plugin.getRegistry().getSecretRelayPath(),
          this.plugin.getSecretCryptoOptions()
        )
      : [];

    const nav = contentEl.createDiv({
      cls: "vfs-tabs",
      attr: { role: "tablist", "aria-label": "Vault Fleet Sync sections" },
    });
    const tabs: Array<{ id: MatrixTab; label: string }> = [
      {
        id: "plugins",
        label: `Plugins (${snapshot.plugins.length})`,
      },
      {
        id: "appearance",
        label: `Appearance (${snapshot.snippets.length + snapshot.themes.length})`,
      },
      {
        id: "core",
        label: "Core & Hotkeys",
      },
      {
        id: "suite",
        label: "Suite & Blueprints",
      },
      {
        id: "secrets",
        label: `Secrets (${secretRows.length})`,
      },
      {
        id: "vaults",
        label: `Vaults & Backups (${snapshot.vaults.length})`,
      },
    ];

    for (const tab of tabs) {
      const isActive = this.activeTab === tab.id;
      const btn = nav.createEl("button", {
        type: "button",
        cls: `vfs-tab-btn${isActive ? " is-active" : ""}`,
        text: tab.label,
        attr: {
          role: "tab",
          "aria-selected": isActive ? "true" : "false",
        },
      });
      btn.addEventListener("click", () => {
        this.activeTab = tab.id;
        this.pendingScrollReset = true;
        this.app.workspace.requestSaveLayout();
        this.render();
      });
    }

    this.renderPageBanner(contentEl, this.activeTab);

    if (state.autoSync?.enabled) {
      this.renderAutoSyncBanner(contentEl, snapshot, uiTheme);
    }

    if (missingVaults.length > 0) {
      this.renderMissingVaultsBanner(contentEl, missingVaults);
    }

    if (
      this.activeTab !== "vaults" &&
      this.activeTab !== "secrets" &&
      this.activeTab !== "suite"
    ) {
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
    } else if (this.activeTab === "suite") {
      this.renderSuiteAndBlueprintsTab(body, snapshot, activeVaults);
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

  private createTableWrap(container: HTMLElement, extraCls = ""): HTMLDivElement {
    const tokens = extraCls
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const frameTokens = ["vfs-matrix-frame"];
    const wrapTokens = ["vfs-table-wrap"];
    for (const tok of tokens) {
      if (tok.startsWith("vfs-mt-") || tok.startsWith("vfs-mb-")) {
        frameTokens.push(tok);
      } else {
        wrapTokens.push(tok);
      }
    }
    if (this.plugin.isAutoSyncArmed()) {
      frameTokens.push("is-autosync-armed");
      wrapTokens.push("is-autosync-armed");
    }

    const frame = container.createDiv({ cls: frameTokens.join(" ") });
    const dock = frame.createDiv({
      cls: "vfs-hscroll-dock is-hidden",
      attr: {
        role: "region",
        "aria-label": "Horizontal vault column navigation",
      },
    });
    const vaultsZone = dock.createDiv({ cls: "vfs-hscroll-vaults" });
    vaultsZone.createSpan({ cls: "vfs-hscroll-kicker", text: "Vaults" });
    const vaultChipsHost = vaultsZone.createDiv({
      cls: "vfs-hscroll-vault-chips",
    });

    const railZone = dock.createDiv({ cls: "vfs-hscroll-rail" });
    const leftBtn = railZone.createEl("button", {
      type: "button",
      cls: "vfs-hscroll-step-btn",
      text: "‹",
    });
    setTip(leftBtn, "Scroll vault columns left", "top");

    const topTrack = railZone.createDiv({
      cls: "vfs-top-hscroll-track",
      attr: { "aria-label": "Horizontal matrix scroll bar" },
    });
    const spacer = topTrack.createDiv({ cls: "vfs-top-hscroll-spacer" });

    const rightBtn = railZone.createEl("button", {
      type: "button",
      cls: "vfs-hscroll-step-btn",
      text: "›",
    });
    setTip(rightBtn, "Scroll vault columns right", "top");

    const tableWrap = frame.createDiv({ cls: wrapTokens.join(" ") });
    this.bindLockedHorizontalScrollDock({
      frame,
      dock,
      vaultsZone,
      vaultChipsHost,
      leftBtn,
      topTrack,
      spacer,
      rightBtn,
      tableWrap,
    });
    return tableWrap;
  }

  private bindLockedHorizontalScrollDock(refs: {
    frame: HTMLDivElement;
    dock: HTMLDivElement;
    vaultsZone: HTMLDivElement;
    vaultChipsHost: HTMLDivElement;
    leftBtn: HTMLButtonElement;
    topTrack: HTMLDivElement;
    spacer: HTMLDivElement;
    rightBtn: HTMLButtonElement;
    tableWrap: HTMLDivElement;
  }): void {
    const {
      frame,
      dock,
      vaultsZone,
      vaultChipsHost,
      leftBtn,
      topTrack,
      spacer,
      rightBtn,
      tableWrap,
    } = refs;
    let syncingFrom: "wrap" | "top" | null = null;
    let lastColSignature = "";
    let vaultChipEntries: Array<{
      th: HTMLTableCellElement;
      btn: HTMLButtonElement;
      idx: number;
    }> = [];
    let observedTable: HTMLTableElement | null = null;

    const getStickyWidth = (table: HTMLTableElement | null): number => {
      const firstCell = table?.tHead?.rows[0]?.cells[0];
      return firstCell ? firstCell.offsetWidth : 0;
    };

    const syncChipStatesAndButtons = (): void => {
      if (!tableWrap.isConnected) return;
      const wrapClientW = tableWrap.clientWidth;
      const wrapScrollW = tableWrap.scrollWidth;
      const maxWrapScroll = Math.max(0, wrapScrollW - wrapClientW);
      const curLeft = tableWrap.scrollLeft;
      leftBtn.disabled = curLeft <= 1;
      rightBtn.disabled = curLeft >= maxWrapScroll - 1;

      const table = tableWrap.querySelector("table");
      const stickyW = getStickyWidth(table);
      const visStart = curLeft + stickyW;
      const visEnd = curLeft + wrapClientW;
      for (const entry of vaultChipEntries) {
        const colLeft = entry.th.offsetLeft;
        const colWidth = entry.th.offsetWidth;
        const colRight = colLeft + colWidth;
        const overlap = Math.min(visEnd, colRight) - Math.max(visStart, colLeft);
        const inView =
          colWidth > 0 && overlap >= Math.min(56, Math.round(colWidth * 0.42));
        entry.btn.toggleClass("is-in-view", inView);
      }
    };

    const refreshMetrics = (): void => {
      if (!tableWrap.isConnected) return;
      const table = tableWrap.querySelector("table");
      if (table && table !== observedTable && typeof ResizeObserver === "function") {
        observedTable = table;
        ro?.observe(table);
      }

      const headRow = table?.tHead?.rows[0];
      const vaultHeaders: HTMLTableCellElement[] = [];
      if (headRow) {
        for (const cell of Array.from(headRow.cells)) {
          if (cell.querySelector(".vfs-col-vault-name")) {
            vaultHeaders.push(cell);
          }
        }
      }

      const nextSig = vaultHeaders
        .map(
          (th) =>
            `${th.querySelector(".vfs-col-vault-name")?.textContent?.trim() || ""}:${
              th.classList.contains("is-source-col") ? "1" : "0"
            }`
        )
        .join("|");
      if (nextSig !== lastColSignature) {
        lastColSignature = nextSig;
        vaultChipsHost.empty();
        vaultChipEntries = [];
        vaultHeaders.forEach((th, idx) => {
          const rawLabel =
            th.querySelector(".vfs-col-vault-name")?.textContent?.trim() ||
            `Vault ${idx + 1}`;
          const cleanLabel = rawLabel.replace(/^◆\s*/, "");
          const isSource =
            th.classList.contains("is-source-col") || rawLabel.startsWith("◆");
          const chip = vaultChipsHost.createEl("button", {
            type: "button",
            cls: `vfs-hscroll-vault-pill${isSource ? " is-source" : ""}`,
            text: cleanLabel,
          });
          setTip(chip, `Jump to ${cleanLabel} column`, "top");
          chip.addEventListener("click", () => {
            const stickyW = getStickyWidth(table);
            const targetLeft =
              idx === 0 ? 0 : Math.max(0, th.offsetLeft - stickyW - 8);
            tableWrap.scrollTo({ left: targetLeft, behavior: "smooth" });
          });
          vaultChipEntries.push({ th, btn: chip, idx });
        });
      }

      const wrapClientW = tableWrap.clientWidth;
      const wrapScrollW = tableWrap.scrollWidth;
      const maxWrapScroll = Math.max(0, wrapScrollW - wrapClientW);
      const hasOverflow = maxWrapScroll > 2;
      frame.toggleClass("has-hscroll", hasOverflow);
      dock.toggleClass("is-hidden", !hasOverflow);
      vaultsZone.toggleClass("is-hidden", vaultChipEntries.length === 0);

      if (!hasOverflow) return;

      const topClientW = topTrack.clientWidth;
      const spacerW =
        topClientW > 0 && wrapClientW > 0
          ? Math.max(
              topClientW + 1,
              Math.round((topClientW * wrapScrollW) / wrapClientW)
            )
          : wrapScrollW;
      spacer.setCssProps({ "--vfs-hscroll-spacer-w": `${spacerW}px` });

      const maxTopScroll = Math.max(
        0,
        topTrack.scrollWidth - topTrack.clientWidth
      );
      if (maxWrapScroll > 0 && maxTopScroll > 0 && syncingFrom !== "top") {
        syncingFrom = "wrap";
        topTrack.scrollLeft = Math.round(
          (tableWrap.scrollLeft / maxWrapScroll) * maxTopScroll
        );
        void Promise.resolve().then(() => {
          if (syncingFrom === "wrap") syncingFrom = null;
        });
      }
      syncChipStatesAndButtons();
    };

    tableWrap.addEventListener(
      "scroll",
      () => {
        syncChipStatesAndButtons();
        if (syncingFrom === "top") return;
        const maxWrapScroll = Math.max(
          0,
          tableWrap.scrollWidth - tableWrap.clientWidth
        );
        const maxTopScroll = Math.max(
          0,
          topTrack.scrollWidth - topTrack.clientWidth
        );
        if (maxWrapScroll > 0 && maxTopScroll > 0) {
          syncingFrom = "wrap";
          topTrack.scrollLeft = Math.round(
            (tableWrap.scrollLeft / maxWrapScroll) * maxTopScroll
          );
          void Promise.resolve().then(() => {
            if (syncingFrom === "wrap") syncingFrom = null;
          });
        }
      },
      { passive: true }
    );

    topTrack.addEventListener(
      "scroll",
      () => {
        if (syncingFrom === "wrap") return;
        const maxWrapScroll = Math.max(
          0,
          tableWrap.scrollWidth - tableWrap.clientWidth
        );
        const maxTopScroll = Math.max(
          0,
          topTrack.scrollWidth - topTrack.clientWidth
        );
        if (maxWrapScroll > 0 && maxTopScroll > 0) {
          syncingFrom = "top";
          tableWrap.scrollLeft = Math.round(
            (topTrack.scrollLeft / maxTopScroll) * maxWrapScroll
          );
          syncChipStatesAndButtons();
          void Promise.resolve().then(() => {
            if (syncingFrom === "top") syncingFrom = null;
          });
        }
      },
      { passive: true }
    );

    leftBtn.addEventListener("click", () => {
      const step = Math.max(200, Math.round(tableWrap.clientWidth * 0.48));
      tableWrap.scrollBy({ left: -step, behavior: "smooth" });
    });

    rightBtn.addEventListener("click", () => {
      const step = Math.max(200, Math.round(tableWrap.clientWidth * 0.48));
      tableWrap.scrollBy({ left: step, behavior: "smooth" });
    });

    dock.addEventListener(
      "wheel",
      (ev: WheelEvent) => {
        const maxWrapScroll = Math.max(
          0,
          tableWrap.scrollWidth - tableWrap.clientWidth
        );
        if (maxWrapScroll <= 0) return;
        const delta =
          Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
        if (delta === 0) return;
        ev.preventDefault();
        tableWrap.scrollLeft += delta;
      },
      { passive: false }
    );

    const ro =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(() => refreshMetrics())
        : null;
    if (ro) {
      ro.observe(tableWrap);
      ro.observe(topTrack);
      this.tableResizeObservers.push(ro);
    }

    void Promise.resolve().then(() => refreshMetrics());
    const hostWin = tableWrap.ownerDocument?.defaultView;
    if (hostWin && typeof hostWin.requestAnimationFrame === "function") {
      hostWin.requestAnimationFrame(() => refreshMetrics());
    }
  }

  private renderAutoSyncBanner(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    uiTheme: "dark" | "light"
  ): void {
    const state = this.plugin.getFleetState();
    const auto = state.autoSync;
    const eligibleVaults = snapshot.vaults.filter(
      (v) =>
        v.config.enabledInFleet &&
        v.exists &&
        v.hasObsidianDir &&
        !v.config.excludeFromAutoSync &&
        !v.config.isolatedVault
    );
    const recentLog = Array.isArray(auto.recentLog) ? auto.recentLog : [];
    const latest = recentLog[0];

    const banner = container.createDiv({ cls: "vfs-autosync-banner" });
    const row = banner.createDiv({ cls: "vfs-autosync-banner-row" });

    const beaconHost = row.createDiv({ cls: "vfs-autosync-banner-beacon" });
    appendSafeSvg(beaconHost, renderAutoSyncBeaconSVG(true, uiTheme, "md"));

    const copy = row.createDiv({ cls: "vfs-autosync-banner-copy" });
    const headline = copy.createDiv({ cls: "vfs-autosync-banner-head" });
    headline.createSpan({
      cls: "vfs-autosync-banner-badge",
      text: "Live fleet auto-sync active",
    });
    headline.createSpan({
      cls: "vfs-autosync-banner-text",
      text: `Installing or updating a plugin in any enabled vault automatically pushes to ${eligibleVaults.length} fleet vault(s) (additive and newer-only, rollback snapshots enabled).`,
    });

    const metaLine = copy.createDiv({ cls: "vfs-autosync-banner-meta" });
    if (latest) {
      const stamp = new Date(latest.timestamp).toLocaleString();
      const itemSummary =
        latest.items.length > 0 ? latest.items.slice(0, 3).join(", ") : `${latest.actionsCount} item(s)`;
      metaLine.setText(
        `Last auto-sync: ${stamp} — ${itemSummary} from ${latest.sourceVaultName} → ${latest.targetVaultNames.join(", ")}`
      );
    } else {
      metaLine.setText(
        "No automatic sync writes recorded yet. Waiting for new or newer items."
      );
    }

    const actions = row.createDiv({ cls: "vfs-btn-row" });
    const logBtn = actions.createEl("button", {
      cls: "vfs-mini-btn",
      text: this.showAutoSyncLog
        ? `Hide log (${recentLog.length})`
        : `Activity log (${recentLog.length})`,
    });
    logBtn.addEventListener("click", () => {
      this.showAutoSyncLog = !this.showAutoSyncLog;
      this.render();
    });

    const configBtn = actions.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Configure",
    });
    configBtn.addEventListener("click", () => {
      this.plugin.openAutoSyncArmModal(() => this.render());
    });

    const disarmBtn = actions.createEl("button", {
      cls: "vfs-mini-btn vfs-btn-disarm",
      text: "⏹ Disarm auto-sync",
    });
    setTip(
      disarmBtn,
      "Immediately disarm live fleet auto-sync across all open windows",
      "bottom"
    );
    disarmBtn.addEventListener("click", () => {
      void this.plugin.disarmAutoSync(false);
    });

    if (this.showAutoSyncLog) {
      const drawer = banner.createDiv({ cls: "vfs-autosync-log-drawer" });
      const drawerHead = drawer.createDiv({ cls: "vfs-autosync-log-head" });
      drawerHead.createSpan({
        cls: "vfs-muted",
        text: "Recent automatic sync activity (up to 20 entries)",
      });
      if (recentLog.length > 0) {
        const clearBtn = drawerHead.createEl("button", {
          cls: "vfs-mini-btn",
          text: "Clear log",
        });
        clearBtn.addEventListener("click", () => {
          void this.plugin.clearAutoSyncLog();
        });
      }

      if (recentLog.length === 0) {
        drawer.createDiv({
          cls: "vfs-muted",
          text: "No automatic sync events have fired yet.",
        });
      } else {
        const list = drawer.createDiv({ cls: "vfs-autosync-log-list" });
        for (const entry of recentLog) {
          const item = list.createDiv({ cls: "vfs-autosync-log-item" });
          item.createSpan({
            cls: "vfs-autosync-log-time",
            text: new Date(entry.timestamp).toLocaleString(),
          });
          item.createSpan({
            cls: "vfs-autosync-log-desc",
            text: `${entry.sourceVaultName} → ${entry.targetVaultNames.join(", ")}: ${entry.items.join(", ")} (${entry.actionsCount})`,
          });
        }
      }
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

  private renderMissingVaultsBanner(
    container: HTMLElement,
    missingVaults: DiscoveredVaultStatus[]
  ): void {
    const names = missingVaults.map((v) => v.config.name).join(", ");
    const plural = missingVaults.length === 1 ? "vault" : "vaults";
    const box = container.createDiv({ cls: "vfs-callout vfs-callout-warn" });
    const row = box.createDiv({ cls: "vfs-preview-toolbar" });
    const info = row.createDiv();
    info.createEl("strong", {
      text: `${missingVaults.length} renamed or missing ${plural} not found on disk: ${names}`,
    });
    info.createDiv({
      cls: "vfs-muted",
      text: "Hidden from active sync columns so renamed or deleted folders are never recreated. Remove stale entries here (and optionally from Obsidian's Vault Switcher).",
    });
    const acts = row.createDiv({ cls: "vfs-btn-row" });
    const removeBtn = acts.createEl("button", {
      cls: "vfs-btn vfs-btn-danger",
      text: `Remove missing from fleet (${missingVaults.length})`,
    });
    removeBtn.addEventListener("click", () => {
      void (async () => {
        const state = this.plugin.getFleetState();
        const pruned = this.plugin.getRegistry().pruneMissingVaults(state);
        if (pruned.length > 0) {
          await this.plugin.saveFleetState();
          new Notice(
            `Removed ${pruned.length} missing vault(s) from fleet: ${pruned.join(", ")}.`
          );
        }
        this.render();
      })();
    });
    if (this.activeTab !== "vaults") {
      const manageBtn = acts.createEl("button", {
        cls: "vfs-btn",
        text: "Manage vaults",
      });
      manageBtn.addEventListener("click", () => {
        this.activeTab = "vaults";
        this.render();
      });
    }
  }

  private renderFilterToolbar(container: HTMLElement): void {
    const isHotkeys = this.activeTab === "core" && this.coreSubTab === "hotkeys";
    const bar = container.createDiv({ cls: "vfs-filter-bar" });
    const search = bar.createEl("input", {
      type: "search",
      cls: "vfs-search-input",
      placeholder: isHotkeys
        ? "Filter by command, ID, or keys (e.g. Alt+F)..."
        : "Filter by name or ID...",
    });
    search.setAttribute("aria-label", "Filter matrix rows");
    search.value = this.searchQuery;
    search.addEventListener("input", () => {
      this.searchQuery = search.value;
      if (this.searchDebounceTimer !== null) {
        window.clearTimeout(this.searchDebounceTimer);
      }
      this.searchDebounceTimer = window.setTimeout(() => {
        this.searchDebounceTimer = null;
        if (!this.contentEl.isConnected) return;
        this.rerenderBodyForSearch();
      }, 120);
    });

    const pills = bar.createDiv({ cls: "vfs-pill-group" });
    const filterOpts: Array<{ id: DriftFilter; label: string }> = [
      { id: "all", label: "All items" },
      { id: "drift", label: "Drifted / missing only" },
      { id: "current", label: "Present in current vault" },
    ];

    for (const opt of filterOpts) {
      const isActive = this.driftFilter === opt.id;
      const p = pills.createEl("button", {
        type: "button",
        cls: `vfs-pill${isActive ? " is-active" : ""}`,
        text: opt.label,
        attr: {
          "aria-pressed": isActive ? "true" : "false",
        },
      });
      p.addEventListener("click", () => {
        this.driftFilter = opt.id;
        this.pendingScrollReset = true;
        this.render(true);
      });
    }

    bar.createSpan({
      cls: "vfs-hint",
      text: isHotkeys
        ? "Tip: Click + to push a hotkey, ⚠ to overwrite with the source binding, Shift-click to remove from one vault, or right-click a cell for more."
        : "Tip: Click any missing or outdated cell to push directly, click an up-to-date cell to toggle on/off, or right-click any cell for quick actions (toggle, exclude, uninstall).",
    });
  }

  /** Re-renders only the matrix body from the cached snapshot (no plugin re-hashing per keystroke). */
  private rerenderBodyForSearch(): void {
    const body = this.contentEl.querySelector<HTMLElement>(".vfs-body");
    if (!body) return;
    let snapshot = this.lastSnapshot;
    if (!snapshot) {
      snapshot = this.plugin
        .getSyncEngine()
        .buildFleetSnapshot(this.plugin.getFleetState());
      this.lastSnapshot = snapshot;
    }
    const prevLefts = Array.from(
      body.querySelectorAll<HTMLElement>(".vfs-table-wrap")
    ).map((el) => el.scrollLeft);
    this.clearTableResizeObservers();
    body.empty();
    const activeVaults = snapshot.vaults.filter(
      (v) => v.config.enabledInFleet && v.exists && v.hasObsidianDir
    );
    if (this.activeTab === "plugins") {
      this.renderPluginsMatrix(body, snapshot, activeVaults);
    } else if (this.activeTab === "appearance") {
      this.renderAppearanceMatrix(body, snapshot, activeVaults);
    } else if (this.activeTab === "core") {
      this.renderCoreMatrix(body, snapshot, activeVaults);
    }
    body.querySelectorAll<HTMLElement>(".vfs-table-wrap").forEach((el, idx) => {
      if (prevLefts[idx]) {
        el.scrollLeft = prevLefts[idx];
      }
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

    const tableWrap = this.createTableWrap(container);
    const table = tableWrap.createEl("table", { cls: "vfs-table vfs-plugins-table" });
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
    this.markSourceColumn(table, vaultColumns);
  }

  private renderPluginRow(
    tbody: HTMLElement,
    row: FleetPluginRow,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[]
  ): void {
    const tr = tbody.createEl("tr");

    const isSuitePlugin = APORIA_SUITE_PLUGIN_IDS.has(row.id);
    const metaTd = tr.createEl("td", {
      cls: isSuitePlugin ? "vfs-meta-cell is-aporia-suite" : "vfs-meta-cell",
    });
    if (isSuitePlugin) {
      const theme = this.contentEl.ownerDocument.body.classList.contains("theme-light")
        ? "light"
        : "dark";
      const orbBtn = metaTd.createEl("button", {
        type: "button",
        cls: "vfs-suite-cell-orb",
      });
      setTip(
        orbBtn,
        `Aporia Atelier Suite — ${row.name} · Click to open Command Center`,
        "top"
      );
      appendSafeSvg(orbBtn, renderAporiaAtelierEmblemSVG(theme, 13));
      orbBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const appAny = this.app as unknown as {
          plugins?: { plugins?: Record<string, Record<string, unknown>> };
          commands?: {
            commands?: Record<string, unknown>;
            executeCommandById?: (id: string) => void;
          };
        };
        const ccPlugin = appAny.plugins?.plugins?.["taxonomy-pdf-triage"];
        if (ccPlugin && typeof ccPlugin.activateCommandCenterView === "function") {
          (ccPlugin.activateCommandCenterView as (tab?: string) => void)("cockpit");
          return;
        }
        if (appAny.commands?.commands?.["taxonomy-pdf-triage:open-command-center"]) {
          appAny.commands.executeCommandById?.("taxonomy-pdf-triage:open-command-center");
          return;
        }
        appAny.commands?.executeCommandById?.("vault-fleet-sync:open-fleet-guide");
      });
    }
    const titleLine = metaTd.createDiv({ cls: "vfs-plugin-title-line" });
    titleLine.createSpan({ cls: "vfs-plugin-name", text: row.name });
    titleLine.createSpan({ cls: "vfs-plugin-id", text: row.id });
    if (row.description) {
      metaTd.createDiv({ cls: "vfs-plugin-desc", text: row.description });
    }

    const actTd = tr.createEl("td", { cls: "vfs-actions-cell" });
    const actStack = actTd.createDiv({ cls: "vfs-actions-stack" });

    const preferredSrc =
      row.byVault[this.selectedSourceVaultPath]?.codeHash === row.bestCodeHash
        ? this.selectedSourceVaultPath
        : row.bestVaultPath;

    const fromName = this.vaultLabel(snapshot, preferredSrc);
    const needing = vaultColumns.filter((v) => {
      if (v.config.path === preferredSrc) return false;
      if (v.config.excludedPlugins.includes(row.id)) return false;
      const inst = row.byVault[v.config.path];
      return !inst || inst.codeHash !== row.bestCodeHash;
    });
    const broadcastBtn = actStack.createEl("button", {
      cls: "vfs-mini-btn is-row-primary",
      text: "Push newest →",
    });
    const actWrap = actStack.createDiv({ cls: "vfs-actions-subrow" });
    broadcastBtn.disabled = needing.length === 0;
    setTip(
      broadcastBtn,
      needing.length === 0
        ? `Every active vault already has the newest copy (v${row.bestVersion}).`
        : `Copy v${row.bestVersion} from ${fromName} (newest in the fleet) to ${needing
            .map((v) => v.config.name)
            .join(", ")}. Vaults that already match, and excluded vaults, are skipped.`
    );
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
        new Notice(`Pushed ${row.name} v${row.bestVersion} from ${fromName} to ${res.executedCount} vault(s).`);
        this.render();
      })();
    });

    const isSelfPlugin = row.id === this.plugin.manifest.id;
    const allVaultPaths = vaultColumns.map((v) => v.config.path);
    const installedNonExcluded = vaultColumns.filter(
      (v) => !v.config.excludedPlugins.includes(row.id) && Boolean(row.byVault[v.config.path])
    );
    const enabledCount = installedNonExcluded.filter(
      (v) => row.byVault[v.config.path]?.enabled
    ).length;
    const disabledCount = installedNonExcluded.length - enabledCount;

    const runFleetPluginToggle = (enable: boolean): void => {
      void (async () => {
        const actions = this.plugin
          .getSyncEngine()
          .buildBulkToggleActions(
            this.plugin.getFleetState(),
            "plugin",
            row.id,
            allVaultPaths,
            enable,
            true,
            [this.plugin.manifest.id]
          );
        if (actions.length === 0) {
          new Notice(
            `${row.name} is already ${enable ? "enabled" : "disabled"} across all installed vaults.`
          );
          return;
        }
        const res = await this.plugin.executeSyncActions(actions);
        new Notice(
          `${enable ? "Enabled" : "Disabled"} ${row.name} in ${res.executedCount} vault(s).`
        );
        this.render();
      })();
    };

    const openUninstallPluginConfirm = (targets: DiscoveredVaultStatus[]): void => {
      if (isSelfPlugin || targets.length === 0) return;
      const names = targets.map((v) => v.config.name).join(", ");
      this.openHostModal(new ConfirmActionModal(this.app, {
        title: `Uninstall ${row.name}?`,
        lines: [
          `This disables and deletes "${row.name}" (${row.id}) from ${targets.length} vault(s): ${names}.`,
          "A pre-sync rollback snapshot is saved in each vault first so you can restore it anytime.",
        ],
        confirmText: `Uninstall (${targets.length})`,
        danger: true,
        onConfirm: async () => {
          const actions = this.plugin
            .getSyncEngine()
            .buildUninstallActions(
              this.plugin.getFleetState(),
              "plugin",
              row.id,
              targets.map((v) => v.config.path),
              false,
              [this.plugin.manifest.id]
            );
          if (actions.length > 0) {
            const res = await this.plugin.executeSyncActions(actions);
            new Notice(`Uninstalled ${row.name} from ${res.executedCount} vault(s).`);
          }
          this.render();
        },
      }));
    };

    const srcInst = row.byVault[preferredSrc];
    if (srcInst?.hasDataJson) {
      const dataBtn = actWrap.createEl("button", {
        cls: "vfs-mini-btn",
        text: "Settings",
      });
      setTip(
        dataBtn,
        `Push secret-scrubbed data.json for ${row.name} to active vaults`
      );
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
        this.openHostModal(
          new SyncPreviewModal(
            this.app,
            plan,
            async (chosen) => this.plugin.executeSyncActions(chosen),
            () => this.render()
          ),
          dataBtn
        );
      });
    }

    if (disabledCount > 0) {
      const allOnBtn = actWrap.createEl("button", {
        cls: "vfs-mini-btn",
        text: "All on",
      });
      setTip(
        allOnBtn,
        enabledCount > 0 && !isSelfPlugin
          ? `Enable ${row.name} in all ${disabledCount} installed vault(s) where it is currently off (use ⋯ to disable all ${enabledCount} or match source)`
          : `Enable ${row.name} in all ${disabledCount} installed vault(s) where it is currently off (rollback snapshot saved)`
      );
      allOnBtn.addEventListener("click", () => runFleetPluginToggle(true));
    } else if (enabledCount > 0 && !isSelfPlugin) {
      const allOffBtn = actWrap.createEl("button", {
        cls: "vfs-mini-btn",
        text: "All off",
      });
      setTip(
        allOffBtn,
        `Disable ${row.name} in all ${enabledCount} installed vault(s) where it is currently on (rollback snapshot saved)`
      );
      allOffBtn.addEventListener("click", () => runFleetPluginToggle(false));
    }

    const moreBtn = actWrap.createEl("button", {
      cls: "vfs-mini-btn is-row-more",
      text: "⋯",
    });
    setTip(moreBtn, `More fleet actions for ${row.name} (match source on/off, exclusions, uninstall)`);
    moreBtn.addEventListener("click", (evt: MouseEvent) => {
      const menu = new Menu();
      if (disabledCount > 0) {
        menu.addItem((item) =>
          item
            .setTitle(`Enable in all installed vaults (${disabledCount})`)
            .setIcon("check-circle")
            .onClick(() => runFleetPluginToggle(true))
        );
      }
      if (enabledCount > 0 && !isSelfPlugin) {
        menu.addItem((item) =>
          item
            .setTitle(`Disable in all installed vaults (${enabledCount})`)
            .setIcon("pause-circle")
            .onClick(() => runFleetPluginToggle(false))
        );
      }
      const srcState = row.byVault[this.selectedSourceVaultPath];
      if (srcState && !(isSelfPlugin && !srcState.enabled)) {
        const srcName = this.vaultLabel(snapshot, this.selectedSourceVaultPath);
        menu.addItem((item) =>
          item
            .setTitle(`Match ${srcName} (${srcState.enabled ? "on" : "off"}) across fleet`)
            .setIcon("copy")
            .onClick(() => runFleetPluginToggle(srcState.enabled))
        );
      }
      menu.addSeparator();
      const nonSourceVaults = vaultColumns.filter(
        (v) => v.config.path !== this.selectedSourceVaultPath
      );
      const anyExcluded = vaultColumns.some((v) =>
        v.config.excludedPlugins.includes(row.id)
      );
      if (nonSourceVaults.length > 0) {
        menu.addItem((item) =>
          item
            .setTitle("Exclude from all non-source vaults")
            .setIcon("ban")
            .onClick(() => {
              void (async () => {
                for (const v of nonSourceVaults) {
                  if (!v.config.excludedPlugins.includes(row.id)) {
                    v.config.excludedPlugins.push(row.id);
                  }
                }
                await this.plugin.saveFleetState();
                new Notice(`Excluded ${row.name} from ${nonSourceVaults.length} vault(s).`);
                this.render();
              })();
            })
        );
      }
      if (anyExcluded) {
        menu.addItem((item) =>
          item
            .setTitle("Clear exclusions for this plugin")
            .setIcon("rotate-ccw")
            .onClick(() => {
              void (async () => {
                for (const v of vaultColumns) {
                  v.config.excludedPlugins = v.config.excludedPlugins.filter(
                    (x) => x !== row.id
                  );
                }
                await this.plugin.saveFleetState();
                new Notice(`Cleared exclusions for ${row.name}.`);
                this.render();
              })();
            })
        );
      }
      const installedAll = vaultColumns.filter((v) => Boolean(row.byVault[v.config.path]));
      if (!isSelfPlugin && installedAll.length > 0) {
        menu.addSeparator();
        menu.addItem((item) =>
          item
            .setTitle(`Uninstall from all vaults (${installedAll.length})…`)
            .setIcon("trash-2")
            .onClick(() => openUninstallPluginConfirm(installedAll))
        );
      }
      menu.showAtMouseEvent(evt);
    });

    for (const v of vaultColumns) {
      const td = tr.createEl("td", { cls: "vfs-status-cell" });
      const isExcluded = v.config.excludedPlugins.includes(row.id);
      const inst = row.byVault[v.config.path];

      const toggleSingleVault = (): void => {
        if (!inst) return;
        const nextEnabled = !inst.enabled;
        const doToggle = async (): Promise<void> => {
          try {
            await this.plugin.togglePluginInVault(
              v.config.path,
              row.id,
              nextEnabled
            );
          } catch (err) {
            this.noticeError(`Could not toggle ${row.name}`, err);
          }
          this.render();
        };
        if (isSelfPlugin && v.isCurrentVault && !nextEnabled) {
          this.openHostModal(new ConfirmActionModal(this.app, {
            title: "Disable Vault Fleet Sync in this vault?",
            lines: [
              `Turning off Vault Fleet Sync in ${v.config.name} will immediately unload this view.`,
            ],
            confirmText: "Disable here",
            danger: true,
            onConfirm: doToggle,
          }));
          return;
        }
        void doToggle();
      };

      td.addEventListener("contextmenu", (evt: MouseEvent) => {
        evt.preventDefault();
        const menu = new Menu();
        if (inst) {
          menu.addItem((item) =>
            item
              .setTitle(
                inst.enabled
                  ? `Disable in ${v.config.name}`
                  : `Enable in ${v.config.name}`
              )
              .setIcon(inst.enabled ? "pause-circle" : "check-circle")
              .onClick(() => toggleSingleVault())
          );
        }
        if (!inst || inst.codeHash !== row.bestCodeHash) {
          const srcForCell = inst ? row.bestVaultPath : preferredSrc;
          menu.addItem((item) =>
            item
              .setTitle(
                inst
                  ? `Update to v${row.bestVersion} in ${v.config.name}`
                  : `Install v${row.bestVersion} into ${v.config.name}`
              )
              .setIcon("download")
              .onClick(() => {
                void (async () => {
                  const actions = this.plugin
                    .getSyncEngine()
                    .buildSingleItemActions(
                      this.plugin.getFleetState(),
                      "plugin",
                      row.id,
                      srcForCell,
                      [v.config.path],
                      false
                    );
                  await this.plugin.executeSyncActions(actions);
                  new Notice(
                    `${inst ? "Updated" : "Installed"} ${row.name} in ${v.config.name}.`
                  );
                  this.render();
                })();
              })
          );
        }
        if (srcInst?.hasDataJson && inst && v.config.path !== preferredSrc) {
          menu.addItem((item) =>
            item
              .setTitle(`Push settings (data.json) to ${v.config.name}…`)
              .setIcon("sliders")
              .onClick(() => {
                const actions = this.plugin
                  .getSyncEngine()
                  .buildSingleItemActions(
                    this.plugin.getFleetState(),
                    "plugin-data",
                    row.id,
                    preferredSrc,
                    [v.config.path],
                    false
                  );
                this.openHostModal(new SyncPreviewModal(
                  this.app,
                  {
                    sourceVaultPath: preferredSrc,
                    sourceVaultName: fromName,
                    actions,
                    skippedExcludedCount: 0,
                  },
                  async (chosen) => this.plugin.executeSyncActions(chosen),
                  () => this.render()
                ));
              })
          );
        }
        if (v.isCurrentVault && inst?.enabled) {
          menu.addItem((item) =>
            item
              .setTitle("Open plugin settings")
              .setIcon("settings")
              .onClick(() => this.plugin.openPluginSettingsTab(row.id))
          );
        }
        menu.addSeparator();
        menu.addItem((item) =>
          item
            .setTitle(
              isExcluded
                ? `Remove exclusion in ${v.config.name}`
                : `Exclude from ${v.config.name}`
            )
            .setIcon(isExcluded ? "rotate-ccw" : "ban")
            .onClick(() => {
              void (async () => {
                if (isExcluded) {
                  v.config.excludedPlugins = v.config.excludedPlugins.filter(
                    (x) => x !== row.id
                  );
                } else if (!v.config.excludedPlugins.includes(row.id)) {
                  v.config.excludedPlugins.push(row.id);
                }
                await this.plugin.saveFleetState();
                this.render();
              })();
            })
        );
        if (inst && !isSelfPlugin) {
          menu.addSeparator();
          menu.addItem((item) =>
            item
              .setTitle(`Uninstall from ${v.config.name}…`)
              .setIcon("trash-2")
              .onClick(() => openUninstallPluginConfirm([v]))
          );
        }
        menu.showAtMouseEvent(evt);
      });

      if (isExcluded) {
        const btn = td.createEl("button", {
          cls: "vfs-cell-pill is-excluded",
          text: "⊘ Excluded",
        });
        setTip(btn, `Excluded from ${v.config.name}. Click to remove the exclusion.`);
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
        });
        setTip(
          btn,
          `Install ${row.name} v${row.bestVersion} into ${v.config.name} (copied from ${fromName})`
        );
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
        const subLabel =
          inst.version !== row.bestVersion
            ? `→ v${row.bestVersion}`
            : "(drift)";
        const btn = td.createEl("button", {
          cls: "vfs-cell-pill is-outdated is-stacked",
        });
        btn.createSpan({ cls: "vfs-cell-pill-top", text: `↻ v${inst.version}` });
        btn.createSpan({ cls: "vfs-cell-pill-sub", text: subLabel });
        setTip(
          btn,
          `${v.config.name} has v${inst.version} (${inst.enabled ? "on" : "off"}). Click to update to v${row.bestVersion}, or right-click to toggle on/off.`
        );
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
          cls: `vfs-cell-pill ${inst.enabled ? "is-ok" : "is-disabled is-stacked"}`,
        });
        if (inst.enabled) {
          btn.setText(`✓ v${inst.version}`);
        } else {
          btn.createSpan({ cls: "vfs-cell-pill-top", text: `◐ v${inst.version}` });
          btn.createSpan({ cls: "vfs-cell-pill-sub", text: "(off)" });
        }
        setTip(
          btn,
          inst.enabled
            ? `${row.name} is enabled in ${v.config.name} (click to disable, right-click for more)`
            : `${row.name} is disabled in ${v.config.name} (click to enable, right-click for more)`
        );
        btn.addEventListener("click", () => toggleSingleVault());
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
      const wrap = this.createTableWrap(container);
      const table = wrap.createEl("table", { cls: "vfs-table vfs-snippets-table" });
      const hr = table.createEl("thead").createEl("tr");
      hr.createEl("th", { text: "Snippet (.css)" });
      hr.createEl("th", { text: "Row actions" });
      for (const v of vaultColumns) {
        const th = hr.createEl("th");
        th.createDiv({
          cls: "vfs-col-vault-name",
          text: v.isCurrentVault ? `${v.config.name} ★` : v.config.name,
        });
      }

      const tbody = table.createEl("tbody");
      for (const s of snippetRows) {
        const tr = tbody.createEl("tr");
        const meta = tr.createEl("td", { cls: "vfs-meta-cell" });
        meta.createSpan({ cls: "vfs-plugin-name", text: `${s.name}.css` });
        if (s.hasDrift) {
          const dot = meta.createSpan({ cls: "vfs-dot-drift" });
          setTip(dot, "Fleet drift detected");
        }

        const preferredSrc =
          s.byVault[this.selectedSourceVaultPath]?.hash === s.bestHash
            ? this.selectedSourceVaultPath
            : s.bestVaultPath;
        const fromName = this.vaultLabel(snapshot, preferredSrc);
        const needing = vaultColumns.filter((v) => {
          if (v.config.path === preferredSrc) return false;
          if (v.config.excludedSnippets.includes(s.name)) return false;
          const inst = s.byVault[v.config.path];
          return !inst || inst.hash !== s.bestHash;
        });

        const actTd = tr.createEl("td", { cls: "vfs-actions-cell" });
        const sActStack = actTd.createDiv({ cls: "vfs-actions-stack" });
        const bBtn = sActStack.createEl("button", {
          cls: "vfs-mini-btn is-row-primary",
          text: "Push newest →",
        });
        const actWrap = sActStack.createDiv({ cls: "vfs-actions-subrow" });
        bBtn.disabled = needing.length === 0;
        setTip(
          bBtn,
          needing.length === 0
            ? `Every active vault already has the newest copy of ${s.name}.css.`
            : `Copy ${s.name}.css from ${fromName} (newest in the fleet) to ${needing
                .map((v) => v.config.name)
                .join(", ")}. Vaults that already match, and excluded vaults, are skipped.`
        );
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
            if (actions.length === 0) {
              new Notice(`${s.name}.css is already synced across all active vaults.`);
              return;
            }
            const res = await this.plugin.executeSyncActions(actions);
            new Notice(`Pushed ${s.name}.css from ${fromName} to ${res.executedCount} vault(s).`);
            this.render();
          })();
        });

        const sAllPaths = vaultColumns.map((v) => v.config.path);
        const sInstalledNonExcl = vaultColumns.filter(
          (v) => !v.config.excludedSnippets.includes(s.name) && Boolean(s.byVault[v.config.path])
        );
        const sOnCount = sInstalledNonExcl.filter((v) => s.byVault[v.config.path]?.enabled).length;
        const sOffCount = sInstalledNonExcl.length - sOnCount;

        const runFleetSnippetToggle = (enable: boolean): void => {
          void (async () => {
            const actions = this.plugin
              .getSyncEngine()
              .buildBulkToggleActions(
                this.plugin.getFleetState(),
                "snippet",
                s.name,
                sAllPaths,
                enable,
                true
              );
            if (actions.length === 0) {
              new Notice(`${s.name}.css is already ${enable ? "enabled" : "disabled"} across installed vaults.`);
              return;
            }
            const res = await this.plugin.executeSyncActions(actions);
            new Notice(`${enable ? "Enabled" : "Disabled"} ${s.name}.css in ${res.executedCount} vault(s).`);
            this.render();
          })();
        };

        const openDeleteSnippetConfirm = (targets: DiscoveredVaultStatus[]): void => {
          if (targets.length === 0) return;
          const names = targets.map((v) => v.config.name).join(", ");
          this.openHostModal(new ConfirmActionModal(this.app, {
            title: `Delete ${s.name}.css?`,
            lines: [
              `This disables and deletes ${s.name}.css from ${targets.length} vault(s): ${names}.`,
              "A pre-sync rollback snapshot is saved in each vault first.",
            ],
            confirmText: `Delete (${targets.length})`,
            danger: true,
            onConfirm: async () => {
              const actions = this.plugin
                .getSyncEngine()
                .buildUninstallActions(
                  this.plugin.getFleetState(),
                  "snippet",
                  s.name,
                  targets.map((v) => v.config.path),
                  false
                );
              if (actions.length > 0) {
                const res = await this.plugin.executeSyncActions(actions);
                new Notice(`Deleted ${s.name}.css from ${res.executedCount} vault(s).`);
              }
              this.render();
            },
          }));
        };

        if (sOffCount > 0) {
          const onBtn = actWrap.createEl("button", { cls: "vfs-mini-btn", text: "All on" });
          setTip(
            onBtn,
            sOnCount > 0
              ? `Enable ${s.name}.css in all ${sOffCount} installed non-excluded vault(s) (use ⋯ to disable all ${sOnCount})`
              : `Enable ${s.name}.css in all ${sOffCount} installed non-excluded vault(s)`
          );
          onBtn.addEventListener("click", () => runFleetSnippetToggle(true));
        } else if (sOnCount > 0) {
          const offBtn = actWrap.createEl("button", { cls: "vfs-mini-btn", text: "All off" });
          setTip(offBtn, `Disable ${s.name}.css in all ${sOnCount} installed non-excluded vault(s)`);
          offBtn.addEventListener("click", () => runFleetSnippetToggle(false));
        }

        const sMoreBtn = actWrap.createEl("button", { cls: "vfs-mini-btn is-row-more", text: "⋯" });
        setTip(sMoreBtn, `More fleet actions for ${s.name}.css`);
        sMoreBtn.addEventListener("click", (evt: MouseEvent) => {
          const menu = new Menu();
          if (sOffCount > 0) {
            menu.addItem((item) =>
              item
                .setTitle(`Enable in all installed vaults (${sOffCount})`)
                .setIcon("check-circle")
                .onClick(() => runFleetSnippetToggle(true))
            );
          }
          if (sOnCount > 0) {
            menu.addItem((item) =>
              item
                .setTitle(`Disable in all installed vaults (${sOnCount})`)
                .setIcon("pause-circle")
                .onClick(() => runFleetSnippetToggle(false))
            );
          }
          const srcSnip = s.byVault[this.selectedSourceVaultPath];
          if (srcSnip) {
            const srcName = this.vaultLabel(snapshot, this.selectedSourceVaultPath);
            menu.addItem((item) =>
              item
                .setTitle(`Match ${srcName} (${srcSnip.enabled ? "on" : "off"}) across fleet`)
                .setIcon("copy")
                .onClick(() => runFleetSnippetToggle(srcSnip.enabled))
            );
          }
          menu.addSeparator();
          const anyExcl = vaultColumns.some((v) => v.config.excludedSnippets.includes(s.name));
          menu.addItem((item) =>
            item
              .setTitle("Exclude from all active vaults")
              .setIcon("ban")
              .onClick(() => {
                void (async () => {
                  for (const v of vaultColumns) {
                    if (!v.config.excludedSnippets.includes(s.name)) {
                      v.config.excludedSnippets.push(s.name);
                    }
                  }
                  await this.plugin.saveFleetState();
                  new Notice(`Excluded ${s.name}.css across active vaults.`);
                  this.render();
                })();
              })
          );
          if (anyExcl) {
            menu.addItem((item) =>
              item
                .setTitle("Clear exclusions for this snippet")
                .setIcon("rotate-ccw")
                .onClick(() => {
                  void (async () => {
                    for (const v of vaultColumns) {
                      v.config.excludedSnippets = v.config.excludedSnippets.filter((x) => x !== s.name);
                    }
                    await this.plugin.saveFleetState();
                    this.render();
                  })();
                })
            );
          }
          const installedAll = vaultColumns.filter((v) => Boolean(s.byVault[v.config.path]));
          if (installedAll.length > 0) {
            menu.addSeparator();
            menu.addItem((item) =>
              item
                .setTitle(`Delete from all vaults (${installedAll.length})…`)
                .setIcon("trash-2")
                .onClick(() => openDeleteSnippetConfirm(installedAll))
            );
          }
          menu.showAtMouseEvent(evt);
        });

        for (const v of vaultColumns) {
          const td = tr.createEl("td", { cls: "vfs-status-cell" });
          const excluded = v.config.excludedSnippets.includes(s.name);
          const inst = s.byVault[v.config.path];

          td.addEventListener("contextmenu", (evt: MouseEvent) => {
            evt.preventDefault();
            const menu = new Menu();
            if (inst) {
              menu.addItem((item) =>
                item
                  .setTitle(
                    inst.enabled ? `Disable in ${v.config.name}` : `Enable in ${v.config.name}`
                  )
                  .setIcon(inst.enabled ? "pause-circle" : "check-circle")
                  .onClick(() => {
                    try {
                      const engine = this.plugin.getSyncEngine();
                      engine.backupSingleCellChange(
                        v.config.path,
                        v.config.name,
                        "snippet",
                        s.name,
                        this.plugin.getFleetState().maxBackupsPerVault || 10
                      );
                      engine.toggleSnippetEnabledInVault(
                        v.config.path,
                        s.name,
                        !inst.enabled
                      );
                      if (v.config.path === this.plugin.getCurrentVaultPath()) {
                        this.plugin.reloadCurrentVaultAppearance();
                      }
                    } catch (err) {
                      this.noticeError(`Could not toggle ${s.name}.css`, err);
                    }
                    this.render();
                  })
              );
            }
            if (!inst || inst.hash !== s.bestHash) {
              const srcForCell = inst ? s.bestVaultPath : preferredSrc;
              menu.addItem((item) =>
                item
                  .setTitle(
                    inst
                      ? `Update ${s.name}.css in ${v.config.name}`
                      : `Install ${s.name}.css into ${v.config.name}`
                  )
                  .setIcon("download")
                  .onClick(() => {
                    void (async () => {
                      const actions = this.plugin
                        .getSyncEngine()
                        .buildSingleItemActions(
                          this.plugin.getFleetState(),
                          "snippet",
                          s.name,
                          srcForCell,
                          [v.config.path],
                          false
                        );
                      await this.plugin.executeSyncActions(actions);
                      new Notice(`${inst ? "Updated" : "Installed"} ${s.name}.css in ${v.config.name}.`);
                      this.render();
                    })();
                  })
              );
            }
            menu.addSeparator();
            menu.addItem((item) =>
              item
                .setTitle(
                  excluded
                    ? `Remove exclusion in ${v.config.name}`
                    : `Exclude from ${v.config.name}`
                )
                .setIcon(excluded ? "rotate-ccw" : "ban")
                .onClick(() => {
                  void (async () => {
                    if (excluded) {
                      v.config.excludedSnippets = v.config.excludedSnippets.filter((x) => x !== s.name);
                    } else if (!v.config.excludedSnippets.includes(s.name)) {
                      v.config.excludedSnippets.push(s.name);
                    }
                    await this.plugin.saveFleetState();
                    this.render();
                  })();
                })
            );
            if (inst) {
              menu.addSeparator();
              menu.addItem((item) =>
                item
                  .setTitle(`Delete from ${v.config.name}…`)
                  .setIcon("trash-2")
                  .onClick(() => openDeleteSnippetConfirm([v]))
              );
            }
            menu.showAtMouseEvent(evt);
          });

          if (excluded) {
            const btn = td.createEl("button", {
              cls: "vfs-cell-pill is-excluded",
              text: "⊘ Excluded",
            });
            setTip(btn, `Excluded from ${v.config.name}. Click to remove the exclusion.`);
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
            setTip(
              btn,
              `Install ${s.name}.css into ${v.config.name} (copied from ${fromName})`
            );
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
              cls: "vfs-cell-pill is-outdated is-stacked",
            });
            btn.createSpan({ cls: "vfs-cell-pill-top", text: "↻ Drift" });
            btn.createSpan({ cls: "vfs-cell-pill-sub", text: `(${inst.hash.slice(0, 6)})` });
            setTip(
              btn,
              `${v.config.name} has a different copy of ${s.name}.css. Click to replace it with the newest copy from ${this.vaultLabel(snapshot, s.bestVaultPath)}.`
            );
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
            setTip(
              btn,
              inst.enabled
                ? `${s.name}.css is enabled in ${v.config.name} (click to disable)`
                : `${s.name}.css is disabled in ${v.config.name} (click to enable)`
            );
            btn.addEventListener("click", () => {
              try {
                const engine = this.plugin.getSyncEngine();
                engine.backupSingleCellChange(
                  v.config.path,
                  v.config.name,
                  "snippet",
                  s.name,
                  this.plugin.getFleetState().maxBackupsPerVault || 10
                );
                engine.toggleSnippetEnabledInVault(
                  v.config.path,
                  s.name,
                  !inst.enabled
                );
                if (v.config.path === this.plugin.getCurrentVaultPath()) {
                  this.plugin.reloadCurrentVaultAppearance();
                }
              } catch (err) {
                this.noticeError(`Could not toggle ${s.name}.css`, err);
              }
              this.render();
            });
          }
        }
      }
      this.markSourceColumn(table, vaultColumns);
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
      const wrap = this.createTableWrap(container);
      const table = wrap.createEl("table", { cls: "vfs-table vfs-themes-table" });
      const hr = table.createEl("thead").createEl("tr");
      hr.createEl("th", { text: "Theme" });
      hr.createEl("th", { text: "Row actions" });
      for (const v of vaultColumns) {
        const th = hr.createEl("th");
        th.createDiv({
          cls: "vfs-col-vault-name",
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

        const preferredSrc =
          t.byVault[this.selectedSourceVaultPath]?.hash === t.bestHash
            ? this.selectedSourceVaultPath
            : t.bestVaultPath;
        const fromName = this.vaultLabel(snapshot, preferredSrc);
        const needing = vaultColumns.filter((v) => {
          if (v.config.path === preferredSrc) return false;
          if (v.config.excludedThemes.includes(t.name)) return false;
          const inst = t.byVault[v.config.path];
          return !inst || inst.hash !== t.bestHash;
        });

        const actTd = tr.createEl("td", { cls: "vfs-actions-cell" });
        const tActStack = actTd.createDiv({ cls: "vfs-actions-stack" });
        const bBtn = tActStack.createEl("button", {
          cls: "vfs-mini-btn is-row-primary",
          text: "Push newest →",
        });
        const tActWrap = tActStack.createDiv({ cls: "vfs-actions-subrow" });
        bBtn.disabled = needing.length === 0;
        setTip(
          bBtn,
          needing.length === 0
            ? `Every active vault already has the newest copy (v${t.bestVersion}).`
            : `Copy v${t.bestVersion} from ${fromName} (newest in the fleet) to ${needing
                .map((v) => v.config.name)
                .join(", ")}. Vaults that already match, and excluded vaults, are skipped.`
        );
        bBtn.addEventListener("click", () => {
          void (async () => {
            const targets = vaultColumns
              .map((v) => v.config.path)
              .filter((p) => p !== preferredSrc);
            const actions = this.plugin
              .getSyncEngine()
              .buildSingleItemActions(
                this.plugin.getFleetState(),
                "theme",
                t.name,
                preferredSrc,
                targets,
                true
              );
            if (actions.length === 0) {
              new Notice(`${t.name} is already synced across all active vaults.`);
              return;
            }
            const res = await this.plugin.executeSyncActions(actions);
            new Notice(`Pushed theme ${t.name} v${t.bestVersion} from ${fromName} to ${res.executedCount} vault(s).`);
            this.render();
          })();
        });

        const tAllPaths = vaultColumns.map((v) => v.config.path);
        const tInstalledNonExcl = vaultColumns.filter(
          (v) => !v.config.excludedThemes.includes(t.name) && Boolean(t.byVault[v.config.path])
        );
        const tActiveCount = tInstalledNonExcl.filter((v) => t.byVault[v.config.path]?.isActiveTheme).length;
        const tInactiveCount = tInstalledNonExcl.length - tActiveCount;

        const runFleetThemeToggle = (activate: boolean): void => {
          void (async () => {
            const actions = this.plugin
              .getSyncEngine()
              .buildBulkToggleActions(
                this.plugin.getFleetState(),
                "theme",
                t.name,
                tAllPaths,
                activate,
                true
              );
            if (actions.length === 0) {
              new Notice(
                activate
                  ? `${t.name} is already active in all installed vaults.`
                  : `${t.name} is not active in any installed vault.`
              );
              return;
            }
            const res = await this.plugin.executeSyncActions(actions);
            new Notice(
              activate
                ? `Activated theme ${t.name} in ${res.executedCount} vault(s).`
                : `Switched ${res.executedCount} vault(s) back to Obsidian default theme.`
            );
            this.render();
          })();
        };

        const openUninstallThemeConfirm = (targets: DiscoveredVaultStatus[]): void => {
          if (targets.length === 0) return;
          const names = targets.map((v) => v.config.name).join(", ");
          this.openHostModal(new ConfirmActionModal(this.app, {
            title: `Uninstall theme ${t.name}?`,
            lines: [
              `This removes theme "${t.name}" from ${targets.length} vault(s): ${names}.`,
              "Any vault actively using it will revert to the default theme, and a rollback snapshot is saved first.",
            ],
            confirmText: `Uninstall (${targets.length})`,
            danger: true,
            onConfirm: async () => {
              const actions = this.plugin
                .getSyncEngine()
                .buildUninstallActions(
                  this.plugin.getFleetState(),
                  "theme",
                  t.name,
                  targets.map((v) => v.config.path),
                  false
                );
              if (actions.length > 0) {
                const res = await this.plugin.executeSyncActions(actions);
                new Notice(`Uninstalled theme ${t.name} from ${res.executedCount} vault(s).`);
              }
              this.render();
            },
          }));
        };

        if (tInactiveCount > 0) {
          const actAllBtn = tActWrap.createEl("button", { cls: "vfs-mini-btn", text: "Activate all" });
          setTip(
            actAllBtn,
            tActiveCount > 0
              ? `Set ${t.name} as active theme in all ${tInactiveCount} installed non-excluded vault(s) (use ⋯ to reset active vaults to Default)`
              : `Set ${t.name} as active theme in all ${tInactiveCount} installed non-excluded vault(s)`
          );
          actAllBtn.addEventListener("click", () => runFleetThemeToggle(true));
        } else if (tActiveCount > 0) {
          const defAllBtn = tActWrap.createEl("button", { cls: "vfs-mini-btn", text: "Default all" });
          setTip(defAllBtn, `Switch all ${tActiveCount} vault(s) using ${t.name} back to Obsidian default theme`);
          defAllBtn.addEventListener("click", () => runFleetThemeToggle(false));
        }

        const tMoreBtn = tActWrap.createEl("button", { cls: "vfs-mini-btn is-row-more", text: "⋯" });
        setTip(tMoreBtn, `More fleet actions for theme ${t.name}`);
        tMoreBtn.addEventListener("click", (evt: MouseEvent) => {
          const menu = new Menu();
          if (tInactiveCount > 0) {
            menu.addItem((item) =>
              item
                .setTitle(`Activate in all installed vaults (${tInactiveCount})`)
                .setIcon("check-circle")
                .onClick(() => runFleetThemeToggle(true))
            );
          }
          if (tActiveCount > 0) {
            menu.addItem((item) =>
              item
                .setTitle(`Switch active vaults to Default theme (${tActiveCount})`)
                .setIcon("pause-circle")
                .onClick(() => runFleetThemeToggle(false))
            );
          }
          const installedAll = vaultColumns.filter((v) => Boolean(t.byVault[v.config.path]));
          if (installedAll.length > 0) {
            menu.addSeparator();
            menu.addItem((item) =>
              item
                .setTitle(`Uninstall from all vaults (${installedAll.length})…`)
                .setIcon("trash-2")
                .onClick(() => openUninstallThemeConfirm(installedAll))
            );
          }
          menu.showAtMouseEvent(evt);
        });

        for (const v of vaultColumns) {
          const td = tr.createEl("td", { cls: "vfs-status-cell" });
          const excluded = v.config.excludedThemes.includes(t.name);
          const inst = t.byVault[v.config.path];

          td.addEventListener("contextmenu", (evt: MouseEvent) => {
            evt.preventDefault();
            const menu = new Menu();
            if (inst) {
              menu.addItem((item) =>
                item
                  .setTitle(
                    inst.isActiveTheme
                      ? `Switch ${v.config.name} to Default theme`
                      : `Set ${t.name} active in ${v.config.name}`
                  )
                  .setIcon(inst.isActiveTheme ? "pause-circle" : "check-circle")
                  .onClick(() => {
                    try {
                      this.plugin
                        .getSyncEngine()
                        .setActiveThemeInVault(v.config.path, inst.isActiveTheme ? "" : t.name);
                    } catch (err) {
                      this.noticeError(`Could not switch theme in ${v.config.name}`, err);
                    }
                    this.render();
                  })
              );
            }
            menu.addSeparator();
            menu.addItem((item) =>
              item
                .setTitle(
                  excluded
                    ? `Remove exclusion in ${v.config.name}`
                    : `Exclude from ${v.config.name}`
                )
                .setIcon(excluded ? "rotate-ccw" : "ban")
                .onClick(() => {
                  void (async () => {
                    if (excluded) {
                      v.config.excludedThemes = v.config.excludedThemes.filter((x) => x !== t.name);
                    } else if (!v.config.excludedThemes.includes(t.name)) {
                      v.config.excludedThemes.push(t.name);
                    }
                    await this.plugin.saveFleetState();
                    this.render();
                  })();
                })
            );
            if (inst) {
              menu.addSeparator();
              menu.addItem((item) =>
                item
                  .setTitle(`Uninstall from ${v.config.name}…`)
                  .setIcon("trash-2")
                  .onClick(() => openUninstallThemeConfirm([v]))
              );
            }
            menu.showAtMouseEvent(evt);
          });

          if (excluded) {
            const btn = td.createEl("button", {
              cls: "vfs-cell-pill is-excluded",
              text: "⊘ Excluded",
            });
            setTip(btn, `Excluded from ${v.config.name}. Click to remove the exclusion.`);
            btn.addEventListener("click", () => {
              void (async () => {
                v.config.excludedThemes = v.config.excludedThemes.filter(
                  (x) => x !== t.name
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
            setTip(
              btn,
              `Install ${t.name} v${t.bestVersion} into ${v.config.name} (copied from ${fromName})`
            );
            btn.addEventListener("click", () => {
              void (async () => {
                const actions = this.plugin
                  .getSyncEngine()
                  .buildSingleItemActions(
                    this.plugin.getFleetState(),
                    "theme",
                    t.name,
                    preferredSrc,
                    [v.config.path],
                    false
                  );
                await this.plugin.executeSyncActions(actions);
                new Notice(`Installed theme ${t.name} into ${v.config.name}.`);
                this.render();
              })();
            });
          } else if (inst.hash !== t.bestHash) {
            const subLabel =
              inst.version !== t.bestVersion
                ? `→ v${t.bestVersion}`
                : "(drift)";
            const btn = td.createEl("button", {
              cls: "vfs-cell-pill is-outdated is-stacked",
            });
            btn.createSpan({ cls: "vfs-cell-pill-top", text: `↻ v${inst.version}` });
            btn.createSpan({ cls: "vfs-cell-pill-sub", text: subLabel });
            setTip(
              btn,
              `${v.config.name} has v${inst.version}. Click to replace it with the newest copy, v${t.bestVersion} from ${this.vaultLabel(snapshot, t.bestVaultPath)}.`
            );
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
                new Notice(`Updated theme ${t.name} in ${v.config.name}.`);
                this.render();
              })();
            });
          } else {
            const btn = td.createEl("button", {
              cls: `vfs-cell-pill ${inst.isActiveTheme ? "is-ok is-stacked" : "is-disabled"}`,
            });
            if (inst.isActiveTheme) {
              btn.createSpan({ cls: "vfs-cell-pill-top", text: `✓ v${inst.version}` });
              btn.createSpan({ cls: "vfs-cell-pill-sub", text: "(active)" });
            } else {
              btn.setText(`◐ v${inst.version}`);
            }
            setTip(
              btn,
              inst.isActiveTheme
                ? `${t.name} is active in ${v.config.name} (click to switch to Default theme)`
                : `${t.name} is installed in ${v.config.name} (click to set as active theme)`
            );
            btn.addEventListener("click", () => {
              try {
                this.plugin
                  .getSyncEngine()
                  .setActiveThemeInVault(v.config.path, inst.isActiveTheme ? "" : t.name);
              } catch (err) {
                this.noticeError(`Could not switch theme in ${v.config.name}`, err);
              }
              this.render();
            });
          }
        }
      }
      this.markSourceColumn(table, vaultColumns);
    }
  }

  private vaultLabel(snapshot: FleetSnapshot, vaultPath: string): string {
    return snapshot.vaults.find((v) => v.config.path === vaultPath)?.config.name || "another vault";
  }

  /** Outlines the source vault's column (header + cells) and tags its header. */
  private markSourceColumn(table: HTMLTableElement, vaultColumns: DiscoveredVaultStatus[]): void {
    const idx = vaultColumns.findIndex((v) => v.config.path === this.selectedSourceVaultPath);
    if (idx === -1) return;
    const cellIndex = idx + 2;
    const headRow = table.tHead?.rows[0];
    const th = headRow?.cells[cellIndex];
    if (th) {
      th.addClass("is-source-col");
      if (!th.querySelector(".vfs-col-source-tag")) {
        th.createDiv({ cls: "vfs-col-source-tag", text: "◆ Source" });
      }
    }
    for (const body of Array.from(table.tBodies)) {
      for (const tr of Array.from(body.rows)) {
        tr.cells[cellIndex]?.addClass("is-source-col");
      }
    }
  }

  private noticeError(prefix: string, err: unknown): void {
    new Notice(
      `Vault Fleet Sync: ${prefix}. ${err instanceof Error ? err.message : String(err)}`,
      8000
    );
  }

  private renderCoreMatrix(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[]
  ): void {
    const hotkeyDrift = snapshot.hotkeys.filter((r) => r.hasDrift).length;
    const hotkeyConflicts = snapshot.hotkeys.filter((r) => r.hasConflict).length;
    const coreDrift = snapshot.corePlugins.filter((c) => c.hasDrift).length;

    const switcher = container.createDiv({
      cls: "vfs-segmented",
      attr: { role: "tablist", "aria-label": "Core and hotkeys sections" },
    });

    const makeSegment = (
      id: CoreSubTab,
      label: string,
      badgeText: string,
      badgeCls: string
    ): void => {
      const isActive = this.coreSubTab === id;
      const seg = switcher.createEl("button", {
        cls: `vfs-segment${isActive ? " is-active" : ""}`,
        attr: { role: "tab", "aria-selected": isActive ? "true" : "false" },
      });
      seg.createSpan({ text: label });
      if (badgeText) {
        seg.createSpan({ cls: `vfs-segment-badge ${badgeCls}`, text: badgeText });
      }
      seg.addEventListener("click", () => {
        if (this.coreSubTab === id) return;
        this.coreSubTab = id;
        this.pendingScrollReset = true;
        this.app.workspace.requestSaveLayout();
        this.render();
      });
    };

    makeSegment(
      "hotkeys",
      `⌨️ Hotkeys (${snapshot.hotkeys.length})`,
      hotkeyConflicts > 0
        ? `${hotkeyConflicts} conflict${hotkeyConflicts === 1 ? "" : "s"}`
        : hotkeyDrift > 0
        ? `${hotkeyDrift} drifted`
        : "",
      hotkeyConflicts > 0 ? "is-warn" : "is-drift"
    );
    makeSegment(
      "core",
      `⚙️ Core plugins (${snapshot.corePlugins.length})`,
      coreDrift > 0 ? `${coreDrift} drifted` : "",
      "is-drift"
    );

    if (this.coreSubTab === "hotkeys") {
      this.renderHotkeysMatrix(container, snapshot, vaultColumns);
    } else {
      this.renderCorePluginsTable(container, snapshot, vaultColumns);
    }
  }

  private renderCorePluginsTable(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[]
  ): void {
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

    if (coreRows.length === 0) {
      container.createDiv({
        cls: "vfs-empty",
        text:
          snapshot.corePlugins.length === 0
            ? "No core-plugins.json found in any active vault."
            : "No core plugins match the current filter.",
      });
      return;
    }

    const wrap = this.createTableWrap(container);
    const table = wrap.createEl("table", { cls: "vfs-table vfs-core-table" });
    const hr = table.createEl("thead").createEl("tr");
    hr.createEl("th", { text: "Core plugin" });
    hr.createEl("th", { text: "Row actions" });
    for (const v of vaultColumns) {
      const th = hr.createEl("th");
      th.createDiv({
        cls: "vfs-col-vault-name",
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
      const cActStack = actTd.createDiv({ cls: "vfs-actions-stack" });
      const bBtn = cActStack.createEl("button", {
        cls: "vfs-mini-btn is-row-primary",
        text: "Match source →",
      });
      const cActWrap = cActStack.createDiv({ cls: "vfs-actions-subrow" });
      setTip(bBtn, `Set "${c.id}" in every active vault to match the source vault`);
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
        })();
      });

      const cNonExcl = vaultColumns.filter(
        (v) => !v.config.excludedCorePlugins.includes(c.id)
      );
      const cOnCount = cNonExcl.filter((v) => Boolean(c.byVault[v.config.path])).length;
      const cOffCount = cNonExcl.length - cOnCount;
      const runFleetCoreToggle = (enable: boolean): void => {
        void (async () => {
          const actions = this.plugin
            .getSyncEngine()
            .buildBulkToggleActions(
              this.plugin.getFleetState(),
              "core-plugin",
              c.id,
              vaultColumns.map((v) => v.config.path),
              enable,
              true
            );
          if (actions.length === 0) return;
          const res = await this.plugin.executeSyncActions(actions);
          new Notice(
            `Turned "${c.id}" ${enable ? "on" : "off"} in ${res.executedCount} vault(s).`
          );
          this.render();
        })();
      };
      if (cOffCount > 0) {
        const onBtn = cActWrap.createEl("button", { cls: "vfs-mini-btn", text: "All on" });
        setTip(onBtn, `Turn on "${c.id}" in all ${cOffCount} active non-excluded vault(s)`);
        onBtn.addEventListener("click", () => runFleetCoreToggle(true));
      }
      if (cOnCount > 0) {
        const offBtn = cActWrap.createEl("button", { cls: "vfs-mini-btn", text: "All off" });
        setTip(offBtn, `Turn off "${c.id}" in all ${cOnCount} active non-excluded vault(s)`);
        offBtn.addEventListener("click", () => runFleetCoreToggle(false));
      }

      for (const v of vaultColumns) {
        const td = tr.createEl("td", { cls: "vfs-status-cell" });
        const excluded = v.config.excludedCorePlugins.includes(c.id);
        const val = c.byVault[v.config.path];

        td.addEventListener("contextmenu", (evt: MouseEvent) => {
          evt.preventDefault();
          const menu = new Menu();
          menu.addItem((item) =>
            item
              .setTitle(
                val ? `Turn off in ${v.config.name}` : `Turn on in ${v.config.name}`
              )
              .setIcon(val ? "pause-circle" : "check-circle")
              .onClick(() => {
                try {
                  const engine = this.plugin.getSyncEngine();
                  engine.backupSingleCellChange(
                    v.config.path,
                    v.config.name,
                    "core-plugin",
                    c.id,
                    this.plugin.getFleetState().maxBackupsPerVault || 10
                  );
                  engine.setCorePluginInVault(v.config.path, c.id, !val);
                  if (v.config.path === this.plugin.getCurrentVaultPath()) {
                    this.plugin.reloadCurrentVaultCorePlugin(c.id, !val);
                  }
                } catch (err) {
                  this.noticeError(`Could not toggle core plugin "${c.id}"`, err);
                }
                this.render();
              })
          );
          menu.addSeparator();
          menu.addItem((item) =>
            item
              .setTitle(
                excluded
                  ? `Remove exclusion in ${v.config.name}`
                  : `Exclude from ${v.config.name}`
              )
              .setIcon(excluded ? "rotate-ccw" : "ban")
              .onClick(() => {
                void (async () => {
                  if (excluded) {
                    v.config.excludedCorePlugins = v.config.excludedCorePlugins.filter(
                      (x) => x !== c.id
                    );
                  } else if (!v.config.excludedCorePlugins.includes(c.id)) {
                    v.config.excludedCorePlugins.push(c.id);
                  }
                  await this.plugin.saveFleetState();
                  this.render();
                })();
              })
          );
          menu.showAtMouseEvent(evt);
        });

        if (excluded) {
          const btn = td.createEl("button", {
            cls: "vfs-cell-pill is-excluded",
            text: "⊘ Excluded",
          });
          setTip(btn, `Excluded from ${v.config.name}. Click to remove the exclusion.`);
          btn.addEventListener("click", () => {
            void (async () => {
              v.config.excludedCorePlugins = v.config.excludedCorePlugins.filter(
                (x) => x !== c.id
              );
              await this.plugin.saveFleetState();
              this.render();
            })();
          });
        } else {
          const btn = td.createEl("button", {
            cls: `vfs-cell-pill ${val ? "is-ok" : "is-disabled"}`,
            text: val === undefined ? "— unset" : val ? "✓ On" : "◐ Off",
          });
          setTip(
            btn,
            val
              ? `"${c.id}" is on in ${v.config.name} (click to turn off, right-click for more)`
              : `"${c.id}" is off in ${v.config.name} (click to turn on, right-click for more)`
          );
          btn.addEventListener("click", () => {
            try {
              const engine = this.plugin.getSyncEngine();
              engine.backupSingleCellChange(
                v.config.path,
                v.config.name,
                "core-plugin",
                c.id,
                this.plugin.getFleetState().maxBackupsPerVault || 10
              );
              engine.setCorePluginInVault(v.config.path, c.id, !val);
              if (v.config.path === this.plugin.getCurrentVaultPath()) {
                this.plugin.reloadCurrentVaultCorePlugin(c.id, !val);
              }
            } catch (err) {
              this.noticeError(`Could not toggle core plugin "${c.id}"`, err);
            }
            this.render();
          });
        }
      }
    }
    this.markSourceColumn(table, vaultColumns);
  }

  private resolveCommandName(commandId: string): string {
    const registry = (
      this.app as unknown as {
        commands?: { commands?: Record<string, { name?: unknown } | undefined> };
      }
    ).commands?.commands;
    const name = registry?.[commandId]?.name;
    if (typeof name === "string" && name.trim()) return name;
    return prettifyCommandId(commandId);
  }

  private renderKeycaps(
    parent: HTMLElement,
    bindings: HotkeyChord[] | null,
    isMac: boolean
  ): void {
    if (bindings === null) {
      parent.createSpan({ cls: "vfs-hk-unset", text: "— Not set" });
      return;
    }
    if (bindings.length === 0) {
      parent.createSpan({ cls: "vfs-hk-unbound", text: "⊘ Unbound" });
      return;
    }
    for (const chord of bindings) {
      parent.createEl("kbd", { cls: "vfs-kbd", text: formatHotkeyChord(chord, isMac) });
    }
  }

  private describeBindings(bindings: HotkeyChord[] | null, isMac: boolean): string {
    if (bindings === null) return "Not set";
    if (bindings.length === 0) return "Unbound";
    return bindings.map((c) => formatHotkeyChord(c, isMac)).join(", ");
  }

  private async runHotkeyActions(
    actions: SyncAction[],
    successText: (count: number) => string,
    emptyText: string
  ): Promise<void> {
    if (actions.length === 0) {
      new Notice(emptyText);
      return;
    }
    try {
      const res = await this.plugin.executeSyncActions(actions);
      if (res.executedCount > 0) {
        new Notice(successText(res.executedCount));
      }
    } catch (err) {
      this.noticeError("Hotkey sync failed", err);
      this.render();
    }
  }

  private renderHotkeysMatrix(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[]
  ): void {
    const isMac = Platform.isMacOS;
    const sourcePath = this.selectedSourceVaultPath;
    const sourceVault = snapshot.vaults.find((v) => v.config.path === sourcePath);
    const sourceName = sourceVault?.config.name || "source";
    const targetColumns = vaultColumns.filter((v) => v.config.path !== sourcePath);

    const total = snapshot.hotkeys.length;
    const drifted = snapshot.hotkeys.filter((r) => r.hasDrift).length;
    const conflicts = snapshot.hotkeys.filter((r) => r.hasConflict).length;

    let missingPushCount = 0;
    for (const row of snapshot.hotkeys) {
      if (cellBindings(row.byVault[sourcePath]) === null) continue;
      missingPushCount += targetColumns.filter(
        (v) => row.byVault[v.config.path]?.status === "missing"
      ).length;
    }

    const bar = container.createDiv({ cls: "vfs-hotkey-bar" });
    const summary = bar.createDiv({ cls: "vfs-hotkey-summary" });
    summary.createSpan({
      text: `${total} custom hotkey${total === 1 ? "" : "s"}`,
    });
    summary.createSpan({ cls: "vfs-hotkey-sep", text: "·" });
    summary.createSpan({
      cls: drifted > 0 ? "vfs-hotkey-stat is-drift" : "vfs-hotkey-stat",
      text: `${drifted} drifted`,
    });
    summary.createSpan({ cls: "vfs-hotkey-sep", text: "·" });
    summary.createSpan({
      cls: conflicts > 0 ? "vfs-hotkey-stat is-warn" : "vfs-hotkey-stat",
      text: `${conflicts} conflict${conflicts === 1 ? "" : "s"}`,
    });

    const mergeBtn = bar.createEl("button", {
      cls: "vfs-btn",
      text: `Merge missing from ${sourceName} → fleet`,
    });
    mergeBtn.disabled = missingPushCount === 0;
    setTip(
      mergeBtn,
      missingPushCount === 0
        ? `Every active vault already has all of ${sourceName}'s custom hotkeys`
        : `Additively copy ${missingPushCount} missing binding(s) from ${sourceName}. Existing bindings in target vaults are never overwritten.`,
      "bottom"
    );
    mergeBtn.addEventListener("click", () => {
      void (async () => {
        const actions = this.plugin
          .getSyncEngine()
          .buildSingleItemActions(
            this.plugin.getFleetState(),
            "hotkeys",
            "hotkeys.json",
            sourcePath,
            targetColumns.map((v) => v.config.path),
            false
          );
        await this.runHotkeyActions(
          actions,
          (n) => `Merged missing hotkeys from ${sourceName} into ${n} vault(s).`,
          `All target vaults already contain ${sourceName}'s hotkey commands.`
        );
      })();
    });

    if (total === 0) {
      container.createDiv({
        cls: "vfs-empty",
        text: "No custom hotkeys found in any vault's hotkeys.json. Hotkeys you customize under Settings → Hotkeys appear here.",
      });
      return;
    }

    const q = this.searchQuery.trim().toLowerCase();
    const qCompact = q.replace(/\s+/g, "");
    const rows = snapshot.hotkeys.filter((row) => {
      if (q) {
        const name = this.resolveCommandName(row.commandId).toLowerCase();
        const id = row.commandId.toLowerCase();
        let keyText = "";
        for (const cell of Object.values(row.byVault)) {
          for (const chord of cell.bindings) {
            keyText += ` ${formatHotkeyChord(chord, false)} ${formatHotkeyChord(chord, true)} ${[
              ...chord.modifiers,
              chord.key,
            ].join("+")}`;
          }
          if (cell.status === "unbound") keyText += " unbound";
        }
        const keyCompact = keyText.toLowerCase().replace(/\s+/g, " ");
        const keyMatch =
          qCompact.length > 0 &&
          keyCompact.split(" ").some((token) => token.includes(qCompact));
        if (!name.includes(q) && !id.includes(q) && !keyMatch) return false;
      }
      if (this.driftFilter === "drift" && !row.hasDrift) return false;
      if (
        this.driftFilter === "current" &&
        (row.byVault[snapshot.currentVaultPath]?.status ?? "missing") === "missing"
      ) {
        return false;
      }
      return true;
    });

    if (rows.length === 0) {
      container.createDiv({
        cls: "vfs-empty",
        text: "No hotkeys match the current filter.",
      });
      return;
    }

    const tableWrap = this.createTableWrap(container);
    const table = tableWrap.createEl("table", { cls: "vfs-table vfs-hotkey-table" });
    const hr = table.createEl("thead").createEl("tr");
    hr.createEl("th", { text: "Command" });
    hr.createEl("th", { text: "Row actions" });
    for (const v of vaultColumns) {
      const th = hr.createEl("th");
      th.createDiv({
        cls: "vfs-col-vault-name",
        text: v.isCurrentVault ? `${v.config.name} ★` : v.config.name,
      });
      const count = snapshot.hotkeyCountsByVault[v.config.path] || 0;
      th.createDiv({
        cls: "vfs-col-vault-sub",
        text: `${count} custom`,
      });
    }

    const tbody = table.createEl("tbody");
    for (const row of rows) {
      this.renderHotkeyRow(tbody, row, snapshot, vaultColumns, {
        sourcePath,
        sourceName,
        isMac,
      });
    }
    this.markSourceColumn(table, vaultColumns);
  }

  private renderHotkeyRow(
    tbody: HTMLElement,
    row: HotkeyMatrixRow,
    snapshot: FleetSnapshot,
    vaultColumns: DiscoveredVaultStatus[],
    ctx: { sourcePath: string; sourceName: string; isMac: boolean }
  ): void {
    const { sourcePath, sourceName, isMac } = ctx;
    const tr = tbody.createEl("tr");
    const srcBindings = cellBindings(row.byVault[sourcePath]);
    const targetColumns = vaultColumns.filter((v) => v.config.path !== sourcePath);

    // Command cell (compact owner pill + full raw commandId on hover / click-to-copy)
    const meta = tr.createEl("td", { cls: "vfs-meta-cell" });
    const titleLine = meta.createDiv({ cls: "vfs-plugin-title-line is-hotkey-title-line" });
    const resolvedCmdName = this.resolveCommandName(row.commandId);
    const cmdTitleSpan = titleLine.createSpan({
      cls: "vfs-plugin-name is-hotkey-cmd-name",
      text: resolvedCmdName,
    });
    setTip(cmdTitleSpan, `${resolvedCmdName}\nID: ${row.commandId}`, "top");
    if (row.hasConflict) {
      const dot = titleLine.createSpan({ cls: "vfs-dot-drift is-conflict" });
      setTip(dot, "Conflicting bindings across vaults");
    } else if (row.hasDrift) {
      const dot = titleLine.createSpan({ cls: "vfs-dot-drift" });
      setTip(dot, "Missing in one or more vaults");
    }
    const idLine = meta.createDiv({ cls: "vfs-hotkey-id-line" });
    const isTplCmd = isTemplaterTemplateCommand(row.commandId);
    const rawPrefix = row.ownerPluginId || (row.commandId.includes(":") ? row.commandId.split(":")[0] : "");
    let ownerLabel = "Core";
    if (isTplCmd) {
      ownerLabel = "Templater · Template";
    } else if (rawPrefix && rawPrefix !== "app" && rawPrefix !== "editor" && rawPrefix !== "workspace" && rawPrefix !== "markdown" && rawPrefix !== "file-explorer") {
      const matchedPlug = snapshot.plugins.find((p) => p.id === rawPrefix);
      const cleanName = matchedPlug?.name
        ? matchedPlug.name.replace(/\s*\([^)]*\)\s*/g, "").trim()
        : rawPrefix
            .replace(/^obsidian-/, "")
            .replace(/-obsidian$/, "")
            .split("-")
            .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
            .join(" ");
      ownerLabel = cleanName.length > 20 ? `${cleanName.slice(0, 19)}…` : cleanName;
    }
    const ownerChip = idLine.createEl("button", {
      type: "button",
      cls: isTplCmd ? "vfs-hotkey-owner-chip is-template" : "vfs-hotkey-owner-chip",
      text: ownerLabel,
    });
    setTip(
      ownerChip,
      isTplCmd
        ? `ID: ${row.commandId}\nTemplater template hotkey — keep template file at the same vault path. Click to copy ID.`
        : `Command ID: ${row.commandId} · Click to copy ID`,
      "top"
    );
    ownerChip.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      void navigator.clipboard?.writeText(row.commandId).then(
        () => new Notice(`Copied command ID: ${row.commandId}`),
        () => new Notice(row.commandId)
      );
    });

    if (row.ownerPluginId) {
      const missingIn = vaultColumns.filter(
        (v) => row.byVault[v.config.path] && !row.byVault[v.config.path].pluginInstalled
      );
      if (missingIn.length > 0) {
        const badge = idLine.createSpan({
          cls: "vfs-hotkey-badge",
          text: `Missing (${missingIn.length})`,
        });
        setTip(
          badge,
          `${row.ownerPluginId} is not installed in: ${missingIn
            .map((v) => v.config.name)
            .join(", ")}`
        );
      }
    }

    // Row actions (single-line compact horizontal bar)
    const actTd = tr.createEl("td", { cls: "vfs-actions-cell" });
    const hkActRow = actTd.createDiv({ cls: "vfs-actions-inline-row" });
    const missingTargets =
      srcBindings === null
        ? []
        : targetColumns.filter((v) => row.byVault[v.config.path]?.status === "missing");
    const differingTargets =
      srcBindings === null
        ? []
        : targetColumns.filter((v) => {
            const tgt = cellBindings(row.byVault[v.config.path]);
            return tgt !== null && !bindingsEqual(srcBindings, tgt);
          });

    const pushBtn = hkActRow.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Push →",
    });
    const actWrap = hkActRow;
    pushBtn.disabled = srcBindings === null || missingTargets.length === 0;
    setTip(
      pushBtn,
      srcBindings === null
        ? `${sourceName} has no custom binding for this command`
        : missingTargets.length === 0
        ? "No active vault is missing this hotkey"
        : `Push ${this.describeBindings(srcBindings, isMac)} from ${sourceName} to ${missingTargets
            .map((v) => v.config.name)
            .join(", ")}`
    );
    pushBtn.addEventListener("click", () => {
      void (async () => {
        const actions = this.plugin
          .getSyncEngine()
          .buildHotkeyCommandActions(
            this.plugin.getFleetState(),
            row.commandId,
            sourcePath,
            missingTargets.map((v) => v.config.path),
            "push-missing"
          );
        await this.runHotkeyActions(
          actions,
          (n) => `Pushed hotkey to ${n} vault(s).`,
          "No vault is missing this hotkey."
        );
      })();
    });

    if (row.hasConflict && srcBindings !== null && differingTargets.length > 0) {
      const overwriteBtn = actWrap.createEl("button", {
        cls: "vfs-mini-btn vfs-btn-warn",
        text: "Overwrite →",
      });
      setTip(
        overwriteBtn,
        `Review and overwrite differing bindings with ${sourceName}'s ${this.describeBindings(
          srcBindings,
          isMac
        )}`
      );
      overwriteBtn.addEventListener("click", () => {
        const actions = this.plugin
          .getSyncEngine()
          .buildHotkeyCommandActions(
            this.plugin.getFleetState(),
            row.commandId,
            sourcePath,
            targetColumns.map((v) => v.config.path),
            "overwrite"
          );
        this.openHostModal(new SyncPreviewModal(
          this.app,
          {
            sourceVaultPath: sourcePath,
            sourceVaultName: sourceName,
            actions,
            skippedExcludedCount: 0,
          },
          async (chosen) => this.plugin.executeSyncActions(chosen),
          () => this.render()
        ));
      });
    }

    const vaultsWithBinding = vaultColumns.filter(
      (v) => (row.byVault[v.config.path]?.status ?? "missing") !== "missing"
    );
    if (vaultsWithBinding.length > 0) {
      const removeBtn = actWrap.createEl("button", {
        cls: "vfs-mini-btn vfs-btn-danger is-row-more",
        text: "✕",
      });
      setTip(
        removeBtn,
        `Review removing this custom hotkey from fleet vaults (${sourceName} stays unchecked by default). Shift-click a cell to remove it from one vault.`
      );
      removeBtn.addEventListener("click", () => {
        const engine = this.plugin.getSyncEngine();
        const state = this.plugin.getFleetState();
        const actions = engine
          .buildHotkeyCommandActions(
            state,
            row.commandId,
            sourcePath,
            vaultsWithBinding.map((v) => v.config.path),
            "remove"
          )
          .map((a) => ({
            ...a,
            selected: a.targetVaultPath !== sourcePath,
          }));
        this.openHostModal(new SyncPreviewModal(
          this.app,
          {
            sourceVaultPath: sourcePath,
            sourceVaultName: sourceName,
            actions,
            skippedExcludedCount: 0,
          },
          async (chosen) => this.plugin.executeSyncActions(chosen),
          () => this.render()
        ));
      });
    }

    for (const v of vaultColumns) {
      this.renderHotkeyCell(tr, row, v, snapshot, ctx);
    }
  }

  private confirmRemoveHotkey(
    row: HotkeyMatrixRow,
    vault: DiscoveredVaultStatus,
    ctx: { sourcePath: string; sourceName: string; isMac: boolean }
  ): void {
    const bindings = cellBindings(row.byVault[vault.config.path]);
    this.openHostModal(new ConfirmActionModal(this.app, {
      title: `Remove hotkey from ${vault.config.name}?`,
      lines: [
        `Command: ${this.resolveCommandName(row.commandId)} (${row.commandId})`,
        `Current binding: ${this.describeBindings(bindings, ctx.isMac)}`,
        "Removing the custom binding restores Obsidian's default for this command in that vault.",
      ],
      confirmText: "Remove binding",
      danger: true,
      onConfirm: async () => {
        const actions = this.plugin
          .getSyncEngine()
          .buildHotkeyCommandActions(
            this.plugin.getFleetState(),
            row.commandId,
            ctx.sourcePath,
            [vault.config.path],
            "remove"
          );
        await this.runHotkeyActions(
          actions,
          () => `Removed hotkey from ${vault.config.name}.`,
          `${vault.config.name} has no custom binding for this command.`
        );
      },
    }));
  }

  private confirmOverwriteHotkey(
    row: HotkeyMatrixRow,
    vault: DiscoveredVaultStatus,
    fromVaultPath: string,
    fromVaultName: string,
    ctx: { sourcePath: string; sourceName: string; isMac: boolean }
  ): void {
    const fromBindings = cellBindings(row.byVault[fromVaultPath]);
    const toBindings = cellBindings(row.byVault[vault.config.path]);
    this.openHostModal(new ConfirmActionModal(this.app, {
      title: `Overwrite hotkey in ${vault.config.name}?`,
      lines: [
        `Command: ${this.resolveCommandName(row.commandId)} (${row.commandId})`,
        `${fromVaultName}: ${this.describeBindings(fromBindings, ctx.isMac)}`,
        `${vault.config.name}: ${this.describeBindings(toBindings, ctx.isMac)}`,
      ],
      confirmText: `Use ${fromVaultName} binding`,
      onConfirm: async () => {
        const actions = this.plugin
          .getSyncEngine()
          .buildHotkeyCommandActions(
            this.plugin.getFleetState(),
            row.commandId,
            fromVaultPath,
            [vault.config.path],
            "overwrite"
          );
        await this.runHotkeyActions(
          actions,
          () => `Updated hotkey in ${vault.config.name}.`,
          `${vault.config.name} already matches ${fromVaultName}.`
        );
      },
    }));
  }

  private renderHotkeyCell(
    tr: HTMLElement,
    row: HotkeyMatrixRow,
    v: DiscoveredVaultStatus,
    snapshot: FleetSnapshot,
    ctx: { sourcePath: string; sourceName: string; isMac: boolean }
  ): void {
    const { sourcePath, sourceName, isMac } = ctx;
    const td = tr.createEl("td", { cls: "vfs-status-cell vfs-hotkey-cell" });
    const cell = row.byVault[v.config.path];
    const isSource = v.config.path === sourcePath;
    const srcBindings = cellBindings(row.byVault[sourcePath]);
    const tgtBindings = cellBindings(cell);
    const vName = v.config.name;
    const engine = this.plugin.getSyncEngine();

    // Collisions: existing in-vault clashes plus clashes the source chord would create here.
    const collisions = new Set<string>(cell?.chordCollisions || []);
    const wouldReceiveSource =
      !isSource && srcBindings !== null && !bindingsEqual(srcBindings, tgtBindings);
    if (wouldReceiveSource && srcBindings.length > 0) {
      for (const id of findChordCollisions(
        snapshot.hotkeyChordIndexByVault[v.config.path],
        srcBindings,
        row.commandId
      )) {
        collisions.add(id);
      }
    }
    const collisionList = Array.from(collisions).sort();
    const collisionText =
      collisionList.length > 0
        ? ` Chord collision in ${vName} with: ${collisionList.join(", ")}.`
        : "";
    const pluginMissing = Boolean(cell && !cell.pluginInstalled && row.ownerPluginId);
    const pluginText = pluginMissing
      ? ` ${row.ownerPluginId ?? "Owner plugin"} is not installed in ${vName}.`
      : "";

    const addFlags = (host: HTMLElement): void => {
      if (pluginMissing && wouldReceiveSource) {
        host.createSpan({ cls: "vfs-hk-flag is-warn", text: "⚠" });
      }
      if (collisionList.length > 0) {
        host.createSpan({ cls: "vfs-hk-flag is-collision", text: "⚡" });
      }
    };

    const pushHere = (mode: "push-missing" | "overwrite"): void => {
      void (async () => {
        const actions = engine.buildHotkeyCommandActions(
          this.plugin.getFleetState(),
          row.commandId,
          sourcePath,
          [v.config.path],
          mode
        );
        await this.runHotkeyActions(
          actions,
          () => `Pushed hotkey from ${sourceName} to ${vName}.`,
          `${vName} already matches ${sourceName}.`
        );
      })();
    };

    const pullIntoSource = (): void => {
      void (async () => {
        const actions = engine.buildHotkeyCommandActions(
          this.plugin.getFleetState(),
          row.commandId,
          v.config.path,
          [sourcePath],
          "push-missing"
        );
        await this.runHotkeyActions(
          actions,
          () => `Pulled hotkey from ${vName} into ${sourceName}.`,
          `${sourceName} already has a binding for this command.`
        );
      })();
    };

    if (isSource) {
      const span = td.createSpan({
        cls:
          tgtBindings === null
            ? "vfs-hk-cell is-unset"
            : tgtBindings.length === 0
            ? "vfs-cell-pill is-unbound"
            : "vfs-hk-cell is-source",
      });
      this.renderKeycaps(span, tgtBindings, isMac);
      addFlags(span);
      setTip(
        span,
        tgtBindings === null
          ? `No custom binding in ${sourceName} (source). Obsidian's default applies.`
          : `Source binding in ${sourceName}: ${this.describeBindings(tgtBindings, isMac)}.${collisionText}`
      );
    } else if (srcBindings === null) {
      if (tgtBindings === null) {
        const span = td.createSpan({ cls: "vfs-hk-cell is-unset" });
        this.renderKeycaps(span, null, isMac);
        setTip(span, `No custom binding in ${vName}`);
      } else {
        const btn = td.createEl("button", {
          cls:
            tgtBindings.length === 0
              ? "vfs-cell-pill is-unbound"
              : "vfs-cell-pill is-neutral",
        });
        this.renderKeycaps(btn, tgtBindings, isMac);
        addFlags(btn);
        setTip(
          btn,
          `${vName}: ${this.describeBindings(tgtBindings, isMac)}. Click to pull into ${sourceName}.${collisionText}`
        );
        btn.addEventListener("click", pullIntoSource);
      }
    } else if (tgtBindings === null) {
      const btn = td.createEl("button", { cls: "vfs-cell-pill is-missing" });
      btn.createSpan({ cls: "vfs-hk-plus", text: "+" });
      this.renderKeycaps(btn, srcBindings, isMac);
      addFlags(btn);
      setTip(
        btn,
        `Push ${this.describeBindings(srcBindings, isMac)} from ${sourceName} to ${vName} only.${pluginText}${collisionText}`
      );
      btn.addEventListener("click", () => pushHere("push-missing"));
    } else if (bindingsEqual(srcBindings, tgtBindings)) {
      const span = td.createSpan({ cls: "vfs-cell-pill is-ok" });
      if (tgtBindings.length === 0) {
        span.createSpan({ text: "✓" });
      }
      this.renderKeycaps(span, tgtBindings, isMac);
      addFlags(span);
      setTip(span, `${vName} matches ${sourceName}.${collisionText}`);
    } else {
      const btn = td.createEl("button", { cls: "vfs-cell-pill is-outdated" });
      btn.createSpan({ text: "⚠" });
      this.renderKeycaps(btn, tgtBindings, isMac);
      addFlags(btn);
      setTip(
        btn,
        `Source: ${this.describeBindings(srcBindings, isMac)} · Target: ${this.describeBindings(
          tgtBindings,
          isMac
        )}. Click to overwrite ${vName} with the ${sourceName} binding.${pluginText}${collisionText}`
      );
      btn.addEventListener("click", () =>
        this.confirmOverwriteHotkey(row, v, sourcePath, sourceName, ctx)
      );
    }

    // Shift-click: remove this vault's custom binding (capture phase so it wins over cell buttons).
    td.addEventListener(
      "click",
      (evt: MouseEvent) => {
        if (!evt.shiftKey || tgtBindings === null) return;
        evt.preventDefault();
        evt.stopPropagation();
        this.confirmRemoveHotkey(row, v, ctx);
      },
      { capture: true }
    );

    td.addEventListener("contextmenu", (evt: MouseEvent) => {
      evt.preventDefault();
      const menu = new Menu();
      if (!isSource && srcBindings !== null && !bindingsEqual(srcBindings, tgtBindings)) {
        menu.addItem((item) =>
          item
            .setTitle(`Use ${sourceName} binding here`)
            .setIcon("arrow-right")
            .onClick(() => {
              if (tgtBindings === null) {
                pushHere("push-missing");
              } else {
                this.confirmOverwriteHotkey(row, v, sourcePath, sourceName, ctx);
              }
            })
        );
      }
      if (!isSource && tgtBindings !== null && !bindingsEqual(srcBindings, tgtBindings)) {
        menu.addItem((item) =>
          item
            .setTitle(`Copy this binding into ${sourceName}`)
            .setIcon("arrow-left")
            .onClick(() => {
              const sourceStatus = snapshot.vaults.find(
                (sv) => sv.config.path === sourcePath
              );
              if (srcBindings === null) {
                pullIntoSource();
              } else if (sourceStatus) {
                this.confirmOverwriteHotkey(row, sourceStatus, v.config.path, vName, ctx);
              }
            })
        );
      }
      if (tgtBindings !== null) {
        menu.addItem((item) =>
          item
            .setTitle(`Remove from ${vName}`)
            .setIcon("trash-2")
            .onClick(() => this.confirmRemoveHotkey(row, v, ctx))
        );
      }
      menu.addItem((item) =>
        item
          .setTitle("Copy command ID")
          .setIcon("copy")
          .onClick(() => {
            void copyTextInHostWindow(td, row.commandId).then((ok) => {
              if (ok) {
                showWindowAwareNotice(td.ownerDocument, `Copied ${row.commandId}`);
              } else {
                showWindowAwareNotice(td.ownerDocument, "Clipboard is unavailable.");
              }
            });
          })
      );
      menu.showAtMouseEvent(evt);
    });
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
      this.openHostModal(
        new AddVaultModal(this.app, async (rawPath, customName) => {
          const res = this.plugin
            .getRegistry()
            .addManualVault(state, rawPath, customName);
          if (res.ok) {
            await this.plugin.saveFleetState();
            this.render();
          }
          return res;
        }),
        addBtn
      );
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

    const sourceName =
      snapshot.vaults.find((v) => v.config.path === this.selectedSourceVaultPath)
        ?.config.name || "source";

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
        attr: { "aria-label": "Edit vault display name", "data-tooltip-position": "top" },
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

      const isMissing = !v.exists || !v.hasObsidianDir;
      const effPolicy = resolveEffectiveVaultPolicy(state, v.config);
      const roleLabels: Record<VaultRoleProfile, string> = {
        full: "Full",
        lite: "Lite",
        reference: "Reference",
        custom: "Custom",
      };
      const badges = cardTop.createDiv({ cls: "vfs-btn-row" });
      if (isMissing) {
        badges.createSpan({ cls: "vfs-badge vfs-badge-warn", text: "Not found on disk" });
      } else if (v.isCurrentVault) {
        badges.createSpan({ cls: "vfs-badge vfs-badge-ok", text: "Current" });
      } else if (v.isOpenInObsidian) {
        badges.createSpan({ cls: "vfs-badge vfs-badge-warn", text: "Open window" });
      }
      const roleDescriptions: Record<VaultRoleProfile, string> = {
        full: "Full workstation role preset — broad suite access.",
        lite: "Lite reading role preset — focused reading and citation tools.",
        reference: "Reference archive role preset — minimal drafting/reference stack.",
        custom: "Custom role preset — tailored exclusion rules.",
      };
      const roleBadge = badges.createSpan({
        cls: "vfs-badge vfs-role-badge",
        text: roleLabels[v.config.profile] || "Custom",
      });
      setTip(roleBadge, roleDescriptions[v.config.profile] || roleDescriptions.custom);
      if (v.config.isolatedVault) {
        badges.createSpan({
          cls: "vfs-badge vfs-isolated-badge",
          text: "Isolated",
        });
      }
      if (state.autoSync?.enabled && !isMissing) {
        const autoIncluded =
          v.config.enabledInFleet &&
          !v.config.excludeFromAutoSync &&
          !v.config.isolatedVault;
        badges.createSpan({
          cls: autoIncluded
            ? "vfs-badge vfs-badge-autosync"
            : "vfs-badge vfs-badge-muted",
          text: autoIncluded ? "Auto-sync" : "No auto-sync",
        });
      }

      card.createDiv({ cls: "vfs-vault-path", text: v.config.path });
      card.createDiv({
        cls: "vfs-muted",
        text: isMissing
          ? "Folder not found on disk (renamed, moved, or unmounted). Excluded from sync."
          : `${v.enabledPluginCount} enabled / ${v.installedPluginCount} installed plugins · ${v.snippetCount} snippet(s)`,
      });

      const cardActions = card.createDiv({ cls: "vfs-vault-card-actions" });

      createAvionicsRockerSwitch(cardActions, {
        cls: "vfs-fleet-rocker",
        compact: true,
        label: isMissing ? "Missing on disk" : "Active in fleet",
        value: !isMissing && v.config.enabledInFleet,
        onLabel: "ON",
        offLabel: isMissing ? "MISSING" : "PAUSED",
        disabled: v.isCurrentVault || isMissing,
        onChange: (next) => {
          void (async () => {
            v.config.enabledInFleet = next;
            await this.plugin.saveFleetState();
            this.render();
          })();
        },
      });

      const rightBtns = cardActions.createDiv({ cls: "vfs-btn-row" });
      if (!isMissing && v.config.path !== this.selectedSourceVaultPath) {
        const matchBtn = rightBtns.createEl("button", {
          cls: "vfs-mini-btn",
          text: `Match ${sourceName}…`,
        });
        setTip(
          matchBtn,
          `Preview making ${v.config.name} match ${sourceName} (same plugins, snippets, themes, core toggles, and hotkeys). You can switch to safe "Add & update" mode inside the preview. Nothing is written until you confirm.`
        );
        matchBtn.addEventListener("click", () => {
          this.plugin.openSyncPreview(this.selectedSourceVaultPath, {
            targets: [v.config.path],
            mode: "mirror",
            onAfterSync: () => this.render(),
          });
        });
      }

      const exclLabel =
        effPolicy.inheritedCount > 0
          ? `Exclusions (${effPolicy.vaultOnlyCount} +${effPolicy.inheritedCount} inh.)`
          : `Exclusions (${effPolicy.vaultOnlyCount})`;

      const exclBtn = rightBtns.createEl("button", {
        cls: "vfs-mini-btn",
        text: exclLabel,
      });
      setTip(
        exclBtn,
        `${effPolicy.vaultOnlyCount} vault-specific exclusion(s) and ${effPolicy.inheritedCount} inherited from global/role policy.`
      );
      exclBtn.addEventListener("click", () => {
        this.openHostModal(
          new VaultExclusionsModal(this.app, v.config, snapshot, async () => {
            await this.plugin.saveFleetState();
            this.render();
          }),
          exclBtn
        );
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

    const backups = this.plugin
      .getSyncEngine()
      .listVaultBackups(this.selectedBackupVaultPath);
    const maxBackups = Math.max(1, state.maxBackupsPerVault || 10);
    const selectedBkVaultName =
      snapshot.vaults.find((v) => v.config.path === this.selectedBackupVaultPath)
        ?.config.name || "this vault";

    const bkHeader = container.createDiv({
      cls: "vfs-preview-toolbar vfs-mt-18",
    });
    const bkTitleWrap = bkHeader.createDiv({ cls: "vfs-btn-row" });
    bkTitleWrap.createEl("h3", {
      cls: "vfs-section-heading",
      text: "Rollback snapshots",
    });
    const bkCountBadge = bkTitleWrap.createSpan({
      cls: "vfs-badge",
      text: `${backups.length} / ${maxBackups} kept`,
    });
    setTip(
      bkCountBadge,
      `Snapshots rotate automatically at ${maxBackups} per vault (configurable in Settings → Vault Fleet Sync).`,
      "top"
    );

    const bkControls = bkHeader.createDiv({ cls: "vfs-btn-row" });
    createAvionicsSelect(bkControls, {
      app: this.app,
      cls: "vfs-avio-select",
      compact: true,
      kicker: "VAULT",
      heading: "ROLLBACK SNAPSHOTS VAULT",
      ariaLabel: "Select vault for rollback snapshots",
      value: this.selectedBackupVaultPath,
      options: snapshot.vaults.map((v) => ({
        value: v.config.path,
        label: v.config.name,
        badge: v.isCurrentVault ? "CURRENT" : undefined,
      })),
      onChange: (val) => {
        this.selectedBackupVaultPath = val;
        this.render();
      },
    });

    if (backups.length > 0) {
      const clearAllBtn = bkControls.createEl("button", {
        cls: "vfs-mini-btn vfs-btn-danger",
        text: `Clear all (${backups.length})`,
      });
      setTip(
        clearAllBtn,
        `Delete all ${backups.length} saved rollback snapshot(s) for ${selectedBkVaultName}`,
        "top"
      );
      clearAllBtn.addEventListener("click", () => {
        const vaultPath = this.selectedBackupVaultPath;
        this.openHostModal(new ConfirmActionModal(this.app, {
          title: `Clear all rollback snapshots for ${selectedBkVaultName}?`,
          lines: [
            `This permanently deletes all ${backups.length} saved pre-sync snapshot(s) in ${selectedBkVaultName}'s ${this.app.vault.configDir}/.vault-fleet-backups folder.`,
            "Your active plugins, snippets, themes, and notes are not modified.",
          ],
          confirmText: `Delete ${backups.length} snapshot(s)`,
          danger: true,
          onConfirm: () => {
            try {
              const removed = this.plugin
                .getSyncEngine()
                .clearVaultBackups(vaultPath);
              new Notice(
                `Deleted ${removed} rollback snapshot(s) for ${selectedBkVaultName}.`
              );
            } catch (err) {
              this.noticeError("Could not clear snapshots", err);
            }
            this.render();
          },
        }));
      });
    }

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
        const rowActs = row.createDiv({ cls: "vfs-btn-row" });
        const restoreBtn = rowActs.createEl("button", {
          cls: "vfs-mini-btn",
          text: "Restore snapshot",
        });
        restoreBtn.addEventListener("click", () => {
          const vaultPath = this.selectedBackupVaultPath;
          this.openHostModal(new ConfirmActionModal(this.app, {
            title: `Restore snapshot in ${bk.targetVaultName}?`,
            lines: [
              `${new Date(bk.createdAt).toLocaleString()}: ${bk.summary}`,
              `${bk.entries.length} tracked path(s) will be reverted to their pre-sync state. Items that did not exist before that sync are removed.`,
            ],
            confirmText: "Restore snapshot",
            danger: true,
            footnote: "Only the files recorded in this snapshot are touched.",
            onConfirm: async () => {
              try {
                this.plugin.getSyncEngine().restoreVaultBackup(vaultPath, bk.backupId);
                if (vaultPath === this.plugin.getCurrentVaultPath()) {
                  await this.plugin.reloadCurrentVaultHotkeys();
                }
                new Notice(`Restored snapshot ${bk.backupId} for ${bk.targetVaultName}.`);
              } catch (err) {
                this.noticeError("Snapshot restore failed", err);
              }
              this.render();
            },
          }));
        });

        const deleteBtn = rowActs.createEl("button", {
          cls: "vfs-mini-btn vfs-btn-danger",
          text: "Delete",
        });
        setTip(deleteBtn, "Permanently delete this rollback snapshot", "top");
        deleteBtn.addEventListener("click", () => {
          const vaultPath = this.selectedBackupVaultPath;
          this.openHostModal(new ConfirmActionModal(this.app, {
            title: `Delete rollback snapshot in ${bk.targetVaultName}?`,
            lines: [
              `${new Date(bk.createdAt).toLocaleString()} — ${bk.summary}`,
              "This permanently removes this snapshot folder. Your active vault files are not touched.",
            ],
            confirmText: "Delete snapshot",
            danger: true,
            onConfirm: () => {
              try {
                this.plugin
                  .getSyncEngine()
                  .deleteVaultBackup(vaultPath, bk.backupId);
                new Notice(`Deleted snapshot ${bk.backupId}.`);
              } catch (err) {
                this.noticeError("Could not delete snapshot", err);
              }
              this.render();
            },
          }));
        });
      }
    }
  }

  private parseCommaIds(raw: string): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const part of raw.split(",")) {
      const trimmed = part.trim();
      if (!trimmed || seen.has(trimmed)) continue;
      seen.add(trimmed);
      out.push(trimmed);
    }
    return out;
  }

  private openBlueprintPreviewModal(
    blueprint: FleetProfileBlueprint,
    targetVault: DiscoveredVaultStatus
  ): void {
    const state = this.plugin.getFleetState();
    const sourcePath = this.selectedSourceVaultPath;
    const plan = planBlueprintApply(
      blueprint,
      targetVault.config.path,
      targetVault.config,
      state,
      {
        configDirName: targetVault.configDirName || this.app.vault.configDir,
        sourceVaultPathForPluginInstall: sourcePath,
        applySuiteConfig: true,
      }
    );

    const lines: string[] = [
      `Blueprint: ${blueprint.name} (${blueprint.format})`,
      `Target vault: ${targetVault.config.name}`,
    ];
    if (plan.isolatedBlocked) {
      lines.push(
        "Blocked: this vault is marked isolated. Turn off isolation in the inheritance table below to allow blueprint writes."
      );
    } else {
      lines.push(`Plugins to enable/install: ${plan.pluginsToEnable.length}${plan.pluginsToEnable.length ? ` (${plan.pluginsToEnable.slice(0, 6).join(", ")})` : ""}`);
      if (plan.pluginsMissingLocally.length > 0) {
        lines.push(`Not installed locally (skipped): ${plan.pluginsMissingLocally.join(", ")}`);
      }
      lines.push(`CSS snippets to write: ${plan.snippetsToWrite.length}`);
      lines.push(`Core plugin toggles to change: ${plan.corePluginChanges.length}`);
      lines.push(`Additive hotkeys to add: ${plan.hotkeyChanges.length}`);
      lines.push(
        `Suite config channels to merge: ${plan.suiteChannelsToMerge.length > 0 ? plan.suiteChannelsToMerge.join(", ") : "none"}`
      );
      if (plan.skippedExcluded.length > 0) {
        lines.push(`Skipped by policy exclusions: ${plan.skippedExcluded.length}`);
      }
    }

    this.openHostModal(new ConfirmActionModal(this.app, {
      title: plan.isolatedBlocked
        ? `Blueprint blocked for ${targetVault.config.name}`
        : `Apply blueprint to ${targetVault.config.name}?`,
      lines,
      confirmText: plan.isolatedBlocked ? "OK" : "Apply blueprint",
      footnote: plan.isolatedBlocked
        ? "No files were modified."
        : "A rollback snapshot of plugin/appearance/core/hotkey configs and touched suite data.json files is saved before writing.",
      onConfirm: () => {
        if (plan.isolatedBlocked) return;
        const res = applyBlueprintToVault(
          blueprint,
          targetVault.config.path,
          targetVault.config,
          this.plugin.getFleetState(),
          this.plugin.getSyncEngine(),
          {
            configDirName: targetVault.configDirName || this.app.vault.configDir,
            sourceVaultPathForPluginInstall: sourcePath,
            applySuiteConfig: true,
          }
        );
        if (res.warnings.length > 0) {
          new Notice(`Vault Fleet Sync: ${res.warnings[0]}`, 7000);
        } else {
          new Notice(
            `Vault Fleet Sync: Applied ${res.appliedCount} blueprint change(s) to ${targetVault.config.name} (rollback snapshot saved).`,
            6000
          );
        }
        this.render();
      },
    }));
  }

  private renderSuiteCompanionCatalog(
    container: HTMLElement,
    activeVaults: DiscoveredVaultStatus[]
  ): void {
    const appAny = this.app as unknown as {
      plugins?: { manifests?: Record<string, unknown>; plugins?: Record<string, unknown> };
    };
    const manifests = appAny.plugins?.manifests || {};
    const enabled = appAny.plugins?.plugins || {};
    const obsidianRepos = [
      { id: "taxonomy-zotero-sync", layer: "L0", name: "Zotero Desk & Library Sentinel", slug: "Asstrole/obsidian-taxonomy-zotero-sync" },
      { id: "taxonomy-notetaker", layer: "L1", name: "Taxonomy Note-Taker", slug: "Asstrole/obsidian-taxonomy-notetaker" },
      { id: "qualitative-studio", layer: "L1.5", name: "Qualitative Studio", slug: "Asstrole/obsidian-qualitative-studio" },
      { id: "taxonomy-pdf-triage", layer: "L2", name: "Taxonomy Triage", slug: "Asstrole/obsidian-taxonomy-triage" },
      { id: "taxonomy-constellation", layer: "L3", name: "Taxonomy Constellation", slug: "Asstrole/obsidian-taxonomy-constellation" },
      { id: "evidence-loom", layer: "L3.5", name: "Evidence Loom", slug: "Asstrole/obsidian-evidence-loom" },
      { id: "citation-provenance", layer: "L4", name: "Citation Provenance", slug: "Asstrole/obsidian-citation-provenance" },
      { id: "atelier-organon", layer: "L5", name: "Atelier Organon", slug: "Asstrole/obsidian-atelier-organon" },
      { id: "vault-fleet-sync", layer: "L5", name: "Vault Fleet Sync", slug: "Asstrole/obsidian-vault-fleet-sync" },
    ];
    const zoteroRepos = [
      { layer: "L0", name: "Library Sentinel for Zotero", slug: "Asstrole/zotero-library-sentinel" },
      { layer: "L1", name: "Taxonomy Note-Taker for Zotero", slug: "Asstrole/zotero-taxonomy-notetaker" },
      { layer: "L1.5", name: "Qualitative Studio for Zotero", slug: "Asstrole/zotero-qualitative-studio" },
      { layer: "L2", name: "Taxonomy Triage for Zotero", slug: "Asstrole/zotero-taxonomy-triage" },
      { layer: "L3", name: "Taxonomy Constellation for Zotero", slug: "Asstrole/zotero-taxonomy-constellation" },
      { layer: "L3.5", name: "Evidence Loom for Zotero", slug: "Asstrole/zotero-evidence-loom" },
      { layer: "L4", name: "Citation Provenance for Zotero", slug: "Asstrole/zotero-citation-provenance" },
      { layer: "L5", name: "Atelier Organon for Zotero", slug: "Asstrole/zotero-atelier-organon" },
    ];
    const missingObs = obsidianRepos.filter((r) => !manifests[r.id] && !enabled[r.id]);
    const installedObsCount = obsidianRepos.length - missingObs.length;

    const details = container.createEl("details", {
      cls: "vfs-suite-catalog-drawer",
    });
    if (activeVaults.length <= 1 || missingObs.length > 0) details.open = true;
    const summary = details.createEl("summary", {
      cls: "vfs-suite-catalog-summary aa-clickable",
    });
    const sumLeft = summary.createDiv({ cls: "vfs-suite-catalog-sum-left" });
    sumLeft.createSpan({
      cls: "vfs-suite-catalog-kicker",
      text: "Suite companion catalog",
    });
    sumLeft.createSpan({
      cls: "vfs-suite-catalog-sub",
      text: "BRAT & GitHub releases",
    });
    const sumRight = summary.createDiv({ cls: "vfs-suite-catalog-sum-pills" });
    sumRight.createSpan({
      cls: `vfs-catalog-stat-pill ${
        missingObs.length === 0 ? "is-ok" : "is-warn"
      }`,
      text: `${installedObsCount}/${obsidianRepos.length} Obsidian`,
    });
    sumRight.createSpan({
      cls: "vfs-catalog-stat-pill is-zotero",
      text: `${zoteroRepos.length} Zotero .xpi`,
    });
    sumRight.createSpan({
      cls: "vfs-catalog-stat-pill is-mcp",
      text: "1 Python MCP",
    });

    const bodyWrap = details.createDiv({ cls: "vfs-suite-catalog-body" });
    const note = bodyWrap.createDiv({ cls: "vfs-muted" });
    note.setText(
      activeVaults.length <= 1
        ? "Install companions into this vault via BRAT (beta) or GitHub Releases, then add secondary vaults in the Vaults tab to replicate across your fleet. Offline catalog — zero background network calls."
        : "Install any missing Aporia Atelier companions via BRAT or GitHub Releases, then replicate them across your active vaults with Sync from source. Offline catalog — zero background network calls."
    );

    if (missingObs.length > 0) {
      const bulkRow = bodyWrap.createDiv({ cls: "vfs-btn-row" });
      const copyAllBtn = bulkRow.createEl("button", {
        type: "button",
        cls: "vfs-mini-btn",
        text: `Copy missing BRAT slugs (${missingObs.length})`,
      });
      copyAllBtn.addEventListener("click", () => {
        const text = missingObs.map((r) => r.slug).join("\n");
        void copyTextInHostWindow(copyAllBtn, text);
        showWindowAwareNotice(
          copyAllBtn.ownerDocument,
          `Copied ${missingObs.length} BRAT slug(s) to clipboard.`,
          3200
        );
      });
    }

    const layerToneClass = (layer: string): string => {
      if (layer === "L0") return "is-l0";
      if (layer === "L1") return "is-l1";
      if (layer === "L1.5") return "is-l15";
      if (layer === "L2") return "is-l2";
      if (layer === "L3") return "is-l3";
      if (layer === "L3.5") return "is-l35";
      if (layer === "L4") return "is-l4";
      return "is-l5";
    };

    const list = bodyWrap.createDiv({ cls: "vfs-catalog-list" });
    for (const r of obsidianRepos) {
      const isInstalled = Boolean(manifests[r.id] || enabled[r.id]);
      const row = list.createDiv({ cls: "vfs-catalog-row" });
      row.createSpan({
        cls: `vfs-catalog-layer ${layerToneClass(r.layer)}`,
        text: `${r.layer} · Obsidian`,
      });
      const descWrap = row.createDiv({ cls: "vfs-catalog-row-main" });
      descWrap.createSpan({ cls: "vfs-catalog-name", text: r.name });
      descWrap.createSpan({ cls: "vfs-catalog-slug", text: r.slug });
      row.createSpan({
        cls: `vfs-catalog-state ${isInstalled ? "is-ok" : "is-missing"}`,
        text: isInstalled ? "Installed" : "Missing",
      });
      const copyBtn = row.createEl("button", {
        type: "button",
        cls: "vfs-mini-btn",
        text: "Copy BRAT slug",
      });
      copyBtn.addEventListener("click", () => {
        void copyTextInHostWindow(copyBtn, r.slug);
        showWindowAwareNotice(
          copyBtn.ownerDocument,
          `Copied BRAT slug: ${r.slug}`,
          2600
        );
      });
      const relA = row.createEl("a", {
        cls: "vfs-mini-btn",
        text: "Release ↗",
        attr: {
          href: `https://github.com/${r.slug}/releases/latest`,
          target: "_blank",
          rel: "noopener noreferrer",
        },
      });
      relA.setAttribute(
        "aria-label",
        `Open latest GitHub release for ${r.name}`
      );
    }
    for (const z of zoteroRepos) {
      const row = list.createDiv({ cls: "vfs-catalog-row" });
      row.createSpan({
        cls: `vfs-catalog-layer ${layerToneClass(z.layer)}`,
        text: `${z.layer} · Zotero`,
      });
      const descWrap = row.createDiv({ cls: "vfs-catalog-row-main" });
      descWrap.createSpan({ cls: "vfs-catalog-name", text: z.name });
      descWrap.createSpan({ cls: "vfs-catalog-slug", text: z.slug });
      const relA = row.createEl("a", {
        cls: "vfs-mini-btn",
        text: "⬇ .xpi release ↗",
        attr: {
          href: `https://github.com/${z.slug}/releases/latest`,
          target: "_blank",
          rel: "noopener noreferrer",
        },
      });
      relA.setAttribute(
        "aria-label",
        `Download Zotero .xpi release for ${z.name}`
      );
    }
    const mcpRow = list.createDiv({ cls: "vfs-catalog-row" });
    mcpRow.createSpan({
      cls: "vfs-catalog-layer is-l5",
      text: "L5 · MCP",
    });
    const mcpDesc = mcpRow.createDiv({ cls: "vfs-catalog-row-main" });
    mcpDesc.createSpan({
      cls: "vfs-catalog-name",
      text: "Aporia Atelier MCP Server",
    });
    mcpDesc.createSpan({
      cls: "vfs-catalog-slug",
      text: "Asstrole/aporia-atelier-mcp",
    });
    mcpRow.createEl("a", {
      cls: "vfs-mini-btn",
      text: "GitHub ↗",
      attr: {
        href: "https://github.com/Asstrole/aporia-atelier-mcp",
        target: "_blank",
        rel: "noopener noreferrer",
      },
    });
  }

  private renderSuiteAndBlueprintsTab(
    container: HTMLElement,
    snapshot: FleetSnapshot,
    activeVaults: DiscoveredVaultStatus[]
  ): void {
    const state = this.plugin.getFleetState();
    const existingVaults = snapshot.vaults.filter((v) => v.exists && v.hasObsidianDir);
    const sourceVault =
      existingVaults.find((v) => v.config.path === this.selectedSourceVaultPath) ||
      existingVaults[0];
    if (
      !this.blueprintTargetVaultPath ||
      !existingVaults.some((v) => v.config.path === this.blueprintTargetVaultPath)
    ) {
      this.blueprintTargetVaultPath = snapshot.currentVaultPath;
    }
    const uiTheme = container.ownerDocument.body.classList.contains("theme-light")
      ? "light"
      : "dark";

    // ── Section 1: Aporia Atelier Suite Sync Command Deck ───────────────────
    const suiteDeck = container.createDiv({ cls: "vfs-suite-command-deck" });
    const suiteHead = suiteDeck.createDiv({ cls: "vfs-suite-command-top" });
    const suiteTitleGroup = suiteHead.createDiv({
      cls: "vfs-suite-heading-group",
    });
    const suiteOrbBtn = suiteTitleGroup.createEl("button", {
      type: "button",
      cls: "vfs-suite-heading-orb",
    });
    setTip(
      suiteOrbBtn,
      "Aporia Atelier Suite · Click to open Command Center",
      "top"
    );
    appendSafeSvg(suiteOrbBtn, renderAporiaAtelierOrbSVG(34));
    suiteOrbBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const appAny = this.app as unknown as {
        plugins?: { plugins?: Record<string, Record<string, unknown>> };
        commands?: {
          commands?: Record<string, unknown>;
          executeCommandById?: (id: string) => void;
        };
      };
      const ccPlugin = appAny.plugins?.plugins?.["taxonomy-pdf-triage"];
      if (ccPlugin && typeof ccPlugin.activateCommandCenterView === "function") {
        (ccPlugin.activateCommandCenterView as (tab?: string) => void)("cockpit");
        return;
      }
      if (appAny.commands?.commands?.["taxonomy-pdf-triage:open-command-center"]) {
        appAny.commands.executeCommandById?.(
          "taxonomy-pdf-triage:open-command-center"
        );
        return;
      }
      appAny.commands?.executeCommandById?.("vault-fleet-sync:open-fleet-guide");
    });
    const suiteHeadingStack = suiteTitleGroup.createDiv({
      cls: "vfs-suite-heading-stack",
    });
    const suiteHeadingLine = suiteHeadingStack.createDiv({
      cls: "vfs-suite-heading-line",
    });
    suiteHeadingLine.createEl("h3", {
      cls: "vfs-section-heading vfs-suite-deck-title",
      text: "Aporia Atelier suite sync",
    });
    suiteHeadingLine.createSpan({
      cls: "vfs-suite-deck-kicker",
      text: `${SUITE_ASSET_CHANNELS.length} whitelisted channels`,
    });

    const suitePreviewBtn = suiteHead.createEl("button", {
      cls: "mod-cta",
      text: `Preview & sync from ${sourceVault?.config.name || "source"}…`,
    });
    suitePreviewBtn.disabled =
      !sourceVault || this.selectedSuiteChannels.size === 0;

    const guardRow = suiteDeck.createDiv({ cls: "vfs-suite-guard-strip" });
    const guardPills = guardRow.createDiv({ cls: "vfs-suite-guard-pills" });
    guardPills.createSpan({
      cls: "vfs-guard-pill is-safe",
      text: `✓ ${SUITE_ASSET_CHANNELS.length} portable channels`,
    });
    guardPills.createSpan({
      cls: "vfs-guard-pill is-shield",
      text: "⊘ Zero API keys or caches",
    });
    guardPills.createSpan({
      cls: "vfs-guard-pill is-rollback",
      text: "↺ Pre-write rollback snapshot",
    });
    guardRow.createDiv({
      cls: "vfs-suite-guard-copy",
      text: "Broadcasts only whitelisted Aporia Atelier schemas across active vaults — API keys, run ledgers, and local Zotero annotation caches stay strictly excluded.",
    });

    this.renderSuiteCompanionCatalog(container, activeVaults);

    const isChronIsolated =
      state.syncCategories.isolateStudyChroniclesPerVault !== false;
    const chronIsoRow = container.createDiv({
      cls: `vfs-chronicle-shield-card ${
        isChronIsolated ? "is-isolated" : "is-mirrored"
      }`,
    });
    const chronLeft = chronIsoRow.createDiv({
      cls: "vfs-chronicle-shield-left",
    });
    const shieldIconHost = chronLeft.createDiv({
      cls: "vfs-chronicle-shield-icon",
    });
    appendSafeSvg(
      shieldIconHost,
      renderChronicleIsolationShieldSVG(isChronIsolated, uiTheme)
    );
    const chronIsoCopy = chronLeft.createDiv({
      cls: "vfs-chronicle-shield-copy",
    });
    const chronHeadLine = chronIsoCopy.createDiv({
      cls: "vfs-chronicle-shield-head",
    });
    chronHeadLine.createSpan({
      cls: "vfs-chronicle-shield-kicker",
      text: "Per-vault Study Chronicle isolation",
    });
    chronHeadLine.createSpan({
      cls: `vfs-chronicle-shield-badge ${
        isChronIsolated ? "is-on" : "is-off"
      }`,
      text: isChronIsolated ? "Active · default" : "Off · mirroring",
    });
    chronIsoCopy.createDiv({
      cls: "vfs-chronicle-shield-desc",
      text: "Keeps each vault's active Study Chronicle and run history (chronicle-history.json) independent across research vaults, even when syncing plugins or data.json.",
    });
    createAvionicsRockerSwitch(chronIsoRow, {
      cls: "vfs-chronicle-rocker",
      label: "Isolate per vault",
      value: isChronIsolated,
      onLabel: "ON",
      offLabel: "OFF",
      tip: "Isolate each vault's active Study Chronicle and run history (chronicle-history.json)",
      onChange: (next) => {
        state.syncCategories.isolateStudyChroniclesPerVault = next;
        void this.plugin.saveFleetState().then(() => this.render());
      },
    });

    const suiteRows = scanFleetSuiteAssets(
      existingVaults,
      this.app.vault.configDir,
      state.customSecretPatterns || []
    );

    const suiteWrap = this.createTableWrap(container, "vfs-suite-table-wrap");
    const suiteTable = suiteWrap.createEl("table", { cls: "vfs-table vfs-suite-table" });
    const sThead = suiteTable.createEl("thead").createEl("tr");
    sThead.createEl("th", { text: "Channel" });
    sThead.createEl("th", { text: "Status" });
    for (const v of existingVaults) {
      const th = sThead.createEl("th", { cls: "vfs-col-vault" });
      th.createDiv({
        cls: "vfs-col-vault-name",
        text: v.config.path === sourceVault?.config.path ? `◆ ${v.config.name}` : v.config.name,
      });
      th.createDiv({
        cls: "vfs-col-vault-sub",
        text: v.config.isolatedVault
          ? "Isolated"
          : v.config.enabledInFleet
          ? "Active"
          : "Paused",
      });
    }

    const sTbody = suiteTable.createEl("tbody");
    for (const row of suiteRows) {
      const tr = sTbody.createEl("tr");
      const tdCh = tr.createEl("td", { cls: "vfs-suite-ch-cell" });
      createAvionicsRockerSwitch(tdCh, {
        cls: "vfs-suite-ch-rocker",
        compact: true,
        label: row.label,
        value: this.selectedSuiteChannels.has(row.channelId),
        onLabel: "ON",
        offLabel: "OFF",
        onChange: (next) => {
          if (next) this.selectedSuiteChannels.add(row.channelId);
          else this.selectedSuiteChannels.delete(row.channelId);
          suitePreviewBtn.disabled = !sourceVault || this.selectedSuiteChannels.size === 0;
        },
      });
      tdCh.createDiv({ cls: "vfs-suite-ch-desc", text: row.description });

      const tdStatus = tr.createEl("td", { cls: "vfs-status-cell" });
      tdStatus.createSpan({
        cls: row.hasDrift ? "vfs-badge vfs-badge-warn" : "vfs-badge vfs-badge-ok",
        text: row.hasDrift ? "Drift" : "In sync",
      });

      for (const v of existingVaults) {
        const td = tr.createEl("td", { cls: "vfs-status-cell" });
        const st = row.byVault[v.config.path];
        if (v.config.isolatedVault) {
          td.createSpan({ cls: "vfs-isolated-badge", text: "Isolated" });
        } else if (st?.present) {
          const summaryParts = String(st.summary || "")
            .split(" · ")
            .map((seg) => seg.trim())
            .filter(Boolean);
          if (summaryParts.length >= 2) {
            const pill = td.createSpan({ cls: "vfs-cell-pill is-ok is-stacked" });
            pill.createSpan({ cls: "vfs-cell-pill-top", text: summaryParts[0] });
            pill.createSpan({ cls: "vfs-cell-pill-sub", text: summaryParts.slice(1).join(" · ") });
          } else {
            td.createSpan({ cls: "vfs-cell-pill is-ok", text: st.summary });
          }
        } else {
          td.createSpan({ cls: "vfs-muted", text: "Not set" });
        }
      }
    }

    suitePreviewBtn.addEventListener("click", () => {
      if (!sourceVault) return;
      const targets = activeVaults.filter((v) => v.config.path !== sourceVault.config.path);
      const channels = Array.from(this.selectedSuiteChannels);
      const plan = planSuiteAssetSync(
        sourceVault,
        targets,
        channels,
        this.plugin.getFleetState(),
        sourceVault.configDirName || this.app.vault.configDir
      );
      if (plan.actions.length === 0) {
        new Notice(
          `Vault Fleet Sync: All selected suite channels already match (${plan.skippedIsolatedCount} isolated skipped, ${plan.skippedExcludedCount} excluded skipped).`
        );
        return;
      }
      this.openHostModal(
        new SuiteSyncPreviewModal(this.app, {
          plan,
          onConfirm: (chosenPlan) => {
            if (chosenPlan.actions.length === 0) return;
            const res = executeSuiteAssetSync(
              chosenPlan,
              this.plugin.getSyncEngine(),
              this.plugin.getFleetState(),
              sourceVault.configDirName || this.app.vault.configDir
            );
            new Notice(
              `Vault Fleet Sync: Applied ${res.appliedCount} suite channel update(s) (${res.backups.length} rollback snapshot(s) saved).`,
              6000
            );
            this.render();
          },
        }),
        suitePreviewBtn
      );
    });

    // ── Section 2: Researcher Profile Blueprints (.fleet-profile.json) ──────
    const bpHead = container.createDiv({ cls: "vfs-preview-toolbar vfs-mt-18" });
    bpHead.createEl("h3", {
      cls: "vfs-section-heading",
      text: "Researcher profile blueprints (.fleet-profile.json)",
    });
    const bpHeadBtns = bpHead.createDiv({ cls: "vfs-btn-row" });

    const exportBtn = bpHeadBtns.createEl("button", {
      cls: "vfs-btn",
      text: "Export current vault",
    });
    const copyBpBtn = bpHeadBtns.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Copy JSON",
    });
    const dlBpBtn = bpHeadBtns.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Download file",
    });

    const bpCard = container.createDiv({ cls: "vfs-blueprint-panel" });
    const bpRow = bpCard.createDiv({ cls: "vfs-blueprint-controls" });
    bpRow.createSpan({ cls: "vfs-muted", text: "Target vault for blueprint apply:" });
    createAvionicsSelect(bpRow, {
      app: this.app,
      cls: "vfs-avio-select",
      compact: true,
      kicker: "TARGET",
      heading: "BLUEPRINT TARGET VAULT",
      ariaLabel: "Target vault for blueprint apply",
      value: this.blueprintTargetVaultPath,
      options: existingVaults.map((v) => ({
        value: v.config.path,
        label: v.config.isolatedVault ? `${v.config.name} (isolated)` : v.config.name,
        badge: v.config.isolatedVault ? "ISOLATED" : v.config.profile.toUpperCase(),
      })),
      onChange: (val) => {
        this.blueprintTargetVaultPath = val;
      },
    });

    const bpTextarea = bpCard.createEl("textarea", {
      cls: "vfs-blueprint-textarea",
      placeholder:
        'Paste an "aporia-fleet-profile-v1" blueprint JSON here, click Export current vault, or load a starter preset below.',
    });
    bpTextarea.setAttribute("aria-label", "Profile blueprint JSON");
    bpTextarea.value = this.blueprintDraftJson;
    bpTextarea.addEventListener("input", () => {
      this.blueprintDraftJson = bpTextarea.value;
    });

    const bpActions = bpCard.createDiv({ cls: "vfs-btn-row vfs-mt-8" });
    const previewBpBtn = bpActions.createEl("button", {
      cls: "mod-cta",
      text: "Preview blueprint apply…",
    });
    bpActions.createSpan({
      cls: "vfs-muted",
      text: "Format: aporia-fleet-profile-v1 · zero absolute paths · secret-scrubbed",
    });

    exportBtn.addEventListener("click", () => {
      const res = exportVaultProfileBlueprint(
        sourceVault?.config.path || this.plugin.getCurrentVaultPath(),
        {
          name: `${sourceVault?.config.name || "Vault"} blueprint`,
          description: `Exported from ${sourceVault?.config.name || "vault"} (secret-scrubbed, portable).`,
          roleProfile: sourceVault?.config.profile || "full",
          configDirName: sourceVault?.configDirName || this.app.vault.configDir,
          includeSuiteConfig: true,
          customSecretPatterns: state.customSecretPatterns || [],
        }
      );
      this.blueprintDraftJson = res.json;
      bpTextarea.value = res.json;
      new Notice(
        `Vault Fleet Sync: Exported blueprint "${res.blueprint.name}" (${res.scrubbedKeyCount} secret key(s) scrubbed).`
      );
    });

    copyBpBtn.addEventListener("click", () => {
      const text = bpTextarea.value.trim();
      if (!text) {
        showWindowAwareNotice(copyBpBtn.ownerDocument, "Export or load a blueprint first.");
        return;
      }
      void copyTextInHostWindow(copyBpBtn, text).then((ok) => {
        if (ok) {
          showWindowAwareNotice(copyBpBtn.ownerDocument, "Copied blueprint JSON to clipboard.");
        } else {
          showWindowAwareNotice(copyBpBtn.ownerDocument, "Clipboard write unavailable.");
        }
      });
    });

    dlBpBtn.addEventListener("click", () => {
      const text = bpTextarea.value.trim();
      if (!text) {
        new Notice("Export or load a blueprint first.");
        return;
      }
      const parsed = parseAndValidateProfileBlueprint(text);
      const slug = (parsed.ok ? parsed.blueprint.name : "vault-profile")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "vault-profile";
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = container.createEl("a", {
        href: url,
        attr: { download: `${slug}.fleet-profile.json` },
      });
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    previewBpBtn.addEventListener("click", () => {
      const parsed = parseAndValidateProfileBlueprint(bpTextarea.value);
      if (!parsed.ok) {
        new Notice(`Vault Fleet Sync: ${parsed.error}`, 7000);
        return;
      }
      const tgt = existingVaults.find((v) => v.config.path === this.blueprintTargetVaultPath);
      if (!tgt) {
        new Notice("Select a valid target vault.");
        return;
      }
      this.openBlueprintPreviewModal(parsed.blueprint, tgt);
    });

    const starters = getStarterProfileBlueprints();
    const starterGrid = container.createDiv({ cls: "vfs-blueprint-starters" });
    for (const st of starters) {
      const card = starterGrid.createDiv({
        cls: `vfs-blueprint-card is-role-${st.roleProfile}`,
      });
      const top = card.createDiv({ cls: "vfs-blueprint-card-top" });
      top.createSpan({ cls: "vfs-item-title", text: st.name });
      const stRoleBadge = top.createSpan({
        cls: "vfs-badge vfs-role-badge",
        text: st.roleProfile,
      });
      setTip(stRoleBadge, `Role preset: ${st.roleProfile}`);
      card.createDiv({ cls: "vfs-muted", text: st.description });
      card.createDiv({
        cls: "vfs-suite-ch-desc",
        text: `${st.plugins.enabledIds.length} plugins · ${Object.keys(st.corePlugins).length} core rules`,
      });
      const btns = card.createDiv({ cls: "vfs-btn-row vfs-mt-8" });
      const loadBtn = btns.createEl("button", {
        cls: "vfs-mini-btn",
        text: "Load JSON",
      });
      loadBtn.addEventListener("click", () => {
        this.blueprintDraftJson = JSON.stringify(st, null, 2) + "\n";
        bpTextarea.value = this.blueprintDraftJson;
      });
      const applyBtn = btns.createEl("button", {
        cls: "vfs-mini-btn",
        text: "Preview apply…",
      });
      applyBtn.addEventListener("click", () => {
        const tgt = existingVaults.find((v) => v.config.path === this.blueprintTargetVaultPath);
        if (!tgt) return;
        this.openBlueprintPreviewModal(st, tgt);
      });
    }

    // ── Section 3: Global → Vault Inheritance ───────────────────────────────
    const inhHead = container.createDiv({ cls: "vfs-preview-toolbar vfs-mt-18" });
    inhHead.createEl("h3", {
      cls: "vfs-section-heading",
      text: "Global-to-vault policy inheritance",
    });

    const gp = sanitizeGlobalPolicy(state.globalPolicy);
    const globalCard = container.createDiv({ cls: "vfs-inherit-panel" });
    globalCard.createDiv({
      cls: "vfs-muted",
      text: "Precedence: Global defaults → Role preset → minus pinned includes → plus per-vault exclusions (always win). Comma-separate item IDs.",
    });
    const globalGrid = globalCard.createDiv({ cls: "vfs-inherit-grid" });
    const makeGlobalInput = (label: string, values: string[], placeholder: string): HTMLInputElement => {
      const wrap = globalGrid.createEl("label", { cls: "vfs-inherit-field" });
      wrap.createSpan({ cls: "vfs-inherit-label", text: label });
      const input = wrap.createEl("input", {
        type: "text",
        cls: "vfs-search-input",
        value: values.join(", "),
        placeholder,
      });
      return input;
    };
    const inPlugins = makeGlobalInput(
      "Default excluded plugins",
      gp.defaultExcludedPlugins,
      "e.g. heavy-plugin-a, demo-plugin"
    );
    const inSnippets = makeGlobalInput(
      "Default excluded snippets",
      gp.defaultExcludedSnippets,
      "e.g. draft-watermarks"
    );
    const inThemes = makeGlobalInput(
      "Default excluded themes",
      gp.defaultExcludedThemes,
      "e.g. ExperimentalTheme"
    );
    const inCore = makeGlobalInput(
      "Default excluded core plugins",
      gp.defaultExcludedCorePlugins,
      "e.g. publish, sync"
    );

    const saveGlobalRow = globalCard.createDiv({ cls: "vfs-btn-row vfs-mt-8" });
    const saveGlobalBtn = saveGlobalRow.createEl("button", {
      cls: "vfs-btn",
      text: "Save global defaults",
    });
    saveGlobalBtn.addEventListener("click", () => {
      void (async () => {
        const cur = this.plugin.getFleetState();
        const nextGp = sanitizeGlobalPolicy(cur.globalPolicy);
        nextGp.defaultExcludedPlugins = this.parseCommaIds(inPlugins.value);
        nextGp.defaultExcludedSnippets = this.parseCommaIds(inSnippets.value);
        nextGp.defaultExcludedThemes = this.parseCommaIds(inThemes.value);
        nextGp.defaultExcludedCorePlugins = this.parseCommaIds(inCore.value);
        cur.globalPolicy = nextGp;
        await this.plugin.saveFleetState();
        new Notice("Vault Fleet Sync: Saved global default exclusions.");
        this.render();
      })();
    });

    const inhWrap = this.createTableWrap(container, "vfs-inherit-table-wrap vfs-mt-10");
    const inhTable = inhWrap.createEl("table", { cls: "vfs-table vfs-inherit-table" });
    const iHead = inhTable.createEl("thead").createEl("tr");
    iHead.createEl("th", { text: "Vault" });
    iHead.createEl("th", { text: "Role" });
    iHead.createEl("th", { text: "Inherit global" });
    iHead.createEl("th", { text: "Isolated shield" });
    iHead.createEl("th", { text: "Effective exclusions" });
    iHead.createEl("th", { text: "Actions" });

    const iBody = inhTable.createEl("tbody");
    for (const v of snapshot.vaults) {
      const eff = resolveEffectiveVaultPolicy(state, v.config);
      const tr = iBody.createEl("tr");

      const tdName = tr.createEl("td");
      tdName.createSpan({ cls: "vfs-item-title", text: v.config.name });
      if (v.config.isolatedVault) {
        tdName.createSpan({ cls: "vfs-isolated-badge vfs-ml-6", text: "Isolated" });
      }

      const tdRole = tr.createEl("td");
      const roles: Array<{ id: VaultRoleProfile; label: string }> = [
        { id: "full", label: "Full" },
        { id: "lite", label: "Lite" },
        { id: "reference", label: "Reference" },
        { id: "custom", label: "Custom" },
      ];
      createAvionicsSelect(tdRole, {
        app: this.app,
        cls: "vfs-avio-select is-role-select",
        compact: true,
        heading: `VAULT ROLE · ${v.config.name}`,
        ariaLabel: `Role preset for ${v.config.name}`,
        value: v.config.profile,
        options: roles.map((r) => ({ value: r.id, label: r.label })),
        onChange: (val) => {
          void (async () => {
            v.config.profile = val as VaultRoleProfile;
            await this.plugin.saveFleetState();
            this.render();
          })();
        },
      });

      const tdInh = tr.createEl("td", { cls: "vfs-status-cell" });
      createAvionicsRockerSwitch(tdInh, {
        cls: "vfs-matrix-rocker",
        compact: true,
        label: "Inherit",
        value: v.config.inheritGlobalPolicy !== false,
        onLabel: "ON",
        offLabel: "OFF",
        tip: `Inherit global policy for ${v.config.name}`,
        onChange: (next) => {
          void (async () => {
            v.config.inheritGlobalPolicy = next;
            await this.plugin.saveFleetState();
            this.render();
          })();
        },
      });

      const tdIso = tr.createEl("td", { cls: "vfs-status-cell" });
      createAvionicsRockerSwitch(tdIso, {
        cls: "vfs-matrix-rocker",
        compact: true,
        label: "Shield",
        value: Boolean(v.config.isolatedVault),
        onLabel: "ON",
        offLabel: "OFF",
        tip: `Isolate ${v.config.name}: blocks bulk sync, suite sync, blueprint apply, and auto-sync for this vault.`,
        onChange: (next) => {
          void (async () => {
            v.config.isolatedVault = next;
            await this.plugin.saveFleetState();
            this.render();
          })();
        },
      });

      const tdEff = tr.createEl("td");
      const pills: Array<{ id: string; origin: "global" | "role" | "vault" }> = [
        ...eff.effectiveExcludedPlugins.map((id) => ({ id, origin: eff.pluginOrigin[id] || "vault" })),
        ...eff.effectiveExcludedSnippets.map((id) => ({ id: `${id}.css`, origin: eff.snippetOrigin[id] || "vault" })),
        ...eff.effectiveExcludedThemes.map((id) => ({ id: `theme:${id}`, origin: eff.themeOrigin[id] || "vault" })),
        ...eff.effectiveExcludedCorePlugins.map((id) => ({ id: `core:${id}`, origin: eff.coreOrigin[id] || "vault" })),
      ];
      if (pills.length === 0) {
        tdEff.createSpan({ cls: "vfs-muted", text: "None" });
      } else {
        const stripEl = tdEff.createDiv({ cls: "vfs-origin-strip" });
        for (const p of pills.slice(0, 5)) {
          stripEl.createSpan({
            cls: `vfs-origin-badge is-${p.origin}`,
            text: `${p.id} · ${p.origin === "global" ? "Global" : p.origin === "role" ? "Role" : "Vault"}`,
          });
        }
        if (pills.length > 5) {
          stripEl.createSpan({
            cls: "vfs-muted",
            text: `+${pills.length - 5} more`,
          });
        }
      }

      const tdAct = tr.createEl("td");
      const manageBtn = tdAct.createEl("button", {
        cls: "vfs-mini-btn",
        text: "Manage…",
      });
      manageBtn.addEventListener("click", () => {
        this.openHostModal(
          new VaultExclusionsModal(this.app, v.config, snapshot, async () => {
            await this.plugin.saveFleetState();
            this.render();
          }),
          manageBtn
        );
      });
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

    const encStatus = this.plugin.getSecretEncryptionStatus();
    const securityBox = container.createDiv({
      cls: encStatus.locked
        ? "vfs-callout vfs-callout-warn"
        : state.secretSync.enabled
        ? "vfs-callout vfs-callout-ok"
        : "vfs-callout",
    });
    const secHead = securityBox.createDiv({ cls: "vfs-sec-head-row" });
    secHead.createDiv({
      cls: "vfs-item-title",
      text: state.secretSync.enabled
        ? "Local SecretStorage relay is enabled on this machine"
        : "Local SecretStorage relay is off by default",
    });
    const encBadgeCls = encStatus.locked
      ? "vfs-enc-badge is-locked"
      : encStatus.hasLegacyPlaintext
      ? "vfs-enc-badge is-legacy"
      : encStatus.isEncrypted
      ? "vfs-enc-badge is-encrypted"
      : "vfs-enc-badge is-fallback";
    const encBadgeText = encStatus.locked
      ? "Locked · OS keychain unavailable"
      : encStatus.hasLegacyPlaintext
      ? `Legacy plaintext (${encStatus.legacyPlaintextCount}) · encrypt recommended`
      : encStatus.isEncrypted
      ? `Encrypted · ${encStatus.backendLabel}`
      : `Plaintext 0600 · ${encStatus.backendLabel}`;
    secHead.createSpan({ cls: encBadgeCls, text: encBadgeText });
    securityBox.createDiv({
      cls: "vfs-muted",
      text: `Uses only Obsidian's native SecretStorage API. Shared keys are staged owner-only (0600) outside all vault folders at ${relayPath}, so Syncthing, Google Drive, iCloud, Obsidian Sync, and Git never see them. Plaintext keys are never shown here.`,
    });
    if (encStatus.hasLegacyPlaintext && !encStatus.locked) {
      const migRow = securityBox.createDiv({ cls: "vfs-btn-row vfs-mt-8" });
      const migBtn = migRow.createEl("button", {
        cls: "mod-cta vfs-mini-btn",
        text: `Encrypt legacy relay now (${encStatus.legacyPlaintextCount})`,
      });
      migBtn.addEventListener("click", () => {
        this.plugin.migrateSecretRelay();
        this.render();
      });
    }

    const controlsCard = container.createDiv({ cls: "vfs-secrets-controls" });
    const togglesRow = controlsCard.createDiv({ cls: "vfs-secrets-toggles" });

    const makeToggle = (
      label: string,
      checked: boolean,
      disabled: boolean,
      onChange: (val: boolean) => Promise<void>
    ): void => {
      createAvionicsRockerSwitch(togglesRow, {
        cls: `vfs-secret-relay-rocker${disabled ? " is-disabled" : ""}`,
        compact: true,
        label,
        value: checked,
        disabled,
        onLabel: "ON",
        offLabel: "OFF",
        onChange: (val) => {
          void onChange(val);
        },
      });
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
        "aria-label":
          "Deletes the device-local relay file immediately without deleting keys already saved inside your vaults",
        "data-tooltip-position": "top",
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
        text: `No Obsidian SecretStorage keys found in ${currentVaultName} or the local relay yet. Open the vault where your API keys are saved, enable the relay, and click Push all → Relay.`,
      });
    } else {
      const tableWrap = this.createTableWrap(container, "vfs-secrets-table-wrap");
      const table = tableWrap.createEl("table", { cls: "vfs-table vfs-secrets-table" });
      const thead = table.createEl("thead");
      const headRow = thead.createEl("tr");
      headRow.createEl("th", { cls: "vfs-col-item", text: "Secret ID" });
      headRow.createEl("th", { cls: "vfs-col-secret-meta", text: "Status & source" });
      headRow.createEl("th", { cls: "vfs-col-actions", text: "Row actions" });

      for (const v of activeVaults) {
        const th = headRow.createEl("th", { cls: "vfs-col-vault" });
        th.createDiv({
          cls: "vfs-col-vault-name",
          text: v.isCurrentVault ? `${v.config.name} ★` : v.config.name,
        });
        th.createDiv({
          cls: "vfs-col-vault-sub",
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

        const tdId = tr.createEl("td", { cls: "vfs-meta-cell" });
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

        const tdAct = tr.createEl("td", { cls: "vfs-actions-cell" });
        const actBtns = tdAct.createDiv({ cls: "vfs-actions-stack is-compact-stack" });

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
              "aria-label": "Remove this key from the relay file (keeps local vault copies)",
              "data-tooltip-position": "top",
            },
          });
          rmBtn.addEventListener("click", () => {
            this.plugin.removeSharedSecretFromRelay(row.id);
            this.render();
          });
        }

        for (const v of activeVaults) {
          const td = tr.createEl("td", { cls: "vfs-status-cell" });
          if (v.config.excludeFromSecrets) {
            td.createSpan({
              cls: "vfs-cell-pill is-excluded",
              text: "⊘ Excluded",
            });
            continue;
          }

          if (v.isCurrentVault) {
            if (row.localMatchesRelay) {
              td.createSpan({
                cls: "vfs-cell-pill is-ok",
                text: "✓ Synced",
              });
            } else if (row.localDiffersFromRelay) {
              const pill = td.createEl("button", {
                cls: "vfs-cell-pill is-outdated",
                text: "↻ Differs",
                attr: { "aria-label": "Click to pull relay value into this vault", "data-tooltip-position": "top" },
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
                cls: "vfs-cell-pill is-outdated",
                text: "↑ Local only",
                attr: { "aria-label": "Click to push this secret to the local relay", "data-tooltip-position": "top" },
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
                cls: "vfs-cell-pill is-missing",
                text: "↓ Pull key",
                attr: { "aria-label": "Click to pull this secret into this vault", "data-tooltip-position": "top" },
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
                cls: "vfs-cell-pill is-ok",
                text: "✓ Synced",
              });
            } else if (syncRec) {
              td.createSpan({
                cls: "vfs-cell-pill is-outdated",
                text: "↻ Update ready",
              });
            } else {
              td.createSpan({
                cls: "vfs-cell-pill is-missing",
                text: "↓ Waiting",
                attr: {
                  "aria-label": `Open or focus ${v.config.name} to auto-pull this key into its SecretStorage`,
                  "data-tooltip-position": "top",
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
      createAvionicsRockerSwitch(accessStrip, {
        cls: `vfs-secret-vault-chip${v.config.excludeFromSecrets ? " is-excluded" : ""}`,
        compact: true,
        label: `${v.config.name}${v.isCurrentVault ? " (Current)" : ""}`,
        value: !v.config.excludeFromSecrets,
        onLabel: "ON",
        offLabel: "EXCLUDED",
        onChange: (next) => {
          void (async () => {
            v.config.excludeFromSecrets = !next;
            await this.plugin.saveFleetState();
            this.render();
          })();
        },
      });
    }
  }
}
