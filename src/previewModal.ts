import { App, ButtonComponent, Modal, Notice, Setting } from "obsidian";
import {
  BulkSyncMode,
  FleetSnapshot,
  SyncAction,
  SyncChangeKind,
  SyncExecutionResult,
  SyncPlan,
  TrackedVaultConfig,
} from "./types";

export type SyncPlanRebuilder = (opts: {
  mode: BulkSyncMode;
  uninstallExtras: boolean;
}) => SyncPlan;

const CHANGE_KIND_LABELS: Record<SyncChangeKind, string> = {
  install: "install",
  upgrade: "upgrade",
  downgrade: "older",
  replace: "replace",
  enable: "turn on",
  disable: "turn off",
  remove: "uninstall",
  merge: "merge",
  set: "set",
  unset: "reset",
};

function kindOf(action: SyncAction): SyncChangeKind {
  if (action.changeKind) return action.changeKind;
  if (action.operation === "install") return "install";
  if (action.operation === "remove") return "remove";
  if (action.operation === "merge") return "merge";
  if (action.operation === "enable-state") {
    return action.enableInTarget === false ? "disable" : "enable";
  }
  return "replace";
}

export class SyncPreviewModal extends Modal {
  private plan: SyncPlan;
  private onConfirm: (selectedActions: SyncAction[]) => Promise<SyncExecutionResult>;
  private onAfterSync?: () => void;
  private rebuild?: SyncPlanRebuilder;

  constructor(
    app: App,
    plan: SyncPlan,
    onConfirm: (selectedActions: SyncAction[]) => Promise<SyncExecutionResult>,
    onAfterSync?: () => void,
    rebuild?: SyncPlanRebuilder
  ) {
    super(app);
    this.plan = plan;
    this.onConfirm = onConfirm;
    this.onAfterSync = onAfterSync;
    this.rebuild = rebuild;
  }

  public onOpen(): void {
    this.modalEl.addClass("vfs-modal-wide");
    this.render();
  }

  public onClose(): void {
    this.contentEl.empty();
  }

  private switchPlan(mode: BulkSyncMode, uninstallExtras: boolean): void {
    if (!this.rebuild) return;
    try {
      this.plan = this.rebuild({ mode, uninstallExtras });
    } catch (err) {
      new Notice(
        `Vault Fleet Sync: could not build the plan. ${err instanceof Error ? err.message : String(err)}`,
        8000
      );
    }
    this.render();
  }

  private renderModeControls(container: HTMLElement): void {
    const mode = this.plan.mode || "update";
    const src = this.plan.sourceVaultName;
    const wrap = container.createDiv({ cls: "vfs-sync-mode" });
    const seg = wrap.createDiv({
      cls: "vfs-segmented",
      attr: { role: "radiogroup", "aria-label": "Sync mode" },
    });
    const options: Array<{ id: BulkSyncMode; label: string; tip: string }> = [
      {
        id: "update",
        label: "Add & update (safe)",
        tip: `Install what ${src} has that targets are missing, and upgrade older copies. Never removes anything or downgrades a newer copy.`,
      },
      {
        id: "mirror",
        label: `Mirror ${src} exactly`,
        tip: `Make each target match ${src}: same versions, enabled items, active theme, core plugins, and custom hotkeys.`,
      },
    ];
    for (const opt of options) {
      const active = mode === opt.id;
      const btn = seg.createEl("button", {
        cls: `vfs-segment${active ? " is-active" : ""}`,
        text: opt.label,
        attr: {
          role: "radio",
          "aria-checked": active ? "true" : "false",
          "aria-label": opt.tip,
          "data-tooltip-position": "bottom",
        },
      });
      btn.addEventListener("click", () => {
        if (!active) this.switchPlan(opt.id, false);
      });
    }

    if (mode === "mirror") {
      const label = wrap.createEl("label", { cls: "vfs-inline-toggle" });
      const cb = label.createEl("input", { type: "checkbox" });
      cb.checked = Boolean(this.plan.uninstallExtras);
      cb.addEventListener("change", () => this.switchPlan("mirror", cb.checked));
      label.createSpan({
        text: `Also uninstall plugins, snippets, and themes that ${src} doesn't have (otherwise they are only turned off)`,
      });
    }
  }

