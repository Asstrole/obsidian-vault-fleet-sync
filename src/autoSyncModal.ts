import { App, ButtonComponent, Modal, Setting } from "obsidian";
import {
  appendSafeSvg,
  renderAutoSyncBeaconSVG,
  renderFleetModalHeader,
} from "./bentoBanners";
import type VaultFleetSyncPlugin from "./main";
import { AutoSyncSettings } from "./types";

const DEBOUNCE_CHOICES: Array<{ value: string; label: string }> = [
  { value: "1500", label: "1.5 seconds" },
  { value: "2500", label: "2.5 seconds" },
  { value: "3500", label: "3.5 seconds (default)" },
  { value: "5000", label: "5.0 seconds" },
  { value: "7500", label: "7.5 seconds" },
  { value: "10000", label: "10.0 seconds" },
];

export class AutoSyncArmModal extends Modal {
  private plugin: VaultFleetSyncPlugin;
  private onComplete?: () => void;

  constructor(
    app: App,
    plugin: VaultFleetSyncPlugin,
    onComplete?: () => void
  ) {
    super(app);
    this.plugin = plugin;
    this.onComplete = onComplete;
  }

  public onOpen(): void {
    this.modalEl.addClass("vfs-modal-wide");
    this.modalEl.addClass("vfs-autosync-modal");
    this.render();
  }

