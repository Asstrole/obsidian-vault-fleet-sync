import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import {
  appendAporiaAtelierMark,
  appendSafeSvg,
  renderAporiaAtelierOrbSVG,
  renderFleetLogoBentoSVG,
} from "./bentoBanners";
import type VaultFleetSyncPlugin from "./main";
import { AddVaultModal, VaultExclusionsModal } from "./previewModal";
import { DataJsonSyncMode, SecretPreferredBackend } from "./types";
import { replaceSettingDropdownWithAvionicsSelect } from "./avionicsUi";
import {
  appendBetaBadge,
  appendSuiteDoctorButton,
  mountGuideQuestionIcon,
  openModalInHostDoc,
  renderUnifiedHeader,
} from "./ui/pipeline-guide-ui";

export class VaultFleetSyncSettingTab extends PluginSettingTab {
  private plugin: VaultFleetSyncPlugin;

  constructor(app: App, plugin: VaultFleetSyncPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  public display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.addClass("vfs-settings-root");

    const theme = containerEl.ownerDocument.body.classList.contains("theme-light")
      ? "light"
      : "dark";
    const uhead = renderUnifiedHeader(containerEl, this.app, {
      variant: "modal",
      extraClass: "vfs-settings-brand",
      rightClass: "vfs-brand-right",
      tone: "fleet",
      stageId: "l5-fleet",
      bentoSvg: renderFleetLogoBentoSVG(theme),
      title: "Vault Fleet Sync",
      subtitle: "Multi-vault plugin/theme/hotkey matrix, 5 Aporia Suite channels & AES-256-GCM Secret Relay.",
    });
    const brandRight = uhead.rightEl;
    appendBetaBadge(brandRight, this.app, {
      sourcePluginId: "vault-fleet-sync",
      sourcePluginName: "Vault Fleet Sync Settings",
    });
    appendSuiteDoctorButton(brandRight, this.app, {
      compact: true,
      sourcePluginId: "vault-fleet-sync",
      sourcePluginName: "Vault Fleet Sync Settings",
    });
    const guideBtn = brandRight.createEl("button", {
      type: "button",
      cls: "aa-guide-icon-btn is-compact",
    });
    guideBtn.setAttribute(
      "aria-label",
      "Open Vault Fleet Sync, Profile Blueprints & Encrypted Secret Relay Quick Guide"
    );
    guideBtn.setAttribute("data-tooltip-position", "bottom");
    mountGuideQuestionIcon(guideBtn, 13);
    guideBtn.addEventListener("click", () => {
      this.plugin.openQuickGuideModal(guideBtn);
    });
    appendAporiaAtelierMark(brandRight, "Vault Fleet Sync Settings", {
      iconOnly: true,
    });

    const state = this.plugin.getFleetState();
    const snapshot = this.plugin.getSyncEngine().buildFleetSnapshot(state);

    const suiteDashSetting = new Setting(containerEl)
      .setName("Fleet dashboard & quick sync")
      .setDesc(
        state.lastSyncSummary
          ? `Last sync: ${new Date(state.lastSyncSummary.timestamp).toLocaleString()} (${state.lastSyncSummary.actionsCount} item(s) from ${state.lastSyncSummary.sourceVaultName} → ${state.lastSyncSummary.targetVaultNames.join(", ")})`
          : "Open the interactive Vault × Plugin matrix or run a bulk fleet sync from this vault."
      )
      .addButton((btn) =>
        btn.setButtonText("Open fleet matrix").onClick(async () => {
          await this.plugin.activateMatrixView();
        })
      )
      .addButton((btn) =>
        btn.setButtonText("Suite & blueprints").onClick(async () => {
          await this.plugin.openSuiteTab();
        })
      )
      .addButton((btn) =>
        btn
          .setButtonText("Sync from this vault…")
          .setTooltip(
            "Preview what this vault would copy into the other active vaults. Choose safe add and update, or mirror this vault exactly. Nothing is written until you confirm."
          )
          .setCta()
          .onClick(() => {
            this.plugin.openSyncPreview(this.plugin.getCurrentVaultPath(), {
              onAfterSync: () => this.display(),
            });
          })
      );
    suiteDashSetting.settingEl.dataset.settingId = "suiteSync";

    const hiddenCount = Object.values(state.vaults).filter((v) => v.hidden).length;
    const rosterHeading = new Setting(containerEl)
      .setName("Vault names")
      .setDesc(
        "Auto-discovered from Obsidian's registry plus any folders you add. Toggle vaults on/off, manage per-vault exclusions, or add/remove future vaults."
      )
      .setHeading()
      .addButton((btn) =>
        btn.setButtonText("Scan parent folder").onClick(async () => {
          const added = this.plugin.getRegistry().scanParentFolderForVaults(state);
          await this.plugin.saveFleetState();
          new Notice(
            added.length > 0
              ? `Discovered vault(s): ${added.join(", ")}`
              : "No new sibling vaults found in parent directory."
          );
          this.display();
        })
      )
      .addButton((btn) =>
        btn.setButtonText("+ Add vault").onClick(() => {
          openModalInHostDoc(
            new AddVaultModal(this.app, async (rawPath, customName) => {
              const res = this.plugin
                .getRegistry()
                .addManualVault(state, rawPath, customName);
              if (res.ok) {
                await this.plugin.saveFleetState();
                this.display();
              }
              return res;
            }),
            btn.buttonEl || containerEl
          );
        })
      );
    rosterHeading.settingEl.dataset.settingId = "vaultRoster";

    if (hiddenCount > 0) {
      rosterHeading.addButton((btn) =>
        btn
          .setButtonText(`Restore hidden (${hiddenCount})`)
          .onClick(async () => {
            this.plugin.getRegistry().restoreHiddenVaults(state);
            await this.plugin.saveFleetState();
            this.display();
          })
      );
    }

    for (const v of snapshot.vaults) {
      const exclCount =
        v.config.excludedPlugins.length +
        v.config.excludedSnippets.length +
        v.config.excludedThemes.length +
        v.config.excludedCorePlugins.length;

      const badgeTag = !v.exists || !v.hasObsidianDir
        ? " [Not found on disk]"
        : v.isCurrentVault
        ? " [Current vault]"
        : v.isOpenInObsidian
        ? " [Open]"
        : "";

      const vaultSetting = new Setting(containerEl)
        .setName(`${v.config.name}${badgeTag}`)
        .setDesc(
          `${v.config.path} — ${v.enabledPluginCount}/${v.installedPluginCount} plugins enabled · ${v.snippetCount} snippet(s)`
        )
        .addButton((btn) =>
          btn.setButtonText(`Exclusions (${exclCount})`).onClick(() => {
            openModalInHostDoc(
              new VaultExclusionsModal(this.app, v.config, snapshot, async () => {
                await this.plugin.saveFleetState();
                this.display();
              }),
              btn.buttonEl || containerEl
            );
          })
        );

      if (!v.isCurrentVault) {
        vaultSetting.addButton((btn) => {
          btn.buttonEl.addClass("vfs-btn-danger");
          btn.setButtonText("Remove").onClick(async () => {
            this.plugin.getRegistry().removeOrHideVault(state, v.config.path);
            await this.plugin.saveFleetState();
            this.display();
          });
        });
      }

      vaultSetting.addToggle((toggle) => {
        toggle
          .setTooltip("Include this vault in fleet syncs")
          .setValue(v.config.enabledInFleet)
          .setDisabled(v.isCurrentVault)
          .onChange(async (val) => {
            v.config.enabledInFleet = val;
            await this.plugin.saveFleetState();
            this.display();
          });
      });
    }

    new Setting(containerEl)
      .setName("Install this plugin in all active vaults")
      .setDesc(
        "Installs or updates Vault Fleet Sync itself in every active vault above and turns it on there, so the fleet matrix opens from whichever vault you are in. Your other plugins, settings, and notes are not touched."
      )
      .addButton((btn) => {
        btn.buttonEl.addClass("vfs-btn-install-fleet");
        btn.buttonEl.empty();
        const orbSpan = btn.buttonEl.createSpan({
          cls: "vfs-btn-install-fleet-orb",
          attr: { "aria-hidden": "true" },
        });
        appendSafeSvg(orbSpan, renderAporiaAtelierOrbSVG(16));
        btn.buttonEl.createSpan({
          cls: "vfs-btn-install-fleet-label",
          text: "Install in all vaults",
        });
        btn.onClick(async () => {
          await this.plugin.bootstrapSelfAcrossFleet();
          this.display();
        });
      });

    const syncScopeHeading = new Setting(containerEl).setName("Bulk sync scope").setHeading();
    syncScopeHeading.settingEl.dataset.settingId = "syncCategories";

    new Setting(containerEl)
      .setName("Sync community plugins")
      .setDesc("Copy plugin code (manifest.json, main.js, styles.css, assets) across vaults.")
      .addToggle((t) =>
        t.setValue(state.syncCategories.communityPlugins).onChange(async (val) => {
          state.syncCategories.communityPlugins = val;
          await this.plugin.saveFleetState();
        })
      );

    new Setting(containerEl)
      .setName("Auto-enable synced community plugins")
      .setDesc(
        "Additively merge plugins enabled in the source vault into target community-plugins.json without disabling target-only plugins."
      )
      .addToggle((t) =>
        t
          .setValue(state.syncCategories.enableSyncedPlugins)
          .onChange(async (val) => {
            state.syncCategories.enableSyncedPlugins = val;
            await this.plugin.saveFleetState();
          })
      );

    new Setting(containerEl)
      .setName("Sync CSS snippets")
      .setDesc("Keep shared snippets/*.css files synchronized across vaults.")
      .addToggle((t) =>
        t.setValue(state.syncCategories.cssSnippets).onChange(async (val) => {
          state.syncCategories.cssSnippets = val;
          await this.plugin.saveFleetState();
        })
      );

    new Setting(containerEl)
      .setName("Auto-enable synced CSS snippets")
      .setDesc(
        "Additively merge active snippets into target appearance.json while preserving vault-specific snippets."
      )
      .addToggle((t) =>
        t
          .setValue(state.syncCategories.enableSyncedSnippets)
          .onChange(async (val) => {
            state.syncCategories.enableSyncedSnippets = val;
            await this.plugin.saveFleetState();
          })
      );

    new Setting(containerEl)
      .setName("Sync installed themes")
      .setDesc("Copy installed theme folders (themes/*) without forcing active theme changes.")
      .addToggle((t) =>
        t.setValue(state.syncCategories.themes).onChange(async (val) => {
          state.syncCategories.themes = val;
          await this.plugin.saveFleetState();
        })
      );

    new Setting(containerEl)
      .setName("Include core plugin toggles in bulk sync")
      .setDesc(
        "Match core-plugins.json toggles (such as Bases, Canvas, Bookmarks) during bulk syncs. You can always push individual core toggles from the Fleet Matrix."
      )
      .addToggle((t) =>
        t.setValue(state.syncCategories.corePlugins).onChange(async (val) => {
          state.syncCategories.corePlugins = val;
          await this.plugin.saveFleetState();
        })
      );

    new Setting(containerEl)
      .setName("Include additive hotkeys merge in bulk sync")
      .setDesc(
        "Copy missing hotkey bindings from hotkeys.json without overwriting existing bindings in target vaults. To compare, push, overwrite, or remove individual hotkeys, open the hotkeys matrix in the fleet view."
      )
      .addToggle((t) =>
        t.setValue(state.syncCategories.hotkeysAdditive).onChange(async (val) => {
          state.syncCategories.hotkeysAdditive = val;
          await this.plugin.saveFleetState();
        })
      );

    const autoSyncHeading = new Setting(containerEl).setName("Live fleet auto-sync (autopilot)").setHeading();
    autoSyncHeading.settingEl.dataset.settingId = "autoSync";

    const autoArmed = Boolean(state.autoSync?.enabled);
    const autoVaults = snapshot.vaults.filter((v) => v.config.enabledInFleet);
    const autoEligibleCount = autoVaults.filter(
      (v) => !v.config.excludeFromAutoSync
    ).length;

    const autoStatusSetting = new Setting(containerEl)
      .setName(
        autoArmed
          ? "Live fleet auto-sync is armed"
          : "Live fleet auto-sync is off"
      )
      .setDesc(
        autoArmed
          ? `Watching enabled vaults and pushing new or newer items across ${autoEligibleCount} fleet vault(s) (additive and newer-only, rollback snapshots saved).`
          : "Opt-in watcher mode that pushes newly installed plugins and strictly newer versions automatically after a debounce delay. Never auto-deletes or downgrades."
      );

    if (autoArmed) {
      autoStatusSetting.addButton((btn) =>
        btn.setButtonText("Configure…").onClick(() => {
          this.plugin.openAutoSyncArmModal(() => this.display());
        })
      );
      autoStatusSetting.addButton((btn) => {
        btn.buttonEl.addClass("vfs-btn-disarm");
        btn.setButtonText("Disarm auto-sync").onClick(async () => {
          await this.plugin.disarmAutoSync(false);
          this.display();
        });
      });
    } else {
      autoStatusSetting.addButton((btn) =>
        btn.setButtonText("Arm live auto-sync…").onClick(() => {
          this.plugin.openAutoSyncArmModal(() => this.display());
        })
      );
    }

    autoStatusSetting.addToggle((t) =>
      t
        .setTooltip(
          autoArmed
            ? "Disarm live fleet auto-sync immediately"
            : "Opens the confirmation dialog before arming"
        )
        .setValue(autoArmed)
        .onChange(async (val) => {
          if (val) {
            // Never silently arm without showing the confirmation dialog.
            t.setValue(false);
            this.plugin.openAutoSyncArmModal(() => this.display());
          } else {
            await this.plugin.disarmAutoSync(false);
            this.display();
          }
        })
    );

    const debounceSec = Math.min(
      10,
      Math.max(1.5, Math.round((state.autoSync.debounceMs / 500)) * 0.5)
    );
    new Setting(containerEl)
      .setName("Auto-sync debounce delay")
      .setDesc(
        `Current delay: ${debounceSec.toFixed(1)} seconds after the last file write before syncing.`
      )
      .addSlider((slider) =>
        slider
          .setLimits(1.5, 10, 0.5)
          .setValue(debounceSec)
          .onChange(async (val) => {
            state.autoSync.debounceMs = Math.round(val * 1000);
            await this.plugin.saveFleetState();
            this.display();
          })
      );

    for (const v of autoVaults) {
      new Setting(containerEl)
        .setName(`Auto-sync: ${v.config.name}`)
        .setDesc(
          v.config.excludeFromAutoSync
            ? "Excluded from live auto-sync."
            : "Watches this vault and accepts additive, newer-only auto-sync updates."
        )
        .addToggle((t) =>
          t
            .setValue(!v.config.excludeFromAutoSync)
            .onChange(async (val) => {
              v.config.excludeFromAutoSync = !val;
              await this.plugin.saveFleetState();
              this.display();
            })
        );
    }

    new Setting(containerEl).setName("Safety, credentials & backups").setHeading();

    const secretSyncSetting = new Setting(containerEl)
      .setName("Local SecretStorage relay")
      .setDesc(
        "Opt-in device-local relay for Obsidian SecretStorage keys (such as Gemini, Anthropic, OpenAI, or Zotero API keys) stored owner-only (0600) outside all vault folders."
      )
      .addButton((btn) =>
        btn.setButtonText("Manage secrets").onClick(async () => {
          await this.plugin.openSecretsTab();
        })
      )
      .addToggle((t) =>
        t.setValue(state.secretSync.enabled).onChange(async (val) => {
          state.secretSync.enabled = val;
          await this.plugin.saveFleetState();
          this.display();
        })
      );
    secretSyncSetting.settingEl.dataset.settingId = "secretSync";

    if (state.secretSync.enabled) {
      new Setting(containerEl)
        .setName("Auto-pull shared secrets on vault open or focus")
        .setDesc(
          "Automatically copy missing keys from the local relay into this vault's Obsidian SecretStorage whenever you open or switch to an active vault."
        )
        .addToggle((t) =>
          t.setValue(state.secretSync.autoPullOnOpen).onChange(async (val) => {
            state.secretSync.autoPullOnOpen = val;
            await this.plugin.saveFleetState();
          })
        );

      new Setting(containerEl)
        .setName("Auto-push keys when saved in supported plugins")
        .setDesc(
          "Automatically update the local relay whenever you save or rotate an API key in a compatible plugin such as Taxonomy Triage."
        )
        .addToggle((t) =>
          t.setValue(state.secretSync.autoPushOnSave).onChange(async (val) => {
            state.secretSync.autoPushOnSave = val;
            await this.plugin.saveFleetState();
          })
        );
    }

    const encStatus = this.plugin.getSecretEncryptionStatus();
    const secretEncryptionSetting = new Setting(containerEl)
      .setName("Require OS-keychain encryption for secret relay")
      .setDesc(
        `Active backend: ${encStatus.backendLabel}. When enabled, the relay refuses to write plaintext secrets if no OS keychain is available.`
      )
      .addToggle((t) =>
        t
          .setValue(state.secretSync.requireEncryption !== false)
          .onChange(async (val) => {
            state.secretSync.requireEncryption = val;
            await this.plugin.saveFleetState();
            this.display();
          })
      );
    secretEncryptionSetting.settingEl.dataset.settingId = "secretEncryption";

    replaceSettingDropdownWithAvionicsSelect(
      new Setting(containerEl)
        .setName("Secret relay encryption backend")
        .setDesc(
          "Prefer Electron safeStorage first, then Linux secret-tool with AES-256-GCM. Keys never enter vault folders or command-line arguments."
        ),
      (dd) =>
        dd
          .addOption("auto", "Auto (OS keychain)")
          .addOption("safeStorage", "Electron safeStorage")
          .addOption("secret-tool", "Linux secret-tool + AES-256-GCM")
          .setValue(state.secretSync.preferredBackend || "auto")
          .onChange(async (val) => {
            state.secretSync.preferredBackend = val as SecretPreferredBackend;
            await this.plugin.saveFleetState();
            this.display();
          }),
      { app: this.app }
    );

    replaceSettingDropdownWithAvionicsSelect(
      new Setting(containerEl)
        .setName("Plugin settings (data.json) policy")
        .setDesc(
          "Controls whether per-plugin data.json files are included during bulk syncs. Sensitive keys (API keys, tokens, secrets, passwords) are automatically scrubbed or preserved."
        ),
      (dd) =>
        dd
          .addOption("never", "Never (isolate per-vault data.json)")
          .addOption(
            "seed-missing-scrubbed",
            "Seed only when missing (secret-scrubbed)"
          )
          .addOption(
            "overwrite-scrubbed",
            "Sync & overwrite (secret-scrubbed)"
          )
          .setValue(state.syncCategories.dataJsonMode)
          .onChange(async (val) => {
            state.syncCategories.dataJsonMode = val as DataJsonSyncMode;
            await this.plugin.saveFleetState();
          }),
      { app: this.app }
    );

    const isolateChroniclesSetting = new Setting(containerEl)
      .setName("Isolate Study Chronicles & run history per vault")
      .setDesc(
        "Enabled by default for multi-vault researchers. Protects each vault's active Study Chronicle and run memory (chronicle-history.json) from being overwritten when syncing plugins or data.json settings across vaults. Turn off only if you intentionally want data.json syncs to mirror the same active Study Chronicle across vaults."
      )
      .addToggle((t) =>
        t
          .setValue(state.syncCategories.isolateStudyChroniclesPerVault !== false)
          .onChange(async (val) => {
            state.syncCategories.isolateStudyChroniclesPerVault = val;
            await this.plugin.saveFleetState();
          })
      );
    isolateChroniclesSetting.settingEl.dataset.settingId = "isolateStudyChroniclesPerVault";

    const startupDriftSetting = new Setting(containerEl)
      .setName("Startup fleet drift check")
      .setDesc(
        "Show a subtle notice on startup if plugins in this vault are older than newer versions installed in your other vaults."
      )
      .addToggle((t) =>
        t.setValue(state.startupDriftCheck).onChange(async (val) => {
          state.startupDriftCheck = val;
          await this.plugin.saveFleetState();
        })
      );
    startupDriftSetting.settingEl.dataset.settingId = "startupDriftCheck";

    const maxBackupsSetting = new Setting(containerEl)
      .setName("Rollback snapshots retained per vault")
      .setDesc(
        "Maximum number of automatic pre-sync backups kept in each vault configuration directory."
      )
      .addSlider((slider) =>
        slider
          .setLimits(1, 25, 1)
          .setValue(state.maxBackupsPerVault)
          .onChange(async (val) => {
            state.maxBackupsPerVault = val;
            await this.plugin.saveFleetState();
          })
      );
    maxBackupsSetting.settingEl.dataset.settingId = "maxBackupsPerVault";
  }

