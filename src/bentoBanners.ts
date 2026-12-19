export type FleetTabId = "plugins" | "appearance" | "core" | "secrets" | "vaults";

export interface FleetTabBannerMeta {
  id: FleetTabId;
  icon: string;
  kicker: string;
  title: string;
  description: string;
  accent: string;
  bannerClass: string;
}

export const FLEET_TAB_BANNERS: Record<FleetTabId, FleetTabBannerMeta> = {
  plugins: {
    id: "plugins",
    icon: "🧩",
    kicker: "FLEET PLUGIN MATRIX",
    title: "Community plugins",
    description:
      "Compare installed versions, detect drift, push updates or broadcast settings, and toggle plugins across every active vault.",
    accent: "#a78bfa",
    bannerClass: "vfs-banner-plugins",
  },
  appearance: {
    id: "appearance",
    icon: "🎨",
    kicker: "VISUAL STYLING SYNC",
    title: "Snippets and themes",
    description:
      "Keep CSS snippets and community themes consistent across vaults with one-click pushes and per-vault enable toggles.",
    accent: "#ec4899",
    bannerClass: "vfs-banner-appearance",
  },
  core: {
    id: "core",
    icon: "⚙️",
    kicker: "BUILT-IN MODULES & SHORTCUTS",
    title: "Core plugins and hotkeys",
    description:
      "Align built-in core module toggles and custom keyboard shortcuts across your fleet without touching vault notes.",
    accent: "#38bdf8",
    bannerClass: "vfs-banner-core",
  },
  secrets: {
    id: "secrets",
    icon: "🔑",
    kicker: "DEVICE-LOCAL SECRETSTORAGE RELAY",
    title: "Secrets and API keys",
    description:
      "Opt-in local relay for Obsidian SecretStorage keys across your local vaults — stored owner-only outside vault folders, never synced to cloud or Git.",
    accent: "#f59e0b",
    bannerClass: "vfs-banner-secrets",
  },
  vaults: {
    id: "vaults",
    icon: "🗂️",
    kicker: "FLEET REGISTRY & ROLLBACKS",
    title: "Vault names and backups",
    description:
      "Manage registered vaults, configure per-vault exclusions, inspect pre-sync snapshots, and roll back any change safely.",
    accent: "#34d399",
    bannerClass: "vfs-banner-vaults",
  },
};

