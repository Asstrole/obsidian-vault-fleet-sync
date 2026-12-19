import { App, ButtonComponent, Modal, Notice, Setting } from "obsidian";
import {
  FleetSnapshot,
  SyncAction,
  SyncExecutionResult,
  SyncPlan,
  TrackedVaultConfig,
} from "./types";

export class SyncPreviewModal extends Modal {
  private plan: SyncPlan;
  private onConfirm: (selectedActions: SyncAction[]) => Promise<SyncExecutionResult>;
  private onAfterSync?: () => void;

  constructor(
    app: App,
    plan: SyncPlan,
    onConfirm: (selectedActions: SyncAction[]) => Promise<SyncExecutionResult>,
    onAfterSync?: () => void
  ) {
    super(app);
    this.plan = plan;
    this.onConfirm = onConfirm;
    this.onAfterSync = onAfterSync;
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
      text: `Preview fleet sync from "${this.plan.sourceVaultName}"`,
    });

    if (this.plan.actions.length === 0) {
      const emptyBox = contentEl.createDiv({ cls: "vfs-callout vfs-callout-ok" });
      emptyBox.createEl("strong", { text: "All target vaults are already in sync." });
      if (this.plan.skippedExcludedCount > 0) {
        emptyBox.createDiv({
          cls: "vfs-muted",
          text: `${this.plan.skippedExcludedCount} item(s) skipped due to per-vault exclusion rules.`,
        });
      }
      const footer = contentEl.createDiv({ cls: "vfs-modal-footer" });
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
        text: `Active window notice: ${openTargets.join(", ")}`,
      });
      warnBox.createDiv({
        text: "One or more target vaults appear open in another Obsidian window. Plugin binaries copy safely, and reloading that vault window (Ctrl/Cmd+R) applies updated plugin lists.",
      });
    }

    const toolbar = contentEl.createDiv({ cls: "vfs-preview-toolbar" });
    const selectedCount = this.plan.actions.filter((a) => a.selected).length;
    const summaryText = toolbar.createSpan({
      cls: "vfs-summary-pill",
      text: `${selectedCount} of ${this.plan.actions.length} action(s) selected`,
    });

    if (this.plan.skippedExcludedCount > 0) {
      toolbar.createSpan({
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

    const updateCounts = () => {
      const count = this.plan.actions.filter((a) => a.selected).length;
      summaryText.setText(`${count} of ${this.plan.actions.length} action(s) selected`);
      if (execBtnRef) {
        execBtnRef.setButtonText(`Execute sync (${count})`);
        execBtnRef.setDisabled(count === 0);
      }
    };

    for (const [targetName, actions] of byTarget.entries()) {
      const group = listWrap.createDiv({ cls: "vfs-preview-group" });
      const header = group.createDiv({ cls: "vfs-preview-group-header" });
      header.createEl("strong", { text: `Target vault: ${targetName}` });
      header.createSpan({
        cls: "vfs-badge",
        text: `${actions.length} change(s)`,
      });

      for (const act of actions) {
        const row = group.createEl("label", { cls: "vfs-preview-row" });
        const cb = row.createEl("input", { type: "checkbox" });
        cb.checked = act.selected;
        cb.addEventListener("change", () => {
          act.selected = cb.checked;
          updateCounts();
        });

        row.createSpan({
          cls: `vfs-op-tag vfs-op-${act.operation}`,
          text: act.operation,
        });

        const mainInfo = row.createDiv({ cls: "vfs-preview-row-main" });
        mainInfo.createSpan({ cls: "vfs-item-title", text: act.itemLabel });
        mainInfo.createSpan({
          cls: "vfs-item-diff",
          text: `${act.fromDetail}  →  ${act.toDetail}`,
        });
      }
    }

    const footer = contentEl.createDiv({ cls: "vfs-modal-footer" });
    footer.createSpan({
      cls: "vfs-muted",
      text: "Automatic rollback snapshot will be saved in each target vault before writing.",
    });

    const footerBtns = footer.createDiv({ cls: "vfs-btn-row" });
    new ButtonComponent(footerBtns)
      .setButtonText("Cancel")
      .onClick(() => this.close());

    execBtnRef = new ButtonComponent(footerBtns)
      .setButtonText(`Execute sync (${selectedCount})`)
      .setCta()
      .setDisabled(selectedCount === 0)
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
        let msg = `Synced ${res.executedCount} item(s) across ${byTarget.size} vault(s).`;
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
