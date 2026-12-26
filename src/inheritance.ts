import {
  GlobalFleetPolicy,
  RolePresetPolicy,
  SharedFleetState,
  TrackedVaultConfig,
  VaultRoleProfile,
} from "./types";

export type PolicyExclusionCategory =
  | "plugin"
  | "snippet"
  | "theme"
  | "core-plugin";

export type ExclusionOrigin = "global" | "role" | "vault";

export interface EffectiveVaultPolicy {
  inheritsGlobal: boolean;
  isolatedVault: boolean;
  effectiveExcludedPlugins: string[];
  effectiveExcludedSnippets: string[];
  effectiveExcludedThemes: string[];
  effectiveExcludedCorePlugins: string[];
  pluginOrigin: Record<string, ExclusionOrigin>;
  snippetOrigin: Record<string, ExclusionOrigin>;
  themeOrigin: Record<string, ExclusionOrigin>;
  coreOrigin: Record<string, ExclusionOrigin>;
  inheritedCount: number;
  vaultOnlyCount: number;
}

const ROLE_LABELS: Record<VaultRoleProfile, string> = {
  full: "Full workstation",
  lite: "Lite reading",
  reference: "Reference archive",
  custom: "Custom role",
};

const ALL_ROLES: VaultRoleProfile[] = ["full", "lite", "reference", "custom"];

function dedupeStrings(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  out.sort((a, b) => a.localeCompare(b));
  return out;
}

function createEmptyRolePreset(role: VaultRoleProfile): RolePresetPolicy {
  return {
    label: ROLE_LABELS[role],
    inheritGlobal: true,
    excludedPlugins: [],
    excludedSnippets: [],
    excludedThemes: [],
    excludedCorePlugins: [],
  };
}

export function createDefaultGlobalPolicy(): GlobalFleetPolicy {
  return {
    defaultExcludedPlugins: [],
    defaultExcludedSnippets: [],
    defaultExcludedThemes: [],
    defaultExcludedCorePlugins: [],
    rolePresets: {
      full: createEmptyRolePreset("full"),
      lite: createEmptyRolePreset("lite"),
      reference: createEmptyRolePreset("reference"),
      custom: createEmptyRolePreset("custom"),
    },
  };
}

export function sanitizeGlobalPolicy(raw: unknown): GlobalFleetPolicy {
  const defaults = createDefaultGlobalPolicy();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return defaults;
  }
  const obj = raw as Partial<GlobalFleetPolicy>;
  const rolePresets: Record<VaultRoleProfile, RolePresetPolicy> = {
    full: createEmptyRolePreset("full"),
    lite: createEmptyRolePreset("lite"),
    reference: createEmptyRolePreset("reference"),
    custom: createEmptyRolePreset("custom"),
  };

  if (obj.rolePresets && typeof obj.rolePresets === "object" && !Array.isArray(obj.rolePresets)) {
    for (const role of ALL_ROLES) {
      const rp = obj.rolePresets[role];
      if (!rp || typeof rp !== "object" || Array.isArray(rp)) continue;
      rolePresets[role] = {
        label:
          typeof rp.label === "string" && rp.label.trim()
            ? rp.label.trim()
            : ROLE_LABELS[role],
        inheritGlobal:
          typeof rp.inheritGlobal === "boolean" ? rp.inheritGlobal : true,
        excludedPlugins: dedupeStrings(rp.excludedPlugins),
        excludedSnippets: dedupeStrings(rp.excludedSnippets),
        excludedThemes: dedupeStrings(rp.excludedThemes),
        excludedCorePlugins: dedupeStrings(rp.excludedCorePlugins),
      };
    }
  }

  return {
    defaultExcludedPlugins: dedupeStrings(obj.defaultExcludedPlugins),
    defaultExcludedSnippets: dedupeStrings(obj.defaultExcludedSnippets),
    defaultExcludedThemes: dedupeStrings(obj.defaultExcludedThemes),
    defaultExcludedCorePlugins: dedupeStrings(obj.defaultExcludedCorePlugins),
    rolePresets,
  };
}