  private renderExplainer(container: HTMLElement): void {
    const src = this.plan.sourceVaultName;
    const mode = this.plan.mode;
    if (!mode) return;
    const box = container.createDiv({
      cls: mode === "mirror" ? "vfs-callout vfs-callout-warn" : "vfs-callout",
    });
    if (mode === "update") {
      box.createEl("strong", { text: `${src} is the source. Targets only gain or upgrade.` });
      box.createDiv({
        cls: "vfs-muted",
        text: `Installs what ${src} has and a target is missing, and upgrades older copies. Items that only a target has are left alone. If a target already has a newer copy, that change is listed but unchecked, so nothing is downgraded unless you tick it.`,
      });
    } else {
      box.createEl("strong", { text: `Targets will be made to match ${src}.` });
      box.createDiv({
        cls: "vfs-muted",
        text: `Same plugin, snippet, and theme versions (including older ones), same enabled items, same active theme, same core plugins, and same custom hotkeys. Items ${src} doesn't have are ${
          this.plan.uninstallExtras ? "uninstalled" : "turned off"
        }. Per-vault exclusions still apply, and every change is saved to a rollback snapshot first.`,
      });
    }
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    const src = this.plan.sourceVaultName;

    contentEl.createEl("h2", {
      text: this.rebuild ? `Sync from ${src}` : `Review changes from ${src}`,
    });

    if (this.rebuild) {
      this.renderModeControls(contentEl);
    }
    this.renderExplainer(contentEl);

    if (this.plan.actions.length === 0) {
      const emptyBox = contentEl.createDiv({ cls: "vfs-callout vfs-callout-ok" });
      emptyBox.createEl("strong", {
        text:
          this.plan.mode === "mirror"
            ? `Every target already matches ${src}.`
            : `Nothing to add or upgrade: every target already has what ${src} has.`,
      });
      if (this.plan.mode === "update") {
        emptyBox.createDiv({
          cls: "vfs-muted",
          text: `Targets may still have extra items or newer copies. Choose "Mirror ${src} exactly" to see those differences.`,
        });
      }
      if (this.plan.skippedExcludedCount > 0) {
        emptyBox.createDiv({
          cls: "vfs-muted",
          text: `${this.plan.skippedExcludedCount} item(s) skipped due to per-vault exclusion rules.`,
        });
      }
      const footer = contentEl.createDiv({ cls: "vfs-modal-footer" });
      footer.createSpan();
      new ButtonComponent(footer).setButtonText("Close").onClick(() => this.close());
      return;
    }

    const openWarnings = this.plan.actions.filter(
      (a) => a.selected && a.targetIsOpenWarning
    );
    if (openWarnings.length > 0) {
      const openTargets = Array.from(
        new Set(openWarnings.map((a) => a.targetVaultName))
      );
      const warnBox = contentEl.createDiv({ cls: "vfs-callout vfs-callout-warn" });
      warnBox.createEl("strong", {
        text: `Open in another window: ${openTargets.join(", ")}`,
      });
      warnBox.createDiv({
        text: "Files copy safely, but reload that vault window (Ctrl/Cmd+R) afterwards so it picks up the changes.",
      });
    }

    const toolbar = contentEl.createDiv({ cls: "vfs-preview-toolbar" });
    const summaryText = toolbar.createSpan({ cls: "vfs-summary-pill" });
    const badges = toolbar.createDiv({ cls: "vfs-btn-row" });
    if ((this.plan.uncheckedOlderCount || 0) > 0) {
      const b = badges.createSpan({
        cls: "vfs-badge vfs-badge-warn",
        text: `${this.plan.uncheckedOlderCount} unchecked: target is newer`,
      });
      b.setAttribute(
        "aria-label",
        "These changes would replace a newer copy in the target with an older copy from the source. Tick them only if you want that."
      );
      b.setAttribute("data-tooltip-position", "top");
    }
    if (this.plan.skippedExcludedCount > 0) {
      badges.createSpan({
        cls: "vfs-badge vfs-badge-muted",
        text: `${this.plan.skippedExcludedCount} excluded skipped`,
      });
    }

    const btnGroup = toolbar.createDiv({ cls: "vfs-btn-row" });
    const selectAllBtn = btnGroup.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Select all",
    });
    selectAllBtn.addEventListener("click", () => {
      for (const a of this.plan.actions) a.selected = true;
      this.render();
    });
    const clearAllBtn = btnGroup.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Clear all",
    });
    clearAllBtn.addEventListener("click", () => {
      for (const a of this.plan.actions) a.selected = false;
      this.render();
    });

    const byTarget = new Map<string, SyncAction[]>();
    for (const action of this.plan.actions) {
      const arr = byTarget.get(action.targetVaultName) || [];
      arr.push(action);
      byTarget.set(action.targetVaultName, arr);
    }

    const listWrap = contentEl.createDiv({ cls: "vfs-preview-list" });
    let execBtnRef: ButtonComponent | null = null;
    const groupSyncers: Array<() => void> = [];

    const updateCounts = () => {
      const count = this.plan.actions.filter((a) => a.selected).length;
      summaryText.setText(`${count} of ${this.plan.actions.length} change(s) selected`);
      if (execBtnRef) {
        execBtnRef.setButtonText(`Sync ${count} change${count === 1 ? "" : "s"}`);
        execBtnRef.setDisabled(count === 0);
      }
      for (const sync of groupSyncers) sync();
    };

    for (const [targetName, actions] of byTarget.entries()) {
      const group = listWrap.createDiv({ cls: "vfs-preview-group" });
      const header = group.createEl("label", { cls: "vfs-preview-group-header" });
      const headLeft = header.createDiv({ cls: "vfs-btn-row" });
      const groupCb = headLeft.createEl("input", { type: "checkbox" });
      groupCb.setAttribute("aria-label", `Select all changes for ${targetName}`);
      headLeft.createEl("strong", { text: `${src} → ${targetName}` });
      const countBadge = header.createSpan({ cls: "vfs-badge" });

      const checkboxes: HTMLInputElement[] = [];
      const syncGroup = () => {
        const sel = actions.filter((a) => a.selected).length;
        groupCb.checked = sel === actions.length;
        groupCb.indeterminate = sel > 0 && sel < actions.length;
        countBadge.setText(`${sel}/${actions.length} selected`);
      };
      groupSyncers.push(syncGroup);
      groupCb.addEventListener("change", () => {
        for (const a of actions) a.selected = groupCb.checked;
        for (const cb of checkboxes) cb.checked = groupCb.checked;
        updateCounts();
      });

      for (const act of actions) {
        const kind = kindOf(act);
        const row = group.createEl("label", { cls: "vfs-preview-row" });
        const cb = row.createEl("input", { type: "checkbox" });
        cb.checked = act.selected;
        checkboxes.push(cb);
        cb.addEventListener("change", () => {
          act.selected = cb.checked;
          updateCounts();
        });

        row.createSpan({
          cls: `vfs-op-tag vfs-op-${kind}`,
          text: CHANGE_KIND_LABELS[kind],
        });

        const mainInfo = row.createDiv({ cls: "vfs-preview-row-main" });
        mainInfo.createSpan({ cls: "vfs-item-title", text: act.itemLabel });
        mainInfo.createSpan({
          cls: "vfs-item-diff",
          text: `${act.fromDetail}  →  ${act.toDetail}`,
        });
        if (act.note) {
          mainInfo.createSpan({ cls: "vfs-item-note", text: act.note });
        }
      }
    }

    const footer = contentEl.createDiv({ cls: "vfs-modal-footer" });
    footer.createSpan({
      cls: "vfs-muted",
      text: "A rollback snapshot is saved in each target vault before anything is written.",
    });

    const footerBtns = footer.createDiv({ cls: "vfs-btn-row" });
    new ButtonComponent(footerBtns)
      .setButtonText("Cancel")
      .onClick(() => this.close());

    execBtnRef = new ButtonComponent(footerBtns)
      .setButtonText("Sync")
      .setCta()
      .onClick(async () => {
        execBtnRef?.setDisabled(true);
        execBtnRef?.setButtonText("Syncing...");
        const chosen = this.plan.actions.filter((a) => a.selected);
        let res: SyncExecutionResult;
        try {
          res = await this.onConfirm(chosen);
        } catch (err) {
          new Notice(
            `Vault Fleet Sync: sync aborted. ${err instanceof Error ? err.message : String(err)}`,
            8000
          );
          this.close();
          this.onAfterSync?.();
          return;
        }

        const scrubbedCount = Object.keys(res.scrubbedKeysByTarget).length;
        const vaultCount = new Set(chosen.map((a) => a.targetVaultPath)).size;
        let msg = `Synced ${res.executedCount} change(s) from ${src} into ${vaultCount} vault(s).`;
        if (scrubbedCount > 0) {
          msg += ` Protected sensitive keys in ${scrubbedCount} data.json file(s).`;
        }
        if (res.failedActions.length > 0) {
          msg += ` ${res.failedActions.length} action(s) failed and were skipped.`;
        }
        new Notice(msg, 6000);
        this.close();
        this.onAfterSync?.();
      });

    updateCounts();
  }
}