function escapeXmlAttr(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Pure-vector 144x62 Bento graphic for each Vault Fleet Sync tab, matching the
 * Researcher Suite Command Center visual language in both dark and light themes.
 */
export function renderFleetTabBentoSVG(
  tabId: FleetTabId,
  theme: "dark" | "light" = "dark"
): string {
  const meta = FLEET_TAB_BANNERS[tabId] || FLEET_TAB_BANNERS.plugins;
  const isLight = theme === "light";
  const bg = isLight ? "#f8fafc" : "#0b101b";
  const cell = isLight ? "#ffffff" : "#111827";
  const cell2 = isLight ? "#f1f5f9" : "#162033";
  const stroke = isLight ? "#cbd5e1" : "#24324a";
  const fg = isLight ? "#0f172a" : "#e2e8f0";
  const muted = isLight ? "#64748b" : "#94a3b8";
  const acc = meta.accent;

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 62" width="144" height="62" role="img" aria-label="${escapeXmlAttr(meta.title)} bento graphic">`,
    `<rect x="0.5" y="0.5" width="143" height="61" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
  ];

  if (tabId === "plugins") {
    // Left hub vault card radiating plugin sync beams to 3x2 fleet matrix on right
    parts.push(
      `<rect x="6" y="6" width="44" height="50" rx="6" fill="${cell2}" stroke="${acc}" stroke-opacity="0.65"/>`,
      `<circle cx="14" cy="15" r="3.2" fill="${acc}"/>`,
      `<rect x="20" y="13" width="23" height="4" rx="2" fill="${fg}" opacity="0.82"/>`,
      `<rect x="12" y="24" width="32" height="5" rx="2.5" fill="#10b981" opacity="0.28" stroke="#34d399" stroke-width="0.8"/>`,
      `<rect x="12" y="33" width="32" height="5" rx="2.5" fill="${acc}" opacity="0.28" stroke="${acc}" stroke-width="0.8"/>`,
      `<rect x="12" y="42" width="24" height="5" rx="2.5" fill="${muted}" opacity="0.35"/>`,
      // Broadcast beams
      `<path d="M52 21 L62 15 M52 31 L62 31 M52 41 L62 47" stroke="${acc}" stroke-width="1.35" stroke-linecap="round" opacity="0.78"/>`,
      // Right fleet matrix card (3 rows x 2 status pills)
      `<rect x="65" y="6" width="73" height="50" rx="6" fill="${cell}" stroke="${stroke}"/>`,
      `<rect x="71" y="12" width="20" height="4" rx="2" fill="${fg}" opacity="0.72"/>`,
      `<rect x="95" y="11" width="17" height="6" rx="3" fill="#10b981" opacity="0.26" stroke="#34d399" stroke-width="0.8"/>`,
      `<rect x="115" y="11" width="17" height="6" rx="3" fill="#10b981" opacity="0.26" stroke="#34d399" stroke-width="0.8"/>`,
      `<rect x="71" y="28" width="18" height="4" rx="2" fill="${muted}" opacity="0.75"/>`,
      `<rect x="95" y="27" width="17" height="6" rx="3" fill="#10b981" opacity="0.26" stroke="#34d399" stroke-width="0.8"/>`,
      `<rect x="115" y="27" width="17" height="6" rx="3" fill="#f59e0b" opacity="0.25" stroke="#f59e0b" stroke-width="0.8"/>`,
      `<rect x="71" y="44" width="21" height="4" rx="2" fill="${muted}" opacity="0.6"/>`,
      `<rect x="95" y="43" width="17" height="6" rx="3" fill="#10b981" opacity="0.26" stroke="#34d399" stroke-width="0.8"/>`,
      `<rect x="115" y="43" width="17" height="6" rx="3" fill="none" stroke="${acc}" stroke-width="0.85" stroke-dasharray="2.2 1.6"/>`
    );
  } else if (tabId === "appearance") {
    // Left theme canvas + 5 swatch dots; right top CSS snippet card; right bottom sync pills
    parts.push(
      `<rect x="6" y="6" width="58" height="50" rx="6" fill="${cell}" stroke="${acc}" stroke-opacity="0.6"/>`,
      `<rect x="12" y="12" width="22" height="24" rx="4" fill="${cell2}" stroke="${stroke}"/>`,
      `<rect x="15" y="16" width="16" height="3" rx="1.5" fill="${acc}"/>`,
      `<rect x="15" y="22" width="12" height="2.5" rx="1.25" fill="${muted}" opacity="0.7"/>`,
      `<rect x="15" y="27" width="14" height="2.5" rx="1.25" fill="${muted}" opacity="0.45"/>`,
      `<rect x="37" y="12" width="21" height="24" rx="4" fill="${isLight ? "#e2e8f0" : "#1e293b"}" stroke="${acc}" stroke-opacity="0.45"/>`,
      `<circle cx="47.5" cy="24" r="5.5" fill="${acc}" opacity="0.25" stroke="${acc}" stroke-width="1"/>`,
      `<circle cx="47.5" cy="24" r="2.2" fill="${acc}"/>`
    );
    const swatches = ["#a78bfa", "#ec4899", "#38bdf8", "#34d399", "#f59e0b"];
    swatches.forEach((col, idx) => {
      parts.push(`<circle cx="${16 + idx * 9.5}" cy="46" r="3" fill="${col}"/>`);
    });
    parts.push(
      `<rect x="70" y="6" width="68" height="23" rx="6" fill="${cell2}" stroke="${stroke}"/>`,
      `<rect x="76" y="12" width="24" height="4" rx="2" fill="${acc}" opacity="0.85"/>`,
      `<rect x="76" y="19" width="34" height="3.5" rx="1.75" fill="${muted}" opacity="0.65"/>`,
      `<rect x="115" y="13" width="17" height="9" rx="4.5" fill="#10b981" opacity="0.3" stroke="#34d399" stroke-width="0.9"/>`,
      `<circle cx="127.5" cy="17.5" r="2.8" fill="#34d399"/>`,
      `<rect x="70" y="33" width="68" height="23" rx="6" fill="${cell}" stroke="${stroke}"/>`,
      `<rect x="76" y="40" width="26" height="9" rx="4.5" fill="#10b981" opacity="0.22" stroke="#34d399" stroke-width="0.85"/>`,
      `<circle cx="83" cy="44.5" r="2.2" fill="#34d399"/>`,
      `<rect x="88" y="43" width="10" height="3" rx="1.5" fill="${fg}" opacity="0.72"/>`,
      `<rect x="106" y="40" width="26" height="9" rx="4.5" fill="none" stroke="${acc}" stroke-width="0.85" stroke-dasharray="2.4 1.6"/>`,
      `<rect x="112" y="43" width="14" height="3" rx="1.5" fill="${acc}" opacity="0.75"/>`
    );
  } else if (tabId === "core") {
    // Left card: 3 core plugin toggle switches; right card: tactile hotkey keycaps
    parts.push(
      `<rect x="6" y="6" width="62" height="50" rx="6" fill="${cell}" stroke="${stroke}"/>`,
      `<rect x="12" y="13" width="26" height="4" rx="2" fill="${fg}" opacity="0.8"/>`,
      `<rect x="44" y="11" width="18" height="8" rx="4" fill="${acc}" opacity="0.32" stroke="${acc}" stroke-width="0.9"/>`,
      `<circle cx="57.5" cy="15" r="2.6" fill="${acc}"/>`,
      `<rect x="12" y="29" width="22" height="4" rx="2" fill="${muted}" opacity="0.8"/>`,
      `<rect x="44" y="27" width="18" height="8" rx="4" fill="#10b981" opacity="0.28" stroke="#34d399" stroke-width="0.9"/>`,
      `<circle cx="57.5" cy="31" r="2.6" fill="#34d399"/>`,
      `<rect x="12" y="45" width="24" height="4" rx="2" fill="${muted}" opacity="0.55"/>`,
      `<rect x="44" y="43" width="18" height="8" rx="4" fill="${cell2}" stroke="${stroke}" stroke-width="0.9"/>`,
      `<circle cx="48.5" cy="47" r="2.6" fill="${muted}" opacity="0.7"/>`,
      // Right card: hotkey keycaps
      `<rect x="74" y="6" width="64" height="50" rx="6" fill="${cell2}" stroke="${acc}" stroke-opacity="0.55"/>`,
      `<rect x="80" y="12" width="22" height="15" rx="4" fill="${cell}" stroke="${acc}" stroke-opacity="0.75"/>`,
      `<rect x="85" y="18" width="12" height="3.2" rx="1.6" fill="${acc}"/>`,
      `<circle cx="106.5" cy="19.5" r="1.4" fill="${muted}"/>`,
      `<rect x="111" y="12" width="21" height="15" rx="4" fill="${cell}" stroke="${stroke}"/>`,
      `<rect x="117" y="18" width="9" height="3.2" rx="1.6" fill="${fg}" opacity="0.8"/>`,
      `<rect x="80" y="34" width="18" height="15" rx="4" fill="${cell}" stroke="#a78bfa" stroke-opacity="0.7"/>`,
      `<rect x="84" y="40" width="10" height="3.2" rx="1.6" fill="#a78bfa"/>`,
      `<rect x="102" y="34" width="30" height="15" rx="4" fill="${cell}" stroke="#34d399" stroke-opacity="0.7"/>`,
      `<rect x="108" y="40" width="18" height="3.2" rx="1.6" fill="#34d399"/>`
    );
  } else if (tabId === "secrets") {
    // Left vault key shield + masked dots; encrypted beams; right fleet vault key status rows
    const keyCol = isLight ? "#b45309" : acc;
    parts.push(
      `<rect x="6" y="6" width="50" height="50" rx="6" fill="${cell2}" stroke="${keyCol}" stroke-opacity="0.65"/>`,
      // Shield + key badge
      `<circle cx="20" cy="20" r="8.5" fill="${keyCol}" opacity="0.2" stroke="${keyCol}" stroke-width="1.15"/>`,
      `<circle cx="18.5" cy="19.5" r="2.7" fill="none" stroke="${keyCol}" stroke-width="1.3"/>`,
      `<path d="M21 20.5 L25.5 20.5 M24 20.5 L24 22.8" stroke="${keyCol}" stroke-width="1.3" stroke-linecap="round"/>`,
      `<rect x="32" y="15" width="18" height="3.8" rx="1.9" fill="${fg}" opacity="0.82"/>`,
      `<rect x="32" y="21.5" width="14" height="3" rx="1.5" fill="${muted}" opacity="0.6"/>`,
      // Masked key dot bar
      `<rect x="12" y="36" width="38" height="12" rx="4" fill="${cell}" stroke="${stroke}"/>`,
      `<circle cx="19" cy="42" r="1.8" fill="${keyCol}"/>`,
      `<circle cx="25" cy="42" r="1.8" fill="${keyCol}"/>`,
      `<circle cx="31" cy="42" r="1.8" fill="${keyCol}"/>`,
      `<circle cx="37" cy="42" r="1.8" fill="${keyCol}"/>`,
      `<circle cx="43" cy="42" r="1.8" fill="${keyCol}"/>`,
      // Encrypted local relay beams
      `<path d="M58 21 L68 15 M58 31 L68 31 M58 41 L68 47" stroke="${keyCol}" stroke-width="1.35" stroke-dasharray="2.4 1.8" stroke-linecap="round" opacity="0.85"/>`,
      // Right fleet vault cards with synced check badges
      `<rect x="70" y="6" width="68" height="50" rx="6" fill="${cell}" stroke="${stroke}"/>`,
      `<rect x="76" y="12" width="24" height="4" rx="2" fill="${fg}" opacity="0.78"/>`,
      `<rect x="108" y="10.5" width="24" height="7" rx="3.5" fill="#10b981" opacity="0.24" stroke="#34d399" stroke-width="0.85"/>`,
      `<circle cx="114" cy="14" r="2" fill="#34d399"/>`,
      `<rect x="76" y="29" width="20" height="4" rx="2" fill="${muted}" opacity="0.8"/>`,
      `<rect x="108" y="27.5" width="24" height="7" rx="3.5" fill="#10b981" opacity="0.24" stroke="#34d399" stroke-width="0.85"/>`,
      `<circle cx="114" cy="31" r="2" fill="#34d399"/>`,
      `<rect x="76" y="45" width="26" height="4" rx="2" fill="${muted}" opacity="0.65"/>`,
      `<rect x="108" y="43.5" width="24" height="7" rx="3.5" fill="${keyCol}" opacity="0.22" stroke="${keyCol}" stroke-width="0.85"/>`,
      `<circle cx="114" cy="47" r="2" fill="${keyCol}"/>`
    );
  } else {
    // vaults: left fleet topology graph; right top shielded snapshot; right bottom rollback timeline
    parts.push(
      `<rect x="6" y="6" width="66" height="50" rx="6" fill="${cell}" stroke="${stroke}"/>`,
      `<line x1="25" y1="31" x2="55" y2="17" stroke="${acc}" stroke-width="1.3" opacity="0.65"/>`,
      `<line x1="25" y1="31" x2="57" y2="31" stroke="#38bdf8" stroke-width="1.3" opacity="0.65"/>`,
      `<line x1="25" y1="31" x2="55" y2="45" stroke="#a78bfa" stroke-width="1.3" opacity="0.65"/>`,
      `<circle cx="25" cy="31" r="7.5" fill="${acc}" opacity="0.22" stroke="${acc}" stroke-width="1.2"/>`,
      `<circle cx="25" cy="31" r="3.4" fill="${acc}"/>`,
      `<circle cx="55" cy="17" r="4.5" fill="${cell2}" stroke="${acc}" stroke-width="1.2"/>`,
      `<circle cx="57" cy="31" r="4.5" fill="${cell2}" stroke="#38bdf8" stroke-width="1.2"/>`,
      `<circle cx="55" cy="45" r="4.5" fill="${cell2}" stroke="#a78bfa" stroke-width="1.2"/>`,
      // Right top: shielded snapshot badge
      `<rect x="78" y="6" width="60" height="23" rx="6" fill="${cell2}" stroke="${acc}" stroke-opacity="0.6"/>`,
      `<circle cx="88" cy="17.5" r="4.5" fill="${acc}" opacity="0.25" stroke="${acc}" stroke-width="1"/>`,
      `<path d="M86 17.5 L87.6 19.2 L90.6 15.8" fill="none" stroke="${acc}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`,
      `<rect x="97" y="13.5" width="34" height="3.8" rx="1.9" fill="${fg}" opacity="0.78"/>`,
      `<rect x="97" y="19.5" width="22" height="3" rx="1.5" fill="${muted}" opacity="0.6"/>`,
      // Right bottom: rollback timeline
      `<rect x="78" y="33" width="60" height="23" rx="6" fill="${cell}" stroke="${stroke}"/>`,
      `<path d="M90 48 A6.5 6.5 0 1 1 94 42" fill="none" stroke="${acc}" stroke-width="1.4" stroke-linecap="round"/>`,
      `<path d="M91.5 39.5 L94.8 42.4 L91 44" fill="none" stroke="${acc}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>`,
      `<rect x="101" y="40" width="30" height="3.5" rx="1.75" fill="#38bdf8" opacity="0.8"/>`,
      `<rect x="101" y="46.5" width="22" height="3.5" rx="1.75" fill="#a78bfa" opacity="0.7"/>`
    );
  }

  parts.push("</svg>");
  return parts.join("");
}