function resolveCategoryList(
  globalList: string[],
  roleList: string[],
  pinnedList: string[],
  vaultList: string[],
  useGlobal: boolean
): { effective: string[]; origin: Record<string, ExclusionOrigin>; inherited: number; vaultOnly: number } {
  const origin: Record<string, ExclusionOrigin> = {};
  const pinnedSet = new Set(pinnedList);
  const vaultSet = new Set(vaultList);

  if (useGlobal) {
    for (const id of globalList) {
      if (!pinnedSet.has(id)) {
        origin[id] = "global";
      }
    }
  }
  for (const id of roleList) {
    if (!pinnedSet.has(id)) {
      origin[id] = "role";
    }
  }
  // Per-vault exclusions ALWAYS win over global, role, and pinnedIncludes.
  for (const id of vaultSet) {
    origin[id] = "vault";
  }

  const effective = Object.keys(origin).sort((a, b) => a.localeCompare(b));
  let inherited = 0;
  let vaultOnly = 0;
  for (const id of effective) {
    if (origin[id] === "vault") vaultOnly++;
    else inherited++;
  }
  return { effective, origin, inherited, vaultOnly };
}

/**
 * Resolves effective exclusions for a vault following strict precedence:
 *   1. Global defaults (when vault & role inheritGlobal !== false)
 *   2. Role preset defaults (for vault.profile)
 *   3. Minus vault.pinnedIncludes (explicit opt-in overrides of inherited exclusions)
 *   4. Plus vault.excluded* (per-vault exclusions ALWAYS win)
 */
export function resolveEffectiveVaultPolicy(
  state: SharedFleetState | undefined | null,
  vault: TrackedVaultConfig
): EffectiveVaultPolicy {
  const gp = state?.globalPolicy
    ? sanitizeGlobalPolicy(state.globalPolicy)
    : createDefaultGlobalPolicy();
  const rolePreset = gp.rolePresets[vault.profile] || createEmptyRolePreset("custom");
  const inheritsGlobal =
    vault.inheritGlobalPolicy !== false && rolePreset.inheritGlobal !== false;
  const pinned = vault.pinnedIncludes || {};

  const plugins = resolveCategoryList(
    gp.defaultExcludedPlugins,
    rolePreset.excludedPlugins,
    dedupeStrings(pinned.plugins),
    dedupeStrings(vault.excludedPlugins),
    inheritsGlobal
  );
  const snippets = resolveCategoryList(
    gp.defaultExcludedSnippets,
    rolePreset.excludedSnippets,
    dedupeStrings(pinned.snippets),
    dedupeStrings(vault.excludedSnippets),
    inheritsGlobal
  );
  const themes = resolveCategoryList(
    gp.defaultExcludedThemes,
    rolePreset.excludedThemes,
    dedupeStrings(pinned.themes),
    dedupeStrings(vault.excludedThemes),
    inheritsGlobal
  );
  const core = resolveCategoryList(
    gp.defaultExcludedCorePlugins,
    rolePreset.excludedCorePlugins,
    dedupeStrings(pinned.corePlugins),
    dedupeStrings(vault.excludedCorePlugins),
    inheritsGlobal
  );

  return {
    inheritsGlobal,
    isolatedVault: Boolean(vault.isolatedVault),
    effectiveExcludedPlugins: plugins.effective,
    effectiveExcludedSnippets: snippets.effective,
    effectiveExcludedThemes: themes.effective,
    effectiveExcludedCorePlugins: core.effective,
    pluginOrigin: plugins.origin,
    snippetOrigin: snippets.origin,
    themeOrigin: themes.origin,
    coreOrigin: core.origin,
    inheritedCount:
      plugins.inherited + snippets.inherited + themes.inherited + core.inherited,
    vaultOnlyCount:
      plugins.vaultOnly + snippets.vaultOnly + themes.vaultOnly + core.vaultOnly,
  };
}

export function isItemExcludedForVault(
  state: SharedFleetState | undefined | null,
  vault: TrackedVaultConfig,
  category: PolicyExclusionCategory,
  itemId: string
): boolean {
  const eff = resolveEffectiveVaultPolicy(state, vault);
  if (category === "plugin") return eff.effectiveExcludedPlugins.includes(itemId);
  if (category === "snippet") return eff.effectiveExcludedSnippets.includes(itemId);
  if (category === "theme") return eff.effectiveExcludedThemes.includes(itemId);
  return eff.effectiveExcludedCorePlugins.includes(itemId);
}
