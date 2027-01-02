/* Aporia Atelier — Shared Research Pipeline Guide Core (pipeline-guide-core.js)
 *
 * Single source of truth for all 9 Aporia Atelier pipeline designations (L0 -> L5),
 * color tokens (WCAG AA Dark & Light), workflow handoffs, companion plugins,
 * and pure-vector SVG pipeline diagrams.
 *
 * Pure JS: zero DOM, zero Node built-ins, zero regex lookbehinds, zero network.
 * License: MIT
 */
(function (root, factory) {
  const isDeadWrapperSafe = (obj) => {
    try {
      return Boolean(
        obj &&
          typeof Components !== "undefined" &&
          Components.utils &&
          typeof Components.utils.isDeadWrapper === "function" &&
          Components.utils.isDeadWrapper(obj)
      );
    } catch (_) {
      return true;
    }
  };
  const api = factory();
  api._rev = 10;
  const shouldReplaceLocal = (cur) => !cur || isDeadWrapperSafe(cur) || (Number(cur._rev) || 0) <= api._rev;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (typeof globalThis !== "undefined") {
    if (shouldReplaceLocal(globalThis.AporiaPipelineGuideCore)) globalThis.AporiaPipelineGuideCore = api;
  } else if (root && typeof root === "object") {
    if (shouldReplaceLocal(root.AporiaPipelineGuideCore)) root.AporiaPipelineGuideCore = api;
  }
  if (typeof window !== "undefined" && window && typeof window === "object") {
    try {
      if (shouldReplaceLocal(window.AporiaPipelineGuideCore)) window.AporiaPipelineGuideCore = api;
    } catch (_) {}
  }
  let zotRef =
    typeof Zotero !== "undefined" && Zotero && (typeof Zotero === "object" || typeof Zotero === "function")
      ? Zotero
      : null;
  if (!zotRef) {
    try {
      if (typeof Components !== "undefined" && Components.classes && Components.classes["@zotero.org/Zotero;1"]) {
        const zSvc = Components.classes["@zotero.org/Zotero;1"].getService(Components.interfaces.nsISupports);
        zotRef = (zSvc && zSvc.wrappedJSObject) || null;
      }
    } catch (_) {}
  }
  if (zotRef && (typeof zotRef === "object" || typeof zotRef === "function")) {
    try {
      const curZ = zotRef.AporiaPipelineGuideCore;
      const isBoot = Boolean((root && root._aaIsBootstrapScope === true) || typeof window === "undefined");
      if (
        !curZ ||
        isDeadWrapperSafe(curZ) ||
        (Number(curZ._rev) || 0) < api._rev ||
        (isBoot && (Number(curZ._rev) || 0) <= api._rev)
      ) {
        zotRef.AporiaPipelineGuideCore = api;
      }
    } catch (_) {}
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PIPELINE_STAGES = [
    {
      id: "l0",
      layerCode: "L0",
      shortLabel: "L0 · LIBRARY",
      stepLabel: "L0 Library",
      stageName: "Library Ingest & Hygiene",
      tagline: "Connect Zotero 7–11 locally (:23119 cross-host sync), skim with the 4-channel UV Lens, export PRISMA 2020 Flow Diagrams, screen .ris/.bib/.nbib sandboxes, find Missing From Collection co-citations, compare ⚖️ Dual-PDFs, and keep metadata spotless.",
      colorDark: "#f87171",
      colorLight: "#b91c1c",
      bgDark: "rgba(248, 113, 113, 0.14)",
      bgLight: "#fee2e2",
      borderDark: "rgba(248, 113, 113, 0.48)",
      borderLight: "#fca5a5",
      obsidianPluginId: "taxonomy-zotero-sync",
      obsidianPluginName: "Zotero Desk",
      obsidianOpenCmd: "taxonomy-zotero-sync:open-command-center",
      zoteroPluginName: "Library Sentinel",
      receivesFrom: "Raw PDFs, Zotero 7–11 Personal & Group libraries, .ris / .bib / .nbib database exports, OpenAlex seed/snowball queries, institutional proxy URLs, tablet/e-ink annotations, and multi-line bibliography blocks.",
      doesHere: "Browse 3-pane libraries over localhost:23119 (with cross-host Obsidian ⇄ Zotero session, 📌 Follow-Up, and aporia-uv-lens.json sync), skim abstracts & PDFs with the portable 4-channel UV Skim Optical Lens (6px Radar Tick Rail), compare documents in Obsidian or Zotero Desktop's 2-Document ⚖️ Dual-PDF Stage, pair Split PDF / ⧉ Pop-Out PDF & [↗ Web | ⧉] In-App Article Browsers with 6-engine Citation Chaser + OpenAIRE OA waterfall, rank 🕳️ Missing From Collection co-citations (Cited by K/N), pre-screen 📂 .ris / .bib / .nbib exports at $0.00 before import, record Namable Research Sessions (● SESSION: <Name> ▾) with 📊 PRISMA 2020 Flow Diagram SVG Lightbox (Slate | Light | Paper, .svg / 2× .png / .md / 🎁 Share Kit) & 5-section PRISMA Reports, and run Library Hygiene (including Broken Linked-File Dry-Run Relinker, Scanned/No-Text PDF ocrmypdf/Vision Pre-Flight, and Fuzzy Tag & Publisher Auto-Tag type=1 Bulk Cleaner).",
      handsOffTo: "Clean Literature Notes, full-text PDFs, PRISMA 2020 flow artifacts, and ▶ Triage Session (N) cohorts ready for Layer 1 Coding and Layer 2 Taxonomy Triage.",
      workflows: [
        "Open Zotero Desk (Library, Search & Loupe, Dual-PDF, E-Ink, Migration — or Zotero Desktop's 2-Document ⚖️ Dual-PDF Stage) to sync Personal & Group libraries plus cross-host Sentinel sessions, 📌 Follow-Up queues, and 4-channel UV Skim lenses over :23119.",
        "Open Library Sentinel to run Namable Research Sessions (● SESSION: <Name> ▾, 📊 PRISMA 2020 Flow Diagram SVG Lightbox, 5-section [📄 Report | ⧉], ✕ Skip memory, and ▶ Triage Session (N)), rank 🕳️ Missing From Collection co-citations (Cited by K/N), pre-screen 📂 Screen .ris / .bib / .nbib files ($0.00 duplicate check + embedded-abstract UV Skim), and chase citations across 6 engines + OpenAIRE.",
        "Run Library Sentinel's Library Hygiene sweep + $0.00 live filter to repair APA 7 titles, preprints, Broken Linked-File paths (dry-run relinker), Scanned/No-Text PDFs (ocrmypdf / Vision pre-flight), Fuzzy Tag & Publisher Auto-Tag (type=1) clutter, duplicates, and opaque PDF filenames before citing.",
      ],
      methodsNote: "Bibliographic records, PDF attachments, and citekey metadata were organized locally via Zotero 7–11 and audited for APA 7 title casing, duplicate entries, and preprint publication updates prior to coding.",
    },
    {
      id: "l1",
      layerCode: "L1",
      shortLabel: "L1 · CODING",
      stepLabel: "L1 Coding",
      stageName: "Close-Reading & Semantic Coding",
      tagline: "Keyboard-first 9-slot semantic color palette, hierarchical #subcode chips, and visual summary cards.",
      colorDark: "#f59e0b",
      colorLight: "#b45309",
      bgDark: "rgba(245, 158, 11, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(245, 158, 11, 0.48)",
      borderLight: "#fcd34d",
      obsidianPluginId: "taxonomy-notetaker",
      obsidianPluginName: "Taxonomy Note-Taker",
      obsidianOpenCmd: "taxonomy-notetaker:taxonomy-quick-start-guide",
      zoteroPluginName: "Taxonomy Note-Taker (Zotero)",
      receivesFrom: "Literature Notes, reading excerpts, Zotero child notes, and primary PDF passages from L0 Library.",
      doesHere: "Code arguments, findings, methods, debates, and gaps with single-keystroke Alt+1..9 highlights, underlines, and #subcode chips; skim uncoded prose with zero-mutation CSS.highlights UV Skim; pivot directly from Zotero 11's Note Editor floating selection bar (🧭 Discover · 🔎 Chase) and paper-level 🔗 Snowball, 📚 Harvest Refs, and 📌 Follow-Up actions; build Visual Summary Boxes and preserve 2-way color formatting between Obsidian and Zotero.",
      handsOffTo: "Structured 9-slot <mark> highlights and #subcode chips indexed automatically by L1.5 Qualitative Studio, L2 Triage, and L3 Constellation.",
      workflows: [
        "Press Alt+1..9 while reading any note or Zotero PDF to apply your custom 9-slot scholarly color taxonomy, or use Zotero 11 Note Editor's floating 🧭 Discover · 🔎 Chase selection bar and paper-level 🔗 Snowball / 📚 Harvest Refs / 📌 Follow-Up actions.",
        "Attach hierarchical #theme/subcode chips, toggle zero-mutation UV Skim (aporia-uv-lens.json) on uncoded prose, and run the WCAG 2.1 AA Contrast Auditor to keep themes readable.",
        "Generate color-grouped Taxonomy Digest summary boxes with clickable page back-links in one click.",
      ],
      methodsNote: "Close-reading excerpts were coded manually across primary texts using a structured 9-category semantic color taxonomy and hierarchical subcode annotations anchored to source page locators.",
    },
    {
      id: "l15",
      layerCode: "L1.5",
      shortLabel: "L1.5 · CAQDAS",
      stepLabel: "L1.5 CAQDAS",
      stageName: "Plain-Markdown CAQDAS",
      tagline: "Qualitative codebook tree, synced audio/video transcripts, IRB Shield, Sankey audit trail, and REFI-QDA (.qdpx).",
      colorDark: "#e879f9",
      colorLight: "#a21caf",
      bgDark: "rgba(232, 121, 249, 0.14)",
      bgLight: "#fae8ff",
      borderDark: "rgba(232, 121, 249, 0.48)",
      borderLight: "#f0abfc",
      obsidianPluginId: "qualitative-studio",
      obsidianPluginName: "Qualitative Studio",
      obsidianOpenCmd: "qualitative-studio:open-qualitative-studio",
      zoteroPluginName: "Qualitative Studio (Zotero)",
      receivesFrom: "Interview transcripts (.vtt/.srt/Whisper .json), field notes, ==coded excerpts==, and L1 Note-Taker marks.",
      doesHere: "Refactor hierarchical #codes with dry-run diffs, protect participants with the local IRB Pseudonym Shield, pin or skim themes with 2-way 🟣 + UV Skim (aporia-uv-lens.json), launch 🧭 Search Literature from Codebook branches or sparse Triangulation themes, track Lincoln & Guba dependability via Codebook Evolution Sankey, triangulate quotes against Zotero literature, and stage .qdpx/.qdc or Triangulation memos directly into the Colleague Share Kit Cart.",
      handsOffTo: "IRB-scrubbed triangulated synthesis blocks, saturation tables, REFI-QDA (.qdpx) Share Kit bundles, and coded themes ready for L3.5 Evidence Loom.",
      workflows: [
        "Drag any code onto another in Tab 1 to preview exact Rename/Merge diffs, log your rationale to Qualitative_Audit_Trail.md, or click 🧭 Search Literature and 2-way 🟣 + UV Skim (aporia-uv-lens.json) on any theme.",
        "Use Tab 5 (Media & transcript) with Load Demo Interview or Whisper .json imports for waveform-synced cue coding and 4-channel UV Skim transcript reading.",
        "Open Tab 7 (Triangulation) — clicking 🧭 Search Literature on sparse empirical themes — or Tab 8 (REFI-QDA .qdpx) to align quotes beside vault literature and click Export .qdpx + Share Kit in one step.",
      ],
      methodsNote: "Qualitative transcripts and field memos were analyzed in plain-text Markdown with local participant pseudonymization, reflexive codebook audit logging, and REFI-QDA 1.0 (.qdpx) interoperability.",
    },
    {
      id: "l2",
      layerCode: "L2",
      shortLabel: "L2 · TRIAGE",
      stepLabel: "L2 Triage",
      stageName: "AI First-Pass Triage & Study Artifacts",
      tagline: "Verbatim-grounded multimodal & $0.00 offline triage, Scanned-PDF Vision auto-switch / ocrmypdf pre-flight, 8-tab Command Center + 🔧 Handyman Hygiene deep-links, L0 PRISMA 2020 Study Chronicle Appendix, 6-bay Share Kits, and NotebookLM 350k packets.",
      colorDark: "#38bdf8",
      colorLight: "#0369a1",
      bgDark: "rgba(56, 189, 248, 0.14)",
      bgLight: "#e0f2fe",
      borderDark: "rgba(56, 189, 248, 0.48)",
      borderLight: "#7dd3fc",
      obsidianPluginId: "taxonomy-pdf-triage",
      obsidianPluginName: "Taxonomy Triage & Command Center",
      obsidianOpenCmd: "taxonomy-pdf-triage:open-command-center",
      zoteroPluginName: "Taxonomy Triage (Zotero)",
      receivesFrom: "PDFs, EPUBs, HTML, transcripts, ▶ Triage Session (N) Discovery Session cohorts, and Research Objectives from L0 Library and L1 Coding.",
      doesHere: "Run verbatim-verified AI or $0.00 deterministic offline 9-slot highlighting aligned with Research Objectives (with automatic Scanned/No-Text PDF Vision fallback or ocrmypdf Sentinel pre-flight guidance), inspect active papers in Research Radar with portable 4-channel UV Skim highlighting & Discovery Session referrals, track end-to-end L0–L5 Study Chronicles (with L0 PRISMA 2020 Identification & Screening Methods Appendix + 📊 PRISMA 2020 card launcher and 🔧 Handyman Broken-Link / Scanned-PDF deep-links), package privacy-scrubbed 6-bay Colleague Share Kits, compile 350k NotebookLM packets, and export FSRS-4.5 Anki .apkg decks.",
      handsOffTo: "Grounded 9-slot summaries, Research Radar cards, 6-bay Share Kits, and study packets feeding L3 Constellation and L3.5 Evidence Loom.",
      workflows: [
        "Open Triage Studio (from Zotero Desk :23119 direct ZOTERO PDF collections, Zotero Desktop, or vault files) to choose a 1-Click Preset recipe, switch to the $0.00 Deterministic Offline provider, or automatically recover scanned/no-text PDFs (< 45 chars across >= 2 pages) via Vision or Library Sentinel ocrmypdf pre-flight.",
        "Launch the 8-tab Aporia Atelier Command Center (+ global Package & Share console & 🔧 Handyman Broken-Link / Scanned-PDF Sentinel Hygiene deep-links) to manage Palettes, Research Objectives, Assets, and the L0–L5 Study Chronicle (including the 📊 PRISMA 2020 launcher & L0 PRISMA 2020 Methods Appendix).",
        "Package privacy-scrubbed 6-bay Colleague Share Kits (.zip with /01_Codebook/ .qdc, /06_Study_Chronicle/ & 00_Contents.md), compile 350k-word NotebookLM packets with [p. X | @citekey] anchors, or export FSRS-4.5 Anki .apkg decks.",
      ],
      methodsNote: "Candidate literature underwent human-in-the-loop first-pass screening in which extracted passages were verified character-for-character against source pagination and mapped to explicit analytical lenses.",
    },
    {
      id: "l3",
      layerCode: "L3",
      shortLabel: "L3 · SYNTHESIS",
      stepLabel: "L3 Synthesis",
      stageName: "Cross-Corpus Synthesis, 5-Lens Matrix & Graph",
      tagline: "100% offline 5-Lens Interactive Synthesis Matrix, Louvain topic clusters, Swanson A-B-C structural bridges, Dialectical Pairs, and Panoramic Murals.",
      colorDark: "#a78bfa",
      colorLight: "#5b21b6",
      bgDark: "rgba(167, 139, 250, 0.15)",
      bgLight: "#ede9fe",
      borderDark: "rgba(167, 139, 250, 0.5)",
      borderLight: "#c4b5fd",
      obsidianPluginId: "taxonomy-constellation",
      obsidianPluginName: "Taxonomy Constellation",
      obsidianOpenCmd: "taxonomy-constellation:open-constellation",
      zoteroPluginName: "Taxonomy Constellation & Matrix (Zotero)",
      receivesFrom: "Coded Literature Notes, 9-slot highlights, Gold cross-PDF links, and L2 Triage summaries across your corpus.",
      doesHere: "Compare papers across 5 scholarly lenses in the Interactive Synthesis Matrix (Obsidian .base & standalone Zotero window with live 2-way #tier/*, #prisma/*, #stance/* tag parity and 2-way latched 🧵 + Evidence Loom verbatim passage staging in Passage Inspector), map Louvain clusters, surface Swanson A-B-C structural holes, pivot open gaps directly into Library Sentinel via 🧭 Fill Gap in Sentinel & 📌 + Follow-Up (across Slot 7 Open Gaps, Swanson A-B-C bridges, and 🦉 Reviewer #2), compose Dialectical Pairs, and render 5-Zone Panoramic Synthesis Murals.",
      handsOffTo: "Synthesized bridge cards, staged 🧵 + Evidence Loom verbatim passages, 5-Lens Matrix tables, Dialectical Pairs, and thematic cluster assignments ready to weave into L3.5 Evidence Loom.",
      workflows: [
        "Open the 5-Lens Synthesis Matrix (Obsidian Synthesis_Matrix.base or Zotero Tools → Open Synthesis Matrix) to assign 2-way Reading Tiers, PRISMA stages, and Toulmin stances while staging verbatim passages into Evidence Loom via 2-way latched 🧵 + Evidence Loom.",
        "Open Constellation Graph & hold Shift (UV Blacklight) — or run 🦉 Reviewer #2 — to uncover Swanson A-B-C bridges and unanswered Slot 7 gaps, clicking 🧭 Fill Gap in Sentinel or 📌 + Follow-Up to resolve missing scholarship.",
        "Compose Dual-Paper Dialectical Pairs or export 5-Zone Panoramic Murals and .md/.csv synthesis matrices straight into Evidence Loom.",
      ],
      methodsNote: "Cross-corpus thematic patterns, conceptual bridges across non-citing subfields, and contrasting empirical positions were examined offline across coded passages to inform synthesis.",
    },
    {
      id: "l35",
      layerCode: "L3.5",
      shortLabel: "L3.5 · DRAFTING",
      stepLabel: "L3.5 Drafting",
      stageName: "Manuscript Drafting & R&R Studio",
      tagline: "Zero-CLI pure-JS manuscript outliner, epistemic balance meters (N_eff), OOXML .docx/.tex/.typ export, and R&R Rebuttals.",
      colorDark: "#fb923c",
      colorLight: "#c2410c",
      bgDark: "rgba(251, 146, 60, 0.14)",
      bgLight: "#ffedd5",
      borderDark: "rgba(251, 146, 60, 0.48)",
      borderLight: "#fdba74",
      obsidianPluginId: "evidence-loom",
      obsidianPluginName: "Evidence Loom",
      obsidianOpenCmd: "evidence-loom:open-evidence-loom",
      zoteroPluginName: "Evidence Loom (Zotero)",
      receivesFrom: "Literature quotes (L1), triangulated empirical blocks (L1.5), and Dialectical Pairs / bridges / staged Synthesis Matrix passages (L3).",
      doesHere: "Auto-weave or drag evidence cards (including externally staged Synthesis Matrix passages) into manuscript sections, trigger 🧭 Discover Evidence from Outline Loom sections, inspect author/group diversity (N_eff), 9-slot readiness & the BAL▸ <= 5yr · Median · Preprints · 2nd-hand Reference Recency & Balance Telemetry Strip before drafting, compile directly to Word .docx / .tex / .qmd / .typ, chase cited reviewer sources in R&R Rebuttal via 🔎 Chase Reviewer Refs (N), and stage deliverables straight into the Share Kit Cart.",
      handsOffTo: "Submission-ready manuscripts and R&R packets staged in the Share Kit Cart and gated by L4 Citation Provenance Auditor.",
      workflows: [
        "Click Auto-Weave (hydrating staged Synthesis Matrix 🧵 + Evidence Loom passages automatically), trigger 🧭 Discover Evidence on sparse sections, and check Evidence Meters + the BAL▸ Reference Recency & Balance strip.",
        "Use Export .docx / .tex / .qmd / .typ & Add to Share Cart to compile Word margin comments and Zotero CSL_CITATION fields with zero Pandoc CLI.",
        "Import advisor .docx margin comments or Reviewer decision letters into R&R Rebuttal, click 🔎 Chase Reviewer Refs (N) to verify reviewer-suggested citations in Library Sentinel, and click Export & Add to Share Cart.",
      ],
      methodsNote: "Manuscript sections were constructed from page-anchored evidence cards while monitoring voice diversity (Shannon/Simpson effective source representation) and contrasting scholarly perspectives.",
    },
    {
      id: "l4",
      layerCode: "L4",
      shortLabel: "L4 · AUDIT",
      stepLabel: "L4 Audit",
      stageName: "Citation Verification & Integrity",
      tagline: "Verbatim quote verification, page-locator diffing, BAL▸ Recency & Balance telemetry, ambient CM6 gutter telemetry, .docx/.odt audits, and Retraction Shield.",
      colorDark: "#fbbf24",
      colorLight: "#b45309",
      bgDark: "rgba(251, 191, 36, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(251, 191, 36, 0.5)",
      borderLight: "#fcd34d",
      obsidianPluginId: "citation-provenance",
      obsidianPluginName: "Citation Provenance Auditor",
      obsidianOpenCmd: "citation-provenance:open-sidebar",
      zoteroPluginName: "Citation Provenance (Zotero)",
      receivesFrom: "Markdown drafts, compiled L3.5 Evidence Loom manuscripts, and external Word .docx / LibreOffice .odt files.",
      doesHere: "Match every direct quote character-for-character against source PDFs, verify printed page numbers, monitor the BAL▸ <= 5yr · Median · Preprints · 2nd-hand Reference Recency & Balance Telemetry Strip, toggle ALL (N) findings visibility in 1 click, hand off missing/paywalled sources via 🔎 Chase in Sentinel & 📌 + Follow-Up, display emerald/amber/crimson CM6 editor pills with 1-click page Quick-Fix, check Crossref/OpenAlex retractions on demand, and sign CSV/Markdown certificates.",
      handsOffTo: "Verified submission drafts, tct_audit frontmatter integrity badges, and auditable Provenance Certificates.",
      workflows: [
        "Run Audit current note or right-click any .docx/.odt manuscript to verify verbatim quotes, Zotero CSL_CITATION fields, and the BAL▸ <= 5yr · Median · Preprints · 2nd-hand Reference Recency & Balance Telemetry Strip offline.",
        "Enable the Ambient CM6 Citation Gutter to hover [@citekey, p. X] for an instant source/PDF loupe and 1-click page fixes, or hand off missing citations via 🔎 Chase in Sentinel & 📌 + Follow-Up.",
        "Run opt-in Check retractions prior to journal submission and archive or stage the signed Markdown/CSV certificate into your Share Kit.",
      ],
      methodsNote: "All direct quotations, page locators, and reference entries in the manuscript draft were audited offline against primary PDF text layers and checked against Crossref and OpenAlex retraction metadata.",
    },
    {
      id: "l5-ai",
      layerCode: "L5",
      shortLabel: "L5 · WORKBENCH",
      stepLabel: "L5 Workbench",
      stageName: "Multi-Model AI Workbench",
      tagline: "Interactive multi-provider research chat, visual Blueprint Studio, F4 Suite Doctor, and IRB-scrubbed scholarly reasoning.",
      colorDark: "#c084fc",
      colorLight: "#7e22ce",
      bgDark: "rgba(192, 132, 252, 0.14)",
      bgLight: "#f3e8ff",
      borderDark: "rgba(192, 132, 252, 0.5)",
      borderLight: "#d8b4fe",
      obsidianPluginId: "atelier-organon",
      obsidianPluginName: "Atelier Organon",
      obsidianOpenCmd: "atelier-organon:open-workbench",
      zoteroPluginName: "Atelier Organon (Zotero)",
      receivesFrom: "Active notes, Zotero PDFs, Research Objectives, and IRB Shield mappings across L0–L4.",
      doesHere: "Switch seamlessly between local models (Ollama/LM Studio), CLI agents, and cloud LLMs (auto-scrubbed via IRB Shield) to run grounded scholarly critiques, structured Visual Blueprints, and F4 Organon Suite Doctor diagnostics.",
      handsOffTo: "Refined notes, structured visual blueprints, and grounded synthesis prose back into your vault or Zotero notes.",
      workflows: [
        "Attach active notes or Zotero selections as explicit context and compare reasoning across local or cloud models.",
        "Trigger /blueprints for visual scholarly diagrams, argumentation critiques, and methodology stress-tests (with protected AO_USER note zones).",
        "Press F4 anytime to open Organon Suite Doctor with 160+/110+-selector Privacy Blur Veil, Capture Cart v2 (⚠️ Unredacted guard, batch ✨ Smart Black-out, ⊞ 2-Col Grid), and scrubbed GitHub issue reporting.",
      ],
      methodsNote: "Analytical dialogues and critique prompts were grounded in explicit source excerpts with local identifier redaction and strict separation between researcher-authored prose and assistant output.",
    },
    {
      id: "l5-fleet",
      layerCode: "L5",
      shortLabel: "L5 · FLEET",
      stepLabel: "L5 Fleet & MCP",
      stageName: "Multi-Vault Sync & Agent MCP",
      tagline: "Synchronize plugins, themes, hotkeys, 7 portable Suite channels, and encrypted secrets across all vaults — plus 35-tool / 8-resource local MCP for AI agents.",
      colorDark: "#a78bfa",
      colorLight: "#6d28d9",
      bgDark: "rgba(167, 139, 250, 0.15)",
      bgLight: "#ede9fe",
      borderDark: "rgba(167, 139, 250, 0.50)",
      borderLight: "#c4b5fd",
      obsidianPluginId: "vault-fleet-sync",
      obsidianPluginName: "Vault Fleet Sync",
      obsidianOpenCmd: "vault-fleet-sync:open-fleet-matrix",
      zoteroPluginName: "Aporia Atelier MCP (Python CLI · 35 tools · 8 resources · 6 prompts)",
      receivesFrom: "Installed Aporia Atelier plugins, themes, CSS snippets, hotkeys, 7 Suite channels (_Constellation_Exports/*.base, aporia-frontmatter-map.json, aporia-uv-lens.json), OS keychain secrets, and Zotero/Obsidian corpora.",
      doesHere: "Keep multiple Obsidian vaults synchronized across 7 secret-free Suite channels with pre-write rollback snapshots, default-ON Per-Vault Study Chronicle Isolation, encrypted AES-256-GCM Secret Relay, and strict IRB isolation — and connect Antigravity, Claude Desktop, Cursor, or VS Code via aporia-atelier-mcp --init (35 tools incl. get_discovery_session & get_followup_queue, 8 resources, 6 prompts).",
      handsOffTo: "Consistent multi-vault research workstations and citation-grounded MCP agent sessions.",
      workflows: [
        "Pick a Source vault in Vault Fleet Sync to audit drift and push updated plugins, snippets, or hotkeys with rollback safety.",
        "Use Suite & Blueprints (7 portable channels: palettes, objectives, templates, blueprints, root/_Triage_Reports/_Constellation_Exports/*.base, aporia-frontmatter-map.json, and aporia-uv-lens.json) while Per-Vault Study Chronicle Isolation (ON by default) protects each vault's local studies.",
        "Run aporia-atelier-mcp --init to auto-configure Antigravity, Claude, Cursor, or VS Code with 35 scholarly tools (incl. get_discovery_session & get_followup_queue), 8 resources, and 6 prompts.",
      ],
      methodsNote: "Workspace configurations were versioned with per-vault Study Chronicle and IRB key isolation, exposing read-only local Model Context Protocol endpoints without external cloud dependencies.",
    },
  ];

  let _svgUid = 0;

  function escapeXml(str) {
    return String(str == null ? "" : str)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  const PIPELINE_STAGE_VARIANTS = {
    "l0-sentinel": Object.assign({}, PIPELINE_STAGES[0], {
      id: "l0-sentinel",
      guidePageId: "l0",
      shortLabel: "L0 · LIBRARY",
      colorDark: "#34d399",
      colorLight: "#047857",
      bgDark: "rgba(52, 211, 153, 0.14)",
      bgLight: "#d1fae5",
      borderDark: "rgba(52, 211, 153, 0.48)",
      borderLight: "#6ee7b7",
    }),
    "l5-doctor": Object.assign({}, PIPELINE_STAGES.find((s) => s.id === "l5-ai") || PIPELINE_STAGES[0], {
      id: "l5-doctor",
      guidePageId: "l5-ai",
      shortLabel: "L5 · DOCTOR",
      colorDark: "#34d399",
      colorLight: "#047857",
      bgDark: "rgba(52, 211, 153, 0.14)",
      bgLight: "#d1fae5",
      borderDark: "rgba(52, 211, 153, 0.48)",
      borderLight: "#6ee7b7",
    }),
  };

  function getPipelineStageById(stageId) {
    const want = String(stageId || "").trim().toLowerCase();
    if (PIPELINE_STAGE_VARIANTS[want]) return PIPELINE_STAGE_VARIANTS[want];
    return PIPELINE_STAGES.find((s) => s.id === want || s.layerCode.toLowerCase() === want || s.obsidianPluginId === want) || PIPELINE_STAGES[0];
  }

  function resolveHeaderTone(idOrStage) {
    const k = String(idOrStage || "").trim().toLowerCase();
    if (!k) return "aporia";
    if (k.includes("sentinel")) return "sentinel";
    if (k.includes("doctor")) return "doctor";
    if (k.includes("radar")) return "radar";
    if (k.includes("fleet")) return "fleet";
    if (k.includes("zotero") || k === "l0" || k.includes("template")) return "zotero";
    if (k.includes("notetaker") || k.includes("digest") || k === "l1") return "notetaker";
    if (k.includes("qual") || k.includes("caqdas") || k === "l15" || k === "l1.5") return "qual";
    if (k.includes("triage") || k.includes("command") || k.includes("objective") || k.includes("chronicle") || k === "l2") return "triage";
    if (k.includes("constellation") || k.includes("tag-tree") || k.includes("synthesis") || k === "l3") return "constellation";
    if (k.includes("loom") || k.includes("draft") || k === "l35" || k === "l3.5") return "loom";
    if (k.includes("provenance") || k.includes("audit") || k === "l4") return "provenance";
    if (k.includes("organon") || k.includes("blueprint") || k === "l5-ai") return "organon";
    return "aporia";
  }

  function renderPipelineHeaderBentoSVG(theme) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const border = isLight ? "#cbd5e1" : "#24324a";
    const cell = isLight ? "#ffffff" : "#111827";
    const gid = `aa-pipe-hub-${isLight ? "l" : "d"}-${++_svgUid}`;
    const dots = ["#f87171", "#2dd4bf", "#e879f9", "#38bdf8", "#a78bfa", "#fb923c", "#fbbf24", "#c084fc", "#34d399"];
    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="Aporia Atelier Pipeline logo">`,
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs>`,
      `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${border}" stroke-width="1"/>`,
      `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gid})"/>`,
      `<path d="M 13.5 30 L 19 15 L 24.5 30" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
      `<line x1="15.5" y1="25.2" x2="22.5" y2="25.2" stroke="#ddd6fe" stroke-width="1.5" stroke-linecap="round"/>`,
      `<circle cx="19" cy="25.2" r="1.8" fill="#ffffff"/>`,
      `<rect x="38" y="5" width="33" height="36" rx="6" fill="${cell}" stroke="${border}" stroke-width="0.9"/>`,
    ];
    for (let i = 0; i < 9; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      parts.push(`<circle cx="${45.5 + col * 9}" cy="${13 + row * 10}" r="2.7" fill="${dots[i]}"/>`);
    }
    parts.push(`</svg>`);
    return parts.join("");
  }

  function renderPipelineFlowSVG(activeStageId, theme) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#070b14";
    const border = isLight ? "#cbd5e1" : "#24324a";
    const cardBg = isLight ? "#ffffff" : "#111827";
    const fg = isLight ? "#0f172a" : "#f8fafc";
    const muted = isLight ? "#475569" : "#94a3b8";

    const W = 800;
    const H = 104;
    const padX = 12;
    const gap = 10;
    const n = PIPELINE_STAGES.length;
    const boxW = Math.floor((W - padX * 2 - gap * (n - 1)) / n);
    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Aporia Atelier End-to-End Scholarly Pipeline">`,
      `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="${bg}" stroke="${border}"/>`,
      `<text x="16" y="21" fill="${muted}" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700">END-TO-END RESEARCH FLOW — CLICK ANY STAGE BELOW OR IN THE STEPPER ABOVE</text>`,
    ];

    for (let i = 0; i < n; i++) {
      const st = PIPELINE_STAGES[i];
      const x = padX + i * (boxW + gap);
      const y = 32;
      const h = 58;
      const accent = isLight ? st.colorLight : st.colorDark;
      const isCur = st.id === activeStageId;
      parts.push(
        `<g class="aa-pipe-svg-node" data-stage-id="${escapeXml(st.id)}">`,
        `<rect x="${x}" y="${y}" width="${boxW}" height="${h}" rx="7" fill="${cardBg}" stroke="${accent}" stroke-width="${isCur ? "2.2" : "1.1"}" stroke-opacity="${isCur ? "1" : "0.65"}"/>`,
        `<rect x="${x}" y="${y}" width="${boxW}" height="4" rx="2" fill="${accent}"/>`,
        `<text x="${x + boxW / 2}" y="${y + 24}" text-anchor="middle" fill="${accent}" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700">${escapeXml(st.layerCode)}</text>`,
        `<text x="${x + boxW / 2}" y="${y + 42}" text-anchor="middle" fill="${fg}" font-family="Inter, system-ui, sans-serif" font-size="9.5" font-weight="600">${escapeXml(st.shortLabel.split("·")[1].trim())}</text>`,
        `</g>`
      );
      if (i < n - 1) {
        const ax1 = x + boxW + 2;
        const ax2 = x + boxW + gap - 2;
        const ay = y + h / 2;
        parts.push(`<path d="M ${ax1} ${ay} L ${ax2} ${ay}" stroke="${muted}" stroke-width="1.3" stroke-linecap="round"/>`);
      }
    }
    parts.push(`</svg>`);
    return parts.join("");
  }

  const DEFAULT_NINE_SLOT_RIBBON = [
    { num: 1, name: "Yellow", label: "Noteworthy / Central Claims", hex: "#FFD400" },
    { num: 2, name: "Orange", label: "Questions / Tension / Ethics", hex: "#F19837" },
    { num: 3, name: "Red", label: "Imperatives / Boundaries", hex: "#FF6666" },
    { num: 4, name: "Green", label: "Empirical Results / Findings", hex: "#5FB236" },
    { num: 5, name: "Blue", label: "Frameworks / Theory", hex: "#2EA8E5" },
    { num: 6, name: "Violet", label: "Purpose / Methods", hex: "#9956BE" },
    { num: 7, name: "Magenta", label: "Knowledge Gaps", hex: "#E56EEE" },
    { num: 8, name: "Slate", label: "Literature Context", hex: "#7E8386" },
    { num: 9, name: "White", label: "Standout Synthesis", hex: "#E2E8F0" },
  ];

  function getRecommendedNextStage(stageId) {
    const cur = getPipelineStageById(stageId);
    const idx = PIPELINE_STAGES.findIndex((s) => s.id === cur.id);
    if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return PIPELINE_STAGES[0];
    return PIPELINE_STAGES[idx + 1];
  }

  function computePipelineCohesionSummary(activeStageIds, telemetry) {
    const activeSet = new Set(Array.isArray(activeStageIds) ? activeStageIds.map((x) => String(x || "").toLowerCase()) : []);
    const totalStages = PIPELINE_STAGES.length;
    let activeCount = 0;
    for (const st of PIPELINE_STAGES) {
      if (activeSet.has(st.id) || activeSet.has(st.obsidianPluginId)) activeCount++;
    }
    const tel = telemetry && typeof telemetry === "object" ? telemetry : {};
    const rawSlots = Array.isArray(tel.paletteSlots) && tel.paletteSlots.length ? tel.paletteSlots : DEFAULT_NINE_SLOT_RIBBON;
    const slots = rawSlots.slice(0, 9).map((s, idx) => ({
      num: s && s.num != null ? Number(s.num) : idx + 1,
      name: String((s && s.name) || DEFAULT_NINE_SLOT_RIBBON[idx].name),
      label: String((s && s.label) || DEFAULT_NINE_SLOT_RIBBON[idx].label),
      hex: /^#[0-9a-f]{6}$/i.test(String((s && s.hex) || "")) ? String(s.hex) : DEFAULT_NINE_SLOT_RIBBON[idx].hex,
      enabled: !s || s.enabled !== false,
    }));
    const enabledSlotCount = slots.filter((s) => s.enabled).length;
    const objectiveCount = Math.max(0, Number(tel.objectiveCount) || 0);
    const zoteroOnline = Boolean(tel.zoteroOnline);
    const cohesionPct = totalStages > 0 ? Math.round((activeCount / totalStages) * 100) : 0;
    return {
      activeCount,
      totalStages,
      cohesionPct,
      enabledSlotCount,
      objectiveCount,
      zoteroOnline,
      slots,
      originStageId: String(tel.originStageId || "l0"),
    };
  }

  function renderPipelineTelemetryRibbonSVG(summary, theme) {
    const isLight = theme === "light";
    const finiteNum = (v, fb) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : fb;
    };
    const fallbackSummary = computePipelineCohesionSummary([], {});
    const s = summary && typeof summary === "object" ? summary : fallbackSummary;
    const totalStages = Math.max(1, Math.round(finiteNum(s.totalStages, fallbackSummary.totalStages)));
    const activeCount = Math.max(0, Math.min(totalStages, Math.round(finiteNum(s.activeCount, 0))));
    const defaultPct = Math.round((activeCount / totalStages) * 100);
    const cohesionPct = Math.min(100, Math.max(0, Math.round(finiteNum(s.cohesionPct, defaultPct))));
    const objectiveCount = Math.max(0, Math.round(finiteNum(s.objectiveCount, 0)));
    const zoteroOnline = Boolean(s.zoteroOnline);
    const bg = isLight ? "#f1f5f9" : "#0b1220";
    const border = isLight ? "#cbd5e1" : "#1e293b";
    const fg = isLight ? "#0f172a" : "#f8fafc";
    const muted = isLight ? "#475569" : "#94a3b8";
    const barTrack = isLight ? "#e2e8f0" : "#1e293b";
    const accent = isLight ? "#4f46e5" : "#818cf8";
    const okCol = isLight ? "#047857" : "#34d399";
    const W = 800;
    const H = 48;
    const barW = 136;
    const fillW = Math.max(6, Math.round((cohesionPct / 100) * barW));
    const zotText = zoteroOnline ? "Zotero Bridge: LIVE" : "Offline-First Ready";
    const objText = objectiveCount > 0 ? `${objectiveCount} Objective${objectiveCount === 1 ? "" : "s"}` : "9-Slot Chromatic Spine";

    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Aporia Atelier Live Pipeline Cohesion and 9-Slot Chromatic Ribbon">`,
      `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="9" fill="${bg}" stroke="${border}"/>`,
      `<text x="14" y="19" fill="${fg}" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="700">SUITE COHESION ${activeCount}/${totalStages} (${cohesionPct}%)</text>`,
      `<rect x="14" y="26" width="${barW}" height="7" rx="3.5" fill="${barTrack}"/>`,
      `<rect x="14" y="26" width="${fillW}" height="7" rx="3.5" fill="${accent}"/>`,
      `<circle cx="172" cy="24" r="4" fill="${okCol}"/>`,
      `<text x="182" y="27.5" fill="${muted}" font-family="ui-monospace, monospace" font-size="9.5" font-weight="600">${escapeXml(zotText)} · ${escapeXml(objText)}</text>`,
      `<text x="458" y="18" fill="${muted}" font-family="ui-monospace, monospace" font-size="8.8" font-weight="700">ACTIVE 9-COLOR SEMANTIC TAXONOMY SPINE</text>`,
    ];

    const isNearWhiteSwatch = (hex) => {
      const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || "").trim());
      if (!m) return false;
      const r = parseInt(m[1], 16);
      const g = parseInt(m[2], 16);
      const b = parseInt(m[3], 16);
      return r >= 220 && g >= 224 && b >= 228;
    };

    const slots = Array.isArray(s.slots) && s.slots.length ? s.slots : DEFAULT_NINE_SLOT_RIBBON;
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i] && typeof slots[i] === "object" ? slots[i] : DEFAULT_NINE_SLOT_RIBBON[i] || {};
      const slotNum = sl.num != null && Number.isFinite(Number(sl.num)) ? Number(sl.num) : i + 1;
      const slotName = String(sl.name || `Slot ${slotNum}`);
      const slotLabel = String(sl.label || "");
      const cx = 466 + i * 36;
      const rawHex = sl.hex || "#38bdf8";
      const nearWhite = isLight && isNearWhiteSwatch(rawHex);
      const dotStroke = nearWhite ? "#475569" : isLight ? "#94a3b8" : border;
      const dotStrokeW = nearWhite ? "1.35" : "0.9";
      const op = sl.enabled === false ? "0.28" : "1";
      parts.push(
        `<g opacity="${op}">`,
        `<title>${escapeXml(`Slot ${slotNum} (${slotName}): ${slotLabel}`)}</title>`,
        `<circle cx="${cx}" cy="31" r="5.5" fill="${escapeXml(rawHex)}" stroke="${dotStroke}" stroke-width="${dotStrokeW}"/>`,
        `<text x="${cx + 9}" y="34" fill="${fg}" font-family="ui-monospace, monospace" font-size="8.8" font-weight="700">${slotNum}</text>`,
        `</g>`
      );
    }

    parts.push(`</svg>`);
    return parts.join("");
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Aporia Atelier — Study Chronicle Core Engine (L0 -> L5 Running Report,
  // Pinnable Run Memory, Surgical Sync-Zones, Traffic Lights & Rehydration)
  // ═══════════════════════════════════════════════════════════════════════════

  const CHRONICLE_SCHEMA = "aa-study-chronicle-v1";
  const CHRONICLE_STORE_SCHEMA = "aa-chronicle-store-v1";

  const CHRONICLE_LEVEL_SPECS = [
    {
      code: "L0",
      fileToken: "L0",
      stageId: "l0",
      shortLabel: "L0 · Library",
      title: "Library Ingest & Hygiene",
      pluginsLabel: "Zotero Desk & Library Sentinel",
      obsidianPluginId: "taxonomy-zotero-sync",
      zoteroPluginId: "zotero-library-sentinel@asstrole",
      colorDark: "#f87171",
      colorLight: "#b91c1c",
      upstreamLevels: [],
    },
    {
      code: "L1",
      fileToken: "L1",
      stageId: "l1",
      shortLabel: "L1 · Coding",
      title: "Close-Reading & Semantic Coding",
      pluginsLabel: "Taxonomy Note-Taker",
      obsidianPluginId: "taxonomy-notetaker",
      zoteroPluginId: "zotero-taxonomy-notetaker@asstrole",
      colorDark: "#f59e0b",
      colorLight: "#b45309",
      upstreamLevels: ["L0"],
    },
    {
      code: "L1.5",
      fileToken: "L1.5",
      stageId: "l15",
      shortLabel: "L1.5 · CAQDAS",
      title: "Plain-Markdown CAQDAS",
      pluginsLabel: "Qualitative Studio",
      obsidianPluginId: "qualitative-studio",
      zoteroPluginId: "zotero-qualitative-studio@asstrole",
      colorDark: "#e879f9",
      colorLight: "#a21caf",
      upstreamLevels: ["L0", "L1"],
    },
    {
      code: "L2",
      fileToken: "L2",
      stageId: "l2",
      shortLabel: "L2 · Triage",
      title: "AI First-Pass Triage & Study Artifacts",
      pluginsLabel: "Taxonomy Triage & Command Center",
      obsidianPluginId: "taxonomy-pdf-triage",
      zoteroPluginId: "zotero-taxonomy-triage@asstrole",
      colorDark: "#38bdf8",
      colorLight: "#0369a1",
      upstreamLevels: ["L0", "L1"],
    },
    {
      code: "L3",
      fileToken: "L3",
      stageId: "l3",
      shortLabel: "L3 · Synthesis",
      title: "Cross-Corpus Synthesis & Graph",
      pluginsLabel: "Taxonomy Constellation",
      obsidianPluginId: "taxonomy-constellation",
      zoteroPluginId: "zotero-taxonomy-constellation@asstrole",
      colorDark: "#a78bfa",
      colorLight: "#6d28d9",
      upstreamLevels: ["L1", "L2"],
    },
    {
      code: "L3.5",
      fileToken: "L3.5",
      stageId: "l35",
      shortLabel: "L3.5 · Drafting",
      title: "Manuscript Drafting & R&R Studio",
      pluginsLabel: "Evidence Loom",
      obsidianPluginId: "evidence-loom",
      zoteroPluginId: "zotero-evidence-loom@asstrole",
      colorDark: "#fb923c",
      colorLight: "#c2410c",
      upstreamLevels: ["L1", "L1.5", "L2", "L3"],
    },
    {
      code: "L4",
      fileToken: "L4",
      stageId: "l4",
      shortLabel: "L4 · Audit",
      title: "Citation Verification & Integrity",
      pluginsLabel: "Citation Provenance",
      obsidianPluginId: "citation-provenance",
      zoteroPluginId: "zotero-citation-provenance@asstrole",
      colorDark: "#fbbf24",
      colorLight: "#b45309",
      upstreamLevels: ["L0", "L3.5"],
    },
    {
      code: "L5",
      fileToken: "L5",
      stageId: "l5-ai",
      shortLabel: "L5 · Organon & MCP",
      title: "Multi-Model Workbench, Fleet & MCP",
      pluginsLabel: "Atelier Organon, Vault Fleet Sync & Aporia Atelier MCP",
      obsidianPluginId: "atelier-organon",
      zoteroPluginId: "zotero-atelier-organon@asstrole",
      colorDark: "#c084fc",
      colorLight: "#7e22ce",
      upstreamLevels: ["L2", "L4"],
    },
  ];

  const DEFAULT_CHRONICLE_SETTINGS = {
    chronicleAutoSaveInternal: true,
    chronicleAutoWriteVaultMd: true,
    chronicleAutoActivateOnImport: false,
    sentinelStaleMode: "auto",
    chronicleCrossAppSync: true,
    chronicleMaxRunsPerLevel: 50,
    chronicleVaultFolder: "_Study_Chronicles",
  };

  function normalizeChronicleSettings(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const modeRaw = String(src.sentinelStaleMode == null ? "auto" : src.sentinelStaleMode).trim().toLowerCase();
    const sentinelStaleMode = modeRaw === "off" || modeRaw === "false"
      ? "off"
      : modeRaw === "on" || modeRaw === "all" || modeRaw === "true"
      ? "on"
      : "auto";
    const maxRuns = Math.max(5, Math.min(500, Math.round(Number(src.chronicleMaxRunsPerLevel) || 50)));
    const folder = sanitizeChronicleFolderPath(src.chronicleVaultFolder == null ? "_Study_Chronicles" : src.chronicleVaultFolder) || "_Study_Chronicles";
    return {
      chronicleAutoSaveInternal: src.chronicleAutoSaveInternal !== false,
      chronicleAutoWriteVaultMd: src.chronicleAutoWriteVaultMd !== false,
      chronicleAutoActivateOnImport: Boolean(src.chronicleAutoActivateOnImport),
      sentinelStaleMode,
      chronicleCrossAppSync: src.chronicleCrossAppSync !== false,
      chronicleMaxRunsPerLevel: maxRuns,
      chronicleVaultFolder: folder,
    };
  }

  function normalizeChronicleLevelCode(raw) {
    const v = String(raw || "").trim().toLowerCase();
    if (!v) return "L2";
    if (v === "l0" || v === "0" || v === "taxonomy-zotero-sync" || v.indexOf("library-sentinel") !== -1) return "L0";
    if (v === "l1" || v === "1" || v.indexOf("notetaker") !== -1) return "L1";
    if (v === "l1.5" || v === "l15" || v === "1.5" || v.indexOf("qualitative-studio") !== -1) return "L1.5";
    if (v === "l2" || v === "2" || v.indexOf("taxonomy-pdf-triage") !== -1 || v.indexOf("taxonomy-triage") !== -1) return "L2";
    if (v === "l3" || v === "3" || v.indexOf("constellation") !== -1) return "L3";
    if (v === "l3.5" || v === "l35" || v === "3.5" || v.indexOf("evidence-loom") !== -1) return "L3.5";
    if (v === "l4" || v === "4" || v.indexOf("citation-provenance") !== -1) return "L4";
    if (
      v === "l5" ||
      v === "l5-ai" ||
      v === "l5-fleet" ||
      v === "5" ||
      v.indexOf("organon") !== -1 ||
      v.indexOf("fleet-sync") !== -1 ||
      v.indexOf("aporia-atelier-mcp") !== -1
    ) {
      return "L5";
    }
    return "L2";
  }

  function getChronicleLevelSpec(codeOrStage) {
    const code = normalizeChronicleLevelCode(codeOrStage);
    return CHRONICLE_LEVEL_SPECS.find((s) => s.code === code) || CHRONICLE_LEVEL_SPECS[3];
  }

  function computeChronicleFingerprint(payload) {
    const raw = typeof payload === "string" ? payload : JSON.stringify(payload == null ? "" : payload);
    let h = 0x811c9dc5;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return "cfp_" + h.toString(16).padStart(8, "0");
  }

  const RESERVED_STUDY_IDS = new Set([
    "constructor",
    "tostring",
    "valueof",
    "hasownproperty",
    "isprototypeof",
    "propertyisenumerable",
    "tolocalestring",
    "__proto__",
    "prototype",
    "__definegetter__",
    "__definesetter__",
    "__lookupgetter__",
    "__lookupsetter__",
  ]);

  const BLOCKED_CHRONICLE_SEGMENTS = new Set([
    ".obsidian",
    "_irb_key_local_only",
    "pseudonyms.json",
  ]);

  function hasOwn(obj, key) {
    return Boolean(obj && typeof obj === "object" && Object.prototype.hasOwnProperty.call(obj, key));
  }

  function getOwnStudy(studies, id) {
    return hasOwn(studies, id) ? studies[id] : null;
  }

  function fnv1aHex(str) {
    const raw = String(str == null ? "" : str);
    let h = 0x811c9dc5;
    for (let i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }

  function isUnsafeChronicleFolder(rawFolder) {
    const raw = String(rawFolder == null ? "" : rawFolder);
    if (!raw) return false;
    if (raw.indexOf("\u0000") !== -1) return true;
    const trimmed = raw.trim();
    if (/^[A-Za-z]:/.test(trimmed)) return true;
    const segs = trimmed.replace(/\\/g, "/").split("/");
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i].trim();
      if (!seg) continue;
      if (seg === ".." || /^[A-Za-z]:/.test(seg)) return true;
      if (BLOCKED_CHRONICLE_SEGMENTS.has(seg.toLowerCase())) return true;
    }
    return false;
  }

  function sanitizeChronicleFolderPath(rawFolder, fallbackOnUnsafe) {
    const raw = String(rawFolder == null ? "" : rawFolder);
    if (!raw.trim()) return "";
    if (isUnsafeChronicleFolder(raw)) {
      return fallbackOnUnsafe !== undefined ? fallbackOnUnsafe : "_Study_Chronicles";
    }
    const segs = raw.replace(/\\/g, "/").split("/");
    const safe = [];
    for (let i = 0; i < segs.length; i++) {
      let seg = segs[i].replace(/[\u0000-\u001f\u007f:*?"<>|]+/g, "").trim();
      if (!seg || seg === "." || seg === ".." || /^\.+$/.test(seg)) continue;
      if (/^[A-Za-z]:/.test(seg)) continue;
      if (BLOCKED_CHRONICLE_SEGMENTS.has(seg.toLowerCase())) continue;
      safe.push(seg);
    }
    if (!safe.length) {
      return fallbackOnUnsafe !== undefined ? fallbackOnUnsafe : "_Study_Chronicles";
    }
    return safe.join("/");
  }

  function sanitizeChronicleStudyName(name) {
    const cleaned = String(name || "")
      .replace(/[\u0000-\u001f\u007f]+/g, " ")
      .replace(/^\s*[A-Za-z]:/g, " ")
      .replace(/[\\/:*?"<>|]+/g, " ")
      .replace(/\.{2,}/g, " ")
      .replace(/(?:^|\s)(?:\.obsidian|_irb_key_local_only|pseudonyms\.json)(?=$|\s)/gi, " ")
      .replace(/\s+/g, " ")
      .replace(/^\.+|\.+$/g, "")
      .trim();
    return cleaned || "Active Research Study";
  }

  function slugifyStudyId(name) {
    const raw = String(name == null ? "" : name).trim();
    if (!raw) return "active-research-study";
    const cleaned = sanitizeChronicleStudyName(raw);
    const lowCleaned = cleaned.toLowerCase();
    const slug = lowCleaned
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
    if (!slug || RESERVED_STUDY_IDS.has(slug) || RESERVED_STUDY_IDS.has(lowCleaned)) {
      return "study-" + fnv1aHex(cleaned);
    }
    return slug;
  }

  function sanitizeStudyId(rawId, fallbackName) {
    const candidate = String(rawId == null ? "" : rawId).trim();
    if (!candidate) return slugifyStudyId(fallbackName);
    const low = candidate.toLowerCase();
    if (RESERVED_STUDY_IDS.has(low)) {
      return "study-" + fnv1aHex(candidate);
    }
    return candidate;
  }

  function buildChronicleFilenames(studyName, folder) {
    const safeName = sanitizeChronicleStudyName(studyName);
    const cleanFolder = sanitizeChronicleFolderPath(folder, "_Study_Chronicles");
    const prefix = cleanFolder ? cleanFolder + "/" : "";
    const overallFile = `${safeName} - Study Chronicle.md`;
    const levelFiles = {};
    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const sp = CHRONICLE_LEVEL_SPECS[i];
      levelFiles[sp.code] = `${safeName} ${sp.fileToken}.md`;
    }
    return {
      studyName: safeName,
      overallFilename: overallFile,
      overallPath: prefix + overallFile,
      levelFilenames: levelFiles,
      getLevelFilename: (lvl) => {
        const code = normalizeChronicleLevelCode(lvl);
        return levelFiles[code] || `${safeName} ${code}.md`;
      },
      getLevelPath: (lvl) => {
        const code = normalizeChronicleLevelCode(lvl);
        return prefix + (levelFiles[code] || `${safeName} ${code}.md`);
      },
    };
  }

  function uniqueTrimmedStrings(arr, transformFn) {
    const out = [];
    const seen = new Set();
    const list = Array.isArray(arr) ? arr : [];
    for (let i = 0; i < list.length; i++) {
      const raw = String(list[i] == null ? "" : list[i]).trim();
      if (!raw) continue;
      const val = transformFn ? transformFn(raw) : raw;
      if (!val || seen.has(val)) continue;
      seen.add(val);
      out.push(val);
    }
    return out;
  }

  function normalizeChronicleRehydration(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const slots = Array.isArray(src.paletteSlots)
      ? src.paletteSlots.slice(0, 9).map((s, idx) => ({
          num: s && s.num != null ? Number(s.num) : idx + 1,
          name: String((s && s.name) || (DEFAULT_NINE_SLOT_RIBBON[idx] && DEFAULT_NINE_SLOT_RIBBON[idx].name) || `Slot ${idx + 1}`),
          label: String((s && s.label) || (DEFAULT_NINE_SLOT_RIBBON[idx] && DEFAULT_NINE_SLOT_RIBBON[idx].label) || ""),
          hex: /^#[0-9a-f]{6}$/i.test(String((s && s.hex) || "")) ? String(s.hex) : (DEFAULT_NINE_SLOT_RIBBON[idx] ? DEFAULT_NINE_SLOT_RIBBON[idx].hex : "#38bdf8"),
          enabled: !s || s.enabled !== false,
        }))
      : [];
    return {
      citekeys: uniqueTrimmedStrings(src.citekeys, (s) => s.replace(/^@+/, "")),
      zoteroKeys: uniqueTrimmedStrings(src.zoteroKeys || src.itemKeys, (s) => s.toUpperCase()),
      dois: uniqueTrimmedStrings(src.dois, (s) => s.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").toLowerCase()),
      folderPaths: uniqueTrimmedStrings(src.folderPaths),
      paletteName: String(src.paletteName || "").trim(),
      paletteSlots: slots,
      objectiveIds: uniqueTrimmedStrings(src.objectiveIds),
      objectiveNames: uniqueTrimmedStrings(src.objectiveNames),
      outlinePath: String(src.outlinePath || "").trim(),
      manuscriptPath: String(src.manuscriptPath || "").trim(),
      activeTab: String(src.activeTab || "").trim(),
    };
  }

  const CHRONICLE_METRIC_LABELS = {
    libraryItems: "Library Items",
    pdfsAttached: "PDFs Attached",
    literatureNotes: "Lit. Notes",
    zoteroBridge: "Zotero Bridge",
    hygieneScore: "Hygiene Score",
    hygieneDuplicateCount: "Duplicates Flagged",
    brokenLinkCount: "Broken Attachment Links",
    scannedPdfCount: "Scanned / No-Text PDFs",
    tagCollisions: "Tag Collisions",
    sessionName: "Active Session",
    sessionCount: "Discovery Sessions",
    queriesAndHarvests: "Queries & Harvests",
    uniqueWorksScreened: "Records Screened",
    ownedScreenedCount: "Already Owned",
    importedTotal: "Imported Total",
    importedWithPdf: "Imported (Full-Text PDF)",
    importedMetadataOnly: "Imported (Metadata-Only)",
    excludedSkippedCount: "Excluded (PRISMA)",
    followUpPendingCount: "Follow-Up / ILL Pending",
    followUpResolvedCount: "Follow-Up Resolved",
    activeColorSlots: "Color Slots",
    slotsUsed: "Slots Used",
    slotsCovered: "Slots Covered",
    vaultMarkdownNotes: "Vault Notes",
    subcodeChips: "#Subcode Chips",
    subcodeRoots: "Code Roots",
    einkSlotsSnapped: "E-Ink Snapped",
    wcagYellowFixRatio: "WCAG Ratio",
    slotDistribution: "9-Slot Distribution",
    codebookEntries: "Codebook",
    codedSegments: "Coded Segments",
    cooccurrencePairs: "Co-Occurrences",
    saturationPoints: "Saturation Pts",
    irbShieldRules: "IRB Rules",
    irbEntitiesScrubbed: "IRB Scrubbed",
    qdpxSha256Prefix: ".qdpx Hash",
    triagedPapers: "Triaged Papers",
    tier1FullRead: "Full Read (T1)",
    tier2TargetedSkim: "Skim (T2)",
    tier3Parked: "Parked (T3)",
    verifiedPassages: "Passages",
    armedObjectives: "Objectives",
    objectivesCovered: "Objectives",
    visualBooks: "Visual Books",
    fsrsAnkiNotes: "FSRS Cards",
    notebookLmWords: "NLM Words",
    graphNodes: "Graph Nodes",
    synthesisEdges: "Edges",
    canonicalSources: "Sources",
    dedupedAtoms: "Atoms",
    louvainCommunities: "Communities",
    swansonBridges: "Bridges",
    reviewer2Status: "Reviewer #2",
    reviewer2Metrics: "R2 Metrics",
    muralOverlaps: "Mural Overlaps",
    manuscriptSections: "Sections",
    evidenceCards: "Evidence Cards",
    evidenceCardsWoven: "Woven Cards",
    epistemicReadiness: "Readiness",
    shannonNeff: "Diversity N_eff",
    nineSlotCoveragePct: "9-Slot %",
    docxBytes: ".docx Bytes",
    preFixScore: "Pre-Fix Score",
    integrityScore: "Integrity Score",
    exactQuotes: "Exact Quotes",
    varianceCount: "Variances",
    wrongPageCount: "Wrong Pages",
    missingRefs: "Missing Refs",
    docxZoteroFields: "CSL Fields",
    apa86SecondaryIgnored: "APA §8.6 Skip",
    wrongPageFixed: "Pages Fixed",
    auditorReady: "Auditor",
    organonActive: "Organon",
    customBlueprints: "Blueprints",
    blueprintBlocks: "BP Blocks",
    ghostLinks: "Ghost Links",
    userZonePreserved: "AO_USER Safe",
    fleetSyncActive: "Fleet Sync",
    mcpTools: "MCP Tools",
  };

  function humanizeChronicleMetricKey(key) {
    const k = String(key || "").trim();
    if (!k) return "";
    if (CHRONICLE_METRIC_LABELS[k]) return CHRONICLE_METRIC_LABELS[k];
    return k
      .replace(/[_-]+/g, " ")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/\b\w/g, (m) => m.toUpperCase());
  }

  function formatChronicleMetricValue(v) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "boolean") return v;
    if (Array.isArray(v)) {
      const parts = v
        .map((item) => (item != null && typeof item !== "object" ? String(item).trim() : ""))
        .filter(Boolean);
      return parts.length ? parts.slice(0, 12).join(", ") : "";
    }
    if (v && typeof v === "object") {
      const keys = Object.keys(v);
      const pairs = [];
      for (let i = 0; i < keys.length && i < 12; i++) {
        const subK = String(keys[i]).trim();
        const subV = v[keys[i]];
        if (!subK || subV == null || typeof subV === "object") continue;
        pairs.push(`${subK}:${subV}`);
      }
      return pairs.join(" · ");
    }
    return v != null ? String(v).trim() : "";
  }

  function normalizeSlotCounts(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const out = {};
    let any = false;
    const keys = Object.keys(raw);
    for (let i = 0; i < keys.length; i++) {
      const m = /^(?:slot[-_]?|s)?([1-9])$/i.exec(String(keys[i]).trim());
      if (!m) continue;
      const n = Number(raw[keys[i]]);
      if (Number.isFinite(n) && n >= 0) {
        out[m[1]] = Math.round(n);
        any = true;
      }
    }
    return any ? out : null;
  }

  function formatFunnelMetricPair(key, val) {
    const shortLabels = {
      libraryItems: "Items",
      pdfsAttached: "PDFs",
      queriesAndHarvests: "Queries",
      uniqueWorksScreened: "Screened",
      importedTotal: "Imported",
      activeColorSlots: "Slots",
      slotsUsed: "Slots",
      codebookEntries: "Codes",
      codedSegments: "Segs",
      triagedPapers: "Papers",
      verifiedPassages: "Quotes",
      canonicalSources: "Sources",
      graphNodes: "Nodes",
      evidenceCardsWoven: "Woven",
      evidenceCards: "Cards",
      manuscriptSections: "Secs",
      integrityScore: "Score",
      customBlueprints: "BPs",
      blueprintBlocks: "Blocks",
      auditorReady: "Ready",
      organonActive: "Active",
    };
    const lbl = shortLabels[key] || humanizeChronicleMetricKey(key).split(/\s+/)[0].slice(0, 8);
    let valStr = typeof val === "boolean" ? (val ? "Yes" : "No") : String(val);
    if (typeof val === "number" && Math.abs(val) >= 10000) {
      valStr = `${(val / 1000).toFixed(1)}k`;
    }
    return `${lbl}: ${valStr}`.slice(0, 14);
  }

  function normalizeChronicleLevelReport(raw, fallbackCode) {
    const src = raw && typeof raw === "object" ? raw : {};
    const spec = getChronicleLevelSpec(src.levelCode || src.code || src.stageId || fallbackCode || "L2");
    const hasRun = src.hasRun === undefined
      ? Boolean(src.runAt || src.updatedAt || src.headline || src.summary || (src.metrics && Object.keys(src.metrics).length))
      : Boolean(src.hasRun);
    const metricsIn = src.metrics && typeof src.metrics === "object" ? src.metrics : {};
    const metrics = {};
    let inferredSlotCounts = normalizeSlotCounts(src.slotCounts);
    const mKeys = Object.keys(metricsIn);
    for (let i = 0; i < mKeys.length; i++) {
      const k = String(mKeys[i] || "").trim();
      if (!k) continue;
      const rawV = metricsIn[k];
      if (!inferredSlotCounts && (k === "slotDistribution" || k === "slotCounts" || k === "slotTotals")) {
        inferredSlotCounts = normalizeSlotCounts(rawV);
      }
      const formatted = formatChronicleMetricValue(rawV);
      if (formatted !== "" && formatted !== null && formatted !== undefined) {
        metrics[k] = formatted;
      }
    }
    const rehydration = normalizeChronicleRehydration(src.rehydration || src.cohort || src);
    const headline = String(src.headline || src.summary || "").trim();
    const highlights = uniqueTrimmedStrings(src.highlights);
    const artifacts = uniqueTrimmedStrings(src.artifacts);
    const runAt = hasRun ? String(src.runAt || src.updatedAt || new Date().toISOString()).trim() : "";
    const upstreamSnapshot = {};
    if (src.upstreamSnapshot && typeof src.upstreamSnapshot === "object") {
      const uKeys = Object.keys(src.upstreamSnapshot);
      for (let i = 0; i < uKeys.length; i++) {
        const uk = normalizeChronicleLevelCode(uKeys[i]);
        const uv = String(src.upstreamSnapshot[uKeys[i]] || "").trim();
        if (uv) upstreamSnapshot[uk] = uv;
      }
    }
    const outputFingerprint = hasRun
      ? String(
          src.outputFingerprint ||
            computeChronicleFingerprint({
              code: spec.code,
              headline,
              metrics,
              citekeys: rehydration.citekeys,
              zoteroKeys: rehydration.zoteroKeys,
              artifacts,
            })
        )
      : "";
    const runId = String(
      src.runId ||
        (hasRun
          ? `run_${spec.fileToken.replace(".", "")}_${computeChronicleFingerprint(`${runAt}|${headline}|${outputFingerprint}`).slice(4)}`
          : "")
    ).trim();

    return {
      levelCode: spec.code,
      stageId: spec.stageId,
      title: spec.title,
      hasRun,
      runId,
      runAt,
      pluginId: String(src.pluginId || spec.obsidianPluginId || "").trim(),
      pluginName: String(src.pluginName || spec.pluginsLabel || "").trim(),
      platform: String(src.platform || "obsidian").trim().toLowerCase() === "zotero"
        ? "zotero"
        : String(src.platform || "").trim().toLowerCase() === "mcp"
        ? "mcp"
        : "obsidian",
      headline,
      metrics,
      slotCounts: inferredSlotCounts || undefined,
      highlights,
      artifacts,
      notes: String(src.notes || "").trim(),
      pinned: Boolean(src.pinned),
      staleReason: String(src.staleReason || "").trim(),
      lastDeltaSummary: String(src.lastDeltaSummary || "").trim(),
      rehydration,
      upstreamSnapshot,
      outputFingerprint,
    };
  }

  function mergeChronicleCohortFromLevels(levels, explicitCohort) {
    const base = normalizeChronicleRehydration(explicitCohort);
    const ck = new Set(base.citekeys);
    const zk = new Set(base.zoteroKeys);
    const dois = new Set(base.dois);
    const folders = new Set(base.folderPaths);
    const objIds = new Set(base.objectiveIds);
    const objNames = new Set(base.objectiveNames);
    let paletteName = base.paletteName;
    let paletteSlots = base.paletteSlots;
    let outlinePath = base.outlinePath;
    let manuscriptPath = base.manuscriptPath;

    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const code = CHRONICLE_LEVEL_SPECS[i].code;
      const lv = levels && levels[code];
      if (!lv || !lv.hasRun || !lv.rehydration) continue;
      const r = lv.rehydration;
      r.citekeys.forEach((x) => ck.add(x));
      r.zoteroKeys.forEach((x) => zk.add(x));
      r.dois.forEach((x) => dois.add(x));
      r.folderPaths.forEach((x) => folders.add(x));
      r.objectiveIds.forEach((x) => objIds.add(x));
      r.objectiveNames.forEach((x) => objNames.add(x));
      if (r.paletteName) paletteName = r.paletteName;
      if (Array.isArray(r.paletteSlots) && r.paletteSlots.length) paletteSlots = r.paletteSlots;
      if (r.outlinePath) outlinePath = r.outlinePath;
      if (r.manuscriptPath) manuscriptPath = r.manuscriptPath;
    }

    return {
      citekeys: Array.from(ck),
      zoteroKeys: Array.from(zk),
      dois: Array.from(dois),
      folderPaths: Array.from(folders),
      paletteName,
      paletteSlots,
      objectiveIds: Array.from(objIds),
      objectiveNames: Array.from(objNames),
      outlinePath,
      manuscriptPath,
      activeTab: base.activeTab,
    };
  }

  function createEmptyStudyChronicle(studyName, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const safeName = sanitizeChronicleStudyName(studyName);
    const studyId = sanitizeStudyId(o.studyId, safeName);
    const nowIso = String(o.nowIso || new Date().toISOString());
    const names = buildChronicleFilenames(safeName, o.folder != null ? o.folder : "_Study_Chronicles");
    const levels = {};
    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const code = CHRONICLE_LEVEL_SPECS[i].code;
      levels[code] = normalizeChronicleLevelReport({ levelCode: code, hasRun: false }, code);
    }
    return {
      schema: CHRONICLE_SCHEMA,
      studyId,
      studyName: safeName,
      description: String(o.description || "").trim(),
      createdAt: nowIso,
      updatedAt: nowIso,
      vaultChroniclePath: String(o.vaultChroniclePath || names.overallPath),
      cohort: normalizeChronicleRehydration(o.cohort),
      levels,
    };
  }

  function normalizeStudyChronicle(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const safeName = sanitizeChronicleStudyName(src.studyName || src.name || src.title || "Active Research Study");
    const base = createEmptyStudyChronicle(safeName, {
      studyId: src.studyId || src.id || slugifyStudyId(safeName),
      nowIso: src.createdAt || src.updatedAt || new Date().toISOString(),
      description: src.description || "",
      vaultChroniclePath: src.vaultChroniclePath || "",
    });
    base.updatedAt = String(src.updatedAt || base.createdAt);
    const inLevels = src.levels && typeof src.levels === "object" ? src.levels : {};
    const rawKeys = Object.keys(inLevels);
    for (let i = 0; i < rawKeys.length; i++) {
      const code = normalizeChronicleLevelCode(rawKeys[i]);
      base.levels[code] = normalizeChronicleLevelReport(inLevels[rawKeys[i]], code);
    }
    let newestMs = Date.parse(base.updatedAt) || 0;
    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const lv = base.levels[CHRONICLE_LEVEL_SPECS[i].code];
      const ms = lv && lv.runAt ? Date.parse(lv.runAt) : 0;
      if (Number.isFinite(ms) && ms > newestMs) {
        newestMs = ms;
        base.updatedAt = lv.runAt;
      }
    }
    base.cohort = mergeChronicleCohortFromLevels(base.levels, src.cohort);
    return base;
  }

  // ── 8-Stage Traffic-Light Status & Upstream Ripple Engine (🟢 / 🟠 / ⚫) ──

  function computeChronicleTrafficLights(chronicle, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const chron = normalizeStudyChronicle(chronicle);
    const sentinelModeRaw = String(o.sentinelStaleMode == null ? "auto" : o.sentinelStaleMode).trim().toLowerCase();
    const sentinelMode = sentinelModeRaw === "off" ? "off" : sentinelModeRaw === "on" ? "on" : "auto";
    const isActiveStudy = o.isActiveStudy !== false;
    const sentinelReport = o.sentinelReport && typeof o.sentinelReport === "object" ? o.sentinelReport : null;
    const applySentinel =
      sentinelMode !== "off" &&
      (sentinelMode === "on" || isActiveStudy) &&
      Boolean(sentinelReport && sentinelReport.stale);

    const stages = [];
    const byLevel = {};
    const upstreamChangedRoots = {};
    let greenCount = 0;
    let orangeCount = 0;
    let offCount = 0;

    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const spec = CHRONICLE_LEVEL_SPECS[i];
      const lv = chron.levels[spec.code];
      if (!lv || !lv.hasRun) {
        offCount++;
        const entry = {
          code: spec.code,
          stageId: spec.stageId,
          shortLabel: spec.shortLabel,
          title: spec.title,
          light: "off",
          glyph: "⚫",
          statusLabel: "Unrun",
          headline: "No stage run recorded yet",
          runAt: "",
          reasons: [],
          colorDark: spec.colorDark,
          colorLight: spec.colorLight,
        };
        stages.push(entry);
        byLevel[spec.code] = entry;
        continue;
      }

      const reasons = [];
      const changedRoots = new Set();
      const lvMs = Date.parse(lv.runAt) || 0;
      for (let u = 0; u < spec.upstreamLevels.length; u++) {
        const upCode = spec.upstreamLevels[u];
        const upLv = chron.levels[upCode];
        if (!upLv || !upLv.hasRun) continue;
        const snapFp = lv.upstreamSnapshot && lv.upstreamSnapshot[upCode];
        const upMs = Date.parse(upLv.runAt) || 0;
        let directStale = false;
        if (snapFp && upLv.outputFingerprint && snapFp !== upLv.outputFingerprint) {
          const deltaHint = upLv.lastDeltaSummary ? ` (${upLv.lastDeltaSummary})` : "";
          reasons.push(`Upstream ${upCode} output changed${deltaHint} since this ${spec.code} run`);
          changedRoots.add(upCode);
          directStale = true;
        } else if (!snapFp && lvMs > 0 && upMs > lvMs + 1000) {
          reasons.push(`Upstream ${upCode} ran more recently (${upLv.runAt.slice(0, 10)})`);
          changedRoots.add(upCode);
          directStale = true;
        }
        // Transitive DAG cascade: if upstream stage itself is stale due to an earlier upstream change
        const upRoots = upstreamChangedRoots[upCode];
        if (!directStale && upRoots && upRoots.size > 0) {
          const via = Array.from(upRoots).join(", ");
          reasons.push(`Upstream ${upCode} is stale (changed via ${via}) — refresh ${upCode} then ${spec.code}`);
          upRoots.forEach((r) => changedRoots.add(r));
        }
      }
      if (changedRoots.size > 0) {
        upstreamChangedRoots[spec.code] = changedRoots;
      }

      if (lv.staleReason) {
        reasons.push(lv.staleReason);
      }

      if (applySentinel) {
        const aff = Array.isArray(sentinelReport.affectedLevels) ? sentinelReport.affectedLevels : [];
        if (!aff.length || aff.indexOf(spec.code) !== -1) {
          const sReasons = Array.isArray(sentinelReport.reasons) && sentinelReport.reasons.length
            ? sentinelReport.reasons
            : ["Library Sentinel flagged cohort metadata or source updates"];
          for (let r = 0; r < sReasons.length; r++) {
            if (reasons.indexOf(sReasons[r]) === -1) reasons.push(sReasons[r]);
          }
        }
      }

      const isOrange = reasons.length > 0;
      if (isOrange) orangeCount++;
      else greenCount++;

      const entry = {
        code: spec.code,
        stageId: spec.stageId,
        shortLabel: spec.shortLabel,
        title: spec.title,
        light: isOrange ? "orange" : "green",
        glyph: isOrange ? "🟠" : "🟢",
        statusLabel: isOrange ? "Stale · Needs Refresh" : "Fresh · Synced",
        headline: lv.headline || `${spec.title} recorded`,
        runAt: lv.runAt,
        reasons,
        colorDark: spec.colorDark,
        colorLight: spec.colorLight,
      };
      stages.push(entry);
      byLevel[spec.code] = entry;
    }

    const completedCount = greenCount + orangeCount;
    const totalStages = CHRONICLE_LEVEL_SPECS.length;
    const completionPct = Math.round((completedCount / totalStages) * 100);
    const overallStatus = orangeCount > 0 ? "orange" : greenCount > 0 ? "green" : "off";
    const overallGlyph = overallStatus === "orange" ? "🟠" : overallStatus === "green" ? "🟢" : "⚫";
    const overallLabel =
      overallStatus === "orange"
        ? `${orangeCount} stage${orangeCount === 1 ? "" : "s"} stale · ${greenCount} fresh`
        : overallStatus === "green"
        ? `${greenCount}/${totalStages} stages fresh`
        : "No stages recorded yet";

    return {
      studyId: chron.studyId,
      studyName: chron.studyName,
      sentinelMode,
      sentinelStale: applySentinel,
      greenCount,
      orangeCount,
      offCount,
      freshCount: greenCount,
      staleCount: orangeCount,
      unrunCount: offCount,
      completedCount,
      totalStages,
      completionPct,
      overallStatus,
      overallGlyph,
      overallLabel,
      stages,
      byLevel,
    };
  }

  // ── Pure-Vector SVG Renderers for 8-Light Status Strip & Executive Funnel ──

  function renderChronicleTrafficLightsSVG(trafficSummary, theme, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const isLight = theme === "light";
    const fallbackTraffic = computeChronicleTrafficLights(createEmptyStudyChronicle("Active Research Study"));
    const rawStages = trafficSummary && Array.isArray(trafficSummary.stages)
      ? trafficSummary.stages.filter((st) => st && typeof st === "object")
      : [];
    const t = rawStages.length > 0 ? trafficSummary : fallbackTraffic;
    const stages = rawStages.length > 0 ? rawStages : fallbackTraffic.stages;
    const overallLabel = String((trafficSummary && trafficSummary.overallLabel) || t.overallLabel || "Study Chronicle");
    const compact = Boolean(o.compact);
    const W = compact ? 328 : 760;
    const H = compact ? 42 : 54;
    const bg = isLight ? "#f8fafc" : "#0b111e";
    const border = isLight ? "#cbd5e1" : "#1e293b";
    const cell = isLight ? "#ffffff" : "#111827";
    const fg = isLight ? "#0f172a" : "#f1f5f9";
    const muted = isLight ? "#64748b" : "#94a3b8";
    const cGreen = isLight ? "#059669" : "#10b981";
    const cOrange = isLight ? "#d97706" : "#f97316";
    const cOff = isLight ? "#cbd5e1" : "#334155";

    const padX = compact ? 6 : 10;
    const gap = compact ? 4 : 7;
    const n = Math.max(1, stages.length);
    const boxW = Math.max(12, Math.floor((W - padX * 2 - gap * (n - 1)) / n));
    const boxY = compact ? 6 : 8;
    const boxH = compact ? 30 : 38;

    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(`Study Chronicle Status: ${overallLabel}`)}">`,
      `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="${compact ? "8" : "10"}" fill="${bg}" stroke="${border}"/>`,
    ];

    for (let i = 0; i < stages.length; i++) {
      const st = stages[i];
      const code = String(st.code || `L${i}`);
      const stageId = String(st.stageId || code.toLowerCase());
      const statusLabel = String(st.statusLabel || "Off · Unrun");
      const headline = String(st.headline || "");
      const x = padX + i * (boxW + gap);
      const lamp = st.light === "green" ? cGreen : st.light === "orange" ? cOrange : cOff;
      const strokeOp = st.light === "off" ? "0.55" : "0.9";
      const tipText = st.reasons && st.reasons.length
        ? `${code} (${statusLabel}): ${st.reasons.join("; ")}`
        : `${code} (${statusLabel}): ${headline}`;
      parts.push(
        `<g class="aa-chron-light-node" data-chronicle-level="${escapeXml(code)}" data-stage-id="${escapeXml(stageId)}">`,
        `<title>${escapeXml(tipText)}</title>`,
        `<rect x="${x}" y="${boxY}" width="${boxW}" height="${boxH}" rx="6" fill="${cell}" stroke="${lamp}" stroke-width="${st.light === "orange" ? "1.7" : "1.1"}" stroke-opacity="${strokeOp}"/>`
      );
      if (compact) {
        parts.push(
          `<circle cx="${x + boxW / 2}" cy="${boxY + 10}" r="3.8" fill="${lamp}"/>`,
          `<text x="${x + boxW / 2}" y="${boxY + 24}" text-anchor="middle" fill="${st.light === "off" ? muted : fg}" font-family="ui-monospace, monospace" font-size="8.2" font-weight="700">${escapeXml(code)}</text>`
        );
      } else {
        if (st.light === "orange") {
          parts.push(`<circle cx="${x + 14}" cy="${boxY + 19}" r="6.8" fill="${cOrange}" opacity="0.22"/>`);
        } else if (st.light === "green") {
          parts.push(`<circle cx="${x + 14}" cy="${boxY + 19}" r="6.4" fill="${cGreen}" opacity="0.18"/>`);
        }
        parts.push(
          `<circle cx="${x + 14}" cy="${boxY + 19}" r="4.2" fill="${lamp}"/>`,
          `<text x="${x + 24}" y="${boxY + 16}" fill="${st.light === "off" ? muted : fg}" font-family="ui-monospace, monospace" font-size="10" font-weight="700">${escapeXml(code)}</text>`,
          `<text x="${x + 24}" y="${boxY + 29}" fill="${muted}" font-family="Inter, system-ui, sans-serif" font-size="8.4" font-weight="600">${escapeXml(st.light === "green" ? "Fresh" : st.light === "orange" ? "Stale" : "Unrun")}</text>`
        );
      }
      parts.push(`</g>`);
    }

    parts.push(`</svg>`);
    return parts.join("");
  }

  function renderChronicleExecutiveFunnelSVG(chronicle, trafficSummary, theme) {
    const isLight = theme === "light";
    const chron = normalizeStudyChronicle(chronicle);
    const t = trafficSummary && Array.isArray(trafficSummary.stages) && trafficSummary.stages.length > 0 && trafficSummary.byLevel
      ? trafficSummary
      : computeChronicleTrafficLights(chron);
    const finiteNum = (v, fb) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : fb;
    };
    const completionPct = Math.min(100, Math.max(0, Math.round(finiteNum(t.completionPct, 0))));
    const completedCount = Math.max(0, Math.round(finiteNum(t.completedCount, 0)));
    const totalStages = Math.max(1, Math.round(finiteNum(t.totalStages, CHRONICLE_LEVEL_SPECS.length)));
    const orangeCount = Math.max(0, Math.round(finiteNum(t.orangeCount, 0)));
    const overallLabel = String(t.overallLabel || "Study Chronicle");
    const W = 860;
    const H = 166;
    const bg = isLight ? "#f8fafc" : "#070b14";
    const card = isLight ? "#ffffff" : "#111827";
    const border = isLight ? "#cbd5e1" : "#24324a";
    const fg = isLight ? "#0f172a" : "#f8fafc";
    const muted = isLight ? "#475569" : "#94a3b8";
    const cGreen = isLight ? "#059669" : "#10b981";
    const cOrange = isLight ? "#d97706" : "#f97316";
    const cOff = isLight ? "#cbd5e1" : "#334155";
    const track = isLight ? "#e2e8f0" : "#1e293b";
    const accent = isLight ? "#4f46e5" : "#818cf8";

    const ckCount = chron.cohort.citekeys.length || chron.cohort.zoteroKeys.length;
    const objCount = chron.cohort.objectiveNames.length || chron.cohort.objectiveIds.length;
    const fillW = Math.max(8, Math.round((completionPct / 100) * 180));

    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(`Study Chronicle Funnel: ${chron.studyName}`)}">`,
      `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${bg}" stroke="${border}"/>`,
      `<text x="18" y="24" fill="${fg}" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="700">${escapeXml(chron.studyName.slice(0, 56))}</text>`,
      `<text x="18" y="40" fill="${muted}" font-family="ui-monospace, monospace" font-size="9.5" font-weight="600">${escapeXml(`${overallLabel} · ${ckCount} cohort source${ckCount === 1 ? "" : "s"} · ${objCount} objective${objCount === 1 ? "" : "s"}`)}</text>`,
      `<rect x="${W - 206}" y="15" width="180" height="8" rx="4" fill="${track}"/>`,
      `<rect x="${W - 206}" y="15" width="${fillW}" height="8" rx="4" fill="${orangeCount > 0 ? cOrange : accent}"/>`,
      `<text x="${W - 26}" y="38" text-anchor="end" fill="${muted}" font-family="ui-monospace, monospace" font-size="9.2" font-weight="700">PIPELINE PROGRESS ${completedCount}/${totalStages} (${completionPct}%)</text>`,
    ];

    const padX = 14;
    const gap = 8;
    const n = Math.max(1, CHRONICLE_LEVEL_SPECS.length);
    const boxW = Math.floor((W - padX * 2 - gap * (n - 1)) / n);
    const boxY = 54;
    const boxH = 98;

    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const spec = CHRONICLE_LEVEL_SPECS[i];
      const st = (t.byLevel && t.byLevel[spec.code]) || { light: "off", statusLabel: "Off · Unrun", headline: "Unrun", reasons: [] };
      const lv = chron.levels[spec.code];
      const x = padX + i * (boxW + gap);
      const stageCol = isLight ? spec.colorLight : spec.colorDark;
      const lamp = st.light === "green" ? cGreen : st.light === "orange" ? cOrange : cOff;
      const mKeys = lv && lv.metrics ? Object.keys(lv.metrics) : [];
      const primaryMetric = mKeys.length
        ? formatFunnelMetricPair(mKeys[0], lv.metrics[mKeys[0]])
        : lv && lv.hasRun
        ? "Recorded"
        : "Unrun";
      const statusShort = st.light === "green" ? "Fresh" : st.light === "orange" ? "Stale" : "Unrun";
      const dateLbl = lv && lv.runAt ? lv.runAt.slice(5, 10) : "";
      const footerLbl = dateLbl ? `${statusShort} · ${dateLbl}` : statusShort;
      const funnelTip = st.reasons && st.reasons.length
        ? `${spec.code} (${st.statusLabel}): ${st.reasons.join("; ")}`
        : `${spec.code} (${st.statusLabel}): ${st.headline}`;

      parts.push(
        `<g class="aa-chron-funnel-node" data-chronicle-level="${escapeXml(spec.code)}" data-stage-id="${escapeXml(spec.stageId)}">`,
        `<title>${escapeXml(funnelTip)}</title>`,
        `<rect x="${x}" y="${boxY}" width="${boxW}" height="${boxH}" rx="8" fill="${card}" stroke="${st.light === "orange" ? cOrange : stageCol}" stroke-width="${st.light === "off" ? "1" : "1.6"}" stroke-opacity="${st.light === "off" ? "0.42" : "0.9"}"/>`,
        `<rect x="${x}" y="${boxY}" width="${boxW}" height="4" rx="2" fill="${stageCol}" opacity="${st.light === "off" ? "0.4" : "1"}"/>`,
        `<circle cx="${x + 13}" cy="${boxY + 18}" r="4.2" fill="${lamp}"/>`,
        `<text x="${x + 22}" y="${boxY + 21.5}" fill="${stageCol}" font-family="ui-monospace, monospace" font-size="10.2" font-weight="700">${escapeXml(spec.code)}</text>`,
        `<text x="${x + 9}" y="${boxY + 41}" fill="${fg}" font-family="Inter, system-ui, sans-serif" font-size="9.4" font-weight="600">${escapeXml(spec.shortLabel.split("·")[1].trim())}</text>`,
        `<text x="${x + 9}" y="${boxY + 62}" fill="${st.light === "off" ? muted : fg}" font-family="ui-monospace, monospace" font-size="8.6" font-weight="700">${escapeXml(primaryMetric.slice(0, 15))}</text>`,
        `<text x="${x + 9}" y="${boxY + 83}" fill="${st.light === "off" ? muted : lamp}" font-family="ui-monospace, monospace" font-size="8.2" font-weight="700">${escapeXml(footerLbl)}</text>`,
        `</g>`
      );
      if (i < n - 1) {
        parts.push(`<path d="M ${x + boxW + 1.5} ${boxY + boxH / 2} L ${x + boxW + gap - 1.5} ${boxY + boxH / 2}" stroke="${muted}" stroke-width="1.2" stroke-linecap="round"/>`);
      }
    }

    parts.push(`</svg>`);
    return parts.join("");
  }

  // ── Surgical Sync-Zone Markdown Formatter & Parser (Full + Single-Level) ───

  function encodeJsonForHtmlComment(obj) {
    return JSON.stringify(obj).replace(/-->/g, "--\\u003e");
  }

  function decodeJsonFromHtmlComment(raw) {
    try {
      return JSON.parse(String(raw || "").replace(/--\\u003e/g, "-->"));
    } catch (_) {
      return null;
    }
  }

  function sanitizeChronicleMdProse(str) {
    return String(str == null ? "" : str)
      .replace(/<!--/g, "\u2039!--")
      .replace(/-->/g, "--\u203a");
  }

  function renderChronicleExecBlockMD(chron, traffic) {
    const ckCount = chron.cohort.citekeys.length || chron.cohort.zoteroKeys.length;
    const objCount = chron.cohort.objectiveNames.length || chron.cohort.objectiveIds.length;
    const safeStudyName = sanitizeChronicleMdProse(chron.studyName);
    const safePaletteName = chron.cohort.paletteName ? sanitizeChronicleMdProse(chron.cohort.paletteName) : "";
    const lines = [
      "<!-- AA_CHRONICLE_EXEC_START -->",
      "## Executive Pipeline Rollup & Project Status Lights",
      "",
      `- **Study:** ${safeStudyName} (\`${sanitizeChronicleMdProse(chron.studyId)}\`)`,
      `- **Overall Status:** ${traffic.overallGlyph} **${sanitizeChronicleMdProse(traffic.overallLabel)}** (${traffic.completedCount}/${traffic.totalStages} stages recorded · ${traffic.completionPct}%)`,
      `- **Cohort Footprint:** ${ckCount} source${ckCount === 1 ? "" : "s"}${safePaletteName ? ` · Palette: *${safePaletteName}*` : ""}${objCount ? ` · ${objCount} active objective${objCount === 1 ? "" : "s"}` : ""}`,
      `- **Last Updated:** ${sanitizeChronicleMdProse(chron.updatedAt)}`,
      "",
      "| Light | Stage | Pipeline Role | Status | Latest Run | Headline Summary |",
      "| :--- | :--- | :--- | :--- | :--- | :--- |",
    ];
    for (let i = 0; i < traffic.stages.length; i++) {
      const st = traffic.stages[i];
      const dateCol = st.runAt ? st.runAt.slice(0, 16).replace("T", " ") : "—";
      const note = st.reasons && st.reasons.length
        ? `${sanitizeChronicleMdProse(st.headline)} *(Alert: ${sanitizeChronicleMdProse(st.reasons.join("; "))})*`
        : sanitizeChronicleMdProse(st.headline);
      lines.push(
        `| ${st.glyph} | **${st.code}** | ${st.title} | ${st.statusLabel} | ${dateCol} | ${String(note || "—").replace(/\|/g, "\\|")} |`
      );
    }
    lines.push("<!-- AA_CHRONICLE_EXEC_END -->");
    return lines.join("\n");
  }

  function renderChronicleLevelBlockMD(levelReport, spec, lightEntry) {
    const lv = normalizeChronicleLevelReport(levelReport, spec.code);
    const glyph = lightEntry ? lightEntry.glyph : lv.hasRun ? "🟢" : "⚫";
    const statusText = lightEntry ? lightEntry.statusLabel : lv.hasRun ? "Fresh · Synced" : "Off · Unrun";
    const lines = [
      `<!-- AA_CHRONICLE_LEVEL:${spec.code}:START -->`,
      `### ${glyph} ${spec.code} — ${spec.title}`,
      "",
    ];
    if (!lv.hasRun) {
      lines.push(`_No run recorded yet for ${spec.pluginsLabel}._`);
    } else {
      lines.push(`- **Status:** ${glyph} ${statusText} · **Plugin:** ${sanitizeChronicleMdProse(lv.pluginName)} (${sanitizeChronicleMdProse(lv.platform)})`);
      lines.push(`- **Recorded:** ${sanitizeChronicleMdProse(lv.runAt)}${lv.pinned ? " · 📌 **Pinned Milestone**" : ""}`);
      if (lv.headline) lines.push(`- **Summary:** ${sanitizeChronicleMdProse(lv.headline)}`);
      if (lightEntry && lightEntry.reasons && lightEntry.reasons.length) {
        lines.push(`- **Staleness Watch:** 🟠 ${sanitizeChronicleMdProse(lightEntry.reasons.join(" · "))}`);
      }
      const mKeys = Object.keys(lv.metrics);
      if (mKeys.length > 0) {
        lines.push("", "| Metric | Value |", "| :--- | :--- |");
        for (let i = 0; i < mKeys.length; i++) {
          const k = mKeys[i];
          const label = sanitizeChronicleMdProse(humanizeChronicleMetricKey(k));
          lines.push(`| ${String(label).replace(/\|/g, "\\|")} | ${sanitizeChronicleMdProse(lv.metrics[k]).replace(/\|/g, "\\|")} |`);
        }
      }
      if (lv.highlights.length > 0) {
        lines.push("", "**Key Findings & Telemetry:**");
        for (let i = 0; i < lv.highlights.length; i++) {
          lines.push(`- ${sanitizeChronicleMdProse(lv.highlights[i])}`);
        }
      }
      if (lv.artifacts.length > 0) {
        lines.push("", "**Linked Deliverables & Artifacts:**");
        for (let i = 0; i < lv.artifacts.length; i++) {
          const a = sanitizeChronicleMdProse(lv.artifacts[i]);
          lines.push(`- ${a.indexOf("[[") !== -1 ? a : `\`${a}\``}`);
        }
      }
      if (lv.notes) {
        lines.push("", `> **Run Memo:** ${sanitizeChronicleMdProse(lv.notes)}`);
      }
    }
    lines.push(`<!-- AA_CHRONICLE_LEVEL_DATA:${spec.code} ${encodeJsonForHtmlComment(lv)} -->`);
    lines.push(`<!-- AA_CHRONICLE_LEVEL:${spec.code}:END -->`);
    return lines.join("\n");
  }

  function renderChronicleStateCommentBlock(chron) {
    return [
      "<!-- ── Aporia Atelier Machine Rehydration State (write manual researcher notes ABOVE this block) ── -->",
      "<!-- AA_CHRONICLE_STATE_START -->",
      `<!-- AA_CHRONICLE_STATE_JSON ${encodeJsonForHtmlComment(chron)} -->`,
      "<!-- AA_CHRONICLE_STATE_END -->",
    ].join("\n");
  }

  function buildChronicleFrontmatterMD(chron, traffic, extraFields) {
    const extra = extraFields && typeof extraFields === "object" ? extraFields : {};
    const lines = [
      "---",
      `aa_chronicle_schema: "${CHRONICLE_SCHEMA}"`,
      `aa_chronicle_kind: "${extra.kind || "full"}"`,
      `study_id: "${chron.studyId.replace(/"/g, '\\"')}"`,
      `study_name: "${chron.studyName.replace(/"/g, '\\"')}"`,
      `updated: "${chron.updatedAt}"`,
      `overall_status: "${traffic.overallStatus}"`,
      `completed_stages: ${traffic.completedCount}`,
    ];
    if (extra.levelCode) {
      lines.push(`aa_chronicle_level: "${extra.levelCode}"`);
    }
    lines.push("---");
    return lines.join("\n");
  }

  function mergeChronicleFrontmatterMD(existingFrontmatter, chron, traffic, extraFields) {
    const extra = extraFields && typeof extraFields === "object" ? extraFields : {};
    const managed = [
      ["aa_chronicle_schema", `"${CHRONICLE_SCHEMA}"`],
      ["aa_chronicle_kind", `"${extra.kind || "full"}"`],
      ["study_id", `"${chron.studyId.replace(/"/g, '\\"')}"`],
      ["study_name", `"${chron.studyName.replace(/"/g, '\\"')}"`],
      ["updated", `"${chron.updatedAt}"`],
      ["overall_status", `"${traffic.overallStatus}"`],
      ["completed_stages", String(traffic.completedCount)],
    ];
    if (extra.levelCode) {
      managed.push(["aa_chronicle_level", `"${extra.levelCode}"`]);
    }
    const managedMap = new Map(managed);
    const fmStr = String(existingFrontmatter || "");
    const m = /^\uFEFF?---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?=\r?\n|$)/.exec(fmStr);
    if (!m) {
      return buildChronicleFrontmatterMD(chron, traffic, extra);
    }
    const rawLines = m[1] ? m[1].split(/\r?\n/) : [];
    const seen = new Set();
    const outLines = [];
    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];
      const keyMatch = /^([a-zA-Z0-9_-]+)\s*:/.exec(line);
      if (keyMatch && managedMap.has(keyMatch[1])) {
        const k = keyMatch[1];
        if (!seen.has(k)) {
          outLines.push(`${k}: ${managedMap.get(k)}`);
          seen.add(k);
        }
      } else {
        outLines.push(line);
      }
    }
    for (let i = 0; i < managed.length; i++) {
      const k = managed[i][0];
      if (!seen.has(k)) {
        outLines.push(`${k}: ${managed[i][1]}`);
      }
    }
    return ["---", ...outLines, "---"].join("\n");
  }

  function formatOverallStudyChronicleMD(chronicle, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const chron = normalizeStudyChronicle(chronicle);
    const traffic = computeChronicleTrafficLights(chron, o);
    const blocks = [
      buildChronicleFrontmatterMD(chron, traffic, { kind: "full" }),
      "",
      `# ${sanitizeChronicleMdProse(chron.studyName)} — Study Chronicle`,
      "",
      chron.description ? sanitizeChronicleMdProse(chron.description) : "_Running end-to-end Aporia Atelier research report (`L0 → L5`). Prose outside `AA_CHRONICLE_*` sync markers is preserved across updates._",
      "",
      renderChronicleExecBlockMD(chron, traffic),
      "",
      "## Researcher Notes & Study Context",
      "",
      o.researcherNotes
        ? String(o.researcherNotes).trim()
        : "_Write manual study memos, advisor questions, or methodological notes here. Automatic Chronicle updates never overwrite prose outside the sync zones below._",
      "",
      "## Stage-by-Stage Chronicle (`L0 → L5`)",
      "",
    ];

    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const spec = CHRONICLE_LEVEL_SPECS[i];
      blocks.push(renderChronicleLevelBlockMD(chron.levels[spec.code], spec, traffic.byLevel[spec.code]), "");
    }

    if (o.includeMethodsAppendix !== false) {
      blocks.push(
        "<!-- AA_CHRONICLE_METHODS_START -->",
        sanitizeChronicleMdProse(buildChronicleMethodsAppendixMD(chron, traffic)),
        "<!-- AA_CHRONICLE_METHODS_END -->",
        ""
      );
    }

    blocks.push(renderChronicleStateCommentBlock(chron), "");
    return blocks.join("\n");
  }

  function formatSingleLevelChronicleMD(studyMeta, levelReport, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const baseChron = normalizeStudyChronicle(studyMeta);
    const spec = getChronicleLevelSpec((levelReport && (levelReport.levelCode || levelReport.stageId)) || o.levelCode || "L2");
    const lv = normalizeChronicleLevelReport(Object.assign({ hasRun: true }, levelReport, { levelCode: spec.code }), spec.code);
    baseChron.levels[spec.code] = lv;
    baseChron.updatedAt = lv.runAt || baseChron.updatedAt;
    baseChron.cohort = mergeChronicleCohortFromLevels(baseChron.levels, baseChron.cohort);
    const traffic = computeChronicleTrafficLights(baseChron, o);

    return [
      buildChronicleFrontmatterMD(baseChron, traffic, { kind: "single-level", levelCode: spec.code }),
      "",
      `# ${baseChron.studyName} — ${spec.code} (${spec.title})`,
      "",
      `_Standalone level report slice exported from Aporia Atelier Study Chronicle. Load in Command Center or ${spec.pluginsLabel} to inspect read-only or activate this stage's cohort._`,
      "",
      renderChronicleLevelBlockMD(lv, spec, traffic.byLevel[spec.code]),
      "",
      `<!-- AA_CHRONICLE_SINGLE_META ${encodeJsonForHtmlComment({
        schema: CHRONICLE_SCHEMA,
        kind: "single-level",
        studyId: baseChron.studyId,
        studyName: baseChron.studyName,
        levelCode: spec.code,
        updatedAt: baseChron.updatedAt,
      })} -->`,
      "",
    ].join("\n");
  }

  function parseStudyChronicleMD(markdown) {
    const text = String(markdown || "");
    if (!text.trim()) {
      return { ok: false, detectedKind: "empty-file", error: "Empty file — choose a non-empty Overall Study Chronicle ('<Study> - Study Chronicle.md') or single-level slice ('<Study> L0.md' … 'L5.md')." };
    }
    const rawTrimStart = text.trimStart();
    if (rawTrimStart.startsWith("PK\u0003\u0004") || /^PK[\x03\x05\x07][\x04\x06\x08]/.test(rawTrimStart)) {
      return {
        ok: false,
        detectedKind: "binary-zip-archive",
        error: "This is a binary ZIP archive (.zip / .qdpx / .docx), not a plain-text Study Chronicle (.md). Open Share Kit .zip files in Command Center → Share & Diff, .qdpx archives in Qualitative Studio, or .docx manuscripts in Evidence Loom.",
      };
    }
    if (rawTrimStart.startsWith("%PDF-")) {
      return {
        ok: false,
        detectedKind: "binary-pdf",
        error: "This is a PDF document (.pdf), not a Study Chronicle (.md). Choose '<Study> - Study Chronicle.md' or '<Study> L0.md' … 'L5.md'.",
      };
    }

    const singleMetaMatch = /<!--\s*AA_CHRONICLE_SINGLE_META\s+([\s\S]*?)\s*-->/.exec(text);
    const stateMatch = /<!--\s*AA_CHRONICLE_STATE_JSON\s+([\s\S]*?)\s*-->/.exec(text);

    const levelMatches = {};
    const lvRegex = /<!--\s*AA_CHRONICLE_LEVEL_DATA:([A-Z0-9.]+)\s+([\s\S]*?)\s*-->/g;
    let m;
    while ((m = lvRegex.exec(text)) !== null) {
      const code = normalizeChronicleLevelCode(m[1]);
      const parsedLv = decodeJsonFromHtmlComment(m[2]);
      if (parsedLv) {
        levelMatches[code] = normalizeChronicleLevelReport(parsedLv, code);
      }
    }

    if (singleMetaMatch) {
      const meta = decodeJsonFromHtmlComment(singleMetaMatch[1]) || {};
      const code = normalizeChronicleLevelCode(meta.levelCode || Object.keys(levelMatches)[0] || "L2");
      const lv = levelMatches[code] || normalizeChronicleLevelReport({ levelCode: code, hasRun: false }, code);
      const chron = createEmptyStudyChronicle(meta.studyName || "Imported Study", {
        studyId: meta.studyId || slugifyStudyId(meta.studyName || "Imported Study"),
        nowIso: meta.updatedAt || lv.runAt || new Date().toISOString(),
      });
      chron.levels[code] = lv;
      chron.cohort = mergeChronicleCohortFromLevels(chron.levels, lv.rehydration);
      return {
        ok: true,
        kind: "single-level",
        levelCode: code,
        chronicle: chron,
        levelReport: lv,
      };
    }

    if (stateMatch) {
      const parsedState = decodeJsonFromHtmlComment(stateMatch[1]);
      if (parsedState) {
        const chron = normalizeStudyChronicle(parsedState);
        const lKeys = Object.keys(levelMatches);
        for (let i = 0; i < lKeys.length; i++) {
          chron.levels[lKeys[i]] = levelMatches[lKeys[i]];
        }
        chron.cohort = mergeChronicleCohortFromLevels(chron.levels, chron.cohort);
        return {
          ok: true,
          kind: "full",
          levelCode: null,
          chronicle: chron,
          levelReport: null,
        };
      }
    }

    const lKeys = Object.keys(levelMatches);
    if (lKeys.length > 0) {
      const fmNameMatch = /^study_name:\s*"?([^"\r\n]+)"?/m.exec(text);
      const fmKindMatch = /^aa_chronicle_kind:\s*"?([^"\r\n]+)"?/m.exec(text);
      const studyName = fmNameMatch ? fmNameMatch[1].trim() : "Imported Study";
      const chron = createEmptyStudyChronicle(studyName);
      for (let i = 0; i < lKeys.length; i++) {
        chron.levels[lKeys[i]] = levelMatches[lKeys[i]];
      }
      chron.cohort = mergeChronicleCohortFromLevels(chron.levels, {});
      const isSingle = (fmKindMatch && fmKindMatch[1].trim() === "single-level") || lKeys.length === 1;
      return {
        ok: true,
        kind: isSingle ? "single-level" : "full",
        levelCode: isSingle ? lKeys[0] : null,
        chronicle: chron,
        levelReport: isSingle ? chron.levels[lKeys[0]] : null,
      };
    }

    // Graceful diagnostics when the user selects a non-Chronicle file or corrupted Chronicle JSON
    let detectedKind = "unknown-markdown";
    let errorMsg =
      "No Aporia Atelier Study Chronicle markers found in this file. Choose an Overall Study Chronicle ('<Study> - Study Chronicle.md') or single-level slice ('<Study> L0.md' … 'L5.md') from _Study_Chronicles/.";
    if (
      stateMatch ||
      /AA_CHRONICLE_(?:STATE_JSON|SINGLE_META|LEVEL_DATA)/i.test(text) ||
      /^aa_chronicle_schema\s*:/im.test(text)
    ) {
      detectedKind = "corrupted-chronicle-state";
      errorMsg =
        "This Study Chronicle (.md) has a corrupted or truncated embedded JSON rehydration block (AA_CHRONICLE_STATE_JSON). Re-save or re-export the Chronicle from the source workspace.";
    } else if (/tpt-methodology-pack-v1|tpt-study-pack-v1|#methodology-pack|#research-objective/i.test(text)) {
      detectedKind = "methodology-pack";
      errorMsg =
        "This file is a Methodology / Study Pack (.md), not a Study Chronicle. Open it in Command Center → Share & Diff (Co-Author Diff) or Study Packs instead.";
    } else if (/^\s*<\?xml\b|<CodeBook\b|<Project\b[^>]*QDA-XML/i.test(text)) {
      detectedKind = "refi-qda-xml";
      errorMsg =
        "This file is a REFI-QDA XML codebook (.qdc/.qde), not a Study Chronicle (.md). Import it in Qualitative Studio → REFI-QDA (.qdpx) or Command Center → Share & Diff.";
    } else if (/excalidraw-plugin:|"type"\s*:\s*"excalidraw"/i.test(text)) {
      detectedKind = "excalidraw-visual-book";
      errorMsg =
        "This file is an Excalidraw Visual Book, not a Study Chronicle (.md). Choose '<Study> - Study Chronicle.md' or '<Study> L#.md'.";
    } else if (/tpt-batch-report-v1|tpt_reading_tier:|AI Taxonomy Summary/i.test(text)) {
      detectedKind = "triage-report";
      errorMsg =
        "This file is a Triage Report or Literature Note, not a Study Chronicle (.md). Choose a file from _Study_Chronicles/ containing Study Chronicle markers.";
    } else if (/^\s*\{[\s\S]*\}\s*$/.test(text)) {
      detectedKind = "json-file";
      errorMsg =
        "This looks like a JSON file, not a Study Chronicle Markdown (.md) file. To import a Palette JSON, use Command Center → Share & Diff (Co-Author Diff).";
    }
    return { ok: false, detectedKind, error: errorMsg };
  }

  function applyLevelReportToChronicle(chronicle, levelReport) {
    const chron = normalizeStudyChronicle(chronicle);
    const spec = getChronicleLevelSpec((levelReport && (levelReport.levelCode || levelReport.stageId)) || "L2");
    const upstreamSnapshot = {};
    for (let i = 0; i < spec.upstreamLevels.length; i++) {
      const upCode = spec.upstreamLevels[i];
      const upLv = chron.levels[upCode];
      if (upLv && upLv.hasRun && upLv.outputFingerprint) {
        upstreamSnapshot[upCode] = upLv.outputFingerprint;
      }
    }
    const mergedReport = normalizeChronicleLevelReport(
      Object.assign({ hasRun: true }, levelReport, {
        levelCode: spec.code,
        upstreamSnapshot: Object.assign({}, upstreamSnapshot, (levelReport && levelReport.upstreamSnapshot) || {}),
      }),
      spec.code
    );
    chron.levels[spec.code] = mergedReport;
    chron.updatedAt = mergedReport.runAt || new Date().toISOString();
    chron.cohort = mergeChronicleCohortFromLevels(chron.levels, chron.cohort);
    return chron;
  }

  function upsertChronicleInMarkdown(existingMarkdown, chronicle, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const existing = String(existingMarkdown || "");
    const updatedChron = normalizeStudyChronicle(chronicle);
    if (o.studyName) updatedChron.studyName = sanitizeChronicleStudyName(o.studyName);
    if (!existing.trim()) {
      return formatOverallStudyChronicleMD(updatedChron, o);
    }
    const traffic = computeChronicleTrafficLights(updatedChron, o);

    let out = existing;
    const fmRe = /^\uFEFF?---[ \t]*\r?\n(?:[\s\S]*?\r?\n)?---[ \t]*(?=\r?\n|$)/;
    if (fmRe.test(out)) {
      out = out.replace(fmRe, (matchedFm) => mergeChronicleFrontmatterMD(matchedFm, updatedChron, traffic, { kind: "full" }));
    } else {
      out = buildChronicleFrontmatterMD(updatedChron, traffic, { kind: "full" }) + "\n\n" + out;
    }

    const newExec = renderChronicleExecBlockMD(updatedChron, traffic);
    if (/<!--\s*AA_CHRONICLE_EXEC_START\s*-->[\s\S]*?<!--\s*AA_CHRONICLE_EXEC_END\s*-->/.test(out)) {
      out = out.replace(/<!--\s*AA_CHRONICLE_EXEC_START\s*-->[\s\S]*?<!--\s*AA_CHRONICLE_EXEC_END\s*-->/, () => newExec);
    } else {
      out += "\n\n" + newExec;
    }

    const stateAnchorRe = /(?:<!--[^\n]*Aporia Atelier Machine Rehydration State[^\n]*-->\r?\n)*<!--\s*AA_CHRONICLE_STATE_START\s*-->/;
    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const sp = CHRONICLE_LEVEL_SPECS[i];
      const escapedCode = sp.code.replace(".", "\\.");
      const lvRe = new RegExp(`<!--\\s*AA_CHRONICLE_LEVEL:${escapedCode}:START\\s*-->[\\s\\S]*?<!--\\s*AA_CHRONICLE_LEVEL:${escapedCode}:END\\s*-->`);
      const newLvBlock = renderChronicleLevelBlockMD(updatedChron.levels[sp.code], sp, traffic.byLevel[sp.code]);
      if (lvRe.test(out)) {
        out = out.replace(lvRe, () => newLvBlock);
      } else if (updatedChron.levels[sp.code].hasRun) {
        if (stateAnchorRe.test(out)) {
          out = out.replace(stateAnchorRe, (matchedAnchor) => newLvBlock + "\n\n" + matchedAnchor);
        } else {
          out += "\n\n" + newLvBlock;
        }
      }
    }

    if (/<!--\s*AA_CHRONICLE_METHODS_START\s*-->[\s\S]*?<!--\s*AA_CHRONICLE_METHODS_END\s*-->/.test(out)) {
      const newMethods = [
        "<!-- AA_CHRONICLE_METHODS_START -->",
        sanitizeChronicleMdProse(buildChronicleMethodsAppendixMD(updatedChron, traffic)),
        "<!-- AA_CHRONICLE_METHODS_END -->",
      ].join("\n");
      out = out.replace(/<!--\s*AA_CHRONICLE_METHODS_START\s*-->[\s\S]*?<!--\s*AA_CHRONICLE_METHODS_END\s*-->/, () => newMethods);
    }

    const newStateBlock = renderChronicleStateCommentBlock(updatedChron);
    const stateBlockRe = /(?:<!--[^\n]*Aporia Atelier Machine Rehydration State[^\n]*-->\r?\n)*<!--\s*AA_CHRONICLE_STATE_START\s*-->[\s\S]*?<!--\s*AA_CHRONICLE_STATE_END\s*-->/;
    if (stateBlockRe.test(out)) {
      out = out.replace(stateBlockRe, () => newStateBlock);
    } else {
      out += "\n\n" + newStateBlock + "\n";
    }

    return out;
  }

  function upsertChronicleLevelInMarkdown(existingMarkdown, levelReport, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const existing = String(existingMarkdown || "");
    if (!existing.trim()) {
      const fresh = applyLevelReportToChronicle(
        createEmptyStudyChronicle(o.studyName || (levelReport && levelReport.studyName) || "Active Research Study"),
        levelReport
      );
      return formatOverallStudyChronicleMD(fresh, o);
    }

    const parsed = parseStudyChronicleMD(existing);
    const baseChron = parsed.ok
      ? parsed.chronicle
      : createEmptyStudyChronicle(o.studyName || (levelReport && levelReport.studyName) || "Active Research Study");
    if (o.studyName) baseChron.studyName = sanitizeChronicleStudyName(o.studyName);
    const updatedChron = applyLevelReportToChronicle(baseChron, levelReport);
    return upsertChronicleInMarkdown(existing, updatedChron, o);
  }

  // ── $0.00 Constructivist-Safe Methods & Rigor Appendix Synthesizer ─────────

  function buildChronicleMethodsAppendixMD(chronicle, trafficSummary) {
    const chron = normalizeStudyChronicle(chronicle);
    const t = trafficSummary && Array.isArray(trafficSummary.stages)
      ? trafficSummary
      : computeChronicleTrafficLights(chron);
    const ckCount = chron.cohort.citekeys.length || chron.cohort.zoteroKeys.length;
    const slotCount = Array.isArray(chron.cohort.paletteSlots)
      ? chron.cohort.paletteSlots.filter((s) => s && s.enabled !== false).length
      : 0;
    const objNames = chron.cohort.objectiveNames;
    const fmtInt = (n) => Number(n || 0).toLocaleString("en-US");
    const fmtHeadlineInts = (str) =>
      String(str || "").replace(/\b(\d{4,})\b/g, (full, digits) => {
        const val = Number(digits);
        if (val >= 1900 && val <= 2099) return full;
        return val.toLocaleString("en-US");
      });

    const executed = [];
    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const sp = CHRONICLE_LEVEL_SPECS[i];
      const lv = chron.levels[sp.code];
      if (!lv || !lv.hasRun) continue;
      if (isZeroActivityLegacyReport(lv)) continue;
      const hl = String(lv.headline || "").trim();
      if (/^no\s+[\w\s.-]+(?:recorded|built|staged)\s+yet/i.test(hl)) continue;
      executed.push(`${sp.code} (${sp.title}: ${fmtHeadlineInts(hl || "recorded")})`);
    }

    const documentedCount = executed.length;
    const sentences = [
      "## Reproducible Workflow & Audit Appendix",
      "",
      `Corpus organization, coding, synthesis, and citation verification for *${chron.studyName}* were documented across ${documentedCount} of ${t.totalStages} stages of the local-first Aporia Atelier pipeline${ckCount > 0 ? ` encompassing ${fmtInt(ckCount)} indexed scholarly source${ckCount === 1 ? "" : "s"}` : ""}.`,
    ];
    if (slotCount > 0 || objNames.length > 0) {
      const parts = [];
      if (slotCount > 0) {
        parts.push(`a ${slotCount}-slot semantic color taxonomy${chron.cohort.paletteName ? ` (*${chron.cohort.paletteName}*)` : ""}`);
      }
      if (objNames.length > 0) {
        parts.push(`${objNames.length} explicit research objective${objNames.length === 1 ? "" : "s"} (${objNames.join("; ")})`);
      }
      sentences.push(`Passages were structured using ${parts.join(" aligned with ")}.`);
    }
    if (executed.length > 0) {
      sentences.push("", "**Executed Pipeline Stages:**");
      for (let i = 0; i < executed.length; i++) {
        sentences.push(`- ${executed[i]}`);
      }
    }

    const lv0 = chron.levels && chron.levels.L0;
    const m0 = lv0 && lv0.hasRun && lv0.metrics && typeof lv0.metrics === "object" ? lv0.metrics : null;
    const parseNonNegMetricInt = (val) => {
      if (typeof val === "number" && Number.isFinite(val)) return Math.max(0, Math.floor(val));
      if (typeof val === "string") {
        const cleaned = val.replace(/,/g, "").trim();
        if (/^\d+(?:\.\d+)?$/.test(cleaned)) return Math.max(0, Math.floor(Number(cleaned)));
      }
      return 0;
    };
    const prismaL0Keys = [
      "queriesAndHarvests",
      "uniqueWorksScreened",
      "ownedScreenedCount",
      "importedTotal",
      "importedWithPdf",
      "importedMetadataOnly",
      "excludedSkippedCount",
      "followUpPendingCount",
      "followUpResolvedCount",
    ];
    const hasPrismaMetricKeys = Boolean(m0 && prismaL0Keys.some((k) => hasOwn(m0, k)));
    if (hasPrismaMetricKeys && m0) {
      const qCount = parseNonNegMetricInt(m0.queriesAndHarvests);
      const screenedCount = parseNonNegMetricInt(m0.uniqueWorksScreened);
      const ownedCount = parseNonNegMetricInt(m0.ownedScreenedCount);
      const impWithPdf = parseNonNegMetricInt(m0.importedWithPdf);
      const impMetaOnly = parseNonNegMetricInt(m0.importedMetadataOnly);
      const impTotal = hasOwn(m0, "importedTotal")
        ? parseNonNegMetricInt(m0.importedTotal)
        : impWithPdf + impMetaOnly;
      const excludedCount = parseNonNegMetricInt(m0.excludedSkippedCount);
      const followUpPending = parseNonNegMetricInt(m0.followUpPendingCount);
      const followUpResolved = parseNonNegMetricInt(m0.followUpResolvedCount);
      const dupFlagged = parseNonNegMetricInt(m0.hygieneDuplicateCount);
      const hasPrismaActivity = Boolean(
        qCount > 0 ||
          screenedCount > 0 ||
          ownedCount > 0 ||
          impTotal > 0 ||
          impWithPdf > 0 ||
          impMetaOnly > 0 ||
          excludedCount > 0 ||
          followUpPending > 0 ||
          followUpResolved > 0
      );
      if (hasPrismaActivity) {
        const ownedClause =
          ownedCount > 0
            ? ` (including ${fmtInt(ownedCount)} record${ownedCount === 1 ? "" : "s"} already indexed in the local library)`
            : "";
        const screeningParts = [
          excludedCount > 0
            ? `${fmtInt(excludedCount)} candidate record${excludedCount === 1 ? " was" : "s were"} excluded with recorded PRISMA screening memory`
            : "0 candidate records were excluded during screening",
          `${fmtInt(impTotal)} record${impTotal === 1 ? " was" : "s were"} newly imported into the study corpus (${fmtInt(impWithPdf)} with full-text PDF${impWithPdf === 1 ? "" : "s"} attached; ${fmtInt(impMetaOnly)} metadata-only record${impMetaOnly === 1 ? "" : "s"})`,
          followUpPending > 0
            ? `${fmtInt(followUpPending)} item${followUpPending === 1 ? " remains" : "s remain"} queued for manual or interlibrary loan (ILL) full-text retrieval`
            : "0 items remain pending manual or interlibrary loan (ILL) retrieval",
        ];
        sentences.push(
          "",
          "### PRISMA 2020 Literature Identification & Screening",
          "",
          `Literature identification, citation snowballing, and title/abstract screening at Stage L0 documented ${fmtInt(qCount)} search and bibliography harvest event${qCount === 1 ? "" : "s"} across ${fmtInt(screenedCount)} unique candidate record${screenedCount === 1 ? "" : "s"} screened${ownedClause}. During screening, ${screeningParts[0]}, ${screeningParts[1]}, and ${screeningParts[2]}.`,
          "",
          "| PRISMA 2020 Identification & Screening Metric | Count |",
          "| :--- | ---: |",
          `| Search Queries & Bibliography Harvests (L0) | ${fmtInt(qCount)} |`,
          `| Unique Candidate Records Screened | ${fmtInt(screenedCount)} |`,
          `| Records Already Owned in Local Library | ${fmtInt(ownedCount)} |`,
          `| Candidate Records Excluded (Screening Memory) | ${fmtInt(excludedCount)} |`,
          `| Newly Imported Records (Total) | ${fmtInt(impTotal)} |`,
          `| Newly Imported With Full-Text PDF | ${fmtInt(impWithPdf)} |`,
          `| Newly Imported (Metadata-Only) | ${fmtInt(impMetaOnly)} |`,
          `| Pending Manual / ILL Full-Text Retrieval | ${fmtInt(followUpPending)} |`
        );
        if (followUpResolved > 0) {
          sentences.push(`| Follow-Up Retrievals Resolved With Full-Text PDF | ${fmtInt(followUpResolved)} |`);
        }
        if (dupFlagged > 0) {
          sentences.push(`| Duplicate Record Groups Flagged in Hygiene Audit | ${fmtInt(dupFlagged)} |`);
        }
      }
    }
    return sentences.join("\n");
  }

  // ── Pinnable Run History Store, Inspect vs. Make-Active, & Undo Stack ──────

  function createEmptyChronicleStore(settingsOverrides) {
    const defaultChron = createEmptyStudyChronicle("Active Research Study");
    const studies = {};
    studies[defaultChron.studyId] = defaultChron;
    return {
      schema: CHRONICLE_STORE_SCHEMA,
      settings: normalizeChronicleSettings(settingsOverrides),
      activeStudyId: defaultChron.studyId,
      inspectingStudyId: "",
      inspectingLevelCode: "",
      inspectingMode: false,
      studies,
      runHistory: [],
      activationUndoStack: [],
    };
  }

  function normalizeChronicleStore(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const settings = normalizeChronicleSettings(src.settings);
    const studies = {};
    const inStudies = src.studies && typeof src.studies === "object" ? src.studies : {};
    const sKeys = Object.keys(inStudies);
    for (let i = 0; i < sKeys.length; i++) {
      const norm = normalizeStudyChronicle(inStudies[sKeys[i]]);
      studies[norm.studyId] = norm;
    }
    if (Object.keys(studies).length === 0) {
      const def = createEmptyStudyChronicle("Active Research Study");
      studies[def.studyId] = def;
    }
    const firstId = Object.keys(studies)[0];
    const activeStudyId = hasOwn(studies, src.activeStudyId) ? src.activeStudyId : firstId;
    const inspectingStudyId = src.inspectingStudyId && hasOwn(studies, src.inspectingStudyId) ? src.inspectingStudyId : "";
    const runHistory = Array.isArray(src.runHistory)
      ? src.runHistory
          .filter((r) => r && typeof r === "object")
          .map((r) => {
            const report = normalizeChronicleLevelReport(r.report || r, r.levelCode);
            const runStudy = getOwnStudy(studies, r.studyId);
            return {
              runId: String(r.runId || report.runId || `run_${Date.now().toString(36)}`),
              studyId: String(r.studyId || activeStudyId),
              studyName: sanitizeChronicleStudyName(r.studyName || (runStudy && runStudy.studyName) || "Active Research Study"),
              levelCode: report.levelCode,
              runAt: report.runAt || new Date().toISOString(),
              pinned: Boolean(r.pinned || report.pinned),
              headline: report.headline,
              report,
            };
          })
      : [];
    const activationUndoStack = Array.isArray(src.activationUndoStack) ? src.activationUndoStack.slice(0, 15) : [];

    return {
      schema: CHRONICLE_STORE_SCHEMA,
      settings,
      activeStudyId,
      inspectingStudyId,
      inspectingLevelCode: src.inspectingLevelCode ? normalizeChronicleLevelCode(src.inspectingLevelCode) : "",
      inspectingMode: Boolean(src.inspectingMode && inspectingStudyId),
      studies,
      runHistory,
      activationUndoStack,
    };
  }

  function pruneChronicleRunHistory(runHistory, maxRunsPerLevel) {
    const cap = Math.max(5, Number(maxRunsPerLevel) || 50);
    const list = Array.isArray(runHistory) ? runHistory.slice() : [];
    list.sort((a, b) => (Date.parse(b.runAt) || 0) - (Date.parse(a.runAt) || 0));
    const countsByLevel = {};
    const kept = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (item.pinned) {
        kept.push(item);
        continue;
      }
      const code = item.levelCode || "L2";
      countsByLevel[code] = (countsByLevel[code] || 0) + 1;
      if (countsByLevel[code] <= cap) {
        kept.push(item);
      }
    }
    return kept;
  }

  function computeLevelMetricDeltaSummary(prevLv, nextLv) {
    if (!prevLv || !prevLv.hasRun || !nextLv) return "";
    const pm = (prevLv.metrics && typeof prevLv.metrics === "object") ? prevLv.metrics : {};
    const nm = (nextLv.metrics && typeof nextLv.metrics === "object") ? nextLv.metrics : {};
    const keys = new Set([...Object.keys(pm), ...Object.keys(nm)]);
    const diffs = [];
    keys.forEach((k) => {
      if (diffs.length >= 2) return;
      const a = pm[k];
      const b = nm[k];
      if (a !== undefined && b !== undefined && a !== b) {
        diffs.push(`${humanizeChronicleMetricKey(k)} ${a} → ${b}`);
      }
    });
    return diffs.join(", ");
  }

  function recordChronicleRunToStore(rawStore, levelReport, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const store = normalizeChronicleStore(rawStore);
    if (!store.settings.chronicleAutoSaveInternal && !o.forceRecord) {
      return { recorded: false, reason: "auto-save-disabled", store };
    }
    const activeStudy = getOwnStudy(store.studies, store.activeStudyId);
    const targetName = sanitizeChronicleStudyName(
      o.studyName ||
        (levelReport && levelReport.studyName) ||
        (activeStudy && activeStudy.studyName) ||
        "Active Research Study"
    );
    const targetId = sanitizeStudyId(o.studyId || (activeStudy && !o.studyName ? store.activeStudyId : slugifyStudyId(targetName)), targetName);
    const existingChron = getOwnStudy(store.studies, targetId) || createEmptyStudyChronicle(targetName, { studyId: targetId, folder: store.settings.chronicleVaultFolder });
    const code = normalizeChronicleLevelCode(levelReport && (levelReport.levelCode || levelReport.stageId));
    const prevLv = existingChron.levels && existingChron.levels[code];
    const enrichedReport = Object.assign({}, levelReport);
    if (prevLv && prevLv.hasRun && !enrichedReport.lastDeltaSummary) {
      const deltaStr = computeLevelMetricDeltaSummary(prevLv, normalizeChronicleLevelReport(Object.assign({ hasRun: true }, levelReport), code));
      if (deltaStr) enrichedReport.lastDeltaSummary = deltaStr;
    }
    const updatedChron = applyLevelReportToChronicle(existingChron, enrichedReport);
    store.studies[targetId] = updatedChron;
    if (o.makeActiveStudy) {
      store.activeStudyId = targetId;
    }

    const savedReport = updatedChron.levels[code];
    const runEntry = {
      runId: savedReport.runId || `run_${Date.now().toString(36)}`,
      studyId: targetId,
      studyName: updatedChron.studyName,
      levelCode: code,
      runAt: savedReport.runAt,
      pinned: Boolean(savedReport.pinned),
      headline: savedReport.headline,
      report: savedReport,
    };
    const filtered = store.runHistory.filter((r) => r.runId !== runEntry.runId);
    filtered.unshift(runEntry);
    store.runHistory = pruneChronicleRunHistory(filtered, store.settings.chronicleMaxRunsPerLevel);
    return {
      recorded: true,
      studyId: targetId,
      levelCode: code,
      runEntry,
      chronicle: updatedChron,
      store,
    };
  }

  function togglePinChronicleRun(rawStore, runId, pinned) {
    const store = normalizeChronicleStore(rawStore);
    let toggled = false;
    for (let i = 0; i < store.runHistory.length; i++) {
      if (store.runHistory[i].runId === runId) {
        const nextPin = pinned === undefined ? !store.runHistory[i].pinned : Boolean(pinned);
        store.runHistory[i].pinned = nextPin;
        if (store.runHistory[i].report) store.runHistory[i].report.pinned = nextPin;
        const st = getOwnStudy(store.studies, store.runHistory[i].studyId);
        const lv = st && st.levels[store.runHistory[i].levelCode];
        if (lv && lv.runId === runId) lv.pinned = nextPin;
        toggled = true;
        break;
      }
    }
    return { toggled, store };
  }

  function importChronicleToStore(rawStore, parsedOrMd, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const store = normalizeChronicleStore(rawStore);
    const parsed = typeof parsedOrMd === "string"
      ? parseStudyChronicleMD(parsedOrMd)
      : parsedOrMd && parsedOrMd.chronicle
      ? parsedOrMd
      : { ok: true, kind: "full", levelCode: null, chronicle: normalizeStudyChronicle(parsedOrMd) };
    if (!parsed || !parsed.ok || !parsed.chronicle) {
      return { ok: false, error: (parsed && parsed.error) || "Invalid Study Chronicle input", store };
    }

    const incoming = normalizeStudyChronicle(parsed.chronicle);
    const existingIncoming = getOwnStudy(store.studies, incoming.studyId);
    if (parsed.kind === "single-level" && parsed.levelCode && existingIncoming) {
      const merged = normalizeStudyChronicle(existingIncoming);
      merged.levels[parsed.levelCode] = incoming.levels[parsed.levelCode];
      merged.updatedAt = incoming.levels[parsed.levelCode].runAt || merged.updatedAt;
      merged.cohort = mergeChronicleCohortFromLevels(merged.levels, merged.cohort);
      store.studies[incoming.studyId] = merged;
    } else {
      store.studies[incoming.studyId] = incoming;
    }

    const shouldActivate = o.activate !== undefined
      ? Boolean(o.activate)
      : Boolean(store.settings.chronicleAutoActivateOnImport);

    if (shouldActivate) {
      const actRes = planChronicleActivation(store, incoming.studyId, {
        levelCodes: parsed.kind === "single-level" && parsed.levelCode ? [parsed.levelCode] : o.levelCodes || null,
        currentWorkspaceSnapshot: o.currentWorkspaceSnapshot || null,
      });
      return {
        ok: true,
        mode: "activated",
        kind: parsed.kind,
        levelCode: parsed.levelCode || null,
        studyId: incoming.studyId,
        chronicle: actRes.store.studies[incoming.studyId],
        activationPayload: actRes.activationPayload,
        undoSnapshotId: actRes.undoSnapshotId,
        store: actRes.store,
      };
    }

    store.inspectingStudyId = incoming.studyId;
    store.inspectingLevelCode = parsed.levelCode || "";
    store.inspectingMode = true;
    return {
      ok: true,
      mode: "inspect-only",
      kind: parsed.kind,
      levelCode: parsed.levelCode || null,
      studyId: incoming.studyId,
      chronicle: store.studies[incoming.studyId],
      activationPayload: null,
      store,
    };
  }

  function planChronicleActivation(rawStore, studyId, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const store = normalizeChronicleStore(rawStore);
    const target = getOwnStudy(store.studies, studyId);
    if (!target) {
      return { ok: false, error: `Study Chronicle not found: ${studyId}`, store };
    }
    const selectedLevels = Array.isArray(o.levelCodes) && o.levelCodes.length
      ? o.levelCodes.map(normalizeChronicleLevelCode)
      : CHRONICLE_LEVEL_SPECS.map((s) => s.code);

    const undoSnapshotId = `undo_chron_${Date.now().toString(36)}`;
    store.activationUndoStack.unshift({
      id: undoSnapshotId,
      createdAt: new Date().toISOString(),
      previousActiveStudyId: store.activeStudyId,
      activatedStudyId: target.studyId,
      activatedStudyName: target.studyName,
      activatedLevels: selectedLevels,
      workspaceSnapshot: o.currentWorkspaceSnapshot || null,
    });
    if (store.activationUndoStack.length > 15) {
      store.activationUndoStack = store.activationUndoStack.slice(0, 15);
    }

    store.activeStudyId = target.studyId;
    store.inspectingMode = false;
    store.inspectingStudyId = "";
    store.inspectingLevelCode = "";

    const scopedLevels = {};
    for (let i = 0; i < selectedLevels.length; i++) {
      const code = selectedLevels[i];
      if (target.levels[code] && target.levels[code].hasRun) {
        scopedLevels[code] = target.levels[code];
      }
    }
    const cohort = mergeChronicleCohortFromLevels(scopedLevels, selectedLevels.length === CHRONICLE_LEVEL_SPECS.length ? target.cohort : {});

    return {
      ok: true,
      undoSnapshotId,
      activationPayload: {
        studyId: target.studyId,
        studyName: target.studyName,
        activatedLevels: selectedLevels,
        cohort,
        levels: scopedLevels,
      },
      store,
    };
  }

  function undoLastChronicleActivation(rawStore) {
    const store = normalizeChronicleStore(rawStore);
    if (!store.activationUndoStack.length) {
      return { ok: false, error: "No prior Study Chronicle activation to undo", store };
    }
    const entry = store.activationUndoStack.shift();
    if (entry.previousActiveStudyId && hasOwn(store.studies, entry.previousActiveStudyId)) {
      store.activeStudyId = entry.previousActiveStudyId;
    }
    store.inspectingMode = false;
    store.inspectingStudyId = "";
    store.inspectingLevelCode = "";
    return {
      ok: true,
      restoredStudyId: store.activeStudyId,
      restoredWorkspaceSnapshot: entry.workspaceSnapshot || null,
      undoneEntry: entry,
      store,
    };
  }

  // ── Longitudinal Run Delta View & Cross-App (:23119) Chronicle Merger ─────

  function compareStudyChronicles(chronA, chronB) {
    const a = normalizeStudyChronicle(chronA);
    const b = normalizeStudyChronicle(chronB);
    const aCk = new Set(a.cohort.citekeys);
    const bCk = new Set(b.cohort.citekeys);
    const addedCitekeys = b.cohort.citekeys.filter((x) => !aCk.has(x));
    const removedCitekeys = a.cohort.citekeys.filter((x) => !bCk.has(x));

    const levelDeltas = [];
    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const code = CHRONICLE_LEVEL_SPECS[i].code;
      const la = a.levels[code];
      const lb = b.levels[code];
      const metricDiffs = [];
      const mSet = new Set([
        ...Object.keys((la && la.metrics) || {}),
        ...Object.keys((lb && lb.metrics) || {}),
      ]);
      mSet.forEach((mk) => {
        const va = la && la.metrics ? la.metrics[mk] : undefined;
        const vb = lb && lb.metrics ? lb.metrics[mk] : undefined;
        if (typeof va === "number" && typeof vb === "number") {
          const diff = Number((vb - va).toFixed(3));
          if (diff !== 0) {
            metricDiffs.push({ key: mk, from: va, to: vb, delta: diff > 0 ? `+${diff}` : String(diff) });
          }
        } else if (va !== vb && (va !== undefined || vb !== undefined)) {
          metricDiffs.push({ key: mk, from: va == null ? "—" : va, to: vb == null ? "—" : vb, delta: `${va == null ? "—" : va} → ${vb == null ? "—" : vb}` });
        }
      });

      const changed =
        Boolean(la && la.hasRun) !== Boolean(lb && lb.hasRun) ||
        (la && la.outputFingerprint) !== (lb && lb.outputFingerprint) ||
        metricDiffs.length > 0;
      levelDeltas.push({
        levelCode: code,
        fromRun: Boolean(la && la.hasRun),
        toRun: Boolean(lb && lb.hasRun),
        fromHeadline: (la && la.headline) || "",
        toHeadline: (lb && lb.headline) || "",
        changed,
        metricDiffs,
      });
    }

    return {
      fromStudyName: a.studyName,
      toStudyName: b.studyName,
      addedCitekeys,
      removedCitekeys,
      changedLevelCount: levelDeltas.filter((d) => d.changed).length,
      levelDeltas,
    };
  }

  function mergeCrossAppChronicles(localChronicle, remoteChronicle, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    if (o.localSyncEnabled === false || o.remoteSyncEnabled === false) {
      return {
        merged: false,
        reason: "cross-app-sync-disabled",
        updatedLevels: [],
        chronicle: normalizeStudyChronicle(localChronicle),
      };
    }
    if (!remoteChronicle || typeof remoteChronicle !== "object") {
      return {
        merged: false,
        reason: "no-remote-chronicle",
        updatedLevels: [],
        chronicle: normalizeStudyChronicle(localChronicle),
      };
    }
    const loc = normalizeStudyChronicle(localChronicle);
    const rem = normalizeStudyChronicle(remoteChronicle);
    if (o.requireSameStudyId && loc.studyId !== rem.studyId) {
      return {
        merged: false,
        reason: "study-id-mismatch",
        updatedLevels: [],
        chronicle: loc,
      };
    }

    const updatedLevels = [];
    for (let i = 0; i < CHRONICLE_LEVEL_SPECS.length; i++) {
      const code = CHRONICLE_LEVEL_SPECS[i].code;
      const lvLoc = loc.levels[code];
      const lvRem = rem.levels[code];
      if (!lvRem || !lvRem.hasRun) continue;
      const locMs = lvLoc && lvLoc.hasRun ? Date.parse(lvLoc.runAt) || 0 : 0;
      const remMs = Date.parse(lvRem.runAt) || 0;
      if (!lvLoc || !lvLoc.hasRun || remMs > locMs) {
        loc.levels[code] = lvRem;
        updatedLevels.push(code);
      }
    }

    if (updatedLevels.length > 0) {
      const remUpMs = Date.parse(rem.updatedAt) || 0;
      const locUpMs = Date.parse(loc.updatedAt) || 0;
      if (remUpMs > locUpMs) loc.updatedAt = rem.updatedAt;
      loc.cohort = mergeChronicleCohortFromLevels(loc.levels, loc.cohort);
    }

    return {
      merged: updatedLevels.length > 0,
      reason: updatedLevels.length > 0 ? "merged-newer-levels" : "already-up-to-date",
      updatedLevels,
      chronicle: loc,
    };
  }

  function isZeroActivityLegacyReport(levelReport) {
    if (!levelReport || typeof levelReport !== "object" || !levelReport.hasRun) return false;
    const code = normalizeChronicleLevelCode(levelReport.levelCode);
    const m = levelReport.metrics && typeof levelReport.metrics === "object" ? levelReport.metrics : {};
    const hl = String(levelReport.headline || "");
    if (code === "L1.5") {
      return (Number(m.codebookEntries) || 0) === 0 && (Number(m.irbShieldRules) || 0) === 0 &&
        (!hl || /^0\s+qualitative codes/i.test(hl) || /^no qualitative/i.test(hl));
    }
    if (code === "L2") {
      return (Number(m.triagedPapers) || 0) === 0 && (Number(m.verifiedPassages) || 0) === 0 &&
        (Number(m.armedObjectives) || 0) === 0 && (!hl || /awaiting first paper|0 papers triaged/i.test(hl));
    }
    if (code === "L3") {
      return (Number(m.graphNodes) || 0) === 0 && (Number(m.synthesisEdges) || 0) === 0 &&
        (!hl || /^0\s+corpus nodes/i.test(hl) || /^no constellation/i.test(hl) || /^constellation synthesis workspace active/i.test(hl));
    }
    if (code === "L3.5") {
      return (Number(m.manuscriptSections) || 0) === 0 && (Number(m.evidenceCards) || 0) === 0 &&
        (!hl || /^0\s+manuscript sections/i.test(hl) || /^no evidence loom/i.test(hl));
    }
    if (code === "L4") {
      return Boolean(m.auditorReady) && m.integrityScore == null &&
        (!hl || /auditor ready/i.test(hl) || /^no citation provenance/i.test(hl));
    }
    if (code === "L5") {
      const bp = Number(m.customBlueprints || m.activeBlueprints) || 0;
      const th = Number(m.threads || m.threadCount || m.runs) || 0;
      return bp === 0 && th === 0 && (/^organon active \(0 custom blueprints\)/i.test(hl) || /^no atelier organon/i.test(hl));
    }
    return false;
  }

  function renderChronicleRailBentoSVG(kind, theme) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const cell = isLight ? "#ffffff" : "#111827";
    const stroke = isLight ? "#cbd5e1" : "#24324a";
    const muted = isLight ? "#64748b" : "#94a3b8";
    const k = String(kind || "library").toLowerCase();
    const gid = `aa-crb-${k}-${isLight ? "l" : "d"}-${++_svgUid}`;

    if (k === "chronicle") {
      const acc = isLight ? "#4f46e5" : "#818cf8";
      const ok = isLight ? "#059669" : "#34d399";
      const warn = isLight ? "#d97706" : "#fb923c";
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="Study Chronicle Bento logo">`,
        `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#6366f1"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs>`,
        `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gid})"/>`,
        `<rect x="11" y="11" width="16" height="24" rx="2.5" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="1.35"/>`,
        `<line x1="14.5" y1="16.5" x2="23.5" y2="16.5" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/>`,
        `<line x1="14.5" y1="21.5" x2="21.5" y2="21.5" stroke="#ddd6fe" stroke-width="1.4" stroke-linecap="round"/>`,
        `<line x1="14.5" y1="26.5" x2="23" y2="26.5" stroke="#fde047" stroke-width="1.4" stroke-linecap="round"/>`,
        `<path d="M33 16 C36.5 16 36.5 13 40 13 M33 30 C36.5 30 36.5 34 40 34" fill="none" stroke="${acc}" stroke-width="1.25" stroke-linecap="round"/>`,
        `<rect x="40" y="5" width="31" height="16.5" rx="4.5" fill="${cell}" stroke="${acc}" stroke-opacity="0.55"/>`,
        `<circle cx="46" cy="13.2" r="2.6" fill="${ok}"/>`,
        `<circle cx="53.5" cy="13.2" r="2.6" fill="${ok}"/>`,
        `<circle cx="61" cy="13.2" r="2.6" fill="${warn}"/>`,
        `<circle cx="67.2" cy="13.2" r="2.2" fill="${muted}" opacity="0.65"/>`,
        `<rect x="40" y="24.5" width="31" height="16.5" rx="4.5" fill="${cell}" stroke="${ok}" stroke-opacity="0.5"/>`,
        `<rect x="44" y="29" width="14" height="2.6" rx="1.3" fill="${acc}"/>`,
        `<rect x="44" y="34" width="21" height="2.4" rx="1.2" fill="${muted}" opacity="0.72"/>`,
        `</svg>`,
      ].join("");
    }

    if (k === "history") {
      const acc = isLight ? "#d97706" : "#fbbf24";
      const vio = isLight ? "#6d28d9" : "#a78bfa";
      const ok = isLight ? "#059669" : "#34d399";
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 26" width="38" height="24" role="img" aria-label="Run History Bento icon">`,
        `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs>`,
        `<rect x="0.5" y="0.5" width="41" height="25" rx="6" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="3" y="3" width="15" height="20" rx="4" fill="url(#${gid})"/>`,
        `<circle cx="10.5" cy="10.2" r="2.7" fill="#ffffff"/>`,
        `<line x1="10.5" y1="13" x2="10.5" y2="19" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`,
        `<rect x="21" y="3.5" width="18" height="8.5" rx="2.5" fill="${cell}" stroke="${acc}" stroke-opacity="0.65"/>`,
        `<circle cx="24.8" cy="7.7" r="1.7" fill="${acc}"/>`,
        `<rect x="28.5" y="6.6" width="8" height="2.1" rx="1" fill="${vio}"/>`,
        `<rect x="21" y="14" width="18" height="8.5" rx="2.5" fill="${cell}" stroke="${ok}" stroke-opacity="0.55"/>`,
        `<circle cx="24.8" cy="18.2" r="1.7" fill="${ok}"/>`,
        `<rect x="28.5" y="17.1" width="8" height="2.1" rx="1" fill="${muted}" opacity="0.8"/>`,
        `</svg>`,
      ].join("");
    }

    if (k === "controls") {
      const teal = isLight ? "#0d9488" : "#2dd4bf";
      const ok = isLight ? "#059669" : "#34d399";
      const vio = isLight ? "#6d28d9" : "#a78bfa";
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 26" width="38" height="24" role="img" aria-label="Chronicle and Sentinel Controls Bento icon">`,
        `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0d9488"/><stop offset="100%" stop-color="#059669"/></linearGradient></defs>`,
        `<rect x="0.5" y="0.5" width="41" height="25" rx="6" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="3" y="3" width="15" height="20" rx="4" fill="url(#${gid})"/>`,
        `<path d="M10.5 7.5 L15 9.2 V13 C15 16 13.1 18 10.5 18.9 C7.9 18 6 16 6 13 V9.2 Z" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>`,
        `<path d="M8.5 13 L10 14.5 L12.8 11.4" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<rect x="21" y="3.5" width="18" height="8.5" rx="2.5" fill="${cell}" stroke="${teal}" stroke-opacity="0.6"/>`,
        `<rect x="23.5" y="6.3" width="9" height="3" rx="1.5" fill="${ok}" opacity="0.35"/>`,
        `<circle cx="31" cy="7.8" r="2.1" fill="${ok}"/>`,
        `<rect x="21" y="14" width="18" height="8.5" rx="2.5" fill="${cell}" stroke="${vio}" stroke-opacity="0.55"/>`,
        `<rect x="23.5" y="16.8" width="9" height="3" rx="1.5" fill="${vio}" opacity="0.35"/>`,
        `<circle cx="25.5" cy="18.3" r="2.1" fill="${vio}"/>`,
        `</svg>`,
      ].join("");
    }

    if (k === "delta") {
      const sky = isLight ? "#0284c7" : "#38bdf8";
      const vio = isLight ? "#6d28d9" : "#a78bfa";
      const ok = isLight ? "#059669" : "#34d399";
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 26" width="38" height="24" role="img" aria-label="Longitudinal Delta Compare Bento icon">`,
        `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs>`,
        `<rect x="0.5" y="0.5" width="41" height="25" rx="6" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="3" y="3" width="15" height="20" rx="4" fill="url(#${gid})"/>`,
        `<text x="10.5" y="16.5" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="10.5" font-weight="900" fill="#ffffff">Δ</text>`,
        `<rect x="21" y="3.5" width="8" height="19" rx="2.5" fill="${cell}" stroke="${sky}" stroke-opacity="0.65"/>`,
        `<rect x="23" y="7" width="4" height="3" rx="1" fill="${sky}"/>`,
        `<rect x="23" y="12" width="4" height="7" rx="1" fill="${muted}" opacity="0.65"/>`,
        `<rect x="31" y="3.5" width="8" height="19" rx="2.5" fill="${cell}" stroke="${vio}" stroke-opacity="0.65"/>`,
        `<rect x="33" y="6" width="4" height="5" rx="1" fill="${ok}"/>`,
        `<rect x="33" y="13" width="4" height="6" rx="1" fill="${vio}"/>`,
        `</svg>`,
      ].join("");
    }

    // Default: "library"
    const ind = isLight ? "#4f46e5" : "#818cf8";
    const ok = isLight ? "#059669" : "#34d399";
    const sky = isLight ? "#0284c7" : "#38bdf8";
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 26" width="38" height="24" role="img" aria-label="Chronicle Library Bento icon">`,
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4f46e5"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs>`,
      `<rect x="0.5" y="0.5" width="41" height="25" rx="6" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
      `<rect x="3" y="3" width="15" height="20" rx="4" fill="url(#${gid})"/>`,
      `<rect x="6.5" y="7" width="8" height="12" rx="1.6" fill="#ffffff" fill-opacity="0.22" stroke="#ffffff" stroke-width="1.2"/>`,
      `<line x1="8.5" y1="10.5" x2="12.5" y2="10.5" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>`,
      `<line x1="8.5" y1="13.5" x2="12.5" y2="13.5" stroke="#ddd6fe" stroke-width="1.2" stroke-linecap="round"/>`,
      `<rect x="21" y="3.5" width="18" height="8.5" rx="2.5" fill="${cell}" stroke="${ind}" stroke-opacity="0.65"/>`,
      `<circle cx="24.6" cy="7.7" r="1.7" fill="${ok}"/>`,
      `<rect x="28" y="6.6" width="8.5" height="2.1" rx="1" fill="${ind}"/>`,
      `<rect x="21" y="14" width="18" height="8.5" rx="2.5" fill="${cell}" stroke="${sky}" stroke-opacity="0.55"/>`,
      `<circle cx="24.6" cy="18.2" r="1.7" fill="${sky}"/>`,
      `<rect x="28" y="17.1" width="8.5" height="2.1" rx="1" fill="${muted}" opacity="0.75"/>`,
      `</svg>`,
    ].join("");
  }

  const STUDY_CHRONICLE_GUIDE_TABS = [
    {
      id: "overview",
      label: "1. Overview & L0–L5 Process",
      kicker: "RESEARCH PIPELINE MEMORY",
      title: "How Study Chronicle Connects L0 through L5",
      summary: "Study Chronicle is your live lab notebook and reproducibility ledger across the entire Aporia Atelier pipeline (Obsidian & Zotero). It tracks which research stages have run, what cohort of papers and 9-color codes they used, and whether any downstream stage needs refreshing.",
      sections: [
        {
          heading: "The 8-Stage Research Level Process (L0 → L5)",
          bullets: [
            "L0 Library (Zotero Desk & Library Sentinel): Ingests your PDFs and .ris/.bib/.nbib sandboxes, exports 📊 PRISMA 2020 Flow Diagrams, cleans APA 7 titles, relinks broken attachments, flags scanned PDFs & fuzzy/auto tags, and establishes the study cohort (@citekeys).",
            "L1 Coding (Taxonomy Note-Taker): Configures your 9-slot semantic color palette, Zotero 11 Note Editor 🧭 Discover · 🔎 Chase floating selection bar, and close-reading #subcode highlights across Obsidian and Zotero.",
            "L1.5 CAQDAS (Qualitative Studio): Codes interview transcripts (.vtt/.srt), launches 🧭 Search Literature & 2-way 🟣 + UV Skim, manages IRB Shield pseudonyms, and tracks thematic saturation.",
            "L2 Triage (Taxonomy Triage & Command Center): Runs verbatim-grounded AI or $0.00 triage (with Scanned-PDF Vision auto-switch / ocrmypdf pre-flight) against armed Research Objectives, building Visual Books, Anki decks, and NotebookLM packets.",
            "L3 Synthesis (Taxonomy Constellation & Synthesis Matrix): Maps Louvain clusters, Swanson A-B-C structural bridges, 🧭 Fill Gap in Sentinel handoffs, 🧵 + Evidence Loom passage staging, and Dialectical Pairs.",
            "L3.5 Drafting (Evidence Loom): Weaves coded evidence cards into manuscript sections (with 🧭 Discover Evidence & 🔎 Chase Reviewer Refs), monitors epistemic balance (N_eff & BAL▸), and compiles .docx/.tex/.qmd/.typ.",
            "L4 Audit (Citation Provenance Auditor): Verifies direct quotes verbatim against source PDFs, checks page numbers & BAL▸ Reference Recency/Balance, and guards against retractions.",
            "L5 Organon & Fleet (Atelier Organon, Vault Fleet Sync & 35-Tool MCP): Runs grounded AI reasoning/blueprints and safely syncs 7 portable suite channels across vaults.",
          ],
        },
        {
          heading: "How the Executive Funnel & 8-Light Strip Work",
          bullets: [
            "Every pill in the Executive Funnel and 8-Light Status Strip is clickable: click any stage (e.g., L2 or L4) to jump directly to and highlight that stage card below.",
            "Each stage records a deterministic SHA/fingerprint of its outputs and cohort. When an upstream stage changes, the Chronicle automatically alerts you which downstream deliverables are now out of date.",
          ],
        },
      ],
      tip: "Think of Study Chronicle as a flight recorder for a dissertation chapter or journal article: you can pause a study, inspect a colleague's study, or resume weeks later with complete auditability.",
    },
    {
      id: "controls",
      label: "2. Naming, New, Edit & Snapshot",
      kicker: "STUDY HEADER CONTROLS",
      title: "Naming Your Study, Starting New Studies & Snapshotting",
      summary: "The top Study Bar controls which study is currently active, what its vault Markdown files are named, and when live telemetry is captured from your installed plugins.",
      sections: [
        {
          heading: "Top Row: Study Identity",
          bullets: [
            "Active Research Study field: The highlighted cyan input box at top-left is where you name your study (for example, 'Cognitive Load & Collaborative Learning'). Your study name automatically determines the vault filenames: '<Study Name> - Study Chronicle.md' and '<Study Name> L2.md'.",
            "Rename / Save Name button: Click Rename to focus and select the study title; once you type a new title, click Save Name (or press Enter) to rename the study and update its vault .md file in place with zero orphan duplicates.",
            "+ New button (Solid Cyan): Creates a brand-new, clean Study Chronicle (all 8 lights start Grey/Unrun), focuses the title input for immediate naming, and safely preserves your previous study in Chronicle Library.",
          ],
        },
        {
          heading: "Second Row: Capture, Save, Share Kit, Sync & Appendix",
          bullets: [
            "Snapshot Active Suite (L0–L5) (Cyan Outline): Scans all installed suite plugins and records live telemetry ONLY for stages that have real recorded work (indexed items, coded highlights, CAQDAS segments, triaged papers, built graphs, staged sections, completed audits, or Organon blueprints/threads). Unrun plugins remain cleanly Grey (Unrun).",
            "Save Overall Chronicle (.md): Writes or surgically updates '<Study Name> - Study Chronicle.md' in your vault without touching your personal notes.",
            "🎁 + Share Kit: Stages your live Overall Study Chronicle (.md), Executive Funnel (.svg), and Methods Appendix (.md) straight into /06_Study_Chronicle/ inside your Colleague Share Kit Cart.",
            "Sync Zotero (:23119) & Copy Methods Appendix: Merges newer stage runs between Zotero Desktop and Obsidian when Cross-App Sync is enabled, launches the 📊 PRISMA 2020 Flow Diagram directly from the L0 card, and copies a $0.00 constructivist-safe Reproducible Workflow & Audit Appendix (including the L0 PRISMA 2020 Literature Identification & Screening section) to your clipboard.",
          ],
        },
      ],
      tip: "Click Snapshot Active Suite whenever you finish a work session across multiple plugins, or use the per-card 'Record L#' button to capture just one specific stage.",
    },
    {
      id: "inspect",
      label: "3. Loading Studies & Inspect vs. Active",
      kicker: "SAFE READ-ONLY INSPECTION",
      title: "Loading a Study & Turning Inspect Only Mode Off",
      summary: "Whenever you click a stored study in Chronicle Library or click 'Load Selected Study' from your vault, Study Chronicle deliberately opens it in Read-Only Inspect Mode so inspecting another project never accidentally overwrites your active dissertation palette, objectives, or cohort.",
      sections: [
        {
          heading: "How to Turn Inspect Only Mode OFF (3 Exact Ways)",
          bullets: [
            "Option A — Promote the Inspected Study to Active: Click the solid purple '⚡ Make Entire Chronicle Active' button inside the amber Read-Only Inspect banner at the top of the tab (or click the ⚡ bolt icon beside that study in Chronicle Library). This turns Inspect Mode OFF, makes the loaded study your active study, rehydrates its palette & Research Objectives across the suite, and automatically saves a 1-click Undo snapshot.",
            "Option B — Exit Inspect Mode Without Changing Your Active Study: Click '↩ Return to Active (<Your Study Name>)' inside the amber Inspect banner — OR simply click your currently Active (⚡) study row in the left-rail Chronicle Library. Inspect Mode turns OFF immediately with zero changes to your workspace.",
            "Option C — Cherry-Pick Just One Stage: While still inspecting, click '⚡ Activate L2' (or any stage card's Activate button) to apply ONLY that single stage's settings/cohort to your workspace while keeping everything else untouched.",
          ],
        },
        {
          heading: "1-Click Rollback, Disk Loading & Optional Auto-Activate",
          bullets: [
            "↩ Undo Activation: Every time you click Make Active (whole study or single level), Study Chronicle snapshots your previous workspace first. Click '↩ Undo Activation' in the top bar anytime to restore your exact pre-activation palette, objectives, and active study.",
            "💻 Load Chronicle .md From Disk…: Opens any colleague Study Chronicle (.md) or 6-folder Share Kit (.zip) directly from your computer outside the vault, with built-in wrong-file detection if a .qdpx, .docx, PDF, or Methodology Pack is picked by mistake.",
            "⚡ Make Active immediately (off = 👁️ Inspect Only): Found directly above '📂 Load Selected Study' (with a persistent 'Auto-activate on .md import' default in Chronicle & Sentinel). Leave it OFF (recommended) for safe Inspect-first loading.",
          ],
        },
      ],
      tip: "Rule of thumb: 👁️ Inspect Only = 'Look, compare, copy, zero risk.' ⚡ Make Active = 'Switch my live suite workspace to this study (with 1-click Undo).'",
    },
    {
      id: "saving",
      label: "4. Saving: Overall .md vs. Level Slices",
      kicker: "SURGICAL MARKDOWN ARCHITECTURE",
      title: "Overall Study Chronicle vs. Single-Level Slices",
      summary: "Study Chronicle saves plain, portable, human-readable Markdown inside your vault (default folder: _Study_Chronicles/) so your research history stays 100% local, Git-friendly, and shareable with advisors or co-authors.",
      sections: [
        {
          heading: "Overall Study Chronicle (<Study Name> - Study Chronicle.md)",
          bullets: [
            "Contains your executive status table, all L0–L5 stage summaries, humanized metrics, the Methods Appendix, and a hidden JSON rehydration fence at the bottom.",
            "100% Surgical Sync Zones: Everything between <!-- AA_CHRONICLE_*_START --> and <!-- AA_CHRONICLE_*_END --> updates cleanly on every save. Anything you write ABOVE, BETWEEN, or BELOW those fences — reflections, advisor comments, decision tables, or custom YAML frontmatter keys — is preserved byte-for-byte.",
            "Toggle 'Auto-update vault Chronicle .md' in Chronicle & Sentinel if you want every stage run to refresh this file automatically.",
          ],
        },
        {
          heading: "Single-Level Slices (<Study Name> L0.md … L5.md)",
          bullets: [
            "Click '💾 Save L#.md' on any center stage card to export a standalone single-stage report (for example, 'Cognitive Load Study L2.md').",
            "Ideal when sharing just your L2 9-color coding taxonomy & objectives, or your L4 Citation Provenance audit certificate, without sending the entire study.",
            "Single-level slices can be loaded straight back via '📂 Load Selected Study' or '💻 Load Chronicle .md From Disk…' in either Obsidian or Zotero, and cherry-pick activated onto an existing study.",
          ],
        },
        {
          heading: "Bundling Into a Colleague Share Kit (.zip → /06_Study_Chronicle/)",
          bullets: [
            "1-Click From Study Chronicle: Click '🎁 + Share Kit' in the top action bar to stage the live Overall Study Chronicle (.md), Executive Funnel (.svg), and Methods Appendix (.md) straight into your Share Kit Cart — or click '🎁 + Kit' on any individual L0–L5 stage card to stage just that stage slice under /06_Study_Chronicle/Stage_Slices/.",
            "From Share & Diff or Assets: Toggle 'Study Chronicle (.md + Funnel .svg + Appendix)' or 'L0–L5 Stage Slices (.md)' inside Share Studio (or the Share Kit Cart drawer), or stage saved files from _Study_Chronicles/ directly inside the Assets tab.",
          ],
        },
      ],
      tip: "Write your analytical memos and committee feedback freely outside the HTML comment fences in '<Study Name> - Study Chronicle.md' — re-running Snapshot will never erase a single word of your prose.",
    },
    {
      id: "lights",
      label: "5. Traffic Lights, Ripple & Sentinel",
      kicker: "STALENESS & COHORT HYGIENE",
      title: "Why Cards Turn Green, Orange, or Grey",
      summary: "Every stage card displays a live traffic light that tells you at a glance whether that stage is current, needs refreshing because upstream work changed, or has not been run yet.",
      sections: [
        {
          heading: "What Each Traffic Light Means",
          bullets: [
            "🟢 Green (Fresh): This stage has real recorded activity and matches the latest fingerprints of all upstream stages.",
            "🟠 Orange (Stale · Needs Refresh): Either (1) an upstream stage changed after this stage last ran (DAG Ripple), OR (2) Library Sentinel detected a hygiene change in your study cohort. Every Orange card prints the exact diagnostic reason inside an amber callout box.",
            "⚫ Grey (Off · Unrun): This stage has no recorded run for this study yet. Clicking Snapshot Active Suite will NEVER turn unrun stages Orange — only stages with real prior work can become stale.",
          ],
        },
        {
          heading: "Upstream Ripple & Library Sentinel Watch",
          bullets: [
            "Upstream Dependency Ripple (L0 → L1 → L1.5 → L2 → L3 → L3.5 → L4 → L5): If you add 3 new papers and re-run L2 Triage, your previously built L3 Constellation graph and L3.5 Evidence Loom outline automatically flip Orange so you remember to refresh them before publishing.",
            "Library Sentinel Stale Watch (Auto / On / Off): Monitors your active study cohort for newly added untriaged items, missing PDFs/DOIs, preprint upgrades, APA 7 title-case issues, and #tag case collisions. Use 'Auto' (flag active study only), 'On' (flag all stored Chronicles), or 'Off' (pause Sentinel alerts).",
          ],
        },
      ],
      tip: "If an older pre-update Snapshot left empty 0-item cards showing Orange, click '🔄 Snapshot Active Suite (L0–L5)' once — Study Chronicle automatically cleans zero-activity legacy placeholders back to ⚫ Off · Unrun.",
    },
    {
      id: "history",
      label: "6. Run History, Pinning, Delta & Sync",
      kicker: "LONGITUDINAL AUDIT & ISOLATION",
      title: "Pinnable Run History, Delta Compare & Cross-App Isolation",
      summary: "Study Chronicle keeps a rolling chronological history of your stage runs, protects committee milestones with Pins, diffs any two studies side-by-side, and isolates multi-app or multi-vault workspaces cleanly.",
      sections: [
        {
          heading: "Pinnable Run History (50-Run Rolling Cap)",
          bullets: [
            "Every stage run is logged to Pinnable Run History in the left rail (filterable by stage L0–L5 or by Pinned-only).",
            "Unpinned routine snapshots automatically prune once you exceed 50 runs so storage stays fast and lean.",
            "Click the 📌 Pin button on any important milestone (e.g., 'Pre-Defense Freeze' or 'R&R Submission v2'): pinned runs are permanently exempt from FIFO pruning.",
          ],
        },
        {
          heading: "Longitudinal Delta Compare, Cross-App Sync & Vault Fleet Isolation",
          bullets: [
            "Longitudinal Delta View (Compare A ↔ B): Appears automatically once you have 2+ studies in Chronicle Library. Select Baseline A and Comparison B to inspect added/removed @citekeys and exact metric deltas across L0–L5.",
            "Cross-App Zotero ↔ Obsidian Sync (:23119): When ON, newer stage runs merge automatically between Obsidian and Zotero. Turn it OFF whenever you want to inspect a colleague's study in Zotero without touching your active Obsidian study.",
            "Vault Fleet Sync Per-Vault Isolation: Enabled by default so syncing your suite plugins, palettes, and objectives across vaults NEVER clobbers another vault's local Study Chronicles.",
          ],
        },
      ],
      tip: "Pin your L4 Citation Provenance 100/100 audit run right before journal submission so you always have an immutable timestamped record alongside your manuscript.",
    },
  ];

  function renderChronicleGuideDiagramSVG(tabId, theme) {
    const isLight = theme === "light";
    const bg = isLight ? "#f8fafc" : "#0b101b";
    const panel = isLight ? "#ffffff" : "#111827";
    const panel2 = isLight ? "#f1f5f9" : "#1a2234";
    const stroke = isLight ? "#cbd5e1" : "#2b3854";
    const fg = isLight ? "#0f172a" : "#f1f5f9";
    const muted = isLight ? "#475569" : "#94a3b8";
    const vio = isLight ? "#6d28d9" : "#8b5cf6";
    const vioSoft = isLight ? "#ede9fe" : "rgba(124,58,237,0.22)";
    const ok = isLight ? "#059669" : "#34d399";
    const warn = isLight ? "#d97706" : "#fb923c";
    const warnBg = isLight ? "#fef3c7" : "rgba(245,158,11,0.18)";
    const sky = isLight ? "#0284c7" : "#38bdf8";
    const id = String(tabId || "overview").toLowerCase();

    if (id === "controls") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 220" width="760" height="220" role="img" aria-label="Annotated Study Chronicle header controls diagram">`,
        `<rect x="1" y="1" width="758" height="218" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="1.2"/>`,
        // Simulated Top Card
        `<rect x="18" y="20" width="724" height="122" rx="10" fill="${panel}" stroke="${stroke}"/>`,
        `<text x="34" y="39" font-family="Inter,system-ui,sans-serif" font-size="9.5" font-weight="800" letter-spacing="0.8" fill="${sky}">ACTIVE RESEARCH STUDY</text>`,
        // Elevated Study Name Input
        `<rect x="34" y="45" width="320" height="36" rx="8" fill="${isLight ? "#e0f2fe" : "rgba(14,165,233,0.14)"}" stroke="${sky}" stroke-width="1.8"/>`,
        `<text x="48" y="68" font-family="Inter,system-ui,sans-serif" font-size="14" font-weight="700" fill="${isLight ? "#0369a1" : "#e0f2fe"}">Cognitive Load &amp; Memory Study</text>`,
        // Edit button
        `<rect x="364" y="49" width="64" height="28" rx="7" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="396" y="67" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="600" fill="${fg}">Edit</text>`,
        // Solid Cyan New button
        `<rect x="436" y="49" width="74" height="28" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>`,
        `<text x="473" y="67" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="700" fill="#ffffff">+ New</text>`,
        // Status pill
        `<rect x="572" y="51" width="154" height="24" rx="12" fill="${isLight ? "#dcfce7" : "rgba(16,185,129,0.16)"}" stroke="${ok}"/>`,
        `<text x="649" y="67" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="700" fill="${ok}">Active · 3/8 Fresh</text>`,
        // Row 2: Snapshot (Cyan Outline), Save Overall, + Share Kit, Sync, Copy Methods
        `<rect x="34" y="96" width="186" height="28" rx="7" fill="${isLight ? "rgba(2,132,199,0.09)" : "rgba(14,165,233,0.13)"}" stroke="${sky}" stroke-width="1.6"/>`,
        `<text x="127" y="114" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.2" font-weight="700" fill="${isLight ? "#0369a1" : "#7dd3fc"}">Snapshot Active Suite</text>`,
        `<rect x="228" y="96" width="132" height="28" rx="7" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="294" y="114" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.2" font-weight="600" fill="${fg}">Save Overall (.md)</text>`,
        `<rect x="368" y="96" width="112" height="28" rx="7" fill="${vioSoft}" stroke="${vio}"/>`,
        `<text x="424" y="114" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.2" font-weight="700" fill="${isLight ? "#4c1d95" : "#ddd6fe"}">🎁 + Share Kit</text>`,
        `<rect x="488" y="96" width="108" height="28" rx="7" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="542" y="114" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.2" font-weight="600" fill="${fg}">Sync :23119</text>`,
        `<rect x="604" y="96" width="122" height="28" rx="7" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="665" y="114" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.2" font-weight="600" fill="${fg}">Copy Appendix</text>`,
        // Callout labels below
        `<line x1="190" y1="82" x2="190" y2="162" stroke="${sky}" stroke-width="1.2" stroke-dasharray="3 2"/>`,
        `<circle cx="190" cy="162" r="3.2" fill="${sky}"/>`,
        `<text x="190" y="179" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="700" fill="${fg}">1. Name your study</text>`,
        `<text x="190" y="194" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Sets .md filenames &amp; Edit saves</text>`,
        `<line x1="473" y1="78" x2="473" y2="162" stroke="${sky}" stroke-width="1.2" stroke-dasharray="3 2"/>`,
        `<circle cx="473" cy="162" r="3.2" fill="${sky}"/>`,
        `<text x="473" y="179" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="700" fill="${fg}">2. Solid Cyan = New Study</text>`,
        `<text x="473" y="194" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Starts fresh · archives current study</text>`,
        `<line x1="140" y1="125" x2="650" y2="162" stroke="${sky}" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.7"/>`,
        `<circle cx="650" cy="162" r="3.2" fill="${sky}"/>`,
        `<text x="650" y="179" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="700" fill="${fg}">3. Snapshot &amp; Export</text>`,
        `<text x="650" y="194" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Captures active plugins only</text>`,
        `</svg>`,
      ].join("");
    }

    if (id === "inspect") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 225" width="760" height="225" role="img" aria-label="Loading studies and turning Inspect Mode off diagram">`,
        `<rect x="1" y="1" width="758" height="223" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="1.2"/>`,
        // Left step: Load Selected Study
        `<rect x="18" y="20" width="208" height="184" rx="10" fill="${panel}" stroke="${stroke}"/>`,
        `<text x="32" y="42" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="800" fill="${vio}">STEP 1 · LOAD STUDY</text>`,
        `<rect x="32" y="54" width="180" height="26" rx="6" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="42" y="71" font-family="Inter,system-ui,sans-serif" font-size="10.5" fill="${fg}">Colleague_Study.md ▾</text>`,
        `<rect x="32" y="88" width="12" height="12" rx="3" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="50" y="98" font-family="Inter,system-ui,sans-serif" font-size="9.2" fill="${muted}">⚡ Make Active immediately (OFF)</text>`,
        `<rect x="32" y="108" width="180" height="25" rx="6" fill="${vioSoft}" stroke="${vio}"/>`,
        `<text x="122" y="124" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="10.2" font-weight="700" fill="${isLight ? "#4c1d95" : "#ddd6fe"}">📂 Load Selected Study</text>`,
        `<rect x="32" y="138" width="180" height="23" rx="6" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="122" y="153" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="9.5" font-weight="600" fill="${fg}">💻 Load .md / .zip From Disk…</text>`,
        `<text x="32" y="177" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Opens safely in Read-Only Inspect</text>`,
        `<text x="32" y="191" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Mode + wrong-file guard protection.</text>`,
        // Arrow 1 -> 2
        `<path d="M228 112 H254" stroke="${warn}" stroke-width="2" marker-end="none"/>`,
        `<polygon points="252,107 262,112 252,117" fill="${warn}"/>`,
        // Right amber banner showing how to turn Inspect Mode OFF
        `<rect x="266" y="20" width="476" height="94" rx="10" fill="${warnBg}" stroke="${warn}" stroke-width="1.5"/>`,
        `<text x="282" y="42" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${isLight ? "#92400e" : "#fcd34d"}">STEP 2 · READ-ONLY INSPECT BANNER (HOW TO TURN IT OFF)</text>`,
        `<text x="282" y="59" font-family="Inter,system-ui,sans-serif" font-size="10" fill="${fg}">Choose either button below to exit Inspect Mode cleanly:</text>`,
        // Option A button
        `<rect x="282" y="70" width="222" height="30" rx="7" fill="#7c3aed" stroke="#a78bfa"/>`,
        `<text x="393" y="89" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="700" fill="#ffffff">⚡ Make Entire Chronicle Active</text>`,
        // Option B button
        `<rect x="514" y="70" width="212" height="30" rx="7" fill="${panel}" stroke="${stroke}" stroke-width="1.2"/>`,
        `<text x="620" y="89" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="700" fill="${fg}">↩ Return to Active Study</text>`,
        // Bottom right 2 outcome cards
        `<rect x="266" y="128" width="232" height="76" rx="9" fill="${panel}" stroke="${ok}"/>`,
        `<text x="280" y="148" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="800" fill="${ok}">Option A · Promote + Rollback</text>`,
        `<text x="280" y="165" font-family="Inter,system-ui,sans-serif" font-size="9.8" fill="${fg}">Switches live suite to loaded study.</text>`,
        `<text x="280" y="180" font-family="Inter,system-ui,sans-serif" font-size="9.8" fill="${muted}">Saves ↩ Undo Activation snapshot.</text>`,
        `<text x="280" y="194" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${vio}">Or use ⚡ Activate L# for 1 stage.</text>`,
        `<rect x="510" y="128" width="232" height="76" rx="9" fill="${panel}" stroke="${sky}"/>`,
        `<text x="524" y="148" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="800" fill="${sky}">Option B · Exit Without Changes</text>`,
        `<text x="524" y="165" font-family="Inter,system-ui,sans-serif" font-size="9.8" fill="${fg}">Returns to your Active study right away.</text>`,
        `<text x="524" y="180" font-family="Inter,system-ui,sans-serif" font-size="9.8" fill="${muted}">Or click your ⚡ Active row inside</text>`,
        `<text x="524" y="194" font-family="Inter,system-ui,sans-serif" font-size="9.8" fill="${muted}">Chronicle Library in the left rail.</text>`,
        `</svg>`,
      ].join("");
    }

    if (id === "saving") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 220" width="760" height="220" role="img" aria-label="Overall Study Chronicle surgical sync zones vs single-level slice diagram">`,
        `<rect x="1" y="1" width="758" height="218" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="1.2"/>`,
        // Left: Overall Study Chronicle .md
        `<rect x="18" y="18" width="434" height="184" rx="10" fill="${panel}" stroke="${vio}" stroke-width="1.3"/>`,
        `<text x="34" y="39" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${vio}">OVERALL CHRONICLE: &lt;Study&gt; - Study Chronicle.md</text>`,
        // Manual YAML/Prose safe zone
        `<rect x="34" y="49" width="402" height="32" rx="6" fill="${isLight ? "#dcfce7" : "rgba(16,185,129,0.14)"}" stroke="${ok}"/>`,
        `<text x="46" y="69" font-family="ui-monospace,monospace" font-size="10" font-weight="700" fill="${ok}">YOUR MANUAL NOTES &amp; CUSTOM YAML — 100% PRESERVED</text>`,
        // Surgical Auto-Updated Fence
        `<rect x="34" y="89" width="402" height="58" rx="6" fill="${vioSoft}" stroke="${vio}" stroke-dasharray="4 2"/>`,
        `<text x="46" y="107" font-family="ui-monospace,monospace" font-size="9.5" fill="${muted}">&lt;!-- AA_CHRONICLE_LEVEL:L2:START --&gt;</text>`,
        `<text x="46" y="123" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="700" fill="${fg}">Auto-updated L0–L5 metrics, cohort &amp; Methods Appendix</text>`,
        `<text x="46" y="139" font-family="ui-monospace,monospace" font-size="9.5" fill="${muted}">&lt;!-- AA_CHRONICLE_LEVEL:L2:END --&gt;</text>`,
        // Bottom manual prose safe zone
        `<rect x="34" y="155" width="402" height="34" rx="6" fill="${isLight ? "#dcfce7" : "rgba(16,185,129,0.14)"}" stroke="${ok}"/>`,
        `<text x="46" y="176" font-family="ui-monospace,monospace" font-size="10" font-weight="700" fill="${ok}">ADVISOR COMMENTS &amp; REFLECTIONS — NEVER OVERWRITTEN</text>`,
        // Right: Single-Level Slices
        `<rect x="470" y="18" width="272" height="184" rx="10" fill="${panel}" stroke="${sky}" stroke-width="1.3"/>`,
        `<text x="486" y="39" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${sky}">SINGLE-LEVEL SLICES (.md)</text>`,
        `<rect x="486" y="52" width="240" height="34" rx="7" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="498" y="73" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="${fg}">Study L0.md · Library Cohort</text>`,
        `<rect x="486" y="94" width="240" height="34" rx="7" fill="${panel2}" stroke="${sky}"/>`,
        `<text x="498" y="115" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="${sky}">Study L2.md · Palette &amp; Triage</text>`,
        `<rect x="486" y="136" width="240" height="30" rx="7" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="498" y="155" font-family="ui-monospace,monospace" font-size="10.2" font-weight="700" fill="${fg}">Study L4.md · Integrity Audit</text>`,
        `<rect x="486" y="172" width="240" height="23" rx="6" fill="${vioSoft}" stroke="${vio}"/>`,
        `<text x="606" y="187" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="9.5" font-weight="700" fill="${isLight ? "#4c1d95" : "#ddd6fe"}">/06_Study_Chronicle/ · 🎁 + Share Kit</text>`,
        `</svg>`,
      ].join("");
    }

    if (id === "lights") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 220" width="760" height="220" role="img" aria-label="Traffic lights, upstream ripple invalidation, and Library Sentinel watch diagram">`,
        `<rect x="1" y="1" width="758" height="218" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="1.2"/>`,
        // Three legend pills at top
        `<rect x="20" y="16" width="224" height="48" rx="9" fill="${panel}" stroke="${ok}"/>`,
        `<circle cx="40" cy="40" r="8" fill="${ok}"/>`,
        `<text x="58" y="36" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${ok}">GREEN · Fresh</text>`,
        `<text x="58" y="52" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Stage ran &amp; upstream inputs match</text>`,
        `<rect x="264" y="16" width="236" height="48" rx="9" fill="${panel}" stroke="${warn}"/>`,
        `<circle cx="284" cy="40" r="8" fill="${warn}"/>`,
        `<text x="302" y="36" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${warn}">ORANGE · Stale</text>`,
        `<text x="302" y="52" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Upstream changed OR Sentinel alert</text>`,
        `<rect x="520" y="16" width="220" height="48" rx="9" fill="${panel}" stroke="${stroke}"/>`,
        `<circle cx="540" cy="40" r="8" fill="${muted}" opacity="0.65"/>`,
        `<text x="558" y="36" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${fg}">GREY · Off / Unrun</text>`,
        `<text x="558" y="52" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">No run recorded yet (never stale)</text>`,
        // Ripple example strip
        `<rect x="20" y="80" width="720" height="122" rx="10" fill="${panel}" stroke="${stroke}"/>`,
        `<text x="36" y="102" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="800" fill="${fg}">EXAMPLE: YOU RE-RUN L2 TRIAGE WITH A NEW PAPER → UPSTREAM RIPPLE CASCADE</text>`,
        // 8 stage boxes
        ...[
          ["L0", ok, "Fresh"],
          ["L1", ok, "Fresh"],
          ["L1.5", muted, "Unrun"],
          ["L2", ok, "Updated!"],
          ["L3", warn, "Stale"],
          ["L3.5", warn, "Stale"],
          ["L4", warn, "Stale"],
          ["L5", muted, "Unrun"],
        ].map(([code, col, lbl], idx) => {
          const x = 34 + idx * 87;
          return [
            `<rect x="${x}" y="114" width="76" height="54" rx="8" fill="${panel2}" stroke="${col}" stroke-width="${code === "L2" ? 2.2 : 1.3}"/>`,
            `<circle cx="${x + 15}" cy="131" r="4.5" fill="${col}"/>`,
            `<text x="${x + 26}" y="135" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="800" fill="${fg}">${code}</text>`,
            `<text x="${x + 38}" y="156" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="9.5" font-weight="700" fill="${col}">${lbl}</text>`,
          ].join("");
        }),
        `<text x="36" y="189" font-family="Inter,system-ui,sans-serif" font-size="9.8" fill="${muted}">Only previously run downstream stages (L3, L3.5, L4) flip Orange. Unrun stages (L1.5, L5) stay Grey.</text>`,
        `</svg>`,
      ].join("");
    }

    if (id === "history") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 220" width="760" height="220" role="img" aria-label="Pinnable Run History, Delta Compare, Cross-App Sync, and Vault Fleet Isolation diagram">`,
        `<rect x="1" y="1" width="758" height="218" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="1.2"/>`,
        // Panel 1: 50-Run History + Pins
        `<rect x="18" y="18" width="232" height="184" rx="10" fill="${panel}" stroke="${warn}"/>`,
        `<text x="32" y="40" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="800" fill="${warn}">PINNABLE RUN HISTORY</text>`,
        `<rect x="32" y="52" width="204" height="30" rx="6" fill="${warnBg}" stroke="${warn}"/>`,
        `<text x="42" y="71" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="700" fill="${fg}">📌 L4 100/100 · Protected</text>`,
        `<rect x="32" y="88" width="204" height="26" rx="6" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="42" y="105" font-family="Inter,system-ui,sans-serif" font-size="9.8" fill="${muted}">L2 · 12 papers (rolling 1..50)</text>`,
        `<rect x="32" y="120" width="204" height="26" rx="6" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="42" y="137" font-family="Inter,system-ui,sans-serif" font-size="9.8" fill="${muted}">L1 · 9-slot palette (rolling)</text>`,
        `<text x="32" y="168" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">50-run FIFO cap prunes routine</text>`,
        `<text x="32" y="182" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${ok}">runs · Pinned milestones stay forever.</text>`,
        // Panel 2: Cross-App Sync Toggle
        `<rect x="264" y="18" width="232" height="184" rx="10" fill="${panel}" stroke="${sky}"/>`,
        `<text x="278" y="40" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="800" fill="${sky}">CROSS-APP SYNC (:23119)</text>`,
        `<rect x="278" y="56" width="84" height="44" rx="8" fill="${vioSoft}" stroke="${vio}"/>`,
        `<text x="320" y="82" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="700" fill="${fg}">Obsidian</text>`,
        `<rect x="398" y="56" width="84" height="44" rx="8" fill="${panel2}" stroke="${sky}"/>`,
        `<text x="440" y="82" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="700" fill="${fg}">Zotero</text>`,
        `<path d="M364 78 H396" stroke="${ok}" stroke-width="2" stroke-dasharray="4 2"/>`,
        `<text x="278" y="126" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="700" fill="${ok}">ON: Live 2-way merge</text>`,
        `<text x="278" y="144" font-family="Inter,system-ui,sans-serif" font-size="10" font-weight="700" fill="${warn}">OFF: Complete isolation</text>`,
        `<text x="278" y="164" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Inspect a colleague in Zotero</text>`,
        `<text x="278" y="178" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">without altering Obsidian.</text>`,
        // Panel 3: Delta + Vault Fleet Isolation
        `<rect x="510" y="18" width="232" height="184" rx="10" fill="${panel}" stroke="${ok}"/>`,
        `<text x="524" y="40" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="800" fill="${ok}">DELTA &amp; FLEET ISOLATION</text>`,
        `<rect x="524" y="54" width="204" height="52" rx="7" fill="${panel2}" stroke="${stroke}"/>`,
        `<text x="536" y="74" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="700" fill="${fg}">Study A ↔ Study B Diff</text>`,
        `<text x="536" y="92" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${sky}">+4 @citekeys · L2 &amp; L4 deltas</text>`,
        `<rect x="524" y="118" width="204" height="66" rx="7" fill="${isLight ? "#dcfce7" : "rgba(16,185,129,0.14)"}" stroke="${ok}"/>`,
        `<text x="536" y="138" font-family="Inter,system-ui,sans-serif" font-size="10.5" font-weight="700" fill="${ok}">Vault Fleet Sync Shield</text>`,
        `<text x="536" y="155" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${fg}">Syncs palettes &amp; plugins, NEVER</text>`,
        `<text x="536" y="170" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${fg}">overwrites another vault's studies.</text>`,
        `</svg>`,
      ].join("");
    }

    // Default: "overview" — Full L0 -> L5 pipeline into Study Chronicle
    const xmlEsc = (s) =>
      String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const stages = CHRONICLE_LEVEL_SPECS.map((s) => [
      s.code,
      s.shortLabel.split("·")[1] ? s.shortLabel.split("·")[1].trim() : s.title,
      isLight ? s.colorLight : s.colorDark,
    ]);
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 220" width="760" height="220" role="img" aria-label="Aporia Atelier L0 through L5 Study Chronicle lifecycle diagram">`,
      `<rect x="1" y="1" width="758" height="218" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="1.2"/>`,
      `<text x="24" y="30" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="800" fill="${vio}">APORIA ATELIER RESEARCH PIPELINE → CONTINUOUS STUDY CHRONICLE LEDGER</text>`,
      ...stages.map(([code, name, col], i) => {
        const x = 20 + i * 91;
        const arrow = i < stages.length - 1 ? `<polygon points="${x + 81},64 ${x + 88},68 ${x + 81},72" fill="${muted}"/>` : "";
        return [
          `<rect x="${x}" y="44" width="78" height="48" rx="8" fill="${panel}" stroke="${col}" stroke-width="1.4"/>`,
          `<circle cx="${x + 14}" cy="60" r="4" fill="${col}"/>`,
          `<text x="${x + 24}" y="64" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="800" fill="${fg}">${xmlEsc(code)}</text>`,
          `<text x="${x + 39}" y="81" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">${xmlEsc(name)}</text>`,
          `<line x1="${x + 39}" y1="93" x2="${x + 39}" y2="118" stroke="${col}" stroke-width="1.2" stroke-dasharray="2.5 2"/>`,
          arrow,
        ].join("");
      }),
      // Chronicle Collector Bar
      `<rect x="20" y="120" width="720" height="80" rx="10" fill="${panel}" stroke="${vio}" stroke-width="1.5"/>`,
      `<rect x="34" y="133" width="214" height="54" rx="8" fill="${vioSoft}" stroke="${vio}"/>`,
      `<text x="48" y="154" font-family="Inter,system-ui,sans-serif" font-size="11.5" font-weight="800" fill="${isLight ? "#4c1d95" : "#ddd6fe"}">Study Chronicle Engine</text>`,
      `<text x="48" y="172" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Cohort · 9-Color Palette · Fingerprints</text>`,
      `<rect x="262" y="133" width="222" height="54" rx="8" fill="${panel2}" stroke="${ok}"/>`,
      `<text x="276" y="154" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="700" fill="${ok}">🟢 / 🟠 / ⚫ Live Traffic Lights</text>`,
      `<text x="276" y="172" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Ripple staleness + Sentinel cohort watch</text>`,
      `<rect x="498" y="133" width="228" height="54" rx="8" fill="${panel2}" stroke="${sky}"/>`,
      `<text x="512" y="154" font-family="Inter,system-ui,sans-serif" font-size="11" font-weight="700" fill="${sky}">Portable .md + 1-Click Rehydrate</text>`,
      `<text x="512" y="172" font-family="Inter,system-ui,sans-serif" font-size="9.5" fill="${muted}">Safe Inspect Only + ⚡ Make Active + Undo</text>`,
      `</svg>`,
    ].join("");
  }

  // ── Canonical 41-Component & Mode Visual Catalog + Dynamic Skeuomorphic Capture Cart ─

  const SUITE_COMPONENT_STAGE_SECTIONS = [
    { layer: "L0", title: "L0 · Library Ingest, Reader, Templates & Hygiene", colorDark: "#f87171", colorLight: "#dc2626" },
    { layer: "L1", title: "L1 · 9-Slot Semantic Coding, Digest & Tag Tree", colorDark: "#f59e0b", colorLight: "#d97706" },
    { layer: "L1.5", title: "L1.5 · Qualitative CAQDAS & REFI-QDA", colorDark: "#e879f9", colorLight: "#a21caf" },
    { layer: "L2", title: "L2 · Triage, Command Center, Radar, Chronicle & Share Kits", colorDark: "#38bdf8", colorLight: "#0369a1" },
    { layer: "L3", title: "L3 · Constellation Graph & 5-Lens Synthesis Matrix", colorDark: "#a78bfa", colorLight: "#6d28d9" },
    { layer: "L3.5", title: "L3.5 · Evidence Loom & R&R Rebuttal Studio", colorDark: "#fb923c", colorLight: "#c2410c" },
    { layer: "L4", title: "L4 · Citation Provenance & Retraction Audit", colorDark: "#fbbf24", colorLight: "#b45309" },
    { layer: "L5", title: "L5 · AI Workbench, Suite Doctor, Fleet, Schema & Agent MCP", colorDark: "#c084fc", colorLight: "#7e22ce" },
  ];

  const SUITE_COMPONENT_VISUAL_CATALOG = [
    // ── L0 · Library, Reader, Templates, Hygiene & Literature Discovery (6) ──
    {
      id: "taxonomy-zotero-sync",
      pluginId: "taxonomy-zotero-sync",
      isPrimaryPlugin: true,
      repo: "obsidian-taxonomy-zotero-sync",
      name: "Zotero Desk",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L0",
      stageId: "l0",
      pillLabel: "L0 · LIBRARY",
      role: "5-tab local :23119 Zotero workspace (Library, Search & Loupe, Dual-PDF, E-Ink, Migration), [‹][›][◧] Inspector Literature Discovery & Sentinel companion",
      colorDark: "#f87171",
      colorLight: "#dc2626",
      bgDark: "rgba(248, 113, 113, 0.14)",
      bgLight: "#fee2e2",
      borderDark: "rgba(248, 113, 113, 0.48)",
      borderLight: "#fca5a5",
      glyph: "library",
      aliases: ["zotero-desk", "taxonomy-zotero-sync-cc", "taxonomy-zotero-sync-collections", "taxonomy-zotero-sync-inspector"],
    },
    {
      id: "zotero-library-sentinel@asstrole",
      pluginId: "zotero-library-sentinel@asstrole",
      isPrimaryPlugin: true,
      repo: "zotero-library-sentinel",
      name: "Library Sentinel",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L0",
      stageId: "l0",
      pillLabel: "L0 · SENTINEL",
      role: "Unified 3-tab Literature Discovery & Hygiene window (OpenAlex & Snowballing, Citation & Bibliography Chaser, Library Hygiene) & Item-Pane gateway card",
      colorDark: "#34d399",
      colorLight: "#059669",
      bgDark: "rgba(52, 211, 153, 0.14)",
      bgLight: "#d1fae5",
      borderDark: "rgba(52, 211, 153, 0.48)",
      borderLight: "#6ee7b7",
      glyph: "sentinel",
      aliases: ["zls-sentinel-window", "sentinel-window.xhtml"],
    },
    {
      id: "obsidian-living-frontier",
      pluginId: "taxonomy-zotero-sync",
      repo: "obsidian-taxonomy-zotero-sync",
      name: "Literature Discovery",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L0",
      stageId: "l0",
      pillLabel: "L0 · DISCOVERY",
      role: "OpenAlex topic search, Cited-By/References bidirectional snowballing, Shared _Frontier_Inbox intake & batch PDF/note Citation & Bibliography Chaser inside Library Sentinel",
      colorDark: "#2dd4bf",
      colorLight: "#0f766e",
      bgDark: "rgba(45, 212, 191, 0.14)",
      bgLight: "#ccfbf1",
      borderDark: "rgba(45, 212, 191, 0.48)",
      borderLight: "#5eead4",
      glyph: "frontier",
      aliases: ["taxonomy-zotero-sync-frontier", "obsidian-citation-chaser", "living-frontier", "obsidian-literature-discovery"],
    },
    {
      id: "zotero-living-frontier",
      pluginId: "zotero-library-sentinel@asstrole",
      repo: "zotero-library-sentinel",
      name: "Literature Discovery",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L0",
      stageId: "l0",
      pillLabel: "L0 · DISCOVERY",
      role: "OpenAlex topic search, Cited-By/References bidirectional snowballing, 3-mode Shared _Frontier_Inbox intake & batch PDF Citation & Bibliography Chaser inside Library Sentinel",
      colorDark: "#2dd4bf",
      colorLight: "#0f766e",
      bgDark: "rgba(45, 212, 191, 0.14)",
      bgLight: "#ccfbf1",
      borderDark: "rgba(45, 212, 191, 0.48)",
      borderLight: "#5eead4",
      glyph: "frontier",
      aliases: ["living-frontier", "citation-chaser", "zotero-literature-discovery"],
    },
    {
      id: "obsidian-library-sentinel",
      pluginId: "taxonomy-zotero-sync",
      repo: "obsidian-taxonomy-zotero-sync",
      name: "Library Sentinel",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L0",
      stageId: "l0-sentinel",
      pillLabel: "L0 · SENTINEL",
      role: "Unified 3-tab Literature Discovery & Hygiene workspace (OpenAlex & Snowballing, Citation & Bibliography Chaser, Library Hygiene), 7-lamp annunciator & sidebar gateway card",
      colorDark: "#34d399",
      colorLight: "#059669",
      bgDark: "rgba(52, 211, 153, 0.14)",
      bgLight: "#d1fae5",
      borderDark: "rgba(52, 211, 153, 0.48)",
      borderLight: "#6ee7b7",
      glyph: "sentinel",
      aliases: ["taxonomy-library-sentinel-workspace", "taxonomy-zotero-sync-sentinel", "taxonomy-zotero-sync-sentinel-sidebar"],
    },
    {
      id: "obsidian-zotero-pdf-reader",
      pluginId: "taxonomy-zotero-sync",
      repo: "obsidian-taxonomy-zotero-sync",
      name: "Zotero Desk PDF Reader & Template Studio",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L0",
      stageId: "l0",
      pillLabel: "L0 · READER",
      role: "Native in-tab PDF/media reader, 9-slot highlighting, Dual-PDF Dialectical Split & Visual Import Template Studio",
      colorDark: "#fb7185",
      colorLight: "#be123c",
      bgDark: "rgba(251, 113, 133, 0.14)",
      bgLight: "#ffe4e6",
      borderDark: "rgba(251, 113, 133, 0.48)",
      borderLight: "#fda4af",
      glyph: "reader",
      aliases: ["taxonomy-zotero-sync-pdf", "taxonomy-zotero-sync-pdf-annotations", "taxonomy-zotero-sync-media", "obsidian-template-studio", "template-studio"],
    },

    // ── L1 · 9-Slot Semantic Coding, Digest & Tag Tree (6) ──
    {
      id: "taxonomy-notetaker",
      pluginId: "taxonomy-notetaker",
      isPrimaryPlugin: true,
      repo: "obsidian-taxonomy-notetaker",
      name: "Taxonomy Note-Taker",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L1",
      stageId: "l1",
      pillLabel: "L1 · CODING",
      role: "Keyboard-first 9-slot semantic coding palette (Alt+1..9), Floating Toolbar, Edge Rail, #subcode chips & WCAG auditor",
      colorDark: "#f59e0b",
      colorLight: "#d97706",
      bgDark: "rgba(245, 158, 11, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(245, 158, 11, 0.50)",
      borderLight: "#fcd34d",
      glyph: "coding",
    },
    {
      id: "zotero-taxonomy-notetaker@asstrole",
      pluginId: "zotero-taxonomy-notetaker@asstrole",
      isPrimaryPlugin: true,
      repo: "zotero-taxonomy-notetaker",
      name: "Taxonomy Note-Taker",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L1",
      stageId: "l1",
      pillLabel: "L1 · CODING",
      role: "Zotero PDF & ProseMirror Note 9-slot highlighter, floating [Ⓐ] Orb, #subcode chips & CIE76 E-Ink color snap",
      colorDark: "#f59e0b",
      colorLight: "#d97706",
      bgDark: "rgba(245, 158, 11, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(245, 158, 11, 0.50)",
      borderLight: "#fcd34d",
      glyph: "coding",
    },
    {
      id: "obsidian-taxonomy-digest",
      pluginId: "taxonomy-notetaker",
      repo: "obsidian-taxonomy-notetaker",
      name: "Taxonomy Digest",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L1",
      stageId: "l1",
      pillLabel: "L1 · DIGEST",
      role: "Interactive 9-slot color-grouped synthesis card builder, citekey page back-links & Dual-Open note/PDF jumps",
      colorDark: "#f59e0b",
      colorLight: "#d97706",
      bgDark: "rgba(245, 158, 11, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(245, 158, 11, 0.50)",
      borderLight: "#fcd34d",
      glyph: "digest",
    },
    {
      id: "zotero-taxonomy-digest",
      pluginId: "zotero-taxonomy-notetaker@asstrole",
      repo: "zotero-taxonomy-notetaker",
      name: "Taxonomy Digest",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L1",
      stageId: "l1",
      pillLabel: "L1 · DIGEST",
      role: "Standalone Zotero 9-slot synthesis card builder across collections & libraries with Dual-Open note/PDF jumps",
      colorDark: "#f59e0b",
      colorLight: "#d97706",
      bgDark: "rgba(245, 158, 11, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(245, 158, 11, 0.50)",
      borderLight: "#fcd34d",
      glyph: "digest",
      aliases: ["digest.xhtml", "zotero-digest"],
    },
    {
      id: "obsidian-nested-tag-tree",
      pluginId: "taxonomy-constellation",
      repo: "obsidian-taxonomy-constellation",
      name: "Nested Tag Tree Explorer",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L1",
      stageId: "l1",
      pillLabel: "L1 · TAG TREE",
      role: "Hierarchical #parent/child vault & Zotero tag explorer with OR/AND filtering & 1-click Constellation focus",
      colorDark: "#f59e0b",
      colorLight: "#d97706",
      bgDark: "rgba(245, 158, 11, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(245, 158, 11, 0.50)",
      borderLight: "#fcd34d",
      glyph: "tag-tree",
    },
    {
      id: "zotero-nested-tag-tree",
      pluginId: "zotero-taxonomy-notetaker@asstrole",
      repo: "zotero-taxonomy-notetaker",
      name: "Nested Tag Tree Explorer",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L1",
      stageId: "l1",
      pillLabel: "L1 · TAG TREE",
      role: "Standalone Zotero hierarchical #parent/child tag explorer, subtree rename refactor & cross-PDF Gold links",
      colorDark: "#f59e0b",
      colorLight: "#d97706",
      bgDark: "rgba(245, 158, 11, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(245, 158, 11, 0.50)",
      borderLight: "#fcd34d",
      glyph: "tag-tree",
      aliases: ["tag-tree-window.xhtml", "zotero-tag-tree"],
    },

    // ── L1.5 · Qualitative CAQDAS & REFI-QDA (2) ──
    {
      id: "qualitative-studio",
      pluginId: "qualitative-studio",
      isPrimaryPlugin: true,
      repo: "obsidian-qualitative-studio",
      name: "Qualitative Studio",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L1.5",
      stageId: "l15",
      pillLabel: "L1.5 · CAQDAS",
      role: "6-tab Markdown CAQDAS codebook, waveform transcripts, Co-Occurrence Matrix & Sankey, Triangulation, IRB Shield & .qdpx",
      colorDark: "#e879f9",
      colorLight: "#a21caf",
      bgDark: "rgba(232, 121, 249, 0.14)",
      bgLight: "#fae8ff",
      borderDark: "rgba(232, 121, 249, 0.48)",
      borderLight: "#f0abfc",
      glyph: "caqdas",
      aliases: ["qualitative-studio-workspace", "qualitative-studio-view"],
    },
    {
      id: "zotero-qualitative-studio@asstrole",
      pluginId: "zotero-qualitative-studio@asstrole",
      isPrimaryPlugin: true,
      repo: "zotero-qualitative-studio",
      name: "Qualitative Studio",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L1.5",
      stageId: "l15",
      pillLabel: "L1.5 · CAQDAS",
      role: "Zotero 6-tab CAQDAS codebook, media transcripts, saturation/co-occurrence matrix, Triangulation, IRB Shield & .qdpx",
      colorDark: "#e879f9",
      colorLight: "#a21caf",
      bgDark: "rgba(232, 121, 249, 0.14)",
      bgLight: "#fae8ff",
      borderDark: "rgba(232, 121, 249, 0.48)",
      borderLight: "#f0abfc",
      glyph: "caqdas",
      aliases: ["qualitative-window.xhtml", "zqs-studio-window"],
    },

    // ── L2 · Triage, Command Center, Radar, Chronicle & Share Kits (10) ──
    {
      id: "taxonomy-pdf-triage",
      pluginId: "taxonomy-pdf-triage",
      isPrimaryPlugin: true,
      repo: "obsidian-taxonomy-triage",
      name: "Taxonomy Triage",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · TRIAGE",
      role: "Verbatim multimodal AI & $0.00 offline 9-slot PDF/EPUB/HTML/transcript triage, Visual Books, OLED briefs & FSRS Anki .apkg",
      colorDark: "#38bdf8",
      colorLight: "#0369a1",
      bgDark: "rgba(56, 189, 248, 0.14)",
      bgLight: "#e0f2fe",
      borderDark: "rgba(56, 189, 248, 0.48)",
      borderLight: "#7dd3fc",
      glyph: "triage",
    },
    {
      id: "zotero-taxonomy-triage@asstrole",
      pluginId: "zotero-taxonomy-triage@asstrole",
      isPrimaryPlugin: true,
      repo: "zotero-taxonomy-triage",
      name: "Taxonomy Triage",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · TRIAGE",
      role: "Interactive & batch Zotero PDF/EPUB/snapshot/transcript 9-slot triage, Visual Books, FSRS Anki .apkg & :23119 Write Bridge",
      colorDark: "#38bdf8",
      colorLight: "#0369a1",
      bgDark: "rgba(56, 189, 248, 0.14)",
      bgLight: "#e0f2fe",
      borderDark: "rgba(56, 189, 248, 0.48)",
      borderLight: "#7dd3fc",
      glyph: "triage",
      aliases: ["preview.xhtml", "batch.xhtml", "source-picker.xhtml"],
    },
    {
      id: "obsidian-command-center",
      pluginId: "taxonomy-pdf-triage",
      repo: "obsidian-taxonomy-triage",
      name: "Aporia Command Center",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · CONSOLE",
      role: "8-tab orchestration console: Cockpit & Team IRR, Palettes, Objectives, Study Packs, Assets, 350k NotebookLM, Analytics & Handyman",
      colorDark: "#38bdf8",
      colorLight: "#0369a1",
      bgDark: "rgba(56, 189, 248, 0.14)",
      bgLight: "#e0f2fe",
      borderDark: "rgba(56, 189, 248, 0.48)",
      borderLight: "#7dd3fc",
      glyph: "console",
      aliases: ["taxonomy-command-center", "tpt-command-center"],
    },
    {
      id: "zotero-command-center",
      pluginId: "zotero-taxonomy-triage@asstrole",
      repo: "zotero-taxonomy-triage",
      name: "Aporia Command Center",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · CONSOLE",
      role: "Standalone Zotero 8-tab console: Cockpit & Team IRR, Palettes, Objectives, Study Packs, Assets, 350k NotebookLM, Analytics & Handyman",
      colorDark: "#38bdf8",
      colorLight: "#0369a1",
      bgDark: "rgba(56, 189, 248, 0.14)",
      bgLight: "#e0f2fe",
      borderDark: "rgba(56, 189, 248, 0.48)",
      borderLight: "#7dd3fc",
      glyph: "console",
      aliases: ["command-center.xhtml", "tpt-command-center-window"],
    },
    {
      id: "obsidian-research-radar",
      pluginId: "taxonomy-pdf-triage",
      repo: "obsidian-taxonomy-triage",
      name: "Research Radar",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · RADAR",
      role: "Right-Sidebar pre-triage objective alignment dossier, 8-lamp annunciator, ego-graph HUD & 9-slot coding ribbon",
      colorDark: "#22d3ee",
      colorLight: "#0e7490",
      bgDark: "rgba(34, 211, 238, 0.14)",
      bgLight: "#cffafe",
      borderDark: "rgba(34, 211, 238, 0.48)",
      borderLight: "#67e8f9",
      glyph: "radar",
      aliases: ["taxonomy-research-radar", "tpt-research-radar"],
    },
    {
      id: "zotero-research-radar",
      pluginId: "zotero-taxonomy-triage@asstrole",
      repo: "zotero-taxonomy-triage",
      name: "Research Radar",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · RADAR",
      role: "Zotero Item-Pane pre-triage alignment dossier, 8-lamp annunciator, ego-graph HUD, 9-slot ribbon & [Orb] Atelier column",
      colorDark: "#22d3ee",
      colorLight: "#0e7490",
      bgDark: "rgba(34, 211, 238, 0.14)",
      bgLight: "#cffafe",
      borderDark: "rgba(34, 211, 238, 0.48)",
      borderLight: "#67e8f9",
      glyph: "radar",
    },
    {
      id: "obsidian-study-chronicle",
      pluginId: "taxonomy-pdf-triage",
      repo: "obsidian-taxonomy-triage",
      name: "Study Chronicle",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · CHRONICLE",
      role: "End-to-end L0 → L5 research audit ledger, 8-stage upstream staleness traffic lights, run pinning, Inspect Mode & Visual Peek",
      colorDark: "#818cf8",
      colorLight: "#4338ca",
      bgDark: "rgba(129, 140, 248, 0.14)",
      bgLight: "#e0e7ff",
      borderDark: "rgba(129, 140, 248, 0.48)",
      borderLight: "#a5b4fc",
      glyph: "chronicle",
    },
    {
      id: "zotero-study-chronicle",
      pluginId: "zotero-taxonomy-triage@asstrole",
      repo: "zotero-taxonomy-triage",
      name: "Study Chronicle",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · CHRONICLE",
      role: "Zotero L0 → L5 research audit ledger, 8-stage traffic lights, :23119 cross-app Chronicle sync, Inspect Mode & Visual Peek",
      colorDark: "#818cf8",
      colorLight: "#4338ca",
      bgDark: "rgba(129, 140, 248, 0.14)",
      bgLight: "#e0e7ff",
      borderDark: "rgba(129, 140, 248, 0.48)",
      borderLight: "#a5b4fc",
      glyph: "chronicle",
    },
    {
      id: "obsidian-package-builder",
      pluginId: "taxonomy-pdf-triage",
      repo: "obsidian-taxonomy-triage",
      name: "6-Bay Package Builder & Share Kit",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · PACKAGE",
      role: "Global Package & Share 6-bay Colleague .zip builder (/01_Codebook/..06_Study_Chronicle/), Co-Author Diff & Mode-1 [🛒] Cart",
      colorDark: "#34d399",
      colorLight: "#059669",
      bgDark: "rgba(52, 211, 153, 0.14)",
      bgLight: "#d1fae5",
      borderDark: "rgba(52, 211, 153, 0.48)",
      borderLight: "#6ee7b7",
      glyph: "package",
    },
    {
      id: "zotero-package-builder",
      pluginId: "zotero-taxonomy-triage@asstrole",
      repo: "zotero-taxonomy-triage",
      name: "6-Bay Package Builder & Share Kit",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L2",
      stageId: "l2",
      pillLabel: "L2 · PACKAGE",
      role: "Zotero Package & Share 6-bay Colleague .zip builder, Co-Author Diff & Merge, and Mode-1 [🛒] Colleague Share Cart",
      colorDark: "#34d399",
      colorLight: "#059669",
      bgDark: "rgba(52, 211, 153, 0.14)",
      bgLight: "#d1fae5",
      borderDark: "rgba(52, 211, 153, 0.48)",
      borderLight: "#6ee7b7",
      glyph: "package",
    },

    // ── L3 · Constellation Graph & 5-Lens Synthesis Matrix (4) ──
    {
      id: "taxonomy-constellation",
      pluginId: "taxonomy-constellation",
      isPrimaryPlugin: true,
      repo: "obsidian-taxonomy-constellation",
      name: "Taxonomy Constellation",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L3",
      stageId: "l3",
      pillLabel: "L3 · SYNTHESIS",
      role: "Epistemic synthesis graph: Louvain topic clusters, Swanson A-B-C bridges, Dialectical Pairs, Reviewer #2, Drift & Panoramic Murals",
      colorDark: "#a78bfa",
      colorLight: "#6d28d9",
      bgDark: "rgba(167, 139, 250, 0.15)",
      bgLight: "#ede9fe",
      borderDark: "rgba(167, 139, 250, 0.50)",
      borderLight: "#c4b5fd",
      glyph: "constellation",
      aliases: ["taxonomy-constellation-view"],
    },
    {
      id: "zotero-taxonomy-constellation@asstrole",
      pluginId: "zotero-taxonomy-constellation@asstrole",
      isPrimaryPlugin: true,
      repo: "zotero-taxonomy-constellation",
      name: "Taxonomy Constellation",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L3",
      stageId: "l3",
      pillLabel: "L3 · SYNTHESIS",
      role: "Zotero epistemic synthesis graph: Louvain clusters, Swanson A-B-C bridges, Dialectical Pairs, Reviewer #2, Drift & Panoramic Murals",
      colorDark: "#a78bfa",
      colorLight: "#6d28d9",
      bgDark: "rgba(167, 139, 250, 0.15)",
      bgLight: "#ede9fe",
      borderDark: "rgba(167, 139, 250, 0.50)",
      borderLight: "#c4b5fd",
      glyph: "constellation",
      aliases: ["constellation.xhtml", "tct-constellation-window"],
    },
    {
      id: "obsidian-synthesis-matrix",
      pluginId: "taxonomy-constellation",
      repo: "obsidian-taxonomy-constellation",
      name: "Synthesis Matrix",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L3",
      stageId: "l3",
      pillLabel: "L3 · MATRIX",
      role: "Interactive 5-Lens Obsidian Bases (.base) corpus evidence table, Readiness gauge, 2-way #tier/#prisma/#stance tags & Passage Inspector",
      colorDark: "#a78bfa",
      colorLight: "#5b21b6",
      bgDark: "rgba(167, 139, 250, 0.15)",
      bgLight: "#ede9fe",
      borderDark: "rgba(167, 139, 250, 0.50)",
      borderLight: "#c4b5fd",
      glyph: "matrix",
      aliases: ["taxonomy-synthesis-matrix", "synthesis-matrix-base"],
    },
    {
      id: "zotero-synthesis-matrix",
      pluginId: "zotero-taxonomy-constellation@asstrole",
      repo: "zotero-taxonomy-constellation",
      name: "Synthesis Matrix",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L3",
      stageId: "l3",
      pillLabel: "L3 · MATRIX",
      role: "Native Zotero 5-Lens corpus evidence table, live 2-way #tier/*, #prisma/*, #stance/* Zotero tag sync, Readiness gauge & Passage Inspector",
      colorDark: "#a78bfa",
      colorLight: "#5b21b6",
      bgDark: "rgba(167, 139, 250, 0.15)",
      bgLight: "#ede9fe",
      borderDark: "rgba(167, 139, 250, 0.50)",
      borderLight: "#c4b5fd",
      glyph: "matrix",
      aliases: ["synthesis-matrix.xhtml", "tct-synthesis-matrix-window"],
    },

    // ── L3.5 · Evidence Loom & R&R Rebuttal Studio (2) ──
    {
      id: "evidence-loom",
      pluginId: "evidence-loom",
      isPrimaryPlugin: true,
      repo: "obsidian-evidence-loom",
      name: "Evidence Loom & R&R Studio",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L3.5",
      stageId: "l35",
      pillLabel: "L3.5 · DRAFTING",
      role: "Zero-CLI manuscript outliner, N_eff diversity meters, Layer 4 Pre-Submission Gate, R&R Rebuttal Studio & .docx/.tex/.qmd/.typ compiler",
      colorDark: "#fb923c",
      colorLight: "#c2410c",
      bgDark: "rgba(251, 146, 60, 0.14)",
      bgLight: "#ffedd5",
      borderDark: "rgba(251, 146, 60, 0.48)",
      borderLight: "#fdba74",
      glyph: "loom",
      aliases: ["evidence-loom-workspace", "evidence-loom-view"],
    },
    {
      id: "zotero-evidence-loom@asstrole",
      pluginId: "zotero-evidence-loom@asstrole",
      isPrimaryPlugin: true,
      repo: "zotero-evidence-loom",
      name: "Evidence Loom & R&R Studio",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L3.5",
      stageId: "l35",
      pillLabel: "L3.5 · DRAFTING",
      role: "Zotero zero-CLI manuscript outliner, N_eff diversity gauge, R&R Rebuttal Studio & pure-JS .docx (CSL_CITATION)/.tex/.qmd/.typ compiler",
      colorDark: "#fb923c",
      colorLight: "#c2410c",
      bgDark: "rgba(251, 146, 60, 0.14)",
      bgLight: "#ffedd5",
      borderDark: "rgba(251, 146, 60, 0.48)",
      borderLight: "#fdba74",
      glyph: "loom",
      aliases: ["loom-window.xhtml", "zel-loom-window"],
    },

    // ── L4 · Citation Provenance & Retraction Audit (2) ──
    {
      id: "citation-provenance",
      pluginId: "citation-provenance",
      isPrimaryPlugin: true,
      repo: "obsidian-citation-provenance",
      name: "Citation Provenance Auditor",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L4",
      stageId: "l4",
      pillLabel: "L4 · AUDIT",
      role: "Verbatim quote & printed-page auditor, 8-lamp annunciator, CM6 gutter + 1-click Quick-Fix, .docx/.odt audit & Retractions",
      colorDark: "#fbbf24",
      colorLight: "#b45309",
      bgDark: "rgba(251, 191, 36, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(251, 191, 36, 0.50)",
      borderLight: "#fcd34d",
      glyph: "audit",
      aliases: ["citation-provenance-audit"],
    },
    {
      id: "zotero-citation-provenance@asstrole",
      pluginId: "zotero-citation-provenance@asstrole",
      isPrimaryPlugin: true,
      repo: "zotero-citation-provenance",
      name: "Citation Provenance",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L4",
      stageId: "l4",
      pillLabel: "L4 · AUDIT",
      role: "Zotero Audit Window & Item-Pane Shield: headless PDF quote verification, 6-lamp annunciator, .docx/.odt audit & Retractions",
      colorDark: "#fbbf24",
      colorLight: "#b45309",
      bgDark: "rgba(251, 191, 36, 0.15)",
      bgLight: "#fef3c7",
      borderDark: "rgba(251, 191, 36, 0.50)",
      borderLight: "#fcd34d",
      glyph: "audit",
      aliases: ["audit-window.xhtml", "zcp-audit-window"],
    },

    // ── L5 · AI Workbench, Blueprint Studio, Suite Doctor, Fleet, Schema & Agent MCP (10) ──
    {
      id: "atelier-organon",
      pluginId: "atelier-organon",
      isPrimaryPlugin: true,
      repo: "obsidian-atelier-organon",
      name: "Atelier Organon",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L5",
      stageId: "l5-ai",
      pillLabel: "L5 · WORKBENCH",
      role: "Multi-model AI workbench (BYOK cloud, Ollama/LM Studio & Desktop CLIs), Fast/Frontier/2-Phase router & protected AO_USER zones",
      colorDark: "#c084fc",
      colorLight: "#7e22ce",
      bgDark: "rgba(192, 132, 252, 0.14)",
      bgLight: "#f3e8ff",
      borderDark: "rgba(192, 132, 252, 0.50)",
      borderLight: "#d8b4fe",
      glyph: "organon",
      aliases: ["atelier-organon-view", "atelier-organon-workbench"],
    },
    {
      id: "zotero-atelier-organon@asstrole",
      pluginId: "zotero-atelier-organon@asstrole",
      isPrimaryPlugin: true,
      repo: "zotero-atelier-organon",
      name: "Atelier Organon",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L5",
      stageId: "l5-ai",
      pillLabel: "L5 · WORKBENCH",
      role: "Page-anchored Zotero multi-model AI workbench, PDF/note context grounding & child-note synthesis",
      colorDark: "#c084fc",
      colorLight: "#7e22ce",
      bgDark: "rgba(192, 132, 252, 0.14)",
      bgLight: "#f3e8ff",
      borderDark: "rgba(192, 132, 252, 0.50)",
      borderLight: "#d8b4fe",
      glyph: "organon",
      aliases: ["organon-window.xhtml", "zao-organon-window"],
    },
    {
      id: "obsidian-blueprint-studio",
      pluginId: "atelier-organon",
      repo: "obsidian-atelier-organon",
      name: "Visual Blueprint Studio",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L5",
      stageId: "l5-ai",
      pillLabel: "L5 · BLUEPRINT",
      role: "7-block structured scholarly prompt & synthesis blueprint builder (ao-blueprint-pack-v1) and /blueprints runner",
      colorDark: "#c084fc",
      colorLight: "#7e22ce",
      bgDark: "rgba(192, 132, 252, 0.14)",
      bgLight: "#f3e8ff",
      borderDark: "rgba(192, 132, 252, 0.50)",
      borderLight: "#d8b4fe",
      glyph: "blueprint",
    },
    {
      id: "zotero-blueprint-studio",
      pluginId: "zotero-atelier-organon@asstrole",
      repo: "zotero-atelier-organon",
      name: "Visual Blueprint Studio",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L5",
      stageId: "l5-ai",
      pillLabel: "L5 · BLUEPRINT",
      role: "Page-anchored Zotero 7-block scholarly synthesis blueprints (ao-blueprint-pack-v1) and multi-provider runner",
      colorDark: "#c084fc",
      colorLight: "#7e22ce",
      bgDark: "rgba(192, 132, 252, 0.14)",
      bgLight: "#f3e8ff",
      borderDark: "rgba(192, 132, 252, 0.50)",
      borderLight: "#d8b4fe",
      glyph: "blueprint",
    },
    {
      id: "obsidian-suite-doctor",
      pluginId: "atelier-organon",
      repo: "obsidian-atelier-organon",
      name: "Organon Suite Doctor & Capture Cart",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L5",
      stageId: "l5-doctor",
      pillLabel: "L5 · DOCTOR",
      role: "F4 diagnostics, Mode-2 [🛒] Diagnostic Snaps Cart, 160+-selector Privacy Blur Veil, $0 Smart Black-out & GitHub reporter",
      colorDark: "#34d399",
      colorLight: "#047857",
      bgDark: "rgba(52, 211, 153, 0.14)",
      bgLight: "#d1fae5",
      borderDark: "rgba(52, 211, 153, 0.48)",
      borderLight: "#6ee7b7",
      glyph: "doctor",
    },
    {
      id: "zotero-suite-doctor",
      pluginId: "zotero-atelier-organon@asstrole",
      repo: "zotero-atelier-organon",
      name: "Organon Suite Doctor & Capture Cart",
      platform: "zotero",
      platformLabel: "Zotero 7–11",
      layer: "L5",
      stageId: "l5-doctor",
      pillLabel: "L5 · DOCTOR",
      role: "F4 Zotero diagnostics, Mode-2 [🛒] Diagnostic Snaps Cart, 110+-selector Privacy Veil, $0 Smart Black-out & GitHub reporter",
      colorDark: "#34d399",
      colorLight: "#047857",
      bgDark: "rgba(52, 211, 153, 0.14)",
      bgLight: "#d1fae5",
      borderDark: "rgba(52, 211, 153, 0.48)",
      borderLight: "#6ee7b7",
      glyph: "doctor",
    },
    {
      id: "vault-fleet-sync",
      pluginId: "vault-fleet-sync",
      isPrimaryPlugin: true,
      repo: "obsidian-vault-fleet-sync",
      name: "Vault Fleet Sync",
      platform: "obsidian",
      platformLabel: "Obsidian Desktop",
      layer: "L5",
      stageId: "l5-fleet",
      pillLabel: "L5 · FLEET",
      role: "Multi-vault sync matrix for plugins, themes, snippets & hotkeys, Per-Vault Study Chronicle Isolation & AES-256-GCM Secret Relay",
      colorDark: "#a78bfa",
      colorLight: "#6d28d9",
      bgDark: "rgba(167, 139, 250, 0.15)",
      bgLight: "#ede9fe",
      borderDark: "rgba(167, 139, 250, 0.50)",
      borderLight: "#c4b5fd",
      glyph: "fleet",
      aliases: ["vault-fleet-matrix-view"],
    },
    {
      id: "obsidian-yaml-schema",
      pluginId: "taxonomy-pdf-triage",
      repo: "obsidian-taxonomy-triage",
      name: "YAML Property Map & Open Schema",
      platform: "obsidian",
      platformLabel: "Obsidian",
      layer: "L5",
      stageId: "l5-fleet",
      pillLabel: "L5 · SCHEMA",
      role: "Customizable 20-field YAML frontmatter key mapper (Clean / aporia_* / Legacy), Dry-Run Vault Renamer & SCHEMA.md",
      colorDark: "#a78bfa",
      colorLight: "#6d28d9",
      bgDark: "rgba(167, 139, 250, 0.15)",
      bgLight: "#ede9fe",
      borderDark: "rgba(167, 139, 250, 0.50)",
      borderLight: "#c4b5fd",
      glyph: "schema",
    },
    {
      id: "aporia-atelier-mcp",
      pluginId: "aporia-atelier-mcp",
      isPrimaryPlugin: true,
      repo: "aporia-atelier-mcp",
      name: "Aporia Atelier MCP & NotebookLM MV3",
      platform: "mcp",
      platformLabel: "Python 3.10+ MCP",
      layer: "L5",
      stageId: "l5-fleet",
      pillLabel: "L5 · MCP",
      role: "35-tool / 8-resource zero-dependency stdio/HTTP MCP server + Manifest V3 notebooklm.google.com extension with IRB & secret scrubbing",
      colorDark: "#60a5fa",
      colorLight: "#1d4ed8",
      bgDark: "rgba(96, 165, 250, 0.14)",
      bgLight: "#dbeafe",
      borderDark: "rgba(96, 165, 250, 0.48)",
      borderLight: "#93c5fd",
      glyph: "mcp",
    },
  ];

  const COMPONENT_KNOWN_GLYPHS = new Set([
    "library",
    "reader",
    "sentinel",
    "frontier",
    "coding",
    "digest",
    "tag-tree",
    "caqdas",
    "triage",
    "console",
    "radar",
    "chronicle",
    "package",
    "constellation",
    "matrix",
    "loom",
    "audit",
    "organon",
    "blueprint",
    "doctor",
    "fleet",
    "schema",
    "mcp",
    "cockpit",
  ]);

  function resolveComponentVisualSpec(idOrRepoOrLayer, theme, platformHint) {
    const isLight = theme === "light";
    const key = String(idOrRepoOrLayer || "").trim().toLowerCase();
    const plat = String(platformHint || "").trim().toLowerCase();
    const matchPlat = (c) => !plat || c.platform === plat;
    let hit = null;
    if (key) {
      hit =
        SUITE_COMPONENT_VISUAL_CATALOG.find((c) => matchPlat(c) && c.id.toLowerCase() === key) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find((c) => c.id.toLowerCase() === key) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find(
          (c) => matchPlat(c) && Array.isArray(c.aliases) && c.aliases.some((a) => a.toLowerCase() === key)
        ) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find(
          (c) => Array.isArray(c.aliases) && c.aliases.some((a) => a.toLowerCase() === key)
        ) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find(
          (c) =>
            matchPlat(c) &&
            c.isPrimaryPlugin &&
            (c.repo.toLowerCase() === key || String(c.pluginId || "").toLowerCase() === key)
        ) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find(
          (c) => c.isPrimaryPlugin && (c.repo.toLowerCase() === key || String(c.pluginId || "").toLowerCase() === key)
        ) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find(
          (c) => matchPlat(c) && (c.repo.toLowerCase() === key || String(c.pluginId || "").toLowerCase() === key)
        ) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find(
          (c) => c.repo.toLowerCase() === key || String(c.pluginId || "").toLowerCase() === key
        ) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find((c) => matchPlat(c) && c.isPrimaryPlugin && c.stageId.toLowerCase() === key) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find((c) => matchPlat(c) && c.stageId.toLowerCase() === key) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find((c) => c.stageId.toLowerCase() === key);
    }
    if (!hit) {
      hit =
        SUITE_COMPONENT_VISUAL_CATALOG.find((c) => matchPlat(c) && c.isPrimaryPlugin && c.layer.toLowerCase() === key) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find((c) => c.layer.toLowerCase() === key) ||
        SUITE_COMPONENT_VISUAL_CATALOG.find(
          (c) => c.id === (plat === "zotero" ? "zotero-atelier-organon@asstrole" : "atelier-organon")
        ) ||
        SUITE_COMPONENT_VISUAL_CATALOG[0];
    }
    return Object.assign({}, hit, {
      accent: isLight ? hit.colorLight : hit.colorDark,
      bg: isLight ? hit.bgLight : hit.bgDark,
      border: isLight ? hit.borderLight : hit.borderDark,
    });
  }

  function renderComponentLevelIconSVG(glyphOrId, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const theme = o.theme === "light" ? "light" : "dark";
    const rawSz = Number(o.size);
    const sz = Number.isFinite(rawSz) ? Math.min(256, Math.max(8, Math.round(rawSz))) : 26;
    const rawKey = String(glyphOrId || "").trim().toLowerCase();
    const spec = resolveComponentVisualSpec(glyphOrId, theme);
    const glyph = String(o.glyph || (COMPONENT_KNOWN_GLYPHS.has(rawKey) ? rawKey : spec.glyph) || "organon");
    const rawColor = typeof o.color === "string" ? o.color.trim() : "";
    const c = /^(?:#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}(?:\s*,\s*\d{1,3}){2}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|var\(--[a-zA-Z0-9_-]+\)|currentColor)$/i.test(rawColor)
      ? rawColor
      : spec.accent;
    const bg = spec.bg;
    const bd = spec.border;
    let inner = "";
    if (glyph === "library") {
      inner = `<path d="M8 7.5v11M12 6.5v12M16.2 8l2.3 10.5" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/>`;
    } else if (glyph === "reader") {
      inner = `<path d="M13 8.2c-1.8-1.1-4.1-1.3-6.2-.8v10.4c2.1-.5 4.4-.3 6.2.8 1.8-1.1 4.1-1.3 6.2-.8V7.4c-2.1-.5-4.4-.3-6.2.8z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><line x1="13" y1="8.3" x2="13" y2="18.5" stroke="${c}" stroke-width="1.45"/>`;
    } else if (glyph === "sentinel" || glyph === "audit") {
      inner = `<path d="M13 5.8l6 2.3v4.4c0 3.7-2.5 6.3-6 7.7-3.5-1.4-6-4-6-7.7V8.1l6-2.3z" fill="none" stroke="${c}" stroke-width="1.75" stroke-linejoin="round"/><path d="M10.3 13l1.9 1.9 3.6-3.7" fill="none" stroke="${c}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (glyph === "frontier") {
      inner = `<circle cx="12" cy="12" r="4.8" fill="none" stroke="${c}" stroke-width="1.65"/><line x1="15.5" y1="15.5" x2="19.3" y2="19.3" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/><path d="M12 9.5v5M9.5 12h5" stroke="${c}" stroke-width="1.45" stroke-linecap="round"/>`;
    } else if (glyph === "coding") {
      inner = `<circle cx="9.2" cy="9.5" r="2.2" fill="#fbbf24"/><circle cx="16.8" cy="9.5" r="2.2" fill="#38bdf8"/><circle cx="9.2" cy="16.5" r="2.2" fill="#34d399"/><circle cx="16.8" cy="16.5" r="2.2" fill="#e879f9"/>`;
    } else if (glyph === "digest") {
      inner = `<rect x="6.5" y="6.8" width="13" height="3.6" rx="1.1" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="6.5" y="12.2" width="13" height="6.8" rx="1.2" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="9.2" cy="15.6" r="1.3" fill="#fbbf24"/><line x1="12" y1="15.6" x2="17" y2="15.6" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`;
    } else if (glyph === "tag-tree") {
      inner = `<circle cx="8.2" cy="8.5" r="1.8" fill="${c}"/><circle cx="17.5" cy="11.5" r="1.7" fill="${c}"/><circle cx="17.5" cy="17.2" r="1.7" fill="${c}"/><path d="M8.2 10.3v6.9h7.4M8.2 11.5h7.4" fill="none" stroke="${c}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (glyph === "caqdas") {
      inner = `<circle cx="8.5" cy="13" r="2.1" fill="${c}"/><circle cx="17.2" cy="8.5" r="2" fill="${c}"/><circle cx="17.2" cy="17.5" r="2" fill="${c}"/><path d="M10.5 12.2l4.8-2.9M10.5 13.8l4.8 2.9" stroke="${c}" stroke-width="1.65" stroke-linecap="round"/>`;
    } else if (glyph === "triage") {
      inner = `<rect x="6.8" y="6.8" width="5.2" height="5.2" rx="1.3" stroke="${c}" stroke-width="1.65" fill="none"/><rect x="14" y="6.8" width="5.2" height="5.2" rx="1.3" stroke="${c}" stroke-width="1.65" fill="none"/><rect x="6.8" y="14" width="5.2" height="5.2" rx="1.3" stroke="${c}" stroke-width="1.65" fill="none"/><circle cx="16.6" cy="16.6" r="2.4" fill="${c}"/>`;
    } else if (glyph === "console") {
      inner = `<rect x="6.3" y="6.8" width="13.4" height="12.4" rx="1.8" fill="none" stroke="${c}" stroke-width="1.55"/><line x1="6.3" y1="10.4" x2="19.7" y2="10.4" stroke="${c}" stroke-width="1.35"/><line x1="11.5" y1="10.4" x2="11.5" y2="19.2" stroke="${c}" stroke-width="1.35"/><circle cx="15.6" cy="14.8" r="1.7" fill="${c}"/>`;
    } else if (glyph === "radar") {
      inner = `<circle cx="13" cy="13" r="6.3" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="13" cy="13" r="3.1" fill="none" stroke="${c}" stroke-width="1.2" stroke-opacity="0.75"/><line x1="13" y1="13" x2="17.5" y2="8.8" stroke="${c}" stroke-width="1.65" stroke-linecap="round"/><circle cx="16.8" cy="9.5" r="1.5" fill="${c}"/>`;
    } else if (glyph === "chronicle") {
      inner = `<path d="M8.5 6.8h9v12.4h-9z" fill="none" stroke="${c}" stroke-width="1.55" stroke-linejoin="round"/><circle cx="11" cy="10.2" r="1.15" fill="#34d399"/><line x1="13.3" y1="10.2" x2="15.6" y2="10.2" stroke="${c}" stroke-width="1.35" stroke-linecap="round"/><circle cx="11" cy="13" r="1.15" fill="${c}"/><line x1="13.3" y1="13" x2="15.6" y2="13" stroke="${c}" stroke-width="1.35" stroke-linecap="round"/><circle cx="11" cy="15.8" r="1.15" fill="#fbbf24"/><line x1="13.3" y1="15.8" x2="15.6" y2="15.8" stroke="${c}" stroke-width="1.35" stroke-linecap="round"/>`;
    } else if (glyph === "package") {
      inner = `<path d="M13 6.3l6.2 3.3v6.8L13 19.7 6.8 16.4V9.6L13 6.3z" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/><path d="M6.8 9.6L13 12.9l6.2-3.3M13 12.9v6.8" fill="none" stroke="${c}" stroke-width="1.45" stroke-linejoin="round"/>`;
    } else if (glyph === "constellation") {
      inner = `<circle cx="13" cy="7.5" r="2.1" fill="${c}"/><circle cx="7.8" cy="16.8" r="2.1" fill="${c}"/><circle cx="18.2" cy="16.8" r="2.1" fill="${c}"/><path d="M13 9.6L8.8 15M13 9.6L17.2 15M9.9 16.8h6.2" stroke="${c}" stroke-width="1.45" stroke-linecap="round"/>`;
    } else if (glyph === "matrix") {
      inner = `<rect x="6.3" y="6.8" width="13.4" height="12.4" rx="1.8" fill="none" stroke="${c}" stroke-width="1.55"/><line x1="6.3" y1="11" x2="19.7" y2="11" stroke="${c}" stroke-width="1.25"/><line x1="6.3" y1="15.1" x2="19.7" y2="15.1" stroke="${c}" stroke-width="1.25"/><line x1="11.3" y1="6.8" x2="11.3" y2="19.2" stroke="${c}" stroke-width="1.25"/><circle cx="14.2" cy="8.9" r="1.15" fill="#fde047"/><circle cx="17.1" cy="13.1" r="1.15" fill="#34d399"/><circle cx="14.2" cy="17.1" r="1.15" fill="#f472b6"/>`;
    } else if (glyph === "loom") {
      inner = `<path d="M7 9.2h12M7 13h12M7 16.8h12M10.2 6.8v12.4M15.8 6.8v12.4" stroke="${c}" stroke-width="1.65" stroke-linecap="round"/>`;
    } else if (glyph === "blueprint") {
      inner = `<rect x="6.5" y="6.8" width="5.2" height="4.8" rx="1.1" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="14.3" y="6.8" width="5.2" height="4.8" rx="1.1" fill="none" stroke="${c}" stroke-width="1.5"/><rect x="9.5" y="14.4" width="7" height="4.8" rx="1.1" fill="none" stroke="${c}" stroke-width="1.5"/><path d="M9.1 11.6v1.4h7.8v-1.4M13 13v1.4" fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"/>`;
    } else if (glyph === "doctor") {
      inner = `<path d="M6.5 13.3h3.1l1.7-3.8 2.8 7 1.8-3.2h3.6" fill="none" stroke="${c}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (glyph === "fleet") {
      inner = `<rect x="6.5" y="7.5" width="5.5" height="11" rx="1.4" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="14" y="7.5" width="5.5" height="11" rx="1.4" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M12 11h2M12 15h2" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;
    } else if (glyph === "schema") {
      inner = `<line x1="6.8" y1="9.2" x2="19.2" y2="9.2" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><circle cx="10.5" cy="9.2" r="1.8" fill="${c}"/><line x1="6.8" y1="13" x2="19.2" y2="13" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><circle cx="15.8" cy="13" r="1.8" fill="${c}"/><line x1="6.8" y1="16.8" x2="19.2" y2="16.8" stroke="${c}" stroke-width="1.5" stroke-linecap="round"/><circle cx="11.8" cy="16.8" r="1.8" fill="${c}"/>`;
    } else if (glyph === "mcp") {
      inner = `<path d="M9.5 9.2L6.5 13l3 3.8M16.5 9.2l3 3.8-3 3.8M14.2 7.8l-2.4 10.4" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (glyph === "cockpit") {
      inner = `<path d="M6.8 16.5a6.2 6.2 0 0 1 12.4 0" fill="none" stroke="${c}" stroke-width="1.75" stroke-linecap="round"/><line x1="13" y1="16.5" x2="16.3" y2="11.3" stroke="#34d399" stroke-width="1.75" stroke-linecap="round"/><circle cx="13" cy="16.5" r="1.5" fill="${c}"/>`;
    } else {
      inner = `<circle cx="13" cy="13" r="6.2" fill="none" stroke="${c}" stroke-width="1.65"/><path d="M15.6 10.4l-1.5 4.1-4.1 1.5 1.5-4.1 4.1-1.5z" fill="${c}"/>`;
    }
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 26" width="${sz}" height="${sz}" aria-hidden="true">`,
      `<rect x="0.75" y="0.75" width="24.5" height="24.5" rx="6.5" fill="${bg}" stroke="${bd}" stroke-width="1.15"/>`,
      inner,
      `</svg>`,
    ].join("");
  }

  /**
   * Dynamic Skeuomorphic Capture Cart SVG — physically accumulates miniature
   * tilted screenshot Polaroid frames inside the basket as screenshots are added.
   *
   * variant: "button" (44x24 header/modal control) | "compact" (36x22 narrow sidebar) | "hero" (76x48 drawer/modal emblem)
   */
  function renderCaptureCartSkeuomorphSVG(count, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const shareCount = Math.max(0, Math.floor(Number(o.shareCount) || 0));
    const snapCount = Math.max(0, Math.floor(Number(o.snapCount) || 0));
    const hasExplicitSplit = o.shareCount !== undefined || o.snapCount !== undefined;
    const n = hasExplicitSplit
      ? Math.max(0, shareCount + snapCount)
      : Math.max(0, Math.floor(Number(count) || 0));
    const isLight = o.theme === "light";
    const variant = o.variant === "hero" ? "hero" : o.variant === "compact" ? "compact" : "button";
    const mode = o.compartment === "share"
      ? "share"
      : o.compartment === "snaps"
      ? "snaps"
      : shareCount > 0 && snapCount > 0
      ? "both"
      : shareCount > 0
      ? "share"
      : "snaps";

    const isShareTone = mode === "share" || mode === "both";
    const useActiveTone = n > 0 || (variant === "hero" && (o.compartment === "share" || o.compartment === "snaps"));
    const wire = useActiveTone
      ? (isShareTone ? (isLight ? "#047857" : "#34d399") : (isLight ? "#6d28d9" : "#a78bfa"))
      : (isLight ? "#475569" : "#94a3b8");
    const wireSub = variant === "hero" && o.compartment === "snaps"
      ? (isLight ? "#7c3aed" : "#a78bfa")
      : variant === "hero" && o.compartment === "share"
      ? (isLight ? "#059669" : "#34d399")
      : "#64748b";
    const rimHi = mode === "both"
      ? (isLight ? "#0284c7" : "#38bdf8")
      : isShareTone
      ? (isLight ? "#0d9488" : "#2dd4bf")
      : (isLight ? "#4f46e5" : "#c4b5fd");
    const basketFill = useActiveTone
      ? (isShareTone
          ? (isLight ? "rgba(16, 185, 129, 0.14)" : "rgba(16, 185, 129, 0.19)")
          : (isLight ? "rgba(124, 58, 237, 0.14)" : "rgba(139, 92, 246, 0.22)"))
      : (isLight ? "rgba(148, 163, 184, 0.10)" : "rgba(30, 41, 59, 0.55)");
    const cardBg = isLight ? "#ffffff" : "#0f172a";
    const wheelFill = isLight ? "#334155" : "#cbd5e1";

    if (variant === "hero") {
      const heroN = o.compartment === "share" && o.shareCount !== undefined
        ? shareCount
        : o.compartment === "snaps" && o.snapCount !== undefined
        ? snapCount
        : n;
      const cards = [];
      if (heroN === 0) {
        cards.push(
          `<rect x="27" y="13" width="24" height="15" rx="2.5" fill="none" stroke="${wireSub}" stroke-width="1.1" stroke-dasharray="2.4 2" opacity="0.65"/>`,
          `<circle cx="39" cy="20.5" r="2.3" fill="none" stroke="${wireSub}" stroke-width="1.1" opacity="0.65"/>`
        );
      }
      if (heroN >= 1) {
        cards.push(
          `<g transform="translate(23,12) rotate(-9 10 8)">`,
          `<rect x="0" y="0" width="21" height="15" rx="2.4" fill="${cardBg}" stroke="${isShareTone ? "#14b8a6" : "#38bdf8"}" stroke-width="1.35"/>`,
          `<rect x="2.2" y="2.2" width="16.6" height="3" rx="1" fill="${isShareTone ? "#14b8a6" : "#38bdf8"}" opacity="0.85"/>`,
          `<rect x="2.2" y="6.8" width="11" height="2" rx="0.8" fill="#94a3b8" opacity="0.75"/>`,
          `<rect x="2.2" y="10.2" width="14" height="2" rx="0.8" fill="#34d399" opacity="0.8"/>`,
          `</g>`
        );
      }
      if (heroN >= 2) {
        cards.push(
          `<g transform="translate(33,9) rotate(7 10 8)">`,
          `<rect x="0" y="0" width="21" height="15" rx="2.4" fill="${cardBg}" stroke="${isShareTone ? "#38bdf8" : "#a78bfa"}" stroke-width="1.35"/>`,
          `<rect x="2.2" y="2.2" width="16.6" height="3" rx="1" fill="${isShareTone ? "#38bdf8" : "#a78bfa"}" opacity="0.88"/>`,
          `<circle cx="5.5" cy="9.5" r="2.1" fill="${isShareTone ? "#10b981" : "#fb923c"}"/>`,
          `<rect x="9.2" y="8.4" width="9" height="2.2" rx="0.9" fill="#94a3b8" opacity="0.8"/>`,
          `</g>`
        );
      }
      if (heroN >= 3) {
        cards.push(
          `<g transform="translate(27,5) rotate(-2 11 8)">`,
          `<rect x="0" y="0" width="22" height="15.5" rx="2.5" fill="${cardBg}" stroke="#10b981" stroke-width="1.45"/>`,
          `<rect x="2.3" y="2.3" width="17.4" height="3.2" rx="1" fill="#10b981" opacity="0.9"/>`,
          `<rect x="2.3" y="7.2" width="12.5" height="2.1" rx="0.8" fill="#e879f9" opacity="0.85"/>`,
          `<rect x="2.3" y="10.7" width="15" height="2.1" rx="0.8" fill="#38bdf8" opacity="0.85"/>`,
          `</g>`
        );
      }
      if (heroN >= 5) {
        cards.push(
          `<g transform="translate(37,3) rotate(12 9 7)">`,
          `<rect x="0" y="0" width="19" height="13.5" rx="2.2" fill="${cardBg}" stroke="#f59e0b" stroke-width="1.35"/>`,
          `<rect x="2" y="2" width="15" height="2.8" rx="0.9" fill="#f59e0b"/>`,
          `<rect x="2" y="6.6" width="11" height="2" rx="0.8" fill="#34d399"/>`,
          `</g>`
        );
      }
      const badgeBg = heroN > 0
        ? (isShareTone ? "#059669" : "#7c3aed")
        : !isShareTone && o.compartment === "snaps"
        ? (isLight ? "#ede9fe" : "#2e1065")
        : (isLight ? "#e2e8f0" : "#1e293b");
      const badgeStroke = heroN > 0
        ? (isShareTone ? "#34d399" : "#c4b5fd")
        : !isShareTone && o.compartment === "snaps"
        ? (isLight ? "#8b5cf6" : "#a78bfa")
        : wireSub;
      const badgeFg = heroN > 0
        ? "#ffffff"
        : !isShareTone && o.compartment === "snaps"
        ? (isLight ? "#5b21b6" : "#ddd6fe")
        : (isLight ? "#475569" : "#94a3b8");
      const heroShellBg = isLight
        ? (isShareTone ? "#f0fdf9" : "#f5f3ff")
        : (isShareTone ? "#081715" : "#140d29");
      const heroShellStroke = isLight
        ? (isShareTone ? "#6ee7b7" : "#c4b5fd")
        : (isShareTone ? "#115e59" : "#5b21b6");
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 48" width="76" height="48" role="img" aria-label="Atelier Cart (${heroN} item${heroN === 1 ? "" : "s"})">`,
        `<rect x="0.75" y="0.75" width="74.5" height="46.5" rx="10" fill="${heroShellBg}" stroke="${heroShellStroke}" stroke-width="1.25"/>`,
        ...cards,
        `<path d="M9 13 H16.5 L21.5 33.5 H55.5 L60.5 18.5 H18.2" fill="${basketFill}" stroke="${wire}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<line x1="20" y1="24" x2="58.4" y2="24" stroke="${wire}" stroke-width="1.1" stroke-opacity="0.55"/>`,
        `<line x1="21" y1="29" x2="56.8" y2="29" stroke="${wire}" stroke-width="1.1" stroke-opacity="0.55"/>`,
        `<line x1="30" y1="18.8" x2="31.5" y2="33.2" stroke="${wire}" stroke-width="1.05" stroke-opacity="0.5"/>`,
        `<line x1="40" y1="18.8" x2="40" y2="33.2" stroke="${wire}" stroke-width="1.05" stroke-opacity="0.5"/>`,
        `<line x1="50" y1="18.8" x2="48.5" y2="33.2" stroke="${wire}" stroke-width="1.05" stroke-opacity="0.5"/>`,
        `<path d="M21.5 33.5 L19.8 37.2 H54.5" fill="none" stroke="${rimHi}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>`,
        `<circle cx="25" cy="41" r="3.1" fill="${wheelFill}" stroke="${wire}" stroke-width="1.2"/>`,
        `<circle cx="50" cy="41" r="3.1" fill="${wheelFill}" stroke="${wire}" stroke-width="1.2"/>`,
        `<rect x="53" y="4.5" width="18.5" height="14" rx="7" fill="${badgeBg}" stroke="${badgeStroke}" stroke-width="1"/>`,
        `<text x="62.25" y="14.5" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="9.5" font-weight="800" fill="${badgeFg}">${heroN}</text>`,
        `</svg>`,
      ].join("");
    }

    // Compact / Button header widget — shows mini cards visibly stacking inside basket + count badge
    const w = variant === "compact" ? 36 : 44;
    const h = variant === "compact" ? 20 : 22;
    const miniCards = [];
    if (n >= 1) {
      miniCards.push(
        `<g transform="translate(9.5,2.6) rotate(-8 5 4)">`,
        `<rect x="0" y="0" width="9.8" height="7.4" rx="1.3" fill="${cardBg}" stroke="${isShareTone ? "#14b8a6" : "#a78bfa"}" stroke-width="1.1"/>`,
        `<rect x="1.2" y="1.2" width="7.4" height="1.7" rx="0.5" fill="${isShareTone ? "#14b8a6" : "#a78bfa"}"/>`,
        `<rect x="1.2" y="4.1" width="5.4" height="1.2" rx="0.5" fill="${isShareTone ? "#38bdf8" : "#f59e0b"}"/>`,
        `</g>`
      );
    }
    if (n >= 2) {
      miniCards.push(
        `<g transform="translate(15.2,1.8) rotate(8 5 4)">`,
        `<rect x="0" y="0" width="9.8" height="7.4" rx="1.3" fill="${cardBg}" stroke="${mode === "both" ? "#a78bfa" : isShareTone ? "#38bdf8" : "#fb923c"}" stroke-width="1.1"/>`,
        `<rect x="1.2" y="1.2" width="7.4" height="1.7" rx="0.5" fill="${mode === "both" ? "#a78bfa" : isShareTone ? "#38bdf8" : "#fb923c"}"/>`,
        `<rect x="1.2" y="4.1" width="5.8" height="1.2" rx="0.5" fill="#34d399"/>`,
        `</g>`
      );
    }
    if (n >= 3) {
      miniCards.push(
        `<g transform="translate(12.2,0.7) rotate(-1 5 4)">`,
        `<rect x="0" y="0" width="10.2" height="7.6" rx="1.3" fill="${cardBg}" stroke="#10b981" stroke-width="1.15"/>`,
        `<rect x="1.2" y="1.2" width="7.8" height="1.8" rx="0.5" fill="#10b981"/>`,
        `<rect x="1.2" y="4.3" width="6.2" height="1.2" rx="0.5" fill="#e879f9"/>`,
        `</g>`
      );
    }
    const badgeX = variant === "compact" ? 23.5 : 27.5;
    const badgeW = variant === "compact" ? 11.5 : 15;
    const badgeBg = n > 0
      ? (isShareTone ? (isLight ? "#047857" : "#059669") : (isLight ? "#6d28d9" : "#7c3aed"))
      : (isLight ? "rgba(100,116,139,0.16)" : "rgba(148,163,184,0.16)");
    const badgeStroke = n > 0
      ? (mode === "both" ? "#c4b5fd" : isShareTone ? "#34d399" : "#c4b5fd")
      : "none";
    const badgeFg = n > 0 ? "#ffffff" : (isLight ? "#475569" : "#94a3b8");
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">`,
      ...miniCards,
      `<path d="M2.2 5.2 H5.8 L8.4 15.2 H22.8 L25.2 8.2 H6.8" fill="${basketFill}" stroke="${wire}" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>`,
      `<line x1="7.8" y1="11.6" x2="23.8" y2="11.6" stroke="${wire}" stroke-width="0.9" stroke-opacity="0.6"/>`,
      `<circle cx="10.2" cy="18.3" r="1.75" fill="${wheelFill}" stroke="${wire}" stroke-width="0.9"/>`,
      `<circle cx="20.8" cy="18.3" r="1.75" fill="${wheelFill}" stroke="${wire}" stroke-width="0.9"/>`,
      `<rect x="${badgeX}" y="3.5" width="${badgeW}" height="13.5" rx="6.5" fill="${badgeBg}" stroke="${badgeStroke}" stroke-width="0.8"/>`,
      `<text x="${badgeX + badgeW / 2}" y="13.2" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-size="8.8" font-weight="800" fill="${badgeFg}">${n}</text>`,
      `</svg>`,
    ].join("");
  }

  // ── Universal Share Kit Cart Pure-JS Helpers (IRB Fail-Closed + Pure-JS ZIP) ──

  const SHARE_KIT_IRB_BLOCK_PATH_RE =
    /(?:^|[\\/._-]+)(?:irb(?:[_-]?key)?[_-]?local[_-]?only|irb[_-]?key|bug[_-]?feature[_-]?requests|pseudonym(?:s|[_-]?map|[_-]?key)?|participant[_-]?(?:master[_-]?)?(?:key|roster|map)|consent[_-]?(?:key|log|roster)|deident(?:ification)?[_-]?map|master[_-]?(?:key|roster)|private[_-]?accounts|credentials|id_rsa)(?:$|[\\/._-])|\.(?:key|pem|p12|pfx|env)$/i;

  function isShareKitBlockedIrbPath(rawPath) {
    const s = String(rawPath || "").trim();
    if (!s) return false;
    return SHARE_KIT_IRB_BLOCK_PATH_RE.test(s);
  }

  function inferShareKitStageMeta(entry) {
    const e = entry && typeof entry === "object" ? entry : {};
    const explicit = String(e.stageId || "").trim().toLowerCase();
    if (explicit === "kit" || explicit === "share-kit" || explicit === "share_kit") {
      return { stageCode: "KIT", label: "KIT · Package & Share Guide", tone: "doctor" };
    }
    if (
      explicit === "l0_5" ||
      explicit === "l0-l5" ||
      explicit === "l0–l5" ||
      explicit === "l0l5" ||
      explicit === "chronicle" ||
      explicit === "study_chronicle"
    ) {
      return { stageCode: "L0–L5", label: "L0–L5 · Study Chronicle", tone: "organon" };
    }
    if (explicit === "l0" || explicit === "l0-sentinel" || explicit === "l0_sentinel") {
      return { stageCode: "L0", label: "L0 · Library & Sentinel", tone: "sentinel" };
    }
    if (explicit === "l1") {
      return { stageCode: "L1", label: "L1 · Note-Taker", tone: "notetaker" };
    }
    if (explicit === "l1.5" || explicit === "l1_5" || explicit === "l15") {
      return { stageCode: "L1.5", label: "L1.5 · Qualitative Studio", tone: "qual" };
    }
    if (explicit === "l2") {
      return { stageCode: "L2", label: "L2 · Triage & Visual Book", tone: "triage" };
    }
    if (explicit === "l3") {
      return { stageCode: "L3", label: "L3 · Constellation", tone: "constellation" };
    }
    if (explicit === "l3.5" || explicit === "l3_5" || explicit === "l35") {
      return { stageCode: "L3.5", label: "L3.5 · Evidence Loom", tone: "loom" };
    }
    if (explicit === "l4") {
      return { stageCode: "L4", label: "L4 · Citation Provenance", tone: "provenance" };
    }
    if (explicit === "l5" || explicit === "l5-ai" || explicit === "l5_ai" || explicit === "l5-fleet" || explicit === "l5_fleet") {
      return { stageCode: "L5", label: "L5 · Atelier Organon", tone: "organon" };
    }

    const fnLow = String(e.fileName || e.path || "").trim().toLowerCase();
    if (/(?:^|[\\/])00_(?:contents|share_kit_manifest|start_here)\.md$/i.test(fnLow)) {
      return { stageCode: "KIT", label: "KIT · Package & Share Guide", tone: "doctor" };
    }

    const hint = [
      e.stageId || "",
      e.sourceLabel || "",
      e.collection || "",
      e.path || "",
      e.fileName || "",
      e.title || "",
      Array.isArray(e.tags) ? e.tags.join(" ") : "",
    ]
      .join(" ")
      .toLowerCase();

    if (/study[-_\s]?chronicle|aa_chronicle|\bl0[–-]l5\b/i.test(hint)) {
      return { stageCode: "L0–L5", label: "L0–L5 · Study Chronicle", tone: "organon" };
    }
    if (/\bl1\.5\b|qualitative|caqdas|refi-qda|\.qdpx\b|\.qdc\b|_qda_/i.test(hint)) {
      return { stageCode: "L1.5", label: "L1.5 · Qualitative Studio", tone: "qual" };
    }
    if (/\bl3\.5\b|evidence[-_\s]?loom|_manuscripts|rebuttal|manuscript|\bchained[\s_-]*l35\b|\.(?:docx|tex|qmd|typ)\b/i.test(hint)) {
      return { stageCode: "L3.5", label: "L3.5 · Evidence Loom", tone: "loom" };
    }
    if (/\bl4\b|provenance|_provenance_reports|provenance[\s_-]+audits|tct_audit|retraction|quote[-_\s]?audit/i.test(hint)) {
      return { stageCode: "L4", label: "L4 · Citation Provenance", tone: "provenance" };
    }
    if (/\bl0\b|sentinel|hygiene|frontier|zotero[-_\s]?desk|_literature_notes/i.test(hint) || /(?:^|[\\/])@[a-z0-9_.:-]+\.md$/i.test(fnLow)) {
      return { stageCode: "L0", label: "L0 · Library & Sentinel", tone: "sentinel" };
    }
    if (/\bl1\b|notetaker|note-taker|digest|tag[-_\s]?tree/i.test(hint)) {
      return { stageCode: "L1", label: "L1 · Note-Taker", tone: "notetaker" };
    }
    if (/\bl3\b|constellation|_constellation_exports|epistemic[-_\s]?graph|\.base\b/i.test(hint)) {
      return { stageCode: "L3", label: "L3 · Constellation", tone: "constellation" };
    }
    if (/\bl5\b|organon|blueprint|fleet/i.test(hint)) {
      return { stageCode: "L5", label: "L5 · Atelier Organon", tone: "organon" };
    }
    return { stageCode: "L2", label: "L2 · Triage & Visual Book", tone: "triage" };
  }

  const PERSISTED_CART_IRB_SCHEMA_RE =
    /aporia-irb-shield-v1|peekRealNamesLocally|"schemaVersion"\s*:\s*"irb-key|"pseudonyms"\s*:\s*\[|"(?:realToPseudo|pseudoToReal)"\s*:\s*\{|"(?:real|realName|original)"\s*:\s*"[^"]+"\s*,\s*"(?:pseudonym|token|code)"\s*:/i;

  const APORIA_PERSISTED_CART_SCHEMA = "aa-atelier-cart-v1";
  const APORIA_PERSISTED_CART_FILENAME = "aporia-atelier-cart.json";

  function serializePersistedAtelierCart(input, opts) {
    const src = input && typeof input === "object" ? input : {};
    const o = opts && typeof opts === "object" ? opts : {};
    const maxShareItems = Math.max(1, Math.min(500, Number(o.maxShareItems) || 200));
    const maxVirtualContentChars = Math.max(16384, Number(o.maxVirtualContentChars) || 1572864);
    const maxPathContentChars = Math.max(4096, Number(o.maxPathContentChars) || 262144);
    const maxTotalShareChars = Math.max(65536, Number(o.maxTotalShareChars) || 8388608);
    const maxSnapItems = Math.max(1, Math.min(24, Number(o.maxSnapItems) || 12));
    const maxSnapUrlChars = Math.max(65536, Number(o.maxSnapUrlChars) || 5242880);
    const maxTotalSnapChars = Math.max(262144, Number(o.maxTotalSnapChars) || 18874368);

    const lastActiveCompartment = src.lastActiveCompartment === "share" ? "share" : "snaps";
    const viewMode = src.viewMode === "list" ? "list" : "grid";
    const rawW = Number(src.drawerWidthPx) || 0;
    const drawerWidthPx = rawW >= 360 ? Math.min(1280, Math.round(rawW)) : 0;

    const shareOut = [];
    const seenShareIds = new Set();
    let totalShareChars = 0;
    const rawShares = Array.isArray(src.shareItems) ? src.shareItems : [];
    for (let i = 0; i < rawShares.length && shareOut.length < maxShareItems; i++) {
      const it = rawShares[i];
      if (!it || typeof it !== "object") continue;
      const normPath = String(it.path || "").replace(/\\/g, "/").replace(/^\/+/, "").trim();
      const fileName = String(it.fileName || (normPath ? normPath.split("/").pop() : "") || it.title || "").trim();
      const id = String(it.id || normPath || fileName || "").trim();
      if (!id || seenShareIds.has(id)) continue;
      const checkTarget = [normPath, fileName, it.title || "", id].filter(Boolean).join(" ");
      if (isShareKitBlockedIrbPath(checkTarget) || isShareKitBlockedIrbPath(normPath) || isShareKitBlockedIrbPath(fileName)) {
        continue;
      }
      const rawContent = typeof it.content === "string"
        ? it.content
        : typeof it.virtualTextContent === "string"
        ? it.virtualTextContent
        : "";
      if (rawContent && PERSISTED_CART_IRB_SCHEMA_RE.test(rawContent)) continue;

      let keptContent = "";
      if (rawContent) {
        const perCap = normPath ? maxPathContentChars : maxVirtualContentChars;
        if (rawContent.length <= perCap && totalShareChars + rawContent.length <= maxTotalShareChars) {
          keptContent = rawContent;
          totalShareChars += rawContent.length;
        } else if (!normPath && totalShareChars < maxTotalShareChars) {
          const budget = Math.min(perCap, maxTotalShareChars - totalShareChars);
          if (budget > 0) {
            keptContent = rawContent.slice(0, budget);
            totalShareChars += keptContent.length;
          }
        }
      }
      if (!normPath && !keptContent) continue;

      seenShareIds.add(id);
      shareOut.push({
        id,
        path: normPath,
        fileName: fileName || "deliverable.md",
        title: String(it.title || fileName || normPath || id).trim(),
        ext: String(it.ext || (fileName.includes(".") ? "." + fileName.split(".").pop().toLowerCase() : ".md")),
        content: keptContent,
        sizeBytes: Math.max(0, Number(it.sizeBytes) || rawContent.length || keptContent.length || 0),
        stageId: String(it.stageId || ""),
        sourceLabel: String(it.sourceLabel || ""),
        collection: String(it.collection || ""),
        tags: Array.isArray(it.tags) ? it.tags.slice(0, 24).map((t) => String(t || "").trim()).filter(Boolean) : [],
        stagedAt: Number(it.stagedAt) || Date.now(),
      });
    }

    const snapOut = [];
    const seenSnapIds = new Set();
    let totalSnapChars = 0;
    const rawSnaps = Array.isArray(src.snapItems) ? src.snapItems : [];
    const sanitizeRectList = (arr, limit) => {
      if (!Array.isArray(arr)) return [];
      const out = [];
      for (let rIdx = 0; rIdx < arr.length && out.length < limit; rIdx++) {
        const r = arr[rIdx];
        if (!r || typeof r !== "object") continue;
        const x = Number(r.x);
        const y = Number(r.y);
        const w = Number(r.w);
        const h = Number(r.h);
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) continue;
        if (w <= 0 || h <= 0) continue;
        out.push({
          x: Math.max(0, Math.min(1, Math.round(x * 10000) / 10000)),
          y: Math.max(0, Math.min(1, Math.round(y * 10000) / 10000)),
          w: Math.max(0.0005, Math.min(1, Math.round(w * 10000) / 10000)),
          h: Math.max(0.0005, Math.min(1, Math.round(h * 10000) / 10000)),
          kind: r.kind ? String(r.kind).slice(0, 24) : undefined,
          smart: r.smart ? true : undefined,
        });
      }
      return out;
    };

    for (let i = 0; i < rawSnaps.length && snapOut.length < maxSnapItems; i++) {
      const sn = rawSnaps[i];
      if (!sn || typeof sn !== "object") continue;
      const id = String(sn.id || `snap-${i + 1}`).trim();
      if (!id || seenSnapIds.has(id)) continue;
      const fn = String(sn.filename || `${String(snapOut.length + 1).padStart(2, "0")}_capture.png`).trim();
      if (isShareKitBlockedIrbPath(fn)) continue;
      const origUrl = typeof sn.origDataUrl === "string" ? sn.origDataUrl : "";
      const redUrlRaw = typeof sn.redactedDataUrl === "string" ? sn.redactedDataUrl : "";
      const isRaster = /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(origUrl);
      if (sn.isImage !== false) {
        if (!isRaster || origUrl.length > maxSnapUrlChars) continue;
      }
      const dedupedRedUrl = redUrlRaw && redUrlRaw !== origUrl && /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(redUrlRaw) && redUrlRaw.length <= maxSnapUrlChars
        ? redUrlRaw
        : "";
      const entryCost = origUrl.length + dedupedRedUrl.length;
      if (totalSnapChars + entryCost > maxTotalSnapChars) continue;
      totalSnapChars += entryCost;
      seenSnapIds.add(id);

      const rects = sanitizeRectList(sn.rects, 64);
      const smartHintRects = sanitizeRectList(sn.smartHintRects, 32);
      const blurVeilApplied = Boolean(sn.blurVeilApplied);
      const redacted = Boolean(blurVeilApplied || sn.redacted || rects.length > 0);
      const textData = sn.isImage === false && typeof sn.textContent === "string" && !PERSISTED_CART_IRB_SCHEMA_RE.test(sn.textContent)
        ? sn.textContent.slice(0, 262144)
        : undefined;

      snapOut.push({
        id,
        filename: fn,
        sourcePluginId: String(sn.sourcePluginId || ""),
        sourcePluginName: String(sn.sourcePluginName || ""),
        activeTab: String(sn.activeTab || ""),
        caption: String(sn.caption || "").slice(0, 1000),
        mimeType: String(sn.mimeType || "image/png"),
        isImage: sn.isImage !== false,
        redacted,
        blurVeilApplied,
        naturalWidth: Math.max(0, Number(sn.naturalWidth) || 0),
        naturalHeight: Math.max(0, Number(sn.naturalHeight) || 0),
        rects,
        smartHintRects,
        origDataUrl: origUrl,
        redactedDataUrl: dedupedRedUrl,
        ...(textData !== undefined ? { textContent: textData } : {}),
      });
    }

    return {
      schema: APORIA_PERSISTED_CART_SCHEMA,
      updatedAt: o.updatedAt || new Date().toISOString(),
      lastActiveCompartment,
      viewMode,
      drawerWidthPx,
      shareItems: shareOut,
      snapItems: snapOut,
    };
  }

  function deserializePersistedAtelierCart(rawInput, opts) {
    const empty = {
      schema: APORIA_PERSISTED_CART_SCHEMA,
      ok: false,
      corrupt: false,
      lastActiveCompartment: "snaps",
      viewMode: "grid",
      drawerWidthPx: 0,
      shareItems: [],
      snapItems: [],
    };
    if (rawInput == null || rawInput === "") {
      return Object.assign({}, empty, { ok: true });
    }
    let parsed = rawInput;
    if (typeof rawInput === "string") {
      const trimmed = rawInput.trim();
      if (!trimmed) return Object.assign({}, empty, { ok: true });
      try {
        parsed = JSON.parse(trimmed);
      } catch (_) {
        return Object.assign({}, empty, { corrupt: true });
      }
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return Object.assign({}, empty, { corrupt: true });
    }
    const norm = serializePersistedAtelierCart(parsed, opts);
    const hydratedSnaps = norm.snapItems.map((sn) =>
      Object.assign({}, sn, {
        redactedDataUrl: sn.redactedDataUrl || sn.origDataUrl,
      })
    );
    return {
      schema: APORIA_PERSISTED_CART_SCHEMA,
      ok: true,
      corrupt: false,
      lastActiveCompartment: norm.lastActiveCompartment,
      viewMode: norm.viewMode,
      drawerWidthPx: norm.drawerWidthPx,
      shareItems: norm.shareItems,
      snapItems: hydratedSnaps,
    };
  }

  // ── Clean Markdown & Study Deliverable Visual Peek Preprocessor (Pure JS, 0 DOM, 0 Lookbehinds) ──

  const VISUAL_PEEK_INTERNAL_FM_KEYS = new Set([
    "aa_chronicle_schema",
    "aa_chronicle_id",
    "aa_chronicle_kind",
    "tpt_visual_book",
    "excalidraw-plugin",
    "excalidraw-open-md",
    "cssclasses",
    "cssclass",
  ]);

  const VISUAL_PEEK_CHRONICLE_REDUNDANT_FM_KEYS = new Set([
    "study_id",
    "study_name",
    "chronicle_status",
    "stages_fresh",
    "stages_stale",
    "stages_unrun",
    "cohort_citekeys",
    "updated_at",
    "updated",
    "aa_chronicle_schema",
    "aa_chronicle_id",
    "aa_chronicle_kind",
    "aa_chronicle_level",
  ]);

  const VISUAL_PEEK_TNT_SLOT_HEX = {
    "1": "#ffd400",
    "2": "#f19837",
    "3": "#ff6666",
    "4": "#5fb236",
    "5": "#2ea8e5",
    "6": "#9956be",
    "7": "#e56eee",
    "8": "#7e8386",
    "9": "#cbd5e1",
  };

  function stripMarkdownCommentsOutsideCodeFences(rawText) {
    const src = String(rawText == null ? "" : rawText).replace(/\r\n/g, "\n");
    if (!src) return "";
    const lines = src.split("\n");
    const segments = [];
    let buf = [];
    let inFence = false;
    let fenceMarker = "";
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const fm = /^\s*(`{3,}|~{3,})/.exec(ln);
      if (fm) {
        const ch = fm[1][0];
        if (!inFence) {
          if (buf.length) {
            segments.push({ code: false, text: buf.join("\n") });
            buf = [];
          }
          inFence = true;
          fenceMarker = ch;
          buf.push(ln);
          continue;
        } else if (ch === fenceMarker && fm[1].length >= 3) {
          buf.push(ln);
          segments.push({ code: true, text: buf.join("\n") });
          buf = [];
          inFence = false;
          fenceMarker = "";
          continue;
        }
      }
      buf.push(ln);
    }
    if (buf.length) {
      segments.push({ code: inFence, text: buf.join("\n") });
    }
    const cleaned = [];
    for (let s = 0; s < segments.length; s++) {
      const seg = segments[s];
      if (seg.code) {
        cleaned.push(seg.text);
      } else {
        let t = seg.text.replace(/<!--[\s\S]*?-->/g, "");
        // Guard against a truncated trailing HTML comment at EOF
        const strayOpen = t.indexOf("<!--");
        if (strayOpen >= 0 && t.indexOf("-->", strayOpen) === -1) {
          t = t.slice(0, strayOpen);
        }
        t = t.replace(/%%[\s\S]*?%%/g, "");
        cleaned.push(t);
      }
    }
    return cleaned.join("\n");
  }

  function humanizeFrontmatterKeyLabel(rawKey) {
    const k = String(rawKey || "").trim();
    const low = k.toLowerCase();
    const explicit = {
      title: "Title",
      study_name: "Study",
      study_id: "Study ID",
      citekey: "Citekey",
      citationkey: "Citekey",
      author: "Authors",
      authors: "Authors",
      year: "Year",
      date: "Date",
      updated: "Updated",
      updated_at: "Updated",
      journal: "Publication",
      publication: "Publication",
      doi: "DOI",
      reading_tier: "Reading Tier",
      tpt_reading_tier: "Reading Tier",
      aporia_reading_tier: "Reading Tier",
      thesis: "Core Thesis",
      tpt_thesis: "Core Thesis",
      cluster: "Cluster",
      tct_cluster: "Cluster",
      audit_status: "Provenance Audit",
      tct_audit: "Provenance Audit",
      audit_score: "Integrity Score",
      tct_audit_score: "Integrity Score",
      status: "Status",
      pack_name: "Methodology Pack",
      pack_version: "Pack Version",
    };
    if (explicit[low]) return explicit[low];
    return k
      .replace(/^(?:tpt|tct|tzs|tnt|cpa|ao|aa|aporia)_+/i, "")
      .replace(/[_-]+/g, " ")
      .replace(/\b[a-z]/g, (ch) => ch.toUpperCase())
      .trim() || k;
  }

  function parseVisualPeekFrontmatter(rawMarkdown, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const src = String(rawMarkdown == null ? "" : rawMarkdown).replace(/\r\n/g, "\n");
    const m = /^\uFEFF?---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(src);
    if (!m) {
      return { hasFrontmatter: false, body: src, primaryEntries: [], tags: [], extraEntries: [] };
    }
    const fmBlock = m[1];
    const body = src.slice(m[0].length);
    const lines = fmBlock.split("\n");
    const rawPairs = [];
    let i = 0;
    while (i < lines.length) {
      const ln = lines[i];
      const km = /^([A-Za-z0-9_.-]+)[ \t]*:[ \t]*(.*)$/.exec(ln);
      if (!km) {
        i++;
        continue;
      }
      const key = km[1].trim();
      let val = km[2].trim();
      if (!val) {
        const listItems = [];
        let j = i + 1;
        while (j < lines.length && /^[ \t]+-[ \t]+(.+)$/.test(lines[j])) {
          const lm = /^[ \t]+-[ \t]+(.+)$/.exec(lines[j]);
          if (lm) listItems.push(lm[1].trim().replace(/^["']|["']$/g, ""));
          j++;
        }
        if (listItems.length > 0) {
          rawPairs.push({ key, list: listItems, value: listItems.join(", ") });
          i = j;
          continue;
        }
      } else if (/^\[.*\]$/.test(val)) {
        const inner = val.slice(1, -1).trim();
        const items = inner
          ? inner.split(",").map((x) => x.trim().replace(/^["']|["']$/g, "")).filter(Boolean)
          : [];
        rawPairs.push({ key, list: items, value: items.join(", ") });
        i++;
        continue;
      }
      const unquoted = val.replace(/^["']|["']$/g, "").trim();
      if (unquoted && unquoted !== "null" && unquoted !== "~" && unquoted !== "[]") {
        rawPairs.push({ key, list: null, value: unquoted });
      }
      i++;
    }

    const priorityOrder = [
      "study_name",
      "title",
      "citekey",
      "citationkey",
      "authors",
      "author",
      "year",
      "publication",
      "journal",
      "doi",
      "reading_tier",
      "tpt_reading_tier",
      "aporia_reading_tier",
      "cluster",
      "tct_cluster",
      "audit_status",
      "tct_audit",
      "audit_score",
      "tct_audit_score",
      "status",
      "date",
      "updated",
      "updated_at",
      "thesis",
      "tpt_thesis",
    ];

    const tags = [];
    const primaryEntries = [];
    const extraEntries = [];

    for (let pIdx = 0; pIdx < rawPairs.length; pIdx++) {
      const pair = rawPairs[pIdx];
      const low = pair.key.toLowerCase();
      if (low === "tags" || low === "tag") {
        const tList = Array.isArray(pair.list)
          ? pair.list
          : String(pair.value || "").split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
        for (let ti = 0; ti < tList.length; ti++) {
          const cleanTag = tList[ti].replace(/^#+/, "");
          if (cleanTag && tags.indexOf(cleanTag) === -1) tags.push(cleanTag);
        }
        continue;
      }
      if (VISUAL_PEEK_INTERNAL_FM_KEYS.has(low)) continue;
      if (o.isChronicle && VISUAL_PEEK_CHRONICLE_REDUNDANT_FM_KEYS.has(low)) continue;
      if (!pair.value) continue;

      const entry = {
        key: pair.key,
        label: humanizeFrontmatterKeyLabel(pair.key),
        value: String(pair.value).slice(0, 280),
        priority: priorityOrder.indexOf(low),
      };
      if (entry.priority >= 0 || primaryEntries.length < 6) {
        primaryEntries.push(entry);
      } else {
        extraEntries.push(entry);
      }
    }

    primaryEntries.sort((a, b) => {
      const pa = a.priority >= 0 ? a.priority : 999;
      const pb = b.priority >= 0 ? b.priority : 999;
      return pa - pb;
    });

    if (primaryEntries.length > 8) {
      const overflow = primaryEntries.splice(8);
      for (let oi = 0; oi < overflow.length; oi++) extraEntries.unshift(overflow[oi]);
    }

    return {
      hasFrontmatter: primaryEntries.length > 0 || tags.length > 0 || extraEntries.length > 0,
      body,
      primaryEntries,
      tags: tags.slice(0, 20),
      extraEntries,
    };
  }

  function isWordCharSimple(ch) {
    if (!ch) return false;
    const c = ch.charCodeAt(0);
    return (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  }

  function tokenizeMarkdownInline(rawLine) {
    const src = String(rawLine == null ? "" : rawLine);
    if (!src) return [];
    const tokens = [];
    let textBuf = "";
    const flushText = () => {
      if (textBuf) {
        tokens.push({ type: "text", value: textBuf });
        textBuf = "";
      }
    };

    let i = 0;
    const len = src.length;
    while (i < len) {
      const ch = src[i];

      // 1. Inline code `...`
      if (ch === "`") {
        let ticks = 1;
        while (i + ticks < len && src[i + ticks] === "`") ticks++;
        const fence = "`".repeat(ticks);
        const closeIdx = src.indexOf(fence, i + ticks);
        if (closeIdx > i + ticks) {
          flushText();
          tokens.push({ type: "code", value: src.slice(i + ticks, closeIdx) });
          i = closeIdx + ticks;
          continue;
        }
        textBuf += fence;
        i += ticks;
        continue;
      }

      // 2. Obsidian Wikilinks [[Target|Alias]] or [[Target]]
      if (ch === "[" && i + 1 < len && src[i + 1] === "[") {
        const closeWiki = src.indexOf("]]", i + 2);
        if (closeWiki > i + 2) {
          const inner = src.slice(i + 2, closeWiki).trim();
          if (inner && !inner.includes("\n")) {
            flushText();
            const pipeIdx = inner.indexOf("|");
            const target = (pipeIdx >= 0 ? inner.slice(0, pipeIdx) : inner).trim();
            let label = (pipeIdx >= 0 ? inner.slice(pipeIdx + 1) : inner).trim();
            if (pipeIdx < 0) {
              label = label.replace(/^.*[\\/]/, "").replace(/\.md$/i, "");
            }
            tokens.push({ type: "wikilink", target, value: label || target });
            i = closeWiki + 2;
            continue;
          }
        }
      }

      // 3. Markdown Links [Label](url) (and ![Alt](url) badge)
      if ((ch === "[" || (ch === "!" && i + 1 < len && src[i + 1] === "["))) {
        const isImg = ch === "!";
        const openBr = isImg ? i + 1 : i;
        const closeBr = src.indexOf("]", openBr + 1);
        if (closeBr > openBr && closeBr + 1 < len && src[closeBr + 1] === "(") {
          const closeParen = src.indexOf(")", closeBr + 2);
          if (closeParen > closeBr + 1) {
            const label = src.slice(openBr + 1, closeBr).replace(/\*\*|`/g, "").trim();
            const href = src.slice(closeBr + 2, closeParen).trim();
            if (href && !/\s/.test(href)) {
              flushText();
              tokens.push({
                type: isImg ? "img_badge" : "link",
                value: label || href,
                href,
              });
              i = closeParen + 1;
              continue;
            }
          }
        }
      }

      // 4. Obsidian Highlight ==text==
      if (ch === "=" && i + 1 < len && src[i + 1] === "=") {
        const closeMark = src.indexOf("==", i + 2);
        if (closeMark > i + 2) {
          flushText();
          tokens.push({ type: "mark", value: src.slice(i + 2, closeMark) });
          i = closeMark + 2;
          continue;
        }
      }

      // 5. Strikethrough ~~text~~
      if (ch === "~" && i + 1 < len && src[i + 1] === "~") {
        const closeDel = src.indexOf("~~", i + 2);
        if (closeDel > i + 2) {
          flushText();
          tokens.push({ type: "del", value: src.slice(i + 2, closeDel) });
          i = closeDel + 2;
          continue;
        }
      }

      // 6. Bold+Italic ***text***, Bold **text**, or Italic *text*
      if (ch === "*") {
        if (i + 2 < len && src[i + 1] === "*" && src[i + 2] === "*") {
          const closeBI = src.indexOf("***", i + 3);
          if (closeBI > i + 3) {
            flushText();
            tokens.push({ type: "strong_em", value: src.slice(i + 3, closeBI) });
            i = closeBI + 3;
            continue;
          }
        }
        if (i + 1 < len && src[i + 1] === "*") {
          const closeB = src.indexOf("**", i + 2);
          if (closeB > i + 2) {
            flushText();
            const inner = src.slice(i + 2, closeB);
            tokens.push({ type: "strong", value: inner, children: inner.includes("`") ? tokenizeMarkdownInline(inner) : null });
            i = closeB + 2;
            continue;
          }
        }
        if (i + 1 < len && src[i + 1] !== " " && src[i + 1] !== "*") {
          let closeI = i + 1;
          let foundI = -1;
          let inTickI = false;
          while (closeI < len) {
            if (src[closeI] === "`") {
              inTickI = !inTickI;
              closeI++;
              continue;
            }
            if (!inTickI && src[closeI] === "*" && src[closeI - 1] !== " " && (closeI + 1 >= len || src[closeI + 1] !== "*")) {
              foundI = closeI;
              break;
            }
            closeI++;
          }
          if (foundI > i + 1) {
            flushText();
            const inner = src.slice(i + 1, foundI);
            tokens.push({ type: "em", value: inner, children: inner.includes("`") ? tokenizeMarkdownInline(inner) : null });
            i = foundI + 1;
            continue;
          }
        }
      }

      // 7. Word-boundary-safe __bold__ and _italic_ (never mangles @nunes_concept_2021 or snake_case!)
      if (ch === "_") {
        const prevCh = i > 0 ? src[i - 1] : "";
        if (!isWordCharSimple(prevCh) && prevCh !== "@") {
          if (i + 1 < len && src[i + 1] === "_" && i + 2 < len && src[i + 2] !== " " && src[i + 2] !== "_") {
            let closeUB = src.indexOf("__", i + 2);
            while (closeUB > i + 2) {
              const afterCh = closeUB + 2 < len ? src[closeUB + 2] : "";
              if (!isWordCharSimple(afterCh) && src[closeUB - 1] !== " ") break;
              closeUB = src.indexOf("__", closeUB + 2);
            }
            if (closeUB > i + 2) {
              flushText();
              const inner = src.slice(i + 2, closeUB);
              tokens.push({ type: "strong", value: inner, children: inner.includes("`") ? tokenizeMarkdownInline(inner) : null });
              i = closeUB + 2;
              continue;
            }
          }
          if (i + 1 < len && src[i + 1] !== " " && src[i + 1] !== "_") {
            let closeU = i + 1;
            let foundU = -1;
            let inTickU = false;
            while (closeU < len) {
              if (src[closeU] === "`") {
                inTickU = !inTickU;
                closeU++;
                continue;
              }
              if (!inTickU && src[closeU] === "_" && src[closeU - 1] !== " ") {
                const afterCh = closeU + 1 < len ? src[closeU + 1] : "";
                if (!isWordCharSimple(afterCh) && afterCh !== "_") {
                  foundU = closeU;
                  break;
                }
              }
              closeU++;
            }
            if (foundU > i + 1) {
              flushText();
              const inner = src.slice(i + 1, foundU);
              tokens.push({ type: "em", value: inner, children: inner.includes("`") ? tokenizeMarkdownInline(inner) : null });
              i = foundU + 1;
              continue;
            }
          }
        }
      }

      textBuf += ch;
      i++;
    }
    flushText();
    return tokens;
  }

  function detectHeadingStageCode(headingText) {
    const clean = String(headingText || "")
      .replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B1B}\u{2B1C}\u{25CF}\u{25CB}\s\[*_`]+/u, "")
      .trim();
    const m = /^(L1\.5|L3\.5|L[0-5])\b/i.exec(clean);
    if (!m) return "";
    return m[1].toUpperCase();
  }

  function classifyVisualPeekCallout(rawType) {
    const t = String(rawType || "note").trim().toLowerCase();
    const tntMatch = /^tnt-([1-9])$/.exec(t);
    if (tntMatch) {
      const num = tntMatch[1];
      return {
        kind: "tnt",
        slotNum: Number(num),
        tone: "tnt",
        accentHex: VISUAL_PEEK_TNT_SLOT_HEX[num] || "#38bdf8",
        badgeLabel: `SLOT ${num}`,
      };
    }
    if (t === "warning" || t === "caution" || t === "attention") {
      return { kind: t, tone: "amber", accentHex: "#f59e0b", badgeLabel: t.toUpperCase() };
    }
    if (t === "danger" || t === "error" || t === "failure" || t === "fail" || t === "bug") {
      return { kind: t, tone: "red", accentHex: "#ef4444", badgeLabel: t.toUpperCase() };
    }
    if (t === "success" || t === "check" || t === "done" || t === "tip" || t === "hint") {
      return { kind: t, tone: "emerald", accentHex: "#10b981", badgeLabel: t.toUpperCase() };
    }
    if (t === "quote" || t === "cite") {
      return { kind: t, tone: "violet", accentHex: "#a78bfa", badgeLabel: "QUOTE" };
    }
    if (t === "abstract" || t === "summary" || t === "tldr") {
      return { kind: t, tone: "indigo", accentHex: "#818cf8", badgeLabel: t.toUpperCase() };
    }
    return { kind: t, tone: "cyan", accentHex: "#38bdf8", badgeLabel: t.toUpperCase() };
  }

  function prepareMarkdownVisualPeekModel(mdText, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const raw = String(mdText == null ? "" : mdText).replace(/\r\n/g, "\n");

    let chronicleModel = null;
    if (/AA_CHRONICLE_|^aa_chronicle_schema\s*:/im.test(raw) && typeof parseStudyChronicleMD === "function") {
      try {
        const parsed = parseStudyChronicleMD(raw);
        if (parsed && parsed.ok && parsed.chronicle) {
          const traffic = computeChronicleTrafficLights(parsed.chronicle);
          const levelMetaByCode = {};
          const levels = (parsed.chronicle && parsed.chronicle.levels) || {};
          const codes = Object.keys(levels);
          for (let ci = 0; ci < codes.length; ci++) {
            const code = codes[ci];
            const lv = levels[code];
            if (!lv || typeof lv !== "object") continue;
            const reh = (lv.rehydration && typeof lv.rehydration === "object") ? lv.rehydration : {};
            const paletteSlots = Array.isArray(reh.paletteSlots)
              ? reh.paletteSlots
                  .filter((s) => s && s.enabled !== false && (s.name || s.label || s.hex))
                  .slice(0, 9)
                  .map((s) => ({
                    num: Number(s.num) || 0,
                    name: String(s.name || ""),
                    label: String(s.label || ""),
                    hex: String(s.hex || "#38bdf8"),
                  }))
              : [];
            const objectiveNames = Array.isArray(reh.objectiveNames)
              ? reh.objectiveNames.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 12)
              : [];
            const cks = Array.isArray(reh.citekeys)
              ? reh.citekeys.map((x) => String(x || "").replace(/^@+/, "").trim()).filter(Boolean)
              : [];
            if (paletteSlots.length > 0 || objectiveNames.length > 0 || cks.length > 0) {
              levelMetaByCode[code] = {
                paletteSlots,
                objectiveNames,
                citekeyCount: cks.length,
                sampleCitekeys: cks.slice(0, 6),
              };
            }
          }
          chronicleModel = {
            kind: parsed.kind || "full",
            levelCode: parsed.levelCode || null,
            chronicle: parsed.chronicle,
            traffic,
            levelMetaByCode,
          };
        }
      } catch (_) {}
    }

    const fm = parseVisualPeekFrontmatter(raw, { isChronicle: Boolean(chronicleModel) });
    const strippedBody = stripMarkdownCommentsOutsideCodeFences(fm.body);
    const lines = strippedBody.split("\n");
    const blocks = [];

    const splitPipeRow = (ln) => {
      let s = String(ln || "").trim();
      if (s.startsWith("|")) s = s.slice(1);
      if (s.endsWith("|")) s = s.slice(0, -1);
      const out = [];
      let cur = "";
      for (let k = 0; k < s.length; k++) {
        if (s[k] === "\\" && k + 1 < s.length && s[k + 1] === "|") {
          cur += "|";
          k++;
        } else if (s[k] === "|") {
          out.push(cur.trim());
          cur = "";
        } else {
          cur += s[k];
        }
      }
      out.push(cur.trim());
      return out;
    };

    const parseAlignRow = (ln) =>
      splitPipeRow(ln).map((cell) => {
        const c = cell.trim();
        if (c.startsWith(":") && c.endsWith(":")) return "center";
        if (c.endsWith(":")) return "right";
        return "left";
      });

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (!trimmed) {
        i++;
        continue;
      }

      // 1. Fenced code block ```lang ... ``` or ~~~lang ... ~~~
      const fenceM = /^(`{3,}|~{3,})\s*([A-Za-z0-9_+.-]*)\s*$/.exec(trimmed);
      if (fenceM) {
        const markerCh = fenceM[1][0];
        const lang = String(fenceM[2] || "").trim();
        const codeLines = [];
        i++;
        while (i < lines.length) {
          const closeM = /^\s*(`{3,}|~{3,})\s*$/.exec(lines[i]);
          if (closeM && closeM[1][0] === markerCh && closeM[1].length >= fenceM[1].length) {
            i++;
            break;
          }
          codeLines.push(lines[i]);
          i++;
        }
        blocks.push({ type: "code", lang, text: codeLines.join("\n") });
        continue;
      }

      // 2. Markdown Table
      if (
        trimmed.includes("|") &&
        i + 1 < lines.length &&
        /^\s*\|?\s*:?-{1,}:?(?:\s*\|\s*:?-{1,}:?)+\s*\|?\s*$/.test(lines[i + 1])
      ) {
        const headers = splitPipeRow(line);
        const alignments = parseAlignRow(lines[i + 1]);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].trim().includes("|") && !/^(?:#{1,6}\s|```|~~~|>\s)/.test(lines[i].trim())) {
          rows.push(splitPipeRow(lines[i]));
          i++;
        }
        blocks.push({ type: "table", headers, alignments, rows });
        continue;
      }

      // 3. Headings (# .. ######)
      const hm = /^(#{1,6})\s+(.+?)\s*#*$/.exec(trimmed);
      if (hm) {
        const hText = hm[2].trim();
        const stageAnchor = detectHeadingStageCode(hText);
        // When Chronicle Executive Deck is already mounted at top, skip duplicate H1 title & Executive table header if desired? Keep headings intact so user prose & structure read naturally, and attach stageAnchor!
        blocks.push({
          type: "heading",
          level: hm[1].length,
          text: hText,
          stageAnchor,
        });
        i++;
        continue;
      }

      // 4. Horizontal Rule
      if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
        blocks.push({ type: "hr" });
        i++;
        continue;
      }

      // 5. Obsidian Callouts (> [!type] Title) & Blockquotes (> ...)
      if (/^>\s?/.test(trimmed)) {
        const firstInner = trimmed.replace(/^>\s?/, "").trim();
        const calloutM = /^\[!([A-Za-z0-9_-]+)\]([+-])?(?:\s+(.*))?$/.exec(firstInner);
        const quoteLines = [];
        i++;
        while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i++;
        }
        if (calloutM) {
          const spec = classifyVisualPeekCallout(calloutM[1]);
          blocks.push({
            type: "callout",
            calloutKind: spec.kind,
            tone: spec.tone,
            accentHex: spec.accentHex,
            badgeLabel: spec.badgeLabel,
            title: String(calloutM[3] || "").trim(),
            lines: quoteLines.filter((l, idx) => !(idx === 0 && !l.trim())),
          });
        } else {
          blocks.push({
            type: "blockquote",
            lines: [firstInner, ...quoteLines].filter((l, idx, arr) => !(l === "" && (idx === 0 || idx === arr.length - 1))),
          });
        }
        continue;
      }

      // 6. Ordered, Bulleted & Task Checklists (with 2-level nested sub-items)
      const listStartM = /^(\s*)(?:([-*+])|(\d+)\.)\s+(.+)$/.exec(line);
      if (listStartM) {
        const isOrdered = Boolean(listStartM[3]);
        const baseIndent = listStartM[1].length;
        const items = [];
        while (i < lines.length) {
          const curLn = lines[i];
          const lm = /^(\s*)(?:([-*+])|(\d+)\.)\s+(.+)$/.exec(curLn);
          if (!lm) break;
          const indent = lm[1].length;
          const curOrdered = Boolean(lm[3]);
          if (indent <= baseIndent && curOrdered !== isOrdered && items.length > 0) break;

          let itemBody = lm[4].trim();
          let checked = null;
          const taskM = /^\[([ xX✓-])\]\s+(.*)$/.exec(itemBody);
          if (taskM) {
            const flag = taskM[1].toLowerCase();
            checked = flag === "x" || flag === "✓";
            itemBody = taskM[2].trim();
          }

          if (indent > baseIndent + 1 && items.length > 0) {
            items[items.length - 1].subItems.push({ text: itemBody, checked });
          } else {
            items.push({ text: itemBody, checked, subItems: [] });
          }
          i++;
          // Attach indented continuation lines that aren't new bullets (e.g. Sentinel DOI / Author sublines!)
          while (
            i < lines.length &&
            /^\s{2,}\S/.test(lines[i]) &&
            !/^\s*(?:[-*+]|\d+\.)\s+/.test(lines[i]) &&
            !/^\s*(?:```|~~~|>|#)/.test(lines[i])
          ) {
            const cont = lines[i].trim();
            const target = items[items.length - 1];
            if (target.subItems.length > 0) {
              target.subItems[target.subItems.length - 1].text += " " + cont;
            } else {
              target.text += " " + cont;
            }
            i++;
          }
        }
        blocks.push({ type: "list", ordered: isOrdered, items });
        continue;
      }

      // 7. Paragraph
      const pLines = [trimmed];
      i++;
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(?:#{1,6}\s|```|~~~|>\s?|(?:-{3,}|\*{3,}|_{3,})$|(?:[-*+]|\d+\.)\s+)/.test(lines[i].trim()) &&
        !(
          lines[i].trim().includes("|") &&
          i + 1 < lines.length &&
          /^\s*\|?\s*:?-{1,}:?(?:\s*\|\s*:?-{1,}:?)+\s*\|?\s*$/.test(lines[i + 1])
        )
      ) {
        pLines.push(lines[i].trim());
        i++;
      }
      blocks.push({ type: "paragraph", text: pLines.join(" ") });
    }

    // Inject levelMeta enrichment blocks after each Chronicle stage section so 9-slot swatches & cohort counts render visually!
    if (chronicleModel && chronicleModel.levelMetaByCode) {
      const enrichedBlocks = [];
      let activeStageForMeta = "";
      const flushStageMeta = () => {
        if (activeStageForMeta && chronicleModel.levelMetaByCode[activeStageForMeta]) {
          enrichedBlocks.push({
            type: "chronicle_level_meta",
            levelCode: activeStageForMeta,
            meta: chronicleModel.levelMetaByCode[activeStageForMeta],
          });
        }
        activeStageForMeta = "";
      };
      for (let bi = 0; bi < blocks.length; bi++) {
        const blk = blocks[bi];
        if (blk.type === "heading") {
          if (blk.stageAnchor) {
            flushStageMeta();
            activeStageForMeta = blk.stageAnchor;
          } else if (blk.level <= 2 && activeStageForMeta) {
            flushStageMeta();
          }
        }
        enrichedBlocks.push(blk);
      }
      flushStageMeta();
      return {
        chronicle: chronicleModel,
        frontmatter: fm,
        blocks: enrichedBlocks,
        opts: o,
      };
    }

    return {
      chronicle: chronicleModel,
      frontmatter: fm,
      blocks,
      opts: o,
    };
  }

  function summarizeShareKitItemVisualPreview(item, rawText) {
    const it = item && typeof item === "object" ? item : {};
    const text = typeof rawText === "string" ? rawText : String(it.content || "");
    const fn = String(it.fileName || it.path || it.title || "").toLowerCase();
    const ext = String(it.ext || (fn.includes(".") ? "." + fn.split(".").pop() : ".md")).toLowerCase();

    if (ext === ".svg" || /\.svg$/i.test(fn)) {
      const hasSvg = /<svg[\s>]/i.test(text);
      return {
        kind: "svg",
        badge: "SVG DIAGRAM",
        snippet: hasSvg ? "Vector diagram ready for inline visual preview." : "Vector graphic staged for export.",
      };
    }
    if (/\.excalidraw(?:\.md)?$/i.test(fn)) {
      const elemMatches = text.match(/"type"\s*:\s*"(?:rectangle|ellipse|diamond|arrow|text|frame)"/g);
      const count = elemMatches ? elemMatches.length : 0;
      return {
        kind: "excalidraw",
        badge: "VISUAL BOOK",
        snippet: count > 0
          ? `Excalidraw Visual Book board (${count} canvas element${count === 1 ? "" : "s"}).`
          : "Excalidraw Visual Book board staged for colleague review.",
      };
    }
    if (ext === ".qdc" || /\.qdc$/i.test(fn)) {
      const codeHits = text.match(/<Code\b/gi);
      const nCodes = codeHits ? codeHits.length : 0;
      return {
        kind: "qdc",
        badge: "REFI-QDA .QDC",
        snippet: nCodes > 0
          ? `REFI-QDA Qualitative Codebook XML (${nCodes} code definition${nCodes === 1 ? "" : "s"}).`
          : "REFI-QDA Qualitative Codebook XML exchange schema.",
      };
    }
    if (ext === ".qdpx" || /\.qdpx$/i.test(fn)) {
      return {
        kind: "qdpx",
        badge: "REFI-QDA .QDPX",
        snippet: "REFI-QDA Project Exchange archive staged for peer qualitative audit.",
      };
    }
    if (/AA_CHRONICLE_|^aa_chronicle_schema\s*:/im.test(text) && typeof parseStudyChronicleMD === "function") {
      try {
        const parsed = parseStudyChronicleMD(text);
        if (parsed && parsed.ok && parsed.chronicle) {
          const tr = computeChronicleTrafficLights(parsed.chronicle);
          const ckLen = (parsed.chronicle.cohort && Array.isArray(parsed.chronicle.cohort.citekeys) && parsed.chronicle.cohort.citekeys.length) || 0;
          const parts = [
            parsed.chronicle.studyName || "Study Chronicle",
            `${tr.greenCount}/${tr.totalStages} stages fresh${tr.orangeCount > 0 ? ` · ${tr.orangeCount} stale` : ""}`,
          ];
          if (ckLen > 0) parts.push(`${ckLen.toLocaleString("en-US")} cohort sources`);
          return {
            kind: "chronicle",
            badge: parsed.kind === "single-level" && parsed.levelCode ? `CHRONICLE ${parsed.levelCode}` : "STUDY CHRONICLE",
            snippet: parts.join(" · "),
          };
        }
      } catch (_) {}
    }
    const stripped = stripMarkdownCommentsOutsideCodeFences(
      text.replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, "")
    );
    const cleanSnippet = stripped
      .replace(/^\s*\|?\s*:?-{2,}:?(?:\s*\|\s*:?-{2,}:?)+\s*\|?\s*$/gm, " ")
      .replace(/\[![A-Za-z0-9_-]+\][+-]?/g, " ")
      .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
      .replace(/\[\[([^\]]+)\]\]/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[#>*_`~|=]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 210);
    return {
      kind: "text",
      badge: /tpt-methodology-pack-v1|tpt-study-pack-v1/i.test(text) ? "STUDY PACK" : (ext.replace(/^\./, "").toUpperCase() || "MD"),
      snippet: cleanSnippet || "Scholarly deliverable staged for local colleague bundle.",
    };
  }

  function sanitizeShareZipEntryName(rawName, index) {
    const base = String(rawName || `deliverable_${index + 1}.md`)
      .replace(/\\/g, "/")
      .split("/")
      .pop()
      .replace(/[\x00-\x1f<>:"/\\|?*]+/g, "_")
      .replace(/^\.+/, "")
      .trim() || `deliverable_${index + 1}.md`;
    const prefix = String(index + 1).padStart(2, "0") + "_";
    return /^\d{2}_/.test(base) ? base : prefix + base;
  }

  function describeShareKitDeliverable(item) {
    const it = item && typeof item === "object" ? item : {};
    const stage = inferShareKitStageMeta(it);
    const preview = summarizeShareKitItemVisualPreview(it);
    const fn = String(it.fileName || it.path || it.title || "").trim();
    const lower = fn.toLowerCase();

    if (/\.qdpx$/i.test(lower)) {
      return {
        role: "REFI-QDA Qualitative Project Archive (.qdpx)",
        what: "Complete REFI-QDA 1.0 qualitative exchange archive bundling codebook, source documents, coded segments, and memos.",
        opensWith: "NVivo, ATLAS.ti, MAXQDA, Dedoose, Quirkos, or Aporia Atelier Qualitative Studio",
        previewSnippet: preview.snippet,
      };
    }
    if (/\.qdc$/i.test(lower)) {
      return {
        role: "REFI-QDA 1.0 Qualitative Codebook (.qdc)",
        what: preview.snippet || "Standard QDA-XML qualitative codebook exchange schema with code hierarchy, colors, and definitions.",
        opensWith: "NVivo, ATLAS.ti, MAXQDA, Taguette, or Qualitative Studio",
        previewSnippet: "",
      };
    }
    if (/\.excalidraw\.md$/i.test(lower)) {
      return {
        role: "Excalidraw Visual Book Board",
        what: preview.snippet || "Spatial visual summary canvas mapping coded passages and analytical findings.",
        opensWith: "Obsidian Excalidraw or any Markdown viewer",
        previewSnippet: "",
      };
    }
    if (/\.svg$/i.test(lower) || preview.kind === "svg") {
      return {
        role: "Scalable Vector Analytical Diagram (.svg)",
        what: "Pure-vector scholarly chart or synthesis diagram ready for browser inspection, zoom, or manuscript publication.",
        opensWith: "Any web browser (Chrome, Firefox, Safari, Edge), Inkscape, Illustrator, or Word/LaTeX",
        previewSnippet: "",
      };
    }
    if (/\.html?$/i.test(lower)) {
      return {
        role: "Standalone Zero-Install Browser Report (.html)",
        what: "Self-contained offline HTML5 briefing or audit certificate with native Dark/Light & Print styling.",
        opensWith: "Any web browser — double-click to open offline",
        previewSnippet: "",
      };
    }
    if (/\.pdf$/i.test(lower)) {
      return {
        role: "Portable PDF Deliverable (.pdf)",
        what: "Print-ready vector PDF summary, poster, or report.",
        opensWith: "Any PDF viewer",
        previewSnippet: "",
      };
    }
    if (/\.docx$/i.test(lower)) {
      return {
        role: "Compiled Word Manuscript (.docx)",
        what: "OOXML Word manuscript compiled with bibliographic citations and provenance metadata.",
        opensWith: "Microsoft Word, LibreOffice Writer, or Google Docs",
        previewSnippet: "",
      };
    }
    if (/\.(?:csv|tsv)$/i.test(lower)) {
      return {
        role: "Tabular Data Matrix (" + (lower.endsWith(".tsv") ? ".tsv" : ".csv") + ")",
        what: "Structured tabular export of saturation counts, co-occurrences, or provenance audit rows.",
        opensWith: "Excel, LibreOffice Calc, R, Python/pandas, or any spreadsheet viewer",
        previewSnippet: "",
      };
    }
    if (/\.json$/i.test(lower)) {
      return {
        role: "Structured Schema / Palette JSON (.json)",
        what: "Machine-readable JSON configuration or semantic palette specification.",
        opensWith: "Any text/JSON viewer or Aporia Atelier Command Center",
        previewSnippet: "",
      };
    }
    if (stage.stageCode === "L0" || /frontier|sentinel|hygiene/i.test(lower)) {
      return {
        role: "Library Hygiene & OpenAlex Literature Discovery Digest",
        what: "Bibliographic hygiene report or OpenAlex literature discovery digest.",
        opensWith: "Any Markdown or plain-text reader",
        previewSnippet: preview.snippet,
      };
    }
    if (stage.stageCode === "L4" || /provenance|certificate|retraction/i.test(lower)) {
      return {
        role: "Citation Provenance & Quote Verification Report",
        what: "Audit report verifying verbatim quotation fidelity, page locators, and DOI retraction status.",
        opensWith: "Any Markdown or plain-text reader",
        previewSnippet: preview.snippet,
      };
    }
    if (stage.stageCode === "L3" || /constellation|\.base$/i.test(lower)) {
      return {
        role: "Cross-Corpus Epistemic Synthesis Deliverable",
        what: "Cross-paper synthesis mapping convergent evidence, dialectical tensions, and structural bridges.",
        opensWith: /\.base$/i.test(lower) ? "Obsidian Bases or YAML/text viewer" : "Any Markdown or plain-text reader",
        previewSnippet: preview.snippet,
      };
    }
    if (stage.stageCode === "L3.5" || /loom|rebuttal|\.(?:tex|qmd|typ)$/i.test(lower)) {
      return {
        role: "Woven Manuscript / Reviewer Rebuttal Deliverable",
        what: "Citation-anchored manuscript outline, draft, or point-by-point peer-review rebuttal matrix.",
        opensWith: "Any Markdown, LaTeX, Quarto, or Typst editor",
        previewSnippet: preview.snippet,
      };
    }
    if (stage.stageCode === "L5" || /organon|chronicle/i.test(lower)) {
      return {
        role: /chronicle/i.test(lower) ? "L0 → L5 Study Chronicle & Provenance Ledger" : "Grounded Synthesis Thread / Blueprint Output",
        what: /chronicle/i.test(lower)
          ? "Multi-stage research provenance record tracing the study across L0 → L5."
          : "Citation-anchored analytical synthesis exported from Atelier Organon.",
        opensWith: "Any Markdown or plain-text reader",
        previewSnippet: preview.snippet,
      };
    }
    return {
      role: "Scholarly Study Note / Research Deliverable",
      what: "Structured Markdown deliverable with bibliographic provenance and coded scholarly excerpts.",
      opensWith: "Any Markdown or plain-text reader (Obsidian, Zotero, VS Code, GitHub, Word)",
      previewSnippet: preview.snippet,
    };
  }

  function buildShareKitManifestMarkdown(items, opts) {
    const list = Array.isArray(items) ? items : [];
    const o = opts && typeof opts === "object" ? opts : {};
    const stamp = o.dateISO || new Date().toISOString().slice(0, 10);
    const hostLabel = String(o.hostLabel || o.hostName || "Aporia Atelier Research Suite");
    const hasHtml = list.some((it) => /\.html?$/i.test(String((it && (it.fileName || it.path)) || "")));
    const hasSvg = list.some((it) => /\.svg$/i.test(String((it && (it.fileName || it.path)) || "")));
    const hasQda = list.some((it) => /\.(?:qdc|qdpx)$/i.test(String((it && (it.fileName || it.path)) || "")));

    const lines = [
      "# 📋 Aporia Atelier — Package Contents & Colleague Share Kit Manifest",
      "",
      `- **Generated:** ${stamp}`,
      `- **Host Workspace:** ${hostLabel}`,
      `- **Staged Deliverables:** ${list.length}`,
      "- **Privacy & Egress Attestation:** Local scholarly Share Kit bundle (zero GitHub upload; OS paths scrubbed; IRB Local-Only & pseudonym-key schemas excluded).",
      "",
      "## 🚀 Where to Start (No Software Required)",
      "",
      ...(hasHtml ? ["- **Interactive Browser Briefings (`.html`):** Double-click any `.html` file to open it offline in Chrome, Firefox, Safari, or Edge."] : []),
      ...(hasSvg ? ["- **Vector Figures & Diagrams (`.svg`):** Open any `.svg` file directly in any web browser to zoom/inspect at crisp vector resolution, or drop into Word/LaTeX/Illustrator."] : []),
      ...(hasQda ? ["- **CAQDAS Codebooks & Projects (`.qdc` / `.qdpx`):** Open REFI-QDA 1.0 files directly in NVivo, ATLAS.ti, MAXQDA, Dedoose, Taguette, or Aporia Atelier Qualitative Studio."] : []),
      "- **Markdown & Text Deliverables (`.md`):** Plain UTF-8 Markdown readable in any text editor, GitHub, Word, Obsidian, or Zotero.",
      "",
      "## 🗂️ At-a-Glance Manifest",
      "",
      "| # | Stage | Deliverable | File | Role | Size |",
      "| :-: | :---: | :--- | :--- | :--- | ---: |",
    ];
    const detailLines = ["## 📖 Itemized Deliverable Guide", ""];
    for (let i = 0; i < list.length; i++) {
      const it = list[i] || {};
      const stage = inferShareKitStageMeta(it);
      const desc = describeShareKitDeliverable(it);
      const zipName = sanitizeShareZipEntryName(it.fileName || it.path || it.title, i);
      const bytes = typeof it.sizeBytes === "number" && it.sizeBytes > 0
        ? it.sizeBytes
        : (typeof it.content === "string" ? it.content.length : 0);
      const kb = bytes > 0 ? `${Math.max(0.1, Math.round((bytes / 1024) * 10) / 10)} KB` : "—";
      const safeTitle = String(it.title || zipName).replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ").trim();
      const srcStudio = String(it.sourceLabel || stage.stageLabel || stage.stageCode).trim();
      lines.push(`| ${i + 1} | \`${stage.stageCode}\` | ${safeTitle} | \`${zipName}\` | ${desc.role} | ${kb} |`);

      detailLines.push(`### ${i + 1}. \`${zipName}\` — ${safeTitle}`);
      detailLines.push(`- **Pipeline Stage & Origin:** \`${stage.stageCode}\` · ${srcStudio} (${kb})`);
      detailLines.push(`- **What this item is:** **${desc.role}** — ${desc.what}`);
      if (desc.previewSnippet) {
        detailLines.push(`- **Content Snapshot:** _"${desc.previewSnippet}"_`);
      }
      detailLines.push(`- **Opens with:** ${desc.opensWith}`);
      detailLines.push("");
    }
    lines.push("", ...detailLines);
    return lines.join("\n");
  }

  function buildShareKitCombinedMarkdown(items, opts) {
    const list = Array.isArray(items) ? items : [];
    const chunks = [buildShareKitManifestMarkdown(list, opts)];
    for (let i = 0; i < list.length; i++) {
      const it = list[i] || {};
      const stage = inferShareKitStageMeta(it);
      const title = String(it.title || it.fileName || it.path || `Deliverable ${i + 1}`).trim();
      const text = typeof it.content === "string" ? it.content.trim() : "";
      chunks.push(`---\n\n## [${stage.stageCode}] ${title}\n`);
      if (text && !/^data:/i.test(text)) {
        chunks.push(text + "\n");
      } else {
        chunks.push(`_Binary or uncached file asset (\`${it.fileName || it.path || title}\`) — use Download Share Kit (.zip) to include full file._\n`);
      }
    }
    return chunks.join("\n");
  }

  let _crc32Table = null;
  function computeZipCrc32(bytes) {
    if (!_crc32Table) {
      _crc32Table = new Uint32Array(256);
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
          c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        _crc32Table[n] = c >>> 0;
      }
    }
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = _crc32Table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function encodeUtf8BytesPure(str) {
    const s = String(str == null ? "" : str);
    if (typeof TextEncoder === "function") {
      return new TextEncoder().encode(s);
    }
    const encoded = unescape(encodeURIComponent(s));
    const arr = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i++) arr[i] = encoded.charCodeAt(i);
    return arr;
  }

  function buildPureStoreZipBytes(entries) {
    const list = Array.isArray(entries) ? entries : [];
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    const writeU16 = (buf, pos, val) => {
      buf[pos] = val & 0xff;
      buf[pos + 1] = (val >>> 8) & 0xff;
    };
    const writeU32 = (buf, pos, val) => {
      buf[pos] = val & 0xff;
      buf[pos + 1] = (val >>> 8) & 0xff;
      buf[pos + 2] = (val >>> 16) & 0xff;
      buf[pos + 3] = (val >>> 24) & 0xff;
    };

    for (let i = 0; i < list.length; i++) {
      const ent = list[i];
      if (!ent) continue;
      const safeName = String(ent.name || `file_${i + 1}.txt`)
        .replace(/\\/g, "/")
        .replace(/^\/+/, "")
        .replace(/\.\.+/g, "_")
        .replace(/[\x00-\x1f]+/g, "_");
      const nameBytes = encodeUtf8BytesPure(safeName);
      const dataBytes = ent.bytes instanceof Uint8Array
        ? ent.bytes
        : encodeUtf8BytesPure(ent.content != null ? ent.content : "");
      const crc = computeZipCrc32(dataBytes);
      const size = dataBytes.length;

      const lfh = new Uint8Array(30 + nameBytes.length);
      writeU32(lfh, 0, 0x04034b50);
      writeU16(lfh, 4, 20);
      writeU16(lfh, 6, 0x0800); // UTF-8 filename flag
      writeU16(lfh, 8, 0);      // STORE (no compression)
      writeU16(lfh, 10, 0);
      writeU16(lfh, 12, 0x599d); // 2026-12-29 DOS date
      writeU32(lfh, 14, crc);
      writeU32(lfh, 18, size);
      writeU32(lfh, 22, size);
      writeU16(lfh, 26, nameBytes.length);
      writeU16(lfh, 28, 0);
      lfh.set(nameBytes, 30);

      const cdfh = new Uint8Array(46 + nameBytes.length);
      writeU32(cdfh, 0, 0x02014b50);
      writeU16(cdfh, 4, 20);
      writeU16(cdfh, 6, 20);
      writeU16(cdfh, 8, 0x0800);
      writeU16(cdfh, 10, 0);
      writeU16(cdfh, 12, 0);
      writeU16(cdfh, 14, 0x599d);
      writeU32(cdfh, 16, crc);
      writeU32(cdfh, 20, size);
      writeU32(cdfh, 24, size);
      writeU16(cdfh, 28, nameBytes.length);
      writeU16(cdfh, 30, 0);
      writeU16(cdfh, 32, 0);
      writeU16(cdfh, 34, 0);
      writeU16(cdfh, 36, 0);
      writeU32(cdfh, 38, 0);
      writeU32(cdfh, 42, offset);
      cdfh.set(nameBytes, 46);

      localParts.push(lfh, dataBytes);
      centralParts.push(cdfh);
      offset += lfh.length + size;
    }

    let centralSize = 0;
    for (let i = 0; i < centralParts.length; i++) centralSize += centralParts[i].length;
    const eocd = new Uint8Array(22);
    writeU32(eocd, 0, 0x06054b50);
    writeU16(eocd, 4, 0);
    writeU16(eocd, 6, 0);
    writeU16(eocd, 8, centralParts.length);
    writeU16(eocd, 10, centralParts.length);
    writeU32(eocd, 12, centralSize);
    writeU32(eocd, 16, offset);
    writeU16(eocd, 20, 0);

    const out = new Uint8Array(offset + centralSize + 22);
    let pos = 0;
    for (let i = 0; i < localParts.length; i++) {
      out.set(localParts[i], pos);
      pos += localParts[i].length;
    }
    for (let i = 0; i < centralParts.length; i++) {
      out.set(centralParts[i], pos);
      pos += centralParts[i].length;
    }
    out.set(eocd, pos);
    return out;
  }

  /**
   * Local $0.00 pure-JS sensitive data / text-band scanner for the Capture Cart Blackout Brush.
   * Combines optional normalized live-DOM bounding hints (`opts.domHintRects`) with a fast
   * downsampled horizontal-gradient & local-contrast text/data-row detector so both live snaps
   * and pasted/attached external screenshots receive helpful starting blackout bars.
   */
  function detectSmartBlackoutRegions(rgbaData, width, height, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const maxRegions = Math.max(1, Math.min(32, Number(o.maxRegions) || 16));
    const existing = Array.isArray(o.existingRects) ? o.existingRects : [];
    const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

    const rectIoUOrCover = (a, b) => {
      const ix0 = Math.max(a.x, b.x);
      const iy0 = Math.max(a.y, b.y);
      const ix1 = Math.min(a.x + a.w, b.x + b.w);
      const iy1 = Math.min(a.y + a.h, b.y + b.h);
      if (ix1 <= ix0 || iy1 <= iy0) return { iou: 0, coverA: 0 };
      const inter = (ix1 - ix0) * (iy1 - iy0);
      const areaA = Math.max(1e-6, a.w * a.h);
      const areaB = Math.max(1e-6, b.w * b.h);
      return {
        iou: inter / Math.max(1e-6, areaA + areaB - inter),
        coverA: inter / areaA,
      };
    };

    const candidates = [];
    const domHints = Array.isArray(o.domHintRects) ? o.domHintRects : [];
    for (const hr of domHints) {
      if (!hr || typeof hr !== "object") continue;
      const hx = Number(hr.x);
      const hy = Number(hr.y);
      const hw = Number(hr.w);
      const hh = Number(hr.h);
      if (!Number.isFinite(hx) || !Number.isFinite(hy) || !Number.isFinite(hw) || !Number.isFinite(hh)) continue;
      if (hw <= 0 || hh <= 0) continue;
      const x0 = clamp01(hx - 0.004);
      const y0 = clamp01(hy - 0.003);
      const x1 = clamp01(hx + hw + 0.004);
      const y1 = clamp01(hy + hh + 0.003);
      const rw = x1 - x0;
      const rh = y1 - y0;
      if (rw >= 0.025 && rh >= 0.01 && !(rw > 0.95 && rh > 0.6)) {
        candidates.push({
          x: x0,
          y: y0,
          w: rw,
          h: rh,
          kind: hr.kind || "dom-data",
          smart: true,
          score: 1000 + rw * rh * 100,
        });
      }
    }

    const srcW = Math.floor(Number(width) || 0);
    const srcH = Math.floor(Number(height) || 0);
    if (
      Number.isFinite(srcW) &&
      Number.isFinite(srcH) &&
      srcW >= 24 &&
      srcH >= 24 &&
      rgbaData &&
      rgbaData.length >= srcW * srcH * 4
    ) {
      const maxDim = 360;
      const dScale = Math.min(1, maxDim / Math.max(srcW, srcH));
      const gw = Math.max(24, Math.round(srcW * dScale));
      const gh = Math.max(24, Math.round(srcH * dScale));
      const lum = new Float32Array(gw * gh);
      const safeChan = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(255, v)) : 0);
      for (let gy = 0; gy < gh; gy++) {
        const sy = Math.min(srcH - 1, Math.floor(((gy + 0.5) / gh) * srcH));
        const rowOff = sy * srcW;
        for (let gx = 0; gx < gw; gx++) {
          const sx = Math.min(srcW - 1, Math.floor(((gx + 0.5) / gw) * srcW));
          const pi = (rowOff + sx) * 4;
          const r = safeChan(rgbaData[pi]);
          const g = safeChan(rgbaData[pi + 1]);
          const b = safeChan(rgbaData[pi + 2]);
          const a = safeChan(rgbaData[pi + 3]) / 255;
          lum[gy * gw + gx] = (0.299 * r + 0.587 * g + 0.114 * b) * a;
        }
      }

      let sumDx = 0;
      let cntDx = 0;
      for (let gy = 0; gy < gh; gy++) {
        const rOff = gy * gw;
        for (let gx = 1; gx < gw; gx++) {
          sumDx += Math.abs(lum[rOff + gx] - lum[rOff + gx - 1]);
          cntDx++;
        }
      }
      const meanDx = cntDx > 0 ? sumDx / cntDx : 8;
      const edgeThresh = Math.max(9, Math.min(34, meanDx * 1.55 + 4));

      const tw = 6;
      const th = 4;
      const cols = Math.max(1, Math.ceil(gw / tw));
      const rows = Math.max(1, Math.ceil(gh / th));
      const activeGrid = new Uint8Array(rows * cols);
      const densityGrid = new Float32Array(rows * cols);

      for (let tr = 0; tr < rows; tr++) {
        const y0 = tr * th;
        const y1 = Math.min(gh, y0 + th);
        for (let tc = 0; tc < cols; tc++) {
          const x0 = tc * tw;
          const x1 = Math.min(gw, x0 + tw);
          let hEdges = 0;
          let vEdges = 0;
          let minL = 255;
          let maxL = 0;
          for (let y = y0; y < y1; y++) {
            const ro = y * gw;
            for (let x = x0; x < x1; x++) {
              const v = lum[ro + x];
              if (v < minL) minL = v;
              if (v > maxL) maxL = v;
              if (x > 0 && Math.abs(v - lum[ro + x - 1]) >= edgeThresh) hEdges++;
              if (y > 0 && Math.abs(v - lum[(y - 1) * gw + x]) >= edgeThresh) vEdges++;
            }
          }
          const range = maxL - minL;
          const isPureHorizRule = hEdges === 0 && vEdges > 0;
          const isTextOrDataTile =
            !isPureHorizRule &&
            ((hEdges >= 3 && range >= 20) || (hEdges >= 2 && vEdges >= 2 && range >= 16));
          if (isTextOrDataTile) {
            activeGrid[tr * cols + tc] = 1;
            densityGrid[tr * cols + tc] = hEdges + vEdges * 0.6 + range * 0.05;
          }
        }
      }

      // Suppress pure 1-column vertical structural divider borders spanning >=40% of image height
      for (let tc = 0; tc < cols; tc++) {
        let isolatedRun = 0;
        for (let tr = 0; tr <= rows; tr++) {
          const on = tr < rows && activeGrid[tr * cols + tc] === 1;
          const leftOn = tr < rows && tc > 0 && activeGrid[tr * cols + tc - 1] === 1;
          const rightOn = tr < rows && tc + 1 < cols && activeGrid[tr * cols + tc + 1] === 1;
          if (on && !leftOn && !rightOn) {
            isolatedRun++;
          } else {
            if (isolatedRun >= Math.max(5, Math.floor(rows * 0.35))) {
              for (let k = tr - isolatedRun; k < tr; k++) activeGrid[k * cols + tc] = 0;
            }
            isolatedRun = 0;
          }
        }
      }

      // Extract horizontal runs per tile row (bridging 1-tile word-space gaps)
      const rowRuns = [];
      for (let tr = 0; tr < rows; tr++) {
        const runs = [];
        let c = 0;
        while (c < cols) {
          if (!activeGrid[tr * cols + c]) {
            c++;
            continue;
          }
          const startC = c;
          let endC = c;
          let energy = densityGrid[tr * cols + c];
          let activeTiles = 1;
          c++;
          while (c < cols) {
            if (activeGrid[tr * cols + c]) {
              endC = c;
              energy += densityGrid[tr * cols + c];
              activeTiles++;
              c++;
            } else if (c + 1 < cols && activeGrid[tr * cols + c + 1]) {
              endC = c + 1;
              energy += densityGrid[tr * cols + c + 1];
              activeTiles++;
              c += 2;
            } else {
              break;
            }
          }
          const spanCols = endC - startC + 1;
          // Ignore single-tile noise speckles and full-width 1-row window chrome borders
          if (spanCols >= 2 && !(spanCols / cols > 0.9 && activeTiles < spanCols * 0.5)) {
            runs.push({ r0: tr, r1: tr, c0: startC, c1: endC, energy, tiles: activeTiles });
          }
        }
        rowRuns.push(runs);
      }

      // Vertically group aligned multi-line paragraphs / table cells (capped at <=15% height per block)
      const maxRowSpan = Math.max(2, Math.floor(rows * 0.15));
      let openBlocks = [];
      const finishedBlocks = [];
      for (let tr = 0; tr < rows; tr++) {
        const nextOpen = [];
        const used = new Uint8Array(rowRuns[tr].length);
        for (const blk of openBlocks) {
          const curSpan = blk.r1 - blk.r0 + 1;
          let bestIdx = -1;
          let bestOverlap = 0;
          if (curSpan < maxRowSpan) {
            for (let i = 0; i < rowRuns[tr].length; i++) {
              if (used[i]) continue;
              const rr = rowRuns[tr][i];
              const ov0 = Math.max(blk.c0, rr.c0);
              const ov1 = Math.min(blk.c1, rr.c1);
              if (ov1 >= ov0) {
                const ov = ov1 - ov0 + 1;
                const minW = Math.min(blk.c1 - blk.c0 + 1, rr.c1 - rr.c0 + 1);
                const maxW = Math.max(blk.c1 - blk.c0 + 1, rr.c1 - rr.c0 + 1);
                if (ov / Math.max(1, minW) >= 0.62 && minW / Math.max(1, maxW) >= 0.38 && ov > bestOverlap) {
                  bestOverlap = ov;
                  bestIdx = i;
                }
              }
            }
          }
          if (bestIdx >= 0) {
            const rr = rowRuns[tr][bestIdx];
            used[bestIdx] = 1;
            blk.r1 = tr;
            blk.c0 = Math.min(blk.c0, rr.c0);
            blk.c1 = Math.max(blk.c1, rr.c1);
            blk.energy += rr.energy;
            blk.tiles += rr.tiles;
            nextOpen.push(blk);
          } else {
            finishedBlocks.push(blk);
          }
        }
        for (let i = 0; i < rowRuns[tr].length; i++) {
          if (!used[i]) nextOpen.push(Object.assign({}, rowRuns[tr][i]));
        }
        openBlocks = nextOpen;
      }
      for (const blk of openBlocks) finishedBlocks.push(blk);

      for (const blk of finishedBlocks) {
        const rawX = (blk.c0 * tw) / gw;
        const rawY = (blk.r0 * th) / gh;
        const rawX1 = Math.min(1, ((blk.c1 + 1) * tw) / gw);
        const rawY1 = Math.min(1, ((blk.r1 + 1) * th) / gh);
        const padX = 0.005;
        const padY = 0.003;
        const rx = clamp01(rawX - padX);
        const ry = clamp01(rawY - padY);
        const rw = clamp01(Math.min(1 - rx, rawX1 - rawX + padX * 2));
        const rh = clamp01(Math.min(1 - ry, rawY1 - rawY + padY * 2));
        if (rw < 0.032 || rh < 0.011) continue;
        if (rw > 0.92 && rh > 0.38) continue;
        candidates.push({
          x: rx,
          y: ry,
          w: rw,
          h: rh,
          kind: "text-data",
          smart: true,
          score: blk.energy * (1 + Math.min(0.6, rw)),
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);
    // Deduplicate candidate pool deterministically BEFORE subtracting existingRects so
    // repeated clicks on "✨ Smart Black-out" are idempotent instead of scraping low-score UI chrome.
    const primaryPool = [];
    let totalNonOverlapping = 0;
    for (const cand of candidates) {
      let dup = false;
      for (const prev of primaryPool) {
        const m = rectIoUOrCover(cand, prev);
        if (m.iou >= 0.42 || m.coverA >= 0.68) {
          dup = true;
          break;
        }
      }
      if (dup) continue;
      totalNonOverlapping++;
      if (primaryPool.length < maxRegions) {
        primaryPool.push(cand);
      }
    }

    const accepted = [];
    for (const cand of primaryPool) {
      let covered = false;
      for (const ex of existing) {
        if (!ex) continue;
        const m = rectIoUOrCover(cand, ex);
        if (m.iou >= 0.45 || m.coverA >= 0.65) {
          covered = true;
          break;
        }
      }
      if (covered) continue;
      accepted.push({
        x: Math.round(cand.x * 10000) / 10000,
        y: Math.round(cand.y * 10000) / 10000,
        w: Math.round(cand.w * 10000) / 10000,
        h: Math.round(cand.h * 10000) / 10000,
        kind: cand.kind,
        smart: true,
      });
    }

    accepted.sort((a, b) => (Math.abs(a.y - b.y) > 0.02 ? a.y - b.y : a.x - b.x));
    accepted.totalDetected = totalNonOverlapping;
    accepted.capped = totalNonOverlapping > maxRegions;
    return accepted;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // Unified Multi-Tab Studio Guide Engine & Pure-Vector Schematic Renderers
  // ═══════════════════════════════════════════════════════════════════════════

  const GUIDE_KBD_RE =
    /^(?:Alt|Ctrl|Cmd|Shift|Meta|Space|Enter|Return|Esc|Escape|Tab|F[1-9]|F1[0-2]|Arrow(?:Up|Down|Left|Right)|[0-9]\s*[–-]\s*[0-9]|j\/k)(?:\+[A-Za-z0-9.…_-]+)*$/i;

  function tokenizeBackticksLinear(str, wrapType, pushCodeOrKbd, tokens) {
    let i = 0;
    let textStart = 0;
    const len = str.length;
    while (i < len) {
      if (str.charCodeAt(i) === 96) {
        let tickCount = 1;
        while (i + tickCount < len && str.charCodeAt(i + tickCount) === 96) tickCount++;
        const closer = "`".repeat(tickCount);
        let j = i + tickCount;
        let found = -1;
        while (j <= len - tickCount) {
          if (
            str.startsWith(closer, j) &&
            (j === 0 || str.charCodeAt(j - 1) !== 96) &&
            (j + tickCount >= len || str.charCodeAt(j + tickCount) !== 96)
          ) {
            found = j;
            break;
          }
          j++;
        }
        if (found >= 0) {
          if (i > textStart) {
            tokens.push({ type: wrapType, value: str.slice(textStart, i) });
          }
          let inner = str.slice(i + tickCount, found);
          if (inner.length >= 2 && inner.startsWith(" ") && inner.endsWith(" ") && inner.trim().length > 0) {
            inner = inner.slice(1, -1);
          }
          pushCodeOrKbd(inner);
          i = found + tickCount;
          textStart = i;
          continue;
        }
        i += tickCount;
        continue;
      }
      i++;
    }
    if (textStart < len) {
      tokens.push({ type: wrapType, value: str.slice(textStart) });
    }
  }

  function tokenizeGuideRichText(rawText) {
    const src = String(rawText == null ? "" : rawText);
    if (!src) return [];
    const tokens = [];
    const pushCodeOrKbd = (val) => {
      const isKbd = GUIDE_KBD_RE.test(val.trim()) || /^(?:Alt|Ctrl|Cmd|Shift)\s*\+/i.test(val.trim());
      tokens.push({ type: isKbd ? "kbd" : "code", value: val });
    };
    let i = 0;
    let textStart = 0;
    const len = src.length;
    while (i < len) {
      if (src.charCodeAt(i) === 96) {
        let tickCount = 1;
        while (i + tickCount < len && src.charCodeAt(i + tickCount) === 96) tickCount++;
        const closer = "`".repeat(tickCount);
        let j = i + tickCount;
        let found = -1;
        while (j <= len - tickCount) {
          if (
            src.startsWith(closer, j) &&
            (j === 0 || src.charCodeAt(j - 1) !== 96) &&
            (j + tickCount >= len || src.charCodeAt(j + tickCount) !== 96)
          ) {
            found = j;
            break;
          }
          j++;
        }
        if (found >= 0) {
          if (i > textStart) {
            tokens.push({ type: "text", value: src.slice(textStart, i) });
          }
          let inner = src.slice(i + tickCount, found);
          if (inner.length >= 2 && inner.startsWith(" ") && inner.endsWith(" ") && inner.trim().length > 0) {
            inner = inner.slice(1, -1);
          }
          pushCodeOrKbd(inner);
          i = found + tickCount;
          textStart = i;
          continue;
        }
        i += tickCount;
        continue;
      }
      if (src.charCodeAt(i) === 42 && i + 1 < len && src.charCodeAt(i + 1) === 42) {
        const closeBold = src.indexOf("**", i + 2);
        if (closeBold > i + 2) {
          if (i > textStart) {
            tokens.push({ type: "text", value: src.slice(textStart, i) });
          }
          const boldSrc = src.slice(i + 2, closeBold);
          if (!boldSrc.includes("`")) {
            tokens.push({ type: "strong", value: boldSrc });
          } else {
            tokenizeBackticksLinear(boldSrc, "strong", pushCodeOrKbd, tokens);
          }
          i = closeBold + 2;
          textStart = i;
          continue;
        }
      }
      i++;
    }
    if (textStart < len) {
      tokens.push({ type: "text", value: src.slice(textStart) });
    }
    return tokens;
  }

  function sgClip(str, maxChars) {
    const s = String(str == null ? "" : str)
      .replace(/[\u{1F300}-\u{1FAFF}\u{26A0}\u{26A1}\u{26D4}\u{2705}\u{2728}\u{274C}\u{FE0F}]/gu, "")
      .replace(/\s{2,}/g, " ")
      .replace(/\(\s+/g, "(")
      .replace(/\s+\)/g, ")")
      .trim();
    if (s.length <= maxChars) return s;
    return s.slice(0, Math.max(1, maxChars - 1)).trimEnd() + "…";
  }

  function sgPalette(theme) {
    const isLight = theme === "light";
    return {
      isLight,
      bg: isLight ? "#f8fafc" : "#090e1a",
      card: isLight ? "#ffffff" : "#111827",
      cardAlt: isLight ? "#f1f5f9" : "#172133",
      bd: isLight ? "#cbd5e1" : "#25344d",
      bdSubtle: isLight ? "#e2e8f0" : "#1e293b",
      fg: isLight ? "#0f172a" : "#f8fafc",
      muted: isLight ? "#475569" : "#94a3b8",
      faint: isLight ? "#64748b" : "#64748b",
      red: isLight ? "#b91c1c" : "#f87171",
      emerald: isLight ? "#047857" : "#34d399",
      teal: isLight ? "#0f766e" : "#2dd4bf",
      fuchsia: isLight ? "#a21caf" : "#e879f9",
      cyan: isLight ? "#0284c7" : "#38bdf8",
      violet: isLight ? "#5b21b6" : "#a78bfa",
      indigo: isLight ? "#4338ca" : "#818cf8",
      copper: isLight ? "#c2410c" : "#fb923c",
      amber: isLight ? "#b45309" : "#fbbf24",
      rose: isLight ? "#be123c" : "#fb7185",
      font: "Inter, system-ui, -apple-system, sans-serif",
      mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    };
  }

  function sgAccent(p, tone) {
    return p[tone] || p.violet;
  }

  function renderStudioGuideBentoLogoSVG(guideId, theme) {
    const p = sgPalette(theme);
    const id = String(guideId || "pipeline").toLowerCase();
    const map = {
      "zotero-desk": { g1: "#cc2936", g2: "#991b1b", glyph: "z-hub", c1: p.red, c2: p.cyan, c3: p.emerald, label: "Zotero Desk" },
      "template-studio": { g1: "#e11d48", g2: "#7c3aed", glyph: "template", c1: p.rose, c2: p.violet, c3: p.emerald, label: "Template Studio" },
      "library-sentinel": { g1: "#14b8a6", g2: "#059669", glyph: "shield", c1: p.teal, c2: p.amber, c3: p.cyan, label: "Library Sentinel" },
      "taxonomy-notetaker": { g1: "#0d9488", g2: "#0284c7", glyph: "palette", c1: p.teal, c2: p.amber, c3: p.cyan, label: "Taxonomy Note-Taker" },
      "taxonomy-digest": { g1: "#0284c7", g2: "#4f46e5", glyph: "digest", c1: p.cyan, c2: p.indigo, c3: p.emerald, label: "Interactive Digest" },
      "nested-tag-tree": { g1: p.isLight ? "#7c3aed" : "#a78bfa", g2: "#0d9488", glyph: "split-tree", c1: p.violet, c2: p.cyan, c3: p.emerald, label: "Nested Tag Tree" },
      "qualitative-studio": { g1: p.isLight ? "#d946ef" : "#e879f9", g2: p.isLight ? "#86198f" : "#a21caf", glyph: "split-tree", c1: p.fuchsia, c2: p.cyan, c3: p.emerald, label: "Qualitative Studio" },
      "taxonomy-triage": { g1: "#0284c7", g2: "#2563eb", glyph: "doc-lines", c1: p.cyan, c2: p.amber, c3: p.emerald, label: "Taxonomy Triage" },
      "research-objectives": { g1: "#d97706", g2: "#0284c7", glyph: "target", c1: p.amber, c2: p.cyan, c3: p.emerald, label: "Research Objectives" },
      "command-center": { g1: "#0284c7", g2: "#6d28d9", glyph: "doc-lines", c1: p.cyan, c2: p.violet, c3: p.emerald, label: "Aporia Atelier Command" },
      "research-radar": { g1: "#0284c7", g2: "#0d9488", glyph: "radar", c1: p.teal, c2: p.cyan, c3: p.emerald, label: "Research Radar" },
      "taxonomy-constellation": { g1: "#7c3aed", g2: "#4338ca", glyph: "graph", c1: p.violet, c2: p.cyan, c3: p.amber, label: "Taxonomy Constellation" },
      "synthesis-matrix": { g1: "#7c3aed", g2: "#4f46e5", glyph: "matrix-gauge", c1: p.violet, c2: p.emerald, c3: p.cyan, label: "Synthesis Matrix" },
      "evidence-loom": { g1: "#ea580c", g2: "#b45309", glyph: "loom", c1: p.copper, c2: p.amber, c3: p.emerald, label: "Evidence Loom" },
      "citation-provenance": { g1: "#d97706", g2: "#b45309", glyph: "shield", c1: p.amber, c2: p.emerald, c3: p.cyan, label: "Citation Provenance" },
      "atelier-organon": { g1: "#6366f1", g2: "#7c3aed", glyph: "compass", c1: p.indigo, c2: p.violet, c3: p.emerald, label: "Atelier Organon" },
      "blueprint-studio": { g1: "#4338ca", g2: "#0d9488", glyph: "template", c1: p.indigo, c2: p.teal, c3: p.emerald, label: "Blueprint Studio" },
      "suite-doctor": { g1: "#059669", g2: "#4f46e5", glyph: "stethoscope", c1: p.emerald, c2: p.teal, c3: p.violet, label: "Organon Suite Doctor" },
      "vault-fleet-sync": { g1: "#8b5cf6", g2: "#5b21b6", glyph: "fleet-layers", c1: p.violet, c2: p.cyan, c3: p.emerald, label: "Vault Fleet Sync" },
    };
    const cfg = map[id] || { g1: "#6366f1", g2: "#7c3aed", glyph: "matrix", c1: p.indigo, c2: p.violet, c3: p.emerald, label: "Aporia Atelier" };
    const gid = `aa-sgl-${id.replace(/[^a-z0-9]/g, "")}-${p.isLight ? "l" : "d"}-${++_svgUid}`;
    const bg = p.isLight ? "#f8fafc" : "#0b101b";
    const stroke = p.isLight ? "#cbd5e1" : "#24324a";
    const cell = p.isLight ? "#ffffff" : "#111827";
    const ok = p.isLight ? "#059669" : "#34d399";
    if (cfg.glyph === "fleet-layers") {
      const hubTop = p.isLight ? "#8b5cf6" : "#a78bfa";
      const hubBottom = p.isLight ? "#5b21b6" : "#6d28d9";
      const beam = p.isLight ? "#7c3aed" : "#a78bfa";
      const tiles = [
        { x: 40, y: 5, color: p.isLight ? "#db2777" : "#ec4899" },
        { x: 56, y: 5, color: p.isLight ? "#0284c7" : "#38bdf8" },
        { x: 40, y: 25, color: p.isLight ? "#b45309" : "#f59e0b" },
        { x: 56, y: 25, color: p.isLight ? "#059669" : "#34d399" },
      ];
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="Vault Fleet Sync">`,
        `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${hubTop}"/><stop offset="100%" stop-color="${hubBottom}"/></linearGradient></defs>`,
        `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
        `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gid})"/>`,
        `<path d="M19 12.5 L28 17.5 L19 22.5 L10 17.5 Z" fill="#ffffff" opacity="0.95"/>`,
        `<path d="M10 22.5 L19 27.5 L28 22.5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>`,
        `<path d="M10 27.5 L19 32.5 L28 27.5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>`,
        `<path d="M33 17 C36.5 17 36.5 12.5 40 12.5 M33 29 C36.5 29 36.5 33.5 40 33.5" fill="none" stroke="${beam}" stroke-width="1.3" stroke-linecap="round" opacity="0.85"/>`,
        `<circle cx="36.5" cy="23" r="1.6" fill="${beam}"/>`,
        ...tiles.map((t) => `<rect x="${t.x}" y="${t.y}" width="15" height="16" rx="4" fill="${cell}" stroke="${t.color}" stroke-opacity="0.55"/><rect x="${t.x + 3}" y="${t.y + 3.5}" width="8" height="2.4" rx="1.2" fill="${t.color}"/><rect x="${t.x + 3}" y="${t.y + 8.5}" width="5.5" height="2" rx="1" fill="${p.muted}" opacity="0.6"/><circle cx="${t.x + 11}" cy="${t.y + 11.5}" r="2" fill="${ok}"/>`),
        `</svg>`,
      ].join("");
    }
    let hubGlyph = "";
    if (cfg.glyph === "z-hub") {
      hubGlyph = `<path d="M12.5 15.5 H25.5 L12.5 30.5 H25.5" fill="none" stroke="#ffffff" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12.5" cy="15.5" r="1.8" fill="#ffffff" opacity="0.92"/><circle cx="25.5" cy="30.5" r="1.8" fill="#ffffff" opacity="0.92"/>`;
    } else if (cfg.glyph === "shield") {
      hubGlyph = `<path d="M19 13 L27.5 16.2 V22.5 C27.5 27.8 23.9 31.4 19 33 C14.1 31.4 10.5 27.8 10.5 22.5 V16.2 Z" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linejoin="round"/><path d="M15 22.8 L17.8 25.6 L23.2 19.8" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (cfg.glyph === "palette") {
      const cols = ["#FFD400", "#F19837", "#FF6666", "#5FB236", "#38BDF8", "#C084FC", "#F472B6", "#CBD5E1", "#FFFFFF"];
      hubGlyph = cols.map((c, idx) => `<circle cx="${13 + (idx % 3) * 6}" cy="${16.5 + Math.floor(idx / 3) * 6.2}" r="2.15" fill="${c}"/>`).join("");
    } else if (cfg.glyph === "split-tree") {
      hubGlyph = `<circle cx="19" cy="16" r="3.4" fill="#ffffff" opacity="0.96"/><circle cx="13" cy="28" r="2.7" fill="#ffffff" opacity="0.92"/><circle cx="25" cy="28" r="2.7" fill="#ffffff" opacity="0.92"/><line x1="19" y1="19.4" x2="13" y2="25.3" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round"/><line x1="19" y1="19.4" x2="25" y2="25.3" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round"/>`;
    } else if (cfg.glyph === "doc-lines") {
      hubGlyph = `<rect x="12.5" y="12.5" width="13" height="21" rx="2.6" fill="none" stroke="#ffffff" stroke-width="1.75"/><line x1="15.5" y1="18" x2="22.5" y2="18" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round"/><line x1="15.5" y1="22.8" x2="20.8" y2="22.8" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round" opacity="0.86"/><line x1="15.5" y1="27.6" x2="22" y2="27.6" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round" opacity="0.72"/>`;
    } else if (cfg.glyph === "digest") {
      hubGlyph = `<path d="M11.5 14h15l-5.6 7.2v6.6l-3.8 2v-8.6z" fill="none" stroke="#ffffff" stroke-width="1.75" stroke-linejoin="round"/>`;
    } else if (cfg.glyph === "target" || cfg.glyph === "radar") {
      hubGlyph = `<circle cx="19" cy="23" r="8" fill="none" stroke="#ffffff" stroke-width="1.6"/><circle cx="19" cy="23" r="4.3" fill="none" stroke="#ffffff" stroke-width="1.5"/><circle cx="19" cy="23" r="1.7" fill="#ffffff"/>`;
    } else if (cfg.glyph === "graph") {
      hubGlyph = `<line x1="13.2" y1="28.5" x2="19" y2="15.5" stroke="#ffffff" stroke-width="1.6"/><line x1="19" y1="15.5" x2="24.8" y2="27.5" stroke="#ffffff" stroke-width="1.6"/><line x1="13.2" y1="28.5" x2="24.8" y2="27.5" stroke="#ffffff" stroke-width="1.35" stroke-dasharray="2.2 2"/><circle cx="19" cy="15.5" r="2.8" fill="#ffffff"/><circle cx="13.2" cy="28.5" r="2.5" fill="#ffffff"/><circle cx="24.8" cy="27.5" r="2.5" fill="#ffffff"/>`;
    } else if (cfg.glyph === "loom") {
      hubGlyph = `<path d="M11.5 17.5h15M11.5 23h15M11.5 28.5h15M14.8 14v18M19 14v18M23.2 14v18" fill="none" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round"/>`;
    } else if (cfg.glyph === "compass") {
      hubGlyph = `<circle cx="19" cy="23" r="8" fill="none" stroke="#ffffff" stroke-width="1.65"/><polygon points="22.8,19.2 20.4,24.4 15.2,26.8 17.6,21.6" fill="#ffffff"/>`;
    } else if (cfg.glyph === "stethoscope") {
      hubGlyph = `<circle cx="12.2" cy="14" r="1.25" fill="#ffffff"/><circle cx="19.4" cy="14" r="1.25" fill="#ffffff"/><path d="M12.4 14.4 V19.4 A3.4 3.4 0 0 0 19.2 19.4 V14.4" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/><path d="M15.8 22.8 V26.4 A4.4 4.4 0 0 0 24.6 26.4 V23.4" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/><circle cx="24.6" cy="20.4" r="2.9" fill="#ffffff" fill-opacity="0.2" stroke="#ffffff" stroke-width="1.6"/>`;
    } else if (cfg.glyph === "template") {
      hubGlyph = `<rect x="11.5" y="14" width="15" height="18" rx="2.4" fill="none" stroke="#ffffff" stroke-width="1.7"/><line x1="11.5" y1="19.4" x2="26.5" y2="19.4" stroke="#ffffff" stroke-width="1.45"/><line x1="16.5" y1="19.4" x2="16.5" y2="32" stroke="#ffffff" stroke-width="1.45"/>`;
    } else if (cfg.glyph === "matrix-gauge") {
      hubGlyph = `<rect x="10.5" y="12.5" width="17" height="21" rx="3" fill="none" stroke="#ffffff" stroke-width="1.65"/><line x1="10.5" y1="19.5" x2="27.5" y2="19.5" stroke="#ffffff" stroke-width="1.3" opacity="0.88"/><line x1="10.5" y1="26.5" x2="27.5" y2="26.5" stroke="#ffffff" stroke-width="1.3" opacity="0.88"/><line x1="17.5" y1="12.5" x2="17.5" y2="33.5" stroke="#ffffff" stroke-width="1.3" opacity="0.88"/><circle cx="22.5" cy="16" r="1.55" fill="#ffd400"/><circle cx="22.5" cy="23" r="1.55" fill="#34d399"/><circle cx="22.5" cy="30" r="1.55" fill="#f472b6"/>`;
    } else {
      hubGlyph = `<rect x="12" y="15" width="6" height="6" rx="1.4" fill="#ffffff"/><rect x="20" y="15" width="6" height="6" rx="1.4" fill="#ffffff" opacity="0.82"/><rect x="12" y="23.5" width="6" height="6" rx="1.4" fill="#ffffff" opacity="0.82"/><rect x="20" y="23.5" width="6" height="6" rx="1.4" fill="#ffffff"/>`;
    }
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="${escapeXml(cfg.label)}">`,
      `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${cfg.g1}"/><stop offset="100%" stop-color="${cfg.g2}"/></linearGradient></defs>`,
      `<rect x="0.5" y="0.5" width="75" height="45" rx="10" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
      `<rect x="5" y="5" width="28" height="36" rx="7" fill="url(#${gid})"/>`,
      hubGlyph,
      `<path d="M33 15.5 C36.5 15.5 36.5 10.5 40 10.5 M33 23 L40 23 M33 30.5 C36.5 30.5 36.5 35.5 40 35.5" fill="none" stroke="${cfg.c1}" stroke-width="1.2" stroke-linecap="round" opacity="0.82"/>`,
      `<circle cx="36.2" cy="23" r="1.35" fill="${cfg.c1}"/>`,
      `<rect x="40" y="5" width="31" height="10.5" rx="3.5" fill="${cell}" stroke="${cfg.c1}" stroke-opacity="0.58"/>`,
      `<circle cx="45.2" cy="10.25" r="2.1" fill="${cfg.c1}"/>`,
      `<rect x="49.8" y="9" width="16.5" height="2.5" rx="1.25" fill="${p.muted}" opacity="0.72"/>`,
      `<rect x="40" y="17.75" width="31" height="10.5" rx="3.5" fill="${cell}" stroke="${cfg.c2}" stroke-opacity="0.58"/>`,
      `<circle cx="45.2" cy="23" r="2.1" fill="${cfg.c2}"/>`,
      `<rect x="49.8" y="21.75" width="13.5" height="2.5" rx="1.25" fill="${p.muted}" opacity="0.68"/>`,
      `<rect x="40" y="30.5" width="31" height="10.5" rx="3.5" fill="${cell}" stroke="${cfg.c3}" stroke-opacity="0.58"/>`,
      `<circle cx="45.2" cy="35.75" r="2.1" fill="${cfg.c3}"/>`,
      `<rect x="49.8" y="34.5" width="15.5" height="2.5" rx="1.25" fill="${p.muted}" opacity="0.7"/>`,
      `</svg>`,
    ].join("");
  }

  function renderMcpArchitectureGuideSVG(theme) {
    const p = sgPalette(theme);
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 176" width="100%" role="img" aria-label="Vault Fleet Sync and Aporia Atelier MCP 35-Tool Architecture">`,
      `<rect x="1" y="1" width="758" height="174" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
      `<text x="18" y="23" font-family="${p.mono}" font-size="9.8" font-weight="800" letter-spacing="0.07em" fill="${p.teal}">L5 MULTI-VAULT FLEET MATRIX &amp; APORIA ATELIER MCP (35 TOOLS · 8 RESOURCES · 6 PROMPTS)</text>`,
      // Step 1: AI Clients
      `<g class="aa-sguide-svg-step" data-guide-step="1">`,
      `<rect x="18" y="34" width="166" height="126" rx="9" fill="${p.card}" stroke="${p.indigo}" stroke-width="1.4"/>`,
      `<text x="29" y="53" font-family="${p.font}" font-size="11" font-weight="700" fill="${p.fg}">1. External AI Clients</text>`,
      `<rect x="29" y="62" width="144" height="20" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
      `<text x="38" y="75.5" font-family="${p.mono}" font-size="9.2" font-weight="600" fill="${p.fg}">Antigravity · Claude</text>`,
      `<rect x="29" y="87" width="144" height="20" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
      `<text x="38" y="100.5" font-family="${p.mono}" font-size="9.2" font-weight="600" fill="${p.fg}">Gemini CLI · Codex</text>`,
      `<rect x="29" y="112" width="144" height="20" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
      `<text x="38" y="125.5" font-family="${p.mono}" font-size="9.2" font-weight="600" fill="${p.fg}">Cursor · Ollama MCP</text>`,
      `<text x="29" y="148" font-family="${p.font}" font-size="9.2" fill="${p.muted}">JSON-RPC stdio / loopback</text>`,
      `</g>`,
      `<line x1="186" y1="97" x2="212" y2="97" stroke="${p.indigo}" stroke-width="1.8"/><polygon points="214,97 207,93 207,101" fill="${p.indigo}"/>`,
      // Step 2: MCP Security & 35 Tools
      `<g class="aa-sguide-svg-step" data-guide-step="2">`,
      `<rect x="216" y="34" width="204" height="126" rx="9" fill="${p.card}" stroke="${p.violet}" stroke-width="1.5"/>`,
      `<text x="228" y="53" font-family="${p.font}" font-size="11" font-weight="700" fill="${p.fg}">2. aporia-atelier-mcp</text>`,
      `<text x="228" y="70" font-family="${p.font}" font-size="9.6" fill="${p.muted}">Python 3.10+ stdlib · 0 pip deps</text>`,
      `<rect x="228" y="78" width="180" height="22" rx="5" fill="${p.cardAlt}" stroke="${p.violet}"/>`,
      `<text x="318" y="92.5" text-anchor="middle" font-family="${p.mono}" font-size="9.2" font-weight="700" fill="${p.violet}">16 Zotero + 7 NLM + 12 Suite</text>`,
      `<rect x="228" y="105" width="180" height="22" rx="5" fill="${p.cardAlt}" stroke="${p.emerald}"/>`,
      `<text x="318" y="119.5" text-anchor="middle" font-family="${p.mono}" font-size="9" font-weight="700" fill="${p.emerald}">Fail-Closed IRB &amp; Key Scrub</text>`,
      `<text x="228" y="146" font-family="${p.mono}" font-size="8.8" fill="${p.muted}">aporia://suite/chronicle</text>`,
      `</g>`,
      `<line x1="422" y1="72" x2="450" y2="72" stroke="${p.cyan}" stroke-width="1.7"/><polygon points="452,72 445,68 445,76" fill="${p.cyan}"/>`,
      `<line x1="422" y1="126" x2="450" y2="126" stroke="${p.teal}" stroke-width="1.7"/><polygon points="452,126 445,122 445,130" fill="${p.teal}"/>`,
      // Step 3: Local Zotero + Obsidian Stores
      `<g class="aa-sguide-svg-step" data-guide-step="3">`,
      `<rect x="454" y="34" width="138" height="58" rx="8" fill="${p.card}" stroke="${p.cyan}" stroke-width="1.3"/>`,
      `<text x="464" y="52" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">3. Zotero 7–11</text>`,
      `<text x="464" y="67" font-family="${p.font}" font-size="9.2" fill="${p.muted}">:23119 + immutable</text>`,
      `<text x="464" y="80" font-family="${p.mono}" font-size="8.8" fill="${p.cyan}">RO zotero.sqlite</text>`,
      `</g>`,
      // Step 4: Vault Fleet Sync
      `<g class="aa-sguide-svg-step" data-guide-step="4">`,
      `<rect x="454" y="102" width="138" height="58" rx="8" fill="${p.card}" stroke="${p.teal}" stroke-width="1.3"/>`,
      `<text x="464" y="120" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">4. Vault Fleet Sync</text>`,
      `<text x="464" y="135" font-family="${p.font}" font-size="9.2" fill="${p.muted}">7 Suite Channels +</text>`,
      `<text x="464" y="148" font-family="${p.mono}" font-size="8.8" fill="${p.teal}">AES-256-GCM 0600</text>`,
      `<rect x="604" y="34" width="138" height="126" rx="9" fill="${p.cardAlt}" stroke="${p.emerald}" stroke-width="1.3"/>`,
      `<text x="615" y="53" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">Isolated Vaults</text>`,
      `<text x="615" y="71" font-family="${p.font}" font-size="9.1" fill="${p.muted}">• Chronicle Isolated</text>`,
      `<text x="615" y="87" font-family="${p.font}" font-size="9.1" fill="${p.muted}">• _IRB_Key Blocked</text>`,
      `<text x="615" y="103" font-family="${p.font}" font-size="9.1" fill="${p.muted}">• Secondary Vaults Safe</text>`,
      `<text x="615" y="119" font-family="${p.font}" font-size="9.1" fill="${p.muted}">• 1-Click Rollback</text>`,
      `<rect x="615" y="131" width="116" height="18" rx="9" fill="${p.card}" stroke="${p.emerald}"/>`,
      `<text x="673" y="143" text-anchor="middle" font-family="${p.mono}" font-size="8.6" font-weight="700" fill="${p.emerald}">100% Local Disk</text>`,
      `</g>`,
      `</svg>`,
    ].join("");
  }

  // ── 12 Composable Pure-Vector SVG Diagram Archetypes (760×182, 0 Emojis) ──

  function renderDiagramArchetype(diagram, theme) {
    const p = sgPalette(theme);
    const d = diagram && typeof diagram === "object" ? diagram : {};
    const arch = String(d.archetype || "four-step-flow");
    const hdrTone = sgAccent(p, d.tone || "violet");
    const hdr = escapeXml(sgClip(d.header || "STUDIO VISUAL ARCHITECTURE", 96));

    // Archetype 1: 4-Stage Horizontal Flow + Bottom Telemetry Ribbon
    if (arch === "four-step-flow") {
      const stages = Array.isArray(d.stages) ? d.stages.slice(0, 4) : [];
      const parts = [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
      ];
      const boxW = 169;
      const gap = 16;
      for (let i = 0; i < stages.length; i++) {
        const st = stages[i] || {};
        const x = 18 + i * (boxW + gap);
        const col = sgAccent(p, st.tone || "cyan");
        parts.push(
          `<g class="aa-sguide-svg-step" data-guide-step="${i + 1}">`,
          `<rect x="${x}" y="33" width="${boxW}" height="92" rx="8.5" fill="${p.card}" stroke="${col}" stroke-width="1.4"/>`,
          `<rect x="${x}" y="33" width="${boxW}" height="4" rx="2" fill="${col}"/>`,
          `<circle cx="${x + 17}" cy="50" r="8" fill="${col}" opacity="0.18"/>`,
          `<text x="${x + 17}" y="53.5" text-anchor="middle" font-family="${p.mono}" font-size="9.5" font-weight="800" fill="${col}">${i + 1}</text>`,
          `<text x="${x + 30}" y="53.5" font-family="${p.mono}" font-size="8.8" font-weight="800" fill="${col}">${escapeXml(sgClip(st.kicker || "", 19))}</text>`,
          `<text x="${x + 11}" y="73" font-family="${p.font}" font-size="11.2" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(st.title || "", 23))}</text>`,
          `<text x="${x + 11}" y="90" font-family="${p.font}" font-size="9.5" fill="${p.muted}">${escapeXml(sgClip(st.line1 || "", 27))}</text>`,
          `<text x="${x + 11}" y="105" font-family="${p.font}" font-size="9.5" fill="${p.muted}">${escapeXml(sgClip(st.line2 || "", 27))}</text>`,
          st.pill
            ? `<rect x="${x + 11}" y="110" width="${boxW - 22}" height="11" rx="5.5" fill="${col}" opacity="0.16"/><text x="${x + boxW / 2}" y="118.2" text-anchor="middle" font-family="${p.mono}" font-size="7.8" font-weight="700" fill="${col}">${escapeXml(sgClip(st.pill, 25))}</text>`
            : "",
          `</g>`
        );
        if (i < stages.length - 1) {
          const ax = x + boxW + 2;
          parts.push(
            `<line x1="${ax}" y1="79" x2="${ax + gap - 5}" y2="79" stroke="${col}" stroke-width="1.6"/>`,
            `<polygon points="${ax + gap - 3},79 ${ax + gap - 9},75.5 ${ax + gap - 9},82.5" fill="${col}"/>`
          );
        }
      }
      const pills = Array.isArray(d.footerPills) ? d.footerPills.slice(0, 4) : [];
      parts.push(`<rect x="18" y="135" width="724" height="35" rx="8" fill="${p.cardAlt}" stroke="${p.bd}"/>`);
      if (pills.length) {
        const pw = Math.floor(696 / pills.length) - 6;
        for (let i = 0; i < pills.length; i++) {
          const pl = pills[i];
          const px = 28 + i * (pw + 8);
          const pc = sgAccent(p, pl.tone || "violet");
          parts.push(
            `<rect x="${px}" y="142.5" width="${pw}" height="20" rx="10" fill="${p.card}" stroke="${pc}"/>`,
            `<text x="${px + pw / 2}" y="155.8" text-anchor="middle" font-family="${p.mono}" font-size="8.9" font-weight="700" fill="${pc}">${escapeXml(sgClip(pl.label || "", 26))}</text>`
          );
        }
      } else if (d.footerText) {
        parts.push(`<text x="380" y="156" text-anchor="middle" font-family="${p.font}" font-size="10" font-weight="600" fill="${p.fg}">${escapeXml(sgClip(d.footerText, 96))}</text>`);
      }
      parts.push(`</svg>`);
      return parts.join("");
    }

    // Archetype 2: 3-Pane Workspace & 5-State LED Loopback Conduit
    if (arch === "workspace-leds") {
      const leds = [
        { c: "#10b981", l: "Green: 2-Way" },
        { c: "#06b6d4", l: "Cyan: Syncing" },
        { c: "#eab308", l: "Yellow: Queued" },
        { c: "#64748b", l: "Gray: Offline" },
        { c: "#ef4444", l: "Red: Error Fix" },
      ];
      const parts = [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Pane 1: Collections Tree
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="33" width="152" height="96" rx="8" fill="${p.card}" stroke="${p.red}" stroke-width="1.4"/>`,
        `<text x="28" y="50" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">1. Collections Tree</text>`,
        `<text x="28" y="67" font-family="${p.mono}" font-size="8.9" fill="${p.red}">▾ My Library (18k)</text>`,
        `<text x="38" y="81" font-family="${p.mono}" font-size="8.6" fill="${p.fg}">▸ Ch.2 Theory</text>`,
        `<text x="38" y="95" font-family="${p.mono}" font-size="8.6" fill="${p.fg}">▸ Saved Searches</text>`,
        `<text x="28" y="111" font-family="${p.mono}" font-size="8.6" fill="${p.muted}">▸ Group Libraries</text>`,
        `</g>`,
        // Pane 2: Center Table + Suite Column
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="180" y="33" width="236" height="96" rx="8" fill="${p.card}" stroke="${p.cyan}" stroke-width="1.4"/>`,
        `<text x="192" y="50" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">2. Library Table &amp; Suite Tiers</text>`,
        `<rect x="192" y="59" width="212" height="19" rx="4" fill="${p.cardAlt}"/>`,
        `<text x="198" y="72" font-family="${p.mono}" font-size="8.6" fill="${p.fg}">Lim (2026) Provenance</text>`,
        `<rect x="332" y="62" width="32" height="13" rx="4" fill="${p.card}" stroke="${p.emerald}"/><text x="348" y="71.5" text-anchor="middle" font-family="${p.mono}" font-size="8" font-weight="700" fill="${p.emerald}">Full</text>`,
        `<rect x="368" y="62" width="28" height="13" rx="4" fill="${p.card}" stroke="${p.violet}"/><text x="382" y="71.5" text-anchor="middle" font-family="${p.mono}" font-size="8" font-weight="700" fill="${p.violet}">VB</text>`,
        `<rect x="192" y="83" width="212" height="19" rx="4" fill="${p.cardAlt}"/>`,
        `<text x="198" y="96" font-family="${p.mono}" font-size="8.6" fill="${p.fg}">Dolese (2026) Agency</text>`,
        `<rect x="332" y="86" width="34" height="13" rx="4" fill="${p.card}" stroke="${p.amber}"/><text x="349" y="95.5" text-anchor="middle" font-family="${p.mono}" font-size="8" font-weight="700" fill="${p.amber}">Skim</text>`,
        `<text x="192" y="118" font-family="${p.font}" font-size="8.9" fill="${p.muted}">Right-click parity with Zotero 7–11</text>`,
        `</g>`,
        // Pane 3: Inspector & Write Bridge
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="426" y="33" width="154" height="96" rx="8" fill="${p.card}" stroke="${p.violet}" stroke-width="1.4"/>`,
        `<text x="436" y="50" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">3. Item Inspector</text>`,
        `<text x="436" y="67" font-family="${p.font}" font-size="9" fill="${p.muted}">• Abstract &amp; Metadata</text>`,
        `<text x="436" y="82" font-family="${p.font}" font-size="9" fill="${p.muted}">• PDFs &amp; Visual Books</text>`,
        `<text x="436" y="97" font-family="${p.font}" font-size="9" fill="${p.muted}">• Synced Literature Note</text>`,
        `<text x="436" y="113" font-family="${p.mono}" font-size="8.4" fill="${p.violet}">0-Delta Fast Path ~45ms</text>`,
        `</g>`,
        // Pane 4: Localhost :23119 Bridge
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<rect x="590" y="33" width="152" height="96" rx="8" fill="${p.card}" stroke="${p.emerald}" stroke-width="1.5"/>`,
        `<text x="600" y="50" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">4. localhost:23119</text>`,
        `<rect x="600" y="59" width="132" height="20" rx="5" fill="${p.cardAlt}" stroke="${p.emerald}"/>`,
        `<text x="666" y="72.5" text-anchor="middle" font-family="${p.mono}" font-size="8.5" font-weight="700" fill="${p.emerald}">/api + /sync-write</text>`,
        `<text x="600" y="95" font-family="${p.font}" font-size="8.9" fill="${p.muted}">Self-healing lowercase</text>`,
        `<text x="600" y="108" font-family="${p.font}" font-size="8.9" fill="${p.muted}">#hex + 404 circuit guard</text>`,
        `<text x="600" y="121" font-family="${p.mono}" font-size="8.3" fill="${p.emerald}">Zero Cloud Key Needed</text>`,
        // Bottom 5-LED Bar
        `<rect x="18" y="137" width="724" height="33" rx="8" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
      ];
      for (let i = 0; i < leds.length; i++) {
        const lx = 34 + i * 141;
        parts.push(
          `<circle cx="${lx}" cy="153.5" r="5" fill="${leds[i].c}"/>`,
          `<circle cx="${lx}" cy="153.5" r="8" fill="none" stroke="${leds[i].c}" stroke-opacity="0.32"/>`,
          `<text x="${lx + 14}" y="157" font-family="${p.mono}" font-size="8.9" font-weight="700" fill="${p.fg}">${escapeXml(leds[i].l)}</text>`
        );
      }
      parts.push(`</g></svg>`);
      return parts.join("");
    }

    // Archetype 3: Dual-PDF Split & Exact-Rect Deep-Link Jump
    if (arch === "dual-pdf-deeplink") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: Primary PDF Reader + Hover Bar
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="222" height="134" rx="8" fill="${p.card}" stroke="${p.cyan}" stroke-width="1.4"/>`,
        `<text x="28" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">1. In-Tab PDF Reader (5 Themes)</text>`,
        `<rect x="30" y="59" width="144" height="18" rx="9" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        ["#FFD400", "#F19837", "#FF6666", "#5FB236", "#2EA8E5", "#9956BE", "#E56EEE"].map((c, idx) => `<circle cx="${42 + idx * 18}" cy="68" r="4.5" fill="${c}"/>`).join(""),
        `<rect x="30" y="84" width="196" height="14" rx="3" fill="#5FB236" fill-opacity="0.24"/>`,
        `<text x="35" y="94.5" font-family="${p.mono}" font-size="8.6" fill="${p.fg}">"Empirical provenance anchor..." [p.14]</text>`,
        `<line x1="30" y1="114" x2="216" y2="114" stroke="#2EA8E5" stroke-width="2.2"/>`,
        `<text x="30" y="110" font-family="${p.font}" font-size="8.8" fill="${p.muted}">Colored underline + Sticky Note</text>`,
        `<rect x="30" y="123" width="96" height="34" rx="4" fill="none" stroke="${p.amber}" stroke-dasharray="4 2" stroke-width="1.3"/>`,
        `<text x="38" y="143" font-family="${p.mono}" font-size="8.2" font-weight="700" fill="${p.amber}">Area Crop Fig.2</text>`,
        `<text x="136" y="143" font-family="${p.mono}" font-size="8.3" fill="${p.emerald}">Eye-Safe OLED</text>`,
        `</g>`,
        // Step 2: Dual-PDF Dialectical Split
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="254" y="34" width="214" height="134" rx="8" fill="${p.card}" stroke="${p.violet}" stroke-width="1.4"/>`,
        `<text x="264" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">2. Dual-PDF Dialectical Split</text>`,
        `<rect x="264" y="61" width="92" height="94" rx="5" fill="${p.cardAlt}" stroke="${p.cyan}"/>`,
        `<text x="271" y="76" font-family="${p.mono}" font-size="8.3" font-weight="700" fill="${p.cyan}">Paper A · p.14</text>`,
        `<rect x="271" y="84" width="78" height="10" rx="2" fill="#5FB236" fill-opacity="0.3"/>`,
        `<rect x="271" y="100" width="66" height="8" rx="2" fill="${p.bd}"/>`,
        `<rect x="366" y="61" width="92" height="94" rx="5" fill="${p.cardAlt}" stroke="${p.copper}"/>`,
        `<text x="373" y="76" font-family="${p.mono}" font-size="8.3" font-weight="700" fill="${p.copper}">Paper B · p.29</text>`,
        `<rect x="373" y="84" width="78" height="10" rx="2" fill="#FF6666" fill-opacity="0.3"/>`,
        `<rect x="373" y="100" width="66" height="8" rx="2" fill="${p.bd}"/>`,
        `<text x="361" y="138" text-anchor="middle" font-family="${p.mono}" font-size="10" font-weight="800" fill="${p.violet}">⇄</text>`,
        `</g>`,
        // Step 3 & 4: Drag Excerpt -> Note & Exact-Rect Jump Back
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="482" y="34" width="260" height="62" rx="8" fill="${p.card}" stroke="${p.emerald}" stroke-width="1.4"/>`,
        `<text x="493" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">3. Drag &amp; Drop Verbatim Quote</text>`,
        `<text x="493" y="68" font-family="${p.mono}" font-size="8.6" fill="${p.emerald}">&gt; [!tnt-4] Lim et al. (2026, p. 14)</text>`,
        `<text x="493" y="83" font-family="${p.mono}" font-size="8.4" fill="${p.muted}">zotero://open-pdf/...?page=14&amp;ann=K9</text>`,
        `</g>`,
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<rect x="482" y="106" width="260" height="62" rx="8" fill="${p.card}" stroke="${p.amber}" stroke-width="1.4"/>`,
        `<text x="493" y="123" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">4. Exact-Coordinate Jump Back</text>`,
        `<text x="493" y="140" font-family="${p.font}" font-size="9.2" fill="${p.muted}">Click link → scrolls to exact rect on page</text>`,
        `<text x="493" y="155" font-family="${p.mono}" font-size="8.5" fill="${p.amber}">Shift+Click → opens Zotero Desktop PDF</text>`,
        `</g>`,
        `<path d="M 228 91 C 340 20, 420 20, 480 62" fill="none" stroke="${p.emerald}" stroke-width="1.5" stroke-dasharray="4 3"/>`,
        `</svg>`,
      ].join("");
    }

    // Archetype 4: Surgical Anti-Overwrite Sync-Zone Cross-Section
    if (arch === "surgical-sync-zones") {
      const fenceStart = d.fenceStart || "<!-- TNT_SYNC_START -->";
      const fenceEnd = d.fenceEnd || "<!-- TNT_SYNC_END -->";
      const leftTitle = d.leftTitle || "1. YAML & Locked Key";
      const proseTitle = d.proseTitle || "2. Researcher Synthesis (100% Protected)";
      const zoneTitle = d.zoneTitle || "3. Surgical 2-Way Sync Zone";
      const rightTitle = d.rightTitle || "4. Pinned ^block-ids & Downstream";
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: YAML Frontmatter
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="174" height="134" rx="8" fill="${p.card}" stroke="${p.cyan}" stroke-width="1.4"/>`,
        `<text x="28" y="51" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(leftTitle, 23))}</text>`,
        `<text x="28" y="69" font-family="${p.mono}" font-size="8.6" fill="${p.cyan}">---</text>`,
        `<text x="28" y="83" font-family="${p.mono}" font-size="8.6" fill="${p.fg}">citekey: "@sato2024"</text>`,
        `<text x="28" y="97" font-family="${p.mono}" font-size="8.6" fill="${p.amber}">zotero-key: "8X92K1"</text>`,
        `<text x="28" y="111" font-family="${p.mono}" font-size="8.6" fill="${p.fg}">custom_status: "read"</text>`,
        `<text x="28" y="125" font-family="${p.mono}" font-size="8.6" fill="${p.cyan}">---</text>`,
        `<text x="28" y="148" font-family="${p.font}" font-size="8.9" fill="${p.muted}">Custom keys preserved</text>`,
        `</g>`,
        // Step 2 + 3: Center Document Cross-Section
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="206" y="34" width="332" height="54" rx="8" fill="${p.card}" stroke="${p.violet}" stroke-width="1.4"/>`,
        `<text x="218" y="51" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(proseTitle, 42))}</text>`,
        `<text x="218" y="68" font-family="${p.font}" font-size="9.2" fill="${p.muted}">Your manual reflections, headings, critiques, and links</text>`,
        `<text x="218" y="81" font-family="${p.font}" font-size="9.2" fill="${p.violet}">outside the fence are NEVER touched on re-sync.</text>`,
        `</g>`,
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="206" y="96" width="332" height="72" rx="8" fill="${p.cardAlt}" stroke="${p.emerald}" stroke-width="1.6"/>`,
        `<text x="218" y="112" font-family="${p.mono}" font-size="8.5" font-weight="700" fill="${p.emerald}">${escapeXml(sgClip(fenceStart, 42))}</text>`,
        `<text x="218" y="128" font-family="${p.font}" font-size="10.2" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(zoneTitle, 42))}</text>`,
        `<text x="218" y="143" font-family="${p.mono}" font-size="8.5" fill="${p.fg}">• 9-slot highlights + #subcode chips + ^ann-k9</text>`,
        `<text x="218" y="159" font-family="${p.mono}" font-size="8.5" font-weight="700" fill="${p.emerald}">${escapeXml(sgClip(fenceEnd, 42))}</text>`,
        `</g>`,
        // Step 4: Right Downstream Safety
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<rect x="552" y="34" width="190" height="134" rx="8" fill="${p.card}" stroke="${p.amber}" stroke-width="1.4"/>`,
        `<text x="563" y="51" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(rightTitle, 25))}</text>`,
        `<rect x="563" y="62" width="168" height="24" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        `<text x="571" y="77.5" font-family="${p.mono}" font-size="8.6" fill="${p.fg}">![[Note#^ann-k9]] intact</text>`,
        `<rect x="563" y="93" width="168" height="24" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        `<text x="571" y="108.5" font-family="${p.mono}" font-size="8.6" fill="${p.emerald}">Zotero data-tnt-sync-zone</text>`,
        `<text x="563" y="136" font-family="${p.font}" font-size="9" fill="${p.muted}">Evidence Loom &amp; Citation</text>`,
        `<text x="563" y="150" font-family="${p.font}" font-size="9" fill="${p.muted}">Provenance links never break</text>`,
        `</g>`,
        `</svg>`,
      ].join("");
    }

    // Archetype 5: 9-Slot 3-Mode Semantic Coding Bench & Edge Rail
    if (arch === "nine-slot-bench") {
      const slotHexes = ["#FFD400", "#F19837", "#FF6666", "#5FB236", "#2EA8E5", "#9956BE", "#E56EEE", "#7E8386", "#E2E8F0"];
      const dots = slotHexes
        .map((hex, i) => `<g><circle cx="${35 + i * 23}" cy="76" r="7.5" fill="${hex}" stroke="${i === 8 ? p.muted : hex}" stroke-width="1"/><text x="${35 + i * 23}" y="79" text-anchor="middle" font-family="${p.mono}" font-size="8" font-weight="800" fill="#0f172a">${i + 1}</text></g>`)
        .join("");
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: 9-Slot Chromatic Spine
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="234" height="134" rx="8.5" fill="${p.card}" stroke="${p.amber}" stroke-width="1.4"/>`,
        `<text x="29" y="52" font-family="${p.font}" font-size="10.8" font-weight="700" fill="${p.fg}">1. 9-Slot Chromatic Spine</text>`,
        dots,
        `<text x="29" y="103" font-family="${p.mono}" font-size="8.8" fill="${p.amber}">Alt+1..9 apply · Alt+0 clear</text>`,
        `<text x="29" y="121" font-family="${p.font}" font-size="9.2" fill="${p.muted}">1:1 synced across Note-Taker,</text>`,
        `<text x="29" y="135" font-family="${p.font}" font-size="9.2" fill="${p.muted}">Zotero Desk, Triage &amp; Graph.</text>`,
        `<rect x="29" y="144" width="212" height="16" rx="8" fill="${p.cardAlt}" stroke="${p.emerald}"/>`,
        `<text x="135" y="155" text-anchor="middle" font-family="${p.mono}" font-size="8.2" font-weight="700" fill="${p.emerald}">Zero Flower Glyphs · True Color</text>`,
        `</g>`,
        // Step 2: 3 Orthogonal Modes
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="264" y="34" width="168" height="134" rx="8.5" fill="${p.card}" stroke="${p.teal}" stroke-width="1.4"/>`,
        `<text x="275" y="52" font-family="${p.font}" font-size="10.8" font-weight="700" fill="${p.fg}">2. Three Modes (Alt+M)</text>`,
        `<rect x="275" y="62" width="146" height="26" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        `<text x="284" y="79" font-family="${p.font}" font-size="10" font-weight="700" fill="${p.cyan}">A  Colored Text Prose</text>`,
        `<rect x="275" y="94" width="146" height="26" rx="5" fill="#5FB236" fill-opacity="0.22" stroke="#5FB236"/>`,
        `<text x="284" y="111" font-family="${p.font}" font-size="10" font-weight="700" fill="${p.fg}">Mark  Semantic Highlight</text>`,
        `<rect x="275" y="126" width="146" height="26" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        `<text x="284" y="141" font-family="${p.font}" font-size="10" font-weight="700" fill="${p.fg}">U  Colored Underline</text>`,
        `<line x1="284" y1="146" x2="406" y2="146" stroke="${p.fuchsia}" stroke-width="2.2"/>`,
        `</g>`,
        // Step 3: Floating vs Docked Edge Rail
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="444" y="34" width="148" height="134" rx="8.5" fill="${p.card}" stroke="${p.violet}" stroke-width="1.4"/>`,
        `<text x="455" y="52" font-family="${p.font}" font-size="10.6" font-weight="700" fill="${p.fg}">3. Dockable Edge Rail</text>`,
        `<rect x="456" y="62" width="124" height="74" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        `<rect x="460" y="66" width="14" height="66" rx="4" fill="${p.card}" stroke="${p.violet}"/>`,
        [0, 1, 2, 3, 4].map((k) => `<circle cx="467" cy="${74 + k * 12}" r="3.2" fill="${slotHexes[k]}"/>`).join(""),
        `<text x="482" y="84" font-family="${p.font}" font-size="8.8" fill="${p.fg}">Floating Bar</text>`,
        `<text x="482" y="99" font-family="${p.font}" font-size="8.8" fill="${p.violet}">Left Edge Rail</text>`,
        `<text x="482" y="114" font-family="${p.font}" font-size="8.8" fill="${p.fg}">Right Edge Rail</text>`,
        `<text x="455" y="153" font-family="${p.mono}" font-size="8.3" fill="${p.muted}">Auto gutter padding</text>`,
        `</g>`,
        // Step 4: Sticky Painter & CIE76
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<rect x="604" y="34" width="138" height="134" rx="8.5" fill="${p.card}" stroke="${p.emerald}" stroke-width="1.4"/>`,
        `<text x="614" y="52" font-family="${p.font}" font-size="10.6" font-weight="700" fill="${p.fg}">4. Rapid Brushes</text>`,
        `<rect x="614" y="63" width="118" height="24" rx="5" fill="${p.cardAlt}" stroke="${p.emerald}"/>`,
        `<text x="673" y="78.5" text-anchor="middle" font-family="${p.mono}" font-size="8.6" font-weight="700" fill="${p.emerald}">Alt+Shift+R Sticky</text>`,
        `<rect x="614" y="94" width="118" height="24" rx="5" fill="${p.cardAlt}" stroke="${p.cyan}"/>`,
        `<text x="673" y="109.5" text-anchor="middle" font-family="${p.mono}" font-size="8.6" font-weight="700" fill="${p.cyan}">Alt+P Cursor Bar</text>`,
        `<text x="614" y="136" font-family="${p.font}" font-size="8.9" fill="${p.muted}">Continuous coding</text>`,
        `<text x="614" y="150" font-family="${p.font}" font-size="8.9" fill="${p.muted}">across PDFs &amp; Notes</text>`,
        `</g>`,
        `</svg>`,
      ].join("");
    }

    // Archetype 6: Collision-Free 6-Level Subcode Hierarchy Tree & Zing Strip
    if (arch === "subcode-hierarchy") {
      const exTag = d.exampleChip || "#theory/cognition/scaffolding";
      const pillBg = p.isLight ? "#ede9fe" : "#241944";
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: 6-Level Tree (generous 248px width so long hierarchical chips NEVER clip!)
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="256" height="134" rx="8.5" fill="${p.card}" stroke="${p.violet}" stroke-width="1.4"/>`,
        `<text x="29" y="52" font-family="${p.font}" font-size="10.8" font-weight="700" fill="${p.fg}">1. Inductive 6-Level Subcode Tree</text>`,
        `<path d="M36 66V116M36 82H52M36 100H52M52 100V116H68" fill="none" stroke="${p.violet}" stroke-width="1.5" stroke-linecap="round"/>`,
        `<text x="42" y="69" font-family="${p.mono}" font-size="9.1" font-weight="700" fill="${p.fg}">#theory (42)</text>`,
        `<text x="57" y="85" font-family="${p.mono}" font-size="8.9" fill="${p.fg}">/cognition (27)</text>`,
        `<text x="57" y="103" font-family="${p.mono}" font-size="8.9" fill="${p.muted}">/working-memory (15)</text>`,
        `<text x="73" y="119" font-family="${p.mono}" font-size="8.9" font-weight="700" fill="${p.violet}">/scaffolding (12)</text>`,
        `<rect x="28" y="132" width="236" height="24" rx="12" fill="${pillBg}" stroke="${p.violet}" stroke-width="1.1"/>`,
        `<text x="146" y="147.5" text-anchor="middle" font-family="${p.mono}" font-size="9.2" font-weight="700" fill="${p.violet}">${escapeXml(sgClip(exTag, 33))}</text>`,
        `</g>`,
        // Step 2: Slash & Colon Rollup / OR vs AND
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="286" y="34" width="154" height="134" rx="8.5" fill="${p.card}" stroke="${p.cyan}" stroke-width="1.4"/>`,
        `<text x="297" y="52" font-family="${p.font}" font-size="10.2" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.step2Title || "2. Macro × Micro", 24))}</text>`,
        `<text x="297" y="71" font-family="${p.font}" font-size="9.2" fill="${p.muted}">${escapeXml(sgClip(d.step2Line1 || "Slot 5 Blue Framework", 23))}</text>`,
        `<text x="297" y="86" font-family="${p.font}" font-size="9.2" fill="${p.muted}">${escapeXml(sgClip(d.step2Line2 || "+ nested #subcode chip", 23))}</text>`,
        `<rect x="297" y="98" width="132" height="24" rx="6" fill="${p.cardAlt}" stroke="${p.cyan}"/>`,
        `<text x="363" y="113.5" text-anchor="middle" font-family="${p.mono}" font-size="8.4" font-weight="700" fill="${p.cyan}">${escapeXml(sgClip(d.step2Pill || "/ and :: Normalized", 23))}</text>`,
        `<text x="297" y="142" font-family="${p.font}" font-size="8.9" fill="${p.muted}">${escapeXml(sgClip(d.step2Foot || "Auto-feeds L1.5 & L3", 23))}</text>`,
        `</g>`,
        // Step 3: Human-in-the-Loop Zing / Subtree Action
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="452" y="34" width="148" height="134" rx="8.5" fill="${p.card}" stroke="${p.fuchsia}" stroke-width="1.4"/>`,
        `<text x="463" y="52" font-family="${p.font}" font-size="10.2" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.step3Title || "3. AI Zing Strip", 22))}</text>`,
        `<text x="463" y="71" font-family="${p.font}" font-size="9.2" fill="${p.muted}">${escapeXml(sgClip(d.step3Line1 || "Select 60+ chars for", 22))}</text>`,
        `<text x="463" y="86" font-family="${p.font}" font-size="9.2" fill="${p.muted}">${escapeXml(sgClip(d.step3Line2 || "orthogonal [AI] spans", 22))}</text>`,
        `<rect x="463" y="98" width="126" height="24" rx="6" fill="${p.cardAlt}" stroke="${p.fuchsia}"/>`,
        `<text x="526" y="113.5" text-anchor="middle" font-family="${p.mono}" font-size="8.3" font-weight="700" fill="${p.fuchsia}">${escapeXml(sgClip(d.step3Pill || "Keep · Recolor · Undo", 23))}</text>`,
        `<text x="463" y="142" font-family="${p.font}" font-size="8.9" fill="${p.muted}">${escapeXml(sgClip(d.step3Foot || "data-tnt-ai=\"1\" layer", 22))}</text>`,
        `</g>`,
        // Step 4: Downstream / Dual-Open
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<rect x="612" y="34" width="130" height="134" rx="8.5" fill="${p.card}" stroke="${p.emerald}" stroke-width="1.4"/>`,
        `<text x="622" y="52" font-family="${p.font}" font-size="10.2" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.step4Title || "4. Live Sync", 18))}</text>`,
        `<text x="622" y="71" font-family="${p.font}" font-size="9.1" fill="${p.muted}">${escapeXml(sgClip(d.step4Line1 || "Zotero Tags +", 20))}</text>`,
        `<text x="622" y="86" font-family="${p.font}" font-size="9.1" fill="${p.muted}">${escapeXml(sgClip(d.step4Line2 || "Obsidian Chips", 20))}</text>`,
        `<rect x="622" y="98" width="110" height="24" rx="6" fill="${p.cardAlt}" stroke="${p.emerald}"/>`,
        `<text x="677" y="113.5" text-anchor="middle" font-family="${p.mono}" font-size="8.3" font-weight="700" fill="${p.emerald}">${escapeXml(sgClip(d.step4Pill || "NOTE + [⧉] Pop", 18))}</text>`,
        `<text x="622" y="142" font-family="${p.font}" font-size="8.9" fill="${p.muted}">${escapeXml(sgClip(d.step4Foot || "Zero double count", 20))}</text>`,
        `</g>`,
        `</svg>`,
      ].join("");
    }

    // Archetype 7: Before/After Diff, WCAG Contrast & Sankey Evolution
    if (arch === "diff-and-sankey") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: Dry-Run Before / After Diff Card
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="250" height="134" rx="8.5" fill="${p.card}" stroke="${p.cyan}" stroke-width="1.4"/>`,
        `<text x="29" y="52" font-family="${p.font}" font-size="10.8" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.diffTitle || "1. Dry-Run Preview Diff (<5ms)", 30))}</text>`,
        `<rect x="29" y="62" width="228" height="24" rx="5" fill="${p.rose}" fill-opacity="0.13" stroke="${p.rose}"/>`,
        `<text x="37" y="77.5" font-family="${p.mono}" font-size="8.6" fill="${p.rose}">- ${escapeXml(sgClip(d.beforeText || "#cognition/cue (18 hits)", 31))}</text>`,
        `<rect x="29" y="92" width="228" height="24" rx="5" fill="${p.emerald}" fill-opacity="0.14" stroke="${p.emerald}"/>`,
        `<text x="37" y="107.5" font-family="${p.mono}" font-size="8.6" fill="${p.emerald}">+ ${escapeXml(sgClip(d.afterText || "#theory/cognition/cue", 31))}</text>`,
        `<text x="29" y="136" font-family="${p.font}" font-size="9.1" fill="${p.muted}">${escapeXml(sgClip(d.diffFoot1 || "Skips YAML & fenced code blocks;", 34))}</text>`,
        `<text x="29" y="150" font-family="${p.font}" font-size="9.1" fill="${p.muted}">${escapeXml(sgClip(d.diffFoot2 || "Apply stays locked until previewed.", 34))}</text>`,
        `</g>`,
        // Step 2 & 3: Center Flow / Sankey or Contrast Matrix
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="280" y="34" width="236" height="134" rx="8.5" fill="${p.card}" stroke="${p.fuchsia}" stroke-width="1.4"/>`,
        `<text x="292" y="52" font-family="${p.font}" font-size="10.8" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.midTitle || "2. Cycle 1 → 2 → 3 Sankey Flow", 30))}</text>`,
        `<rect x="294" y="66" width="50" height="20" rx="4" fill="${p.cyan}" fill-opacity="0.22" stroke="${p.cyan}"/><text x="319" y="79" text-anchor="middle" font-family="${p.mono}" font-size="8.2" font-weight="700" fill="${p.cyan}">${escapeXml(sgClip(d.sLeft1 || "Open 14", 8))}</text>`,
        `<rect x="294" y="96" width="50" height="20" rx="4" fill="${p.amber}" fill-opacity="0.22" stroke="${p.amber}"/><text x="319" y="109" text-anchor="middle" font-family="${p.mono}" font-size="8.2" font-weight="700" fill="${p.amber}">${escapeXml(sgClip(d.sLeft2 || "Open 9", 8))}</text>`,
        `<path d="M344 76 C366 76, 366 91, 386 91" fill="none" stroke="${p.cyan}" stroke-width="5" stroke-opacity="0.38"/>`,
        `<path d="M344 106 C366 106, 366 94, 386 94" fill="none" stroke="${p.amber}" stroke-width="4" stroke-opacity="0.38"/>`,
        `<rect x="386" y="81" width="54" height="22" rx="4" fill="${p.fuchsia}" fill-opacity="0.22" stroke="${p.fuchsia}"/><text x="413" y="95" text-anchor="middle" font-family="${p.mono}" font-size="8.2" font-weight="700" fill="${p.fuchsia}">${escapeXml(sgClip(d.sMid || "Axial 23", 9))}</text>`,
        `<path d="M440 92 C452 92, 452 92, 462 92" fill="none" stroke="${p.emerald}" stroke-width="6" stroke-opacity="0.42"/>`,
        `<rect x="462" y="81" width="42" height="22" rx="4" fill="${p.emerald}" fill-opacity="0.22" stroke="${p.emerald}"/><text x="483" y="95" text-anchor="middle" font-family="${p.mono}" font-size="8.2" font-weight="700" fill="${p.emerald}">${escapeXml(sgClip(d.sRight || "Theme", 6))}</text>`,
        `<text x="292" y="140" font-family="${p.font}" font-size="9.1" fill="${p.muted}">${escapeXml(sgClip(d.midFoot1 || "Visualizes merges, splits & saturation", 35))}</text>`,
        `<text x="292" y="154" font-family="${p.mono}" font-size="8.5" fill="${p.fuchsia}">${escapeXml(sgClip(d.midFoot2 || "Exports pure-vector Sankey .svg", 34))}</text>`,
        `</g>`,
        // Step 3 & 4: Right Stacked Audit / Memo Cards
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="528" y="34" width="214" height="63" rx="8.5" fill="${p.card}" stroke="${p.violet}" stroke-width="1.4"/>`,
        `<text x="539" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.topRightTitle || "3. Analytical Memos Grid", 26))}</text>`,
        `<text x="539" y="67" font-family="${p.mono}" font-size="8.4" fill="${p.violet}">${escapeXml(sgClip(d.topRightCode || "qs_type: analytical-memo", 27))}</text>`,
        `<text x="539" y="82" font-family="${p.font}" font-size="8.9" fill="${p.muted}">${escapeXml(sgClip(d.topRightSub || "Linked to #codes & @citekeys", 29))}</text>`,
        `</g>`,
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<rect x="528" y="105" width="214" height="63" rx="8.5" fill="${p.card}" stroke="${p.emerald}" stroke-width="1.4"/>`,
        `<text x="539" y="122" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.botRightTitle || "4. Lincoln & Guba Audit Log", 26))}</text>`,
        `<text x="539" y="138" font-family="${p.mono}" font-size="8.4" fill="${p.emerald}">${escapeXml(sgClip(d.botRightCode || "Qualitative_Audit_Trail.md", 27))}</text>`,
        `<text x="539" y="153" font-family="${p.font}" font-size="8.9" fill="${p.muted}">${escapeXml(sgClip(d.botRightSub || "Timestamped rationale + undo", 29))}</text>`,
        `</g>`,
        `</svg>`,
      ].join("");
    }

    // Archetype 8: Audio/Video Waveform + Coded Cue Bands & Diarized Transcripts
    if (arch === "waveform-transcript") {
      const heights = [14, 26, 38, 20, 44, 34, 18, 40, 48, 28, 16, 36, 46, 30, 22, 42, 34, 18, 38, 26, 14, 32, 44, 24];
      const bars = heights
        .map((h, i) => {
          const bx = 34 + i * 11;
          const by = 86 - Math.floor(h / 2);
          const col = i >= 3 && i <= 9 ? "#e879f9" : i >= 12 && i <= 18 ? "#38bdf8" : p.muted;
          return `<rect x="${bx}" y="${by}" width="6.5" height="${h}" rx="2.5" fill="${col}" opacity="${col === p.muted ? "0.45" : "0.9"}"/>`;
        })
        .join("");
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: Waveform Scrubber + Coded Cue Bands
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="292" height="134" rx="8.5" fill="${p.card}" stroke="${p.fuchsia}" stroke-width="1.4"/>`,
        `<text x="29" y="51" font-family="${p.font}" font-size="10.6" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.waveTitle || "1. Synced HTML5 Waveform & Cue Bands", 35))}</text>`,
        bars,
        `<rect x="65" y="114" width="78" height="14" rx="4" fill="#e879f9" fill-opacity="0.22" stroke="#e879f9"/>`,
        `<text x="104" y="124" text-anchor="middle" font-family="${p.mono}" font-size="7.8" font-weight="700" fill="${p.fuchsia}">#epoche/shift</text>`,
        `<rect x="164" y="114" width="80" height="14" rx="4" fill="#38bdf8" fill-opacity="0.22" stroke="#38bdf8"/>`,
        `<text x="204" y="124" text-anchor="middle" font-family="${p.mono}" font-size="7.8" font-weight="700" fill="${p.cyan}">#provenance</text>`,
        `<text x="29" y="149" font-family="${p.mono}" font-size="8.6" fill="${p.muted}">${escapeXml(sgClip(d.waveFoot || "00:04:12 / 24:00 · Click band to seek", 37))}</text>`,
        `</g>`,
        // Step 2: Diarized Cue Stream
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="322" y="34" width="244" height="134" rx="8.5" fill="${p.card}" stroke="${p.cyan}" stroke-width="1.4"/>`,
        `<text x="333" y="51" font-family="${p.font}" font-size="10.6" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.cueTitle || "2. VTT / SRT / Whisper Diarization", 33))}</text>`,
        `<rect x="333" y="61" width="222" height="38" rx="5" fill="${p.cardAlt}" stroke="${p.fuchsia}"/>`,
        `<text x="340" y="75" font-family="${p.mono}" font-size="8.3" font-weight="700" fill="${p.fuchsia}">[00:04:12] Curator_01:</text>`,
        `<text x="340" y="89" font-family="${p.font}" font-size="8.8" fill="${p.fg}">"Provenance shifts how we look..."</text>`,
        `<rect x="333" y="105" width="222" height="38" rx="5" fill="${p.cardAlt}" stroke="${p.cyan}"/>`,
        `<text x="340" y="119" font-family="${p.mono}" font-size="8.3" font-weight="700" fill="${p.cyan}">[00:04:29] Collector_02:</text>`,
        `<text x="340" y="133" font-family="${p.font}" font-size="8.8" fill="${p.fg}">"Without custody logs, trust drops."</text>`,
        `<text x="333" y="157" font-family="${p.mono}" font-size="8.3" fill="${p.muted}">Non-duplicating 1-click cue tagger</text>`,
        `</g>`,
        // Step 3 & 4: Right Stacked Cards
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="578" y="34" width="164" height="63" rx="8.5" fill="${p.card}" stroke="${p.emerald}" stroke-width="1.4"/>`,
        `<text x="588" y="51" font-family="${p.font}" font-size="10.3" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.rTopTitle || "3. Plain .md Cues", 19))}</text>`,
        `<text x="588" y="67" font-family="${p.font}" font-size="8.8" fill="${p.muted}">${escapeXml(sgClip(d.rTopLine1 || "Converts VTT/SRT to", 21))}</text>`,
        `<text x="588" y="81" font-family="${p.mono}" font-size="8.3" fill="${p.emerald}">${escapeXml(sgClip(d.rTopLine2 || "timestamped .md notes", 21))}</text>`,
        `</g>`,
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<rect x="578" y="105" width="164" height="63" rx="8.5" fill="${p.card}" stroke="${p.amber}" stroke-width="1.4"/>`,
        `<text x="588" y="122" font-family="${p.font}" font-size="10.3" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.rBotTitle || "4. 24s Live Demo", 19))}</text>`,
        `<text x="588" y="138" font-family="${p.font}" font-size="8.8" fill="${p.muted}">${escapeXml(sgClip(d.rBotLine1 || "Zero-file Web Audio", 21))}</text>`,
        `<text x="588" y="152" font-family="${p.mono}" font-size="8.3" fill="${p.amber}">${escapeXml(sgClip(d.rBotLine2 || "practice interview", 21))}</text>`,
        `</g>`,
        `</svg>`,
      ].join("");
    }

    // Archetype 9: Chromatic Jaccard Heatmap + Theoretical Saturation Curve
    if (arch === "heatmap-saturation") {
      const cells = [];
      const vals = [
        [1.0, 0.62, 0.18, 0.44],
        [0.62, 1.0, 0.51, 0.29],
        [0.18, 0.51, 1.0, 0.73],
        [0.44, 0.29, 0.73, 1.0],
      ];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const v = vals[r][c];
          const fill = r === c ? p.bdSubtle : v > 0.6 ? "#c026d3" : v > 0.4 ? "#7c3aed" : "#0284c7";
          const op = r === c ? "0.5" : String(0.22 + v * 0.65);
          cells.push(
            `<rect x="${68 + c * 36}" y="${68 + r * 22}" width="32" height="18" rx="3" fill="${fill}" fill-opacity="${op}" stroke="${v === 0.73 ? p.amber : p.bd}" stroke-width="${v === 0.73 ? "1.6" : "0.7"}"/>`,
            `<text x="${84 + c * 36}" y="${80 + r * 22}" text-anchor="middle" font-family="${p.mono}" font-size="7.8" font-weight="700" fill="${p.fg}">${r === c ? "—" : v.toFixed(2)}</text>`
          );
        }
      }
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: Co-Occurrence Heatmap
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="224" height="134" rx="8.5" fill="${p.card}" stroke="${p.fuchsia}" stroke-width="1.4"/>`,
        `<text x="28" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.heatTitle || "1. Co-Occurrence Heatmap", 27))}</text>`,
        `<text x="32" y="80" font-family="${p.mono}" font-size="7.8" fill="${p.muted}">C1</text>`,
        `<text x="32" y="102" font-family="${p.mono}" font-size="7.8" fill="${p.muted}">C2</text>`,
        `<text x="32" y="124" font-family="${p.mono}" font-size="7.8" fill="${p.muted}">C3</text>`,
        `<text x="32" y="146" font-family="${p.mono}" font-size="7.8" fill="${p.muted}">C4</text>`,
        ...cells,
        `</g>`,
        // Step 2: Pair Drill-Down Inspector
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="254" y="34" width="218" height="134" rx="8.5" fill="${p.card}" stroke="${p.amber}" stroke-width="1.4"/>`,
        `<text x="265" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.pairTitle || "2. Pair Drill-Down Inspector", 28))}</text>`,
        `<text x="265" y="68" font-family="${p.mono}" font-size="8.5" font-weight="700" fill="${p.amber}">${escapeXml(sgClip(d.pairSub || "C3 × C4 (Jaccard 0.73 · 18 hits)", 31))}</text>`,
        `<rect x="265" y="77" width="196" height="34" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        `<text x="272" y="91" font-family="${p.font}" font-size="8.6" fill="${p.fg}">Interview_04.md · Line 88</text>`,
        `<text x="272" y="104" font-family="${p.mono}" font-size="8" fill="${p.cyan}">[NOTE] Open   [⧉] New Window</text>`,
        `<rect x="265" y="117" width="196" height="38" rx="5" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        `<text x="272" y="132" font-family="${p.font}" font-size="8.6" fill="${p.fg}">Scope: Segment vs. Document</text>`,
        `<text x="272" y="146" font-family="${p.mono}" font-size="8" fill="${p.muted}">Layout: Side-by-Side | Stacked</text>`,
        `</g>`,
        // Step 3 & 4: Theoretical Saturation Plateau Curve
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="484" y="34" width="258" height="134" rx="8.5" fill="${p.card}" stroke="${p.emerald}" stroke-width="1.4"/>`,
        `<text x="495" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.curveTitle || "3. Theoretical Saturation Curve", 31))}</text>`,
        `<line x1="506" y1="138" x2="722" y2="138" stroke="${p.bd}" stroke-width="1.2"/>`,
        `<line x1="506" y1="66" x2="506" y2="138" stroke="${p.bd}" stroke-width="1.2"/>`,
        `<line x1="506" y1="74" x2="722" y2="74" stroke="${p.emerald}" stroke-width="1" stroke-dasharray="4 3"/>`,
        `<path d="M 508 134 C 548 92, 596 77, 718 75" fill="none" stroke="${p.emerald}" stroke-width="2.4" stroke-linecap="round"/>`,
        `<circle cx="540" cy="108" r="3.2" fill="${p.emerald}"/><circle cx="585" cy="86" r="3.2" fill="${p.emerald}"/><circle cx="640" cy="77" r="3.2" fill="${p.emerald}"/><circle cx="702" cy="75.5" r="3.8" fill="${p.amber}"/>`,
        `<text x="615" y="69" font-family="${p.mono}" font-size="8.2" font-weight="700" fill="${p.emerald}">Plateau (&lt;5% new codes)</text>`,
        `</g>`,
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<text x="495" y="156" font-family="${p.mono}" font-size="8.3" fill="${p.muted}">${escapeXml(sgClip(d.curveFoot || "4. Guest-Bunce-Johnson · CSV + SVG export", 39))}</text>`,
        `</g>`,
        `</svg>`,
      ].join("");
    }

    // Archetype 10: Multi-Ring Epistemic Graph, UV Blacklight & Swanson Bridges
    if (arch === "epistemic-graph") {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: Multi-Ring Node Anatomy
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="218" height="134" rx="8.5" fill="${p.card}" stroke="${p.violet}" stroke-width="1.4"/>`,
        `<text x="29" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">1. Multi-Ring Paper Node</text>`,
        `<circle cx="76" cy="108" r="38" fill="none" stroke="${p.fuchsia}" stroke-width="1.6" stroke-dasharray="4 3"/>`,
        `<circle cx="76" cy="108" r="27" fill="none" stroke="#5FB236" stroke-width="6" stroke-dasharray="68 120"/>`,
        `<circle cx="76" cy="108" r="27" fill="none" stroke="#2EA8E5" stroke-width="6" stroke-dasharray="52 130" stroke-dashoffset="-70"/>`,
        `<circle cx="76" cy="108" r="27" fill="none" stroke="#E56EEE" stroke-width="6" stroke-dasharray="44 140" stroke-dashoffset="-124"/>`,
        `<circle cx="76" cy="108" r="19" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
        `<text x="76" y="112.5" text-anchor="middle" font-family="${p.font}" font-size="13" font-weight="800" fill="${p.amber}">★</text>`,
        `<text x="125" y="80" font-family="${p.font}" font-size="8.7" fill="${p.fg}">• 9-Slot Arcs</text>`,
        `<text x="125" y="96" font-family="${p.font}" font-size="8.7" fill="${p.fg}">• Atom Core Size</text>`,
        `<text x="125" y="112" font-family="${p.font}" font-size="8.7" fill="${p.amber}">• ★ Broker Star</text>`,
        `<text x="125" y="128" font-family="${p.font}" font-size="8.7" fill="${p.fuchsia}">• Maverick Halo</text>`,
        `<text x="125" y="144" font-family="${p.mono}" font-size="8.1" fill="${p.muted}">Louvain Clusters</text>`,
        `</g>`,
        // Step 2 & 3: UV Blacklight & Swanson A-B-C Structural Hole Canvas
        `<g class="aa-sguide-svg-step" data-guide-step="2">`,
        `<rect x="248" y="34" width="286" height="134" rx="8.5" fill="${p.card}" stroke="${p.amber}" stroke-width="1.4"/>`,
        `<text x="259" y="51" font-family="${p.font}" font-size="10.5" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.canvasTitle || "2. UV Blacklight (Shift) & Swanson Bridge", 39))}</text>`,
        // Dimmed routine citation lines
        `<line x1="286" y1="126" x2="352" y2="142" stroke="${p.muted}" stroke-opacity="0.18" stroke-width="1.2"/>`,
        `<line x1="428" y1="142" x2="496" y2="126" stroke="${p.muted}" stroke-opacity="0.18" stroke-width="1.2"/>`,
        // Glowing Swanson A -> B -> C + A..C structural hole
        `<path d="M 290 116 Q 391 52 492 116" fill="none" stroke="${p.amber}" stroke-width="2.2" stroke-dasharray="5 3"/>`,
        `<line x1="290" y1="116" x2="391" y2="86" stroke="#5FB236" stroke-width="1.8"/>`,
        `<line x1="391" y1="86" x2="492" y2="116" stroke="#E56EEE" stroke-width="1.8" stroke-dasharray="3 2"/>`,
        `<circle cx="290" cy="116" r="14" fill="${p.cardAlt}" stroke="${p.cyan}" stroke-width="2"/><text x="290" y="119.5" text-anchor="middle" font-family="${p.mono}" font-size="8.8" font-weight="800" fill="${p.cyan}">A</text>`,
        `<circle cx="391" cy="86" r="14" fill="${p.cardAlt}" stroke="${p.amber}" stroke-width="2"/><text x="391" y="89.5" text-anchor="middle" font-family="${p.mono}" font-size="8.8" font-weight="800" fill="${p.amber}">B</text>`,
        `<circle cx="492" cy="116" r="14" fill="${p.cardAlt}" stroke="${p.fuchsia}" stroke-width="2"/><text x="492" y="119.5" text-anchor="middle" font-family="${p.mono}" font-size="8.8" font-weight="800" fill="${p.fuchsia}">C</text>`,
        `<text x="391" y="153" text-anchor="middle" font-family="${p.mono}" font-size="8.3" font-weight="700" fill="${p.amber}">Uncited Silos A ↔ C Bridged via Pivot B (35ms)</text>`,
        `</g>`,
        // Step 3 & 4: Right Column Cards
        `<g class="aa-sguide-svg-step" data-guide-step="3">`,
        `<rect x="546" y="34" width="196" height="63" rx="8.5" fill="${p.card}" stroke="${p.emerald}" stroke-width="1.4"/>`,
        `<text x="557" y="51" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.gTopTitle || "3. Track A vs. Epoché B", 24))}</text>`,
        `<text x="557" y="67" font-family="${p.font}" font-size="8.9" fill="${p.muted}">${escapeXml(sgClip(d.gTopLine1 || "Objective-primed corona vs.", 27))}</text>`,
        `<text x="557" y="81" font-family="${p.mono}" font-size="8.3" fill="${p.emerald}">${escapeXml(sgClip(d.gTopLine2 || "bracketed blind-spot search", 27))}</text>`,
        `</g>`,
        `<g class="aa-sguide-svg-step" data-guide-step="4">`,
        `<rect x="546" y="105" width="196" height="63" rx="8.5" fill="${p.card}" stroke="${p.cyan}" stroke-width="1.4"/>`,
        `<text x="557" y="122" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.gBotTitle || "4. Reviewer #2 & Murals", 24))}</text>`,
        `<text x="557" y="138" font-family="${p.font}" font-size="8.9" fill="${p.muted}">${escapeXml(sgClip(d.gBotLine1 || "7-metric audit + 5-zone", 27))}</text>`,
        `<text x="557" y="152" font-family="${p.mono}" font-size="8.3" fill="${p.cyan}">${escapeXml(sgClip(d.gBotLine2 || "Excalidraw / SVG / .base", 27))}</text>`,
        `</g>`,
        `</svg>`,
      ].join("");
    }

    // Archetype 11: Semi-Circular Readiness / Hygiene / Integrity Gauge + Telemetry Bars
    if (arch === "gauge-meters") {
      const rawScore = d.score != null ? Number(d.score) : 88;
      const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0;
      const gaugeLbl = d.gaugeLabel || "READINESS";
      const theta = Math.PI * (1 - score / 100);
      const arcEndX = (127 + 70 * Math.cos(theta)).toFixed(1);
      const arcEndY = (128 - 70 * Math.sin(theta)).toFixed(1);
      const gaugeArc = score > 0
        ? `<path d="M 57 128 A 70 70 0 0 1 ${arcEndX} ${arcEndY}" fill="none" stroke="${p.emerald}" stroke-width="11" stroke-linecap="round"/>`
        : "";
      const bars = Array.isArray(d.bars) && d.bars.length
        ? d.bars.slice(0, 4)
        : [
            { label: "Author Diversity (N_eff >= 3.0)", val: "4.6 Lab-Balanced", pct: 0.86, tone: "emerald" },
            { label: "Confirming vs. Contrasting Stance", val: "68% / 32% Dialectical", pct: 0.78, tone: "cyan" },
            { label: "9-Slot Chromatic Span & Recency", val: "9/9 Slots · IQR 2021–2026", pct: 0.94, tone: "violet" },
            { label: "Retraction & Locator Gate (L4)", val: "0 Retracted · 100% Paged", pct: 1.0, tone: "amber" },
          ];
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
        `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
        `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
        // Step 1: Semi-Circular Gauge
        `<g class="aa-sguide-svg-step" data-guide-step="1">`,
        `<rect x="18" y="34" width="218" height="134" rx="8.5" fill="${p.card}" stroke="${hdrTone}" stroke-width="1.4"/>`,
        `<path d="M 57 128 A 70 70 0 0 1 197 128" fill="none" stroke="${p.bd}" stroke-width="11" stroke-linecap="round"/>`,
        gaugeArc,
        `<text x="127" y="110" text-anchor="middle" font-family="${p.mono}" font-size="24" font-weight="800" fill="${p.fg}">${score}</text>`,
        `<text x="127" y="128" text-anchor="middle" font-family="${p.mono}" font-size="8.8" font-weight="800" letter-spacing="0.08em" fill="${p.emerald}">${escapeXml(sgClip(gaugeLbl, 18))}</text>`,
        `<text x="127" y="153" text-anchor="middle" font-family="${p.font}" font-size="9.1" fill="${p.muted}">${escapeXml(sgClip(d.gaugeSub || "0–100 Composite Telemetry", 26))}</text>`,
        `</g>`,
        // Steps 2–4: Telemetry Metric Bars
        `<rect x="248" y="34" width="494" height="134" rx="8.5" fill="${p.card}" stroke="${p.bd}"/>`,
        ...bars.map((b, idx) => {
          const by = 46 + idx * 30;
          const bc = sgAccent(p, b.tone || "emerald");
          const stepIdx = Math.min(4, idx + 2);
          const w = Math.max(24, Math.round(462 * Math.min(1, Math.max(0.1, b.pct || 0.8))));
          return [
            `<g class="aa-sguide-svg-step" data-guide-step="${stepIdx}">`,
            `<text x="264" y="${by + 10}" font-family="${p.font}" font-size="9.6" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(b.label, 38))}</text>`,
            `<text x="726" y="${by + 10}" text-anchor="end" font-family="${p.mono}" font-size="8.8" font-weight="700" fill="${bc}">${escapeXml(sgClip(b.val, 28))}</text>`,
            `<rect x="264" y="${by + 15}" width="462" height="7" rx="3.5" fill="${p.cardAlt}"/>`,
            `<rect x="264" y="${by + 15}" width="${w}" height="7" rx="3.5" fill="${bc}"/>`,
            `</g>`,
          ].join("");
        }),
        `</svg>`,
      ].join("");
    }

    // Archetype 12: 5-Format / 5-Column Studio Deck (Evidence Loom Compiler, Fleet Matrix, Organon Routing)
    const cols = Array.isArray(d.columns) ? d.columns.slice(0, 5) : [];
    const n = Math.max(1, cols.length);
    const gap = 10;
    const colW = Math.floor((724 - gap * (n - 1)) / n);
    const deckParts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 182" width="100%" role="img" aria-label="${hdr}">`,
      `<rect x="1" y="1" width="758" height="180" rx="11" fill="${p.bg}" stroke="${p.bd}"/>`,
      `<text x="18" y="23" font-family="${p.mono}" font-size="9.6" font-weight="800" letter-spacing="0.07em" fill="${hdrTone}">${hdr}</text>`,
    ];
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i] || {};
      const x = 18 + i * (colW + gap);
      const col = sgAccent(p, c.tone || "cyan");
      const stepNum = Math.min(4, i + 1);
      const maxCh = Math.max(14, Math.floor(colW / 6.3));
      deckParts.push(
        `<g class="aa-sguide-svg-step" data-guide-step="${stepNum}">`,
        `<rect x="${x}" y="34" width="${colW}" height="96" rx="8" fill="${p.card}" stroke="${col}" stroke-width="1.35"/>`,
        `<rect x="${x + 10}" y="44" width="${Math.min(colW - 20, 68)}" height="16" rx="4" fill="${col}" fill-opacity="0.18"/>`,
        `<text x="${x + 10 + Math.min(colW - 20, 68) / 2}" y="55" text-anchor="middle" font-family="${p.mono}" font-size="8.5" font-weight="800" fill="${col}">${escapeXml(sgClip(c.badge || `STEP ${i + 1}`, 10))}</text>`,
        `<text x="${x + 10}" y="76" font-family="${p.font}" font-size="10.4" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(c.title || "", maxCh))}</text>`,
        `<text x="${x + 10}" y="93" font-family="${p.font}" font-size="9" fill="${p.muted}">${escapeXml(sgClip(c.line1 || "", maxCh + 2))}</text>`,
        `<text x="${x + 10}" y="108" font-family="${p.font}" font-size="9" fill="${p.muted}">${escapeXml(sgClip(c.line2 || "", maxCh + 2))}</text>`,
        c.foot ? `<text x="${x + 10}" y="122" font-family="${p.mono}" font-size="8.1" font-weight="700" fill="${col}">${escapeXml(sgClip(c.foot, maxCh + 1))}</text>` : "",
        `</g>`
      );
    }
    deckParts.push(
      `<rect x="18" y="139" width="724" height="31" rx="8" fill="${p.cardAlt}" stroke="${p.bd}"/>`,
      `<text x="380" y="158.5" text-anchor="middle" font-family="${p.mono}" font-size="9.1" font-weight="700" fill="${p.fg}">${escapeXml(sgClip(d.footerText || "100% Pure-JS Local Execution · Zero Vendor Lock-In · Study Chronicle Integrated", 92))}</text>`,
      `</svg>`
    );
    return deckParts.join("");
  }

  const _sharedStudioGuideFactories = (function () {
    if (typeof Zotero !== "undefined" && Zotero && typeof Zotero === "object") {
      try {
        Zotero.__aporiaStudioGuideFactories = Zotero.__aporiaStudioGuideFactories || Object.create(null);
        if (typeof globalThis !== "undefined" && globalThis) {
          globalThis.__aporiaStudioGuideFactories = Zotero.__aporiaStudioGuideFactories;
        }
        return Zotero.__aporiaStudioGuideFactories;
      } catch (_) {}
    }
    if (typeof globalThis !== "undefined" && globalThis) {
      globalThis.__aporiaStudioGuideFactories =
        globalThis.__aporiaStudioGuideFactories || Object.create(null);
      return globalThis.__aporiaStudioGuideFactories;
    }
    if (typeof window !== "undefined" && window && typeof window === "object") {
      window.__aporiaStudioGuideFactories = window.__aporiaStudioGuideFactories || Object.create(null);
      return window.__aporiaStudioGuideFactories;
    }
    return Object.create(null);
  })();

  const _GUIDE_STAGE_FALLBACK = {
    "zotero-desk": { stageId: "l0", title: "Zotero Desk — Visual Studio Guide" },
    "template-studio": { stageId: "l0", title: "Visual Import Template Studio — Guide" },
    "library-sentinel": { stageId: "l0", title: "Library Sentinel — Literature Discovery & Hygiene Guide" },
    "taxonomy-notetaker": { stageId: "l1", title: "Taxonomy Note-Taker — Coding Studio Guide" },
    "taxonomy-digest": { stageId: "l1", title: "Interactive Taxonomy Digest — Guide" },
    "nested-tag-tree": { stageId: "l1", title: "Nested Tag Tree Explorer — Guide" },
    "qualitative-studio": { stageId: "l15", title: "Qualitative Studio — CAQDAS Guide" },
    "research-radar": { stageId: "l2", title: "Research Radar — Inspector Guide" },
    "taxonomy-constellation": { stageId: "l3", title: "Taxonomy Constellation — Synthesis Guide" },
    "synthesis-matrix": { stageId: "l3", title: "Synthesis Matrix — 5-Lens Evidence Table Guide" },
    "evidence-loom": { stageId: "l35", title: "Evidence Loom — Manuscript Weaver Guide" },
    "citation-provenance": { stageId: "l4", title: "Citation Provenance — Auditor Guide" },
    "atelier-organon": { stageId: "l5", title: "Atelier Organon — Workbench Guide" },
    "blueprint-studio": { stageId: "l5", title: "Blueprint Studio — Slash Pack Guide" },
    "suite-doctor": { stageId: "l5", title: "Organon Suite Doctor — Diagnostics Guide" },
    "vault-fleet-sync": { stageId: "l5", title: "Vault Fleet Sync — Multi-Vault Guide" },
  };

  function _buildFallbackStudioGuideSpec(id) {
    const meta = _GUIDE_STAGE_FALLBACK[id] || { stageId: "l2", title: "Aporia Atelier — Studio Guide" };
    const st = getPipelineStageById(meta.stageId) || PIPELINE_STAGES[0];
    return {
      id,
      stageId: st.id,
      pluginIdObsidian: st.obsidianPluginId || "",
      title: meta.title,
      subtitle: st.tagline,
      methodsNote: st.methodsNote || "",
      tabs: [
        {
          id: "overview",
          aliases: ["anatomy"],
          label: "1 · Stage Overview",
          dotDark: st.colorDark,
          dotLight: st.colorLight,
          kicker: st.shortLabel + " · " + st.stageName.toUpperCase(),
          badge: "On-Demand Guide",
          title: st.stageName,
          summary: st.doesHere,
          diagram: {
            archetype: "four-step-flow",
            tone: "violet",
            header: st.shortLabel + " — " + st.stageName.toUpperCase(),
            stages: [
              { kicker: "INPUTS", title: "Receives From", line1: sgClip(st.receivesFrom, 26), line2: "Local plain files", pill: st.layerCode, tone: "cyan" },
              { kicker: "CORE", title: st.obsidianPluginName || st.zoteroPluginName, line1: sgClip(st.tagline, 26), line2: "Offline-first core", pill: "MIT Open", tone: "violet" },
              { kicker: "HANDOFF", title: "Feeds Next Stage", line1: sgClip(st.handsOffTo, 26), line2: "Clean YAML & MD", pill: "Zero Lock-In", tone: "emerald" },
              { kicker: "PIPELINE", title: "Full L0 → L5 Map", line1: "Click Pipeline Guide", line2: "below for all stages", pill: "11 Stages", tone: "amber" },
            ],
          },
          cards: (st.workflows || []).map((w, idx) => ({
            step: idx + 1,
            tag: st.shortLabel,
            heading: "Workflow " + (idx + 1),
            tone: idx === 0 ? "cyan" : idx === 1 ? "violet" : "emerald",
            bullets: [w],
          })),
          tip: "Install or enable " + (st.obsidianPluginName || st.zoteroPluginName) + " to unlock its full multi-tab interactive Visual Studio Guide.",
        },
      ],
    };
  }

  const STUDIO_GUIDE_CATALOG = {};
  function _defineLazyStudioGuide(id, factoryFn) {
    if (typeof factoryFn === "function") {
      _sharedStudioGuideFactories[id] = factoryFn;
    }
    let cached = null;
    let cachedFn = null;
    Object.defineProperty(STUDIO_GUIDE_CATALOG, id, {
      enumerable: true,
      configurable: true,
      get: function () {
        const fn = _sharedStudioGuideFactories[id] || (typeof factoryFn === "function" ? factoryFn : null);
        if (typeof fn === "function") {
          if (cached && cachedFn === fn) return cached;
          cachedFn = fn;
          cached = fn();
          return cached;
        }
        return _buildFallbackStudioGuideSpec(id);
      },
    });
  }

  _defineLazyStudioGuide(
    "zotero-desk",
    typeof __AA_STRIP_GUIDE_ZOTERO_DESK__ === "undefined"
      ? function () {
          return {
      id: "zotero-desk",
      stageId: "l0",
      pluginIdObsidian: "taxonomy-zotero-sync",
      title: "Zotero Desk — 5-Tab Visual Library, Reader, UV Skim & 2-Way Sync Guide",
      subtitle: "Zero-cloud local Zotero 7–11 bridge (:23119 cross-host Obsidian ⇄ Zotero session, 📌 Follow-Up & aporia-uv-lens.json sync), 5-tab Avionics bar (Library, Search & Loupe, Dual-PDF, E-Ink, Migration), Zotero Desktop 2-Document ⚖️ Dual-PDF parity, 📊 PRISMA 2020 Flow Diagram SVG Lightbox, 🕳️ Missing From Collection co-citation ranker, 📂 Screen .ris / .bib / .nbib sandbox, Split PDF / ⧉ Pop-Out PDF & [↗ Web | ⧉] Article Browsers, and Template Studio.",
      methodsNote: "Bibliographic metadata, PDF attachments, and citekey records were synchronized locally between Zotero 7–11 and Obsidian Markdown notes using surgical sync-zone delimiters and audited for APA 7 title hygiene prior to coding.",
      tabs: [
        {
          id: "library-sync",
          aliases: ["anatomy", "overview"],
          label: "1 · 3-Pane Library & 5-State Sync",
          dotDark: "#f87171",
          dotLight: "#b91c1c",
          kicker: "TAB 1 · LOCAL API (:23119) · WRITE BRIDGE · 5-STATE TRAFFIC LIGHTS",
          badge: "Zero Cloud Lock-In",
          title: "3-Pane Zotero Library, Reading Tiers & Self-Healing 2-Way Sync",
          summary: "Browse Personal and Group Zotero 7–11 libraries, nested collections, Saved Searches, and Trash directly inside Obsidian over localhost:23119 with zero Zotero Web API key required.",
          diagram: { archetype: "workspace-leds", tone: "red", header: "3-PANE ZOTERO LIBRARY × LOCALHOST:23119 WRITE BRIDGE × 5-STATE LED TELEMETRY" },
          cards: [
            {
              step: 1,
              tag: "Left & Right",
              heading: "Collections (`N items · M Lib.`), Inspector & `Apps ▾` Floating Dock",
              tone: "red",
              bullets: [
                "Switch seamlessly across Personal Library, Group Libraries, Saved Searches, Duplicate Items, Unfiled Items, Retracted Items, and Trash in the unified `COLLECTIONS` header (right-click for `+ New Collection`, `+ New Subcollection`, `Rename`, `Delete`, or `Copy Collection Bibliography`); click or hover `Apps ▾` for the floating `L0 → L5` companion bar.",
                "The right-sidebar `ZOTERO INSPECTOR` (alongside the emerald Shield sidebar launcher for **Library Sentinel**) houses a **`4-Lamp` Source Readiness Annunciator** (`LIT NOTE`, `PDF FILE`, `HIGHLIGHT`, `DOI`), portable 4-channel **`UV Skim` Optical Lens** abstract highlighting, a collapsible **`Literature Discovery`** section (`🎯 Study Seeds`, `🔗 Cited By`, `📚 References`, `Open in Library Sentinel ↗`), a 2-deck Quick-Launch Keypad (`Copy Cite`), inline `✎` bibliographic `Info` / `Creators` / `Abstract` editing, `+ Standalone Note`, a 10-segment + `5-LED` Provenance drawer, and 4-key Annotation cards."
              ]
            },
            {
              step: 2,
              tag: "Center Table",
              heading: "`+ Add / 🪄` Intake, Stacked `24px` Check/Twisty & Quick-Copy",
              tone: "cyan",
              bullets: [
                "Click **`+ Add / 🪄`** beside the scoped search bar (`Title, Creator, Year` / `All Fields & Tags` / `Everything`) to add items by DOI / ISBN / PMID / arXiv, import BibTeX / RIS / CSL-JSON, or create manual records over the zero-API-key Local `:23119` Write Bridge.",
                "Right-click or press `Ctrl/Cmd+Shift+C` (`Ctrl/Cmd+Shift+A` for in-text) to copy APA 7, Chicago, MLA 9, IEEE, BibTeX, RIS, or CSL-JSON references, drag rows onto Collections or `1–9` Colored Tags, and multi-select rows for **Taxonomy Triage**."
              ]
            },
            {
              step: 3,
              tag: "0-Delta Engine",
              heading: "45s Heartbeat & ~45ms Zero-Delta Fast Path",
              tone: "violet",
              bullets: [
                "Compares Zotero's `Last-Modified-Version` cursor before fetching collections or rewriting indexes (`~1,365ms → ~45ms` on quiet polls).",
                "Enable Zotero Local API in Zotero (`Edit → Settings → Advanced → Allow other applications to communicate with Zotero`)."
              ]
            },
            {
              step: 4,
              tag: "5-State LEDs",
              heading: "Self-Healing Write Bridge & Error Inspector",
              tone: "emerald",
              bullets: [
                "Bottom Status Bar (`● Zotero :23119`) and header Sync pill distinguish **Green** (`2-Way`), **Cyan** (`Syncing…`), **Yellow** (`Queued`), **Gray** (`Offline`), and **Red** (`Error`).",
                "Auto-normalizes lowercase `#rrggbb` colors & `sortIndex`, relocates cross-library `404`s, and surfaces an **Error & Pending Queue Inspector** inside Sync Settings."
              ]
            }
          ],
          tip: "Right-click the Sync pill or bottom Status Bar item anytime for 1-click Reconnect / Test Zotero API, Force Full Resync, or PII-scrubbed escalation to Organon Suite Doctor (F4)."
        },
        {
          id: "pdf-reader",
          aliases: ["reader"],
          label: "2 · PDF Reader & Dual-PDF",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 2 · IN-TAB PDF.JS READER · DUAL-PDF SPLIT · EXACT-RECT BACK-LINKS",
          badge: "Eye-Safe Dark / OLED",
          title: "9-Slot In-Tab PDF Coding, Dialectical Dual-PDF & Deep-Link Jump Back",
          summary: "Read, highlight, underline, area-crop figures, and compare two conflicting papers side-by-side in 5 eye-safe paper themes — every highlight writes back to Zotero 7–11 automatically.",
          diagram: { archetype: "dual-pdf-deeplink", tone: "cyan", header: "IN-TAB 9-SLOT PDF CODING · DUAL-PDF DIALECTICAL SPLIT · EXACT-COORDINATE BACK-LINKS" },
          cards: [
            {
              step: 1,
              tag: "PDF & UV Skim",
              heading: "9-Slot Coding, 4-Channel `UV Skim` Lens & `6px` Radar Tick Rail",
              tone: "cyan",
              bullets: [
                "Select PDF text and press `Alt+1..9` (or use the hover selection bar for semantic highlights, colored underlines, sticky notes, figure crops, **`🧭 Discover`**, **`🔎 Chase`**, or **`📚 Harvest Refs`**).",
                "Toggle the portable 4-channel **`UV Skim` Optical Lens** (`Query/Seed`, `Active Study`, `Methods & N=`, `IMRaD Landmarks`, `🎨 Colors` 8-swatch studio, `+ Term` chips in `aporia-uv-lens.json`) for fluorescent letter-only skimming with a **`6px` right-edge Radar Tick Rail** + `‹ / ›` hit jumper across 5 eye-safe `Aa` paper themes (`Auto`, `Snow`, `Sepia`, `Dark`, `OLED Black`)."
              ]
            },
            {
              step: 2,
              tag: "Split & Browser",
              heading: "`⚖️ Dual-PDF` (Obsidian & Zotero), `Split PDF`, `⧉ Pop-Out PDF` & `[↗ Web | ⧉]`",
              tone: "violet",
              bullets: [
                "Open **Dual-PDF** in Obsidian (or Zotero Desktop's matching 2-Document **`⚖️ Dual-PDF`** Side-by-Side Comparison Stage) to compare conflicting papers side-by-side, pair **`Split PDF`** directly beside `Citation & Bibliography Chaser`, or float **`⧉ Pop-Out PDF`** onto a second monitor.",
                "Click joined **`[↗ Web | ⧉]`** or **`[🏛️ Library Proxy | ⧉]`** to open publisher pages directly inside an in-app Obsidian Article Browser Window (preserving university SSO sessions) and emit paired verbatim quote cards."
              ]
            },
            {
              step: 3,
              tag: "Drag & Cite",
              heading: "Drag Verbatim Excerpts Straight Into Notes",
              tone: "emerald",
              bullets: [
                "Drag any PDF selection or annotation card into an open Markdown note to insert a formatted `[!tnt-1..9]` callout or citation block with its `^block-id`.",
                "Printed page offsets (e.g., journal page `382` vs. PDF page `4`) are preserved automatically."
              ]
            },
            {
              step: 4,
              tag: "Deep Links",
              heading: "Exact-Rect Page Jump & Zotero Desktop Handoff",
              tone: "amber",
              bullets: [
                "Clicking any `zotero://open-pdf/...` or Vault PDF link inside Obsidian scrolls directly to the exact vertical `rect` coordinate on the page.",
                "Hold `Shift+Click` on any PDF link when you prefer opening that exact annotation inside Zotero Desktop's native Reader."
              ]
            }
          ],
          tip: "New to Zotero Desk? Click 'Try Sandbox PDF' below to practice Alt+1..9 highlighting, hover re-slotting, area crops, and OLED paper themes on an offline 2-page CC-BY 4.0 paper."
        },
        {
          id: "templates-sync",
          aliases: ["templates"],
          label: "3 · Template Studio & Sync Zones",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · VISUAL IMPORT TEMPLATES · SURGICAL ANTI-OVERWRITE SYNC ZONES",
          badge: "Prose Never Overwritten",
          title: "Visual Import Template Studio & Surgical Anti-Overwrite Sync Fences",
          summary: "Customize Literature Note YAML frontmatter, citation styles, section blocks, and highlight formats with live real-paper preview — while keeping your own synthesis prose 100% protected.",
          diagram: { archetype: "surgical-sync-zones", tone: "violet", header: "LITERATURE NOTE ANATOMY: PROTECTED RESEARCHER PROSE × SURGICAL 2-WAY SYNC ZONES" },
          cards: [
            {
              step: 1,
              tag: "Presets & YAML",
              heading: "4 Built-In Presets, Item-Type Match & Locked Key",
              tone: "cyan",
              bullets: [
                "Start from *Aporia Atelier Suite*, *Academic Literature Note*, *ZotLit Classic*, or *Synthesis Matrix*, and bind custom templates per Zotero item type.",
                "Locked `zotero-key` frontmatter guarantees rock-solid 2-way identity even if you rename or move notes."
              ]
            },
            {
              step: 2,
              tag: "Protected Prose",
              heading: "Write Freely Outside Sync Markers",
              tone: "violet",
              bullets: [
                "Everything you write outside `<!-- TNT_SYNC_START -->` and `<!-- TNT_SYNC_END -->` — synthesis headings, advisor memos, and links — is untouched on re-sync.",
                "Zotero child notes enforce the mirror `<div data-tnt-sync-zone=\"1\">` fence so edits on either side merge cleanly."
              ]
            },
            {
              step: 3,
              tag: "3 Modes",
              heading: "Highlight Output Modes & Live Paper Preview",
              tone: "emerald",
              bullets: [
                "Choose **Note-Taker Native** (`<mark data-taxonomy=\"slot-N\">`), **Zotero HTML**, or **Plain `==MD==`** and inspect live Source vs. Rendered output against real library papers.",
                "Prefer keeping Literature Notes strictly local in Obsidian? Toggle *Sync Literature Notes back to Zotero* to `Link Only` or `Off` in Settings."
              ]
            },
            {
              step: 4,
              tag: "Provenance",
              heading: "Pinned ^block-ids for Loom & Provenance",
              tone: "amber",
              bullets: [
                "Keep `^block-id` anchors enabled on the Annotations block so transclusions (`![[Note#^ann]]`) in **Evidence Loom** (`L3.5`) and **Citation Provenance** (`L4`) stay permanent across re-syncs.",
                "Export or import `tzs-import-templates-v1` JSON bundles (or sync across vaults via **Vault Fleet Sync**)."
              ]
            }
          ],
          tip: "Click 'Open Template Studio' in the footer below (or click the '?' icon inside Template Studio itself) to customize section ordering, {{filename}} tokens, and custom .md escape-hatch templates."
        },
        {
          id: "eink-search",
          aliases: ["recipes"],
          label: "4 · E-Ink Snap & Search Loupe",
          dotDark: "#2dd4bf",
          dotLight: "#0f766e",
          kicker: "TAB 4 · CIE76 LAB PERCEPTUAL E-INK SNAP · <50MS ANNOTATION SEARCH LOUPE",
          badge: "<50ms Faceted Search",
          title: "Tablet / E-Ink Highlight Color Snapping & Instant Annotation Search",
          summary: "Normalize external Boox, reMarkable, GoodNotes, and iPad PDF highlight hexes into your 9-slot taxonomy in CIE76 Lab perceptual color space, then query thousands of annotations in <50ms.",
          diagram: {
            archetype: "four-step-flow",
            tone: "teal",
            header: "EXTERNAL TABLET / E-INK PDFS → CIE76 LAB SNAP → 9-SLOT TAXONOMY → <50MS FACETED LOUPE",
            stages: [
              { kicker: "TABLET PDF", title: "Boox · iPad · Kobo", line1: "Arbitrary third-party", line2: "RGB highlight hexes", pill: "E-Ink Import Tab", tone: "amber" },
              { kicker: "CIE76 DELTA-E", title: "Perceptual Lab Snap", line1: "Maps each hex to nearest", line2: "enabled 9-slot category", pill: "Lowercase #rrggbb", tone: "teal" },
              { kicker: "DRY-RUN PREVIEW", title: "Non-Destructive Sync", line1: "Preview slot mappings", line2: "before updating Zotero", pill: "Preserves Comments", tone: "violet" },
              { kicker: "<50MS LOUPE", title: "Multi-Facet Search", line1: "Filter by slot, #tag,", line2: "author, year, or phrase", pill: "Enter / Shift+Enter", tone: "cyan" },
            ],
            footerPills: [
              { label: "Enter → Jump to PDF Rect", tone: "cyan" },
              { label: "Shift+Enter → Open Note", tone: "violet" },
              { label: "Ctrl+Enter → Insert Quote", tone: "emerald" },
            ],
          },
          cards: [
            {
              step: 1,
              tag: "E-Ink",
              heading: "Read on Tablets, Synthesize in Aporia Atelier",
              tone: "amber",
              bullets: [
                "Annotate PDFs offline on Onyx Boox, reMarkable, iPad PDF Expert, or Zotero iOS/Android without worrying about exact hex codes.",
                "Open the **E-Ink** workspace tab to scan incoming non-standard highlight colors across any collection or item using custom Wayland-safe Avionics selectors."
              ]
            },
            {
              step: 2,
              tag: "CIE76 Lab",
              heading: "Perceptually Accurate Slot Mapping",
              tone: "teal",
              bullets: [
                "Uses CIE76 $L^*a^*b^*$ perceptual distance (rather than naive RGB math) so warm golds, corals, mints, and violets snap to your active 9-slot palette accurately.",
                "Strictly emits Zotero 7–11 compliant lowercase `#rrggbb` hex values over the Write Bridge."
              ]
            },
            {
              step: 3,
              tag: "Dry-Run Guard",
              heading: "Preview Before Updating Zotero or Markdown",
              tone: "violet",
              bullets: [
                "Review every proposed color remapping and override any slot assignment manually before committing changes.",
                "Existing annotation comments, `#subcode` tags, and page coordinates remain untouched."
              ]
            },
            {
              step: 4,
              tag: "Search Loupe",
              heading: "Sub-50ms Faceted Annotation Search Shortcuts",
              tone: "cyan",
              bullets: [
                "Query across your entire indexed library by phrase, 9-slot color swatch, `#tag`, collection, or author-year.",
                "Press `Enter` to open the exact PDF rect, `Shift+Enter` to open the Literature Note, or `Ctrl+Enter` to insert a verbatim quote at your editor cursor."
              ]
            }
          ],
          tip: "Click 'Open Annotation Search' in the footer below to test <50ms multi-facet filtering across every synced Zotero highlight and child note."
        },
        {
          id: "sentinel-hygiene",
          aliases: ["sentinel", "hygiene", "frontier", "living-frontier", "chaser"],
          label: "5 · Literature Discovery & Sentinel",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 5 · LIBRARY SENTINEL WORKSPACE · OPENALEX & SNOWBALLING · CITATION CHASER · HYGIENE",
          badge: "Shared sentinel-core.js",
          title: "Companion Library Sentinel: PRISMA 2020 SVG, Missing Co-Citations, .ris/.bib Sandbox & Hygiene",
          summary: "Launch the standalone 3-tab Library Sentinel workspace (synced live across Obsidian ⇄ Zotero over `:23119`) to record Namable Research Sessions (`● SESSION: <Name> ▾` + **`📊 PRISMA 2020 Flow Diagram`** SVG Lightbox + 5-section `[📄 Report | ⧉]` + `▶ Triage Session (N)`), rank **`🕳️ Missing From Collection`** co-citations (`Cited by K/N`), pre-screen **`📂 Screen .ris / .bib / .nbib`** files at `$0.00` with embedded-abstract `UV Skim`, chase references across 6 engines + OpenAIRE, manage the persistent `📌 Follow-Up` Queue, and run deep Library Hygiene.",
          diagram: {
            archetype: "gauge-meters",
            tone: "emerald",
            header: "LIBRARY SENTINEL: PRISMA 2020 SVG + CO-CITATION GAPS + .RIS/.BIB SANDBOX + HYGIENE",
            score: 96,
            gaugeLabel: "HYGIENE SCORE",
            gaugeSub: "1:1 :23119 Cross-Host Sync",
            bars: [
              { label: "Namable Sessions (● SESSION ▾), 📊 PRISMA 2020 SVG & ▶ Triage Session (N)", val: "Slate · Light · Paper", pct: 0.97, tone: "cyan" },
              { label: "🕳️ Missing From Collection (Cited by K/N) & 📂 Screen .ris/.bib/.nbib", val: "$0.00 UV Pre-Screen", pct: 0.95, tone: "emerald" },
              { label: "6-Engine Chaser + OpenAIRE + :23119 Session / 📌 Follow-Up / UV Sync", val: "$0 Live PDF Arrival", pct: 0.94, tone: "violet" },
              { label: "Hygiene: Broken-Link Relinker, Scanned-PDF OCR & Fuzzy/Auto-Tag Cleaner", val: "Dry-Run Safe", pct: 1.0, tone: "amber" },
            ],
          },
          cards: [
            {
              step: 1,
              tag: "PRISMA & Gaps",
              heading: "`● SESSION ▾`, `📊 PRISMA 2020 Flow Diagram`, `🕳️ Missing From Collection` & `.ris/.bib` Sandbox",
              tone: "cyan",
              bullets: [
                "Open **Library Sentinel** (`1 · OpenAlex & Snowballing`) to run **Search OpenAlex**, **`🎯 Study Seeds`**, **`🔗 Cited By` / `📚 References`**, **`🕳️ Missing From Collection`** Co-Citation Frequency Ranker (`Cited by K/N`), or **`📂 Screen .ris / .bib / .nbib`** Pre-Import Screening Sandbox (`$0.00` duplicate check + embedded-abstract `UV Skim`).",
                "Open the **`📊 PRISMA 2020 Flow Diagram`** SVG Lightbox (`Slate | Light | Paper` themes; `.svg`, `2× .png`, `.md`, and `🎁 Share Kit` exports), record 4-reason **`✕ Skip`** exclusions, export 5-section **`[📄 Report | ⧉]`** notes, or click **`▶ Triage Session (N)`**."
              ]
            },
            {
              step: 2,
              tag: "6-Engine & :23119",
              heading: "6-Engine Citation Chaser, `Split PDF` & `:23119` Cross-Host Session / Follow-Up Sync",
              tone: "emerald",
              bullets: [
                "Pair **`Split PDF`** (or **`⧉ Pop-Out PDF`** / Zotero **`⚖️ Dual-PDF`**) directly beside `2 · Citation & Bibliography Chaser` (`🧭 Discover` · `🔎 Chase Selection` · `📚 Harvest Refs`), verifying unowned references across a **6-engine fallback + OpenAIRE OA waterfall**.",
                "Active Discovery Sessions, **`📌 Follow-Up`** items (`🔒 Needs PDF`, `📕 Book / ILL`, `🔎 Verify`, `⏳ Skim Later`), and **`aporia-uv-lens.json`** sync live between Obsidian and Zotero over `:23119`, with `$0.00` PDF arrival detection (`✓ PDF Now in Library`), **`[🏛️ Library Proxy | ⧉]`** SSO Browsers, and **`📋 Copy ILL Request`**."
              ]
            },
            {
              step: 3,
              tag: "Deep Hygiene",
              heading: "Broken Linked-File Relinker, Scanned-PDF `ocrmypdf`/Vision Pre-Flight & Fuzzy/Auto-Tag Cleaner",
              tone: "violet",
              bullets: [
                "Audit `My Library` or any 3-Mode Personal/Shared collection scope 100% offline (`$0.00`) in `3 · Library Hygiene` across APA 7 title casing, 5-server preprint upgrades, **Broken Linked-File Dry-Run Relinker**, **Scanned/No-Text PDF `ocrmypdf`/Vision Pre-Flight**, **Fuzzy Tag & Publisher Auto-Tag (`type=1`) Bulk Cleaner**, missing PDFs, duplicates, and opaque publisher filenames (`1-s2.0-*`)."
              ]
            },
            {
              step: 4,
              tag: "Chronicle Watch",
              heading: "Automatic Study Chronicle Cohort Staleness Watch",
              tone: "amber",
              bullets: [
                "Monitors your active Study Chronicle cohort across 6 regressions: retractions, preprints, missing PDFs/DOIs, APA 7 title drift, `#tag` collisions, and newly added un-triaged study items (`Auto` / `On` / `Off`)."
              ]
            }
          ],
          tip: "Click the emerald Shield icon in the Suite Companion Dock (or run 'Zotero Desk: Open Library Sentinel — Literature Discovery & Hygiene') to open the 3-tab Library Sentinel main-pane workspace or dock its gateway card in Obsidian's right sidebar."
        },
        {
          id: "migration-shortcuts",
          aliases: ["syntax", "shortcuts", "migration"],
          label: "6 · Migration & Shortcuts",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 6 · ZOTLIT / ZOTFLOW PASSIVE 1-CLICK MIGRATION · KEYBOARD SHORTCUTS",
          badge: "Zero Live Coupling",
          title: "Non-Destructive ZotLit / ZotFlow Migration & Reference Cheat-Sheet",
          summary: "Migrate existing ZotLit or ZotFlow vaults safely in 3 previewed steps — even when those legacy plugins are disabled — without losing a single ^BLOCKID anchor or manual paragraph.",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "3-STEP PASSIVE MIGRATION FROM ZOTLIT / ZOTFLOW + KEYBOARD & URI REFERENCE",
            stages: [
              { kicker: "STEP 1 · SCAN", title: "Read-Only Disk Audit", line1: "Reads disabled data.json", line2: "& ZF_NOTE_BEG markers", pill: "0 Bytes Modified", tone: "cyan" },
              { kicker: "STEP 2 · PATHS", title: "Import Folder Rules", line1: "Adopts literature folder", line2: "& Zotero storage paths", pill: "1-Click Settings Copy", tone: "violet" },
              { kicker: "STEP 3 · WRAP", title: "Safe Sync-Zone Wrap", line1: "Wraps blocks in TNT_SYNC", line2: "& heals #hex callouts", pill: "^BLOCKIDs Preserved", tone: "emerald" },
              { kicker: "LIVE 2-WAY", title: "Ready for L1 -> L5", line1: "Full 9-slot coding &", line2: "Provenance verification", pill: "Rollback Safe", tone: "amber" },
            ],
            footerText: "Shortcuts: Alt+1..9 Code PDF · Enter Jump PDF · Shift+Enter Open Note · Ctrl+Enter Insert Quote · F4 Suite Doctor",
          },
          cards: [
            {
              step: 1,
              tag: "Step 1 Scan",
              heading: "Zero-Coupling Read-Only Legacy Scan",
              tone: "cyan",
              bullets: [
                "Reads `obsidian-zotlit` / `zotflow` `data.json` directly from `.obsidian/plugins/` even if those plugins are disabled or uninstalled.",
                "Audits `<!-- ZF_NOTE_BEG_... -->`, `[!zotflow-highlight-#hex]`, and `data-annotation` markers without modifying a single byte."
              ]
            },
            {
              step: 2,
              tag: "Step 2 & 3",
              heading: "Previewed Sync-Zone Wrapping & ^BLOCKID Protection",
              tone: "emerald",
              bullets: [
                "Imports your literature folder and Zotero storage paths in one click, then shows a dry-run preview modal before wrapping legacy annotation zones in `<!-- TNT_SYNC_START/END -->`.",
                "Normalizes `#hex` callout headers (`[!zotflow-highlight-#ffd400]`), keeps `## Annotations` / `### *.pdf` structure, and preserves every `^BLOCKID` transclusion."
              ]
            },
            {
              step: 3,
              tag: "Reader Keys",
              heading: "Essential PDF Reader & Table Shortcuts",
              tone: "violet",
              bullets: [
                "`Alt+1..9` apply 9-slot PDF highlight · Hover any highlight to re-slot color or convert between Highlight and Underline · Click `Aa` for OLED/Sepia paper themes.",
                "`Click` PDF link in note → exact in-tab rect jump · `Shift+Click` PDF link → open in Zotero Desktop Reader."
              ]
            },
            {
              step: 4,
              tag: "Troubleshooting",
              heading: "Loopback Hygiene & F4 Organon Suite Doctor",
              tone: "amber",
              bullets: [
                "Uses `http://localhost:23119` (configurable `localPort`) with exponential offline backoff (`45s → 300s`) when Zotero Desktop is closed.",
                "Press `F4` anywhere to run `$0.00` live `:23119` / `404` / pending-queue diagnostics or clear unmatched deleted items in 1 click."
              ]
            }
          ],
          tip: "Pipeline Handoff: L0 Zotero Desk feeds clean, sync-fenced Literature Notes and PDFs directly into L1 Taxonomy Note-Taker, L1.5 Qualitative Studio, and L2 Taxonomy Triage."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "template-studio",
    typeof __AA_STRIP_GUIDE_TEMPLATE_STUDIO__ === "undefined"
      ? function () {
          return {
      id: "template-studio",
      stageId: "l0",
      pluginIdObsidian: "taxonomy-zotero-sync",
      title: "Visual Import Template Studio — Architecture & Sync Zones Guide",
      subtitle: "Design item-type Literature Note templates visually with live real-paper previews, locked Zotero identity keys, pinned ^block-ids, and surgical anti-overwrite sync fences.",
      tabs: [
        {
          id: "presets-modes",
          aliases: ["anatomy", "overview"],
          label: "1 · Presets & Highlight Modes",
          dotDark: "#f87171",
          dotLight: "#b91c1c",
          kicker: "TAB 1 · 4 STARTER PRESETS · ITEM-TYPE AUTO-MATCH · 3 HIGHLIGHT FORMATS",
          badge: "tzs-import-templates-v1",
          title: "Starter Presets, Zotero Item-Type Routing & Highlight Modes",
          summary: "Pick from 4 scholarly presets, clone custom variants for books, articles, or statutes, and choose how Zotero PDF/note highlights render into Obsidian Markdown.",
          diagram: {
            archetype: "four-step-flow",
            tone: "red",
            header: "4 BUILT-IN PRESETS → AUTO-MATCH ZOTERO ITEM TYPES → 3 HIGHLIGHT OUTPUT MODES → JSON BUNDLE",
            stages: [
              { kicker: "4 PRESETS", title: "Clone & Customize", line1: "Aporia Suite · Academic", line2: "ZotLit Classic · Matrix", pill: "+ New / Duplicate", tone: "red" },
              { kicker: "AUTO-MATCH", title: "Item-Type Routing", line1: "Journal · Book · Thesis", line2: "Conference · Report", pill: "Empty = Match Any", tone: "violet" },
              { kicker: "3 FORMATS", title: "Highlight Fidelity", line1: "Note-Taker <mark> · HTML", line2: "or Plain ==Markdown==", pill: "Live Paper Preview", tone: "cyan" },
              { kicker: "FLEET JSON", title: "Export & Share", line1: "Portable JSON bundle", line2: "synced via Fleet Sync", pill: "Reset Preset Safe", tone: "emerald" },
            ],
            footerText: "Tip: 'Note-Taker Native' preserves all 9 semantic color slots + #subcode chips across L1, L1.5, L2, and L3.",
          },
          cards: [
            {
              step: 1,
              tag: "Starter Presets",
              heading: "4 Curated Built-In Presets + Safe Overrides",
              tone: "red",
              bullets: [
                "Switch instantly across **Aporia Atelier Suite**, **Academic Literature Note**, **ZotLit Classic**, and **Synthesis Matrix** using the top Starter Presets bar.",
                "Click `Duplicate` to fork a custom template, or edit a built-in preset directly (a 1-click `Reset Preset` button appears whenever modified)."
              ]
            },
            {
              step: 2,
              tag: "Item-Type Match",
              heading: "Automatic Per-Type Template Selection",
              tone: "violet",
              bullets: [
                "Assign specific Zotero item types (e.g., `book`, `thesis`, `case`, `statute`) to specialized templates while keeping a default `Any` template active.",
                "During sync, Zotero Desk automatically picks the matching item-type template before falling back to your `★ Active` template."
              ]
            },
            {
              step: 3,
              tag: "Highlight Mode",
              heading: "Note-Taker Native vs. Zotero HTML vs. Plain ==MD==",
              tone: "cyan",
              bullets: [
                "**Note-Taker Native** emits semantic `<mark class=\"hl-slot-N\" data-taxonomy=\"slot-N\">` spans indexed directly by Qualitative Studio, Triage, Constellation, and MCP.",
                "**Zotero HTML** preserves raw inline CSS spans; **Plain `==MD==`** emits minimal Markdown highlights."
              ]
            },
            {
              step: 4,
              tag: "Live Preview",
              heading: "Real-Paper Source & Rendered Markdown Preview",
              tone: "emerald",
              bullets: [
                "The right pane scores your indexed Zotero library to offer up to 25 richly annotated real papers (plus a synthetic Sato & Okonkwo sample) for live testing.",
                "Toggle between **Markdown Source** and **Rendered Preview** or click `Copy Preview` to inspect exact output before saving."
              ]
            }
          ],
          tip: "Use 'Export JSON' / 'Import JSON' in the header (or Vault Fleet Sync's Suite & Blueprints tab) to keep identical Literature Note templates across every research vault."
        },
        {
          id: "paths-yaml",
          label: "2 · Paths, {{Tokens}} & YAML",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 2 · FILENAME {{TOKENS}} · COLLECTION MIRRORING · LOCKED ZOTERO-KEY YAML",
          badge: "Traversal-Hardened",
          title: "Dynamic Filename {{Tokens}}, Folder Rules & Frontmatter Schema",
          summary: "Compose collision-free note filenames and folder hierarchies while curating clean YAML frontmatter properties and custom Obsidian Bases keys.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "FILENAME {{TOKENS}} + FOLDER MIRRORING + LOCKED ZOTERO-KEY + CUSTOM YAML KEYS",
            stages: [
              { kicker: "TOKENS", title: "Filename Pattern", line1: "{{citekey}} · {{year}}", line2: "{{authorYear}} · {{title}}", pill: "Path-Safe Sanitizer", tone: "cyan" },
              { kicker: "FOLDERS", title: "4 Routing Rules", line1: "Inherit · Flat Base", line2: "Mirror Zotero · Custom", pill: "Live Target Preview", tone: "violet" },
              { kicker: "IDENTITY", title: "Locked zotero-key", line1: "Permanent 2-way link", line2: "survives file renames", pill: "Always Enabled", tone: "amber" },
              { kicker: "CUSTOM YAML", title: "Obsidian .base Ready", line1: "+ Add status, tier,", line2: "chapter, or project keys", pill: "Preserved on Sync", tone: "emerald" },
            ],
            footerText: "Target path preview updates on every keystroke and strictly blocks '..' path-traversal segments.",
          },
          cards: [
            {
              step: 1,
              tag: "Filenames",
              heading: "1-Click Filename Token Chips",
              tone: "cyan",
              bullets: [
                "Click `+ {{citekey}}`, `+ {{authorYear}}`, `+ {{shortTitle}}`, or `+ {{year}}` to compose readable, deterministic note filenames.",
                "Illegal filesystem characters and `..` traversal sequences are automatically sanitized across Linux, macOS, Windows, iOS, and Android."
              ]
            },
            {
              step: 2,
              tag: "Folder Rules",
              heading: "Flat Vault Folder vs. Mirrored Zotero Collections",
              tone: "violet",
              bullets: [
                "Choose `Inherit Settings`, `Flat (base folder)`, `Mirror Collections` (recreating your Zotero collection hierarchy inside `_Literature_Notes/`), or a dedicated `Custom Folder`.",
                "Check the live `Target: ...` readout beneath the folder selector to verify the exact resolved vault path."
              ]
            },
            {
              step: 3,
              tag: "Frontmatter",
              heading: "Curated Bibliographic YAML & Locked zotero-key",
              tone: "amber",
              bullets: [
                "Toggle bibliographic fields (`title`, `authors`, `year`, `citekey`, `doi`, `journal`, `collections`, `tags`, `zotero-uri`, `pdf`).",
                "`zotero-key` stays permanently locked so Zotero Desk never loses track of a note if you rename it or reorganize folders."
              ]
            },
            {
              step: 4,
              tag: "Custom Keys",
              heading: "Custom YAML Keys for Obsidian Properties & Bases",
              tone: "emerald",
              bullets: [
                "Click `+ Add Custom Key` to seed researcher workflow properties (e.g., `reading_status: unread`, `chapter: ch2`) on newly created notes.",
                "Existing YAML values you edit later in Obsidian Properties are preserved across future 2-way syncs."
              ]
            }
          ],
          tip: "Pair Mirror Collections with Obsidian Bases (.base) and Taxonomy Constellation frontmatter hydration (tct_cluster, tct_audit) for a self-organizing literature matrix."
        },
        {
          id: "blocks-blockids",
          aliases: ["recipes"],
          label: "3 · Draggable Blocks & ^block-ids",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · DRAGGABLE SECTION BLOCKS · CITATION STYLES · ^BLOCK-ID PROVENANCE",
          badge: "APA 7 · Chicago · MLA 9 · IEEE",
          title: "Ordering Visual Section Blocks, Citation Styles & ^block-id Anchors",
          summary: "Drag `⋮⋮` handles (or click `↑` / `↓`) to reorder Header, Abstract, Synthesis, Annotations, and Zotero Child Notes — with granular formatting per block.",
          diagram: {
            archetype: "five-deck",
            tone: "violet",
            header: "DRAGGABLE LITERATURE NOTE SECTION BLOCKS (DRAG HANDLE OR UP/DOWN ARROWS)",
            columns: [
              { badge: "BLOCK 1", title: "Citation Header", line1: "APA 7 / Chicago /", line2: "MLA 9 / IEEE / Links", foot: "Callout or Heading", tone: "cyan" },
              { badge: "BLOCK 2", title: "Abstract", line1: "Collapsible callout,", line2: "open, or plain H2", foot: "Clean Metadata", tone: "indigo" },
              { badge: "BLOCK 3", title: "Your Synthesis", line1: "Custom H2 sections", line2: "outside sync fences", foot: "100% User Owned", tone: "violet" },
              { badge: "BLOCK 4", title: "Annotations", line1: "Group by Page, 9-Slot,", line2: "#Tag, or PDF file", foot: "^block-id Shield", tone: "emerald" },
              { badge: "BLOCK 5", title: "Zotero Notes", line1: "Inline w/ highlights,", line2: "linked list, or off", foot: "2-Way HTML<->MD", tone: "amber" },
            ],
            footerText: "Keep '^block-id' checked on Annotations so Evidence Loom & Citation Provenance transclusions stay pinned.",
          },
          cards: [
            {
              step: 1,
              tag: "Header & Abstract",
              heading: "Formatted Academic Citations (APA 7, Chicago, MLA 9, IEEE)",
              tone: "cyan",
              bullets: [
                "Render the top citation banner as a rich callout, clean heading, or minimal strip in **APA 7**, **Chicago**, **MLA 9**, **IEEE**, or **Compact** format.",
                "Toggle clickable Zotero select / PDF deep links, tag pills, and collapsible `[!abstract]-` blocks."
              ]
            },
            {
              step: 2,
              tag: "Grouping",
              heading: "Group Annotations by Page, 9-Slot Category, Tag, or PDF",
              tone: "emerald",
              bullets: [
                "Group extracted highlights chronologically by `Page`, thematically by `9-Slot Category` or `Tag`, or per attachment `PDF`.",
                "Format entries as `Bullet`, `Callout`, `Blockquote`, or `Table`, with optional semantic slot labels and true-color dots."
              ]
            },
            {
              step: 3,
              tag: "^block-id Guard",
              heading: "Why ^block-id Provenance Protection Matters",
              tone: "amber",
              bullets: [
                "Each synced annotation receives a deterministic `^ann-<key>` block ID so manuscript drafts can embed or link exact quotes.",
                "Template Studio warns you immediately if `^block-id` is unchecked so downstream **Evidence Loom** and **Citation Provenance** links never break."
              ]
            },
            {
              step: 4,
              tag: "Child Notes",
              heading: "Inline Highlight-Preserving Zotero Child Notes",
              tone: "violet",
              bullets: [
                "Set **Zotero Notes** to `Inline (Highlights Preserved)` to convert Zotero ProseMirror child notes into colored Markdown inside `NOTES_START/END` fences.",
                "Or choose `Linked List Only` / `Excluded` for ultra-compact note layouts."
              ]
            }
          ],
          tip: "Place your own Synthesis / Critique blocks ABOVE the Annotations block so your analytical writing greets you first whenever you open a Literature Note."
        },
        {
          id: "sync-escape",
          aliases: ["syntax", "escape"],
          label: "4 · Sync Zones & Escape Hatch",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 4 · SURGICAL TNT_SYNC FENCES · POWER-USER CUSTOM .MD TEMPLATE ESCAPE HATCH",
          badge: "Live Fence Validator",
          title: "Surgical Sync-Zone Mechanics & Custom Vault .md Templates",
          summary: "Understand how surgical sync zones guarantee zero lost prose, or drop down to the custom `.md` Escape Hatch with live fence validation when you need bespoke Markdown.",
          diagram: {
            archetype: "surgical-sync-zones",
            tone: "emerald",
            header: "CUSTOM .MD ESCAPE HATCH VALIDATOR & SURGICAL TNT_SYNC_START / END FENCES",
            leftTitle: "1. {{token}} Palette",
            proseTitle: "2. Custom Markdown Outside Fences (Never Overwritten)",
            zoneTitle: "3. {{annotations}} + {{zoteroNotes}} Inside Fences",
            rightTitle: "4. Live Fence Validator",
          },
          cards: [
            {
              step: 1,
              tag: "Surgical Merge",
              heading: "How Anti-Overwrite Re-Syncing Works",
              tone: "emerald",
              bullets: [
                "On re-sync, `mergeSyncZoneHtml` replaces **only** the region inside `<!-- TNT_SYNC_START --> ... <!-- TNT_SYNC_END -->` (and `NOTES_START/END`).",
                "Every heading, memo, backlink, callout, or table you author outside those markers stays byte-for-byte intact."
              ]
            },
            {
              step: 2,
              tag: "Escape Hatch",
              heading: "Power-User Custom Vault .md Template Mode",
              tone: "violet",
              bullets: [
                "Expand **Section 5 (Power-User Custom .md Template)** to load any vault template file (e.g. `_Templates/Zotero_Note.md`) or click `Insert Starter`.",
                "Click any `{{token}}` chip (`{{title}}`, `{{apaCitation}}`, `{{abstract}}`, `{{annotations}}`, `{{zoteroNotes}}`, `{{doi}}`, `{{pdfLink}}`) to insert at cursor."
              ]
            },
            {
              step: 3,
              tag: "Live Validator",
              heading: "Real-Time Protection Fence Safety Check",
              tone: "amber",
              bullets: [
                "As you type in the custom template editor, `validateCustomTemplateText` verifies that both `TNT_SYNC_START` and `TNT_SYNC_END` fences wrap your dynamic blocks.",
                "A green `✓ Protection fences detected` badge confirms your custom layout is 100% safe for continuous 2-way auto-sync."
              ]
            },
            {
              step: 4,
              tag: "Activation",
              heading: "Save Draft vs. Save & Set Active",
              tone: "cyan",
              bullets: [
                "`Save Template` stores edits to the selected preset/custom template without changing your active default.",
                "`Save & Set Active` promotes the template to `★ Active` and aligns your global highlight output mode immediately."
              ]
            }
          ],
          tip: "Always click 'Insert Starter' first when authoring a custom .md template so your TNT_SYNC_START/END and NOTES_START/END fences are pre-wired cleanly."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "library-sentinel",
    typeof __AA_STRIP_GUIDE_LIBRARY_SENTINEL__ === "undefined"
      ? function () {
          return {
      id: "library-sentinel",
      stageId: "l0-sentinel",
      pluginIdObsidian: "taxonomy-zotero-sync",
      pluginIdZotero: "zotero-library-sentinel@asstrole",
      title: "Library Sentinel — Literature Discovery, PRISMA 2020, UV Skim & Hygiene Guide",
      subtitle: "Unified 3-tab cockpit (1 · OpenAlex, 🕳️ Missing From Collection & 📂 Screen .ris/.bib/.nbib Sandbox; 2 · 6-Engine Citation & Bibliography Chaser with Split PDF / ⧉ Pop-Out PDF / Zotero ⚖️ Dual-PDF & [↗ Web | ⧉] Article Browsers; 3 · Library Hygiene with Broken Linked-File Dry-Run Relinker, Scanned/No-Text PDF ocrmypdf/Vision Pre-Flight & Fuzzy/Auto-Tag Bulk Cleaner), 📊 PRISMA 2020 Flow Diagram SVG Lightbox (Slate | Light | Paper, .svg / 2× .png / .md / 🎁 Share Kit), Portable 4-Channel UV Skim Lens, and :23119 Obsidian ⇄ Zotero Session / 📌 Follow-Up / UV-Lens Sync.",
      methodsNote: "Library discovery sessions, PRISMA screening exclusions, follow-up retrieval queues, and bibliographic records were logged and audited locally prior to coding for duplicate entries, missing DOIs/PDFs, tag case consistency, APA 7 title sentence casing, and published peer-reviewed replacements for preprints.",
      tabs: [
        {
          id: "hygiene-overview",
          aliases: ["anatomy", "overview", "summary", "hygiene"],
          label: "1 · 3-Tab Cockpit & UV Skim",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 1 · UNIFIED 3-TAB COCKPIT · 4-CHANNEL UV SKIM LENS · 7 FAULT-CHANNEL LAMPS",
          badge: "$0.00 · Zero Auto-HTTP",
          title: "Unified 3-Tab Library Sentinel Cockpit, Portable `UV Skim` Lens & Hygiene Score",
          summary: "Work across 3 primary console tabs in Zotero and Obsidian (`1 · OpenAlex & Snowballing` + `🕳️ Missing From Collection` + `📂 Screen .ris / .bib / .nbib`, `2 · Citation & Bibliography Chaser` with `Split PDF` / `⧉ Pop-Out PDF` / Zotero `⚖️ Dual-PDF`, and `3 · Library Hygiene`), illuminated by the portable 4-channel **`UV Skim` Optical Lens** (`aporia-uv-lens.json`) and synced live over `:23119` — with zero automatic external network calls.",
          diagram: {
            archetype: "gauge-meters",
            tone: "emerald",
            header: "UNIFIED 3-TAB SENTINEL + PRISMA 2020 SVG + :23119 SYNC + DEEP HYGIENE",
            score: 94,
            gaugeLabel: "HYGIENE SCORE",
            gaugeSub: "Zero Silent Network Calls",
            bars: [
              { label: "Portable 4-Channel UV Skim Lens + :23119 Obsidian ⇄ Zotero Sync", val: "6 Suite Surfaces", pct: 0.96, tone: "cyan" },
              { label: "Namable Sessions (● SESSION ▾), 📊 PRISMA 2020 SVG & ▶ Triage Session", val: "Slate · Light · Paper", pct: 0.95, tone: "emerald" },
              { label: "🕳️ Missing From Collection (Cited K/N) & 📂 Screen .ris/.bib/.nbib", val: "$0.00 UV Pre-Screen", pct: 0.95, tone: "violet" },
              { label: "Hygiene: APA 7, Broken Links, Scanned PDFs, Fuzzy/Auto Tags & Dupes", val: "Dry-Run Safe", pct: 1.0, tone: "amber" },
            ],
          },
          cards: [
            {
              step: 1,
              tag: "Dual Host",
              heading: "1:1 3-Tab Parity, Zotero `⚖️ Dual-PDF` Stage & `:23119` Cross-Host Sync",
              tone: "emerald",
              bullets: [
                "Runs the byte-identical `sentinel-core.js` engine in Zotero (`Tools → Library Sentinel` + Item-Pane card + Zotero Desktop 2-Document **`⚖️ Dual-PDF`** Side-by-Side Comparison Stage) and Obsidian (emerald Shield sidebar launcher or `[Ⓐ]` Orb), syncing sessions, **`📌 Follow-Up`** queues, and **`aporia-uv-lens.json`** live over `:23119`.",
                "Target `My Library`, any Personal or Shared Group collection via the **3-Mode Scope Browser** (`Search · Tree · Recent`), or load the `$0.00` `Sample Hygiene Demo`, then export via **`📊 PRISMA 2020 Flow Diagram`**, `[📄 Report | ⧉]`, or latched `🎁 Share Kit`."
              ]
            },
            {
              step: 2,
              tag: "UV Skim Lens",
              heading: "Portable 4-Channel `UV Skim` Optical Lens (`aporia-uv-lens.json`)",
              tone: "cyan",
              bullets: [
                "Highlights fluorescent letter-only tokens (zero heavy background block fill) across **4 toggleable channels**: **`Query/Seed`**, **`Active Study`**, **`Methods & N=`**, and **`IMRaD Landmarks`**, customizable via the **`🎨 Colors` 8-swatch studio** and **`+ Term`** chips.",
                "Syncs portably via `aporia-uv-lens.json` across Sentinel abstracts, Zotero & Obsidian PDF Readers (**`6px` right-edge Radar Tick Rail** + **`‹ / ›`** hit jumper), **`Zotero Inspector`**, **`Research Radar`**, **`Qualitative Studio`**, and **`Taxonomy Note-Taker`**."
              ]
            },
            {
              step: 3,
              tag: "Preview-First",
              heading: "Dry-Run Diffs & Read-Only Group Library Safety",
              tone: "violet",
              bullets: [
                "Every title, tag, filename, or preprint repair displays an exact before/after preview before touching your Zotero database.",
                "Read-only Zotero Group Libraries are automatically detected so mutation buttons disable safely instead of throwing permission errors."
              ]
            },
            {
              step: 4,
              tag: "Deep Hygiene",
              heading: "Fault-Channel Lamps, Broken-Link Relinker, Scanned-PDF Pre-Flight & Tag Cleaner",
              tone: "amber",
              bullets: [
                "Inside `3 · Library Hygiene`, clickable fault-channel lamps and a **`$0.00` live filter bar** isolate findings across APA 7 Titles, Preprints, Missing PDFs, **Broken Linked-File Dry-Run Relinker**, **Scanned/No-Text PDF `ocrmypdf`/Vision Pre-Flight**, Metadata Gaps, Duplicates, **Fuzzy Tag & Publisher Auto-Tag (`type=1`) Bulk Cleaner**, and PDF Filenames.",
                "Click lamps for 1-click APA 7 Case Fix, Dry-Run Attachment Relink, `ocrmypdf` / Vision Pre-Flight, Fuzzy/Publisher Tag Cleanup, OpenAlex OA Upgrade, or Clean PDF Rename (`1-s2.0-*`)."
              ]
            }
          ],
          tip: "Run a quick Library Sentinel sweep before starting Layer 2 AI Triage or Layer 4 Citation Provenance so citekeys, DOIs, and titles are pristine downstream."
        },
        {
          id: "apa7-linter",
          aliases: ["apa7", "titles", "title-case"],
          label: "2 · APA 7 Title Linter",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 2 · APA 7TH EDITION SENTENCE-CASE ENGINE · ACRONYM & PROPER-NOUN GUARD",
          badge: "Unicode & LaTeX Safe",
          title: "Surgical APA 7 Sentence-Case Title Linting Without Corrupting Acronyms",
          summary: "Publisher imports routinely dump ALL-CAPS or Title-Cased titles into Zotero. Library Sentinel converts titles to APA 7 sentence case while protecting acronyms, proper nouns, colons, and math.",
          diagram: {
            archetype: "diff-and-sankey",
            tone: "cyan",
            header: "APA 7 SENTENCE-CASE DIFF ENGINE (ACRONYMS, COLONS, UNICODE & LATEX PROTECTED)",
            diffTitle: "1. Before / After APA 7 Diff",
            beforeText: "The Impact Of AI: A Bayesian Study",
            afterText: "The impact of AI: A Bayesian study",
            diffFoot1: "Preserves AI, Bayesian & post-colon 'A';",
            diffFoot2: "lowercases Title-Cased common words.",
            midTitle: "2. Protected Lexical Classes",
            sLeft1: "AI/IRB",
            sLeft2: "LaTeX",
            sMid: "Guard",
            sRight: "APA 7",
            midFoot1: "Acronyms (COVID-19, LLM, fMRI, US/UK)",
            midFoot2: "Unicode diacritics & $math$ untouched",
            topRightTitle: "3. Post-Colon & Em-Dash Rule",
            topRightCode: "Title: Subtitle → Capitalized",
            topRightSub: "Follows APA 7 §6.17 subtitle rule",
            botRightTitle: "4. Selective or Batch Apply",
            botRightCode: "1-Click Per-Row or Apply Selected",
            botRightSub: "Editable inline before saving",
          },
          cards: [
            {
              step: 1,
              tag: "Smart Casing",
              heading: "Why Naive Lowercasing Breaks Scholarly Titles",
              tone: "cyan",
              bullets: [
                "Ordinary lowercase scripts mangle `AI`, `LLM`, `IRB`, `COVID-19`, `Bayesian`, `Markov`, `fMRI`, and hyphenated compounds.",
                "`toApa7SentenceCase` preserves all-caps acronyms, mixed-case brand/gene tokens (`iOS`, `mRNA`, `pH`), Roman numerals, and curated scholarly proper nouns."
              ]
            },
            {
              step: 2,
              tag: "APA §6.17",
              heading: "Subtitle Capitalization After Colons & Em-Dashes",
              tone: "violet",
              bullets: [
                "Automatically capitalizes the first word of a subtitle following a colon (`:`), em-dash (`—`), question mark (`?`), or exclamation point (`!`).",
                "Preserves quoted phrases, `$...$` LaTeX math spans, and non-ASCII Unicode capitals (`Østergaard`, `Łukasiewicz`)."
              ]
            },
            {
              step: 3,
              tag: "Human Review",
              heading: "Side-by-Side Diff & Per-Item Override",
              tone: "emerald",
              bullets: [
                "Inspect every proposed title change side-by-side (`Current` vs. `Proposed APA 7`).",
                "Skip domain-specific proper nouns or apply fixes individually or in batch."
              ]
            },
            {
              step: 4,
              tag: "Downstream",
              heading: "Clean Bibliographies in Loom & Provenance",
              tone: "amber",
              bullets: [
                "Fixing Title-Case drift at `L0` ensures **Evidence Loom** (`.docx`/`.tex`/`.bib`), **Template Studio** (`{{apaCitation}}`), and Zotero CSL bibliographies format cleanly without manual Word edits."
              ]
            }
          ],
          tip: "If a specialized proper noun in your subfield is lowercased in preview, simply uncheck that row or edit it inline — Library Sentinel never auto-mutates titles behind your back."
        },
        {
          id: "preprints-frontier",
          aliases: ["recipes", "preprints", "frontier", "discovery", "openalex"],
          label: "3 · OpenAlex, Sessions & Skip",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · 1 · OPENALEX & SNOWBALLING · FWCI & ✓ PEER-REVIEWED · ✕ SKIP · ● SESSION ▾",
          badge: "▶ Triage Session (N)",
          title: "OpenAlex, `🕳️ Missing From Collection`, `📂 Screen .ris / .bib / .nbib` & Preprint Upgrades",
          summary: "Run topic searches, `🎯 Study Seeds`, Forward/Backward snowballing, **`🕳️ Missing From Collection`** co-citation frequency ranking (`Cited by K/N`), and **`📂 Screen .ris / .bib / .nbib`** pre-import sandbox screening (`$0.00` duplicate check + embedded-abstract `UV Skim`) — logged to `● SESSION: <Name> ▾` with **`📊 PRISMA 2020 Flow Diagram`** export.",
          diagram: {
            archetype: "four-step-flow",
            tone: "violet",
            header: "OPENALEX & CO-CITATION GAPS → 📂 .RIS/.BIB SANDBOX → 📊 PRISMA 2020 → ▶ TRIAGE",
            stages: [
              { kicker: "CO-CITATION GAPS", title: "🕳️ Missing (Cited K/N)", line1: "Ranks unowned pillars", line2: "co-cited across cohort", pill: "Journal · Year · FWCI", tone: "violet" },
              { kicker: "PRE-IMPORT SCREEN", title: "📂 .ris / .bib / .nbib", line1: "$0.00 duplicate check", line2: "+ abstract UV Skim", pill: "✕ Skip PRISMA Memory", tone: "amber" },
              { kicker: "SAFE UPGRADE", title: "5 Preprint Servers", line1: "arXiv · bioRxiv · SSRN", line2: "promoted to journal DOI", pill: "PDF & Notes Intact", tone: "cyan" },
              { kicker: "PRISMA & L0→L2", title: "📊 PRISMA 2020 SVG", line1: "Slate · Light · Paper", line2: "& ▶ Triage Session (N)", pill: ".svg · 2× .png · .md", tone: "emerald" },
            ],
            footerText: "Screen .ris/.bib/.nbib exports at $0.00 before importing so zero junk records pollute your Zotero library!",
          },
          cards: [
            {
              step: 1,
              tag: "Co-Citation & FWCI",
              heading: "OpenAlex, `🕳️ Missing From Collection` (`Cited by K/N`) & `✓ PEER-REVIEWED`",
              tone: "violet",
              bullets: [
                "Open **`1 · OpenAlex & Snowballing`** for topic queries, **`🎯 Study Seeds`**, **`🔗 Cited By` / `📚 References`**, or click **`🕳️ Missing From Collection`** to rank unowned foundational works co-cited most frequently across any Zotero Collection or Vault Folder (**`Cited by K/N`** cohort frequency pills).",
                "Result cards surface **`Journal · Year · FWCI`**, **`✓ PEER-REVIEWED`** corner badges, portable 4-channel **`UV Skim`** abstract highlighting, and joined **`[↗ Web | ⧉]`** / **`[🏛️ Library Proxy | ⧉]`** In-App Article Browser openers."
              ]
            },
            {
              step: 2,
              tag: "Sandbox & PRISMA",
              heading: "`📂 Screen .ris / .bib / .nbib` Sandbox, `📊 PRISMA 2020` & `▶ Triage Session (N)`",
              tone: "emerald",
              bullets: [
                "Click **`📂 Screen .ris / .bib / .nbib`** to load Scopus, Web of Science, PubMed (`.nbib`), or PsycINFO exports into a pre-import screening sandbox with **`$0.00` library duplicate checks**, embedded-abstract **`UV Skim`**, and 4-reason **`✕ Skip`** exclusions before importing only keepers.",
                "Open the **`📊 PRISMA 2020 Flow Diagram`** SVG Lightbox (`Slate | Light | Paper` themes; `.svg`, `2× .png`, `.md`, and `🎁 Share Kit` exports), save 5-section **`[📄 Report | ⧉]`** notes, or click **`▶ Triage Session (N)`**."
              ]
            },
            {
              step: 3,
              tag: "Preprint Detect",
              heading: "5-Server Preprint Detection & High-Confidence Crossref/OpenAlex Verification",
              tone: "amber",
              bullets: [
                "`detectPreprintSource` identifies `arXiv`, `bioRxiv`, `medRxiv`, `PsyArXiv`, and `SSRN` items offline in `3 · Library Hygiene`, and *Check Published Upgrades* verifies peer-reviewed journal replacements via Crossref `is-preprint-of` and OpenAlex lineages."
              ]
            },
            {
              step: 4,
              tag: "Zero Data Loss",
              heading: "Non-Destructive In-Place Preprint Promotion",
              tone: "cyan",
              bullets: [
                "Upgrades the Zotero item in place (`journalArticle`, venue, volume/issue/pages, year, journal DOI) while preserving the preprint ID in `Extra` and keeping all PDF highlights, child notes, and Obsidian `zotero-key` links 100% intact."
              ]
            }
          ],
          tip: "Click Tab 6 ('Sessions, Proxy & Follow-Up') above for a complete walkthrough of Namable Sessions, 5-section PRISMA reports, and the persistent 📌 Follow-Up & Library Proxy Queue."
        },
        {
          id: "tags-filenames-dupes",
          aliases: ["tags", "filenames", "duplicates", "missingpdf", "missing-pdf"],
          label: "4 · Tags, Links, OCR & Duplicates",
          dotDark: "#2dd4bf",
          dotLight: "#0f766e",
          kicker: "TAB 4 · FUZZY & AUTO-TAG (TYPE=1) CLEANER · BROKEN-LINK RELINKER · SCANNED-PDF OCR PRE-FLIGHT",
          badge: "Dry-Run Collision-Guarded",
          title: "Fuzzy & Auto-Tag Cleanup, Broken Linked-File Relinker, Scanned-PDF Pre-Flight & Duplicates",
          summary: "Clean up `#llm`/`#LLM` case collisions, fuzzy near-duplicate tags, noisy publisher auto-tags (`type=1`), broken linked-file paths, scanned/no-text PDFs needing `ocrmypdf` or Vision OCR, and duplicate records.",
          diagram: {
            archetype: "four-step-flow",
            tone: "teal",
            header: "FUZZY & AUTO-TAG CLEANER · BROKEN-LINK RELINKER · SCANNED-PDF OCR · DUPLICATES",
            stages: [
              { kicker: "TAG CLEANER", title: "Case · Fuzzy · type=1", line1: "Merges near-dupes &", line2: "strips publisher bloat", pill: "Preview-First Bulk", tone: "violet" },
              { kicker: "FILENAMES", title: "Readable PDF Names", line1: "s41586-025.pdf →", line2: "Lim (2026) - Title.pdf", pill: "OS-Safe Characters", tone: "teal" },
              { kicker: "BROKEN LINKS", title: "Dry-Run Relinker", line1: "Re-roots moved OS/NAS", line2: "linked PDF paths safely", pill: "Zero Blind Writes", tone: "amber" },
              { kicker: "SCANNED PDFS", title: "ocrmypdf / Vision", line1: "Flags <45-char scans", line2: "before L2/L4 runs", pill: "Pre-Triage Gate", tone: "red" },
            ],
            footerText: "Handyman in Command Center deep-links straight into Broken-Link Relinker & Scanned-PDF OCR Pre-Flight!",
          },
          cards: [
            {
              step: 1,
              tag: "Tag Hygiene",
              heading: "Case Collisions, Fuzzy Tag Merger & Publisher Auto-Tag (`type=1`) Bulk Cleaner",
              tone: "violet",
              bullets: [
                "Groups case-only variants (`#Methodology/IRR` vs. `#methodology/irr`) and fuzzy near-duplicate tags (singular/plural, hyphen/space drift) with exact item counts for 1-click canonical merging.",
                "Isolates noisy database/publisher automatic subject tags (**`type=1`**) so you can bulk-purge uncurated keyword clutter without touching researcher-authored manual tags (`type=0`) or `#tier`/`#prisma`/`#stance` tags."
              ]
            },
            {
              step: 2,
              tag: "PDF Filenames",
              heading: "Standardize Cryptic Publisher PDF Filenames",
              tone: "teal",
              bullets: [
                "`lintAttachmentFilenames` detects opaque filenames (`1-s2.0-S07475632...pdf`, `main (3).pdf`, raw arXiv numeric IDs).",
                "Previews clean `{{authorYear}} - {{title}}.pdf` renames with OS-safe path sanitization."
              ]
            },
            {
              step: 3,
              tag: "Duplicates",
              heading: "DOI & Normalized-Title Duplicate Clustering",
              tone: "amber",
              bullets: [
                "Clusters duplicate imports by canonicalized DOI and punctuation-stripped title + first-author year.",
                "Select any duplicate group in Zotero to merge items non-destructively while retaining all child PDFs and notes."
              ]
            },
            {
              step: 4,
              tag: "Links & OCR",
              heading: "Broken Linked-File Dry-Run Relinker, Scanned-PDF `ocrmypdf` Pre-Flight & Missing PDFs",
              tone: "red",
              bullets: [
                "**Broken Linked-File Dry-Run Relinker:** previews old-prefix → new-root path rewrites and verifies target files exist on disk before relinking moved OS/NAS PDFs.",
                "**Scanned/No-Text PDF Pre-Flight & Missing PDFs:** flags image-only scans (`< 45` chars across `>= 2` pages) with 1-click **`ocrmypdf`** command / **Taxonomy Triage** Vision guidance alongside items missing full-text PDFs."
              ]
            }
          ],
          tip: "Standardizing tag case and attaching missing PDFs at L0 immediately prevents skipped items during batch Taxonomy Triage runs."
        },
        {
          id: "chaser-chronicle",
          aliases: ["chaser", "citation-chaser", "syntax", "chronicle", "split-pdf", "article-browser"],
          label: "5 · 6-Engine Chaser & Split PDF",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 5 · 6-ENGINE CITATION CHASER + OPENAIRE · SPLIT PDF & ⧉ POP-OUT · [↗ WEB | ⧉]",
          badge: "6-Engine + Split PDF",
          title: "6-Engine Citation Chaser, `Split PDF` / `⧉ Pop-Out PDF` & In-App Article Browsers",
          summary: "Pair a live `Split PDF` Reader (or second-monitor `⧉ Pop-Out PDF`) directly beside `2 · Citation & Bibliography Chaser` (`🧭 Discover` · `🔎 Chase Selection` · `📚 Harvest Refs`), resolve references across a 6-engine + OpenAIRE waterfall, and open publisher pages in `[↗ Web | ⧉]` In-App Article Browsers.",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "SPLIT PDF / 📚 HARVEST REFS → 6-ENGINE + OPENAIRE CHASER → [↗ WEB | ⧉] & IMPORT",
            stages: [
              { kicker: "SPLIT & POP-OUT", title: "Split PDF · ⧉ Pop-Out", line1: "Live PDF beside Chaser:", line2: "🧭 Discover · 🔎 Chase", pill: "6px UV Tick Rail", tone: "cyan" },
              { kicker: "6-ENGINE RESOLVE", title: "6 Engines + OpenAIRE", line1: "Crossref · OpenAlex · S2", line2: "EuropePMC · PubMed · OA", pill: "✓ PEER-REVIEWED", tone: "violet" },
              { kicker: "IN-APP BROWSER", title: "[↗ Web | ⧉] · Proxy", line1: "Opens publisher pages", line2: "keeping campus SSO live", pill: "Auto-Queue Missing PDF", tone: "emerald" },
              { kicker: "CHRONICLE", title: "2-Way Undo & Watch", line1: "✓ Imported ↔ Trash +", line2: "🟠 stale cohort watch", pill: "dc:relation Lineage", tone: "amber" },
            ],
            footerText: "Bidirectional dc:relation links feed L3 Taxonomy Constellation as Gold lineage edges!",
          },
          cards: [
            {
              step: 1,
              tag: "Split & Dual-PDF",
              heading: "`Split PDF`, `⧉ Pop-Out PDF`, Zotero `⚖️ Dual-PDF` Stage & Whole-File Harvester",
              tone: "cyan",
              bullets: [
                "Toggle **`Split PDF`** inside `2 · Citation & Bibliography Chaser` to pair a live PDF Reader directly beside chased references (with **`🧭 Discover`**, **`🔎 Chase Selection`**, **`📚 Harvest Refs`**, and the **`6px` UV Skim Radar Tick Rail**), float **`⧉ Pop-Out PDF`**, or open Zotero Desktop's 2-Document **`⚖️ Dual-PDF`** Side-by-Side Comparison Stage.",
                "Computes `$0.00` offline **`Cited N× in text`** frequency, heals wrapped PDF line-break DOIs, and lights up **`✓ IN LIBRARY (@citekey)`** PDF/Note/Tier badges immediately."
              ]
            },
            {
              step: 2,
              tag: "6-Engine + OA",
              heading: "6-Engine Verification Fallback, OpenAIRE Waterfall & `[↗ Web | ⧉]` Browsers",
              tone: "violet",
              bullets: [
                "Resolves unowned citations across a resilient **6-engine cascade** (Crossref, OpenAlex, Semantic Scholar, Europe PMC, PubMed/NCBI, and OpenCitations/DataCite) plus an **OpenAIRE / Unpaywall OA full-text waterfall**, surfacing **`Journal · Year · FWCI`** and **`✓ PEER-REVIEWED`** corner badges.",
                "Click joined **`[↗ Web | ⧉]`** or **`[🏛️ Library Proxy | ⧉]`** on any card to open the publisher landing page directly inside an Obsidian or Zotero **In-App Article Browser Window** that preserves university SSO login sessions."
              ]
            },
            {
              step: 3,
              tag: "Routing & Undo",
              heading: "3-Mode Broadcast Import, 2-Way Trash Undo & Auto-Queue Missing PDFs",
              tone: "emerald",
              bullets: [
                "Route single or multi-checked (`[✓]`) imports across **3-Mode Collection / Vault Folder** destinations with **`🏷️ + Tag`**, **`📎 Use Citing Paper: @citekey`** bidirectional `dc:relation` links (harvested by **Taxonomy Constellation** `L3`), and 2-way **`✓ Imported`** Trash Undo.",
                "With **`[● Auto-Queue Imports Missing PDF | ON]`**, newly imported items whose PDF could not be attached automatically enroll into the persistent **`📌 Follow-Up`** queue."
              ]
            },
            {
              step: 4,
              tag: "Stale Watch",
              heading: "6-Trigger Study Chronicle Cohort Staleness Engine",
              tone: "amber",
              bullets: [
                "`evaluateStudyChronicleStaleness` turns Study Chronicle stage lamps `🟠 Orange` whenever cohort items exhibit retractions, preprints, missing PDFs, missing DOIs, APA 7 title drift, `#tag` collisions, or newly added un-triaged study items."
              ]
            }
          ],
          tip: "In Command Center → Study Chronicle, keep Sentinel Staleness Watch on 'Auto' (default) to monitor your active study continuously while keeping archived studies quiet."
        },
        {
          id: "sessions-followup",
          aliases: ["followup", "follow-up", "follow-up-queue", "sessions", "session-report", "proxy", "uv-skim", "uv"],
          label: "6 · Sessions, PRISMA 2020 & Follow-Up",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 6 · ● SESSION ▾ · 📊 PRISMA 2020 SVG LIGHTBOX · :23119 SYNC · 📌 FOLLOW-UP & PROXY",
          badge: ":23119 Cross-Host Sync",
          title: "Namable Sessions, `📊 PRISMA 2020 Flow Diagram`, `:23119` Cross-Host Sync & `📌 Follow-Up`",
          summary: "Record reproducible PRISMA discovery sessions with zero extra clicks, export publication-ready **`📊 PRISMA 2020 Flow Diagram`** SVGs/PNGs, sync sessions, `📌 Follow-Up` queues, and `UV Skim` lenses live across Obsidian ⇄ Zotero over `:23119`, and hand off cohorts to `Taxonomy Triage`.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "● SESSION ▾ → 📊 PRISMA 2020 SVG LIGHTBOX → ▶ TRIAGE → :23119 📌 FOLLOW-UP & PROXY",
            stages: [
              { kicker: "ZERO-CLICK LOG", title: "● SESSION: <Name> ▾", line1: "Logs queries, hops, .ris", line2: "screens, skips & adds", pill: ":23119 Cross-Host Sync", tone: "cyan" },
              { kicker: "PRISMA 2020", title: "📊 Flow SVG + Report", line1: "Slate · Light · Paper", line2: ".svg · 2× .png · .md", pill: "🎁 Share Kit Ready", tone: "violet" },
              { kicker: "L0 → L2 BRIDGE", title: "▶ Triage Session (N)", line1: "1-click cohort handoff", line2: "into Taxonomy Triage", pill: "Chronicle L0 PRISMA", tone: "emerald" },
              { kicker: "FOLLOW-UP & SSO", title: "📌 Queue + 🏛️ Proxy", line1: "4 buckets · $0 live PDF", line2: "arrival · ILL slip copy", pill: "Obsidian ⇄ Zotero Sync", tone: "amber" },
            ],
            footerText: "Sessions, 📌 Follow-Up items, and aporia-uv-lens.json stay synchronized across Obsidian ⇄ Zotero over :23119!",
          },
          cards: [
            {
              step: 1,
              tag: "Namable Sessions",
              heading: "`● SESSION: <Name> ▾` & `:23119` Cross-Host Session / UV-Lens Sync",
              tone: "cyan",
              bullets: [
                "Create, rename, or switch **Namable Research Sessions** from **`● SESSION: <Name> ▾`** — every OpenAlex query, `🎯 Study Seed`, `🕳️ Missing From Collection` run, `📂 Screen .ris / .bib / .nbib` pass, snowball hop, **`✕ Skip`** reason, and import is recorded automatically and synced across Obsidian ⇄ Zotero over `:23119`.",
                "Undoing an import via **`✓ Imported`** (2-way Zotero/Vault Trash Undo) removes that paper from the session's imported roster automatically so PRISMA counts stay exact."
              ]
            },
            {
              step: 2,
              tag: "PRISMA 2020 & L2",
              heading: "`📊 PRISMA 2020 Flow Diagram` SVG Lightbox, `[📄 Report | ⧉]` & `▶ Triage Session (N)`",
              tone: "emerald",
              bullets: [
                "Click **`📊 PRISMA 2020`** (in Sentinel or on Study Chronicle's `L0` stage card) to open the **PRISMA 2020 Flow Diagram SVG Lightbox** with **`Slate | Light | Paper`** theme switcher and 1-click **`.svg`**, **`2× .png`**, **`.md`**, and **`🎁 Share Kit`** exports alongside the 5-section **`[📄 Report | ⧉]`** report.",
                "Click **`▶ Triage Session (N)`** to hand the active session's imported cohort straight into Layer 2 **Taxonomy Triage** (feeding Study Chronicle's `L0` PRISMA 2020 Methods Appendix)."
              ]
            },
            {
              step: 3,
              tag: "📌 Follow-Up Queue",
              heading: "Persistent Cross-Session `📌 Follow-Up` Queue & `$0.00` PDF Arrival Detection",
              tone: "amber",
              bullets: [
                "Keep **`[● Auto-Queue Imports Missing PDF | ON]`** armed (or click **`📌 + Follow-Up`** on any Sentinel or **Citation Provenance** card) to track items across **4 retrieval categories**: **`🔒 Needs PDF`**, **`📕 Book / ILL`**, **`🔎 Verify`**, and **`⏳ Skim Later`**.",
                "As soon as a full-text PDF arrives in Zotero or your Vault, the queue detects it live at `$0.00` offline and illuminates **`✓ PDF Now in Library (@citekey)`** for 1-click completion."
              ]
            },
            {
              step: 4,
              tag: "Proxy & ILL",
              heading: "`[🏛️ Library Proxy | ⧉]` In-App SSO Browser & `📋 Copy ILL Request`",
              tone: "violet",
              bullets: [
                "Configure your university library EZproxy / OpenAthens prefix once in the `📌 Follow-Up` header or Settings to unlock **`[🏛️ Library Proxy | ⧉]`** — opening publisher pages inside an in-app Obsidian or Zotero **Article Browser Window** that preserves campus SSO cookies.",
                "For print monographs or unsubscribed journals, click **`📋 Copy ILL Request`** to copy a clean citation + DOI/ISBN interlibrary-loan request slip."
              ]
            }
          ],
          tip: "Use the persistent 📌 Follow-Up badge in the Sentinel header (or Citation Provenance's '📌 + Follow-Up' action) so no paywalled article or ILL monograph ever slips through the cracks."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "taxonomy-notetaker",
    typeof __AA_STRIP_GUIDE_TAXONOMY_NOTETAKER__ === "undefined"
      ? function () {
          return {
      id: "taxonomy-notetaker",
      stageId: "l1",
      pluginIdObsidian: "taxonomy-notetaker",
      pluginIdZotero: "zotero-taxonomy-notetaker@asstrole",
      title: "Taxonomy Note-Taker — 9-Slot Semantic Coding Studio Guide",
      subtitle: "Keyboard-first 9-slot 3-mode coding palette, Zotero 11 Note Editor 🧭 Discover · 🔎 Chase floating selection bar + paper-level 🔗 Snowball / 📚 Harvest Refs / 📌 Follow-Up actions, zero-mutation CSS.highlights UV Skim, dockable marathon edge rail, 6-level inductive #subcode chips, WCAG 2.1 AA/AAA contrast auditor, and 2-way Obsidian ↔ Zotero fidelity.",
      methodsNote: "Primary texts and literature notes were close-read and coded using a 9-category semantic color taxonomy paired with hierarchical inductive subcode tags and source page anchors.",
      tabs: [
        {
          id: "palette-rail",
          aliases: ["anatomy", "overview"],
          label: "1 · 9-Slot Palette & Edge Rail",
          dotDark: "#2dd4bf",
          dotLight: "#0f766e",
          kicker: "TAB 1 · 9 SEMANTIC SLOTS (ALT+1..9) · 3 CODING MODES · FLOATING BAR & EDGE RAIL",
          badge: "Obsidian + Zotero Parity",
          title: "9-Slot 3-Mode Semantic Coding Bench & Marathon Vertical Edge Rail",
          summary: "Turn every Obsidian Markdown note and Zotero 7–11 ProseMirror note into a rapid keyboard-first coding bench where every color carries explicit epistemological meaning.",
          diagram: { archetype: "nine-slot-bench", tone: "teal", header: "9-SLOT CHROMATIC SPINE × 3 ORTHOGONAL MODES × DOCKABLE MARATHON EDGE RAIL" },
          cards: [
            {
              step: 1,
              tag: "9 Semantic Slots",
              heading: "Shared 9-Color Epistemic Spine Across All 18 Repos",
              tone: "amber",
              bullets: [
                "Press `Alt+1..9` on any text selection to code Central Claims (`1`), Questions/Ethics (`2`), Boundaries (`3`), Empirical Findings (`4`), Theory (`5`), Methods (`6`), Gaps (`7`), Context (`8`), or Synthesis (`9`).",
                "Customize slot names, hexes, and enabled subsets — or sync palettes 1:1 with **Taxonomy Triage** and **Vault Fleet Sync**."
              ]
            },
            {
              step: 2,
              tag: "3 Modes",
              heading: "Colored Text (A), Highlight (Mark) & Underline (U)",
              tone: "teal",
              bullets: [
                "Press `Alt+M` (or click the mode toggle on the palette) to switch between foreground **Text Color**, **Semantic Highlight**, and **Colored Underline**.",
                "Orthogonal layering lets you underline a key phrase inside an existing highlight or clear inline formatting cleanly with `Alt+0`."
              ]
            },
            {
              step: 3,
              tag: "Dock & Sentinel",
              heading: "Floating Selection Bar (`🧭 Discover · 🔎 Chase`) vs. Left / Right Edge Rail",
              tone: "violet",
              bullets: [
                "Use **Floating Bar** for distraction-free popups on selection (`Alt+P` / `Ctrl+Shift+Click`), including Zotero 11 Note Editor's **`🧭 Discover · 🔎 Chase`** selection pivots plus paper-level **`🔗 Snowball`**, **`📚 Harvest Refs`**, and **`📌 Follow-Up`** handoffs into **Library Sentinel**.",
                "Switch to **Left Edge Rail** or **Right Edge Rail** during marathon coding sessions — scroller gutter padding adjusts automatically so prose is never covered."
              ]
            },
            {
              step: 4,
              tag: "Brushes & UV Skim",
              heading: "Repeat Last Style, Sticky Format Painter & Zero-Mutation `UV Skim`",
              tone: "emerald",
              bullets: [
                "Press `Alt+R` to repeat your last slot + mode in one keystroke, or arm `Alt+Shift+R` (**Sticky Format Painter**) to code consecutive passages by selecting with the mouse.",
                "Toggle the portable 4-channel **`UV Skim` Optical Lens** (`aporia-uv-lens.json`) to illuminate uncoded prose via `CSS.highlights` with `0` bytes mutated in `.md` files or Zotero SQLite notes."
              ]
            }
          ],
          tip: "Use the quick-tool strip or footer buttons below to cycle Floating / Left / Right Edge Rail live or open the zero-config 60-Second CC-BY 4.0 Playground note."
        },
        {
          id: "subcodes-zing",
          aliases: ["subcode", "subcodes", "zing"],
          label: "2 · #subcodes & AI Zing",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 2 · 6-LEVEL HIERARCHICAL #SUBCODE CHIPS · HUMAN-IN-THE-LOOP ✨ ZING STRIP",
          badge: "Feeds L1.5 & L3 Graph",
          title: "Pairing Deductive 9-Slot Colors With Inductive 6-Level #subcode Chips",
          summary: "Combine macro 9-slot categories (deductive structure) with 6-level hierarchical `#theme/subcode` chips (inductive nuance) and optional human-in-the-loop AI Zing discovery.",
          diagram: {
            archetype: "subcode-hierarchy",
            tone: "violet",
            header: "DEDUCTIVE 9-SLOT COLOR × INDUCTIVE 6-LEVEL #SUBCODE TREE × ORTHOGONAL AI ZING",
            exampleChip: "#theory/cognition/scaffolding",
            step2Title: "2. Deductive × Inductive",
            step2Line1: "Macro Slot 5 (Theory)",
            step2Line2: "+ Micro #subcode chip",
            step2Pill: "6 Levels (/ or ::)",
            step2Foot: "Indexed by L1.5 & L3",
            step3Title: "3. ✨ Zing Discovery",
            step3Line1: "Select 60+ chars for",
            step3Line2: "non-destructive [AI]",
            step3Pill: "Keep · Recolor · Undo",
            step3Foot: "Atomic Undo in Zotero",
            step4Title: "4. Codebooks",
            step4Line1: "tnt-palette-v1 JSON",
            step4Line2: "& REFI-QDA .qdc sync",
            step4Pill: "Share Kit Ready",
            step4Foot: "Team IRR aligned",
          },
          cards: [
            {
              step: 1,
              tag: "#subcode Chips",
              heading: "6-Level Hierarchical Inductive Subcodes",
              tone: "violet",
              bullets: [
                "Click `#` on the palette/rail to attach nested subcodes like `#theory/cognition/scaffolding` or `#methods::sampling::purposive` (up to 6 levels deep).",
                "Autocomplete suggests existing vault/library subcodes so terminology stays consistent across hundreds of notes."
              ]
            },
            {
              step: 2,
              tag: "Pipeline Bridge",
              heading: "Zero-Friction Handoff Into Qualitative Studio & Graph",
              tone: "cyan",
              bullets: [
                "Every `<mark data-taxonomy=\"slot-N\" data-tnt-subcode=\"...\">` and `#subcode` chip is indexed automatically by **Qualitative Studio** (`L1.5`), **Taxonomy Constellation** (`L3`), and **Aporia Atelier MCP** (`L5`)."
              ]
            },
            {
              step: 3,
              tag: "AI Zing!",
              heading: "Human-in-the-Loop ✨ Zing Semantic Discovery",
              tone: "fuchsia",
              bullets: [
                "When **Taxonomy Triage** (`L2`) is installed, selecting `60+` characters offers **✨ Zing** to layer candidate semantic highlights onto dense prose.",
                "`[AI]` spans carry `data-tnt-ai=\"1\"` so you can keep, recolor, or strip `[AI]` spans in 1 click (with atomic ProseMirror Undo in Zotero) without touching manual highlights."
              ]
            },
            {
              step: 4,
              tag: "Codebooks",
              heading: "Portable Codebooks & REFI-QDA (.qdc) Interop",
              tone: "emerald",
              bullets: [
                "Export/import `tnt-palette-v1` JSON palettes, Markdown Codebook reference tables, or standard REFI-QDA `.qdc` codebooks for NVivo, ATLAS.ti, and MAXQDA."
              ]
            }
          ],
          tip: "In Zotero Note-Taker, open Tools → Nested Tag Tree Explorer (or click Tag Tree in Constellation) to browse and refactor your entire / and :: tag hierarchy visually."
        },
        {
          id: "cards-digest-audio",
          aliases: ["recipes"],
          label: "3 · Visual Cards, Digest & Audio",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 3 · ZERO-AI SVG TAXONOMY CARDS · INTERACTIVE DIGEST · 5-TIER STUDIO AUDIO (🔊)",
          badge: "$0.00 Offline Synthesis",
          title: "1-Click Taxonomy Summary Cards, Interactive Digest & Studio Pronunciation",
          summary: "Distill long coded notes into pure-vector SVG Summary Cards or `[!tnt-1..9]` callout decks at `$0.00`, browse library-wide highlights in Zotero's Digest window, and pronounce technical terms.",
          diagram: {
            archetype: "waveform-transcript",
            tone: "cyan",
            header: "ZERO-AI SVG SUMMARY CARDS · ZOTERO INTERACTIVE DIGEST · 5-TIER PRONUNCIATION (LRU 50)",
            waveTitle: "1. Studio Audio Pronunciation (🔊)",
            waveFoot: "5-tier headword lookup · 50-entry LRU cache",
            cueTitle: "2. 1-Click Visual Taxonomy Cards",
            rTopTitle: "3. Zotero Digest",
            rTopLine1: "Keys 1–9, j/k, Enter",
            rTopLine2: "c (Z-Link) · p (Pandoc)",
            rBotTitle: "4. Collector Themes",
            rBotLine1: "Alt+Shift+E unlocks",
            rBotLine2: "4 Atelier palettes",
          },
          cards: [
            {
              step: 1,
              tag: "Audio (🔊)",
              heading: "5-Tier Scholarly Term Pronunciation Engine",
              tone: "fuchsia",
              bullets: [
                "Click `🔊` on unfamiliar scholarly, philosophical, or taxonomic headwords (*epoché*, *aporia*, *heuristics*, Latin binomials) for crisp audio playback.",
                "Uses a bounded 50-entry LRU cache with automatic `URL.revokeObjectURL()` memory cleanup."
              ]
            },
            {
              step: 2,
              tag: "Summary Cards",
              heading: "Zero-AI SVG Taxonomy Cards & [!tnt-1..9] Callouts",
              tone: "cyan",
              bullets: [
                "Click the Summary Card button on the palette to compile all coded passages in the current note into a pure-vector **SVG Visual Summary Card** or grouped `[!tnt-1..9]` Markdown/HTML callout box.",
                "Runs 100% deterministically at `$0.00` with clickable jump-back anchors."
              ]
            },
            {
              step: 3,
              tag: "Zotero Digest",
              heading: "Interactive Taxonomy Digest Window (Zotero)",
              tone: "emerald",
              bullets: [
                "Open **Interactive Taxonomy Digest** in Zotero to filter coded passages across items/collections by slot (`1–9`, `0` reset) and `Manual` vs. `[AI]` origin.",
                "Navigate with `j/k`, jump to PDF page with `Enter`, copy APA Z-Links (`c`) or Pandoc `[@citekey, p. X]` (`p`), or export an SVG Visual Summary Board."
              ]
            },
            {
              step: 4,
              tag: "Epoché Themes",
              heading: "4 Unlockable Atelier Collector Visual Themes",
              tone: "amber",
              bullets: [
                "Press `Alt+Shift+E` (or rapid-click `✨` 5× in Settings/Preferences) to unlock *1890s Cyanotype*, *Illuminated Parchment*, *Swiss Bauhaus*, and *Obsidian Synthwave* across Note-Taker, Triage, and Constellation."
              ]
            }
          ],
          tip: "In Zotero PDF Reader & EPUB/Snapshot Reflow mode, Note-Taker also supports clean distraction-free reading typography and current-page TTS / reflow tracking."
        },
        {
          id: "wcag-recolor",
          aliases: ["recolor", "wcag", "contrast"],
          label: "4 · WCAG Auditor & Batch Recolor",
          dotDark: "#e879f9",
          dotLight: "#a21caf",
          kicker: "TAB 4 · LIVE WCAG 2.1 AA/AAA CONTRAST AUDITOR · PREVIEW-FIRST BATCH RECOLOR",
          badge: "Mandatory Dry-Run Preview",
          title: "Dual-Theme WCAG 2.1 Contrast Auditing & Safe Vault/Library Batch Recolor",
          summary: "Keep every custom palette readable across Dark and Light modes with 1-click hue-preserving WCAG fixes, and migrate legacy highlight hexes safely with mandatory dry-run previews.",
          diagram: {
            archetype: "diff-and-sankey",
            tone: "fuchsia",
            header: "WCAG 2.1 AA/AAA DUAL-THEME CONTRAST AUDITOR × MANDATORY DRY-RUN BATCH RECOLOR",
            diffTitle: "1. WCAG 2.1 AA / AAA Auditor",
            beforeText: "Yellow #FFD400 on White: 1.4:1 FAIL",
            afterText: "Auto-Fix → #8A6500 Ink: 5.2:1 AA PASS",
            diffFoot1: "Audits Text, Highlight & Underline",
            diffFoot2: "across Dark & Light themes + Undo.",
            midTitle: "2. Scope Funnel (Dry-Run First)",
            sLeft1: "Note",
            sLeft2: "Folder",
            sMid: "Preview",
            sRight: "Apply",
            midFoot1: "Apply stays disabled until dry-run",
            midFoot2: "shows exact file & span change counts",
            topRightTitle: "3. Fence & YAML Protection",
            topRightCode: "Skips ---YAML--- & ```code```",
            topRightSub: "Never corrupts frontmatter or CSS",
            botRightTitle: "4. Zotero Batch Note Tools",
            botRightCode: "Selected · Collection · Library",
            botRightSub: "Recolor marks or strip inline fonts",
          },
          cards: [
            {
              step: 1,
              tag: "WCAG 2.1",
              heading: "Live Dark & Light Contrast Ratios + 1-Click Auto-Fix",
              tone: "fuchsia",
              bullets: [
                "Pastel yellow or cyan text legible on a `#111827` dark canvas often drops below `1.5:1` on a `#ffffff` light canvas.",
                "The **WCAG 2.1 Contrast Auditor** measures exact luminance ratios (`≥ 4.5:1` AA, `≥ 7.0:1` AAA) across Text, Highlight, and Underline modes and applies hue-preserving fixes in 1 click."
              ]
            },
            {
              step: 2,
              tag: "Dry-Run Guard",
              heading: "Preview-First Batch Recolor & Legacy Cleanup",
              tone: "cyan",
              bullets: [
                "Migrate old highlight hexes (`replace`), unify marks (`recolor_all_marks`), or strip specific inline styles across the active note, a folder, or your entire vault / Zotero library.",
                "`Apply` remains locked until `Preview` reports exact matched documents, span counts, and sample titles."
              ]
            },
            {
              step: 3,
              tag: "Syntax Safety",
              heading: "YAML Frontmatter & Fenced Code Block Protection",
              tone: "violet",
              bullets: [
                "`planBatchRecolor` parses protected ranges first so YAML frontmatter, fenced ```code``` blocks, and inline code literals are never altered during batch recoloring."
              ]
            },
            {
              step: 4,
              tag: "Typography",
              heading: "Non-Destructive Zotero Note Prose & Font Controls",
              tone: "emerald",
              bullets: [
                "In Zotero Preferences, soften uncolored default prose in Dark Mode (leaving Pure White Slot 9 crisp for standout synthesis) and switch note fonts live via the `F` toolbar picker without mutating raw note HTML."
              ]
            }
          ],
          tip: "Run the WCAG Contrast Auditor whenever you design a custom discipline palette so exported HTML briefs, Light-Mode screenshots, and PDF prints stay razor-sharp."
        },
        {
          id: "sync-shortcuts",
          aliases: ["shortcuts", "syntax", "palette-import", "eink"],
          label: "5 · 2-Way Sync, E-Ink & Shortcuts",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 5 · 2-WAY MD ↔ ZOTERO HTML · CIE76 E-INK SNAP · COMPLETE SHORTCUT REFERENCE",
          badge: "XSS-Safe 2-Way Converter",
          title: "2-Way Obsidian ↔ Zotero Color Fidelity, E-Ink Snap & Keyboard Cheat-Sheet",
          summary: "Copy and sync colored prose, tables, nested blockquotes, and `#subcode` chips bidirectionally between Obsidian Markdown and Zotero ProseMirror HTML without losing formatting.",
          diagram: {
            archetype: "surgical-sync-zones",
            tone: "amber",
            header: "OBSIDIAN MARKDOWN ↔ ZOTERO PROSEMIRROR HTML 2-WAY BRIDGE & CIE76 E-INK SNAP",
            leftTitle: "1. Shortcut Deck",
            proseTitle: "2. Manual Synthesis Outside Sync Zone (Untouched)",
            zoneTitle: "3. 2-Way <mark>, <u>, Tables, Blockquotes & #subcodes",
            rightTitle: "4. CIE76 E-Ink + L1",
          },
          cards: [
            {
              step: 1,
              tag: "Shortcuts",
              heading: "Keyboard-First Coding Shortcuts",
              tone: "amber",
              bullets: [
                "`Alt+1..9` apply Slot 1–9 · `Alt+0` clear inline color/mark/underline · `Alt+M` cycle Text / Highlight / Underline.",
                "`Alt+P` summon palette at cursor · `Alt+R` repeat last style · `Alt+Shift+R` sticky format painter · `Ctrl+Shift+K` cross-suite Zotero command/search palette."
              ]
            },
            {
              step: 2,
              tag: "2-Way & Sentinel",
              heading: "Lossless Obsidian MD ↔ Zotero HTML & Note-Editor Sentinel Pivots",
              tone: "emerald",
              bullets: [
                "Preserves all 9 semantic color slots, colored underlines, `#subcode` chips, Markdown tables, nested blockquotes, `data-obsidian-path`, and `zotero://open-pdf/` page links across 2-way sync and copy/paste (with strict XSS script stripping).",
                "In Zotero 11's ProseMirror Note Editor, highlight any concept or reference string for 1-click **`🧭 Discover · 🔎 Chase`**, or trigger paper-level **`🔗 Snowball`**, **`📚 Harvest Refs`**, and **`📌 Follow-Up`** directly into **Library Sentinel**."
              ]
            },
            {
              step: 3,
              tag: "CIE76 E-Ink",
              heading: "1-Click External Tablet / E-Ink Highlight Snap",
              tone: "cyan",
              bullets: [
                "Normalize external iPad, Boox, or reMarkable PDF annotation colors to your active 9-slot palette in perceptual CIE76 Lab space (emitting strict lowercase `#rrggbb` for Zotero 7–11)."
              ]
            },
            {
              step: 4,
              tag: "Chronicle L1",
              heading: "Clean Study Chronicle (L1) Telemetry",
              tone: "violet",
              bullets: [
                "Study Chronicle `L1` records real coded-highlight and coded-note counts plus your active 9-slot distribution (excluding `_Study_Chronicles/`, `_Templates/`, and `.excalidraw.md` noise)."
              ]
            }
          ],
          tip: "Pipeline Handoff: Every 9-slot highlight and #subcode you create in L1 flows directly into L1.5 Qualitative Studio, L2 Taxonomy Triage, and L3 Taxonomy Constellation."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "taxonomy-digest",
    typeof __AA_STRIP_GUIDE_TAXONOMY_DIGEST__ === "undefined"
      ? function () {
          return {
      id: "taxonomy-digest",
      stageId: "l1",
      pluginIdZotero: "zotero-taxonomy-notetaker@asstrole",
      title: "Interactive Taxonomy Digest — Synthesis & Citation Guide",
      subtitle: "Filter, keyboard-navigate, cite, and export every color-coded PDF highlight and note span across selected Zotero items or collections.",
      tabs: [
        {
          id: "filters-origin",
          aliases: ["anatomy", "overview"],
          label: "1 · 9-Slot & Origin Filters",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 1 · KEYS 1–9 SLOT ISOLATION · HUMAN VERIFIED VS. [AI] TRIAGE ORIGIN",
          badge: "Instant Multi-Item Slice",
          title: "Isolating Semantic Color Slots & Human vs. [AI] Passage Origins",
          summary: "Aggregate coded passages across a single paper, multi-selected items, or an entire Zotero collection and slice instantly by epistemological category or authorship origin.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "ZOTERO SELECTION → 9-SLOT KEYS (1–9 / 0) → ORIGIN SPLIT (MANUAL VS [AI]) → LIVE SEARCH",
            stages: [
              { kicker: "SCOPE", title: "Items or Collection", line1: "Harvests PDF highlights", line2: "& colored note spans", pill: "Async Plural Load", tone: "cyan" },
              { kicker: "KEYS 1–9", title: "Slot Isolation", line1: "Press 1–9 to solo slot", line2: "or 0 to reset all", pill: "Live Count Badges", tone: "amber" },
              { kicker: "ORIGIN", title: "Manual vs. [AI]", line1: "Separate human coding", line2: "from Triage / Zing", pill: "Epistemic Rigor", tone: "violet" },
              { kicker: "QUERY", title: "Phrase & #Tag Filter", line1: "Instant substring &", line2: "#subcode filtering", pill: "Zero Latency", tone: "emerald" },
            ],
            footerText: "Press 1–9 at any time inside Digest to solo a single taxonomy slot; press 0 to show all 9 slots.",
          },
          cards: [
            {
              step: 1,
              tag: "Harvest",
              heading: "Unified PDF Annotation & ProseMirror Note Harvester",
              tone: "cyan",
              bullets: [
                "Collects both Zotero PDF Reader highlights/underlines and colored `<mark>` / `<span>` / `<u>` passages inside Zotero child notes.",
                "Maps every passage to its canonical 1–9 semantic slot and printed page label."
              ]
            },
            {
              step: 2,
              tag: "Keys 1–9",
              heading: "Single-Keystroke Chromatic Filtering",
              tone: "amber",
              bullets: [
                "Click any swatch pill or press keys `1` through `9` to isolate e.g. only *Empirical Findings* (`Slot 4`) or *Knowledge Gaps* (`Slot 7`) across 30 papers at once.",
                "Press `0` to clear slot filters."
              ]
            },
            {
              step: 3,
              tag: "Origin Guard",
              heading: "Distinguishing Human Close-Reading From [AI] Spans",
              tone: "violet",
              bullets: [
                "Toggle **Origin** pills (`All`, `Manual Only`, `[AI] Only`) to audit first-pass `[AI]` triage/Zing spans separately from your human-verified close-reading highlights."
              ]
            },
            {
              step: 4,
              tag: "Search",
              heading: "Instant Keyword, Author & #Subcode Search",
              tone: "emerald",
              bullets: [
                "Type in the search box to narrow the active slice by quote text, annotation comment, `#subcode`, author, or citekey."
              ]
            }
          ],
          tip: "Soloing Slot 7 (Knowledge Gaps) across a collection in Digest is the fastest way to assemble a dissertation gap statement with exact page citations."
        },
        {
          id: "keyboard-cite",
          label: "2 · Keyboard & 1-Key Citations",
          dotDark: "#2dd4bf",
          dotLight: "#0f766e",
          kicker: "TAB 2 · VIM-STYLE J/K NAVIGATION · ENTER PDF JUMP · C (APA Z-LINK) · P (PANDOC)",
          badge: "Zero-Mouse Workflow",
          title: "Keyboard Row Navigation, Direct PDF Jump & Instant Citation Copy",
          summary: "Fly through hundreds of coded excerpts without touching the mouse — jump straight to the exact PDF coordinate or copy formatted citations in a single keystroke.",
          diagram: {
            archetype: "four-step-flow",
            tone: "teal",
            header: "KEYBOARD TRIAGE & CITATION RAIL: J / K MOVE → ENTER OPEN PDF → C APA Z-LINK → P PANDOC",
            stages: [
              { kicker: "J / K", title: "Row Navigation", line1: "Move focus smoothly", line2: "down / up excerpt list", pill: "Arrow Keys Also Work", tone: "teal" },
              { kicker: "ENTER", title: "Exact PDF Jump", line1: "Opens Zotero Reader at", line2: "exact page & annotation", pill: "zotero://open-pdf/", tone: "cyan" },
              { kicker: "KEY C", title: "Copy APA + Z-Link", line1: "Verbatim quote + APA", line2: "(Author, Year, p. X)", pill: "Deep-Link Anchored", tone: "violet" },
              { kicker: "KEY P", title: "Copy Pandoc Citekey", line1: "\"Quote\" [@citekey,", line2: "p. 14] for MD/LaTeX", pill: "Loom & L4 Ready", tone: "emerald" },
            ],
            footerText: "Every copied citation carries exact printed page numbers ready for Layer 4 Citation Provenance verification.",
          },
          cards: [
            {
              step: 1,
              tag: "j / k Nav",
              heading: "Rapid Vim-Style Excerpt Scanning",
              tone: "teal",
              bullets: [
                "Press `j` / `k` (or `ArrowDown` / `ArrowUp`) to step through filtered passages with automatic scroll-into-view focus."
              ]
            },
            {
              step: 2,
              tag: "Enter Jump",
              heading: "Instant Context Verification in Zotero Reader",
              tone: "cyan",
              bullets: [
                "Press `Enter` on any focused row to jump straight to that exact highlighted rectangle inside Zotero's PDF Reader (or focus the source child note)."
              ]
            },
            {
              step: 3,
              tag: "Key c",
              heading: "1-Key APA Citation + Clickable Zotero Deep Link",
              tone: "violet",
              bullets: [
                "Press `c` to copy the verbatim quote formatted with its APA `(Author, Year, p. X)` citation and `zotero://open-pdf/...` URI."
              ]
            },
            {
              step: 4,
              tag: "Key p",
              heading: "1-Key Better BibTeX / Pandoc Citation Copy",
              tone: "emerald",
              bullets: [
                "Press `p` to copy `\"verbatim quote\" [@citekey, p. X]` ready to paste directly into Obsidian Markdown, Quarto (`.qmd`), LaTeX, or **Evidence Loom**."
              ]
            }
          ],
          tip: "Citations copied via 'p' include the exact [@citekey, p. X] locator grammar verified automatically by Layer 4 Citation Provenance."
        },
        {
          id: "notes-markdown",
          label: "3 · Summary Notes & Markdown",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · GROUPED ZOTERO SUMMARY NOTES · CLIPBOARD MARKDOWN · SURGICAL SYNC SAFETY",
          badge: "Non-Destructive Export",
          title: "Compiling Grouped Zotero Summary Notes & Obsidian Markdown Slices",
          summary: "Turn any filtered Digest slice into a permanent color-grouped Zotero Child Summary Note or clipboard Markdown packet without touching your existing notes.",
          diagram: {
            archetype: "four-step-flow",
            tone: "violet",
            header: "FILTERED SLICE → GROUP BY 9-SLOT TAXONOMY → ZOTERO CHILD NOTE OR OBSIDIAN MARKDOWN",
            stages: [
              { kicker: "SLICE", title: "Active Filter Set", line1: "Exports exactly what", line2: "matches current filters", pill: "1 Paper or Collection", tone: "cyan" },
              { kicker: "GROUPING", title: "9-Slot Headings", line1: "Clusters quotes under", line2: "semantic slot banners", pill: "True-Color Dots", tone: "violet" },
              { kicker: "ZOTERO NOTE", title: "Save Summary Note", line1: "Creates new tagged", line2: "ProseMirror child note", pill: "Clickable PDF Links", tone: "emerald" },
              { kicker: "MARKDOWN", title: "Copy for Obsidian", line1: "Clean [!tnt-1..9] or", line2: "bulleted [@citekey]", pill: "2-Way Sync Compatible", tone: "amber" },
            ],
            footerText: "Saving a Digest Summary Note creates a fresh child note — existing manual notes are never overwritten.",
          },
          cards: [
            {
              step: 1,
              tag: "Filter-Aware",
              heading: "What You See Is What Exports",
              tone: "cyan",
              bullets: [
                "Digest exports honor your active slot (`1–9`), Origin (`Manual` vs. `[AI]`), and search filters so you can build targeted thematic briefs."
              ]
            },
            {
              step: 2,
              tag: "Zotero Note",
              heading: "1-Click Grouped Zotero Summary Note",
              tone: "emerald",
              bullets: [
                "Creates a structured Zotero child note organized by semantic color category with preserved highlight colors and clickable `zotero://open-pdf/` page links."
              ]
            },
            {
              step: 3,
              tag: "Markdown",
              heading: "Clipboard Markdown for Obsidian & Manuscripts",
              tone: "amber",
              bullets: [
                "Copy clean Markdown grouped by taxonomy slot with `@citekey` and page locators ready for Obsidian literature synthesis."
              ]
            },
            {
              step: 4,
              tag: "2-Way Sync",
              heading: "Seamless Zotero Desk Round-Trip",
              tone: "violet",
              bullets: [
                "Generated Zotero Summary Notes sync cleanly into **Zotero Desk** (`L0`) while keeping all 9 slot colors and deep links intact."
              ]
            }
          ],
          tip: "Filter Digest to 'Manual Only' before exporting a Summary Note when you want a 100% human-coded evidence appendix."
        },
        {
          id: "visual-boards",
          label: "4 · Offline SVG Visual Boards",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 4 · $0.00 PURE-VECTOR SVG VISUAL SUMMARY BOARDS · DARK & LIGHT PAPER",
          badge: "$0.00 · Zero AI Calls",
          title: "Generating Offline Pure-Vector SVG Visual Summary Boards",
          summary: "Render your filtered coded passages into a crisp, zero-AI Bento Visual Summary Board SVG suitable for advisor meetings, slide decks, or Obsidian embeds.",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "DETERMINISTIC BENTO LAYOUT → 9-SLOT COLOR CARDS → PURE-VECTOR .SVG VISUAL BOARD",
            stages: [
              { kicker: "$0.00 ENGINE", title: "Zero LLM Calls", line1: "100% deterministic", line2: "local geometry layout", pill: "Instant Render", tone: "emerald" },
              { kicker: "9-SLOT BENTO", title: "Color-Coded Tiles", line1: "Groups verbatim quotes", line2: "& page locators [p. X]", pill: "Zero Overlap", tone: "cyan" },
              { kicker: "THEMES", title: "Dark & Light Ready", line1: "WCAG AA contrast on", line2: "screen, slides & print", pill: "+ 4 Collector Themes", tone: "violet" },
              { kicker: "PORTABLE", title: "Pure Vector .SVG", line1: "Infinite zoom in", line2: "browsers & Obsidian", pill: "Zero Hallucination", tone: "amber" },
            ],
            footerText: "Every quote on a Visual Summary Board is 100% character-exact from your coded highlights.",
          },
          cards: [
            {
              step: 1,
              tag: "Zero-AI",
              heading: "100% Verbatim, $0.00 Visual Synthesis",
              tone: "emerald",
              bullets: [
                "Builds visual topology cards directly from your coded highlights with zero API keys, zero network calls, and zero risk of paraphrased quotes."
              ]
            },
            {
              step: 2,
              tag: "Bento Grid",
              heading: "Collision-Free Chromatic Card Geometry",
              tone: "cyan",
              bullets: [
                "Arranges category cards by active 9-slot distribution with citation headers, verbatim excerpts, and `[p. X]` badges."
              ]
            },
            {
              step: 3,
              tag: "Themes",
              heading: "Dark, Light & Atelier Collector Palettes",
              tone: "violet",
              bullets: [
                "Supports crisp Dark and Light scholarly themes (plus the 4 unlockable `Alt+Shift+E` Atelier Collector palettes)."
              ]
            },
            {
              step: 4,
              tag: "Companion",
              heading: "Upgrade to Multi-Page Visual Books in L2 Triage",
              tone: "amber",
              bullets: [
                "Want multi-topology Excalidraw `.excalidraw.md` canvases, Concept Hubs, or 16:9 Seminar Slides? Right-click the item and choose **Build Offline Visual Book ($0.00)** in Taxonomy Triage."
              ]
            }
          ],
          tip: "Embed exported Digest .svg Visual Boards directly inside Obsidian notes (`![[Board.svg]]`) for crisp retina vector rendering at any zoom level."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "nested-tag-tree",
    typeof __AA_STRIP_GUIDE_NESTED_TAG_TREE__ === "undefined"
      ? function () {
          return {
      id: "nested-tag-tree",
      stageId: "l1",
      pluginIdObsidian: "taxonomy-constellation",
      pluginIdZotero: "zotero-taxonomy-notetaker@asstrole",
      title: "Nested Tag Tree Explorer — Hierarchy, Refactor & Graph Focus Guide",
      subtitle: "Shared 3-way hierarchical tag engine (tag-tree-core.js) across Zotero Note-Taker and Obsidian/Zotero Constellation: / and :: trees, OR/AND Tracks, dry-run prefix rename, and Dual-Open (⧉).",
      tabs: [
        {
          id: "tree-rollup",
          aliases: ["anatomy", "overview"],
          label: "1 · Hierarchical / & :: Rollup",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 1 · SHARED 3-WAY TAG-TREE-CORE.JS · SLASH (/) & COLON (::) SUBTREE ROLLUP",
          badge: "6-Level Branch Guides",
          title: "Automatic Parent/Child Tag Tree Rollup With Zero Double-Counting",
          summary: "Transform flat Zotero and Obsidian tag lists into an expandable L-guided taxonomic tree unifying `/` and `::` hierarchies across items, PDF annotations, frontmatter, and `#subcode` chips.",
          diagram: {
            archetype: "subcode-hierarchy",
            tone: "violet",
            header: "FLAT TAGS → NORMALIZED / & :: TREE → UNIQUE SUBTREE ROLLUP COUNTS → DRAGGABLE SPLIT",
            exampleChip: "methods/qualitative/phenomenology",
            step2Title: "2. / & :: Unified",
            step2Line1: "theory/load &",
            step2Line2: "theory::load align",
            step2Pill: "All vs. Nested Only",
            step2Foot: "Instant live filter",
            step3Title: "3. Unique Rollup",
            step3Line1: "Parent branch counts",
            step3Line2: "unique works once",
            step3Pill: "Zero Double-Count",
            step3Foot: "L-shaped tree guides",
            step4Title: "4. Copy Outline",
            step4Line1: "1-click indented .md",
            step4Line2: "codebook tree export",
            step4Pill: "Copy Outline Btn",
            step4Foot: "Draggable splitter",
          },
          cards: [
            {
              step: 1,
              tag: "Syntax",
              heading: "Slash (/) and Double-Colon (::) Taxonomies",
              tone: "violet",
              bullets: [
                "Tags such as `methods/phenomenology/epoche` or `theory::cognition::working-memory` automatically nest under expandable parent branches with L-shaped visual branch guides.",
                "Toggle **All** vs. **Nested** on the violet `HIERARCHY & MATCH` track to focus purely on structured multi-level taxonomies."
              ]
            },
            {
              step: 2,
              tag: "Rollup Math",
              heading: "Accurate Unique-Work Subtree Counts",
              tone: "cyan",
              bullets: [
                "Parent node badges count unique matching documents across the entire subtree — a paper tagged with three sibling subcodes under `methods/` is counted once, never triple-counted."
              ]
            },
            {
              step: 3,
              tag: "Markdown Tree",
              heading: "1-Click Copy Markdown Tag Outline",
              tone: "emerald",
              bullets: [
                "Click `Copy Outline` on the `HIERARCHY & MATCH` track to copy a clean indented Markdown bullet tree (with counts) for dissertation methods appendices or advisor reviews."
              ]
            },
            {
              step: 4,
              tag: "Ergonomics",
              heading: "Draggable Split Resizer & Live Branch Filter",
              tone: "amber",
              bullets: [
                "Drag the center vertical split bar to widen deep tag hierarchies on the left or expand result cards on the right."
              ]
            }
          ],
          tip: "Use consistent lowercase root prefixes (e.g., theory/, methods/, findings/, gaps/) — and run Library Sentinel's Tag Collision Merger if legacy mixed-case tags exist."
        },
        {
          id: "boolean-tracks",
          label: "2 · OR / AND & Item-Type Tracks",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 2 · MULTI-BRANCH BOOLEAN (OR / AND) · ACCENTED ITEM-TYPE FILTER TRACK",
          badge: "Cross-Branch Intersection",
          title: "Intersecting Concept Branches With OR / AND & Item-Type Tracks",
          summary: "Select multiple branches simultaneously in `OR` (union) or `AND` (intersection) mode, then slice matching works by document category on the cyan `ITEM TYPES` track.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "MULTI-BRANCH SELECTION → OR (UNION) VS. AND (INTERSECTION) → ITEM-TYPE TRACK",
            stages: [
              { kicker: "MULTI-SELECT", title: "Pick 2+ Branches", line1: "e.g. theory/provenance", line2: "+ methods/interviews", pill: "Subtree Inclusive", tone: "violet" },
              { kicker: "OR MODE", title: "Broad Thematic Union", line1: "Matches works carrying", line2: "ANY selected branch", pill: "Literature Sweep", tone: "cyan" },
              { kicker: "AND MODE", title: "Strict Intersection", line1: "Isolates works bridging", line2: "ALL selected branches", pill: "Gap & Bridge Finder", tone: "emerald" },
              { kicker: "ITEM TYPES", title: "4-Category Track", line1: "Articles · Books/Theses", line2: "Visual Books · Notes", pill: "Type-Accented Cards", tone: "amber" },
            ],
            footerText: "Switching to AND mode instantly reveals which papers bridge two distinct theoretical or methodological branches.",
          },
          cards: [
            {
              step: 1,
              tag: "OR Union",
              heading: "OR Mode for Comprehensive Section Gathering",
              tone: "cyan",
              bullets: [
                "Select several related branches in `OR` mode to gather every source relevant to a chapter section across descendant sub-tags."
              ]
            },
            {
              step: 2,
              tag: "AND Bridge",
              heading: "AND Mode to Spot Method × Theory Intersections",
              tone: "emerald",
              bullets: [
                "Flip to `AND` mode to find works tagged in **every** selected subtree (for example, `theory/cognition` **AND** `methods/ethnography`) — or confirm a true literature gap when the intersection returns `0` works!"
              ]
            },
            {
              step: 3,
              tag: "Item Types",
              heading: "Cyan ITEM TYPES Edge-Accented Filter Track",
              tone: "amber",
              bullets: [
                "In Zotero: filter results across `All`, `Articles & Papers`, `Books & Theses`, `Reports & Web`, and `Other`.",
                "In Obsidian: filter across `All`, `Literature Notes`, `Visual Books`, `Triage & Synthesis`, and `General Notes`."
              ]
            },
            {
              step: 4,
              tag: "Visual Cues",
              heading: "Type-Accented Result Cards",
              tone: "violet",
              bullets: [
                "Each matched card carries a semantic left-border accent and matched tag chips so you see exact child subtags at a glance."
              ]
            }
          ],
          tip: "When AND mode shows zero works connecting Concept A and Method B, open Taxonomy Constellation (L3) and press Shift (UV Blacklight) to test for Swanson A-B-C bridge candidates."
        },
        {
          id: "subtree-rename",
          label: "3 · Safe Subtree Prefix Rename",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 3 · COLLISION-GUARDED DRY-RUN SUBTREE RENAME · INTRA-BATCH SAFETY",
          badge: "Preview-First Refactor",
          title: "Refactoring Entire Tag Subtrees Safely With Dry-Run Diff Previews",
          summary: "Reorganize evolving research taxonomies — moving `#old/branch/*` to `#new/branch/*` across every descendant subtag and item — with strict collision and intra-batch deduplication guards.",
          diagram: {
            archetype: "diff-and-sankey",
            tone: "emerald",
            header: "SUBTREE PREFIX REFACTOR: DRY-RUN DIFF PREVIEW + INTRA-BATCH COLLISION DEDUPLICATION",
            diffTitle: "1. Subtree Prefix Rewrite",
            beforeText: "methods/interviews/* (34 items)",
            afterText: "methods/qualitative/interviews/*",
            diffFoot1: "Rewrites root + all child subtags",
            diffFoot2: "atomically across matched items.",
            midTitle: "2. Collision & Dedupe Guard",
            sLeft1: "Old Tag",
            sLeft2: "Target",
            sMid: "Dedupe",
            sRight: "Clean",
            midFoot1: "Prevents duplicate tags if an item",
            midFoot2: "already carries the target subtag",
            topRightTitle: "3. Mandatory Dry-Run Preview",
            topRightCode: "Preview Affected Items & Tags First",
            topRightSub: "Zero blind mutations on library/vault",
            botRightTitle: "4. Async Plural Zotero Save",
            botRightCode: "await Zotero.Items.getAll(...) Safe",
            botRightSub: "Read-only group libraries protected",
          },
          cards: [
            {
              step: 1,
              tag: "Cascade",
              heading: "1-Operation Prefix Rewrite Across All Descendants",
              tone: "emerald",
              bullets: [
                "Renaming `coding/open` → `methodology/open-coding` automatically updates `coding/open`, `coding/open/in-vivo`, and every deeper child leaf."
              ]
            },
            {
              step: 2,
              tag: "Collision Safe",
              heading: "Intra-Batch Merge & Duplicate Tag Prevention",
              tone: "cyan",
              bullets: [
                "`tag-tree-core.js` detects when merging branch A into existing branch B would place two identical tags on the same item, deduplicating cleanly with zero data loss."
              ]
            },
            {
              step: 3,
              tag: "Dry-Run",
              heading: "Inspect Exact Affected Tag & Item Counts First",
              tone: "violet",
              bullets: [
                "Always review the dry-run summary (total affected tags, items, and collision merges) before confirming the refactor."
              ]
            },
            {
              step: 4,
              tag: "CAQDAS Twin",
              heading: "Refactor Inline Markdown #codes in Qualitative Studio",
              tone: "amber",
              bullets: [
                "Need to split or merge inline `#code/subcode` occurrences inside interview transcripts with a Lincoln & Guba rationale log? Use **Qualitative Studio** (`L1.5`) Tab 1 Refactor."
              ]
            }
          ],
          tip: "You can safely merge two synonymous tag trees simply by renaming Subtree A to Subtree B's exact prefix — tag-tree-core deduplicates overlapping items automatically."
        },
        {
          id: "links-dualopen",
          label: "4 · Cross-PDF Links & Dual-Open",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 4 · DUAL-OPEN ([NOTE]/[SELECT] + [⧉] POP-OUT) · CROSS-PDF GOLD LINKS · GRAPH FOCUS",
          badge: "XSS-Safe Pinned Diagrams",
          title: "Dual-Open Pop-Out Windows, Cross-PDF Annotation Links & Canvas Focus",
          summary: "Keep your Tag Tree or Constellation graph visible on one monitor while popping matched PDFs or notes into separate windows (`⧉`), and trace explicit cross-PDF annotation links.",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "DUAL-OPEN (SAME TAB + [⧉] NEW WINDOW) · CROSS-PDF GOLD LINKS · CONSTELLATION FOCUS",
            stages: [
              { kicker: "DUAL-OPEN", title: "Select + [⧉] Pop-Out", line1: "Open in main workspace", line2: "OR separate OS window", pill: "Keep Tree In View", tone: "cyan" },
              { kicker: "CROSS-PDF", title: "Annotation Deep Links", line1: "zotero://open-pdf/...&", line2: "annotation=KEY edges", pill: "Typed Stances", tone: "amber" },
              { kicker: "GRAPH FOCUS", title: "1-Click Canvas Filter", line1: "Isolates matched nodes", line2: "on Constellation graph", pill: "L3 Bridge", tone: "violet" },
              { kicker: "DIAGRAMS", title: "XSS-Safe Pinning", line1: "Sanitized pure-vector", line2: "tag diagrams & outlines", pill: "Scheme-Validated", tone: "emerald" },
            ],
            footerText: "Click [⧉] on any result card to open the PDF Reader or Obsidian Note in a dedicated pop-out window!",
          },
          cards: [
            {
              step: 1,
              tag: "Dual-Open (⧉)",
              heading: "Paired Same-Window & Pop-Out Window Open",
              tone: "cyan",
              bullets: [
                "Every result card pairs a standard action (`Select` in Zotero / `[NOTE] Open` in Obsidian) with an adjacent **`⧉` Open in New Window** button.",
                "In Zotero, `⧉` calls `Zotero.Reader.open(..., { openInWindow: true })`; in Obsidian, `⧉` opens a pop-out OS window (`workspace.getLeaf(\"window\")`)."
              ]
            },
            {
              step: 2,
              tag: "Cross-PDF",
              heading: "Explicit Cross-PDF Annotation-to-Annotation Links",
              tone: "amber",
              bullets: [
                "Paste a `zotero://open-pdf/...&annotation=...` URI inside another paper's annotation comment or note to create an explicit cross-PDF scholarly link.",
                "`tag-tree-core.js` parses typed relations (`Supports`, `Contrasts`, `Extends`, `Method`) and surfaces them as **Gold manual-link arcs** in Constellation."
              ]
            },
            {
              step: 3,
              tag: "Canvas Focus",
              heading: "1-Click Focus on Taxonomy Constellation Canvas",
              tone: "violet",
              bullets: [
                "When launched from **Taxonomy Constellation** (`L3`), filter any tag subtree intersection and click **Focus on Canvas** to highlight those exact works on the epistemic graph."
              ]
            },
            {
              step: 4,
              tag: "Security",
              heading: "Scheme-Validated Links & XSS-Safe Diagrams",
              tone: "emerald",
              bullets: [
                "All URI handlers strictly allowlist safe schemes (`zotero://`, `obsidian://`, `https://`) and sanitize pinned SVG/diagram outputs."
              ]
            }
          ],
          tip: "Multi-monitor workflow: keep Taxonomy Constellation or Nested Tag Tree full-screen on Display 1, and click [⧉] to pop primary PDFs/notes onto Display 2."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "qualitative-studio",
    typeof __AA_STRIP_GUIDE_QUALITATIVE_STUDIO__ === "undefined"
      ? function () {
          return {
      id: "qualitative-studio",
      stageId: "l15",
      pluginIdObsidian: "qualitative-studio",
      pluginIdZotero: "zotero-qualitative-studio@asstrole",
      title: "Qualitative Studio — Plain-Markdown CAQDAS Visual Guide",
      subtitle: "100% offline plain-Markdown qualitative data analysis: 6-level codebook tree, 🧭 Search Literature & 2-way 🟣 + UV Skim (aporia-uv-lens.json), Register & Apply Code, <5ms Rename/Merge/Split diffs, reflexive memos, diarized audio/video waveforms, co-occurrence matrices, Empirical × Literature Triangulation, IRB Shield, and REFI-QDA (.qdpx / .qdc).",
      methodsNote: "Qualitative transcripts, field observations, and reflexive analytical memos were coded in plain-text Markdown with local participant pseudonymization, timestamped codebook evolution audit logging, literature triangulation, and REFI-QDA 1.0 (.qdpx) archival export.",
      tabs: [
        {
          id: "codebook",
          aliases: ["codebook-segments", "anatomy", "overview"],
          label: "1 · Codebook & Segments",
          dotDark: "#e879f9",
          dotLight: "#a21caf",
          kicker: "TAB 1 · INDUCTIVE 6-LEVEL CODEBOOK · DRAWER & CONTROLS · DUAL-OPEN ([NOTE] + [⧉])",
          badge: "O(log L) Binary-Search Index",
          title: "Inductive 6-Level Codebook Tree, Workspace Controls & Coded Segments",
          summary: "Examine interviews, field notes, and literature excerpts directly in plain Markdown with zero proprietary project databases, zero cloud uploads, and Dual-Open (`⧉`) pop-out reading.",
          diagram: {
            archetype: "subcode-hierarchy",
            tone: "fuchsia",
            header: "PLAIN-MARKDOWN + L1 9-SLOT HIGHLIGHTS → 6-LEVEL CODEBOOK TREE → SEGMENT INSPECTOR (⧉)",
            exampleChip: "==quote== #cognition/scaffolding",
            step2Title: "2. Dual Syntax",
            step2Line1: "==excerpt== #code/sub",
            step2Line2: "& <mark hl-slot-1..9>",
            step2Pill: "Skips YAML & Fences",
            step2Foot: "O(log L) line index",
            step3Title: "3. Tree Drawer",
            step3Line1: "6-level / & :: hierarchy",
            step3Line2: "+ Share Kit (.qdc) btn",
            step3Pill: "Drag-to-Merge Ready",
            step3Foot: "◧/◨ Collapsible rail",
            step4Title: "4. Dual-Open (⧉)",
            step4Line1: "[NOTE] same-tab jump",
            step4Line2: "+ [⧉] pop-out window",
            step4Pill: "Keep Studio Open",
            step4Foot: "Copy + #code filter",
          },
          cards: [
            {
              step: 1,
              tag: "Top Header",
              heading: "Header Telemetry, IRB Shield, Rescan Vault & Dual Syntaxes",
              tone: "fuchsia",
              bullets: [
                "The top control bar displays live `N codes · M segments` counts alongside **IRB Shield** (participant pseudonym lockbox), **Rescan vault**, `[🛒]` Capture Cart, `[🩺]` Suite Doctor (`F4`), `[?]` Studio Guide, `[Ⓐ]` Suite Menu, and `[⋮]` quick actions.",
                "Indexes both inline `==verbatim excerpt== #theme/axial/subcode` lines and **Taxonomy Note-Taker** (`L1`) 9-slot `<mark class=\"hl-slot-N\" data-tnt-subcode=\"...\">` highlights while skipping YAML frontmatter, `<!-- TNT_META -->` comments, and fenced code blocks."
              ]
            },
            {
              step: 2,
              tag: "Tree Drawer",
              heading: "Collapsible Codebook Tree (◧/◨), + Share Kit (.qdc) & + New Code",
              tone: "violet",
              bullets: [
                "Use **`◧` / `◨`** to collapse the left Codebook tree into a slim vertical rail when reading wide transcripts, or drag the vertical splitter to resize panes (double-click to reset `31%`).",
                "Click **`🎁 + Share Kit (.qdc)`** to export your hierarchical REFI-QDA codebook straight to Command Center's `/01_Codebook/` Share Kit, or **`+ New code`** to open `Register Code in Codebook`."
              ]
            },
            {
              step: 3,
              tag: "Tree Rollup",
              heading: "6-Level Hierarchy, Proportional Sparklines & Drag-to-Merge",
              tone: "cyan",
              bullets: [
                "Normalizes `/` and `::` paths up to 6 levels deep, showing `direct (subtree)` counts and background sparkline bars without double-counting parent themes.",
                "Select **`All coded segments`** to clear filters, or drag any tree row onto another branch to launch a previewed `Rename or Merge` dry-run diff."
              ]
            },
            {
              step: 4,
              tag: "Segment & UV",
              heading: "Refactor, `🧭 Search Literature`, 2-Way `🟣 + UV Skim` & Dual-Open (⧉)",
              tone: "emerald",
              bullets: [
                "With a code selected, the right header unlocks **`Rename / Merge…`**, **`Split…`**, **`+ Memo`**, **`🧭 Search Literature`** (pivoting that `#code/theme` straight into **Library Sentinel** OpenAlex discovery), and 2-way **`🟣 + UV Skim`** (pinning or unpinning the theme in `aporia-uv-lens.json` + Transcript Reader UV mode).",
                "Each segment card renders a left color accent, clickable `#code` filter chips, **`Copy`** (verbatim excerpt to clipboard), and **`Doc:line` + `[⧉]`** to open the source note in a tab or floating pop-out window."
              ]
            }
          ],
          tip: "Empty vault? Click 'Try Media & Transcript Demo' or 'Create Living Micro-Study' in the footer below to populate a complete multi-cycle qualitative dataset in seconds."
        },
        {
          id: "register-code",
          aliases: ["quick-code", "apply-code", "new-code"],
          label: "2 · Register & Apply Code",
          dotDark: "#c084fc",
          dotLight: "#7e22ce",
          kicker: "TAB 2 · REGISTER CODE IN CODEBOOK · CODE CUE @ MM:SS · 6-LEVEL #PARENT/CHILD",
          badge: "Zero Duplicate Tags",
          title: "Registering New Codes & Tagging Transcript Cues (`Register Code` Dialog)",
          summary: "Define deductive a priori codes before fieldwork or attach existing `#parent/child` codes to audio/video transcript cues and note selections in one clean dialog.",
          diagram: {
            archetype: "four-step-flow",
            tone: "violet",
            header: "+ NEW CODE / + CODE CUE → #PARENT/CHILD PATH → SUGGESTION CHIPS → APPLY CODE",
            stages: [
              { kicker: "LAUNCH", title: "+ New Code / + Cue", line1: "Open from Codebook,", line2: "Cue row or Editor cmd", pill: "Popout-Window Safe", tone: "fuchsia" },
              { kicker: "HIERARCHY", title: "#parent/child Path", line1: "Normalizes #, / and ::", line2: "up to 6 levels deep", pill: "Auto Color Swatch", tone: "violet" },
              { kicker: "1-CLICK PICK", title: "Existing #Code Chips", line1: "Click any top vault", line2: "#code chip to fill", pill: "Prevents Typo Drift", tone: "cyan" },
              { kicker: "COMMIT", title: "Apply Code Action", line1: "Saves codeDef or tags", line2: "cue line non-duplicatively", pill: "Instant Re-Index", tone: "emerald" },
            ],
            footerText: "Clicking any existing #code chip fills the input box so you can apply it as-is or append a deeper /subcode!",
          },
          cards: [
            {
              step: 1,
              tag: "3 Entry Points",
              heading: "Where 'Register Code in Codebook' & 'Apply Code' Open",
              tone: "fuchsia",
              bullets: [
                "Click **`+ New code`** in Tab 1 (`Codebook & segments`) to pre-register deductive or codebook-aligned codes before coding transcripts.",
                "Click **`+ Code cue`** on any timestamped turn in Tab 5 (`Media & transcript`) — or run the editor *Apply qualitative code* command — to open the same focused picker (`Code cue @ MM:SS`)."
              ]
            },
            {
              step: 2,
              tag: "Path Grammar",
              heading: "Code Path (#parent/child) Normalization & Color Swatches",
              tone: "violet",
              bullets: [
                "Type any hierarchical path such as `themes/trust` or `#cognition/load/intrinsic-vs-extraneous` — leading `#` symbols and `::` separators normalize cleanly to canonical `parent/child` paths up to 6 levels deep.",
                "Newly registered codes receive a deterministic high-contrast chromatic swatch in `codeDefs` so tree dots, segment borders, and waveform cue bands match."
              ]
            },
            {
              step: 3,
              tag: "Chip Cloud",
              heading: "1-Click Existing Code Suggestion Chips",
              tone: "cyan",
              bullets: [
                "Below the input field, up to 18 active vault `#code` pills (`#scaffolding`, `#cognition/dual-process`, `#context/transfer`) appear for 1-click selection.",
                "Click an existing chip to populate the input, then either click **`Apply code`** immediately or type `/new-branch` at the end to extend that hierarchy without spelling drift."
              ]
            },
            {
              step: 4,
              tag: "Safe Write",
              heading: "Non-Duplicating Disk Update & Cancel Safety",
              tone: "emerald",
              bullets: [
                "When registering in the Codebook, **`Apply code`** stores the code definition, refreshes the vault index, and focuses your new branch.",
                "When coding a transcript cue, `appendCodeToTranscriptLine` appends `#code` cleanly to that exact line on disk without ever duplicating tags already present (`Cancel` exits with zero edits)."
              ]
            }
          ],
          tip: "Pre-registering your initial conceptual framework codes via '+ New code' makes them appear immediately as 1-click chips when coding interview cues!"
        },
        {
          id: "refactor",
          aliases: ["rename-merge", "split-code", "refactor-memos-sankey", "recipes"],
          label: "3 · Rename, Merge & Split",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · <5MS DRY-RUN RENAME/MERGE · MULTI-BUCKET SPLIT · AUDIT TRAIL & SANKEY",
          badge: "Preview-First Refactoring",
          title: "Preview-First Code Rename, Merge & Sub-Code Split Modals",
          summary: "Refine open codes into axial and selective themes using `<5ms` dry-run line diffs across Markdown notes and memo frontmatter while keeping non-code YAML and code blocks untouched.",
          diagram: {
            archetype: "diff-and-sankey",
            tone: "violet",
            header: "RENAME / MERGE DRY-RUN DIFF (<5MS) × SUB-CODE SPLIT BUCKETS × SANKEY LINEAGE",
            diffTitle: "1. Rename or Merge #code",
            beforeText: "==excerpt== #trust/custody",
            afterText: "==excerpt== #provenance/custody",
            diffFoot1: "Cascade checkbox updates child",
            diffFoot2: "sub-codes; Apply locked till valid.",
            midTitle: "2. Cycle 1 → 2 → 3 Sankey",
            sLeft1: "Cycle 1",
            sLeft2: "Open",
            sMid: "Cycle 2",
            sRight: "Themes",
            midFoot1: "Records merges, splits & renames",
            midFoot2: "Exports pure-vector Sankey .svg",
            topRightTitle: "3. Split #code Buckets",
            topRightCode: "+ Add sub-code · keepParent",
            topRightSub: "Per-passage target dropdowns",
            botRightTitle: "4. Dependability Audit Log",
            botRightCode: "Qualitative_Audit_Trail.md",
            botRightSub: "Timestamped transition ledger",
          },
          cards: [
            {
              step: 1,
              tag: "Rename / Merge",
              heading: "'Rename or Merge #code' Modal & Cascade Sub-Codes",
              tone: "cyan",
              bullets: [
                "Open via **`Rename / Merge…`** in Tab 1 or by dragging one tree code onto another (pre-filling `Target code path`).",
                "Keep **`Cascade rename/merge to child sub-codes`** checked to move `#cognition/*` children under the new target path together, or uncheck it to rename only exact `#cognition` hits."
              ]
            },
            {
              step: 2,
              tag: "Dry-Run Guard",
              heading: "110ms Live Diff Preview & Protected Markdown Ranges",
              tone: "violet",
              bullets: [
                "As you type a target path, Qualitative Studio computes an exact `- before` / `+ after` file-by-file diff in `<5ms` across Markdown transcripts, `<mark data-tnt-subcode>`, and memo `qs_codes` lists.",
                "YAML properties outside `qs_codes`, `<!-- TNT_META -->` comments, fenced ```code``` blocks, and inline code remain untouched, and **`Apply refactor`** stays disabled until a valid diff exists."
              ]
            },
            {
              step: 3,
              tag: "Split #code",
              heading: "'Split #code' Modal, + Add Sub-Code & Keep Umbrella",
              tone: "fuchsia",
              bullets: [
                "Click **`Split…`** when a broad code needs finer distinction: define 2+ target sub-code buckets (**`+ Add sub-code`**), assign each excerpt row via its per-line dropdown (with Dual-Open note jump), and optionally check **`Keep parent umbrella #code`**.",
                "**`Apply split (N files)`** updates every reassigned passage atomically and deduplicates any repeated tags on the same line."
              ]
            },
            {
              step: 4,
              tag: "Audit Lineage",
              heading: "Automatic Lincoln & Guba Audit Trail & Sankey Evolution",
              tone: "emerald",
              bullets: [
                "Every applied rename, merge, or split appends an ISO-timestamped transition record into `Qualitative_Audit_Trail.md` and feeds the **Codebook Evolution Sankey** in Tab 6 (`Matrix & saturation`)."
              ]
            }
          ],
          tip: "Dragging a child code onto an existing sibling code opens 'Rename or Merge' with the target path pre-populated so you can verify every merged line before clicking Apply refactor."
        },
        {
          id: "memos",
          aliases: ["new-memo", "analytical-memos"],
          label: "4 · Analytical Memos",
          dotDark: "#818cf8",
          dotLight: "#4338ca",
          kicker: "TAB 4 · REFLEXIVE ANALYTICAL MEMOS · STANDALONE NOTES & INLINE [!MEMO] CALLOUTS",
          badge: "Lincoln & Guba Reflexivity",
          title: "Authoring & Filtering Reflexive Analytical Memos (`Analytical memos`)",
          summary: "Document emergent theoretical insights, negative-case tensions, and coding decisions across standalone memo notes and inline transcript `[!memo]` callouts.",
          diagram: {
            archetype: "four-step-flow",
            tone: "indigo",
            header: "INLINE [!MEMO] + STANDALONE NOTES → MEMO STUDIO FILTERS → + NEW MEMO → [⧉] POP-OUT",
            stages: [
              { kicker: "TWO FORMS", title: "Note or [!memo]", line1: "qs_type: analytical-memo", line2: "or > [!memo] in notes", pill: "Auto-Indexed", tone: "violet" },
              { kicker: "MEMO TRACK", title: "All · Notes · Inline", line1: "Filter by memo kind &", line2: "instant text/#code query", pill: "Live Counts", tone: "cyan" },
              { kicker: "+ NEW MEMO", title: "New Memo Dialog", line1: "Title, linked #codes,", line2: "source path & reflection", pill: "_Analytical_Memos/", tone: "fuchsia" },
              { kicker: "CARD GRID", title: "Open + [⧉] Window", line1: "Responsive 320px cards", line2: "& REFI-QDA .qdpx sync", pill: "Chronicle L1.5", tone: "emerald" },
            ],
            footerText: "Analytical memos travel automatically inside exported REFI-QDA (.qdpx) archives and Study Chronicle L1.5!",
          },
          cards: [
            {
              step: 1,
              tag: "Two Formats",
              heading: "Standalone Memo Notes & Inline `[!memo]` Callouts",
              tone: "violet",
              bullets: [
                "Qualitative Studio indexes two plain-Markdown memo forms automatically: standalone files in `_Analytical_Memos/` carrying `qs_type: analytical-memo` + `qs_codes: [...]`, and inline `> [!memo] Title` callout blocks embedded right inside interview transcripts or Literature Notes."
              ]
            },
            {
              step: 2,
              tag: "Memo Track",
              heading: "MEMO STUDIO Filter Pills & Instant Search",
              tone: "cyan",
              bullets: [
                "Use the top **`MEMO STUDIO`** bar in the **Analytical memos** tab to switch between **`All (N)`**, **`Memo notes (N)`**, and **`Inline [!memo] (N)`**, or type in **`Filter analytical memos by title, code, or text…`** to narrow cards live."
              ]
            },
            {
              step: 3,
              tag: "+ New Memo",
              heading: "'New analytical memo' Dialog Fields (`+ Memo` / `+ New`)",
              tone: "fuchsia",
              bullets: [
                "Click **`+ New analytical memo`** (or **`+ Memo`** inside Tab 1, which pre-fills your selected `#code`!) to enter a **Memo title**, comma-separated **Linked codes**, optional **Linked source note** (`Interviews/P01.md`), and **Analytical reflection**, then click **`Create memo note`**."
              ]
            },
            {
              step: 4,
              tag: "Card Grid",
              heading: "Responsive Memo Cards, Dual-Open (`⧉`) & REFI-QDA Export",
              tone: "emerald",
              bullets: [
                "Each memo card displays its `Memo note` or `Inline callout` badge, clean body preview, linked `#code` pills, `filename:line` locator, and **`Open` + `[⧉]`** pop-out button — and exports cleanly as `<Note>` elements inside `.qdpx` archives."
              ]
            }
          ],
          tip: "Clicking '+ Memo' while inspecting a specific #code branch in Tab 1 pre-populates 'Linked codes' automatically so your reflection stays bound to that theme."
        },
        {
          id: "media",
          aliases: ["media-transcripts", "media-transcript", "waveform", "transcript"],
          label: "5 · Media & Transcript",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 5 · STUDIO TRANSPORT · HTML5 WAVEFORM SCRUBBER · .VTT / .SRT / WHISPER .JSON",
          badge: "Playable 24s Demo + TTS",
          title: "Waveform-Synced Audio/Video Transport & Diarized Transcript Coding",
          summary: "Pair vault audio/video recordings with timestamped Markdown transcripts, convert `.vtt`/`.srt`/Whisper `.json` files offline, scrub coded waveform bands, and tag speaker turns in one click.",
          diagram: {
            archetype: "waveform-transcript",
            tone: "cyan",
            header: "STUDIO TRANSPORT (0.75×–2×) · HTML5 WAVEFORM CUE BANDS · .VTT / .SRT / .JSON CUES",
            waveTitle: "1. Waveform Scrubber & Cue Bands",
            waveFoot: "Click waveform or [MM:SS] pill to seek",
            cueTitle: "2. Transcript Cues & + Code Cue",
            rTopTitle: "3. VTT/SRT/Whisper",
            rTopLine1: "Import dropdown ->",
            rTopLine2: "timestamped .md note",
            rBotTitle: "4. Demo + Speak TTS",
            rBotLine1: "Load Demo Interview",
            rBotLine2: "🔊 Speak · Clear Demo",
          },
          cards: [
            {
              step: 1,
              tag: "Transport Bar",
              heading: "Media Selector, Transcript Selector & `0.75×–2×` Speed Strip",
              tone: "cyan",
              bullets: [
                "In the **`STUDIO TRANSPORT`** bar, pick any vault audio/video recording via **`Select media file…`** (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.webm`, `.mp4`) and pair it with **`Select transcript note…`** (any note with `qs_type: transcript` or `[MM:SS]` cues).",
                "Click **`0.75×`**, **`1×`**, **`1.25×`**, **`1.5×`**, or **`2×`** to adjust HTML5 playback speed while transcribing or reviewing nuances."
              ]
            },
            {
              step: 2,
              tag: "Converters",
              heading: "`Import .vtt / .srt / .json…` With Live 3-Step Progress",
              tone: "violet",
              bullets: [
                "Whenever `.vtt`, `.srt`, or local Whisper `.json` files exist in your vault, **`Import .vtt / .srt / .json…`** converts WebVTT speaker tags (`<v Speaker>`), SubRip blocks, and Whisper segments into clean plain-Markdown transcripts with a live progress bar (also supporting heading-inherited `## [00:04:12]` timestamps)."
              ]
            },
            {
              step: 3,
              tag: "Waveform & Cues",
              heading: "Waveform Amplitude Scrubber, `[MM:SS]` Seek & `+ Code cue`",
              tone: "fuchsia",
              bullets: [
                "Web Audio decodes real waveform peaks overlaid with colored cue bands and a live playhead (`00:00` to duration) — click anywhere on the waveform or click a row's **`[MM:SS]`** timestamp pill to seek.",
                "Inside **`Transcript cues (N)`**, the active turn highlights automatically during playback; click **`+ Code cue`** to attach a `#code/subcode`, or **`Line N` + `[⧉]`** to pop out the Markdown transcript."
              ]
            },
            {
              step: 4,
              tag: "Demo + TTS",
              heading: "`Load Demo Interview`, `🔊 Speak Demo (TTS)` & `Clear Demo`",
              tone: "amber",
              bullets: [
                "Click **`Load Demo Interview`** (`Reload Demo`) to generate a zero-download 24-second acoustic demo track + 6 diarized interview cues inside `_QDA_Demo/`, click **`🔊 Speak Demo (TTS)`** (`⏹ Stop Speaking`) to hear distinct Interviewer/Participant voices synced to the playhead, and click **`Clear Demo`** to remove `_QDA_Demo/` cleanly."
              ]
            }
          ],
          tip: "Arm IRB Shield before exporting or sharing newly converted .vtt / .srt / Whisper transcripts so participant names and sites stay pseudonymized."
        },
        {
          id: "analytics",
          aliases: ["matrix-saturation", "matrix", "saturation", "sankey"],
          label: "6 · Matrix & Saturation",
          dotDark: "#fb923c",
          dotLight: "#c2410c",
          kicker: "TAB 6 · CO-OCCURRENCE HEATMAP · PAIR INSPECTOR · SATURATION CURVE · SANKEY SVG",
          badge: "Bento · 2-Col · Stacked",
          title: "Co-Occurrence Heatmap, Pair Drill-Down, Saturation Curve & Sankey Export",
          summary: "Examine code co-occurrences across segments or documents, drill into overlapping excerpts, track theoretical saturation plateaus, and export vector Sankey lineage diagrams.",
          diagram: {
            archetype: "heatmap-saturation",
            tone: "copper",
            header: "SAME SEGMENT / DOCUMENT HEATMAP × LIVE PAIR INSPECTOR × SATURATION & SANKEY SVG",
          },
          cards: [
            {
              step: 1,
              tag: "Parameters",
              heading: "Scope (`Same segment` / `Same document`), `Top 8–24`, `2d–6d` & `.csv`",
              tone: "emerald",
              bullets: [
                "In **`MATRIX & SATURATION`**, toggle **`Same segment`** (codes sharing one excerpt) vs. **`Same document`** (codes within the same note), choose **`Top 8`**, **`Top 12`**, **`Top 16`**, or **`Top 24`** matrix density, set the **`2d`–`6d`** consecutive zero-new-code saturation window, or click **`Export excerpts (.csv)`** to write an RFC-4180 ledger to `_QDA_Exports/`."
              ]
            },
            {
              step: 2,
              tag: "Studio Layout",
              heading: "`Bento Split`, `2-Column`, `Stacked`, Drag Grips (`⋮⋮`) & `Reset layout`",
              tone: "cyan",
              bullets: [
                "In **`STUDIO LAYOUT`**, switch between **`Bento Split`** (resizable chart + right inspector), **`2-Column`**, and **`Stacked`** full-width cards.",
                "Drag **`⋮⋮`** handles to reorder the Heatmap, Saturation, and Sankey cards, drag vertical splitters to resize panes, or click **`Reset layout`** to restore default 50/50 geometry."
              ]
            },
            {
              step: 3,
              tag: "Pair Inspector",
              heading: "Co-Occurrence Heatmap & `Live Cell & Pair Inspector`",
              tone: "fuchsia",
              bullets: [
                "Click any heatmap cell (or any **`#CodeA × #CodeB`** chip / frequency bar in **`Live Cell & Pair Inspector`**) to list every co-occurring passage with Dual-Open **`Doc:line` + `[⧉]`** buttons; click **`All summary`** to return to top pairs."
              ]
            },
            {
              step: 4,
              tag: "Saturation & Sankey",
              heading: "Theoretical Saturation Table, `Audit Trail (.md)` & `Export Sankey (.svg)`",
              tone: "amber",
              bullets: [
                "**Theoretical saturation curve** plots cumulative unique codes alongside a per-document novelty table (`#`, `Document` + `[⧉]`, `New`, `Cum.`, `Novelty %`) and a green `Plateau reached @ doc #N` badge.",
                "The bottom card pairs **`Audit Trail (.md)` + `[⧉]`** (`Qualitative_Audit_Trail.md`) with **`Export Sankey (.svg)`** to save a publication-ready vector diagram to `_QDA_Exports/`."
              ]
            }
          ],
          tip: "Switch STUDIO LAYOUT to 'Stacked' when displaying Top 24 codes so rotated matrix headers and the Live Pair Inspector each span 100% width."
        },
        {
          id: "triangulation",
          aliases: ["triangulation-matrix", "send-to-loom"],
          label: "7 · Triangulation & Loom",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 7 · EMPIRICAL QUOTES ↔ ZOTERO LITERATURE · 3 STANCES · SEND TO EVIDENCE LOOM",
          badge: "Direct L1.5 → L3.5 Bridge",
          title: "Empirical × Literature Triangulation Matrix & `Send to Evidence Loom`",
          summary: "Align coded participant passages and `[MM:SS]` cues directly beside Confirming, Extending, and Discrepant vault Literature Notes, then hand off triangulated blocks straight into Evidence Loom.",
          diagram: {
            archetype: "four-step-flow",
            tone: "emerald",
            header: "THEME & STANCE FILTER → EMPIRICAL QUOTES ↔ LITERATURE → SEND TO EVIDENCE LOOM",
            stages: [
              { kicker: "THEME + STANCE", title: "#code & 4 Filters", line1: "All · Confirming ·", line2: "Extending · Discrepant", pill: "Live Match Counts", tone: "fuchsia" },
              { kicker: "LEFT PANE", title: "Participant Quotes", line1: "Speaker pill + [MM:SS]", line2: "JUMP & Note:line [⧉]", pill: "Empirical Fieldwork", tone: "violet" },
              { kicker: "RIGHT PANE", title: "Vault Literature", line1: "@citekey (Year) +", line2: "Score: N overlap pill", pill: "Open Source Note [⧉]", tone: "cyan" },
              { kicker: "3 EXPORTS", title: "Copy · Loom · Kit", line1: "Send to Evidence Loom", line2: "or 🎁 + Share Kit", pill: "Fail-Closed IRB Scrub", tone: "emerald" },
            ],
            footerPills: [
              { label: "Confirming (Emerald)", tone: "emerald" },
              { label: "Extending (Sky-Cyan)", tone: "cyan" },
              { label: "Discrepant (Amber-Gold)", tone: "amber" },
            ],
          },
          cards: [
            {
              step: 1,
              tag: "Theme & Stance",
              heading: "Theme Dropdown (`#code (N)`), `🧭 Search Literature` & 2-Way `🟣 + UV Skim`",
              tone: "fuchsia",
              bullets: [
                "Choose **`All coded themes`** or any `#code (N)` branch to align fieldwork against your Literature Notes — and click **`🧭 Search Literature`** (especially on sparse or zero-literature themes) to launch **Library Sentinel** OpenAlex discovery or toggle 2-way **`🟣 + UV Skim`** (`aporia-uv-lens.json`).",
                "Filter matched scholarship with **`All (N)`**, **`Confirming (N)`** (corroborating findings), **`Extending (N)`** (elaborating context/mechanism), or **`Discrepant (N)`** (negative-case and contrasting literature)."
              ]
            },
            {
              step: 2,
              tag: "Left & Right Panes",
              heading: "`Empirical Participant Quotes` ↔ `Triangulated Literature` Split",
              tone: "cyan",
              bullets: [
                "**Left pane (`Empirical Participant Quotes`):** displays speaker chips (`Participant P01`), **`[MM:SS] JUMP` + `[⧉]`** timestamp jumps, verbatim excerpts, and **`Note:line` + `[⧉]`**.",
                "**Right pane (`Triangulated Literature`):** ranks matched Literature Notes (`@citekey (Year)`) by shared `#subcodes`, 9-slot roles, and term overlap (**`Score: N`** badge + matched term chips + **`Open Source Note` + `[⧉]`**), with a draggable center splitter."
              ]
            },
            {
              step: 3,
              tag: "Send to Loom",
              heading: "How **`Send to Evidence Loom`** Bridges L1.5 → L3.5",
              tone: "violet",
              bullets: [
                "Clicking **`Send to Evidence Loom`** runs a fail-closed IRB Shield scrub, writes a structured Empirical × Literature synthesis note into `_QDA_Exports/Triangulation/`, and opens **Evidence Loom** (`L3.5`) where `Harvest Vault` / `✨ Auto-Weave` can weave the triangulated evidence directly into Chapter 4/5 sections."
              ]
            },
            {
              step: 4,
              tag: "Copy & Share Kit",
              heading: "`Copy Triangulated Block` & `🎁 + Share Kit` Cart Staging",
              tone: "emerald",
              bullets: [
                "Click **`Copy Triangulated Block`** to copy an IRB-scrubbed Markdown synthesis block (pairing participant excerpts and `@citekey` stances) directly to your clipboard for pasting into any draft.",
                "Click **`🎁 + Share Kit`** to save the synthesis note into `_QDA_Exports/Triangulation/` and stage it straight into Command Center's 6-folder Colleague Share Kit Cart."
              ]
            }
          ],
          tip: "Filtering to 'Discrepant' before clicking 'Send to Evidence Loom' builds ready-made negative-case and rival-explanation blocks for qualitative trustworthiness sections."
        },
        {
          id: "refiqda",
          aliases: ["irb-qdpx", "qdpx", "irb", "irb-shield", "qdpx-import", "syntax", "safety"],
          label: "8 · REFI-QDA & IRB Shield",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 8 · REFI-QDA 1.0 (.QDPX / .QDC) OUTBOUND & INBOUND · LOCAL IRB PSEUDONYM SHIELD",
          badge: "NVivo · ATLAS.ti · MAXQDA · Taguette",
          title: "REFI-QDA (`.qdpx` / `.qdc`) Exchange & Local IRB Pseudonym Shield",
          summary: "Export and preview-import standards-compliant `.qdpx` project archives and `.qdc` XML codebooks 100% offline in pure JS while keeping participant identities locked inside `_IRB_Key_Local_Only/`.",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "STATUS & IRB SHIELD → OUTBOUND .QDPX / .QDC → INBOUND PREVIEW → SHARE KIT CART",
            stages: [
              { kicker: "IRB LOCKBOX", title: "_IRB_Key_Local_Only", line1: "Shield: ARMED / PAUSED", line2: "+ Reading-View Peek", pill: "Hard-Blocked Egress", tone: "red" },
              { kicker: "OUTBOUND", title: ".qdpx & .qdc Cards", line1: "Export project (.qdpx)", line2: "& Export codebook (.qdc)", pill: "+ Share Kit Buttons", tone: "violet" },
              { kicker: "INBOUND", title: "Drop or Browse Disk", line1: "Preview codes/sources:", line2: "Codebook vs Full import", pill: "Wrong-File Guarded", tone: "cyan" },
              { kicker: "VAULT & CART", title: "_QDA_Exports/ Ready", line1: "Stage N Exports to Kit", line2: "& Vault REFI-QDA list", pill: "100% Pure-JS ZIP", tone: "emerald" },
            ],
            footerText: "Pure-JS ZIP + XML engine runs 100% offline on Desktop & Mobile with ZIP-Slip and ZIP-Bomb protection.",
          },
          cards: [
            {
              step: 1,
              tag: "Status Strip",
              heading: "`REFI-QDA 1.0 EXCHANGE` Telemetry & Folder Readout",
              tone: "fuchsia",
              bullets: [
                "The top status strip summarizes **`N code(s) · M segment(s) · K memo(s)`**, live **`🛡️ IRB Shield Ready / Armed (N rules)`** status, and your active **`_QDA_Exports/`** (outbound) and **`_QDA_Imports/`** (inbound) vault folders."
              ]
            },
            {
              step: 2,
              tag: "Outbound Export",
              heading: "`.QDPX` Full Project, `.QDC` Codebook XML & Share Kit Buttons",
              tone: "violet",
              bullets: [
                "**`.QDPX` Full REFI-QDA Project Archive:** **`Export project (.qdpx)`** (or **`🎁 Export .qdpx + Share Kit`**) packages `project.qde` + plain-text sources, exact UTF-8 character-offset coding selections, and analytical memos (IRB-scrubbed when armed).",
                "**`.QDC` Inductive Hierarchical Codebook XML:** **`Export codebook (.qdc)`** (or **`🎁 Export .qdc + Share Kit`**) exports hierarchical codes, hex colors, and descriptions without transcripts; **`🎁 Stage N Exports to Share Kit`** bundles existing `_QDA_Exports/` artifacts."
              ]
            },
            {
              step: 3,
              tag: "Inbound Import",
              heading: "Dropzone, `Browse Disk…`, `Vault REFI-QDA Files` & Preview Modal",
              tone: "cyan",
              bullets: [
                "Drop any `.qdpx`, `.qdc`, or `.qde` onto **`📥 Drop .qdpx / .qdc / .qde Archive Here`**, click **`Browse Disk (.qdpx / .qdc)…`**, or click any listed file under **`Vault REFI-QDA Files (N)`** (protected by friendly wrong-file guards if `.docx`, `.pdf`, or Share Kit `.zip` files are chosen).",
                "The **Import REFI-QDA** preview dialog displays code, source, selection, and memo counts before you choose **`Import codebook only`** or **`Import full project`** (reconstructing coded Markdown inside `_QDA_Imports/`)."
              ]
            },
            {
              step: 4,
              tag: "IRB Shield",
              heading: "`IRB Shield` Dialog: Arm Egress Scrub, Local Peek & PII Scanner",
              tone: "red",
              bullets: [
                "Click **`IRB Shield`** in the top header to manage `_IRB_Key_Local_Only/pseudonyms.json` (never synced to Share Kits, Vault Fleet Sync, Capture Cart, or MCP): toggle **`Shield: ARMED`** (auto-scrubbing Triage, Organon, NotebookLM, Evidence Loom, and `.qdpx`), toggle **`Peek Real Names (Local Reading View)`**, run **`Scan Vault for PII Candidates`** (**`Approve`**), or **`+ Add Mapping`** / **`Remove`** entries."
              ]
            }
          ],
          tip: "Committee members or co-authors use NVivo, ATLAS.ti, MAXQDA, or Taguette? Send them your IRB-scrubbed .qdpx archive — every plain-Markdown highlight, hierarchy level, and memo opens natively."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "research-radar",
    typeof __AA_STRIP_GUIDE_RESEARCH_RADAR__ === "undefined"
      ? function () {
          return {
      id: "research-radar",
      stageId: "l2",
      pluginIdObsidian: "taxonomy-pdf-triage",
      pluginIdZotero: "zotero-taxonomy-triage@asstrole",
      title: "Research Radar — Pre-Triage Alignment, UV Skim & Chronicle Sidebar Guide",
      subtitle: "Compact right-sidebar & Zotero Item-Pane heads-up display: pre-triage objective alignment, Scanned-PDF Vision auto-switch / ocrmypdf pre-flight, portable 4-channel UV Skim Optical Lens, Discovery Session (▶ Triage Session (N)) referrals, Command Center 🔧 Handyman & L0 📊 PRISMA 2020 Study Chronicle links, Reading Tiers, and live 8-lamp tracker.",
      tabs: [
        {
          id: "active-radar",
          aliases: ["anatomy", "overview"],
          label: "1 · Active Paper & 1-Click Triage",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 1 · LIVE ACTIVE-NOTE / ZOTERO-ITEM HEADS-UP RADAR · 1-CLICK TRIAGE LAUNCH",
          badge: "260px Narrow-Sidebar Safe",
          title: "Instant Heads-Up Inspection as You Browse Papers & Notes",
          summary: "Docked in Obsidian's right sidebar and Zotero 7–11's Item Pane, Research Radar updates automatically as you switch files or Zotero items — showing triage status and objective fit at a glance.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "SELECT PAPER / NOTE → PRE-TRIAGE RADAR SCAN → ▶ TRIAGE THIS PAPER → VISUAL BOOK",
            stages: [
              { kicker: "FOLLOW / PIN", title: "Live Focus Tracking", line1: "Follows active note/PDF", line2: "or 📌 Pin a target paper", pill: "Obsidian + Zotero", tone: "cyan" },
              { kicker: "PRE-TRIAGE", title: "Objective Fit Preview", line1: "Lexical lens preview", line2: "before spending tokens", pill: "$0.00 Instant Scan", tone: "violet" },
              { kicker: "UPPER-RIGHT", title: "▶ Triage This Paper", line1: "1-click launch into", line2: "stay-open Triage Studio", pill: "Direct :23119 Ready", tone: "emerald" },
              { kicker: "ARTIFACTS", title: "Jump to Deliverables", line1: "Open Summary, Visual", line2: "Book, or Advisor Brief", pill: "Suite Companion Bar", tone: "amber" },
            ],
            footerText: "Use the 📌 Pin button beneath the Bento logo when you want Radar locked onto one paper while writing elsewhere.",
          },
          cards: [
            {
              step: 1,
              tag: "Live Follow",
              heading: "Follows Active Editor / PDF or Locks via 📌 Pin",
              tone: "cyan",
              bullets: [
                "Automatically inspects whichever PDF, Literature Note, or Zotero library item you click.",
                "Click `📌` directly beneath the Bento logo to pin the current paper while taking notes in another pane (`↻` refreshes telemetry)."
              ]
            },
            {
              step: 2,
              tag: "Pre-Triage & UV",
              heading: "$0.00 Objective Fit, Portable `UV Skim` Lens & Discovery Session Referrals",
              tone: "violet",
              bullets: [
                "Even on untriaged papers, Radar scores abstract/note terms against your armed **Research Objectives** and illuminates excerpts with the portable 4-channel **`UV Skim` Optical Lens** (`aporia-uv-lens.json`, shared across `Library Sentinel`, `Taxonomy Note-Taker`, and `Qualitative Studio`).",
                "Papers handed off via **`▶ Triage Session (N)`** from **Library Sentinel** surface their originating Discovery Session referral context right inside Radar and the Triage queue."
              ]
            },
            {
              step: 3,
              tag: "1-Click & OCR",
              heading: "'▶ Triage This Paper' & Automatic Scanned-PDF Vision / `ocrmypdf` Pre-Flight",
              tone: "emerald",
              bullets: [
                "Untriaged cards display **`▶ Triage This Paper`** (plus **`🔗 Cited By`** & **`📚 Harvest Refs`** Sentinel pivots), opening Triage Studio pre-loaded with that exact item.",
                "During extraction, image-only scanned PDFs (`< 45` text chars across `>= 2` pages) automatically switch Vision-capable models into multimodal page recovery — or surface 1-click **`🔍 Run ocrmypdf in Library Sentinel`** guidance on text-only local models."
              ]
            },
            {
              step: 4,
              tag: "Apps ▾ Dock",
              heading: "Row-2 `[📌] [↻] [Apps ▾]` Floating Companion Popover & Command Deck",
              tone: "amber",
              bullets: [
                "Row 2 beneath the `56×34` Bento + micro stage pill aligns `[📌] [↻] [Apps ▾]`: hovering, clicking/tapping, or pressing `Enter`/`ArrowDown` on **`Apps ▾`** opens the floating single-row `L0 → L5` companion popover (`Escape` dismisses).",
                "Use the `TARGET` strip and 2-column command deck to jump directly to Zotero Desk, Command Center, Constellation, Evidence Loom, Citation Provenance, or Atelier Organon."
              ]
            }
          ],
          tip: "In Obsidian, browse across Three Modes in Research Radar (Active Paper, Folder/Corpus Queue, or Triaged Library) without leaving your narrow right sidebar."
        },
        {
          id: "tiers-ribbons",
          label: "2 · Reading Tiers & Ribbons",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 2 · READING TIERS (FULL / SKIM / PARKED) · 9-SLOT CHROMATIC RIBBON",
          badge: "2-Way Frontmatter + Tag Sync",
          title: "Designating Reading Tiers & Reading 9-Slot Chromatic Ribbons",
          summary: "Prioritize large literature queues into `Full Read` (`T1`), `Targeted Skim` (`T2`), and `Parked` (`T3`) tiers while inspecting proportional 9-color passage distributions.",
          diagram: {
            archetype: "four-step-flow",
            tone: "emerald",
            header: "9-SLOT CHROMATIC PROPORTION BAR + 1-CLICK READING TIER DESIGNATION",
            stages: [
              { kicker: "TIER 1", title: "Full Read (Core)", line1: "High lens alignment;", line2: "deep manual L1 coding", pill: "Full Micro-Pill", tone: "emerald" },
              { kicker: "TIER 2", title: "Targeted Skim", line1: "Extract specific method", line2: "or single-lens quote", pill: "Skim Micro-Pill", tone: "amber" },
              { kicker: "TIER 3", title: "Parked / Archival", line1: "Peripheral context kept", line2: "out of primary synthesis", pill: "Park Micro-Pill", tone: "indigo" },
              { kicker: "9-SLOT BAR", title: "Epistemic Fingerprint", line1: "Proportional color bar", line2: "of verified passages", pill: "Click Slot to Filter", tone: "cyan" },
            ],
            footerText: "Tier changes sync across YAML tpt_reading_tier, Zotero tags, Zotero Desk's Suite column, and Zotero's Aporia column.",
          },
          cards: [
            {
              step: 1,
              tag: "3 Reading Tiers",
              heading: "Tame 200-Paper Literature Queues Quickly",
              tone: "emerald",
              bullets: [
                "Assign **Full Read**, **Targeted Skim**, or **Parked** in 1 click from Radar, Zotero Desk's `Suite` column, or Zotero Desktop's native **Aporia Atelier** Item-Tree column."
              ]
            },
            {
              step: 2,
              tag: "2-Way Sync",
              heading: "Synchronized Frontmatter & Zotero Tag State",
              tone: "cyan",
              bullets: [
                "Updates `tpt_reading_tier` in Obsidian note YAML frontmatter and syncs corresponding tier state with Zotero so both apps agree."
              ]
            },
            {
              step: 3,
              tag: "9-Slot Ribbon",
              heading: "Proportional 9-Color Passage Fingerprint",
              tone: "violet",
              bullets: [
                "Each triaged/coded paper displays a proportional 9-color ribbon revealing whether extracted evidence skews toward *Empirical Findings* (`Slot 4`), *Methods* (`Slot 6`), or *Knowledge Gaps* (`Slot 7`)."
              ]
            },
            {
              step: 4,
              tag: "Visual Books",
              heading: "Instant Visual Book & Summary Note Openers",
              tone: "amber",
              bullets: [
                "Click `VB` or `Summary` on any Radar card to open its vector Visual Book (`.excalidraw.md` / `.pdf`) or colored Taxonomy Summary Note immediately."
              ]
            }
          ],
          tip: "Filter Command Center → Analytics or NotebookLM packets to Tier 1 (Full Read) + Tier 2 (Targeted Skim) so parked peripheral papers don't dilute core synthesis."
        },
        {
          id: "chromatic-matrix",
          label: "3 · 9-Slot × Objective Matrix",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · COLLAPSIBLE 9-SLOT × RESEARCH OBJECTIVE CHROMATIC ALIGNMENT MATRIX SVG",
          badge: "Orthogonal Coverage Map",
          title: "Inspecting the 9-Slot × Research Objective Alignment Matrix",
          summary: "Expand `▸ 9-Slot Matrix` inside Research Radar to visualize how verified 9-slot categories intersect orthogonally with your armed Research Objectives.",
          diagram: {
            archetype: "heatmap-saturation",
            tone: "violet",
            header: "ORTHOGONAL 9-SLOT × ARMED OBJECTIVES MATRIX SVG + COVERAGE GAPS",
            heatTitle: "1. 9-Slot × Objective Grid",
            pairTitle: "2. Cell Density & Gaps",
            pairSub: "Slot 4 Findings × Obj 2 (14 quotes)",
            curveTitle: "3. Corpus Coverage Balance",
            curveFoot: "4. Zero-cost live computation from vault/Zotero",
          },
          cards: [
            {
              step: 1,
              tag: "Orthogonal Grid",
              heading: "What a Quote Is (Slot) × Why It Matters (Objective)",
              tone: "violet",
              bullets: [
                "Plots all 9 semantic color slots against your armed Research Objectives (`OBJ-01..N`) as a pure-vector Dark/Light Bento SVG directly inside the sidebar."
              ]
            },
            {
              step: 2,
              tag: "Gap Spotting",
              heading: "Spot Empty Method or Counter-Evidence Cells Early",
              tone: "amber",
              bullets: [
                "Empty or thin cells immediately highlight where an Objective has plenty of *Claims* (`Slot 1`) but lacks *Empirical Results* (`Slot 4`) or *Boundary Critiques* (`Slot 3`)."
              ]
            },
            {
              step: 3,
              tag: "Zero Cost",
              heading: "Computed Locally in Milliseconds ($0.00)",
              tone: "emerald",
              bullets: [
                "`computeNineSlotObjectiveMatrix` aggregates verified triage ledgers and coded notes locally with zero LLM calls."
              ]
            },
            {
              step: 4,
              tag: "Poster & Hygiene",
              heading: "Command Center Analytics, `📊 PRISMA 2020` & `🔧 Handyman` Hygiene Deep-Links",
              tone: "cyan",
              bullets: [
                "Click through to **Command Center** to export full-resolution matrix SVGs, launch the **`📊 PRISMA 2020`** Flow Diagram Lightbox, or open **`🔧 Handyman`** for 1-click **`🔗 Relink in Sentinel Hygiene`** (broken linked PDFs) and **`🔍 OCR Pre-Flight in Sentinel`** (scanned/no-text PDFs)."
              ]
            }
          ],
          tip: "Toggle '▸ 9-Slot Matrix' closed anytime on compact laptop screens to reclaim vertical space for your browsing queue."
        },
        {
          id: "chronicle-lamps",
          label: "4 · 8-Lamp Chronicle Tracker",
          dotDark: "#818cf8",
          dotLight: "#4338ca",
          kicker: "TAB 4 · ALWAYS-VISIBLE 8-LAMP (🟢 / 🟠 / ⚫) STUDY CHRONICLE TRACKER · @CONTAINER 4×2 WRAP",
          badge: "Transitive DAG Ripple",
          title: "Monitoring Your L0 → L5 Study Chronicle From the Sidebar",
          summary: "Keep a live pulse on your entire research pipeline (`L0` through `L5`) via the compact clickable 8-lamp status strip built right into Research Radar in both Obsidian and Zotero.",
          diagram: {
            archetype: "four-step-flow",
            tone: "indigo",
            header: "8-LAMP SIDEBAR TRACKER: GREEN (FRESH) · ORANGE (UPSTREAM / SENTINEL STALE) · OFF (UNRUN)",
            stages: [
              { kicker: "GREEN LAMP", title: "Fresh & Aligned", line1: "Stage recorded & matches", line2: "upstream fingerprints", pill: "Up-to-Date", tone: "emerald" },
              { kicker: "ORANGE LAMP", title: "Needs Refresh", line1: "Upstream stage re-ran OR", line2: "Sentinel cohort alert", pill: "Transitive DAG", tone: "amber" },
              { kicker: "DARK LAMP", title: "Off · Unrun", line1: "Stage not yet recorded", line2: "for active study", pill: "Zero False Alerts", tone: "indigo" },
              { kicker: "1-CLICK JUMP", title: "Open Chronicle", line1: "Click any lamp to open", line2: "Command Center Tab 9", pill: "4×2 @container Safe", tone: "violet" },
            ],
            footerText: "At ultra-narrow sidebar widths (<245px), the 8 lamps wrap automatically into a crisp 4×2 grid with zero clipping.",
          },
          cards: [
            {
              step: 1,
              tag: "Live Lamps",
              heading: "At-a-Glance L0 → L5 Pipeline Health",
              tone: "emerald",
              bullets: [
                "Displays `L0`, `L1`, `L1.5`, `L2`, `L3`, `L3.5`, `L4`, and `L5` lamps for your active Study Chronicle (or shows `Inspecting` badge when previewing a colleague's study read-only)."
              ]
            },
            {
              step: 2,
              tag: "DAG Ripple",
              heading: "Automatic Transitive Upstream Invalidation",
              tone: "amber",
              bullets: [
                "Triaging 3 new papers in `L2` automatically turns downstream `L3`, `L3.5`, `L4`, and `L5` lamps `🟠 Orange` with hover tooltips explaining which upstream stage changed."
              ]
            },
            {
              step: 3,
              tag: "Click to Act",
              heading: "1-Click Jump to Study Chronicle (`📊 PRISMA 2020` & L0 PRISMA Appendix)",
              tone: "violet",
              bullets: [
                "Click any lamp or the tracker title to jump straight to **Command Center → 📜 Study Chronicle** to re-record stages, launch **`📊 PRISMA 2020`** from the `L0` card, copy the **`L0` PRISMA 2020 Literature Identification & Screening Methods Appendix**, or export `.md` / Share Kit slices."
              ]
            },
            {
              step: 4,
              tag: "Responsive",
              heading: "Container-Query 4×2 Wrap at 245px Width",
              tone: "cyan",
              bullets: [
                "Uses CSS `@container (max-width: 245px)` so `L1.5` and `L3.5` labels never clip even in ultra-narrow sidebars."
              ]
            }
          ],
          tip: "Hover any orange lamp in Research Radar to read the exact staleness reason (e.g., 'Upstream L2 output changed' or 'Library Sentinel: 1 preprint upgrade candidate')."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "taxonomy-constellation",
    typeof __AA_STRIP_GUIDE_TAXONOMY_CONSTELLATION__ === "undefined"
      ? function () {
          return {
      id: "taxonomy-constellation",
      stageId: "l3",
      pluginIdObsidian: "taxonomy-constellation",
      pluginIdZotero: "zotero-taxonomy-constellation@asstrole",
      title: "Taxonomy Constellation — Epistemic Graph & Synthesis Guide",
      subtitle: "100% offline cross-corpus graph synthesis across Obsidian and Zotero: Multi-Ring 9-slot paper nodes, Louvain topic clusters, UV Blacklight Swanson A-B-C bridges, 🧭 Fill Gap in Sentinel & 📌 + Follow-Up gap-closing handoffs, Dialectical Pairs, Reviewer #2, 2-way 🧵 + Evidence Loom Matrix staging, and Panoramic Murals.",
      methodsNote: "Cross-corpus thematic communities, dialectical contradictions, gap-to-finding closures, and structural-hole bridge candidates were mapped deterministically from page-anchored coded passages using Louvain modularity clustering and author-disjoint Swanson bridge discovery.",
      tabs: [
        {
          id: "nodes",
          aliases: ["anatomy", "overview"],
          label: "1 · Multi-Ring Nodes & Clusters",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 1 · MULTI-RING 9-SLOT PAPER NODES · LOUVAIN COMMUNITIES · MAVERICK HALOS",
          badge: "100% Offline Graph",
          title: "Reading Multi-Ring Epistemic Nodes, Broker Stars & Louvain Clusters",
          summary: "Every coded paper renders as a Multi-Ring Epistemic Node whose outer chromatic arcs show its exact 9-slot taxonomy profile at a glance — clustered offline into Louvain topic communities.",
          diagram: {
            archetype: "epistemic-graph",
            tone: "violet",
            header: "MULTI-RING 9-SLOT PAPER ANATOMY × BRANDES BROKER STARS × LOUVAIN TOPIC COMMUNITIES",
            canvasTitle: "2. Louvain Topic Hulls & Lineage Dedup",
            gTopTitle: "3. ★ Betweenness Brokers",
            gTopLine1: "Top-decile bridge papers",
            gTopLine2: "connecting distinct silos",
            gBotTitle: "4. Maverick Outliers",
            gBotLine1: "Dashed violet orbit flags",
            gBotLine2: "counter-consensus methods",
          },
          cards: [
            {
              step: 1,
              tag: "9-Slot Rings",
              heading: "Outer Donut Arcs Encode Method vs. Finding Balance",
              tone: "violet",
              bullets: [
                "Outer ring arc lengths reflect the exact proportion of verified 9-slot highlights inside each paper (with crisp white outline contrast on Slot 9).",
                "Spot a Methods-heavy paper (`Slot 6 Violet`) vs. an Empirical Results paper (`Slot 4 Green`) or Gap-rich review (`Slot 7 Magenta`) before clicking."
              ]
            },
            {
              step: 2,
              tag: "Louvain & Dedup",
              heading: "Louvain Modularity Clusters & Work-Lineage Collapse",
              tone: "cyan",
              bullets: [
                "Groups your corpus deterministically into color-tinted **Louvain Topic Communities** (`50..600` configurable `maxConcepts`) with zero GPU texture reallocation on pan/zoom.",
                "`collapseWorkLineages` merges preprint-to-journal twins safely using an author-disjoint guard so distinct authors are never falsely collapsed."
              ]
            },
            {
              step: 3,
              tag: "★ Broker Star",
              heading: "Brandes Betweenness Centrality Broker Stars",
              tone: "amber",
              bullets: [
                "Papers in the top decile of Brandes betweenness centrality carry a luminous center **`★` Broker Star** — signaling pivotal works that translate concepts across otherwise separate clusters."
              ]
            },
            {
              step: 4,
              tag: "Maverick Orbit",
              heading: "Dashed Violet Maverick / Outlier Halos",
              tone: "fuchsia",
              bullets: [
                "A dashed violet outer orbit flags **Maverick** papers whose methodological design or empirical polarity diverges sharply from their surrounding cluster consensus."
              ]
            }
          ],
          tip: "Click any node on the canvas to inspect all of its verbatim passages, methodological metadata, and 1-click PDF / Obsidian Literature Note jump links."
        },
        {
          id: "uv",
          aliases: ["blacklight", "swanson"],
          label: "2 · UV Blacklight & Swanson Bridges",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 2 · HOLD SHIFT FOR UV BLACKLIGHT · SWANSON A-B-C STRUCTURAL HOLES (~35MS)",
          badge: "169× Faster O(N²) Engine",
          title: "Revealing Invisible Lines, Contradictions & Swanson A-B-C Bridges",
          summary: "Hold `Shift` (or toggle **UV Blacklight**) to dim routine direct citations down to `5%` opacity so only uncited cross-silo discoveries, contradictions, and gap closures glow.",
          diagram: {
            archetype: "epistemic-graph",
            tone: "amber",
            header: "UV BLACKLIGHT (HOLD SHIFT): ROUTINE CITATIONS DIMMED TO 5% · INVISIBLE LINES GLOW",
            canvasTitle: "2. Swanson A — [Pivot B] — C Bridge (35ms)",
            gTopTitle: "3. Gap → Finding Closure",
            gTopLine1: "Magenta-to-Green arrow:",
            gTopLine2: "older Slot 7 → newer Slot 4",
            gBotTitle: "4. Friction & Gold Links",
            gBotLine1: "Crimson dashed conflict +",
            gBotLine2: "Gold cross-PDF dc:relation",
          },
          cards: [
            {
              step: 1,
              tag: "UV Blacklight",
              heading: "Hold Shift to Filter Out Citation Echo Chambers",
              tone: "violet",
              bullets: [
                "Ordinary citation graphs drown you in papers that already cite the same famous canon.",
                "Holding `Shift` (or clicking **UV Blacklight**) fades routine co-citations to `5%` so hidden structural relationships leap off the canvas."
              ]
            },
            {
              step: 2,
              tag: "Swanson A-B-C",
              heading: "Swanson Structural Holes + 1-Click `🧭 Fill Gap in Sentinel`",
              tone: "amber",
              bullets: [
                "`detectSwansonBridges` (`~35ms` at `N=150`) identifies uncited communities **A** and **C** connected through a shared mechanism/construct pivot **B** where zero direct citations link A to C — click **`🧭 Fill Gap in Sentinel`** or **`📌 + Follow-Up`** on any Swanson bridge to test whether external literature already links A and C."
              ]
            },
            {
              step: 3,
              tag: "Gap → Finding",
              heading: "Emerald Convergence, Gap Closures & Slot 7 `🧭 Fill Gap in Sentinel`",
              tone: "emerald",
              bullets: [
                "**Emerald Solid Arcs** mark independent empirical convergence, while **Magenta-to-Green Directed Arrows** trace an earlier paper's `Slot 7 Knowledge Gap` answered by a later paper's `Slot 4 Empirical Finding`.",
                "On unanswered `Slot 7` Open Knowledge Gaps, click **`🧭 Fill Gap in Sentinel`** or **`📌 + Follow-Up`** to launch a clean 3–7 term OpenAlex discovery query directly inside **Library Sentinel**."
              ]
            },
            {
              step: 4,
              tag: "Friction & Gold",
              heading: "Crimson Contradictions & Gold Cross-PDF Manual Edges",
              tone: "red",
              bullets: [
                "**Crimson-Orange Dashed Arcs** flag empirical or ethical friction (`Slot 4`/`Slot 2` polarity clashes) — click to compare `Slot 6 Methods` side-by-side.",
                "**Solid Gold Arcs** render explicit researcher-authored cross-PDF `zotero://` annotation links and `dc:relation` pairs."
              ]
            }
          ],
          tip: "Use the Serendipity Dice button in the Constellation toolbar to spotlight high-tension cross-cluster collisions you haven't inspected yet."
        },
        {
          id: "tracks",
          label: "3 · Track A vs. Track B (Epoché)",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 3 · TRACK A (OBJECTIVE-GUIDED) VS. TRACK B (EPOCHÉ BLIND-SPOT DISCOVERY)",
          badge: "Strict ≥2-Atom Verification",
          title: "Switching Between Objective-Guided Synthesis & Bracketed Epoché Discovery",
          summary: "Examine your corpus through two complementary epistemological lenses: structured alignment with your Research Objectives (`Track A`) vs. assumption-bracketed blind-spot discovery (`Track B`).",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "DUAL EPISTEMIC MODES: TRACK A (OBJECTIVE CORONA) ⇄ TRACK B (BRACKETED EPOCHÉ)",
            stages: [
              { kicker: "TRACK A", title: "Objective-Guided", line1: "Inherits L2 Objectives", line2: "& Methodology Packs", pill: "Objective Corona", tone: "cyan" },
              { kicker: "A OUTPUTS", title: "Review Scaffolds", line1: "Evidence Matrices &", line2: "Lens Saturation Cards", pill: "Ch.2 Literature Map", tone: "emerald" },
              { kicker: "TRACK B", title: "Epoché Discovery", line1: "Strips all Objectives", line2: "to bracket priors", pill: "Unbiased Blind Spots", tone: "violet" },
              { kicker: "B VERIFIER", title: ">=2 Cross-Paper IDs", line1: "Drops any claim lacking", line2: "2+ surviving atom IDs", pill: "Zero Hallucination", tone: "amber" },
            ],
            footerText: "Unified View overlays Track A Objective Coronas with Track B Swanson Bridges & Unclaimed Theses.",
          },
          cards: [
            {
              step: 1,
              tag: "Track A",
              heading: "Objective-Guided Literature Review & Saturation",
              tone: "cyan",
              bullets: [
                "Highlights papers matching your armed **Research Objectives** with glowing objective coronas.",
                "Compiles **Convergences**, **Contradictions**, **Saturation Scorecards**, and **Thematic Review Scaffolds** organized directly around your study's conceptual lenses."
              ]
            },
            {
              step: 2,
              tag: "Track B (Epoché)",
              heading: "Phenomenological Bracketing of Prior Assumptions",
              tone: "violet",
              bullets: [
                "Inspired by Husserlian *epoché*: completely strips your Research Objectives before synthesis so unexpected cross-silo tensions, Maverick outliers, and unasked dissertation theses can emerge."
              ]
            },
            {
              step: 3,
              tag: "Hard Gate",
              heading: "Unconditional ≥2 Cross-Paper Verbatim Atom Guard",
              tone: "amber",
              bullets: [
                "During optional LLM synthesis passes (guarded by fail-closed **IRB Shield**), any candidate bridge or thesis citing fewer than `2` verified cross-paper verbatim atom IDs is dropped unconditionally."
              ]
            },
            {
              step: 4,
              tag: "Unified Mode",
              heading: "Compare Intended Lenses Against Emergent Gaps",
              tone: "emerald",
              bullets: [
                "Switch between **Track A**, **Track B**, and **Unified** in 1 click to see whether your planned outline overlooks a high-density emergent cluster."
              ]
            }
          ],
          tip: "Run Track B (Epoché) before finalizing your literature review outline to discover orphan knowledge gaps your initial search terms didn't anticipate."
        },
        {
          id: "dialectical-toulmin",
          aliases: ["dialectical", "pairs", "toulmin"],
          label: "4 · Dialectical Pairs & Toulmin",
          dotDark: "#e879f9",
          dotLight: "#a21caf",
          kicker: "TAB 4 · DUAL-PAPER DIALECTICAL PAIR COMPOSER · TOULMIN ARGUMENT STANCE TRACK",
          badge: "Writes dc:relation + [!] Card",
          title: "Composing Dual-Paper Dialectical Pairs & Filtering by Toulmin Stance",
          summary: "Turn any contradiction, convergence, or Swanson arc into a provenance-anchored **Dialectical Pair** note ready to weave directly into **Evidence Loom** (`L3.5`).",
          diagram: {
            archetype: "four-step-flow",
            tone: "fuchsia",
            header: "THESIS PAPER A [P. X] ⇄ DIALECTICAL STANCE ⇄ ANTITHESIS PAPER B [P. Y] → LOOM",
            stages: [
              { kicker: "SOURCE A", title: "Thesis + Quote A", line1: "Pick Paper A & exact", line2: "9-slot verbatim atom", pill: "Page-Anchored", tone: "cyan" },
              { kicker: "STANCE", title: "4 Scholarly Modes", line1: "Contradicts · Supports", line2: "Extends · Method Crit", pill: "Toulmin Track", tone: "fuchsia" },
              { kicker: "SOURCE B", title: "Antithesis + Quote B", line1: "Pick Paper B & paired", line2: "counter/bridge atom", pill: "Side-by-Side Methods", tone: "amber" },
              { kicker: "PERSIST", title: "Note + dc:relation", line1: "Writes Synthesis Note", line2: "& Gold manual-link arc", pill: "L3.5 Auto-Harvest", tone: "emerald" },
            ],
            footerText: "Evidence Loom (L3.5) and Citation Provenance (L4) parse Dialectical Pair [!quote] blocks natively!",
          },
          cards: [
            {
              step: 1,
              tag: "Pair Composer",
              heading: "1-Click Launch From Any Selected Graph Arc",
              tone: "cyan",
              bullets: [
                "Click any Friction, Gap-Closure, or Swanson arc on the canvas and click **Dialectical Pair** — Paper A, Paper B, and the matching default stance pre-populate automatically."
              ]
            },
            {
              step: 2,
              tag: "4 Stances",
              heading: "Contradicts, Supports, Extends & Methodological Critique",
              tone: "fuchsia",
              bullets: [
                "Pair exact `[Slot N · p. X]` verbatim passages from both works and author your synthesis commentary explaining how the methodological or theoretical tension resolves."
              ]
            },
            {
              step: 3,
              tag: "Zotero + Vault",
              heading: "Bidirectional dc:relation & Obsidian Deep-Link Cards",
              tone: "emerald",
              bullets: [
                "In Zotero, saves a structured synthesis note, links bidirectional `dc:relation` between both items, and paints a **Gold manual-link edge**.",
                "In Obsidian, writes a Markdown Dialectical Pair note into `_Constellation_Exports/` (with 1-click `+ Share Kit` staging)."
              ]
            },
            {
              step: 4,
              tag: "Toulmin Track",
              heading: "Filter Canvas Arcs by Toulmin Argumentative Stance",
              tone: "amber",
              bullets: [
                "Use the `.aa-edge-track` **STANCE** bar to isolate Claims, Grounds, Warrants, Rebuttals, or Qualifiers across dense graphs."
              ]
            }
          ],
          tip: "Composing 5–8 Dialectical Pairs across your major literature debates gives Evidence Loom (L3.5) ready-made multi-citation synthesis blocks for Chapter 2."
        },
        {
          id: "tags",
          aliases: ["reviewer2", "snowball", "tag-tree"],
          label: "5 · Reviewer #2, Snowball & Tags",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 5 · 7-METRIC REVIEWER #2 AUDIT · CITATION SNOWBALLING · NESTED TAG TREE",
          badge: "Layer 4 tct_audit Integrated",
          title: "Stress-Testing Your Corpus With Reviewer #2, Snowballing & Tag Trees",
          summary: "Audit your literature corpus for 7 structural blind spots before peer reviewers do, uncover Missing Pillar ghost nodes via Citation Snowballing, and slice via the Nested Tag Tree.",
          diagram: {
            archetype: "gauge-meters",
            tone: "emerald",
            header: "DETERMINISTIC 7-METRIC REVIEWER #2 SCORECARD + SNOWBALL MISSING PILLARS",
            score: 91,
            gaugeLabel: "CORPUS RIGOR",
            gaugeSub: "7 Reviewer #2 Checks",
            bars: [
              { label: "1–2. Publication Recency & Single-Author/Lab Reliance", val: "Balanced Cohort", pct: 0.89, tone: "emerald" },
              { label: "3–4. Method Diversity (Slot 6) & Unresolved Contradictions", val: "4 Paradigms", pct: 0.85, tone: "cyan" },
              { label: "5–6. Unanswered Knowledge Gaps & Sample/Context Spread", val: "2 Open Frontiers", pct: 0.92, tone: "violet" },
              { label: "7. Retracted / Unverified Citation Risk (Layer 4 tct_audit)", val: "0 Retracted", pct: 1.0, tone: "amber" },
            ],
          },
          cards: [
            {
              step: 1,
              tag: "Reviewer #2",
              heading: "7-Metric `🦉 Reviewer #2` Audit + `🧭 Fill Gap in Sentinel` & `📌 + Follow-Up`",
              tone: "emerald",
              bullets: [
                "Click **Reviewer #2** for a `$0.00` diagnostic across recency decay, single-lab dominance, mono-method bias, unaddressed empirical contradictions, orphan `Slot 7` gaps, sample skew, and **Layer 4 `tct_audit` retraction/provenance risk** — with 1-click **`🧭 Fill Gap in Sentinel`** and **`📌 + Follow-Up`** buttons on blind-spot findings."
              ]
            },
            {
              step: 2,
              tag: "Snowballing",
              heading: "Backward & Forward Citation Snowballing + TARCiS Log",
              tone: "cyan",
              bullets: [
                "Click **Snowball** to rank frequently co-cited *Missing Pillar* works not yet in your corpus (offline from references or via opt-in bare-DOI OpenAlex lookup).",
                "Renders ghost nodes on the canvas and exports a reproducible **PRISMA / TARCiS** snowballing log."
              ]
            },
            {
              step: 3,
              tag: "Tag Tree",
              heading: "Integrated Nested Tag Tree Explorer (/ & ::)",
              tone: "violet",
              bullets: [
                "Click **Tag Tree** to filter hierarchical frontmatter, Zotero tags, and `#subcode` branches via `HIERARCHY & MATCH` (`OR`/`AND` logic + `📋 Copy Outline`), `ITEM TYPES` tracks, Dual-Open (`⧉`), and 1-click canvas focus."
              ]
            },
            {
              step: 4,
              tag: "Empty Guard",
              heading: "Helpful Empty-Scope Guidance & Auto-Corpus Load",
              tone: "amber",
              bullets: [
                "Automatically loads your live coded Vault/Zotero corpus on open, and presents clear recovery CTAs whenever an uncoded collection scope is selected."
              ]
            }
          ],
          tip: "Running Citation Provenance (L4) stamps `tct_audit` into your notes so Constellation's Reviewer #2 Metric #7 can verify retraction safety across the whole graph!"
        },
        {
          id: "demo",
          aliases: ["murals", "exports", "export", "syntax", "matrix"],
          label: "6 · Murals, 5-Lens Matrix & Demo",
          dotDark: "#fb923c",
          dotLight: "#c2410c",
          kicker: "TAB 6 · 5-ZONE PANORAMIC MURALS · 5-LENS SYNTHESIS MATRIX · 60S DEMO",
          badge: "Obsidian .base + Zotero Window",
          title: "Exporting 5-Zone Panoramic Murals, 5-Lens Synthesis Matrix & 60s Demo",
          summary: "Compile collision-free Panoramic Murals for Excalidraw, vector SVG, PDF 1.4, or OLED HTML Briefs, open the interactive **5-Lens Synthesis Matrix** across Obsidian and Zotero, or launch the 8-paper Demo.",
          diagram: {
            archetype: "five-deck",
            tone: "copper",
            header: "5-ZONE ZERO-OVERLAP PANORAMIC MURAL TOPOLOGY + LIVING .BASE YAML HYDRATION",
            columns: [
              { badge: "ZONE 1", title: "Cluster Map", line1: "Louvain hubs &", line2: "★ broker papers", foot: "Zero Box Overlap", tone: "violet" },
              { badge: "ZONE 2", title: "Convergences", line1: "Corroborated", line2: "claims & methods", foot: "Page-Anchored", tone: "emerald" },
              { badge: "ZONE 3", title: "Dialectics", line1: "Contradictions &", line2: "method clashes", foot: "Side-by-Side", tone: "red" },
              { badge: "ZONE 4", title: "Swanson A-B-C", line1: "Structural-hole", line2: "bridge theses", foot: "Gold Pivots", tone: "amber" },
              { badge: "ZONE 5", title: ".base + Brief", line1: "Excalidraw / SVG", line2: "PDF 1.4 / HTML", foot: "+ Share Kit", tone: "cyan" },
            ],
            footerText: "Press Alt+Shift+E (or 5× ✨) to unlock 4 Atelier Mural Palettes: Cyanotype · Parchment · Bauhaus · Synthwave.",
          },
          cards: [
            {
              step: 1,
              tag: "5-Zone Murals",
              heading: "Collision-Free Excalidraw, Vector SVG & PDF 1.4 Murals",
              tone: "violet",
              bullets: [
                "Shared `visual-book-core.js` lays out 5 thematic synthesis zones with mathematically verified zero-box-overlap geometry.",
                "Opens directly in visual canvas mode when Obsidian Excalidraw is installed, or exports standalone vector `.svg` and `.pdf` posters."
              ]
            },
            {
              step: 2,
              tag: "Advisor Brief",
              heading: "XSS-Hardened Standalone OLED HTML Advisor Briefs",
              tone: "cyan",
              bullets: [
                "Export a single self-contained HTML synthesis briefing (with Dark/Light paper toggle and clickable `zotero://open-pdf/` links) to email to your advisor or committee."
              ]
            },
            {
              step: 3,
              tag: "5-Lens Matrix",
              heading: "5-Lens Synthesis Matrix (`🧵 + Evidence Loom` & `🧭 Fill Gap in Sentinel`)",
              tone: "emerald",
              bullets: [
                "Click **`⊞ Matrix`** (or `Tools → Open Synthesis Matrix` in Zotero / `Open Synthesis_Matrix.base` in Obsidian) to compare papers across 5 lenses with **2-way `#tier/*`, `#prisma/*`, `#stance/*` tag persistence**, **`🧭 Fill Gap in Sentinel`** on open gaps, and 2-way latched **`🧵 + Evidence Loom`** (`● ✓ In Evidence Loom`) verbatim passage staging inside Passage Inspector."
              ]
            },
            {
              step: 4,
              tag: "60s Demo",
              heading: "Zero-Write 8-Paper CC-BY 4.0 In-Memory Demo",
              tone: "amber",
              bullets: [
                "Click **Launch 60-Second Constellation Demo** below to explore Multi-Ring nodes, `Okafor (2026)` Maverick halo, `Shift` UV Blacklight Swanson bridges, and Reviewer #2 purely in memory (`0` files written)."
              ]
            }
          ],
          tip: "Every Constellation & Synthesis Matrix export supports 1-click '🎁 Share Kit' staging and records L3 telemetry into Study Chronicle."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "synthesis-matrix",
    typeof __AA_STRIP_GUIDE_SYNTHESIS_MATRIX__ === "undefined"
      ? function () {
          return {
      id: "synthesis-matrix",
      stageId: "l3",
      pluginIdObsidian: "taxonomy-constellation",
      pluginIdZotero: "zotero-taxonomy-constellation@asstrole",
      title: "Synthesis Matrix — Cross-Corpus 5-Lens Evidence Table Guide",
      subtitle: "1:1 parity across Obsidian Bases (Synthesis_Matrix.base) and Zotero 7–11's standalone Synthesis Matrix window: 4 view presets, Semicircular Readiness Gauge, live 2-way #tier / #prisma / #stance tag persistence, 🧭 Fill Gap in Sentinel & 📌 + Follow-Up gap actions, 2-way latched 🧵 + Evidence Loom passage staging, Dual-Open Passage Inspector, and .md / .csv / Share Kit export.",
      methodsNote: "Corpus records were tabulated across five analytical lenses—bibliographic provenance, research design and sample scale, 9-slot semantic evidence density, argumentative stance and open knowledge gaps, and screening/audit readiness—with two-way tag persistence and page-anchored passage inspection.",
      tabs: [
        {
          id: "five-lenses",
          aliases: ["anatomy", "overview", "interactive", "views"],
          label: "1 · 5-Lens Matrix & Readiness",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 1 · 5 SCHOLARLY LENSES · 4 CURATED VIEW PRESETS · SEMICIRCULAR READINESS GAUGE",
          badge: "Obsidian .base + Zotero 7–11",
          title: "Comparing Every Study Across 5 Analytical Lenses & 4 Curated View Presets",
          summary: "Move fluidly between visual graph discovery and structured tabular literature-review matrices without duplicating notes — powered by `constellation-core.js` across Obsidian and Zotero Desktop.",
          diagram: {
            archetype: "gauge-meters",
            tone: "violet",
            header: "5-LENS CROSS-CORPUS EVIDENCE TABLE + SEMICIRCULAR READINESS GAUGE (100% OFFLINE)",
            score: 92,
            gaugeLabel: "MATRIX READY",
            gaugeSub: "5 Lenses · 4 View Presets",
            bars: [
              { label: "Lens 1–2: Study Identity (@citekey, Year) & Method / Sample N", val: "Paradigm-Aware", pct: 0.94, tone: "violet" },
              { label: "Lens 3: Proportional 9-Slot Chromatic Evidence Density & Counts", val: "Click Slot to Inspect", pct: 0.91, tone: "cyan" },
              { label: "Lens 4: Argumentative Stance, Open Slot 7 Gaps & ★/Maverick Flags", val: "Louvain Cluster Linked", pct: 0.88, tone: "amber" },
              { label: "Lens 5: Reading Tier, PRISMA Stage & Layer 4 Provenance Shield", val: "2-Way Tag Synced", pct: 0.96, tone: "emerald" },
            ],
          },
          cards: [
            {
              step: 1,
              tag: "Dual Host",
              heading: "1:1 Native Parity in Obsidian Bases & Zotero 7–11 Desktop",
              tone: "violet",
              bullets: [
                "In **Obsidian**, click **`⊞ Matrix`** in Constellation (or run `Open Synthesis_Matrix.base`) to open the custom `SynthesisMatrixBasesView` inside Obsidian Bases.",
                "In **Zotero 7–11**, open **`Tools → Open Synthesis Matrix`** (or click **`⊞ Matrix`** in Constellation / the `[Ⓐ]` Suite Orb) to launch the standalone resizable Synthesis Matrix window across any of your Personal or Group collections (including cross-OS Windows linked-file libraries)."
              ]
            },
            {
              step: 2,
              tag: "4 View Presets",
              heading: "Switch Across 4 Curated Analytical Table Views",
              tone: "cyan",
              bullets: [
                "Use the top-left **`⊞ View ⌄`** Avionics selector to pivot instantly between **Interactive Synthesis Matrix** (all 5 lenses), **Open Knowledge Gaps & Mavericks**, **Methodology & Paradigm Parity**, and **PRISMA Screening & Reading Tiers**."
              ]
            },
            {
              step: 3,
              tag: "Readiness Gauge",
              heading: "Semicircular Readiness Gauge & Recessed LCD Telemetry",
              tone: "emerald",
              bullets: [
                "The top telemetry deck computes corpus coding coverage, methodological extraction completeness, tier/PRISMA assignment progress, and Layer 4 audit safety in a crisp Dark/Light semicircular SVG gauge."
              ]
            },
            {
              step: 4,
              tag: "Fast Filtering",
              heading: "3-Mode Collection Scope, Multi-Column Sort & Instant Filter",
              tone: "amber",
              bullets: [
                "Scope to any folder, triage report, or Zotero collection (with optional recursive `Subcollections`), sort by Corpus Order, Year, Citation Key, Evidence Density, or Cluster, and filter live by title, `@citekey`, method, or `#tag`."
              ]
            }
          ],
          tip: "No coded corpus open yet? Select the built-in 8-Paper CC-BY Demo Corpus in the Scope Picker to test all 5 lenses, 2-way tag selectors, and Passage Inspector at $0.00 with zero library writes."
        },
        {
          id: "two-way-tags",
          aliases: ["tags", "tiers", "prisma", "stance"],
          label: "2 · 2-Way #tier / #prisma / #stance",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 2 · LIVE 2-WAY #TIER/* · #PRISMA/* · #STANCE/* TAG & FRONTMATTER PERSISTENCE",
          badge: "Wayland-Safe Avionics Popovers",
          title: "Live 2-Way Reading Tier, PRISMA Screening & Stance Persistence",
          summary: "Assign or update `Reading Tier`, `PRISMA 2020 Stage`, and `Argumentative Stance` directly inside matrix cells using custom Dark/Light Avionics popovers — persisted atomically across Obsidian YAML and Zotero tags.",
          diagram: {
            archetype: "four-step-flow",
            tone: "emerald",
            header: "INLINE CELL POPOVER → ATOMIC WRITE → ZOTERO #TAGS ⇄ OBSIDIAN YAML FRONTMATTER",
            stages: [
              { kicker: "READING TIER", title: "#tier/full · skim · park", line1: "Full Read (T1) · Skim", line2: "(T2) · Parked (T3)", pill: "Radar & Suite Synced", tone: "emerald" },
              { kicker: "PRISMA 2020", title: "#prisma/* Screening", line1: "Identified · Screened", line2: "Eligible · Included/Excl", pill: "Funnel Chart Ready", tone: "cyan" },
              { kicker: "STANCE", title: "#stance/* Polarity", line1: "Supporting · Contrasting", line2: "Balanced · Method", pill: "Feeds L3.5 N_eff", tone: "violet" },
              { kicker: "2-WAY SYNC", title: "Zotero ⇄ Obsidian", line1: "Replaces prior sibling", line2: "tag & syncs YAML keys", pill: "Read-Only Group Safe", tone: "amber" },
            ],
            footerText: "All inline matrix dropdowns use custom Wayland-safe Dark/Light Avionics popovers (zero native OS <select> glare).",
          },
          cards: [
            {
              step: 1,
              tag: "Reading Tiers",
              heading: "1-Click Reading Tier Assignment (`#tier/full-read`, `skim`, `parked`)",
              tone: "emerald",
              bullets: [
                "Triage large literature cohorts right from the table into **Full Read**, **Targeted Skim**, or **Parked**.",
                "Syncs automatically with `reading_tier` (`SCHEMA.md`), **Research Radar**, Zotero's `Aporia Atelier` item-tree column, and Zotero Desk's `Suite` column."
              ]
            },
            {
              step: 2,
              tag: "PRISMA 2020",
              heading: "Systematic-Review PRISMA Stage Tracking (`#prisma/*`)",
              tone: "cyan",
              bullets: [
                "Record systematic-review screening transitions (`Identified`, `Screened`, `Eligible`, `Included`, `Excluded`) per study — feeding Command Center PRISMA flow posters and dissertation methods tables."
              ]
            },
            {
              step: 3,
              tag: "Stance Lens",
              heading: "Argumentative Stance Tagging (`#stance/*`)",
              tone: "violet",
              bullets: [
                "Classify each source's stance (`Supporting`, `Contrasting`, `Balanced / Nuanced`, `Methodological`) so **Evidence Loom** (`L3.5`) Echo-Chamber meters can verify multi-perspective balance before drafting."
              ]
            },
            {
              step: 4,
              tag: "Clean Tag Hygiene",
              heading: "Mutually Exclusive Prefix Replacement & Group Guards",
              tone: "amber",
              bullets: [
                "Changing `#tier/skim` to `#tier/full-read` cleanly removes old `#tier/*` variants so items never accumulate conflicting tags, and gracefully disables mutation in read-only Zotero Group Libraries or synthetic demo scopes."
              ]
            }
          ],
          tip: "Customize YAML property names anytime via SCHEMA.md (.obsidian/aporia-frontmatter-map.json) — Synthesis Matrix honors your custom frontmatter map automatically."
        },
        {
          id: "inspector-dualopen",
          aliases: ["inspector", "passages", "dual-open", "pdf"],
          label: "3 · Passage Inspector & Evidence Loom",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 3 · VERBATIM PASSAGE INSPECTOR · 2-WAY 🧵 + EVIDENCE LOOM · 🧭 FILL GAP · [OPEN | ⧉]",
          badge: "Direct L3 → L3.5 Staging",
          title: "Drilling Into Verbatim Passages, `🧵 + Evidence Loom` Staging & `🧭 Fill Gap`",
          summary: "Click any row, 9-slot chromatic segment, or gap counter to inspect character-exact quotes, stage individual passages directly into **Evidence Loom** (`L3.5`) via 2-way latched **`🧵 + Evidence Loom`**, or pivot `Slot 7` gaps to **Library Sentinel** via **`🧭 Fill Gap in Sentinel`**.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "CLICK MATRIX CELL / 9-SLOT BAR → PASSAGE INSPECTOR → 🧵 + EVIDENCE LOOM → [OPEN | ⧉]",
            stages: [
              { kicker: "CELL CLICK", title: "9-Slot & Gap Drill", line1: "Click chromatic bar,", line2: "thesis, or gap badge", pill: "🧭 Fill Gap in Sentinel", tone: "violet" },
              { kicker: "VERBATIM", title: "Passage Inspector", line1: "Shows exact quotes,", line2: "#subcodes & [Gloss]", pill: "📌 + Follow-Up Ready", tone: "cyan" },
              { kicker: "2-WAY LOOM", title: "🧵 + Evidence Loom", line1: "Latches ● ✓ In Evidence", line2: "Loom for L3.5 Cart", pill: "Click Again to Unstage", tone: "amber" },
              { kicker: "DUAL-OPEN", title: "[Open Note/PDF | ⧉]", line1: "Printed → PDF page jump;", line2: "[⧉] = standalone pop-out", pill: "Obsidian + Zotero", tone: "emerald" },
            ],
            footerText: "Latched '● ✓ In Evidence Loom' passages appear automatically inside Evidence Loom's Evidence Cart!",
          },
          cards: [
            {
              step: 1,
              tag: "Loom & Gap Actions",
              heading: "2-Way Latched `🧵 + Evidence Loom` & `Slot 7` `🧭 Fill Gap in Sentinel`",
              tone: "violet",
              bullets: [
                "Click **`🧵 + Evidence Loom`** on any verbatim card in the **Passage Inspector** to stage that exact page-anchored quote into **Evidence Loom** (`L3.5`) — the button latches emerald (**`● ✓ In Evidence Loom`**) and clicking again unstages cleanly.",
                "On `Slot 7` Open Knowledge Gap cells or passages, click **`🧭 Fill Gap in Sentinel`** or **`📌 + Follow-Up`** to search for gap-closing papers in **Library Sentinel**."
              ]
            },
            {
              step: 2,
              tag: "Page Offsets",
              heading: "Printed Journal Page-Offset PDF Navigation",
              tone: "amber",
              bullets: [
                "Resolves printed journal pagination (e.g., `pp. 6727–6759`) to exact 1-based PDF page indices and annotation keys so `Open PDF` lands on the exact highlighted paragraph."
              ]
            },
            {
              step: 3,
              tag: "Dual-Open [⧉]",
              heading: "Suite-Wide Dual-Open (`[Open Note | ⧉]` & `[Open PDF | ⧉]`)",
              tone: "emerald",
              bullets: [
                "Every primary `Open Note` and `Open PDF` button pairs with an adjacent **`[⧉]` pop-out window button** — opening notes or Zotero Reader tabs either inline or in a dedicated standalone window."
              ]
            },
            {
              step: 4,
              tag: "Graph Handoff",
              heading: "1-Click Jump Between Matrix Row & Constellation Graph Node",
              tone: "cyan",
              bullets: [
                "Spot an unexpected Maverick or unanswered Knowledge Gap in the table? Jump straight to that paper's ego-neighborhood inside **Taxonomy Constellation** in one click."
              ]
            }
          ],
          tip: "Copy formatted Pandoc [@citekey, p. X] or APA 7 Z-Link citations directly from any Passage Inspector card for immediate manuscript pasting."
        },
        {
          id: "exports-chronicle",
          aliases: ["export", "exports", "share", "demo", "chronicle"],
          label: "4 · .md / .csv / .base & Share Kit",
          dotDark: "#fb923c",
          dotLight: "#c2410c",
          kicker: "TAB 4 · MARKDOWN & RFC-4180 CSV EXPORT · COLLEAGUE SHARE KIT · L3 STUDY CHRONICLE",
          badge: "1-Click 🎁 Share Kit",
          title: "Exporting Publication-Ready Literature Tables & Staging Colleague Share Kits",
          summary: "Export filtered 5-Lens Literature Review Matrices to clean Markdown, Excel/R/Python-ready CSV, or Obsidian `.base` files — and stage deliverables straight into your privacy-scrubbed Colleague Share Kit.",
          diagram: {
            archetype: "four-step-flow",
            tone: "copper",
            header: "FILTERED 5-LENS VIEW → .MD / .CSV / .BASE EXPORT → 🎁 SHARE KIT (.ZIP) → L3 CHRONICLE",
            stages: [
              { kicker: "MARKDOWN .MD", title: "Chapter 2 Tables", line1: "Clean GFM table with", line2: "@citekeys & page links", pill: "Loom & Word Ready", tone: "violet" },
              { kicker: "CSV / .BASE", title: "Spreadsheet & Bases", line1: "UTF-8 BOM RFC-4180 .csv", line2: "+ 4-view Obsidian .base", pill: "Formula-Safe", tone: "cyan" },
              { kicker: "SHARE KIT", title: "Latched 🎁 Share Kit", line1: "2-way emerald LED button", line2: "stages into [🛒] Cart", pill: "IRB Fail-Closed", tone: "emerald" },
              { kicker: "CHRONICLE", title: "L3 Stage Telemetry", line1: "Records matrix cohort,", line2: "tiers & readiness score", pill: "DAG Ripple Aware", tone: "amber" },
            ],
            footerText: "Latched '● ✓ Share Kit' buttons glow emerald when staged in [🛒] Cart — click again anytime to unload or refresh.",
          },
          cards: [
            {
              step: 1,
              tag: "Markdown (.md)",
              heading: "Dissertation & Review-Article Markdown Tables",
              tone: "violet",
              bullets: [
                "`formatSynthesisMatrixShareMarkdown` emits a clean Markdown literature synthesis matrix preserving your active view preset, sort order, search filter, `@citekey` anchors, and core findings/gaps."
              ]
            },
            {
              step: 2,
              tag: "CSV & .base",
              heading: "UTF-8 BOM `.csv` & Living Obsidian `.base` Export",
              tone: "cyan",
              bullets: [
                "Export formula-escaped RFC-4180 `.csv` tables for R, Python, Excel, or LibreOffice Calc — or generate a 4-view `.base` YAML file from Zotero for hybrid Obsidian vaults."
              ]
            },
            {
              step: 3,
              tag: "Share Kit",
              heading: "2-Way Latched `🎁 Share Kit` Staging & `👁️ Visual Peek`",
              tone: "emerald",
              bullets: [
                "Click **`🎁 Share Kit`** to stage the rendered Markdown Synthesis Matrix into Compartment 1 of the **`[🛒]` Atelier Cart** (`00_Contents.md` manifest + zero-comment `👁️ Visual Peek`, guarded by fail-closed IRB Shield scrubbing)."
              ]
            },
            {
              step: 4,
              tag: "Chronicle L3",
              heading: "Integrated L3 Study Chronicle Provenance",
              tone: "amber",
              bullets: [
                "Logs cohort size, Readiness percentage, and tier/PRISMA breakdown into **Study Chronicle (`L3`)** alongside your Constellation graph snapshots."
              ]
            }
          ],
          tip: "Pipeline Handoff: Export your filtered Synthesis Matrix (.md) or stage Dialectical Pairs, then open L3.5 Evidence Loom to weave sections into a Word .docx or LaTeX manuscript."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "evidence-loom",
    typeof __AA_STRIP_GUIDE_EVIDENCE_LOOM__ === "undefined"
      ? function () {
          return {
      id: "evidence-loom",
      stageId: "l35",
      pluginIdObsidian: "evidence-loom",
      pluginIdZotero: "zotero-evidence-loom@asstrole",
      title: "Evidence Loom — Visual Manuscript, Pure-JS Compiler & R&R Studio Guide",
      subtitle: "Weave verbatim coded passages, staged Synthesis Matrix 🧵 + Evidence Loom quotes, Dialectical Pairs, and Triangulated blocks into submission-ready .docx, .tex/.bib, .qmd, .typ, and Point-by-Point R&R Rebuttal packets (with Outline 🧭 Discover Evidence, R&R 🔎 Chase Reviewer Refs (N), and BAL▸ Reference Recency & Balance telemetry) in 100% pure JS.",
      methodsNote: "Manuscript sections were drafted from page-anchored verbatim evidence cards, audited for author diversity and stance balance, compiled with embedded CSL citation metadata, and tracked through point-by-point peer-review rebuttal matrices.",
      tabs: [
        {
          id: "outline-weave",
          aliases: ["outline", "outline-loom", "add-section", "anatomy", "overview"],
          label: "1 · Outline Loom & Auto-Weave",
          dotDark: "#fb923c",
          dotLight: "#c2410c",
          kicker: "TAB 1 · MANUSCRIPT STUDIO BAR · EVIDENCE CART · ✨ AUTO-WEAVE · QUOTE INSPECTOR",
          badge: "Drag-and-Drop Sections",
          title: "Outline Loom: Toolbar, Evidence Cart, `✨ Auto-Weave` & Quote Inspector",
          summary: "Pull `[!tnt-1..9]` quotes, Qualitative Studio triangulations, and Constellation Dialectical Pairs into the Evidence Cart, route them across `§1–§5` sections, and inspect exact locators.",
          diagram: {
            archetype: "four-step-flow",
            tone: "copper",
            header: "MANUSCRIPT STUDIO BAR → EVIDENCE CART (+ ASSIGN) → ✨ AUTO-WEAVE → QUOTE INSPECTOR",
            stages: [
              { kicker: "STUDIO BAR", title: "Harvest · Demo · Gate", line1: "Export .docx, Active->.docx,", line2: "Import .docx & + Share Kit", pill: "OLED / Light / Theme", tone: "cyan" },
              { kicker: "CART DRAWER", title: "+ Assign ⇄ Assigned", line1: "Filter by Kind, Stance", line2: "& 9-Slot palette pills", pill: "◀ / ▶ Collapsible", tone: "violet" },
              { kicker: "OUTLINE PANE", title: "+ Section & Auto-Weave", line1: "Drag ⋮⋮ or ↑/↓ sections", line2: "& Coverage Matrix rows", pill: "$0.00 Affinity Router", tone: "copper" },
              { kicker: "INSPECTOR", title: "Open Note / Open PDF", line1: "Edit Stance, Slot, p.#,", line2: "Lab & %% Word Comment", pill: "▼ / ▲ Resizable", tone: "emerald" },
            ],
            footerText: "Click any green 'Assigned' pill on an Evidence Cart card to unassign it cleanly back to purple '+ Assign'!",
          },
          cards: [
            {
              step: 1,
              tag: "Top Toolbar",
              heading: "`MANUSCRIPT STUDIO` Action Strip (Every Top Button Explained)",
              tone: "cyan",
              bullets: [
                "**`Harvest Vault`** scans Literature Notes, Triangulation exports, and Constellation bridges; **`Demo` ↔ `Clear Demo`** toggles a zero-PII 12-card sandbox (`Harvest Real Vault` switches live); **`Run Gate`** executes the Layer 4 Provenance check.",
                "**`Export .docx`** runs the gate and compiles your Outline; **`Active Note → .docx`** compiles any open Markdown draft directly; **`Import .docx`** extracts advisor Word margin comments; **`+ Share Kit`** stages `_Manuscripts/` artifacts; **`OLED / Light / Theme`** cycles canvas contrast."
              ]
            },
            {
              step: 2,
              tag: "Filters & Cart",
              heading: "`EVIDENCE & STANCE`, Staged Matrix Passages & Collapsible `Evidence Cart`",
              tone: "violet",
              bullets: [
                "Filter cards (including verbatim passages staged externally via **`🧵 + Evidence Loom`** from Synthesis Matrix's Passage Inspector) across kind pills (**`All`**, **`Quotes`**, **`Pairs`**, **`Bridges`**, **`Claims`**), stance pills, and **`All Slots` / `1–9`**.",
                "Collapse or resize **`◀` / `▶ Evidence Cart (N)`** (`30%` double-click reset), drag cards onto sections, or click purple **`+ Assign`** ⇄ green **`Assigned`** toggle pills."
              ]
            },
            {
              step: 3,
              tag: "Outline & Discover",
              heading: "`+ Section`, `✨ Auto-Weave`, `🧭 Discover Evidence` & Coverage Matrix",
              tone: "copper",
              bullets: [
                "Edit the manuscript title, click **`+ Section`**, click **`✨ Auto-Weave`** to route unassigned cards deterministically, or click **`🧭 Discover Evidence`** on any Outline Loom section to launch a targeted **Library Sentinel** OpenAlex query for under-cited sections.",
                "Reorder sections via **`⋮⋮`** drag handles or **`↑` / `↓`**, draft framing prose (`[[wikilinks]]` stripped on export; `%% ... %%` become Word comments), and review the **Outline Coverage Matrix** (`Safe`, `Ready`, `Narrow`, `+ Cite`)."
              ]
            },
            {
              step: 4,
              tag: "Quote Inspector",
              heading: "Bottom `Quote Inspector`: `Open Note`, `Open PDF` & Margin Notes",
              tone: "emerald",
              bullets: [
                "Select any evidence card to open the resizable **`▼` / `▲ Quote Inspector`** (`68%` double-click reset): click **`Open Note`** to open the source Literature Note or **`Open PDF`** to jump straight to that page inside Zotero Desk Reader.",
                "Refine `Stance`, `Taxonomy Slot (1–9)`, `Page Locator`, `Lab / Institution`, and `Margin Comment` (exported as native Word `word/comments.xml` notes)."
              ]
            }
          ],
          tip: "Double-click either split resizer bar in Outline Loom to snap the Evidence Cart (30%) and Quote Inspector (68%) back to their default proportions."
        },
        {
          id: "evidence-meters",
          aliases: ["meters"],
          label: "2 · Evidence Meters & Gauge",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 2 · 0–100 READINESS GAUGE · 4 TELEMETRY CARDS · 9-SLOT COVERAGE HEATMAP",
          badge: "Interactive Jump Buttons",
          title: "Evidence Meters: Readiness Gauge, `N_eff` Diversity & Slot Heatmap",
          summary: "Examine composite section saturation, multi-lab author diversity, stance balance, publication recency, and retraction safety before exporting — with 1-click jump actions back to exact gaps.",
          diagram: {
            archetype: "gauge-meters",
            tone: "emerald",
            header: "PRE-DRAFTING READINESS GAUGE (0–100) · 4 BENTO METERS · SLOTS 1–9 GAP HEATMAP",
            score: 86,
            gaugeLabel: "EPISTEMIC READY",
            gaugeSub: "Composite Manuscript Score",
            bars: [
              { label: "Author / Lab Diversity (Shannon & Simpson N_eff)", val: "N_eff 4.2 (>=3.0)", pct: 0.84, tone: "cyan" },
              { label: "Stance Ratio + Filter Contrasting in Outline →", val: "Balanced Debate", pct: 0.79, tone: "emerald" },
              { label: "Recency Distribution (IQR) + Browse Outline Cards →", val: "2019–2026 Span", pct: 0.88, tone: "amber" },
              { label: "Retraction Safety + Inspect Provenance Gate →", val: "0 Flags · 9/9 Slots", pct: 0.96, tone: "violet" },
            ],
          },
          cards: [
            {
              step: 1,
              tag: "Readiness Hero",
              heading: "`Pre-Drafting Readiness: N/100` Ring, Warnings & Vector Gauge",
              tone: "emerald",
              bullets: [
                "The top banner combines a `0–100` Readiness score ring, assigned-card / unique-lab / slot-coverage summary, severity warning pills, and a Dark/Light vector **Epistemic Readiness Gauge**."
              ]
            },
            {
              step: 2,
              tag: "Diversity & Stance",
              heading: "`Author / Lab Diversity` (`N_eff`) & `Stance Ratio` Jump Button",
              tone: "cyan",
              bullets: [
                "**Author / Lab Diversity:** computes Shannon and Simpson effective entity counts (`N_eff >= 3.0` indicates multi-lab breadth; `< 1.8` warns of `Over-reliance` on a single author/group) with top-5 share bars.",
                "**Stance Ratio:** charts `Support`, `Contrast`, `Method`, and `Neutral` shares (`Echo Chamber` warning if contrasting work is missing) and provides **`Filter Contrasting in Outline →`** to jump directly to contrasting cards in Tab 1."
              ]
            },
            {
              step: 3,
              tag: "Recency & Safety",
              heading: "`Recency Distribution` & `Retraction Safety` Action Links",
              tone: "amber",
              bullets: [
                "**Recency Distribution:** reports median publication age, IQR, min–max year span, `0–3 yr` / `4–7 yr` / `8–15 yr` / `16+ yr` buckets, and **`Browse Outline Cards →`**.",
                "**Retraction Safety:** tallies `Verified`, `Preprint`, `Concern / Retracted`, and `Unaudited` citations from `tct_audit` metadata with **`Inspect Provenance Gate →`** to jump straight to Tab 4."
              ]
            },
            {
              step: 4,
              tag: "Slot Heatmap",
              heading: "Interactive `Objective & Taxonomy Slot Coverage Heatmap (Slots 1–9)`",
              tone: "violet",
              bullets: [
                "Cross-tabulates every manuscript section (`§`) and linked Objective ID against all 9 taxonomy color slots.",
                "Populated cells display colored count badges, while clicking any empty **`+`** button selects that exact section and pre-filters Tab 1's Evidence Cart to that missing slot!"
              ]
            }
          ],
          tip: "Clicking any '+' cell in the 9-Slot Coverage Heatmap is the fastest way to fill a missing methodological (Slot 6) or boundary/limitation (Slot 3) citation in a draft section."
        },
        {
          id: "compiler-export",
          aliases: ["compiler", "recipes"],
          label: "3 · Compiler & Export",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 3 · 5 PUBLISHING RECIPES · 5 FORMAT CARDS · PIPELINE OPTIONS · PACKAGE DRAWER",
          badge: "Live Zotero CSL_CITATION Fields",
          title: "Compiler & Export: Recipes, 5 Pure-JS Formats, CSL & Package Anatomy",
          summary: "Configure one-click publishing presets, CSL citation styles, and OOXML/BibTeX options, then preview and compile submission-ready packages on Desktop or Mobile with zero Pandoc.",
          diagram: {
            archetype: "five-deck",
            tone: "cyan",
            header: "5 VISUAL FORMAT CARDS + 5 RECIPES + PIPELINE SWITCHES + PACKAGE ANATOMY DRAWER",
            columns: [
              { badge: ".DOCX", title: "Word / Writer", line1: "OOXML ZIP + live", line2: "Zotero CSL fields", foot: "word/comments.xml", tone: "cyan" },
              { badge: ".TEX+.BIB", title: "LaTeX + BibTeX", line1: "Single-pass escaped", line2: ".tex + references.bib", foot: "Overleaf Ready", tone: "emerald" },
              { badge: ".QMD", title: "Quarto Scholar", line1: "YAML bibliography", line2: "+ [@citekey, p. X]", foot: "Reproducible Pub", tone: "amber" },
              { badge: ".TYP", title: "Typst Modern", line1: "Clean #cite(<key>)", line2: "+ BibTeX sidecar", foot: "Fast Typesetting", tone: "violet" },
              { badge: ".MD", title: "Clean Markdown", line1: "Strips [[wikilinks]]", line2: "& formats Ref list", foot: "Vault Archival", tone: "copper" },
            ],
            footerText: "Use '◨ Package Anatomy' in Tab 3 to inspect every generated output file, BibTeX sidecar, and Gate score.",
          },
          cards: [
            {
              step: 1,
              tag: "5 Recipes",
              heading: "`PUBLISHING RECIPES` Strip & 5 Tactile Format Cards",
              tone: "amber",
              bullets: [
                "Click a 1-click preset in **`PUBLISHING RECIPES`**: **`Advisor Review (.docx)`** (native margin comments + Gate ON), **`Zotero Live CSL (.docx)`** (refreshable Word/LibreOffice Zotero fields), **`Journal LaTeX (.tex + .bib)`**, **`Quarto / Typst`**, or **`Clean Markdown (.md)`**.",
                "Or pick any of the 5 visual Format Cards (**`Word (.docx)`**, **`LaTeX (.tex)`**, **`Quarto (.qmd)`**, **`Typst (.typ)`**, **`Clean (.md)`**) directly."
              ]
            },
            {
              step: 2,
              tag: "CSL & Switches",
              heading: "`CSL CITATION` Styles & 4 `PIPELINE OPTIONS` Toggle Switches",
              tone: "cyan",
              bullets: [
                "Select **`APA 7th`**, **`Chicago`**, **`MLA 9th`**, or **`IEEE`** in **`CSL CITATION`** (with live inline locator sample).",
                "Toggle **`Word Comments (%%…%%)`** (`word/comments.xml`), **`Zotero Word Field Codes`** (`ADDIN ZOTERO_ITEM CSL_CITATION`), **`Embed Audit Metadata`**, and **`Enforce Provenance Gate`** in **`PIPELINE OPTIONS`**."
              ]
            },
            {
              step: 3,
              tag: "Export Actions",
              heading: "Gate & Export, `+ Share Kit`, `Download Copy` & `Copy Preview`",
              tone: "emerald",
              bullets: [
                "**`Gate & Export .<fmt> to Vault`** verifies your draft and writes files into `_Manuscripts/`; **`Export .<fmt> & + Share Kit`** writes the manuscript (plus `references.bib` for `.tex`/`.qmd`/`.typ`) and stages everything straight into Command Center's Share Kit Cart.",
                "**`Download Copy`** triggers a browser/OS file download, and **`Copy Preview`** copies IRB-scrubbed compiled prose to the clipboard."
              ]
            },
            {
              step: 4,
              tag: "Package Drawer",
              heading: "Live Manuscript Preview & `◨ Package Anatomy` Side Drawer",
              tone: "violet",
              bullets: [
                "Inspect compiled text and word/citation counts live on the left while toggling **`◨ Package Anatomy` / `◨ Hide Package Drawer`** on the right to see exact `VAULT ARTIFACT OUTPUT` paths (`references.bib`, `word/comments.xml`, `CSL_CITATION`), `MANUSCRIPT READINESS` counts, and **`🛡️ Run Provenance Gate →`**."
              ]
            }
          ],
          tip: "Every `.docx` compiled by Evidence Loom can also be audited directly by Layer 4 Citation Provenance's pure-JS `.docx` pre-submission scanner!"
        },
        {
          id: "presubmission-gate",
          aliases: ["gate", "provenance-override"],
          label: "4 · Pre-Submission Gate",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 4 · LAYER 4 PROVENANCE GATE · FOLDER AUDIT · OVERRIDE DIALOG & AUDIT LOG",
          badge: "Fail-Closed IRB + Quote Gate",
          title: "Pre-Submission Gate: Blockers, Folder Audits & Override Audit Log",
          summary: "Catch missing page locators, quote drift, unresolved `@citekeys`, retracted DOIs, and participant name leaks before submission — with logged accountability whenever a warning is overridden.",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "RUN PROVENANCE GATE / FOLDER AUDIT → BLOCKERS & WARNINGS → IRB SCRUB → AUDIT LOG",
            stages: [
              { kicker: "RUN & FOLDER", title: "Outline + _Manuscripts", line1: "Run Provenance Gate &", line2: "Audit Output Folder", pill: "L4 Provenance Core", tone: "emerald" },
              { kicker: "SEVERITY", title: "All · Blockers · Warn", line1: "Missing p.#, quote drift,", line2: "orphan refs & retractions", pill: "Sticky Findings Table", tone: "amber" },
              { kicker: "IRB SHIELD", title: "Fail-Closed Egress", line1: "Loads irb-shield-core.js", line2: "even if L1.5 disabled", pill: "0 Real Names Leak", tone: "red" },
              { kicker: "ACCOUNTABILITY", title: "Override Audit Log", line1: "Requires written reason", line2: "if blocker overridden", pill: "Timestamped Ledger", tone: "violet" },
            ],
            footerText: "Fail-closed IRB Shield loads directly from irb-shield-core.js even when Qualitative Studio is turned off.",
          },
          cards: [
            {
              step: 1,
              tag: "Gate & BAL▸",
              heading: "`Run Provenance Gate`, `BAL▸` Recency/Balance Strip & `Audit Output Folder`",
              tone: "emerald",
              bullets: [
                "Click **`Run Provenance Gate`** (or **`Run Gate`** in the top toolbar) to evaluate your staged outline against **Citation Provenance** (`L4`) and inspect the **`BAL▸ <= 5yr · Median · Preprints · 2nd-hand`** Reference Recency & Balance Telemetry Strip.",
                "Click **`Audit Output Folder`** to scan compiled drafts inside `_Manuscripts/` via `auditFolderDrafts`, filtering findings across **`All (N)`**, **`Blockers (N)`**, and **`Warnings (N)`**."
              ]
            },
            {
              step: 2,
              tag: "Findings Table",
              heading: "Understanding `BLOCK` vs. `WARN` Integrity Checks",
              tone: "amber",
              bullets: [
                "The sticky-header Findings table lists **`Severity`** (`BLOCK` crimson vs. `WARN` amber), **`Finding`**, **`Count`**, and **`Recommended Action`** across direct quotations missing printed page locators, verbatim transcription drift, unresolved `@citekeys`, and DOI retraction/concern flags."
              ]
            },
            {
              step: 3,
              tag: "IRB Fail-Closed",
              heading: "Independent Fail-Closed Participant Pseudonym Verification",
              tone: "red",
              bullets: [
                "Every export and preview reads `_IRB_Key_Local_Only/pseudonyms.json` directly via bundled `irb-shield-core.js` — hard-blocking un-scrubbed participant identifiers even if **Qualitative Studio** (`L1.5`) is disabled."
              ]
            },
            {
              step: 4,
              tag: "Override Log",
              heading: "Gate Blocked Modal & Persistent `Override Audit Log (N)`",
              tone: "violet",
              bullets: [
                "When `Enforce Provenance Gate` is ON and a `BLOCK` issue is detected during export, the **Pre-Submission Provenance Gate Blocked Export** dialog pauses compilation: you can cancel to fix the citation or record a written methodological rationale that logs permanently in **`Override Audit Log (N)`** (`Timestamp`, `Format`, `Score`, `Override Reason`)."
              ]
            }
          ],
          tip: "When both Pre-Submission Gate and Layer 4 Citation Provenance report 100/100, bundle your signed Provenance Certificate alongside your `.docx` in Share Kit!"
        },
        {
          id: "rebuttal-studio",
          aliases: ["rebuttal", "rebuttal-paste", "rebuttal-docx", "advisor-docx"],
          label: "5 · R&R Rebuttal Studio",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 5 · PASTE LETTER & .DOCX IMPORT · VAULT EVIDENCE PICKER · REBUTTAL .DOCX",
          badge: "Advisor & Peer-Review Ready",
          title: "R&R Rebuttal Studio: Intake Modals, Critique Cards & `🔎 Pull Vault Evidence`",
          summary: "Convert pasted decision letters or advisor Word (`.docx`) margin comments into status-tracked Critique Cards, ground responses in verbatim vault quotes, and export `-response-to-reviewers.docx` packets.",
          diagram: {
            archetype: "four-step-flow",
            tone: "violet",
            header: "PASTE LETTER / .DOCX COMMENTS → 4-FIELD CRITIQUE CARDS → 🔎 PULL EVIDENCE → R&R .DOCX",
            stages: [
              { kicker: "3 INTAKES", title: "Paste · .docx · + Add", line1: "Decision letter parser &", line2: "OOXML word/comments.xml", pill: "Load/Clear Sample R&R", tone: "cyan" },
              { kicker: "FILTER TRACKS", title: "Status & Reviewer", line1: "Open · Drafted · Verified", line2: "Addressed + Reviewer #", pill: "Verify Citations (L4)", tone: "amber" },
              { kicker: "4 CARD ZONES", title: "Critique / Resp / Diff", line1: "Before & After excerpts", line2: "+ 🔎 Pull Vault Evidence", pill: "+ Ground [@key, p.X]", tone: "violet" },
              { kicker: "R&R PACKET", title: "Export .docx / .md", line1: "Export Response .docx &", line2: "Export & Add to Share Cart", pill: "IRB-Scrubbed Table", tone: "emerald" },
            ],
            footerText: "Click '🔎 Pull Vault Evidence' on any Critique Card to append a page-anchored quote + [@citekey, p. X]!",
          },
          cards: [
            {
              step: 1,
              tag: "Intake Modals",
              heading: "`Paste Reviewer Letter`, `Import .docx Comments`, `+ Add` & Sample R&R",
              tone: "cyan",
              bullets: [
                "Set **Manuscript Title** and **Journal / Committee Venue**, then populate cards via **`Paste Reviewer Letter`** (splits `Reviewer #1/#2` numbered points with append/replace toggle), **`Import .docx Comments`** (extracts `word/comments.xml` + anchored sentences with dry-run preview & wrong-file guards; toolbar **`Import .docx`** also injects `%% [Author]: ... %%` back into Markdown drafts), **`+ Add Critique`**, or reversible **`Load Sample R&R` ↔ `Clear Sample R&R`**."
              ]
            },
            {
              step: 2,
              tag: "Tracks & Verify",
              heading: "`REBUTTAL STATUS`, `REVIEWER` Filter Tracks & `Verify Citations`",
              tone: "emerald",
              bullets: [
                "Filter your deck along **`REBUTTAL STATUS`** (**`All`**, **`Open`**, **`Drafted`**, **`Verified`**, **`Addressed`** + live `L4-verified · @citekey(s)` counter) and **`REVIEWER`** (`All Reviewers`, `Reviewer #1`, `Reviewer #2`, `Advisor`).",
                "Click **`Verify Citations`** to audit every `@citekey` cited inside your responses and revised passages against Layer 4 provenance & retraction metadata."
              ]
            },
            {
              step: 3,
              tag: "Card & Chaser",
              heading: "4 Color-Accented Fields, `🔎 Pull Vault Evidence` & `🔎 Chase Reviewer Refs (N)`",
              tone: "violet",
              bullets: [
                "Each draggable (`⋮⋮`) card header holds Critique code (`R1.1`), Reviewer label, `Section / page ref`, Status selector, `L4` badge, and **`🔎 Chase Reviewer Refs (N)`** (automatically extracting DOIs/author-year references mentioned by the reviewer and opening them in **Library Sentinel**'s 6-engine Citation Chaser).",
                "Click **`🔎 Pull Vault Evidence (N cards)…`** above the 4 color-accented editors (**Reviewer Comment**, **Author Response**, **Before**, **After**) and click **`+ Ground`** to insert verbatim evidence + `[@citekey, p. X]` straight into your response."
              ]
            },
            {
              step: 4,
              tag: "R&R Exports",
              heading: "`Export Response .docx`, `Export & Add to Share Cart` & `Export .md`",
              tone: "copper",
              bullets: [
                "Click **`Export Response .docx`** to compile an IRB-scrubbed Point-by-Point Response Word packet (`-response-to-reviewers.docx`), **`Export & Add to Share Cart`** to compile and stage it directly into Command Center's Share Kit Cart, or **`Export .md`** for a clean vault Markdown matrix."
              ]
            }
          ],
          tip: "'Load Sample R&R' ↔ 'Clear Sample R&R' removes only synthetic `rr-sample-*` cards so any real reviewer critiques you added remain safe."
        },
        {
          id: "syntax-chronicle",
          aliases: ["syntax", "shortcuts", "chronicle"],
          label: "6 · Syntax, Demos & Chronicle",
          dotDark: "#e879f9",
          dotLight: "#a21caf",
          kicker: "TAB 6 · CITATION LOCATOR GRAMMAR · %% WORD COMMENTS · STUDY CHRONICLE (L3.5)",
          badge: "L2 → L3.5 → L4 DAG",
          title: "Citation Grammar, Word Comment Syntax, Sandboxes & Study Chronicle (L3.5)",
          summary: "Quick reference for inline citation formats, `%% ... %%` Word margin comment round-trips, reversible demo sandboxes, and `L3.5` Study Chronicle lineage.",
          diagram: {
            archetype: "four-step-flow",
            tone: "fuchsia",
            header: "CITATION LOCATOR SYNTAX · %% MARGIN COMMENTS · SANDBOXES · STUDY CHRONICLE L3.5",
            stages: [
              { kicker: "PANDOC / BBT", title: "[@citekey, p. 14]", line1: "Multi-cite: [@a2025;", line2: "@b2026, pp. 14–16]", pill: "CSL + BibTeX Ready", tone: "cyan" },
              { kicker: "APA & %% NOTE", title: "(@key) & %% Note %%", line1: "'as cited in' §8.6 +", line2: "%% -> word/comments.xml", pill: "2-Way .docx Comments", tone: "violet" },
              { kicker: "SANDBOXES", title: "Reversible Toggles", line1: "Demo <-> Clear Demo", line2: "Sample <-> Clear R&R", pill: "data.json Clean", tone: "copper" },
              { kicker: "CHRONICLE", title: "L3.5 Stage Ledger", line1: "Records sections, cards", line2: "& Readiness Score", pill: "Feeds L4 Ripple", tone: "emerald" },
            ],
            footerText: "Baseline data.json stays clean when toggling Demo / Sample R&R off after practicing!",
          },
          cards: [
            {
              step: 1,
              tag: "Citation Syntax",
              heading: "Pandoc, Better BibTeX, Parenthetical & Secondary (§8.6) Citations",
              tone: "cyan",
              bullets: [
                "Use `[@smith2026, p. 382]`, multi-cites `[@lim2026, p. 14; @dolese2026, pp. 8–9]`, narrative `@smith2026 [p. 382]`, parenthetical `(@smith2026, p. 382)`, or APA 7 §8.6 secondary citations `(Husserl, 1913, as cited in @zahavi2019, p. 44)`.",
                "All forms compile across `.docx`, `.tex`, `.qmd`, `.typ`, and `.md` while stripping internal `[[wikilinks]]` cleanly."
              ]
            },
            {
              step: 2,
              tag: "Word Comments",
              heading: "Bidirectional `%% ... %%` ↔ Word `word/comments.xml` Margin Notes",
              tone: "violet",
              bullets: [
                "Wrap editorial reminders in `%% Verify sample size on p. 14 %%` inside section prose (or fill `Margin Comment` in Quote Inspector) to emit native Word/LibreOffice margin comments on `.docx` export — and re-import advisor replies via **`Import .docx`**."
              ]
            },
            {
              step: 3,
              tag: "Safe Demos",
              heading: "Zero-Mess Reversible Demo, Sample R&R & Wrong-File Guards",
              tone: "copper",
              bullets: [
                "Click **`🧪 Load Synthetic Demo`** or **`Create Living Micro-Study`** below to practice end-to-end, then click **`Clear Demo`** / **`Clear Sample R&R`** when ready.",
                "Built-in `.docx` wrong-file guards detect if a `.qdpx`, Share Kit `.zip`, `.pdf`, or `.md` file is picked by mistake and point you to the exact companion dialog."
              ]
            },
            {
              step: 4,
              tag: "Chronicle L3.5",
              heading: "Transitive Study Chronicle DAG (L2 → L3.5 → L4)",
              tone: "emerald",
              bullets: [
                "Recording an `L3.5` snapshot logs outline sections, woven card counts, R&R progress, and Epistemic Readiness into **Study Chronicle** and signals `L4` Citation Provenance whenever your compiled draft changes."
              ]
            }
          ],
          tip: "Pipeline Handoff: After compiling your `.md` or `.docx` in L3.5 Evidence Loom, open L4 Citation Provenance for final verbatim quote & retraction certification."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "citation-provenance",
    typeof __AA_STRIP_GUIDE_CITATION_PROVENANCE__ === "undefined"
      ? function () {
          return {
      id: "citation-provenance",
      stageId: "l4",
      pluginIdObsidian: "citation-provenance",
      pluginIdZotero: "zotero-citation-provenance@asstrole",
      title: "Citation Provenance — Pre-Submission Quote, .docx & Retraction Guide",
      subtitle: "Shared 3-way verification engine (provenance-core.js) across Obsidian and Zotero: 3-tier verbatim quote matching, printed page-offset inference, BAL▸ <= 5yr · Median · Preprints · 2nd-hand Reference Recency & Balance Telemetry Strip, 2-way ALL (N) findings toggle, 🔎 Chase in Sentinel & 📌 + Follow-Up handoffs, pure-JS .docx/.odt CSL auditing, Retraction Shield, and signed certificates.",
      methodsNote: "All direct quotations, printed page locators, in-text citations, reference entries, and DOI retraction statuses were audited locally against primary PDF text layers prior to submission.",
      tabs: [
        {
          id: "verbatim-cascade",
          aliases: ["anatomy", "overview", "quotes", "findings", "summary"],
          label: "1 · 3-Tier Verbatim Cascade",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 1 · 3-TIER SOURCE CASCADE · PRINTED PAGE-OFFSET INFERENCE · INLINE DIFFS",
          badge: "100% Local Verification",
          title: "Character-Exact Verbatim Quote Matching & Printed Page-Offset Inference",
          summary: "Verify every direct quotation in your thesis or article character-for-character against primary PDFs, Zotero full-text indexes, and synced annotations — with smart editorial tolerance.",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "MANUSCRIPT QUOTE → 3-TIER SOURCE CASCADE → PRINTED PAGE OFFSET → INLINE DIFF",
            stages: [
              { kicker: "DRAFT QUOTE", title: "Extract Quotes", line1: "Curly/straight/CJK,", line2: "blockquotes & [!tnt]", pill: "Math $...$ Masked", tone: "amber" },
              { kicker: "3-TIER SOURCE", title: "PDF → Text → Notes", line1: "Headless PDFWorker /", line2: "PDF.js → Zotero :23119", pill: "Zero Reader Popups", tone: "cyan" },
              { kicker: "PAGE OFFSET", title: "Printed vs. PDF #", line1: "Maps journal p. 6727", line2: "to PDF page 5 cleanly", pill: "[sic] & … Tolerant", tone: "violet" },
              { kicker: "INLINE DIFF", title: "[-Draft-]{+Source+}", line1: "Pinpoints exact word", line2: "or punctuation drift", pill: "0–100 Integrity", tone: "emerald" },
            ],
            footerText: "Silent headless extraction in Zotero & Obsidian verifies 50+ cited PDFs without popping open Reader tabs!",
          },
          cards: [
            {
              step: 1,
              tag: "Quote Scanner",
              heading: "Unicode, CJK, Multi-Particle Surname & Math-Safe Parser",
              tone: "amber",
              bullets: [
                "Extracts inline quotes, Markdown blockquotes, Note-Taker `[!tnt-1..9]` callouts, and Constellation Dialectical Pair `[!quote]` blocks.",
                "Masks `$...$` LaTeX math, handles multi-particle surnames (`van der Berg`), non-NFD diacritics (`Østergaard`, `Łukasiewicz`, `Weiß`), and CJK corner quotes."
              ]
            },
            {
              step: 2,
              tag: "3-Tier Cascade",
              heading: "PDF Text Layer → Full-Text Cache → Synced Annotations",
              tone: "cyan",
              bullets: [
                "Matches against local Vault/Zotero PDFs first (via silent headless `PDFWorker` in Zotero or PDF.js / Zotero Desk in Obsidian), falling back to Zotero fulltext and verified annotations."
              ]
            },
            {
              step: 3,
              tag: "Page Offsets",
              heading: "Automatic Printed Journal Page-Offset Inference",
              tone: "violet",
              bullets: [
                "Infers header/running-foot page offsets so citing journal page `p. 382` on a 20-page PDF (`PDF page 4`) verifies as **Exact Page Match** instead of a false mismatch."
              ]
            },
            {
              step: 4,
              tag: "Smart Tolerance",
              heading: "Scholarly Ellipses (…), [Editorial Brackets] & Inline Diffs",
              tone: "emerald",
              bullets: [
                "Honors standard APA/Chicago `[sic]`, `[capitalization]` brackets, hyphenated line-wrap joins, and `...` ellipses — while highlighting real transcription errors with `[-yours-]{+source+}` diffs."
              ]
            }
          ],
          tip: "New user? Click 'Try Demo Audit' below to inspect 5 synthetic citations (exact verbatim, minor variance diff, wrong page, unverified quote, and retracted DOI) with zero changes to your files."
        },
        {
          id: "docx-formats",
          aliases: ["docx", "notes", "draft", "odt"],
          label: "2 · Word (.docx) & Multi-Format",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 2 · PURE-JS .DOCX & .ODT DEFLATE PARSER · LIVE ZOTERO CSL_CITATION FIELDS",
          badge: "Desktop & Mobile Ready",
          title: "Auditing Word (.docx), LibreOffice (.odt) & Markdown Drafts Directly",
          summary: "Audit your final submission `.docx` or `.odt` file directly in pure JavaScript — extracting embedded Zotero `CSL_CITATION` JSON fields and LibreOffice `ReferenceMarks` without opening Word.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "MARKDOWN (.MD) + WORD (.DOCX CSL_CITATION) + LIBREOFFICE (.ODT) + APA §8.6 SHIELD",
            stages: [
              { kicker: "WORD .DOCX", title: "OOXML CSL Fields", line1: "Parses ZOTERO_ITEM", line2: "CSL_CITATION JSON", pill: "Pure-JS DEFLATE", tone: "cyan" },
              { kicker: "WRITER .ODT", title: "ReferenceMarks", line1: "Extracts content.xml", line2: "Zotero / BBT fields", pill: "LibreOffice Native", tone: "violet" },
              { kicker: "MARKDOWN", title: "Pandoc & APA 7", line1: "[@key, p. 14] and", line2: "(Author, 2026, p. 14)", pill: "Folder References.md", tone: "emerald" },
              { kicker: "APA 7 §8.6", title: "'as cited in' Guard", line1: "Recognizes secondary", line2: "sources automatically", pill: "Zero False Orphans", tone: "amber" },
            ],
            footerText: "Right-click any .docx or .odt in Obsidian File Explorer (or click Paste Draft / File… in Zotero) to audit!",
          },
          cards: [
            {
              step: 1,
              tag: "Word (.docx)",
              heading: "Direct Zotero Word Plugin CSL_CITATION Extraction",
              tone: "cyan",
              bullets: [
                "Unzips `.docx` `word/document.xml` & footnotes in pure JS, parsing embedded Zotero `CSL_CITATION` JSON blobs (`uris`, `itemData`, `locator`, `prefix`/`suffix`) alongside surrounding quoted sentences."
              ]
            },
            {
              step: 2,
              tag: "Writer (.odt)",
              heading: "LibreOffice Writer (.odt) ReferenceMark Support",
              tone: "violet",
              bullets: [
                "Reads `content.xml` inside `.odt` manuscripts to verify Zotero LibreOffice `ZOTERO_ITEM` fields with identical quote and page-locator rigor."
              ]
            },
            {
              step: 3,
              tag: "Markdown & Pool",
              heading: "Pandoc [@citekey], Parenthetical (@citekey) & Folder Pools",
              tone: "emerald",
              bullets: [
                "Audits single Markdown notes or entire multi-chapter folders (automatically pooling shared `References.md` bibliographies across chapter files)."
              ]
            },
            {
              step: 4,
              tag: "APA §8.6",
              heading: "Secondary Citation ('as cited in') Intelligence",
              tone: "amber",
              bullets: [
                "Correctly attributes `(Vygotsky, 1978, as cited in @cole2024, p. 19)` to `@cole2024` so primary historical works cited indirectly are never marked as missing bibliography entries."
              ]
            }
          ],
          tip: "Friendly wrong-file guards detect if you accidentally pick a `.qdpx` archive or `.pdf` instead of a `.docx`/`.odt`/`.md` draft and point you to the exact companion tool."
        },
        {
          id: "badges-quickfix",
          aliases: ["recipes", "syntax", "badges", "gutter", "quickfix"],
          label: "3 · Badges, Quick-Fix & Gutter",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 3 · 7 DIAGNOSTIC VERDICTS · 1-CLICK SURGICAL PAGE QUICK-FIX · AMBIENT GUTTER",
          badge: "Split ⇅ Zotero Desk",
          title: "Reading Audit Verdicts, 1-Click Page Quick-Fix & Ambient Editor Gutter",
          summary: "Filter findings by severity, repair off-by-one page typos in 1 surgical click, and enable quiet ambient margin telemetry while drafting in Obsidian.",
          diagram: {
            archetype: "diff-and-sankey",
            tone: "emerald",
            header: "DIAGNOSTIC VERDICTS · 1-CLICK SURGICAL PAGE QUICK-FIX · AMBIENT EDITOR GUTTER",
            diffTitle: "1. Wrong-Page 1-Click Quick-Fix",
            beforeText: "\"...quote...\" [@lim2026, p. 12]",
            afterText: "\"...quote...\" [@lim2026, p. 14]",
            diffFoot1: "Quote found verbatim on p. 14 —",
            diffFoot2: "1 click updates locator surgically!",
            midTitle: "2. Integrity Score Climb",
            sLeft1: "80/100",
            sLeft2: "QuickFix",
            sMid: "Re-Scan",
            sRight: "100/100",
            midFoot1: "Updates only the exact locator span;",
            midFoot2: "surrounding draft prose untouched",
            topRightTitle: "3. 7 Diagnostic Verdicts",
            topRightCode: "Exact · Variance · Wrong Page · No p.#",
            topRightSub: "+ Unverified · Missing/Orphan · Retract",
            botRightTitle: "4. Ambient Gutter & Split Jump",
            botRightCode: "Emerald/Amber/Red Dots + Split ⇅",
            botRightSub: "Opens exact PDF page beside editor",
          },
          cards: [
            {
              step: 1,
              tag: "8-Lamp & BAL▸",
              heading: "2-Deck Command Bezel, `BAL▸` Telemetry Strip, `ALL (N)` Toggle & 8-Lamp Annunciator",
              tone: "amber",
              bullets: [
                "The recessed 2-Deck Command Bezel pairs a Forensic Chronometer + 10-Segment Integrity Meter with an interactive **`4×2` 8-Lamp LED Annunciator** (`EXACT`, `VARIANCE`, `PAGE #`, `UNVERIF`, `MISS REF`, `ORPHAN`, `NO SRC`, `SHIELD`), a 2-way **`ALL (N)`** findings-hide/show toggle, and the **`BAL▸ <= 5yr · Median · Preprints · 2nd-hand`** Reference Recency & Balance Telemetry Strip.",
                "In Zotero 7–11, the standalone Audit Window mirrors the **`BAL▸`** recency/preprint/secondary-citation balance strip alongside the **`3×2` 6-Lamp `Provenance Shield`** Item-Pane card."
              ]
            },
            {
              step: 2,
              tag: "Quick-Fix",
              heading: "1-Click Citation-Anchored `⚡ Fix → p. Y` Evidence Slips",
              tone: "emerald",
              bullets: [
                "When a verbatim quote is verified on printed page `14` instead of `12`, click **`⚡ Fix → p. 14`** on the Evidence Slip to surgically patch only that citation's locator (including `pp.` ranges and Chicago `: Y` locators) without altering surrounding prose."
              ]
            },
            {
              step: 3,
              tag: "Ambient Gutter",
              heading: "Quiet Real-Time Margin Dots & Hover Loupe (Obsidian)",
              tone: "cyan",
              bullets: [
                "Enable **Ambient Citation Gutter** in Settings to display subtle emerald/amber/crimson line indicators as you write, plus source quote previews on hover."
              ]
            },
            {
              step: 4,
              tag: "Split & Sentinel",
              heading: "`Split ⇅` PDF Verification, `🔎 Chase in Sentinel` & `📌 + Follow-Up`",
              tone: "violet",
              bullets: [
                "Click **Split ⇅** (or Dual-Open `[Open PDF | ⧉]`) on any finding card to open the cited PDF in **Zotero Desk** or Zotero Desktop Reader scrolled directly to the matched passage.",
                "On `MISS REF` or `NO SRC` findings, click **`🔎 Chase in Sentinel`** to resolve missing references in **Library Sentinel**'s 6-engine Citation Chaser, or click **`📌 + Follow-Up`** to enqueue paywalled/missing-PDF works directly into the persistent `📌 Follow-Up` & University Proxy Queue."
              ]
            }
          ],
          tip: "Filter the findings bar to 'No Page #' right before committee submission — APA 7 §8.25 requires a page/paragraph locator on every direct quotation!"
        },
        {
          id: "retraction-loop",
          aliases: ["shield", "retractions", "doi-confirm"],
          label: "4 · Retraction Shield & tct_audit",
          dotDark: "#f87171",
          dotLight: "#b91c1c",
          kicker: "TAB 4 · OFFLINE ZOTERO RETRACTIONS + CONFIRMED DOI CHECK · TCT_AUDIT CLOSED LOOP",
          badge: "Zero Silent HTTP Calls",
          title: "Retraction Shield & Closing the Loop With Layer 3 Reviewer #2",
          summary: "Screen every cited work for retractions or expressions of concern — offline first via Zotero, then via confirmed bare-DOI checks — and stamp `tct_audit` frontmatter for downstream graphs.",
          diagram: {
            archetype: "four-step-flow",
            tone: "red",
            header: "OFFLINE ZOTERO.RETRACTIONS → CONFIRMED BARE-DOI CHECK → TCT_AUDIT → L3 REVIEWER #2",
            stages: [
              { kicker: "TIER 1 ($0)", title: "Offline Zotero Check", line1: "Reads local Zotero", line2: "Retraction Watch DB", pill: "0 Network Calls", tone: "emerald" },
              { kicker: "TIER 2 (OPT-IN)", title: "Confirmed Bare DOIs", line1: "Asks permission before", line2: "Crossref / OpenAlex", pill: "Zero Prose Sent", tone: "amber" },
              { kicker: "STAMP NOTE", title: "Save Audit Stamp", line1: "Writes tct_audit,", line2: "score & ISO date YAML", pill: "BOM-Safe YAML", tone: "violet" },
              { kicker: "CLOSED LOOP", title: "Feeds L3 & L3.5", line1: "Updates Constellation", line2: "Reviewer #2 Metric #7", pill: "Chronicle L4", tone: "cyan" },
            ],
            footerText: "Confirmed online retraction checks transmit bare DOI strings ONLY — never draft text or filenames.",
          },
          cards: [
            {
              step: 1,
              tag: "Offline First",
              heading: "Instant Local Zotero Retraction Database Screening",
              tone: "emerald",
              bullets: [
                "Automatically checks local `Zotero.Retractions` flags and `Library Sentinel` superseded-preprint tags with zero external network traffic."
              ]
            },
            {
              step: 2,
              tag: "Confirmed DOI",
              heading: "Privacy-Strict Opt-In Crossref & OpenAlex Shield",
              tone: "amber",
              bullets: [
                "Clicking **Check Retractions** prompts for explicit confirmation before querying Crossref / OpenAlex using **bare DOIs only** (cached in `shieldCache` for the session)."
              ]
            },
            {
              step: 3,
              tag: "Audit Stamp",
              heading: "1-Click 'Save Audit Stamp' Frontmatter Summary",
              tone: "violet",
              bullets: [
                "Stamps `tct_audit: pass|warn|fail`, `tct_audit_score: 0..100`, and `tct_audit_date` into note YAML frontmatter with a confirmation toast."
              ]
            },
            {
              step: 4,
              tag: "Suite Loop",
              heading: "Feeds Constellation Reviewer #2 & Evidence Loom Gate",
              tone: "cyan",
              bullets: [
                "**Taxonomy Constellation** (`L3`) reads `tct_audit` in Reviewer #2 Metric #7, and **Evidence Loom** (`L3.5`) consumes it in the Pre-Submission Gate."
              ]
            }
          ],
          tip: "In Zotero 7–11, the docked Provenance Shield Item-Pane card also lets you check any selected library item's citation & retraction status in one glance."
        },
        {
          id: "certificates-print",
          aliases: ["certificate", "certificates", "export", "print"],
          label: "5 · Certificates, Print & L4",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 5 · SIGNED PROVENANCE CERTIFICATES (.MD / HTML / .CSV / NOTE) · @MEDIA PRINT",
          badge: "1-Click Share Kit Staging",
          title: "Exporting Signed Provenance Certificates, White-Paper Print & Chronicle L4",
          summary: "Generate archival audit certificates in 4 formats — including print-hardened standalone HTML and formula-safe CSV — and stage them directly into your Colleague Share Kit.",
          diagram: {
            archetype: "five-deck",
            tone: "violet",
            header: "4 PROVENANCE CERTIFICATE FORMATS + SHARE KIT (/PROVENANCE AUDITS/) + L4 CHRONICLE",
            columns: [
              { badge: "HTML CERT", title: "Print-Ready HTML", line1: "Dark/Light toggle +", line2: "@media print white", foot: "AA Print Contrast", tone: "amber" },
              { badge: ".MD CERT", title: "Vault Markdown", line1: "Saved in Provenance", line2: "Audits/ w/ diffs", foot: "+ Share Kit Btn", tone: "violet" },
              { badge: ".CSV LOG", title: "Formula-Safe CSV", line1: "Neutralizes =,+,-,@", line2: "spreadsheet injection", foot: "IRB / Journal Audit", tone: "emerald" },
              { badge: "ZOTERO NOTE", title: "Child Audit Note", line1: "Attaches HTML report", line2: "to parent Zotero item", foot: "Theme-Safe Diffs", tone: "cyan" },
              { badge: "CHRONICLE", title: "L4 Stage Ledger", line1: "Logs Integrity Score", line2: "0–100 & cohort keys", foot: "L3.5→L4 Ripple", tone: "indigo" },
            ],
            footerText: "HTML Provenance Certificates automatically switch to crisp Light Bento & high-contrast ink when printed!",
          },
          cards: [
            {
              step: 1,
              tag: "HTML & Print",
              heading: "Standalone HTML Certificate With White-Paper @media print",
              tone: "amber",
              bullets: [
                "Includes an interactive `Dark / Light Paper` toggle and `@media print` specificity rules that automatically render the white Light-Mode Bento logo and `≥ 4.5:1` AA emerald/amber/crimson ink on printed paper or PDFs."
              ]
            },
            {
              step: 2,
              tag: "Markdown & CSV",
              heading: "Vault Markdown Certificates & Injection-Safe CSV",
              tone: "emerald",
              bullets: [
                "Saves detailed `.md` audit reports into `Provenance Audits/` and exports RFC-4180 `.csv` ledgers with spreadsheet-formula escaping."
              ]
            },
            {
              step: 3,
              tag: "Share Kit",
              heading: "1-Click '🎁 + Share Kit' Certificate Bundling",
              tone: "violet",
              bullets: [
                "Stage signed Provenance Certificates straight into Command Center's Share Kit Cart so co-authors or dissertation advisors can verify 100% quote & page integrity alongside your manuscript."
              ]
            },
            {
              step: 4,
              tag: "Chronicle L4",
              heading: "Study Chronicle (L4) Integrity Telemetry",
              tone: "cyan",
              bullets: [
                "Records your `0–100` Integrity Score, verified quote totals, and retraction status into **Study Chronicle (`L4`)**."
              ]
            }
          ],
          tip: "Include your 100/100 Provenance Certificate inside a Share Kit .zip whenever submitting dissertation chapters to your chair or co-authors."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "atelier-organon",
    typeof __AA_STRIP_GUIDE_ATELIER_ORGANON__ === "undefined"
      ? function () {
          return {
      id: "atelier-organon",
      stageId: "l5-ai",
      pluginIdObsidian: "atelier-organon",
      pluginIdZotero: "zotero-atelier-organon@asstrole",
      title: "Atelier Organon — AI Workbench & Blueprint Studio Guide",
      subtitle: "Shared 2-way orchestration engine (organon-core.js + blueprint-core.js) across Obsidian and Zotero: 9 HTTP APIs, local Ollama, 5 Desktop CLIs, 2-Phase routing, Visual Blueprints, fail-closed IRB Shield, and Diff-Before-Apply.",
      methodsNote: "AI-assisted literature exploration and template synthesis were executed under human-in-the-loop diff review with fail-closed local participant pseudonymization and protected researcher-authored note zones.",
      tabs: [
        {
          id: "routing-engines",
          aliases: ["anatomy", "overview"],
          label: "1 · 9 APIs, 5 CLIs & 2-Phase",
          dotDark: "#818cf8",
          dotLight: "#4338ca",
          kicker: "TAB 1 · 9 HTTP PROVIDERS · LOCAL OLLAMA/LM STUDIO · 5 DESKTOP CLIS · 2-PHASE ORCHESTRATE",
          badge: "$0.00 Offline Demo Included",
          title: "Multi-Engine Cloud, Local & CLI Routing With 2-Phase Orchestration",
          summary: "Connect your own API keys, 100% local Ollama / LM Studio models, or Desktop CLI agents (`agy`, `claude`, `gemini`, `codex`) — with dual-tier `Fast` / `Frontier` / `Auto` / `2-Phase` routing.",
          diagram: {
            archetype: "five-deck",
            tone: "indigo",
            header: "MULTI-PROVIDER & CLI ROUTER (SHARED ORGANON-CORE.JS ACROSS OBSIDIAN & ZOTERO)",
            columns: [
              { badge: "CLOUD APIS", title: "7 BYOK Providers", line1: "Gemini · Anthropic", line2: "OpenAI · OpenRouter…", foot: "SecretStorage Safe", tone: "indigo" },
              { badge: "LOCAL $0", title: "Ollama / LM Studio", line1: "Auto /api/tags model", line2: "discovery on loopback", foot: "100% On-Device", tone: "emerald" },
              { badge: "5 CLIS", title: "Desktop Agents", line1: "agy · claude · gemini", line2: "codex · custom CLI", foot: "Flatpak --env-fd", tone: "cyan" },
              { badge: "AUTO TIER", title: "Fast vs. Frontier", line1: "Routes quick lookups", line2: "vs. deep synthesis", foot: "Quota-Friendly", tone: "violet" },
              { badge: "2-PHASE", title: "Plan → Extract", line1: "Frontier architects;", line2: "Fast model executes", foot: "Compressed Handoff", tone: "amber" },
            ],
            footerText: "Zero API keys configured? Click 'Try Offline Demo ($0.00)' below to test Fast vs. Frontier threads instantly!",
          },
          cards: [
            {
              step: 1,
              tag: "9 HTTP APIs",
              heading: "Cloud BYOK & 100% Local Ollama / LM Studio",
              tone: "indigo",
              bullets: [
                "Supports **Gemini**, **Anthropic Claude**, **OpenAI**, **OpenRouter**, **Groq**, **DeepSeek**, **Custom OpenAI-Compatible**, plus local **Ollama** (with live `/api/tags` discovery) and **LM Studio**."
              ]
            },
            {
              step: 2,
              tag: "5 CLI Runners",
              heading: "Desktop CLI Runners With Flatpak & Secret Hygiene",
              tone: "cyan",
              bullets: [
                "On Desktop (Obsidian & Zotero), invoke `cli-agy` (with ANSI-stripped `usage` quota parsing), `cli-claude`, `cli-gemini`, `cli-codex`, or `cli-custom`.",
                "Passes secrets securely via `--env-fd` under Flatpak (`flatpak-spawn --host`) and cleans up subprocesses on shutdown."
              ]
            },
            {
              step: 3,
              tag: "Dual-Tier",
              heading: "Fast Tier, Frontier Tier & Auto Heuristic Routing",
              tone: "violet",
              bullets: [
                "Assign a lightweight model to **Fast** (definitions, tag suggestions, quick formatting) and a reasoning model to **Frontier** (dialectical synthesis, methodology critique), or let **Auto** classify each prompt."
              ]
            },
            {
              step: 4,
              tag: "2-Phase",
              heading: "2-Phase Orchestrate (Compressed Cross-Engine Handoff)",
              tone: "amber",
              bullets: [
                "Arms a two-stage pipeline combining fast grounded extraction with frontier synthesis over a compressed, token-efficient context handoff."
              ]
            }
          ],
          tip: "All API keys and optional GitHub PATs live strictly inside OS/Obsidian SecretStorage or Zotero LoginManager — never exported in data.json or Share Kits."
        },
        {
          id: "grounding-irb",
          label: "2 · @ Grounding & IRB Shield",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 2 · @NOTE / @FOLDER / ZOTERO SELECTION GROUNDING · FAIL-CLOSED IRB EGRESS SHIELD",
          badge: "cachedRead + Linked-URL Safe",
          title: "Grounding Responses in Real Vault Notes, Zotero PDFs & IRB Shield",
          summary: "Pin exact vault notes, folders, `AGENTS.md` rules, or Zotero PDF annotations/fulltext into context — automatically scrubbed through your local IRB Pseudonym Shield before egress.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "@VAULT & ZOTERO PDF GROUNDING → SUITE TELEMETRY → FAIL-CLOSED IRB SHIELD → ENGINE",
            stages: [
              { kicker: "OBSIDIAN @", title: "@note · @folder", line1: "Fast vault.cachedRead", line2: "+ active selection", pill: "AGENTS.md Rules", tone: "cyan" },
              { kicker: "ZOTERO", title: "Items & Collections", line1: "PDF fulltext, 9-slot", line2: "highlights & notes", pill: "zotero:// Page Links", tone: "violet" },
              { kicker: "SUITE STATE", title: "Palette & Objectives", line1: "Injects active 9-slot", line2: "labels & L2 lenses", pill: "Zero Idle Overhead", tone: "indigo" },
              { kicker: "IRB SHIELD", title: "Fail-Closed Scrub", line1: "Scrubs prompt, history", line2: "& 2-Phase handoffs", pill: "Cloud & CLI Guarded", tone: "emerald" },
            ],
            footerText: "Linked-URL Zotero attachments are safely skipped on getAnnotations() so grounding never crashes on web snapshots.",
          },
          cards: [
            {
              step: 1,
              tag: "@ & Bezel",
              heading: "Command Bezel (`.ao-cmd-bezel`), `MODEL`/`CONTEXT` Drawers & Zotero Card",
              tone: "cyan",
              bullets: [
                "Obsidian Organon's external recessed command bezel houses **Blueprint Studio** + 5 tactile `22×22px` keys (including the violet **Present (`gift`) Colleague Share Kit** button with fail-closed IRB scrubbing) above collapsible `MODEL` (`PLAN`/`WRITE`) & `CONTEXT` (`~N tok`) drawers.",
                "Type `@` in the composer to ground vault notes, folders, selections, and `AGENTS.md` via fast `vault.cachedRead`; Zotero Organon mirrors this with a `48×30` Bento + `L5 ORGANON` micro-pill + Row-2 `L0→L4` dock."
              ]
            },
            {
              step: 2,
              tag: "Zotero Context",
              heading: "Source-Grounded Zotero Items, PDFs & Annotations",
              tone: "violet",
              bullets: [
                "In Zotero (`Tools → Atelier Organon` or Item-Pane card), select items or a collection to ground synthesis in PDF full text, color-coded annotations, and child notes — generating clickable `zotero://open-pdf/` page links."
              ]
            },
            {
              step: 3,
              tag: "Suite Aware",
              heading: "Automatic 9-Slot Palette & Research Objective Context",
              tone: "indigo",
              bullets: [
                "Optionally grounds your active 9-slot taxonomy definitions and armed **Taxonomy Triage** Research Objectives so AI responses speak your exact study vocabulary."
              ]
            },
            {
              step: 4,
              tag: "IRB Egress",
              heading: "Fail-Closed IRB Pseudonym Shield Across Turns & CLIs",
              tone: "emerald",
              bullets: [
                "Scrubs outgoing prompts, attached note contexts, multi-turn `turnHistory`, and 2-Phase handoffs against `_IRB_Key_Local_Only/pseudonyms.json` across all cloud HTTP providers and CLI runners."
              ]
            }
          ],
          tip: "Suite Doctor's 3.5 KB troubleshooting KB is injected ONLY when Suite Doctor (F4) or /troubleshoot is invoked — burning zero extra tokens during normal research."
        },
        {
          id: "blueprints",
          aliases: ["recipes"],
          label: "3 · Visual Blueprint Studio",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · AO-BLUEPRINT-PACK-V1 · 7 DRAG-AND-DROP BLOCKS · /SLASH PIPELINES",
          badge: "10 Obsidian + 6 Zotero Starters",
          title: "Building Reusable /Slash Pipelines in Visual Blueprint Studio",
          summary: "Assemble structured scholarly workflows from 7 visual building blocks with `{{variables}}`, live Markdown preview, and Zero-Ghost-Link checks — zero Nunjucks or raw template code required.",
          diagram: {
            archetype: "four-step-flow",
            tone: "violet",
            header: "STARTER PACKS / .MD IMPORT → 7 VISUAL BLOCKS → {{VARIABLES}} → /SLASH EXECUTION",
            stages: [
              { kicker: "STARTERS", title: "Curated Packs", line1: "/literature-brief,", line2: "/extract-methods…", pill: "Import .md or JSON", tone: "indigo" },
              { kicker: "7 BLOCKS", title: "Drag & Reorder (⠿)", line1: "Frontmatter · Table ·", line2: "Entry Card · Protected", pill: "ao-blueprint-pack-v1", tone: "violet" },
              { kicker: "{{VARS}}", title: "Live Compiler", line1: "Auto-detects {{topic}}", line2: "& previews Markdown", pill: "Ghost-Link Auditor", tone: "cyan" },
              { kicker: "SHARE & SYNC", title: "Fleet & Share Kit", line1: "Sync across vaults or", line2: "stage + Share Kit", pill: "Obsidian + Zotero", tone: "emerald" },
            ],
            footerText: "Type '/' in the Workbench prompt box to invoke any starter or custom Blueprint pipeline in 1 keystroke!",
          },
          cards: [
            {
              step: 1,
              tag: "/Slash Packs",
              heading: "10 Obsidian & 6 Zotero-Native Starter Blueprints",
              tone: "indigo",
              bullets: [
                "Type `/` in the composer to run `/literature-brief`, `/seminar-critique`, `/explain-paper`, `/extract-methods`, `/draft-annotated-bib`, or `/suggest-tags`."
              ]
            },
            {
              step: 2,
              tag: "7 Block Types",
              heading: "Visual Drag-and-Drop Markdown & Rubric Builder",
              tone: "violet",
              bullets: [
                "Combine **Frontmatter**, **Pill Cloud**, **Summary Table**, **Entry Card**, **Cross-Ref Strip**, **Protected Notes** (`AO_USER`), and **Freeform** blocks in **Blueprint Studio** (click `?` inside Blueprint Studio for its dedicated 4-tab block guide!)."
              ]
            },
            {
              step: 3,
              tag: "{{Variables}}",
              heading: "Dynamic {{variable}} Inputs & Zero-Ghost-Link Audit",
              tone: "cyan",
              bullets: [
                "Any `{{placeholder}}` automatically generates a clean input field and live compiled prompt/Markdown preview while checking `[[wikilinks]]` against existing vault files."
              ]
            },
            {
              step: 4,
              tag: "Portability",
              heading: "Import Vault Templates, Export Packs & Fleet Sync",
              tone: "emerald",
              bullets: [
                "Import existing `.md` templates or `_AI_Context/Chat_Commands.json` (strictly read-only), export `ao-blueprint-pack-v1` JSON packs (hardened against wrong-file/binary drops), and sync across vaults via **Vault Fleet Sync**."
              ]
            }
          ],
          tip: "Click 'Open Blueprint Studio' in the footer below to test dragging the 7 visual blocks or loading a Starter Pack."
        },
        {
          id: "guarded-write",
          label: "4 · Diff-Before-Apply & AO_USER",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 4 · PLAN VS. WRITE MODE · LINE-BY-LINE DIFF GUARD · <!-- AO_USER_START/END -->",
          badge: "Protected Folders Enforced",
          title: "Guarded Write Mode, Unified Diff Cards & Protected Human Prose",
          summary: "Atelier Organon never mutates vault notes or Zotero items silently: `Plan` mode is 100% read-only, and `Write` mode requires explicit diff approval while preserving `AO_USER` prose.",
          diagram: {
            archetype: "surgical-sync-zones",
            tone: "emerald",
            header: "GUARDED WRITE SAFETY: PROTECTED FOLDERS + UNIFIED DIFF PREVIEW + AO_USER ZONES",
            fenceStart: "<!-- AO_USER_START -->",
            fenceEnd: "<!-- AO_USER_END -->",
            leftTitle: "1. Plan vs. Write Gate",
            proseTitle: "2. Unified Line-by-Line Diff Card (Approve / Reject)",
            zoneTitle: "3. Researcher Prose Inside AO_USER Fences (Locked)",
            rightTitle: "4. Ghost-Link & Zotero",
          },
          cards: [
            {
              step: 1,
              tag: "Plan vs. Write",
              heading: "Read-Only Plan Mode by Default",
              tone: "cyan",
              bullets: [
                "**Plan Mode** guarantees zero file writes.",
                "Even in **Write Mode**, Protected Folders (e.g., `_IRB_Key_Local_Only/`, dissertation baselines) and `..` path-traversal checks block unauthorized targets."
              ]
            },
            {
              step: 2,
              tag: "Diff Preview",
              heading: "Interactive Line-by-Line Unified Diff Before Apply",
              tone: "violet",
              bullets: [
                "Every proposed note creation or edit renders an interactive `-/+` diff card — nothing touches disk until you inspect and click **Apply**."
              ]
            },
            {
              step: 3,
              tag: "AO_USER Fence",
              heading: "Immutable <!-- AO_USER_START ... AO_USER_END --> Blocks",
              tone: "emerald",
              bullets: [
                "`applyWriteActionToText` enforces strict interior-edit and `$`-replacement protection so human notes inside `<!-- AO_USER_START --> ... <!-- AO_USER_END -->` are preserved 100% verbatim across AI refreshes."
              ]
            },
            {
              step: 4,
              tag: "Zotero Notes",
              heading: "Non-Destructive Zotero Child-Note Write-Back",
              tone: "amber",
              bullets: [
                "In Zotero Organon, saving an AI synthesis creates a fresh tagged Zotero child note with sanitized HTML and clickable `zotero://` links — never overwriting existing notes or annotations."
              ]
            }
          ],
          tip: "Include a 'Protected Notes' block in your Visual Blueprints so every generated note comes pre-equipped with an <!-- AO_USER_START/END --> sanctuary for your own writing."
        },
        {
          id: "doctor-mcp-chronicle",
          aliases: ["syntax", "shortcuts", "doctor"],
          label: "5 · Suite Doctor (F4), Audio & MCP",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 5 · ORGANON SUITE DOCTOR (F4) · CLICK-TO-PRONOUNCE (🔊) · 35-TOOL PYTHON MCP",
          badge: "L5 Chronicle + Share Kit",
          title: "Suite Doctor (F4), Heading Pronunciation (🔊), Chronicle L5 & Python MCP",
          summary: "Press `F4` anywhere in the 17 UI plugins for privacy-veiled troubleshooting & Capture Cart reporting, enable heading `🔊` pronunciation, or connect external CLI agents via `aporia-atelier-mcp` (`35` tools · `8` resources · `6` prompts).",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "F4 SUITE DOCTOR + CAPTURE CART · HEADING AUDIO (🔊) · L5 CHRONICLE · 35-TOOL MCP",
            stages: [
              { kicker: "PRESS F4", title: "Suite Doctor + Cart", line1: "$0 triage, Blur Veil,", line2: "Smart Black-out & Git", pill: "18-Repo Component Pick", tone: "emerald" },
              { kicker: "AUDIO (🔊)", title: "Heading Pronounce", line1: "Strips POS/phonetics", line2: "for clean headwords", pill: "Popout-Window Safe", tone: "fuchsia" },
              { kicker: "THREADS", title: "_Organon_Threads/", line1: "Saves .md threads +", line2: "1-click + Share Kit", pill: "Chronicle L5 Recorded", tone: "indigo" },
              { kicker: "PYTHON MCP", title: "aporia-atelier-mcp", line1: "35 tools · 8 resources", line2: "6 prompts · 0 pip deps", pill: "Fail-Closed IRB Scrub", tone: "violet" },
            ],
            footerText: "Click the emerald Stethoscope icon (or press F4) on any plugin window to open Organon Suite Doctor!",
          },
          cards: [
            {
              step: 1,
              tag: "F4 Doctor",
              heading: "Organon Suite Doctor (F4) & Capture Cart v2 (0/12)",
              tone: "emerald",
              bullets: [
                "Press `F4` or click the Stethoscope / `[🛒]` buttons on any workspace for `$0.00` offline diagnostics, `160+`/`110+`-selector Privacy Blur Veil screen snaps, explicit **`⚠️ Unredacted`** warning pills, batch **`✨ Smart Black-out (N)`**, `⊞ 2-Col` Grid, `▲/▼` step reorder, and zero-login GitHub reporting."
              ]
            },
            {
              step: 2,
              tag: "Pronounce (🔊)",
              heading: "Opt-In Heading Click-to-Pronounce",
              tone: "fuchsia",
              bullets: [
                "Enable heading `🔊` icons in Obsidian Organon Settings to pronounce vocabulary or concept note headings cleanly (stripping phonetic/POS glosses automatically)."
              ]
            },
            {
              step: 3,
              tag: "Chronicle L5",
              heading: "Saved Markdown Threads & Study Chronicle (L5)",
              tone: "indigo",
              bullets: [
                "Serialize conversations as clean Markdown in `_Organon_Threads/`, stage threads or Blueprint Packs to the **Colleague Share Kit** (`+ Share Kit`), and record `L5` snapshots in **Study Chronicle**."
              ]
            },
            {
              step: 4,
              tag: "35-Tool MCP",
              heading: "External Agent Bridge: aporia-atelier-mcp (`35` Tools · `8` Resources)",
              tone: "violet",
              bullets: [
                "Expose your local Zotero (`:23119` + read-only `zotero.sqlite` fallback), 350k NotebookLM compiler, 9-slot segments, `get_study_chronicle`, **`get_discovery_session`**, and **`get_followup_queue`** safely to Claude Desktop, Gemini CLI, Codex, Cursor, or Antigravity."
              ]
            }
          ],
          tip: "Want to inspect how aporia-atelier-mcp connects external agents? Click the 'L5 · WORKBENCH' stage pill in the header above and select 'L5 Fleet & MCP'!"
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "blueprint-studio",
    typeof __AA_STRIP_GUIDE_BLUEPRINT_STUDIO__ === "undefined"
      ? function () {
          return {
      id: "blueprint-studio",
      stageId: "l5-ai",
      pluginIdObsidian: "atelier-organon",
      pluginIdZotero: "zotero-atelier-organon@asstrole",
      title: "Blueprint Studio — Visual Prompt & Markdown Builder Guide",
      subtitle: "Build reusable /slash research pipelines visually using 7 structured blocks, {{variable}} placeholders, live Markdown/prompt previews, and Zero-Ghost-Link verification.",
      tabs: [
        {
          id: "workflow-starters",
          aliases: ["anatomy", "overview"],
          label: "1 · Studio Flow & Starters",
          dotDark: "#818cf8",
          dotLight: "#4338ca",
          kicker: "TAB 1 · 3 STARTER PACKS · + NEW / DUPLICATE · 1-CLICK WORKBENCH LAUNCH",
          badge: "Zero Template Syntax",
          title: "4-Step Visual Blueprint Authoring & Curated Starter Packs",
          summary: "Start from battle-tested scholarly Starter Packs (10 Obsidian + 6 Zotero blueprints), customize blocks visually, test sample inputs live, and load straight into the Workbench.",
          diagram: {
            archetype: "four-step-flow",
            tone: "indigo",
            header: "1. PICK STARTER / + NEW → 2. STACK BLOCKS (⠿) → 3. TEST {{VARS}} → 4. LOAD IN WORKBENCH",
            stages: [
              { kicker: "CHOOSE", title: "Starter or + New", line1: "10 Obsidian & 6 Zotero", line2: "scholarly /slash packs", pill: "Read-Only .md Import", tone: "indigo" },
              { kicker: "ASSEMBLE", title: "Drag 7 Block Chips", line1: "Reorder via ⠿ handle", line2: "or ↑ / ↓ arrow buttons", pill: "System Rubric + Schema", tone: "violet" },
              { kicker: "PREVIEW", title: "Test {{Variables}}", line1: "Live compiled Prompt", line2: "& Markdown output", pill: "Ghost-Link Check", tone: "cyan" },
              { kicker: "EXECUTE", title: "Load in Workbench →", line1: "Drops compiled /slash", line2: "into Organon composer", pill: "Diff-Before-Apply", tone: "emerald" },
            ],
            footerText: "Click 'Try Sample Blueprint' below to inspect a complete multi-block pipeline live in the builder.",
          },
          cards: [
            {
              step: 1,
              tag: "Starter Packs",
              heading: "Start From Curated Academic Blueprints",
              tone: "indigo",
              bullets: [
                "Browse Literature Synthesis, Qualitative Analysis, and Vault Architecture starter blueprints — each pre-configured with `/slash` triggers, tier hints (`Fast` vs. `Frontier`), and structured blocks."
              ]
            },
            {
              step: 2,
              tag: "Metadata",
              heading: "Slash Command (/cmd), Icon & Routing Tier",
              tone: "violet",
              bullets: [
                "Assign a memorable `/command-slug`, title, icon (use the built-in Icon Picker or OS shortcut `Ctrl+.` on Linux/Win), and preferred model tier."
              ]
            },
            {
              step: 3,
              tag: "Live Compiler",
              heading: "Dual Prompt & Target Markdown Structure Preview",
              tone: "cyan",
              bullets: [
                "Inspect both the exact **Compiled AI Prompt** and the **Expected Markdown Output Skeleton** side-by-side before spending a single token."
              ]
            },
            {
              step: 4,
              tag: "Launch",
              heading: "1-Click 'Load in Workbench →' & Guarded Execution",
              tone: "emerald",
              bullets: [
                "Click **Load in Workbench →** (or type `/your-slug` in Organon) to run the blueprint with full `@` grounding, IRB Shield scrubbing, and Diff-Before-Apply safety."
              ]
            }
          ],
          tip: "Every Blueprint you save becomes immediately available via '/' autocomplete inside the Atelier Organon prompt composer."
        },
        {
          id: "seven-blocks",
          label: "2 · All 7 Building Blocks",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 2 · COMPLETE VISUAL REFERENCE FOR ALL 7 AO-BLUEPRINT-PACK-V1 BUILDING BLOCKS",
          badge: "Drag Handle (⠿) Reordering",
          title: "Mastering the 7 Structured Markdown & Prompt Building Blocks",
          summary: "Mix and reorder any combination of the 7 typed blocks to enforce deterministic YAML frontmatter, comparison tables, concept cards, cross-references, and protected user zones.",
          diagram: {
            archetype: "five-deck",
            tone: "violet",
            header: "7 COMPOSABLE BUILDING BLOCKS (FRONTMATTER · PILLS · TABLE · CARD · XREF · AO_USER · FREE)",
            columns: [
              { badge: "1 · YAML", title: "Frontmatter", line1: "Typed properties,", line2: "tags & status keys", foot: ".base Compatible", tone: "cyan" },
              { badge: "2–3 · DATA", title: "Pills & Table", line1: "Key-concept pills +", line2: "typed Markdown table", foot: "Structured Columns", tone: "indigo" },
              { badge: "4 · CARD", title: "Entry Card", line1: "Callout / synthesis", line2: "card w/ citations", foot: "[p. X | @citekey]", tone: "violet" },
              { badge: "5 · XREF", title: "Cross-Ref Strip", line1: "Verified [[wikilink]]", line2: "& zotero:// anchors", foot: "Zero Ghost Links", tone: "amber" },
              { badge: "6–7 · SAFE", title: "Protected + Free", line1: "AO_USER sanctuary", line2: "+ custom instructions", foot: "Never Overwritten", tone: "emerald" },
            ],
            footerText: "Click any '+ Block' chip to append it to Active Blocks, then drag '⠿' or click '↑ / ↓' to reorder.",
          },
          cards: [
            {
              step: 1,
              tag: "YAML & Pills",
              heading: "1. Frontmatter & 2. Pill Cloud Blocks",
              tone: "cyan",
              bullets: [
                "**Frontmatter** enforces exact YAML keys (`tags`, `citekey`, `status`, `created`) compatible with Obsidian Properties and `.base` views.",
                "**Pill Cloud** formats scannable concept/keyword badge rows at the top of a synthesis note."
              ]
            },
            {
              step: 2,
              tag: "Table & Card",
              heading: "3. Summary Table & 4. Entry Card Blocks",
              tone: "violet",
              bullets: [
                "**Summary Table** defines exact column headers (e.g., `Author (Year) | Design | Sample N | Core Finding | Limitation`).",
                "**Entry Card** structures repeatable callout or heading sections with page-anchored evidence."
              ]
            },
            {
              step: 3,
              tag: "Cross-Refs",
              heading: "5. Cross-Reference Strip Block",
              tone: "amber",
              bullets: [
                "Constrains related-note `[[wikilinks]]` and `zotero://` links to verified vault files so models don't invent dead red ghost links."
              ]
            },
            {
              step: 4,
              tag: "AO_USER & Free",
              heading: "6. Protected Notes (AO_USER) & 7. Freeform Blocks",
              tone: "emerald",
              bullets: [
                "**Protected Notes** embeds `<!-- AO_USER_START --> ... <!-- AO_USER_END -->` fences that survive every future AI update.",
                "**Freeform** adds custom domain rubrics, tone constraints, or methodological checklists."
              ]
            }
          ],
          tip: "Combine Frontmatter + Summary Table + Protected Notes to build a repeatable Literature Matrix note that updates cleanly as you add papers."
        },
        {
          id: "variables-ghostlinks",
          label: "3 · {{Variables}} & Ghost-Link Guard",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 3 · AUTOMATIC {{VARIABLE}} EXTRACTION · LIVE SAMPLE TESTING · ZERO-GHOST-LINK AUDIT",
          badge: "Hallucinated-Link Blocker",
          title: "Parameterizing Blueprints With {{Variables}} & Blocking Ghost Links",
          summary: "Turn static prompts into reusable forms using `{{double_braces}}` and enforce Zero-Ghost-Link verification against your real vault index.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "{{VARIABLE}} DETECTION → SAMPLE INPUTS → LIVE COMPILE → ZERO-GHOST-LINK AUDITOR",
            stages: [
              { kicker: "SYNTAX", title: "{{research_focus}}", line1: "Write {{var_name}} in", line2: "any block or rubric", pill: "Auto-Extracted", tone: "cyan" },
              { kicker: "TEST INPUTS", title: "Live Form Fields", line1: "Type sample values in", line2: "right preview pane", pill: "0ms Re-Compile", tone: "violet" },
              { kicker: "GHOST GUARD", title: "Verify [[Links]]", line1: "Checks [[Target]] vs.", line2: "real vault file index", pill: "Flags Dead Links", tone: "amber" },
              { kicker: "DIFF GATE", title: "Warning Badge", line1: "Surfaces ghost links", line2: "before Write Apply", pill: "Vault Hygiene", tone: "emerald" },
            ],
            footerText: "Enable 'Zero-Ghost-Link Guard' on any Blueprint to prevent LLMs from polluting your Obsidian graph view!",
          },
          cards: [
            {
              step: 1,
              tag: "{{variables}}",
              heading: "Zero-Boilerplate {{variable}} Auto-Discovery",
              tone: "cyan",
              bullets: [
                "Wrap any token in double curly braces (`{{construct}}`, `{{target_journal}}`, `{{chapter_rq}}`) inside block instructions or headings — Blueprint Studio generates form inputs automatically."
              ]
            },
            {
              step: 2,
              tag: "Live Sandbox",
              heading: "Test Sample Values Before Saving",
              tone: "violet",
              bullets: [
                "Fill sample values in the right preview pane to verify exactly how placeholders expand across your blocks and system instructions."
              ]
            },
            {
              step: 3,
              tag: "Ghost-Link Guard",
              heading: "Why LLMs Create Dead [[Wikilinks]] & How We Stop Them",
              tone: "amber",
              bullets: [
                "Unconstrained LLMs frequently guess `[[Related Concept]]` links that don't exist in your vault, littering your graph with orphan nodes.",
                "**Zero-Ghost-Link Guard** cross-checks every `[[link]]` against your real vault index and warns/strips unverified targets during Diff-Before-Apply."
              ]
            },
            {
              step: 4,
              tag: "Aliases",
              heading: "Flexible Block & Variable Field Normalization",
              tone: "emerald",
              bullets: [
                "`blueprint-core.js` normalizes string titles, default variable values, and block aliases cleanly across Obsidian and Zotero."
              ]
            }
          ],
          tip: "Pair {{variables}} with '@folder' grounding in the Workbench to run the exact same analytical rubric across different dissertation chapters."
        },
        {
          id: "import-packs-sync",
          label: "4 · Import, Packs & Fleet Sync",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 4 · VAULT .MD & CHAT_COMMANDS IMPORTER · JSON PACKS · FLEET & SHARE KIT SYNC",
          badge: "Wrong-File Hardened",
          title: "Importing Existing Templates & Sharing Blueprint Packs Across Vaults",
          summary: "Convert existing Obsidian `.md` templates into Visual Blueprints in 1 click, or share `ao-blueprint-pack-v1` JSON bundles across Obsidian, Zotero, Vault Fleet Sync, and Share Kits.",
          diagram: {
            archetype: "four-step-flow",
            tone: "emerald",
            header: "VAULT .MD / CHAT_COMMANDS → VISUAL BLOCKS → AO-BLUEPRINT-PACK-V1 JSON → FLEET & SHARE KIT",
            stages: [
              { kicker: "3-MODE PICKER", title: "Template Browser", line1: "Search · Vault Tree ·", line2: "_Templates/ preview", pill: "100% Read-Only", tone: "cyan" },
              { kicker: "AUTO-PARSE", title: ".md → 7 Blocks", line1: "Splits YAML, tables,", line2: "callouts & headings", pill: "+ Chat_Commands.json", tone: "violet" },
              { kicker: "JSON PACK", title: "Export / Import", line1: "ao-blueprint-pack-v1", line2: "Obsidian <-> Zotero", pill: "Binary/ZIP Guarded", tone: "amber" },
              { kicker: "SYNC & KIT", title: "Fleet + Share Kit", line1: "Vault Fleet channel +", line2: "/03_Prompts/ Share Kit", pill: "PII-Scrubbed", tone: "emerald" },
            ],
            footerText: "Blueprint Pack importers cleanly reject accidental .zip / .docx / .pdf / empty [] inputs with clear guidance.",
          },
          cards: [
            {
              step: 1,
              tag: "Template Picker",
              heading: "3-Mode Vault Template Browser (Read-Only)",
              tone: "cyan",
              bullets: [
                "Click **Import .md Template** to browse via `Templates`, `Vault Tree`, or `Search` with live Markdown preview — decomposing YAML frontmatter, tables, and headings into editable visual blocks without altering the source file."
              ]
            },
            {
              step: 2,
              tag: "Legacy Import",
              heading: "Read-Only _AI_Context/Chat_Commands.json Importer",
              tone: "violet",
              bullets: [
                "Migrate existing custom slash-command JSON definitions into `ao-blueprint-pack-v1` blueprints in 1 click."
              ]
            },
            {
              step: 3,
              tag: "Cross-Platform",
              heading: "Shared Obsidian ↔ Zotero Blueprint Pack Format",
              tone: "amber",
              bullets: [
                "Export `ao-blueprint-pack-v1` JSON packs and import them directly in **Zotero Atelier Organon → Blueprint Studio** (guarded against binary `.zip`/`.docx`/`.pdf` or wrong-schema JSON files)."
              ]
            },
            {
              step: 4,
              tag: "Fleet & Kit",
              heading: "Vault Fleet Sync & Colleague Share Kit (/03_Prompts/)",
              tone: "emerald",
              bullets: [
                "Synchronize blueprints across all local vaults via **Vault Fleet Sync** (`Suite & blueprints`), or click `+ Share Kit` to bundle scrubbed prompts inside `/03_Prompts/`."
              ]
            }
          ],
          tip: "Exported Blueprint Packs contain zero API keys or vault note contents — making them 100% safe to share with students, co-authors, or lab teammates."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "suite-doctor",
    typeof __AA_STRIP_GUIDE_SUITE_DOCTOR__ === "undefined"
      ? function () {
          return {
      id: "suite-doctor",
      stageId: "l5-doctor",
      pluginIdObsidian: "atelier-organon",
      pluginIdZotero: "zotero-atelier-organon@asstrole",
      title: "Organon Suite Doctor (F4) — Triage, 2-Compartment [🛒] Atelier Cart & Privacy Guide",
      subtitle: "Press F4 or click the emerald Stethoscope / [🛒] Cart icons across all 17 UI plugins for $0.00 scoped diagnostics, strict 2-Compartment egress isolation (🎁 Colleague Share Kit vs. 📸 Diagnostic Snaps), 160+-selector privacy-blurred snaps, and zero-login GitHub reporting.",
      tabs: [
        {
          id: "offline-triage",
          aliases: ["anatomy", "overview"],
          label: "1 · Get Help & $0 Triage",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 1 · 1 · GET HELP · INTERACTIVE SCOPE PICKER · KNOWN-FIX PRE-FLIGHT & AI CHAT",
          badge: "Obsidian + Zotero Parity",
          title: "Scoped $0.00 Suite Triage, 41-Module Picker, Pre-Flight Repairs & AI Chat",
          summary: "Select any of the **41 in-suite `L0 → L5` plugins & workspace modes** via `SCOPE:`, verify live engine readiness (`🟢 Live AI Ready` or `⚡ $0.00 Offline`), and trigger allowlisted `:23119`, `404`, Queue, Handyman, or Chronicle repairs.",
          diagram: {
            archetype: "four-step-flow",
            tone: "emerald",
            header: "1 · GET HELP → SCOPE: 41-MODULE PICKER → PRE-FLIGHT & $0 RULES → 1-CLICK FIXES",
            stages: [
              { kicker: "SCOPE PICKER", title: "41-Module Selector", line1: "All · Obsidian · Zotero", line2: "L0–L5 plugins & modes", pill: "0 Note Prose Read", tone: "cyan" },
              { kicker: "PRE-FLIGHT", title: "Known-Fix & $0 Rules", line1: ":23119 · Write Bridge", line2: "Queue · 404 · Chronicle", pill: "Instant 0ms Check", tone: "emerald" },
              { kicker: "SAFE FIXES", title: "Allowlisted Actions", line1: "Clear Unmatched 404,", line2: "Flush Queue, Handyman", pill: "Zero Arbitrary Code", tone: "amber" },
              { kicker: "AI ESCALATE", title: "Upward-Scrolling Chat", line1: "Optional Ollama/BYOK", line2: "Direct Answer callout", pill: "Action-Fence Clean", tone: "indigo" },
            ],
            footerText: "Row 2 unifies [1 · Get Help | 🐛 Report Bug | ✨ Feature Request | 💡 Suggestion] + [↻ Re-Check | 📸 Snap]!",
          },
          cards: [
            {
              step: 1,
              tag: "SCOPE & Engine",
              heading: "Interactive SCOPE: Picker, Engine Badge & Known-Fix Bar",
              tone: "emerald",
              bullets: [
                "Press `F4` or click the emerald **Stethoscope** / `[BETA]` badge anywhere. Use `SCOPE:` on `1 · Get Help` to target any of the **41 in-suite `L0 → L5` plugins and workspace sub-modes** (including `Synthesis Matrix`, `Literature Discovery`, `Command Center`, `Research Radar`, `Blueprint Studio`, and `Suite Doctor`) while checking the live Engine readout and Known-Fix Pre-Flight strip."
              ]
            },
            {
              step: 2,
              tag: "$0.00 Rules",
              heading: "Severity-Matched Findings & Smart Zotero :23119 / 404 Triage",
              tone: "cyan",
              bullets: [
                "Immediately inspects installed suite versions, Zotero Local API (`:23119`), Write Bridge (`/aporia-atelier/sync-write`), `Errors: N` pills, unmatched `404` items, and `🟠` stale **Study Chronicle** stages at `$0.00`."
              ]
            },
            {
              step: 3,
              tag: "1-Click Fixes",
              heading: "Strictly Allowlisted Built-In Repair Buttons",
              tone: "amber",
              bullets: [
                "Action buttons invoke only verified built-in tools (`Clear Unmatched 404 (N)`, `Flush Sync Queue`, `Open Sync Settings`, `Enable Zotero Local API`, `Run Handyman Sweep`, `Open Study Chronicle`) — never arbitrary code or shell commands."
              ]
            },
            {
              step: 4,
              tag: "AI Chat",
              heading: "Bottom-Anchored Conversational Troubleshooting",
              tone: "indigo",
              bullets: [
                "Ask follow-up questions in natural language using your configured Organon HTTP or local Ollama model, rendered in an upward-scrolling feed with clickable repair cards and zero raw JSON fences."
              ]
            }
          ],
          tip: "When Atelier Organon is not enabled in a vault, clicking the Stethoscope or [BETA] badge gracefully opens the standalone Aporia Offline Issue & Diagnostics v2 dialog."
        },
        {
          id: "blur-capture-cart",
          label: "2 · 2-Compartment [🛒] Atelier Cart",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 2 · 🎁 COLLEAGUE SHARE KIT vs. 📸 DIAGNOSTIC SNAPS · STRICT EGRESS ISOLATION ([🛒 N])",
          badge: "Zero Cross-Bleed",
          title: "2-Compartment [🛒] Atelier Cart, Visual Peek & 160+-Selector Privacy Veil",
          summary: "The universal `[🛒 N]` drawer separates local scholarly deliverables (`🎁 Colleague Share Kit` `.zip`/`.md` with `👁️ Visual Peek` & fail-closed IRB Shield) from `📸 Diagnostic Snaps` (`160+`-selector blurred bug screenshots for Suite Doctor / GitHub).",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "🎁 SHARE KIT (LOCAL .ZIP/.MD) ‖ STRICT EGRESS WALL ‖ 📸 DIAGNOSTIC SNAPS (BLUR VEIL → GITHUB)",
            stages: [
              { kicker: "COMPARTMENT 1", title: "🎁 Colleague Share Kit", line1: "Local .zip & .md bundles", line2: "👁️ Visual Peek · Standalone", pill: "Never Sent to GitHub", tone: "emerald" },
              { kicker: "COMPARTMENT 2", title: "📸 Diagnostic Snaps", line1: "160+ UI selector blur veil", line2: "Snap · Paste · Blackout", pill: "Never in Share Kits", tone: "violet" },
              { kicker: "VISUAL PEEK", title: "Inline SVG & Lightbox", line1: "Preview .svg, .qdc, .md", line2: "& ▲/▼ reorder 01_..NN_", pill: "Pure-JS PKZIP .zip", tone: "cyan" },
              { kicker: "IRB SHIELD", title: "Fail-Closed Guard", line1: "Scrubs active pseudonyms", line2: "& blocks _IRB_Key_Local_Only", pill: "360px–94vw Drawer", tone: "amber" },
            ],
            footerText: "Every Obsidian & Zotero plugin operates the 2-Compartment [🛒] Atelier Cart 100% standalone!",
          },
          cards: [
            {
              step: 1,
              tag: "2 Compartments",
              heading: "Strict Egress Isolation: 🎁 Colleague Share Kit vs. 📸 Diagnostic Snaps",
              tone: "emerald",
              bullets: [
                "`🎁 Colleague Share Kit` packages IRB-shielded scholarly deliverables (`.zip` with itemized `00_Contents.md` reader's guide or combined `.md`, zero-comment `👁️ Visual Peek` lightbox, 100% standalone without Taxonomy Triage) strictly for local colleague sharing — never attached to GitHub issues. `📸 Diagnostic Snaps` holds blurred UI screenshots strictly for Suite Doctor / GitHub, with atomic `.tmp`/`.bak` cross-session persistence across restarts."
              ]
            },
            {
              step: 2,
              tag: "160+ Veil",
              heading: "Standalone Multi-Window CSS Privacy Veil Before Capture",
              tone: "violet",
              bullets: [
                "Clicking `📸 Snap` (`Shift+Click` on `[🛒]`) hides overlays and activates the `160+`-selector Privacy Blur Veil across main + popout Obsidian windows and all Zotero surfaces — blurring prose, titles, `@citekeys`, filenames, SVG labels, and OS vault paths while keeping UI chrome sharp."
              ]
            },
            {
              step: 3,
              tag: "2-Col & Steps",
              heading: "Responsive ⊞ 2-Col Gallery, 👁️ Visual Peek & ▲/▼ Step Renumbering",
              tone: "cyan",
              bullets: [
                "Inspect inline vector `<svg>`, `.qdc`, Excalidraw, and `.md` deliverables via `👁️ Visual Peek`, toggle `⊞ 2-Col` / `☰ List` in `📸 Diagnostic Snaps`, and use `▲` / `▼` to reorder items with automatic `01_..NN_` manifest renumbering."
              ]
            },
            {
              step: 4,
              tag: "IRB Fail-Closed",
              heading: "Active IRB Pseudonym Scrubbing & _IRB_Key_Local_Only Block",
              tone: "amber",
              bullets: [
                "Unconditionally blocks `_IRB_Key_Local_Only` and pseudonym-schema files, aborts fail-closed if a configured IRB key JSON is malformed, scrubs active participant pseudonyms across Share Kit exports, and flags pasted images `⚠️ Unredacted` until redacted."
              ]
            }
          ],
          tip: "Dual-tone [🛒 N] badges pulse emerald when staging Share Kit deliverables and open directly into whichever compartment you used most recently!"
        },
        {
          id: "blackout-brush",
          aliases: ["recipes"],
          label: "3 · Batch Smart Black-out & 1:1",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · BATCH ✨ SMART BLACK-OUT (N) · 25%–500% ZOOM · 👁️ 1:1 CART LIGHTBOX",
          badge: "Irreversible Pixel Bake",
          title: "1-Click Batch Smart Black-out, 500% Zoom Canvas & 1:1 Lightbox",
          summary: "Redact all pasted `⚠️ Unredacted` screenshots in one click via `✨ Smart Black-out (N)`, refine bars at up to `500%` zoom with `👁` Peek, and verify every pixel in the `👁️ 1:1` Lightbox.",
          diagram: {
            archetype: "four-step-flow",
            tone: "violet",
            header: "✨ SMART BLACK-OUT (N) → 25%–500% ZOOM & PEEK → SURGICAL BAR EDIT → 👁️ 1:1 BAKE",
            stages: [
              { kicker: "BATCH ($0)", title: "✨ Smart Black-out (N)", line1: "1-click local scan over", line2: "all ⚠️ Unredacted PNGs", pill: "<15ms · 0 Pixels Sent", tone: "amber" },
              { kicker: "25%–500%", title: "Wheel Zoom & 👁 Peek", line1: "+ / - / 0 / Fit / 1:1", line2: "Hold 👁 or B to peek", pill: "True Aspect Ratio", tone: "cyan" },
              { kicker: "SURGICAL", title: "Draw & 🗑️ Remove", line1: "Drag new black bars;", line2: "Right-Click/🗑️ removes", pill: "⇕ Resize 180–1200px", tone: "violet" },
              { kicker: "VERIFY 1:1", title: "👁️ 1:1 Lightbox", line1: "Bakes solid #090b10", line2: "into full-res PNG", pill: "LIFO Esc Stacking", tone: "emerald" },
            ],
            footerText: "Zoom level, scroll position, and badge counters stay synced in real time across every stroke!",
          },
          cards: [
            {
              step: 1,
              tag: "Batch Smart",
              heading: "1-Click Batch '✨ Smart Black-out (N)' & Per-Image Scan",
              tone: "amber",
              bullets: [
                "Whenever external `⚠️ Unredacted` screenshots are queued, click **`✨ Smart Black-out (N)`** in the Cart or Suite Doctor header to run `detectSmartBlackoutRegions` (`<15ms` pure local JS) across all unredacted images at once."
              ]
            },
            {
              step: 2,
              tag: "Zoom & Peek",
              heading: "True-Ratio 25%–500% Zoom Canvas & Hold-to-Peek",
              tone: "cyan",
              bullets: [
                "Preserves exact `naturalWidth : naturalHeight` aspect ratio with cursor-centered **Mouse-Wheel** zoom, `Fit / 1:1` pills, `Space+Drag` pan, and hold-to-peek (`👁 Peek` or `B` key) without altering baked pixels."
              ]
            },
            {
              step: 3,
              tag: "Bar Editing",
              heading: "Right-Click / Touch 🗑️ Remove & Draggable Stage Height",
              tone: "violet",
              bullets: [
                "**Right-Click** (`Alt+Click`) or toggle `🗑️ Remove` on touchscreens to delete any individual bar (alongside `Undo Bar` and `Clear Bars`), and drag `⇕` (`180px–1200px`) for tall captures."
              ]
            },
            {
              step: 4,
              tag: "1:1 Lightbox",
              heading: "Full-Resolution Pixel Bake & 👁️ 1:1 Cart Lightbox",
              tone: "emerald",
              bullets: [
                "Every bar bakes solid opaque pixels directly onto the full-resolution PNG. Click `👁️ 1:1` to inspect at native `100%` scale (`Escape` closes the Lightbox first without collapsing the Cart Drawer)."
              ]
            }
          ],
          tip: "Always visually inspect starting bars with '👁️ 1:1' before public upload — automated Smart Black-out is a $0.00 local starting aid, not an IRB guarantee."
        },
        {
          id: "github-privacy",
          aliases: ["syntax", "privacy", "safety"],
          label: "4 · 3-Mode GitHub & Privacy",
          dotDark: "#fbbf24",
          dotLight: "#b45309",
          kicker: "TAB 4 · QUICK TAGS · DRAFT PERSISTENCE · 📋 #1..#N PNG · 💾 SAVE REPORT (.MD)",
          badge: "Fail-Closed IRB Shield",
          title: "Zero-Login 3-Mode GitHub Reporting, Quick-Copy PNGs & Fail-Closed IRB",
          summary: "File `Bug Reports`, `Feature Requests`, or `Suggestions` with `QUICK TAGS:` chips, persistent drafts, `📋 #1..#N PNG` quick-copy buttons, `💾 Save Report (.md)`, and fail-closed IRB scrubbing.",
          diagram: {
            archetype: "four-step-flow",
            tone: "amber",
            header: "3 MODES + QUICK TAGS → 26-VECTOR + IRB SCRUB → 📋 #1..#N PNG / .MD → GITHUB",
            stages: [
              { kicker: "DRAFT SAFE", title: "3 Modes & Quick Tags", line1: "Bug · Feature · Suggest", line2: "Survives Esc · Reset btn", pill: "Auto-Repro Steps", tone: "violet" },
              { kicker: "COMPONENT", title: "41-Module Picker", line1: "All / Obsidian / Zotero", line2: "Routes sub-modes → repo", pill: "Auto-Detects Screen", tone: "cyan" },
              { kicker: "FAIL-CLOSED", title: "26-Vector + IRB Scrub", line1: "Scrubs text, filenames,", line2: ".log/.md & pseudonyms", pill: "Breakout-Neutral", tone: "emerald" },
              { kicker: "DELIVERY", title: "📋 #1..#N · 0700 · .md", line1: "1 PNG → Ctrl+V · 2+ →", line2: "0700 Dir + #1..#N Copy", pill: "💾 Save Report (.md)", tone: "amber" },
            ],
            footerText: "Suite Doctor NEVER uploads screenshots to any server — paste via 📋 #1..#N PNG or drag from your 0700 folder!",
          },
          cards: [
            {
              step: 1,
              tag: "Chips & Drafts",
              heading: "QUICK TAGS Context Chips, Auto-Steps & Draft Persistence",
              tone: "violet",
              bullets: [
                "Toggle `QUICK TAGS:` (`Always Reproducible`, `After Update / Reload`, `Dark Mode`, `Light Mode`, etc.), auto-synthesize repro steps from Cart captions, and switch modes or press `Esc` without losing your draft (`Reset Draft` clears)."
              ]
            },
            {
              step: 2,
              tag: "Fail-Closed IRB",
              heading: "26-Vector Diagnostic Scrubber + Fail-Closed IRB Shield",
              tone: "emerald",
              bullets: [
                "Strips API keys, POSIX/Windows/UNC paths, `obsidian://` & `zotero://` URIs, Zotero library IDs, and emails, neutralizes Markdown/HTML/URI breakouts, and fail-closed scrubs active **IRB Pseudonym Shield** names across body text, filenames, and `.md`/`.log` exports."
              ]
            },
            {
              step: 3,
              tag: "Quick-Copy & .md",
              heading: "📋 #1..#N PNG Quick-Copy, 0700 Folder & 💾 Save Report (.md)",
              tone: "amber",
              bullets: [
                "Click **`📋 #1 PNG` .. `📋 #N PNG`** to copy individual screenshots for rapid `Ctrl+V` pasting on GitHub, use **`📂 Export to Folder (N)`** (`0700`/`0600` temp dir), or click **`💾 Save Report (.md)`** for offline archival."
              ]
            },
            {
              step: 4,
              tag: "Browser Launch",
              heading: "Reliable External Browser Open & Optional PAT",
              tone: "cyan",
              bullets: [
                "Launches GitHub reliably via `electron.shell.openExternal` (`https://`-only guard + `6,200`-char URL clipboard fallback), or supports optional opt-in direct submission via `SecretStorage` (`atelier-organon-github-pat`)."
              ]
            }
          ],
          tip: "Shortcuts anywhere in Suite Doctor: F4 opens/focuses · Ctrl+V pastes clipboard image to Cart · Esc closes Lightbox → Drawer → Picker → Modal one layer at a time."
        }
      ]
    };
        }
      : null
  );

  _defineLazyStudioGuide(
    "vault-fleet-sync",
    typeof __AA_STRIP_GUIDE_VAULT_FLEET_SYNC__ === "undefined"
      ? function () {
          return {
      id: "vault-fleet-sync",
      stageId: "l5-fleet",
      pluginIdObsidian: "vault-fleet-sync",
      title: "Vault Fleet Sync — Multi-Vault Matrix, 7 Suite Channels & Secret Relay Guide",
      subtitle: "Desktop multi-vault orchestrator: SHA-256 2D Fleet Matrix, Safe Update vs. Mirror, 4-tier policy inheritance, Isolated Vault shield, 7 Aporia Suite channels (incl. _Constellation_Exports/*.base, aporia-frontmatter-map.json & aporia-uv-lens.json, with default-ON Study Chronicle isolation), OS-Keychain / AES-256-GCM Secret Relay, and companion 35-tool / 8-resource aporia-atelier-mcp.",
      tabs: [
        {
          id: "fleet-matrix",
          aliases: ["anatomy", "overview"],
          label: "1 · 2D Fleet Matrix & Modes",
          dotDark: "#a78bfa",
          dotLight: "#6d28d9",
          kicker: "TAB 1 · 2D VAULTS × ASSETS SHA-256 MATRIX · SAFE UPDATE VS. MIRROR · AUTO-SYNC",
          badge: "Desktop Only · 100% Local",
          title: "Managing Plugins, Themes, Snippets & Hotkeys Across All Local Vaults",
          summary: "Inspect drift across every local Obsidian vault on a single SHA-256 matrix — previewing exact version and file diffs before pushing safe updates or exact mirrors.",
          diagram: {
            archetype: "five-deck",
            tone: "violet",
            header: "6-TAB BENTO FLEET MATRIX: PLUGINS · THEMES · SNIPPETS · CORE/HOTKEYS · SUITE · SECRETS",
            columns: [
              { badge: "DISCOVER", title: "obsidian.json", line1: "Auto-discovers local", line2: "vaults + mtime SHA-256", foot: "SemVer 2.0 Compare", tone: "teal" },
              { badge: "SAFE MODE", title: "Add & Update", line1: "Installs missing &", line2: "upgrades older builds", foot: "Keeps Target Extras", tone: "emerald" },
              { badge: "MIRROR", title: "Exact Clone", line1: "Aligns target roster", line2: "1:1 with source vault", foot: "Previewed Removals", tone: "amber" },
              { badge: "AUTO-SYNC", title: "0600 Lockfiles", line1: "Watermark echo guard", line2: "prevents sync loops", foot: "Atomic .vfs-tmp", tone: "cyan" },
              { badge: "ROLLBACK", title: "Pre-Write Backup", line1: "Timestamped snapshot", line2: "before every push", foot: "1-Click Restore", tone: "violet" },
            ],
            footerText: "Aporia Atelier plugins display a crisp upper-right Aporia Orb badge inside the Fleet Matrix!",
          },
          cards: [
            {
              step: 1,
              tag: "2D Matrix",
              heading: "Instant Multi-Vault Drift Detection (SemVer 2.0 + SHA-256)",
              tone: "teal",
              bullets: [
                "Compares Community Plugins, Themes, CSS Snippets, Core Plugin toggles, and Hotkeys across all registered local vaults using mtime/size-cached SHA-256 hashes and SemVer 2.0 pre-release comparison."
              ]
            },
            {
              step: 2,
              tag: "Update vs Mirror",
              heading: "Add & Update (Safe Default) vs. Exact Mirror Mode",
              tone: "emerald",
              bullets: [
                "**Add & Update (Safe)** installs missing items and upgrades older plugin versions while leaving target-specific extras untouched.",
                "**Mirror** aligns a target vault 1:1 with your source vault — always showing a mandatory dry-run diff preview first."
              ]
            },
            {
              step: 3,
              tag: "Auto-Sync",
              heading: "Echo-Safe Background Auto-Sync & Atomic 0600 Locks",
              tone: "cyan",
              bullets: [
                "Uses `0600` lockfiles, clean `.vfs-tmp-*` atomic writes, and sync watermarks so multi-vault auto-sync never triggers infinite echo loops."
              ]
            },
            {
              step: 4,
              tag: "Rollback",
              heading: "Automatic Pre-Write Snapshots & Traversal-Hardened Restore",
              tone: "violet",
              bullets: [
                "Every push creates a timestamped pre-write backup (`restoreVaultBackup` / `pruneOldBackups`, strictly rejecting `..` path traversal or `__proto__` keys) for 1-click rollback."
              ]
            }
          ],
          tip: "Click any drifted cell in the Fleet Matrix to inspect exact per-file diffs or push a single plugin/snippet to one specific vault."
        },
        {
          id: "inheritance-isolation",
          label: "2 · Policy & Isolated Vault Shield",
          dotDark: "#38bdf8",
          dotLight: "#0284c7",
          kicker: "TAB 2 · 4-TIER POLICY INHERITANCE · HARD ISOLATED-VAULT SHIELD (E.G. SANDBOX / FAMILY VAULTS)",
          badge: "Exclusions Always Win",
          title: "4-Tier Policy Inheritance & Hard Isolated-Vault Protection",
          summary: "Assign role presets (`Academic Research`, `Personal Knowledge`, `Minimal Writing`) to each vault while shielding dedicated family or QA sandbox vaults from accidental mutation.",
          diagram: {
            archetype: "four-step-flow",
            tone: "cyan",
            header: "GLOBAL DEFAULTS → ROLE BLUEPRINT → PINNED INCLUDES → LOCAL EXCLUSIONS + ISOLATED SHIELD",
            stages: [
              { kicker: "TIER 1", title: "Global Base", line1: "Core themes, hotkeys", line2: "& universal snippets", pill: "Fleet Foundation", tone: "cyan" },
              { kicker: "TIER 2", title: "Role Preset", line1: "Research vs. Personal", line2: "vs. Writing vault role", pill: "Provenance Badges", tone: "indigo" },
              { kicker: "TIER 3–4", title: "Pins & Exclusions", line1: "Per-vault exclusions", line2: "ALWAYS win precedence", pill: "Deterministic Rule", tone: "violet" },
              { kicker: "SHIELD", title: "Isolated Vault", line1: "Blocks bulk, single,", line2: "suite & auto-syncs", pill: "100% Mutation Lock", tone: "red" },
            ],
            footerText: "Marking a vault 'Isolated' in Vault Roster blocks all 7 mutation paths (trigger & target)!",
          },
          cards: [
            {
              step: 1,
              tag: "Inheritance",
              heading: "Clear 4-Layer Precedence With Provenance Badges",
              tone: "cyan",
              bullets: [
                "Resolves effective policy as `Global Defaults` → `+ Role Preset` → `Pinned Includes` → `− Per-Vault Exclusions` (local exclusions always win).",
                "Matrix cells display provenance badges showing whether an item is inherited or locally overridden."
              ]
            },
            {
              step: 2,
              tag: "Isolated Shield",
              heading: "Hard 'Isolated Vault' Shield for Family or Sandbox Vaults",
              tone: "red",
              bullets: [
                "Toggle **Isolated** on any vault in **Vault Roster** to block bulk sync, single-cell sync, plugin toggles, uninstalls, suite channel pushes, blueprint applies, and Auto-Sync (both as trigger and target)."
              ]
            },
            {
              step: 3,
              tag: "Secret Safety",
              heading: "Preserves Target Vault Secrets & Local State",
              tone: "emerald",
              bullets: [
                "Plugin `data.json` syncs run through `scrubSecretsFromJson` while preserving existing target-vault API keys, `local-annotations.json`, `runLedger`, and case-insensitive `_IRB_Key_Local_Only` folders."
              ]
            },
            {
              step: 4,
              tag: "Dry-Run Diff",
              heading: "Mandatory Dry-Run Preview Before Any Push",
              tone: "amber",
              bullets: [
                "Inspect every added, upgraded, or mirrored asset per target vault before confirming execution."
              ]
            }
          ],
          tip: "Mark family/shared vaults and experimental QA sandboxes as 'Isolated' once in Vault Roster so bulk 'Sync All' pushes remain worry-free forever."
        },
        {
          id: "suite-channels",
          aliases: ["recipes"],
          label: "3 · ✨ 7 Channels & Chronicle Isolation",
          dotDark: "#a78bfa",
          dotLight: "#5b21b6",
          kicker: "TAB 3 · 7 WHITELISTED APORIA SUITE CHANNELS · DEFAULT-ON STUDY CHRONICLE ISOLATION",
          badge: "isolateStudyChroniclesPerVault: ON",
          title: "Syncing 7 Portable Aporia Suite Channels While Isolating Per-Vault Chronicles",
          summary: "Keep your 9-slot Palettes, Research Objectives, Literature Templates, Organon Blueprints, `.base` views (root, `_Triage_Reports/`, `_Constellation_Exports/`), `aporia-frontmatter-map.json`, and `aporia-uv-lens.json` synchronized across vaults — without clobbering each vault's distinct Study Chronicle!",
          diagram: {
            archetype: "five-deck",
            tone: "violet",
            header: "7 WHITELISTED SECRET-SAFE APORIA CHANNELS + PER-VAULT STUDY CHRONICLE SHIELD",
            columns: [
              { badge: "CH 1–2", title: "Palettes & Lenses", line1: "9-slot colors, .qdc", line2: "& Study Objectives", foot: "Zero API Keys", tone: "amber" },
              { badge: "CH 3–4", title: "Templates & /Slash", line1: "Zotero Desk templates", line2: "& Organon Blueprints", foot: "Secret-Scrubbed", tone: "cyan" },
              { badge: "CH 5", title: "3-Dir .base Views", line1: "Root, _Triage_Reports", line2: "& _Constellation_Exports", foot: "<= 512 KB Guard", tone: "red" },
              { badge: "CH 6–7", title: "Schema & UV Lens", line1: "aporia-frontmatter-map", line2: "& aporia-uv-lens.json", foot: "Zero Transient Leak", tone: "indigo" },
              { badge: "ISOLATED", title: "Study Chronicles", line1: "Per-vault ledger &", line2: "chronicle-history", foot: "Default: ON Shield", tone: "emerald" },
            ],
            footerText: "Companion aporia-atelier-mcp exposes 35 tools (incl. get_discovery_session & get_followup_queue) & 8 resources!",
          },
          cards: [
            {
              step: 1,
              tag: "7 Channels",
              heading: "7 Whitelisted Secret-Free Aporia Suite Channels",
              tone: "violet",
              bullets: [
                "Open **✨ Suite & blueprints** to sync **`palettes`** (incl. Qualitative Studio codebooks), **`objectives`**, **`templates`**, **`blueprints`**, **`bases`** (vault root, `_Triage_Reports/*.base`, and `_Constellation_Exports/*.base`, `≤ 512 KB`), **`frontmatter-map`** (`aporia-frontmatter-map.json`), and **`uv-lens`** (`aporia-uv-lens.json` colors & pinned custom terms)."
              ]
            },
            {
              step: 2,
              tag: "Chronicle Shield",
              heading: "Default-ON Per-Vault Study Chronicle Isolation",
              tone: "emerald",
              bullets: [
                "`isolateStudyChroniclesPerVault: true` is **ON by default** (controllable inline in `Suite & blueprints` and indexed in Settings Search).",
                "Excludes `studyChronicleStore`, `_Study_Chronicles/`, and `chronicle-history.json` so your dissertation Chronicle and secondary project Chronicles stay 100% independent — with zero false drift badges!"
              ]
            },
            {
              step: 3,
              tag: "Preserved Ledgers",
              heading: "Never Overwrites Target Run Ledgers or Annotations",
              tone: "cyan",
              bullets: [
                "Target vault triage `runLedger`, `local-annotations.json`, and `_IRB_Key_Local_Only/` pseudonym maps are strictly untouched during Suite Channel pushes."
              ]
            },
            {
              step: 4,
              tag: "Rollback & MCP",
              heading: "Dry-Run Channel Diffs, Rollback & 35-Tool / 8-Resource MCP Parity",
              tone: "amber",
              bullets: [
                "Preview exact JSON channel diffs before syncing and roll back any suite sync in 1 click — while **`aporia-atelier-mcp`** exposes `35` tools (including **`get_discovery_session`** & **`get_followup_queue`**) and `8` `aporia://suite/*` resources across your fleet."
              ]
            }
          ],
          tip: "Keep 'Per-Vault Study Chronicle Isolation' ON whenever each vault tracks a separate research project while sharing your master 9-slot color taxonomy and Organon blueprints."
        },
        {
          id: "profile-blueprints",
          label: "4 · Portable Fleet Blueprints",
          dotDark: "#fb923c",
          dotLight: "#c2410c",
          kicker: "TAB 4 · APORIA-FLEET-PROFILE-V1 (.FLEET-PROFILE.JSON) · ZERO ABSOLUTE PATHS",
          badge: "3 Starter Fleet Profiles",
          title: "Exporting & Applying Scrubbed .fleet-profile.json Vault Blueprints",
          summary: "Bootstrap brand-new research vaults in seconds or share your complete Obsidian + Aporia Atelier workspace setup via path-scrubbed `.fleet-profile.json` blueprints.",
          diagram: {
            archetype: "four-step-flow",
            tone: "copper",
            header: "SOURCE VAULT → SCRUB PATHS & SECRETS → .FLEET-PROFILE.JSON → DRY-RUN APPLY + ROLLBACK",
            stages: [
              { kicker: "EXPORT", title: "Scrubbed Profile", line1: "Zero absolute paths", line2: "& zero API secrets", pill: "aporia-fleet-v1", tone: "copper" },
              { kicker: "3 PRESETS", title: "Starter Profiles", line1: "Doctoral Research ·", line2: "PKM · Clean Writing", pill: "Built-In Templates", tone: "violet" },
              { kicker: "VALIDATE", title: "Wrong-File Guard", line1: "Rejects .zip, .pdf,", line2: "Chronicles & bad JSON", pill: "Traversal-Blocked", tone: "amber" },
              { kicker: "APPLY", title: "Preview & Snapshot", line1: "Dry-run diff before", line2: "applying to target", pill: "1-Click Rollback", tone: "emerald" },
            ],
            footerText: "parseAndValidateProfileBlueprint detects accidental Study Chronicle .md or Palette JSON drops cleanly!",
          },
          cards: [
            {
              step: 1,
              tag: "Zero PII/Paths",
              heading: "Portable Machine-Independent .fleet-profile.json",
              tone: "copper",
              bullets: [
                "Captures enabled plugin rosters, theme/snippet selections, hotkeys, and whitelisted Aporia Suite channels while stripping all local filesystem paths and credentials."
              ]
            },
            {
              step: 2,
              tag: "3 Starters",
              heading: "Bootstrap New Laptop or Semester Vaults Instantly",
              tone: "violet",
              bullets: [
                "Apply one of the 3 built-in starter blueprints or your own exported `.fleet-profile.json` to configure a fresh vault in under 10 seconds."
              ]
            },
            {
              step: 3,
              tag: "Input Guards",
              heading: "Hardened Validator & Friendly Wrong-File Routing",
              tone: "amber",
              bullets: [
                "`parseAndValidateProfileBlueprint` blocks path-traversal entries and gives friendly routing messages if you accidentally select a binary `.zip`/`.pdf`, Study Chronicle `.md`, Methodology Pack, or REFI-QDA XML."
              ]
            },
            {
              step: 4,
              tag: "Safe Apply",
              heading: "Preview-First Application & Isolated-Vault Respect",
              tone: "emerald",
              bullets: [
                "Always previews changes first, creates a pre-apply rollback snapshot, and refuses to mutate any vault marked **Isolated**."
              ]
            }
          ],
          tip: "Commit your scrubbed .fleet-profile.json to a dotfile backup so you can reconstruct your entire scholarly Obsidian setup on a new workstation in minutes."
        },
        {
          id: "secret-relay",
          aliases: ["safety", "secrets", "syntax"],
          label: "5 · Encrypted Secret Relay",
          dotDark: "#34d399",
          dotLight: "#047857",
          kicker: "TAB 5 · OS KEYCHAIN + AES-256-GCM (0600) SECRET RELAY · FAIL-CLOSED ENCRYPTION",
          badge: "Schema v2 · Zero Plaintext",
          title: "Sharing Obsidian SecretStorage Keys Across Local Vaults Securely",
          summary: "Avoid re-pasting LLM API keys into multiple local vaults: push selected Obsidian `1.11.4+` `SecretStorage` keys once into a machine-bound encrypted local relay (`0600`) and pull into sibling vaults.",
          diagram: {
            archetype: "four-step-flow",
            tone: "emerald",
            header: "OBSIDIAN SECRETSTORAGE → TIER 1 SAFESTORAGE / TIER 2 SECRET-TOOL AES-256-GCM → 0600 RELAY",
            stages: [
              { kicker: "SELECT KEYS", title: "SecretStorage UI", line1: "Pick specific API key", line2: "IDs to relay locally", pill: "Values Never Shown", tone: "cyan" },
              { kicker: "TIER 1", title: "Electron Keychain", line1: "OS-bound safeStorage", line2: "(KWallet/GNOME/macOS)", pill: "Hardware/OS Bound", tone: "emerald" },
              { kicker: "TIER 2", title: "Linux secret-tool", line1: "AES-256-GCM master", line2: "key over stdin only", pill: "Never in CLI argv", tone: "violet" },
              { kicker: "FAIL-CLOSED", title: "0600 Local Relay", line1: "Refuses plaintext if", line2: "encryption unavailable", pill: "v1→v2 Lossless", tone: "amber" },
            ],
            footerText: "Master keys pass strictly over stdin (never process argv) and relay files stay local at 0600 permissions!",
          },
          cards: [
            {
              step: 1,
              tag: "Two-Tier Crypto",
              heading: "Tier 1 Electron safeStorage → Tier 2 secret-tool + AES-256-GCM",
              tone: "emerald",
              bullets: [
                "**Tier 1** encrypts secrets via Electron's OS keychain integration (`safeStorage`).",
                "**Tier 2** (Linux Wayland/KDE/GNOME fallback) stores a random 256-bit master key in `secret-tool` (passed strictly via `stdin`, never `argv`) and encrypts payloads with Node `AES-256-GCM`."
              ]
            },
            {
              step: 2,
              tag: "Fail-Closed",
              heading: "Zero-Plaintext Guarantee (requireEncryption: true)",
              tone: "amber",
              bullets: [
                "If neither OS keychain tier is available, Secret Relay fails closed (`unavailable`) rather than ever writing plaintext credentials to disk — and `v1 → v2` migration refuses to drop locked entries."
              ]
            },
            {
              step: 3,
              tag: "0600 Local Only",
              heading: "Strict 0600 Permissions Outside Cloud-Synced Vaults",
              tone: "violet",
              bullets: [
                "The encrypted relay store is written with `0600` owner-only permissions outside your Syncthing / cloud vault trees."
              ]
            },
            {
              step: 4,
              tag: "Selective Pull",
              heading: "Granular Per-Key Push & Pull Across Companion Vaults",
              tone: "cyan",
              bullets: [
                "Push updated Gemini, Anthropic, or OpenAI `SecretStorage` handles once from your primary vault, then pull only the keys you want into companion vaults."
              ]
            }
          ],
          tip: "Secret Relay never displays raw API key strings on screen — only key handle IDs and encrypted status badges are rendered."
        }
      ]
    };
        }
      : null
  );

  function getStudioGuideSpec(guideId) {
    const key = String(guideId || "").trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(STUDIO_GUIDE_CATALOG, key)
      ? STUDIO_GUIDE_CATALOG[key]
      : null;
  }

  function resolveStudioGuideTab(spec, requestedTabId) {
    if (!spec || !Array.isArray(spec.tabs) || !spec.tabs.length) return null;
    const want = String(requestedTabId || "").trim().toLowerCase();
    if (!want) return spec.tabs[0];
    const direct = spec.tabs.find((t) => String(t.id || "").toLowerCase() === want);
    if (direct) return direct;
    const aliased = spec.tabs.find(
      (t) => Array.isArray(t.aliases) && t.aliases.some((a) => String(a || "").toLowerCase() === want)
    );
    return aliased || spec.tabs[0];
  }

  function renderStudioGuideTabSVG(guideIdOrSpec, tabId, theme) {
    const spec =
      guideIdOrSpec && typeof guideIdOrSpec === "object"
        ? guideIdOrSpec
        : getStudioGuideSpec(guideIdOrSpec);
    if (!spec) return renderPipelineHeaderBentoSVG(theme);
    const tab = resolveStudioGuideTab(spec, tabId);
    if (!tab) return renderStudioGuideBentoLogoSVG(spec.id, theme);
    if (typeof tab.renderSvg === "function") return tab.renderSvg(theme);
    if (typeof spec.renderTabSvg === "function") return spec.renderTabSvg(tab.id, theme);
    return renderDiagramArchetype(tab.diagram || {}, theme);
  }

  // ── Frontmatter Property Schema & Anti-Lock-In Alias Engine (ADR-03) ────────
  const APORIA_FRONTMATTER_SCHEMA = "aa-frontmatter-map-v1";
  const APORIA_FRONTMATTER_PRESETS = ["clean", "namespaced", "legacy"];

  const APORIA_FRONTMATTER_FIELDS = [
    {
      id: "citekey",
      stage: "L0",
      label: "Citation Key",
      desc: "Better BibTeX / Pandoc citation key linking notes, citations, and PDFs.",
      defaultKey: "citekey",
      namespacedKey: "aporia_citekey",
      legacyKey: "citekey",
      aliases: ["citekey", "citationKey", "citation-key", "citation_key", "aporia_citekey"],
    },
    {
      id: "zoteroKey",
      stage: "L0",
      label: "Zotero Item Key",
      desc: "8-character Zotero item identifier preserving 2-way link across file renames.",
      defaultKey: "zotero-key",
      namespacedKey: "aporia_zotero_key",
      legacyKey: "zotero-key",
      aliases: ["zotero-key", "zotero_key", "aporia_zotero_key"],
    },
    {
      id: "readingTier",
      stage: "L2",
      label: "Reading Tier",
      desc: "Triage reading priority (e.g. 1_Full_Read, 2_Targeted_Skim, 3_Parked / Tier 1..3).",
      defaultKey: "reading_tier",
      namespacedKey: "aporia_reading_tier",
      legacyKey: "tpt_reading_tier",
      aliases: ["reading_tier", "aporia_reading_tier", "tpt_reading_tier"],
    },
    {
      id: "thesis",
      stage: "L2",
      label: "Core Thesis",
      desc: "Concise central argument or research question extracted during first-pass triage.",
      defaultKey: "thesis",
      namespacedKey: "aporia_thesis",
      legacyKey: "tpt_thesis",
      aliases: ["thesis", "aporia_thesis", "tpt_thesis"],
    },
    {
      id: "methods",
      stage: "L2",
      label: "Methodology Summary",
      desc: "Study methodology, corpus, or analytical approach summarized during triage.",
      defaultKey: "methods",
      namespacedKey: "aporia_methods",
      legacyKey: "tpt_methods",
      aliases: ["methods", "aporia_methods", "tpt_methods"],
    },
    {
      id: "findingsCount",
      stage: "L2",
      label: "Findings Count",
      desc: "Count of empirical or theoretical findings extracted in Taxonomy Triage.",
      defaultKey: "findings_count",
      namespacedKey: "aporia_findings_count",
      legacyKey: "tpt_findings_count",
      aliases: ["findings_count", "aporia_findings_count", "tpt_findings_count"],
    },
    {
      id: "verifiedCount",
      stage: "L2",
      label: "Verified Quotes Count",
      desc: "Count of page-anchored verbatim passages verified against source text.",
      defaultKey: "verified_count",
      namespacedKey: "aporia_verified_count",
      legacyKey: "tpt_verified_count",
      aliases: ["verified_count", "aporia_verified_count", "tpt_verified_count"],
    },
    {
      id: "slotsUsed",
      stage: "L2",
      label: "9-Slot Categories Used",
      desc: "Number of active 9-slot semantic color categories populated in the note.",
      defaultKey: "slots_used",
      namespacedKey: "aporia_slots_used",
      legacyKey: "tpt_slots_used",
      aliases: ["slots_used", "aporia_slots_used", "tpt_slots_used", "tpt_slots_covered"],
    },
    {
      id: "lensAlignment",
      stage: "L2",
      label: "Objective / Lens Alignment",
      desc: "Matched Research Objectives or alignment score from Track A / Track B triage.",
      defaultKey: "lens_alignment",
      namespacedKey: "aporia_lens_alignment",
      legacyKey: "tpt_lens_alignment",
      aliases: ["lens_alignment", "aporia_lens_alignment", "tpt_lens_alignment"],
    },
    {
      id: "openGaps",
      stage: "L2",
      label: "Open Research Gaps",
      desc: "Unresolved limitations or open research gaps surfaced across Triage and Constellation.",
      defaultKey: "open_gaps",
      namespacedKey: "aporia_open_gaps",
      legacyKey: "tpt_open_gaps",
      aliases: ["open_gaps", "aporia_open_gaps", "tpt_open_gaps", "tct_open_gaps"],
    },
    {
      id: "visualBook",
      stage: "L2",
      label: "Visual Book Link",
      desc: "Wiki-link to the companion Excalidraw / SVG / HTML Visual Book briefing.",
      defaultKey: "visual_book",
      namespacedKey: "aporia_visual_book",
      legacyKey: "tpt_visual_book",
      aliases: ["visual_book", "aporia_visual_book", "tpt_visual_book"],
    },
    {
      id: "slideDeck",
      stage: "L2",
      label: "Slide Deck Link",
      desc: "Wiki-link to generated seminar or briefing slide deck markdown.",
      defaultKey: "slide_deck",
      namespacedKey: "aporia_slide_deck",
      legacyKey: "tpt_slide_deck",
      aliases: ["slide_deck", "aporia_slide_deck", "tpt_slide_deck"],
    },
    {
      id: "cluster",
      stage: "L3",
      label: "Constellation Cluster",
      desc: "Louvain thematic community cluster assigned by Taxonomy Constellation.",
      defaultKey: "cluster",
      namespacedKey: "aporia_cluster",
      legacyKey: "tct_cluster",
      aliases: ["cluster", "aporia_cluster", "tct_cluster"],
    },
    {
      id: "studyDesign",
      stage: "L3",
      label: "Study Design Class",
      desc: "Inferred or curated research design class for Synthesis Matrix filtering.",
      defaultKey: "study_design",
      namespacedKey: "aporia_study_design",
      legacyKey: "tct_design",
      aliases: ["study_design", "aporia_study_design", "tct_design"],
    },
    {
      id: "sampleN",
      stage: "L3",
      label: "Sample Size (N)",
      desc: "Participant, corpus, or observation sample size (N) in Synthesis Matrix.",
      defaultKey: "sample_n",
      namespacedKey: "aporia_sample_n",
      legacyKey: "tct_sample_n",
      aliases: ["sample_n", "aporia_sample_n", "tct_sample_n"],
    },
    {
      id: "maverick",
      stage: "L3",
      label: "Maverick / Bridge Source",
      desc: "Boolean flag marking structurally novel or dissenting maverick sources.",
      defaultKey: "maverick",
      namespacedKey: "aporia_maverick",
      legacyKey: "tct_maverick",
      aliases: ["maverick", "aporia_maverick", "tct_maverick"],
    },
    {
      id: "stance",
      stage: "L3",
      label: "Epistemic Stance",
      desc: "Interactive Synthesis Matrix stance (Supporting, Contrasting, Methodological, Neutral).",
      defaultKey: "stance",
      namespacedKey: "aporia_stance",
      legacyKey: "tct_stance",
      aliases: ["stance", "aporia_stance", "tct_stance"],
    },
    {
      id: "auditStatus",
      stage: "L4",
      label: "Provenance Audit Status",
      desc: "Citation Provenance verification status (pass, warn, concern, preprint-upgraded, retracted).",
      defaultKey: "audit_status",
      namespacedKey: "aporia_audit_status",
      legacyKey: "tct_audit",
      aliases: ["audit_status", "aporia_audit_status", "tct_audit", "tpt_audit_health", "audit_health"],
    },
    {
      id: "auditScore",
      stage: "L4",
      label: "Provenance Integrity Score",
      desc: "0–100 Citation Provenance verification score.",
      defaultKey: "audit_score",
      namespacedKey: "aporia_audit_score",
      legacyKey: "tct_audit_score",
      aliases: ["audit_score", "aporia_audit_score", "tct_audit_score"],
    },
    {
      id: "auditDate",
      stage: "L4",
      label: "Provenance Audit Date",
      desc: "ISO YYYY-MM-DD date of the most recent Citation Provenance audit.",
      defaultKey: "audit_date",
      namespacedKey: "aporia_audit_date",
      legacyKey: "tct_audit_date",
      aliases: ["audit_date", "aporia_audit_date", "tct_audit_date"],
    },
  ];

  const _FM_FIELD_BY_ID = Object.create(null);
  const DEFAULT_FRONTMATTER_PROPERTY_MAP = Object.create(null);
  for (let i = 0; i < APORIA_FRONTMATTER_FIELDS.length; i++) {
    const f = APORIA_FRONTMATTER_FIELDS[i];
    _FM_FIELD_BY_ID[f.id] = f;
    DEFAULT_FRONTMATTER_PROPERTY_MAP[f.id] = f.defaultKey;
  }
  Object.freeze(DEFAULT_FRONTMATTER_PROPERTY_MAP);

  const _FORBIDDEN_FM_KEYS = new Set([
    "__proto__",
    "prototype",
    "constructor",
    "tags",
    "aliases",
    "cssclasses",
    "cssclass",
    "tpt_schema",
    "tpt_generated_hash",
    "tct_schema",
  ]);

  function sanitizeFrontmatterPropertyKey(rawKey, fallbackKey) {
    const fb = String(fallbackKey || "property").trim();
    const cleaned = String(rawKey == null ? "" : rawKey)
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^A-Za-z0-9_-]/g, "")
      .replace(/^[-_]+/, "")
      .slice(0, 48);
    if (!cleaned || !/^[A-Za-z]/.test(cleaned) || _FORBIDDEN_FM_KEYS.has(cleaned)) {
      return fb;
    }
    return cleaned;
  }

  function buildFrontmatterPresetMap(presetId) {
    const p = String(presetId || "clean").trim().toLowerCase();
    const out = {};
    for (let i = 0; i < APORIA_FRONTMATTER_FIELDS.length; i++) {
      const f = APORIA_FRONTMATTER_FIELDS[i];
      if (p === "namespaced") out[f.id] = f.namespacedKey;
      else if (p === "legacy") out[f.id] = f.legacyKey;
      else out[f.id] = f.defaultKey;
    }
    return out;
  }

  function normalizeFrontmatterPropertyMap(rawInput) {
    const srcObj = rawInput && typeof rawInput === "object" ? rawInput : {};
    const rawPreset = String(srcObj.preset || "").trim().toLowerCase();
    const preset = APORIA_FRONTMATTER_PRESETS.includes(rawPreset) ? rawPreset : "custom";
    const baseKeys = rawPreset && APORIA_FRONTMATTER_PRESETS.includes(rawPreset)
      ? buildFrontmatterPresetMap(rawPreset)
      : buildFrontmatterPresetMap("clean");
    const rawKeys = srcObj.keys && typeof srcObj.keys === "object" ? srcObj.keys : srcObj;
    const keys = {};
    const usedLower = new Set();
    for (let i = 0; i < APORIA_FRONTMATTER_FIELDS.length; i++) {
      const f = APORIA_FRONTMATTER_FIELDS[i];
      const candidateRaw = Object.prototype.hasOwnProperty.call(rawKeys, f.id) ? rawKeys[f.id] : baseKeys[f.id];
      let chosen = sanitizeFrontmatterPropertyKey(candidateRaw, baseKeys[f.id]);
      if (usedLower.has(chosen.toLowerCase())) {
        chosen = !usedLower.has(f.defaultKey.toLowerCase()) ? f.defaultKey : f.namespacedKey;
      }
      usedLower.add(chosen.toLowerCase());
      keys[f.id] = chosen;
    }
    let detectedPreset = "custom";
    for (let pIdx = 0; pIdx < APORIA_FRONTMATTER_PRESETS.length; pIdx++) {
      const pName = APORIA_FRONTMATTER_PRESETS[pIdx];
      const pMap = buildFrontmatterPresetMap(pName);
      let allMatch = true;
      for (let i = 0; i < APORIA_FRONTMATTER_FIELDS.length; i++) {
        const fid = APORIA_FRONTMATTER_FIELDS[i].id;
        if (keys[fid] !== pMap[fid]) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        detectedPreset = pName;
        break;
      }
    }
    return {
      schema: APORIA_FRONTMATTER_SCHEMA,
      preset: preset !== "custom" && detectedPreset === preset ? preset : detectedPreset,
      keys,
    };
  }

  function getActiveFrontmatterPropertyMap(overrideMap) {
    if (overrideMap && typeof overrideMap === "object") {
      return normalizeFrontmatterPropertyMap(overrideMap);
    }
    const g = typeof globalThis !== "undefined" ? globalThis : null;
    const active = g && g.__aporiaFrontmatterPropertyMap;
    if (active && typeof active === "object" && active.schema === APORIA_FRONTMATTER_SCHEMA && active.keys) {
      return active;
    }
    if (active && typeof active === "object") {
      return normalizeFrontmatterPropertyMap(active);
    }
    return {
      schema: APORIA_FRONTMATTER_SCHEMA,
      preset: "clean",
      keys: Object.assign({}, DEFAULT_FRONTMATTER_PROPERTY_MAP),
    };
  }

  function setActiveFrontmatterPropertyMap(rawMap) {
    const norm = normalizeFrontmatterPropertyMap(rawMap);
    if (typeof globalThis !== "undefined" && globalThis) {
      globalThis.__aporiaFrontmatterPropertyMap = norm;
    }
    if (typeof window !== "undefined" && window && typeof window === "object") {
      try { window.__aporiaFrontmatterPropertyMap = norm; } catch (_) {}
    }
    if (typeof Zotero !== "undefined" && Zotero && typeof Zotero === "object") {
      try { Zotero.__aporiaFrontmatterPropertyMap = norm; } catch (_) {}
    }
    return norm;
  }

  function resolveFrontmatterKey(fieldId, overrideMap) {
    const f = _FM_FIELD_BY_ID[String(fieldId || "")];
    if (!f) return sanitizeFrontmatterPropertyKey(fieldId, "property");
    const active = getActiveFrontmatterPropertyMap(overrideMap);
    return (active.keys && active.keys[f.id]) || f.defaultKey;
  }

  function listFrontmatterCandidateKeys(fieldId, overrideMap) {
    const f = _FM_FIELD_BY_ID[String(fieldId || "")];
    if (!f) return [String(fieldId || "")].filter(Boolean);
    const activeKey = resolveFrontmatterKey(f.id, overrideMap);
    const out = [];
    const push = (k) => {
      if (k && out.indexOf(k) === -1) out.push(k);
    };
    push(activeKey);
    push(f.defaultKey);
    push(f.namespacedKey);
    push(f.legacyKey);
    if (Array.isArray(f.aliases)) {
      for (let i = 0; i < f.aliases.length; i++) push(f.aliases[i]);
    }
    return out;
  }

  function readFrontmatterField(fmObj, fieldId, overrideMap) {
    if (!fmObj || typeof fmObj !== "object") return undefined;
    const candidates = listFrontmatterCandidateKeys(fieldId, overrideMap);
    for (let i = 0; i < candidates.length; i++) {
      const k = candidates[i];
      if (Object.prototype.hasOwnProperty.call(fmObj, k)) {
        const val = fmObj[k];
        if (val !== undefined && val !== null && val !== "") return val;
      }
    }
    return undefined;
  }

  function migrateMarkdownFrontmatterKeys(markdownText, targetMap, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const raw = String(markdownText == null ? "" : markdownText);
    const fmMatch = /^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(\r?\n---[ \t]*(?:\r?\n|$))/.exec(raw);
    if (!fmMatch) {
      return { changed: false, markdown: raw, renames: [] };
    }
    const norm = normalizeFrontmatterPropertyMap(targetMap || getActiveFrontmatterPropertyMap());
    const extraSourceKeys = o.extraSourceKeys && typeof o.extraSourceKeys === "object" ? o.extraSourceKeys : null;
    const fmBody = fmMatch[2];
    const bodyRest = raw.slice(fmMatch[0].length);
    const eol = fmMatch[1].includes("\r\n") ? "\r\n" : "\n";
    const lines = fmBody.split(/\r?\n/);

    // Guard: skip internal Excalidraw Visual Book canvas machine marker (tpt_visual_book: true)
    const isExcalidrawCanvas = lines.some((l) => /^tpt_visual_book\s*:\s*true\s*$/i.test(l.trim())) ||
      lines.some((l) => /^excalidraw-plugin\s*:/i.test(l.trim()));

    const aliasToField = Object.create(null);
    const targetKeyOwner = Object.create(null);
    for (let i = 0; i < APORIA_FRONTMATTER_FIELDS.length; i++) {
      const f = APORIA_FRONTMATTER_FIELDS[i];
      const tgt = norm.keys[f.id];
      targetKeyOwner[tgt] = f.id;
    }
    for (let i = 0; i < APORIA_FRONTMATTER_FIELDS.length; i++) {
      const f = APORIA_FRONTMATTER_FIELDS[i];
      const tgt = norm.keys[f.id];
      const candidates = listFrontmatterCandidateKeys(f.id, norm);
      if (extraSourceKeys && Array.isArray(extraSourceKeys[f.id])) {
        for (const ek of extraSourceKeys[f.id]) {
          if (ek && candidates.indexOf(ek) === -1) candidates.push(ek);
        }
      }
      for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
        const ck = candidates[cIdx];
        if (ck === tgt) continue;
        if (f.id === "citekey" && ck === "citationKey" && tgt === "citekey") continue;
        if (targetKeyOwner[ck] && targetKeyOwner[ck] !== f.id) continue;
        if (!aliasToField[ck]) aliasToField[ck] = f.id;
      }
    }

    const existingTopKeys = new Set();
    for (let i = 0; i < lines.length; i++) {
      const km = /^([A-Za-z0-9_-]+)(\s*:.*)$/.exec(lines[i]);
      if (km) existingTopKeys.add(km[1]);
    }

    const renames = [];
    const outLines = [];
    let skipIndentedContinuation = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (skipIndentedContinuation) {
        if (/^[ \t]+\S/.test(line)) {
          continue;
        }
        skipIndentedContinuation = false;
      }
      const km = /^([A-Za-z0-9_-]+)(\s*:(?:[ \t].*|$))$/.exec(line);
      if (!km) {
        outLines.push(line);
        continue;
      }
      const curKey = km[1];
      const rest = km[2];
      const fieldId = aliasToField[curKey];
      if (!fieldId) {
        outLines.push(line);
        continue;
      }
      if (isExcalidrawCanvas && curKey === "tpt_visual_book" && /^\s*:\s*true\s*$/i.test(rest)) {
        outLines.push(line);
        continue;
      }
      const tgtKey = norm.keys[fieldId];
      if (!tgtKey || tgtKey === curKey) {
        outLines.push(line);
        continue;
      }
      if (existingTopKeys.has(tgtKey)) {
        if (o.dedupeExisting !== false) {
          renames.push({ fieldId, fromKey: curKey, toKey: tgtKey, line: i + 1, deduped: true });
          skipIndentedContinuation = /^\s*:\s*$/.test(rest);
          continue;
        }
        outLines.push(line);
        continue;
      }
      existingTopKeys.add(tgtKey);
      renames.push({ fieldId, fromKey: curKey, toKey: tgtKey, line: i + 1, deduped: false });
      outLines.push(tgtKey + rest);
    }

    if (!renames.length) {
      return { changed: false, markdown: raw, renames: [] };
    }
    const rebuilt = fmMatch[1] + outLines.join(eol) + fmMatch[3] + bodyRest;
    return { changed: rebuilt !== raw, markdown: rebuilt, renames };
  }

  // ── Suite-Wide Portable UV Skim Engine & Configurable 4-Channel Color Studio ──

  const APORIA_UV_LENS_SCHEMA = "aporia-uv-lens-v1";
  const APORIA_UV_LENS_FILENAME = "aporia-uv-lens.json";

  const UV_COLOR_SWATCH_CATALOG = [
    {
      id: "teal",
      label: "Cyan-Emerald",
      darkHex: "#5eead4",
      lightHex: "#0f766e",
    },
    {
      id: "violet",
      label: "UV Amethyst",
      darkHex: "#c4b5fd",
      lightHex: "#6d28d9",
    },
    {
      id: "amber",
      label: "Warm Amber",
      darkHex: "#fcd34d",
      lightHex: "#b45309",
    },
    {
      id: "sky",
      label: "Horizon Sky",
      darkHex: "#7dd3fc",
      lightHex: "#0369a1",
    },
    {
      id: "emerald",
      label: "Signal Emerald",
      darkHex: "#6ee7b7",
      lightHex: "#047857",
    },
    {
      id: "rose",
      label: "Coral Rose",
      darkHex: "#fda4af",
      lightHex: "#be123c",
    },
    {
      id: "lime",
      label: "Chartreuse",
      darkHex: "#bef264",
      lightHex: "#4d7c0f",
    },
    {
      id: "indigo",
      label: "Periwinkle",
      darkHex: "#a5b4fc",
      lightHex: "#4338ca",
    },
  ];

  const UV_CHANNEL_SPECS = [
    {
      id: "query",
      label: "Query & Custom",
      shortLabel: "Query",
      defaultSwatch: "teal",
      description: "Active search query, Study Seed, local filter, and your custom + Term phrases",
    },
    {
      id: "study",
      label: "Study & Codebook",
      shortLabel: "Study",
      defaultSwatch: "violet",
      description: "Constructs synced from your active Command Center Research Study & Qualitative Codebook",
    },
    {
      id: "methods",
      label: "Methods, N= & Stats",
      shortLabel: "Methods & N=",
      defaultSwatch: "amber",
      description: "Research design, sample sizes (N=), confidence intervals, p-values, and empirical metrics",
    },
    {
      id: "imrad",
      label: "Section Landmarks",
      shortLabel: "Landmarks",
      defaultSwatch: "sky",
      description: "IMRaD structural landmarks (Background, Methods, Results, Conclusion) & transcript speaker cues",
    },
  ];

  const DEFAULT_UV_CHANNEL_COLORS = {
    query: "teal",
    study: "violet",
    methods: "amber",
    imrad: "sky",
  };

  const UV_DIM_STRENGTH_PRESETS = {
    subtle: { id: "subtle", label: "Subtle", darkOpacity: 0.84, lightOpacity: 0.82, canvasOpacity: 0.86 },
    balanced: { id: "balanced", label: "Balanced", darkOpacity: 0.72, lightOpacity: 0.70, canvasOpacity: 0.76 },
    deep: { id: "deep", label: "Deep UV", darkOpacity: 0.54, lightOpacity: 0.52, canvasOpacity: 0.62 },
  };

  function parseUvHexToRgb(rawHex) {
    const clean = String(rawHex || "").trim();
    const m6 = /^#?([0-9a-fA-F]{6})$/.exec(clean);
    if (m6) {
      const h = m6[1];
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
      };
    }
    const m3 = /^#?([0-9a-fA-F]{3})$/.exec(clean);
    if (m3) {
      const h = m3[1];
      return {
        r: parseInt(h[0] + h[0], 16),
        g: parseInt(h[1] + h[1], 16),
        b: parseInt(h[2] + h[2], 16),
      };
    }
    return null;
  }

  function rgbToUvHex(r, g, b) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(Number(n) || 0)));
    const hex2 = (n) => clamp(n).toString(16).padStart(2, "0");
    return "#" + hex2(r) + hex2(g) + hex2(b);
  }

  function computeUvRelativeLuminance(rgb) {
    const lin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
  }

  function mixUvRgb(rgbA, rgbB, weightB) {
    const w = Math.max(0, Math.min(1, Number(weightB) || 0));
    const iw = 1 - w;
    return {
      r: rgbA.r * iw + rgbB.r * w,
      g: rgbA.g * iw + rgbB.g * w,
      b: rgbA.b * iw + rgbB.b * w,
    };
  }

  function deriveDualThemeUvColorPair(specOrHex, fallbackSwatchId) {
    const fbId = DEFAULT_UV_CHANNEL_COLORS[fallbackSwatchId] || fallbackSwatchId || "teal";
    const fbSwatch =
      UV_COLOR_SWATCH_CATALOG.find((s) => s.id === fbId) || UV_COLOR_SWATCH_CATALOG[0];

    const buildTokens = (id, label, darkHex, lightHex, isCustom) => {
      const dRgb = parseUvHexToRgb(darkHex) || parseUvHexToRgb(fbSwatch.darkHex);
      const lRgb = parseUvHexToRgb(lightHex) || parseUvHexToRgb(fbSwatch.lightHex);
      const dStr = `${dRgb.r}, ${dRgb.g}, ${dRgb.b}`;
      const lStr = `${lRgb.r}, ${lRgb.g}, ${lRgb.b}`;
      return {
        id,
        label,
        isCustom: Boolean(isCustom),
        darkHex: rgbToUvHex(dRgb.r, dRgb.g, dRgb.b),
        lightHex: rgbToUvHex(lRgb.r, lRgb.g, lRgb.b),
        darkRgbCsv: dStr,
        lightRgbCsv: lStr,
        darkChipBg: `rgba(${dStr}, 0.13)`,
        darkChipBorder: `rgba(${dStr}, 0.38)`,
        darkGlow: `rgba(${dStr}, 0.24)`,
        lightChipBg: `rgba(${lStr}, 0.10)`,
        lightChipBorder: `rgba(${lStr}, 0.34)`,
        lightGlow: `rgba(${lStr}, 0.18)`,
      };
    };

    if (typeof specOrHex === "string") {
      const trimmed = specOrHex.trim();
      const byId = UV_COLOR_SWATCH_CATALOG.find((s) => s.id === trimmed.toLowerCase());
      if (byId) {
        return buildTokens(byId.id, byId.label, byId.darkHex, byId.lightHex, false);
      }
      const parsed = parseUvHexToRgb(trimmed);
      if (parsed) {
        const lum = computeUvRelativeLuminance(parsed);
        let darkRgb = parsed;
        let lightRgb = parsed;
        if (lum < 0.30) {
          // User supplied a dark ink color -> keep for Light mode, lift toward pastel white for Dark mode
          darkRgb = mixUvRgb(parsed, { r: 245, g: 248, b: 255 }, 0.56);
        } else if (lum > 0.36) {
          // User supplied a bright fluorescent color -> keep for Dark mode, deepen for Light paper contrast
          lightRgb = mixUvRgb(parsed, { r: 12, g: 20, b: 34 }, 0.56);
        } else {
          darkRgb = mixUvRgb(parsed, { r: 245, g: 248, b: 255 }, 0.38);
          lightRgb = mixUvRgb(parsed, { r: 12, g: 20, b: 34 }, 0.38);
        }
        const normHex = rgbToUvHex(parsed.r, parsed.g, parsed.b);
        return buildTokens(normHex, "Custom " + normHex.toUpperCase(), rgbToUvHex(darkRgb.r, darkRgb.g, darkRgb.b), rgbToUvHex(lightRgb.r, lightRgb.g, lightRgb.b), true);
      }
    } else if (specOrHex && typeof specOrHex === "object") {
      if (specOrHex.darkHex && specOrHex.lightHex) {
        const dP = parseUvHexToRgb(specOrHex.darkHex);
        const lP = parseUvHexToRgb(specOrHex.lightHex);
        if (dP && lP) {
          const hexId = rgbToUvHex(dP.r, dP.g, dP.b);
          return buildTokens(specOrHex.id || hexId, specOrHex.label || "Custom", hexId, rgbToUvHex(lP.r, lP.g, lP.b), true);
        }
      }
      if (specOrHex.customHex) {
        return deriveDualThemeUvColorPair(String(specOrHex.customHex), fbId);
      }
      if (specOrHex.swatchId) {
        return deriveDualThemeUvColorPair(String(specOrHex.swatchId), fbId);
      }
    }

    return buildTokens(fbSwatch.id, fbSwatch.label, fbSwatch.darkHex, fbSwatch.lightHex, false);
  }

  function normalizeUvChannelColorValue(rawVal, channelId) {
    const defId = DEFAULT_UV_CHANNEL_COLORS[channelId] || "teal";
    if (!rawVal) return defId;
    if (typeof rawVal === "string") {
      const clean = rawVal.trim();
      if (UV_COLOR_SWATCH_CATALOG.some((s) => s.id === clean.toLowerCase())) {
        return clean.toLowerCase();
      }
      const rgb = parseUvHexToRgb(clean);
      if (rgb) return rgbToUvHex(rgb.r, rgb.g, rgb.b);
      return defId;
    }
    if (typeof rawVal === "object") {
      if (rawVal.darkHex && rawVal.lightHex && parseUvHexToRgb(rawVal.darkHex) && parseUvHexToRgb(rawVal.lightHex)) {
        const d = parseUvHexToRgb(rawVal.darkHex);
        const l = parseUvHexToRgb(rawVal.lightHex);
        return { darkHex: rgbToUvHex(d.r, d.g, d.b), lightHex: rgbToUvHex(l.r, l.g, l.b) };
      }
      if (rawVal.customHex) return normalizeUvChannelColorValue(String(rawVal.customHex), channelId);
      if (rawVal.swatchId) return normalizeUvChannelColorValue(String(rawVal.swatchId), channelId);
    }
    return defId;
  }

  function normalizeUvLensState(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const chSrc = src.channels && typeof src.channels === "object" ? src.channels : {};
    const colSrc = src.channelColors && typeof src.channelColors === "object" ? src.channelColors : {};
    const dimKey = String(src.dimStrength || "balanced").toLowerCase();
    const dimStrength = Object.prototype.hasOwnProperty.call(UV_DIM_STRENGTH_PRESETS, dimKey) ? dimKey : "balanced";

    const toStrArr = (v, cap) => {
      const arr = v instanceof Set ? Array.from(v) : Array.isArray(v) ? v : [];
      const out = [];
      const seen = new Set();
      for (let i = 0; i < arr.length && out.length < cap; i++) {
        const clean = String(arr[i] || "").replace(/\s+/g, " ").trim();
        if (!clean) continue;
        const low = clean.toLowerCase();
        if (seen.has(low)) continue;
        seen.add(low);
        out.push(clean);
      }
      return out;
    };

    const customTerms = [];
    const seenCustom = new Set();
    const rawCustom = Array.isArray(src.customTerms) ? src.customTerms : [];
    for (let i = 0; i < rawCustom.length && customTerms.length < 40; i++) {
      const item = rawCustom[i];
      const lbl = String(typeof item === "string" ? item : (item && item.label) || "").replace(/\s+/g, " ").trim();
      if (!lbl) continue;
      const low = lbl.toLowerCase();
      if (seenCustom.has(low)) continue;
      seenCustom.add(low);
      if (item && typeof item === "object" && item.channel === "study") {
        customTerms.push({ label: lbl, channel: "study" });
      } else {
        customTerms.push(lbl);
      }
    }

    const termEdits = {};
    if (src.termEdits instanceof Map) {
      for (const [k, v] of src.termEdits.entries()) {
        const ks = String(k || "").trim();
        const vs = String(v || "").replace(/\s+/g, " ").trim();
        if (ks && vs) termEdits[ks] = vs;
      }
    } else if (Array.isArray(src.termEdits)) {
      for (let i = 0; i < src.termEdits.length; i++) {
        const pair = src.termEdits[i];
        if (Array.isArray(pair) && pair.length === 2) {
          const ks = String(pair[0] || "").trim();
          const vs = String(pair[1] || "").replace(/\s+/g, " ").trim();
          if (ks && vs) termEdits[ks] = vs;
        }
      }
    } else if (src.termEdits && typeof src.termEdits === "object") {
      for (const [k, v] of Object.entries(src.termEdits)) {
        const ks = String(k || "").trim();
        const vs = String(v || "").replace(/\s+/g, " ").trim();
        if (ks && vs) termEdits[ks] = vs;
      }
    }

    return {
      schema: APORIA_UV_LENS_SCHEMA,
      updatedAtISO: String(src.updatedAtISO || ""),
      uvEnabled: src.uvEnabled !== false,
      channels: {
        query: chSrc.query !== false,
        study: chSrc.study !== false,
        methods: chSrc.methods !== false,
        imrad: chSrc.imrad !== false,
      },
      channelColors: {
        query: normalizeUvChannelColorValue(colSrc.query, "query"),
        study: normalizeUvChannelColorValue(colSrc.study, "study"),
        methods: normalizeUvChannelColorValue(colSrc.methods, "methods"),
        imrad: normalizeUvChannelColorValue(colSrc.imrad, "imrad"),
      },
      dimStrength,
      customTerms,
      mutedTermIds: toStrArr(src.mutedTermIds, 150),
      dismissedAutoIds: toStrArr(src.dismissedAutoIds, 150),
      termEdits,
    };
  }

  function serializePersistedUvLens(rawState, opts) {
    const o = opts && typeof opts === "object" ? opts : {};
    const norm = normalizeUvLensState(rawState);
    norm.updatedAtISO = o.updatedAtISO || new Date().toISOString();
    return norm;
  }

  function deserializePersistedUvLens(rawTextOrObj) {
    if (!rawTextOrObj) return { ok: false, state: normalizeUvLensState({}) };
    let parsed = rawTextOrObj;
    if (typeof rawTextOrObj === "string") {
      const trimmed = rawTextOrObj.trim();
      if (!trimmed) return { ok: false, state: normalizeUvLensState({}) };
      try {
        parsed = JSON.parse(trimmed);
      } catch (_err) {
        return { ok: false, state: normalizeUvLensState({}) };
      }
    }
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, state: normalizeUvLensState({}) };
    }
    if (parsed.schema && parsed.schema !== APORIA_UV_LENS_SCHEMA) {
      return { ok: false, state: normalizeUvLensState({}) };
    }
    return { ok: true, state: normalizeUvLensState(parsed) };
  }

  function resolveUvLensPaletteTokens(lensState) {
    const norm = normalizeUvLensState(lensState);
    const channels = {
      query: deriveDualThemeUvColorPair(norm.channelColors.query, "query"),
      study: deriveDualThemeUvColorPair(norm.channelColors.study, "study"),
      methods: deriveDualThemeUvColorPair(norm.channelColors.methods, "methods"),
      imrad: deriveDualThemeUvColorPair(norm.channelColors.imrad, "imrad"),
    };
    const dim = UV_DIM_STRENGTH_PRESETS[norm.dimStrength] || UV_DIM_STRENGTH_PRESETS.balanced;
    const buildVars = (isLight) => ({
      "--aa-uv-query": isLight ? channels.query.lightHex : channels.query.darkHex,
      "--aa-uv-query-bg": isLight ? channels.query.lightChipBg : channels.query.darkChipBg,
      "--aa-uv-query-border": isLight ? channels.query.lightChipBorder : channels.query.darkChipBorder,
      "--aa-uv-query-glow": isLight ? channels.query.lightGlow : channels.query.darkGlow,
      "--aa-uv-study": isLight ? channels.study.lightHex : channels.study.darkHex,
      "--aa-uv-study-bg": isLight ? channels.study.lightChipBg : channels.study.darkChipBg,
      "--aa-uv-study-border": isLight ? channels.study.lightChipBorder : channels.study.darkChipBorder,
      "--aa-uv-study-glow": isLight ? channels.study.lightGlow : channels.study.darkGlow,
      "--aa-uv-methods": isLight ? channels.methods.lightHex : channels.methods.darkHex,
      "--aa-uv-methods-bg": isLight ? channels.methods.lightChipBg : channels.methods.darkChipBg,
      "--aa-uv-methods-border": isLight ? channels.methods.lightChipBorder : channels.methods.darkChipBorder,
      "--aa-uv-methods-glow": isLight ? channels.methods.lightGlow : channels.methods.darkGlow,
      "--aa-uv-imrad": isLight ? channels.imrad.lightHex : channels.imrad.darkHex,
      "--aa-uv-imrad-bg": isLight ? channels.imrad.lightChipBg : channels.imrad.darkChipBg,
      "--aa-uv-imrad-border": isLight ? channels.imrad.lightChipBorder : channels.imrad.darkChipBorder,
      "--aa-uv-imrad-glow": isLight ? channels.imrad.lightGlow : channels.imrad.darkGlow,
      "--aa-uv-dim-opacity": String(isLight ? dim.lightOpacity : dim.darkOpacity),
      "--aa-uv-canvas-opacity": String(dim.canvasOpacity),
    });
    return {
      channels,
      dim,
      cssVarsDark: buildVars(false),
      cssVarsLight: buildVars(true),
    };
  }

  const SUITE_UV_STOPWORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "between", "both", "but", "by",
    "can", "could", "did", "do", "does", "done", "during", "each", "either", "et", "al", "for",
    "from", "further", "had", "has", "have", "having", "how", "however", "if", "in", "into",
    "is", "it", "its", "may", "might", "more", "most", "much", "must", "new", "no", "nor", "not",
    "now", "of", "off", "on", "once", "only", "or", "other", "our", "out", "over", "own", "per",
    "same", "should", "so", "some", "such", "than", "that", "the", "their", "them", "then",
    "there", "these", "they", "this", "those", "through", "to", "too", "toward", "towards",
    "under", "until", "up", "upon", "use", "used", "uses", "using", "very", "via", "was", "we",
    "were", "what", "when", "where", "whether", "which", "while", "who", "whom", "why", "will",
    "with", "within", "without", "would", "paper", "papers", "article", "articles", "study",
    "studies", "research", "analysis", "approach", "approaches", "based", "among", "across",
  ]);

  const SUITE_UV_IMRAD_HEADER_RE =
    /(?:^|([\n.!?]\s+))(Background and [Oo]bjectives?|Materials and [Mm]ethods|Patients and [Mm]ethods|Literature [Rr]eview|Theoretical [Ff]ramework|Research [Qq]uestions?|Data [Cc]ollection|Data [Aa]nalysis|Background|Introduction|Objectives?|Purpose|Aims?|Methodology|Methods|Participants|Sample|Design|Setting|Measurements|Procedure|Results|Findings|Discussion|Conclusions?|Limitations|Implications|Significance|Interviewer|Interviewee|Facilitator|Moderator|Respondent|Participant\s*[A-Z0-9#-]{0,6}|Speaker\s*[A-Z0-9#-]{0,6})(?::\s*|\s+(?=[A-Z0-9]))/g;

  const SUITE_UV_TRANSCRIPT_CUE_RE =
    /\[(?:pause|long pause|silence|sighs?|laughs?|laughter|crosstalk|inaudible|hesitates?|nods?)\]/gi;

  const SUITE_UV_METHODS_PATTERNS = [
    /\b[Nn]\s*=\s*\d[\d,]*(?:\.\d+)?\b/g,
    /\b\d+\s*\/\s*\d+\b/g,
    /\b(?:95|90|99)%\s*(?:CI|confidence intervals?)\b/gi,
    /\b(?:[Pp]|[rR]|κ|kappa|α|alpha|Cohen'?s\s*d|OR|HR|RR|AUC|AUROC)\s*[<=>≤≥]\s*-?\d?(?:\.\d+)\b/g,
    /\b\d[\d,]*\s+(?:participants|patients|respondents|interviewees|interviews|transcripts|studies|trials|articles|records|cohorts|cases|subjects|clinicians|students|informants)\b/gi,
    /\b(?:One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve)\s+(?:studies|trials|cohorts|participants|cases|themes|categories)\b/g,
    /\b(?:meta-analys[ie]s|systematic reviews?|scoping reviews?|umbrella reviews?|randomized controlled trials?|randomised controlled trials?|RCTs?|prospective|retrospective|cross-sectional|longitudinal|cohort|case-control|double-blind|placebo-controlled|multicentre|multicenter|qualitative|quantitative|mixed-methods|mixed methods|phenomenolog\w*|ethnograph\w*|grounded theory|thematic analysis|content analysis|constructivis\w*|interpretivis\w*|reflexiv\w*|triangulat\w*|saturation|inter-rater|semi-structured interviews?|in-depth interviews?|focus groups?|case stud(?:y|ies)|sensitivity|specificity|pooled sensitivity|pooled specificity|odds ratios?|hazard ratios?|risk ratios?|effect sizes?|Cohen'?s d|Cronbach'?s alpha|HSROC|AUC|AUROC|QUADAS-2|PRISMA|CONSORT|STROBE|STARD(?:-AI)?|CLAIM|GRADE|RoB\s*2)\b/gi,
  ];

  function escapeSuiteUvRegex(str) {
    return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function buildSuiteUvWordPattern(word) {
    const clean = String(word || "").trim();
    if (!clean) return "";
    const low = clean.toLowerCase();
    if (low.length <= 3) return escapeSuiteUvRegex(clean);
    if (low === "safety" || low === "safe") return "safe(?:ty|r|st|ly)?";
    if (low === "bias" || low === "biases" || low === "biased") return "bias(?:es|ed|ing)?";
    if (low.length >= 6) {
      if (/(?:ational|ition|ation|sion)$/.test(low)) {
        const stem = clean.replace(/(?:al|s|ed|ing)$/i, "");
        if (stem.length >= 5) return escapeSuiteUvRegex(stem) + "[A-Za-z]{0,6}";
      }
      if (/(?:ability|ibility|able|ible)$/.test(low)) {
        const stem = clean.replace(/(?:ability|ibility|able|ible)$/i, "");
        if (stem.length >= 5) return escapeSuiteUvRegex(stem) + "[A-Za-z]{0,8}";
      }
      if (/(?:ment|ness|ance|ence|ical|ity|ism|ist)$/.test(low)) {
        const stem = clean.replace(/(?:s|al|ly)$/i, "");
        if (stem.length >= 5) return escapeSuiteUvRegex(stem) + "[A-Za-z]{0,5}";
      }
    }
    if (low.length >= 4) {
      const singular = clean.replace(/(?:ies)$/i, "y").replace(/s$/i, "");
      if (singular.length >= 4 && !/ss$/i.test(clean)) {
        if (/y$/i.test(singular)) {
          return escapeSuiteUvRegex(singular.slice(0, -1)) + "(?:y|ies|ied)";
        }
        return escapeSuiteUvRegex(singular) + "(?:s|es|ed|ing|al|ly)?";
      }
    }
    return escapeSuiteUvRegex(clean);
  }

  function buildSuiteUvTermRegex(rawLabel) {
    const clean = String(rawLabel || "").replace(/\s+/g, " ").trim();
    if (!clean || clean.length < 2) return null;
    const words = clean.split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    const wordPatterns = words.map(buildSuiteUvWordPattern).filter(Boolean);
    if (!wordPatterns.length) return null;
    const inner = wordPatterns.join("[\\s\\-–—]+");
    const startsWord = /^[A-Za-z0-9]/.test(clean);
    const endsWord = /[A-Za-z0-9]$/.test(clean);
    try {
      return new RegExp((startsWord ? "\\b" : "") + inner + (endsWord ? "\\b" : ""), "gi");
    } catch (_err) {
      return null;
    }
  }

  function tokenizeSuiteUvCandidatePhrases(rawInput, maxTerms) {
    const limit = typeof maxTerms === "number" && maxTerms > 0 ? maxTerms : 8;
    const text = String(rawInput || "").replace(/[""]/g, '"').trim();
    if (!text) return [];
    const out = [];
    const seen = new Set();
    const pushTerm = (phrase) => {
      if (out.length >= limit) return;
      const cleaned = String(phrase || "")
        .replace(/^[^A-Za-z0-9+#]+|[^A-Za-z0-9+#%-]+$/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (!cleaned || cleaned.length < 2) return;
      const words = cleaned.split(/\s+/);
      const nonStop = words.filter((w) => !SUITE_UV_STOPWORDS.has(w.toLowerCase()) && w.length >= 2);
      if (!nonStop.length) return;
      if (words.length === 1 && words[0].length < 3 && !/^[A-Z0-9]{2,}$/.test(words[0])) return;
      const key = cleaned.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push(cleaned);
    };

    const rest = text.replace(/"([^"]{2,60})"/g, (_m, inner) => {
      pushTerm(inner);
      return " , ";
    });

    const clauses = rest
      .split(/\s*(?:[,;&|•·/]|—|–|\b(?:AND|OR|NOT)\b)\s*/i)
      .map((c) => c.trim())
      .filter(Boolean);

    for (let ci = 0; ci < clauses.length && out.length < limit; ci++) {
      const clause = clauses[ci].replace(/^[()[\]]+|[()[\]]+$/g, "").trim();
      if (!clause) continue;
      const words = clause.split(/\s+/).filter(Boolean);
      if (words.length <= 3) {
        pushTerm(clause);
      } else {
        for (let wi = 0; wi < words.length && out.length < limit; wi++) {
          const tok = words[wi].replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9-]+$/g, "");
          if (!tok) continue;
          if (!SUITE_UV_STOPWORDS.has(tok.toLowerCase()) && (tok.length >= 4 || /^[A-Z0-9]{2,}$/.test(tok))) {
            pushTerm(tok);
          }
        }
      }
    }
    return out;
  }

  function extractSuiteUvSkimTerms(ctx) {
    const c = ctx && typeof ctx === "object" ? ctx : {};
    const dismissedSet = new Set(
      Array.isArray(c.dismissedAutoIds)
        ? c.dismissedAutoIds.map((x) => String(x || "").toLowerCase())
        : c.dismissedAutoIds instanceof Set
        ? Array.from(c.dismissedAutoIds).map((x) => String(x || "").toLowerCase())
        : []
    );
    const mutedSet = new Set(
      Array.isArray(c.mutedTermIds)
        ? c.mutedTermIds.map((x) => String(x || "").toLowerCase())
        : c.mutedTermIds instanceof Set
        ? Array.from(c.mutedTermIds).map((x) => String(x || "").toLowerCase())
        : []
    );
    const editsObj =
      c.termEdits instanceof Map
        ? Object.fromEntries(c.termEdits.entries())
        : c.termEdits && typeof c.termEdits === "object"
        ? c.termEdits
        : {};

    const terms = [];
    const seenLabels = new Set();
    let dismissedCount = 0;

    const registerTerm = (rawLabel, channel, isCustom, baseIdPrefix) => {
      const baseClean = String(rawLabel || "").replace(/\s+/g, " ").trim();
      if (!baseClean) return;
      const baseId = (baseIdPrefix || channel) + ":" + baseClean.toLowerCase();
      if (!isCustom && dismissedSet.has(baseId)) {
        dismissedCount++;
        return;
      }
      const editedLabel =
        editsObj[baseId] !== undefined ? String(editsObj[baseId] || "").replace(/\s+/g, " ").trim() : baseClean;
      if (!editedLabel) return;
      const normKey = editedLabel.toLowerCase();
      if (seenLabels.has(normKey)) return;
      seenLabels.add(normKey);
      terms.push({
        id: baseId,
        label: editedLabel,
        originalLabel: baseClean,
        normalized: normKey,
        channel: channel === "study" ? "study" : "query",
        isCustom: Boolean(isCustom),
        isEdited: editedLabel !== baseClean,
        muted: mutedSet.has(baseId) || mutedSet.has(normKey),
      });
    };

    const customList = Array.isArray(c.customTerms) ? c.customTerms : [];
    for (let i = 0; i < customList.length; i++) {
      const entry = customList[i];
      const lbl = typeof entry === "string" ? entry : (entry && entry.label) || "";
      const ch = entry && entry.channel === "study" ? "study" : "query";
      registerTerm(lbl, ch, true, "custom");
    }

    const querySources = [c.seedLabel, c.queryText, c.localFilter, c.snowballTitle, c.documentTitle].filter(Boolean);
    for (let qi = 0; qi < querySources.length; qi++) {
      const extracted = tokenizeSuiteUvCandidatePhrases(querySources[qi], 8);
      for (let ti = 0; ti < extracted.length; ti++) {
        if (terms.filter((t) => !t.isCustom && t.channel === "query").length >= 8) break;
        registerTerm(extracted[ti], "query", false, "query");
      }
    }

    const studyRawChunks = [];
    if (Array.isArray(c.studyKeywords)) {
      for (let ki = 0; ki < c.studyKeywords.length; ki++) {
        if (c.studyKeywords[ki]) studyRawChunks.push(String(c.studyKeywords[ki]));
      }
    } else if (typeof c.studyKeywords === "string" && c.studyKeywords.trim()) {
      studyRawChunks.push(c.studyKeywords);
    }
    if (Array.isArray(c.studyObjectives)) {
      for (let oi = 0; oi < c.studyObjectives.length; oi++) {
        const obj = c.studyObjectives[oi];
        if (!obj) continue;
        if (typeof obj === "string") {
          studyRawChunks.push(obj);
          continue;
        }
        if (obj.armed === false || obj.enabled === false) continue;
        if (Array.isArray(obj.keywords) && obj.keywords.length) {
          studyRawChunks.push(obj.keywords.join(", "));
        }
        if (obj.shortLabel || obj.label || obj.title || obj.name) {
          studyRawChunks.push(String(obj.shortLabel || obj.label || obj.title || obj.name));
        }
      }
    }
    if (Array.isArray(c.codebookCodes)) {
      for (let ci = 0; ci < c.codebookCodes.length; ci++) {
        const cd = c.codebookCodes[ci];
        if (!cd) continue;
        if (typeof cd === "string") {
          studyRawChunks.push(cd);
        } else if (cd.name || cd.label || cd.title) {
          studyRawChunks.push(String(cd.name || cd.label || cd.title));
        }
      }
    }

    const maxAutoStudy = typeof c.maxStudyTerms === "number" && c.maxStudyTerms > 0 ? c.maxStudyTerms : 8;
    for (let si = 0; si < studyRawChunks.length; si++) {
      const sTerms = tokenizeSuiteUvCandidatePhrases(studyRawChunks[si], maxAutoStudy);
      for (let ti = 0; ti < sTerms.length; ti++) {
        if (terms.filter((t) => !t.isCustom && t.channel === "study").length >= maxAutoStudy) break;
        registerTerm(sTerms[ti], "study", false, "study");
      }
    }

    return {
      terms,
      hasDismissedAutoTerms: dismissedCount > 0,
      dismissedCount,
    };
  }

  function segmentTextForUvSkim(rawText, opts) {
    const text = String(rawText || "");
    const o = opts && typeof opts === "object" ? opts : {};
    const uvEnabled = o.uvEnabled !== false;
    const rawCh = o.channels && typeof o.channels === "object" ? o.channels : {};
    const channels = {
      query: rawCh.query !== false,
      study: rawCh.study !== false,
      methods: rawCh.methods !== false,
      imrad: rawCh.imrad !== undefined ? rawCh.imrad !== false : rawCh.methods !== false,
    };
    const terms = Array.isArray(o.terms) ? o.terms : [];

    const termCounts = {};
    const compiledTerms = [];
    for (let i = 0; i < terms.length; i++) {
      const t = terms[i];
      if (!t || !t.label) continue;
      termCounts[t.id] = 0;
      const rx = buildSuiteUvTermRegex(t.label);
      if (!rx) continue;
      compiledTerms.push({ term: t, rx });
    }

    if (!text) {
      return {
        uvEnabled,
        segments: [],
        matches: [],
        termCounts,
        channelCounts: { query: 0, study: 0, methods: 0, imrad: 0 },
        totalHits: 0,
      };
    }

    for (let ci = 0; ci < compiledTerms.length; ci++) {
      const ct = compiledTerms[ci];
      ct.rx.lastIndex = 0;
      let m;
      let count = 0;
      while ((m = ct.rx.exec(text)) !== null) {
        count++;
        if (m[0].length === 0) ct.rx.lastIndex++;
      }
      termCounts[ct.term.id] = count;
    }

    const candidates = [];

    // 1. Structural & speaker landmarks (IMRaD / Headings / Transcript Speakers)
    SUITE_UV_IMRAD_HEADER_RE.lastIndex = 0;
    let im;
    let rawImradHits = 0;
    while ((im = SUITE_UV_IMRAD_HEADER_RE.exec(text)) !== null) {
      const leadPunct = im[1] || "";
      const hdrWord = im[2] || "";
      const start = im.index + leadPunct.length;
      const end = start + hdrWord.length;
      rawImradHits++;
      if (uvEnabled && channels.imrad) {
        candidates.push({ start, end, priority: 0, len: end - start, kind: "imrad", termId: "" });
      }
      if (im[0].length === 0) SUITE_UV_IMRAD_HEADER_RE.lastIndex++;
    }

    if (o.mode === "transcript") {
      SUITE_UV_TRANSCRIPT_CUE_RE.lastIndex = 0;
      let tm;
      while ((tm = SUITE_UV_TRANSCRIPT_CUE_RE.exec(text)) !== null) {
        const start = tm.index;
        const end = start + tm[0].length;
        rawImradHits++;
        if (uvEnabled && channels.imrad) {
          candidates.push({ start, end, priority: 0, len: end - start, kind: "imrad", termId: "" });
        }
        if (tm[0].length === 0) SUITE_UV_TRANSCRIPT_CUE_RE.lastIndex++;
      }
    }

    // 2. Query & Study concept phrases
    for (let ci = 0; ci < compiledTerms.length; ci++) {
      const ct = compiledTerms[ci];
      const t = ct.term;
      const ch = t.channel === "study" ? "study" : "query";
      if (!uvEnabled || t.muted || !channels[ch]) continue;
      ct.rx.lastIndex = 0;
      let m;
      while ((m = ct.rx.exec(text)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        if (end > start) {
          candidates.push({
            start,
            end,
            priority: ch === "query" ? 1 : 2,
            len: end - start,
            kind: ch,
            termId: t.id,
          });
        }
        if (m[0].length === 0) ct.rx.lastIndex++;
      }
    }

    // 3. Methods, sample sizes (N=), and empirical/statistical cues
    let rawMethodsHits = 0;
    for (let pi = 0; pi < SUITE_UV_METHODS_PATTERNS.length; pi++) {
      const prx = new RegExp(SUITE_UV_METHODS_PATTERNS[pi].source, SUITE_UV_METHODS_PATTERNS[pi].flags);
      let mm;
      while ((mm = prx.exec(text)) !== null) {
        const start = mm.index;
        const end = start + mm[0].length;
        if (end > start) {
          rawMethodsHits++;
          if (uvEnabled && channels.methods) {
            candidates.push({ start, end, priority: 3, len: end - start, kind: "methods", termId: "" });
          }
        }
        if (mm[0].length === 0) prx.lastIndex++;
      }
    }

    const queryChannelTotal = terms
      .filter((t) => t && t.channel !== "study" && !t.muted)
      .reduce((sum, t) => sum + (termCounts[t.id] || 0), 0);
    const studyChannelTotal = terms
      .filter((t) => t && t.channel === "study" && !t.muted)
      .reduce((sum, t) => sum + (termCounts[t.id] || 0), 0);
    const channelCounts = {
      query: queryChannelTotal,
      study: studyChannelTotal,
      methods: rawMethodsHits,
      imrad: rawImradHits,
    };

    if (!uvEnabled || !candidates.length) {
      return {
        uvEnabled,
        segments: [{ text, kind: "plain" }],
        matches: [],
        termCounts,
        channelCounts,
        totalHits: channelCounts.query + channelCounts.study + channelCounts.methods + channelCounts.imrad,
      };
    }

    const ranked = candidates.slice().sort((a, b) => {
      if ((a.priority === 0) !== (b.priority === 0)) return a.priority === 0 ? -1 : 1;
      if (b.len !== a.len) return b.len - a.len;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.start - b.start;
    });

    const accepted = [];
    for (let ri = 0; ri < ranked.length; ri++) {
      const cand = ranked[ri];
      let overlaps = false;
      for (let ai = 0; ai < accepted.length; ai++) {
        const ex = accepted[ai];
        if (cand.start < ex.end && cand.end > ex.start) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) accepted.push(cand);
    }
    accepted.sort((a, b) => a.start - b.start);

    const segments = [];
    let cursor = 0;
    for (let ai = 0; ai < accepted.length; ai++) {
      const sp = accepted[ai];
      if (sp.start > cursor) {
        segments.push({ text: text.slice(cursor, sp.start), kind: "plain" });
      }
      const seg = { text: text.slice(sp.start, sp.end), kind: sp.kind };
      if (sp.termId) seg.termId = sp.termId;
      segments.push(seg);
      cursor = sp.end;
    }
    if (cursor < text.length) {
      segments.push({ text: text.slice(cursor), kind: "plain" });
    }

    return {
      uvEnabled: true,
      segments,
      matches: accepted,
      termCounts,
      channelCounts,
      totalHits: accepted.length,
    };
  }

  return {
    // Frontmatter Property Schema & Migration Engine (ADR-03)
    APORIA_FRONTMATTER_SCHEMA,
    APORIA_FRONTMATTER_PRESETS,
    APORIA_FRONTMATTER_FIELDS,
    DEFAULT_FRONTMATTER_PROPERTY_MAP,
    sanitizeFrontmatterPropertyKey,
    buildFrontmatterPresetMap,
    normalizeFrontmatterPropertyMap,
    getActiveFrontmatterPropertyMap,
    setActiveFrontmatterPropertyMap,
    resolveFrontmatterKey,
    listFrontmatterCandidateKeys,
    readFrontmatterField,
    migrateMarkdownFrontmatterKeys,
    PIPELINE_STAGES,
    DEFAULT_NINE_SLOT_RIBBON,
    getPipelineStageById,
    resolveHeaderTone,
    getRecommendedNextStage,
    computePipelineCohesionSummary,
    renderPipelineHeaderBentoSVG,
    renderPipelineFlowSVG,
    renderPipelineTelemetryRibbonSVG,
    renderMcpArchitectureGuideSVG,
    STUDIO_GUIDE_CATALOG,
    getStudioGuideSpec,
    resolveStudioGuideTab,
    tokenizeGuideRichText,
    renderStudioGuideBentoLogoSVG,
    renderStudioGuideTabSVG,
    renderDiagramArchetype,
    SUITE_COMPONENT_STAGE_SECTIONS,
    SUITE_COMPONENT_VISUAL_CATALOG,
    resolveComponentVisualSpec,
    renderComponentLevelIconSVG,
    renderCaptureCartSkeuomorphSVG,
    isShareKitBlockedIrbPath,
    APORIA_PERSISTED_CART_SCHEMA,
    APORIA_PERSISTED_CART_FILENAME,
    serializePersistedAtelierCart,
    deserializePersistedAtelierCart,
    stripMarkdownCommentsOutsideCodeFences,
    tokenizeMarkdownInline,
    prepareMarkdownVisualPeekModel,
    inferShareKitStageMeta,
    summarizeShareKitItemVisualPreview,
    sanitizeShareZipEntryName,
    describeShareKitDeliverable,
    buildShareKitManifestMarkdown,
    buildShareKitCombinedMarkdown,
    buildPureStoreZipBytes,
    detectSmartBlackoutRegions,
    // Study Chronicle Core Engine (L0 -> L5)
    CHRONICLE_SCHEMA,
    CHRONICLE_STORE_SCHEMA,
    CHRONICLE_LEVEL_SPECS,
    DEFAULT_CHRONICLE_SETTINGS,
    normalizeChronicleSettings,
    normalizeChronicleLevelCode,
    getChronicleLevelSpec,
    computeChronicleFingerprint,
    sanitizeChronicleStudyName,
    slugifyStudyId,
    buildChronicleFilenames,
    normalizeChronicleRehydration,
    humanizeChronicleMetricKey,
    formatChronicleMetricValue,
    normalizeChronicleLevelReport,
    isZeroActivityLegacyReport,
    renderChronicleRailBentoSVG,
    STUDY_CHRONICLE_GUIDE_TABS,
    renderChronicleGuideDiagramSVG,
    createEmptyStudyChronicle,
    normalizeStudyChronicle,
    computeChronicleTrafficLights,
    renderChronicleTrafficLightsSVG,
    renderChronicleExecutiveFunnelSVG,
    formatOverallStudyChronicleMD,
    formatSingleLevelChronicleMD,
    parseStudyChronicleMD,
    applyLevelReportToChronicle,
    mergeChronicleFrontmatterMD,
    upsertChronicleInMarkdown,
    upsertChronicleLevelInMarkdown,
    buildChronicleMethodsAppendixMD,
    createEmptyChronicleStore,
    normalizeChronicleStore,
    pruneChronicleRunHistory,
    recordChronicleRunToStore,
    togglePinChronicleRun,
    importChronicleToStore,
    planChronicleActivation,
    undoLastChronicleActivation,
    compareStudyChronicles,
    mergeCrossAppChronicles,
    // Suite-Wide Portable UV Skim Engine & Color Studio
    APORIA_UV_LENS_SCHEMA,
    APORIA_UV_LENS_FILENAME,
    UV_COLOR_SWATCH_CATALOG,
    UV_CHANNEL_SPECS,
    DEFAULT_UV_CHANNEL_COLORS,
    UV_DIM_STRENGTH_PRESETS,
    parseUvHexToRgb,
    rgbToUvHex,
    deriveDualThemeUvColorPair,
    normalizeUvChannelColorValue,
    normalizeUvLensState,
    serializePersistedUvLens,
    deserializePersistedUvLens,
    resolveUvLensPaletteTokens,
    buildSuiteUvTermRegex,
    extractSuiteUvSkimTerms,
    segmentTextForUvSkim,
  };
});