/**
 * Pure-vector 76x46 "logo" bento for the Vault Fleet Sync title: a violet source hub
 * (the plugin's layers glyph) beaming into a 2x2 fleet of synced vault tiles, each
 * tile tinted with one of the tab accents.
 */
export function renderFleetLogoBentoSVG(theme: "dark" | "light" = "dark"): string {
  const isLight = theme === "light";
  const bg = isLight ? "#f8fafc" : "#0b101b";
  const cell = isLight ? "#ffffff" : "#111827";
  const stroke = isLight ? "#cbd5e1" : "#24324a";
  const muted = isLight ? "#64748b" : "#94a3b8";
  const beam = isLight ? "#7c3aed" : "#a78bfa";
  const ok = isLight ? "#059669" : "#34d399";
  const gradId = `vfs-logo-hub-${theme}`;
  const hubTop = isLight ? "#8b5cf6" : "#a78bfa";
  const hubBottom = isLight ? "#5b21b6" : "#6d28d9";

  const tiles: Array<{ x: number; y: number; color: string }> = [
    { x: 40, y: 5, color: isLight ? "#db2777" : "#ec4899" },
    { x: 56, y: 5, color: isLight ? "#0284c7" : "#38bdf8" },
    { x: 40, y: 25, color: isLight ? "#b45309" : "#f59e0b" },
    { x: 56, y: 25, color: isLight ? "#059669" : "#34d399" },
  ];

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="Vault Fleet Sync logo">`,
    `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0" stop-color="${hubTop}"/><stop offset="1" stop-color="${hubBottom}"/>`,
    `</linearGradient></defs>`,
    `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
    // Source hub tile with the layers glyph
    `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gradId})"/>`,
    `<path d="M19 12.5 L28 17.5 L19 22.5 L10 17.5 Z" fill="#ffffff" opacity="0.95"/>`,
    `<path d="M10 22.5 L19 27.5 L28 22.5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>`,
    `<path d="M10 27.5 L19 32.5 L28 27.5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>`,
    // Sync beams into the fleet grid
    `<path d="M33 17 C36.5 17 36.5 12.5 40 12.5 M33 29 C36.5 29 36.5 33.5 40 33.5" fill="none" stroke="${beam}" stroke-width="1.3" stroke-linecap="round" opacity="0.85"/>`,
    `<circle cx="36.5" cy="23" r="1.6" fill="${beam}"/>`,
  ];

  for (const t of tiles) {
    parts.push(
      `<rect x="${t.x}" y="${t.y}" width="15" height="16" rx="4" fill="${cell}" stroke="${t.color}" stroke-opacity="0.55"/>`,
      `<rect x="${t.x + 3}" y="${t.y + 3.5}" width="8" height="2.4" rx="1.2" fill="${t.color}"/>`,
      `<rect x="${t.x + 3}" y="${t.y + 8.5}" width="5.5" height="2" rx="1" fill="${muted}" opacity="0.6"/>`,
      `<circle cx="${t.x + 11}" cy="${t.y + 11.5}" r="2" fill="${ok}"/>`
    );
  }

  parts.push("</svg>");
  return parts.join("");
}