  public onClose(): void {
    this.contentEl.empty();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();

    const state = this.plugin.getFleetState();
    const snapshot = this.plugin.getSyncEngine().buildFleetSnapshot(state);
    const alreadyArmed = Boolean(state.autoSync?.enabled);
    const uiTheme = contentEl.ownerDocument.body.classList.contains("theme-light")
      ? "light"
      : "dark";

    renderFleetModalHeader(
      this,
      alreadyArmed
        ? "Configure live fleet auto-sync"
        : "Arm live fleet auto-sync",
      "Auto-Sync Configuration"
    );

    const draft: AutoSyncSettings = {
      ...state.autoSync,
      recentLog: [...(state.autoSync?.recentLog || [])],
    };

    const existingVaults = snapshot.vaults.filter(
      (v) => v.exists && v.hasObsidianDir
    );
    const vaultIncluded = new Map<string, boolean>();
    for (const v of existingVaults) {
      vaultIncluded.set(
        v.config.path,
        v.config.enabledInFleet && !v.config.excludeFromAutoSync
      );
    }

    const warningBox = contentEl.createDiv({ cls: "vfs-autosync-warning-box" });
    const iconHost = warningBox.createDiv({ cls: "vfs-autosync-warning-icon" });
    appendSafeSvg(iconHost, renderAutoSyncBeaconSVG(true, uiTheme, "md", "crimson"));

    const warnCopy = warningBox.createDiv({ cls: "vfs-autosync-warning-copy" });
    warnCopy.createDiv({
      cls: "vfs-autosync-warning-title",
      text: "Automatic cross-vault writes",
    });
    const list = warnCopy.createEl("ul", { cls: "vfs-autosync-warning-list" });
    list.createEl("li", {
      text: `Watches your vault plugins folder (plus snippets or themes if enabled) with a ${(
        draft.debounceMs / 1000
      ).toFixed(1)}s debounce delay.`,
    });
    list.createEl("li", {
      text: "Automatically pushes newly installed items and strictly newer versions to selected fleet vaults.",
    });
    list.createEl("li", {
      text: "Never auto-deletes, never downgrades, and never touches data.json settings or secrets.",
    });
    list.createEl("li", {
      text: "Verifies manifest.json and main.js integrity, prevents multi-window loops, and saves rollback snapshots before every write.",
    });

    const scopeCard = contentEl.createDiv({ cls: "vfs-autosync-modal-section" });
    scopeCard.createDiv({
      cls: "vfs-autosync-section-label",
      text: "What to sync automatically",
    });

    let enableNewInput: HTMLInputElement | null = null;
    let enableNewLabel: HTMLLabelElement | null = null;
    let validationEl: HTMLDivElement | null = null;
    let armBtnRef: ButtonComponent | null = null;

    const updateValidation = (): void => {
      const hasCategory =
        draft.communityPlugins || draft.cssSnippets || draft.themes;
      let includedCount = 0;
      for (const v of snapshot.vaults) {
        if (v.config.enabledInFleet && vaultIncluded.get(v.config.path)) {
          includedCount++;
        }
      }

      if (enableNewInput && enableNewLabel) {
        enableNewInput.disabled = !draft.communityPlugins;
        if (!draft.communityPlugins) {
          enableNewLabel.addClass("is-disabled");
        } else {
          enableNewLabel.removeClass("is-disabled");
        }
      }

      if (!hasCategory) {
        validationEl?.setText(
          "Select at least one category (plugins, snippets, or themes)."
        );
        armBtnRef?.setDisabled(true);
      } else if (includedCount < 2) {
        validationEl?.setText(
          "Select at least two active vaults for live auto-sync."
        );
        armBtnRef?.setDisabled(true);
      } else {
        validationEl?.setText("");
        armBtnRef?.setDisabled(false);
      }
    };

    const addCheckbox = (
      parent: HTMLElement,
      labelText: string,
      initial: boolean,
      onChange: (checked: boolean) => void
    ): { label: HTMLLabelElement; input: HTMLInputElement } => {
      const label = parent.createEl("label", { cls: "vfs-inline-toggle" });
      const input = label.createEl("input", { type: "checkbox" });
      input.checked = initial;
      input.addEventListener("change", () => {
        onChange(input.checked);
        updateValidation();
      });
      label.createSpan({ text: labelText });
      return { label, input };
    };

    const scopeGrid = scopeCard.createDiv({ cls: "vfs-autosync-checkbox-grid" });
    addCheckbox(
      scopeGrid,
      "Community plugins (new and newer versions)",
      draft.communityPlugins,
      (checked) => {
        draft.communityPlugins = checked;
      }
    );
    const enableNewRow = addCheckbox(
      scopeGrid,
      "Enable newly pushed plugins in target vaults",
      draft.enableNewPlugins,
      (checked) => {
        draft.enableNewPlugins = checked;
      }
    );
    enableNewLabel = enableNewRow.label;
    enableNewInput = enableNewRow.input;

    addCheckbox(
      scopeGrid,
      "CSS snippets (new and newer edits)",
      draft.cssSnippets,
      (checked) => {
        draft.cssSnippets = checked;
      }
    );
    addCheckbox(
      scopeGrid,
      "Themes (new and newer versions)",
      draft.themes,
      (checked) => {
        draft.themes = checked;
      }
    );
    addCheckbox(
      scopeGrid,
      "Show sync notifications",
      draft.showToasts,
      (checked) => {
        draft.showToasts = checked;
      }
    );

    const debounceSetting = new Setting(contentEl)
      .setName("Debounce delay")
      .setDesc(
        "Waits this long after the last file write before syncing, so plugin updates settle cleanly."
      )
      .addDropdown((dd) => {
        const currentStr = String(draft.debounceMs);
        let matched = false;
        for (const opt of DEBOUNCE_CHOICES) {
          dd.addOption(opt.value, opt.label);
          if (opt.value === currentStr) matched = true;
        }
        if (!matched) {
          dd.addOption(currentStr, `${(draft.debounceMs / 1000).toFixed(1)} seconds`);
        }
        dd.setValue(currentStr);
        dd.onChange((val) => {
          draft.debounceMs = Number(val);
        });
      });
    debounceSetting.settingEl.addClass("vfs-autosync-debounce-setting");

    const vaultsCard = contentEl.createDiv({ cls: "vfs-autosync-modal-section" });
    vaultsCard.createDiv({
      cls: "vfs-autosync-section-label",
      text: "Participating vaults",
    });
    const vaultsGrid = vaultsCard.createDiv({ cls: "vfs-secrets-vault-strip" });

    for (const v of existingVaults) {
      const paused = !v.config.enabledInFleet;
      const chip = vaultsGrid.createEl("label", {
        cls: `vfs-secret-vault-chip${
          paused || !vaultIncluded.get(v.config.path) ? " is-excluded" : ""
        }`,
      });
      const cb = chip.createEl("input", { type: "checkbox" });
      cb.checked = !paused && Boolean(vaultIncluded.get(v.config.path));
      cb.disabled = paused;
      cb.addEventListener("change", () => {
        vaultIncluded.set(v.config.path, cb.checked);
        if (cb.checked) {
          chip.removeClass("is-excluded");
        } else {
          chip.addClass("is-excluded");
        }
        updateValidation();
      });
      const suffix = paused
        ? " (paused in fleet roster)"
        : v.isCurrentVault
        ? " (current)"
        : "";
      chip.createSpan({ text: `${v.config.name}${suffix}` });
    }

    validationEl = contentEl.createDiv({ cls: "vfs-error-text" });

    const footer = contentEl.createDiv({ cls: "vfs-modal-footer" });
    const leftBtns = footer.createDiv({ cls: "vfs-btn-row" });
    if (alreadyArmed) {
      const disarmBtn = new ButtonComponent(leftBtns)
        .setButtonText("⏹ Disarm auto-sync")
        .onClick(async () => {
          await this.plugin.disarmAutoSync(false);
          this.close();
          this.onComplete?.();
        });
      disarmBtn.buttonEl.addClass("vfs-btn-disarm");
    }

    const rightBtns = footer.createDiv({ cls: "vfs-btn-row" });
    new ButtonComponent(rightBtns)
      .setButtonText("Cancel")
      .onClick(() => this.close());

    armBtnRef = new ButtonComponent(rightBtns)
      .setButtonText(
        alreadyArmed ? "Save auto-sync settings" : "🔴 Arm live fleet auto-sync"
      )
      .onClick(async () => {
        armBtnRef?.setDisabled(true);
        const exclusions: Record<string, boolean> = {};
        for (const v of snapshot.vaults) {
          if (v.config.enabledInFleet) {
            exclusions[v.config.path] = !vaultIncluded.get(v.config.path);
          }
        }
        await this.plugin.armAutoSync(
          {
            ...draft,
            enabled: true,
          },
          exclusions
        );
        this.close();
        this.onComplete?.();
      });
    armBtnRef.buttonEl.addClass("mod-warning");
    armBtnRef.buttonEl.addClass("vfs-btn-crimson");

    updateValidation();
  }
}