export interface ConfirmModalOptions {
  title: string;
  lines: string[];
  confirmText: string;
  danger?: boolean;
  footnote?: string;
  onConfirm: () => Promise<void> | void;
}

/** Small accessible confirmation dialog used for destructive single-cell actions. */
export class ConfirmActionModal extends Modal {
  private opts: ConfirmModalOptions;

  constructor(app: App, opts: ConfirmModalOptions) {
    super(app);
    this.opts = opts;
  }

  public onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    this.setTitle(this.opts.title);
    for (const line of this.opts.lines) {
      contentEl.createDiv({ cls: "vfs-confirm-line", text: line });
    }
    contentEl.createDiv({
      cls: "vfs-muted vfs-mt-12",
      text:
        this.opts.footnote ??
        "A rollback snapshot is saved in the target vault before writing.",
    });

    const footer = contentEl.createDiv({ cls: "vfs-modal-footer" });
    footer.createSpan();
    const btns = footer.createDiv({ cls: "vfs-btn-row" });
    new ButtonComponent(btns).setButtonText("Cancel").onClick(() => this.close());
    const confirmBtn = new ButtonComponent(btns).setButtonText(this.opts.confirmText);
    if (this.opts.danger) {
      confirmBtn.buttonEl.addClass("mod-warning");
    } else {
      confirmBtn.setCta();
    }
    confirmBtn.onClick(async () => {
      confirmBtn.setDisabled(true);
      this.close();
      await this.opts.onConfirm();
    });
    window.setTimeout(() => confirmBtn.buttonEl.focus(), 0);
  }

  public onClose(): void {
    this.contentEl.empty();
  }
}