export function renderAutoSyncBeaconSVG(
  armed = true,
  theme: "dark" | "light" = "dark",
  size: "sm" | "md" = "md",
  tone: "emerald" | "crimson" = "emerald"
): string {
  const px = size === "sm" ? 18 : 28;
  const isLight = theme === "light";
  const label = armed ? "Auto-sync armed beacon" : "Auto-sync standby indicator";

  if (!armed) {
    const ring = isLight ? "#94a3b8" : "#475569";
    const core = isLight ? "#64748b" : "#94a3b8";
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${px}" height="${px}" role="img" aria-label="${escapeXmlAttr(label)}" class="vfs-beacon-svg is-standby">`,
      `<circle cx="16" cy="16" r="10.5" fill="none" stroke="${ring}" stroke-width="1.6" stroke-dasharray="3 2.5" opacity="0.72"/>`,
      `<circle cx="16" cy="16" r="4.8" fill="${core}" opacity="0.75"/>`,
      `</svg>`,
    ].join("");
  }

  const isCrimson = tone === "crimson";
  const core = isCrimson
    ? isLight
      ? "#dc2626"
      : "#ef4444"
    : isLight
      ? "#059669"
      : "#10b981";
  const halo = isCrimson
    ? isLight
      ? "#b91c1c"
      : "#f87171"
    : isLight
      ? "#047857"
      : "#34d399";
  const ringStroke = core;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${px}" height="${px}" role="img" aria-label="${escapeXmlAttr(label)}" class="vfs-beacon-svg is-armed">`,
    `<circle class="vfs-beacon-ring vfs-beacon-ring-outer" cx="16" cy="16" r="8" fill="none" stroke="${ringStroke}" stroke-width="1.6" opacity="0.85"/>`,
    `<circle class="vfs-beacon-ring vfs-beacon-ring-inner" cx="16" cy="16" r="8" fill="none" stroke="${halo}" stroke-width="1.4" opacity="0.75"/>`,
    `<circle cx="16" cy="16" r="8.5" fill="${core}" opacity="0.22"/>`,
    `<circle cx="16" cy="16" r="5.6" fill="${core}" stroke="${halo}" stroke-width="1"/>`,
    `<circle cx="14.2" cy="14.2" r="1.6" fill="#ffffff" opacity="0.85"/>`,
    `</svg>`,
  ].join("");
}

export function appendSafeSvg(host: HTMLElement, svgMarkup: string): void {
  if (!host || !svgMarkup || typeof DOMParser !== "function") return;
  try {
    const parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    const svgRoot = parsed?.documentElement;
    if (svgRoot && svgRoot.nodeName.toLowerCase() === "svg") {
      host.appendChild(host.ownerDocument.importNode(svgRoot, true));
    }
  } catch {
    // Graceful fallback if SVG parsing fails in a non-DOM environment.
  }
}