  public renderTab(): void {
    this.display();
  }

  public getElementForDefinition(
    def?: { id?: string; name?: string } | null
  ): HTMLElement | null {
    if (!this.containerEl) return null;
    const wantId = String(def?.id ?? "").trim();
    if (wantId) {
      const tagged = Array.from(
        this.containerEl.querySelectorAll<HTMLElement>(".setting-item[data-setting-id]")
      );
      const exactId = tagged.find((el) => el.dataset.settingId === wantId);
      if (exactId) return exactId;
    }
    const want = String(def?.name ?? "").trim().toLowerCase();
    if (!want) return null;
    const items = Array.from(
      this.containerEl.querySelectorAll<HTMLElement>(".setting-item")
    );
    let partial: HTMLElement | null = null;
    for (const item of items) {
      const nameEl = item.querySelector(".setting-item-name");
      const txt = String(nameEl?.textContent ?? "").trim().toLowerCase();
      if (!txt) continue;
      if (txt === want) return item;
      if (!partial && (txt.includes(want) || want.includes(txt))) {
        partial = item;
      }
    }
    return partial;
  }

  public getSettingDefinitions(): {
    id: string;
    name: string;
    desc: string;
    type: string;
  }[] {
    return [
      {
        id: "vaultRoster",
        name: "Vault names",
        desc: "Auto-discovered Obsidian vaults, active toggles, and per-vault exclusions.",
        type: "custom",
      },
      {
        id: "syncCategories",
        name: "Bulk sync scope",
        desc: "Sync categories: community plugins, CSS snippets, themes, core plugin toggles, and hotkeys.",
        type: "custom",
      },
      {
        id: "secretSync",
        name: "Local SecretStorage relay",
        desc: "Optional disabled-by-default device-local relay outside all vaults for API keys.",
        type: "toggle",
      },
      {
        id: "autoSync",
        name: "Live fleet auto-sync (autopilot)",
        desc: "Automatically propagate changes across armed vaults with rollback snapshots.",
        type: "toggle",
      },
      {
        id: "suiteSync",
        name: "Fleet dashboard & quick sync",
        desc: "Open the Fleet Matrix and Aporia Atelier suite & blueprints (palettes, objectives, import templates, Organon blueprints, and .base views).",
        type: "custom",
      },
      {
        id: "secretEncryption",
        name: "Require OS-keychain encryption for secret relay",
        desc: "Encrypt device-local relay secrets with Electron safeStorage or Linux secret-tool AES-256-GCM.",
        type: "toggle",
      },
      {
        id: "isolateStudyChroniclesPerVault",
        name: "Isolate Study Chronicles & run history per vault",
        desc: "Default-ON Study Chronicle isolation protecting each vault's _Study_Chronicles/ folder and chronicle-history.json ledger during fleet syncs.",
        type: "toggle",
      },
      {
        id: "startupDriftCheck",
        name: "Startup fleet drift check",
        desc: "Notify on startup when plugins in this vault trail another fleet vault.",
        type: "toggle",
      },
      {
        id: "maxBackupsPerVault",
        name: "Rollback snapshots retained per vault",
        desc: "Maximum pre-sync backups kept in each vault configuration directory.",
        type: "slider",
      },
    ];
  }
}