export class VaultExclusionsModal extends Modal {
  private vaultConfig: TrackedVaultConfig;
  private snapshot: FleetSnapshot;
  private onSave: () => Promise<void>;
  private searchQuery = "";

  constructor(
    app: App,
    vaultConfig: TrackedVaultConfig,
    snapshot: FleetSnapshot,
    onSave: () => Promise<void>
  ) {
    super(app);
    this.vaultConfig = vaultConfig;
    this.snapshot = snapshot;
    this.onSave = onSave;
  }

  public onOpen(): void {
    this.modalEl.addClass("vfs-modal-wide");
    this.render();
  }

  public onClose(): void {
    this.contentEl.empty();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl("h2", {
      text: `Exclusions for "${this.vaultConfig.name}"`,
    });
    contentEl.createDiv({
      cls: "vfs-muted vfs-mb-10",
      text: "Checked items below are pinned as excluded for this vault and will be skipped during bulk syncs and row broadcasts.",
    });

    const controls = contentEl.createDiv({ cls: "vfs-preview-toolbar" });
    const searchInput = controls.createEl("input", {
      type: "search",
      cls: "vfs-search-input",
      placeholder: "Filter plugins or snippets...",
    });
    searchInput.value = this.searchQuery;

    const quickBtns = controls.createDiv({ cls: "vfs-btn-row" });
    const lockMissingBtn = quickBtns.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Exclude plugins not currently in this vault",
    });
    lockMissingBtn.addEventListener("click", () => {
      void (async () => {
        const missingIds = this.snapshot.plugins
          .filter((p) => !p.byVault[this.vaultConfig.path])
          .map((p) => p.id);
        const set = new Set([
          ...this.vaultConfig.excludedPlugins,
          ...missingIds,
        ]);
        this.vaultConfig.excludedPlugins = Array.from(set).sort();
        await this.onSave();
        this.render();
      })();
    });

    const clearBtn = quickBtns.createEl("button", {
      cls: "vfs-mini-btn",
      text: "Clear all exclusions",
    });
    clearBtn.addEventListener("click", () => {
      void (async () => {
        this.vaultConfig.excludedPlugins = [];
        this.vaultConfig.excludedSnippets = [];
        this.vaultConfig.excludedThemes = [];
        this.vaultConfig.excludedCorePlugins = [];
        await this.onSave();
        this.render();
      })();
    });

    const listContainer = contentEl.createDiv({ cls: "vfs-preview-list" });

    const renderLists = () => {
      listContainer.empty();
      const q = this.searchQuery.trim().toLowerCase();

      const pGroup = listContainer.createDiv({ cls: "vfs-preview-group" });
      pGroup.createDiv({
        cls: "vfs-preview-group-header",
        text: `Community plugins (${this.vaultConfig.excludedPlugins.length} excluded)`,
      });

      for (const p of this.snapshot.plugins) {
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.id.toLowerCase().includes(q)
        ) {
          continue;
        }
        const row = pGroup.createEl("label", { cls: "vfs-preview-row" });
        const cb = row.createEl("input", { type: "checkbox" });
        cb.checked = this.vaultConfig.excludedPlugins.includes(p.id);
        cb.addEventListener("change", () => {
          void (async () => {
            if (cb.checked) {
              if (!this.vaultConfig.excludedPlugins.includes(p.id)) {
                this.vaultConfig.excludedPlugins.push(p.id);
              }
            } else {
              this.vaultConfig.excludedPlugins =
                this.vaultConfig.excludedPlugins.filter((x) => x !== p.id);
            }
            await this.onSave();
          })();
        });

        const installedHere = Boolean(p.byVault[this.vaultConfig.path]);
        const info = row.createDiv({ cls: "vfs-preview-row-main" });
        info.createSpan({ cls: "vfs-item-title", text: `${p.name} (${p.id})` });
        info.createSpan({
          cls: "vfs-item-diff",
          text: installedHere
            ? "Currently installed in vault"
            : "Not installed in vault",
        });
      }

      if (this.snapshot.snippets.length > 0) {
        const sGroup = listContainer.createDiv({ cls: "vfs-preview-group" });
        sGroup.createDiv({
          cls: "vfs-preview-group-header",
          text: `CSS snippets (${this.vaultConfig.excludedSnippets.length} excluded)`,
        });

        for (const s of this.snapshot.snippets) {
          if (q && !s.name.toLowerCase().includes(q)) continue;
          const row = sGroup.createEl("label", { cls: "vfs-preview-row" });
          const cb = row.createEl("input", { type: "checkbox" });
          cb.checked = this.vaultConfig.excludedSnippets.includes(s.name);
          cb.addEventListener("change", () => {
            void (async () => {
              if (cb.checked) {
                if (!this.vaultConfig.excludedSnippets.includes(s.name)) {
                  this.vaultConfig.excludedSnippets.push(s.name);
                }
              } else {
                this.vaultConfig.excludedSnippets =
                  this.vaultConfig.excludedSnippets.filter((x) => x !== s.name);
              }
              await this.onSave();
            })();
          });

          const info = row.createDiv({ cls: "vfs-preview-row-main" });
          info.createSpan({ cls: "vfs-item-title", text: `${s.name}.css` });
        }
      }

      if (this.snapshot.themes.length > 0) {
        const tGroup = listContainer.createDiv({ cls: "vfs-preview-group" });
        tGroup.createDiv({
          cls: "vfs-preview-group-header",
          text: `Installed themes (${this.vaultConfig.excludedThemes.length} excluded)`,
        });

        for (const t of this.snapshot.themes) {
          if (q && !t.name.toLowerCase().includes(q)) continue;
          const row = tGroup.createEl("label", { cls: "vfs-preview-row" });
          const cb = row.createEl("input", { type: "checkbox" });
          cb.checked = this.vaultConfig.excludedThemes.includes(t.name);
          cb.addEventListener("change", () => {
            void (async () => {
              if (cb.checked) {
                if (!this.vaultConfig.excludedThemes.includes(t.name)) {
                  this.vaultConfig.excludedThemes.push(t.name);
                }
              } else {
                this.vaultConfig.excludedThemes =
                  this.vaultConfig.excludedThemes.filter((x) => x !== t.name);
              }
              await this.onSave();
            })();
          });

          const installedHere = Boolean(t.byVault[this.vaultConfig.path]);
          const info = row.createDiv({ cls: "vfs-preview-row-main" });
          info.createSpan({ cls: "vfs-item-title", text: t.name });
          info.createSpan({
            cls: "vfs-item-diff",
            text: installedHere
              ? "Currently installed in vault"
              : "Not installed in vault",
          });
        }
      }

      if (this.snapshot.corePlugins.length > 0) {
        const cGroup = listContainer.createDiv({ cls: "vfs-preview-group" });
        cGroup.createDiv({
          cls: "vfs-preview-group-header",
          text: `Core plugins (${this.vaultConfig.excludedCorePlugins.length} excluded)`,
        });

        for (const c of this.snapshot.corePlugins) {
          if (q && !c.id.toLowerCase().includes(q)) continue;
          const row = cGroup.createEl("label", { cls: "vfs-preview-row" });
          const cb = row.createEl("input", { type: "checkbox" });
          cb.checked = this.vaultConfig.excludedCorePlugins.includes(c.id);
          cb.addEventListener("change", () => {
            void (async () => {
              if (cb.checked) {
                if (!this.vaultConfig.excludedCorePlugins.includes(c.id)) {
                  this.vaultConfig.excludedCorePlugins.push(c.id);
                }
              } else {
                this.vaultConfig.excludedCorePlugins =
                  this.vaultConfig.excludedCorePlugins.filter((x) => x !== c.id);
              }
              await this.onSave();
            })();
          });

          const info = row.createDiv({ cls: "vfs-preview-row-main" });
          info.createSpan({ cls: "vfs-item-title", text: c.id });
        }
      }
    };

    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value;
      renderLists();
    });

    renderLists();

    const footer = contentEl.createDiv({ cls: "vfs-modal-footer" });
    new ButtonComponent(footer)
      .setButtonText("Done")
      .setCta()
      .onClick(() => this.close());
  }
}

