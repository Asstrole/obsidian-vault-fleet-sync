import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import type VaultFleetSyncPlugin from "./main";
import { AddVaultModal, VaultExclusionsModal } from "./previewModal";
import { DataJsonSyncMode } from "./types";

export class VaultFleetSyncSettingTab extends PluginSettingTab {
  private plugin: VaultFleetSyncPlugin;

  constructor(app: App, plugin: VaultFleetSyncPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  public display(): void {
    const { containerEl } = this;
    containerEl.empty();

    const state = this.plugin.getFleetState();
    const snapshot = this.plugin.getSyncEngine().buildFleetSnapshot(state);

    new Setting(containerEl)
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
          new AddVaultModal(this.app, async (rawPath, customName) => {
            const res = this.plugin
              .getRegistry()
              .addManualVault(state, rawPath, customName);
            if (res.ok) {
              await this.plugin.saveFleetState();
              this.display();
            }
            return res;
          }).open();
        })
      );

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
            new VaultExclusionsModal(this.app, v.config, snapshot, async () => {
              await this.plugin.saveFleetState();
              this.display();
            }).open();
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
      .addButton((btn) =>
        btn.setButtonText("Install in all vaults").onClick(async () => {
          await this.plugin.bootstrapSelfAcrossFleet();
          this.display();
        })
      );

    new Setting(containerEl).setName("Bulk sync scope").setHeading();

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

    new Setting(containerEl).setName("Live fleet auto-sync (autopilot)").setHeading();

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

    new Setting(containerEl)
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
          "Automatically update the local relay whenever you save or rotate an API key in a compatible plugin such as Taxonomy PDF Triage."
        )
        .addToggle((t) =>
          t.setValue(state.secretSync.autoPushOnSave).onChange(async (val) => {
            state.secretSync.autoPushOnSave = val;
            await this.plugin.saveFleetState();
          })
        );
    }

    new Setting(containerEl)
      .setName("Plugin settings (data.json) policy")
      .setDesc(
        "Controls whether per-plugin data.json files are included during bulk syncs. Sensitive keys (API keys, tokens, secrets, passwords) are automatically scrubbed or preserved."
      )
      .addDropdown((dd) =>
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
          })
      );

    new Setting(containerEl)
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

    new Setting(containerEl)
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
        name: "Sync categories",
        desc: "Community plugins, CSS snippets, themes, core plugin toggles, and hotkeys.",
        type: "custom",
      },
      {
        id: "secretSync",
        name: "Device-local SecretStorage relay",
        desc: "Optional disabled-by-default relay outside all vaults for API keys.",
        type: "toggle",
      },
      {
        id: "autoSync",
        name: "Live fleet auto-sync (Autopilot)",
        desc: "Automatically propagate changes across armed vaults with rollback snapshots.",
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