export class AddVaultModal extends Modal {
  private onAdd: (
    vaultPath: string,
    vaultName?: string
  ) => Promise<{ ok: boolean; error?: string }>;

  constructor(
    app: App,
    onAdd: (
      vaultPath: string,
      vaultName?: string
    ) => Promise<{ ok: boolean; error?: string }>
  ) {
    super(app);
    this.onAdd = onAdd;
  }

  public onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl("h2", { text: "Add vault to fleet" });

    let rawPath = "";
    let customName = "";

    new Setting(contentEl)
      .setName("Vault folder path")
      .setDesc("Absolute path (or ~/...) to an existing Obsidian vault directory.")
      .addText((text) => {
        text
          .setPlaceholder("/path/to/vaults/NewProject")
          .onChange((v) => {
            rawPath = v;
          });
        text.inputEl.addClass("vfs-wide-input");
      });

    new Setting(contentEl)
      .setName("Vault display name (optional)")
      .setDesc("Defaults to the folder name if left blank.")
      .addText((text) =>
        text.setPlaceholder("NewProject").onChange((v) => {
          customName = v;
        })
      );

    const errEl = contentEl.createDiv({ cls: "vfs-error-text" });

    const footer = contentEl.createDiv({ cls: "vfs-modal-footer" });
    new ButtonComponent(footer).setButtonText("Cancel").onClick(() => this.close());
    new ButtonComponent(footer)
      .setButtonText("Add vault")
      .setCta()
      .onClick(async () => {
        const res = await this.onAdd(rawPath, customName);
        if (!res.ok) {
          errEl.setText(res.error || "Unable to add vault.");
          return;
        }
        new Notice("Added vault to fleet.");
        this.close();
      });
  }

  public onClose(): void {
    this.contentEl.empty();
  }
}
