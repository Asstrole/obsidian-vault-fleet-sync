"use strict";

/* Aporia Atelier — Shared Interactive Pipeline Pill & Architecture Dialog (pipeline-guide-ui.js)
 *
 * Drop-in Obsidian UI module used across all 9 Aporia Atelier plugins:
 *  - appendPipelineStagePill(parent, app, stageId): sleek compact clickable pill (20px height)
 *  - openPipelineGuideModal(app, initialStageId, sourceEl): multi-window safe interactive
 *    stepper dialog (Overview Table + Flow SVG + Deep-Dive Help Pages for L0 -> L5).
 *
 * Pure DOM construction, zero CSS overrides, zero network calls, popout-window safe.
 */

let obsidian = {};
try {
  obsidian = require("obsidian");
} catch (_) {}
const _ownPipeCore = false
  ? null
  : require("../core/pipeline-guide-core.js");
const pipeCore = (typeof AporiaPipelineGuideCore !== "undefined" &&
  AporiaPipelineGuideCore &&
  (Number(AporiaPipelineGuideCore._rev) || 0) > (Number(_ownPipeCore && _ownPipeCore._rev) || 0))
  ? AporiaPipelineGuideCore
  : (_ownPipeCore || (typeof AporiaPipelineGuideCore !== "undefined" ? AporiaPipelineGuideCore : null));

const Modal = obsidian.Modal || class ModalFallback {};
const Notice = obsidian.Notice || function NoticeFallback() {};
const Scope = obsidian.Scope || null;

function resolveHostWin(docOrWin) {
  if (docOrWin && typeof docOrWin.setTimeout === "function") return docOrWin;
  if (docOrWin && docOrWin.defaultView && typeof docOrWin.defaultView.setTimeout === "function") {
    return docOrWin.defaultView;
  }
  return typeof window !== "undefined" ? window : null;
}

function scheduleInWin(docOrWin, fn, ms) {
  const w = resolveHostWin(docOrWin);
  if (w && typeof w.setTimeout === "function") return w.setTimeout(fn, ms);
  return setTimeout(fn, ms);
}

function cancelInWin(docOrWin, id) {
  if (id == null) return;
  const w = resolveHostWin(docOrWin);
  if (w && typeof w.clearTimeout === "function") return w.clearTimeout(id);
  return clearTimeout(id);
}

function rafInWin(docOrWin, fn) {
  const w = resolveHostWin(docOrWin);
  if (w && typeof w.requestAnimationFrame === "function") return w.requestAnimationFrame(fn);
  if (typeof requestAnimationFrame === "function") return requestAnimationFrame(fn);
  return scheduleInWin(docOrWin, fn, 16);
}

function cancelRafInWin(docOrWin, id) {
  if (id == null) return;
  const w = resolveHostWin(docOrWin);
  if (w && typeof w.cancelAnimationFrame === "function") return w.cancelAnimationFrame(id);
  if (typeof cancelAnimationFrame === "function") return cancelAnimationFrame(id);
  return cancelInWin(docOrWin, id);
}

function getDoc(el) {
  if (el && el.ownerDocument) return el.ownerDocument;
  if (typeof activeDocument !== "undefined" && activeDocument) return activeDocument;
  return typeof document !== "undefined" ? document : null;
}

function ensureAccessibleModalClose(modal, closeFn, titleLabel) {
  const modalEl = modal && (modal.modalEl || modal);
  if (!modalEl || typeof modalEl.querySelector !== "function") return null;
  const onCloseClick = typeof closeFn === "function"
    ? closeFn
    : () => {
        if (modal && typeof modal.close === "function") modal.close();
      };
  const closeAria = titleLabel ? `Close ${titleLabel} (Esc)` : "Close dialog (Esc)";
  const existing = modalEl.querySelector(".modal-close-button, .modal-header-button");
  if (existing) {
    if (!existing.getAttribute("aria-label")) {
      existing.setAttribute("aria-label", closeAria);
    }
    if (String(existing.tagName || "").toUpperCase() !== "BUTTON") {
      if (!existing.getAttribute("role")) existing.setAttribute("role", "button");
      if (!existing.hasAttribute("tabindex")) existing.setAttribute("tabindex", "0");
    }
    return existing;
  }
  const doc = modalEl.ownerDocument || (typeof document !== "undefined" ? document : null);
  if (!doc || typeof doc.createElement !== "function") return null;
  const btn = doc.createElement("div");
  btn.className = "modal-close-button";
  btn.setAttribute("role", "button");
  btn.setAttribute("tabindex", "0");
  btn.setAttribute("aria-label", "Close dialog (Esc)");
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    onCloseClick();
  });
  btn.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      ev.stopPropagation();
      onCloseClick();
    }
  });
  modalEl.insertBefore(btn, modalEl.firstChild || null);
  return btn;
}

function isTopmostModalInDoc(modalOrEl) {
  const rawEl = modalOrEl && (modalOrEl.containerEl || modalOrEl.modalEl || modalOrEl);
  if (!rawEl || typeof rawEl !== "object") return true;
  const doc = rawEl.ownerDocument || getDoc(rawEl);
  if (!doc || typeof doc.querySelectorAll !== "function") return true;
  if (
    typeof doc.querySelector === "function" &&
    doc.querySelector(
      ".aa-avio-popover, .tzs-avio-popover, .aa-cart-drawer-backdrop, .aa-cart-lightbox-backdrop, .ao-doc-lightbox-backdrop, .ao-floating-popover, .tpt-layout-popover:not([hidden]), .el-inline-dialog-backdrop, body > .menu"
    )
  ) {
    return false;
  }
  const container =
    rawEl.classList && typeof rawEl.classList.contains === "function" && rawEl.classList.contains("modal-container")
      ? rawEl
      : typeof rawEl.closest === "function"
      ? rawEl.closest(".modal-container") || rawEl
      : rawEl;
  const all = doc.querySelectorAll(".modal-container");
  if (!all || !all.length) return true;
  return all[all.length - 1] === container;
}

async function copyTextInHostWindow(anchorEl, text) {
  const str = String(text == null ? "" : text);
  const doc = (anchorEl && anchorEl.nodeType === 9) ? anchorEl : getDoc(anchorEl);
  const win = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);
  try {
    const nodeReq = getSafeDesktopRequire();
    const elMod = nodeReq ? nodeReq("electron") : null;
    if (elMod && elMod.clipboard && typeof elMod.clipboard.writeText === "function") {
      elMod.clipboard.writeText(str);
      if (typeof elMod.clipboard.readText === "function") {
        if (elMod.clipboard.readText() === str) return true;
      } else {
        return true;
      }
    }
  } catch (_) {}
  try {
    if (win && win.navigator && win.navigator.clipboard && typeof win.navigator.clipboard.writeText === "function") {
      await win.navigator.clipboard.writeText(str);
      try {
        if (typeof win.navigator.clipboard.readText === "function") {
          const probe = await win.navigator.clipboard.readText();
          if (str && !probe) throw new Error("Empty clipboard after writeText");
        }
      } catch (verifyErr) {
        if (verifyErr && /Empty clipboard/.test(String(verifyErr.message || ""))) throw verifyErr;
      }
      return true;
    }
  } catch (_) {}
  try {
    if (doc && doc.body && typeof doc.createElement === "function") {
      const ta = doc.createElement("textarea");
      ta.value = str;
      ta.setAttribute("readonly", "");
      ta.className = "aa-offscreen-measure";
      doc.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = typeof doc.execCommand === "function" ? Boolean(doc.execCommand("copy")) : false;
      if (ta.parentNode) ta.parentNode.removeChild(ta);
      if (ok) return true;
    }
  } catch (_) {}
  return false;
}

function syncActiveWindowForTarget(win) {
  if (!win || win.closed) return false;
  const g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  if (g.__aaSyncingActiveWindow) return false;
  try {
    if (typeof activeWindow !== "undefined" && activeWindow === win) return false;
  } catch (_) {}
  g.__aaSyncingActiveWindow = true;
  try {
    const EvCtor = (win && typeof win.FocusEvent === "function")
      ? win.FocusEvent
      : (typeof FocusEvent === "function" ? FocusEvent : Event);
    if (typeof win.dispatchEvent === "function") {
      win.dispatchEvent(new EvCtor("focus"));
      return true;
    }
  } catch (_) {
  } finally {
    g.__aaSyncingActiveWindow = false;
  }
  return false;
}

function closeObsidianMenuCleanly(menu) {
  if (!menu) return;
  try { if (typeof menu.closeSubmenu === "function") menu.closeSubmenu(); } catch (_) {}
  try { if (typeof menu.hide === "function") menu.hide(); } catch (_) {}
  try { if (typeof menu.close === "function") menu.close(); } catch (_) {}
  try {
    if (menu.dom && menu.dom.parentNode) {
      menu.dom.parentNode.removeChild(menu.dom);
    }
  } catch (_) {}
}

function dismissOrphanDomMenusInDoc(doc, allDocs) {
  if (!doc || typeof doc.querySelectorAll !== "function") return 0;
  let stale = doc.querySelectorAll("body > .menu");
  if (!stale || stale.length === 0) return 0;
  const g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  const fireHeadMousedown = (targetDoc) => {
    if (!targetDoc) return;
    const hostEl = targetDoc.head || targetDoc.documentElement;
    if (!hostEl || typeof hostEl.dispatchEvent !== "function") return;
    const w = targetDoc.defaultView || (typeof window !== "undefined" ? window : null);
    const MouseCtor = (w && typeof w.MouseEvent === "function")
      ? w.MouseEvent
      : (typeof MouseEvent === "function" ? MouseEvent : Event);
    g.__aaDispatchingMenuDismiss = true;
    try {
      hostEl.dispatchEvent(new MouseCtor("mousedown", { bubbles: true, cancelable: true }));
    } catch (_) {
    } finally {
      g.__aaDispatchingMenuDismiss = false;
    }
  };

  // First try native Obsidian Menu.handleClickOutside on the menu's own window so submenus + keyScope pop cleanly
  fireHeadMousedown(doc);
  stale = doc.querySelectorAll("body > .menu");

  // If a mis-bound menu attached its mousedown listener to a sibling popout/main window, trigger native close there too
  if (stale.length > 0 && Array.isArray(allDocs)) {
    for (let i = 0; i < allDocs.length; i++) {
      const other = allDocs[i];
      if (!other || other === doc) continue;
      fireHeadMousedown(other);
      stale = doc.querySelectorAll("body > .menu");
      if (stale.length === 0) break;
    }
  }

  // Last-resort DOM removal if any dead orphan .menu still survives
  let removed = 0;
  stale = doc.querySelectorAll("body > .menu");
  for (let i = 0; i < stale.length; i++) {
    if (stale[i] && stale[i].parentNode) {
      try {
        stale[i].parentNode.removeChild(stale[i]);
        removed++;
      } catch (_) {}
    }
  }
  return removed;
}

function dismissActiveWorkspaceMenu(targetDoc, app) {
  const g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  const rec = g.__aaActiveWorkspaceMenu;
  if (rec) {
    g.__aaActiveWorkspaceMenu = null;
    if (typeof rec.cleanup === "function") {
      try { rec.cleanup(); } catch (_) {}
    }
    if (rec.menu) {
      closeObsidianMenuCleanly(rec.menu);
    }
  }
  const guardApp = app || (rec && rec.app) || (typeof window !== "undefined" && window.app) || null;
  if (guardApp && guardApp.__aaMultiWindowMenuGuard && typeof guardApp.__aaMultiWindowMenuGuard.dismissAllMenus === "function") {
    try {
      guardApp.__aaMultiWindowMenuGuard.dismissAllMenus({ targetDoc: targetDoc || null, skipWorkspaceActive: true });
    } catch (_) {}
  }
  const docsToSweep = [];
  const pushDoc = (d) => {
    if (d && typeof d.querySelectorAll === "function" && docsToSweep.indexOf(d) === -1) docsToSweep.push(d);
  };
  pushDoc(targetDoc);
  if (rec && rec.doc) pushDoc(rec.doc);
  if (guardApp) {
    const openDocs = collectWorkspaceOpenDocs(guardApp, targetDoc || (rec && rec.doc) || null);
    for (let i = 0; i < openDocs.length; i++) pushDoc(openDocs[i]);
  }
  if (typeof document !== "undefined") pushDoc(document);
  for (let dIdx = 0; dIdx < docsToSweep.length; dIdx++) {
    const sweepDoc = docsToSweep[dIdx];
    try {
      if (sweepDoc && sweepDoc.__aaFloatingSuiteDocks && typeof sweepDoc.__aaFloatingSuiteDocks.forEach === "function") {
        Array.from(sweepDoc.__aaFloatingSuiteDocks).forEach((d) => {
          if (d && typeof d.destroyPop === "function" && !(typeof d.isPinned === "function" && d.isPinned())) {
            d.destroyPop();
          }
        });
      } else if (sweepDoc && sweepDoc.__aaActiveFloatingSuiteDock && typeof sweepDoc.__aaActiveFloatingSuiteDock.destroyPop === "function") {
        if (!(typeof sweepDoc.__aaActiveFloatingSuiteDock.isPinned === "function" && sweepDoc.__aaActiveFloatingSuiteDock.isPinned())) {
          sweepDoc.__aaActiveFloatingSuiteDock.destroyPop();
        }
      }
    } catch (_) {}
    try {
      if (sweepDoc && typeof sweepDoc.__aaCloseRibbonFlyout === "function") {
        sweepDoc.__aaCloseRibbonFlyout();
      }
    } catch (_) {}
    try {
      dismissOrphanDomMenusInDoc(sweepDoc, docsToSweep);
    } catch (_) {}
  }
}

if (typeof globalThis !== "undefined") {
  globalThis.__aaDismissActiveWorkspaceMenu = dismissActiveWorkspaceMenu;
}

function resolveDocAndLeafFromContext(app, ctxA, ctxB) {
  let hostDoc = null;
  let ownerLeaf = null;
  const tryEl = (el) => {
    if (!el) return;
    if (!hostDoc) {
      if (el.nodeType === 9) hostDoc = el;
      else if (el.ownerDocument) hostDoc = el.ownerDocument;
      else if (el.document && el.document.nodeType === 9) hostDoc = el.document;
    }
  };
  if (ctxA && ctxA.leaf) ownerLeaf = ctxA.leaf;
  else if (ctxB && ctxB.leaf) ownerLeaf = ctxB.leaf;
  else if (ctxA && ctxA.containerEl && typeof ctxA.getViewState === "function") ownerLeaf = ctxA;
  else if (ctxB && ctxB.containerEl && typeof ctxB.getViewState === "function") ownerLeaf = ctxB;

  tryEl(ctxA && ctxA.containerEl);
  tryEl(ctxA && ctxA.cm && ctxA.cm.dom);
  tryEl(ctxB && ctxB.containerEl);
  tryEl(ctxB && ctxB.cm && ctxB.cm.dom);
  tryEl(ownerLeaf && ownerLeaf.containerEl);

  if (!ownerLeaf && hostDoc && app && app.workspace && typeof app.workspace.iterateAllLeaves === "function") {
    const recentLeaf = typeof app.workspace.getMostRecentLeaf === "function" ? app.workspace.getMostRecentLeaf() : null;
    if (recentLeaf && recentLeaf.containerEl && recentLeaf.containerEl.ownerDocument === hostDoc) {
      ownerLeaf = recentLeaf;
    }
  }
  if (!hostDoc) {
    hostDoc = (typeof activeDocument !== "undefined" && activeDocument) || (typeof document !== "undefined" ? document : null);
  }
  return {
    hostDoc,
    ownerLeaf,
    ownerViewType: ownerLeaf && ownerLeaf.view && typeof ownerLeaf.view.getViewType === "function" ? String(ownerLeaf.view.getViewType() || "") : "",
    ownerFilePath: ownerLeaf && ownerLeaf.view && ownerLeaf.view.file && ownerLeaf.view.file.path ? String(ownerLeaf.view.file.path) : "",
  };
}

function installSuiteMultiWindowMenuGuard(app, ownerId) {
  if (!app || !app.workspace) return null;
  const key = String(ownerId || "suite");
  void ensureFrontmatterPropertyMapLoaded(app);
  ensureSuiteRibbonConsolidator(app, key);
  let guard = app.__aaMultiWindowMenuGuard;
  if (guard && !guard.disposed) {
    guard.owners.add(key);
    if (typeof guard.syncOpenWindows === "function") guard.syncOpenWindows();
    return guard;
  }

  const g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  const trackedMenus = new Set();
  const winCleanups = new Map();
  const wsRefs = [];
  const pendingTimers = new Set();

  const getAllDocs = () => collectWorkspaceOpenDocs(app, null);

  const pruneDisconnected = () => {
    const now = Date.now();
    for (const rec of Array.from(trackedMenus)) {
      if (!rec || !rec.menu) {
        trackedMenus.delete(rec);
        continue;
      }
      if (rec.menu.dom && !rec.menu.dom.isConnected && now - rec.openedAt > 400) {
        trackedMenus.delete(rec);
      }
    }
  };

  const dismissAllMenus = (opts) => {
    const o = opts && typeof opts === "object" ? opts : {};
    const exceptMenu = o.except || null;
    const onlyWin = o.onlyWin || null;
    const exceptWin = o.exceptWin || null;
    const allDocs = getAllDocs();

    if (!o.skipWorkspaceActive && g.__aaActiveWorkspaceMenu) {
      const wrec = g.__aaActiveWorkspaceMenu;
      const wWin = (wrec.doc && wrec.doc.defaultView) || null;
      const matchesWin = (!onlyWin || wWin === onlyWin) && (!exceptWin || wWin !== exceptWin);
      if (matchesWin && (!exceptMenu || wrec.menu !== exceptMenu)) {
        g.__aaActiveWorkspaceMenu = null;
        if (typeof wrec.cleanup === "function") {
          try { wrec.cleanup(); } catch (_) {}
        }
        closeObsidianMenuCleanly(wrec.menu);
      }
    }

    for (const rec of Array.from(trackedMenus)) {
      if (!rec || !rec.menu) {
        trackedMenus.delete(rec);
        continue;
      }
      if (exceptMenu && rec.menu === exceptMenu) continue;
      if (onlyWin && rec.hostWin !== onlyWin) continue;
      if (exceptWin && rec.hostWin === exceptWin) continue;
      trackedMenus.delete(rec);
      closeObsidianMenuCleanly(rec.menu);
    }

    if (o.sweepOrphans) {
      for (let i = 0; i < allDocs.length; i++) {
        const d = allDocs[i];
        const dw = d && d.defaultView;
        if (onlyWin && dw !== onlyWin) continue;
        if (exceptWin && dw === exceptWin) continue;
        dismissOrphanDomMenusInDoc(d, allDocs);
      }
    }
  };

  const trackMenu = (menu, hostDoc, ownerInfo) => {
    if (!menu) return;
    pruneDisconnected();
    const doc = hostDoc || (typeof activeDocument !== "undefined" && activeDocument) || (typeof document !== "undefined" ? document : null);
    const hostWin = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);
    if (hostWin) {
      attachWindow(hostWin);
      syncActiveWindowForTarget(hostWin);
    }
    dismissAllMenus({ except: menu, sweepOrphans: true });
    const info = ownerInfo || {};
    trackedMenus.add({
      menu,
      hostDoc: doc,
      hostWin,
      ownerLeaf: info.ownerLeaf || null,
      ownerViewType: info.ownerViewType || "",
      ownerFilePath: info.ownerFilePath || "",
      openedAt: Date.now(),
    });
  };

  const attachWindow = (win) => {
    if (!win || win.closed || winCleanups.has(win)) return;
    const doc = win.document;
    if (!doc || typeof doc.addEventListener !== "function") return;
    const handlers = [];
    const bind = (target, type, fn, capture) => {
      if (!target || typeof target.addEventListener !== "function") return;
      target.addEventListener(type, fn, capture);
      handlers.push({ target, type, fn, capture });
    };

    const isInsideMenuOrActiveAnchor = (tgt) => {
      if (!tgt) return false;
      if (typeof tgt.closest === "function" && tgt.closest(".menu")) return true;
      const wrec = g.__aaActiveWorkspaceMenu;
      if (wrec && wrec.anchorEl && (tgt === wrec.anchorEl || (typeof wrec.anchorEl.contains === "function" && wrec.anchorEl.contains(tgt)))) {
        return true;
      }
      return false;
    };

    const onOutsidePointer = (ev) => {
      if (g.__aaDispatchingMenuDismiss) return;
      syncActiveWindowForTarget(win);
      if (isInsideMenuOrActiveAnchor(ev && ev.target)) return;
      const hadMenuInDoc = Boolean(doc.querySelector("body > .menu"));
      dismissAllMenus({ exceptWin: null, sweepOrphans: false });
      // Immediately clear any menus left open in OTHER windows
      const allDocs = getAllDocs();
      for (let i = 0; i < allDocs.length; i++) {
        const other = allDocs[i];
        if (other && other !== doc && other.querySelector("body > .menu")) {
          dismissOrphanDomMenusInDoc(other, allDocs);
        }
      }
      // If a menu was ALREADY open in this doc and survives Obsidian's native click-outside, dismiss it cleanly on next tick
      if (hadMenuInDoc) {
        const sched = (win && typeof win.setTimeout === "function") ? win.setTimeout.bind(win) : setTimeout;
        const t = sched(() => {
          pendingTimers.delete(t);
          if (guard.disposed || win.closed) return;
          if (doc.querySelector("body > .menu")) {
            // Only sweep if no fresh menu was legitimately opened during this exact pointer cycle
            let hasFresh = false;
            const now = Date.now();
            for (const rec of trackedMenus) {
              if (rec.hostDoc === doc && now - rec.openedAt < 40) { hasFresh = true; break; }
            }
            if (!hasFresh) {
              dismissOrphanDomMenusInDoc(doc, getAllDocs());
            }
          }
        }, 0);
        pendingTimers.add(t);
      }
    };

    const onContextMenu = (ev) => {
      if (g.__aaDispatchingMenuDismiss) return;
      // CRITICAL: resync Obsidian activeWindow BEFORE Obsidian builds/shows the new context menu
      syncActiveWindowForTarget(win);
      if (ev && ev.target && typeof ev.target.closest === "function" && ev.target.closest(".menu")) return;
      // Dismiss ANY open menu across ALL windows BEFORE the new menu opens -> zero duplicate stacked menus!
      dismissAllMenus({ sweepOrphans: true });
    };

    const onKeyDown = (ev) => {
      if (!ev || ev.key !== "Escape") return;
      if (trackedMenus.size === 0 && !g.__aaActiveWorkspaceMenu && !doc.querySelector("body > .menu")) return;
      dismissAllMenus({ onlyWin: win, sweepOrphans: false });
      const sched = (win && typeof win.setTimeout === "function") ? win.setTimeout.bind(win) : setTimeout;
      const t = sched(() => {
        pendingTimers.delete(t);
        if (guard.disposed || win.closed) return;
        if (doc.querySelector("body > .menu")) {
          dismissOrphanDomMenusInDoc(doc, getAllDocs());
        }
      }, 0);
      pendingTimers.add(t);
    };

    const onFocusChange = () => {
      try {
        if (win.electronWindow && typeof win.electronWindow.isFocused === "function") {
          const isFocused = Boolean(win.electronWindow.isFocused());
          if (isFocused) {
            syncActiveWindowForTarget(win);
            dismissAllMenus({ exceptWin: win, sweepOrphans: true });
          } else {
            dismissAllMenus({ onlyWin: win, sweepOrphans: true });
          }
        }
      } catch (_) {}
    };

    const onBlur = () => {
      dismissAllMenus({ onlyWin: win, sweepOrphans: true });
    };

    const onVisibility = () => {
      if (doc.hidden || (typeof doc.visibilityState === "string" && doc.visibilityState !== "visible")) {
        dismissAllMenus({ onlyWin: win, sweepOrphans: true });
      }
    };

    const detachWin = () => {
      dismissAllMenus({ onlyWin: win, sweepOrphans: true });
      for (let i = 0; i < handlers.length; i++) {
        const h = handlers[i];
        try { h.target.removeEventListener(h.type, h.fn, h.capture); } catch (_) {}
      }
      handlers.length = 0;
      winCleanups.delete(win);
    };

    bind(doc, "pointerdown", onOutsidePointer, true);
    bind(doc, "mousedown", onOutsidePointer, true);
    bind(doc, "contextmenu", onContextMenu, true);
    bind(doc, "keydown", onKeyDown, true);
    bind(doc, "visibilitychange", onVisibility, false);
    bind(win, "focuschange", onFocusChange, false);
    bind(win, "blur", onBlur, false);
    bind(win, "pagehide", detachWin, false);

    winCleanups.set(win, detachWin);
  };

  const syncOpenWindows = () => {
    const docs = getAllDocs();
    for (let i = 0; i < docs.length; i++) {
      const w = docs[i] && docs[i].defaultView;
      if (w) attachWindow(w);
    }
    if (typeof window !== "undefined") attachWindow(window);
  };

  const dismissOnLeafOrLayoutChange = (reason, newLeaf) => {
    pruneDisconnected();
    const now = Date.now();
    const newLeafDoc = newLeaf && newLeaf.containerEl ? newLeaf.containerEl.ownerDocument : null;
    for (const rec of Array.from(trackedMenus)) {
      let shouldClose = false;
      const leaf = rec.ownerLeaf;
      if (leaf) {
        const curType = leaf.view && typeof leaf.view.getViewType === "function" ? String(leaf.view.getViewType() || "") : "";
        const curPath = leaf.view && leaf.view.file && leaf.view.file.path ? String(leaf.view.file.path) : "";
        const detached = Boolean(leaf.containerEl && !leaf.containerEl.isConnected);
        if (detached || (rec.ownerViewType && curType !== rec.ownerViewType) || (rec.ownerFilePath && curPath !== rec.ownerFilePath)) {
          shouldClose = true;
        }
      } else if (reason === "layout-change") {
        shouldClose = true;
      }
      if (!shouldClose && reason === "active-leaf-change") {
        if (newLeafDoc && rec.hostDoc && newLeafDoc !== rec.hostDoc) {
          shouldClose = true;
        } else if (now - rec.openedAt > 250 && leaf && newLeaf && newLeaf !== leaf) {
          shouldClose = true;
        }
      }
      if (shouldClose) {
        trackedMenus.delete(rec);
        closeObsidianMenuCleanly(rec.menu);
      }
    }
    // Also sweep untracked menus when a tab closes to an empty view or workspace layout changes after menu settle
    if (reason === "layout-change") {
      const allDocs = getAllDocs();
      for (let i = 0; i < allDocs.length; i++) {
        const d = allDocs[i];
        if (!d || typeof d.querySelector !== "function" || !d.querySelector("body > .menu")) continue;
        let hasLiveTracked = false;
        for (const rec of trackedMenus) {
          if (rec.hostDoc === d) { hasLiveTracked = true; break; }
        }
        if (!hasLiveTracked && !(g.__aaActiveWorkspaceMenu && g.__aaActiveWorkspaceMenu.doc === d)) {
          dismissOrphanDomMenusInDoc(d, allDocs);
        }
      }
    }
  };

  const bindWs = (evtName, fn) => {
    if (typeof app.workspace.on === "function") {
      try {
        const ref = app.workspace.on(evtName, fn);
        if (ref) wsRefs.push(ref);
      } catch (_) {}
    }
  };

  bindWs("editor-menu", (menu, editor, info) => {
    const ctx = resolveDocAndLeafFromContext(app, info, editor);
    trackMenu(menu, ctx.hostDoc, ctx);
  });
  bindWs("file-menu", (menu, _file, _source, leaf) => {
    const ctx = resolveDocAndLeafFromContext(app, leaf, null);
    trackMenu(menu, ctx.hostDoc, ctx);
  });
  bindWs("leaf-menu", (menu, leaf) => {
    const ctx = resolveDocAndLeafFromContext(app, leaf, null);
    trackMenu(menu, ctx.hostDoc, ctx);
  });
  bindWs("active-leaf-change", (leaf) => {
    dismissOnLeafOrLayoutChange("active-leaf-change", leaf);
  });
  bindWs("layout-change", () => {
    syncOpenWindows();
    dismissOnLeafOrLayoutChange("layout-change", null);
  });
  bindWs("window-open", (wsWin) => {
    const w = (wsWin && wsWin.win) || (wsWin && wsWin.doc && wsWin.doc.defaultView) || null;
    if (w) attachWindow(w);
  });
  bindWs("window-close", (wsWin) => {
    const w = (wsWin && wsWin.win) || (wsWin && wsWin.doc && wsWin.doc.defaultView) || null;
    if (w && winCleanups.has(w)) {
      try { winCleanups.get(w)(); } catch (_) {}
    }
  });

  guard = {
    disposed: false,
    owners: new Set([key]),
    trackedMenus,
    attachWindow,
    syncOpenWindows,
    trackMenu,
    dismissAllMenus,
    dispose() {
      if (this.disposed) return;
      this.disposed = true;
      for (const t of Array.from(pendingTimers)) {
        try { clearTimeout(t); } catch (_) {}
      }
      pendingTimers.clear();
      dismissAllMenus({ sweepOrphans: false });
      for (const fn of Array.from(winCleanups.values())) {
        try { fn(); } catch (_) {}
      }
      winCleanups.clear();
      for (let i = 0; i < wsRefs.length; i++) {
        try {
          if (typeof app.workspace.offref === "function") app.workspace.offref(wsRefs[i]);
        } catch (_) {}
      }
      wsRefs.length = 0;
      if (app.__aaMultiWindowMenuGuard === this) {
        delete app.__aaMultiWindowMenuGuard;
      }
    },
  };

  app.__aaMultiWindowMenuGuard = guard;
  syncOpenWindows();
  return guard;
}

function teardownSuiteMultiWindowMenuGuard(app, ownerId) {
  teardownSuiteRibbonConsolidator(app, ownerId);
  if (!app || !app.__aaMultiWindowMenuGuard) return false;
  const guard = app.__aaMultiWindowMenuGuard;
  const key = String(ownerId || "suite");
  guard.owners.delete(key);
  if (guard.owners.size === 0) {
    guard.dispose();
    return true;
  }
  return false;
}

function showTrackedWorkspaceMenu(app, menu, anchorEl, ev, opts) {
  if (!menu) return false;
  const o = opts && typeof opts === "object" ? opts : {};
  const triggerEl = anchorEl || (ev && (ev.currentTarget || ev.target)) || null;
  const doc = o.doc || (triggerEl && triggerEl.ownerDocument) || (ev && ev.view && ev.view.document) || getDoc(triggerEl);
  const hostWin = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);

  if (app && app.__aaMultiWindowMenuGuard && typeof app.__aaMultiWindowMenuGuard.syncOpenWindows === "function") {
    try { app.__aaMultiWindowMenuGuard.syncOpenWindows(); } catch (_) {}
  }
  if (hostWin) syncActiveWindowForTarget(hostWin);
  dismissActiveWorkspaceMenu(doc, app);

  if (typeof menu.setParentElement === "function" && anchorEl) {
    try { menu.setParentElement(anchorEl); } catch (_) {}
  }

  const g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  const docs = collectWorkspaceOpenDocs(app, doc);
  let cleaned = false;
  let armTimer = null;
  const boundHandlers = [];
  const addBound = (target, type, fn, capture) => {
    if (!target || typeof target.addEventListener !== "function") return;
    target.addEventListener(type, fn, capture);
    boundHandlers.push({ target, type, fn, capture });
  };
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (armTimer) {
      cancelInWin(hostWin, armTimer);
      armTimer = null;
    }
    for (let i = 0; i < boundHandlers.length; i++) {
      const bh = boundHandlers[i];
      try { bh.target.removeEventListener(bh.type, bh.fn, bh.capture); } catch (_) {}
    }
    boundHandlers.length = 0;
    if (g.__aaActiveWorkspaceMenu && g.__aaActiveWorkspaceMenu.menu === menu) {
      g.__aaActiveWorkspaceMenu = null;
    }
  };

  const rec = { menu, anchorEl: anchorEl || null, doc, app: app || null, cleanup };
  g.__aaActiveWorkspaceMenu = rec;

  if (typeof menu.onHide === "function") {
    const prevHide = typeof menu.hideCallback === "function" ? menu.hideCallback : null;
    try {
      menu.onHide(() => {
        cleanup();
        if (prevHide) prevHide();
      });
    } catch (_) {}
  }

  try {
    if (o.position && typeof menu.showAtPosition === "function") {
      menu.showAtPosition(o.position, doc);
    } else if (anchorEl && !o.useEventPosition && typeof anchorEl.getBoundingClientRect === "function" && typeof menu.showAtPosition === "function") {
      const r = anchorEl.getBoundingClientRect();
      const vw = (hostWin && hostWin.innerWidth) || 1200;
      const vh = (hostWin && hostWin.innerHeight) || 800;
      const pos = {
        x: Math.max(8, Math.min(vw - 24, Math.round(r.left))),
        y: Math.max(8, Math.min(vh - 24, Math.round(o.preferAbove ? r.top : (r.bottom + 4)))),
      };
      menu.showAtPosition(pos, doc);
    } else if (ev && typeof menu.showAtMouseEvent === "function") {
      menu.showAtMouseEvent(ev);
    } else if (typeof menu.showAtPosition === "function") {
      menu.showAtPosition({ x: (ev && ev.clientX) || 120, y: (ev && ev.clientY) || 60 }, doc);
    }
  } catch (_) {
    cleanup();
    return false;
  }

  const isInsideMenu = (target) => Boolean(target && typeof target.closest === "function" && target.closest(".menu"));
  const isOnAnchor = (target) =>
    Boolean(anchorEl && target && (target === anchorEl || (typeof anchorEl.contains === "function" && anchorEl.contains(target))));
  const suppressedAnchors = g.__aaSuppressedMenuAnchors || null;

  const onFocusLost = () => dismissActiveWorkspaceMenu(doc, app);
  const onFocusChange = (w) => () => {
    try {
      if (w && w.electronWindow && typeof w.electronWindow.isFocused === "function" && !w.electronWindow.isFocused()) {
        dismissActiveWorkspaceMenu(doc, app);
      }
    } catch (_) {}
  };
  const onVisibility = (vev) => {
    const d = (vev && vev.target) || doc;
    if (!d || d.hidden || (typeof d.visibilityState === "string" && d.visibilityState !== "visible")) {
      dismissActiveWorkspaceMenu(doc, app);
    }
  };

  const seenWins = new Set();
  for (let i = 0; i < docs.length; i++) {
    const d = docs[i];
    addBound(d, "visibilitychange", onVisibility, false);
    const w = d && d.defaultView;
    if (w && !seenWins.has(w)) {
      seenWins.add(w);
      addBound(w, "blur", onFocusLost, false);
      addBound(w, "focuschange", onFocusChange(w), false);
    }
  }
  if (hostWin && !seenWins.has(hostWin)) {
    seenWins.add(hostWin);
    addBound(hostWin, "blur", onFocusLost, false);
    addBound(hostWin, "focuschange", onFocusChange(hostWin), false);
  }
  if (hostWin) addBound(hostWin, "pagehide", onFocusLost, false);

  const scheduleArm = (hostWin && typeof hostWin.setTimeout === "function") ? hostWin.setTimeout.bind(hostWin) : setTimeout;
  armTimer = scheduleArm(() => {
    armTimer = null;
    if (g.__aaActiveWorkspaceMenu !== rec) return;
    const onOutsidePointer = (mev) => {
      if (g.__aaDispatchingMenuDismiss) return;
      if (isInsideMenu(mev && mev.target)) return;
      if (isOnAnchor(mev && mev.target) && suppressedAnchors) {
        suppressedAnchors.set(anchorEl, Date.now() + 320);
      }
      dismissActiveWorkspaceMenu(doc, app);
    };
    const onFocusIn = (fev) => {
      const tgt = fev && fev.target;
      if (!tgt || tgt === doc || tgt === hostWin || (doc && tgt === doc.body)) return;
      if (isInsideMenu(tgt) || isOnAnchor(tgt)) return;
      dismissActiveWorkspaceMenu(doc, app);
    };
    const onKey = (kev) => {
      if (kev && kev.key === "Escape") dismissActiveWorkspaceMenu(doc, app);
    };
    for (let i = 0; i < docs.length; i++) {
      const d = docs[i];
      addBound(d, "pointerdown", onOutsidePointer, true);
      addBound(d, "mousedown", onOutsidePointer, true);
      addBound(d, "contextmenu", onOutsidePointer, true);
      addBound(d, "focusin", onFocusIn, true);
      addBound(d, "keydown", onKey, true);
    }
  }, 0);

  return true;
}

function openModalInHostDoc(modal, sourceEl) {
  if (!modal || typeof modal.open !== "function") return modal;
  const doc = (sourceEl && sourceEl.nodeType === 9) ? sourceEl : getDoc(sourceEl);
  if (doc) modal.hostDoc = doc;
  if (sourceEl && !modal.sourceEl) modal.sourceEl = sourceEl;
  dismissActiveWorkspaceMenu(doc);
  const win = doc && doc.defaultView ? doc.defaultView : null;
  try {
    if (win && typeof win.focus === "function") win.focus();
  } catch (_) {}

  // Adopt connected container into target hostDoc BEFORE subclass onOpen() runs so ResizeObserver/ownerDocument match
  const hadOwnOnOpen = Object.prototype.hasOwnProperty.call(modal, "onOpen");
  const prevOnOpen = modal.onOpen;
  if (doc && doc.body && typeof prevOnOpen === "function") {
    modal.onOpen = function (...args) {
      try {
        if (
          this.containerEl &&
          this.containerEl.isConnected &&
          (this.containerEl.ownerDocument !== doc || this.containerEl.parentNode !== doc.body)
        ) {
          doc.body.appendChild(this.containerEl);
        }
      } catch (_) {}
      return prevOnOpen.apply(this, args);
    };
  }

  let opened;
  try {
    opened = modal.open();
  } finally {
    if (doc && doc.body && typeof prevOnOpen === "function") {
      if (hadOwnOnOpen) modal.onOpen = prevOnOpen;
      else delete modal.onOpen;
    }
  }

  // Delegating wrappers (e.g. QuickGuideModal.open() -> openStudioGuideModal) never connect wrapper.containerEl;
  // return the delegated modal and NEVER append an empty disconnected ghost .modal-container!
  if (opened && opened !== modal && opened.containerEl) {
    return opened;
  }
  if (!modal.containerEl || !modal.containerEl.isConnected) {
    return modal;
  }

  try {
    if (doc && modal.containerEl && (modal.containerEl.ownerDocument !== doc || modal.containerEl.parentNode !== doc.body) && doc.body) {
      doc.body.appendChild(modal.containerEl);
    }
    ensureAccessibleModalClose(modal);
    if (win && typeof win.addEventListener === "function" && !modal.__aaHostEscBound) {
      modal.__aaHostEscBound = true;
      const onKey = (ev) => {
        if (ev.key === "Escape") {
          if (ev.defaultPrevented || ev.__aaEscapeHandled || (doc && doc.__aaModalClosedOnTick)) return;
          if (!isTopmostModalInDoc(modal.containerEl || modal.modalEl)) return;
          ev.__aaEscapeHandled = true;
          if (doc) {
            doc.__aaModalClosedOnTick = true;
            Promise.resolve().then(() => {
              doc.__aaModalClosedOnTick = false;
            });
          }
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
          modal.close();
        }
      };
      const onWinPageHide = () => {
        try { modal.close(); } catch (_) {}
      };
      win.addEventListener("keydown", onKey, true);
      const isSecondaryWin = typeof window !== "undefined" && win !== window;
      if (isSecondaryWin) {
        try { win.addEventListener("pagehide", onWinPageHide, { once: true }); } catch (_) {}
      }
      const origOnClose = typeof modal.onClose === "function" ? modal.onClose.bind(modal) : null;
      modal.onClose = function (...args) {
        try { win.removeEventListener("keydown", onKey, true); } catch (_) {}
        if (isSecondaryWin) {
          try { win.removeEventListener("pagehide", onWinPageHide); } catch (_) {}
        }
        modal.__aaHostEscBound = false;
        let ret;
        try {
          if (origOnClose) ret = origOnClose(...args);
        } finally {
          // Detach reparented popout modal shells so Obsidian never leaves an orphaned dark .modal-bg behind
          try {
            if (
              modal.containerEl &&
              typeof document !== "undefined" &&
              modal.containerEl.ownerDocument !== document &&
              modal.containerEl.parentNode
            ) {
              modal.containerEl.parentNode.removeChild(modal.containerEl);
            }
          } catch (_) {}
        }
        return ret;
      };
    }
  } catch (_) {}
  return modal;
}

function setCssVar(el, name, value) {
  if (!el || !el.style) return;
  if (typeof el.style.setProperty === "function") {
    el.style.setProperty(name, value);
  } else {
    el.style[name] = value;
  }
}

function getTheme(el) {
  const doc = getDoc(el);
  return doc && doc.body && doc.body.classList && typeof doc.body.classList.contains === "function" && doc.body.classList.contains("theme-light")
    ? "light"
    : "dark";
}

function appendSafeSvg(host, svgMarkup) {
  if (!host || !svgMarkup || typeof DOMParser !== "function") return;
  try {
    const parsed = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    const svgRoot = parsed && parsed.documentElement;
    if (svgRoot && svgRoot.nodeName && svgRoot.nodeName.toLowerCase() === "svg") {
      if (typeof svgRoot.removeAttribute === "function") svgRoot.removeAttribute("aria-label");
      const doc = getDoc(host);
      if (doc && typeof doc.importNode === "function") {
        const docUrlBase = String(doc.URL || "").split("#")[0];
        const baseUriBase = String(doc.baseURI || "").split("#")[0];
        const hasPopoutBaseMismatch = Boolean(
          docUrlBase &&
            baseUriBase &&
            docUrlBase !== baseUriBase &&
            typeof doc.createElementNS === "function" &&
            typeof XMLSerializer === "function" &&
            String(svgMarkup).indexOf("url(#") !== -1 &&
            !(typeof svgRoot.querySelector === "function" && svgRoot.querySelector("[data-guide-step]"))
        );
        if (hasPopoutBaseMismatch) {
          const ns = "http://www.w3.org/2000/svg";
          const wrap = doc.createElementNS(ns, "svg");
          const copyAttrs = ["viewBox", "width", "height", "role", "aria-label", "aria-hidden", "class"];
          for (let i = 0; i < copyAttrs.length; i++) {
            const a = copyAttrs[i];
            if (svgRoot.hasAttribute(a)) wrap.setAttribute(a, svgRoot.getAttribute(a));
          }
          const vbRaw = String(svgRoot.getAttribute("viewBox") || "").trim();
          const vb = vbRaw ? vbRaw.split(/[\s,]+/) : ["0", "0", svgRoot.getAttribute("width") || "76", svgRoot.getAttribute("height") || "46"];
          const img = doc.createElementNS(ns, "image");
          img.setAttribute("x", vb[0] || "0");
          img.setAttribute("y", vb[1] || "0");
          img.setAttribute("width", vb[2] || "100%");
          img.setAttribute("height", vb[3] || "100%");
          img.setAttribute("href", "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svgRoot)));
          wrap.appendChild(img);
          host.appendChild(wrap);
          return;
        }
        host.appendChild(doc.importNode(svgRoot, true));
      }
    }
  } catch (_) {}
}

function renderAporiaEmblemSvg(theme, size) {
  const isLight = theme === "light";
  const sz = size || 15;
  const ring = isLight ? "#4F46E5" : "#6366F1";
  const spark = isLight ? "#7C3AED" : "#A78BFA";
  const apex = isLight ? "#6D28D9" : "#8B5CF6";
  const bar = isLight ? "#5B21B6" : "#7C3AED";
  const nodeStroke = isLight ? "#DDD6FE" : "#C4B5FD";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" width="${sz}" height="${sz}" role="img" aria-label="Aporia Atelier">`,
    `<path d="M 19.8 4.2 A 11.4 11.4 0 1 0 23.8 8.2" fill="none" stroke="${ring}" stroke-width="1.75" stroke-linecap="round"/>`,
    `<circle cx="22.3" cy="5.7" r="1.5" fill="${spark}"/>`,
    `<path d="M 8.6 20.4 L 14 7.0 L 19.4 20.4" fill="none" stroke="${apex}" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<line x1="10.6" y1="15.8" x2="17.4" y2="15.8" stroke="${bar}" stroke-width="1.45" stroke-linecap="round"/>`,
    `<circle cx="14" cy="15.8" r="1.75" fill="${bar}" stroke="${nodeStroke}" stroke-width="0.9"/>`,
    `</svg>`,
  ].join("");
}

function isStagePluginActive(app, stage) {
  if (!app || !stage || !stage.obsidianPluginId) return false;
  const enabled = app.plugins && app.plugins.enabledPlugins;
  if (enabled && typeof enabled.has === "function" && enabled.has(stage.obsidianPluginId)) return true;
  const reg = typeof window !== "undefined" ? window.__researcherSuiteRegistry : null;
  if (reg && typeof reg.getPlugin === "function" && reg.getPlugin(stage.obsidianPluginId)) return true;
  return false;
}

function collectObsidianPipelineTelemetry(app, originStageId) {
  const activeStageIds = [];
  for (const st of pipeCore.PIPELINE_STAGES) {
    if (isStagePluginActive(app, st)) activeStageIds.push(st.id);
  }
  let paletteSlots = null;
  let objectiveCount = 0;
  let zoteroOnline = false;
  try {
    const plugs = (app && app.plugins && app.plugins.plugins) || {};
    const tpt = plugs["taxonomy-pdf-triage"];
    const tnt = plugs["taxonomy-notetaker"];
    const tzs = plugs["taxonomy-zotero-sync"];
    if (tpt && typeof tpt.resolveActiveTaxonomy === "function") {
      const tax = tpt.resolveActiveTaxonomy();
      if (tax && Array.isArray(tax.slots)) paletteSlots = tax.slots;
    } else if (tnt && tnt.settings && Array.isArray(tnt.settings.slots)) {
      paletteSlots = tnt.settings.slots;
    }
    if (tpt && tpt.settings && Array.isArray(tpt.settings.researchProfiles)) {
      objectiveCount = tpt.settings.researchProfiles.filter((p) => p && p.enabled !== false).length;
    }
    if (tzs && typeof tzs.getHealth === "function") {
      const h = tzs.getHealth();
      zoteroOnline = Boolean(h && h.zoteroLocalOnline);
    }
  } catch (_) {}
  return pipeCore.computePipelineCohesionSummary(activeStageIds, {
    paletteSlots,
    objectiveCount,
    zoteroOnline,
    originStageId,
  });
}

function launchStagePlugin(app, stage) {
  if (!app || !stage) return false;
  const cmds = app.commands && app.commands.commands ? app.commands.commands : {};
  if (stage.obsidianOpenCmd && cmds[stage.obsidianOpenCmd]) {
    app.commands.executeCommandById(stage.obsidianOpenCmd);
    return true;
  }
  const fallback = Object.keys(cmds).find((id) => id.startsWith(stage.obsidianPluginId + ":open-"));
  if (fallback) {
    app.commands.executeCommandById(fallback);
    return true;
  }
  new Notice(`${stage.obsidianPluginName} is not enabled in this vault.`);
  return false;
}

class AporiaPipelineGuideModal extends Modal {
  constructor(app, originStageId, initialPage) {
    super(app);
    this.originStage = pipeCore.getPipelineStageById(originStageId);
    this.activePage = initialPage || "overview";
  }

  onOpen() {
    this.modalEl.addClass("aa-pipe-modal");
    this.modalEl.__aaPipeGuideModal = this;
    this._cssChangeRef =
      this.app && this.app.workspace && typeof this.app.workspace.on === "function"
        ? this.app.workspace.on("css-change", () => {
            if (this.contentEl && this.contentEl.isConnected) this.render();
          })
        : null;
    this.render();
  }

  render() {
    const box = this.contentEl;
    box.empty();
    const theme = getTheme(box);
    const isLight = theme === "light";

    // Unified Branded Header (76x46 Bento + micro stage pill under Bento + ALL-CAPS colored title + 1-line subtitle)
    const uhead = renderUnifiedHeader(box, this.app, {
      variant: "modal",
      extraClass: "aa-pipe-head",
      tone: "aporia",
      stageId: this.originStage && this.originStage.id ? this.originStage.id : "l0",
      bentoSvg: pipeCore.renderPipelineHeaderBentoSVG(theme),
      title: "Aporia Atelier — Research Pipeline Guide",
      subtitle: "Click any stage step below to explore its role, workflow handoffs, and companion Obsidian + Zotero plugins.",
    });
    const brandPair = uhead.rightEl;
    appendBetaBadge(brandPair, this.app, {
      sourcePluginId: this.originStage && this.originStage.obsidianPluginId,
      sourcePluginName: "Aporia Atelier Pipeline Guide",
    });
    appendSuiteDoctorButton(brandPair, this.app, {
      compact: true,
      sourcePluginId: this.originStage && this.originStage.obsidianPluginId,
      sourcePluginName: (this.originStage && this.originStage.obsidianPluginName) || "Aporia Atelier",
    });
    const brandOrb = brandPair.createEl("button", {
      type: "button",
      cls: "aa-pipe-orb-btn aa-pipe-orb-seal",
      attr: {
        "aria-label": APORIA_UNIFIED_ORB_TIP,
        "data-tooltip-position": "bottom",
        "data-tooltip-delay": "160",
      },
    });
    appendSafeSvg(brandOrb, renderAporiaEmblemSvg(theme, 24));

    // Top Step-by-Step Chevron Selector (Overview > Study Chronicle > L0 > L1 > L1.5 > L2 > L3 > L3.5 > L4 > L5 > L5)
    const stepper = box.createDiv({ cls: "aa-pipe-stepper" });
    const pages = [
      { id: "overview", stepLabel: "Overview Table", colorDark: "#a78bfa", colorLight: "#5b21b6" },
      { id: "chronicle", stepLabel: "Study Chronicle", colorDark: "#818cf8", colorLight: "#4338ca" },
      ...pipeCore.PIPELINE_STAGES,
    ];

    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const isAct = this.activePage === p.id;
      const isOrigin = p.id === this.originStage.id;
      const accent = isLight ? p.colorLight : p.colorDark;
      const btn = stepper.createEl("button", {
        type: "button",
        cls: `aa-pipe-step-btn${isAct ? " is-active" : ""}${isOrigin ? " is-origin" : ""}`,
      });
      setCssVar(btn, "--aa-step-c", accent);
      const dot = btn.createSpan({ cls: "aa-pipe-step-dot" });
      setCssVar(dot, "--aa-step-c", accent);
      btn.createSpan({ text: p.stepLabel });
      if (isOrigin) btn.createSpan({ cls: "aa-pipe-here-tag", text: "HERE" });
      btn.setAttribute("aria-label", p.stageName ? `${p.shortLabel}: ${p.stageName}` : p.stepLabel);
      btn.addEventListener("click", () => {
        this.activePage = p.id;
        this.render();
      });
      if (i < pages.length - 1) {
        stepper.createSpan({ cls: "aa-pipe-chev", text: "›" });
      }
    }

    // Active Stage Content
    const body = box.createDiv({ cls: "aa-pipe-body" });
    if (this.activePage === "overview") {
      this.renderOverview(body, theme, isLight);
    } else if (this.activePage === "chronicle") {
      this.renderChronicleGuidePage(body, theme, isLight);
    } else {
      const st = pipeCore.getPipelineStageById(this.activePage);
      this.renderStageDetail(body, st, isLight);
    }

    // Footer Stepper Controls (flex-wrap safe, zero clipping)
    const footer = box.createDiv({ cls: "aa-pipe-footer" });
    const curIdx = pages.findIndex((x) => x.id === this.activePage);
    const prevBtn = footer.createEl("button", { type: "button", cls: "aa-pipe-nav-btn", text: "← Previous" });
    prevBtn.disabled = curIdx <= 0;
    prevBtn.addEventListener("click", () => {
      if (curIdx > 0) {
        this.activePage = pages[curIdx - 1].id;
        this.render();
      }
    });

    const nextBtn = footer.createEl("button", { type: "button", cls: "aa-pipe-nav-btn", text: "Next Stage →" });
    nextBtn.disabled = curIdx < 0 || curIdx >= pages.length - 1;
    nextBtn.addEventListener("click", () => {
      if (curIdx >= 0 && curIdx < pages.length - 1) {
        this.activePage = pages[curIdx + 1].id;
        this.render();
      }
    });

    const spacer = footer.createDiv({ cls: "aa-pipe-footer-spacer" });
    void spacer;

    if (this.activePage !== "overview") {
      const ovBtn = footer.createEl("button", { type: "button", cls: "aa-pipe-nav-btn", text: "Overview Table" });
      ovBtn.addEventListener("click", () => {
        this.activePage = "overview";
        this.render();
      });
      if (this.activePage !== "chronicle") {
        const activeSt = pipeCore.getPipelineStageById(this.activePage);
        if (typeof pipeCore.getRecommendedNextStage === "function") {
          const nextRec = pipeCore.getRecommendedNextStage(activeSt.id);
          if (nextRec && nextRec.id !== activeSt.id) {
            const recBtn = footer.createEl("button", {
              type: "button",
              cls: "aa-pipe-nav-btn",
              text: `Next Handoff: ${nextRec.stepLabel} →`,
            });
            recBtn.addEventListener("click", () => {
              this.activePage = nextRec.id;
              this.render();
            });
          }
        }
        if (isStagePluginActive(this.app, activeSt)) {
          const launchBtn = footer.createEl("button", {
            type: "button",
            cls: "aa-pipe-nav-btn is-accent",
            text: `Open ${activeSt.obsidianPluginName}`,
          });
          launchBtn.addEventListener("click", () => {
            this.close();
            launchStagePlugin(this.app, activeSt);
          });
        }
      }
    }

    const doneBtn = footer.createEl("button", { type: "button", cls: "aa-pipe-nav-btn mod-cta", text: "Got it" });
    doneBtn.addEventListener("click", () => this.close());
  }

  renderOverview(body, theme, isLight) {
    if (typeof pipeCore.renderPipelineTelemetryRibbonSVG === "function") {
      const pulseWrap = body.createDiv({ cls: "aa-pipe-flow-wrap" });
      const summary = collectObsidianPipelineTelemetry(this.app, this.originStage.id);
      appendSafeSvg(pulseWrap, pipeCore.renderPipelineTelemetryRibbonSVG(summary, theme));
    }
    if (typeof pipeCore.renderChronicleTrafficLightsSVG === "function") {
      const chronRt = getObsidianChronicleRuntime(this.app);
      const activeSummary = chronRt.getTrafficLights();
      const lightsWrap = body.createDiv({ cls: "aa-pipe-flow-wrap" });
      appendSafeSvg(lightsWrap, pipeCore.renderChronicleTrafficLightsSVG(activeSummary, theme, { compact: false }));
      lightsWrap.querySelectorAll(".aa-chron-light-node").forEach((node) => {
        if (node.classList) node.classList.add("aa-clickable");
        node.addEventListener("click", () => {
          this.activePage = "chronicle";
          this.render();
        });
      });
    }
    const flowWrap = body.createDiv({ cls: "aa-pipe-flow-wrap" });
    appendSafeSvg(flowWrap, pipeCore.renderPipelineFlowSVG(this.originStage.id, theme));
    flowWrap.querySelectorAll(".aa-pipe-svg-node").forEach((node) => {
      node.addEventListener("click", () => {
        const sid = node.getAttribute("data-stage-id");
        if (sid) {
          this.activePage = sid;
          this.render();
        }
      });
    });

    const tblWrap = body.createDiv({ cls: "aa-pipe-table-wrap" });
    const tbl = tblWrap.createEl("table", { cls: "aa-pipe-table" });
    const hr = tbl.createEl("thead").createEl("tr");
    ["Stage", "Role in Pipeline", "Obsidian & Zotero Plugins", "Status", "Action"].forEach((h) => hr.createEl("th", { text: h }));
    const tb = tbl.createEl("tbody");

    for (const st of pipeCore.PIPELINE_STAGES) {
      const active = isStagePluginActive(this.app, st);
      const isOrigin = st.id === this.originStage.id;
      const tr = tb.createEl("tr", { cls: isOrigin ? "is-origin-row" : "" });

      const tdPill = tr.createEl("td");
      const pBtn = tdPill.createEl("button", { type: "button", cls: "aa-stage-pill is-table-pill" });
      applyStagePillColors(pBtn, st, isLight);
      pBtn.createSpan({ cls: "aa-stage-dot" });
      pBtn.createSpan({ text: st.shortLabel });
      pBtn.addEventListener("click", () => {
        this.activePage = st.id;
        this.render();
      });

      const tdRole = tr.createEl("td");
      tdRole.createDiv({ cls: "aa-pipe-cell-strong", text: st.stageName + (isOrigin ? " (Current)" : "") });
      tdRole.createDiv({ cls: "aa-pipe-cell-muted", text: st.tagline });

      const tdPlugins = tr.createEl("td");
      tdPlugins.createDiv({ cls: "aa-pipe-cell-strong", text: st.obsidianPluginName });
      tdPlugins.createDiv({ cls: "aa-pipe-cell-muted", text: `Zotero / Companion: ${st.zoteroPluginName}` });

      const tdStatus = tr.createEl("td");
      tdStatus.createSpan({
        cls: `aa-pipe-status ${active ? "is-on" : "is-off"}`,
        text: active ? "Active" : "Optional",
      });

      const tdAct = tr.createEl("td");
      const actRow = tdAct.createDiv({ cls: "aa-pipe-row-acts" });
      const infoBtn = actRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: "Guide" });
      infoBtn.addEventListener("click", () => {
        this.activePage = st.id;
        this.render();
      });
      if (active) {
        const openBtn = actRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn is-open", text: "Open" });
        openBtn.addEventListener("click", () => {
          this.close();
          launchStagePlugin(this.app, st);
        });
      }
    }
  }

  renderStageDetail(body, st, isLight) {
    const accent = isLight ? st.colorLight : st.colorDark;
    const hero = body.createDiv({ cls: "aa-pipe-detail-hero" });
    setCssVar(hero, "--aa-stage-c", accent);
    const heroTop = hero.createDiv({ cls: "aa-pipe-detail-top" });
    const badge = heroTop.createSpan({ cls: "aa-stage-pill" });
    applyStagePillColors(badge, st, isLight);
    badge.createSpan({ cls: "aa-stage-dot" });
    badge.createSpan({ text: st.shortLabel });
    heroTop.createEl("h3", { cls: "aa-pipe-detail-title", text: st.stageName });
    const active = isStagePluginActive(this.app, st);
    heroTop.createSpan({ cls: `aa-pipe-status ${active ? "is-on" : "is-off"}`, text: active ? "Installed & Active" : "Optional Module" });
    hero.createDiv({ cls: "aa-pipe-detail-tag", text: st.tagline });

    if (st.id === "l5-fleet" && typeof pipeCore.renderMcpArchitectureGuideSVG === "function") {
      const mcpWrap = body.createDiv({ cls: "aa-pipe-flow-wrap", attr: { style: "margin-top:8px;" } });
      appendSafeSvg(mcpWrap, pipeCore.renderMcpArchitectureGuideSVG(getTheme(body)));
    }

    // 3-Column Handoff Context (Receives -> Does Here -> Hands Off)
    const handoffs = body.createDiv({ cls: "aa-pipe-handoffs" });
    for (const [kicker, text] of [
      ["← RECEIVES FROM", st.receivesFrom],
      ["◆ WHAT YOU DO HERE", st.doesHere],
      ["HANDS OFF TO →", st.handsOffTo],
    ]) {
      const card = handoffs.createDiv({ cls: "aa-pipe-handoff-card" });
      const k = card.createDiv({ cls: "aa-pipe-handoff-kicker", text: kicker });
      setCssVar(k, "--aa-stage-c", accent);
      card.createDiv({ cls: "aa-pipe-handoff-text", text });
    }

    // Companion Plugins + 3 Practical Workflows
    const lower = body.createDiv({ cls: "aa-pipe-lower" });
    const compCard = lower.createDiv({ cls: "aa-pipe-info-box" });
    compCard.createDiv({ cls: "aa-pipe-box-title", text: "Suite Plugins in This Stage" });
    compCard.createDiv({ cls: "aa-pipe-cell-strong", text: `Obsidian: ${st.obsidianPluginName}` });
    compCard.createDiv({ cls: "aa-pipe-cell-muted", text: `Zotero / Companion: ${st.zoteroPluginName}` });
    compCard.createDiv({
      cls: "aa-pipe-cell-muted",
      text: "Every Aporia Atelier plugin works 100% standalone offline and automatically upgrades when neighboring stages are installed.",
    });
    const stageGuideMap = {
      l0: "zotero-desk",
      l1: "taxonomy-notetaker",
      l1_5: "qualitative-studio",
      l2: "research-radar",
      l3: "taxonomy-constellation",
      l3_5: "evidence-loom",
      l4: "citation-provenance",
      "l5-ai": "atelier-organon",
      "l5-fleet": "vault-fleet-sync",
    };
    const mappedGuideId = stageGuideMap[st.id];
    if (mappedGuideId && typeof pipeCore.getStudioGuideSpec === "function") {
      const gRow = compCard.createDiv({ cls: "aa-pipe-row-acts", attr: { style: "margin-top:8px;" } });
      const gBtn = gRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn is-open", text: "Open Stage Visual Guide" });
      gBtn.addEventListener("click", () => {
        openStudioGuideModal(this.app, mappedGuideId, { sourceEl: gBtn });
      });
    }

    const wfCard = lower.createDiv({ cls: "aa-pipe-info-box" });
    wfCard.createDiv({ cls: "aa-pipe-box-title", text: "Core Researcher Workflows" });
    const ul = wfCard.createEl("ul", { cls: "aa-pipe-wf-list" });
    for (const item of st.workflows || []) {
      ul.createEl("li", { text: item });
    }

    if (st.methodsNote) {
      const methBox = body.createDiv({ cls: "aa-pipe-info-box", attr: { style: "margin-top:10px;" } });
      const methHead = methBox.createDiv({ attr: { style: "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;" } });
      methHead.createDiv({ cls: "aa-pipe-box-title", text: "🎓 Methodological Transparency Note (Chapter 3 / Peer Review)" });
      const cpMethBtn = methHead.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: "Copy Methods Note" });
      mountCopySheetsIcon(cpMethBtn, 12);
      cpMethBtn.addEventListener("click", async () => {
        const copied = await copyTextInHostWindow(cpMethBtn, st.methodsNote);
        showWindowAwareNotice(
          getDoc(cpMethBtn),
          copied ? `Copied constructivist-safe ${st.layerCode} methods sentence to clipboard.` : "Clipboard unavailable."
        );
      });
      methBox.createDiv({ cls: "aa-pipe-cell-muted", attr: { style: "margin-top:4px;" }, text: st.methodsNote });
    }

    if (typeof pipeCore.getChronicleLevelSpec === "function") {
      const spec = pipeCore.getChronicleLevelSpec(st.id);
      const rt = getObsidianChronicleRuntime(this.app);
      const activeChron = rt.getDisplayedChronicle();
      const lights = rt.getTrafficLights(activeChron);
      const stLight = (lights && lights.byLevel && lights.byLevel[spec.code]) || null;
      const nextRec = typeof pipeCore.getRecommendedNextStage === "function" ? pipeCore.getRecommendedNextStage(st.id) : null;
      const chronBox = body.createDiv({ cls: "aa-pipe-info-box", attr: { style: "margin-top:10px;" } });
      chronBox.createDiv({
        cls: "aa-pipe-box-title",
        text: `Study Chronicle — ${spec.code} Stage Reporting (${stLight ? `${stLight.glyph} ${stLight.statusLabel}` : "Unrun"} in "${activeChron.studyName}")`,
      });
      chronBox.createDiv({
        cls: "aa-pipe-cell-muted",
        text: `Records ${spec.code} (${spec.title}) metrics, run timestamps, and cohort identifiers into Pinnable Run History, standalone "${spec.code}.md" slices, and /06_Study_Chronicle/ Share Kits.${nextRec && nextRec.id !== st.id ? ` Recommended Next Handoff → ${nextRec.shortLabel} (${nextRec.obsidianPluginName}).` : ""}`,
      });
      const actBar = chronBox.createDiv({ cls: "aa-pipe-row-acts", attr: { style: "margin-top:8px;flex-wrap:wrap;gap:6px;" } });
      const snapBtn = actBar.createEl("button", { type: "button", cls: "aa-pipe-mini-btn is-open", text: `📸 Record ${spec.code}` });
      snapBtn.addEventListener("click", async () => {
        const res = await rt.captureAndSaveLevel(spec.code, { writeVaultMd: true });
        if (res && res.unrun) {
          showWindowAwareNotice(getDoc(snapBtn), res.message);
          return;
        }
        showWindowAwareNotice(getDoc(snapBtn), `Recorded ${spec.code} into Study Chronicle (${res.studyName}).`);
        this.activePage = "chronicle";
        this.render();
      });
      const sliceBtn = actBar.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: `💾 Save ${spec.code}.md` });
      sliceBtn.addEventListener("click", async () => {
        const path = await rt.exportSingleLevelMarkdown(spec.code);
        showWindowAwareNotice(getDoc(sliceBtn), `Saved standalone stage report: ${path}`);
      });
      const openChronBtn = actBar.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: "Open Study Chronicle Page" });
      openChronBtn.addEventListener("click", () => {
        this.activePage = "chronicle";
        this.render();
      });
    }
  }

  renderChronicleGuidePage(body, theme, isLight) {
    const rt = getObsidianChronicleRuntime(this.app);
    const chron = rt.getDisplayedChronicle();
    const traffic = rt.getTrafficLights(chron);
    const originSpec = pipeCore.getChronicleLevelSpec(this.originStage.id);

    const hero = body.createDiv({ cls: "aa-pipe-detail-hero" });
    setCssVar(hero, "--aa-stage-c", isLight ? "#4338ca" : "#818cf8");
    const heroTop = hero.createDiv({ cls: "aa-pipe-detail-top" });
    heroTop.createEl("h3", {
      cls: "aa-pipe-detail-title",
      text: `Study Chronicle — ${chron.studyName} (${rt.isInspecting() ? "👁️ Inspecting Read-Only" : "⚡ Active Study"})`,
    });
    heroTop.createSpan({
      cls: `aa-pipe-status ${traffic.overallStatus === "orange" ? "is-off" : "is-on"}`,
      text: `${traffic.overallGlyph} ${traffic.overallLabel}`,
    });
    hero.createDiv({
      cls: "aa-pipe-detail-tag",
      text: "8th domain tab (📜 Study Chronicle) + pinned Global Study & Utility Bar below the Command Center tabs: running L0 → L5 project ledger, active/inspect condition & stage status readout, pinnable 50-run history, surgical Overall & Single-Level .md saves, 1-click /06_Study_Chronicle/ Share Kit staging, disk .md/.zip loading, and safe Inspect vs. Make-Active switching.",
    });

    if (typeof pipeCore.renderChronicleExecutiveFunnelSVG === "function") {
      const funnelWrap = body.createDiv({ cls: "aa-pipe-flow-wrap", attr: { style: "margin-top:8px;" } });
      appendSafeSvg(funnelWrap, pipeCore.renderChronicleExecutiveFunnelSVG(chron, traffic, theme));
    }

    const cards = body.createDiv({ cls: "aa-pipe-handoffs" });
    for (const [kicker, text] of [
      [
        "🟢 / 🟠 / ⚫ STATUS LIGHTS & SENTINEL",
        "Green = recorded & aligned with upstream stages. Orange = upstream stage updated (showing metric deltas) OR Library Sentinel flagged cohort staleness (Auto / On / Off across 6 hygiene checks). Grey = Unrun.",
      ],
      [
        "💾 SURGICAL .MD & /06_STUDY_CHRONICLE/ KIT",
        "Save the Overall Study Chronicle (preserving manual prose outside sync markers), export Study L0.md … L5.md slices, or click 🎁 + Share Kit / 🎁 + Kit to bundle Chronicles and Stage_Slices into your 6-folder Colleague Share Kit (.zip).",
      ],
      [
        "👁️ INSPECT, 💻 DISK LOAD & ⚡ MAKE ACTIVE",
        "Load vault Chronicles or click 💻 Load Chronicle .md From Disk… (with wrong-file guards) in safe Read-Only Inspect Mode by default. Click ⚡ Make Entire Chronicle Active only when ready (with 1-click ↩ Undo Activation).",
      ],
    ]) {
      const card = cards.createDiv({ cls: "aa-pipe-handoff-card" });
      const k = card.createDiv({ cls: "aa-pipe-handoff-kicker", text: kicker });
      setCssVar(k, "--aa-stage-c", isLight ? "#4338ca" : "#818cf8");
      card.createDiv({ cls: "aa-pipe-handoff-text", text });
    }

    const ctrlBox = body.createDiv({ cls: "aa-pipe-info-box", attr: { style: "margin-top:10px;" } });
    ctrlBox.createDiv({ cls: "aa-pipe-box-title", text: `Quick Study Chronicle Actions (Current Stage: ${originSpec.code})` });
    const btnRow = ctrlBox.createDiv({ cls: "aa-pipe-row-acts", attr: { style: "flex-wrap:wrap;gap:6px;margin-top:6px;" } });

    const recAllBtn = btnRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn is-open", text: "🔄 Snapshot Active Suite (L0–L5)" });
    recAllBtn.addEventListener("click", async () => {
      const res = await rt.captureAllInstalledLevels({ writeVaultMd: true });
      const capStr = res.capturedCodes && res.capturedCodes.length ? ` (${res.capturedCodes.join(", ")})` : "";
      showWindowAwareNotice(getDoc(recAllBtn), `Captured ${res.capturedCount} active stage(s)${capStr}.`);
      this.render();
    });

    const recStageBtn = btnRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: `📸 Record ${originSpec.code}` });
    recStageBtn.addEventListener("click", async () => {
      const res = await rt.captureAndSaveLevel(originSpec.code, { writeVaultMd: true });
      if (res && res.unrun) {
        showWindowAwareNotice(getDoc(recStageBtn), res.message);
        return;
      }
      showWindowAwareNotice(getDoc(recStageBtn), `Recorded ${originSpec.code} run to Study Chronicle.`);
      this.render();
    });

    const saveFullBtn = btnRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: "💾 Save Overall Chronicle (.md)" });
    saveFullBtn.addEventListener("click", async () => {
      const p = await rt.writeOverallMarkdown();
      showWindowAwareNotice(getDoc(saveFullBtn), `Saved Overall Study Chronicle: ${p}`);
    });

    const saveSliceBtn = btnRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: `💾 Save ${originSpec.code}.md` });
    saveSliceBtn.addEventListener("click", async () => {
      const p = await rt.exportSingleLevelMarkdown(originSpec.code);
      showWindowAwareNotice(getDoc(saveSliceBtn), `Saved ${p}`);
    });

    const tpt = this.app && this.app.plugins && this.app.plugins.plugins && this.app.plugins.plugins["taxonomy-pdf-triage"];
    if (tpt && typeof tpt.openStudyChronicleGuideModal === "function") {
      const fullGuideBtn = btnRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn", text: "📖 Open Complete 6-Tab Chronicle Guide" });
      fullGuideBtn.addEventListener("click", () => {
        const hostEl = fullGuideBtn;
        this.close();
        tpt.openStudyChronicleGuideModal("overview", hostEl);
      });
    }
    if (tpt && typeof tpt.activateCommandCenterView === "function") {
      const ccBtn = btnRow.createEl("button", { type: "button", cls: "aa-pipe-mini-btn is-open", text: "🎛️ Open Study Chronicle in Command Center" });
      ccBtn.addEventListener("click", () => {
        this.close();
        tpt.activateCommandCenterView("chronicle");
      });
    }
  }

  onClose() {
    if (this.modalEl && this.modalEl.__aaPipeGuideModal === this) {
      this.modalEl.__aaPipeGuideModal = null;
    }
    if (this._cssChangeRef && this.app && this.app.workspace && typeof this.app.workspace.offref === "function") {
      try { this.app.workspace.offref(this._cssChangeRef); } catch (_) {}
    }
    this._cssChangeRef = null;
    this.contentEl.empty();
  }
}

function applyStagePillColors(el, stage, isLight) {
  setCssVar(el, "--aa-stage-c-dark", stage.colorDark);
  setCssVar(el, "--aa-stage-bg-dark", stage.bgDark);
  setCssVar(el, "--aa-stage-bd-dark", stage.borderDark);
  setCssVar(el, "--aa-stage-c-light", stage.colorLight);
  setCssVar(el, "--aa-stage-bg-light", stage.bgLight);
  setCssVar(el, "--aa-stage-bd-light", stage.borderLight);
  setCssVar(el, "--aa-stage-c", isLight ? stage.colorLight : stage.colorDark);
  setCssVar(el, "--aa-stage-bg", isLight ? stage.bgLight : stage.bgDark);
  setCssVar(el, "--aa-stage-bd", isLight ? stage.borderLight : stage.borderDark);
}

function openPipelineGuideModal(app, stageId, sourceEl, initialPage) {
  let srcEl = sourceEl;
  let page = initialPage;
  if (typeof sourceEl === "string" && !initialPage) {
    page = sourceEl;
    srcEl = null;
  }
  const doc = (srcEl && srcEl.nodeType === 9) ? srcEl : getDoc(srcEl);
  if (doc && typeof doc.querySelectorAll === "function") {
    const containers = doc.querySelectorAll(".modal-container");
    const topContainer = containers.length ? containers[containers.length - 1] : null;
    const existingModalEl =
      topContainer && typeof topContainer.querySelector === "function"
        ? topContainer.querySelector(".modal.aa-pipe-modal:not(.aa-sguide-modal)")
        : null;
    const existingInst = existingModalEl && existingModalEl.__aaPipeGuideModal;
    if (existingInst && typeof existingInst.render === "function") {
      const nextStage = pipeCore.getPipelineStageById(stageId);
      existingInst.originStage = nextStage;
      existingInst.activePage =
        initialPage && initialPage !== "overview"
          ? initialPage
          : (nextStage && nextStage.id) || page || "overview";
      existingInst.render();
      return existingInst;
    }
  }
  const modal = new AporiaPipelineGuideModal(app, stageId, page || "overview");
  return openModalInHostDoc(modal, srcEl);
}

function appendPipelineStagePill(parent, app, stageId, opts) {
  if (!parent) return null;
  const o = opts && typeof opts === "object" ? opts : {};
  const stage = pipeCore.getPipelineStageById(stageId);
  const isLight = getTheme(parent) === "light";
  const isMicro = Boolean(o.micro);
  const isTight = Boolean(o.tight);
  const btn = parent.createEl("button", {
    type: "button",
    cls: `aa-stage-pill${o.compact ? " is-compact" : ""}${isMicro ? " is-micro" : ""}${isTight ? " is-tight" : ""}`,
  });
  if (isMicro) {
    btn.setAttribute("tabindex", "-1");
    btn.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
    });
  }
  applyStagePillColors(btn, stage, isLight);
  if (isMicro) {
    const parts = String(stage.shortLabel || "").split(/\s*·\s*/);
    const microCode = o.microCode !== undefined ? String(o.microCode) : (parts[0] || stage.layerCode);
    const microName = o.microLabel !== undefined ? String(o.microLabel) : (stage.id === "l5-ai" ? "ORGANON" : parts[1] || "");
    if (microCode) btn.createSpan({ cls: "aa-micro-code", text: microCode });
    if (microName) btn.createSpan({ cls: "aa-micro-name", text: microName });
  } else if (isTight) {
    btn.createSpan({ text: String(stage.shortLabel || "").replace(/\s*·\s*/g, " ") });
  } else {
    btn.createSpan({ cls: "aa-stage-dot" });
    btn.createSpan({ text: stage.shortLabel });
  }
  const tip = `${stage.shortLabel} — ${stage.stageName}: ${stage.tagline} · Click to open Aporia Atelier Pipeline Guide`;
  btn.setAttribute("aria-label", tip);
  btn.setAttribute("data-tooltip-position", o.tooltipPos || "bottom");
  btn.setAttribute("data-tooltip-delay", "160");
  const targetStageId = stage.guidePageId || stage.id;
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    openPipelineGuideModal(app, targetStageId, btn, o.initialPage || "overview");
  });
  return btn;
}

const CANONICAL_SUITE_DOCK_DEFS = [
  {
    target: "zotero-desk",
    stage: "L0",
    pluginId: "taxonomy-zotero-sync",
    viewTypes: ["taxonomy-zotero-sync-cc", "taxonomy-zotero-sync-view"],
    icon: "library",
    tone: "zotero",
    label: "Zotero Desk",
    tip: "L0 · Zotero Desk — Open Library & Sync",
    openMethod: "openCommandCenter",
    openArg: "sync",
    commandId: "taxonomy-zotero-sync:open-command-center",
  },
  {
    target: "library-sentinel",
    stage: "L0",
    pluginId: "taxonomy-zotero-sync",
    viewTypes: ["taxonomy-library-sentinel-workspace"],
    icon: "shield-check",
    tone: "sentinel",
    label: "Library Sentinel",
    tip: "L0 · Library Sentinel — Open Literature Discovery & Hygiene",
    openMethod: "openSentinelWorkspace",
    altMethod: "openSentinelSidebar",
    commandId: "taxonomy-zotero-sync:open-library-sentinel",
  },
  {
    target: "taxonomy-notetaker",
    stage: "L1",
    pluginId: "taxonomy-notetaker",
    viewTypes: [],
    icon: "highlighter",
    tone: "notetaker",
    label: "Taxonomy Note-Taker",
    tip: "L1 · Taxonomy Note-Taker — Open 9-Slot Coding Palette & Quick Guide",
    openMethod: "openQuickStartGuide",
    altMethod: "openQuickStartModal",
    commandId: "taxonomy-notetaker:taxonomy-quick-start-guide",
  },
  {
    target: "qualitative-studio",
    stage: "L1.5",
    pluginId: "qualitative-studio",
    viewTypes: ["qualitative-studio-workspace", "qualitative-studio-view", "qualitative-studio"],
    icon: "tags",
    tone: "qual",
    label: "Qualitative Studio",
    tip: "L1.5 · Qualitative Studio — Open CAQDAS Workspace",
    openMethod: "activateView",
    commandId: "qualitative-studio:open-qualitative-studio",
  },
  {
    target: "command-center",
    stage: "L2",
    pluginId: "taxonomy-pdf-triage",
    viewTypes: ["taxonomy-command-center", "tpt-command-center"],
    icon: "layout-dashboard",
    tone: "cc",
    label: "Aporia Atelier Command Center",
    tip: "Aporia Atelier Command Center",
    openMethod: "activateCommandCenterView",
    openArg: "objectives",
    commandId: "taxonomy-pdf-triage:open-command-center",
  },
  {
    target: "research-radar",
    stage: "L2",
    pluginId: "taxonomy-pdf-triage",
    viewTypes: ["taxonomy-research-radar", "tpt-research-radar"],
    icon: "radar",
    tone: "radar",
    label: "Research Radar",
    tip: "L2 · Research Radar — Open Live Right Sidebar",
    openMethod: "activateResearchRadarView",
    commandId: "taxonomy-pdf-triage:open-research-radar",
  },
  {
    target: "taxonomy-constellation",
    stage: "L3",
    pluginId: "taxonomy-constellation",
    viewTypes: ["taxonomy-constellation-view", "taxonomy-constellation"],
    icon: "sparkles",
    tone: "constellation",
    label: "Taxonomy Constellation",
    tip: "L3 · Taxonomy Constellation — Open Visual Literature Canvas",
    openMethod: "activateView",
    commandId: "taxonomy-constellation:open-constellation",
  },
  {
    target: "evidence-loom",
    stage: "L3.5",
    pluginId: "evidence-loom",
    viewTypes: ["evidence-loom-workspace", "evidence-loom-view", "evidence-loom"],
    icon: "layers",
    tone: "loom",
    label: "Evidence Loom",
    tip: "L3.5 · Evidence Loom — Open Manuscript Outliner",
    openMethod: "activateView",
    commandId: "evidence-loom:open-evidence-loom",
  },
  {
    target: "citation-provenance",
    stage: "L4",
    pluginId: "citation-provenance",
    viewTypes: ["citation-provenance-audit", "citation-provenance"],
    icon: "shield-check",
    tone: "shield",
    label: "Citation Provenance Auditor",
    tip: "L4 · Citation Provenance Auditor — Open Audit Sidebar",
    openMethod: "activateView",
    commandId: "citation-provenance:open-sidebar",
  },
  {
    target: "atelier-organon",
    stage: "L5",
    pluginId: "atelier-organon",
    viewTypes: ["atelier-organon-view", "atelier-organon-workbench", "atelier-organon"],
    icon: "compass",
    tone: "organon",
    label: "Atelier Organon",
    tip: "L5 · Atelier Organon — Open AI Workbench",
    openMethod: "activateWorkbench",
    altMethod: "activateView",
    commandId: "atelier-organon:open-workbench",
  },
  {
    target: "vault-fleet-sync",
    stage: "L5",
    pluginId: "vault-fleet-sync",
    viewTypes: ["vault-fleet-matrix-view", "vault-fleet-matrix", "vault-fleet-sync"],
    icon: "folder-sync",
    tone: "fleet",
    label: "Vault Fleet Sync",
    tip: "L5 · Vault Fleet Sync — Open Fleet Matrix",
    openMethod: "activateMatrixView",
    commandId: "vault-fleet-sync:open-fleet-matrix",
  },
];

function renderSuiteCompanionDock(host, app, opts) {
  if (!host || typeof host.createDiv !== "function") return null;
  const o = opts && typeof opts === "object" ? opts : {};
  const plugins = (app && app.plugins && app.plugins.plugins) || {};
  const cmds = (app && app.commands && app.commands.commands) || {};
  const selfTarget = String(o.selfTarget || "").trim().toLowerCase();
  const items = CANONICAL_SUITE_DOCK_DEFS.filter(
    (d) => d.target !== selfTarget && Boolean(plugins[d.pluginId])
  );
  if (!items.length) return null;

  if (o.includeSeparator) {
    host.createSpan({ cls: "aa-suite-dock-sep" });
  }
  const dock = host.createDiv({
    cls: `aa-suite-dock${o.compact ? " is-compact" : ""}${o.extraClass ? " " + o.extraClass : ""}`,
  });
  const setIconFn = obsidian && typeof obsidian.setIcon === "function" ? obsidian.setIcon : null;

  const focusTargetWindow = (def, sourceBtn) => {
    try {
      const ws = app && app.workspace;
      if (!ws || typeof ws.getLeavesOfType !== "function") return;
      const srcDoc = getDoc(sourceBtn);
      for (const vt of def.viewTypes || []) {
        const leaves = ws.getLeavesOfType(vt) || [];
        if (leaves.length && leaves[0].view && leaves[0].view.containerEl) {
          const leafDoc = leaves[0].view.containerEl.ownerDocument;
          if (leafDoc && leafDoc.defaultView && typeof leafDoc.defaultView.focus === "function") {
            leafDoc.defaultView.focus();
          }
          if (srcDoc && leafDoc && srcDoc !== leafDoc) {
            showWindowAwareNotice(srcDoc, `Focused existing ${def.label} window.`, 2600);
          }
          return;
        }
      }
    } catch (_) {}
  };

  for (const item of items) {
    const btn = dock.createEl("button", {
      type: "button",
      cls: `aa-suite-btn is-dock-${item.tone}${o.btnClass ? " " + o.btnClass : ""}`,
    });
    btn.setAttribute("data-suite-target", item.target);
    btn.setAttribute("data-suite-stage", item.stage);
    btn.setAttribute("aria-label", item.tip);
    btn.setAttribute("data-tooltip-position", o.tooltipPos || "bottom");
    btn.setAttribute("data-tooltip-delay", "160");
    if (setIconFn) {
      setIconFn(btn, item.icon);
    } else {
      btn.textContent = item.label[0];
    }
    const isRightSideTarget = isRightSidebarSuiteTarget(item.target);
    if (isRightSideTarget && !isMobileSidebarRuntime()) {
      btn.setAttribute("aria-label", `${item.tip} · Stacks alongside open Aporia sidebars (Alt+Click for tab · Right-click for layout)`);
    }
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (isRightSideTarget) {
        const tog = toggleOrPrepareRightSidebarCompanion(app, item, ev);
        if (tog && tog.action === "collapsed") {
          return;
        }
      }
      const preState = isRightSideTarget ? captureSidebarStackPreState(app) : null;
      let res;
      let handledByHook = false;
      if (typeof o.onOpenCompanion === "function") {
        const handled = o.onOpenCompanion(item.target, btn, item, ev);
        if (handled !== false) {
          handledByHook = true;
          res = handled;
        }
      }
      if (!handledByHook) {
        const inst = plugins[item.pluginId];
        if (inst && item.openMethod && typeof inst[item.openMethod] === "function") {
          res = item.openArg !== undefined ? inst[item.openMethod](item.openArg, undefined, btn) : inst[item.openMethod](btn);
        } else if (inst && item.altMethod && typeof inst[item.altMethod] === "function") {
          res = inst[item.altMethod](btn);
        } else if (item.commandId && cmds[item.commandId] && app && app.commands && typeof app.commands.executeCommandById === "function") {
          app.commands.executeCommandById(item.commandId);
        }
      }
      Promise.resolve(res)
        .then(() => {
          if (isRightSideTarget) {
            finalizeSidebarCompanionPlacement(app, item, ev, preState);
            scheduleInWin(btn, () => finalizeSidebarCompanionPlacement(app, item, ev, preState), 36);
            scheduleInWin(btn, () => finalizeSidebarCompanionPlacement(app, item, ev, preState), 140);
          }
          focusTargetWindow(item, btn);
        })
        .catch(() => {});
    });
    if (isRightSideTarget) {
      btn.addEventListener("contextmenu", (ev) => {
        openCompanionSidebarLaunchMenu(app, item, btn, ev, o, plugins, cmds);
      });
    }
  }
  return dock;
}

function installBarBelowTooltipGuard(barEl, hostDoc, cueEl) {
  if (!barEl || !hostDoc || !hostDoc.body || typeof MutationObserver !== "function") {
    return () => {};
  }
  const win = hostDoc.defaultView || (typeof window !== "undefined" ? window : null);
  let activeTipTarget = null;
  let activeCueHovered = false;
  try {
    if (cueEl && typeof cueEl.matches === "function" && cueEl.matches(":hover")) {
      activeCueHovered = true;
    }
  } catch (_) {}
  const cueLabel =
    cueEl && typeof cueEl.getAttribute === "function"
      ? String(cueEl.getAttribute("aria-label") || "").trim()
      : "";
  const resolveBarTipOwner = (node) => {
    if (!node || typeof barEl.contains !== "function" || !barEl.contains(node)) return null;
    let cur = node;
    while (cur) {
      if (cur.nodeType === 1 && typeof cur.getAttribute === "function" && cur.getAttribute("aria-label")) {
        return cur;
      }
      if (cur === barEl) break;
      cur = cur.parentNode;
    }
    return null;
  };
  const isCueTipActive = (tipEl) => {
    if (!cueEl || cueEl.isConnected === false) return false;
    if (activeCueHovered || hostDoc.activeElement === cueEl) return true;
    if (cueLabel && tipEl && String(tipEl.textContent || "").trim() === cueLabel) return true;
    return false;
  };
  const alignTooltipBelowBar = (tipEl) => {
    if (!tipEl || !barEl || barEl.isConnected === false || tipEl.isConnected === false) return;
    if (typeof barEl.getBoundingClientRect !== "function" || typeof tipEl.getBoundingClientRect !== "function") return;
    const owner =
      (activeTipTarget && barEl.contains(activeTipTarget) ? activeTipTarget : null) ||
      resolveBarTipOwner(hostDoc.activeElement);
    if (!owner) {
      if (!isCueTipActive(tipEl) || typeof cueEl.getBoundingClientRect !== "function") return;
      const cueRect = cueEl.getBoundingClientRect();
      const barRect = barEl.getBoundingClientRect();
      const tipRect = tipEl.getBoundingClientRect();
      if (!cueRect || cueRect.height <= 0 || !tipRect || tipRect.height <= 0) return;
      const aboveCueTop = Math.round(cueRect.top - tipRect.height - 6);
      if (aboveCueTop >= 2) {
        if (tipEl.classList) {
          tipEl.classList.remove("mod-left", "mod-right");
          tipEl.classList.add("mod-top");
        }
        if (tipEl.style && tipRect.bottom > cueRect.top - 2) {
          tipEl.style.top = aboveCueTop + "px";
        }
      } else if (barRect && barRect.height > 0) {
        if (tipEl.classList) {
          tipEl.classList.remove("mod-top", "mod-left", "mod-right");
        }
        if (tipEl.style) {
          tipEl.style.top = Math.round(barRect.bottom + 8) + "px";
        }
      }
      return;
    }
    const barRect = barEl.getBoundingClientRect();
    const tipRect = tipEl.getBoundingClientRect();
    if (!barRect || barRect.height <= 0 || !tipRect || tipRect.height <= 0) return;
    const vh = (hostDoc.body && hostDoc.body.clientHeight) || (win && win.innerHeight) || 800;
    const gap = 8;
    const belowTop = Math.round(barRect.bottom + gap);
    let placeAbove = false;
    let finalTop = belowTop;
    if (belowTop + tipRect.height > vh - 4) {
      const aboveTop = Math.round(barRect.top - tipRect.height - gap);
      if (aboveTop >= 4) {
        finalTop = aboveTop;
        placeAbove = true;
      }
    }
    if (tipEl.classList) {
      tipEl.classList.remove("mod-left", "mod-right");
      if (placeAbove) tipEl.classList.add("mod-top");
      else tipEl.classList.remove("mod-top");
    }
    if (tipEl.style) {
      tipEl.style.top = finalTop + "px";
    }
  };
  const sweepExisting = () => {
    if (!hostDoc.body || typeof hostDoc.body.querySelectorAll !== "function") return;
    const tips = hostDoc.body.querySelectorAll(":scope > .tooltip");
    for (let i = 0; i < tips.length; i++) {
      alignTooltipBelowBar(tips[i]);
    }
  };
  const onOver = (ev) => {
    const t = resolveBarTipOwner(ev && ev.target);
    if (t) {
      activeTipTarget = t;
      activeCueHovered = false;
      setTimeout(sweepExisting, 0);
    }
  };
  const onOut = (ev) => {
    const rel = ev && ev.relatedTarget;
    if (!rel || !barEl.contains(rel)) {
      activeTipTarget = null;
    } else {
      const next = resolveBarTipOwner(rel);
      if (next) activeTipTarget = next;
    }
  };
  const onCueOver = () => {
    activeCueHovered = true;
    activeTipTarget = null;
    setTimeout(sweepExisting, 0);
  };
  const onCueOut = (ev) => {
    const rel = ev && ev.relatedTarget;
    if (!rel || !cueEl || (rel !== cueEl && !(typeof cueEl.contains === "function" && cueEl.contains(rel)))) {
      activeCueHovered = false;
    }
  };
  const mo = new MutationObserver((muts) => {
    const hasOwner = Boolean(activeTipTarget || resolveBarTipOwner(hostDoc.activeElement) || activeCueHovered || (cueEl && hostDoc.activeElement === cueEl) || cueLabel);
    if (!hasOwner) return;
    for (let i = 0; i < muts.length; i++) {
      const added = muts[i].addedNodes;
      if (!added) continue;
      for (let j = 0; j < added.length; j++) {
        const n = added[j];
        if (n && n.nodeType === 1 && n.classList && n.classList.contains("tooltip")) {
          alignTooltipBelowBar(n);
        }
      }
    }
  });
  try {
    barEl.addEventListener("mouseover", onOver, true);
    barEl.addEventListener("focusin", onOver, true);
    barEl.addEventListener("mouseleave", onOut, false);
    barEl.addEventListener("focusout", onOut, true);
    if (cueEl && typeof cueEl.addEventListener === "function") {
      cueEl.addEventListener("mouseover", onCueOver, true);
      cueEl.addEventListener("focusin", onCueOver, true);
      cueEl.addEventListener("mouseleave", onCueOut, false);
      cueEl.addEventListener("focusout", onCueOut, true);
    }
    mo.observe(hostDoc.body, { childList: true });
  } catch (_) {}
  return () => {
    activeTipTarget = null;
    activeCueHovered = false;
    try { mo.disconnect(); } catch (_) {}
    try { barEl.removeEventListener("mouseover", onOver, true); } catch (_) {}
    try { barEl.removeEventListener("focusin", onOver, true); } catch (_) {}
    try { barEl.removeEventListener("mouseleave", onOut, false); } catch (_) {}
    try { barEl.removeEventListener("focusout", onOut, true); } catch (_) {}
    if (cueEl && typeof cueEl.removeEventListener === "function") {
      try { cueEl.removeEventListener("mouseover", onCueOver, true); } catch (_) {}
      try { cueEl.removeEventListener("focusin", onCueOver, true); } catch (_) {}
      try { cueEl.removeEventListener("mouseleave", onCueOut, false); } catch (_) {}
      try { cueEl.removeEventListener("focusout", onCueOut, true); } catch (_) {}
    }
  };
}

function getPinnedSuiteBarKeys(app) {
  const hostObj = app || (typeof globalThis !== "undefined" ? globalThis : null);
  if (!hostObj) return new Set();
  const existing = hostObj.__aaPinnedSuiteBarKeys;
  if (existing && typeof existing.has === "function" && typeof existing.add === "function" && typeof existing.delete === "function") {
    return existing;
  }
  const s = new Set(Array.isArray(existing) ? existing : []);
  hostObj.__aaPinnedSuiteBarKeys = s;
  return s;
}

function ensurePinnedSuiteDockWatcher(app) {
  if (!app || !app.workspace || typeof app.workspace.on !== "function") return null;
  if (app.__aaPinnedSuiteDockWatcher && app.__aaPinnedSuiteDockWatcher.controllers) {
    return app.__aaPinnedSuiteDockWatcher;
  }
  const controllers = new Set();
  const refs = [];
  const offAll = () => {
    if (refs.length && app.workspace && typeof app.workspace.offref === "function") {
      while (refs.length) {
        try { app.workspace.offref(refs.pop()); } catch (_) {}
      }
    } else {
      refs.length = 0;
    }
  };
  const sweep = () => {
    if (app && app.__aaReparentingSidebarLeafDepth > 0) return;
    for (const ctrl of Array.from(controllers)) {
      if (!ctrl || !ctrl.rootEl || ctrl.rootEl.isConnected === false) {
        if (ctrl && ctrl.rootEl) {
          setTimeout(() => {
            if (!ctrl.rootEl || ctrl.rootEl.isConnected === false) {
              if (typeof ctrl.teardownController === "function") {
                try { ctrl.teardownController(); } catch (_) {}
              }
              controllers.delete(ctrl);
              if (controllers.size === 0) offAll();
            } else if (typeof ctrl.syncVisibility === "function") {
              try { ctrl.syncVisibility(); } catch (_) {}
            }
          }, 0);
          continue;
        }
        if (ctrl && typeof ctrl.teardownController === "function") {
          try { ctrl.teardownController(); } catch (_) {}
        }
        controllers.delete(ctrl);
        continue;
      }
      if (typeof ctrl.syncVisibility === "function") {
        try { ctrl.syncVisibility(); } catch (_) {}
      }
    }
    if (controllers.size === 0) offAll();
  };
  const ensureSubscribed = () => {
    if (refs.length || !app.workspace || typeof app.workspace.on !== "function") return;
    try { refs.push(app.workspace.on("active-leaf-change", sweep)); } catch (_) {}
    try { refs.push(app.workspace.on("layout-change", sweep)); } catch (_) {}
  };
  const teardown = () => {
    for (const ctrl of Array.from(controllers)) {
      if (ctrl && typeof ctrl.destroyPop === "function") {
        try { ctrl.destroyPop({ keepPinned: true }); } catch (_) {}
      }
    }
    controllers.clear();
    offAll();
  };
  app.__aaPinnedSuiteDockWatcher = {
    controllers,
    register(ctrl) {
      for (const prev of Array.from(controllers)) {
        if (!prev || !prev.rootEl || prev.rootEl.isConnected === false || prev.ownerHost === ctrl.ownerHost) {
          if (prev && prev !== ctrl && typeof prev.destroyPop === "function") {
            try { prev.destroyPop({ keepPinned: true }); } catch (_) {}
          }
          controllers.delete(prev);
        }
      }
      controllers.add(ctrl);
      ensureSubscribed();
    },
    unregister(ctrl) {
      controllers.delete(ctrl);
      if (controllers.size === 0) offAll();
    },
    sweep,
    teardown,
  };
  return app.__aaPinnedSuiteDockWatcher;
}

function resolveHostLeafView(host, app, explicitView) {
  if (explicitView && typeof explicitView === "object" && explicitView.leaf) {
    return explicitView;
  }
  try {
    const ws = app && app.workspace;
    if (ws && typeof ws.iterateAllLeaves === "function" && host) {
      let matchedView = null;
      ws.iterateAllLeaves((leaf) => {
        if (matchedView) return;
        const v = leaf && leaf.view;
        const cEl = v && v.containerEl;
        if (cEl && typeof cEl.contains === "function" && cEl.contains(host)) {
          matchedView = v;
        }
      });
      if (matchedView) return matchedView;
    }
  } catch (_) {}
  return explicitView || null;
}

function isLeafInCenterRoot(host, app, leafView) {
  try {
    if (
      leafView &&
      leafView.leaf &&
      typeof leafView.leaf.getRoot === "function" &&
      app &&
      app.workspace &&
      app.workspace.rootSplit
    ) {
      return leafView.leaf.getRoot() === app.workspace.rootSplit;
    }
  } catch (_) {}
  return Boolean(host && typeof host.closest === "function" && host.closest(".workspace-split.mod-root"));
}

function getVisibleExplorerRect(el) {
  if (!el || typeof el.getBoundingClientRect !== "function") return null;
  if (el.isConnected === false) return null;
  try {
    const r = el.getBoundingClientRect();
    if (!r || !(r.width > 0) || !(r.height > 0)) return null;
    return r;
  } catch (_) {
    return null;
  }
}

function restartTransientClass(el, cls) {
  if (!el || !cls) return;
  try {
    if (el.classList && typeof el.classList.remove === "function") {
      el.classList.remove(cls);
      void el.offsetWidth;
      el.classList.add(cls);
    } else if (typeof el.removeClass === "function" && typeof el.addClass === "function") {
      el.removeClass(cls);
      void el.offsetWidth;
      el.addClass(cls);
    }
  } catch (_) {}
}

function resolveExplorerSpotlightAccent(sourceEl) {
  try {
    const toneHost =
      sourceEl && typeof sourceEl.closest === "function"
        ? sourceEl.closest(".aa-uhead") || sourceEl
        : sourceEl;
    const toneDoc = getDoc(toneHost);
    const win = (toneDoc && toneDoc.defaultView) || resolveHostWin(toneDoc);
    const gcs =
      (win && typeof win.getComputedStyle === "function" && win.getComputedStyle.bind(win)) ||
      (typeof getComputedStyle === "function" ? getComputedStyle : null);
    if (toneHost && gcs) {
      const val = String(gcs(toneHost).getPropertyValue("--aa-uh-title-c") || "").trim();
      if (val) return val;
    }
  } catch (_) {}
  return "var(--color-accent, #a78bfa)";
}

function findExplorerRowElement(feLeaf, target, lookupPath) {
  if (!feLeaf || !feLeaf.view || !target) return null;
  const tPath = String(target.path || lookupPath || "").trim();
  if (!tPath || tPath === "/") return null;
  const view = feLeaf.view;
  const fileItems = view.fileItems && typeof view.fileItems === "object" ? view.fileItems : null;
  const item = fileItems ? fileItems[tPath] || (lookupPath ? fileItems[lookupPath] : null) : null;
  let candidate = item ? item.selfEl || item.titleEl || item.el || null : null;
  if (!candidate && view.containerEl && typeof view.containerEl.querySelectorAll === "function") {
    const nodes = view.containerEl.querySelectorAll(
      ".nav-folder-title[data-path], .nav-file-title[data-path], .tree-item-self[data-path], [data-path]"
    );
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n && typeof n.getAttribute === "function" && n.getAttribute("data-path") === tPath) {
        candidate = n;
        break;
      }
    }
  }
  return candidate || null;
}

function findExplorerTabElement(feLeaf, feDoc) {
  if (!feLeaf) return { tabHeaderEl: null, iconAnchorEl: null };
  const tabHeaderEl =
    feLeaf.tabHeaderEl ||
    (feDoc && typeof feDoc.querySelector === "function"
      ? feDoc.querySelector(
          '.mod-left-split .workspace-tab-header[data-type="file-explorer"], .workspace-tab-header[data-type="file-explorer"]'
        )
      : null);
  let iconAnchorEl = feLeaf.tabHeaderInnerIconEl || null;
  if (!getVisibleExplorerRect(iconAnchorEl) && tabHeaderEl && typeof tabHeaderEl.querySelector === "function") {
    iconAnchorEl =
      tabHeaderEl.querySelector(".workspace-tab-header-inner-icon, .workspace-tab-header-inner") || tabHeaderEl;
  }
  if (!getVisibleExplorerRect(iconAnchorEl) && getVisibleExplorerRect(tabHeaderEl)) {
    iconAnchorEl = tabHeaderEl;
  }
  return { tabHeaderEl, iconAnchorEl };
}

function triggerExplorerRevealSpotlight(feLeaf, target, sourceEl, lookupPath) {
  if (!feLeaf || !feLeaf.view) return false;
  const feContainer = feLeaf.view.containerEl || null;
  const feDoc = getDoc(feContainer || sourceEl);
  if (!feDoc || !feDoc.body || typeof feDoc.createElement !== "function") return false;

  if (feDoc.__aaExplorerFlashCleanup && typeof feDoc.__aaExplorerFlashCleanup === "function") {
    try { feDoc.__aaExplorerFlashCleanup(); } catch (_) {}
  }
  if (typeof feDoc.querySelectorAll === "function") {
    const stale = feDoc.querySelectorAll(".aa-explorer-flash-beacon");
    for (let i = 0; i < stale.length; i++) {
      const s = stale[i];
      if (s && s.parentNode) s.parentNode.removeChild(s);
    }
  }

  const accent = resolveExplorerSpotlightAccent(sourceEl);
  const rowEl = findExplorerRowElement(feLeaf, target, lookupPath);
  if (rowEl && typeof rowEl.scrollIntoView === "function") {
    try {
      rowEl.scrollIntoView({ block: "nearest" });
    } catch (_) {
      try { rowEl.scrollIntoView(); } catch (__) {}
    }
  }

  const rowRect = getVisibleExplorerRect(rowEl);
  const { tabHeaderEl, iconAnchorEl } = findExplorerTabElement(feLeaf, feDoc);
  const tabIconRect = getVisibleExplorerRect(iconAnchorEl);

  let rootFallbackEl = null;
  if (!rowRect) {
    const drawerHost =
      feContainer && typeof feContainer.closest === "function"
        ? feContainer.closest(".workspace-split, .workspace-drawer") || feContainer
        : feContainer;
    if (drawerHost && typeof drawerHost.querySelector === "function") {
      rootFallbackEl =
        drawerHost.querySelector(".workspace-drawer-vault-switcher") ||
        (feContainer && typeof feContainer.querySelector === "function"
          ? feContainer.querySelector(".nav-header")
          : null);
    }
  }
  const rootFallbackRect = getVisibleExplorerRect(rootFallbackEl);
  const containerRect = getVisibleExplorerRect(feContainer);

  let cx = null;
  let cy = null;
  if (rowRect) {
    const innerIcon =
      typeof rowEl.querySelector === "function"
        ? rowEl.querySelector(
            ".tree-item-icon, .nav-folder-collapse-indicator, .tree-item-inner, .nav-file-title-content, .nav-folder-title-content"
          )
        : null;
    const innerRect = getVisibleExplorerRect(innerIcon);
    if (innerRect) {
      const isTextSpan =
        innerIcon.classList &&
        (innerIcon.classList.contains("tree-item-inner") ||
          innerIcon.classList.contains("nav-file-title-content") ||
          innerIcon.classList.contains("nav-folder-title-content"));
      cx = isTextSpan
        ? innerRect.left + Math.min(12, innerRect.width * 0.5)
        : innerRect.left + innerRect.width * 0.5;
      cy = rowRect.top + rowRect.height * 0.5;
    } else {
      cx = rowRect.left + Math.min(22, Math.max(12, rowRect.width * 0.16));
      cy = rowRect.top + rowRect.height * 0.5;
    }
  } else if (tabIconRect) {
    cx = tabIconRect.left + tabIconRect.width * 0.5;
    cy = tabIconRect.top + tabIconRect.height * 0.5;
  } else if (rootFallbackRect) {
    cx = rootFallbackRect.left + Math.min(24, rootFallbackRect.width * 0.5);
    cy = rootFallbackRect.top + rootFallbackRect.height * 0.5;
  } else if (containerRect) {
    cx = containerRect.left + Math.min(28, containerRect.width * 0.5);
    cy = containerRect.top + Math.min(24, containerRect.height * 0.5);
  }

  const flashedTargets = [];
  if (rowEl && rowRect) {
    setCssVar(rowEl, "--aa-exp-accent", accent);
    restartTransientClass(rowEl, "is-flashing");
    restartTransientClass(rowEl, "aa-explorer-row-flash");
    flashedTargets.push([rowEl, ["is-flashing", "aa-explorer-row-flash"]]);
  }
  if (tabHeaderEl && getVisibleExplorerRect(tabHeaderEl)) {
    setCssVar(tabHeaderEl, "--aa-exp-accent", accent);
    restartTransientClass(tabHeaderEl, "is-flashing");
    restartTransientClass(tabHeaderEl, "aa-explorer-tab-flash");
    flashedTargets.push([tabHeaderEl, ["is-flashing", "aa-explorer-tab-flash"]]);
  } else if (!rowRect && rootFallbackEl && rootFallbackRect) {
    setCssVar(rootFallbackEl, "--aa-exp-accent", accent);
    restartTransientClass(rootFallbackEl, "aa-explorer-row-flash");
    flashedTargets.push([rootFallbackEl, ["aa-explorer-row-flash"]]);
  }

  let beaconEl = null;
  if (cx !== null && cy !== null && Number.isFinite(cx) && Number.isFinite(cy)) {
    const win = feDoc.defaultView || resolveHostWin(feDoc);
    const vw = win && Number.isFinite(win.innerWidth) && win.innerWidth > 0 ? win.innerWidth : 4096;
    const vh = win && Number.isFinite(win.innerHeight) && win.innerHeight > 0 ? win.innerHeight : 4096;
    const clampedX = Math.max(4, Math.min(vw - 4, Math.round(cx)));
    const clampedY = Math.max(4, Math.min(vh - 4, Math.round(cy)));

    beaconEl = feDoc.createElement("div");
    beaconEl.className = "aa-explorer-flash-beacon";
    beaconEl.setAttribute("aria-hidden", "true");
    setCssVar(beaconEl, "--aa-exp-x", `${clampedX}px`);
    setCssVar(beaconEl, "--aa-exp-y", `${clampedY}px`);
    setCssVar(beaconEl, "--aa-exp-accent", accent);
    const ringOuter = feDoc.createElement("span");
    ringOuter.className = "aa-explorer-flash-ring is-outer";
    const ringInner = feDoc.createElement("span");
    ringInner.className = "aa-explorer-flash-ring is-inner";
    beaconEl.appendChild(ringOuter);
    beaconEl.appendChild(ringInner);
    feDoc.body.appendChild(beaconEl);
  }

  let cleaned = false;
  let timerId = null;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (timerId !== null) {
      try { clearTimeout(timerId); } catch (_) {}
      timerId = null;
    }
    if (beaconEl && beaconEl.parentNode) {
      try { beaconEl.parentNode.removeChild(beaconEl); } catch (_) {}
    }
    for (let i = 0; i < flashedTargets.length; i++) {
      const [el, classes] = flashedTargets[i];
      if (!el) continue;
      for (let j = 0; j < classes.length; j++) {
        const c = classes[j];
        try {
          if (el.classList && typeof el.classList.remove === "function") el.classList.remove(c);
          else if (typeof el.removeClass === "function") el.removeClass(c);
        } catch (_) {}
      }
    }
    if (feDoc.__aaExplorerFlashCleanup === cleanup) {
      delete feDoc.__aaExplorerFlashCleanup;
    }
  };
  feDoc.__aaExplorerFlashCleanup = cleanup;
  timerId = setTimeout(cleanup, 1150);
  return Boolean(beaconEl || flashedTargets.length > 0);
}

async function revealVaultPathInExplorer(app, rawPath, sourceEl, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const hostDoc = getDoc(sourceEl);
  const cleanRaw = String(rawPath || "").trim();
  const lookupPath = cleanRaw === "/" ? "/" : cleanRaw.replace(/^\/+|\/+$/g, "");
  const copyFallback = String(o.copyText || cleanRaw || o.label || "").trim();
  if (!app || !app.vault || !lookupPath) {
    if (copyFallback) {
      const copied = await copyTextInHostWindow(sourceEl, copyFallback);
      showWindowAwareNotice(hostDoc, copied ? `Copied path: ${copyFallback}` : copyFallback);
      return copied;
    }
    return false;
  }
  try {
    let target = lookupPath === "/"
      ? (typeof app.vault.getRoot === "function" ? app.vault.getRoot() : null)
      : (typeof app.vault.getAbstractFileByPath === "function" ? app.vault.getAbstractFileByPath(lookupPath) : null);
    let fellBackToParent = false;
    let fellBackToRoot = false;
    if (!target && lookupPath && lookupPath !== "/" && typeof app.vault.getAbstractFileByPath === "function") {
      let cursor = lookupPath;
      while (!target && cursor.includes("/")) {
        cursor = cursor.slice(0, cursor.lastIndexOf("/"));
        if (cursor) {
          target = app.vault.getAbstractFileByPath(cursor);
          if (target) fellBackToParent = true;
        }
      }
      if (
        !target &&
        o.fallbackToRoot !== false &&
        !/^[a-z][a-z0-9+.-]*:/i.test(lookupPath) &&
        !lookupPath.startsWith("~") &&
        typeof app.vault.getRoot === "function"
      ) {
        target = app.vault.getRoot();
        if (target) fellBackToRoot = true;
      }
    }
    const ws = app.workspace;
    if (target && ws) {
      let feLeaf = typeof ws.getLeavesOfType === "function" ? (ws.getLeavesOfType("file-explorer") || [])[0] : null;
      if (!feLeaf && app.commands && typeof app.commands.executeCommandById === "function") {
        app.commands.executeCommandById("file-explorer:open");
        feLeaf = typeof ws.getLeavesOfType === "function" ? (ws.getLeavesOfType("file-explorer") || [])[0] : null;
      }
      if (feLeaf) {
        const wasExplorerHidden = Boolean(
          (ws.leftSplit && ws.leftSplit.collapsed) ||
            !getVisibleExplorerRect(feLeaf.view && feLeaf.view.containerEl)
        );
        if (typeof ws.revealLeaf === "function") {
          await ws.revealLeaf(feLeaf);
        }
        if (feLeaf.view && typeof feLeaf.view.revealInFolder === "function") {
          feLeaf.view.revealInFolder(target);
          try {
            const feDoc = feLeaf.view.containerEl && feLeaf.view.containerEl.ownerDocument;
            if (feDoc && feDoc.defaultView && typeof feDoc.defaultView.focus === "function") {
              feDoc.defaultView.focus();
            }
          } catch (_) {}
          const feAnchorDoc = getDoc((feLeaf.view && feLeaf.view.containerEl) || sourceEl);
          const runSpotlight = () => {
            triggerExplorerRevealSpotlight(feLeaf, target, sourceEl, lookupPath);
          };
          if (wasExplorerHidden) {
            scheduleInWin(feAnchorDoc, () => rafInWin(feAnchorDoc, runSpotlight), 210);
          } else {
            const winRef = (feAnchorDoc && feAnchorDoc.defaultView) || resolveHostWin(feAnchorDoc);
            if (winRef && typeof winRef.requestAnimationFrame === "function") {
              winRef.requestAnimationFrame(runSpotlight);
            } else {
              runSpotlight();
            }
          }
          const vaultName =
            app && app.vault && typeof app.vault.getName === "function" ? String(app.vault.getName() || "").trim() : "";
          const shownLabel =
            target.path === "/" || !target.path
              ? vaultName || String(o.label || cleanRaw || "vault root")
              : target.path;
          const noticeMsg = fellBackToRoot
            ? `Revealed ${vaultName || "vault root"} in File Explorer (${lookupPath} not created yet).`
            : fellBackToParent
            ? `Revealed parent folder ${target.path} in File Explorer.`
            : `Revealed ${shownLabel} in File Explorer.`;
          const nowTs = Date.now();
          const lastReveal = hostDoc && hostDoc.__aaLastExplorerRevealNotice;
          if (!lastReveal || lastReveal.msg !== noticeMsg || nowTs - lastReveal.ts > 2200) {
            if (hostDoc) {
              hostDoc.__aaLastExplorerRevealNotice = { msg: noticeMsg, ts: nowTs };
            }
            showWindowAwareNotice(hostDoc, noticeMsg);
          }
          return true;
        }
      }
    }
  } catch (_) {}
  if (copyFallback) {
    const copied = await copyTextInHostWindow(sourceEl, copyFallback);
    showWindowAwareNotice(
      hostDoc,
      copied ? `Copied path: ${copyFallback}` : copyFallback
    );
    return copied;
  }
  return false;
}

function appendUnifiedPathChip(host, app, chipInput) {
  if (!host || typeof host.createEl !== "function" || !chipInput) return null;
  const normalizeOpts = (inp) => {
    if (typeof inp === "string") {
      return { path: inp, label: inp, icon: "folder" };
    }
    if (inp && typeof inp === "object") {
      return Object.assign({ icon: "folder" }, inp);
    }
    return null;
  };
  let cur = normalizeOpts(chipInput);
  if (!cur || (!cur.path && !cur.label)) return null;

  const setIconFn = obsidian && typeof obsidian.setIcon === "function" ? obsidian.setIcon : null;
  const chipEl = host.createEl("button", {
    type: "button",
    cls: `aa-uhead-path-chip${cur.extraClass ? " " + cur.extraClass : ""}`,
  });
  const icoEl = chipEl.createSpan({ cls: "aa-uhead-path-ico" });
  const txtEl = chipEl.createSpan({ cls: "aa-uhead-path-txt" });

  const applyMeta = (nextOpts) => {
    const n = normalizeOpts(nextOpts);
    if (!n) return;
    cur = n;
    const disp = String(cur.label || cur.path || "").trim();
    txtEl.textContent = disp;
    while (icoEl.firstChild) icoEl.removeChild(icoEl.firstChild);
    if (setIconFn) {
      setIconFn(icoEl, cur.icon || "folder");
    }
    if (!icoEl.firstChild) {
      icoEl.textContent = "▸";
    }
    const tip =
      cur.tip ||
      `${disp} · Click to reveal in File Explorer · Right-click or Alt+click to copy path`;
    chipEl.setAttribute("aria-label", tip);
    chipEl.setAttribute("data-tooltip-position", cur.tooltipPos || "bottom");
    chipEl.setAttribute("data-tooltip-delay", "160");
  };
  applyMeta(cur);
  chipEl.__aaUpdatePathChip = applyMeta;

  chipEl.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const copyVal = String(cur.copyText || cur.path || cur.label || "").trim();
    if (ev.altKey && copyVal) {
      copyTextInHostWindow(chipEl, copyVal).then((ok) => {
        showWindowAwareNotice(getDoc(chipEl), ok ? `Copied path: ${copyVal}` : copyVal);
      });
      return;
    }
    if (typeof cur.onClick === "function") {
      cur.onClick(ev, chipEl);
      return;
    }
    void revealVaultPathInExplorer(app, cur.path || cur.label, chipEl, cur);
  });

  chipEl.addEventListener("contextmenu", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const copyVal = String(cur.copyText || cur.path || cur.label || "").trim();
    if (!copyVal) return;
    copyTextInHostWindow(chipEl, copyVal).then((ok) => {
      showWindowAwareNotice(getDoc(chipEl), ok ? `Copied path: ${copyVal}` : copyVal);
    });
  });

  return chipEl;
}

let _aporiaNameplateUidSeq = 0;

function renderAporiaAvionicsNameplateSvg(theme) {
  const isLight = theme === "light";
  const uid = "aa-np-" + (++_aporiaNameplateUidSeq);
  const bg0 = isLight ? "#f5f3ff" : "#2b1d5e";
  const bg1 = isLight ? "#ede9fe" : "#1b113c";
  const bg2 = isLight ? "#ddd6fe" : "#100a25";
  const rim0 = isLight ? "#7c3aed" : "#ddd6fe";
  const rim1 = isLight ? "#6d28d9" : "#8b5cf6";
  const rim2 = isLight ? "#4f46e5" : "#6366f1";
  const dotHi = isLight ? "#6d28d9" : "#c4b5fd";
  const dotLo = isLight ? "#8b5cf6" : "#8b5cf6";
  const txtFill = isLight ? "#3b0764" : "#f5f3ff";
  const glowOp = isLight ? "0.55" : "0.15";
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 172 24" width="154" height="21.5" role="img" aria-label="Aporia Atelier">`,
    `<defs>`,
    `<linearGradient id="${uid}-bg" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="${bg0}"/>`,
    `<stop offset="52%" stop-color="${bg1}"/>`,
    `<stop offset="100%" stop-color="${bg2}"/>`,
    `</linearGradient>`,
    `<linearGradient id="${uid}-rim" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="${rim0}"/>`,
    `<stop offset="46%" stop-color="${rim1}"/>`,
    `<stop offset="100%" stop-color="${rim2}"/>`,
    `</linearGradient>`,
    `<linearGradient id="${uid}-glow" x1="0" y1="0" x2="0" y2="1">`,
    `<stop offset="0%" stop-color="#ffffff" stop-opacity="${glowOp}"/>`,
    `<stop offset="52%" stop-color="#ffffff" stop-opacity="0.02"/>`,
    `<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>`,
    `</linearGradient>`,
    `</defs>`,
    `<rect x="1" y="1" width="170" height="22" rx="5.5" fill="url(#${uid}-bg)" stroke="url(#${uid}-rim)" stroke-width="1.35"/>`,
    `<rect x="2" y="2" width="168" height="10" rx="4.5" fill="url(#${uid}-glow)"/>`,
    `<circle cx="11.5" cy="12" r="1.45" fill="${dotHi}" opacity="0.92"/>`,
    `<circle cx="17.2" cy="12" r="1.0" fill="${dotLo}" opacity="0.72"/>`,
    `<text x="86" y="15.35" text-anchor="middle" fill="${txtFill}" font-family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="9.4" font-weight="800" letter-spacing="2.05">APORIA ATELIER</text>`,
    `<circle cx="154.8" cy="12" r="1.0" fill="${dotLo}" opacity="0.72"/>`,
    `<circle cx="160.5" cy="12" r="1.45" fill="${dotHi}" opacity="0.92"/>`,
    `</svg>`,
  ].join("");
}

function renderUnifiedHeader(host, app, opts) {
  if (!host || typeof host.createDiv !== "function") return null;
  const o = opts && typeof opts === "object" ? opts : {};
  const variant =
    o.variant === "sidebar"
      ? "sidebar"
      : o.variant === "modal"
      ? "modal"
      : o.variant === "slim"
      ? "slim"
      : "workspace";
  const stageId = o.stageId || "l0";
  const tone =
    o.tone ||
    (pipeCore && typeof pipeCore.resolveHeaderTone === "function"
      ? pipeCore.resolveHeaderTone(o.guideId || o.selfTarget || stageId || o.title)
      : "aporia");
  const theme = o.theme || getTheme(host);

  const clsParts = ["aa-uhead", `is-${variant}`];
  if (o.inModal) clsParts.push("is-in-modal");
  if (o.extraClass) clsParts.push(o.extraClass);

  const rootEl = host.createDiv({
    cls: clsParts.join(" "),
    attr: { "data-aa-tone": tone },
  });

  // Stamp host & ancestor containers directly so CSS never needs full-DOM `:has(.aa-uhead)` rules
  if (host.classList && typeof host.classList.add === "function") {
    host.classList.add("aa-uhead-host-card");
  } else if (typeof host.addClass === "function") {
    host.addClass("aa-uhead-host-card");
  }
  if (typeof host.setAttribute === "function") {
    host.setAttribute("data-aa-host-tone", tone);
  }
  if (typeof host.closest === "function") {
    const modalHost = host.closest(".modal");
    if (modalHost) {
      if (modalHost.classList) modalHost.classList.add("aa-modal-has-uhead");
      if (typeof modalHost.setAttribute === "function") modalHost.setAttribute("data-aa-host-tone", tone);
    }
    const vtcHost = host.closest(".vertical-tab-content");
    if (vtcHost) {
      if (vtcHost.classList) vtcHost.classList.add("aa-vtc-has-uhead");
      if (typeof vtcHost.setAttribute === "function") vtcHost.setAttribute("data-aa-host-tone", tone);
    }
    const vcHost = host.closest(".view-content");
    if (vcHost && vcHost.classList) {
      vcHost.classList.add("aa-vc-has-uhead");
    }
  }
  if (app && app.workspace && typeof app.workspace.on === "function") {
    try {
      ensureSuiteRibbonConsolidator(app, String(o.selfTarget || o.guideId || stageId || "suite"));
    } catch (_) {}
  }

  const leftEl = rootEl.createDiv({ cls: "aa-uhead-left" });
  let logoColEl = null;
  let logoHostEl = null;
  let stagePillEl = null;
  let stackEl = null;
  let titleRowEl = null;
  let titleEl = null;
  let subrowEl = null;
  let rightEl = null;

  if (variant === "slim") {
    rightEl = rootEl.createDiv({
      cls: `aa-uhead-right is-slim-right${o.rightClass ? " " + o.rightClass : ""}`,
    });
  } else {
    logoColEl = leftEl.createDiv({ cls: "aa-logo-stage-col aa-uhead-logo-col" });
    logoHostEl = logoColEl.createDiv({
      cls: `aa-uhead-bento${o.logoClass ? " " + o.logoClass : ""}`,
    });
    const svgMarkup =
      o.bentoSvg ||
      (pipeCore && typeof pipeCore.renderStudioGuideBentoLogoSVG === "function"
        ? pipeCore.renderStudioGuideBentoLogoSVG(o.guideId || o.selfTarget || stageId, theme)
        : pipeCore.renderPipelineHeaderBentoSVG(theme));
    if (svgMarkup) {
      appendSafeSvg(logoHostEl, svgMarkup);
    }
    if (stageId && o.hideStagePill !== true) {
      stagePillEl = appendPipelineStagePill(logoColEl, app, stageId, {
        micro: true,
        initialPage: o.stageInitialPage,
        microCode: o.microCode,
        microLabel: o.microLabel,
      });
    }

    stackEl = leftEl.createDiv({ cls: "aa-uhead-stack aa-ws-title-stack" });
    titleRowEl = stackEl.createDiv({ cls: "aa-uhead-title-row" });
    const titleTag =
      o.titleTag ||
      (variant === "workspace" ? "h2" : variant === "sidebar" ? "span" : o.inModal ? "h2" : "div");
    const rawTitleStr = String(o.title || "");
    const brandPrefixMatch =
      variant !== "sidebar" ? /^(\s*Aporia Atelier)(?:\s+[—–-]\s+|\s+)(.+)$/i.exec(rawTitleStr) : null;
    titleEl = titleRowEl.createEl(titleTag, {
      cls: `aa-uhead-title ${variant === "modal" ? "aa-pipe-title" : "aa-ws-title"}${brandPrefixMatch ? " has-brand-nameplate" : ""}${o.titleClass ? " " + o.titleClass : ""}`,
      text: brandPrefixMatch ? "" : rawTitleStr,
    });
    if (brandPrefixMatch) {
      if (titleEl && typeof titleEl.createSpan === "function") {
        const nameplateEl = titleEl.createSpan({
          cls: "aa-uhead-brand-nameplate",
          attr: {
            role: "button",
            tabindex: "0",
            "aria-label": "Aporia Atelier — Click to open L0 → L5 Research Pipeline Guide",
            "data-tooltip-position": "bottom",
            "data-tooltip-delay": "160",
          },
        });
        appendSafeSvg(nameplateEl, renderAporiaAvionicsNameplateSvg(theme));
        if (!nameplateEl.firstChild) {
          nameplateEl.textContent = brandPrefixMatch[1].trim();
        }
        const activateNameplate = (ev) => {
          if (ev) {
            ev.preventDefault();
            ev.stopPropagation();
          }
          const enclosingPipeModal =
            typeof nameplateEl.closest === "function" ? nameplateEl.closest(".modal.aa-pipe-modal") : null;
          if (enclosingPipeModal && enclosingPipeModal.__aaPipeGuideModal) {
            enclosingPipeModal.__aaPipeGuideModal.activePage = "overview";
            enclosingPipeModal.__aaPipeGuideModal.render();
            return;
          }
          openPipelineGuideModal(app, stageId || "l2", nameplateEl, "overview");
        };
        if (typeof nameplateEl.addEventListener === "function") {
          nameplateEl.addEventListener("click", activateNameplate);
          nameplateEl.addEventListener("keydown", (ev) => {
            if (ev && (ev.key === "Enter" || ev.key === " ")) activateNameplate(ev);
          });
        }
        titleEl.createSpan({
          cls: "aa-uhead-title-tail",
          text: brandPrefixMatch[2].trim(),
        });
      } else if (titleEl) {
        titleEl.textContent = rawTitleStr;
      }
    }
    if (o.titleTip) {
      titleEl.setAttribute("aria-label", o.titleTip);
      titleEl.setAttribute("data-tooltip-position", "bottom");
      titleEl.setAttribute("data-tooltip-delay", "160");
    }
    if (o.kbdBadge) {
      titleRowEl.createSpan({ cls: "aa-uhead-kbd", text: String(o.kbdBadge) });
    }

    if (variant === "sidebar") {
      rightEl = titleRowEl.createDiv({
        cls: `aa-uhead-right is-sidebar-right${o.rightClass ? " " + o.rightClass : ""}`,
      });
    }

    subrowEl = stackEl.createDiv({ cls: "aa-uhead-subrow" });
    if (variant !== "sidebar") {
      rightEl = rootEl.createDiv({
        cls: `aa-uhead-right${o.rightClass ? " " + o.rightClass : ""}`,
      });
    }
  }

  let backBtn = null;
  let fwdBtn = null;
  let dockEl = null;
  let appsCueEl = null;
  let pathChipEl = null;
  let syncSidebarRollupFn = null;
  let clearSidebarRollupFn = null;
  const resolvedLeafView = resolveHostLeafView(host, app, o.navView);
  const toggleClassSafe = (el, cls, on) => {
    if (!el) return;
    const want = Boolean(on);
    if (el.classList && typeof el.classList.contains === "function") {
      if (el.classList.contains(cls) === want) return;
      if (want) el.classList.add(cls);
      else el.classList.remove(cls);
      return;
    }
    if (typeof el.toggleClass === "function") {
      el.toggleClass(cls, want);
    } else if (el.classList && typeof el.classList.toggle === "function") {
      el.classList.toggle(cls, want);
    } else if (want && typeof el.addClass === "function") {
      el.addClass(cls);
    } else if (!want && typeof el.removeClass === "function") {
      el.removeClass(cls);
    }
  };
  const setAttrSafeIfChanged = (el, attrName, val) => {
    if (!el || typeof el.setAttribute !== "function") return;
    const str = String(val);
    if (typeof el.getAttribute === "function" && el.getAttribute(attrName) === str) return;
    el.setAttribute(attrName, str);
  };
  const removeAttrSafe = (el, attrName) => {
    if (el && typeof el.removeAttribute === "function") {
      el.removeAttribute(attrName);
    }
  };

  const attachFloatingSuitePopover = (floatOpts) => {
    const fo = floatOpts && typeof floatOpts === "object" ? floatOpts : {};
    const isWorkspace = Boolean(fo.isWorkspace);
    const isSlim = Boolean(fo.isSlim);
    const cueEl = fo.cueEl;
    const navNode = fo.navWrap || null;
    const pinKey = `${variant}:${String(o.selfTarget || o.stageId || o.tone || "").trim().toLowerCase()}:${String(o.title || "").trim().toLowerCase()}`;
    const pinnedSet = getPinnedSuiteBarKeys(app);
    const isPinned = () => Boolean(pinnedSet.has(pinKey));

    const existingDocForCleanup = (rootEl && rootEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
    if (existingDocForCleanup) {
      if (existingDocForCleanup.__aaFloatingSuiteDocks && typeof existingDocForCleanup.__aaFloatingSuiteDocks.forEach === "function") {
        for (const prevDock of Array.from(existingDocForCleanup.__aaFloatingSuiteDocks)) {
          if (!prevDock || prevDock.ownerHost === host || !prevDock.rootEl || prevDock.rootEl.isConnected === false) {
            if (prevDock && typeof prevDock.teardownController === "function") {
              try { prevDock.teardownController(); } catch (_) {}
            } else if (prevDock && typeof prevDock.destroyPop === "function") {
              try { prevDock.destroyPop({ keepPinned: true }); } catch (_) {}
            }
            existingDocForCleanup.__aaFloatingSuiteDocks.delete(prevDock);
          }
        }
      } else if (
        existingDocForCleanup.__aaActiveFloatingSuiteDock &&
        typeof existingDocForCleanup.__aaActiveFloatingSuiteDock.destroyPop === "function"
      ) {
        const prevDock = existingDocForCleanup.__aaActiveFloatingSuiteDock;
        if (prevDock.ownerHost === host || !prevDock.rootEl || prevDock.rootEl.isConnected === false) {
          try { prevDock.destroyPop({ keepPinned: true }); } catch (_) {}
        }
      }
    }

    let closeTimer = null;
    let popEl = null;
    let suppressHoverUntil = 0;
    let lastPointerType = "mouse";
    let activePopCleanup = null;
    let controllerWinCleanup = null;
    const syncCueState = () => {
      const p = isPinned();
      const open = Boolean(popEl && popEl.isConnected);
      if (cueEl) {
        setAttrSafeIfChanged(cueEl, "aria-expanded", open ? "true" : "false");
        setAttrSafeIfChanged(cueEl, "aria-pressed", p ? "true" : "false");
        const wantTxt = p ? "Apps ▴" : "Apps ▾";
        if (cueEl.textContent !== wantTxt) cueEl.textContent = wantTxt;
        toggleClassSafe(cueEl, "is-pinned", p);
        toggleClassSafe(cueEl, "is-open", open);
      }
      if (popEl) {
        toggleClassSafe(popEl, "is-pinned", p);
      }
      toggleClassSafe(rootEl, "is-floating-dock-open", open);
      toggleClassSafe(rootEl, "is-floating-dock-pinned", p);
    };
    const setPinned = (next) => {
      if (next) pinnedSet.add(pinKey);
      else pinnedSet.delete(pinKey);
      syncCueState();
    };
    const isOwnerVisible = () => {
      if (!rootEl || rootEl.isConnected === false) return false;
      const hostDoc = rootEl.ownerDocument;
      const bodyRect =
        hostDoc && hostDoc.body && typeof hostDoc.body.getBoundingClientRect === "function"
          ? hostDoc.body.getBoundingClientRect()
          : null;
      const hasRealLayout = Boolean(bodyRect && bodyRect.width > 0 && bodyRect.height > 0);
      if (hasRealLayout && typeof rootEl.getBoundingClientRect === "function") {
        const r = rootEl.getBoundingClientRect();
        if (!r || r.width <= 0 || r.height <= 0) return false;
      } else if ("offsetParent" in rootEl && rootEl.offsetParent === null && hasRealLayout) {
        return false;
      }
      const win = hostDoc && hostDoc.defaultView;
      if (win && typeof win.getComputedStyle === "function") {
        const cs = win.getComputedStyle(rootEl);
        if (cs && (cs.display === "none" || cs.visibility === "hidden")) return false;
        if (!hasRealLayout) {
          let cur = rootEl.parentElement;
          while (cur && cur.nodeType === 1) {
            const pcs = win.getComputedStyle(cur);
            if (pcs && (pcs.display === "none" || pcs.visibility === "hidden")) return false;
            cur = cur.parentElement;
          }
        }
      }
      return true;
    };
    const cancelClose = () => {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
    };
    const destroyPop = (destroyOpts) => {
      const dOpts = destroyOpts && typeof destroyOpts === "object" ? destroyOpts : {};
      if (dOpts.unpin) {
        pinnedSet.delete(pinKey);
      }
      cancelClose();
      if (typeof activePopCleanup === "function") {
        const fn = activePopCleanup;
        activePopCleanup = null;
        try { fn(); } catch (_) {}
      }
      if (navNode && navNode.parentNode) {
        try { navNode.parentNode.removeChild(navNode); } catch (_) {}
      }
      if (popEl) {
        try { popEl.remove(); } catch (_) {}
        popEl = null;
      }
      syncCueState();
      const hostDoc = (rootEl && rootEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
      if (hostDoc && hostDoc.__aaActiveFloatingSuiteDock && hostDoc.__aaActiveFloatingSuiteDock.destroyPop === destroyPop) {
        hostDoc.__aaActiveFloatingSuiteDock = null;
      }
    };
    const scheduleClose = (delayMs = 170) => {
      if (isPinned()) {
        cancelClose();
        return;
      }
      cancelClose();
      closeTimer = setTimeout(() => {
        closeTimer = null;
        if (!isPinned()) destroyPop();
      }, delayMs);
    };
    const hotzones = cueEl
      ? [cueEl]
      : isWorkspace
      ? [logoColEl, logoHostEl, stagePillEl, titleRowEl, titleEl]
      : [subrowEl];
    const isInsideDockHotzone = (node) => {
      if (!node) return false;
      if (popEl && typeof popEl.contains === "function" && popEl.contains(node)) return true;
      for (const z of hotzones) {
        if (z && (z === node || (typeof z.contains === "function" && z.contains(node)))) return true;
      }
      return false;
    };
    const positionPop = (targetPop) => {
      if (!targetPop) return;
      const hostDoc = (rootEl && rootEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
      const anchorEl = (host && typeof host.getBoundingClientRect === "function") ? host : rootEl;
      if (!hostDoc || !anchorEl || typeof anchorEl.getBoundingClientRect !== "function") return;
      const rect = anchorEl.getBoundingClientRect();
      const win = hostDoc.defaultView || (typeof window !== "undefined" ? window : null);
      const vw = (win && win.innerWidth) || 1280;
      const vh = (win && win.innerHeight) || 800;

      if (isWorkspace) {
        const cueRect = cueEl && typeof cueEl.getBoundingClientRect === "function" ? cueEl.getBoundingClientRect() : null;
        const titleRect = titleRowEl && typeof titleRowEl.getBoundingClientRect === "function" ? titleRowEl.getBoundingClientRect() : rect;
        const subRect = !isSlim && subrowEl && typeof subrowEl.getBoundingClientRect === "function" ? subrowEl.getBoundingClientRect() : null;
        const logoRect = logoColEl && typeof logoColEl.getBoundingClientRect === "function" ? logoColEl.getBoundingClientRect() : null;
        const popW = targetPop.offsetWidth || 312;
        const popH = targetPop.offsetHeight || 36;
        let rawLeft;
        if (isSlim && cueRect && cueRect.width > 0) {
          rawLeft = Math.round(cueRect.left);
        } else if (!isPinned() && cueRect && cueRect.width > 0) {
          const minTitleLeft = Math.round(titleRect && titleRect.width > 0 ? titleRect.left : rect.left);
          rawLeft = Math.max(minTitleLeft, Math.round(cueRect.left - 72));
        } else {
          rawLeft = Math.round(titleRect && titleRect.width > 0 ? titleRect.left : rect.left);
        }
        const leftPx = Math.max(6, Math.min(rawLeft, Math.max(6, vw - popW - 6)));
        let anchorBottom;
        if (isSlim && cueRect && cueRect.height > 0) {
          anchorBottom = Math.round(cueRect.bottom + 5);
        } else if (isPinned() && subRect && subRect.height > 0) {
          anchorBottom = Math.round(Math.max(subRect.bottom + 4, (titleRect && titleRect.bottom ? titleRect.bottom + 5 : 0)));
        } else if (cueRect && cueRect.height > 0) {
          anchorBottom = Math.round(cueRect.bottom + 5);
        } else if (titleRect && titleRect.height > 0) {
          anchorBottom = Math.round(titleRect.bottom + 5);
        } else {
          anchorBottom = Math.round(((logoRect && logoRect.bottom) || rect.bottom) + 2);
        }
        const topOrigin = (isSlim && cueRect) ? cueRect.top : ((titleRect && titleRect.top) || rect.top);
        const topPx = (anchorBottom + popH > vh - 6)
          ? Math.max(6, Math.round(topOrigin - popH - 4))
          : anchorBottom;
        if (targetPop.style) {
          targetPop.style.left = leftPx + "px";
          targetPop.style.top = topPx + "px";
        }
      } else {
        const subRect = typeof subrowEl.getBoundingClientRect === "function" ? subrowEl.getBoundingClientRect() : null;
        const logoRect = typeof logoColEl.getBoundingClientRect === "function" ? logoColEl.getBoundingClientRect() : null;
        const naturalBottom = (subRect && subRect.height > 0)
          ? Math.min(rect.bottom, Math.max(subRect.bottom + 5, (logoRect && logoRect.height > 0 && logoRect.height <= 56 ? logoRect.bottom + 4 : subRect.bottom + 5)))
          : rect.bottom;
        const cardW = Math.round(rect.width || 0);
        if (targetPop.style && cardW > 0) {
          targetPop.style.minWidth = cardW + "px";
        }
        const popW = Math.max(targetPop.offsetWidth || 268, cardW);
        const popH = targetPop.offsetHeight || 33;
        const isRightSide = (rect.left + (rect.width || 0) / 2) > (vw / 2);
        const rawLeft = isRightSide
          ? Math.round(rect.right - popW)
          : Math.round(rect.left);
        const leftPx = Math.max(6, Math.min(rawLeft, Math.max(6, vw - popW - 4)));
        const topPx = (naturalBottom + 3 + popH > vh - 6)
          ? Math.max(6, Math.round(rect.top - popH - 3))
          : Math.round(naturalBottom + 2);
        if (targetPop.style) {
          targetPop.style.left = leftPx + "px";
          targetPop.style.top = topPx + "px";
        }
      }
    };
    const openPop = (openOpts) => {
      const oo = openOpts && typeof openOpts === "object" ? openOpts : {};
      if (!oo.force && !isPinned() && Date.now() < suppressHoverUntil) return;
      cancelClose();
      const hostDoc = (rootEl && rootEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
      const anchorEl = (host && typeof host.getBoundingClientRect === "function") ? host : rootEl;
      if (!hostDoc || !hostDoc.body || !anchorEl || typeof anchorEl.getBoundingClientRect !== "function") return;
      if (rootEl.isConnected === false || !isOwnerVisible()) return;
      if (popEl && popEl.isConnected) {
        syncCueState();
        positionPop(popEl);
        if (oo.focusFirst && typeof popEl.querySelector === "function") {
          const firstBtn = popEl.querySelector("button.aa-ws-nav-btn:not(:disabled), button.aa-suite-btn:not(:disabled)");
          if (firstBtn && typeof firstBtn.focus === "function") {
            try { firstBtn.focus({ preventScroll: true }); } catch (_) { firstBtn.focus(); }
          }
        }
        return;
      }

      if (hostDoc.__aaFloatingSuiteDocks && typeof hostDoc.__aaFloatingSuiteDocks.forEach === "function") {
        for (const d of Array.from(hostDoc.__aaFloatingSuiteDocks)) {
          if (!d || d.destroyPop === destroyPop) continue;
          if (!d.rootEl || d.rootEl.isConnected === false) {
            try { d.destroyPop({ keepPinned: true }); } catch (_) {}
            hostDoc.__aaFloatingSuiteDocks.delete(d);
          } else if (!(typeof d.isPinned === "function" && d.isPinned())) {
            try { d.destroyPop(); } catch (_) {}
          }
        }
      } else if (hostDoc.__aaActiveFloatingSuiteDock && hostDoc.__aaActiveFloatingSuiteDock.destroyPop !== destroyPop) {
        if (!(typeof hostDoc.__aaActiveFloatingSuiteDock.isPinned === "function" && hostDoc.__aaActiveFloatingSuiteDock.isPinned())) {
          try { hostDoc.__aaActiveFloatingSuiteDock.destroyPop(); } catch (_) {}
        }
      }
      try {
        hostDoc.body.querySelectorAll(".aa-floating-suite-popover, .tzs-floating-suite-popover").forEach((el) => {
          if (!el) return;
          if (el.__aaOwnerRoot && el.__aaOwnerRoot.isConnected !== false && typeof el.__aaIsPinned === "function" && el.__aaIsPinned()) {
            return;
          }
          el.remove();
        });
      } catch (_) {}

      const popCls = `aa-floating-suite-popover${isWorkspace ? " is-workspace-pop" : ""}${isPinned() ? " is-pinned" : ""}`;
      const pop = hostDoc.body.createDiv
        ? hostDoc.body.createDiv({
            cls: popCls,
            attr: {
              "data-aa-tone": tone,
              role: "toolbar",
            },
          })
        : hostDoc.createElement("div");
      if (!hostDoc.body.createDiv) {
        pop.className = popCls;
        pop.setAttribute("data-aa-tone", tone);
        pop.setAttribute("role", "toolbar");
        hostDoc.body.appendChild(pop);
      }
      pop.__aaOwnerRoot = rootEl;
      pop.__aaIsPinned = isPinned;
      const cleanupPopBarTips = installBarBelowTooltipGuard(pop, hostDoc, cueEl);

      let dockHost = pop;
      if (isWorkspace) {
        dockHost = pop.createDiv
          ? pop.createDiv({ cls: "aa-floating-suite-bar" })
          : (() => {
              const d = hostDoc.createElement("div");
              d.className = "aa-floating-suite-bar";
              pop.appendChild(d);
              return d;
            })();
        if (navNode) {
          if (o.navView) updateBoundWorkspaceNavButtonState(o.navView);
          dockHost.appendChild(navNode);
        }
      }

      renderSuiteCompanionDock(dockHost, app, {
        selfTarget: o.selfTarget || "",
        compact: !isWorkspace,
        includeSeparator: Boolean(isWorkspace && navNode),
        extraClass: `aa-floating-suite-dock${isWorkspace ? " is-workspace-dock" : ""}${o.dockClass ? " " + o.dockClass : ""}`,
        btnClass: o.dockBtnClass || "",
        onOpenCompanion: typeof o.onOpenCompanion === "function"
          ? (target, btn, item, ev) => {
              if (!isPinned() && !(ev && ev.shiftKey)) destroyPop();
              return o.onOpenCompanion(target, btn, item, ev);
            }
          : (_target, _btn, _item, ev) => {
              if (!isPinned() && !(ev && ev.shiftKey)) destroyPop();
              return false;
            },
      });
      pop.addEventListener("click", (ev) => {
        const clickedBtn = ev && ev.target && typeof ev.target.closest === "function" ? ev.target.closest("button") : null;
        if (clickedBtn) {
          if (clickedBtn.disabled) return;
          if (!isPinned() && !(ev && ev.shiftKey)) scheduleClose(20);
          return;
        }
        if (
          ev &&
          cueEl &&
          typeof cueEl.getBoundingClientRect === "function" &&
          typeof ev.clientX === "number" &&
          typeof ev.clientY === "number"
        ) {
          const cr = cueEl.getBoundingClientRect();
          if (cr && cr.width > 0 && ev.clientX >= cr.left - 2 && ev.clientX <= cr.right + 2 && ev.clientY >= cr.top - 2 && ev.clientY <= cr.bottom + 2) {
            togglePinFromAction(ev);
          }
        }
      });

      positionPop(pop);
      const win = hostDoc.defaultView || (typeof window !== "undefined" ? window : null);

      pop.addEventListener("mouseenter", cancelClose);
      pop.addEventListener("mouseleave", () => scheduleClose(240));
      pop.addEventListener("focusin", cancelClose);
      pop.addEventListener("focusout", (fev) => {
        if (isPinned()) return;
        const next = fev && fev.relatedTarget;
        if (!next || !isInsideDockHotzone(next)) {
          scheduleClose(180);
        }
      });
      pop.addEventListener("keydown", (kev) => {
        if (kev.key === "ArrowRight" || kev.key === "ArrowLeft" || kev.key === "Home" || kev.key === "End") {
          const btns = Array.from(pop.querySelectorAll("button.aa-ws-nav-btn:not(:disabled), button.aa-suite-btn:not(:disabled)"));
          if (!btns.length) return;
          const curI = btns.indexOf(hostDoc.activeElement);
          let nextI = 0;
          if (kev.key === "ArrowRight") nextI = curI >= 0 ? (curI + 1) % btns.length : 0;
          else if (kev.key === "ArrowLeft") nextI = curI > 0 ? curI - 1 : btns.length - 1;
          else if (kev.key === "End") nextI = btns.length - 1;
          kev.preventDefault();
          try { btns[nextI].focus({ preventScroll: true }); } catch (_) { btns[nextI].focus(); }
        }
      });

      const onDocPointerDown = (pev) => {
        if (isPinned()) return;
        const t = pev && pev.target;
        if (isInsideDockHotzone(t)) return;
        destroyPop();
      };
      const onDocKeyDown = (kev) => {
        if (kev.key === "Escape") {
          if (
            typeof hostDoc.querySelector === "function" &&
            hostDoc.querySelector(".modal-container, .aa-cart-drawer-backdrop, .aa-cart-lightbox-backdrop, .ao-doc-lightbox-backdrop, body > .menu")
          ) {
            if (!isPinned()) destroyPop();
            return;
          }
          kev.preventDefault();
          kev.stopPropagation();
          if (typeof kev.stopImmediatePropagation === "function") kev.stopImmediatePropagation();
          setPinned(false);
          suppressHoverUntil = Date.now() + 220;
          destroyPop();
          if (cueEl && typeof cueEl.focus === "function") {
            try { cueEl.focus({ preventScroll: true }); } catch (_) { cueEl.focus(); }
          }
        }
      };
      if (typeof hostDoc.addEventListener === "function") {
        hostDoc.addEventListener("pointerdown", onDocPointerDown, true);
        hostDoc.addEventListener("mousedown", onDocPointerDown, true);
      }
      if (win && typeof win.addEventListener === "function") {
        win.addEventListener("keydown", onDocKeyDown, true);
      }
      const wsRefs = [];
      if (app && app.workspace && typeof app.workspace.on === "function") {
        const onWsChange = () => {
          if (!isPinned()) {
            destroyPop();
            return;
          }
          if (!isOwnerVisible()) {
            destroyPop({ keepPinned: true });
          } else if (popEl && popEl.isConnected) {
            positionPop(popEl);
          }
        };
        try { wsRefs.push(app.workspace.on("active-leaf-change", onWsChange)); } catch (_) {}
      }
      activePopCleanup = () => {
        try { cleanupPopBarTips(); } catch (_) {}
        if (typeof hostDoc.removeEventListener === "function") {
          try { hostDoc.removeEventListener("pointerdown", onDocPointerDown, true); } catch (_) {}
          try { hostDoc.removeEventListener("mousedown", onDocPointerDown, true); } catch (_) {}
        }
        if (win && typeof win.removeEventListener === "function") {
          try { win.removeEventListener("keydown", onDocKeyDown, true); } catch (_) {}
        }
        if (wsRefs.length && app && app.workspace && typeof app.workspace.offref === "function") {
          for (const ref of wsRefs) {
            try { app.workspace.offref(ref); } catch (_) {}
          }
        }
      };

      popEl = pop;
      syncCueState();
      hostDoc.__aaActiveFloatingSuiteDock = { destroyPop, isPinned, rootEl, ownerHost: host };

      if (oo.focusFirst && typeof pop.querySelector === "function") {
        const firstBtn = pop.querySelector("button.aa-ws-nav-btn:not(:disabled), button.aa-suite-btn:not(:disabled)");
        if (firstBtn && typeof firstBtn.focus === "function") {
          try { firstBtn.focus({ preventScroll: true }); } catch (_) { firstBtn.focus(); }
        }
      }
    };

    const isSubrowUtilityTarget = (ev) => {
      const t = ev && ev.target;
      return Boolean(
        t &&
          typeof t.closest === "function" &&
          t.closest(".tpt-radar-bento-tools, .aa-uhead-subrow-tools, .aa-uhead-twirl-btn, .aa-uhead-stack-btn")
      );
    };
    const togglePinFromAction = (ev, optsToggle) => {
      if (ev) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      if (isPinned()) {
        setPinned(false);
        suppressHoverUntil = Date.now() + 260;
        destroyPop();
      } else {
        setPinned(true);
        suppressHoverUntil = 0;
        openPop(Object.assign({ force: true }, optsToggle || {}));
      }
    };
    if (cueEl && typeof cueEl.addEventListener === "function") {
      cueEl.addEventListener("pointerdown", (ev) => {
        lastPointerType = (ev && ev.pointerType) || "mouse";
      });
      cueEl.addEventListener("click", (ev) => {
        const fromKeyboard = Boolean(ev && ev.detail === 0);
        togglePinFromAction(ev, { focusFirst: fromKeyboard });
      });
      cueEl.addEventListener("keydown", (ev) => {
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          ev.stopPropagation();
          suppressHoverUntil = 0;
          openPop({ force: true, focusFirst: true });
        } else if (ev.key === "Enter" || ev.key === " ") {
          togglePinFromAction(ev, { focusFirst: true });
        }
      });
    }
    const hoverTargets = cueEl
      ? [cueEl]
      : isWorkspace
      ? [logoColEl, titleRowEl]
      : [];
    for (const z of hoverTargets) {
      if (!z || typeof z.addEventListener !== "function") continue;
      z.addEventListener("pointerdown", (ev) => {
        lastPointerType = (ev && ev.pointerType) || "mouse";
      });
      z.addEventListener("mouseenter", (ev) => {
        if (lastPointerType === "touch" || lastPointerType === "pen") return;
        if (ev && typeof ev.buttons === "number" && ev.buttons !== 0) return;
        openPop();
      });
      z.addEventListener("mouseleave", () => scheduleClose(220));
    }
    if (rightEl && typeof rightEl.addEventListener === "function") {
      if (isWorkspace) {
        rightEl.addEventListener("mouseover", (ev) => {
          if (ev && ev.target === rightEl) return;
          scheduleClose(90);
        });
      } else {
        rightEl.addEventListener("mouseenter", () => scheduleClose(90));
      }
    }
    if (host && typeof host.addEventListener === "function") {
      host.addEventListener("mouseleave", () => scheduleClose(190));
    } else if (typeof rootEl.addEventListener === "function") {
      rootEl.addEventListener("mouseleave", () => scheduleClose(190));
    }

    const watcher = ensurePinnedSuiteDockWatcher(app);
    const controllerDoc = (rootEl && rootEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
    const controllerWin = controllerDoc && controllerDoc.defaultView;
    const controllerEntry = {
      destroyPop,
      isPinned,
      rootEl,
      ownerHost: host,
      syncVisibility: () => {
        if (!rootEl || rootEl.isConnected === false) {
          controllerEntry.teardownController();
          return;
        }
        if (typeof syncSidebarRollupFn === "function") {
          try { syncSidebarRollupFn(); } catch (_) {}
        }
        syncCueState();
        if (!isPinned()) {
          if (popEl && popEl.isConnected) destroyPop();
          return;
        }
        if (!isOwnerVisible()) {
          if (popEl && popEl.isConnected) destroyPop({ keepPinned: true });
          return;
        }
        if (!popEl || !popEl.isConnected) {
          openPop({ force: true });
        } else {
          positionPop(popEl);
        }
      },
      teardownController: () => {
        destroyPop({ keepPinned: true });
        if (typeof clearSidebarRollupFn === "function") {
          try { clearSidebarRollupFn(); } catch (_) {}
        }
        if (typeof controllerWinCleanup === "function") {
          const fn = controllerWinCleanup;
          controllerWinCleanup = null;
          try { fn(); } catch (_) {}
        }
        if (controllerDoc && controllerDoc.__aaFloatingSuiteDocks) {
          try { controllerDoc.__aaFloatingSuiteDocks.delete(controllerEntry); } catch (_) {}
        }
        if (watcher) {
          try { watcher.unregister(controllerEntry); } catch (_) {}
        }
      },
    };
    if (controllerDoc) {
      if (!controllerDoc.__aaFloatingSuiteDocks) {
        controllerDoc.__aaFloatingSuiteDocks = new Set();
      }
      controllerDoc.__aaFloatingSuiteDocks.add(controllerEntry);
    }
    if (watcher) {
      watcher.register(controllerEntry);
    }
    if (controllerWin && typeof controllerWin.addEventListener === "function") {
      const onWinClose = () => controllerEntry.teardownController();
      const onWinResize = () => {
        if (typeof syncSidebarRollupFn === "function") {
          try { syncSidebarRollupFn(); } catch (_) {}
        }
        if (popEl && popEl.isConnected) positionPop(popEl);
      };
      controllerWin.addEventListener("pagehide", onWinClose, false);
      controllerWin.addEventListener("unload", onWinClose, false);
      controllerWin.addEventListener("resize", onWinResize, false);
      controllerWinCleanup = () => {
        try { controllerWin.removeEventListener("pagehide", onWinClose, false); } catch (_) {}
        try { controllerWin.removeEventListener("unload", onWinClose, false); } catch (_) {}
        try { controllerWin.removeEventListener("resize", onWinResize, false); } catch (_) {}
      };
    }

    syncCueState();
    if (isPinned()) {
      setTimeout(() => {
        if (rootEl && rootEl.isConnected !== false && isPinned() && isOwnerVisible()) {
          openPop({ force: true });
        }
      }, 0);
    }

    rootEl.__aaDestroyFloatingDock = () => controllerEntry.teardownController();
    rootEl.__aaCloseUnpinnedFloatingDock = () => {
      if (!isPinned() && popEl && popEl.isConnected) {
        suppressHoverUntil = Date.now() + 260;
        destroyPop();
      }
    };
  };

  if (variant === "slim") {
    const navTarget = o.navView || resolvedLeafView;
    if (o.showNav !== false && navTarget) {
      const navWrap = leftEl.createDiv({ cls: "aa-uhead-nav is-slim-nav" });
      const setIconFn = obsidian && typeof obsidian.setIcon === "function" ? obsidian.setIcon : null;
      backBtn = navWrap.createEl("button", { type: "button", cls: "aa-ws-nav-btn" });
      if (setIconFn) setIconFn(backBtn, "arrow-left");
      else backBtn.textContent = "←";
      backBtn.setAttribute("aria-label", "Navigate back");
      backBtn.setAttribute("data-tooltip-position", "bottom");
      fwdBtn = navWrap.createEl("button", { type: "button", cls: "aa-ws-nav-btn" });
      if (setIconFn) setIconFn(fwdBtn, "arrow-right");
      else fwdBtn.textContent = "→";
      fwdBtn.setAttribute("aria-label", "Navigate forward");
      fwdBtn.setAttribute("data-tooltip-position", "bottom");
      bindWorkspaceNavButtons(navTarget, backBtn, fwdBtn, o.navOpts || {});
    }
    const plugins = (app && app.plugins && app.plugins.plugins) || {};
    const selfTarget = String(o.selfTarget || "").trim().toLowerCase();
    const hasCompanionItems = CANONICAL_SUITE_DOCK_DEFS.some(
      (d) => d.target !== selfTarget && Boolean(plugins[d.pluginId])
    );
    if (o.showDock !== false && hasCompanionItems) {
      appsCueEl = leftEl.createEl("button", {
        type: "button",
        cls: "aa-uhead-apps-cue is-workspace-cue is-slim-cue",
        text: "Apps ▾",
        attr: {
          "aria-haspopup": "toolbar",
          "aria-expanded": "false",
          "aria-pressed": "false",
          "aria-label": "Toggle Aporia Atelier companion apps",
          "data-tooltip-position": "top",
          "data-tooltip-delay": "160",
        },
      });
      attachFloatingSuitePopover({
        isWorkspace: true,
        isSlim: true,
        cueEl: appsCueEl,
        navWrap: null,
      });
    }
    if (o.pathChip) {
      pathChipEl = appendUnifiedPathChip(leftEl, app, o.pathChip);
    }
    subrowEl = leftEl.createDiv({ cls: "aa-uhead-subrow is-slim-subrow" });
    if (o.subtitle) {
      subrowEl.createSpan({
        cls: `aa-uhead-byline${o.subtitleClass ? " " + o.subtitleClass : ""}`,
        text: String(o.subtitle),
      });
    }
  } else if (variant === "workspace") {
    let navWrap = null;
    const navTarget = o.navView || resolvedLeafView;
    const keepInlineNav = o.inlineNav !== false;
    if (o.showNav !== false && navTarget) {
      navWrap = subrowEl.createDiv({ cls: "aa-uhead-nav" });
      const setIconFn = obsidian && typeof obsidian.setIcon === "function" ? obsidian.setIcon : null;
      backBtn = navWrap.createEl("button", { type: "button", cls: "aa-ws-nav-btn" });
      if (setIconFn) setIconFn(backBtn, "arrow-left");
      else backBtn.textContent = "←";
      backBtn.setAttribute("aria-label", "Navigate back");
      backBtn.setAttribute("data-tooltip-position", "bottom");
      fwdBtn = navWrap.createEl("button", { type: "button", cls: "aa-ws-nav-btn" });
      if (setIconFn) setIconFn(fwdBtn, "arrow-right");
      else fwdBtn.textContent = "→";
      fwdBtn.setAttribute("aria-label", "Navigate forward");
      fwdBtn.setAttribute("data-tooltip-position", "bottom");
      bindWorkspaceNavButtons(navTarget, backBtn, fwdBtn, o.navOpts || {});
    }
    if (o.pathChip) {
      pathChipEl = appendUnifiedPathChip(subrowEl, app, o.pathChip);
    }
    if (o.floatingDock === false) {
      if (o.showDock !== false) {
        dockEl = renderSuiteCompanionDock(subrowEl, app, {
          selfTarget: o.selfTarget || "",
          includeSeparator: Boolean(backBtn),
          onOpenCompanion: o.onOpenCompanion,
          extraClass: o.dockClass || "",
          btnClass: o.dockBtnClass || "",
        });
      }
    } else {
      let popNavNode = null;
      if (!keepInlineNav && navWrap) {
        if (typeof navWrap.remove === "function") navWrap.remove();
        else if (navWrap.parentNode) navWrap.parentNode.removeChild(navWrap);
        popNavNode = navWrap;
      }
      if (o.subtitle) {
        subrowEl.createDiv({
          cls: `aa-uhead-sub aa-pipe-sub${o.subtitleClass ? " " + o.subtitleClass : ""}`,
          text: String(o.subtitle),
        });
      }
      const plugins = (app && app.plugins && app.plugins.plugins) || {};
      const selfTarget = String(o.selfTarget || "").trim().toLowerCase();
      const hasCompanionItems = CANONICAL_SUITE_DOCK_DEFS.some(
        (d) => d.target !== selfTarget && Boolean(plugins[d.pluginId])
      );
      if (o.showDock !== false && (hasCompanionItems || Boolean(popNavNode))) {
        appsCueEl = titleRowEl.createEl("button", {
          type: "button",
          cls: "aa-uhead-apps-cue is-workspace-cue",
          text: "Apps ▾",
          attr: {
            "aria-haspopup": "toolbar",
            "aria-expanded": "false",
            "aria-pressed": "false",
            "aria-label": "Toggle Aporia Atelier companion apps",
            "data-tooltip-position": "top",
            "data-tooltip-delay": "160",
          },
        });
        attachFloatingSuitePopover({
          isWorkspace: true,
          cueEl: appsCueEl,
          navWrap: popNavNode,
        });
      }
    }
  } else if (variant === "sidebar") {
    const inCenterRoot = isLeafInCenterRoot(host, app, resolvedLeafView);
    const rollupKey =
      o.collapsible === false
        ? ""
        : String(
            (resolvedLeafView && typeof resolvedLeafView.getViewType === "function" && resolvedLeafView.getViewType()) ||
              o.selfTarget ||
              o.guideId ||
              o.title ||
              stageId ||
              ""
          )
            .trim()
            .toLowerCase();

    let twirlBtnEl = null;
    let stackBtnEl = null;

    const APORIA_SOLO_SIDEBAR_TYPES = new Set([
      "taxonomy-zotero-sync-sentinel",
      "taxonomy-zotero-sync-sentinel-sidebar",
      "taxonomy-zotero-sync-inspector",
      "taxonomy-zotero-sync-collections",
      "taxonomy-zotero-sync-pdf-annotations",
      "taxonomy-research-radar",
      "tpt-research-radar",
      "citation-provenance-audit",
      "atelier-organon-view",
    ]);
    const syncSoloAporiaTabsClass = (tabsNode) => {
      if (!tabsNode || typeof tabsNode.querySelectorAll !== "function") return false;
      const inSideSplit = Boolean(
        typeof tabsNode.closest === "function" && tabsNode.closest(".mod-right-split, .mod-left-split")
      );
      if (!inSideSplit) {
        toggleClassSafe(tabsNode, "aa-tabs-solo-aporia", false);
        return false;
      }
      const hdrs = tabsNode.querySelectorAll(".workspace-tab-header-container-inner > .workspace-tab-header");
      const dtype = hdrs && hdrs.length === 1 && typeof hdrs[0].getAttribute === "function"
        ? String(hdrs[0].getAttribute("data-type") || "")
        : "";
      const isTopSplitGroup = Boolean(
        tabsNode.classList &&
          typeof tabsNode.classList.contains === "function" &&
          (tabsNode.classList.contains("mod-top") ||
            tabsNode.classList.contains("mod-top-right-space") ||
            tabsNode.classList.contains("mod-top-left-space"))
      );
      const isSolo = Boolean(!isTopSplitGroup && hdrs && hdrs.length === 1 && APORIA_SOLO_SIDEBAR_TYPES.has(dtype));
      toggleClassSafe(tabsNode, "aa-tabs-solo-aporia", isSolo);
      return isSolo;
    };

    const customCollapseHandler = typeof o.onCustomCollapseToggle === "function" ? o.onCustomCollapseToggle : null;
    const isCustomCollapsed = () => Boolean(o.customCollapsed);

    if (rollupKey) {
      let userToggledRollup = false;
      let sidebarCollapsed = customCollapseHandler ? false : isSidebarRollupCollapsed(app, rollupKey);
      let lastTabsEl = null;

      const computeTabsRightStatusBarPad = (tabsNode, extraPadPx) => {
        if (!tabsNode || typeof tabsNode.closest !== "function") return 0;
        const inRightSplit = Boolean(tabsNode.closest(".mod-right-split"));
        const isBottomTabsInSplit = Boolean(inRightSplit && !tabsNode.nextElementSibling);
        if (!isBottomTabsInSplit) return 0;
        const ownerDoc = tabsNode.ownerDocument || (typeof document !== "undefined" ? document : null);
        if (!ownerDoc || typeof ownerDoc.querySelector !== "function") return 0;
        const winRef = (ownerDoc && ownerDoc.defaultView) || (typeof window !== "undefined" ? window : null);
        const sbEl = ownerDoc.querySelector("body > .status-bar, .app-container .status-bar, .status-bar");
        if (!sbEl || typeof sbEl.getBoundingClientRect !== "function") return 0;
        const sbDisp = winRef && typeof winRef.getComputedStyle === "function" ? winRef.getComputedStyle(sbEl).display : "";
        const sbRect = sbDisp !== "none" ? sbEl.getBoundingClientRect() : null;
        const tabsRect = typeof tabsNode.getBoundingClientRect === "function" ? tabsNode.getBoundingClientRect() : null;
        if (
          sbRect &&
          sbRect.height > 8 &&
          sbRect.width > 20 &&
          (!tabsRect || tabsRect.width === 0 || sbRect.right > tabsRect.left + 8)
        ) {
          return Math.max(30, Math.min(56, Math.ceil(sbRect.height + (typeof extraPadPx === "number" ? extraPadPx : 4))));
        }
        return 0;
      };

      const syncExpandedTabsStatusBarPad = (tabsNode, isCollapsedActive) => {
        if (!tabsNode) return;
        const expPad = !isCollapsedActive ? computeTabsRightStatusBarPad(tabsNode, 10) : 0;
        toggleClassSafe(tabsNode, "aa-tabs-expanded-status-pad", expPad > 0);
        if (tabsNode.style) {
          if (expPad > 0 && typeof tabsNode.style.setProperty === "function") {
            const nextVal = expPad + "px";
            if (typeof tabsNode.style.getPropertyValue !== "function" || tabsNode.style.getPropertyValue("--aa-expanded-status-pad") !== nextVal) {
              tabsNode.style.setProperty("--aa-expanded-status-pad", nextVal);
            }
          } else if (typeof tabsNode.style.removeProperty === "function") {
            if (typeof tabsNode.style.getPropertyValue !== "function" || tabsNode.style.getPropertyValue("--aa-expanded-status-pad")) {
              try { tabsNode.style.removeProperty("--aa-expanded-status-pad"); } catch (_) {}
            }
          }
        }
      };

      const resolveVisibleLeafInTabsNode = (tabsNode) => {
        if (!tabsNode || typeof tabsNode.querySelectorAll !== "function") return null;
        const leaves = tabsNode.querySelectorAll(":scope > .workspace-tab-container > .workspace-leaf");
        if (!leaves || !leaves.length) return null;
        if (leaves.length === 1) return leaves[0];
        for (let i = 0; i < leaves.length; i++) {
          const lf = leaves[i];
          if (lf && lf.classList && typeof lf.classList.contains === "function" && lf.classList.contains("mod-active")) {
            return lf;
          }
        }
        const tabHdrs = tabsNode.querySelectorAll(
          ":scope > .workspace-tab-header-container .workspace-tab-header-container-inner > .workspace-tab-header"
        );
        if (tabHdrs && tabHdrs.length === leaves.length) {
          for (let i = 0; i < tabHdrs.length; i++) {
            const th = tabHdrs[i];
            if (th && th.classList && typeof th.classList.contains === "function" && th.classList.contains("is-active")) {
              return leaves[i];
            }
          }
        }
        const ownerDoc = tabsNode.ownerDocument || (typeof document !== "undefined" ? document : null);
        const winRef = (ownerDoc && ownerDoc.defaultView) || (typeof window !== "undefined" ? window : null);
        for (let i = 0; i < leaves.length; i++) {
          const lf = leaves[i];
          if (!lf) continue;
          const inlineDisp = lf.style && lf.style.display;
          if (inlineDisp === "none") continue;
          if (winRef && typeof winRef.getComputedStyle === "function") {
            const cs = winRef.getComputedStyle(lf);
            if (cs && cs.display === "none") continue;
          }
          return lf;
        }
        return leaves[0];
      };

      const syncTabsCollapsedClasses = (tabsNode) => {
        if (!tabsNode || typeof tabsNode.querySelector !== "function") return false;
        syncSoloAporiaTabsClass(tabsNode);
        if (typeof tabsNode.querySelectorAll === "function") {
          const leafContents = tabsNode.querySelectorAll(
            ":scope > .workspace-tab-container > .workspace-leaf > .workspace-leaf-content"
          );
          for (let li = 0; li < leafContents.length; li++) {
            const lc = leafContents[li];
            const colHead =
              lc && typeof lc.querySelector === "function"
                ? lc.querySelector(".aa-uhead.is-sidebar.is-sidebar-collapsed")
                : null;
            toggleClassSafe(lc, "aa-leaf-sidebar-collapsed", Boolean(colHead));
            if (colHead) {
              const cardHost =
                typeof colHead.closest === "function" ? colHead.closest(".aa-uhead-host-card") : null;
              if (cardHost) toggleClassSafe(cardHost, "aa-card-sidebar-collapsed", true);
            }
          }
        }
        const visibleLeaf = resolveVisibleLeafInTabsNode(tabsNode);
        const activeCollapsed = Boolean(
          visibleLeaf &&
            typeof visibleLeaf.querySelector === "function" &&
            visibleLeaf.querySelector(":scope > .workspace-leaf-content .aa-uhead.is-sidebar.is-sidebar-collapsed")
        );
        toggleClassSafe(tabsNode, "aa-tabs-sidebar-collapsed", activeCollapsed);
        if (activeCollapsed) {
          if (tabsNode.style) {
            const curFg = tabsNode.style.flexGrow;
            if (curFg && curFg !== "0") {
              tabsNode.__aaSavedFlexGrow = curFg;
            }
            tabsNode.style.flexGrow = "0";
          }
        } else {
          if (tabsNode.style && tabsNode.style.flexGrow === "0") {
            tabsNode.style.flexGrow = tabsNode.__aaSavedFlexGrow || "28";
          }
          toggleClassSafe(tabsNode, "aa-tabs-has-status-pad", false);
          if (tabsNode.style && typeof tabsNode.style.removeProperty === "function") {
            if (typeof tabsNode.style.getPropertyValue !== "function" || tabsNode.style.getPropertyValue("--aa-collapsed-sidebar-h")) {
              try { tabsNode.style.removeProperty("--aa-collapsed-sidebar-h"); } catch (_) {}
            }
            if (typeof tabsNode.style.getPropertyValue !== "function" || tabsNode.style.getPropertyValue("--aa-collapsed-status-pad")) {
              try { tabsNode.style.removeProperty("--aa-collapsed-status-pad"); } catch (_) {}
            }
          }
        }
        syncExpandedTabsStatusBarPad(tabsNode, activeCollapsed);
        return activeCollapsed;
      };

      const clearTabsCollapseVar = () => {
        const tabsTarget =
          lastTabsEl ||
          (rootEl && typeof rootEl.closest === "function" ? rootEl.closest(".workspace-tabs") : null);
        toggleClassSafe(host, "aa-card-sidebar-collapsed", false);
        const leafContentTarget =
          rootEl && typeof rootEl.closest === "function" ? rootEl.closest(".workspace-leaf-content") : null;
        if (leafContentTarget) {
          const stillHasCollapsed = Boolean(
            typeof leafContentTarget.querySelector === "function" &&
              leafContentTarget.querySelector(".aa-uhead.is-sidebar.is-sidebar-collapsed")
          );
          if (!stillHasCollapsed) {
            toggleClassSafe(leafContentTarget, "aa-leaf-sidebar-collapsed", false);
          }
        }
        if (tabsTarget) {
          const stillActiveCollapsed = syncTabsCollapsedClasses(tabsTarget);
          toggleClassSafe(tabsTarget, "aa-tabs-expanded-status-pad", false);
          if (tabsTarget.style && typeof tabsTarget.style.removeProperty === "function") {
            try { tabsTarget.style.removeProperty("--aa-expanded-status-pad"); } catch (_) {}
            if (!stillActiveCollapsed) {
              try { tabsTarget.style.removeProperty("--aa-collapsed-sidebar-h"); } catch (_) {}
              try { tabsTarget.style.removeProperty("--aa-collapsed-status-pad"); } catch (_) {}
            }
          }
        }
        lastTabsEl = null;
      };
      clearSidebarRollupFn = clearTabsCollapseVar;

      const syncStackBtnMetrics = () => {
        if (!stackBtnEl || stackBtnEl.isConnected === false) return;
        const liveInCenter = isLeafInCenterRoot(host, app, resolvedLeafView);
        const targetLeaf = resolvedLeafView && resolvedLeafView.leaf;
        if (liveInCenter || isMobileSidebarRuntime() || !targetLeaf) {
          if (stackBtnEl.style && stackBtnEl.style.display !== "none") stackBtnEl.style.display = "none";
          return;
        }
        const stInfo = describeSidebarLeafStackState(app, targetLeaf);
        if (!stInfo.inSideSplit || (stInfo.isSoloStacked && stInfo.siblingGroupCount === 0)) {
          if (stackBtnEl.style && stackBtnEl.style.display !== "none") stackBtnEl.style.display = "none";
          return;
        }
        if (stackBtnEl.style && stackBtnEl.style.display !== "") stackBtnEl.style.display = "";
        const prevMode = typeof stackBtnEl.getAttribute === "function" ? stackBtnEl.getAttribute("data-stack-state") : "";
        const nextMode = stInfo.isSoloStacked ? "stacked" : "tabbed";
        if (prevMode !== nextMode) {
          setAttrSafeIfChanged(stackBtnEl, "data-stack-state", nextMode);
          if (typeof stackBtnEl.empty === "function") stackBtnEl.empty();
          else stackBtnEl.textContent = "";
          appendSafeSvg(
            stackBtnEl,
            stInfo.isSoloStacked ? renderSidebarMergeTabSvg(11.5) : renderSidebarStackBelowSvg(11.5)
          );
        }
        toggleClassSafe(stackBtnEl, "is-stacked", stInfo.isSoloStacked);
        setAttrSafeIfChanged(stackBtnEl, "aria-pressed", stInfo.isSoloStacked ? "true" : "false");
        setAttrSafeIfChanged(
          stackBtnEl,
          "aria-label",
          stInfo.isSoloStacked
            ? "Merge card back into sidebar tabs (Right-click header for options)"
            : "Stack card vertically below (view multiple sidebars at once)"
        );
      };

      const syncSidebarRollupMetrics = () => {
        if (!rootEl || rootEl.isConnected === false) {
          clearTabsCollapseVar();
          return;
        }
        syncStackBtnMetrics();
        const liveInCenter = isLeafInCenterRoot(host, app, resolvedLeafView);
        const tabsEl = typeof rootEl.closest === "function" ? rootEl.closest(".workspace-tabs") : null;
        if (lastTabsEl && lastTabsEl !== tabsEl) {
          syncTabsCollapsedClasses(lastTabsEl);
        }
        lastTabsEl = tabsEl;
        if (tabsEl) syncSoloAporiaTabsClass(tabsEl);

        const vcEl = typeof rootEl.closest === "function" ? rootEl.closest(".view-content") : null;
        if (vcEl) {
          let br = host;
          while (br && br !== vcEl && br.nodeType === 1) {
            toggleClassSafe(br, "aa-uhead-branch", true);
            br = br.parentElement;
          }
        }
        const leafContentEl =
          typeof rootEl.closest === "function" ? rootEl.closest(".workspace-leaf-content") : null;
        const leafEl = typeof rootEl.closest === "function" ? rootEl.closest(".workspace-leaf") : null;
        const visibleGroupLeaf = tabsEl ? resolveVisibleLeafInTabsNode(tabsEl) : null;
        const isActiveTabLeaf = Boolean(!leafEl || !visibleGroupLeaf || visibleGroupLeaf === leafEl);
        syncTopSidebarCartButtonsInDoc(getDoc(host));

        const syncTitleCollapsedAffordance = (isCol) => {
          if (!titleEl) return;
          toggleClassSafe(titleEl, "is-collapsed-expand-cue", Boolean(isCol));
        };

        if (liveInCenter) {
          toggleClassSafe(rootEl, "is-sidebar-collapsed", false);
          toggleClassSafe(host, "aa-card-sidebar-collapsed", false);
          if (leafContentEl) toggleClassSafe(leafContentEl, "aa-leaf-sidebar-collapsed", false);
          syncTitleCollapsedAffordance(false);
          if (twirlBtnEl && twirlBtnEl.style && twirlBtnEl.style.display !== "none") twirlBtnEl.style.display = "none";
          if (isActiveTabLeaf) clearTabsCollapseVar();
          return;
        }

        if (customCollapseHandler) {
          const cCol = isCustomCollapsed();
          toggleClassSafe(rootEl, "is-sidebar-collapsed", false);
          toggleClassSafe(host, "aa-card-sidebar-collapsed", false);
          if (leafContentEl) toggleClassSafe(leafContentEl, "aa-leaf-sidebar-collapsed", false);
          if (tabsEl) syncTabsCollapsedClasses(tabsEl);
          if (twirlBtnEl) {
            if (twirlBtnEl.style && twirlBtnEl.style.display !== "") twirlBtnEl.style.display = "";
            toggleClassSafe(twirlBtnEl, "is-collapsed", cCol);
            setAttrSafeIfChanged(twirlBtnEl, "aria-expanded", cCol ? "false" : "true");
            setAttrSafeIfChanged(
              twirlBtnEl,
              "aria-label",
              cCol
                ? (o.customExpandTip || "Expand sidebar card")
                : (o.customCollapseTip || "Collapse sidebar card to icon strip")
            );
          }
          syncTitleCollapsedAffordance(cCol);
          return;
        }

        if (twirlBtnEl) {
          if (twirlBtnEl.style && twirlBtnEl.style.display !== "") twirlBtnEl.style.display = "";
          toggleClassSafe(twirlBtnEl, "is-collapsed", sidebarCollapsed);
          setAttrSafeIfChanged(twirlBtnEl, "aria-expanded", sidebarCollapsed ? "false" : "true");
          setAttrSafeIfChanged(
            twirlBtnEl,
            "aria-label",
            sidebarCollapsed ? "Expand sidebar card" : "Collapse sidebar card to header bar"
          );
        }
        syncTitleCollapsedAffordance(sidebarCollapsed);

        if (!sidebarCollapsed) {
          toggleClassSafe(rootEl, "is-sidebar-collapsed", false);
          toggleClassSafe(host, "aa-card-sidebar-collapsed", false);
          if (leafContentEl) toggleClassSafe(leafContentEl, "aa-leaf-sidebar-collapsed", false);
          if (tabsEl) syncTabsCollapsedClasses(tabsEl);
          return;
        }

        if (vcEl && vcEl.scrollTop) {
          try { vcEl.scrollTop = 0; } catch (_) {}
        }
        toggleClassSafe(rootEl, "is-sidebar-collapsed", true);
        toggleClassSafe(host, "aa-card-sidebar-collapsed", true);
        if (leafContentEl) toggleClassSafe(leafContentEl, "aa-leaf-sidebar-collapsed", true);

        // Never overwrite shared .workspace-tabs height from a hidden background tab
        if (!isActiveTabLeaf) {
          if (tabsEl) syncTabsCollapsedClasses(tabsEl);
          return;
        }

        if (tabsEl) {
          toggleClassSafe(tabsEl, "aa-tabs-sidebar-collapsed", true);
        }

        if (tabsEl && tabsEl.style && typeof tabsEl.style.setProperty === "function") {
          const cardEl = host && host !== rootEl && typeof host.getBoundingClientRect === "function" ? host : rootEl;
          const tabsRect = typeof tabsEl.getBoundingClientRect === "function" ? tabsEl.getBoundingClientRect() : null;
          const cardRect = typeof cardEl.getBoundingClientRect === "function" ? cardEl.getBoundingClientRect() : null;
          const leafRect = leafEl && typeof leafEl.getBoundingClientRect === "function" ? leafEl.getBoundingClientRect() : null;
          const ownerDoc = tabsEl.ownerDocument || (typeof document !== "undefined" ? document : null);
          const winRef = (ownerDoc && ownerDoc.defaultView) || (typeof window !== "undefined" ? window : null);
          const tabHdrEl =
            typeof tabsEl.querySelector === "function"
              ? tabsEl.querySelector(":scope > .workspace-tab-header-container")
              : null;
          let tabHdrH = 0;
          if (tabHdrEl && typeof tabHdrEl.getBoundingClientRect === "function") {
            const hdrDisp = winRef && typeof winRef.getComputedStyle === "function" ? winRef.getComputedStyle(tabHdrEl).display : "";
            if (hdrDisp !== "none") {
              tabHdrH = Math.max(0, Math.round(tabHdrEl.getBoundingClientRect().height || 40));
            }
          }

          // Account for Obsidian's floating bottom-right .status-bar overlapping the bottom-most right-sidebar card
          const statusBarPad = computeTabsRightStatusBarPad(tabsEl, 4);
          syncExpandedTabsStatusBarPad(tabsEl, true);

          let measuredPx = 35 + tabHdrH;
          if (tabsRect && cardRect && cardRect.height > 0 && tabsRect.width > 0) {
            const bottomPad = leafRect
              ? Math.max(3, Math.min(7, Math.round(cardRect.top - leafRect.top)))
              : 4;
            const rawSpan = Math.ceil(cardRect.bottom - tabsRect.top + bottomPad);
            const minExpected = 24 + tabHdrH;
            if (rawSpan >= minExpected && rawSpan <= 260) {
              measuredPx = rawSpan;
            }
          } else {
            scheduleInWin(host, () => {
              if (rootEl && rootEl.isConnected !== false && sidebarCollapsed) {
                syncSidebarRollupMetrics();
              }
            }, 35);
          }
          const finalCollapsedH = measuredPx + statusBarPad;
          const nextHVal = finalCollapsedH + "px";
          if (typeof tabsEl.style.getPropertyValue !== "function" || tabsEl.style.getPropertyValue("--aa-collapsed-sidebar-h") !== nextHVal) {
            tabsEl.style.setProperty("--aa-collapsed-sidebar-h", nextHVal);
          }
          toggleClassSafe(tabsEl, "aa-tabs-has-status-pad", statusBarPad > 0);
          if (statusBarPad > 0) {
            const nextPadVal = statusBarPad + "px";
            if (typeof tabsEl.style.getPropertyValue !== "function" || tabsEl.style.getPropertyValue("--aa-collapsed-status-pad") !== nextPadVal) {
              tabsEl.style.setProperty("--aa-collapsed-status-pad", nextPadVal);
            }
          } else if (typeof tabsEl.style.removeProperty === "function") {
            if (typeof tabsEl.style.getPropertyValue !== "function" || tabsEl.style.getPropertyValue("--aa-collapsed-status-pad")) {
              try { tabsEl.style.removeProperty("--aa-collapsed-status-pad"); } catch (_) {}
            }
          }
        }
      };
      syncSidebarRollupFn = syncSidebarRollupMetrics;

      const setCollapsedState = (nextBool, persistDisk) => {
        if (isLeafInCenterRoot(host, app, resolvedLeafView)) return;
        const nextCollapsed = Boolean(nextBool);
        const parentTabs = resolvedLeafView && resolvedLeafView.leaf && resolvedLeafView.leaf.parent;
        if (nextCollapsed && !sidebarCollapsed) {
          if (parentTabs && typeof parentTabs.dimension === "number" && parentTabs.dimension >= 8) {
            parentTabs.__aaPreCollapseDim = parentTabs.dimension;
          }
        }
        sidebarCollapsed = nextCollapsed;
        if (typeof rootEl.__aaCloseUnpinnedFloatingDock === "function") {
          try { rootEl.__aaCloseUnpinnedFloatingDock(); } catch (_) {}
        }
        syncSidebarRollupMetrics();
        const sp = resolvedLeafView && resolvedLeafView.leaf ? resolveSidebarSplitForLeaf(app, resolvedLeafView.leaf) : null;
        if (sp) {
          rebalanceSidebarSplitDimensions(app, sp, !sidebarCollapsed ? parentTabs : null, { explicitToggle: true });
        } else if (!sidebarCollapsed && parentTabs && typeof parentTabs.setDimension === "function") {
          const curDim = typeof parentTabs.dimension === "number" ? parentTabs.dimension : 33;
          if (curDim < 18) {
            const restored = Math.max(28, Math.min(52, Number(parentTabs.__aaPreCollapseDim) || 34));
            try { parentTabs.setDimension(restored); } catch (_) {}
          }
        }
        rafInWin(host, () => {
          syncSidebarRollupMetrics();
          if (sp) rebalanceSidebarSplitDimensions(app, sp, !sidebarCollapsed ? parentTabs : null, { explicitToggle: true });
        });
        if (persistDisk !== false) {
          void setSidebarRollupCollapsed(app, rollupKey, sidebarCollapsed);
        }
      };

      rootEl.__aaIsSidebarCollapsed = () => Boolean(sidebarCollapsed);
      rootEl.__aaSyncSidebarRollup = syncSidebarRollupMetrics;
      rootEl.__aaSetSidebarCollapsed = (nextBool, persistDisk) => {
        userToggledRollup = true;
        setCollapsedState(nextBool, persistDisk);
      };

      const soloExpandThisSidebarDrawer = () => {
        const hostDocRef = getDoc(host);
        const splitContainer =
          rootEl && typeof rootEl.closest === "function"
            ? rootEl.closest(".mod-right-split, .mod-left-split")
            : null;
        const scope = splitContainer || hostDocRef;
        if (scope && typeof scope.querySelectorAll === "function") {
          const allSideUheads = scope.querySelectorAll(".aa-uhead.is-sidebar");
          for (let si = 0; si < allSideUheads.length; si++) {
            const other = allSideUheads[si];
            if (!other || other === rootEl) continue;
            if (typeof other.__aaSetSidebarCollapsed === "function") {
              other.__aaSetSidebarCollapsed(true, true);
            }
          }
        }
        setCollapsedState(false, true);
      };
      rootEl.__aaSoloExpandSidebar = soloExpandThisSidebarDrawer;

      const toggleSidebarRollup = (ev) => {
        if (isLeafInCenterRoot(host, app, resolvedLeafView)) return;
        if (ev) {
          ev.preventDefault();
          ev.stopPropagation();
        }
        if (customCollapseHandler) {
          customCollapseHandler(ev || null, isCustomCollapsed());
          return;
        }
        if (ev && ev.altKey) {
          userToggledRollup = true;
          soloExpandThisSidebarDrawer();
          return;
        }
        userToggledRollup = true;
        setCollapsedState(!sidebarCollapsed, true);
      };

      if (twirlBtnEl) {
        twirlBtnEl.addEventListener("click", toggleSidebarRollup);
      }
      if (logoHostEl && typeof logoHostEl.addEventListener === "function") {
        logoHostEl.addEventListener("click", (ev) => {
          toggleSidebarRollup(ev);
        });
      }
      if (titleEl && typeof titleEl.addEventListener === "function") {
        titleEl.addEventListener("click", (ev) => {
          toggleSidebarRollup(ev);
        });
      }
      if (typeof rootEl.addEventListener === "function") {
        rootEl.addEventListener("click", (ev) => {
          if (!sidebarCollapsed) return;
          const t = ev && ev.target;
          if (
            t &&
            typeof t.closest === "function" &&
            t.closest(
              "button, a, input, select, textarea, .aa-stage-pill, .aa-uhead-twirl-btn, .aa-uhead-stack-btn, .aa-uhead-apps-cue, .aa-capture-cart-btn, .aa-doctor-icon-btn, .aa-guide-icon-btn"
            )
          ) {
            return;
          }
          toggleSidebarRollup(ev);
        });
      }
      ensureSidebarDividerPullToExpand(app, getDoc(host));
      ensureNativeSidebarTabClickToFold(app, getDoc(host));

      if (typeof rootEl.addEventListener === "function") {
        rootEl.addEventListener("contextmenu", (ev) => {
          if (isLeafInCenterRoot(host, app, resolvedLeafView)) return;
          const t = ev && ev.target;
          if (
            t &&
            typeof t.closest === "function" &&
            t.closest(".aa-uhead-path-chip, .aa-capture-cart-btn, .aa-doctor-icon-btn, .aa-guide-icon-btn")
          ) {
            return;
          }
          openSidebarHeaderContextMenu(app, resolvedLeafView, rootEl, ev, {
            title: String(o.title || "Sidebar Card"),
            isCollapsed: () => (customCollapseHandler ? isCustomCollapsed() : Boolean(sidebarCollapsed)),
            setCollapsed: (next) => {
              if (customCollapseHandler) {
                if (Boolean(next) !== isCustomCollapsed()) customCollapseHandler(null, isCustomCollapsed());
                return;
              }
              rootEl.__aaSetSidebarCollapsed(next, true);
            },
            syncUi: syncSidebarRollupMetrics,
          });
        });
      }

      syncSidebarRollupMetrics();
      if (sidebarCollapsed && !customCollapseHandler) {
        rafInWin(host, () => syncSidebarRollupMetrics());
      }
      if (!customCollapseHandler && resolvedLeafView && resolvedLeafView.leaf) {
        const initSp = resolveSidebarSplitForLeaf(app, resolvedLeafView.leaf);
        if (initSp) {
          if (initSp.__aaInitRebalanceTimer) {
            try { clearTimeout(initSp.__aaInitRebalanceTimer); } catch (_) {}
          }
          initSp.__aaInitRebalanceTimer = setTimeout(() => {
            initSp.__aaInitRebalanceTimer = null;
            rebalanceSidebarSplitDimensions(app, initSp, null, { passiveInit: true });
          }, 110);
        }
      }
      if (!customCollapseHandler && (!app || !app.__aporiaUiPrefs)) {
        void ensureAporiaUiPrefsLoaded(app).then(() => {
          if (userToggledRollup || !rootEl || rootEl.isConnected === false) return;
          const diskCollapsed = isSidebarRollupCollapsed(app, rollupKey);
          if (diskCollapsed !== sidebarCollapsed) {
            sidebarCollapsed = diskCollapsed;
            syncSidebarRollupMetrics();
            if (sidebarCollapsed) rafInWin(host, () => syncSidebarRollupMetrics());
          }
        });
      }
    } else if (typeof rootEl.closest === "function") {
      const te = rootEl.closest(".workspace-tabs");
      if (te) syncSoloAporiaTabsClass(te);
    }

    if (o.floatingDock === false) {
      if (o.showDock !== false) {
        dockEl = renderSuiteCompanionDock(subrowEl, app, {
          selfTarget: o.selfTarget || "",
          compact: true,
          includeSeparator: false,
          onOpenCompanion: o.onOpenCompanion,
          extraClass: o.dockClass || "",
          btnClass: o.dockBtnClass || "",
        });
      }
      if (o.subtitle) {
        stackEl.createDiv({
          cls: `aa-uhead-byline${o.subtitleClass ? " " + o.subtitleClass : ""}`,
          text: String(o.subtitle),
        });
      }
    } else {
      subrowEl.addClass("is-sidebar-deadspace");
      let centerNavNode = null;
      if (inCenterRoot && o.showNav !== false && resolvedLeafView && typeof document !== "undefined") {
        const hostDocRef = getDoc(host);
        if (hostDocRef && typeof hostDocRef.createElement === "function") {
          centerNavNode = subrowEl.createDiv({ cls: "aa-uhead-nav" });
          const setIconFn = obsidian && typeof obsidian.setIcon === "function" ? obsidian.setIcon : null;
          backBtn = centerNavNode.createEl("button", { type: "button", cls: "aa-ws-nav-btn" });
          if (setIconFn) setIconFn(backBtn, "arrow-left");
          else backBtn.textContent = "←";
          backBtn.setAttribute("aria-label", "Navigate back");
          fwdBtn = centerNavNode.createEl("button", { type: "button", cls: "aa-ws-nav-btn" });
          if (setIconFn) setIconFn(fwdBtn, "arrow-right");
          else fwdBtn.textContent = "→";
          fwdBtn.setAttribute("aria-label", "Navigate forward");
          bindWorkspaceNavButtons(resolvedLeafView, backBtn, fwdBtn, o.navOpts || {});
        }
      }
      if (o.pathChip && inCenterRoot) {
        pathChipEl = appendUnifiedPathChip(subrowEl, app, o.pathChip);
      }
      subrowEl.createSpan({
        cls: `aa-uhead-byline${o.subtitleClass ? " " + o.subtitleClass : ""}`,
        text: o.subtitle ? String(o.subtitle) : "",
      });
      if (!inCenterRoot && !isMobileSidebarRuntime() && resolvedLeafView && resolvedLeafView.leaf) {
        const stackHost = rightEl || subrowEl;
        stackBtnEl = stackHost.createEl("button", {
          type: "button",
          cls: "aa-uhead-stack-btn",
          attr: {
            "aria-pressed": "false",
            "aria-label": "Stack card vertically below (view multiple sidebars at once)",
            "data-tooltip-position": "bottom",
            "data-tooltip-delay": "160",
          },
        });
        stackBtnEl.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const leafRef = resolvedLeafView && resolvedLeafView.leaf;
          if (!leafRef) return;
          const stInfo = describeSidebarLeafStackState(app, leafRef);
          if (stInfo.isSoloStacked) {
            mergeSidebarLeafIntoTabGroup(app, leafRef);
          } else {
            popSidebarLeafToVerticalStack(app, leafRef);
          }
          if (typeof syncSidebarRollupFn === "function") {
            syncSidebarRollupFn();
            rafInWin(host, () => syncSidebarRollupFn());
          }
        });
      }
      if (o.floatingDock !== false && (titleRowEl || subrowEl) && rollupKey && !inCenterRoot) {
        const twirlHost = titleRowEl || subrowEl;
        twirlBtnEl = twirlHost.createEl("button", {
          type: "button",
          cls: "aa-uhead-twirl-btn",
          attr: {
            "aria-expanded": "true",
            "aria-label": "Collapse sidebar card to header bar (Alt+Click to solo-expand)",
            "data-tooltip-position": "bottom",
            "data-tooltip-delay": "160",
          },
        });
        if (titleRowEl && titleEl && typeof titleRowEl.insertBefore === "function" && titleEl.parentNode === titleRowEl) {
          try { titleRowEl.insertBefore(twirlBtnEl, titleEl); } catch (_) {}
        }
        appendSafeSvg(twirlBtnEl, renderSidebarTwirlChevronSvg(11));
        twirlBtnEl.addEventListener("click", (ev) => {
          if (isLeafInCenterRoot(host, app, resolvedLeafView)) return;
          if (customCollapseHandler) {
            ev.preventDefault();
            ev.stopPropagation();
            customCollapseHandler(ev, isCustomCollapsed());
            return;
          }
          if (ev && ev.altKey && typeof rootEl.__aaSoloExpandSidebar === "function") {
            ev.preventDefault();
            ev.stopPropagation();
            rootEl.__aaSoloExpandSidebar();
            return;
          }
          if (typeof rootEl.__aaSetSidebarCollapsed === "function" && typeof rootEl.__aaIsSidebarCollapsed === "function") {
            ev.preventDefault();
            ev.stopPropagation();
            rootEl.__aaSetSidebarCollapsed(!rootEl.__aaIsSidebarCollapsed(), true);
          }
        });
      }
      if (typeof syncSidebarRollupFn === "function") {
        syncSidebarRollupFn();
      }
      const showSidebarAppsCue = inCenterRoot
        ? o.showDock !== false
        : Boolean(o.showSidebarAppsCue === true);
      if (showSidebarAppsCue) {
        appsCueEl = subrowEl.createEl("button", {
          type: "button",
          cls: "aa-uhead-apps-cue",
          text: "Apps ▾",
          attr: {
            "aria-haspopup": "toolbar",
            "aria-expanded": "false",
            "aria-pressed": "false",
            "aria-label": "Toggle Aporia Atelier companion apps",
            "data-tooltip-position": "top",
            "data-tooltip-delay": "160",
          },
        });
        attachFloatingSuitePopover({
          isWorkspace: false,
          cueEl: appsCueEl,
          navWrap: null,
        });
      } else if (typeof syncSidebarRollupFn === "function") {
        const watcher = ensurePinnedSuiteDockWatcher(app);
        if (watcher) {
          const rollupOnlyEntry = {
            rootEl,
            ownerHost: host,
            isPinned: () => false,
            destroyPop: () => {
              if (typeof clearSidebarRollupFn === "function") clearSidebarRollupFn();
            },
            syncVisibility: () => {
              if (!rootEl || rootEl.isConnected === false) {
                if (typeof clearSidebarRollupFn === "function") clearSidebarRollupFn();
                watcher.unregister(rollupOnlyEntry);
                return;
              }
              syncSidebarRollupFn();
            },
          };
          watcher.register(rollupOnlyEntry);
          rootEl.__aaDestroyFloatingDock = () => {
            if (typeof clearSidebarRollupFn === "function") clearSidebarRollupFn();
            watcher.unregister(rollupOnlyEntry);
          };
        }
      }
      if (inCenterRoot && rightEl && resolvedLeafView) {
        scheduleInWin(host, () => {
          if (!rightEl || rightEl.isConnected === false) return;
          if (!isLeafInCenterRoot(rightEl, app, resolvedLeafView)) return;
          if (
            typeof rightEl.querySelector === "function" &&
            rightEl.querySelector(".aa-ws-nav-btn, .aa-auto-root-more-btn, [aria-label*='More options']")
          ) {
            return;
          }
          const setIconFn = obsidian && typeof obsidian.setIcon === "function" ? obsidian.setIcon : null;
          const autoMore = rightEl.createEl("button", {
            type: "button",
            cls: "aa-ws-nav-btn aa-auto-root-more-btn",
            attr: {
              "aria-label": "More options (pane & view actions)",
              "data-tooltip-position": "bottom",
            },
          });
          if (setIconFn) setIconFn(autoMore, "more-vertical");
          else autoMore.textContent = "⋮";
          autoMore.addEventListener("click", (ev) => {
            openWorkspaceMoreMenu(app, resolvedLeafView, ev, {
              Menu: obsidian && typeof obsidian.Menu === "function" ? obsidian.Menu : undefined,
              anchorEl: autoMore,
              sourcePluginName: String(o.title || "Aporia Atelier"),
            });
          });
        }, 0);
      }
    }
  } else {
    if (o.pathChip) {
      pathChipEl = appendUnifiedPathChip(subrowEl, app, o.pathChip);
    }
    if (o.subtitle) {
      subrowEl.createDiv({
        cls: `aa-uhead-sub aa-pipe-sub${o.subtitleClass ? " " + o.subtitleClass : ""}`,
        text: String(o.subtitle),
      });
    }
  }

  const hostDocForOrbs = getDoc(host);
  if (hostDocForOrbs) {
    bindUnifiedAporiaOrbsInDoc(hostDocForOrbs, app);
    scheduleInWin(hostDocForOrbs, () => {
      normalizeUnifiedOrbsInScope(hostDocForOrbs);
    }, 0);
  }

  return {
    rootEl,
    leftEl,
    logoColEl,
    logoHostEl,
    stagePillEl,
    stackEl,
    titleRowEl,
    titleEl,
    subrowEl,
    rightEl,
    backBtn,
    fwdBtn,
    dockEl,
    appsCueEl,
    pathChipEl,
    destroyPop: typeof rootEl.__aaDestroyFloatingDock === "function" ? rootEl.__aaDestroyFloatingDock : null,
  };
}

function teardownFloatingSuiteDocks(app) {
  if (app && app.__aaPinnedSuiteDockWatcher && typeof app.__aaPinnedSuiteDockWatcher.teardown === "function") {
    try { app.__aaPinnedSuiteDockWatcher.teardown(); } catch (_) {}
  }
  const docs = collectWorkspaceOpenDocs(app, typeof document !== "undefined" ? document : null);
  for (let i = 0; i < docs.length; i++) {
    const d = docs[i];
    if (!d) continue;
    try {
      if (d.__aaFloatingSuiteDocks && typeof d.__aaFloatingSuiteDocks.forEach === "function") {
        Array.from(d.__aaFloatingSuiteDocks).forEach((entry) => {
          if (entry && typeof entry.teardownController === "function") entry.teardownController();
          else if (entry && typeof entry.destroyPop === "function") entry.destroyPop({ keepPinned: true });
        });
      }
      if (d.__aaActiveFloatingSuiteDock && typeof d.__aaActiveFloatingSuiteDock.destroyPop === "function") {
        d.__aaActiveFloatingSuiteDock.destroyPop({ keepPinned: true });
      }
      if (typeof d.__aaExplorerFlashCleanup === "function") {
        d.__aaExplorerFlashCleanup();
      }
    } catch (_) {}
    try {
      if (d.body && typeof d.body.querySelectorAll === "function") {
        d.body.querySelectorAll(".aa-floating-suite-popover, .tzs-floating-suite-popover, .aa-explorer-flash-beacon").forEach((el) => {
          if (el && el.parentNode) el.parentNode.removeChild(el);
        });
      }
    } catch (_) {}
  }
}

function renderDoctorPulseSvg(size) {
  const sz = size || 14;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`,
    `<path d="M3.5 3.5h2.5 M12 3.5h2.5 M4.8 3.5v4.7a4.2 4.2 0 0 0 8.4 0V3.5"/>`,
    `<path d="M9 12.4v3.1a4.8 4.8 0 0 0 9.6 0v-2.7"/>`,
    `<circle cx="18.6" cy="10.2" r="2.3"/>`,
    `</svg>`,
  ].join("");
}

const FALLBACK_REPO_MAP = {
  "taxonomy-zotero-sync": { repo: "obsidian-taxonomy-zotero-sync", name: "Zotero Desk" },
  "taxonomy-notetaker": { repo: "obsidian-taxonomy-notetaker", name: "Taxonomy Note-Taker" },
  "qualitative-studio": { repo: "obsidian-qualitative-studio", name: "Qualitative Studio" },
  "taxonomy-pdf-triage": { repo: "obsidian-taxonomy-triage", name: "Taxonomy Triage & Command Center" },
  "taxonomy-constellation": { repo: "obsidian-taxonomy-constellation", name: "Taxonomy Constellation" },
  "evidence-loom": { repo: "obsidian-evidence-loom", name: "Evidence Loom" },
  "citation-provenance": { repo: "obsidian-citation-provenance", name: "Citation Provenance Auditor" },
  "atelier-organon": { repo: "obsidian-atelier-organon", name: "Atelier Organon" },
  "vault-fleet-sync": { repo: "obsidian-vault-fleet-sync", name: "Vault Fleet Sync" },
};

const FALLBACK_SUITE_REPOS = [
  { id: "taxonomy-zotero-sync", repo: "obsidian-taxonomy-zotero-sync", name: "Zotero Desk", platform: "obsidian", layer: "L0" },
  { id: "taxonomy-notetaker", repo: "obsidian-taxonomy-notetaker", name: "Taxonomy Note-Taker", platform: "obsidian", layer: "L1" },
  { id: "qualitative-studio", repo: "obsidian-qualitative-studio", name: "Qualitative Studio", platform: "obsidian", layer: "L1.5" },
  { id: "taxonomy-pdf-triage", repo: "obsidian-taxonomy-triage", name: "Taxonomy Triage & Command Center", platform: "obsidian", layer: "L2" },
  { id: "taxonomy-constellation", repo: "obsidian-taxonomy-constellation", name: "Taxonomy Constellation", platform: "obsidian", layer: "L3" },
  { id: "evidence-loom", repo: "obsidian-evidence-loom", name: "Evidence Loom", platform: "obsidian", layer: "L3.5" },
  { id: "citation-provenance", repo: "obsidian-citation-provenance", name: "Citation Provenance Auditor", platform: "obsidian", layer: "L4" },
  { id: "atelier-organon", repo: "obsidian-atelier-organon", name: "Atelier Organon", platform: "obsidian", layer: "L5" },
  { id: "vault-fleet-sync", repo: "obsidian-vault-fleet-sync", name: "Vault Fleet Sync", platform: "obsidian", layer: "L5" },
  { id: "zotero-library-sentinel@asstrole", repo: "zotero-library-sentinel", name: "Library Sentinel (Zotero)", platform: "zotero", layer: "L0" },
  { id: "zotero-taxonomy-notetaker@asstrole", repo: "zotero-taxonomy-notetaker", name: "Taxonomy Note-Taker (Zotero)", platform: "zotero", layer: "L1" },
  { id: "zotero-qualitative-studio@asstrole", repo: "zotero-qualitative-studio", name: "Qualitative Studio (Zotero)", platform: "zotero", layer: "L1.5" },
  { id: "zotero-taxonomy-triage@asstrole", repo: "zotero-taxonomy-triage", name: "Taxonomy Triage (Zotero)", platform: "zotero", layer: "L2" },
  { id: "zotero-taxonomy-constellation@asstrole", repo: "zotero-taxonomy-constellation", name: "Taxonomy Constellation (Zotero)", platform: "zotero", layer: "L3" },
  { id: "zotero-evidence-loom@asstrole", repo: "zotero-evidence-loom", name: "Evidence Loom (Zotero)", platform: "zotero", layer: "L3.5" },
  { id: "zotero-citation-provenance@asstrole", repo: "zotero-citation-provenance", name: "Citation Provenance (Zotero)", platform: "zotero", layer: "L4" },
  { id: "zotero-atelier-organon@asstrole", repo: "zotero-atelier-organon", name: "Atelier Organon (Zotero)", platform: "zotero", layer: "L5" },
  { id: "aporia-atelier-mcp", repo: "aporia-atelier-mcp", name: "Aporia Atelier MCP", platform: "mcp", layer: "L5" },
];

function scrubFallbackText(raw) {
  return String(raw || "")
    .replace(/(^|[^A-Za-z0-9])(?:AIza[0-9A-Za-z_-]{20,}|sk-(?:ant-(?:api\d+-)?|proj-|or-v1-|live-|test-)?[0-9A-Za-z_-]{16,}|gsk_[0-9A-Za-z_]{20,}|(?:xai|pplx)-[0-9A-Za-z_-]{20,}|hf_[0-9A-Za-z]{20,}|(?:AKIA|ASIA)[0-9A-Z]{16})\b/g, "$1<REDACTED_API_KEY>")
    .replace(/(^|[^A-Za-z0-9])(?:gh[pousr]_[0-9A-Za-z_]{20,}|github_pat_[0-9A-Za-z_]{20,})\b/g, "$1<REDACTED_TOKEN>")
    .replace(/(^|[^A-Za-z0-9])eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, "$1<REDACTED_JWT>")
    .replace(/(Bearer\s+)[0-9A-Za-z._~+/=-]{16,}/gi, "$1<REDACTED_TOKEN>")
    .replace(/(["']?(?:api[_-]?key|token|secret|password|zoteroApiKey|frontierApiKey|fastApiKey)["']?\s*[:=]\s*["']?)[^\s"',}\]]{8,}/gi, "$1<REDACTED>")
    .replace(/obsidian:\/\/[^\s"'`<>|)]+/gi, "<REDACTED_OBSIDIAN_URI>")
    .replace(/"(?:file:\/\/\/|\/(?:var\/home|home|Users|root|run\/media|media|mnt)\/|~\/|[A-Za-z]:[\\/](?![\\/])|\\\\[A-Za-z0-9._-]+\\)[^"\r\n]+"/g, '"<LOCAL_PATH>"')
    .replace(/'(?:file:\/\/\/|\/(?:var\/home|home|Users|root|run\/media|media|mnt)\/|~\/|[A-Za-z]:[\\/](?![\\/])|\\\\[A-Za-z0-9._-]+\\)[^'\r\n]+'/g, "'<LOCAL_PATH>'")
    .replace(/`(?:file:\/\/\/|\/(?:var\/home|home|Users|root|run\/media|media|mnt)\/|~\/|[A-Za-z]:[\\/](?![\\/])|\\\\[A-Za-z0-9._-]+\\)[^`\r\n]+`/g, "`<LOCAL_PATH>`")
    .replace(/file:\/\/\/(?:[^\s/"'`<>|,);\]}]+(?:[ \t]+[^\s/"'`<>|,);\]}]+){0,4}\/)*[^\s/"'`<>|,);\]}]+(?:(?:[ \t]+[^\s/"'`<>|,);\]}]+){1,5}\.[A-Za-z0-9]{1,8})?/gi, "<LOCAL_PATH>")
    .replace(/\/(?:var\/home|home|Users|root|run\/media|media|mnt)\/(?:[^\s/"'`<>|,);\]}{}]+(?:[ \t]+[^\s/"'`<>|,);\]}{}]+){0,4}\/)*[^\s/"'`<>|,);\]}{}]+(?:(?:[ \t]+[^\s/"'`<>|,);\]}{}]+){1,5}\.[A-Za-z0-9]{1,8})?/g, "<LOCAL_PATH>")
    .replace(/((?:^|[\s"'`(<\[=]))~\/(?:[^\s/"'`<>|,);\]}{}]+(?:[ \t]+[^\s/"'`<>|,);\]}{}]+){0,4}\/)*[^\s/"'`<>|,);\]}{}]+(?:(?:[ \t]+[^\s/"'`<>|,);\]}{}]+){1,5}\.[A-Za-z0-9]{1,8})?/g, "$1<LOCAL_PATH>")
    .replace(/((?:^|[\s"'`(<\[=]))[A-Za-z]:[\\/](?![\\/])(?:[^\s\\/"'`<>|,);\]}{}*?]+(?:[ \t]+[^\s\\/"'`<>|,);\]}{}*?]+){0,5}[\\/])*[^\s\\/"'`<>|,);\]}{}*?]+(?:(?:[ \t]+[^\s\\/"'`<>|,);\]}{}*?]+){1,5}\.[A-Za-z0-9]{1,8})?/g, "$1<LOCAL_PATH>")
    .replace(/((?:^|[\s"'`(<\[=]))\\\\[A-Za-z0-9._-]+\\(?:[^\s\\/"'`<>|,);\]}{}*?]+(?:[ \t]+[^\s\\/"'`<>|,);\]}{}*?]+){0,5}\\)*[^\s\\/"'`<>|,);\]}{}*?]+(?:(?:[ \t]+[^\s\\/"'`<>|,);\]}{}*?]+){1,5}\.[A-Za-z0-9]{1,8})?/g, "$1<LOCAL_PATH>")
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "<REDACTED_EMAIL>")
    .replace(/(zotero:\/\/[a-z_-]+\/(?:users|groups)\/|zotero\.org\/(?:users|groups)\/)\d+/gi, "$1<LIB_ID>")
    .replace(/(\/(?:users|groups)\/)\d+(?=\/items\b|\/collections\b|\/searches\b|\/tags\b|[/?#]|$)/gi, "$1<LIB_ID>")
    .replace(/([?&](?:libraryID|userId|userID|groupId|groupID)=)\d+/gi, "$1<LIB_ID>")
    .replace(/(["']?(?:libraryID|userId|userID|groupId|groupID)["']?\s*[:=]\s*)\d+/g, "$1<LIB_ID>");
}

function neutralizeFallbackBreakouts(input) {
  return String(input == null ? "" : input)
    .replace(/`{3,}/g, "` ` `")
    .replace(/~{3,}/g, "~ ~ ~")
    .replace(/<!--/g, "&lt;!--")
    .replace(/-->/g, "-- >")
    .replace(/\]\(\s*</g, "]&#40;&lt;")
    .replace(/\]\(\s*\/\//g, "]&#40;/&#47;")
    .replace(/\]\(\s*(&#[xX]?[0-9a-fA-F]+;|[a-zA-Z][a-zA-Z0-9+.\-\t\r\n ]*:)/gi, "]&#40;$1")
    .replace(/(^|[\r\n])([ \t]{0,3}\[[^\]]{1,120}\]:[ \t]*)(?=[^\r\n])/g, "$1\\$2")
    .replace(/<(\/?[a-zA-Z][a-zA-Z0-9:-]*)(?=[\s/>])/g, (full, tag) => {
      if (/^(?:REDACTED(?:_[A-Z0-9]+)*|LOCAL_PATH|LIB_ID)$/.test(tag)) return full;
      return "&lt;" + tag;
    })
    .replace(/(^|[\r\n]\s{0,3})(#{1,6})(?=\s)/g, "$1\\$2")
    .replace(/(\s)(#{2,6})(?=\s)/g, "$1\\$2");
}

function renderDoctorBentoSvg(theme) {
  const isLight = theme === "light";
  const bg = isLight ? "#f8fafc" : "#0b111c";
  const cell = isLight ? "#ffffff" : "#111a2b";
  const stroke = isLight ? "#cbd5e1" : "#1e3a4c";
  const emerald = isLight ? "#059669" : "#10b981";
  const teal = isLight ? "#0d9488" : "#2dd4bf";
  const violet = isLight ? "#6d28d9" : "#a78bfa";
  const muted = isLight ? "#64748b" : "#94a3b8";
  const gradId = "aa-doc-fb-" + (isLight ? "l" : "d") + "-" + Math.floor(Math.random() * 1e6);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 38" width="60" height="36" role="img" aria-label="Suite Doctor logo">`,
    `<defs><linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#059669"/><stop offset="0.58" stop-color="#0d9488"/><stop offset="1" stop-color="#4f46e5"/></linearGradient></defs>`,
    `<rect x="0.5" y="0.5" width="63" height="37" rx="8.5" fill="${bg}" stroke="${stroke}" stroke-width="1"/>`,
    `<rect x="4" y="4" width="24" height="30" rx="6" fill="url(#${gradId})"/>`,
    `<circle cx="9.6" cy="11.2" r="1.2" fill="#ffffff"/>`,
    `<circle cx="16.4" cy="11.2" r="1.2" fill="#ffffff"/>`,
    `<path d="M9.8 11.6 V16.0 A3.2 3.2 0 0 0 16.2 16.0 V11.6" fill="none" stroke="#ffffff" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="M13.0 19.2 V22.4 A4.2 4.2 0 0 0 21.4 22.4 V19.7" fill="none" stroke="#ffffff" stroke-opacity="0.96" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<circle cx="21.4" cy="17.0" r="2.8" fill="#ffffff" fill-opacity="0.18" stroke="#ffffff" stroke-width="1.55"/>`,
    `<circle cx="21.4" cy="17.0" r="1.05" fill="#a7f3d0"/>`,
    `<path d="M28 13.5 C31 13.5 31 11 34 11 M28 24.5 C31 24.5 31 27 34 27" fill="none" stroke="${teal}" stroke-width="1.2" stroke-linecap="round" opacity="0.9"/>`,
    `<circle cx="31" cy="19" r="1.25" fill="${emerald}"/>`,
    `<rect x="34" y="4.5" width="26" height="13" rx="3.5" fill="${cell}" stroke="${emerald}" stroke-opacity="0.62"/>`,
    `<rect x="37.5" y="9.2" width="13.5" height="2.6" rx="1.3" fill="${emerald}" opacity="0.85"/>`,
    `<circle cx="55.5" cy="10.5" r="2.1" fill="${teal}"/>`,
    `<rect x="34" y="20.5" width="26" height="13" rx="3.5" fill="${cell}" stroke="${violet}" stroke-opacity="0.58"/>`,
    `<rect x="37.5" y="25.2" width="12" height="2.6" rx="1.3" fill="${muted}" opacity="0.78"/>`,
    `<circle cx="55.5" cy="26.5" r="2.1" fill="${violet}"/>`,
    `</svg>`,
  ].join("");
}

function renderHelpCircleSvg(size) {
  const sz = size || 13;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="${sz}" height="${sz}" aria-hidden="true">`,
    `<text x="8" y="12.5" text-anchor="middle" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="13" font-weight="900" fill="currentColor" stroke="none">?</text>`,
    `</svg>`,
  ].join("");
}

function mountGuideQuestionIcon(btn, size) {
  if (!btn) return null;
  while (btn.firstChild) btn.removeChild(btn.firstChild);
  appendSafeSvg(btn, renderHelpCircleSvg(size || 13));
  return btn;
}

let _activeOfflineIssueModal = null;
let _activeCartDrawerClose = null;

const SHARED_MAX_CART_ITEMS = 12;
const SHARED_MAX_CART_FILE_BYTES = 12 * 1024 * 1024;
const SHARED_ALLOWED_CART_EXT_RE = /\.(png|jpe?g|webp|gif|svg|pdf|md|txt|json|log|csv)$/i;
const SHARED_BLOCKED_IRB_FILE_RE = /(?:^|[\\/._-]+)(?:irb(?:[_-]?key)?[_-]?local[_-]?only|irb[_-]?key|pseudonym(?:s|[_-]?map|[_-]?key)?|participant[_-]?(?:master[_-]?)?(?:key|roster|map)|consent[_-]?(?:key|log|roster)|deident(?:ification)?[_-]?map)(?:$|[\\/._-])|pseudonyms\.json/i;
const SHARED_ALLOWED_RASTER_MIMES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const SHARED_RASTER_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp|gif);base64,/i;

function hasValidRasterMagicBytes(bytes) {
  if (!bytes || bytes.length < 4) return false;
  // PNG: 89 50 4E 47
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return true;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return true;
  // GIF: 47 49 46 38
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) return true;
  // WEBP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return true;
  }
  return false;
}

function isValidRasterDataUrl(dataUrl) {
  const s = String(dataUrl || "");
  if (!SHARED_RASTER_DATA_URL_RE.test(s)) return false;
  const commaIdx = s.indexOf(",");
  if (commaIdx < 0) return false;
  const headB64 = s.slice(commaIdx + 1, commaIdx + 25).replace(/\s+/g, "");
  if (!headB64 || typeof atob !== "function") return true;
  try {
    const padLen = headB64.length - (headB64.length % 4);
    if (padLen < 4) return false;
    const bin = atob(headB64.slice(0, padLen));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return hasValidRasterMagicBytes(bytes);
  } catch (_) {
    return false;
  }
}

function isBlockedIrbFile(f) {
  if (!f || typeof f !== "object") return false;
  const composite = [f.name, f.path, f.webkitRelativePath, f.mozFullPath].filter(Boolean).join(" ");
  return Boolean(composite && SHARED_BLOCKED_IRB_FILE_RE.test(composite));
}

const UNIFIED_IRB_SCHEMA_RE =
  /aporia-irb-shield-v1|peekRealNamesLocally|"schemaVersion"\s*:\s*"irb-key|"pseudonyms"\s*:\s*\[|"(?:realToPseudo|pseudoToReal)"\s*:\s*\{|"(?:real|realName|original)"\s*:\s*"[^"]+"\s*,\s*"(?:pseudonym|token|code)"\s*:/i;

function containsIrbShieldSchemaText(bytesOrStr) {
  try {
    if (!bytesOrStr) return false;
    if (typeof bytesOrStr === "string") {
      return UNIFIED_IRB_SCHEMA_RE.test(bytesOrStr.slice(0, 32768));
    }
    if (!bytesOrStr.length || typeof bytesOrStr.subarray !== "function" || typeof TextDecoder !== "function") return false;
    const sample = new TextDecoder("utf-8", { fatal: false }).decode(bytesOrStr.subarray(0, Math.min(bytesOrStr.length, 32768)));
    return UNIFIED_IRB_SCHEMA_RE.test(sample);
  } catch (_) {
    return false;
  }
}

function getSafeDesktopRequire() {
  try {
    if (obsidian && obsidian.Platform && obsidian.Platform.isMobileApp) return null;
    if (typeof window !== "undefined" && typeof window.require === "function") {
      return window.require;
    }
  } catch (_) {}
  return null;
}

function wrapReactiveObsidianCartArray(rawArr, storeRef) {
  const base = Array.isArray(rawArr) ? rawArr : [];
  if (base.__aaIsCartProxy) return base;
  if (typeof Proxy !== "function") return base;
  let scheduled = false;
  let notifyEpoch = 0;
  if (storeRef && typeof storeRef === "object") {
    storeRef._cancelPendingMicroNotify = () => {
      notifyEpoch++;
      scheduled = false;
    };
  }
  const scheduleNotify = () => {
    if (scheduled) return;
    scheduled = true;
    const myEpoch = notifyEpoch;
    const defer = typeof queueMicrotask === "function" ? queueMicrotask : (fn) => Promise.resolve().then(fn);
    defer(() => {
      scheduled = false;
      if (myEpoch !== notifyEpoch) return;
      try {
        if (storeRef && typeof storeRef._notifyFn === "function") {
          storeRef._notifyFn();
        }
      } catch (_) {}
    });
  };
  return new Proxy(base, {
    get(target, prop, receiver) {
      if (prop === "__aaIsCartProxy") return true;
      if (prop === "__aaRawArray") return target;
      return Reflect.get(target, prop, receiver);
    },
    set(target, prop, value, receiver) {
      const prevLen = target.length;
      const prevVal = target[prop];
      const ok = Reflect.set(target, prop, value, receiver);
      if (prop === "length" ? target.length !== prevLen : (prevVal !== value || Number.isInteger(Number(prop)))) {
        scheduleNotify();
      }
      return ok;
    },
    defineProperty(target, prop, descriptor) {
      const ok = Reflect.defineProperty(target, prop, descriptor);
      if (ok && (prop === "length" || Number.isInteger(Number(prop)))) {
        scheduleNotify();
      }
      return ok;
    },
    deleteProperty(target, prop) {
      const had = Object.prototype.hasOwnProperty.call(target, prop);
      const ok = Reflect.deleteProperty(target, prop);
      if (had) scheduleNotify();
      return ok;
    },
  });
}

function getObsidianCaptureCartStore(app) {
  const g = typeof window !== "undefined" ? window : globalThis;
  const gStore =
    g &&
    g.__aporiaCaptureCartStore &&
    Array.isArray(g.__aporiaCaptureCartStore.items) &&
    (!app || !g.__aporiaCaptureCartStore._appRef || g.__aporiaCaptureCartStore._appRef === app)
      ? g.__aporiaCaptureCartStore
      : null;
  const existing =
    (app && app.__aporiaCaptureCartStore && Array.isArray(app.__aporiaCaptureCartStore.items) && app.__aporiaCaptureCartStore) ||
    gStore ||
    null;
  const store = existing || {
    items: [],
    listeners: new Set(),
  };
  if (!store.listeners || typeof store.listeners.add !== "function") {
    store.listeners = new Set();
  }
  if (app && typeof app === "object") {
    store._appRef = app;
    app.__aporiaCaptureCartStore = store;
  }
  if (g && typeof g === "object") {
    g.__aporiaCaptureCartStore = store;
  }
  store._notifyFn = () => notifyCaptureCartChanged(store._appRef || app);
  if (!store.items.__aaIsCartProxy) {
    store.items = wrapReactiveObsidianCartArray(store.items, store);
  }
  if (!store.lastActiveCompartment) {
    store.lastActiveCompartment = "snaps";
  }
  const effApp = app || store._appRef;
  try {
    const orgPlug = effApp && effApp.plugins && effApp.plugins.plugins && effApp.plugins.plugins["atelier-organon"];
    if (orgPlug) {
      if (Array.isArray(orgPlug._doctorCaptureCart) && orgPlug._doctorCaptureCart !== store.items) {
        if (orgPlug._doctorCaptureCart.length > 0 && store.items.length === 0) {
          for (const it of orgPlug._doctorCaptureCart) store.items.push(it);
        }
        orgPlug._doctorCaptureCart = store.items;
      } else if (!Array.isArray(orgPlug._doctorCaptureCart)) {
        orgPlug._doctorCaptureCart = store.items;
      }
    }
  } catch (_) {}
  ensureUniversalShareKitRegistryBridge(effApp);
  if (effApp && !effApp.__aaAtelierCartHydrated && !effApp.__aaAtelierCartHydratePromise) {
    void ensureObsidianAtelierCartHydrated(effApp);
  }
  return store;
}

function getObsidianShareKitCartStore(app) {
  const g = typeof window !== "undefined" ? window : globalThis;
  const gStore =
    g &&
    g.__aporiaShareKitCartStore &&
    Array.isArray(g.__aporiaShareKitCartStore.items) &&
    (!app || !g.__aporiaShareKitCartStore._appRef || g.__aporiaShareKitCartStore._appRef === app)
      ? g.__aporiaShareKitCartStore
      : null;
  const existing =
    (app && app.__aporiaShareKitCartStore && Array.isArray(app.__aporiaShareKitCartStore.items) && app.__aporiaShareKitCartStore) ||
    gStore ||
    null;
  const store = existing || {
    items: [],
  };
  if (app && typeof app === "object") {
    store._appRef = app;
    app.__aporiaShareKitCartStore = store;
  }
  if (g && typeof g === "object") {
    g.__aporiaShareKitCartStore = store;
  }
  store._notifyFn = () => notifyCaptureCartChanged(store._appRef || app);
  if (!store.items.__aaIsCartProxy) {
    store.items = wrapReactiveObsidianCartArray(store.items, store);
  }
  const effApp = app || store._appRef;
  if (effApp && !effApp.__aaAtelierCartHydrated && !effApp.__aaAtelierCartHydratePromise) {
    void ensureObsidianAtelierCartHydrated(effApp);
  }
  return store;
}

function resolveObsidianAtelierCartConfigPath(app) {
  const fname = (pipeCore && pipeCore.APORIA_PERSISTED_CART_FILENAME) || "aporia-atelier-cart.json";
  if (typeof getVaultConfigFilePath === "function") {
    return getVaultConfigFilePath(app, fname);
  }
  const dir = String((app && app.vault && app.vault.configDir) || ".obsidian").replace(/\/+$/, "");
  return `${dir}/${fname}`;
}

function syncHydratedShareItemsToTriageBridge(app, shareItems) {
  if (!app || !app.plugins || !app.plugins.plugins) return;
  const tpt = app.plugins.plugins["taxonomy-pdf-triage"];
  if (!tpt || tpt._syncingUniversalShareCart) return;
  try {
    tpt._syncingUniversalShareCart = true;
    if (!tpt._sharedCartStagedAssetIds || typeof tpt._sharedCartStagedAssetIds.add !== "function") {
      tpt._sharedCartStagedAssetIds = new Set();
    }
    if (!tpt._sharedCartVirtualAssets || typeof tpt._sharedCartVirtualAssets.set !== "function") {
      tpt._sharedCartVirtualAssets = new Map();
    }
    const stagedIds = [];
    for (let i = 0; i < shareItems.length; i++) {
      const it = shareItems[i];
      if (!it) continue;
      const key = String(it.path || it.id || "").trim();
      if (!key) continue;
      stagedIds.push(key);
      tpt._sharedCartStagedAssetIds.add(key);
      if (!it.path && it.id) {
        tpt._sharedCartVirtualAssets.set(it.id, Object.assign({}, it));
      }
    }
    if (stagedIds.length > 0 && app.workspace && typeof app.workspace.getLeavesOfType === "function") {
      const leaves = (app.workspace.getLeavesOfType("taxonomy-command-center") || []).concat(
        app.workspace.getLeavesOfType("tpt-command-center") || []
      );
      for (let li = 0; li < leaves.length; li++) {
        const v = leaves[li] && leaves[li].view;
        if (v && typeof v.stageAssets === "function") {
          v.stageAssets(stagedIds, { skipUniversalSync: true });
        } else if (v && typeof v.refreshDataAndRender === "function") {
          void v.refreshDataAndRender({ rescanVault: true });
        }
      }
    }
  } catch (_) {
  } finally {
    tpt._syncingUniversalShareCart = false;
  }
}

function isValidSerializedObsidianAtelierCartText(rawTxt) {
  if (!rawTxt || typeof rawTxt !== "string" || !rawTxt.trim()) return false;
  if (!pipeCore || typeof pipeCore.deserializePersistedAtelierCart !== "function") return false;
  try {
    const res = pipeCore.deserializePersistedAtelierCart(rawTxt);
    return Boolean(res && res.ok);
  } catch (_) {
    return false;
  }
}

async function atomicWriteObsidianAtelierCartJson(adapter, cfgPath, nextJson) {
  const tmpPath = `${cfgPath}.tmp`;
  const bakPath = `${cfgPath}.bak`;

  // 1. Write complete payload to .tmp first so cfgPath is never truncated mid-write.
  await adapter.write(tmpPath, nextJson);

  // 2. Preserve existing valid cfgPath into .bak before replacing cfgPath.
  let hadValidPrev = false;
  try {
    const hasPrev = typeof adapter.exists === "function" ? await adapter.exists(cfgPath) : true;
    if (hasPrev && typeof adapter.read === "function") {
      const prevTxt = await adapter.read(cfgPath);
      if (isValidSerializedObsidianAtelierCartText(prevTxt)) {
        hadValidPrev = true;
        await adapter.write(bakPath, prevTxt);
      }
    }
  } catch (_) {}

  // 3. Atomically promote .tmp -> cfgPath (prefer POSIX fs.promises.rename on Desktop).
  let renamed = false;
  if (typeof adapter.getBasePath === "function") {
    try {
      const basePath = adapter.getBasePath();
      if (basePath) {
        const fsMod = require("fs");
        const pathMod = require("path");
        if (fsMod && fsMod.promises && typeof fsMod.promises.rename === "function" && pathMod && typeof pathMod.join === "function") {
          await fsMod.promises.rename(pathMod.join(basePath, tmpPath), pathMod.join(basePath, cfgPath));
          renamed = true;
        }
      }
    } catch (_) {
      renamed = false;
    }
  }

  if (!renamed && typeof adapter.rename === "function") {
    try {
      await adapter.rename(tmpPath, cfgPath);
      renamed = true;
    } catch (_) {
      try {
        if (typeof adapter.remove === "function") {
          const destExists = typeof adapter.exists === "function" ? await adapter.exists(cfgPath) : true;
          if (destExists) await adapter.remove(cfgPath);
        }
        await adapter.rename(tmpPath, cfgPath);
        renamed = true;
      } catch (_2) {
        renamed = false;
      }
    }
  }

  if (!renamed) {
    await adapter.write(cfgPath, nextJson);
    try {
      if (typeof adapter.remove === "function") {
        const tmpExists = typeof adapter.exists === "function" ? await adapter.exists(tmpPath) : false;
        if (tmpExists) await adapter.remove(tmpPath);
      }
    } catch (_) {}
  }

  // 4. Seed .bak on first write if no prior valid file existed.
  if (!hadValidPrev) {
    try {
      const bakExists = typeof adapter.exists === "function" ? await adapter.exists(bakPath) : false;
      if (!bakExists) {
        await adapter.write(bakPath, nextJson);
      }
    } catch (_) {}
  }
}

const ATELIER_CART_FINGERPRINT_UPDATED_AT = "1970-01-01T00:00:00.000Z";

function buildSerializedObsidianAtelierCartJson(app, opts) {
  if (!app || !pipeCore || typeof pipeCore.serializePersistedAtelierCart !== "function") return "";
  const o = opts && typeof opts === "object" ? opts : {};
  const capStore = getObsidianCaptureCartStore(app);
  const shareStore = getObsidianShareKitCartStore(app);
  const rawSnaps = (capStore.items && capStore.items.__aaRawArray) ? capStore.items.__aaRawArray : capStore.items;
  const rawShares = (shareStore.items && shareStore.items.__aaRawArray) ? shareStore.items.__aaRawArray : shareStore.items;
  if (Array.isArray(rawShares)) {
    for (let i = 0; i < rawShares.length; i++) {
      const it = rawShares[i];
      if (it && typeof it === "object" && !(Number(it.stagedAt) > 0)) {
        it.stagedAt = Date.now();
      }
    }
  }
  const payload = pipeCore.serializePersistedAtelierCart(
    {
      lastActiveCompartment: capStore.lastActiveCompartment,
      viewMode: capStore.viewMode,
      drawerWidthPx: capStore.drawerWidthPx,
      shareItems: rawShares,
      snapItems: rawSnaps,
    },
    o.pinnedUpdatedAt ? { updatedAt: o.pinnedUpdatedAt } : undefined
  );
  return JSON.stringify(payload, null, 2) + "\n";
}

function buildObsidianAtelierCartFingerprint(app) {
  return buildSerializedObsidianAtelierCartJson(app, {
    pinnedUpdatedAt: ATELIER_CART_FINGERPRINT_UPDATED_AT,
  });
}

function ensureObsidianAtelierCartUnloadOwner(app, ownerId) {
  if (!app || typeof app !== "object") return "";
  const cand = String(ownerId || "").trim();
  const plugins = app.plugins && app.plugins.plugins ? app.plugins.plugins : null;
  const cur = String(app.__aaAtelierCartUnloadOwner || "").trim();
  if (cur && (!plugins || plugins[cur] || cur === "suite")) {
    return cur;
  }
  let elected = cand;
  if (!elected && plugins) {
    for (let i = 0; i < APORIA_PROTOCOL_OWNER_PLUGIN_IDS.length; i++) {
      const pid = APORIA_PROTOCOL_OWNER_PLUGIN_IDS[i];
      if (plugins[pid]) {
        elected = pid;
        break;
      }
    }
  }
  if (!elected) elected = "suite";
  app.__aaAtelierCartUnloadOwner = elected;
  return elected;
}

async function flushPersistObsidianAtelierCart(app, opts) {
  if (!app || typeof app !== "object") return false;
  const o = opts && typeof opts === "object" ? opts : {};
  const hadPendingTimer = app.__aaAtelierCartPersistTimer != null;
  if (hadPendingTimer) {
    clearTimeout(app.__aaAtelierCartPersistTimer);
    app.__aaAtelierCartPersistTimer = null;
  }
  const adapter = app.vault && app.vault.adapter;
  if (!adapter || typeof adapter.write !== "function") return false;
  if (!pipeCore || typeof pipeCore.serializePersistedAtelierCart !== "function") return false;
  if (o.isUnload) {
    const elected = ensureObsidianAtelierCartUnloadOwner(app, o.ownerId);
    if (o.ownerId && elected && String(o.ownerId) !== elected) {
      return true;
    }
    if (!app.__aaAtelierCartHydrated && !hadPendingTimer) {
      return true;
    }
  }
  if (!app.__aaAtelierCartHydrated) {
    app.__aaAtelierCartNeedsPostHydratePersist = true;
    await ensureObsidianAtelierCartHydrated(app);
  }
  try {
    const cfgPath = resolveObsidianAtelierCartConfigPath(app);
    const nextFingerprint = buildObsidianAtelierCartFingerprint(app);
    if (!nextFingerprint) return false;
    if (
      app.__aaAtelierCartLastWrittenJson &&
      app.__aaAtelierCartLastWrittenFingerprint === nextFingerprint
    ) {
      return true;
    }
    app.__aaAtelierCartWriteChain = Promise.resolve(app.__aaAtelierCartWriteChain)
      .catch(() => {})
      .then(async () => {
        if (
          app.__aaAtelierCartLastWrittenJson &&
          app.__aaAtelierCartLastWrittenFingerprint === nextFingerprint
        ) {
          return;
        }
        const nextJson = buildSerializedObsidianAtelierCartJson(app);
        if (!nextJson) return;
        await atomicWriteObsidianAtelierCartJson(adapter, cfgPath, nextJson);
        app.__aaAtelierCartLastWrittenJson = nextJson;
        app.__aaAtelierCartLastWrittenFingerprint = nextFingerprint;
      });
    await app.__aaAtelierCartWriteChain;
    return true;
  } catch (_) {
    return false;
  }
}

function schedulePersistObsidianAtelierCart(app, delayMs) {
  if (!app || typeof app !== "object") return;
  const adapter = app.vault && app.vault.adapter;
  if (!adapter || typeof adapter.write !== "function") return;
  if (!app.__aaAtelierCartHydrated) {
    app.__aaAtelierCartNeedsPostHydratePersist = true;
    void ensureObsidianAtelierCartHydrated(app);
    return;
  }
  const wait = typeof delayMs === "number" && delayMs >= 0 ? delayMs : 120;
  if (app.__aaAtelierCartPersistTimer != null) {
    clearTimeout(app.__aaAtelierCartPersistTimer);
  }
  app.__aaAtelierCartPersistTimer = setTimeout(() => {
    app.__aaAtelierCartPersistTimer = null;
    void flushPersistObsidianAtelierCart(app);
  }, wait);
}

async function ensureObsidianAtelierCartHydrated(app) {
  if (!app || typeof app !== "object") return null;
  if (app.__aaAtelierCartHydrated) return app.__aaAtelierCartHydratedResult || null;
  if (app.__aaAtelierCartHydratePromise) return app.__aaAtelierCartHydratePromise;

  const adapter = app.vault && app.vault.adapter;
  if (!adapter || typeof adapter.read !== "function" || !pipeCore || typeof pipeCore.deserializePersistedAtelierCart !== "function") {
    app.__aaAtelierCartHydrated = true;
    return null;
  }

  app.__aaAtelierCartHydratePromise = (async () => {
    let deserialized = null;
    let primaryWasCorruptOrEmpty = false;
    let recoveredFromBackup = false;
    const cfgPath = resolveObsidianAtelierCartConfigPath(app);
    const bakPath = `${cfgPath}.bak`;
    const tmpPath = `${cfgPath}.tmp`;
    try {
      const exists = typeof adapter.exists === "function" ? await adapter.exists(cfgPath) : true;
      if (exists) {
        const rawTxt = await adapter.read(cfgPath);
        if (rawTxt && String(rawTxt).trim()) {
          const parsed = pipeCore.deserializePersistedAtelierCart(String(rawTxt));
          if (parsed && parsed.ok) {
            deserialized = parsed;
          } else {
            primaryWasCorruptOrEmpty = true;
          }
        } else {
          primaryWasCorruptOrEmpty = true;
        }
      }
    } catch (_) {
      deserialized = null;
      primaryWasCorruptOrEmpty = true;
    }

    if (!deserialized || !deserialized.ok) {
      const fallbackCandidates = [bakPath, tmpPath];
      for (let fi = 0; fi < fallbackCandidates.length; fi++) {
        const fbPath = fallbackCandidates[fi];
        try {
          const fbExists = typeof adapter.exists === "function" ? await adapter.exists(fbPath) : false;
          if (!fbExists) continue;
          const fbTxt = await adapter.read(fbPath);
          if (fbTxt && String(fbTxt).trim()) {
            const fbParsed = pipeCore.deserializePersistedAtelierCart(String(fbTxt));
            if (fbParsed && fbParsed.ok) {
              deserialized = fbParsed;
              recoveredFromBackup = true;
              break;
            }
          }
        } catch (_) {}
      }
    }

    const capStore = getObsidianCaptureCartStore(app);
    const shareStore = getObsidianShareKitCartStore(app);
    const rawSnaps = (capStore.items && capStore.items.__aaRawArray) ? capStore.items.__aaRawArray : capStore.items;
    const rawShares = (shareStore.items && shareStore.items.__aaRawArray) ? shareStore.items.__aaRawArray : shareStore.items;
    let changed = false;

    if (deserialized && deserialized.ok) {
      let irb = null;
      if (deserialized.shareItems.length > 0) {
        try {
          irb = await loadObsidianIrbShieldFailClosed(app);
        } catch (_) {
          irb = null;
        }
      }

      if (!shareStore._clearedBeforeHydrate && deserialized.shareItems.length > 0) {
        const existingShareKeys = new Set(
          rawShares.map((it) => it && (it.id || it.path)).filter(Boolean)
        );
        const toPrependShares = [];
        for (let i = 0; i < deserialized.shareItems.length; i++) {
          const sIt = deserialized.shareItems[i];
          if (!sIt) continue;
          const key = sIt.id || sIt.path;
          if (!key || existingShareKeys.has(key)) continue;
          if (pipeCore.isShareKitBlockedIrbPath(sIt.path || sIt.fileName || sIt.title || "")) continue;
          if (sIt.content && containsIrbShieldSchemaText(sIt.content)) continue;
          existingShareKeys.add(key);
          const scrubbedItem = (irb && !irb.corruptError)
            ? Object.assign({}, sIt, {
                title: scrubObsidianShareTextWithIrb(sIt.title, irb),
                fileName: scrubObsidianShareTextWithIrb(sIt.fileName, irb),
                content: sIt.content ? scrubObsidianShareTextWithIrb(sIt.content, irb) : "",
              })
            : Object.assign({}, sIt);
          toPrependShares.push(scrubbedItem);
        }
        if (toPrependShares.length > 0) {
          if (rawShares.length > 0) app.__aaAtelierCartNeedsPostHydratePersist = true;
          rawShares.unshift(...toPrependShares);
          changed = true;
        }
      }

      if (!capStore._clearedBeforeHydrate && deserialized.snapItems.length > 0) {
        const existingSnapIds = new Set(rawSnaps.map((it) => it && it.id).filter(Boolean));
        const toPrependSnaps = [];
        for (let i = 0; i < deserialized.snapItems.length; i++) {
          const sn = deserialized.snapItems[i];
          if (!sn || !sn.id || existingSnapIds.has(sn.id)) continue;
          if (sn.isImage !== false && !isValidRasterDataUrl(sn.origDataUrl)) continue;
          if (isBlockedIrbFile({ name: sn.filename })) continue;
          existingSnapIds.add(sn.id);
          toPrependSnaps.push(Object.assign({}, sn));
        }
        if (toPrependSnaps.length > 0) {
          if (rawSnaps.length > 0) app.__aaAtelierCartNeedsPostHydratePersist = true;
          const room = Math.max(0, SHARED_MAX_CART_ITEMS - rawSnaps.length);
          if (room > 0) {
            rawSnaps.unshift(...toPrependSnaps.slice(0, room));
            renumberCartItems(rawSnaps);
            changed = true;
          }
        }
      }

      if (!capStore._userSetCompartment && deserialized.lastActiveCompartment) {
        capStore.lastActiveCompartment = deserialized.lastActiveCompartment === "share" ? "share" : "snaps";
      }
      if (!capStore.viewMode && deserialized.viewMode) {
        capStore.viewMode = deserialized.viewMode;
      }
      if (!capStore.drawerWidthPx && deserialized.drawerWidthPx >= 360) {
        capStore.drawerWidthPx = deserialized.drawerWidthPx;
      }
    }

    app.__aaAtelierCartHydrated = true;
    app.__aaAtelierCartHydratedResult = deserialized;
    app.__aaAtelierCartRecoveredFromBackup = Boolean(recoveredFromBackup);
    ensureObsidianAtelierCartUnloadOwner(app);

    if (recoveredFromBackup && typeof adapter.write === "function") {
      try {
        const healedFingerprint = buildObsidianAtelierCartFingerprint(app);
        const healedJson = buildSerializedObsidianAtelierCartJson(app);
        if (healedJson) {
          await atomicWriteObsidianAtelierCartJson(adapter, cfgPath, healedJson);
          app.__aaAtelierCartLastWrittenJson = healedJson;
          app.__aaAtelierCartLastWrittenFingerprint = healedFingerprint;
        }
      } catch (_) {}
      if (primaryWasCorruptOrEmpty && (rawShares.length > 0 || rawSnaps.length > 0)) {
        try {
          showWindowAwareNotice(null, "Aporia Atelier: Recovered staged cart items from backup (.bak).", 3600);
        } catch (_) {}
      }
    } else if (!app.__aaAtelierCartNeedsPostHydratePersist && !primaryWasCorruptOrEmpty) {
      try {
        const baselineFingerprint = buildObsidianAtelierCartFingerprint(app);
        if (baselineFingerprint) {
          app.__aaAtelierCartLastWrittenFingerprint = baselineFingerprint;
          app.__aaAtelierCartLastWrittenJson = baselineFingerprint;
        }
      } catch (_) {}
    }

    if (rawShares.length > 0) {
      syncHydratedShareItemsToTriageBridge(app, rawShares);
    }
    if (changed) {
      notifyCaptureCartChanged(app, { skipPersist: true });
    }
    if (app.__aaAtelierCartNeedsPostHydratePersist) {
      app.__aaAtelierCartNeedsPostHydratePersist = false;
      schedulePersistObsidianAtelierCart(app, 60);
    }
    return deserialized;
  })();

  return app.__aaAtelierCartHydratePromise;
}

function pulseObsidianShareCartButtons(app) {
  try {
    const docs = collectWorkspaceOpenDocs(app, typeof document !== "undefined" ? document : null);
    for (const d of docs) {
      if (!d || typeof d.querySelectorAll !== "function") continue;
      const w = d.defaultView || (typeof window !== "undefined" ? window : null);
      const btns = d.querySelectorAll("button.aa-capture-cart-btn");
      for (let i = 0; i < btns.length; i++) {
        const b = btns[i];
        if (!b || !b.classList) continue;
        b.classList.remove("is-share-pulse");
        void b.offsetWidth;
        b.classList.add("is-share-pulse");
        scheduleInWin(w, () => {
          try { b.classList.remove("is-share-pulse"); } catch (_) {}
        }, 720);
      }
    }
  } catch (_) {}
}

function ensureUniversalShareKitRegistryBridge(app) {
  try {
    const g = typeof window !== "undefined" ? window : globalThis;
    if (!g || typeof g !== "object") return;
    if (!g.__researcherSuiteRegistry || typeof g.__researcherSuiteRegistry !== "object") return;
    const reg = g.__researcherSuiteRegistry;
    if (typeof reg.stageAssetsInShareKit !== "function") {
      reg.stageAssetsInShareKit = (pathsOrEntries, opts) => stageUniversalShareKitAssets(app, pathsOrEntries, opts);
      reg.stageAssetsInShareKit.__aaIsUniversalFallback = true;
    }
    reg.getUniversalShareKitCart = () => getObsidianShareKitCartStore(app).items.slice();
    reg.stageUniversalShareKitAssets = (pathsOrEntries, opts) => stageUniversalShareKitAssets(app, pathsOrEntries, opts);
    reg.unstageUniversalShareKitAssets = (idsOrPaths, opts) => unstageUniversalShareKitAssets(app, idsOrPaths, opts);
    reg.clearUniversalShareKitCart = (opts) => clearUniversalShareKitCart(app, opts);
  } catch (_) {}
}

const OBSIDIAN_IRB_KEY_PATHS = [
  "_IRB_Key_Local_Only/pseudonyms.json",
  "_IRB_Local_Only/pseudonyms.json",
];

const OBSIDIAN_BAD_IRB_MAP_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function extractNormalizedIrbRulesFromParsed(parsed) {
  const irbMod = typeof globalThis !== "undefined" ? globalThis.AporiaIrbShieldCore : null;
  const rawList = [];
  let hadContainer = false;
  const pushArr = (arr) => {
    if (Array.isArray(arr)) {
      if (arr.length > 0) hadContainer = true;
      for (let i = 0; i < arr.length; i++) rawList.push(arr[i]);
    }
  };
  const pushObj = (obj, invert) => {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return;
    const keys = Object.keys(obj);
    if (keys.length > 0) hadContainer = true;
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!k || OBSIDIAN_BAD_IRB_MAP_KEYS.has(k.toLowerCase())) continue;
      const v = obj[k];
      if (v == null || typeof v === "object") continue;
      rawList.push(invert ? { real: String(v), pseudonym: String(k) } : { real: String(k), pseudonym: String(v) });
    }
  };

  if (Array.isArray(parsed)) {
    pushArr(parsed);
  } else if (parsed && typeof parsed === "object") {
    pushArr(parsed.entries);
    pushArr(parsed.participants);
    pushArr(parsed.pseudonyms);
    if (Array.isArray(parsed.rules)) pushArr(parsed.rules);
    else pushObj(parsed.rules, false);
    if (Array.isArray(parsed.mappings)) pushArr(parsed.mappings);
    else pushObj(parsed.mappings, false);
    pushObj(parsed.realToPseudo, false);
    pushObj(parsed.pseudoToReal, true);
  }

  let entries = [];
  if (irbMod && typeof irbMod.normalizePseudonymStore === "function") {
    const norm = irbMod.normalizePseudonymStore(parsed);
    entries = Array.isArray(norm && norm.entries) ? norm.entries.slice() : [];
  }
  const seen = new Set(entries.map((e) => String(e.real || "").normalize("NFC").trim().toLowerCase()));
  for (let i = 0; i < rawList.length; i++) {
    const row = rawList[i];
    if (!row || typeof row !== "object" || row.enabled === false) continue;
    const pseudo = String(row.pseudonym || row.pseudo || row.token || row.code || row.replacement || "").trim();
    if (!pseudo) continue;
    const cands = [row.real, row.original, row.realName, row.pattern, row.match, ...(Array.isArray(row.aliases) ? row.aliases : [])];
    for (let j = 0; j < cands.length; j++) {
      const real = String(cands[j] || "").normalize("NFC").trim();
      if (!real || real.length < 2 || OBSIDIAN_BAD_IRB_MAP_KEYS.has(real.toLowerCase())) continue;
      const k = real.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      entries.push({ real, pseudonym: pseudo, category: String(row.category || "person").trim().toLowerCase() });
    }
  }
  entries.sort((a, b) => b.real.length - a.real.length);
  return { entries, hadContainer };
}

async function readVaultTextAtRelPath(app, relPath) {
  const adapter = app && app.vault && app.vault.adapter;
  if (adapter && typeof adapter.exists === "function" && typeof adapter.read === "function") {
    if (await adapter.exists(relPath)) {
      return { exists: true, raw: String((await adapter.read(relPath)) || "") };
    }
  }
  if (app && app.vault && typeof app.vault.getAbstractFileByPath === "function") {
    const af = app.vault.getAbstractFileByPath(relPath);
    if (af && !af.children) {
      const readFn = typeof app.vault.read === "function"
        ? app.vault.read.bind(app.vault)
        : (typeof app.vault.cachedRead === "function" ? app.vault.cachedRead.bind(app.vault) : null);
      if (readFn) {
        return { exists: true, raw: String((await readFn(af)) || "") };
      }
    }
  }
  return { exists: false, raw: "" };
}

async function loadObsidianIrbShieldFailClosed(app) {
  const result = { enabled: false, entries: [], corruptError: "", keyPath: "" };
  if (!app || !app.vault) return result;
  const mergedEntries = [];
  const seenReal = new Set();
  let anyEnabled = false;

  for (let i = 0; i < OBSIDIAN_IRB_KEY_PATHS.length; i++) {
    const kp = OBSIDIAN_IRB_KEY_PATHS[i];
    let probe;
    try {
      probe = await readVaultTextAtRelPath(app, kp);
    } catch (ioErr) {
      result.corruptError = `Unreadable IRB pseudonym store (${kp}): ${String((ioErr && ioErr.message) || ioErr)}`;
      result.keyPath = kp;
      return result;
    }
    if (!probe || !probe.exists) continue;
    result.keyPath = kp;
    let parsed;
    try {
      parsed = JSON.parse(String(probe.raw || ""));
    } catch (parseErr) {
      result.corruptError = `Malformed JSON in ${kp}: ${String((parseErr && parseErr.message) || parseErr)}`;
      return result;
    }
    if (!parsed || typeof parsed !== "object") {
      result.corruptError = `Invalid IRB key store JSON in ${kp} (expected object or array).`;
      return result;
    }
    if (!Array.isArray(parsed)) {
      if (parsed.entries !== undefined && !Array.isArray(parsed.entries)) {
        result.corruptError = `Invalid IRB key store in ${kp} ('entries' must be an array).`;
        return result;
      }
      if (parsed.participants !== undefined && !Array.isArray(parsed.participants)) {
        result.corruptError = `Invalid IRB key store in ${kp} ('participants' must be an array).`;
        return result;
      }
      if (parsed.pseudonyms !== undefined && !Array.isArray(parsed.pseudonyms)) {
        result.corruptError = `Invalid IRB key store in ${kp} ('pseudonyms' must be an array).`;
        return result;
      }
      if (parsed.mappings !== undefined && (!parsed.mappings || typeof parsed.mappings !== "object")) {
        result.corruptError = `Invalid IRB key store in ${kp} ('mappings' must be an array or object).`;
        return result;
      }
      if (parsed.rules !== undefined && (!parsed.rules || typeof parsed.rules !== "object")) {
        result.corruptError = `Invalid IRB key store in ${kp} ('rules' must be an array or object).`;
        return result;
      }
      if (parsed.realToPseudo !== undefined && (!parsed.realToPseudo || typeof parsed.realToPseudo !== "object" || Array.isArray(parsed.realToPseudo))) {
        result.corruptError = `Invalid IRB key store in ${kp} ('realToPseudo' must be a plain object).`;
        return result;
      }
      if (parsed.pseudoToReal !== undefined && (!parsed.pseudoToReal || typeof parsed.pseudoToReal !== "object" || Array.isArray(parsed.pseudoToReal))) {
        result.corruptError = `Invalid IRB key store in ${kp} ('pseudoToReal' must be a plain object).`;
        return result;
      }
    }
    const isStoreEnabled = Array.isArray(parsed) ? true : parsed.enabled !== false;
    const extracted = extractNormalizedIrbRulesFromParsed(parsed);
    if (isStoreEnabled && extracted.hadContainer && extracted.entries.length === 0) {
      result.corruptError = `IRB key store ${kp} contains non-empty mapping fields with 0 valid rules.`;
      return result;
    }
    if (isStoreEnabled) {
      anyEnabled = true;
      for (const ent of extracted.entries) {
        const k = ent.real.toLowerCase();
        if (!seenReal.has(k)) {
          seenReal.add(k);
          mergedEntries.push(ent);
        }
      }
    }
  }

  mergedEntries.sort((a, b) => b.real.length - a.real.length);
  result.enabled = anyEnabled && mergedEntries.length > 0;
  result.entries = mergedEntries;
  return result;
}

function scrubShareKitLocalMetadata(rawStr) {
  return String(rawStr == null ? "" : rawStr)
    .replace(/(^|[^A-Za-z0-9])(?:AIza[0-9A-Za-z_-]{20,}|sk-(?:ant-(?:api\d+-)?|proj-|or-v1-|live-|test-)?[0-9A-Za-z_-]{16,}|gsk_[0-9A-Za-z_]{20,}|(?:xai|pplx)-[0-9A-Za-z_-]{20,}|hf_[0-9A-Za-z]{20,}|(?:AKIA|ASIA)[0-9A-Z]{16})\b/g, "$1<REDACTED_API_KEY>")
    .replace(/(^|[^A-Za-z0-9])(?:gh[pousr]_[0-9A-Za-z_]{20,}|github_pat_[0-9A-Za-z_]{20,})\b/g, "$1<REDACTED_TOKEN>")
    .replace(/obsidian:\/\/[^\s"'`<>|)]+/gi, "<REDACTED_OBSIDIAN_URI>");
}

function scrubObsidianShareTextWithIrb(rawStr, irbState) {
  let out = scrubShareKitLocalMetadata(rawStr);
  if (!out || !irbState || !irbState.enabled || !Array.isArray(irbState.entries) || !irbState.entries.length) {
    return out;
  }
  const irbMod = typeof globalThis !== "undefined" ? globalThis.AporiaIrbShieldCore : null;
  if (irbMod && typeof irbMod.scrubTextWithShield === "function") {
    const res = irbMod.scrubTextWithShield(out, { enabled: true, entries: irbState.entries });
    if (res && typeof res.text === "string") out = res.text;
  } else {
    out = out.normalize("NFC");
    for (let i = 0; i < irbState.entries.length; i++) {
      const ent = irbState.entries[i];
      const pat = ent.real
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        .replace(/[\s_]+/g, "[\\s_]+")
        .replace(/['\u2018\u2019]/g, "['\\u2018\\u2019]");
      out = out.replace(new RegExp(pat, "giu"), () => ent.pseudonym);
    }
  }
  return out;
}

function resolveObsidianOpenCommandCenterFn(tptPlug) {
  if (!tptPlug || typeof tptPlug !== "object") return null;
  if (typeof tptPlug.activateCommandCenterView === "function") {
    return (tab) => tptPlug.activateCommandCenterView(tab);
  }
  if (typeof tptPlug.openCommandCenter === "function") {
    return (tab) => tptPlug.openCommandCenter(tab);
  }
  return null;
}

async function hydrateObsidianShareKitItemContent(app, item, irbOpt) {
  if (!item || typeof item !== "object") return "";
  const irb = irbOpt || (await loadObsidianIrbShieldFailClosed(app));
  if (irb && irb.corruptError) {
    item._irbCorruptError = irb.corruptError;
    return "";
  }
  if (typeof item.content === "string" && item.content.length > 0) {
    item.content = scrubObsidianShareTextWithIrb(item.content, irb);
    if (item.title) item.title = scrubObsidianShareTextWithIrb(item.title, irb);
    if (item.fileName) item.fileName = scrubObsidianShareTextWithIrb(item.fileName, irb);
    item.sizeBytes = item.content.length;
    return item.content;
  }
  if (!item.path || !app || !app.vault || typeof app.vault.getAbstractFileByPath !== "function") return "";
  try {
    const af = app.vault.getAbstractFileByPath(item.path);
    if (!af || af.children) return "";
    const sz = (af.stat && af.stat.size) || 0;
    if (sz > 0) item.sizeBytes = sz;
    if (sz > 4 * 1024 * 1024) return "";
    if (/\.(?:md|txt|qdc|json|csv|bib|svg|tex|qmd|typ|html?|xml|yaml|yml)$/i.test(af.name || item.path)) {
      const readFn = typeof app.vault.cachedRead === "function" ? app.vault.cachedRead.bind(app.vault) : app.vault.read.bind(app.vault);
      const txt = await readFn(af);
      if (containsIrbShieldSchemaText(txt)) {
        item._irbBlockedContent = true;
        return "";
      }
      item.content = scrubObsidianShareTextWithIrb(String(txt || ""), irb);
      if (item.title) item.title = scrubObsidianShareTextWithIrb(item.title, irb);
      if (item.fileName) item.fileName = scrubObsidianShareTextWithIrb(item.fileName, irb);
      item.sizeBytes = item.content.length;
      return item.content;
    }
  } catch (_) {}
  return "";
}

async function stageUniversalShareKitAssets(app, entriesOrPaths, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const rawList = Array.isArray(entriesOrPaths) ? entriesOrPaths : [entriesOrPaths];
  const shareStore = getObsidianShareKitCartStore(app);
  const capStore = getObsidianCaptureCartStore(app);
  const doc = (o.targetDoc && o.targetDoc.body) ? o.targetDoc : getDoc(o.sourceEl);

  const irb = await loadObsidianIrbShieldFailClosed(app);
  if (irb.corruptError) {
    if (!o.silent) {
      showWindowAwareNotice(
        doc,
        `⛔ Fail-Closed IRB Shield Block: ${irb.corruptError} — fix ${irb.keyPath || "_IRB_Key_Local_Only/pseudonyms.json"} before staging Share Kit deliverables.`
      );
    }
    return { ok: false, irbError: irb.corruptError, stagedPaths: [], totalStagedCount: shareStore.items.length };
  }

  const stagedIds = [];
  const stagedVaultPaths = [];
  const stagedVirtualRecords = [];
  const stagedHumanNames = [];
  let blockedIrbCount = 0;

  for (let i = 0; i < rawList.length; i++) {
    const entry = rawList[i];
    if (!entry) continue;
    let id = "";
    let relPath = "";
    let fileName = "";
    let title = "";
    let ext = ".md";
    let content = "";
    let stageId = String(o.stageId || "").trim();
    let sourceLabel = String(o.sourceLabel || "").trim();
    let tags = [];
    let sizeBytes = 0;

    if (typeof entry === "string") {
      relPath = entry.replace(/\\/g, "/").replace(/^\/+/, "").trim();
      if (!relPath) continue;
      if (pipeCore.isShareKitBlockedIrbPath(relPath) || isBlockedIrbFile({ name: relPath.split("/").pop(), path: relPath })) {
        blockedIrbCount++;
        continue;
      }
      id = relPath;
      fileName = relPath.split("/").pop() || relPath;
      const dotIdx = fileName.lastIndexOf(".");
      ext = dotIdx >= 0 ? fileName.slice(dotIdx).toLowerCase() : ".md";
      title = fileName;
      if (app && app.vault && typeof app.vault.getAbstractFileByPath === "function") {
        const af = app.vault.getAbstractFileByPath(relPath);
        if (af && af.stat && af.stat.size) sizeBytes = af.stat.size;
      }
    } else if (typeof entry === "object") {
      relPath = String(entry.path || entry.filePath || "").replace(/\\/g, "/").replace(/^\/+/, "").trim();
      fileName = String(entry.fileName || entry.filename || (relPath ? relPath.split("/").pop() : "") || entry.title || "deliverable.md").trim();
      const checkTarget = [relPath, fileName, String(entry.title || "")].filter(Boolean).join(" ");
      if (
        pipeCore.isShareKitBlockedIrbPath(relPath || fileName || String(entry.title || "")) ||
        isBlockedIrbFile({ name: fileName, path: relPath || checkTarget })
      ) {
        blockedIrbCount++;
        continue;
      }
      const rawText = typeof entry.content === "string"
        ? entry.content
        : (typeof entry.virtualTextContent === "string" ? entry.virtualTextContent : "");
      if (rawText && containsIrbShieldSchemaText(rawText)) {
        blockedIrbCount++;
        continue;
      }
      content = rawText ? scrubObsidianShareTextWithIrb(rawText, irb) : "";
      const dotIdx = fileName.lastIndexOf(".");
      ext = String(entry.ext || (dotIdx >= 0 ? fileName.slice(dotIdx) : ".md")).toLowerCase();
      if (!ext.startsWith(".")) ext = "." + ext;
      if (!/\.[a-z0-9]+$/i.test(fileName)) fileName += ext;
      fileName = scrubObsidianShareTextWithIrb(fileName, irb);
      title = scrubObsidianShareTextWithIrb(String(entry.title || fileName).trim(), irb);
      id = relPath || String(entry.id || ("virtual:" + fileName.replace(/[^a-zA-Z0-9._-]+/g, "_"))).trim();
      stageId = String(entry.stageId || stageId || "").trim();
      sourceLabel = String(entry.sourceLabel || entry.sourcePlugin || entry.collection || sourceLabel || "").trim();
      tags = Array.isArray(entry.tags) ? entry.tags.slice() : [];
      sizeBytes = Number(entry.sizeBytes) || (content ? content.length : 0);
    }

    if (!id) continue;
    const record = {
      id,
      path: relPath,
      fileName: scrubObsidianShareTextWithIrb(fileName, irb),
      title: scrubObsidianShareTextWithIrb(title, irb),
      ext,
      content,
      sizeBytes,
      stageId,
      sourceLabel,
      tags,
      stagedAt: Date.now(),
    };

    if (record.path && !record.content) {
      await hydrateObsidianShareKitItemContent(app, record, irb);
      if (record._irbBlockedContent) {
        blockedIrbCount++;
        continue;
      }
    }

    const existingIdx = shareStore.items.findIndex((x) => x && x.id === id);
    if (existingIdx >= 0) {
      const prev = shareStore.items[existingIdx];
      if (!record.content && prev && prev.content) record.content = scrubObsidianShareTextWithIrb(prev.content, irb);
      if (!record.sizeBytes && prev && prev.sizeBytes) record.sizeBytes = prev.sizeBytes;
      shareStore.items.splice(existingIdx, 1, record);
    } else {
      shareStore.items.push(record);
    }
    stagedIds.push(id);
    stagedHumanNames.push(record.fileName || record.title || id);
    if (relPath) {
      stagedVaultPaths.push(relPath);
    } else {
      stagedVirtualRecords.push(Object.assign({}, record));
    }
  }

  if (blockedIrbCount > 0 && !o.silent) {
    showWindowAwareNotice(doc, `🛡️ IRB Shield blocked ${blockedIrbCount} local-only / pseudonym-key file(s) from entering the Share Kit.`);
  }
  if (!stagedIds.length) {
    return { ok: false, blockedIrbCount, stagedPaths: [], totalStagedCount: shareStore.items.length };
  }

  capStore.lastActiveCompartment = "share";
  notifyCaptureCartChanged(app);
  if (!o.skipPulse) {
    pulseObsidianShareCartButtons(app);
  }

  // Forward-sync vault paths + virtual deliverables to Taxonomy Triage Command Center when installed (re-entrancy guarded)
  if (!o._fromTriageSync && (stagedVaultPaths.length > 0 || stagedVirtualRecords.length > 0) && app && app.plugins && app.plugins.plugins) {
    const tpt = app.plugins.plugins["taxonomy-pdf-triage"];
    if (tpt && !tpt._syncingUniversalShareCart) {
      try {
        tpt._syncingUniversalShareCart = true;
        if (!tpt._sharedCartStagedAssetIds) tpt._sharedCartStagedAssetIds = new Set();
        if (!tpt._sharedCartVirtualAssets || typeof tpt._sharedCartVirtualAssets.set !== "function") {
          tpt._sharedCartVirtualAssets = new Map();
        }
        for (const p of stagedVaultPaths) tpt._sharedCartStagedAssetIds.add(p);
        for (const vr of stagedVirtualRecords) {
          tpt._sharedCartStagedAssetIds.add(vr.id);
          tpt._sharedCartVirtualAssets.set(vr.id, vr);
        }
        const forwardEntries = stagedVaultPaths.concat(stagedVirtualRecords);
        const leaves = app.workspace && typeof app.workspace.getLeavesOfType === "function"
          ? (app.workspace.getLeavesOfType("taxonomy-command-center") || []).concat(app.workspace.getLeavesOfType("tpt-command-center") || [])
          : [];
        const viewsNeedRescan = [];
        for (const lf of leaves) {
          const v = lf && lf.view;
          if (v && typeof v.stageAssets === "function") {
            v.stageAssets(forwardEntries, { skipUniversalSync: true });
            if (
              stagedVaultPaths.length > 0 &&
              Array.isArray(v.researchAssets) &&
              stagedVaultPaths.some((vp) => !v.researchAssets.some((ra) => ra && (ra.id === vp || ra.path === vp)))
            ) {
              viewsNeedRescan.push(v);
            }
          }
        }
        if (viewsNeedRescan.length > 0) {
          queueMicrotask(() => {
            for (const v of viewsNeedRescan) {
              if (v && typeof v.refreshDataAndRender === "function") {
                void v.refreshDataAndRender({ rescanVault: true });
              }
            }
          });
        }
      } catch (_) {
      } finally {
        tpt._syncingUniversalShareCart = false;
      }
    }
  }

  const tptPlugin = app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-pdf-triage"];
  const openCcFn = resolveObsidianOpenCommandCenterFn(tptPlugin);
  if ((o.openShareStudio || o.openShareKit) && openCcFn) {
    await openCcFn("share");
  } else if (o.openCartDrawer || ((o.openDrawer || o.openShareStudio || o.openShareKit) && !openCcFn)) {
    openCaptureCartDrawer(app, { sourceEl: o.sourceEl, targetDoc: doc, initialCompartment: "share", toggle: false });
  }

  if (!o.silent) {
    const summary = stagedHumanNames.length === 1 ? stagedHumanNames[0] : `${stagedHumanNames.length} deliverable(s)`;
    const prefix = o.sourceLabel ? `${o.sourceLabel}: ` : "";
    showWindowAwareNotice(doc, `🎁 ${prefix}Staged ${summary} in Share Kit (${shareStore.items.length} in 🛒 Cart).`);
  }
  return { ok: true, blockedIrbCount, stagedPaths: stagedIds, totalStagedCount: shareStore.items.length };
}

function unstageUniversalShareKitAssets(app, idsOrPaths, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const rawList = Array.isArray(idsOrPaths) ? idsOrPaths : [idsOrPaths];
  const targets = new Set(rawList.map((x) => String(x || "").replace(/\\/g, "/").replace(/^\/+/, "").trim()).filter(Boolean));
  if (!targets.size) return;
  const shareStore = getObsidianShareKitCartStore(app);
  for (let i = shareStore.items.length - 1; i >= 0; i--) {
    const it = shareStore.items[i];
    if (it && (targets.has(it.id) || (it.path && targets.has(it.path)))) {
      shareStore.items.splice(i, 1);
    }
  }
  notifyCaptureCartChanged(app);

  if (!o._fromTriageSync && app && app.plugins && app.plugins.plugins) {
    const tpt = app.plugins.plugins["taxonomy-pdf-triage"];
    if (tpt && !tpt._syncingUniversalShareCart) {
      try {
        tpt._syncingUniversalShareCart = true;
        const arr = Array.from(targets);
        if (tpt._sharedCartStagedAssetIds) {
          for (const p of arr) tpt._sharedCartStagedAssetIds.delete(p);
        }
        if (tpt._sharedCartVirtualAssets && typeof tpt._sharedCartVirtualAssets.delete === "function") {
          for (const p of arr) tpt._sharedCartVirtualAssets.delete(p);
        }
        const leaves = app.workspace && typeof app.workspace.getLeavesOfType === "function"
          ? (app.workspace.getLeavesOfType("taxonomy-command-center") || []).concat(app.workspace.getLeavesOfType("tpt-command-center") || [])
          : [];
        for (const lf of leaves) {
          const v = lf && lf.view;
          if (v && typeof v.unstageAssets === "function") {
            v.unstageAssets(arr, { skipUniversalSync: true });
          }
        }
      } catch (_) {
      } finally {
        tpt._syncingUniversalShareCart = false;
      }
    }
  }
}

function clearUniversalShareKitCart(app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const shareStore = getObsidianShareKitCartStore(app);
  if (app && !app.__aaAtelierCartHydrated) {
    shareStore._clearedBeforeHydrate = true;
  }
  shareStore.items.splice(0, shareStore.items.length);
  notifyCaptureCartChanged(app);

  if (!o._fromTriageSync && app && app.plugins && app.plugins.plugins) {
    const tpt = app.plugins.plugins["taxonomy-pdf-triage"];
    if (tpt && !tpt._syncingUniversalShareCart) {
      try {
        tpt._syncingUniversalShareCart = true;
        if (tpt._sharedCartStagedAssetIds) tpt._sharedCartStagedAssetIds.clear();
        if (tpt._sharedCartVirtualAssets && typeof tpt._sharedCartVirtualAssets.clear === "function") {
          tpt._sharedCartVirtualAssets.clear();
        }
        const leaves = app.workspace && typeof app.workspace.getLeavesOfType === "function"
          ? (app.workspace.getLeavesOfType("taxonomy-command-center") || []).concat(app.workspace.getLeavesOfType("tpt-command-center") || [])
          : [];
        for (const lf of leaves) {
          const v = lf && lf.view;
          if (v && typeof v.clearStagedAssets === "function") {
            v.clearStagedAssets({ skipUniversalSync: true });
          }
        }
      } catch (_) {
      } finally {
        tpt._syncingUniversalShareCart = false;
      }
    }
  }
}

function appendInlineMarkdownTokensDom(doc, parent, rawLine) {
  const txt = String(rawLine == null ? "" : rawLine);
  if (!pipeCore || typeof pipeCore.tokenizeMarkdownInline !== "function") {
    parent.appendChild(doc.createTextNode(txt));
    return;
  }
  const tokens = pipeCore.tokenizeMarkdownInline(txt);
  const appendTokens = (hostEl, list) => {
    for (let i = 0; i < list.length; i++) {
      const tok = list[i];
      if (!tok) continue;
      if (tok.type === "text") {
        hostEl.appendChild(doc.createTextNode(tok.value));
      } else if (tok.type === "code") {
        const code = doc.createElement("code");
        code.className = "aa-share-md-inline-code";
        code.textContent = tok.value;
        hostEl.appendChild(code);
      } else if (tok.type === "strong") {
        const strong = doc.createElement("strong");
        if (Array.isArray(tok.children) && tok.children.length > 0) {
          appendTokens(strong, tok.children);
        } else {
          strong.textContent = tok.value;
        }
        hostEl.appendChild(strong);
      } else if (tok.type === "em") {
        const em = doc.createElement("em");
        if (Array.isArray(tok.children) && tok.children.length > 0) {
          appendTokens(em, tok.children);
        } else {
          em.textContent = tok.value;
        }
        hostEl.appendChild(em);
      } else if (tok.type === "strong_em") {
        const strong = doc.createElement("strong");
        const em = doc.createElement("em");
        em.textContent = tok.value;
        strong.appendChild(em);
        hostEl.appendChild(strong);
      } else if (tok.type === "mark") {
        const mark = doc.createElement("mark");
        mark.className = "aa-share-md-mark";
        mark.textContent = tok.value;
        hostEl.appendChild(mark);
      } else if (tok.type === "del") {
        const del = doc.createElement("del");
        del.className = "aa-share-md-del";
        del.textContent = tok.value;
        hostEl.appendChild(del);
      } else if (tok.type === "wikilink") {
        const chip = doc.createElement("span");
        chip.className = "aa-share-md-wikilink";
        chip.setAttribute("title", tok.target || tok.value);
        chip.textContent = `📄 ${tok.value}`;
        hostEl.appendChild(chip);
      } else if (tok.type === "link") {
        const isSafeHttps = /^https:\/\//i.test(String(tok.href || ""));
        if (isSafeHttps) {
          const a = doc.createElement("a");
          a.className = "aa-share-md-link";
          a.setAttribute("href", tok.href);
          a.setAttribute("target", "_blank");
          a.setAttribute("rel", "noopener noreferrer");
          a.setAttribute("title", tok.href);
          a.textContent = `${tok.value} ↗`;
          hostEl.appendChild(a);
        } else {
          const sp = doc.createElement("span");
          sp.className = "aa-share-md-link is-local-ref";
          sp.setAttribute("title", tok.href || tok.value);
          sp.textContent = tok.value;
          hostEl.appendChild(sp);
        }
      } else if (tok.type === "img_badge") {
        const badge = doc.createElement("span");
        badge.className = "aa-share-md-wikilink";
        badge.textContent = `🖼️ ${tok.value || "Figure"}`;
        hostEl.appendChild(badge);
      } else {
        hostEl.appendChild(doc.createTextNode(String(tok.value || "")));
      }
    }
  };
  appendTokens(parent, tokens);
}

function renderSafeMarkdownDeliverableDom(doc, host, mdText, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const wrap = doc.createElement("div");
  wrap.className = "aa-share-md-preview";
  const theme = o.theme || getTheme(host);

  const model = (pipeCore && typeof pipeCore.prepareMarkdownVisualPeekModel === "function")
    ? pipeCore.prepareMarkdownVisualPeekModel(mdText, o)
    : { chronicle: null, frontmatter: { hasFrontmatter: false, primaryEntries: [], tags: [], extraEntries: [] }, blocks: [{ type: "paragraph", text: String(mdText || "") }] };

  const scrollToStageAnchor = (code) => {
    if (!code || typeof wrap.querySelector !== "function") return;
    const target = wrap.querySelector(`[data-aa-stage-anchor="${code}"]`);
    if (!target) return;
    if (typeof target.scrollIntoView === "function") {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    target.classList.add("is-stage-spotlight");
    setTimeout(() => {
      try { target.classList.remove("is-stage-spotlight"); } catch (_) {}
    }, 1100);
  };

  // 1. Avionics Executive Telemetry Deck for Study Chronicle (.md) deliverables
  if (model.chronicle && model.chronicle.chronicle && model.chronicle.traffic) {
    const cInfo = model.chronicle;
    const chron = cInfo.chronicle;
    const tr = cInfo.traffic;
    const chronDeck = doc.createElement("div");
    chronDeck.className = "aa-share-chron-deck";

    const topRow = doc.createElement("div");
    topRow.className = "aa-share-chron-top";
    const leftMeta = doc.createElement("div");
    leftMeta.className = "aa-share-chron-title-col";
    const kicker = doc.createElement("div");
    kicker.className = "aa-share-chron-kicker";
    kicker.textContent = cInfo.kind === "single-level" && cInfo.levelCode
      ? `STUDY CHRONICLE STAGE SLICE · ${cInfo.levelCode} TELEMETRY`
      : "L0 → L5 STUDY CHRONICLE · LIVE REPRODUCIBILITY TELEMETRY";
    const titleEl = doc.createElement("div");
    titleEl.className = "aa-share-chron-title";
    titleEl.textContent = chron.studyName || "Active Research Study";
    leftMeta.appendChild(kicker);
    leftMeta.appendChild(titleEl);

    const subFacts = [];
    if (chron.updatedAt) subFacts.push(`Updated ${String(chron.updatedAt).slice(0, 16).replace("T", " ")}`);
    const ckCount = (chron.cohort && Array.isArray(chron.cohort.citekeys) && chron.cohort.citekeys.length) || 0;
    if (ckCount > 0) subFacts.push(`${ckCount.toLocaleString("en-US")} cohort @citekeys`);
    if (subFacts.length > 0) {
      const subEl = doc.createElement("div");
      subEl.className = "aa-share-chron-sub";
      subEl.textContent = subFacts.join(" · ");
      leftMeta.appendChild(subEl);
    }
    topRow.appendChild(leftMeta);

    const lampCluster = doc.createElement("div");
    lampCluster.className = "aa-share-chron-counters";
    const mkCounter = (cls, dotCls, lbl) => {
      const c = doc.createElement("span");
      c.className = `aa-share-chron-counter ${cls}`;
      const d = doc.createElement("span");
      d.className = `aa-share-led ${dotCls}`;
      const tx = doc.createElement("span");
      tx.textContent = lbl;
      c.appendChild(d);
      c.appendChild(tx);
      return c;
    };
    lampCluster.appendChild(mkCounter("is-fresh", "is-emerald", `${tr.greenCount || 0} FRESH`));
    if ((tr.orangeCount || 0) > 0) {
      lampCluster.appendChild(mkCounter("is-stale", "is-amber", `${tr.orangeCount} STALE`));
    }
    lampCluster.appendChild(mkCounter("is-unrun", "is-slate", `${tr.offCount || 0} UNRUN`));
    topRow.appendChild(lampCluster);
    chronDeck.appendChild(topRow);

    if (pipeCore && typeof pipeCore.renderChronicleExecutiveFunnelSVG === "function" && cInfo.kind !== "single-level") {
      const funnelHost = doc.createElement("div");
      funnelHost.className = "aa-share-chron-funnel";
      appendSafeSvg(funnelHost, pipeCore.renderChronicleExecutiveFunnelSVG(chron, tr, theme));
      funnelHost.addEventListener("click", (ev) => {
        const hit = ev.target && typeof ev.target.closest === "function" ? ev.target.closest("[data-chronicle-level]") : null;
        if (hit) scrollToStageAnchor(hit.getAttribute("data-chronicle-level"));
      });
      chronDeck.appendChild(funnelHost);
    }

    if (Array.isArray(tr.stages) && tr.stages.length > 0 && cInfo.kind !== "single-level") {
      const jumpBar = doc.createElement("div");
      jumpBar.className = "aa-share-chron-jump-bar";
      for (let si = 0; si < tr.stages.length; si++) {
        const st = tr.stages[si];
        const jBtn = doc.createElement("button");
        jBtn.type = "button";
        jBtn.className = `aa-share-chron-jump-btn is-${st.light || "grey"}`;
        const dot = doc.createElement("span");
        dot.className = "aa-share-jump-dot";
        const codeSp = doc.createElement("span");
        codeSp.textContent = st.code;
        jBtn.appendChild(dot);
        jBtn.appendChild(codeSp);
        jBtn.setAttribute("title", `Jump to ${st.code} — ${st.title} (${st.statusLabel})`);
        jBtn.addEventListener("click", () => scrollToStageAnchor(st.code));
        jumpBar.appendChild(jBtn);
      }
      chronDeck.appendChild(jumpBar);
    }
    wrap.appendChild(chronDeck);
  }

  // 2. Structured Document Metadata Frontmatter Deck (replaces raw --- YAML --- dump)
  if (model.frontmatter && model.frontmatter.hasFrontmatter) {
    const fm = model.frontmatter;
    const fmDeck = doc.createElement("div");
    fmDeck.className = "aa-share-fm-deck";

    const fmHead = doc.createElement("div");
    fmHead.className = "aa-share-fm-head";
    const fmKick = doc.createElement("span");
    fmKick.className = "aa-share-fm-kicker";
    fmKick.textContent = "DOCUMENT METADATA";
    fmHead.appendChild(fmKick);

    let extraGrid = null;
    if (fm.extraEntries.length > 0) {
      const moreBtn = doc.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "aa-share-fm-more-btn";
      moreBtn.textContent = `+${fm.extraEntries.length} more fields`;
      let openExtra = false;
      moreBtn.addEventListener("click", () => {
        openExtra = !openExtra;
        moreBtn.textContent = openExtra ? "Hide extra fields" : `+${fm.extraEntries.length} more fields`;
        if (extraGrid) extraGrid.classList.toggle("aa-hidden", !openExtra);
      });
      fmHead.appendChild(moreBtn);
    }
    fmDeck.appendChild(fmHead);

    const appendFmEntries = (gridEl, list) => {
      for (let ei = 0; ei < list.length; ei++) {
        const ent = list[ei];
        const cell = doc.createElement("div");
        cell.className = "aa-share-fm-cell";
        const kEl = doc.createElement("div");
        kEl.className = "aa-share-fm-key";
        kEl.textContent = ent.label;
        const vEl = doc.createElement("div");
        vEl.className = "aa-share-fm-val";
        vEl.textContent = ent.value;
        cell.appendChild(kEl);
        cell.appendChild(vEl);
        gridEl.appendChild(cell);
      }
    };

    if (fm.primaryEntries.length > 0) {
      const grid = doc.createElement("div");
      grid.className = "aa-share-fm-grid";
      appendFmEntries(grid, fm.primaryEntries);
      fmDeck.appendChild(grid);
    }
    if (fm.extraEntries.length > 0) {
      extraGrid = doc.createElement("div");
      extraGrid.className = "aa-share-fm-grid is-extra aa-hidden";
      appendFmEntries(extraGrid, fm.extraEntries);
      fmDeck.appendChild(extraGrid);
    }
    if (fm.tags.length > 0) {
      const tagRow = doc.createElement("div");
      tagRow.className = "aa-share-fm-tags";
      for (let ti = 0; ti < fm.tags.length; ti++) {
        const tg = doc.createElement("span");
        tg.className = "aa-share-fm-tag";
        tg.textContent = `#${fm.tags[ti]}`;
        tagRow.appendChild(tg);
      }
      fmDeck.appendChild(tagRow);
    }
    wrap.appendChild(fmDeck);
  }

  // 3. Clean Zero-Comment Scholarly Markdown Blocks
  for (let bi = 0; bi < model.blocks.length; bi++) {
    const blk = model.blocks[bi];
    if (!blk) continue;

    if (blk.type === "heading") {
      const tag = blk.level === 1 ? "h2" : blk.level === 2 ? "h3" : blk.level === 3 ? "h4" : "h5";
      const hEl = doc.createElement(tag);
      hEl.className = `aa-share-md-h is-h${blk.level}${blk.stageAnchor ? " is-stage-heading" : ""}`;
      if (blk.stageAnchor) hEl.setAttribute("data-aa-stage-anchor", blk.stageAnchor);
      appendInlineMarkdownTokensDom(doc, hEl, blk.text);
      wrap.appendChild(hEl);
      continue;
    }

    if (blk.type === "chronicle_level_meta" && blk.meta) {
      const metaBox = doc.createElement("div");
      metaBox.className = "aa-share-level-meta";
      if (Array.isArray(blk.meta.paletteSlots) && blk.meta.paletteSlots.length > 0) {
        const swHead = doc.createElement("div");
        swHead.className = "aa-share-level-meta-kicker";
        swHead.textContent = `ACTIVE ${blk.meta.paletteSlots.length}-SLOT SEMANTIC CODING PALETTE`;
        metaBox.appendChild(swHead);
        const swGrid = doc.createElement("div");
        swGrid.className = "aa-share-swatch-grid";
        for (let si = 0; si < blk.meta.paletteSlots.length; si++) {
          const sl = blk.meta.paletteSlots[si];
          const chip = doc.createElement("div");
          chip.className = "aa-share-swatch-chip";
          const dot = doc.createElement("span");
          dot.className = "aa-share-swatch-dot";
          setCssVar(dot, "--aa-sw-c", sl.hex || "#38bdf8");
          const lbl = doc.createElement("span");
          lbl.className = "aa-share-swatch-lbl";
          lbl.textContent = `${sl.num ? sl.num + " · " : ""}${sl.name || "Slot"}${sl.label ? " — " + sl.label : ""}`;
          chip.appendChild(dot);
          chip.appendChild(lbl);
          swGrid.appendChild(chip);
        }
        metaBox.appendChild(swGrid);
      }
      if (Array.isArray(blk.meta.objectiveNames) && blk.meta.objectiveNames.length > 0) {
        const objRow = doc.createElement("div");
        objRow.className = "aa-share-level-meta-row";
        const k = doc.createElement("span");
        k.className = "aa-share-level-meta-kicker";
        k.textContent = `ARMED RESEARCH OBJECTIVES (${blk.meta.objectiveNames.length}):`;
        objRow.appendChild(k);
        for (let oi = 0; oi < blk.meta.objectiveNames.length; oi++) {
          const oc = doc.createElement("span");
          oc.className = "aa-share-meta-badge";
          oc.textContent = `🎯 ${blk.meta.objectiveNames[oi]}`;
          objRow.appendChild(oc);
        }
        metaBox.appendChild(objRow);
      }
      if (blk.meta.citekeyCount > 0) {
        const ckRow = doc.createElement("div");
        ckRow.className = "aa-share-level-meta-row";
        const k = doc.createElement("span");
        k.className = "aa-share-level-meta-kicker";
        k.textContent = `INDEXED COHORT (${blk.meta.citekeyCount.toLocaleString("en-US")} @CITEKEYS):`;
        ckRow.appendChild(k);
        for (let ci = 0; ci < blk.meta.sampleCitekeys.length; ci++) {
          const cc = doc.createElement("code");
          cc.className = "aa-share-md-inline-code";
          cc.textContent = `@${blk.meta.sampleCitekeys[ci]}`;
          ckRow.appendChild(cc);
        }
        if (blk.meta.citekeyCount > blk.meta.sampleCitekeys.length) {
          const rest = doc.createElement("span");
          rest.className = "aa-share-meta-more";
          rest.textContent = `+${(blk.meta.citekeyCount - blk.meta.sampleCitekeys.length).toLocaleString("en-US")} more`;
          ckRow.appendChild(rest);
        }
        metaBox.appendChild(ckRow);
      }
      wrap.appendChild(metaBox);
      continue;
    }

    if (blk.type === "code") {
      const codeBox = doc.createElement("div");
      codeBox.className = "aa-share-md-code-wrap";
      if (blk.lang) {
        const langTag = doc.createElement("div");
        langTag.className = "aa-share-md-code-lang";
        langTag.textContent = blk.lang.toUpperCase();
        codeBox.appendChild(langTag);
      }
      const pre = doc.createElement("pre");
      pre.className = "aa-share-md-code";
      pre.textContent = blk.text;
      codeBox.appendChild(pre);
      wrap.appendChild(codeBox);
      continue;
    }

    if (blk.type === "table") {
      const tblWrap = doc.createElement("div");
      tblWrap.className = "aa-share-md-table-wrap";
      const tbl = doc.createElement("table");
      tbl.className = "aa-share-md-table";
      const thead = doc.createElement("thead");
      const trH = doc.createElement("tr");
      for (let hi = 0; hi < blk.headers.length; hi++) {
        const th = doc.createElement("th");
        const align = (blk.alignments && blk.alignments[hi]) || "left";
        if (align !== "left") th.classList.add(`is-align-${align}`);
        appendInlineMarkdownTokensDom(doc, th, blk.headers[hi]);
        trH.appendChild(th);
      }
      thead.appendChild(trH);
      tbl.appendChild(thead);
      const tbody = doc.createElement("tbody");
      for (let ri = 0; ri < blk.rows.length; ri++) {
        const cells = blk.rows[ri];
        const trEl = doc.createElement("tr");
        const colLen = Math.max(blk.headers.length, cells.length);
        for (let ci = 0; ci < colLen; ci++) {
          const td = doc.createElement("td");
          const cellVal = cells[ci] || "";
          const align = (blk.alignments && blk.alignments[ci]) || "left";
          if (align !== "left") td.classList.add(`is-align-${align}`);
          if (/^[-+]?\d[\d,.]*(?:\s*%|\s*KB|\s*MB|\/\d+)?$/.test(cellVal.trim())) {
            td.classList.add("is-num-cell");
          }
          appendInlineMarkdownTokensDom(doc, td, cellVal);
          trEl.appendChild(td);
        }
        tbody.appendChild(trEl);
      }
      tbl.appendChild(tbody);
      tblWrap.appendChild(tbl);
      wrap.appendChild(tblWrap);
      continue;
    }

    if (blk.type === "callout") {
      const co = doc.createElement("div");
      co.className = `aa-share-md-callout is-tone-${blk.tone || "cyan"}`;
      setCssVar(co, "--aa-co-c", blk.accentHex || "#38bdf8");
      const coHead = doc.createElement("div");
      coHead.className = "aa-share-md-callout-head";
      const badge = doc.createElement("span");
      badge.className = "aa-share-md-callout-badge";
      badge.textContent = blk.badgeLabel || "NOTE";
      coHead.appendChild(badge);
      if (blk.title) {
        const coTitle = doc.createElement("span");
        coTitle.className = "aa-share-md-callout-title";
        appendInlineMarkdownTokensDom(doc, coTitle, blk.title);
        coHead.appendChild(coTitle);
      }
      co.appendChild(coHead);
      if (Array.isArray(blk.lines) && blk.lines.length > 0) {
        const coBody = doc.createElement("div");
        coBody.className = "aa-share-md-callout-body";
        for (let li = 0; li < blk.lines.length; li++) {
          if (!blk.lines[li].trim()) continue;
          const row = doc.createElement("div");
          row.className = "aa-share-md-callout-line";
          appendInlineMarkdownTokensDom(doc, row, blk.lines[li]);
          coBody.appendChild(row);
        }
        co.appendChild(coBody);
      }
      wrap.appendChild(co);
      continue;
    }

    if (blk.type === "blockquote") {
      const bq = doc.createElement("blockquote");
      bq.className = "aa-share-md-quote";
      for (let qi = 0; qi < blk.lines.length; qi++) {
        const p = doc.createElement("div");
        appendInlineMarkdownTokensDom(doc, p, blk.lines[qi]);
        bq.appendChild(p);
      }
      wrap.appendChild(bq);
      continue;
    }

    if (blk.type === "list") {
      const hasTasks = blk.items.some((it) => it.checked !== null);
      const listEl = doc.createElement(blk.ordered ? "ol" : "ul");
      listEl.className = `aa-share-md-list${hasTasks ? " is-task-list" : ""}`;
      const renderListItem = (parentList, itemObj) => {
        const li = doc.createElement("li");
        if (itemObj.checked !== null) {
          li.className = `aa-share-md-task-li${itemObj.checked ? " is-checked" : ""}`;
          const box = doc.createElement("span");
          box.className = `aa-share-md-task-box${itemObj.checked ? " is-checked" : ""}`;
          box.textContent = itemObj.checked ? "✓" : "";
          li.appendChild(box);
          const bodySp = doc.createElement("span");
          bodySp.className = "aa-share-md-task-text";
          appendInlineMarkdownTokensDom(doc, bodySp, itemObj.text);
          li.appendChild(bodySp);
        } else {
          appendInlineMarkdownTokensDom(doc, li, itemObj.text);
        }
        if (Array.isArray(itemObj.subItems) && itemObj.subItems.length > 0) {
          const subUl = doc.createElement("ul");
          subUl.className = "aa-share-md-list is-sublist";
          for (let si = 0; si < itemObj.subItems.length; si++) {
            renderListItem(subUl, itemObj.subItems[si]);
          }
          li.appendChild(subUl);
        }
        parentList.appendChild(li);
      };
      for (let li = 0; li < blk.items.length; li++) {
        renderListItem(listEl, blk.items[li]);
      }
      wrap.appendChild(listEl);
      continue;
    }

    if (blk.type === "hr") {
      const hr = doc.createElement("hr");
      hr.className = "aa-share-md-hr";
      wrap.appendChild(hr);
      continue;
    }

    const p = doc.createElement("p");
    p.className = "aa-share-md-p";
    appendInlineMarkdownTokensDom(doc, p, blk.text);
    wrap.appendChild(p);
  }
  host.appendChild(wrap);
}

function isLightBakedSvgContent(svgText) {
  return /<rect\b[^>]*\b(?:width=["'](?:100%|[1-9]\d\d|\d{4,})["'][^>]*\bfill=["']#(?:fff(?:fff)?|f8fafc|f1f5f9)["']|\bfill=["']#(?:fff(?:fff)?|f8fafc|f1f5f9)["'][^>]*\bwidth=["'](?:100%|[1-9]\d\d|\d{4,})["'])/i.test(
    String(svgText || "").slice(0, 1400)
  );
}

function openShareKitItemLightbox(app, item, targetDocOrOpts) {
  const resolvedDoc =
    targetDocOrOpts && targetDocOrOpts.body
      ? targetDocOrOpts
      : targetDocOrOpts && targetDocOrOpts.targetDoc && targetDocOrOpts.targetDoc.body
      ? targetDocOrOpts.targetDoc
      : typeof document !== "undefined"
      ? document
      : null;
  const d = resolvedDoc;
  if (!d || !d.body || !item) return null;
  const win = d.defaultView || (typeof window !== "undefined" ? window : null);
  const existing = typeof d.querySelector === "function" ? d.querySelector(".aa-cart-lightbox-backdrop") : null;
  if (existing) {
    if (typeof existing.__aaCloseLightbox === "function") existing.__aaCloseLightbox();
    else if (existing.parentNode) existing.parentNode.removeChild(existing);
  }
  const backdrop = d.body.createDiv({ cls: "aa-cart-lightbox-backdrop" });
  const modal = backdrop.createDiv({ cls: "aa-cart-lightbox-modal aa-share-lightbox-modal" });
  const head = modal.createDiv({ cls: "aa-cart-lightbox-head aa-cart-lightbox-bar" });
  const stageMeta = pipeCore.inferShareKitStageMeta(item);
  const titleWrap = head.createDiv({ cls: "aa-cart-lightbox-title" });
  titleWrap.createSpan({ cls: "aa-share-stage-pill", text: stageMeta.stageCode, attr: { "data-aa-tone": stageMeta.tone } });
  titleWrap.createSpan({ cls: "aa-share-lightbox-name", text: item.title || item.fileName || "Staged Deliverable" });
  const irbPill = titleWrap.createSpan({ cls: "aa-cart-pill is-ok", text: "🛡️ IRB Cleared" });

  const isMarkdownItem =
    item.ext === ".md" ||
    /\.md$/i.test(String(item.fileName || item.path || "")) ||
    /^00_Contents\.md$/i.test(String(item.fileName || ""));
  let showRawMd = false;
  const initialContent =
    typeof item.content === "string" && item.content
      ? item.content
      : typeof item.virtualTextContent === "string" && item.virtualTextContent
      ? item.virtualTextContent
      : "";
  if (initialContent && !item.content) item.content = initialContent;
  let latestPreviewTxt = initialContent || "Loading preview…";

  const acts = head.createDiv({ cls: "aa-cart-lightbox-acts" });
  const rawToggleBtn = isMarkdownItem
    ? acts.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "{ } Raw .md" })
    : null;
  const cpBtn = acts.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📋 Copy Text" });
  const dlBtn = acts.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "💾 Download" });
  const closeBtn = acts.createEl("button", { type: "button", cls: "aa-cart-drawer-close", text: "×" });

  const stage = modal.createDiv({ cls: "aa-cart-lightbox-stage aa-share-lightbox-stage" });
  const renderPreview = (txt) => {
    latestPreviewTxt = txt;
    stage.empty();
    const isSvg = (item.ext === ".svg" || /\.svg$/i.test(item.fileName || "")) && /<svg[\s>]/i.test(txt);
    if (isSvg) {
      const svgHost = stage.createDiv({ cls: "aa-share-svg-preview-full" });
      appendSafeSvg(svgHost, txt);
      return;
    }
    if (isMarkdownItem && !showRawMd && txt && txt !== "Loading preview…" && !/^⛔/.test(txt)) {
      renderSafeMarkdownDeliverableDom(d, stage, txt, { theme: getTheme(modal) });
      return;
    }
    stage.createEl("pre", {
      cls: "aa-share-lightbox-pre",
      text: txt || "(Binary archive or empty file — click 💾 Download to save locally.)",
    });
  };
  if (rawToggleBtn) {
    rawToggleBtn.addEventListener("click", () => {
      showRawMd = !showRawMd;
      rawToggleBtn.textContent = showRawMd ? "👁️ Visual View" : "{ } Raw .md";
      rawToggleBtn.classList.toggle("is-active", showRawMd);
      renderPreview(latestPreviewTxt);
    });
  }

  renderPreview(latestPreviewTxt);
  void loadObsidianIrbShieldFailClosed(app).then(async (irb) => {
    if (!backdrop.isConnected) return;
    if (irb.corruptError) {
      irbPill.className = "aa-cart-pill is-warn";
      irbPill.textContent = "⛔ Export Locked";
      renderPreview(`⛔ Fail-Closed IRB Shield Block: ${irb.corruptError}`);
      return;
    }
    if (irb.active && irb.store && Array.isArray(irb.store.entries) && irb.store.entries.length > 0) {
      irbPill.textContent = `🛡️ Pseudonymized (${irb.store.entries.length})`;
    }
    const loaded = item.content
      ? scrubObsidianShareTextWithIrb(item.content, irb)
      : item.path
      ? await hydrateObsidianShareKitItemContent(app, item, irb)
      : "";
    if (loaded) item.content = loaded;
    if (backdrop.isConnected && loaded) renderPreview(loaded);
  });

  cpBtn.addEventListener("click", async () => {
    const irb = await loadObsidianIrbShieldFailClosed(app);
    if (irb.corruptError) {
      showWindowAwareNotice(d, `⛔ Fail-Closed IRB Shield Block: ${irb.corruptError}`);
      return;
    }
    const cleanTxt = scrubObsidianShareTextWithIrb(item.content || item.path || item.title || "", irb);
    const ok = await copyTextInHostWindow(d, cleanTxt);
    showWindowAwareNotice(
      d,
      ok
        ? `📋 Copied "${scrubObsidianShareTextWithIrb(item.fileName || item.title, irb)}" to clipboard.`
        : "Clipboard unavailable in this window — click 💾 Download instead."
    );
  });
  dlBtn.addEventListener("click", async () => {
    try {
      const irb = await loadObsidianIrbShieldFailClosed(app);
      if (irb.corruptError) {
        showWindowAwareNotice(d, `⛔ Fail-Closed IRB Shield Block: ${irb.corruptError}`);
        return;
      }
      const cleanBody = scrubObsidianShareTextWithIrb(item.content || "", irb);
      const cleanFn = scrubObsidianShareTextWithIrb(item.fileName || "deliverable.md", irb);
      const blob = new Blob([cleanBody], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = d.createElement("a");
      a.href = url;
      a.download = cleanFn;
      d.body.appendChild(a);
      a.click();
      d.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showWindowAwareNotice(d, `💾 Downloaded ${cleanFn}`);
    } catch (_) {}
  });

  let closed = false;
  const close = (closeEv) => {
    if (closed) return;
    closed = true;
    if (win && typeof win.removeEventListener === "function") {
      try { win.removeEventListener("keydown", onKey, true); } catch (_) {}
      try { win.removeEventListener("pagehide", close, false); } catch (_) {}
    }
    if (backdrop.__aaCloseLightbox === close) backdrop.__aaCloseLightbox = null;
    if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
  };
  backdrop.__aaCloseLightbox = close;
  const onKey = (ev) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      close();
    }
  };
  if (win && typeof win.addEventListener === "function") {
    win.addEventListener("keydown", onKey, true);
    win.addEventListener("pagehide", close, false);
  }
  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });
  return { close };
}

async function downloadObsidianShareKitZip(app, items, doc) {
  const list = Array.isArray(items) ? items.slice() : [];
  if (!list.length) return false;
  const d = doc || (typeof document !== "undefined" ? document : null);
  const irb = await loadObsidianIrbShieldFailClosed(app);
  if (irb.corruptError) {
    showWindowAwareNotice(
      d,
      `⛔ Fail-Closed IRB Shield Block: ${irb.corruptError} — fix ${irb.keyPath || "_IRB_Key_Local_Only/pseudonyms.json"} before exporting Share Kit (.zip).`
    );
    return false;
  }
  const irbArmed = Boolean(irb.enabled && irb.entries.length > 0);
  const zipEntries = [];
  const safeManifestItems = [];
  const omittedBinaries = [];

  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    if (!it) continue;
    const rawTarget = it.path || it.fileName || it.title || "";
    if (pipeCore.isShareKitBlockedIrbPath(rawTarget) || isBlockedIrbFile({ name: it.fileName, path: rawTarget })) continue;
    let bytes = null;
    let textContent = typeof it.content === "string" ? it.content : "";
    const isBinExt = /\.(?:qdpx|zip|pdf|png|jpe?g|webp|apkg|docx)$/i.test(it.fileName || it.path || "");
    if (isBinExt && irbArmed) {
      omittedBinaries.push(scrubObsidianShareTextWithIrb(it.fileName || it.path || "binary", irb));
      continue;
    }
    if (!textContent && it.path && app && app.vault && typeof app.vault.getAbstractFileByPath === "function") {
      const af = app.vault.getAbstractFileByPath(it.path);
      if (af && !af.children) {
        if (/\.(?:qdpx|zip|pdf|png|jpe?g|webp|apkg|docx)$/i.test(af.name || it.path) && typeof app.vault.readBinary === "function") {
          try {
            const ab = await app.vault.readBinary(af);
            if (ab) bytes = new Uint8Array(ab);
          } catch (_) {}
        } else {
          textContent = await hydrateObsidianShareKitItemContent(app, it, irb);
        }
      }
    }
    if (textContent && containsIrbShieldSchemaText(textContent)) continue;
    if (!bytes) {
      textContent = scrubObsidianShareTextWithIrb(textContent, irb);
    }
    const cleanFileName = scrubObsidianShareTextWithIrb(it.fileName || it.path || it.title, irb);
    const cleanTitle = scrubObsidianShareTextWithIrb(it.title || cleanFileName, irb);
    const entryName = pipeCore.sanitizeShareZipEntryName(cleanFileName, safeManifestItems.length);
    safeManifestItems.push(
      Object.assign({}, it, {
        title: cleanTitle,
        fileName: cleanFileName,
        content: textContent,
        sizeBytes: bytes ? bytes.length : textContent.length,
      })
    );
    zipEntries.push(bytes ? { name: entryName, bytes } : { name: entryName, content: textContent });
  }

  if (omittedBinaries.length > 0) {
    showWindowAwareNotice(
      d,
      `🛡️ IRB Shield omitted ${omittedBinaries.length} binary file(s) from Share Kit (.zip) because binary containers cannot be text-scrubbed locally.`
    );
  }
  if (!zipEntries.length) {
    showWindowAwareNotice(d, "🛡️ No IRB-cleared deliverables available to bundle.");
    return false;
  }
  const stamp = new Date().toISOString().slice(0, 10);
  const vaultName = (app && app.vault && typeof app.vault.getName === "function" && app.vault.getName()) || "Obsidian Vault";
  let manifestMd = pipeCore.buildShareKitManifestMarkdown(safeManifestItems, {
    dateISO: stamp,
    hostLabel: `Aporia Atelier · Obsidian (${vaultName})`,
  });
  if (omittedBinaries.length > 0) {
    manifestMd += `\n\n> **IRB Shield Active:** Omitted ${omittedBinaries.length} binary attachment(s) (${omittedBinaries.join(", ")}) that cannot be text-scrubbed locally.\n`;
  }
  manifestMd = scrubObsidianShareTextWithIrb(manifestMd, irb);
  zipEntries.unshift({ name: "00_Contents.md", content: manifestMd });

  const zipBytes = pipeCore.buildPureStoreZipBytes(zipEntries);
  if (d && d.body && typeof Blob === "function" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    const blob = new Blob([zipBytes], { type: "application/zip" });
    const url = URL.createObjectURL(blob);
    const a = d.createElement("a");
    a.href = url;
    a.download = `Aporia_Colleague_Share_Kit_${stamp}.zip`;
    d.body.appendChild(a);
    a.click();
    d.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showWindowAwareNotice(d, `📦 Downloaded Aporia_Colleague_Share_Kit_${stamp}.zip (${safeManifestItems.length} deliverable${safeManifestItems.length === 1 ? "" : "s"} + 00_Contents.md guide).`);
    return true;
  }
  return false;
}

function pruneStaleCaptureCartListeners(store) {
  if (!store || !store.listeners || typeof store.listeners.forEach !== "function") return;
  const now = Date.now();
  for (const fn of Array.from(store.listeners)) {
    const b = fn && fn._btn;
    if (!b) continue;
    if (b.isConnected === true) {
      b._aaEverConnected = true;
      continue;
    }
    const bw = b.ownerDocument && b.ownerDocument.defaultView;
    if ((bw && bw.closed) || b._aaEverConnected || (b.isConnected === false && b._aaCreatedAt && now - b._aaCreatedAt > 2000)) {
      store.listeners.delete(fn);
    }
  }
}

function notifyCaptureCartChanged(app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const store = getObsidianCaptureCartStore(app);
  const shareStore = getObsidianShareKitCartStore(app);
  if (typeof store._cancelPendingMicroNotify === "function") {
    store._cancelPendingMicroNotify();
  }
  if (typeof shareStore._cancelPendingMicroNotify === "function") {
    shareStore._cancelPendingMicroNotify();
  }
  const effApp = app || store._appRef || shareStore._appRef || null;
  const paintedBtns = new Set();
  if (store.listeners && typeof store.listeners.forEach === "function") {
    pruneStaleCaptureCartListeners(store);
    for (const fn of Array.from(store.listeners)) {
      try {
        if (fn && fn._btn) {
          if (fn._btn.isConnected === true) fn._btn._aaEverConnected = true;
          const btnWin = fn._btn.ownerDocument && fn._btn.ownerDocument.defaultView;
          if ((btnWin && btnWin.closed) || (fn._btn._aaEverConnected && fn._btn.isConnected === false)) {
            store.listeners.delete(fn);
            continue;
          }
          paintedBtns.add(fn._btn);
        }
        fn(store.items);
      } catch (_) {}
    }
  }
  try {
    const docs = collectWorkspaceOpenDocs(effApp, typeof document !== "undefined" ? document : null);
    const seenWins = new Set();
    const detailPayload = {
      count: store.items.length,
      snapCount: store.items.length,
      shareCount: shareStore.items.length,
    };
    const dispatchBothEvents = (w) => {
      w.dispatchEvent(new CustomEvent("aporia:capture-cart-change", { detail: detailPayload }));
      w.dispatchEvent(new CustomEvent("aa-capture-cart-changed", { detail: detailPayload }));
    };
    for (const d of docs) {
      if (d && typeof d.querySelectorAll === "function") {
        const domBtns = d.querySelectorAll("button.aa-capture-cart-btn");
        for (let i = 0; i < domBtns.length; i++) {
          const b = domBtns[i];
          if (b && !paintedBtns.has(b) && typeof b.__aaPaintCartBtn === "function") {
            paintedBtns.add(b);
            try { b.__aaPaintCartBtn(); } catch (_) {}
          }
        }
      }
      const w = d && d.defaultView;
      if (w && !seenWins.has(w) && typeof w.dispatchEvent === "function" && typeof CustomEvent === "function") {
        seenWins.add(w);
        dispatchBothEvents(w);
      }
    }
    if (typeof window !== "undefined" && !seenWins.has(window) && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
      dispatchBothEvents(window);
    }
  } catch (_) {}
  if (!o.skipPersist && effApp) {
    schedulePersistObsidianAtelierCart(effApp);
  }
}

function sharedDataUrlToBytes(dataUrl) {
  const parts = String(dataUrl || "").split(",");
  const b64 = parts[1] || "";
  if (typeof atob !== "function") return new Uint8Array(0);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function readCartImageFromClipboardDetailed(doc) {
  try {
    const nodeReq = getSafeDesktopRequire();
    if (nodeReq) {
      const electron = nodeReq("electron");
      if (electron && electron.clipboard && typeof electron.clipboard.readImage === "function") {
        const img = electron.clipboard.readImage();
        if (img && typeof img.isEmpty === "function" && !img.isEmpty() && typeof img.toDataURL === "function") {
          const url = img.toDataURL();
          if (url && isValidRasterDataUrl(url)) return { dataUrl: url, reason: "ok" };
        }
      }
    }
  } catch (_) {}
  try {
    const win = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);
    const nav = (win && win.navigator) || (typeof navigator !== "undefined" ? navigator : null);
    if (!nav || !nav.clipboard || typeof nav.clipboard.read !== "function" || typeof FileReader !== "function") {
      return { dataUrl: "", reason: "unsupported" };
    }
    const clipItems = await nav.clipboard.read();
    for (const ci of Array.from(clipItems || [])) {
      const imgType = (ci && Array.isArray(ci.types) ? ci.types : []).find((t) =>
        SHARED_ALLOWED_RASTER_MIMES.has(String(t || "").toLowerCase())
      );
      if (imgType && typeof ci.getType === "function") {
        const blob = await ci.getType(imgType);
        if (blob) {
          if (typeof blob.size === "number" && blob.size > SHARED_MAX_CART_FILE_BYTES) {
            return { dataUrl: "", reason: "too-large" };
          }
          const url = await new Promise((resolve) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result || ""));
            r.onerror = () => resolve("");
            r.readAsDataURL(blob);
          });
          if (url && isValidRasterDataUrl(url)) return { dataUrl: url, reason: "ok" };
        }
      }
    }
    return { dataUrl: "", reason: "empty" };
  } catch (err) {
    const name = String((err && err.name) || "");
    if (name === "NotAllowedError" || name === "SecurityError") {
      return { dataUrl: "", reason: "denied" };
    }
    return { dataUrl: "", reason: "empty" };
  }
}

async function readCartImageFromClipboard(doc) {
  const res = await readCartImageFromClipboardDetailed(doc);
  return res.dataUrl || "";
}

function collectSensitiveDomHintRects(doc) {
  try {
    if (!doc || typeof doc.querySelectorAll !== "function") return [];
    const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
    const vw = Math.max(1, (win && win.innerWidth) || (doc.documentElement && doc.documentElement.clientWidth) || 0);
    const vh = Math.max(1, (win && win.innerHeight) || (doc.documentElement && doc.documentElement.clientHeight) || 0);
    if (vw < 40 || vh < 40) return [];
    const selectors = [
      ".inline-title",
      ".nav-file-title-content",
      ".nav-folder-title-content",
      "input:not([type='checkbox']):not([type='radio']):not([type='range']):not([type='file']):not([type='hidden'])",
      "textarea",
      ".aa-uhead-byline",
      ".tzs-td-title",
      ".tzs-td-citekey",
      ".tzs-td-authors",
      ".tzs-sent-item-title",
      ".tzs-sent-console-val",
      ".tzs-sent-lamp-val",
      ".tpt-brow-title",
      ".tpt-brow-sub",
      ".tpt-obj-chip-name",
      ".tpt-cat-pill",
      ".tpt-radar-doc-title",
      ".tpt-radar-micro-quote",
      ".qs-tri-citekey",
      ".qs-tri-doc-title",
      ".qs-split-row .qs-muted",
      ".qs-inspector-bar-lbl",
      ".tct-tt-node-label",
      ".tct-tt-item-tag",
      ".cpa-cite",
      ".cpa-source",
      ".cpa-detail",
      ".el-pkg-file",
      ".vfs-vault-path",
      ".ao-composer-target",
      ".cm-content .cm-line",
      ".markdown-preview-view p",
      ".aa-chron-study-input",
    ].join(", ");
    const out = [];
    const nodes = doc.querySelectorAll(selectors);
    for (let i = 0; i < nodes.length && out.length < 28; i++) {
      const n = nodes[i];
      if (!n || typeof n.getBoundingClientRect !== "function") continue;
      if (typeof n.closest === "function" && n.closest(".aa-cart-drawer-backdrop, .ao-doctor-modal")) continue;
      const b = n.getBoundingClientRect();
      if (!b || b.width < 18 || b.height < 8) continue;
      if (b.bottom <= 0 || b.right <= 0 || b.top >= vh || b.left >= vw) continue;
      const x0 = Math.max(0, b.left) / vw;
      const y0 = Math.max(0, b.top) / vh;
      const x1 = Math.min(vw, b.right) / vw;
      const y1 = Math.min(vh, b.bottom) / vh;
      const w = x1 - x0;
      const h = y1 - y0;
      if (w >= 0.02 && h >= 0.008 && !(w > 0.94 && h > 0.5)) {
        out.push({ x: x0, y: y0, w, h, kind: "dom-data" });
      }
    }
    return out;
  } catch (_) {
    return [];
  }
}

async function copyCartPngToClipboard(dataUrl, doc) {
  try {
    const nodeReq = getSafeDesktopRequire();
    if (nodeReq) {
      const electron = nodeReq("electron");
      if (electron && electron.clipboard && electron.nativeImage && typeof electron.clipboard.writeImage === "function") {
        const img = electron.nativeImage.createFromDataURL(dataUrl);
        if (!img.isEmpty()) {
          electron.clipboard.writeImage(img);
          return true;
        }
      }
    }
  } catch (_) {}
  try {
    const win = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);
    const nav = (win && win.navigator) || (typeof navigator !== "undefined" ? navigator : null);
    const ClipItem = (win && win.ClipboardItem) || (typeof ClipboardItem === "function" ? ClipboardItem : null);
    if (nav && nav.clipboard && typeof nav.clipboard.write === "function" && typeof ClipItem === "function") {
      const bytes = sharedDataUrlToBytes(dataUrl);
      const blob = new Blob([bytes], { type: "image/png" });
      await nav.clipboard.write([new ClipItem({ "image/png": blob })]);
      return true;
    }
  } catch (_) {}
  return false;
}

function scrubTextualCartBytes(rawBytes, filename, scrubIrbFn) {
  if (!(rawBytes instanceof Uint8Array)) return rawBytes;
  if (!/\.(md|txt|json|log|csv|svg)$/i.test(String(filename || ""))) return rawBytes;
  if (typeof TextDecoder !== "function" || typeof TextEncoder !== "function") return rawBytes;
  const txt = new TextDecoder("utf-8", { fatal: false }).decode(rawBytes);
  let out = scrubFallbackText(txt);
  if (typeof scrubIrbFn === "function") {
    out = String(scrubIrbFn(out));
  } else {
    try {
      const g = typeof window !== "undefined" ? window : globalThis;
      const reg = g && g.__researcherSuiteRegistry;
      if (reg && typeof reg.scrubIrbText === "function") {
        const res = reg.scrubIrbText(out);
        if (typeof res === "string") out = res;
        else if (res && typeof res.text === "string") out = res.text;
      }
    } catch (_) {}
  }
  return new TextEncoder().encode(out);
}

function downloadCartItemToBrowser(doc, item, opts) {
  try {
    const o = opts && typeof opts === "object" ? opts : {};
    const targetDoc = (doc && doc.body) ? doc : (typeof document !== "undefined" ? document : null);
    if (!targetDoc || !targetDoc.body || !item) return false;
    const win = targetDoc.defaultView || (typeof window !== "undefined" ? window : null);
    const UrlApi = (win && win.URL) || (typeof URL !== "undefined" ? URL : null);
    const filename = String(item.filename || "redacted-capture.png").replace(/[^a-zA-Z0-9._-]/g, "_");
    let href = "";
    let revoke = false;
    if (item.isImage && (item.redactedDataUrl || item.origDataUrl)) {
      const dataUrl = item.redactedDataUrl || item.origDataUrl;
      if (UrlApi && typeof UrlApi.createObjectURL === "function") {
        const blob = new Blob([sharedDataUrlToBytes(dataUrl)], { type: "image/png" });
        href = UrlApi.createObjectURL(blob);
        revoke = true;
      } else {
        href = dataUrl;
      }
    } else if (item.rawBytes instanceof Uint8Array && UrlApi && typeof UrlApi.createObjectURL === "function") {
      if (containsIrbShieldSchemaText(item.rawBytes)) return false;
      const outBytes = o.alreadyScrubbed ? item.rawBytes : scrubTextualCartBytes(item.rawBytes, filename, o.scrubIrbText);
      const blob = new Blob([outBytes], { type: item.mimeType || "application/octet-stream" });
      href = UrlApi.createObjectURL(blob);
      revoke = true;
    } else {
      return false;
    }
    const a = targetDoc.createElement("a");
    a.setAttribute("href", href);
    a.setAttribute("download", filename);
    a.className = "aa-hidden";
    targetDoc.body.appendChild(a);
    a.click();
    a.remove();
    if (revoke && UrlApi && typeof UrlApi.revokeObjectURL === "function") {
      setTimeout(() => {
        try { UrlApi.revokeObjectURL(href); } catch (_) {}
      }, 1500);
    }
    return true;
  } catch (_) {
    return false;
  }
}

function buildCartThumbDataUrl(img, rects, doc) {
  try {
    const d = doc || (typeof document !== "undefined" ? document : null);
    if (!d || !img || !img.complete) return "";
    const nw = img.naturalWidth || img.width || 0;
    const nh = img.naturalHeight || img.height || 0;
    if (nw <= 0 || nh <= 0) return "";
    const maxDim = 320;
    const sc = Math.min(1, maxDim / Math.max(nw, nh));
    const tw = Math.max(1, Math.round(nw * sc));
    const th = Math.max(1, Math.round(nh * sc));
    const c = d.createElement("canvas");
    c.width = tw;
    c.height = th;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, tw, th);
    if (Array.isArray(rects) && rects.length) {
      ctx.fillStyle = "#090b10";
      for (const r of rects) {
        ctx.fillRect(r.x * tw, r.y * th, r.w * tw, r.h * th);
      }
    }
    const out = c.toDataURL("image/png");
    c.width = 0;
    c.height = 0;
    return out;
  } catch (_) {
    return "";
  }
}

async function bakeRedactedDataUrl(origDataUrl, rects, doc, preloadedImg) {
  const snapRects = Array.isArray(rects) ? rects.slice() : [];
  if (!snapRects.length) return origDataUrl;
  const d = doc || (typeof document !== "undefined" ? document : null);
  if (!d) return origDataUrl;
  const renderFromImg = (img) => {
    try {
      const c = d.createElement("canvas");
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      ctx.fillStyle = "#090b10";
      for (const r of snapRects) {
        ctx.fillRect(r.x * c.width, r.y * c.height, r.w * c.width, r.h * c.height);
      }
      const out = c.toDataURL("image/png");
      c.width = 0;
      c.height = 0;
      return out;
    } catch (_) {
      return origDataUrl;
    }
  };
  if (preloadedImg && preloadedImg.complete && (preloadedImg.naturalWidth || preloadedImg.width)) {
    return renderFromImg(preloadedImg);
  }
  if (typeof Image !== "function") return origDataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(renderFromImg(img));
    img.onerror = () => resolve(origDataUrl);
    img.src = origDataUrl;
  });
}

async function triggerSuiteWideBlurredSnap(app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const doc = (o.targetDoc && o.targetDoc.body) ? o.targetDoc : getDoc(o.sourceEl);
  const store = getObsidianCaptureCartStore(app);
  if (store.items.length >= SHARED_MAX_CART_ITEMS) {
    showWindowAwareNotice(doc, `Capture Cart is full (${SHARED_MAX_CART_ITEMS} items max). Remove an item or clear the cart first.`);
    return null;
  }

  // Dismiss any open workspace menu / floating dock and temporarily hide Cart/Doctor/Offline overlays
  const hiddenOverlays = [];
  try {
    dismissActiveWorkspaceMenu(doc);
    if (doc && typeof doc.querySelectorAll === "function") {
      doc.querySelectorAll(".aa-cart-drawer-backdrop, .aa-cart-lightbox-backdrop, .ao-doctor-modal, .aa-offline-issue-modal").forEach((el) => {
        const host =
          el.classList && (el.classList.contains("ao-doctor-modal") || el.classList.contains("aa-offline-issue-modal"))
            ? (typeof el.closest === "function" ? el.closest(".modal-container") || el : el)
            : el;
        if (host && host.style && host.style.visibility !== "hidden") {
          hiddenOverlays.push([host, host.style.visibility]);
          host.style.visibility = "hidden";
        }
      });
    }

    const smartHintRects = collectSensitiveDomHintRects(doc);

    // Prefer Atelier Organon's full 100+ selector Privacy Blur Veil + DSLR Shutter when installed
    const g = typeof window !== "undefined" ? window : globalThis;
    const reg = g && g.__researcherSuiteRegistry;
    const orgReg = reg && typeof reg.getPlugin === "function" ? reg.getPlugin("atelier-organon") : null;
    const orgPlug = app && app.plugins && app.plugins.plugins && app.plugins.plugins["atelier-organon"];
    if (orgReg && typeof orgReg.captureBlurredSnapshot === "function") {
      const entry = await orgReg.captureBlurredSnapshot(Object.assign({}, o, { targetDoc: doc }));
      if (entry) {
        store.lastActiveCompartment = "snaps";
        if ((!Array.isArray(entry.smartHintRects) || !entry.smartHintRects.length) && smartHintRects.length) {
          entry.smartHintRects = smartHintRects;
        }
      }
      notifyCaptureCartChanged(app);
      return entry;
    }
    if (orgPlug && typeof orgPlug.captureBlurredSnapshot === "function") {
      const entry = await orgPlug.captureBlurredSnapshot(Object.assign({}, o, { targetDoc: doc }));
      if (entry) {
        store.lastActiveCompartment = "snaps";
        if ((!Array.isArray(entry.smartHintRects) || !entry.smartHintRects.length) && smartHintRects.length) {
          entry.smartHintRects = smartHintRects;
        }
      }
      notifyCaptureCartChanged(app);
      return entry;
    }

    // Standalone Desktop Electron fallback when Atelier Organon is not enabled
    const nodeReq = getSafeDesktopRequire();
    if (!nodeReq || !doc || !doc.body) {
      showWindowAwareNotice(doc, "Install or enable Atelier Organon (or use Attach File) to capture blurred UI screenshots on this device.");
      return null;
    }
    let remote = null;
    try {
      const elMod = nodeReq("electron");
      if (elMod && elMod.remote) remote = elMod.remote;
    } catch (_) {}
    if (!remote) {
      try { remote = nodeReq("@electron/remote"); } catch (_) {}
    }
    const mainWin = remote && typeof remote.getCurrentWindow === "function" ? remote.getCurrentWindow() : null;
    let targetWin = null;
    const isMainDoc = typeof document !== "undefined" && doc === document;
    if (isMainDoc && mainWin) {
      targetWin = mainWin;
    } else if (remote && remote.BrowserWindow && typeof remote.BrowserWindow.getAllWindows === "function") {
      const allWins = (remote.BrowserWindow.getAllWindows() || []).filter((w) => {
        if (!mainWin) return true;
        try { return w.id !== mainWin.id; } catch (_) { return w !== mainWin; }
      });
      const docTitle = String((doc && doc.title) || "").trim();
      targetWin = allWins.find((w) => {
        try { return typeof w.isFocused === "function" && w.isFocused(); } catch (_) { return false; }
      }) || null;
      if (!targetWin && docTitle) {
        targetWin = allWins.find((w) => {
          try { return typeof w.getTitle === "function" && w.getTitle() === docTitle; } catch (_) { return false; }
        }) || null;
      }
      if (!targetWin && typeof remote.BrowserWindow.getFocusedWindow === "function") {
        const focused = remote.BrowserWindow.getFocusedWindow();
        if (focused && (!mainWin || focused.id !== mainWin.id)) targetWin = focused;
      }
      if (!targetWin && allWins.length === 1) targetWin = allWins[0];
    }
    const win = targetWin || mainWin;
    if (!win || typeof win.capturePage !== "function") {
      showWindowAwareNotice(doc, "Screen capture unavailable — use Attach File(s) inside the Capture Cart.");
      return null;
    }

    const openDocs = collectWorkspaceOpenDocs(app, doc);
    const veiledBodies = openDocs.map((d) => d && d.body).filter((b) => Boolean(b && b.classList));
    let dataUrl = "";
    let natSize = { width: 0, height: 0 };
    try {
      for (const b of veiledBodies) {
        b.classList.add("ao-privacy-veil-active");
      }
      await new Promise((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearTimeout(guardTimer);
          resolve();
        };
        const guardTimer = setTimeout(finish, 350);
        rafInWin(doc, () => rafInWin(doc, finish));
      });
      await new Promise((r) => scheduleInWin(doc, r, 85));
      const nativeImg = await win.capturePage();
      if (nativeImg && typeof nativeImg.getSize === "function") {
        const sz = nativeImg.getSize();
        if (sz) natSize = { width: Number(sz.width) || 0, height: Number(sz.height) || 0 };
      }
      if (nativeImg && typeof nativeImg.toDataURL === "function") dataUrl = nativeImg.toDataURL();
    } finally {
      for (const b of veiledBodies) {
        try { b.classList.remove("ao-privacy-veil-active"); } catch (_) {}
      }
    }
    if (!dataUrl || !dataUrl.startsWith("data:image/")) return null;
    const comp = pipeCore.resolveComponentVisualSpec(o.sourcePluginId || "atelier-organon", "dark");
    const idx = store.items.length + 1;
    const slug = String(comp.id || "aporia").replace(/[^a-z0-9_-]/gi, "-").toLowerCase();
    const entry = {
      id: "cap-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      filename: `${String(idx).padStart(2, "0")}_${slug}.png`,
      sourcePluginId: comp.id,
      sourcePluginName: o.sourcePluginName || comp.name,
      activeTab: String(o.activeTab || ""),
      caption: "",
      isImage: true,
      redacted: true,
      blurVeilApplied: true,
      rects: [],
      smartHintRects,
      naturalWidth: natSize.width,
      naturalHeight: natSize.height,
      origDataUrl: dataUrl,
      redactedDataUrl: dataUrl,
      mimeType: "image/png",
    };
    store.items.push(entry);
    store.lastActiveCompartment = "snaps";
    notifyCaptureCartChanged(app);
    showWindowAwareNotice(doc, `📸 Added privacy-blurred screenshot #${store.items.length} (${entry.filename}) to Capture Cart.`);
    return entry;
  } finally {
    for (const [host, prevVis] of hiddenOverlays) {
      try { host.style.visibility = prevVis; } catch (_) {}
    }
  }
}

function renderTrueRatioBlackoutCanvas(doc, host, cartItem, onRedacted, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const d = doc || (host && host.ownerDocument) || (typeof document !== "undefined" ? document : null);
  const win = (d && d.defaultView) || (typeof window !== "undefined" ? window : null);

  const panel = host.createDiv({ cls: "aa-cart-redactor" });
  const rHead = panel.createDiv({ cls: "aa-cart-redactor-head" });
  const titleSpan = rHead.createSpan({ cls: "aa-cart-redactor-title", text: `⬛ Blackout Brush · ${cartItem.filename}` });
  const rActs = rHead.createDiv({ cls: "aa-cart-redactor-acts" });

  const smartBtn = rActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn is-smart", text: "✨ Smart Black-out ($0 Local)" });
  smartBtn.setAttribute("aria-label", "Scan image locally ($0.00, 0 pixels sent off-device) for text, data rows & sensitive fields and place starting blackout bars — always review manually");
  const peekBtn = rActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "👁 Peek" });
  peekBtn.setAttribute("aria-label", "Hold (or hold B key) to temporarily peek beneath blackout bars without altering the redacted PNG");
  const removeModeBtn = rActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "🗑️ Remove" });
  removeModeBtn.setAttribute("aria-label", "Tap-to-remove bar mode for touchscreens (click/tap any blackout bar to delete it)");
  const undoBtn = rActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "Undo Bar" });
  const clearBtn = rActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "Clear Bars" });
  const doneBtn = rActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn is-primary", text: "Done" });

  const zoomBar = panel.createDiv({ cls: "aa-cart-zoom-bar" });
  const zoomLeft = zoomBar.createDiv({ cls: "aa-cart-zoom-controls" });
  const zoomOutBtn = zoomLeft.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-cart-zoom-btn", text: "−" });
  zoomOutBtn.setAttribute("aria-label", "Zoom out (- key or mouse wheel down)");
  const zoomReadoutBtn = zoomLeft.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-cart-zoom-readout", text: "100%" });
  zoomReadoutBtn.setAttribute("aria-label", "Current zoom level — click to reset to Fit");
  const zoomInBtn = zoomLeft.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-cart-zoom-btn", text: "+" });
  zoomInBtn.setAttribute("aria-label", "Zoom in (+ key or mouse wheel up)");
  const zoomFitBtn = zoomLeft.createEl("button", { type: "button", cls: "aa-cart-mini-btn is-active", text: "Fit" });
  zoomFitBtn.setAttribute("aria-label", "Fit image inside editor window (0 key)");
  const zoomNativeBtn = zoomLeft.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "1:1" });
  zoomNativeBtn.setAttribute("aria-label", "Zoom to 1:1 native pixel resolution");
  zoomBar.createSpan({
    cls: "aa-cart-zoom-hint",
    text: "100% local scan — review & adjust starting bars before sharing · Wheel zoom · Space+drag pan · Right-click bar to remove",
  });

  const stage = panel.createDiv({ cls: "aa-cart-canvas-stage" });
  stage.setAttribute("tabindex", "0");
  stage.setAttribute("aria-label", "Interactive blackout redaction canvas — drag to add blackout bars, mouse wheel or +/- keys to zoom");
  const canvas = stage.createEl("canvas", { cls: "aa-cart-canvas" });
  const ctx = canvas.getContext("2d");

  const resizeHandle = panel.createDiv({
    cls: "aa-cart-stage-resizer",
    text: "⇕ Drag to resize Edit Image window",
  });
  resizeHandle.setAttribute("aria-label", "Drag vertically to make the Edit Image window taller or shorter");

  const img = new Image();
  let natW = 640;
  let natH = 360;
  let fitScale = 1;
  let zoomFactor = 1; // Multiplier relative to fitScale (1 === Fit)
  let isFitMode = true;
  let isNativeOneToOne = false;
  let dispW = 360;
  let dispH = 240;

  let dragging = false;
  let panning = false;
  let spaceHeld = false;
  let peekHeld = false;
  let removeBarMode = false;
  let activePointerId = null;
  let lastPointerDownTs = 0;
  let bakeSeq = 0;
  let panStartX = 0, panStartY = 0, panScrollL = 0, panScrollT = 0;
  let sx = 0, sy = 0, cx = 0, cy = 0;
  const activeCleanups = new Set();
  const runActiveCleanups = () => {
    for (const fn of Array.from(activeCleanups)) {
      activeCleanups.delete(fn);
      try { fn(); } catch (_) {}
    }
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const setBtnActive = (btn, active) => {
    if (!btn || !btn.classList) return;
    if (active && typeof btn.classList.add === "function") btn.classList.add("is-active");
    else if (!active && typeof btn.classList.remove === "function") btn.classList.remove("is-active");
  };

  const updateTitleMeta = () => {
    const barCount = Array.isArray(cartItem.rects) ? cartItem.rects.length : 0;
    titleSpan.textContent = `⬛ Blackout · ${natW}×${natH}px${barCount > 0 ? ` · ${barCount} bar${barCount === 1 ? "" : "s"}` : ""}`;
  };

  const redraw = () => {
    if (!img.complete || !canvas.width || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (peekHeld) {
      ctx.fillStyle = "rgba(16, 185, 129, 0.28)";
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = Math.max(1.2, (canvas.width / Math.max(1, dispW)) * 1.5);
      for (const r of (cartItem.rects || [])) {
        const bx = r.x * canvas.width;
        const by = r.y * canvas.height;
        const bw = r.w * canvas.width;
        const bh = r.h * canvas.height;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);
      }
    } else {
      ctx.fillStyle = "#090b10";
      for (const r of (cartItem.rects || [])) {
        ctx.fillRect(r.x * canvas.width, r.y * canvas.height, r.w * canvas.width, r.h * canvas.height);
      }
    }
    if (dragging) {
      ctx.fillStyle = "rgba(9, 11, 16, 0.74)";
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = Math.max(1.5, (canvas.width / Math.max(1, dispW)) * 2);
      const rx = Math.min(sx, cx);
      const ry = Math.min(sy, cy);
      const rw = Math.abs(cx - sx);
      const rh = Math.abs(cy - sy);
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
    }
  };

  const getMaxZoomFactor = () => Math.max(5, 1 / Math.max(0.05, fitScale));

  const applyZoomLayout = (anchorClientX, anchorClientY) => {
    if (!img.complete) return;
    const stageRect = typeof stage.getBoundingClientRect === "function" ? stage.getBoundingClientRect() : null;
    const stageW = Math.max(220, ((stageRect && stageRect.width) || stage.clientWidth || (o.wideDefault ? 700 : 390)) - 16);
    const stageH = Math.max(160, ((stageRect && stageRect.height) || stage.clientHeight || Number(cartItem._stageHeightPx) || 340) - 16);
    fitScale = Math.min(1, stageW / Math.max(1, natW), stageH / Math.max(1, natH));
    if (fitScale <= 0 || !Number.isFinite(fitScale)) fitScale = 1;

    const prevDispW = dispW || Math.round(natW * fitScale);
    const prevDispH = dispH || Math.round(natH * fitScale);
    let relX = 0.5;
    let relY = 0.5;
    let localX = stageW / 2;
    let localY = stageH / 2;
    if (stageRect && typeof anchorClientX === "number" && typeof anchorClientY === "number") {
      localX = clamp(anchorClientX - stageRect.left, 0, stageRect.width || stageW);
      localY = clamp(anchorClientY - stageRect.top, 0, stageRect.height || stageH);
      relX = clamp(((stage.scrollLeft || 0) + localX) / Math.max(1, prevDispW), 0, 1);
      relY = clamp(((stage.scrollTop || 0) + localY) / Math.max(1, prevDispH), 0, 1);
    } else if (prevDispW > 0 && prevDispH > 0) {
      relX = clamp(((stage.scrollLeft || 0) + stageW / 2) / prevDispW, 0, 1);
      relY = clamp(((stage.scrollTop || 0) + stageH / 2) / prevDispH, 0, 1);
    }

    let viewScale = fitScale;
    if (isNativeOneToOne) {
      viewScale = 1;
      zoomFactor = 1 / Math.max(0.05, fitScale);
    } else if (!isFitMode) {
      zoomFactor = clamp(zoomFactor, 0.25, getMaxZoomFactor());
      viewScale = fitScale * zoomFactor;
    } else {
      zoomFactor = 1;
      viewScale = fitScale;
    }

    // Scale uniformly to preserve true aspect ratio even on extreme portrait/panoramic strips
    const minUniformScale = Math.min(1, 24 / Math.max(1, Math.min(natW, natH)));
    const safeScale = Math.max(viewScale, minUniformScale * 0.25);
    dispW = Math.max(24, Math.round(natW * safeScale));
    dispH = Math.max(24, Math.round(natH * safeScale));
    const dpr = Math.min(2, Math.max(1, (win && win.devicePixelRatio) || 1));
    const maxBuf = 3200;
    const bufRatio = Math.min(dpr, maxBuf / Math.max(dispW, dispH, 1));
    canvas.width = Math.max(24, Math.round(dispW * bufRatio));
    canvas.height = Math.max(24, Math.round(dispH * bufRatio));
    canvas.style.width = `${dispW}px`;
    canvas.style.height = `${dispH}px`;

    const pct = Math.round((viewScale / Math.max(0.01, fitScale)) * 100);
    zoomReadoutBtn.textContent = isNativeOneToOne ? "1:1" : `${pct}%`;
    setBtnActive(zoomFitBtn, isFitMode);
    setBtnActive(zoomNativeBtn, isNativeOneToOne);
    redraw();

    if (!isFitMode && typeof stage.scrollLeft === "number") {
      stage.scrollLeft = Math.max(0, Math.round(relX * dispW - localX));
      stage.scrollTop = Math.max(0, Math.round(relY * dispH - localY));
    }
  };

  const stepZoom = (mult, clientX, clientY) => {
    isFitMode = false;
    isNativeOneToOne = false;
    zoomFactor = clamp(zoomFactor * mult, 0.25, getMaxZoomFactor());
    applyZoomLayout(clientX, clientY);
  };

  const commit = async () => {
    const mySeq = ++bakeSeq;
    const rectsSnap = Array.isArray(cartItem.rects) ? cartItem.rects.map((r) => Object.assign({}, r)) : [];
    updateTitleMeta();
    cartItem.redacted = Boolean(cartItem.blurVeilApplied || rectsSnap.length > 0);
    const baked = await bakeRedactedDataUrl(cartItem.origDataUrl, rectsSnap, d, img);
    if (mySeq !== bakeSeq) return;
    cartItem.redactedDataUrl = baked;
    const thumb = buildCartThumbDataUrl(img, rectsSnap, d);
    if (thumb) cartItem.thumbDataUrl = thumb;
    if (typeof onRedacted === "function") onRedacted("update");
  };

  img.onload = () => {
    natW = Math.max(1, img.naturalWidth || img.width || 640);
    natH = Math.max(1, img.naturalHeight || img.height || 360);
    cartItem.naturalWidth = natW;
    cartItem.naturalHeight = natH;
    if (!cartItem.thumbDataUrl) {
      const th = buildCartThumbDataUrl(img, cartItem.rects || [], d);
      if (th) cartItem.thumbDataUrl = th;
    }
    const defaultStageH = Number(cartItem._stageHeightPx) || Number(o.defaultHeightPx) || (natH > natW ? 420 : 320);
    stage.style.height = `${clamp(defaultStageH, 180, 1200)}px`;
    updateTitleMeta();
    applyZoomLayout();
  };
  img.src = cartItem.origDataUrl;

  const setPeek = (on) => {
    if (peekHeld === on) return;
    peekHeld = on;
    setBtnActive(peekBtn, peekHeld);
    redraw();
  };
  peekBtn.addEventListener("pointerdown", (ev) => { ev.preventDefault(); setPeek(true); });
  peekBtn.addEventListener("pointerup", () => setPeek(false));
  peekBtn.addEventListener("pointerleave", () => setPeek(false));
  peekBtn.addEventListener("pointercancel", () => setPeek(false));
  peekBtn.addEventListener("mousedown", (ev) => { ev.preventDefault(); setPeek(true); });
  peekBtn.addEventListener("mouseup", () => setPeek(false));
  peekBtn.addEventListener("mouseleave", () => setPeek(false));
  peekBtn.addEventListener("blur", () => setPeek(false));

  removeModeBtn.addEventListener("click", () => {
    removeBarMode = !removeBarMode;
    setBtnActive(removeModeBtn, removeBarMode);
    canvas.style.cursor = removeBarMode ? "pointer" : "";
  });

  zoomInBtn.addEventListener("click", () => stepZoom(1.25));
  zoomOutBtn.addEventListener("click", () => stepZoom(0.8));
  zoomReadoutBtn.addEventListener("click", () => {
    isFitMode = true;
    isNativeOneToOne = false;
    zoomFactor = 1;
    applyZoomLayout();
  });
  zoomFitBtn.addEventListener("click", () => {
    isFitMode = true;
    isNativeOneToOne = false;
    zoomFactor = 1;
    applyZoomLayout();
  });
  zoomNativeBtn.addEventListener("click", () => {
    isFitMode = false;
    isNativeOneToOne = true;
    applyZoomLayout();
  });

  stage.addEventListener(
    "wheel",
    (ev) => {
      if (!img.complete) return;
      ev.preventDefault();
      ev.stopPropagation();
      const factor = ev.deltaY < 0 ? 1.18 : 1 / 1.18;
      stepZoom(factor, ev.clientX, ev.clientY);
    },
    { passive: false }
  );

  stage.addEventListener("keydown", (ev) => {
    if (ev.key === " ") {
      spaceHeld = true;
      if (stage.classList && typeof stage.classList.add === "function") stage.classList.add("is-pan-ready");
      ev.preventDefault();
      return;
    }
    if (String(ev.key || "").toLowerCase() === "b" && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      ev.preventDefault();
      setPeek(true);
      return;
    }
    if (ev.key === "+" || ev.key === "=") {
      ev.preventDefault();
      ev.stopPropagation();
      stepZoom(1.25);
    } else if (ev.key === "-" || ev.key === "_") {
      ev.preventDefault();
      ev.stopPropagation();
      stepZoom(0.8);
    } else if (ev.key === "0") {
      ev.preventDefault();
      ev.stopPropagation();
      isFitMode = true;
      isNativeOneToOne = false;
      zoomFactor = 1;
      applyZoomLayout();
    } else if ((ev.ctrlKey || ev.metaKey) && String(ev.key || "").toLowerCase() === "z") {
      if (cartItem.rects && cartItem.rects.length) {
        ev.preventDefault();
        ev.stopPropagation();
        cartItem.rects.pop();
        redraw();
        void commit();
      }
    }
  });
  stage.addEventListener("keyup", (ev) => {
    if (ev.key === " ") {
      spaceHeld = false;
      if (stage.classList && typeof stage.classList.remove === "function") stage.classList.remove("is-pan-ready");
    } else if (String(ev.key || "").toLowerCase() === "b") {
      setPeek(false);
    }
  });
  stage.addEventListener("blur", () => {
    spaceHeld = false;
    setPeek(false);
    if (stage.classList && typeof stage.classList.remove === "function") stage.classList.remove("is-pan-ready");
  });

  // Draggable vertical resize splitter for the Edit Image stage (PointerEvent + MouseEvent + blur/cancel cleanup)
  let stageDragActive = false;
  const startStageResize = (ev) => {
    if (stageDragActive) return;
    stageDragActive = true;
    ev.preventDefault();
    ev.stopPropagation();
    const startY = ev.clientY;
    const startH = (stage.getBoundingClientRect && stage.getBoundingClientRect().height) || parseInt(stage.style.height, 10) || 340;
    const ptrId = typeof ev.pointerId === "number" ? ev.pointerId : null;
    if (ptrId != null && typeof resizeHandle.setPointerCapture === "function") {
      try { resizeHandle.setPointerCapture(ptrId); } catch (_) {}
    }
    const onMove = (mv) => {
      if (!stageDragActive) return;
      const nextH = clamp(Math.round(startH + (mv.clientY - startY)), 180, 1200);
      cartItem._stageHeightPx = nextH;
      stage.style.height = `${nextH}px`;
      if (isFitMode) applyZoomLayout();
    };
    const onUp = () => {
      stageDragActive = false;
      activeCleanups.delete(onUp);
      if (ptrId != null && typeof resizeHandle.releasePointerCapture === "function") {
        try { resizeHandle.releasePointerCapture(ptrId); } catch (_) {}
      }
      if (win) {
        win.removeEventListener("pointermove", onMove, true);
        win.removeEventListener("pointerup", onUp, true);
        win.removeEventListener("pointercancel", onUp, true);
        win.removeEventListener("mousemove", onMove, true);
        win.removeEventListener("mouseup", onUp, true);
        win.removeEventListener("blur", onUp, true);
      }
    };
    activeCleanups.add(onUp);
    if (typeof o.registerCleanup === "function") o.registerCleanup(onUp);
    if (win) {
      win.addEventListener("pointermove", onMove, true);
      win.addEventListener("pointerup", onUp, true);
      win.addEventListener("pointercancel", onUp, true);
      win.addEventListener("mousemove", onMove, true);
      win.addEventListener("mouseup", onUp, true);
      win.addEventListener("blur", onUp, true);
    }
  };
  resizeHandle.addEventListener("pointerdown", startStageResize);
  resizeHandle.addEventListener("mousedown", startStageResize);

  const pos = (ev) => {
    const pt = (ev && ev.touches && ev.touches[0]) || (ev && ev.changedTouches && ev.changedTouches[0]) || ev;
    const rect = canvas.getBoundingClientRect();
    const bw = rect.width || canvas.width || 1;
    const bh = rect.height || canvas.height || 1;
    return {
      x: clamp(((((pt && pt.clientX) || 0) - rect.left) / bw) * canvas.width, 0, canvas.width),
      y: clamp(((((pt && pt.clientY) || 0) - rect.top) / bh) * canvas.height, 0, canvas.height),
    };
  };

  const removeBarAtPoint = (px, py) => {
    if (!Array.isArray(cartItem.rects) || !cartItem.rects.length || !canvas.width || !canvas.height) return false;
    const nx = px / canvas.width;
    const ny = py / canvas.height;
    for (let i = cartItem.rects.length - 1; i >= 0; i--) {
      const r = cartItem.rects[i];
      if (nx >= r.x && nx <= r.x + r.w && ny >= r.y && ny <= r.y + r.h) {
        cartItem.rects.splice(i, 1);
        redraw();
        void commit();
        return true;
      }
    }
    return false;
  };

  canvas.addEventListener("contextmenu", (ev) => {
    const p = pos(ev);
    if (removeBarAtPoint(p.x, p.y)) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  });

  const beginCanvasGesture = (ev, fromPointer) => {
    try { stage.focus({ preventScroll: true }); } catch (_) {}
    const btn = typeof ev.button === "number" ? ev.button : 0;
    if (btn === 1 || (btn === 0 && spaceHeld)) {
      ev.preventDefault();
      panning = true;
      panStartX = ev.clientX;
      panStartY = ev.clientY;
      panScrollL = stage.scrollLeft || 0;
      panScrollT = stage.scrollTop || 0;
      return;
    }
    if (fromPointer && ev.pointerType === "mouse" && btn !== 0) return;
    if (!fromPointer && btn !== 0) return;
    const p = pos(ev);
    if ((ev.altKey || removeBarMode) && removeBarAtPoint(p.x, p.y)) {
      ev.preventDefault();
      return;
    }
    dragging = true;
    sx = cx = p.x;
    sy = cy = p.y;
    redraw();
  };

  const moveCanvasGesture = (ev) => {
    if (panning) {
      stage.scrollLeft = Math.max(0, panScrollL - (ev.clientX - panStartX));
      stage.scrollTop = Math.max(0, panScrollT - (ev.clientY - panStartY));
      return;
    }
    if (!dragging) return;
    const p = pos(ev);
    cx = p.x;
    cy = p.y;
    redraw();
  };

  const finish = () => {
    if (activePointerId != null && typeof canvas.releasePointerCapture === "function") {
      try { canvas.releasePointerCapture(activePointerId); } catch (_) {}
    }
    activePointerId = null;
    if (panning) {
      panning = false;
      return;
    }
    if (!dragging || !canvas.width || !canvas.height) return;
    dragging = false;
    const rx = clamp(Math.min(sx, cx) / canvas.width, 0, 1);
    const ry = clamp(Math.min(sy, cy) / canvas.height, 0, 1);
    const rw = clamp(Math.abs(cx - sx) / canvas.width, 0, 1 - rx);
    const rh = clamp(Math.abs(cy - sy) / canvas.height, 0, 1 - ry);
    if (rw > 0.008 && rh > 0.008) {
      cartItem.rects = Array.isArray(cartItem.rects) ? cartItem.rects : [];
      cartItem.rects.push({ x: rx, y: ry, w: rw, h: rh });
      void commit();
    }
    redraw();
  };

  const cancelGesture = () => {
    if (activePointerId != null && typeof canvas.releasePointerCapture === "function") {
      try { canvas.releasePointerCapture(activePointerId); } catch (_) {}
    }
    activePointerId = null;
    dragging = false;
    panning = false;
    redraw();
  };

  canvas.addEventListener("pointerdown", (ev) => {
    lastPointerDownTs = Date.now();
    activePointerId = typeof ev.pointerId === "number" ? ev.pointerId : null;
    if (activePointerId != null && typeof canvas.setPointerCapture === "function") {
      try { canvas.setPointerCapture(activePointerId); } catch (_) {}
    }
    if (ev.pointerType !== "mouse") ev.preventDefault();
    beginCanvasGesture(ev, true);
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (activePointerId != null && typeof ev.pointerId === "number" && ev.pointerId !== activePointerId) return;
    if (dragging && ev.pointerType !== "mouse") ev.preventDefault();
    moveCanvasGesture(ev);
  });
  canvas.addEventListener("pointerup", (ev) => {
    if (activePointerId != null && typeof ev.pointerId === "number" && ev.pointerId !== activePointerId) return;
    finish();
  });
  canvas.addEventListener("pointercancel", cancelGesture);

  canvas.addEventListener("mousedown", (ev) => {
    if (Date.now() - lastPointerDownTs < 30 || dragging || panning) return;
    beginCanvasGesture(ev, false);
  });
  canvas.addEventListener("mousemove", (ev) => {
    if (activePointerId != null) return;
    moveCanvasGesture(ev);
  });
  canvas.addEventListener("mouseup", () => {
    if (activePointerId != null) return;
    finish();
  });
  canvas.addEventListener("mouseleave", () => {
    if (activePointerId != null) return;
    finish();
  });
  canvas.addEventListener(
    "touchstart",
    (ev) => {
      if (activePointerId != null || dragging) return;
      ev.preventDefault();
      const p = pos(ev);
      if (removeBarMode && removeBarAtPoint(p.x, p.y)) return;
      dragging = true;
      sx = cx = p.x;
      sy = cy = p.y;
      redraw();
    },
    { passive: false }
  );
  canvas.addEventListener(
    "touchmove",
    (ev) => {
      if (activePointerId != null || !dragging) return;
      ev.preventDefault();
      const p = pos(ev);
      cx = p.x;
      cy = p.y;
      redraw();
    },
    { passive: false }
  );
  canvas.addEventListener("touchend", () => {
    if (activePointerId != null) return;
    finish();
  });
  canvas.addEventListener("touchcancel", cancelGesture);

  smartBtn.addEventListener("click", () => {
    if (!img.complete || !d || typeof pipeCore.detectSmartBlackoutRegions !== "function") return;
    try {
      const scanMax = 420;
      const sc = Math.min(1, scanMax / Math.max(1, natW, natH));
      const sw = Math.max(24, Math.round(natW * sc));
      const sh = Math.max(24, Math.round(natH * sc));
      const off = d.createElement("canvas");
      off.width = sw;
      off.height = sh;
      const octx = off.getContext("2d");
      octx.drawImage(img, 0, 0, sw, sh);
      const imgData = octx.getImageData(0, 0, sw, sh);
      off.width = 0;
      off.height = 0;
      const existing = Array.isArray(cartItem.rects) ? cartItem.rects : [];
      const detected = pipeCore.detectSmartBlackoutRegions(imgData.data, sw, sh, {
        domHintRects: cartItem.smartHintRects || [],
        existingRects: existing,
        maxRegions: 16,
      });
      if (!detected.length) {
        showWindowAwareNotice(d, "✨ Smart Black-out: all detected text/data regions are already covered — drag manually to redact additional areas.");
        return;
      }
      cartItem.rects = existing.concat(detected);
      redraw();
      void commit();
      const capSuffix = detected.capped ? " (capped at 16 — inspect remaining rows manually)" : "";
      showWindowAwareNotice(
        d,
        `✨ Smart Black-out ($0 Local) placed ${detected.length} starting bar${detected.length === 1 ? "" : "s"}${capSuffix} — review & Right-click any bar to remove.`
      );
    } catch (_) {
      showWindowAwareNotice(d, "Could not scan image pixels — drag blackout bars manually.");
    }
  });

  undoBtn.addEventListener("click", () => {
    if (cartItem.rects && cartItem.rects.length) {
      cartItem.rects.pop();
      redraw();
      void commit();
    }
  });
  clearBtn.addEventListener("click", () => {
    cartItem.rects = [];
    redraw();
    void commit();
  });
  doneBtn.addEventListener("click", () => {
    runActiveCleanups();
    if (typeof onRedacted === "function") onRedacted("done");
  });
  return { cleanup: runActiveCleanups };
}

function renumberCartItems(items) {
  if (!Array.isArray(items)) return items;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it || typeof it.filename !== "string") continue;
    const prefix = String(i + 1).padStart(2, "0") + "_";
    it.filename = /^\d{2}_/.test(it.filename) ? it.filename.replace(/^\d{2}_/, prefix) : prefix + it.filename;
  }
  return items;
}

async function autoSmartBlackoutCartItems(items, doc) {
  const list = Array.isArray(items) ? items : [];
  const d = doc || (typeof document !== "undefined" ? document : null);
  if (!list.length || !d || typeof Image !== "function" || typeof pipeCore.detectSmartBlackoutRegions !== "function") {
    return 0;
  }
  let redactedCount = 0;
  for (const it of list) {
    if (!it || !it.isImage || !it.origDataUrl || it.blurVeilApplied) continue;
    if (Array.isArray(it.rects) && it.rects.length > 0) continue;
    if (/\.svg$/i.test(String(it.filename || ""))) continue;
    const img = await new Promise((resolve) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = it.origDataUrl;
    });
    if (!img) continue;
    try {
      const nw = img.naturalWidth || img.width || 0;
      const nh = img.naturalHeight || img.height || 0;
      if (nw <= 0 || nh <= 0) continue;
      const sc = Math.min(1, 420 / Math.max(1, nw, nh));
      const sw = Math.max(24, Math.round(nw * sc));
      const sh = Math.max(24, Math.round(nh * sc));
      const off = d.createElement("canvas");
      off.width = sw;
      off.height = sh;
      const octx = off.getContext("2d");
      octx.drawImage(img, 0, 0, sw, sh);
      const imgData = octx.getImageData(0, 0, sw, sh);
      off.width = 0;
      off.height = 0;
      const detected = pipeCore.detectSmartBlackoutRegions(imgData.data, sw, sh, {
        domHintRects: it.smartHintRects || [],
        existingRects: [],
        maxRegions: 16,
      });
      if (detected && detected.length > 0) {
        it.rects = detected.slice();
        it.redacted = true;
        it.redactedDataUrl = await bakeRedactedDataUrl(it.origDataUrl, it.rects, d, img);
        it.thumbDataUrl = buildCartThumbDataUrl(img, it.rects, d);
        redactedCount++;
      }
    } catch (_) {}
  }
  return redactedCount;
}

function openCartImageLightbox(doc, item) {
  const d = doc || (typeof document !== "undefined" ? document : null);
  const src = item && (item.redactedDataUrl || item.origDataUrl);
  if (!d || !d.body || !src) return null;
  const win = d.defaultView || (typeof window !== "undefined" ? window : null);
  const prev = typeof d.querySelector === "function" ? d.querySelector(".aa-cart-lightbox-backdrop") : null;
  if (prev) {
    if (typeof prev.__aaCloseLightbox === "function") {
      try { prev.__aaCloseLightbox(); } catch (_) {}
    } else if (prev.parentNode) {
      prev.parentNode.removeChild(prev);
    }
  }

  const backdrop = d.body.createDiv
    ? d.body.createDiv({ cls: "aa-cart-lightbox-backdrop" })
    : (() => {
        const el = d.createElement("div");
        el.className = "aa-cart-lightbox-backdrop";
        d.body.appendChild(el);
        return el;
      })();
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", `Inspect 1:1 — ${item.filename || "screenshot"}`);

  const modal = backdrop.createDiv({ cls: "aa-cart-lightbox-modal" });
  const bar = modal.createDiv({ cls: "aa-cart-lightbox-bar" });
  const titleWrap = bar.createDiv({ cls: "aa-cart-lightbox-title-wrap" });
  titleWrap.createSpan({ cls: "aa-cart-lightbox-title", text: `👁️ Inspect Screenshot — ${item.filename || "capture.png"}` });
  const barCnt = Array.isArray(item.rects) ? item.rects.length : 0;
  if (item.blurVeilApplied || barCnt > 0 || item.redacted) {
    titleWrap.createSpan({
      cls: "aa-cart-item-safe",
      text: item.blurVeilApplied
        ? barCnt > 0
          ? `Blurred + ${barCnt} bar${barCnt === 1 ? "" : "s"} ✓`
          : "Blurred ✓"
        : barCnt > 0
        ? `Redacted (${barCnt}) ✓`
        : "Redacted ✓",
    });
  } else {
    titleWrap.createSpan({ cls: "aa-cart-item-safe is-unredacted", text: "⚠️ Unredacted" });
  }

  let isNative = true;
  const acts = bar.createDiv({ cls: "aa-cart-lightbox-acts" });
  const scaleBtn = acts.createEl("button", { type: "button", cls: "aa-cart-mini-btn is-active", text: "1:1 Native" });
  const cpBtn = acts.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📋 Copy PNG" });
  const dlBtn = acts.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "💾 Save PNG" });
  const closeBtn = acts.createEl("button", { type: "button", cls: "aa-cart-drawer-close", text: "×" });

  const stage = modal.createDiv({ cls: "aa-cart-lightbox-stage is-native" });
  stage.createEl("img", {
    cls: "aa-cart-lightbox-img",
    attr: { src, alt: item.filename || "screenshot" },
  });

  scaleBtn.addEventListener("click", () => {
    isNative = !isNative;
    scaleBtn.textContent = isNative ? "1:1 Native" : "Fit Window";
    if (stage.classList) {
      if (isNative) stage.classList.add("is-native");
      else stage.classList.remove("is-native");
    }
  });
  cpBtn.addEventListener("click", async () => {
    const ok = await copyCartPngToClipboard(src, d);
    showWindowAwareNotice(d, ok ? `📸 Copied ${item.filename} — press Ctrl+V on GitHub.` : "Use 💾 Save PNG to download.");
  });
  dlBtn.addEventListener("click", () => {
    const ok = downloadCartItemToBrowser(d, item);
    showWindowAwareNotice(d, ok ? `💾 Downloaded ${item.filename}` : "Could not download file.");
  });

  let closed = false;
  const close = (closeEv) => {
    if (closed) return;
    closed = true;
    if (win && typeof win.removeEventListener === "function") {
      try { win.removeEventListener("keydown", onKey, true); } catch (_) {}
      try { win.removeEventListener("pagehide", close, false); } catch (_) {}
    }
    if (backdrop.__aaCloseLightbox === close) backdrop.__aaCloseLightbox = null;
    if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
  };
  backdrop.__aaCloseLightbox = close;
  const onKey = (ev) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      close();
    }
  };
  if (win && typeof win.addEventListener === "function") {
    win.addEventListener("keydown", onKey, true);
    win.addEventListener("pagehide", close, false);
  }
  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });
  return { close };
}

function openCaptureCartDrawer(app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const doc = (o.targetDoc && o.targetDoc.body) ? o.targetDoc : getDoc(o.sourceEl);
  if (!doc || !doc.body || typeof doc.createElement !== "function") return null;
  dismissActiveWorkspaceMenu(doc);
  const win = doc.defaultView || (typeof window !== "undefined" ? window : null);

  const existing = typeof doc.querySelector === "function" ? doc.querySelector(".aa-cart-drawer-backdrop") : null;
  const hadConnectedExisting = Boolean(existing && existing.isConnected);
  if (existing && typeof existing.__aaCloseDrawer === "function") {
    try { existing.__aaCloseDrawer(); } catch (_) {}
  }
  if (typeof doc.__aaActiveCartDrawerClose === "function") {
    try { doc.__aaActiveCartDrawerClose(); } catch (_) {}
  }
  if (typeof _activeCartDrawerClose === "function") {
    try { _activeCartDrawerClose(); } catch (_) {}
  }
  if (hadConnectedExisting) {
    if (existing.parentNode) existing.parentNode.removeChild(existing);
    if (o.toggle) return null;
  }

  const store = getObsidianCaptureCartStore(app);
  const shareStore = getObsidianShareKitCartStore(app);
  const reqComp = o.initialCompartment || o.compartment;
  let activeCompartment =
    reqComp === "share" || reqComp === "snaps"
      ? reqComp
      : shareStore.items.length > 0 && (store.lastActiveCompartment === "share" || store.items.length === 0)
      ? "share"
      : "snaps";
  let editingId = null;

  const backdrop = doc.body.createDiv
    ? doc.body.createDiv({ cls: "aa-cart-drawer-backdrop" })
    : (() => {
        const d = doc.createElement("div");
        d.className = "aa-cart-drawer-backdrop";
        doc.body.appendChild(d);
        return d;
      })();
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "Organon Workflow Capture Cart");
  if (doc.body && doc.body.classList && typeof doc.body.classList.add === "function") {
    doc.body.classList.add("aa-cart-drawer-open");
  }

  const drawer = backdrop.createDiv({ cls: "aa-cart-drawer" });
  let suppressNextStoreRender = false;
  let wideBtnRef = null;
  const drawerCleanupFns = new Set();
  const flushDrawerCleanups = () => {
    for (const fn of Array.from(drawerCleanupFns)) {
      drawerCleanupFns.delete(fn);
      try { fn(); } catch (_) {}
    }
  };
  const syncWideBtnUi = (clampedPx) => {
    if (!wideBtnRef) return;
    const wide = clampedPx >= 620;
    wideBtnRef.textContent = wide ? "⤡" : "⤢";
    wideBtnRef.setAttribute(
      "aria-label",
      wide ? "Restore compact Capture Cart width" : "Expand Capture Cart width (or drag left edge)"
    );
  };
  const applyDrawerWidth = (px) => {
    if (!px || !drawer || !drawer.style) return;
    const vw = (win && win.innerWidth) || (doc.documentElement && doc.documentElement.clientWidth) || 1200;
    const maxW = Math.max(260, Math.round(vw * 0.94));
    const minW = Math.min(360, maxW);
    const clamped = Math.max(minW, Math.min(maxW, Math.round(px)));
    store.drawerWidthPx = clamped;
    drawer.style.width = `${clamped}px`;
    syncWideBtnUi(clamped);
  };
  if (store.drawerWidthPx) applyDrawerWidth(store.drawerWidthPx);

  const addDataUrlImageToCart = (dataUrl, labelTag) => {
    const items = store.items;
    if (!dataUrl || !isValidRasterDataUrl(dataUrl)) return null;
    if (items.length >= SHARED_MAX_CART_ITEMS) {
      showWindowAwareNotice(doc, `Capture Cart is full (${SHARED_MAX_CART_ITEMS} items max). Remove an item or clear the cart first.`);
      return null;
    }
    const comp = pipeCore.resolveComponentVisualSpec(o.sourcePluginId || "atelier-organon", getTheme(drawer));
    const slug = String(comp.id || "aporia").replace(/[^a-z0-9_-]/gi, "-").toLowerCase();
    const tag = String(labelTag || "clipboard").replace(/[^a-z0-9_-]/gi, "-").toLowerCase();
    const fn = `${String(items.length + 1).padStart(2, "0")}_${slug}_${tag}.png`;
    const entry = {
      id: "cap-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      filename: fn,
      sourcePluginId: comp.id,
      sourcePluginName: o.sourcePluginName || comp.name,
      activeTab: String(o.activeTab || ""),
      caption: "",
      isImage: true,
      redacted: false,
      blurVeilApplied: false,
      rects: [],
      origDataUrl: dataUrl,
      redactedDataUrl: dataUrl,
      mimeType: "image/png",
    };
    items.push(entry);
    editingId = entry.id;
    store.lastActiveCompartment = "snaps";
    activeCompartment = "snaps";
    notifyCaptureCartChanged(app);
    showWindowAwareNotice(doc, `📋 Added screenshot #${items.length} (${fn}) — use ✨ Smart Black-out or drag bars to redact.`);
    return entry;
  };

  const ingestFileListToCart = (fileList, sourceTag) => {
    const items = store.items;
    const files = Array.from(fileList || []);
    let reservedSlots = items.length;
    for (const f of files) {
      const rawName = String((f && f.name) || "");
      const mime = String((f && f.type) || "").toLowerCase();
      if (isBlockedIrbFile(f)) {
        showWindowAwareNotice(doc, `Blocked "${rawName || "file"}" — local IRB pseudonym files are never added to issue carts.`);
        continue;
      }
      if (typeof f.size === "number" && f.size > SHARED_MAX_CART_FILE_BYTES) {
        showWindowAwareNotice(doc, `Skipped "${rawName || "file"}" — exceeds 12 MB attachment limit.`);
        continue;
      }
      const isMimeImage = SHARED_ALLOWED_RASTER_MIMES.has(mime);
      const fallbackName = isMimeImage ? `${sourceTag || "pasted"}.png` : "attachment.png";
      const effName = rawName || fallbackName;
      if (!isMimeImage && !SHARED_ALLOWED_CART_EXT_RE.test(effName)) {
        showWindowAwareNotice(doc, `Skipped "${effName}" — unsupported extension.`);
        continue;
      }
      if (reservedSlots >= SHARED_MAX_CART_ITEMS) {
        showWindowAwareNotice(doc, `Capture Cart limit (${SHARED_MAX_CART_ITEMS}) reached.`);
        break;
      }
      reservedSlots++;
      const slotNum = reservedSlots;
      const isRaster = (isMimeImage || /\.(png|jpe?g|webp|gif)$/i.test(effName)) && !mime.includes("svg") && !/\.svg$/i.test(effName);
      const fn =
        rawName && rawName !== "image.png"
          ? `${String(slotNum).padStart(2, "0")}_${rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 48)}`
          : `${String(slotNum).padStart(2, "0")}_${String(o.sourcePluginId || "capture").replace(/[^a-zA-Z0-9_-]/g, "-")}_${sourceTag || "pasted"}.png`;
      if (isRaster && typeof FileReader === "function") {
        const reader = new FileReader();
        reader.onload = () => {
          if (items.length >= SHARED_MAX_CART_ITEMS) return;
          const url = String(reader.result || "");
          if (!url || !isValidRasterDataUrl(url)) {
            showWindowAwareNotice(doc, `Skipped "${effName}" — invalid or non-raster image header.`);
            return;
          }
          const entry = {
            id: "cap-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
            filename: fn,
            sourcePluginId: o.sourcePluginId || "atelier-organon",
            sourcePluginName: o.sourcePluginName || "Aporia Atelier",
            activeTab: String(o.activeTab || ""),
            caption: "",
            isImage: true,
            redacted: false,
            rects: [],
            origDataUrl: url,
            redactedDataUrl: url,
            mimeType: SHARED_ALLOWED_RASTER_MIMES.has(mime) ? mime : "image/png",
          };
          items.push(entry);
          editingId = entry.id;
          store.lastActiveCompartment = "snaps";
          activeCompartment = "snaps";
          notifyCaptureCartChanged(app);
        };
        reader.readAsDataURL(f);
      } else if (typeof f.arrayBuffer === "function") {
        void f.arrayBuffer().then((buf) => {
          if (items.length >= SHARED_MAX_CART_ITEMS) return;
          const rawBytes = new Uint8Array(buf);
          if (containsIrbShieldSchemaText(rawBytes)) {
            showWindowAwareNotice(doc, `Blocked "${effName}" — contains local IRB pseudonym shield schema data.`);
            return;
          }
          items.push({
            id: "cap-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
            filename: fn,
            sourcePluginId: o.sourcePluginId || "atelier-organon",
            sourcePluginName: o.sourcePluginName || "Aporia Atelier",
            activeTab: String(o.activeTab || ""),
            caption: "",
            isImage: false,
            redacted: false,
            rawBytes,
            mimeType: f.type || "application/octet-stream",
          });
          store.lastActiveCompartment = "snaps";
          activeCompartment = "snaps";
          notifyCaptureCartChanged(app);
        });
      }
    }
  };

  const tryPasteFromClipboardNow = async (pasteZoneEl, fallbackFileInput) => {
    const res = await readCartImageFromClipboardDetailed(doc);
    if (res.dataUrl) {
      addDataUrlImageToCart(res.dataUrl, "clipboard");
      return true;
    }
    if (res.reason === "too-large") {
      showWindowAwareNotice(doc, "Clipboard image exceeds the 12 MB attachment limit.");
      return false;
    }
    const isMob = Boolean(obsidian && obsidian.Platform && obsidian.Platform.isMobileApp);
    if (res.reason === "denied" || res.reason === "unsupported" || isMob) {
      showWindowAwareNotice(doc, "Clipboard image read is restricted here — tap 📎 Attach or 📂 Browse Images… to pick a screenshot from your device.");
      if (fallbackFileInput && typeof fallbackFileInput.click === "function") {
        try { fallbackFileInput.click(); } catch (_) {}
      }
      return false;
    }
    if (fallbackFileInput && typeof fallbackFileInput.click === "function") {
      try { fallbackFileInput.click(); } catch (_) {}
      return false;
    }
    if (pasteZoneEl) {
      try { pasteZoneEl.focus(); } catch (_) {}
      if (pasteZoneEl.classList && typeof pasteZoneEl.classList.add === "function") pasteZoneEl.classList.add("is-armed");
    }
    showWindowAwareNotice(doc, "No image detected on system clipboard — copy a screenshot first, press Ctrl+V / Cmd+V, or click 📂 Browse Images…");
    return false;
  };

  const isEditableInputTarget = (tgt) => {
    if (!tgt || typeof tgt !== "object") return false;
    const tag = String(tgt.tagName || "").toUpperCase();
    if (tag === "TEXTAREA") return true;
    if (tag === "INPUT") {
      const t = String(tgt.type || "text").toLowerCase();
      return !["checkbox", "radio", "range", "file", "button", "submit", "reset", "color", "hidden"].includes(t);
    }
    return Boolean(tgt.isContentEditable);
  };

  const onPaste = (ev) => {
    if (!ev || !ev.clipboardData) return;
    const types = Array.from(ev.clipboardData.types || []);
    // Never hijack typing inside text inputs when rich dual-MIME clipboard carries text/plain
    if (isEditableInputTarget(ev.target) && types.includes("text/plain")) return;
    const files = [];
    const dtItems = ev.clipboardData.items;
    if (dtItems && dtItems.length) {
      for (let i = 0; i < dtItems.length; i++) {
        const it = dtItems[i];
        const iType = String((it && it.type) || "").toLowerCase();
        if (it && (SHARED_ALLOWED_RASTER_MIMES.has(iType) || (it.kind === "file" && !iType.includes("svg")))) {
          const f = typeof it.getAsFile === "function" ? it.getAsFile() : null;
          const fType = String((f && f.type) || "").toLowerCase();
          if (f && (SHARED_ALLOWED_RASTER_MIMES.has(fType) || (!fType.includes("svg") && SHARED_ALLOWED_CART_EXT_RE.test(f.name || "")))) {
            files.push(f);
          }
        }
      }
    }
    if (!files.length && ev.clipboardData.files && ev.clipboardData.files.length) {
      for (let i = 0; i < ev.clipboardData.files.length; i++) {
        const f = ev.clipboardData.files[i];
        const fType = String((f && f.type) || "").toLowerCase();
        if (f && (SHARED_ALLOWED_RASTER_MIMES.has(fType) || (!fType.includes("svg") && SHARED_ALLOWED_CART_EXT_RE.test(f.name || "")))) {
          files.push(f);
        }
      }
    }
    if (files.length) {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      ingestFileListToCart([files[0]], "pasted");
    }
  };

  let drawerScope = null;
  let wsLeafRef = null;
  let chronEnsureFired = false;
  let closed = false;
  const close = (closeEv) => {
    if (closed) return;
    closed = true;
    flushDrawerCleanups();
    store.listeners.delete(onStoreUpdate);
    if (wsLeafRef && app && app.workspace && typeof app.workspace.offref === "function") {
      try { app.workspace.offref(wsLeafRef); } catch (_) {}
      wsLeafRef = null;
    }
    if (drawerScope && app && app.keymap && typeof app.keymap.popScope === "function") {
      try { app.keymap.popScope(drawerScope); } catch (_) {}
      drawerScope = null;
    }
    if (win && typeof win.removeEventListener === "function") {
      try { win.removeEventListener("keydown", onKey, true); } catch (_) {}
      try { win.removeEventListener("paste", onPaste, true); } catch (_) {}
      try { win.removeEventListener("pagehide", close, false); } catch (_) {}
    }
    if (backdrop.__aaCloseDrawer === close) backdrop.__aaCloseDrawer = null;
    if (doc && doc.__aaActiveCartDrawerClose === close) doc.__aaActiveCartDrawerClose = null;
    if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    if (doc && doc.body && doc.body.classList && typeof doc.body.classList.remove === "function") {
      if (!doc.querySelector || !doc.querySelector(".aa-cart-drawer-backdrop")) {
        doc.body.classList.remove("aa-cart-drawer-open");
      }
    }
    if (_activeCartDrawerClose === close) _activeCartDrawerClose = null;
    const isPageHide = Boolean(closeEv && closeEv.type === "pagehide");
    void flushPersistObsidianAtelierCart(app, { isUnload: isPageHide });
  };
  backdrop.__aaCloseDrawer = close;
  if (doc) doc.__aaActiveCartDrawerClose = close;
  _activeCartDrawerClose = close;

  if (Scope && app && app.keymap && typeof app.keymap.pushScope === "function") {
    try {
      drawerScope = new Scope(app.scope);
      drawerScope.register([], "Escape", () => {
        if (doc && typeof doc.querySelector === "function" && doc.querySelector(".aa-cart-lightbox-backdrop, .ao-doc-lightbox-backdrop")) {
          return;
        }
        close();
        return false;
      });
      app.keymap.pushScope(drawerScope);
    } catch (_) {
      drawerScope = null;
    }
  }

  const onKey = (ev) => {
    if (ev.key === "Escape") {
      if (doc && typeof doc.querySelector === "function" && doc.querySelector(".aa-cart-lightbox-backdrop, .ao-doc-lightbox-backdrop")) {
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      close();
    }
  };
  if (win && typeof win.addEventListener === "function") {
    win.addEventListener("keydown", onKey, true);
    win.addEventListener("paste", onPaste, true);
    win.addEventListener("pagehide", close, false);
  }
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });

  const renderDrawer = () => {
    flushDrawerCleanups();
    drawer.empty();
    wideBtnRef = null;
    if (store.drawerWidthPx) applyDrawerWidth(store.drawerWidthPx);
    const theme = getTheme(drawer);
    const items = store.items;

    // Left-edge draggable width resize handle (PointerEvent + MouseEvent + blur/cancel/close cleanup)
    const widthResizer = drawer.createDiv({ cls: "aa-cart-drawer-resizer" });
    widthResizer.setAttribute("aria-label", "Drag left or right to resize Capture Cart width");
    let drawerDragActive = false;
    const startDrawerResize = (ev) => {
      if (drawerDragActive) return;
      drawerDragActive = true;
      ev.preventDefault();
      ev.stopPropagation();
      const startX = ev.clientX;
      const startW = (drawer.getBoundingClientRect && drawer.getBoundingClientRect().width) || store.drawerWidthPx || 440;
      const ptrId = typeof ev.pointerId === "number" ? ev.pointerId : null;
      if (ptrId != null && typeof widthResizer.setPointerCapture === "function") {
        try { widthResizer.setPointerCapture(ptrId); } catch (_) {}
      }
      const onMove = (mv) => {
        if (!drawerDragActive) return;
        applyDrawerWidth(startW + (startX - mv.clientX));
      };
      const onUp = () => {
        drawerDragActive = false;
        drawerCleanupFns.delete(onUp);
        if (ptrId != null && typeof widthResizer.releasePointerCapture === "function") {
          try { widthResizer.releasePointerCapture(ptrId); } catch (_) {}
        }
        if (win) {
          win.removeEventListener("pointermove", onMove, true);
          win.removeEventListener("pointerup", onUp, true);
          win.removeEventListener("pointercancel", onUp, true);
          win.removeEventListener("mousemove", onMove, true);
          win.removeEventListener("mouseup", onUp, true);
          win.removeEventListener("blur", onUp, true);
        }
      };
      drawerCleanupFns.add(onUp);
      if (win) {
        win.addEventListener("pointermove", onMove, true);
        win.addEventListener("pointerup", onUp, true);
        win.addEventListener("pointercancel", onUp, true);
        win.addEventListener("mousemove", onMove, true);
        win.addEventListener("mouseup", onUp, true);
        win.addEventListener("blur", onUp, true);
      }
    };
    widthResizer.addEventListener("pointerdown", startDrawerResize);
    widthResizer.addEventListener("mousedown", startDrawerResize);

    // Header: Hero dynamic Cart SVG + Title + [⤢ Wide] [×]
    const shareItems = shareStore.items;
    const isShareMode = activeCompartment === "share";
    if (drawer.classList) {
      drawer.classList.toggle("is-share-mode", isShareMode);
      drawer.classList.toggle("is-snaps-mode", !isShareMode);
    }
    const head = drawer.createDiv({ cls: `aa-cart-drawer-head ${isShareMode ? "is-share-head" : "is-snaps-head"}` });
    const heroSvg = head.createDiv({ cls: "aa-cart-drawer-hero" });
    appendSafeSvg(
      heroSvg,
      pipeCore.renderCaptureCartSkeuomorphSVG(isShareMode ? shareItems.length : items.length, {
        theme,
        variant: "hero",
        compartment: isShareMode ? "share" : "snaps",
        shareCount: shareItems.length,
        snapCount: items.length,
      })
    );

    const titleCol = head.createDiv({ cls: "aa-cart-drawer-title-col" });
    titleCol.createDiv({
      cls: `aa-cart-drawer-kicker ${isShareMode ? "is-share-kicker" : "is-snaps-kicker"}`,
      text: isShareMode ? "SUITE-WIDE SCHOLARLY DELIVERABLE CART" : "SUITE-WIDE VISUAL DIAGNOSTIC CART",
    });
    titleCol.createDiv({
      cls: "aa-cart-drawer-title",
      text: isShareMode
        ? `Colleague Share Kit (${shareItems.length})`
        : `Diagnostic Snaps (${items.length}/${SHARED_MAX_CART_ITEMS})`,
    });
    titleCol.createDiv({
      cls: "aa-cart-drawer-sub",
      text: isShareMode
        ? "Inspect staged reports, codebooks, graphs & briefs and bundle a local .zip for colleagues or advisors."
        : "Snap blurred UI screens, paste clipboard screenshots (Ctrl+V), redact locally, and send to GitHub.",
    });

    const curWide = (store.drawerWidthPx || 440) >= 620;
    const wideBtn = head.createEl("button", {
      type: "button",
      cls: "aa-cart-drawer-close aa-cart-wide-btn",
      text: curWide ? "⤡" : "⤢",
    });
    wideBtnRef = wideBtn;
    syncWideBtnUi(store.drawerWidthPx || 440);
    wideBtn.addEventListener("click", () => {
      const nowWide = (store.drawerWidthPx || 440) >= 620;
      applyDrawerWidth(nowWide ? 440 : 720);
      renderDrawer();
    });

    const closeBtn = head.createEl("button", { type: "button", cls: "aa-cart-drawer-close", text: "×" });
    closeBtn.setAttribute("aria-label", "Close Atelier Cart drawer (Esc)");
    closeBtn.addEventListener("click", close);

    // 2-Compartment Avionics Master Mode Selector Deck + Flush Egress Telemetry Readout
    const modeWrap = drawer.createDiv({ cls: `aa-cart-mode-wrap ${isShareMode ? "is-share-active" : "is-snaps-active"}` });
    const bezelHead = modeWrap.createDiv({ cls: "aa-cart-mode-bezel-head" });
    bezelHead.createSpan({
      cls: "aa-cart-mode-bezel-kicker",
      text: "CART COMPARTMENT · SELECT 1 OF 2 ISOLATED MODES",
    });
    bezelHead.createSpan({
      cls: `aa-cart-mode-bezel-state ${isShareMode ? "is-share" : "is-snaps"}`,
      text: isShareMode ? "● MODE 1 / 2 ACTIVE" : "● MODE 2 / 2 ACTIVE",
    });

    const modeTabs = modeWrap.createDiv({
      cls: "aa-cart-mode-tabs",
      attr: { role: "tablist" },
    });

    const shareTabBtn = modeTabs.createEl("button", {
      type: "button",
      cls: `aa-cart-mode-tab is-share-tab${isShareMode ? " is-active" : ""}${!isShareMode && shareItems.length > 0 ? " has-waiting" : ""}`,
      attr: { role: "tab", "aria-selected": isShareMode ? "true" : "false" },
    });
    const shareTop = shareTabBtn.createDiv({ cls: "aa-cart-mode-top" });
    const shareKickWrap = shareTop.createSpan({ cls: "aa-cart-mode-kicker-wrap" });
    shareKickWrap.createSpan({ cls: "aa-cart-mode-led" });
    shareKickWrap.createSpan({ cls: "aa-cart-mode-idx", text: "MODE 1 · LOCAL BUNDLE" });
    shareTop.createSpan({ cls: "aa-cart-mode-tab-cnt", text: String(shareItems.length) });
    shareTabBtn.createDiv({ cls: "aa-cart-mode-tab-lbl", text: "🎁 Colleague Share Kit" });
    shareTabBtn.createDiv({ cls: "aa-cart-mode-sub", text: "Research studies, notes & .zip" });
    shareTabBtn.addEventListener("click", () => {
      activeCompartment = "share";
      store.lastActiveCompartment = "share";
      store._userSetCompartment = true;
      schedulePersistObsidianAtelierCart(app, 120);
      renderDrawer();
    });

    const snapsTabBtn = modeTabs.createEl("button", {
      type: "button",
      cls: `aa-cart-mode-tab is-snaps-tab${!isShareMode ? " is-active" : ""}${isShareMode && items.length > 0 ? " has-waiting" : ""}`,
      attr: { role: "tab", "aria-selected": !isShareMode ? "true" : "false" },
    });
    const snapsTop = snapsTabBtn.createDiv({ cls: "aa-cart-mode-top" });
    const snapsKickWrap = snapsTop.createSpan({ cls: "aa-cart-mode-kicker-wrap" });
    snapsKickWrap.createSpan({ cls: "aa-cart-mode-led" });
    snapsKickWrap.createSpan({ cls: "aa-cart-mode-idx", text: "MODE 2 · SUITE DOCTOR" });
    snapsTop.createSpan({ cls: "aa-cart-mode-tab-cnt", text: String(items.length) });
    snapsTabBtn.createDiv({ cls: "aa-cart-mode-tab-lbl", text: "📸 Diagnostic Snaps" });
    snapsTabBtn.createDiv({ cls: "aa-cart-mode-sub", text: "Blurred UI snaps → GitHub" });
    snapsTabBtn.addEventListener("click", () => {
      activeCompartment = "snaps";
      store.lastActiveCompartment = "snaps";
      store._userSetCompartment = true;
      schedulePersistObsidianAtelierCart(app, 120);
      renderDrawer();
    });

    modeWrap.createDiv({
      cls: `aa-cart-egress-banner ${isShareMode ? "is-share" : "is-snaps"}`,
      text: isShareMode
        ? "🔒 LOCAL COLLEAGUE BUNDLE ONLY · NEVER UPLOADED TO GITHUB · IRB SHIELD ACTIVE"
        : "🩺 PUBLIC GITHUB ISSUE SCREENSHOTS · PRIVACY VEIL & BLACKOUT BRUSH ACTIVE",
    });

    if (isShareMode) {
      const shareTrack = drawer.createDiv({ cls: "aa-cart-action-track is-share-track" });
      const activeVaultFile = app && app.workspace && typeof app.workspace.getActiveFile === "function"
        ? app.workspace.getActiveFile()
        : null;
      const normActivePath = activeVaultFile
        ? String(activeVaultFile.path || "").replace(/\\/g, "/").replace(/^\/+/, "").trim()
        : "";
      const activeIrbBlocked = Boolean(
        activeVaultFile &&
        pipeCore &&
        typeof pipeCore.isShareKitBlockedIrbPath === "function" &&
        pipeCore.isShareKitBlockedIrbPath(normActivePath || activeVaultFile.name || "")
      );
      const shortActiveName = activeVaultFile
        ? `${activeVaultFile.name.slice(0, 18)}${activeVaultFile.name.length > 18 ? "…" : ""}`
        : "";
      const isActiveInCart = Boolean(
        normActivePath &&
        !activeIrbBlocked &&
        shareItems.some((it) => it && (it.id === normActivePath || it.path === normActivePath))
      );
      const stageActiveBtn = shareTrack.createEl("button", {
        type: "button",
        cls: `aa-cart-mini-btn aa-share-toggle-btn${isActiveInCart ? " is-loaded-toggle" : ""}`,
        text: activeIrbBlocked
          ? "🛡️ IRB-Blocked Key File"
          : !activeVaultFile
          ? "+ Stage Active Note"
          : isActiveInCart
          ? `✓ Active (${shortActiveName})`
          : `+ Stage Active (${shortActiveName})`,
      });
      stageActiveBtn.disabled = !activeVaultFile || activeIrbBlocked;
      stageActiveBtn.setAttribute("aria-pressed", isActiveInCart ? "true" : "false");
      if (activeIrbBlocked) {
        stageActiveBtn.setAttribute("aria-label", "Local IRB pseudonym/roster key files are strictly blocked from entering the Share Kit");
      } else if (activeVaultFile) {
        stageActiveBtn.setAttribute(
          "aria-label",
          isActiveInCart
            ? `Loaded in Share Kit Cart — click again to unload "${activeVaultFile.name}"`
            : `Click to load "${activeVaultFile.name}" into Colleague Share Kit`
        );
      }
      stageActiveBtn.addEventListener("click", async () => {
        if (!activeVaultFile || activeIrbBlocked || !normActivePath) return;
        if (isActiveInCart) {
          unstageUniversalShareKitAssets(app, [normActivePath]);
          showWindowAwareNotice(doc, `🗑️ Unloaded "${activeVaultFile.name}" from Share Kit.`);
          renderDrawer();
          return;
        }
        await stageUniversalShareKitAssets(app, [activeVaultFile.path], {
          sourceEl: stageActiveBtn,
          targetDoc: doc,
        });
        renderDrawer();
      });

      const shareFileInput = shareTrack.createEl("input", {
        type: "file",
        attr: { multiple: "true", accept: ".md,.txt,.qdc,.qdpx,.svg,.json,.csv,.bib,.tex,.qmd,.typ", style: "display:none;" },
      });
      shareFileInput.addEventListener("change", () => {
        const files = Array.from(shareFileInput.files || []);
        shareFileInput.value = "";
        for (const f of files) {
          if (!f || pipeCore.isShareKitBlockedIrbPath(f.name) || isBlockedIrbFile(f)) {
            showWindowAwareNotice(doc, `🛡️ IRB Shield blocked "${(f && f.name) || "file"}".`);
            continue;
          }
          if (typeof FileReader === "function") {
            const rd = new FileReader();
            rd.onload = () => {
              const txt = String(rd.result || "");
              if (containsIrbShieldSchemaText(txt)) {
                showWindowAwareNotice(doc, `🛡️ IRB Shield blocked "${f.name}" — restricted pseudonym schema detected.`);
                return;
              }
              void stageUniversalShareKitAssets(
                app,
                [{
                  id: "attached:" + f.name,
                  fileName: f.name,
                  title: f.name,
                  content: txt,
                  sizeBytes: f.size || txt.length,
                  sourceLabel: "Attached Deliverable",
                }],
                { targetDoc: doc }
              );
            };
            rd.readAsText(f);
          }
        }
      });
      const attachDelivBtn = shareTrack.createEl("button", {
        type: "button",
        cls: "aa-cart-mini-btn",
        text: "📂 Attach",
      });
      attachDelivBtn.addEventListener("click", () => shareFileInput.click());

      // 1-click Live Chronicle & Qualitative Codebook latched toggle harvesters (Green = Loaded -> Click Again to Unload)
      const chronRt = getObsidianChronicleRuntime(app);
      if (chronRt && !chronEnsureFired && typeof chronRt.ensureLoaded === "function") {
        chronEnsureFired = true;
        void Promise.resolve(chronRt.ensureLoaded())
          .then(() => {
            if (backdrop.isConnected && activeCompartment === "share") renderDrawer();
          })
          .catch(() => {});
      }
      const liveChron = chronRt && typeof chronRt.getDisplayedChronicle === "function"
        ? chronRt.getDisplayedChronicle()
        : null;
      const expectedChronId = liveChron && pipeCore && typeof pipeCore.sanitizeChronicleStudyName === "function"
        ? `chronicle_${pipeCore.sanitizeChronicleStudyName(liveChron.studyName || "Study")}`
        : "";
      const normChronVaultPath = liveChron && liveChron.vaultChroniclePath
        ? String(liveChron.vaultChroniclePath).replace(/\\/g, "/").replace(/^\/+/, "").trim()
        : "";
      const activeStudyId = liveChron && liveChron.studyId ? String(liveChron.studyId) : "";
      const matchedChronIds = [];
      for (let ci = 0; ci < shareItems.length; ci++) {
        const sIt = shareItems[ci];
        if (!sIt) continue;
        const sid = String(sIt.id || "");
        const spath = String(sIt.path || "").replace(/\\/g, "/").replace(/^\/+/, "").trim();
        const isDirectId = Boolean(expectedChronId && sid === expectedChronId);
        const isVaultPath = Boolean(normChronVaultPath && (sid === normChronVaultPath || spath === normChronVaultPath));
        const isChronStage =
          sid.startsWith("chronicle_") ||
          sIt.stageId === "l0_5" ||
          sIt.sourceLabel === "Study Chronicle (L0→L5)";
        const matchesStudy =
          !liveChron ||
          !liveChron.studyName ||
          String(sIt.title || "").includes(liveChron.studyName) ||
          (activeStudyId && typeof sIt.content === "string" && sIt.content.includes(activeStudyId));
        if (isDirectId || isVaultPath || (isChronStage && matchesStudy)) {
          matchedChronIds.push(sid || spath);
        }
      }
      const isChronInCart = matchedChronIds.length > 0;
      const stageChronBtn = shareTrack.createEl("button", {
        type: "button",
        cls: `aa-cart-mini-btn aa-share-toggle-btn${isChronInCart ? " is-loaded-toggle" : ""}`,
        text: isChronInCart ? "✓ 📜 Chronicle" : "+ 📜 Chronicle",
      });
      stageChronBtn.setAttribute("aria-pressed", isChronInCart ? "true" : "false");
      stageChronBtn.setAttribute(
        "aria-label",
        isChronInCart
          ? "Study Chronicle loaded in Share Kit Cart — click again to unload"
          : "Click to load the active L0 → L5 Study Chronicle (.md) into the Share Kit Cart"
      );
      stageChronBtn.addEventListener("click", async () => {
        try {
          if (isChronInCart) {
            unstageUniversalShareKitAssets(app, matchedChronIds);
            showWindowAwareNotice(doc, "📜 Unloaded Study Chronicle from Share Kit.");
            renderDrawer();
            return;
          }
          const rt = getObsidianChronicleRuntime(app);
          if (rt && typeof rt.ensureLoaded === "function") {
            try { await rt.ensureLoaded(); } catch (_) {}
          }
          const chron = rt && typeof rt.getDisplayedChronicle === "function" ? rt.getDisplayedChronicle() : null;
          if (!chron || !pipeCore || typeof pipeCore.formatOverallStudyChronicleMD !== "function") {
            showWindowAwareNotice(doc, "No Study Chronicle data available yet.");
            return;
          }
          const safeStudy = pipeCore.sanitizeChronicleStudyName(chron.studyName || "Study");
          const md = pipeCore.formatOverallStudyChronicleMD(chron);
          await stageUniversalShareKitAssets(
            app,
            [{
              id: `chronicle_${safeStudy}`,
              fileName: `${safeStudy}_Study_Chronicle.md`,
              title: `${chron.studyName || "Active Study"} — L0→L5 Study Chronicle`,
              ext: ".md",
              stageId: "l0_5",
              sourceLabel: "Study Chronicle (L0→L5)",
              content: md,
              sizeBytes: md.length,
            }],
            { targetDoc: doc }
          );
          renderDrawer();
        } catch (_) {}
      });

      const qsPlug = app && app.plugins && app.plugins.plugins && app.plugins.plugins["qualitative-studio"];
      if (qsPlug && typeof qsPlug.getQualitativeCodebookPayload === "function") {
        let qPayload = null;
        try { qPayload = qsPlug.getQualitativeCodebookPayload(); } catch (_) {}
        if (qPayload && qPayload.codeCount > 0 && qPayload.qdcXml) {
          const matchedQdcIds = shareItems
            .filter((it) => it && (it.id === "live_qualitative_studio_codebook_qdc" || it.fileName === "Qualitative_Studio_Codebook.qdc"))
            .map((it) => it.id || it.path)
            .filter(Boolean);
          const isQdcInCart = matchedQdcIds.length > 0;
          const stageQdcBtn = shareTrack.createEl("button", {
            type: "button",
            cls: `aa-cart-mini-btn aa-share-toggle-btn${isQdcInCart ? " is-loaded-toggle" : ""}`,
            text: `${isQdcInCart ? "✓" : "+"} 🏷️ .qdc (${qPayload.codeCount})`,
          });
          stageQdcBtn.setAttribute("aria-pressed", isQdcInCart ? "true" : "false");
          stageQdcBtn.setAttribute(
            "aria-label",
            isQdcInCart
              ? `Qualitative Studio Codebook (${qPayload.codeCount} codes) loaded in Share Kit — click again to unload`
              : `Click to load Qualitative Studio REFI-QDA Codebook (${qPayload.codeCount} codes) into Share Kit Cart`
          );
          stageQdcBtn.addEventListener("click", async () => {
            if (isQdcInCart) {
              unstageUniversalShareKitAssets(app, matchedQdcIds);
              showWindowAwareNotice(doc, `🏷️ Unloaded Qualitative Studio Codebook (${qPayload.codeCount} codes) from Share Kit.`);
              renderDrawer();
              return;
            }
            await stageUniversalShareKitAssets(
              app,
              [{
                id: "live_qualitative_studio_codebook_qdc",
                fileName: "Qualitative_Studio_Codebook.qdc",
                title: `Qualitative Studio Codebook (${qPayload.codeCount} inductive codes)`,
                ext: ".qdc",
                stageId: "l15",
                sourceLabel: "Qualitative Studio · L1.5",
                content: qPayload.qdcXml,
                sizeBytes: qPayload.qdcXml.length,
              }],
              { targetDoc: doc }
            );
            renderDrawer();
          });
        }
      }

      if (shareItems.length > 0) {
        const clrShareBtn = shareTrack.createEl("button", {
          type: "button",
          cls: "aa-cart-mini-btn",
          text: `🗑️ Clear (${shareItems.length})`,
        });
        clrShareBtn.addEventListener("click", () => {
          shareStore._lastClearedItems = shareItems.map((it) => Object.assign({}, it));
          shareStore._lastClearedAt = Date.now();
          clearUniversalShareKitCart(app);
          showWindowAwareNotice(doc, `🗑️ Cleared ${shareStore._lastClearedItems.length} staged Share Kit item(s) — click ↩ Undo Clear in the drawer to restore.`);
          renderDrawer();
        });
      } else if (
        Array.isArray(shareStore._lastClearedItems) &&
        shareStore._lastClearedItems.length > 0 &&
        (!shareStore._lastClearedAt || Date.now() - shareStore._lastClearedAt < 120000)
      ) {
        const undoClrBtn = shareTrack.createEl("button", {
          type: "button",
          cls: "aa-cart-mini-btn is-smart",
          text: `↩ Undo Clear (${shareStore._lastClearedItems.length})`,
        });
        undoClrBtn.addEventListener("click", async () => {
          const snapshot = shareStore._lastClearedItems.slice();
          shareStore._lastClearedItems = null;
          await stageUniversalShareKitAssets(app, snapshot, { targetDoc: doc, silent: true });
          showWindowAwareNotice(doc, `↩ Restored ${snapshot.length} Share Kit deliverable(s).`);
          renderDrawer();
        });
      }

      // Avionics Payload Telemetry & L0->L5 Stage Coverage Annunciator Bezel
      const totalShareBytes = shareItems.reduce((acc, sIt) => {
        if (!sIt) return acc;
        return acc + Number(sIt.sizeBytes || (sIt.content ? sIt.content.length : 0) || 0);
      }, 0);
      const totalKbText = totalShareBytes > 0
        ? `${Math.max(0.1, Math.round((totalShareBytes / 1024) * 10) / 10)} KB`
        : "0.0 KB";
      const stageCounts = { L0: 0, L1: 0, "L1.5": 0, L2: 0, L3: 0, "L3.5": 0, L4: 0, L5: 0 };
      for (let si = 0; si < shareItems.length; si++) {
        const sm = pipeCore.inferShareKitStageMeta(shareItems[si]);
        const code = String((sm && sm.stageCode) || "L2").toUpperCase();
        if (Object.prototype.hasOwnProperty.call(stageCounts, code)) stageCounts[code]++;
        else stageCounts.L2++;
      }
      const litStageCount = Object.keys(stageCounts).filter((k) => stageCounts[k] > 0).length;

      const avDeck = drawer.createDiv({ cls: "aa-share-avionics-deck" });
      const avTop = avDeck.createDiv({ cls: "aa-share-avionics-top" });
      const avLcd = avTop.createDiv({ cls: "aa-share-avionics-lcd" });
      avLcd.createSpan({ cls: "aa-share-avionics-kicker", text: "PAYLOAD TELEMETRY" });
      avLcd.createSpan({
        cls: "aa-share-avionics-readout",
        text: `${shareItems.length} STAGED · ${totalKbText} · ${litStageCount}/8 STAGES`,
      });
      const avShield = avTop.createSpan({ cls: "aa-share-avionics-shield" });
      const avShieldLed = avShield.createSpan({ cls: "aa-share-led is-emerald" });
      const avShieldTxt = avShield.createSpan({ text: "IRB SHIELD ARMED" });
      const cardIrbPills = [];
      void loadObsidianIrbShieldFailClosed(app).then((irb) => {
        if (!drawer.isConnected) return;
        if (irb && irb.corruptError) {
          avShield.classList.add("is-corrupt");
          avShield.classList.remove("is-active-map");
          avShieldLed.className = "aa-share-led is-crimson";
          avShieldTxt.textContent = "⛔ IRB KEY CORRUPT · EXPORT LOCKED";
          for (const p of cardIrbPills) {
            p.className = "aa-cart-pill is-warn";
            p.textContent = "⛔ Export Locked";
          }
        } else if (irb && irb.active && irb.store && Array.isArray(irb.store.entries) && irb.store.entries.length > 0) {
          const nTok = irb.store.entries.length;
          avShield.classList.add("is-active-map");
          avShield.classList.remove("is-corrupt");
          avShieldLed.className = "aa-share-led is-amber";
          avShieldTxt.textContent = `PSEUDONYM MAP ACTIVE · ${nTok} TOKEN${nTok === 1 ? "" : "S"}`;
          for (const p of cardIrbPills) {
            p.className = "aa-cart-pill is-ok";
            p.textContent = "🛡️ Pseudonymized";
          }
        }
      });

      const stageRail = avDeck.createDiv({ cls: "aa-share-stage-rail" });
      const stageLampSpecs = [
        { code: "L0", tone: "l0", name: "Library & Sentinel" },
        { code: "L1", tone: "l1", name: "Taxonomy Note-Taker" },
        { code: "L1.5", tone: "l15", name: "Qualitative Studio" },
        { code: "L2", tone: "l2", name: "Taxonomy Triage" },
        { code: "L3", tone: "l3", name: "Constellation" },
        { code: "L3.5", tone: "l35", name: "Evidence Loom" },
        { code: "L4", tone: "l4", name: "Citation Provenance" },
        { code: "L5", tone: "l5", name: "Atelier Organon" },
      ];
      for (let li = 0; li < stageLampSpecs.length; li++) {
        const sp = stageLampSpecs[li];
        const cnt = stageCounts[sp.code] || 0;
        const lamp = stageRail.createDiv({
          cls: `aa-share-stage-lamp${cnt > 0 ? " is-lit" : ""}`,
          attr: {
            "data-aa-stage": sp.tone,
            "aria-label": `${sp.code} · ${sp.name}: ${cnt} deliverable${cnt === 1 ? "" : "s"} staged`,
            "data-tooltip-position": "bottom",
          },
        });
        lamp.createSpan({ cls: "aa-share-lamp-dot" });
        lamp.createSpan({ cls: "aa-share-lamp-code", text: sp.code });
        if (cnt > 0) lamp.createSpan({ cls: "aa-share-lamp-cnt", text: String(cnt) });
      }

      // Prominent 6-Bay Package Builder Cockpit Bridge (1-click Mission Profiles + Full Studio Launcher, tied directly to Mode 1 Emerald)
      const tptPlugTop = app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-pdf-triage"];
      const openCcTopFn = resolveObsidianOpenCommandCenterFn(tptPlugTop);
      if (openCcTopFn) {
        const bridge = drawer.createDiv({ cls: "aa-share-builder-bridge" });
        const bHead = bridge.createDiv({ cls: "aa-share-bridge-head" });
        const bTitleWrap = bHead.createDiv({ cls: "aa-share-bridge-title-wrap" });
        const bKickRow = bTitleWrap.createDiv({ cls: "aa-share-bridge-kicker-row" });
        bKickRow.createSpan({ cls: "aa-share-led is-emerald" });
        bKickRow.createSpan({ cls: "aa-share-bridge-kicker", text: "MODE 1 · 6-BAY MISSION PROFILES" });
        bTitleWrap.createSpan({
          cls: "aa-share-bridge-sub",
          text: "Pre-arm staged cart deliverables (Bay 04) with Codebooks, Objectives, Prompts, Posters & Chronicle",
        });
        const openFullBtn = bHead.createEl("button", {
          type: "button",
          cls: "aa-share-bridge-cta",
          text: "🎛️ Open 6-Bay Studio ↗",
        });
        openFullBtn.addEventListener("click", () => {
          close();
          if (tptPlugTop && typeof tptPlugTop.activateCommandCenterView === "function") {
            void tptPlugTop.activateCommandCenterView("package-builder");
          } else {
            void openCcTopFn("share");
          }
        });

        const recRow = bridge.createDiv({ cls: "aa-share-bridge-recipes" });
        const quickRecipes = [
          { id: "advisor_update", label: "🎓 Advisor", bays: "BAYS 01·02·04·05·06", tip: "Arm Advisor Update profile in 6-Bay Package Builder" },
          { id: "co_coder_irr", label: "🤝 Co-Coder IRR", bays: "BAYS 01·02·04", tip: "Arm Co-Coder IRR Onboarding profile in 6-Bay Package Builder" },
          { id: "peer_review_supplement", label: "📚 Peer Review", bays: "BAYS 01·02·03·05·06", tip: "Arm Peer-Review Methods Supplement profile in 6-Bay Package Builder" },
          { id: "custom_bundle", label: "🗂️ Custom Bays", bays: "BAYS 01–06", tip: "Open manual 6-Bay Package Builder switchboard" },
        ];
        for (let ri = 0; ri < quickRecipes.length; ri++) {
          const qr = quickRecipes[ri];
          const rBtn = recRow.createEl("button", {
            type: "button",
            cls: "aa-share-recipe-chip",
          });
          rBtn.setAttribute("aria-label", `${qr.tip} (${qr.bays})`);
          rBtn.createSpan({ cls: "aa-share-recipe-lbl", text: qr.label });
          rBtn.createSpan({ cls: "aa-share-recipe-bays", text: qr.bays });
          rBtn.addEventListener("click", () => {
            close();
            if (tptPlugTop && typeof tptPlugTop.activateCommandCenterView === "function") {
              void tptPlugTop.activateCommandCenterView("package-builder", { recipeId: qr.id });
            } else {
              void openCcTopFn("share");
            }
          });
        }
      }

      const shareBody = drawer.createDiv({ cls: "aa-cart-drawer-body aa-share-drawer-body" });
      if (shareItems.length === 0) {
        const emptyCard = shareBody.createDiv({ cls: "aa-cart-empty aa-share-empty" });
        emptyCard.createDiv({ cls: "aa-cart-empty-title", text: "No scholarly deliverables staged yet" });
        emptyCard.createDiv({
          cls: "aa-cart-empty-sub",
          text: "Click 🎁 Share Kit inside Library Sentinel, Zotero Desk, Qualitative Studio, Research Radar, Constellation, Evidence Loom, Citation Provenance, or Atelier Organon (or click + Stage Active Note above) to collect research outputs here for visual inspection and instant .zip export.",
        });
      } else {
        shareItems.forEach((sItem, sIdx) => {
          const stageMeta = pipeCore.inferShareKitStageMeta(sItem);
          const previewMeta = pipeCore.summarizeShareKitItemVisualPreview(sItem, sItem.content);
          const card = shareBody.createDiv({ cls: "aa-share-card" });

          const topRow = card.createDiv({ cls: "aa-share-card-top" });
          const pills = topRow.createDiv({ cls: "aa-share-card-pills" });
          pills.createSpan({
            cls: "aa-share-stage-pill",
            text: stageMeta.stageCode,
            attr: { "data-aa-tone": stageMeta.tone },
          });
          pills.createSpan({ cls: "aa-share-ext-pill", text: previewMeta.badge });
          cardIrbPills.push(pills.createSpan({ cls: "aa-cart-pill is-ok", text: "🛡️ IRB Cleared" }));
          const bytes = sItem.sizeBytes || (sItem.content ? sItem.content.length : 0);
          if (bytes > 0) {
            pills.createSpan({
              cls: "aa-share-size-lbl",
              text: `${Math.max(0.1, Math.round((bytes / 1024) * 10) / 10)} KB`,
            });
          }

          const ordCluster = topRow.createDiv({ cls: "aa-share-card-ord" });
          if (shareItems.length > 1) {
            const upB = ordCluster.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "▲" });
            upB.disabled = sIdx === 0;
            upB.addEventListener("click", () => {
              if (sIdx <= 0) return;
              const [moved] = shareItems.splice(sIdx, 1);
              shareItems.splice(sIdx - 1, 0, moved);
              renderDrawer();
            });
            const dnB = ordCluster.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "▼" });
            dnB.disabled = sIdx === shareItems.length - 1;
            dnB.addEventListener("click", () => {
              if (sIdx >= shareItems.length - 1) return;
              const [moved] = shareItems.splice(sIdx, 1);
              shareItems.splice(sIdx + 1, 0, moved);
              renderDrawer();
            });
          }
          const rmB = ordCluster.createEl("button", { type: "button", cls: "aa-cart-item-rm", text: "×" });
          rmB.setAttribute("aria-label", `Remove ${sItem.fileName || sItem.title} from Share Kit`);
          rmB.addEventListener("click", () => {
            unstageUniversalShareKitAssets(app, [sItem.id]);
            renderDrawer();
          });

          card.createDiv({ cls: "aa-share-card-title", text: sItem.title || sItem.fileName || sItem.id });
          if (sItem.path && sItem.path !== sItem.title) {
            card.createDiv({ cls: "aa-share-card-path", text: sItem.path });
          } else if (sItem.sourceLabel) {
            card.createDiv({ cls: "aa-share-card-path", text: sItem.sourceLabel });
          }

          if (previewMeta.kind === "svg" && sItem.content && /<svg[\s>]/i.test(sItem.content)) {
            const svgThumb = card.createDiv({
              cls: "aa-share-svg-thumb" + (isLightBakedSvgContent(sItem.content) ? " is-light-baked-svg" : ""),
            });
            appendSafeSvg(svgThumb, sItem.content);
            svgThumb.addEventListener("click", () => openShareKitItemLightbox(app, sItem, doc));
          } else {
            card.createDiv({ cls: "aa-share-card-snippet", text: previewMeta.snippet });
          }

          const cardActs = card.createDiv({ cls: "aa-share-card-acts" });
          const peekBtn = cardActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn is-smart", text: "👁️ Visual Peek" });
          peekBtn.addEventListener("click", () => openShareKitItemLightbox(app, sItem, doc));

          if (sItem.path && app && app.vault && typeof app.vault.getAbstractFileByPath === "function") {
            const af = app.vault.getAbstractFileByPath(sItem.path);
            if (af && !af.children) {
              const openVaultBtn = cardActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "↗ Open File" });
              openVaultBtn.addEventListener("click", () => {
                try {
                  const leaf = app.workspace.getLeaf("tab");
                  if (leaf && typeof leaf.openFile === "function") void leaf.openFile(af);
                } catch (_) {}
              });
            }
          }

          const cpItemBtn = cardActs.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📋 Copy" });
          cpItemBtn.addEventListener("click", async () => {
            const irb = await loadObsidianIrbShieldFailClosed(app);
            if (irb.corruptError) {
              showWindowAwareNotice(doc, `⛔ Fail-Closed IRB Shield Block: ${irb.corruptError}`);
              return;
            }
            const rawTxt = sItem.content || (await hydrateObsidianShareKitItemContent(app, sItem, irb)) || sItem.path || sItem.title;
            const cleanTxt = scrubObsidianShareTextWithIrb(rawTxt, irb);
            const ok = await copyTextInHostWindow(doc, cleanTxt);
            showWindowAwareNotice(
              doc,
              ok
                ? `📋 Copied "${scrubObsidianShareTextWithIrb(sItem.fileName || sItem.title, irb)}".`
                : "Clipboard unavailable — use 👁️ Visual Peek → 💾 Download or 📦 Download Share Kit (.zip)."
            );
          });
        });
      }

      const shareFoot = drawer.createDiv({ cls: "aa-cart-drawer-foot is-share-foot" });
      shareFoot.createDiv({
        cls: "aa-cart-foot-kicker is-share-foot-kicker",
        text: "EXPORT COLLEAGUE & ADVISOR SHARE KIT (LOCAL ONLY)",
      });
      const shareCheckoutRow = shareFoot.createDiv({ cls: "aa-cart-checkout-row" });
      const zipBtn = shareCheckoutRow.createEl("button", {
        type: "button",
        cls: "aa-cart-checkout-btn is-share-checkout-primary",
        text: shareItems.length ? `📦 Download Share Kit (${shareItems.length} .zip)` : "📦 Download Share Kit (.zip)",
      });
      zipBtn.disabled = shareItems.length === 0;
      zipBtn.addEventListener("click", () => {
        void downloadObsidianShareKitZip(app, shareItems, doc);
      });

      const cpCombinedBtn = shareCheckoutRow.createEl("button", {
        type: "button",
        cls: "aa-cart-checkout-btn",
        text: "📋 Copy Combined (.md)",
      });
      cpCombinedBtn.disabled = shareItems.length === 0;
      cpCombinedBtn.addEventListener("click", async () => {
        const irb = await loadObsidianIrbShieldFailClosed(app);
        if (irb.corruptError) {
          showWindowAwareNotice(doc, `⛔ Fail-Closed IRB Shield Block: ${irb.corruptError}`);
          return;
        }
        const cleanList = [];
        for (const it of shareItems) {
          if (!it) continue;
          if (it.path && !it.content) await hydrateObsidianShareKitItemContent(app, it, irb);
          cleanList.push(
            Object.assign({}, it, {
              title: scrubObsidianShareTextWithIrb(it.title || it.fileName, irb),
              fileName: scrubObsidianShareTextWithIrb(it.fileName || it.title, irb),
              content: scrubObsidianShareTextWithIrb(it.content || "", irb),
            })
          );
        }
        const combined = scrubObsidianShareTextWithIrb(
          pipeCore.buildShareKitCombinedMarkdown(cleanList, {
            hostLabel: "Aporia Atelier · Obsidian",
          }),
          irb
        );
        const ok = await copyTextInHostWindow(doc, combined);
        showWindowAwareNotice(
          doc,
          ok
            ? `📋 Copied combined Share Kit Markdown (${cleanList.length} deliverable${cleanList.length === 1 ? "" : "s"}).`
            : "Clipboard unavailable in this session — use 📦 Download Share Kit (.zip) instead."
        );
      });

      const tptPlug = app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-pdf-triage"];
      const openCcFn = resolveObsidianOpenCommandCenterFn(tptPlug);
      if (openCcFn) {
        const studioCradle = shareFoot.createDiv({ cls: "aa-share-studio-mode-cradle" });
        const openStudioBtn = studioCradle.createEl("button", {
          type: "button",
          cls: "aa-share-studio-mode-card",
        });
        const stTop = openStudioBtn.createDiv({ cls: "aa-share-studio-mode-top" });
        const stKick = stTop.createSpan({ cls: "aa-share-studio-mode-kicker-wrap" });
        stKick.createSpan({ cls: "aa-share-studio-mode-led" });
        stKick.createSpan({
          cls: "aa-share-studio-mode-idx",
          text: "MODE 1 · FULL 6-BAY WORKSTATION",
        });
        stTop.createSpan({
          cls: "aa-share-studio-mode-cnt",
          text: shareItems.length > 0 ? `BAY 04: ${shareItems.length} · 6 BAYS ↗` : "OPEN 6 BAYS ↗",
        });
        openStudioBtn.createDiv({
          cls: "aa-share-studio-mode-lbl",
          text: "🎛️ 6-Bay Package Builder & Co-Author Diff",
        });
        openStudioBtn.createDiv({
          cls: "aa-share-studio-mode-sub",
          text:
            shareItems.length > 0
              ? `Carries ${shareItems.length} staged cart deliverable${shareItems.length === 1 ? "" : "s"} into Bay 04 + Codebooks, Posters & Chronicle`
              : "Codebooks (.qdc), Objectives, Prompts, Posters, Chronicle & side-by-side Co-Author Diff",
        });
        openStudioBtn.addEventListener("click", () => {
          close();
          if (tptPlug && typeof tptPlug.activateCommandCenterView === "function") {
            void tptPlug.activateCommandCenterView("package-builder");
          } else {
            void openCcFn("share");
          }
        });
      }
      return;
    }

    // Edge-accented Action Track
    const actTrack = drawer.createDiv({ cls: "aa-cart-action-track" });
    const snapBtn = actTrack.createEl("button", {
      type: "button",
      cls: "aa-cart-primary-btn",
      text: "📸 Snap This Screen (Blurred)",
    });
    snapBtn.addEventListener("click", async () => {
      await triggerSuiteWideBlurredSnap(app, Object.assign({}, o, { targetDoc: doc }));
      renderDrawer();
    });

    let pasteZoneRef = null;
    const pasteBtn = actTrack.createEl("button", {
      type: "button",
      cls: "aa-cart-mini-btn",
      text: "📋 Paste",
    });
    pasteBtn.setAttribute("aria-label", "Paste screenshot image directly from clipboard (or press Ctrl+V / Cmd+V)");
    pasteBtn.addEventListener("click", () => {
      void tryPasteFromClipboardNow(pasteZoneRef, null);
    });

    const fileInput = actTrack.createEl("input", {
      type: "file",
      attr: { multiple: "true", accept: "image/png,image/jpeg,image/webp,image/gif,.pdf,.md,.txt,.json,.log,.csv", style: "display:none;" },
    });
    fileInput.addEventListener("change", () => {
      ingestFileListToCart(fileInput.files, "attached");
      fileInput.value = "";
    });
    const attachBtn = actTrack.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📎 Attach" });
    attachBtn.addEventListener("click", () => fileInput.click());

    const getUnredactedRasterItems = () =>
      items.filter(
        (it) =>
          it &&
          it.isImage &&
          it.origDataUrl &&
          !it.blurVeilApplied &&
          !it.redacted &&
          (!Array.isArray(it.rects) || it.rects.length === 0) &&
          !/\.svg$/i.test(String(it.filename || ""))
      );
    const smartBatchBtn = actTrack.createEl("button", {
      type: "button",
      cls: "aa-cart-mini-btn is-smart",
      text: "",
    });
    smartBatchBtn.setAttribute(
      "aria-label",
      "Scan all unredacted pasted/attached images locally ($0.00, 0 pixels sent off-device) and place starting blackout bars"
    );
    const syncSmartBatchBtn = () => {
      const pending = getUnredactedRasterItems();
      if (pending.length > 0) {
        smartBatchBtn.classList.remove("aa-hidden");
        smartBatchBtn.textContent = `✨ Smart Black-out (${pending.length})`;
      } else {
        smartBatchBtn.classList.add("aa-hidden");
      }
    };
    syncSmartBatchBtn();
    smartBatchBtn.addEventListener("click", async () => {
      const pending = getUnredactedRasterItems();
      if (!pending.length) return;
      const count = await autoSmartBlackoutCartItems(pending, doc);
      notifyCaptureCartChanged(app);
      showWindowAwareNotice(
        doc,
        count > 0
          ? `✨ Smart Black-out ($0 Local) placed blackout bars on ${count} image(s) — review with 👁️ 1:1.`
          : "No dense text regions detected — click ⬛ Blackout to drag manual bars."
      );
    });

    const effectiveGrid = items.length >= 2 && (store.viewMode || "grid") === "grid";
    if (effectiveGrid && !store._gridAutoWidened && (!store.drawerWidthPx || store.drawerWidthPx < 540)) {
      store._gridAutoWidened = true;
      applyDrawerWidth(580);
    }
    if (items.length >= 2) {
      const viewToggleBtn = actTrack.createEl("button", {
        type: "button",
        cls: `aa-cart-mini-btn${effectiveGrid ? " is-active" : ""}`,
        text: effectiveGrid ? "⊞ 2-Col" : "☰ List",
      });
      viewToggleBtn.setAttribute("aria-label", effectiveGrid ? "Switch Capture Cart to single-column detail list" : "Switch Capture Cart to compact 2-column thumbnail grid");
      viewToggleBtn.addEventListener("click", () => {
        store.viewMode = effectiveGrid ? "list" : "grid";
        if (store.viewMode === "grid" && (!store.drawerWidthPx || store.drawerWidthPx < 540)) {
          applyDrawerWidth(580);
        }
        renderDrawer();
      });
    }

    if (items.length > 0) {
      const clearBtn = actTrack.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "Clear" });
      clearBtn.addEventListener("click", () => {
        if (app && !app.__aaAtelierCartHydrated) {
          store._clearedBeforeHydrate = true;
        }
        items.length = 0;
        editingId = null;
        notifyCaptureCartChanged(app);
      });
    }

    // Body Gallery + Interactive Add New / Paste Clipboard Image Dropzone
    const body = drawer.createDiv({ cls: "aa-cart-drawer-body" });
    body.addEventListener("dragover", (ev) => {
      ev.preventDefault();
      if (pasteZoneRef && pasteZoneRef.classList && typeof pasteZoneRef.classList.add === "function") {
        pasteZoneRef.classList.add("is-dragover");
      }
    });
    body.addEventListener("dragleave", () => {
      if (pasteZoneRef && pasteZoneRef.classList && typeof pasteZoneRef.classList.remove === "function") {
        pasteZoneRef.classList.remove("is-dragover");
      }
    });
    body.addEventListener("drop", (ev) => {
      ev.preventDefault();
      if (pasteZoneRef && pasteZoneRef.classList && typeof pasteZoneRef.classList.remove === "function") {
        pasteZoneRef.classList.remove("is-dragover");
      }
      if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) {
        ingestFileListToCart(ev.dataTransfer.files, "dropped");
      }
    });

    if (items.length < SHARED_MAX_CART_ITEMS) {
      pasteZoneRef = body.createDiv({ cls: `aa-cart-paste-zone${items.length === 0 ? " is-empty-hero" : ""}` });
      pasteZoneRef.setAttribute("tabindex", "0");
      pasteZoneRef.setAttribute("role", "button");
      pasteZoneRef.setAttribute("aria-label", "Add New or Paste Clipboard Screenshot — Click to paste from clipboard or browse files, press Ctrl+V, or drop image files");
      pasteZoneRef.createDiv({
        cls: "aa-cart-paste-title",
        text: "📋 + Add New / Paste Clipboard Image",
      });
      pasteZoneRef.createDiv({
        cls: "aa-cart-paste-sub",
        text: "Click to paste clipboard screenshot (or browse files if empty) · Ctrl+V / Cmd+V · Drag & drop",
      });
      const dzActions = pasteZoneRef.createDiv({
        cls: "aa-cart-paste-actions",
        attr: { style: "display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:6px;" },
      });
      const dzPasteBtn = dzActions.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📋 Paste Clipboard" });
      dzPasteBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void tryPasteFromClipboardNow(pasteZoneRef, null);
      });
      const dzBrowseBtn = dzActions.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📂 Browse Images…" });
      dzBrowseBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        fileInput.click();
      });
      pasteZoneRef.addEventListener("click", () => {
        void tryPasteFromClipboardNow(pasteZoneRef, fileInput);
      });
      pasteZoneRef.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          void tryPasteFromClipboardNow(pasteZoneRef, fileInput);
        }
      });
    }

    if (items.length === 0) {
      const empty = body.createDiv({ cls: "aa-cart-empty" });
      const bigCart = empty.createDiv({ cls: "aa-cart-empty-illustration" });
      appendSafeSvg(bigCart, pipeCore.renderCaptureCartSkeuomorphSVG(0, { theme, variant: "hero" }));
      empty.createDiv({ cls: "aa-cart-empty-title", text: "Your Capture Cart is currently empty" });
      empty.createDiv({
        cls: "aa-cart-empty-desc",
        text: "Like a persistent shopping cart across every room of the Atelier, screenshots you snap or paste on Zotero Desk, Qualitative Studio, Constellation, Evidence Loom, or any modal travel with you here.",
      });
      empty.createDiv({
        cls: "aa-cart-empty-hint",
        text: "Tip: Shift+Click or Right-Click any header Cart icon to snap an instant privacy-blurred screenshot in 1 click.",
      });
    } else {
      const isItemProtected = (it) =>
        Boolean(it && (it.blurVeilApplied || it.redacted || (Array.isArray(it.rects) && it.rects.length > 0)));
      const formatSafePillText = (it) => {
        const nBars = Array.isArray(it.rects) ? it.rects.length : 0;
        if (it.blurVeilApplied && nBars > 0) return `Blurred + ${nBars} bar${nBars === 1 ? "" : "s"} ✓`;
        if (it.blurVeilApplied) return "Blurred ✓";
        if (nBars > 0) return `Redacted (${nBars} bar${nBars === 1 ? "" : "s"}) ✓`;
        if (it.redacted) return "Redacted ✓";
        return "⚠️ Unredacted";
      };
      const syncSafePill = (pillEl, it) => {
        if (!pillEl) return;
        const prot = isItemProtected(it);
        pillEl.textContent = formatSafePillText(it);
        if (pillEl.classList) {
          if (!prot && it.isImage) pillEl.classList.add("is-unredacted");
          else pillEl.classList.remove("is-unredacted");
          pillEl.classList.toggle("aa-hidden", !(prot || it.isImage));
        }
      };
      const cardsHost = body.createDiv({ cls: `aa-cart-items-grid${effectiveGrid ? " is-grid-view" : ""}` });
      items.forEach((item, idx) => {
        const spec = pipeCore.resolveComponentVisualSpec(item.sourcePluginId || o.sourcePluginId, theme);
        const card = cardsHost.createDiv({ cls: `aa-cart-item-card${editingId === item.id ? " is-editing" : ""}` });
        setCssVar(card, "--aa-item-c", spec.accent);

        const cardHead = card.createDiv({ cls: "aa-cart-item-head" });
        cardHead.createSpan({ cls: "aa-cart-item-step", text: `#${idx + 1}` });
        const lvlPill = cardHead.createSpan({ cls: "aa-cart-item-lvl", text: spec.layer });
        setCssVar(lvlPill, "--aa-lvl-c", spec.accent);
        setCssVar(lvlPill, "--aa-lvl-bg", spec.bg);
        setCssVar(lvlPill, "--aa-lvl-bd", spec.border);
        cardHead.createSpan({ cls: "aa-cart-item-fn", text: item.filename });
        const safePill = cardHead.createSpan({
          cls: "aa-cart-item-safe",
          text: formatSafePillText(item),
        });
        safePill.setAttribute(
          "aria-label",
          isItemProtected(item)
            ? "Privacy blur or local blackout bars applied"
            : "External pasted/attached screenshot has no auto-blur or blackout bars yet — use ✨ Smart Black-out or ⬛ Blackout if sensitive paths/notes are visible"
        );
        syncSafePill(safePill, item);
        if (items.length > 1) {
          const moveStep = (delta) => {
            const targetIdx = idx + delta;
            if (targetIdx < 0 || targetIdx >= items.length) return;
            const tmp = items[idx];
            items[idx] = items[targetIdx];
            items[targetIdx] = tmp;
            renumberCartItems(items);
            notifyCaptureCartChanged(app);
          };
          if (idx > 0) {
            const upBtn = cardHead.createEl("button", { type: "button", cls: "aa-cart-item-mv", text: "▲" });
            upBtn.setAttribute("aria-label", "Move capture step earlier");
            upBtn.addEventListener("click", () => moveStep(-1));
          }
          if (idx < items.length - 1) {
            const dnBtn = cardHead.createEl("button", { type: "button", cls: "aa-cart-item-mv", text: "▼" });
            dnBtn.setAttribute("aria-label", "Move capture step later");
            dnBtn.addEventListener("click", () => moveStep(1));
          }
        }
        const rmBtn = cardHead.createEl("button", { type: "button", cls: "aa-cart-item-rm", text: "×" });
        rmBtn.setAttribute("aria-label", `Remove ${item.filename} from Capture Cart`);
        rmBtn.addEventListener("click", () => {
          items.splice(idx, 1);
          renumberCartItems(items);
          if (editingId === item.id) editingId = null;
          notifyCaptureCartChanged(app);
        });

        let imgEl = null;
        if (item.isImage && (item.thumbDataUrl || item.redactedDataUrl || item.origDataUrl)) {
          const stage = card.createDiv({ cls: "aa-cart-thumb-stage" });
          imgEl = stage.createEl("img", {
            cls: "aa-cart-thumb-img",
            attr: { src: item.thumbDataUrl || item.redactedDataUrl || item.origDataUrl, alt: item.filename },
          });
          imgEl.addEventListener("click", () => {
            editingId = editingId === item.id ? null : item.id;
            renderDrawer();
          });
        }

        const capIn = card.createEl("input", {
          type: "text",
          cls: "aa-cart-cap-input",
          value: item.caption || "",
          attr: { placeholder: "Step note (auto-fills bug repro steps)…" },
        });
        capIn.addEventListener("input", () => {
          item.caption = capIn.value;
          schedulePersistObsidianAtelierCart(app, 280);
        });

        const acts = card.createDiv({ cls: "aa-cart-item-acts" });
        if (item.isImage && item.origDataUrl) {
          const redactBtn = acts.createEl("button", {
            type: "button",
            cls: "aa-cart-mini-btn",
            text: editingId === item.id ? "Hide Brush" : "⬛ Blackout",
          });
          redactBtn.addEventListener("click", () => {
            editingId = editingId === item.id ? null : item.id;
            renderDrawer();
          });
          const viewOneBtn = acts.createEl("button", {
            type: "button",
            cls: "aa-cart-mini-btn",
            text: "👁️ 1:1",
          });
          viewOneBtn.setAttribute("aria-label", `Inspect full-resolution 1:1 PNG ${item.filename}`);
          viewOneBtn.addEventListener("click", () => {
            openCartImageLightbox(doc, item);
          });
          const cpBtn = acts.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📋 Copy PNG" });
          cpBtn.addEventListener("click", async () => {
            const ok = await copyCartPngToClipboard(item.redactedDataUrl || item.origDataUrl, doc);
            showWindowAwareNotice(doc, ok ? `📸 Copied ${item.filename} — press Ctrl+V on GitHub.` : "Use 💾 Save PNG to download.");
          });
        }
        const dlBtn = acts.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "💾 Save PNG" });
        dlBtn.addEventListener("click", () => {
          const ok = downloadCartItemToBrowser(doc, item);
          showWindowAwareNotice(doc, ok ? `💾 Downloaded ${item.filename}` : "Could not download file.");
        });

        if (editingId === item.id && item.isImage && item.origDataUrl) {
          const redactorHandle = renderTrueRatioBlackoutCanvas(
            doc,
            card,
            item,
            (evtType) => {
              if (evtType === "update") {
                if (imgEl && (item.thumbDataUrl || item.redactedDataUrl)) {
                  imgEl.setAttribute("src", item.thumbDataUrl || item.redactedDataUrl);
                }
                syncSafePill(safePill, item);
                syncSmartBatchBtn();
                suppressNextStoreRender = true;
                notifyCaptureCartChanged(app);
                suppressNextStoreRender = false;
              } else if (evtType === "done") {
                editingId = null;
                notifyCaptureCartChanged(app);
              }
            },
            { registerCleanup: (fn) => drawerCleanupFns.add(fn) }
          );
          if (redactorHandle && typeof redactorHandle.cleanup === "function") {
            drawerCleanupFns.add(redactorHandle.cleanup);
          }
        }
      });
    }

    // Checkout / Handoff Footer
    const foot = drawer.createDiv({ cls: "aa-cart-drawer-foot" });
    foot.createDiv({ cls: "aa-cart-foot-kicker", text: "SEND CART TO ORGANON FEEDBACK REPORTER" });
    const checkoutRow = foot.createDiv({ cls: "aa-cart-checkout-row" });
    for (const [mId, mLbl] of [
      ["bug", "🐛 Bug Report"],
      ["feature", "✨ Feature"],
      ["suggestion", "💡 Suggestion"],
    ]) {
      const b = checkoutRow.createEl("button", {
        type: "button",
        cls: `aa-cart-checkout-btn${mId === "bug" ? " is-primary" : ""}`,
        text: mLbl,
      });
      b.addEventListener("click", () => {
        close();
        openSuiteDoctorOrFallback(
          app,
          Object.assign({}, o, {
            targetDoc: doc,
            initialTab: "issue",
            issueType: mId,
          })
        );
      });
    }
    if (items.length > 0) {
      const dlAllRow = foot.createDiv({ cls: "aa-cart-dl-row" });
      const dlAllBtn = dlAllRow.createEl("button", {
        type: "button",
        cls: "aa-cart-mini-btn",
        text: `💾 Download All (${items.length}) to Downloads`,
      });
      dlAllBtn.addEventListener("click", () => {
        let saved = 0;
        for (const it of items) {
          if (downloadCartItemToBrowser(doc, it)) saved++;
        }
        showWindowAwareNotice(doc, `💾 Downloaded ${saved} file(s) — drag & drop onto your GitHub issue tab.`);
      });
    }
  };

  const onStoreUpdate = () => {
    if (!backdrop.isConnected) {
      store.listeners.delete(onStoreUpdate);
      return;
    }
    if (suppressNextStoreRender) return;
    renderDrawer();
  };
  store.listeners.add(onStoreUpdate);
  if (app && app.workspace && typeof app.workspace.on === "function") {
    try {
      wsLeafRef = app.workspace.on("active-leaf-change", () => {
        if (backdrop.isConnected && activeCompartment === "share") renderDrawer();
      });
    } catch (_) {
      wsLeafRef = null;
    }
  }
  renderDrawer();
  return { close };
}

function syncTopSidebarCartButtonsInDoc(doc) {
  if (!doc || typeof doc.querySelectorAll !== "function") return;
  try {
    const splits = doc.querySelectorAll(".mod-right-split, .mod-left-split");
    for (let si = 0; si < splits.length; si++) {
      const sp = splits[si];
      if (!sp || typeof sp.querySelectorAll !== "function") continue;
      const btns = sp.querySelectorAll(".aa-uhead.is-sidebar button.aa-capture-cart-btn");
      let markedTop = false;
      for (let bi = 0; bi < btns.length; bi++) {
        const b = btns[bi];
        if (!b || !b.classList) continue;
        const leafEl = typeof b.closest === "function" ? b.closest(".workspace-leaf") : null;
        const winRef = doc.defaultView || (typeof window !== "undefined" ? window : null);
        let leafHidden = Boolean(leafEl && leafEl.style && leafEl.style.display === "none");
        if (!leafHidden && leafEl && winRef && typeof winRef.getComputedStyle === "function") {
          const cs = winRef.getComputedStyle(leafEl);
          if (cs && cs.display === "none") leafHidden = true;
        }
        const isTop = !markedTop && !leafHidden && b.classList.contains("has-items");
        if (typeof b.classList.toggle === "function") {
          b.classList.toggle("is-top-sidebar-cart", isTop);
        } else if (isTop) {
          b.classList.add("is-top-sidebar-cart");
        } else {
          b.classList.remove("is-top-sidebar-cart");
        }
        if (isTop) markedTop = true;
      }
    }
  } catch (_) {}
}

function appendCaptureCartButton(parent, app, opts) {
  if (!parent || typeof parent.createEl !== "function") return null;
  const o = opts && typeof opts === "object" ? opts : {};
  const store = getObsidianCaptureCartStore(app);
  const cls = ["aa-capture-cart-btn"];
  if (o.compact) cls.push("is-compact");
  if (store.items.length > 0) cls.push("has-items");
  const btn = parent.createEl("button", { type: "button", cls: cls.join(" ") });

  const paint = () => {
    const liveStore = getObsidianCaptureCartStore(app);
    const liveShareStore = getObsidianShareKitCartStore(app);
    if (typeof btn.empty === "function") {
      btn.empty();
    } else {
      while (btn.firstChild && typeof btn.removeChild === "function") btn.removeChild(btn.firstChild);
    }
    const snapN = liveStore.items.length;
    const shareN = liveShareStore.items.length;
    const n = snapN + shareN;
    if (btn.classList) {
      if (n > 0 && typeof btn.classList.add === "function") btn.classList.add("has-items");
      else if (n === 0 && typeof btn.classList.remove === "function") btn.classList.remove("has-items");
      if (typeof btn.classList.toggle === "function") {
        btn.classList.toggle("has-share-items", shareN > 0);
        btn.classList.toggle("has-snap-items", snapN > 0);
      }
    }
    const theme = getTheme(btn);
    appendSafeSvg(
      btn,
      pipeCore.renderCaptureCartSkeuomorphSVG(n, {
        theme,
        variant: o.compact ? "compact" : "button",
        shareCount: shareN,
        snapCount: snapN,
      })
    );
    const tip = `Atelier Cart — 🎁 ${shareN} Share Kit · 📸 Diagnostic Snaps (${snapN}/12) — Click to inspect Share Kit or Snaps · Shift+Click to snap blurred screen now`;
    btn.setAttribute("aria-label", tip);
    btn.setAttribute("data-tooltip-position", o.tooltipPos || "bottom");
    btn.setAttribute("data-tooltip-delay", "160");
    syncTopSidebarCartButtonsInDoc(getDoc(btn));
  };
  btn.__aaPaintCartBtn = paint;
  paint();

  pruneStaleCaptureCartListeners(store);
  btn._aaCreatedAt = Date.now();
  if (btn.isConnected === true) btn._aaEverConnected = true;
  const onUpdate = () => {
    if (btn.isConnected === true) btn._aaEverConnected = true;
    const bw = btn.ownerDocument && btn.ownerDocument.defaultView;
    if ((bw && bw.closed) || (btn._aaEverConnected && btn.isConnected === false)) {
      store.listeners.delete(onUpdate);
      return;
    }
    if (btn.isConnected === false && btn._aaCreatedAt && Date.now() - btn._aaCreatedAt > 2000) {
      store.listeners.delete(onUpdate);
      return;
    }
    paint();
  };
  onUpdate._btn = btn;
  store.listeners.add(onUpdate);
  const btnWin = btn.ownerDocument && btn.ownerDocument.defaultView;
  if (btnWin && typeof window !== "undefined" && btnWin !== window && typeof btnWin.addEventListener === "function") {
    try {
      btnWin.addEventListener("pagehide", () => {
        store.listeners.delete(onUpdate);
      }, { once: true });
    } catch (_) {}
  }

  const resolveOpts = () =>
    Object.assign(
      { sourceEl: btn, targetDoc: btn.ownerDocument },
      typeof o.getContext === "function" ? Object.assign({}, o, o.getContext() || {}) : o
    );

  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.shiftKey) {
      void triggerSuiteWideBlurredSnap(app, resolveOpts());
      return;
    }
    openCaptureCartDrawer(app, Object.assign({ toggle: true }, resolveOpts()));
  });
  btn.addEventListener("contextmenu", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    void triggerSuiteWideBlurredSnap(app, resolveOpts());
  });
  return btn;
}

// ── Branded Level-Colored Pop-Up Target Component Picker Modal ───────────────

const COMP_PICKER_V2_CSS_REV = "2";
const COMP_PICKER_V2_CSS_TEXT = [
  ".modal.aa-comp-picker-modal { width: min(920px, 95vw); max-width: 95vw; }",
  ".modal.aa-comp-picker-modal .aa-comp-search { width: 270px; }",
  ".aa-comp-stage-rail { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; margin: 0 0 10px; padding-bottom: 8px; border-bottom: 1px solid var(--background-modifier-border); }",
  ".aa-comp-stage-kicker { font-family: var(--font-monospace); font-size: 9.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-muted); margin-right: 3px; }",
  "button.aa-comp-stage-chip:not(.clickable-icon), .aa-comp-stage-chip { display: inline-flex; align-items: center; justify-content: center; height: 24px; min-height: 24px; padding: 0 8px; border-radius: 5.5px; font-family: var(--font-monospace); font-size: 10px; font-weight: 700; letter-spacing: 0.03em; border: 1px solid var(--background-modifier-border); background: var(--background-secondary); color: var(--text-muted); box-shadow: none; cursor: pointer; transition: border-color 120ms ease, background 120ms ease, color 120ms ease; }",
  "button.aa-comp-stage-chip:not(.clickable-icon):hover, .aa-comp-stage-chip:hover { border-color: var(--aa-stage-chip-c, var(--interactive-accent)); color: var(--text-normal); }",
  "button.aa-comp-stage-chip.is-active:not(.clickable-icon), .aa-comp-stage-chip.is-active { border-color: var(--aa-stage-chip-c, #a78bfa); background: var(--aa-stage-chip-bg, rgba(167, 139, 250, 0.16)); color: var(--aa-stage-chip-c, var(--text-normal)); }",
  ".aa-comp-sec-wrap { display: flex; flex-direction: column; gap: 7px; margin-bottom: 14px; }",
  ".aa-comp-sec-wrap:last-child { margin-bottom: 4px; }",
  ".aa-comp-sec-head { display: flex; align-items: center; gap: 7px; padding: 2px 2px 1px; }",
  ".aa-comp-sec-dot { width: 6px; height: 6px; border-radius: 2px; background: var(--aa-sec-c, #a78bfa); flex-shrink: 0; }",
  ".aa-comp-sec-title { font-family: var(--font-monospace); font-size: 10px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: var(--aa-sec-c, var(--text-normal)); white-space: nowrap; }",
  ".aa-comp-sec-rule { flex: 1 1 0; height: 1px; background: var(--background-modifier-border); opacity: 0.78; min-width: 16px; }",
  ".aa-comp-sec-count { font-family: var(--font-monospace); font-size: 9.5px; font-weight: 700; padding: 1px 5.5px; border-radius: 4.5px; border: 1px solid var(--background-modifier-border); background: var(--background-secondary); color: var(--text-muted); flex-shrink: 0; }",
  ".modal.aa-comp-picker-modal .aa-comp-lvl-pill, button.aa-comp-trigger-btn .aa-comp-lvl-pill, .aa-comp-trigger-btn .aa-comp-lvl-pill, .modal.aa-comp-picker-modal .aa-comp-plat-chip, button.aa-comp-trigger-btn .aa-comp-plat-chip, .aa-comp-trigger-btn .aa-comp-plat-chip, .modal.aa-comp-picker-modal .aa-comp-detected-chip { border-radius: 4.5px; }",
].join("\n");

function ensureComponentPickerV2Styles(doc) {
  const d = doc || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || typeof d.createElement !== "function") return;
  let el = typeof d.getElementById === "function" ? d.getElementById("aporia-comp-picker-v2-css") : null;
  if (!el) {
    el = d.createElement("style");
    el.id = "aporia-comp-picker-v2-css";
    el.setAttribute("data-aa-rev", COMP_PICKER_V2_CSS_REV);
    el.textContent = COMP_PICKER_V2_CSS_TEXT;
    d.head.appendChild(el);
  } else if (el.getAttribute("data-aa-rev") !== COMP_PICKER_V2_CSS_REV) {
    el.setAttribute("data-aa-rev", COMP_PICKER_V2_CSS_REV);
    el.textContent = COMP_PICKER_V2_CSS_TEXT;
  }
}

function inferObsidianSubModeId(app, opts, targetDoc) {
  const o = opts && typeof opts === "object" ? opts : {};
  const rawPid = String(o.sourcePluginId || "").trim();
  const catalog = Array.isArray(pipeCore && pipeCore.SUITE_COMPONENT_VISUAL_CATALOG)
    ? pipeCore.SUITE_COMPONENT_VISUAL_CATALOG
    : [];
  const exactEntry = rawPid ? catalog.find((c) => c && c.id === rawPid) : null;
  if (exactEntry && !exactEntry.isPrimaryPlugin) {
    return exactEntry.id;
  }
  const srcEl = o.sourceEl && typeof o.sourceEl.closest === "function" ? o.sourceEl : null;
  const doc = targetDoc || getDoc(srcEl);
  let candidateId = "";
  const rawName = String(o.sourcePluginName || "");
  if (/synthesis\s+matrix/i.test(rawName)) candidateId = "obsidian-synthesis-matrix";
  else if (/nested\s+tag\s+tree|tag\s+tree\s+explorer/i.test(rawName)) candidateId = "obsidian-nested-tag-tree";
  else if (/taxonomy\s+digest|\bdigest\b/i.test(rawName)) candidateId = "obsidian-taxonomy-digest";
  else if (/research\s+radar/i.test(rawName)) candidateId = "obsidian-research-radar";
  else if (/package\s+builder|share\s+kit/i.test(rawName)) candidateId = "obsidian-package-builder";
  else if (/study\s+chronicle/i.test(rawName)) candidateId = "obsidian-study-chronicle";
  else if (/command\s+center|handyman/i.test(rawName)) candidateId = "obsidian-command-center";
  else if (/literature\s+discovery|openalex\s*&\s*snowballing|living\s+frontier|citation\s+(?:&\s*bibliography\s+)?chaser|bibliography\s+chaser/i.test(rawName)) candidateId = "obsidian-living-frontier";
  else if (/library\s+sentinel/i.test(rawName)) candidateId = "obsidian-library-sentinel";
  else if (/template\s+studio|pdf\s+reader/i.test(rawName)) candidateId = "obsidian-zotero-pdf-reader";
  else if (/blueprint\s+studio/i.test(rawName)) candidateId = "obsidian-blueprint-studio";
  else if (/yaml\s+property\s+map|open\s+schema/i.test(rawName)) candidateId = "obsidian-yaml-schema";

  if (!candidateId && srcEl) {
    if (srcEl.closest(".tct-bases-matrix-root")) candidateId = "obsidian-synthesis-matrix";
    else if (srcEl.closest(".tct-tag-tree-modal")) candidateId = "obsidian-nested-tag-tree";
    else if (srcEl.closest(".tnt-digest-modal, .tnt-digest-root")) candidateId = "obsidian-taxonomy-digest";
    else if (srcEl.closest(".tpt-radar-browser-modal")) candidateId = "obsidian-research-radar";
    else if (srcEl.closest(".tzs-tpl-studio-modal")) candidateId = "obsidian-zotero-pdf-reader";
    else if (srcEl.closest(".tzs-frontier-shell, .tzs-frontier-deck, .tzs-sentinel-discovery-pane, [data-sentinel-tab='openalex'], [data-sentinel-tab='frontier'], [data-sentinel-tab='chaser']")) candidateId = "obsidian-living-frontier";
    else if (srcEl.closest(".aa-fm-schema-modal")) candidateId = "obsidian-yaml-schema";
    else if (srcEl.closest(".tpt-cc-handyman-modal")) candidateId = "obsidian-command-center";
  }
  if (!candidateId && doc && typeof doc.querySelector === "function") {
    if (doc.querySelector(".tct-tag-tree-modal")) candidateId = "obsidian-nested-tag-tree";
    else if (doc.querySelector(".tnt-digest-modal")) candidateId = "obsidian-taxonomy-digest";
    else if (doc.querySelector(".aa-fm-schema-modal")) candidateId = "obsidian-yaml-schema";
    else if (doc.querySelector(".tpt-radar-browser-modal")) candidateId = "obsidian-research-radar";
    else if (doc.querySelector(".tzs-tpl-studio-modal")) candidateId = "obsidian-zotero-pdf-reader";
    else if (doc.querySelector(".tpt-cc-handyman-modal")) candidateId = "obsidian-command-center";
  }
  if (!candidateId && app && app.workspace && typeof app.workspace.getMostRecentLeaf === "function") {
    const leaf = app.workspace.getMostRecentLeaf();
    const vt = leaf && leaf.view && typeof leaf.view.getViewType === "function" ? String(leaf.view.getViewType() || "") : "";
    const activeTab = String((leaf && leaf.view && leaf.view.activeTab) || "");
    if (vt === "taxonomy-research-radar" || vt === "tpt-research-radar") candidateId = "obsidian-research-radar";
    else if (vt === "taxonomy-library-sentinel-workspace") {
      candidateId = /openalex|frontier|discovery|snowball|chaser/i.test(activeTab)
        ? "obsidian-living-frontier"
        : "obsidian-library-sentinel";
    }
    else if (vt === "taxonomy-zotero-sync-sentinel" || vt === "taxonomy-zotero-sync-sentinel-sidebar") candidateId = "obsidian-library-sentinel";
    else if ((vt === "taxonomy-zotero-sync-cc" || vt === "taxonomy-zotero-sync-view") && /openalex|frontier|discovery|chaser/i.test(activeTab)) candidateId = "obsidian-living-frontier";
    else if (vt === "taxonomy-zotero-sync-pdf" || vt === "taxonomy-zotero-sync-pdf-annotations" || vt === "taxonomy-zotero-sync-media") candidateId = "obsidian-zotero-pdf-reader";
    else if (
      vt === "taxonomy-synthesis-matrix" ||
      (vt === "bases" &&
        ((leaf.view && leaf.view.containerEl && typeof leaf.view.containerEl.querySelector === "function" && leaf.view.containerEl.querySelector(".tct-bases-matrix-root")) ||
          (leaf.view && leaf.view.file && leaf.view.file.extension === "base")))
    ) {
      candidateId = "obsidian-synthesis-matrix";
    } else if (vt === "taxonomy-command-center" || vt === "tpt-command-center") {
      if (/package|share/i.test(activeTab)) candidateId = "obsidian-package-builder";
      else if (/chronicle/i.test(activeTab)) candidateId = "obsidian-study-chronicle";
      else candidateId = "obsidian-command-center";
    } else if ((vt === "atelier-organon-view" || vt === "atelier-organon-workbench") && /blueprint/i.test(activeTab)) {
      candidateId = "obsidian-blueprint-studio";
    }
  }
  if (candidateId) {
    const subSpec = catalog.find((c) => c && c.id === candidateId);
    if (subSpec && (!rawPid || subSpec.pluginId === rawPid || subSpec.repo === rawPid)) {
      return subSpec.id;
    }
  }
  return rawPid || "taxonomy-pdf-triage";
}

class SuiteComponentPickerModal extends Modal {
  constructor(app, opts) {
    super(app);
    this.opts = opts && typeof opts === "object" ? opts : {};
    this.selectedId = String(this.opts.selectedId || "atelier-organon");
    this.detectedId = String(this.opts.detectedId || "");
    this.platformFilter = "all";
    this.stageFilter = "all";
    this.query = "";
  }

  onOpen() {
    this.modalEl.addClass("aa-pipe-modal");
    this.modalEl.addClass("aa-comp-picker-modal");
    if (this.scope && typeof this.scope.register === "function") {
      this.scope.register([], "Escape", (ev) => {
        if (ev) {
          ev.__aaEscapeHandled = true;
          try {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
          } catch (_) {}
        }
        const d = getDoc(this.containerEl || this.modalEl);
        if (d) {
          d.__aaModalClosedOnTick = true;
          Promise.resolve().then(() => {
            d.__aaModalClosedOnTick = false;
          });
        }
        this.close();
        return false;
      });
    }
    this.render();
  }

  render() {
    const box = this.contentEl;
    box.empty();
    ensureComponentPickerV2Styles(getDoc(box));
    const theme = getTheme(box);
    const isLight = theme === "light";
    const catalog = pipeCore.SUITE_COMPONENT_VISUAL_CATALOG;
    const stageSections = Array.isArray(pipeCore.SUITE_COMPONENT_STAGE_SECTIONS)
      ? pipeCore.SUITE_COMPONENT_STAGE_SECTIONS
      : [];
    const resolvedSelId = this.selectedId ? pipeCore.resolveComponentVisualSpec(this.selectedId, theme).id : "";
    const resolvedDetId = this.detectedId ? pipeCore.resolveComponentVisualSpec(this.detectedId, theme).id : "";

    // Row 1: Unified Branded Bento Header + [BETA] [Orb]
    const uhead = renderUnifiedHeader(box, this.app, {
      variant: "modal",
      inModal: true,
      extraClass: "aa-comp-head",
      tone: "aporia",
      stageId: "l5-ai",
      microLabel: "SUITE",
      bentoSvg: pipeCore.renderPipelineHeaderBentoSVG(theme),
      title: "Choose Aporia Atelier Component",
      subtitle: `Color-keyed across L0 → L5 Research Pipeline stages (${catalog.length} plugins & workspace modes across Obsidian, Zotero 7–11, and CLI / MCP).`,
    });
    const headRight = uhead.rightEl;
    appendBetaBadge(headRight, this.app, {
      sourcePluginId: this.selectedId,
      sourcePluginName: "Component Picker",
      onClick: () => this.close(),
    });
    const orb = headRight.createEl("button", {
      type: "button",
      cls: "aa-pipe-orb-btn aa-pipe-orb-seal",
      attr: {
        "aria-label": APORIA_UNIFIED_ORB_TIP,
        "data-tooltip-position": "bottom",
        "data-tooltip-delay": "160",
      },
    });
    appendSafeSvg(orb, renderAporiaEmblemSvg(theme, 24));

    // Row 2: Command-Center-Style Underline Platform Tabs + Live Search
    const bar = box.createDiv({ cls: "aa-comp-filter-bar" });
    const tabs = bar.createDiv({ cls: "aa-underline-tabs" });
    const tabDefs = [
      ["all", `All (${catalog.length})`],
      ["obsidian", `Obsidian (${catalog.filter((c) => c.platform === "obsidian").length})`],
      ["zotero", `Zotero 7–11 (${catalog.filter((c) => c.platform === "zotero").length})`],
      ["mcp", `CLI & MCP (${catalog.filter((c) => c.platform === "mcp").length})`],
    ];
    for (const [tId, tLbl] of tabDefs) {
      const tb = tabs.createEl("button", {
        type: "button",
        cls: `aa-underline-tab${this.platformFilter === tId ? " is-active" : ""}`,
        text: tLbl,
      });
      tb.addEventListener("click", () => {
        this.platformFilter = tId;
        this.render();
      });
    }

    const searchInp = bar.createEl("input", {
      type: "search",
      cls: "aa-comp-search",
      value: this.query,
      attr: {
        placeholder: "Filter by name, mode (Matrix, Radar…), L0..L5, or role…",
        "aria-label": "Filter Aporia Atelier components and workspace modes",
      },
    });

    // Row 3: Avionics 5.5px Stage Filter Rail (All Stages | L0 .. L5)
    if (stageSections.length > 0) {
      const stageRail = box.createDiv({ cls: "aa-comp-stage-rail" });
      stageRail.createSpan({ cls: "aa-comp-stage-kicker", text: "STAGE:" });
      const allChip = stageRail.createEl("button", {
        type: "button",
        cls: `aa-comp-stage-chip${this.stageFilter === "all" ? " is-active" : ""}`,
        text: "All Stages",
      });
      allChip.setAttribute("aria-pressed", this.stageFilter === "all" ? "true" : "false");
      allChip.addEventListener("click", () => {
        this.stageFilter = "all";
        this.render();
      });
      for (const sec of stageSections) {
        const countInPlat = catalog.filter(
          (c) => c.layer === sec.layer && (this.platformFilter === "all" || c.platform === this.platformFilter)
        ).length;
        if (!countInPlat) continue;
        const active = this.stageFilter === sec.layer;
        const chip = stageRail.createEl("button", {
          type: "button",
          cls: `aa-comp-stage-chip${active ? " is-active" : ""}`,
          text: `${sec.layer} (${countInPlat})`,
        });
        chip.setAttribute("aria-pressed", active ? "true" : "false");
        const chipColor = isLight ? sec.colorLight : sec.colorDark;
        setCssVar(chip, "--aa-stage-chip-c", chipColor);
        setCssVar(chip, "--aa-stage-chip-bg", isLight ? "rgba(109, 40, 217, 0.08)" : "rgba(167, 139, 250, 0.14)");
        chip.addEventListener("click", () => {
          this.stageFilter = active ? "all" : sec.layer;
          this.render();
        });
      }
    }

    const gridHost = box.createDiv({ cls: "aa-comp-grid-host" });

    const renderCardInto = (grid, item) => {
      const spec = pipeCore.resolveComponentVisualSpec(item.id, theme);
      const isSel = Boolean(resolvedSelId && item.id === resolvedSelId);
      const isDet = Boolean(resolvedDetId && item.id === resolvedDetId);
      const card = grid.createEl("button", {
        type: "button",
        cls: `aa-comp-card${isSel ? " is-selected" : ""}`,
      });
      setCssVar(card, "--aa-comp-c", spec.accent);
      setCssVar(card, "--aa-comp-bg", spec.bg);
      setCssVar(card, "--aa-comp-bd", spec.border);

      const iconWrap = card.createDiv({ cls: "aa-comp-card-icon" });
      appendSafeSvg(iconWrap, pipeCore.renderComponentLevelIconSVG(item.id, { theme, size: 30 }));

      const bodyCol = card.createDiv({ cls: "aa-comp-card-body" });
      const topRow = bodyCol.createDiv({ cls: "aa-comp-card-top" });
      const pill = topRow.createSpan({ cls: "aa-comp-lvl-pill", text: item.pillLabel });
      setCssVar(pill, "--aa-comp-c", spec.accent);
      setCssVar(pill, "--aa-comp-bg", spec.bg);
      setCssVar(pill, "--aa-comp-bd", spec.border);

      topRow.createSpan({ cls: "aa-comp-plat-chip", text: item.platformLabel });
      if (isDet) {
        topRow.createSpan({ cls: "aa-comp-detected-chip", text: "Active View" });
      }
      if (isSel) {
        topRow.createSpan({ cls: "aa-comp-check-chip", text: "✓ Selected" });
      }

      bodyCol.createDiv({ cls: "aa-comp-card-name", text: item.name });
      bodyCol.createDiv({ cls: "aa-comp-card-role", text: item.role });

      card.addEventListener("click", () => {
        if (typeof this.opts.onSelect === "function") {
          this.opts.onSelect(item);
        }
        this.close();
      });
    };

    const drawGrid = () => {
      gridHost.empty();
      const q = this.query.trim().toLowerCase();
      const filtered = catalog.filter((c) => {
        if (this.platformFilter !== "all" && c.platform !== this.platformFilter) return false;
        if (this.stageFilter !== "all" && c.layer !== this.stageFilter) return false;
        if (q) {
          const aliasesStr = Array.isArray(c.aliases) ? c.aliases.join(" ") : "";
          const hay = `${c.name} ${c.layer} ${c.pillLabel} ${c.platformLabel} ${c.repo} ${c.role} ${aliasesStr}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (!filtered.length) {
        gridHost.createDiv({ cls: "aa-comp-empty", text: "No plugins or workspace modes match your filter." });
        return;
      }

      if (stageSections.length > 0) {
        for (const sec of stageSections) {
          const secItems = filtered.filter((c) => c.layer === sec.layer);
          if (!secItems.length) continue;
          const secWrap = gridHost.createDiv({ cls: "aa-comp-sec-wrap" });
          const secHead = secWrap.createDiv({ cls: "aa-comp-sec-head" });
          setCssVar(secHead, "--aa-sec-c", isLight ? sec.colorLight : sec.colorDark);
          secHead.createSpan({ cls: "aa-comp-sec-dot" });
          secHead.createSpan({ cls: "aa-comp-sec-title", text: sec.title });
          secHead.createSpan({ cls: "aa-comp-sec-rule" });
          secHead.createSpan({ cls: "aa-comp-sec-count", text: String(secItems.length) });
          const grid = secWrap.createDiv({ cls: "aa-comp-grid" });
          for (const item of secItems) {
            renderCardInto(grid, item);
          }
        }
      } else {
        const grid = gridHost.createDiv({ cls: "aa-comp-grid" });
        for (const item of filtered) {
          renderCardInto(grid, item);
        }
      }
    };

    searchInp.addEventListener("input", () => {
      this.query = searchInp.value;
      drawGrid();
    });
    searchInp.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowDown") {
        const firstCard = gridHost.querySelector(".aa-comp-card");
        if (firstCard && typeof firstCard.focus === "function") {
          ev.preventDefault();
          firstCard.focus();
        }
      } else if (ev.key === "Enter") {
        const firstCard = gridHost.querySelector(".aa-comp-card");
        if (firstCard && typeof firstCard.click === "function") {
          ev.preventDefault();
          firstCard.click();
        }
      }
    });
    drawGrid();

    const foot = box.createDiv({ cls: "aa-pipe-footer" });
    foot.createDiv({
      cls: "aa-pipe-cell-muted",
      text: isLight
        ? "Tip: Sub-modes (Synthesis Matrix, Command Center, Radar, Digest, Tag Tree) route issues automatically to their parent repository."
        : "Tip: Sub-modes (Synthesis Matrix, Command Center, Radar, Digest, Tag Tree) route issues automatically to their parent repository.",
    });
    foot.createDiv({ cls: "aa-pipe-footer-spacer" });
    const cancelBtn = foot.createEl("button", { type: "button", cls: "aa-pipe-nav-btn", text: "Cancel" });
    cancelBtn.addEventListener("click", () => this.close());

    scheduleInWin(getDoc(searchInp), () => {
      const selCard = gridHost.querySelector(".aa-comp-card.is-selected");
      if (selCard && typeof selCard.scrollIntoView === "function") {
        try { selCard.scrollIntoView({ block: "nearest" }); } catch (_) {}
      }
      if (searchInp.isConnected) {
        try { searchInp.focus(); } catch (_) {}
      }
    }, 20);
  }
}

function openSuiteComponentPickerModal(app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const m = new SuiteComponentPickerModal(app, o);
  return openModalInHostDoc(m, o.sourceEl || o.targetDoc || null);
}

function renderTargetComponentTriggerButton(parent, app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  ensureComponentPickerV2Styles(getDoc(parent));
  const theme = getTheme(parent);
  let currentSpec = pipeCore.resolveComponentVisualSpec(o.selectedId || "atelier-organon", theme);

  const btn = parent.createEl("button", { type: "button", cls: "aa-comp-trigger-btn" });
  const paint = (idOrRepo) => {
    currentSpec = pipeCore.resolveComponentVisualSpec(idOrRepo, getTheme(btn));
    btn.empty();
    setCssVar(btn, "--aa-comp-c", currentSpec.accent);
    setCssVar(btn, "--aa-comp-bg", currentSpec.bg);
    setCssVar(btn, "--aa-comp-bd", currentSpec.border);

    const iconHost = btn.createSpan({ cls: "aa-comp-trigger-icon" });
    appendSafeSvg(iconHost, pipeCore.renderComponentLevelIconSVG(currentSpec.id, { theme: getTheme(btn), size: 24 }));

    const textCol = btn.createSpan({ cls: "aa-comp-trigger-copy" });
    const topLine = textCol.createSpan({ cls: "aa-comp-trigger-top" });
    const pill = topLine.createSpan({ cls: "aa-comp-lvl-pill", text: currentSpec.pillLabel });
    setCssVar(pill, "--aa-comp-c", currentSpec.accent);
    setCssVar(pill, "--aa-comp-bg", currentSpec.bg);
    setCssVar(pill, "--aa-comp-bd", currentSpec.border);
    topLine.createSpan({ cls: "aa-comp-trigger-name", text: currentSpec.name });
    topLine.createSpan({ cls: "aa-comp-plat-chip", text: currentSpec.platformLabel });

    btn.createSpan({ cls: "aa-comp-trigger-chev", text: "Choose ▾" });
    btn.setAttribute("aria-label", `Target Component: ${currentSpec.name} (${currentSpec.layer} · ${currentSpec.platformLabel}) — Click to open visual component picker`);
  };
  paint(currentSpec.id);

  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    openSuiteComponentPickerModal(app, {
      selectedId: currentSpec.id,
      detectedId: o.detectedId || "",
      sourceEl: btn,
      onSelect: (chosen) => {
        paint(chosen.id);
        if (typeof o.onSelect === "function") o.onSelect(chosen);
      },
    });
  });

  return { buttonEl: btn, update: paint, getSelected: () => currentSpec };
}

class AporiaOfflineIssueModal extends Modal {
  constructor(app, opts) {
    super(app);
    this.opts = opts && typeof opts === "object" ? opts : {};
    this.targetDoc = (this.opts && this.opts.targetDoc) || getDoc(this.opts && this.opts.sourceEl);
    this.showHelp = false;
    this._titleInput = null;
  }

  focusForm() {
    try {
      const doc = getDoc(this.modalEl || this.contentEl);
      const win = doc && doc.defaultView ? doc.defaultView : null;
      if (win && typeof win.focus === "function") win.focus();
      if (this._titleInput && typeof this._titleInput.focus === "function") {
        this._titleInput.focus();
      }
    } catch (_) {}
  }

  onOpen() {
    _activeOfflineIssueModal = this;
    if (this.app && typeof this.app === "object") {
      this.app.__aporiaActiveOfflineIssueModal = this;
    }
    if (this.targetDoc && this.targetDoc.body && this.containerEl && this.containerEl.ownerDocument !== this.targetDoc) {
      try { this.targetDoc.body.appendChild(this.containerEl); } catch (_) {}
    }
    this.modalEl.addClass("aa-pipe-modal", "aa-offline-issue-modal");
    if (this.scope && typeof this.scope.register === "function") {
      this.scope.register([], "Escape", (ev) => {
        const d = getDoc(this.containerEl || this.modalEl);
        if ((ev && ev.__aaEscapeHandled) || (d && d.__aaModalClosedOnTick) || !isTopmostModalInDoc(this.containerEl || this.modalEl)) {
          return false;
        }
        if (ev) ev.__aaEscapeHandled = true;
        if (d) {
          d.__aaModalClosedOnTick = true;
          Promise.resolve().then(() => {
            d.__aaModalClosedOnTick = false;
          });
        }
        this.close();
        return false;
      });
    }
    const box = this.contentEl;
    box.empty();
    const theme = getTheme(box);
    const isLight = theme === "light";
    const pid = inferObsidianSubModeId(this.app, this.opts, this.targetDoc);
    let selectedEntry = pipeCore.resolveComponentVisualSpec(pid, theme);
    const sourceInfo = FALLBACK_REPO_MAP[pid] || { repo: selectedEntry.repo, name: selectedEntry.isPrimaryPlugin ? (this.opts.sourcePluginName || selectedEntry.name) : selectedEntry.name };
    const manifests = (this.app && this.app.plugins && this.app.plugins.manifests) || {};
    const suiteLines = Object.keys(FALLBACK_REPO_MAP)
      .filter((id) => Boolean(manifests[id]))
      .map((id) => `- \`${id}\`: v${manifests[id].version || "?"}`);

    let issueType = this.opts.issueType === "feature" || this.opts.issueType === "suggestion" ? this.opts.issueType : "bug";

    const uhead = renderUnifiedHeader(box, this.app, {
      variant: "modal",
      inModal: true,
      extraClass: "aa-pipe-head",
      tone: "doctor",
      stageId: "l5-doctor",
      guideId: "suite-doctor",
      bentoSvg: pipeCore && typeof pipeCore.renderStudioGuideBentoLogoSVG === "function"
        ? pipeCore.renderStudioGuideBentoLogoSVG("suite-doctor", theme)
        : renderDoctorBentoSvg(theme),
      title: `Suite Doctor & Feedback Helper — ${sourceInfo.name}`,
      subtitle: "Privacy-scrubbed Bug, Feature Request, and Suggestion studio with Capture Cart integration.",
    });
    const headRight = uhead.rightEl;
    appendBetaBadge(headRight, this.app, {
      sourcePluginId: pid,
      sourcePluginName: sourceInfo.name,
      onClick: () => this.focusForm(),
    });
    appendCaptureCartButton(headRight, this.app, {
      compact: true,
      sourcePluginId: pid,
      sourcePluginName: sourceInfo.name,
    });
    const helpBtn = headRight.createEl("button", { type: "button", cls: "aa-guide-icon-btn is-compact" });
    helpBtn.setAttribute("aria-label", "Toggle Suite Doctor Quick Help");
    helpBtn.setAttribute("data-tooltip-position", "bottom");
    appendSafeSvg(helpBtn, renderHelpCircleSvg(13));

    const orbBtn = headRight.createEl("button", {
      type: "button",
      cls: "aa-pipe-orb-btn aa-pipe-orb-seal",
    });
    orbBtn.setAttribute("aria-label", APORIA_UNIFIED_ORB_TIP);
    orbBtn.setAttribute("data-tooltip-position", "bottom");
    appendSafeSvg(orbBtn, renderAporiaEmblemSvg(theme, 24));

    // Command-Center-Style Tab Bar with Bug / Feature / Suggestion right-aligned below Orb/Brand cluster
    const tabRow = box.createDiv({ cls: "aa-doc-tab-strip" });
    const leftTools = tabRow.createDiv({ cls: "aa-doc-tab-left" });
    const snapBtn = leftTools.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📸 Snap Screen" });
    snapBtn.addEventListener("click", () => {
      void triggerSuiteWideBlurredSnap(this.app, {
        sourcePluginId: selectedEntry.id,
        sourcePluginName: selectedEntry.name,
        targetDoc: getDoc(snapBtn),
      });
    });
    const modeRow = tabRow.createDiv({ cls: "aa-underline-tabs is-right" });
    const modeBtns = {};
    for (const [mId, mLbl] of [["bug", "🐛 Bug Report"], ["feature", "✨ Feature Request"], ["suggestion", "💡 Suggestion"]]) {
      const mb = modeRow.createEl("button", {
        type: "button",
        cls: `aa-underline-tab${mId === issueType ? " is-active" : ""}`,
        text: mLbl,
      });
      mb.addEventListener("click", () => {
        issueType = mId;
        for (const [k, el] of Object.entries(modeBtns)) el.toggleClass("is-active", k === issueType);
        refreshPreview();
      });
      modeBtns[mId] = mb;
    }

    const helpCard = box.createDiv({
      cls: "aa-pipe-info-box aa-hidden",
      attr: { style: "margin:0 0 10px;" },
    });
    helpCard.createDiv({ cls: "aa-pipe-box-title", text: "Suite Doctor Privacy & Routing Guide" });
    const helpUl = helpCard.createEl("ul", { cls: "aa-pipe-wf-list" });
    [
      "Automatic Scrubber: Zero note prose is ever collected automatically, and the scrubber strips API keys, local paths, obsidian:// URIs, emails, and Zotero numeric library IDs.",
      "Level-Colored Component Picker: Click the Target Component card below to pick any of the 41 Aporia Atelier plugins & workspace modes grouped by L0–L5 stage color.",
      "Capture Cart Integration: Snap blurred UI screenshots from any screen into your Capture Cart, then copy or download redacted PNGs for GitHub.",
    ].forEach((txt) => helpUl.createEl("li", { text: txt }));

    helpBtn.addEventListener("click", () => {
      if (typeof pipeCore.getStudioGuideSpec === "function") {
        openStudioGuideModal(this.app, "suite-doctor", { sourceEl: helpBtn });
        return;
      }
      this.showHelp = !this.showHelp;
      helpBtn.toggleClass("is-active", this.showHelp);
      helpCard.toggleClass("aa-hidden", !this.showHelp);
    });

    const formGrid = box.createDiv({ cls: "aa-doc-form-grid" });
    const compField = formGrid.createDiv({ cls: "aa-doc-field" });
    compField.createEl("label", { cls: "aa-doc-label", text: "Target Component" });
    renderTargetComponentTriggerButton(compField, this.app, {
      selectedId: selectedEntry.id,
      detectedId: pid,
      onSelect: (chosen) => {
        selectedEntry = pipeCore.resolveComponentVisualSpec(chosen.id, theme);
        refreshPreview();
      },
    });

    const titleField = formGrid.createDiv({ cls: "aa-doc-field is-grow" });
    titleField.createEl("label", { cls: "aa-doc-label", text: "Title" });
    const titleIn = titleField.createEl("input", {
      type: "text",
      cls: "aa-doc-text-input",
      attr: { placeholder: "Short, clear summary…" },
      value: this.opts.activeIssue ? `[${selectedEntry.name}] ${scrubFallbackText(this.opts.activeIssue).slice(0, 72)}` : "",
    });
    this._titleInput = titleIn;

    const bodyField = box.createDiv({ cls: "aa-doc-field" });
    bodyField.createEl("label", { cls: "aa-doc-label", text: "Details & Steps" });
    const bodyTa = bodyField.createEl("textarea", {
      cls: "aa-doc-textarea-comfort",
      attr: {
        rows: "5",
        placeholder: "Describe what happened (or your feature/UI suggestion) and steps to reproduce…",
      },
    });
    if (this.opts.activeIssue) bodyTa.value = scrubFallbackText(this.opts.activeIssue);

    const irbState = { entries: [], enabled: false, corruptError: "" };
    const loadIrbStoreFailClosed = async () => {
      const loaded = await loadObsidianIrbShieldFailClosed(this.app);
      irbState.entries = loaded.entries || [];
      irbState.enabled = Boolean(loaded.enabled);
      irbState.corruptError = loaded.corruptError || "";
    };
    const scrubRawTextWithIrb = (rawStr, maxLen) => {
      const base = String(rawStr == null ? "" : rawStr);
      let s = scrubFallbackText(typeof maxLen === "number" ? base.slice(0, maxLen) : base);
      if (irbState.enabled && irbState.entries.length) {
        const irbMod = typeof globalThis !== "undefined" ? globalThis.AporiaIrbShieldCore : null;
        if (irbMod && typeof irbMod.scrubTextWithShield === "function") {
          const res = irbMod.scrubTextWithShield(s, { enabled: true, entries: irbState.entries });
          if (res && typeof res.text === "string") s = res.text;
        } else {
          for (const ent of irbState.entries) {
            const esc = ent.real
              .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
              .replace(/[\s_]+/g, "[\\s_]+")
              .replace(/['\u2018\u2019]/g, "['\\u2018\\u2019]");
            s = s.replace(new RegExp(esc, "giu"), () => ent.pseudonym);
          }
        }
      }
      return s;
    };
    const scrubWithIrb = (rawStr) => neutralizeFallbackBreakouts(scrubRawTextWithIrb(rawStr, 8192));

    const exportOfflineCartToTempFolder = () => {
      try {
        const nodeReq = getSafeDesktopRequire();
        if (!nodeReq) return null;
        const fsMod = nodeReq("fs");
        const osMod = nodeReq("os");
        const pathMod = nodeReq("path");
        const electron = nodeReq("electron");
        const cartItems = getObsidianCaptureCartStore(this.app).items;
        if (!cartItems.length) return null;
        const baseTmp = osMod.tmpdir();
        const outDir =
          typeof fsMod.mkdtempSync === "function"
            ? fsMod.mkdtempSync(pathMod.join(baseTmp, "aporia-atelier-report-"))
            : (() => {
                const d = pathMod.join(baseTmp, `aporia-atelier-report-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
                fsMod.mkdirSync(d, { recursive: true, mode: 0o700 });
                return d;
              })();
        try {
          if (typeof fsMod.chmodSync === "function") fsMod.chmodSync(outDir, 0o700);
        } catch (_) {}
        const resolvedRoot = pathMod.resolve(outDir) + pathMod.sep;
        let written = 0;
        const usedNames = new Set();
        for (let i = 0; i < cartItems.length; i++) {
          const it = cartItems[i];
          const baseClean = pathMod
            .basename(String(it.filename || `capture_${i + 1}.png`))
            .replace(/\.\.+/g, "_")
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .slice(0, 72) || `capture_${i + 1}.png`;
          let finalName = baseClean;
          let dupIdx = 2;
          while (usedNames.has(finalName.toLowerCase())) {
            finalName = `${dupIdx++}_${baseClean}`;
          }
          usedNames.add(finalName.toLowerCase());
          const outPath = pathMod.resolve(outDir, finalName);
          if (!outPath.startsWith(resolvedRoot)) continue;
          if (it.isImage && (it.redactedDataUrl || it.origDataUrl)) {
            const bytes = sharedDataUrlToBytes(it.redactedDataUrl || it.origDataUrl);
            fsMod.writeFileSync(outPath, bytes, { mode: 0o600 });
            written++;
          } else if (it.rawBytes instanceof Uint8Array) {
            if (containsIrbShieldSchemaText(it.rawBytes)) continue;
            const isTextual = /\.(md|txt|json|log|csv|svg)$/i.test(finalName);
            if (isTextual && typeof TextDecoder === "function" && typeof TextEncoder === "function") {
              const txt = new TextDecoder("utf-8", { fatal: false }).decode(it.rawBytes);
              const scrubbedTxt = scrubRawTextWithIrb(txt, null);
              fsMod.writeFileSync(outPath, new TextEncoder().encode(scrubbedTxt), { mode: 0o600 });
            } else {
              fsMod.writeFileSync(outPath, it.rawBytes, { mode: 0o600 });
            }
            written++;
          }
        }
        if (written > 0 && electron && electron.shell && typeof electron.shell.openPath === "function") {
          void electron.shell.openPath(outDir);
        }
        return written > 0 ? { outDir, written } : null;
      } catch (_) {
        return null;
      }
    };

    const irbWarnBox = box.createDiv({
      cls: "aa-pipe-info-box aa-hidden",
      attr: { style: "margin:6px 0;border-color:#ef4444;color:#f87171;" },
    });

    const cartStripHost = box.createDiv({ cls: "aa-doc-cart-strip-host", attr: { style: "margin:6px 0;" } });
    const renderCartStrip = () => {
      cartStripHost.empty();
      const cartItems = getObsidianCaptureCartStore(this.app).items;
      if (!cartItems.length) return;
      const unredactedImgs = cartItems.filter(
        (it) =>
          it &&
          it.isImage &&
          it.origDataUrl &&
          !it.blurVeilApplied &&
          !it.redacted &&
          (!Array.isArray(it.rects) || it.rects.length === 0) &&
          !/\.svg$/i.test(String(it.filename || ""))
      );
      const wrap = cartStripHost.createDiv({
        cls: "ao-doc-cart-wrap is-populated",
        attr: { style: "border:1px solid rgba(16,185,129,0.45);border-radius:9px;padding:8px 10px;background:rgba(16,185,129,0.06);" },
      });
      const topR = wrap.createDiv({ attr: { style: "display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between;" } });
      const leftHead = topR.createDiv({ attr: { style: "display:flex;align-items:center;gap:6px;flex-wrap:wrap;" } });
      leftHead.createSpan({
        attr: { style: "font-weight:700;font-size:12px;" },
        text: `🛒 Capture Cart Ready (${cartItems.length} file${cartItems.length === 1 ? "" : "s"})`,
      });
      if (unredactedImgs.length > 0) {
        leftHead.createSpan({
          cls: "aa-cart-item-safe is-unredacted",
          text: `⚠️ Unredacted (${unredactedImgs.length})`,
        });
      }
      const actsR = topR.createDiv({ attr: { style: "display:flex;gap:6px;flex-wrap:wrap;" } });
      if (unredactedImgs.length > 0) {
        const smartBtn = actsR.createEl("button", {
          type: "button",
          cls: "aa-cart-mini-btn is-smart",
          text: `✨ Smart Black-out (${unredactedImgs.length})`,
        });
        smartBtn.setAttribute(
          "aria-label",
          "Scan all unredacted pasted/attached images locally ($0.00, 0 pixels sent off-device) and place starting blackout bars"
        );
        smartBtn.addEventListener("click", async () => {
          const d = getDoc(smartBtn);
          const count = await autoSmartBlackoutCartItems(unredactedImgs, d);
          notifyCaptureCartChanged(this.app);
          showWindowAwareNotice(
            d,
            count > 0
              ? `✨ Smart Black-out ($0 Local) redacted ${count} image(s) — verify with 👁️ 1:1.`
              : "No dense text regions detected — open Cart to drag manual bars."
          );
        });
      }
      const openCartBtn = actsR.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: `🛒 Open Cart (${cartItems.length})` });
      openCartBtn.addEventListener("click", () => {
        openCaptureCartDrawer(this.app, { sourcePluginId: selectedEntry.id, sourcePluginName: selectedEntry.name, targetDoc: getDoc(openCartBtn) });
      });
      if (cartItems.length === 1 && cartItems[0].isImage) {
        const cpPng = actsR.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "📋 Copy PNG" });
        cpPng.addEventListener("click", async () => {
          const ok = await copyCartPngToClipboard(cartItems[0].redactedDataUrl || cartItems[0].origDataUrl, getDoc(cpPng));
          showWindowAwareNotice(getDoc(cpPng), ok ? "📸 Copied redacted PNG — press Ctrl+V on GitHub." : "Use 💾 Save PNG.");
        });
        const svPng = actsR.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: "💾 Save PNG" });
        svPng.addEventListener("click", () => {
          downloadCartItemToBrowser(getDoc(svPng), cartItems[0]);
        });
      } else {
        const expBtn = actsR.createEl("button", { type: "button", cls: "aa-cart-mini-btn", text: `📂 Export to Folder (${cartItems.length})` });
        expBtn.addEventListener("click", async () => {
          await loadIrbStoreFailClosed();
          if (irbState.corruptError) {
            refreshPreview();
            showWindowAwareNotice(getDoc(expBtn), "⛔ Blocked by fail-closed IRB Shield — fix _IRB_Key_Local_Only/pseudonyms.json first.");
            return;
          }
          const res = exportOfflineCartToTempFolder();
          if (res) {
            showWindowAwareNotice(getDoc(expBtn), `📂 Exported ${res.written} scrubbed file(s) to private 0700 temp folder — drag onto GitHub.`);
          } else {
            let saved = 0;
            for (const it of cartItems) {
              if (downloadCartItemToBrowser(getDoc(expBtn), it, { scrubIrbText: (t) => scrubRawTextWithIrb(t, null) })) saved++;
            }
            showWindowAwareNotice(getDoc(expBtn), `💾 Downloaded ${saved} scrubbed file(s) — drag & drop onto GitHub.`);
          }
        });
      }
      const listWrap = wrap.createDiv({ attr: { style: "display:flex;flex-direction:column;gap:4px;margin-top:6px;" } });
      cartItems.forEach((it, idx) => {
        const nBars = Array.isArray(it.rects) ? it.rects.length : 0;
        const prot = Boolean(it.blurVeilApplied || it.redacted || nBars > 0);
        const itemRow = listWrap.createDiv({
          cls: "aa-cart-item-head",
          attr: { style: "display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;" },
        });
        itemRow.createSpan({ cls: "aa-cart-item-step", text: `#${idx + 1}` });
        itemRow.createSpan({ cls: "aa-cart-item-fn", text: String(it.filename || `capture_${idx + 1}.png`) });
        if (prot || it.isImage) {
          itemRow.createSpan({
            cls: `aa-cart-item-safe${!prot && it.isImage ? " is-unredacted" : ""}`,
            text: it.blurVeilApplied
              ? (nBars > 0 ? `Blurred + ${nBars} bar${nBars === 1 ? "" : "s"} ✓` : "Blurred ✓")
              : nBars > 0
              ? `Redacted (${nBars}) ✓`
              : prot
              ? "Redacted ✓"
              : "⚠️ Unredacted",
          });
        }
        if (cartItems.length > 1) {
          const moveStep = (delta) => {
            const targetIdx = idx + delta;
            if (targetIdx < 0 || targetIdx >= cartItems.length) return;
            const tmp = cartItems[idx];
            cartItems[idx] = cartItems[targetIdx];
            cartItems[targetIdx] = tmp;
            renumberCartItems(cartItems);
            notifyCaptureCartChanged(this.app);
          };
          if (idx > 0) {
            const upB = itemRow.createEl("button", { type: "button", cls: "aa-cart-item-mv", text: "▲" });
            upB.setAttribute("aria-label", "Move capture step earlier");
            upB.addEventListener("click", () => moveStep(-1));
          }
          if (idx < cartItems.length - 1) {
            const dnB = itemRow.createEl("button", { type: "button", cls: "aa-cart-item-mv", text: "▼" });
            dnB.setAttribute("aria-label", "Move capture step later");
            dnB.addEventListener("click", () => moveStep(1));
          }
        }
      });
      wrap.createDiv({
        attr: { style: "margin-top:5px;font-size:11px;opacity:0.88;" },
        text: cartItems.length === 1 && cartItems[0].isImage
          ? "NEXT STEP: Clicking Open on GitHub copies your redacted PNG to the clipboard so you can press Ctrl+V directly inside the GitHub issue box."
          : "NEXT STEP: Clicking Open on GitHub exports all files silently into a private 0700 folder so you can drag & drop them onto GitHub.",
      });
    };

    const buildBody = () => {
      const cartItems = getObsidianCaptureCartStore(this.app).items;
      const rawDesc = bodyTa.value.trim();
      const autoSteps =
        !rawDesc && issueType === "bug" && cartItems.some((c) => c && c.caption)
          ? cartItems
              .map((c, idx) => ({
                idx: idx + 1,
                cap: c && c.caption ? scrubWithIrb(String(c.caption).replace(/[\r\n]+/g, " ").replace(/`/g, "'").trim()) : "",
                where: [scrubWithIrb(c.sourcePluginName || ""), scrubWithIrb(c.activeTab || "")].filter(Boolean).join(" · "),
                fn: scrubWithIrb(c.filename || `capture_${idx + 1}.png`).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 72),
              }))
              .filter((x) => x.cap.length > 0)
              .map((x) => `${x.idx}. ${x.where ? "[" + x.where + "] " : ""}${x.cap} (\`${x.fn}\`)`)
              .join("\n")
          : "";
      const desc = rawDesc ? scrubWithIrb(rawDesc) : (autoSteps || "(Describe your report or suggestion)");
      const heading = issueType === "feature" ? "### Feature Request" : issueType === "suggestion" ? "### Suggestion" : "### Summary";
      const attLines = cartItems.length
        ? [
            "",
            "### Capture Cart Attachments",
            ...cartItems.map((c, i) => {
              const safeFn = scrubWithIrb(c.filename || `capture_${i + 1}.png`).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 72);
              const safeWhere = [scrubWithIrb(c.sourcePluginName || ""), scrubWithIrb(c.activeTab || "")].filter(Boolean).join(" · ");
              const safeCap = c.caption ? scrubWithIrb(String(c.caption).replace(/[\r\n]+/g, " ").trim()) : "";
              return `${i + 1}. \`${safeFn}\`${safeWhere ? ` — **${safeWhere}**` : ""}${safeCap ? `: ${safeCap}` : ""}`;
            }),
          ]
        : [];
      return [
        heading,
        desc,
        ...attLines,
        "",
        "### Environment (Privacy-Scrubbed)",
        `- **Target:** ${selectedEntry.name} (\`${selectedEntry.repo}\` · ${selectedEntry.layer})`,
        `- **Source Plugin:** ${scrubWithIrb(sourceInfo.name)} (\`${pid}\`)`,
        ...suiteLines,
        "",
        "_Generated via Aporia Atelier Suite Doctor · Privacy Scrubbed (0 keys, 0 local paths, 0 note text)._",
      ].join("\n");
    };

    const previewHead = box.createDiv({
      cls: "aa-pipe-box-title",
      attr: { style: "margin:6px 0 4px;display:flex;justify-content:space-between;align-items:center;" },
      text: `Privacy-Scrubbed Markdown Preview → ${selectedEntry.name} (${selectedEntry.repo})`,
    });
    const previewPre = box.createEl("pre", {
      attr: {
        style: "margin:0 0 10px;padding:8px 10px;max-height:140px;overflow:auto;border-radius:8px;border:1px solid var(--background-modifier-border);background:var(--background-secondary);font-family:var(--font-monospace);font-size:11px;white-space:pre-wrap;word-break:break-word;",
      },
    });

    const row = box.createDiv({ attr: { style: "display:flex;gap:8px;flex-wrap:wrap;align-items:center;" } });
    const ghBtn = row.createEl("button", { type: "button", cls: "mod-cta", text: `↗ Open Pre-Filled on GitHub (${selectedEntry.name})` });
    const cpBtn = row.createEl("button", { type: "button", text: "📋 Copy Markdown Report" });
    const saveMdBtn = row.createEl("button", { type: "button", text: "💾 Save Report (.md)" });
    const quickPngHost = row.createSpan({ attr: { style: "display:inline-flex;gap:6px;flex-wrap:wrap;" } });

    const refreshPreview = () => {
      if (irbState.corruptError) {
        irbWarnBox.classList.remove("aa-hidden");
        irbWarnBox.textContent = `⛔ Fail-Closed IRB Shield Block: _IRB_Key_Local_Only/pseudonyms.json could not be parsed (${irbState.corruptError}). Fix the key file before launching external GitHub reports.`;
        ghBtn.disabled = true;
      } else {
        irbWarnBox.classList.add("aa-hidden");
        ghBtn.disabled = false;
      }
      renderCartStrip();
      quickPngHost.empty();
      const rasterImgs = getObsidianCaptureCartStore(this.app).items.filter(
        (it) => it && it.isImage && (it.redactedDataUrl || it.origDataUrl) && !/\.svg$/i.test(String(it.filename || ""))
      );
      if (rasterImgs.length > 1 && rasterImgs.length <= 6) {
        rasterImgs.forEach((imgIt, rIdx) => {
          const qBtn = quickPngHost.createEl("button", {
            type: "button",
            text: `📋 #${rIdx + 1} PNG`,
          });
          qBtn.setAttribute("aria-label", `Copy redacted image #${rIdx + 1} (${imgIt.filename}) to clipboard`);
          qBtn.addEventListener("click", async () => {
            const d = getDoc(qBtn);
            const ok = await copyCartPngToClipboard(imgIt.redactedDataUrl || imgIt.origDataUrl, d);
            showWindowAwareNotice(d, ok ? `📸 Copied #${rIdx + 1} (${imgIt.filename}) — press Ctrl+V on GitHub.` : "Use 💾 Save PNG.");
          });
        });
      }
      previewHead.textContent = `Privacy-Scrubbed Markdown Preview (${issueType}) → ${selectedEntry.name} (${selectedEntry.repo})`;
      previewPre.textContent = buildBody();
      ghBtn.textContent = `↗ Open Pre-Filled on GitHub (${selectedEntry.name})`;
    };

    const cartStore = getObsidianCaptureCartStore(this.app);
    this._onCartUpdate = () => {
      if (this.contentEl && this.contentEl.isConnected) refreshPreview();
    };
    cartStore.listeners.add(this._onCartUpdate);

    titleIn.addEventListener("input", refreshPreview);
    bodyTa.addEventListener("input", refreshPreview);
    void loadIrbStoreFailClosed().then(() => {
      if (this.contentEl && this.contentEl.isConnected) refreshPreview();
    });
    refreshPreview();

    ghBtn.addEventListener("click", async () => {
      await loadIrbStoreFailClosed();
      if (irbState.corruptError) {
        refreshPreview();
        showWindowAwareNotice(getDoc(ghBtn), "⛔ Blocked by fail-closed IRB Shield — fix _IRB_Key_Local_Only/pseudonyms.json first.");
        return;
      }
      const cartItems = getObsidianCaptureCartStore(this.app).items;
      const lbl = issueType === "feature" ? "enhancement,organon-doctor" : issueType === "suggestion" ? "suggestion,organon-doctor" : "bug,organon-doctor";
      const prefix = issueType === "feature" ? "[Feature] " : issueType === "suggestion" ? "[Suggestion] " : "";
      const t = scrubWithIrb(titleIn.value.trim() || `${prefix}[${selectedEntry.name}] Feedback`);
      const b = buildBody();
      const base = `https://github.com/Asstrole/${selectedEntry.repo}/issues/new?title=${encodeURIComponent(t)}&labels=${encodeURIComponent(lbl)}`;
      let url = `${base}&body=${encodeURIComponent(b)}`;
      let bodyCopied = false;
      if (url.length > 6200) {
        await copyTextInHostWindow(ghBtn, b);
        bodyCopied = true;
        url = `${base}&body=${encodeURIComponent("(Full privacy-scrubbed report copied to your clipboard — press Ctrl+V / Cmd+V here.)")}`;
        showWindowAwareNotice(getDoc(ghBtn), "Report copied to clipboard — press Ctrl+V on GitHub.");
      }
      if (cartItems.length === 1 && cartItems[0].isImage && !bodyCopied) {
        const copiedImg = await copyCartPngToClipboard(cartItems[0].redactedDataUrl || cartItems[0].origDataUrl, getDoc(ghBtn));
        if (copiedImg) {
          showWindowAwareNotice(getDoc(ghBtn), "📸 Redacted PNG copied — press Ctrl+V inside the GitHub issue box.");
        }
      } else if (cartItems.length > 0) {
        const exp = exportOfflineCartToTempFolder();
        if (exp) {
          showWindowAwareNotice(getDoc(ghBtn), `📂 Exported ${exp.written} file(s) to private 0700 folder — drag onto GitHub.`);
        }
      }
      let opened = false;
      try {
        const nodeReq = getSafeDesktopRequire();
        if (nodeReq && /^https:\/\//i.test(url)) {
          const electron = nodeReq("electron");
          if (electron && electron.shell && typeof electron.shell.openExternal === "function") {
            await electron.shell.openExternal(url);
            opened = true;
          }
        }
      } catch (_) {}
      if (!opened && /^https:\/\//i.test(url)) {
        try {
          const hostWin = (getDoc(ghBtn) && getDoc(ghBtn).defaultView) || (typeof window !== "undefined" ? window : null);
          if (hostWin && typeof hostWin.open === "function") {
            opened = Boolean(hostWin.open(url, "_blank", "noopener,noreferrer"));
          }
        } catch (_) {}
      }
      if (!opened && /^https:\/\//i.test(url)) {
        try {
          const d = getDoc(ghBtn);
          if (d && d.body) {
            const a = d.createElement("a");
            a.setAttribute("href", url);
            a.setAttribute("target", "_blank");
            a.setAttribute("rel", "noopener noreferrer");
            a.className = "aa-hidden";
            d.body.appendChild(a);
            a.click();
            a.remove();
            opened = true;
          }
        } catch (_) {}
      }
      if (!opened) {
        await copyTextInHostWindow(ghBtn, b);
        showWindowAwareNotice(getDoc(ghBtn), "Could not launch browser — copied privacy-scrubbed report to clipboard.");
      }
    });

    cpBtn.addEventListener("click", async () => {
      await loadIrbStoreFailClosed();
      if (irbState.corruptError) {
        refreshPreview();
        showWindowAwareNotice(getDoc(cpBtn), "⛔ Blocked by fail-closed IRB Shield — fix _IRB_Key_Local_Only/pseudonyms.json first.");
        return;
      }
      const copied = await copyTextInHostWindow(cpBtn, buildBody());
      showWindowAwareNotice(
        getDoc(cpBtn),
        copied ? "Copied privacy-scrubbed report to clipboard." : "Clipboard unavailable."
      );
    });

    saveMdBtn.addEventListener("click", async () => {
      await loadIrbStoreFailClosed();
      if (irbState.corruptError) {
        refreshPreview();
        showWindowAwareNotice(getDoc(saveMdBtn), "⛔ Blocked by fail-closed IRB Shield — fix _IRB_Key_Local_Only/pseudonyms.json first.");
        return;
      }
      const d = getDoc(saveMdBtn);
      const fn = `${selectedEntry.repo}_${issueType}_report.md`;
      const ok = downloadCartItemToBrowser(
        d,
        {
          filename: fn,
          isImage: false,
          rawBytes: new TextEncoder().encode(buildBody()),
          mimeType: "text/markdown",
        },
        { alreadyScrubbed: true }
      );
      showWindowAwareNotice(d, ok ? `💾 Saved ${fn}` : "Could not save diagnostic .md file.");
    });
  }

  onClose() {
    if (_activeOfflineIssueModal === this) _activeOfflineIssueModal = null;
    if (this.app && this.app.__aporiaActiveOfflineIssueModal === this) {
      this.app.__aporiaActiveOfflineIssueModal = null;
    }
    if (this._onCartUpdate) {
      try { getObsidianCaptureCartStore(this.app).listeners.delete(this._onCartUpdate); } catch (_) {}
      this._onCartUpdate = null;
    }
    this._titleInput = null;
    this.contentEl.empty();
  }
}

function openSuiteDoctorOrFallback(app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  try {
    const g = typeof window !== "undefined" ? window : globalThis;
    const reg = g.__researcherSuiteRegistry;
    const orgReg = reg && typeof reg.getPlugin === "function" ? reg.getPlugin("atelier-organon") : null;
    if (orgReg && typeof orgReg.openSuiteDoctor === "function") {
      return orgReg.openSuiteDoctor(o);
    }
    const orgPlug = app && app.plugins && app.plugins.plugins && app.plugins.plugins["atelier-organon"];
    if (orgPlug && typeof orgPlug.openSuiteDoctor === "function") {
      return orgPlug.openSuiteDoctor(o);
    }
  } catch (_) {}
  const activeExisting = (app && app.__aporiaActiveOfflineIssueModal) || _activeOfflineIssueModal;
  if (activeExisting && activeExisting.containerEl && activeExisting.containerEl.isConnected) {
    const reqDoc = (o.targetDoc && o.targetDoc.body) ? o.targetDoc : (o.sourceEl && o.sourceEl.ownerDocument) || null;
    const sameDoc = !reqDoc || activeExisting.containerEl.ownerDocument === reqDoc;
    const sameType = !o.issueType || (activeExisting.opts && activeExisting.opts.issueType === o.issueType);
    if (sameDoc && sameType) {
      activeExisting.focusForm();
      return activeExisting;
    }
    try { activeExisting.close(); } catch (_) {}
  }
  const m = new AporiaOfflineIssueModal(app, o);
  return openModalInHostDoc(m, (o && (o.targetDoc || o.sourceEl)) || null);
}

function renderCopySheetsSvg(size) {
  const sz = size || 14;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`,
    `<rect x="7" y="6" width="9.5" height="11" rx="2" fill="currentColor" fill-opacity="0.14"/>`,
    `<path d="M5 13.5 H4.2 A1.7 1.7 0 0 1 2.5 11.8 V4.2 A1.7 1.7 0 0 1 4.2 2.5 H10.8 A1.7 1.7 0 0 1 12.5 4.2 V5.2"/>`,
    `<line x1="9.5" y1="9.5" x2="14" y2="9.5"/>`,
    `<line x1="9.5" y1="12.5" x2="13.2" y2="12.5"/>`,
    `</svg>`,
  ].join("");
}

function mountCopySheetsIcon(host, size) {
  if (!host) return null;
  appendSafeSvg(host, renderCopySheetsSvg(size || 14));
  return host;
}

function showWindowAwareNotice(doc, message, durationMs) {
  const msg = String(message || "");
  const ms = typeof durationMs === "number" && durationMs > 0 ? durationMs : 4200;
  try {
    const activeDoc = typeof activeDocument !== "undefined" && activeDocument ? activeDocument : (typeof document !== "undefined" ? document : null);
    if (doc && activeDoc && doc !== activeDoc && doc.body) {
      let container = doc.querySelector(".notice-container");
      if (!container) {
        container = doc.createElement("div");
        container.className = "notice-container";
        doc.body.appendChild(container);
      }
      const noticeEl = doc.createElement("div");
      noticeEl.className = "notice aa-popout-notice";
      noticeEl.textContent = msg;
      container.appendChild(noticeEl);
      const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
      const dismiss = () => {
        try {
          if (noticeEl.parentNode) noticeEl.parentNode.removeChild(noticeEl);
        } catch (_) {}
      };
      noticeEl.addEventListener("click", dismiss);
      if (win && typeof win.setTimeout === "function") {
        win.setTimeout(dismiss, ms);
      } else {
        setTimeout(dismiss, ms);
      }
      return noticeEl;
    }
  } catch (_) {}
  return new Notice(msg, ms);
}

function appendBetaBadge(parent, app, opts) {
  if (!parent) return null;
  const o = opts && typeof opts === "object" ? opts : {};
  const cls = ["aa-beta-badge"];
  if (o.extraClass) cls.push(o.extraClass);
  const btn = parent.createEl("button", { type: "button", cls: cls.join(" "), text: "BETA" });
  const tip = o.tooltip || "Public Beta — Early release under active refinement; please back up your vault. Click to open Organon Suite Doctor (F4) for zero-friction issue reporting";
  btn.setAttribute("aria-label", tip);
  btn.setAttribute("data-tooltip-position", o.tooltipPos || "bottom");
  btn.setAttribute("data-tooltip-delay", "160");
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof o.onClick === "function") {
      o.onClick(ev);
      return;
    }
    openSuiteDoctorOrFallback(app, Object.assign({ sourceEl: btn, targetDoc: btn.ownerDocument }, o));
  });
  return btn;
}

function appendSuiteDoctorButton(parent, app, opts) {
  if (!parent) return null;
  const o = opts && typeof opts === "object" ? opts : {};
  const hasExistingCart =
    typeof parent.querySelector === "function"
      ? Boolean(parent.querySelector(".aa-capture-cart-btn"))
      : false;
  if (!o.skipCart && !hasExistingCart) {
    appendCaptureCartButton(parent, app, o);
  }
  const cls = ["aa-doctor-icon-btn"];
  if (o.compact) cls.push("is-compact");
  if (o.extraClass) cls.push(o.extraClass);
  const btn = parent.createEl("button", { type: "button", cls: cls.join(" ") });
  appendSafeSvg(btn, renderDoctorPulseSvg(o.compact ? 13 : 14));
  const label = o.sourcePluginName || "Aporia Atelier";
  const tip = o.tooltip || `Organon Suite Doctor (F4) — Troubleshoot ${label} or report a privacy-scrubbed GitHub issue`;
  btn.setAttribute("aria-label", tip);
  btn.setAttribute("data-tooltip-position", o.tooltipPos || "bottom");
  btn.setAttribute("data-tooltip-delay", "160");
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const resolved = Object.assign(
      { sourceEl: btn, targetDoc: btn.ownerDocument },
      typeof o.getContext === "function" ? Object.assign({}, o, o.getContext() || {}) : o
    );
    openSuiteDoctorOrFallback(app, resolved);
  });
  return btn;
}

// ── Shared Workspace Navigation History (←/→) & Reliable ⋮ Pane Options Menu ─

function ensureSuiteWorkspaceHistoryTracker(app) {
  if (!app || typeof app !== "object") return null;
  if (!app.__aporiaSuiteWorkspaceHistory) {
    app.__aporiaSuiteWorkspaceHistory = {
      stack: [],
      index: -1,
      navigating: false,
      bound: false,
      knownTypes: new Set(),
      refreshCallbacks: new Set(),
    };
  }
  const tracker = app.__aporiaSuiteWorkspaceHistory;
  const recordType = (vt) => {
    if (!vt || tracker.navigating || !tracker.knownTypes.has(vt)) return;
    const cur = tracker.stack[tracker.index];
    if (cur === vt) return;
    tracker.stack = tracker.stack.slice(0, tracker.index + 1);
    tracker.stack.push(vt);
    if (tracker.stack.length > 36) tracker.stack.shift();
    tracker.index = tracker.stack.length - 1;
    tracker.refreshCallbacks.forEach((fn) => {
      try { fn(); } catch (_) {}
    });
  };
  tracker.recordType = recordType;
  if (!tracker.bound && app.workspace && typeof app.workspace.on === "function") {
    tracker.bound = true;
    tracker.wsRef = app.workspace.on("active-leaf-change", (leaf) => {
      const vt = leaf && leaf.view && typeof leaf.view.getViewType === "function" ? leaf.view.getViewType() : "";
      if (vt) recordType(vt);
    });
  }
  return tracker;
}

function teardownSuiteWorkspaceHistoryIfEmpty(app, force) {
  if (!app || typeof app !== "object") return false;
  const tracker = app.__aporiaSuiteWorkspaceHistory;
  if (!tracker) return false;
  if (!force) {
    try {
      const g = typeof window !== "undefined" ? window : globalThis;
      const reg = g && g.__researcherSuiteRegistry;
      const remaining = reg && typeof reg.listPlugins === "function" ? reg.listPlugins() : [];
      if (Array.isArray(remaining) && remaining.length > 0) return false;
    } catch (_) {}
  }
  if (tracker.wsRef && app.workspace && typeof app.workspace.offref === "function") {
    try { app.workspace.offref(tracker.wsRef); } catch (_) {}
  }
  if (tracker.refreshCallbacks && typeof tracker.refreshCallbacks.clear === "function") {
    tracker.refreshCallbacks.clear();
  }
  tracker.wsRef = null;
  tracker.bound = false;
  try { delete app.__aporiaSuiteWorkspaceHistory; } catch (_) { app.__aporiaSuiteWorkspaceHistory = null; }
  return true;
}

function navigateSuiteWorkspaceHistory(app, delta) {
  const tracker = ensureSuiteWorkspaceHistoryTracker(app);
  if (!tracker || !app || !app.workspace) return false;
  const nextIdx = tracker.index + delta;
  if (nextIdx < 0 || nextIdx >= tracker.stack.length) return false;
  const targetType = tracker.stack[nextIdx];
  if (!targetType) return false;
  tracker.index = nextIdx;
  tracker.navigating = true;
  const finish = () => {
    setTimeout(() => {
      tracker.navigating = false;
      tracker.refreshCallbacks.forEach((fn) => {
        try { fn(); } catch (_) {}
      });
    }, 30);
  };
  try {
    const existing = typeof app.workspace.getLeavesOfType === "function" ? app.workspace.getLeavesOfType(targetType) : [];
    if (existing && existing.length > 0) {
      const leaf = existing[0];
      if (typeof app.workspace.revealLeaf === "function") app.workspace.revealLeaf(leaf);
      else if (typeof app.workspace.setActiveLeaf === "function") app.workspace.setActiveLeaf(leaf, { focus: true });
      const win = leaf && leaf.view && leaf.view.containerEl && leaf.view.containerEl.ownerDocument && leaf.view.containerEl.ownerDocument.defaultView;
      if (win && typeof win.focus === "function") {
        try { win.focus(); } catch (_) {}
      }
      finish();
      return true;
    }
    if (typeof app.workspace.getLeaf === "function") {
      const leaf = app.workspace.getLeaf("tab");
      if (leaf && typeof leaf.setViewState === "function") {
        Promise.resolve(leaf.setViewState({ type: targetType, active: true }))
          .then(() => {
            if (typeof app.workspace.revealLeaf === "function") app.workspace.revealLeaf(leaf);
          })
          .catch(() => {})
          .finally(finish);
        return true;
      }
    }
  } catch (_) {}
  finish();
  return false;
}

function updateBoundWorkspaceNavButtonState(view) {
  if (!view || !view.__aaNavBackBtn || !view.__aaNavFwdBtn) return;
  const backBtn = view.__aaNavBackBtn;
  const fwdBtn = view.__aaNavFwdBtn;
  const o = view.__aaNavOpts || {};
  const nav = view.__aaNavHistory || { back: [], fwd: [], current: "", restoring: false };
  const cbs = view.__aaNavCallbacks || null;
  const hasRestoreFor = (tok) =>
    typeof o.onRestoreState === "function" || Boolean(cbs && tok && typeof cbs.get(tok) === "function");

  const hist = view.leaf && view.leaf.history;
  const leafBack = Boolean(hist && Array.isArray(hist.backHistory) && hist.backHistory.length > 0 && typeof hist.back === "function");
  const leafFwd = Boolean(hist && Array.isArray(hist.forwardHistory) && hist.forwardHistory.length > 0 && typeof hist.forward === "function");
  const tracker = ensureSuiteWorkspaceHistoryTracker(view.app);
  const suiteBack = Boolean(tracker && tracker.index > 0);
  const suiteFwd = Boolean(tracker && tracker.index >= 0 && tracker.index < tracker.stack.length - 1);

  const localBack = nav.back.length > 0 && hasRestoreFor(nav.back[nav.back.length - 1]);
  const localFwd = nav.fwd.length > 0 && hasRestoreFor(nav.fwd[nav.fwd.length - 1]);
  const canBack = localBack || leafBack || suiteBack;
  const canFwd = localFwd || leafFwd || suiteFwd;

  backBtn.disabled = !canBack;
  fwdBtn.disabled = !canFwd;
  if (backBtn.classList) {
    if (typeof backBtn.classList.add === "function") backBtn.classList.add("aa-ws-nav-btn");
    if (canBack && typeof backBtn.classList.add === "function") backBtn.classList.add("is-enabled");
    else if (!canBack && typeof backBtn.classList.remove === "function") backBtn.classList.remove("is-enabled");
  }
  if (fwdBtn.classList) {
    if (typeof fwdBtn.classList.add === "function") fwdBtn.classList.add("aa-ws-nav-btn");
    if (canFwd && typeof fwdBtn.classList.add === "function") fwdBtn.classList.add("is-enabled");
    else if (!canFwd && typeof fwdBtn.classList.remove === "function") fwdBtn.classList.remove("is-enabled");
  }
}

function recordWorkspaceNavState(view, stateToken, restoreFn) {
  if (!view || stateToken == null) return;
  const tok = String(stateToken);
  if (!view.__aaNavCallbacks) view.__aaNavCallbacks = new Map();
  if (typeof restoreFn === "function") {
    view.__aaNavCallbacks.set(tok, restoreFn);
  }
  const vt = typeof view.getViewType === "function" ? view.getViewType() : "";
  if (vt && view.app) {
    const tracker = ensureSuiteWorkspaceHistoryTracker(view.app);
    if (tracker) {
      tracker.knownTypes.add(vt);
      tracker.recordType(vt);
    }
  }
  if (!view.__aaNavHistory) {
    view.__aaNavHistory = { back: [], fwd: [], current: tok, restoring: false };
    updateBoundWorkspaceNavButtonState(view);
    return;
  }
  const nav = view.__aaNavHistory;
  if (nav.restoring) return;
  if (nav.current && nav.current !== tok) {
    nav.back.push(nav.current);
    if (nav.back.length > 40) nav.back.shift();
    nav.fwd = [];
  }
  nav.current = tok;
  updateBoundWorkspaceNavButtonState(view);
}

function bindWorkspaceNavButtons(view, backBtn, fwdBtn, opts) {
  if (!view || !backBtn || !fwdBtn) return;
  const o = opts && typeof opts === "object" ? opts : {};
  view.__aaNavBackBtn = backBtn;
  view.__aaNavFwdBtn = fwdBtn;
  view.__aaNavOpts = o;

  const vt = typeof view.getViewType === "function" ? view.getViewType() : "";
  if (vt && view.app) {
    const tracker = ensureSuiteWorkspaceHistoryTracker(view.app);
    if (tracker) {
      tracker.knownTypes.add(vt);
      const ws = view.app.workspace;
      const recentLeaf = ws && typeof ws.getMostRecentLeaf === "function" ? ws.getMostRecentLeaf() : null;
      if (!recentLeaf || recentLeaf === view.leaf || tracker.stack.length === 0) {
        tracker.recordType(vt);
      }
      if (view.__aaNavRefreshFn) tracker.refreshCallbacks.delete(view.__aaNavRefreshFn);
      const refreshFn = () => {
        const doc = view.containerEl && view.containerEl.ownerDocument;
        const win = doc && doc.defaultView;
        if (!view.containerEl || view.containerEl.isConnected === false || (win && win.closed)) {
          tracker.refreshCallbacks.delete(refreshFn);
          if (view.__aaNavRefreshFn === refreshFn) view.__aaNavRefreshFn = null;
          return;
        }
        updateBoundWorkspaceNavButtonState(view);
      };
      view.__aaNavRefreshFn = refreshFn;
      tracker.refreshCallbacks.add(refreshFn);
      const detachRefresh = () => {
        tracker.refreshCallbacks.delete(refreshFn);
        if (view.__aaNavRefreshFn === refreshFn) view.__aaNavRefreshFn = null;
      };
      if (typeof view.register === "function") {
        view.register(detachRefresh);
      }
      const viewDoc = view.containerEl && view.containerEl.ownerDocument;
      const viewWin = viewDoc && viewDoc.defaultView;
      if (viewWin && typeof window !== "undefined" && viewWin !== window && typeof viewWin.addEventListener === "function") {
        try { viewWin.addEventListener("pagehide", detachRefresh, { once: true }); } catch (_) {}
      }
    }
  }

  const curState = typeof o.getCurrentState === "function" ? String(o.getCurrentState() || "") : "";
  if (curState) recordWorkspaceNavState(view, curState, o.onRestoreState);

  const nav = view.__aaNavHistory || { back: [], fwd: [], current: curState, restoring: false };
  view.__aaNavHistory = nav;
  updateBoundWorkspaceNavButtonState(view);

  const resolveRestore = (tok) => {
    if (typeof o.onRestoreState === "function") return o.onRestoreState;
    if (view.__aaNavCallbacks && tok && typeof view.__aaNavCallbacks.get(tok) === "function") {
      return view.__aaNavCallbacks.get(tok);
    }
    return null;
  };

  backBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const target = nav.back.length > 0 ? nav.back[nav.back.length - 1] : null;
    const restoreFn = target ? resolveRestore(target) : null;
    if (target && restoreFn) {
      nav.back.pop();
      if (nav.current) nav.fwd.push(nav.current);
      nav.current = target;
      nav.restoring = true;
      try {
        restoreFn(target);
      } finally {
        nav.restoring = false;
      }
      updateBoundWorkspaceNavButtonState(view);
      return;
    }
    const hist = view.leaf && view.leaf.history;
    if (hist && Array.isArray(hist.backHistory) && hist.backHistory.length > 0 && typeof hist.back === "function") {
      hist.back();
      updateBoundWorkspaceNavButtonState(view);
      return;
    }
    navigateSuiteWorkspaceHistory(view.app, -1);
  });

  fwdBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const target = nav.fwd.length > 0 ? nav.fwd[nav.fwd.length - 1] : null;
    const restoreFn = target ? resolveRestore(target) : null;
    if (target && restoreFn) {
      nav.fwd.pop();
      if (nav.current) nav.back.push(nav.current);
      nav.current = target;
      nav.restoring = true;
      try {
        restoreFn(target);
      } finally {
        nav.restoring = false;
      }
      updateBoundWorkspaceNavButtonState(view);
      return;
    }
    const hist = view.leaf && view.leaf.history;
    if (hist && Array.isArray(hist.forwardHistory) && hist.forwardHistory.length > 0 && typeof hist.forward === "function") {
      hist.forward();
      updateBoundWorkspaceNavButtonState(view);
      return;
    }
    navigateSuiteWorkspaceHistory(view.app, 1);
  });
}

function collectWorkspaceOpenDocs(app, primaryDoc) {
  const set = new Set();
  if (primaryDoc) set.add(primaryDoc);
  if (typeof document !== "undefined" && document) set.add(document);
  if (typeof activeDocument !== "undefined" && activeDocument) set.add(activeDocument);
  try {
    if (app && app.workspace && typeof app.workspace.iterateAllLeaves === "function") {
      app.workspace.iterateAllLeaves((leaf) => {
        const d = leaf && leaf.containerEl && leaf.containerEl.ownerDocument;
        if (d) set.add(d);
      });
    }
  } catch (_) {}
  return Array.from(set);
}

function openWorkspaceMoreMenu(arg0, arg1, arg2, arg3) {
  let app = arg0;
  let view = arg1;
  let ev = arg2;
  let rawOpts = arg3;

  const looksLikeApp = (x) => Boolean(x && typeof x === "object" && (x.workspace || x.vault || x.plugins));
  const looksLikeDomEl = (x) => Boolean(x && typeof x === "object" && (x.nodeType === 1 || typeof x.getBoundingClientRect === "function") && !x.workspace && !x.leaf);

  if (!looksLikeApp(arg0) && arg0 && typeof arg0 === "object") {
    if (arguments.length === 3 && (!arg3 || typeof arg3 === "undefined")) {
      // Legacy 3-arg signature: openWorkspaceMoreMenu(view, ev, opts)
      view = arg0;
      app = (view && view.app) || (view && view.plugin && view.plugin.app) || null;
      ev = arg1;
      rawOpts = arg2;
    } else if (looksLikeDomEl(arg1)) {
      // Legacy 4-arg signature: openWorkspaceMoreMenu(view, anchorEl, ev, opts)
      view = arg0;
      app = (view && view.app) || (view && view.plugin && view.plugin.app) || null;
      ev = arg2;
      rawOpts = Object.assign({ anchorEl: arg1 }, arg3 && typeof arg3 === "object" ? arg3 : {});
    }
  }

  const o = rawOpts && typeof rawOpts === "object" ? rawOpts : {};
  const MenuCtor = (obsidian && obsidian.Menu) || o.Menu || null;
  if (typeof MenuCtor !== "function") return false;

  const anchorEl = o.anchorEl || (ev && (ev.currentTarget || ev.target)) || null;
  const doc = (anchorEl && anchorEl.ownerDocument) || (view && view.containerEl && view.containerEl.ownerDocument) || getDoc(null);
  const hostWin = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);

  const g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
  if (!g.__aaSuppressedMenuAnchors && typeof WeakMap === "function") {
    g.__aaSuppressedMenuAnchors = new WeakMap();
  }
  const suppressedAnchors = g.__aaSuppressedMenuAnchors || null;

  if (anchorEl && suppressedAnchors) {
    const suppressUntil = suppressedAnchors.get(anchorEl) || 0;
    if (Date.now() < suppressUntil) {
      suppressedAnchors.delete(anchorEl);
      dismissActiveWorkspaceMenu(doc);
      return false;
    }
  }

  if (g.__aaActiveWorkspaceMenu && anchorEl && g.__aaActiveWorkspaceMenu.anchorEl === anchorEl) {
    dismissActiveWorkspaceMenu(doc);
    return false;
  }

  dismissActiveWorkspaceMenu(doc);
  if (view && view.plugin && typeof view.plugin.dismissActiveMenu === "function") {
    try { view.plugin.dismissActiveMenu(); } catch (_) {}
  }

  const menu = new MenuCtor();
  if (typeof menu.addSections === "function") {
    menu.addSections(["action", "info", "pane", "system", "close", "", "danger"]);
  }
  if (typeof menu.setParentElement === "function" && anchorEl) {
    try { menu.setParentElement(anchorEl); } catch (_) {}
  }

  const customItems = Array.isArray(o.items)
    ? o.items
    : (Array.isArray(o.extraItems) ? o.extraItems : (Array.isArray(o.extraActions) ? o.extraActions : []));
  let addedCustom = 0;
  for (const item of customItems) {
    if (!item || typeof item.onClick !== "function" || !item.title) continue;
    menu.addItem((mi) => {
      mi.setTitle(item.title);
      if (item.icon && typeof mi.setIcon === "function") mi.setIcon(item.icon);
      if (item.section && typeof mi.setSection === "function") mi.setSection(item.section);
      mi.onClick(() => item.onClick());
    });
    addedCustom++;
  }
  if (addedCustom > 0 && typeof menu.addSeparator === "function") {
    menu.addSeparator();
  }

  const pid = o.sourcePluginId || (view && view.plugin && view.plugin.manifest && view.plugin.manifest.id) || "atelier-organon";
  const pname =
    o.sourcePluginName ||
    o.pluginName ||
    o.viewName ||
    (view && typeof view.getDisplayText === "function" ? view.getDisplayText() : "Aporia Atelier");

  menu.addItem((mi) => {
    mi.setTitle("Snap Blurred Screen to Capture Cart");
    if (typeof mi.setIcon === "function") mi.setIcon("camera");
    mi.onClick(() => {
      void triggerSuiteWideBlurredSnap(app, {
        sourcePluginId: pid,
        sourcePluginName: pname,
        activeTab: o.activeTab || "",
        targetDoc: doc,
      });
    });
  });
  menu.addItem((mi) => {
    const cnt = getObsidianCaptureCartStore(app).items.length;
    mi.setTitle(`Open Capture Cart Drawer (${cnt}/${SHARED_MAX_CART_ITEMS})`);
    if (typeof mi.setIcon === "function") mi.setIcon("shopping-cart");
    mi.onClick(() => {
      openCaptureCartDrawer(app, {
        sourcePluginId: pid,
        sourcePluginName: pname,
        activeTab: o.activeTab || "",
        targetDoc: doc,
      });
    });
  });
  menu.addItem((mi) => {
    mi.setTitle("Organon Suite Doctor & Feedback (F4)");
    if (typeof mi.setIcon === "function") mi.setIcon("stethoscope");
    mi.onClick(() => {
      openSuiteDoctorOrFallback(app, {
        sourcePluginId: pid,
        sourcePluginName: pname,
        activeTab: o.activeTab || "",
        targetDoc: doc,
      });
    });
  });

  if (o.onOpenGuide) {
    menu.addItem((mi) => {
      mi.setTitle(`Open ${pname} Quick Guide`);
      if (typeof mi.setIcon === "function") mi.setIcon("help-circle");
      mi.onClick(() => o.onOpenGuide());
    });
  }
  if (app) {
    menu.addItem((mi) => {
      mi.setTitle("YAML Frontmatter Property Map…");
      if (typeof mi.setIcon === "function") mi.setIcon("sliders-horizontal");
      mi.onClick(() => {
        openFrontmatterSchemaModal(app, {
          sourceEl: anchorEl,
          targetDoc: doc,
          sourcePluginId: pid,
          sourcePluginName: pname,
        });
      });
    });
    if (countActiveAporiaPlugins(app) >= 2) {
      const consolidatedNow = isSuiteRibbonConsolidatedActive(app);
      menu.addItem((mi) => {
        mi.setTitle(
          consolidatedNow
            ? "Show Individual Left-Ribbon Icons"
            : "Consolidate Left-Ribbon Icons into Single Aporia Orb"
        );
        if (typeof mi.setIcon === "function") {
          mi.setIcon(consolidatedNow ? "panel-left-open" : "sparkles");
        }
        mi.onClick(() => {
          void setSuiteRibbonMode(app, consolidatedNow ? "individual" : "consolidated", doc);
        });
      });
    }
  }
  if (app && app.setting && typeof app.setting.open === "function") {
    menu.addItem((mi) => {
      mi.setTitle(`${pname} Settings…`);
      if (typeof mi.setIcon === "function") mi.setIcon("settings");
      mi.onClick(() => {
        app.setting.open();
        if (typeof app.setting.openTabById === "function") app.setting.openTabById(pid);
      });
    });
  }

  if (typeof menu.addSeparator === "function") menu.addSeparator();

  const leaf = view && view.leaf;
  if (leaf && app && app.workspace) {
    if (typeof app.workspace.moveLeafToPopout === "function" && !(obsidian.Platform && obsidian.Platform.isMobileApp)) {
      menu.addItem((mi) => {
        mi.setTitle("Move to New Window");
        if (typeof mi.setIcon === "function") mi.setIcon("picture-in-picture-2");
        mi.onClick(() => app.workspace.moveLeafToPopout(leaf));
      });
    }
    if (typeof leaf.togglePinned === "function") {
      const isPinned = Boolean(leaf.pinned);
      menu.addItem((mi) => {
        mi.setTitle(isPinned ? "Unpin Tab" : "Pin Tab");
        if (typeof mi.setIcon === "function") mi.setIcon("pin");
        mi.onClick(() => leaf.togglePinned());
      });
    }
    if (typeof leaf.detach === "function") {
      menu.addItem((mi) => {
        mi.setTitle("Close Tab");
        if (typeof mi.setIcon === "function") mi.setIcon("x");
        mi.onClick(() => leaf.detach());
      });
    }
  }

  return showTrackedWorkspaceMenu(app, menu, anchorEl, ev, { doc, ownerId: pid });
}

// ── Shared Obsidian Study Chronicle Runtime & Live L0..L5 Collector ──────────

function collectObsidianLiveLevelReport(app, levelCode, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const spec = pipeCore.getChronicleLevelSpec(levelCode);
  const plugs = (app && app.plugins && app.plugins.plugins) || {};
  const reg = typeof window !== "undefined" ? window.__researcherSuiteRegistry : null;
  const regPlug = reg && typeof reg.getPlugin === "function" ? reg.getPlugin(spec.obsidianPluginId) : null;
  const livePlug = plugs[spec.obsidianPluginId] || regPlug;

  if (livePlug && typeof livePlug.getChronicleLevelReport === "function") {
    try {
      const custom = livePlug.getChronicleLevelReport(o);
      if (custom && typeof custom === "object") {
        const hasRun = custom.hasRun !== undefined ? Boolean(custom.hasRun) : true;
        return pipeCore.normalizeChronicleLevelReport(Object.assign({ levelCode: spec.code }, custom, { hasRun }), spec.code);
      }
    } catch (_) {}
  }

  const nowIso = new Date().toISOString();
  if (spec.code === "L0" && plugs["taxonomy-zotero-sync"]) {
    const tzs = plugs["taxonomy-zotero-sync"];
    const rows = typeof tzs.getSyncMatrixRows === "function" ? tzs.getSyncMatrixRows() : [];
    const health = typeof tzs.getHealth === "function" ? tzs.getHealth() : {};
    const withPdf = rows.filter((r) => r && r.hasPdf).length;
    const withNote = rows.filter((r) => r && r.notePath).length;
    const hygieneScore =
      health && typeof health.hygieneScore === "number"
        ? health.hygieneScore
        : typeof tzs.getLibraryHygieneScore === "function"
        ? tzs.getLibraryHygieneScore()
        : null;
    const citekeys = rows.map((r) => r && r.citekey).filter(Boolean).slice(0, 300);
    const zoteroKeys = rows.map((r) => r && r.key).filter(Boolean).slice(0, 300);
    const metrics = {
      libraryItems: rows.length,
      pdfsAttached: withPdf,
      literatureNotes: withNote,
      zoteroBridge: health && health.zoteroLocalOnline ? "Online" : "Offline",
    };
    if (typeof hygieneScore === "number") {
      metrics.hygieneScore = `${hygieneScore}/100`;
    }
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L0",
      hasRun: rows.length > 0 || Boolean(health && health.zoteroLocalOnline),
      runAt: nowIso,
      pluginId: "taxonomy-zotero-sync",
      pluginName: "Zotero Desk & Library Sentinel",
      platform: "obsidian",
      headline: `${rows.length} library items indexed · ${withPdf} PDFs · ${withNote} Literature Notes${typeof hygieneScore === "number" ? ` · Hygiene ${hygieneScore}/100` : ""}`,
      metrics,
      rehydration: { citekeys, zoteroKeys },
    }, "L0");
  }

  if (spec.code === "L1" && plugs["taxonomy-notetaker"]) {
    const tnt = plugs["taxonomy-notetaker"];
    const slots = (tnt.settings && Array.isArray(tnt.settings.slots) ? tnt.settings.slots : []).filter((s) => !s || s.enabled !== false);
    let codedNotes = 0;
    let codedHighlights = 0;
    if (typeof tnt.getCodingTelemetry === "function") {
      try {
        const tel = tnt.getCodingTelemetry();
        if (tel && typeof tel === "object") {
          codedNotes = Number(tel.codedNotes) || 0;
          codedHighlights = Number(tel.codedHighlights) || 0;
        }
      } catch (_) {}
    } else if (plugs["qualitative-studio"] && plugs["qualitative-studio"].index && Array.isArray(plugs["qualitative-studio"].index.segments)) {
      const segs = plugs["qualitative-studio"].index.segments;
      codedHighlights = segs.length;
      codedNotes = new Set(segs.map((s) => s && s.docPath).filter(Boolean)).size;
    } else if (app && app.vault && typeof app.vault.getMarkdownFiles === "function" && app.metadataCache) {
      for (const f of app.vault.getMarkdownFiles()) {
        const p = String((f && f.path) || "");
        if (!p || p.startsWith("_Study_Chronicles/") || p.startsWith("_Aporia_Atelier/") || p.endsWith(".excalidraw.md")) continue;
        const cache = app.metadataCache.getFileCache(f);
        if (cache && Array.isArray(cache.tags) && cache.tags.some((t) => /^#(?:slot-|tnt-|code\/)/i.test(String(t && t.tag)))) {
          codedNotes++;
          codedHighlights += cache.tags.length;
        }
      }
    }
    const hasActivity = codedNotes > 0 || codedHighlights > 0 || Boolean(tnt._lastCodedAt);
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L1",
      hasRun: hasActivity,
      runAt: hasActivity ? nowIso : "",
      pluginId: "taxonomy-notetaker",
      pluginName: "Taxonomy Note-Taker",
      platform: "obsidian",
      headline: hasActivity
        ? `${codedHighlights} coded highlights across ${codedNotes} note${codedNotes === 1 ? "" : "s"} · ${slots.length}-slot active coding palette`
        : "No close-reading highlights or #subcodes recorded yet",
      metrics: hasActivity
        ? {
            codedHighlights,
            codedNotes,
            activeColorSlots: slots.length,
          }
        : {},
      rehydration: {
        paletteName: (tnt.settings && tnt.settings.paletteName) || "Active Taxonomy",
        paletteSlots: slots,
      },
    }, "L1");
  }

  if (spec.code === "L1.5" && plugs["qualitative-studio"]) {
    const qs = plugs["qualitative-studio"];
    const s = qs.settings || {};
    const idx = qs.index || {};
    const segCount = Array.isArray(idx.segments) ? idx.segments.length : 0;
    const memoCount = Array.isArray(idx.memos) ? idx.memos.length : 0;
    const countTreeNodes = (nodes) => {
      if (!Array.isArray(nodes)) return 0;
      let total = 0;
      for (const n of nodes) {
        if (!n) continue;
        total += 1 + countTreeNodes(n.children);
      }
      return total;
    };
    const treeCodes = countTreeNodes(idx.codeTree);
    const defCodes = s.codeDefs && typeof s.codeDefs === "object" ? Object.keys(s.codeDefs).length : 0;
    const legacyCodes = Array.isArray(s.codebook) ? s.codebook.length : (s.codes && typeof s.codes === "object" ? Object.keys(s.codes).length : 0);
    const codes = Math.max(treeCodes, defCodes, legacyCodes);
    const irbStore = qs._irbStoreCache || {};
    const irbCount = Array.isArray(irbStore.entries)
      ? irbStore.entries.length
      : Array.isArray(s.irbMappings)
      ? s.irbMappings.length
      : 0;
    const irbArmed = Boolean(irbStore.enabled || irbCount > 0);
    const hasActivity = segCount > 0 || memoCount > 0 || codes > 0 || irbCount > 0;
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L1.5",
      hasRun: hasActivity,
      runAt: hasActivity ? nowIso : "",
      pluginId: "qualitative-studio",
      pluginName: "Qualitative Studio",
      platform: "obsidian",
      headline: hasActivity
        ? `${codes} qualitative codes · ${segCount} coded segments · ${memoCount} memos · IRB Shield ${irbArmed ? `armed (${irbCount} rules)` : "ready"}`
        : "No qualitative coding runs recorded yet",
      metrics: hasActivity
        ? {
            codebookEntries: codes,
            codedSegments: segCount,
            analyticalMemos: memoCount,
            irbShieldRules: irbCount,
          }
        : {},
    }, "L1.5");
  }

  if (spec.code === "L2" && plugs["taxonomy-pdf-triage"]) {
    const tpt = plugs["taxonomy-pdf-triage"];
    const corpus = Array.isArray(tpt._lastCorpusSaturationItems) ? tpt._lastCorpusSaturationItems : [];
    const profs = ((tpt.settings && tpt.settings.researchProfiles) || []).filter((p) => p && p.enabled !== false);
    const tax = typeof tpt.resolveActiveTaxonomy === "function" ? tpt.resolveActiveTaxonomy() : null;
    const passages = corpus.reduce((acc, it) => acc + (Number(it && (it.verifiedCount || it.passageCount)) || 0), 0);
    const classifyTier = (it) => {
      const tr = String((it && (it.readingTier || it.tier)) || "").trim().toLowerCase();
      const tags = Array.isArray(it && it.tags) ? it.tags.map((t) => String(t).toLowerCase()) : [];
      if (tr === "tier1" || tr === "tier-1" || tr === "1" || tr === "full" || tr.includes("tier 1") || /\bfull\b/.test(tr) || tags.some((t) => t.includes("triage-tier-1") || t === "#tier-1")) return "tier1";
      if (tr === "tier2" || tr === "tier-2" || tr === "2" || tr === "skim" || tr.includes("tier 2") || tr.includes("selective") || tr.includes("targeted") || /\bskim\b/.test(tr) || tags.some((t) => t.includes("triage-tier-2") || t === "#tier-2")) return "tier2";
      if (tr === "tier3" || tr === "tier-3" || tr === "3" || tr === "parked" || tr.includes("tier 3") || tr.includes("reference") || tr.includes("park") || tags.some((t) => t.includes("triage-tier-3") || t === "#tier-3")) return "tier3";
      return "untiered";
    };
    let tier1 = 0, tier2 = 0, tier3 = 0, untiered = 0;
    for (const it of corpus) {
      const tk = classifyTier(it);
      if (tk === "tier1") tier1++;
      else if (tk === "tier2") tier2++;
      else if (tk === "tier3") tier3++;
      else untiered++;
    }
    const visualBooks = corpus.filter((it) => Boolean(it && (it.hasVisualBook || it.visualBookPath))).length;
    const enabledSlots = ((tax && tax.slots) || []).filter((s) => s && s.enabled !== false).length;
    const hasActivity = corpus.length > 0;
    const metrics = hasActivity
      ? {
          triagedPapers: corpus.length,
          tier1FullRead: tier1,
          tier2TargetedSkim: tier2,
          tier3Parked: tier3,
          verifiedPassages: passages,
          activeColorSlots: enabledSlots || 9,
          armedObjectives: profs.length,
          visualBooks,
        }
      : {};
    if (hasActivity && untiered > 0) {
      metrics.untieredPapers = untiered;
    }
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L2",
      hasRun: hasActivity,
      runAt: hasActivity ? nowIso : "",
      pluginId: "taxonomy-pdf-triage",
      pluginName: "Taxonomy Triage & Command Center",
      platform: "obsidian",
      headline: hasActivity
        ? `${corpus.length} papers triaged (${tier1} Full Read · ${tier2} Skim · ${tier3} Parked${untiered > 0 ? ` · ${untiered} Untiered` : ""}) · ${passages} verified passages · ${profs.length} objectives`
        : `${profs.length} objectives armed · awaiting first paper triage`,
      metrics,
      rehydration: {
        citekeys: corpus.map((it) => it && it.citekey).filter(Boolean).slice(0, 300),
        paletteName: (tax && tax.name) || "",
        paletteSlots: (tax && tax.slots) || [],
        objectiveIds: profs.map((p) => p.id).filter(Boolean),
        objectiveNames: profs.map((p) => p.name).filter(Boolean),
      },
    }, "L2");
  }

  if (spec.code === "L3" && plugs["taxonomy-constellation"]) {
    const con = plugs["taxonomy-constellation"];
    const bundle = con._lastConstellationBundle || {};
    const isDemo = Boolean(bundle.isDemo);
    const g = bundle.offlineGraph || con._lastGraph || con.lastGraphData || {};
    const sourcesCount = Array.isArray(bundle.corpus) ? bundle.corpus.length : 0;
    const nCount = Array.isArray(g.nodes) ? g.nodes.length : sourcesCount;
    const eCount = Array.isArray(g.edges) ? g.edges.length : 0;
    const clusterCount = Array.isArray(g.clusters) ? g.clusters.length : 0;
    const bridgeCount = Array.isArray(g.swansonBridges) ? g.swansonBridges.length : 0;
    const hasActivity = (nCount > 0 || eCount > 0) && !(o.autoSnapshot && isDemo);
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L3",
      hasRun: hasActivity,
      runAt: hasActivity ? nowIso : "",
      pluginId: "taxonomy-constellation",
      pluginName: "Taxonomy Constellation",
      platform: "obsidian",
      headline: hasActivity
        ? `${nCount} corpus nodes · ${eCount} synthesis edges · ${clusterCount} Louvain clusters · ${bridgeCount} Swanson bridges${isDemo ? " (Starter Demo)" : ""}`
        : "No Constellation synthesis graph built yet",
      metrics: hasActivity
        ? {
            graphNodes: nCount,
            synthesisEdges: eCount,
            louvainClusters: clusterCount,
            swansonBridges: bridgeCount,
          }
        : {},
    }, "L3");
  }

  if (spec.code === "L3.5" && plugs["evidence-loom"]) {
    const el = plugs["evidence-loom"];
    const st = (el && (el.state || el.data || el.settings)) || {};
    const secs = Array.isArray(st.outline && st.outline.sections)
      ? st.outline.sections.length
      : Array.isArray(st.sections)
      ? st.sections.length
      : Array.isArray(st.outline)
      ? st.outline.length
      : 0;
    const cards = Array.isArray(st.items)
      ? st.items.length
      : Array.isArray(st.cards)
      ? st.cards.length
      : Array.isArray(st.cart)
      ? st.cart.length
      : 0;
    const assigned = typeof el.getAssignedItems === "function" ? el.getAssignedItems().length : 0;
    const rebuttalCards = Array.isArray(st.rebuttal && st.rebuttal.cards) ? st.rebuttal.cards.length : 0;
    const hasActivity = cards > 0 || assigned > 0 || rebuttalCards > 0;
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L3.5",
      hasRun: hasActivity,
      runAt: hasActivity ? nowIso : "",
      pluginId: "evidence-loom",
      pluginName: "Evidence Loom",
      platform: "obsidian",
      headline: hasActivity
        ? `${secs} manuscript sections · ${cards} evidence cards (${assigned} woven)${rebuttalCards > 0 ? ` · ${rebuttalCards} R&R cards` : ""}`
        : "No Evidence Loom draft sections or cards staged yet",
      metrics: hasActivity
        ? {
            manuscriptSections: secs,
            evidenceCards: cards,
            assignedCards: assigned,
            rebuttalCards,
          }
        : {},
    }, "L3.5");
  }

  if (spec.code === "L4" && plugs["citation-provenance"]) {
    const cpa = plugs["citation-provenance"];
    const aud = cpa && cpa.state && cpa.state.audit && cpa.state.audit.summary;
    const hasActivity = Boolean(aud);
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L4",
      hasRun: hasActivity,
      runAt: hasActivity ? nowIso : "",
      pluginId: "citation-provenance",
      pluginName: "Citation Provenance Auditor",
      platform: "obsidian",
      headline: aud
        ? `Integrity Score ${aud.score}/100 · ${aud.exact} exact · ${aud.variance} variance · ${aud.wrongPage} wrong page`
        : "No Citation Provenance audit run recorded yet",
      metrics: aud
        ? {
            integrityScore: aud.score,
            exactQuotes: aud.exact,
            varianceCount: aud.variance,
            wrongPageCount: aud.wrongPage,
            missingRefs: aud.missingReferences,
          }
        : {},
      artifacts: cpa && cpa.state && cpa.state.path ? [cpa.state.path] : [],
    }, "L4");
  }

  if (spec.code === "L5") {
    const ao = plugs["atelier-organon"];
    const vfs = plugs["vault-fleet-sync"];
    const allBps = ao && ao.settings && Array.isArray(ao.settings.blueprints)
      ? ao.settings.blueprints
      : ao && ao.settings && Array.isArray(ao.settings.customBlueprints)
      ? ao.settings.customBlueprints
      : [];
    const bpCount = allBps.length;
    let threadCount = ao && Array.isArray(ao._threads) ? ao._threads.length : 0;
    if (!threadCount && ao && ao.settings && ao.settings.threadsFolder && app && app.vault && typeof app.vault.getMarkdownFiles === "function") {
      const tfPref = String(ao.settings.threadsFolder).replace(/^\/+|\/+$/g, "") + "/";
      threadCount = app.vault.getMarkdownFiles().filter((f) => f && String(f.path || "").startsWith(tfPref)).length;
    }
    const hasActivity = bpCount > 0 || threadCount > 0 || Boolean(ao && ao._lastRunAt);
    return pipeCore.normalizeChronicleLevelReport({
      levelCode: "L5",
      hasRun: hasActivity,
      runAt: hasActivity ? nowIso : "",
      pluginId: ao ? "atelier-organon" : "vault-fleet-sync",
      pluginName: "Atelier Organon & Vault Fleet",
      platform: "obsidian",
      headline: hasActivity
        ? `Organon active (${bpCount} blueprints${threadCount > 0 ? ` · ${threadCount} saved threads` : ""}) · Fleet Sync ${vfs ? "active (Chronicles isolated)" : "optional"}`
        : "No Atelier Organon synthesis run recorded yet",
      metrics: hasActivity
        ? {
            organonActive: Boolean(ao),
            activeBlueprints: bpCount,
            savedThreads: threadCount,
            fleetSyncActive: Boolean(vfs),
          }
        : {},
    }, "L5");
  }

  return pipeCore.normalizeChronicleLevelReport({ levelCode: spec.code, hasRun: false }, spec.code);
}

function evaluateObsidianSentinelForChronicle(app, chronicle, mode, isActiveStudy) {
  try {
    const plugs = (app && app.plugins && app.plugins.plugins) || {};
    const tzs = plugs["taxonomy-zotero-sync"];
    const tpt = plugs["taxonomy-pdf-triage"];
    const reg = typeof window !== "undefined" ? window.__researcherSuiteRegistry : null;
    const tzsReg = reg && typeof reg.getPlugin === "function" ? reg.getPlugin("taxonomy-zotero-sync") : null;
    const studyTags = tpt && tpt.settings && Array.isArray(tpt.settings.researchProfiles)
      ? tpt.settings.researchProfiles
          .filter((p) => p && p.enabled !== false && p.studyTag)
          .map((p) => String(p.studyTag).trim())
      : [];
    if (tzs && typeof tzs.evaluateChronicleStaleness === "function") {
      return tzs.evaluateChronicleStaleness(chronicle, { mode, isActiveStudy, studyTags });
    }
    if (tzsReg && typeof tzsReg.evaluateChronicleStaleness === "function") {
      return tzsReg.evaluateChronicleStaleness(chronicle, { mode, isActiveStudy, studyTags });
    }
    const g = typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : {});
    const sCore = g.SentinelCore || (tzs && tzs.sentinelCore) || (tzsReg && tzsReg.sentinelCore);
    const items =
      tzs && typeof tzs.getSentinelCohortItems === "function"
        ? tzs.getSentinelCohortItems()
        : tzs && typeof tzs.getSyncMatrixRows === "function"
        ? tzs.getSyncMatrixRows()
        : [];
    if (sCore && typeof sCore.evaluateStudyChronicleStaleness === "function") {
      return sCore.evaluateStudyChronicleStaleness(chronicle, items, { mode, isActiveStudy, studyTags });
    }
  } catch (_) {}
  return null;
}

function getObsidianChronicleRuntime(app) {
  const g = typeof window !== "undefined" ? window : globalThis;
  if (g.__aporiaStudyChronicleRuntime && g.__aporiaStudyChronicleRuntime.app === app) {
    return g.__aporiaStudyChronicleRuntime;
  }

  let store = pipeCore.createEmptyChronicleStore();
  let loadedFromDisk = false;
  let loadPromise = null;
  let writeChain = Promise.resolve();
  const enqueueWrite = (fn) => {
    const next = writeChain.then(fn, fn);
    writeChain = next.catch(() => {});
    return next;
  };

  const resolveStoreAdapterPath = () => {
    const cfgDir = (app && app.vault && app.vault.configDir) || ".obsidian";
    const manifests = (app && app.plugins && app.plugins.manifests) || {};
    const hostId = manifests["taxonomy-pdf-triage"]
      ? "taxonomy-pdf-triage"
      : Object.keys(FALLBACK_REPO_MAP).find((id) => Boolean(manifests[id])) || "taxonomy-pdf-triage";
    return `${cfgDir}/plugins/${hostId}/chronicle-history.json`;
  };

  const scrubLegacyZeroActivityPlaceholders = (targetStore) => {
    if (!targetStore || !targetStore.studies || typeof pipeCore.isZeroActivityLegacyReport !== "function") return false;
    let cleaned = false;
    for (const st of Object.values(targetStore.studies)) {
      if (!st || !st.levels) continue;
      for (const sp of pipeCore.CHRONICLE_LEVEL_SPECS) {
        const lv = st.levels[sp.code];
        if (lv && pipeCore.isZeroActivityLegacyReport(lv)) {
          st.levels[sp.code] = pipeCore.normalizeChronicleLevelReport({ levelCode: sp.code, hasRun: false }, sp.code);
          cleaned = true;
        }
      }
    }
    return cleaned;
  };

  const ensureLoaded = () => {
    if (loadedFromDisk) return Promise.resolve(store);
    if (!loadPromise) {
      loadPromise = (async () => {
        try {
          const tpt = app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-pdf-triage"];
          if (tpt && tpt.settings && tpt.settings.studyChronicleStore) {
            store = pipeCore.normalizeChronicleStore(tpt.settings.studyChronicleStore);
          }
          const adapter = app && app.vault && app.vault.adapter;
          const p = resolveStoreAdapterPath();
          if (adapter && typeof adapter.exists === "function" && (await adapter.exists(p))) {
            const raw = await adapter.read(p);
            if (raw) store = pipeCore.normalizeChronicleStore(JSON.parse(raw));
          }
          if (scrubLegacyZeroActivityPlaceholders(store)) {
            void persistStore();
          }
        } catch (_) {}
        loadedFromDisk = true;
        return store;
      })();
    }
    return loadPromise;
  };

  const persistStore = () =>
    enqueueWrite(async () => {
      try {
        const adapter = app && app.vault && app.vault.adapter;
        const p = resolveStoreAdapterPath();
        if (adapter && typeof adapter.write === "function") {
          const parentDir = p.slice(0, p.lastIndexOf("/"));
          if (parentDir && typeof adapter.exists === "function" && !(await adapter.exists(parentDir)) && typeof adapter.mkdir === "function") {
            await adapter.mkdir(parentDir);
          }
          await adapter.write(p, JSON.stringify(store, null, 2));
        }
        const tpt = app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-pdf-triage"];
        if (tpt && tpt.settings) {
          tpt.settings.studyChronicleStore = store;
        }
      } catch (_) {}
    });

  const assertSafeVaultMarkdownPath = (relPath) => {
    const raw = String(relPath == null ? "" : relPath);
    if (!raw || raw.indexOf("\0") !== -1) {
      throw new Error("Unsafe vault path: empty or null byte rejected.");
    }
    const normalized = raw.replace(/\\/g, "/").trim();
    if (/^[A-Za-z]:/.test(normalized) || normalized.startsWith("//")) {
      throw new Error("Unsafe vault path: Windows drive or UNC prefix rejected.");
    }
    const clean = normalized.replace(/^\/+/, "").replace(/\/+$/, "");
    if (!clean) {
      throw new Error("Unsafe vault path: empty path.");
    }
    const parts = clean.split("/");
    for (let i = 0; i < parts.length; i++) {
      const seg = parts[i];
      if (!seg || seg === "." || seg === "..") {
        throw new Error(`Unsafe vault path segment rejected: "${seg}"`);
      }
      const low = seg.toLowerCase();
      let decoded = low;
      try { decoded = decodeURIComponent(low); } catch (_) {}
      if (
        low === ".obsidian" ||
        decoded === ".obsidian" ||
        low.indexOf("_irb_key_local_only") !== -1 ||
        decoded.indexOf("_irb_key_local_only") !== -1 ||
        /^pseudonyms\.json(?:\.|$)/i.test(low) ||
        /^pseudonyms\.json(?:\.|$)/i.test(decoded)
      ) {
        throw new Error(`Protected vault path segment rejected: "${seg}"`);
      }
    }
    return parts.join("/");
  };

  const ensureVaultFolder = async (folderPath) => {
    const clean = String(folderPath || "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    if (!clean || !app || !app.vault) return;
    const safeFolder = assertSafeVaultMarkdownPath(clean);
    const parts = safeFolder.split("/");
    let cur = "";
    for (let i = 0; i < parts.length; i++) {
      cur = cur ? `${cur}/${parts[i]}` : parts[i];
      if (!app.vault.getAbstractFileByPath(cur) && typeof app.vault.createFolder === "function") {
        try { await app.vault.createFolder(cur); } catch (_) {}
      }
    }
  };

  const writeVaultMarkdownFile = async (relPath, content) => {
    const clean = assertSafeVaultMarkdownPath(relPath);
    if (!app || !app.vault) return clean;
    const slashIdx = clean.lastIndexOf("/");
    if (slashIdx > 0) await ensureVaultFolder(clean.slice(0, slashIdx));
    const existing = app.vault.getAbstractFileByPath(clean);
    if (existing && typeof app.vault.modify === "function") {
      await app.vault.modify(existing, content);
    } else if (typeof app.vault.create === "function") {
      await app.vault.create(clean, content);
    }
    return clean;
  };

  const broadcastActivationToSuite = async (activationPayload) => {
    if (!activationPayload) return;
    try {
      const reg = g.__researcherSuiteRegistry;
      if (reg) {
        reg.activeStudyChronicle = activationPayload;
        if (typeof reg.getAllPlugins === "function") {
          for (const p of reg.getAllPlugins()) {
            if (p && typeof p.activateChronicleSession === "function") {
              try { await p.activateChronicleSession(activationPayload); } catch (_) {}
            }
          }
        }
      }
      const plugs = (app && app.plugins && app.plugins.plugins) || {};
      const tpt = plugs["taxonomy-pdf-triage"];
      if (tpt && typeof tpt.applyChronicleActivationPayload === "function") {
        await tpt.applyChronicleActivationPayload(activationPayload);
      }
    } catch (_) {}
  };

  const syncWithZoteroIfEnabled = async (chronicle) => {
    await ensureLoaded();
    if (!store.settings.chronicleCrossAppSync) return { synced: false, reason: "disabled" };
    if (!chronicle || !chronicle.studyId) return { synced: false, reason: "no-chronicle" };
    const studyId = chronicle.studyId;
    try {
      const plugs = (app && app.plugins && app.plugins.plugins) || {};
      const tzs = plugs["taxonomy-zotero-sync"];
      const port = (tzs && tzs.settings && tzs.settings.localPort) || 23119;
      if (typeof obsidian.requestUrl !== "function") return { synced: false, reason: "no-requestUrl" };
      const resp = await obsidian.requestUrl({
        url: `http://localhost:${port}/aporia-atelier/sync-write`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Zotero-Allowed-Request": "1",
        },
        body: JSON.stringify({
          action: "sync-chronicle",
          chronicle,
          crossAppSyncEnabled: store.settings.chronicleCrossAppSync,
        }),
        throw: false,
      });
      if (resp && resp.status === 200 && resp.json && resp.json.ok) {
        const latestLocal = (store.studies && store.studies[studyId]) || chronicle;
        if (!resp.json.chronicle || resp.json.crossAppSyncEnabled === false) {
          return {
            synced: true,
            merged: false,
            reason: resp.json.reason || "cross-app-sync-disabled",
            chronicle: latestLocal,
          };
        }
        const merged = pipeCore.mergeCrossAppChronicles(latestLocal, resp.json.chronicle, {
          localSyncEnabled: store.settings.chronicleCrossAppSync,
          remoteSyncEnabled: resp.json.crossAppSyncEnabled !== false,
          requireSameStudyId: true,
        });
        if (merged.merged) {
          store.studies[merged.chronicle.studyId] = merged.chronicle;
          await persistStore();
        }
        return { synced: true, merged: merged.merged, reason: merged.reason, chronicle: merged.chronicle };
      }
      if (resp && typeof resp.status === "number" && resp.status > 0) {
        return {
          synced: false,
          reason: "http-error",
          status: resp.status,
          detail: (resp.json && (resp.json.error || resp.json.message)) || "",
        };
      }
    } catch (_) {}
    return { synced: false, reason: "unreachable" };
  };

  const rt = {
    app,
    ensureLoaded,
    getStore: () => store,
    updateSettings: async (patch) => {
      await ensureLoaded();
      store.settings = pipeCore.normalizeChronicleSettings(Object.assign({}, store.settings, patch || {}));
      await persistStore();
      return store.settings;
    },
    isInspecting: () => Boolean(store.inspectingMode && store.inspectingStudyId && store.studies[store.inspectingStudyId]),
    getActiveChronicle: () => store.studies[store.activeStudyId] || Object.values(store.studies)[0],
    getDisplayedChronicle: () => {
      if (store.inspectingMode && store.inspectingStudyId && store.studies[store.inspectingStudyId]) {
        return store.studies[store.inspectingStudyId];
      }
      return store.studies[store.activeStudyId] || Object.values(store.studies)[0];
    },
    getTrafficLights: (targetChron) => {
      const chron = targetChron || rt.getDisplayedChronicle();
      const isAct = chron.studyId === store.activeStudyId && !rt.isInspecting();
      const sentinelReport = evaluateObsidianSentinelForChronicle(app, chron, store.settings.sentinelStaleMode, isAct);
      return pipeCore.computeChronicleTrafficLights(chron, {
        sentinelReport,
        sentinelStaleMode: store.settings.sentinelStaleMode,
        isActiveStudy: isAct,
      });
    },
    createNewStudy: async (studyName, makeActive) => {
      await ensureLoaded();
      const chron = pipeCore.createEmptyStudyChronicle(studyName, { folder: store.settings.chronicleVaultFolder });
      store.studies[chron.studyId] = chron;
      if (makeActive !== false) {
        store.activeStudyId = chron.studyId;
        store.inspectingMode = false;
        store.inspectingStudyId = "";
      } else {
        store.inspectingStudyId = chron.studyId;
        store.inspectingMode = true;
      }
      await persistStore();
      return chron;
    },
    selectForInspect: async (studyId) => {
      await ensureLoaded();
      if (!store.studies[studyId]) return null;
      if (studyId === store.activeStudyId) {
        store.inspectingMode = false;
        store.inspectingStudyId = "";
      } else {
        store.inspectingStudyId = studyId;
        store.inspectingMode = true;
      }
      await persistStore();
      return rt.getDisplayedChronicle();
    },
    recordLevelReport: async (levelReport, opts) => {
      await ensureLoaded();
      const o = opts && typeof opts === "object" ? opts : {};
      const rec = pipeCore.recordChronicleRunToStore(store, levelReport, o);
      store = rec.store;
      await persistStore();
      if ((o.writeVaultMd || store.settings.chronicleAutoWriteVaultMd) && rec.chronicle) {
        await rt.writeOverallMarkdown(rec.chronicle, levelReport);
      }
      if (store.settings.chronicleCrossAppSync && rec.chronicle) {
        void syncWithZoteroIfEnabled(rec.chronicle);
      }
      return rec;
    },
    renameStudy: async (nextRawName, targetStudyId) => {
      await ensureLoaded();
      const targetId = targetStudyId || store.activeStudyId;
      const chron = store.studies[targetId] || rt.getActiveChronicle();
      if (!chron) return null;
      const prevName = chron.studyName;
      const prevPath = chron.vaultChroniclePath;
      const cleanName = pipeCore.sanitizeChronicleStudyName(nextRawName || prevName);
      const nextNames = pipeCore.buildChronicleFilenames(cleanName, store.settings.chronicleVaultFolder);
      chron.studyName = cleanName;
      chron.vaultChroniclePath = nextNames.overallPath;
      chron.updatedAt = new Date().toISOString();
      if (Array.isArray(store.runHistory)) {
        for (const r of store.runHistory) {
          if (r && r.studyId === chron.studyId) r.studyName = cleanName;
        }
      }
      await persistStore();
      let renamedVaultFile = false;
      try {
        if (prevPath && prevPath !== nextNames.overallPath && app && app.vault) {
          const oldAf = app.vault.getAbstractFileByPath(prevPath);
          const conflictAf = app.vault.getAbstractFileByPath(nextNames.overallPath);
          if (oldAf && !conflictAf) {
            const slashIdx = nextNames.overallPath.lastIndexOf("/");
            if (slashIdx > 0) await ensureVaultFolder(nextNames.overallPath.slice(0, slashIdx));
            if (app.fileManager && typeof app.fileManager.renameFile === "function") {
              await app.fileManager.renameFile(oldAf, nextNames.overallPath);
            } else if (typeof app.vault.rename === "function") {
              await app.vault.rename(oldAf, nextNames.overallPath);
            }
            renamedVaultFile = true;
            const newAf = app.vault.getAbstractFileByPath(nextNames.overallPath);
            if (newAf && typeof app.vault.read === "function" && typeof app.vault.modify === "function") {
              const oldMd = await app.vault.read(newAf);
              const headingUpdated = oldMd.replace(/^#\s+.+?\s+[—-]\s+Study Chronicle\s*$/m, `# ${cleanName} — Study Chronicle`);
              const nextMd = pipeCore.upsertChronicleInMarkdown(headingUpdated, chron, {
                studyName: cleanName,
                sentinelReport: evaluateObsidianSentinelForChronicle(app, chron, store.settings.sentinelStaleMode, chron.studyId === store.activeStudyId),
                sentinelStaleMode: store.settings.sentinelStaleMode,
                isActiveStudy: chron.studyId === store.activeStudyId,
              });
              await app.vault.modify(newAf, nextMd);
            }
          }
        }
      } catch (_) {}
      return { chronicle: chron, prevName, prevPath, nextPath: nextNames.overallPath, renamedVaultFile };
    },
    captureAndSaveLevel: async (levelCode, opts) => {
      await ensureLoaded();
      const o = opts && typeof opts === "object" ? opts : {};
      const spec = pipeCore.getChronicleLevelSpec(levelCode);
      const report = collectObsidianLiveLevelReport(app, levelCode, o);
      if (!report.hasRun && !o.allowEmpty) {
        return {
          recorded: false,
          unrun: true,
          studyName: (rt.getActiveChronicle() && rt.getActiveChronicle().studyName) || "Active Research Study",
          report,
          chronicle: rt.getActiveChronicle(),
          message: `No live activity recorded yet in ${spec.pluginsLabel} — open or run ${spec.code} (${spec.title}) first before recording telemetry.`,
        };
      }
      report.hasRun = true;
      if (!report.runAt) report.runAt = new Date().toISOString();
      const rec = await rt.recordLevelReport(report, Object.assign({ forceRecord: true }, o));
      return { recorded: true, unrun: false, studyName: (rec.chronicle && rec.chronicle.studyName) || "Active Research Study", report, chronicle: rec.chronicle };
    },
    captureAllInstalledLevels: async (opts) => {
      await ensureLoaded();
      let capturedCount = 0;
      const capturedCodes = [];
      const skippedCodes = [];
      const activeBefore = rt.getActiveChronicle();
      for (const sp of pipeCore.CHRONICLE_LEVEL_SPECS) {
        const rep = collectObsidianLiveLevelReport(app, sp.code, { autoSnapshot: true });
        if (rep && rep.hasRun) {
          const rec = pipeCore.recordChronicleRunToStore(store, rep, { forceRecord: true });
          store = rec.store;
          capturedCount++;
          capturedCodes.push(sp.code);
        } else {
          skippedCodes.push(sp.code);
          if (
            activeBefore &&
            activeBefore.levels &&
            activeBefore.levels[sp.code] &&
            typeof pipeCore.isZeroActivityLegacyReport === "function" &&
            pipeCore.isZeroActivityLegacyReport(activeBefore.levels[sp.code])
          ) {
            activeBefore.levels[sp.code] = pipeCore.normalizeChronicleLevelReport({ levelCode: sp.code, hasRun: false }, sp.code);
          }
        }
      }
      await persistStore();
      const active = rt.getActiveChronicle();
      if ((opts && opts.writeVaultMd) || store.settings.chronicleAutoWriteVaultMd) {
        await rt.writeOverallMarkdown(active);
      }
      if (store.settings.chronicleCrossAppSync) {
        await syncWithZoteroIfEnabled(active);
      }
      return { capturedCount, capturedCodes, skippedCodes, chronicle: active };
    },
    writeOverallMarkdown: (targetChron, singleUpdatedLevel) =>
      enqueueWrite(async () => {
        await ensureLoaded();
        const chron = targetChron || rt.getDisplayedChronicle();
        const names = pipeCore.buildChronicleFilenames(chron.studyName, store.settings.chronicleVaultFolder);
        const targetPath = chron.vaultChroniclePath || names.overallPath;
        let existingMd = "";
        try {
          const af = app && app.vault && app.vault.getAbstractFileByPath(targetPath);
          if (af && typeof app.vault.read === "function") existingMd = await app.vault.read(af);
        } catch (_) {}
        const trafficOpts = {
          sentinelReport: evaluateObsidianSentinelForChronicle(app, chron, store.settings.sentinelStaleMode, chron.studyId === store.activeStudyId),
          sentinelStaleMode: store.settings.sentinelStaleMode,
          isActiveStudy: chron.studyId === store.activeStudyId,
        };
        let nextMd = "";
        if (existingMd && singleUpdatedLevel) {
          nextMd = pipeCore.upsertChronicleLevelInMarkdown(existingMd, singleUpdatedLevel, Object.assign({ studyName: chron.studyName }, trafficOpts));
        } else if (existingMd && typeof pipeCore.upsertChronicleInMarkdown === "function") {
          nextMd = pipeCore.upsertChronicleInMarkdown(existingMd, chron, Object.assign({ studyName: chron.studyName }, trafficOpts));
        } else {
          nextMd = pipeCore.formatOverallStudyChronicleMD(chron, trafficOpts);
        }
        return await writeVaultMarkdownFile(targetPath, nextMd);
      }),
    exportSingleLevelMarkdown: async (levelCode, targetChron) => {
      await ensureLoaded();
      const chron = targetChron || rt.getDisplayedChronicle();
      const code = pipeCore.normalizeChronicleLevelCode(levelCode);
      let lv = chron.levels[code];
      if (!lv || !lv.hasRun) {
        lv = collectObsidianLiveLevelReport(app, code);
        lv.hasRun = true;
      }
      const names = pipeCore.buildChronicleFilenames(chron.studyName, store.settings.chronicleVaultFolder);
      const md = pipeCore.formatSingleLevelChronicleMD(chron, lv);
      return await writeVaultMarkdownFile(names.getLevelPath(code), md);
    },
    importMarkdownText: async (markdownText, opts) => {
      await ensureLoaded();
      const tpt = app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-pdf-triage"];
      const snap = tpt && typeof tpt.captureChronicleRollbackSnapshot === "function" ? tpt.captureChronicleRollbackSnapshot() : null;
      const res = pipeCore.importChronicleToStore(store, markdownText, Object.assign({ currentWorkspaceSnapshot: snap }, opts));
      if (res.ok) {
        store = res.store;
        await persistStore();
        if (res.mode === "activated" && res.activationPayload) {
          await broadcastActivationToSuite(res.activationPayload);
        }
      }
      return res;
    },
    activateStudyOrLevels: async (studyId, levelCodes) => {
      await ensureLoaded();
      const tpt = app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-pdf-triage"];
      const snap = tpt && typeof tpt.captureChronicleRollbackSnapshot === "function" ? tpt.captureChronicleRollbackSnapshot() : null;
      const res = pipeCore.planChronicleActivation(store, studyId || rt.getDisplayedChronicle().studyId, {
        levelCodes,
        currentWorkspaceSnapshot: snap,
      });
      if (res.ok) {
        store = res.store;
        await persistStore();
        await broadcastActivationToSuite(res.activationPayload);
      }
      return res;
    },
    undoLastActivation: async () => {
      await ensureLoaded();
      const res = pipeCore.undoLastChronicleActivation(store);
      if (res.ok) {
        store = res.store;
        await persistStore();
        const tpt = app && app.plugins && app.plugins.plugins && app.plugins.plugins["taxonomy-pdf-triage"];
        if (res.restoredWorkspaceSnapshot && tpt && typeof tpt.restoreChronicleRollbackSnapshot === "function") {
          await tpt.restoreChronicleRollbackSnapshot(res.restoredWorkspaceSnapshot);
        }
      }
      return res;
    },
    togglePinRun: async (runId) => {
      await ensureLoaded();
      const res = pipeCore.togglePinChronicleRun(store, runId);
      store = res.store;
      await persistStore();
      return res;
    },
    syncWithZotero: async () => {
      await ensureLoaded();
      return await syncWithZoteroIfEnabled(rt.getActiveChronicle());
    },
  };

  g.__aporiaStudyChronicleRuntime = rt;
  void ensureLoaded();
  return rt;
}

function appendStudyChronicleButton(parent, app, stageId, opts) {
  if (!parent) return null;
  const o = opts && typeof opts === "object" ? opts : {};
  const spec = pipeCore.getChronicleLevelSpec(stageId);
  const btn = parent.createEl("button", {
    type: "button",
    cls: `aa-stage-pill${o.compact ? " is-compact" : ""}${o.tight ? " is-tight" : ""}`,
  });
  const stage = pipeCore.getPipelineStageById(spec.stageId);
  applyStagePillColors(btn, stage, getTheme(parent) === "light");
  btn.createSpan({ text: o.iconOnly ? "📜" : `📜 ${spec.code} Chronicle` });
  const tip = `Study Chronicle (${spec.code}) — Inspect run memory, save ${spec.code}.md or Overall Study Chronicle, and view project status lights`;
  btn.setAttribute("aria-label", tip);
  btn.setAttribute("data-tooltip-position", o.tooltipPos || "bottom");
  btn.setAttribute("data-tooltip-delay", "160");
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    openPipelineGuideModal(app, spec.stageId, btn, "chronicle");
  });
  return btn;
}

function appendGuideRichText(parent, rawText) {
  if (!parent) return;
  const doc = getDoc(parent);
  const tokens = typeof pipeCore.tokenizeGuideRichText === "function"
    ? pipeCore.tokenizeGuideRichText(rawText)
    : [{ type: "text", value: String(rawText == null ? "" : rawText) }];
  for (const tok of tokens) {
    if (!tok || !tok.value) continue;
    if (tok.type === "kbd") {
      parent.createEl("kbd", { cls: "aa-sguide-kbd", text: tok.value });
    } else if (tok.type === "code") {
      parent.createEl("code", { cls: "aa-sguide-code", text: tok.value });
    } else if (tok.type === "strong") {
      parent.createEl("strong", { text: tok.value });
    } else if (doc && typeof doc.createTextNode === "function" && typeof parent.appendChild === "function") {
      parent.appendChild(doc.createTextNode(tok.value));
    } else if (typeof parent.createSpan === "function") {
      parent.createSpan({ text: tok.value });
    }
  }
}

function normalizeStudioGuideCards(curTab) {
  if (!curTab) return [];
  if (Array.isArray(curTab.cards) && curTab.cards.length) {
    return curTab.cards.map((c, idx) => ({
      num: c.num != null ? c.num : idx + 1,
      heading: c.heading || c.title || `Step ${idx + 1}`,
      body: c.body || c.detail || "",
      bullets: Array.isArray(c.bullets) ? c.bullets : [],
    }));
  }
  if (Array.isArray(curTab.steps) && curTab.steps.length) {
    return curTab.steps.map((s, idx) => ({
      num: s.num != null ? s.num : idx + 1,
      heading: s.title || s.heading || `Step ${idx + 1}`,
      body: s.detail || s.body || "",
      bullets: Array.isArray(s.bullets) ? s.bullets : [],
    }));
  }
  if (Array.isArray(curTab.sections) && curTab.sections.length) {
    return curTab.sections.map((sec, idx) => ({
      num: idx + 1,
      heading: sec.heading || sec.title || `Section ${idx + 1}`,
      body: sec.body || "",
      bullets: Array.isArray(sec.bullets) ? sec.bullets : [],
    }));
  }
  return [];
}

class AporiaStudioGuideModal extends Modal {
  constructor(app, guideIdOrSpec, opts) {
    super(app);
    const o = opts && typeof opts === "object" ? opts : {};
    this.opts = o;
    this.spec = typeof guideIdOrSpec === "string"
      ? pipeCore.getStudioGuideSpec(guideIdOrSpec)
      : (guideIdOrSpec || pipeCore.getStudioGuideSpec("zotero-desk"));
    this.targetDoc = o.targetDoc || null;
    const resolved = typeof pipeCore.resolveStudioGuideTab === "function"
      ? pipeCore.resolveStudioGuideTab(this.spec, o.initialTab)
      : (this.spec && Array.isArray(this.spec.tabs) && this.spec.tabs[0]);
    this.activeTabId = (resolved && resolved.id) || "overview";
    this._keyHandler = null;
  }

  onOpen() {
    if (this.targetDoc && this.targetDoc.body && this.containerEl && this.containerEl.ownerDocument !== this.targetDoc) {
      try { this.targetDoc.body.appendChild(this.containerEl); } catch (_) {}
    }
    this.modalEl.addClass("aa-pipe-modal", "aa-sguide-modal");
    if (this.opts.modalClass) {
      for (const c of String(this.opts.modalClass).split(/\s+/).filter(Boolean)) {
        this.modalEl.addClass(c);
      }
    }
    const titleLabel = this.opts.titleOverride || (this.spec && this.spec.title) || "Visual Studio Guide";
    ensureAccessibleModalClose(this.modalEl, () => this.close(), titleLabel);
    this._cssChangeRef =
      this.app && this.app.workspace && typeof this.app.workspace.on === "function"
        ? this.app.workspace.on("css-change", () => {
            if (this.contentEl && this.contentEl.isConnected) this.render();
          })
        : null;
    this.render();
  }

  setTab(tabId) {
    const resolved = typeof pipeCore.resolveStudioGuideTab === "function"
      ? pipeCore.resolveStudioGuideTab(this.spec, tabId)
      : (this.spec.tabs || []).find((t) => t.id === tabId);
    if (resolved && resolved.id) {
      this.activeTabId = resolved.id;
      this.render();
    }
  }

  render() {
    const box = this.contentEl;
    box.empty();
    const spec = this.spec;
    const tabs = Array.isArray(spec && spec.tabs) ? spec.tabs : [];
    if (!tabs.length) return;
    const theme = getTheme(this.targetDoc ? this.targetDoc.body : box);
    const isLight = theme === "light";
    const curIdx = Math.max(0, tabs.findIndex((t) => t.id === this.activeTabId));
    const curTab = tabs[curIdx] || tabs[0];
    this.activeTabId = curTab.id;
    const tabAccent = isLight
      ? (curTab.dotColorLight || spec.accentLight || "#6d28d9")
      : (curTab.dotColorDark || spec.accentDark || "#a78bfa");

    // Row 1 Unified Branded Header: [76x46 Bento Logo + Micro Stage Pill Underneath] + [ALL-CAPS Colored Title + Subtitle] ... [ALPHA/BETA] [Doctor] [Orb]
    const bentoSvg = typeof spec.customBentoSvg === "function"
      ? spec.customBentoSvg(theme)
      : (typeof pipeCore.renderStudioGuideBentoLogoSVG === "function"
        ? pipeCore.renderStudioGuideBentoLogoSVG(spec.id, theme)
        : pipeCore.renderPipelineHeaderBentoSVG(theme));
    const uhead = renderUnifiedHeader(box, this.app, {
      variant: "modal",
      inModal: true,
      extraClass: "aa-pipe-head aa-sguide-head",
      guideId: spec.id,
      stageId: spec.stageId || "l2",
      bentoSvg,
      title: this.opts.titleOverride || spec.title,
      subtitle: this.opts.subtitleOverride || spec.subtitle || "",
    });
    const brandPair = uhead.rightEl;
    appendBetaBadge(brandPair, this.app, {
      sourcePluginId: spec.pluginIdObsidian || spec.pluginId || "atelier-organon",
      sourcePluginName: spec.pluginName || spec.title,
      onClick: typeof this.opts.onBetaClick === "function" ? this.opts.onBetaClick : undefined,
    });
    appendSuiteDoctorButton(brandPair, this.app, {
      compact: true,
      sourcePluginId: spec.pluginIdObsidian || spec.pluginId || "atelier-organon",
      sourcePluginName: spec.pluginName || spec.title,
    });
    const orbBtn = brandPair.createEl("button", {
      type: "button",
      cls: "aa-sguide-orb-btn",
    });
    const orbTip = "Aporia Atelier — Open Interactive Research Pipeline Guide";
    orbBtn.setAttribute("aria-label", orbTip);
    orbBtn.setAttribute("data-tooltip-position", "bottom");
    appendSafeSvg(orbBtn, renderAporiaEmblemSvg(theme, 24));
    const resolvedStage = pipeCore.getPipelineStageById(spec.stageId || "l2");
    const guidePageId = (resolvedStage && (resolvedStage.guidePageId || resolvedStage.id)) || "overview";
    orbBtn.addEventListener("click", () => {
      openPipelineGuideModal(this.app, guidePageId, orbBtn, guidePageId);
    });

    // Multi-Tab Colored-Dot Stepper Bar
    const tabBar = box.createDiv({
      cls: "aa-pipe-stepper aa-sguide-tabs",
      attr: { role: "tablist", "aria-label": `${spec.pluginName || spec.title} Visual Guide Tabs` },
    });
    const tabBtns = [];
    for (let i = 0; i < tabs.length; i++) {
      const t = tabs[i];
      const isAct = t.id === curTab.id;
      const tColor = isLight
        ? (t.dotColorLight || spec.accentLight || "#6d28d9")
        : (t.dotColorDark || spec.accentDark || "#a78bfa");
      const btn = tabBar.createEl("button", {
        type: "button",
        cls: `aa-pipe-step-btn aa-sguide-tab-btn${isAct ? " is-active" : ""}`,
        attr: {
          role: "tab",
          "aria-selected": isAct ? "true" : "false",
          tabindex: isAct ? "0" : "-1",
          "data-tab-id": t.id,
        },
      });
      setCssVar(btn, "--aa-step-c", tColor);
      const dot = btn.createSpan({ cls: "aa-pipe-step-dot" });
      setCssVar(dot, "--aa-step-c", tColor);
      btn.createSpan({ text: t.label });
      btn.addEventListener("click", () => {
        this.activeTabId = t.id;
        this.render();
      });
      btn.addEventListener("keydown", (ev) => {
        let nextI = -1;
        if (ev.key === "ArrowRight") nextI = (i + 1) % tabs.length;
        else if (ev.key === "ArrowLeft") nextI = (i - 1 + tabs.length) % tabs.length;
        else if (ev.key === "Home") nextI = 0;
        else if (ev.key === "End") nextI = tabs.length - 1;
        if (nextI >= 0) {
          ev.preventDefault();
          this.activeTabId = tabs[nextI].id;
          this.render();
          if (typeof this.contentEl.querySelectorAll === "function") {
            const newBtns = this.contentEl.querySelectorAll(".aa-sguide-tab-btn");
            if (newBtns[nextI] && typeof newBtns[nextI].focus === "function") newBtns[nextI].focus();
          }
        }
      });
      tabBtns.push(btn);
    }

    const ctx = {
      modal: this,
      app: this.app,
      spec,
      activeTab: curTab,
      activeIndex: curIdx,
      theme,
      isLight,
      close: () => this.close(),
      setTab: (id) => this.setTab(id),
    };

    if (typeof this.opts.renderTopStrip === "function") {
      const stripHost = box.createDiv({ cls: "aa-sguide-top-strip" });
      this.opts.renderTopStrip(stripHost, ctx);
    }

    // Scrollable Tab Page Body
    const body = box.createDiv({
      cls: "aa-pipe-body aa-sguide-body",
      attr: { role: "tabpanel" },
    });
    setCssVar(body, "--aa-sguide-c", tabAccent);

    const hero = body.createDiv({ cls: "aa-pipe-detail-hero aa-sguide-hero" });
    setCssVar(hero, "--aa-stage-c", tabAccent);
    const kickerRow = hero.createDiv({ cls: "aa-sguide-kicker-row" });
    if (curTab.kicker) {
      const k = kickerRow.createSpan({ cls: "aa-sguide-kicker", text: curTab.kicker });
      setCssVar(k, "--aa-sguide-c", tabAccent);
    }
    if (curTab.badge) {
      const b = kickerRow.createSpan({ cls: "aa-sguide-badge", text: curTab.badge });
      setCssVar(b, "--aa-sguide-c", tabAccent);
    }
    const heroTitleEl = hero.createEl("h3", { cls: "aa-pipe-detail-title aa-sguide-hero-title" });
    appendGuideRichText(heroTitleEl, curTab.title);
    if (curTab.summary) {
      const sumEl = hero.createDiv({ cls: "aa-pipe-detail-tag aa-sguide-summary" });
      appendGuideRichText(sumEl, curTab.summary);
    }

    // Pure-Vector Interactive Diagram SVG
    const svgMarkup = typeof spec.customTabSvg === "function"
      ? spec.customTabSvg(curTab, theme)
      : (typeof pipeCore.renderStudioGuideTabSVG === "function"
        ? pipeCore.renderStudioGuideTabSVG(spec, curTab.id, theme)
        : "");
    let svgWrap = null;
    if (svgMarkup) {
      svgWrap = body.createDiv({ cls: "aa-pipe-flow-wrap aa-sguide-svg-box" });
      appendSafeSvg(svgWrap, svgMarkup);
    }

    // 2x2 Left-Accented Numbered Bento Cards
    const cards = normalizeStudioGuideCards(curTab);
    let cardGrid = null;
    if (cards.length) {
      cardGrid = body.createDiv({ cls: "aa-sguide-grid" });
      for (const c of cards) {
        const stepStr = String(c.num);
        const card = cardGrid.createDiv({
          cls: "aa-sguide-card",
          attr: { "data-guide-step": stepStr, tabindex: "0" },
        });
        setCssVar(card, "--aa-sguide-c", tabAccent);
        const cHead = card.createDiv({ cls: "aa-sguide-card-head" });
        const numBadge = cHead.createSpan({ cls: "aa-sguide-num", text: stepStr });
        setCssVar(numBadge, "--aa-sguide-c", tabAccent);
        const cardTitleEl = cHead.createEl("h4", { cls: "aa-sguide-card-title" });
        appendGuideRichText(cardTitleEl, c.heading);
        if (c.body) {
          const cBody = card.createDiv({ cls: "aa-sguide-card-body" });
          appendGuideRichText(cBody, c.body);
        }
        if (c.bullets && c.bullets.length) {
          const ul = card.createEl("ul", { cls: "aa-sguide-card-list" });
          for (const bTxt of c.bullets) {
            const li = ul.createEl("li");
            appendGuideRichText(li, bTxt);
          }
        }
      }
    }

    // Bidirectional SVG <-> Bento Card Step Hover Highlighting
    if (
      svgWrap &&
      cardGrid &&
      typeof svgWrap.querySelectorAll === "function" &&
      typeof cardGrid.querySelectorAll === "function"
    ) {
      const setStepHighlight = (stepVal, on) => {
        if (!stepVal) return;
        svgWrap.querySelectorAll(`[data-guide-step="${stepVal}"]`).forEach((n) => {
          if (n.classList) n.classList.toggle("is-step-hi", on);
        });
        cardGrid.querySelectorAll(`.aa-sguide-card[data-guide-step="${stepVal}"]`).forEach((n) => {
          if (n.classList) n.classList.toggle("is-step-hi", on);
        });
      };
      svgWrap.querySelectorAll("[data-guide-step]").forEach((node) => {
        const st = node.getAttribute("data-guide-step");
        node.addEventListener("mouseenter", () => setStepHighlight(st, true));
        node.addEventListener("mouseleave", () => setStepHighlight(st, false));
      });
      cardGrid.querySelectorAll(".aa-sguide-card[data-guide-step]").forEach((card) => {
        const st = card.getAttribute("data-guide-step");
        card.addEventListener("mouseenter", () => setStepHighlight(st, true));
        card.addEventListener("mouseleave", () => setStepHighlight(st, false));
        card.addEventListener("focusin", () => setStepHighlight(st, true));
        card.addEventListener("focusout", () => setStepHighlight(st, false));
      });
    }

    if (typeof this.opts.renderExtraTabContent === "function") {
      this.opts.renderExtraTabContent(body, curTab, ctx);
    }

    if (curTab.tip) {
      const tipBox = body.createDiv({ cls: "aa-sguide-tip" });
      setCssVar(tipBox, "--aa-sguide-c", tabAccent);
      tipBox.createSpan({ cls: "aa-sguide-tip-kicker", text: "PRO TIP" });
      const tipBody = tipBox.createSpan({ cls: "aa-sguide-tip-text" });
      appendGuideRichText(tipBody, curTab.tip);
    }

    // Sticky Footer Stepper & Action Buttons
    const footer = box.createDiv({ cls: "aa-pipe-footer aa-sguide-footer" });
    const prevBtn = footer.createEl("button", { type: "button", cls: "aa-pipe-nav-btn", text: "← Previous" });
    prevBtn.disabled = curIdx <= 0;
    prevBtn.addEventListener("click", () => {
      if (curIdx > 0) {
        this.activeTabId = tabs[curIdx - 1].id;
        this.render();
      }
    });

    footer.createSpan({
      cls: "aa-sguide-page-pill",
      text: `Page ${curIdx + 1} of ${tabs.length}`,
    });

    const nextBtn = footer.createEl("button", { type: "button", cls: "aa-pipe-nav-btn", text: "Next Page →" });
    nextBtn.disabled = curIdx >= tabs.length - 1;
    nextBtn.addEventListener("click", () => {
      if (curIdx < tabs.length - 1) {
        this.activeTabId = tabs[curIdx + 1].id;
        this.render();
      }
    });

    footer.createDiv({ cls: "aa-pipe-footer-spacer" });

    const actions = Array.isArray(this.opts.actions) ? this.opts.actions : [];
    for (const act of actions) {
      if (!act || !act.label || typeof act.onClick !== "function") continue;
      if (typeof act.whenTab === "string" && act.whenTab !== curTab.id) continue;
      const clsParts = ["aa-pipe-nav-btn"];
      if (act.accent) clsParts.push("is-accent");
      if (act.primary) clsParts.push("mod-cta");
      if (act.cls) clsParts.push(act.cls);
      const aBtn = footer.createEl("button", {
        type: "button",
        cls: clsParts.join(" "),
        text: act.label,
      });
      if (act.tooltip) {
        aBtn.setAttribute("aria-label", act.tooltip);
        aBtn.setAttribute("data-tooltip-position", "top");
      }
      aBtn.addEventListener("click", (ev) => {
        if (act.closeOnClick) this.close();
        act.onClick(ctx, ev, aBtn);
      });
    }

    if (spec.stageId && !this.opts.hidePipelineButton) {
      const pipeBtn = footer.createEl("button", {
        type: "button",
        cls: "aa-pipe-nav-btn",
        text: "Pipeline Guide",
      });
      pipeBtn.addEventListener("click", () => {
        openPipelineGuideModal(this.app, guidePageId, pipeBtn, guidePageId);
      });
    }

    const doneBtn = footer.createEl("button", { type: "button", cls: "aa-pipe-nav-btn mod-cta", text: "Got it" });
    doneBtn.addEventListener("click", () => this.close());
  }

  onClose() {
    if (this._cssChangeRef && this.app && this.app.workspace && typeof this.app.workspace.offref === "function") {
      try { this.app.workspace.offref(this._cssChangeRef); } catch (_) {}
    }
    this._cssChangeRef = null;
    this.contentEl.empty();
  }
}

function openStudioGuideModal(app, guideIdOrSpec, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const modal = new AporiaStudioGuideModal(app, guideIdOrSpec, o);
  const anchor =
    o.sourceEl ||
    (o.targetDoc && (o.targetDoc.body || o.targetDoc)) ||
    (o.hostDoc && (o.hostDoc.body || o.hostDoc)) ||
    null;
  return openModalInHostDoc(modal, anchor);
}

// ── Vault-Level YAML Property Map & Calm Left-Ribbon Consolidator (ADR-03 / ADR-05) ──

const APORIA_SUITE_PLUGIN_IDS = [
  "taxonomy-zotero-sync",
  "taxonomy-notetaker",
  "qualitative-studio",
  "taxonomy-pdf-triage",
  "taxonomy-constellation",
  "evidence-loom",
  "citation-provenance",
  "atelier-organon",
  "vault-fleet-sync",
];

const APORIA_NATIVE_RIBBON_LABELS = new Set([
  "Open Zotero Desk",
  "L1 · Taxonomy Note-Taker — 9-Slot Coding Palette & Quick Tools",
  "Open Qualitative Studio",
  "Open Aporia Atelier Command Center",
  "Open Research Radar (Right Sidebar)",
  "Open Taxonomy Constellation",
  "Open Evidence Loom",
  "Open provenance audit",
  "Open Atelier Organon",
  "Open fleet matrix",
]);

function getVaultConfigFilePath(app, filename) {
  const cfgDir = (app && app.vault && app.vault.configDir) ? String(app.vault.configDir).replace(/\/+$/, "") : ".obsidian";
  return cfgDir + "/" + filename;
}

async function ensureFrontmatterPropertyMapLoaded(app) {
  if (!app || !app.vault || !app.vault.adapter || typeof app.vault.adapter.read !== "function") {
    return pipeCore && pipeCore.getActiveFrontmatterPropertyMap ? pipeCore.getActiveFrontmatterPropertyMap() : null;
  }
  if (app.__aaFrontmatterMapLoadPromise) return app.__aaFrontmatterMapLoadPromise;
  app.__aaFrontmatterMapLoadPromise = (async () => {
    try {
      const cfgPath = getVaultConfigFilePath(app, "aporia-frontmatter-map.json");
      const exists = typeof app.vault.adapter.exists === "function" ? await app.vault.adapter.exists(cfgPath) : true;
      if (exists) {
        const raw = await app.vault.adapter.read(cfgPath);
        const parsed = JSON.parse(String(raw || "{}"));
        if (pipeCore && typeof pipeCore.setActiveFrontmatterPropertyMap === "function") {
          const norm = pipeCore.setActiveFrontmatterPropertyMap(parsed);
          app.__aporiaFrontmatterPropertyMap = norm;
          return norm;
        }
      }
    } catch (_) {}
    const fallback = pipeCore && typeof pipeCore.getActiveFrontmatterPropertyMap === "function"
      ? pipeCore.getActiveFrontmatterPropertyMap()
      : null;
    if (fallback) app.__aporiaFrontmatterPropertyMap = fallback;
    return fallback;
  })();
  return app.__aaFrontmatterMapLoadPromise;
}

async function saveFrontmatterPropertyMapToVault(app, rawMap) {
  const norm = pipeCore && typeof pipeCore.setActiveFrontmatterPropertyMap === "function"
    ? pipeCore.setActiveFrontmatterPropertyMap(rawMap)
    : rawMap;
  if (app) {
    app.__aporiaFrontmatterPropertyMap = norm;
    app.__aaFrontmatterMapLoadPromise = Promise.resolve(norm);
  }
  if (app && app.vault && app.vault.adapter && typeof app.vault.adapter.write === "function") {
    const cfgPath = getVaultConfigFilePath(app, "aporia-frontmatter-map.json");
    await app.vault.adapter.write(cfgPath, JSON.stringify(norm, null, 2) + "\n");
  }
  if (app && app.workspace && typeof app.workspace.trigger === "function") {
    try { app.workspace.trigger("aporia:frontmatter-map-changed", norm); } catch (_) {}
  }
  return norm;
}

function normalizeUiPrefs(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const mode = r.ribbonMode === "consolidated" || r.ribbonMode === "individual" ? r.ribbonMode : "auto";
  const sidebarLaunchMode = r.sidebarLaunchMode === "tabs" || r.sidebarLaunchMode === "stack" ? r.sidebarLaunchMode : "stack";
  const rawCol = r.collapsedSidebars && typeof r.collapsedSidebars === "object" ? r.collapsedSidebars : {};
  const collapsedSidebars = {};
  const keys = Object.keys(rawCol);
  for (let i = 0; i < Math.min(keys.length, 32); i++) {
    const k = String(keys[i] || "").trim().toLowerCase().slice(0, 80);
    if (k && rawCol[keys[i]] === true) {
      collapsedSidebars[k] = true;
    }
  }
  return {
    schema: "aa-ui-prefs-v1",
    ribbonMode: mode,
    sidebarLaunchMode,
    collapsedSidebars,
    foldedRightTopTabBar: Boolean(r.foldedRightTopTabBar),
  };
}

const APORIA_RIGHT_SIDEBAR_TARGETS = new Set([
  "zotero-inspector",
  "research-radar",
  "citation-provenance",
  "atelier-organon",
]);

const APORIA_RIGHT_SIDEBAR_VIEW_TYPES = new Set([
  "taxonomy-zotero-sync-sentinel",
  "taxonomy-zotero-sync-sentinel-sidebar",
  "taxonomy-zotero-sync-inspector",
  "taxonomy-research-radar",
  "tpt-research-radar",
  "citation-provenance-audit",
  "atelier-organon-view",
]);

const APORIA_ALL_SIDEBAR_VIEW_TYPES = new Set([
  "taxonomy-zotero-sync-sentinel",
  "taxonomy-zotero-sync-sentinel-sidebar",
  "taxonomy-zotero-sync-inspector",
  "taxonomy-zotero-sync-collections",
  "taxonomy-zotero-sync-pdf-annotations",
  "taxonomy-research-radar",
  "tpt-research-radar",
  "citation-provenance-audit",
  "atelier-organon-view",
]);

function isRightSidebarSuiteTarget(target) {
  return APORIA_RIGHT_SIDEBAR_TARGETS.has(String(target || "").trim().toLowerCase());
}

function isMobileSidebarRuntime() {
  const plat = obsidian && obsidian.Platform;
  return Boolean(plat && plat.isMobileApp);
}

function getLeafViewTypeSafe(leaf) {
  if (!leaf) return "";
  if (leaf.view && typeof leaf.view.getViewType === "function") {
    return String(leaf.view.getViewType() || "");
  }
  if (leaf.state && leaf.state.type) return String(leaf.state.type);
  return "";
}

function isAporiaRightSidebarLeaf(leaf) {
  return APORIA_RIGHT_SIDEBAR_VIEW_TYPES.has(getLeafViewTypeSafe(leaf));
}

function getSidebarLaunchMode(app) {
  if (isMobileSidebarRuntime()) return "tabs";
  const prefs = (app && app.__aporiaUiPrefs) || normalizeUiPrefs(null);
  return prefs.sidebarLaunchMode === "tabs" ? "tabs" : "stack";
}

async function setSidebarLaunchMode(app, mode, hostDoc) {
  const nextMode = mode === "tabs" ? "tabs" : "stack";
  await saveAporiaUiPrefsToVault(app, { sidebarLaunchMode: nextMode });
  if (hostDoc) {
    showWindowAwareNotice(
      hostDoc,
      nextMode === "tabs"
        ? "Sidebar Launch Mode: Switch Tabs (single active pane)."
        : "Sidebar Launch Mode: Stack Cards (Zotero-style collapsible vertical stack).",
      3400
    );
  }
  return nextMode;
}

function renderSidebarTwirlChevronSvg(size) {
  const sz = size || 11;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`,
    `<path d="M3.75 6 8 10.25 12.25 6"/>`,
    `</svg>`,
  ].join("");
}

function renderSidebarStackBelowSvg(size) {
  const sz = size || 11.5;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`,
    `<rect x="2" y="2" width="12" height="5" rx="1.4"/>`,
    `<rect x="2" y="9" width="12" height="5" rx="1.4"/>`,
    `</svg>`,
  ].join("");
}

function renderSidebarMergeTabSvg(size) {
  const sz = size || 11.5;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="${sz}" height="${sz}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`,
    `<path d="M2 5.2V12.6A1.4 1.4 0 0 0 3.4 14h9.2A1.4 1.4 0 0 0 14 12.6V5.2H2Z"/>`,
    `<path d="M2 5.2V3.4A1.4 1.4 0 0 1 3.4 2h3.4l1.3 1.6H12.6A1.4 1.4 0 0 1 14 5v.2"/>`,
    `</svg>`,
  ].join("");
}

function collectSplitTabGroups(splitNode, acc) {
  const out = acc || [];
  if (!splitNode || typeof splitNode !== "object") return out;
  if (splitNode.type === "tabs" && Array.isArray(splitNode.children)) {
    out.push(splitNode);
    return out;
  }
  if (Array.isArray(splitNode.children)) {
    for (let i = 0; i < splitNode.children.length; i++) {
      collectSplitTabGroups(splitNode.children[i], out);
    }
  }
  return out;
}

function resolveSidebarSplitForLeaf(app, leaf) {
  const ws = app && app.workspace;
  if (!ws || !leaf) return null;
  const root = typeof leaf.getRoot === "function" ? leaf.getRoot() : null;
  if (root && (root === ws.rightSplit || root === ws.leftSplit)) return root;
  if (ws.rightSplit) {
    const rGroups = collectSplitTabGroups(ws.rightSplit);
    for (let i = 0; i < rGroups.length; i++) {
      if (rGroups[i].children.indexOf(leaf) >= 0) return ws.rightSplit;
    }
  }
  if (ws.leftSplit) {
    const lGroups = collectSplitTabGroups(ws.leftSplit);
    for (let i = 0; i < lGroups.length; i++) {
      if (lGroups[i].children.indexOf(leaf) >= 0) return ws.leftSplit;
    }
  }
  return null;
}

function describeSidebarLeafStackState(app, leaf) {
  const splitRoot = resolveSidebarSplitForLeaf(app, leaf);
  if (!splitRoot) {
    return { inSideSplit: false, isSoloStacked: false, siblingGroupCount: 0, splitRoot: null };
  }
  const groups = collectSplitTabGroups(splitRoot);
  const parentTabs = leaf && leaf.parent;
  const inTabs = Boolean(parentTabs && Array.isArray(parentTabs.children));
  const isSoloStacked = Boolean(inTabs && parentTabs.children.length === 1);
  const siblingGroupCount = Math.max(0, groups.filter((g) => g !== parentTabs).length);
  return {
    inSideSplit: true,
    isSoloStacked,
    siblingGroupCount,
    splitRoot,
  };
}

function findLeafSidebarUheadEl(leaf) {
  const cEl = leaf && leaf.view && leaf.view.containerEl;
  if (!cEl || typeof cEl.querySelector !== "function") return null;
  return cEl.querySelector(".aa-uhead.is-sidebar");
}

const RIGHT_SIDEBAR_TARGET_VIEW_TYPES = {
  "library-sentinel": ["taxonomy-zotero-sync-sentinel", "taxonomy-zotero-sync-sentinel-sidebar"],
  "zotero-inspector": ["taxonomy-zotero-sync-inspector"],
  "research-radar": ["taxonomy-research-radar", "tpt-research-radar"],
  "citation-provenance": ["citation-provenance-audit", "citation-provenance"],
  "atelier-organon": ["atelier-organon-view", "atelier-organon-workbench", "atelier-organon"],
};

function clearAllRollupKeysForTarget(app, itemDef, leaf) {
  if (!app) return;
  const cur = app.__aporiaUiPrefs ? app.__aporiaUiPrefs : normalizeUiPrefs(null);
  const nextMap = Object.assign({}, cur.collapsedSidebars || {});
  let changed = false;
  const candidates = [];
  if (itemDef && itemDef.target) candidates.push(String(itemDef.target));
  if (itemDef && itemDef.rightSidebarTarget) candidates.push(String(itemDef.rightSidebarTarget));
  if (itemDef && Array.isArray(itemDef.viewTypes)) {
    for (let i = 0; i < itemDef.viewTypes.length; i++) candidates.push(String(itemDef.viewTypes[i]));
  }
  const vt = getLeafViewTypeSafe(leaf);
  if (vt) candidates.push(vt);
  for (let i = 0; i < candidates.length; i++) {
    const k = String(candidates[i] || "").trim().toLowerCase();
    if (k && nextMap[k]) {
      delete nextMap[k];
      changed = true;
    }
  }
  if (changed) {
    void saveAporiaUiPrefsToVault(app, { collapsedSidebars: nextMap });
  }
}

function forceExpandRightSidebarLeaf(app, leaf, itemDef) {
  if (!leaf) return;
  clearAllRollupKeysForTarget(app, itemDef || null, leaf);
  if (leaf.view && leaf.view.dockedCollapseMode && typeof leaf.view.expandFromDockedRail === "function") {
    void leaf.view.expandFromDockedRail();
  }
  const uhead = findLeafSidebarUheadEl(leaf);
  if (uhead && typeof uhead.__aaSetSidebarCollapsed === "function") {
    if (typeof uhead.__aaIsSidebarCollapsed !== "function" || uhead.__aaIsSidebarCollapsed()) {
      uhead.__aaSetSidebarCollapsed(false, true);
    }
  }
  const cEl = leaf.view && leaf.view.containerEl;
  if (cEl && typeof cEl.closest === "function") {
    const leafContent = cEl.closest(".workspace-leaf-content") || (cEl.classList && cEl.classList.contains("workspace-leaf-content") ? cEl : null);
    if (leafContent && leafContent.classList) {
      leafContent.classList.remove("aa-leaf-sidebar-collapsed");
    }
    const cardHost = typeof cEl.querySelector === "function" ? cEl.querySelector(".aa-uhead-host-card.aa-card-sidebar-collapsed") : null;
    if (cardHost && cardHost.classList) {
      cardHost.classList.remove("aa-card-sidebar-collapsed");
    }
    if (uhead && uhead.classList) {
      uhead.classList.remove("is-sidebar-collapsed");
    }
    const tabsEl = cEl.closest(".workspace-tabs");
    if (tabsEl) {
      if (tabsEl.classList) {
        tabsEl.classList.remove("aa-tabs-sidebar-collapsed", "aa-tabs-has-status-pad", "tzs-tabs-insp-strip-collapsed");
      }
      if (tabsEl.style && typeof tabsEl.style.removeProperty === "function") {
        try { tabsEl.style.removeProperty("--aa-collapsed-sidebar-h"); } catch (_) {}
        try { tabsEl.style.removeProperty("--aa-collapsed-status-pad"); } catch (_) {}
        try { tabsEl.style.removeProperty("--tzs-insp-strip-h"); } catch (_) {}
      }
    }
  }
  const parentTabs = leaf.parent;
  const sp = resolveSidebarSplitForLeaf(app, leaf);
  if (sp) {
    rebalanceSidebarSplitDimensions(app, sp, parentTabs || null, { explicitToggle: true });
  } else if (parentTabs && typeof parentTabs.setDimension === "function") {
    const curDim = typeof parentTabs.dimension === "number" ? parentTabs.dimension : 33;
    const tabsDom = cEl && typeof cEl.closest === "function" ? cEl.closest(".workspace-tabs") : null;
    const tabsH = tabsDom && typeof tabsDom.getBoundingClientRect === "function" ? tabsDom.getBoundingClientRect().height : 300;
    if (curDim < 20 || (tabsH > 0 && tabsH < 120)) {
      const restored = Math.max(30, Math.min(54, Number(parentTabs.__aaPreCollapseDim) || 35));
      try { parentTabs.setDimension(restored); } catch (_) {}
      if (app && app.workspace && typeof app.workspace.requestResize === "function") {
        try { app.workspace.requestResize(); } catch (_) {}
      }
    }
  }
}

function measureBoundedSidebarGroupNaturalHeight(group) {
  const el = group && group.containerEl;
  if (!el || typeof el.querySelector !== "function" || typeof el.getBoundingClientRect !== "function") return 0;
  const idx = typeof group.currentTab === "number" ? group.currentTab : 0;
  const leaf = (Array.isArray(group.children) && (group.children[idx] || group.children[0])) || null;
  const lc = (leaf && leaf.view && leaf.view.containerEl) || el;
  const vc =
    (lc && lc.classList && lc.classList.contains("view-content") ? lc : null) ||
    (lc && typeof lc.querySelector === "function" ? lc.querySelector(".view-content") : null);
  if (!vc || !vc.classList) return 0;
  // Elastic full-column views (like Atelier Organon chat feed) expand flexibly rather than having a fixed card stack height
  if (vc.classList.contains("ao-view-root")) return 0;
  const isAporiaBounded =
    vc.classList.contains("tzs-sent-root") ||
    vc.classList.contains("tpt-radar-root") ||
    vc.classList.contains("cpa-view") ||
    Boolean(typeof vc.querySelector === "function" && vc.querySelector(":scope > .tzs-sidebar-pane"));
  if (!isAporiaBounded) return 0;

  const ownerDoc = el.ownerDocument || (typeof document !== "undefined" ? document : null);
  const winRef = (ownerDoc && ownerDoc.defaultView) || (typeof window !== "undefined" ? window : null);
  let tabHdrH = 0;
  const tabHdrEl = el.querySelector(":scope > .workspace-tab-header-container");
  if (tabHdrEl && typeof tabHdrEl.getBoundingClientRect === "function") {
    const hdrDisp = winRef && typeof winRef.getComputedStyle === "function" ? winRef.getComputedStyle(tabHdrEl).display : "";
    if (hdrDisp !== "none") {
      tabHdrH = Math.max(0, Math.round(tabHdrEl.getBoundingClientRect().height || 0));
    }
  }

  let stackTarget = vc;
  const innerPane = typeof vc.querySelector === "function" ? vc.querySelector(":scope > .tzs-sidebar-pane") : null;
  if (innerPane) stackTarget = innerPane;

  let measuredContentH = 0;
  const kids = stackTarget.children ? Array.from(stackTarget.children) : [];
  const visKids = kids.filter((k) => {
    if (!k || typeof k.getBoundingClientRect !== "function") return false;
    const kr = k.getBoundingClientRect();
    return kr && kr.height > 0;
  });
  if (visKids.length > 0) {
    const firstR = visKids[0].getBoundingClientRect();
    const lastR = visKids[visKids.length - 1].getBoundingClientRect();
    let padV = 16;
    if (winRef && typeof winRef.getComputedStyle === "function") {
      const vcs = winRef.getComputedStyle(stackTarget);
      padV = (parseFloat(vcs.paddingTop) || 0) + (parseFloat(vcs.paddingBottom) || 0);
    }
    measuredContentH = Math.ceil(lastR.bottom - firstR.top + padV);
  }
  if (vc.scrollHeight > vc.clientHeight + 2) {
    measuredContentH = Math.max(measuredContentH, Math.ceil(vc.scrollHeight));
  }
  return measuredContentH > 40 ? measuredContentH + tabHdrH : 0;
}

function rebalanceSidebarSplitDimensions(app, splitRoot, focusGroup, opts) {
  if (!splitRoot) return false;
  const cfg = opts && typeof opts === "object" ? opts : {};
  const explicitToggle = Boolean(cfg.explicitToggle);
  const groups = collectSplitTabGroups(splitRoot);
  if (!groups || groups.length < 2) return false;
  const splitEl = splitRoot.containerEl;
  if (!splitEl || typeof splitEl.getBoundingClientRect !== "function") return false;
  const splitRect = splitEl.getBoundingClientRect();
  const splitH = splitRect ? Math.round(splitRect.height) : 0;
  if (splitH < 240) return false;

  const collapsedGroups = [];
  const expandedGroups = [];
  let collapsedPx = 0;

  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const gEl = g && g.containerEl;
    const isCol = Boolean(
      gEl &&
        gEl.classList &&
        (gEl.classList.contains("aa-tabs-sidebar-collapsed") || gEl.classList.contains("aa-native-tabs-folded"))
    );
    if (isCol) {
      if (typeof g.dimension === "number" && g.dimension >= 8) {
        g.__aaPreCollapseDim = g.dimension;
      }
      collapsedGroups.push(g);
      const gh = gEl && typeof gEl.getBoundingClientRect === "function" ? Math.round(gEl.getBoundingClientRect().height) : 36;
      collapsedPx += Math.max(34, gh || 36);
    } else {
      expandedGroups.push(g);
    }
  }

  const zeroCollapsedInlineFlex = () => {
    for (let i = 0; i < collapsedGroups.length; i++) {
      const cEl = collapsedGroups[i] && collapsedGroups[i].containerEl;
      if (cEl && cEl.style) {
        if (cEl.style.flexGrow && cEl.style.flexGrow !== "0") {
          cEl.__aaSavedFlexGrow = cEl.style.flexGrow;
        }
        cEl.style.flexGrow = "0";
      }
    }
  };

  if (!expandedGroups.length) {
    zeroCollapsedInlineFlex();
    return false;
  }

  const collapsedHoarding = collapsedGroups.some((cg) => (Number(cg.dimension) || 0) >= 5);
  if (!explicitToggle && !focusGroup && !collapsedHoarding) {
    // Preserve manual user drags on Obsidian sidebar split dividers during passive header renders / AI replies
    zeroCollapsedInlineFlex();
    return false;
  }

  const availExpPx = Math.max(160, splitH - collapsedPx);
  const remDimPool = Math.max(20, 100 - collapsedGroups.length * 2);

  if (expandedGroups.length === 1) {
    const only = expandedGroups[0];
    let changedSingle = false;
    for (let i = 0; i < collapsedGroups.length; i++) {
      if (typeof collapsedGroups[i].setDimension === "function" && collapsedGroups[i].dimension !== 2) {
        try { collapsedGroups[i].setDimension(2); changedSingle = true; } catch (_) {}
      }
    }
    if (typeof only.setDimension === "function" && Math.abs((Number(only.dimension) || 0) - remDimPool) > 1) {
      try { only.setDimension(remDimPool); changedSingle = true; } catch (_) {}
    }
    if (changedSingle && typeof splitRoot.recomputeChildrenDimensions === "function") {
      try { splitRoot.recomputeChildrenDimensions(); } catch (_) {}
    }
    zeroCollapsedInlineFlex();
    return changedSingle;
  }

  // Measure each expanded group's current height; never steal height back for non-focused bounded siblings
  const metas = expandedGroups.map((g) => {
    const gEl = g.containerEl;
    const curH =
      gEl && typeof gEl.getBoundingClientRect === "function"
        ? Math.max(60, Math.round(gEl.getBoundingClientRect().height || 0))
        : Math.round(availExpPx / expandedGroups.length);
    const naturalH = g === focusGroup ? measureBoundedSidebarGroupNaturalHeight(g) : 0;
    const isOrganon = Boolean(gEl && typeof gEl.querySelector === "function" && gEl.querySelector(".view-content.ao-view-root"));
    const floorPx = isOrganon ? 250 : naturalH > 0 ? 190 : 96;
    const desiredBoundedH = naturalH > 0 ? Math.min(naturalH + 6, Math.round(availExpPx * 0.66)) : 0;
    return { g, curH, naturalH, desiredBoundedH, isOrganon, floorPx, targetPx: curH };
  });

  const focusMeta = focusGroup ? metas.find((m) => m.g === focusGroup) || null : null;
  let wantFocusPx = 0;
  let focusNeedsExpand = false;
  if (focusMeta) {
    if (focusMeta.desiredBoundedH > 0) {
      wantFocusPx = Math.max(focusMeta.floorPx, focusMeta.desiredBoundedH);
    } else if (Number(focusGroup.__aaPreCollapseDim) >= 12) {
      wantFocusPx = Math.max(
        focusMeta.floorPx,
        Math.min(Math.round(availExpPx * 0.82), Math.round((Number(focusGroup.__aaPreCollapseDim) / 100) * availExpPx))
      );
    } else {
      wantFocusPx = Math.max(focusMeta.floorPx, Math.min(460, Math.round(availExpPx * 0.48)));
    }
    const minComfortH = focusMeta.isOrganon
      ? 300
      : focusMeta.desiredBoundedH > 0
      ? focusMeta.desiredBoundedH - 6
      : 210;
    focusNeedsExpand = focusMeta.curH < Math.min(wantFocusPx - 8, minComfortH);
  }

  // Only adjust dimensions when:
  // (1) a collapsed drawer is hoarding dimension >= 5,
  // (2) focusGroup was just expanded from collapsed / tiny height, or
  // (3) a drawer just collapsed explicitly (focusGroup === null && explicitToggle && collapsedGroups.length > 0).
  const justCollapsedDrawer = Boolean(explicitToggle && !focusGroup && collapsedGroups.length > 0);
  if (!collapsedHoarding && !focusNeedsExpand && !justCollapsedDrawer) {
    zeroCollapsedInlineFlex();
    return false;
  }

  if (focusNeedsExpand && focusMeta) {
    const siblings = metas.filter((m) => m !== focusMeta);
    const minSiblingReserve = siblings.length * 90;
    focusMeta.targetPx = Math.min(wantFocusPx, Math.max(120, availExpPx - minSiblingReserve));
    const remPx = Math.max(0, availExpPx - focusMeta.targetPx);
    const curSibSum = Math.max(1, siblings.reduce((acc, m) => acc + Math.max(60, m.curH), 0));
    for (let i = 0; i < siblings.length; i++) {
      const sm = siblings[i];
      const weight = Math.max(60, sm.curH) / curSibSum;
      sm.targetPx = Math.max(76, Math.round(remPx * weight));
    }
  } else {
    // Preserve existing relative heights across all expanded siblings while reclaiming collapsed deadspace
    const curExpSum = Math.max(1, metas.reduce((acc, m) => acc + Math.max(60, m.curH), 0));
    for (let i = 0; i < metas.length; i++) {
      const m = metas[i];
      m.targetPx = Math.max(76, Math.round(availExpPx * (Math.max(60, m.curH) / curExpSum)));
    }
  }

  const totalTargetPx = Math.max(1, metas.reduce((acc, m) => acc + m.targetPx, 0));
  for (let i = 0; i < collapsedGroups.length; i++) {
    if (typeof collapsedGroups[i].setDimension === "function") {
      try { collapsedGroups[i].setDimension(2); } catch (_) {}
    }
  }
  for (let i = 0; i < metas.length; i++) {
    const m = metas[i];
    if (typeof m.g.setDimension === "function") {
      const nextDim = Math.max(6, Number(((m.targetPx / totalTargetPx) * remDimPool).toFixed(3)));
      try { m.g.setDimension(nextDim); } catch (_) {}
    }
  }
  if (typeof splitRoot.recomputeChildrenDimensions === "function") {
    try { splitRoot.recomputeChildrenDimensions(); } catch (_) {}
  }
  zeroCollapsedInlineFlex();
  if (app && app.workspace) {
    if (typeof app.workspace.requestResize === "function") {
      try { app.workspace.requestResize(); } catch (_) {}
    }
    if (typeof app.workspace.requestSaveLayout === "function") {
      try { app.workspace.requestSaveLayout(); } catch (_) {}
    }
  }
  return true;
}

function ensureLeafSidebarExpanded(app, leaf) {
  forceExpandRightSidebarLeaf(app, leaf, null);
}

function toggleOrPrepareRightSidebarCompanion(app, itemDef, ev) {
  if (!app || !itemDef) return { action: "open", leaf: null };
  if (ev && typeof ev === "object") {
    if (ev.__aaCompanionToggleDone) return { action: "collapsed", leaf: null };
    if (ev.__aaCompanionToggleChecked) return { action: "expand", leaf: null };
  }
  const hasModifier = Boolean(ev && (ev.altKey || ev.shiftKey || ev.ctrlKey || ev.metaKey));
  const ws = app.workspace;
  const rightSplit = ws && ws.rightSplit;
  const targetKey = String(itemDef.target || itemDef.rightSidebarTarget || "").trim().toLowerCase();
  const viewTypes = Array.isArray(itemDef.viewTypes) && itemDef.viewTypes.length
    ? itemDef.viewTypes
    : (RIGHT_SIDEBAR_TARGET_VIEW_TYPES[targetKey] || []);
  const spec = { target: targetKey, viewTypes };

  if (!ws || typeof ws.getLeavesOfType !== "function" || !rightSplit) {
    clearAllRollupKeysForTarget(app, spec, null);
    return { action: "open", leaf: null };
  }

  // If Zotero Inspector is currently holding rightSplit in 44px vertical rail mode and the user clicked a sibling companion,
  // restore rightSplit to full width and transition Zotero Inspector cleanly into its Horizontal Icon Strip (preserving its button bar!)
  // so the clicked companion slides open directly below the Inspector button bar.
  if (targetKey !== "zotero-inspector") {
    const inspLeaves = ws.getLeavesOfType("taxonomy-zotero-sync-inspector") || [];
    for (let i = 0; i < inspLeaves.length; i++) {
      const il = inspLeaves[i];
      if (il && il.view && il.view.dockedCollapseMode === "rail" && resolveSidebarSplitForLeaf(app, il) === rightSplit) {
        const iUhead = findLeafSidebarUheadEl(il);
        if (iUhead && typeof iUhead.__aaSetSidebarCollapsed === "function") {
          iUhead.__aaSetSidebarCollapsed(false, false);
        }
        if (typeof il.view.collapseToDockedRail === "function") {
          il.view.collapseToDockedRail(true);
          const remeasureStrip = () => {
            if (!il.view || il.view.dockedCollapseMode !== "strip") return;
            const cEl = il.view.containerEl;
            const tEl = cEl && typeof cEl.closest === "function" ? cEl.closest(".workspace-tabs") : null;
            const hEl = cEl && typeof cEl.querySelector === "function" ? cEl.querySelector(".tzs-insp-horiz-icon-strip") : null;
            if (tEl && hEl && typeof il.view.syncHorizStripTabsHeight === "function") {
              il.view.syncHorizStripTabsHeight(tEl, hEl);
            }
          };
          scheduleInWin(il.view.containerEl, remeasureStrip, 42);
          scheduleInWin(il.view.containerEl, remeasureStrip, 160);
        } else if (typeof il.view.expandFromDockedRail === "function") {
          void il.view.expandFromDockedRail();
        }
      }
    }
  }

  if (rightSplit.collapsed) {
    clearAllRollupKeysForTarget(app, spec, null);
    if (ev && typeof ev === "object") ev.__aaCompanionToggleChecked = true;
    return { action: "open", leaf: null };
  }

  let targetLeaf = null;
  for (let i = 0; i < viewTypes.length; i++) {
    const leaves = ws.getLeavesOfType(viewTypes[i]) || [];
    const rightMatch = leaves.find((l) => resolveSidebarSplitForLeaf(app, l) === rightSplit);
    if (rightMatch) {
      targetLeaf = rightMatch;
      break;
    }
  }

  if (!targetLeaf) {
    clearAllRollupKeysForTarget(app, spec, null);
    if (ev && typeof ev === "object") ev.__aaCompanionToggleChecked = true;
    return { action: "open", leaf: null };
  }

  const parentTabs = targetLeaf.parent;
  const curIdx = parentTabs && typeof parentTabs.currentTab === "number" ? parentTabs.currentTab : 0;
  const isActiveInGroup =
    !parentTabs || !Array.isArray(parentTabs.children) || parentTabs.children[curIdx] === targetLeaf;

  const uhead = findLeafSidebarUheadEl(targetLeaf);
  const cEl = targetLeaf.view && targetLeaf.view.containerEl;
  const tabsEl = cEl && typeof cEl.closest === "function" ? cEl.closest(".workspace-tabs") : null;
  const tabsH = tabsEl && typeof tabsEl.getBoundingClientRect === "function" ? tabsEl.getBoundingClientRect().height : 300;
  const isHeaderRolledUp = Boolean(
    (uhead && typeof uhead.__aaIsSidebarCollapsed === "function" && uhead.__aaIsSidebarCollapsed()) ||
      (uhead && uhead.classList && uhead.classList.contains("is-sidebar-collapsed")) ||
      (tabsEl && tabsEl.classList && tabsEl.classList.contains("aa-tabs-sidebar-collapsed"))
  );
  const isInspRailOrStrip = Boolean(targetLeaf.view && targetLeaf.view.dockedCollapseMode);
  const isSquished = Boolean(tabsEl && tabsH > 0 && tabsH < 120 && !isHeaderRolledUp);

  if (!hasModifier && isActiveInGroup && !isHeaderRolledUp && !isInspRailOrStrip && !isSquished) {
    if (uhead && typeof uhead.__aaSetSidebarCollapsed === "function") {
      uhead.__aaSetSidebarCollapsed(true, true);
      if (ev && typeof ev === "object") ev.__aaCompanionToggleDone = true;
      return { action: "collapsed", leaf: targetLeaf };
    }
  }

  forceExpandRightSidebarLeaf(app, targetLeaf, spec);
  if (ev && typeof ev === "object") ev.__aaCompanionToggleChecked = true;
  return { action: "expand", leaf: targetLeaf };
}

function captureSidebarStackPreState(app, explicitSplitRoot) {
  const ws = app && app.workspace;
  const splitRoot = explicitSplitRoot || (ws && ws.rightSplit) || null;
  const activeLeafByGroup = new Map();
  const visibleAporiaLeaves = [];
  if (!splitRoot || splitRoot.collapsed) {
    return { splitRoot, activeLeafByGroup, visibleAporiaLeaves };
  }
  const groups = collectSplitTabGroups(splitRoot);
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const idx = typeof g.currentTab === "number" ? g.currentTab : 0;
    const activeLeaf = g.children[idx] || g.children[0] || null;
    if (activeLeaf) {
      activeLeafByGroup.set(g, activeLeaf);
      if (isAporiaRightSidebarLeaf(activeLeaf)) {
        visibleAporiaLeaves.push(activeLeaf);
      }
    }
  }
  return { splitRoot, activeLeafByGroup, visibleAporiaLeaves };
}

function popSidebarLeafToVerticalStack(app, leaf, explicitSplitRoot, opts) {
  const ws = app && app.workspace;
  if (!ws || !leaf) return leaf;
  const o = opts && typeof opts === "object" ? opts : {};
  const splitRoot = explicitSplitRoot || resolveSidebarSplitForLeaf(app, leaf) || ws.rightSplit;
  if (!splitRoot || (splitRoot !== ws.rightSplit && splitRoot !== ws.leftSplit)) return leaf;

  const oldTabs = leaf.parent;
  if (!oldTabs || !Array.isArray(oldTabs.children)) return leaf;
  if (oldTabs.children.length <= 1) {
    if (splitRoot.collapsed && typeof splitRoot.expand === "function") splitRoot.expand();
    ensureLeafSidebarExpanded(app, leaf);
    if (typeof ws.revealLeaf === "function") ws.revealLeaf(leaf);
    return leaf;
  }

  const restorePrev =
    (o.restorePrevLeaf && o.restorePrevLeaf !== leaf && oldTabs.children.indexOf(o.restorePrevLeaf) >= 0 && o.restorePrevLeaf) ||
    oldTabs.children.find((c) => c !== leaf && APORIA_ALL_SIDEBAR_VIEW_TYPES.has(getLeafViewTypeSafe(c))) ||
    oldTabs.children.find((c) => c !== leaf) ||
    null;

  const isLeft = Boolean(ws.leftSplit && splitRoot === ws.leftSplit);
  const placeholder = isLeft
    ? (typeof ws.getLeftLeaf === "function" ? ws.getLeftLeaf(true) : null)
    : (typeof ws.getRightLeaf === "function" ? ws.getRightLeaf(true) : null);

  if (
    placeholder &&
    placeholder.parent &&
    placeholder.parent !== oldTabs &&
    typeof oldTabs.removeChild === "function" &&
    typeof placeholder.parent.insertChild === "function"
  ) {
    const newTabs = placeholder.parent;
    if (app) app.__aaReparentingSidebarLeafDepth = (app.__aaReparentingSidebarLeafDepth || 0) + 1;
    try {
      oldTabs.removeChild(leaf);
      if (restorePrev && oldTabs.children.indexOf(restorePrev) >= 0 && typeof oldTabs.selectTab === "function") {
        try { oldTabs.selectTab(restorePrev); } catch (_) {}
      }
      newTabs.insertChild(0, leaf);
      if (typeof placeholder.detach === "function") {
        try { placeholder.detach(); } catch (_) {}
      }
      if (typeof newTabs.selectTab === "function") {
        try { newTabs.selectTab(leaf); } catch (_) {}
      }
    } finally {
      if (app) app.__aaReparentingSidebarLeafDepth = Math.max(0, (app.__aaReparentingSidebarLeafDepth || 1) - 1);
    }
  } else if (restorePrev && typeof ws.createLeafBySplit === "function" && typeof leaf.getViewState === "function") {
    const vs = leaf.getViewState();
    const fresh = ws.createLeafBySplit(restorePrev, "horizontal", false);
    if (fresh && vs && vs.type && typeof fresh.setViewState === "function") {
      if (typeof leaf.detach === "function") leaf.detach();
      void fresh.setViewState(vs);
      leaf = fresh;
    }
  }

  if (splitRoot.collapsed && typeof splitRoot.expand === "function") {
    try { splitRoot.expand(); } catch (_) {}
  }
  ensureLeafSidebarExpanded(app, leaf);
  if (typeof ws.revealLeaf === "function") {
    try { ws.revealLeaf(leaf); } catch (_) {}
  }
  if (typeof splitRoot.recomputeChildrenDimensions === "function") {
    try { splitRoot.recomputeChildrenDimensions(); } catch (_) {}
  }
  if (app && app.__aaPinnedSuiteDockWatcher && typeof app.__aaPinnedSuiteDockWatcher.sweep === "function") {
    app.__aaPinnedSuiteDockWatcher.sweep();
  }
  return leaf;
}

function mergeSidebarLeafIntoTabGroup(app, leaf, explicitSplitRoot) {
  const ws = app && app.workspace;
  if (!ws || !leaf) return leaf;
  const splitRoot = explicitSplitRoot || resolveSidebarSplitForLeaf(app, leaf) || ws.rightSplit;
  if (!splitRoot || (splitRoot !== ws.rightSplit && splitRoot !== ws.leftSplit)) return leaf;

  const oldTabs = leaf.parent;
  if (!oldTabs || !Array.isArray(oldTabs.children) || oldTabs.children.length > 1) return leaf;

  const groups = collectSplitTabGroups(splitRoot).filter((g) => g !== oldTabs);
  if (!groups.length) return leaf;
  const targetTabs = groups.find((g) => g.children.length > 1) || groups[0];

  if (typeof oldTabs.removeChild === "function" && typeof targetTabs.insertChild === "function") {
    if (app) app.__aaReparentingSidebarLeafDepth = (app.__aaReparentingSidebarLeafDepth || 0) + 1;
    try {
      oldTabs.removeChild(leaf);
      targetTabs.insertChild(targetTabs.children.length, leaf);
      if (typeof targetTabs.selectTab === "function") {
        try { targetTabs.selectTab(leaf); } catch (_) {}
      }
    } finally {
      if (app) app.__aaReparentingSidebarLeafDepth = Math.max(0, (app.__aaReparentingSidebarLeafDepth || 1) - 1);
    }
  }
  ensureLeafSidebarExpanded(app, leaf);
  if (typeof ws.revealLeaf === "function") {
    try { ws.revealLeaf(leaf); } catch (_) {}
  }
  if (typeof splitRoot.recomputeChildrenDimensions === "function") {
    try { splitRoot.recomputeChildrenDimensions(); } catch (_) {}
  }
  if (app && app.__aaPinnedSuiteDockWatcher && typeof app.__aaPinnedSuiteDockWatcher.sweep === "function") {
    app.__aaPinnedSuiteDockWatcher.sweep();
  }
  return leaf;
}

function mergeAllSidebarLeavesToTabs(app, explicitSplitRoot, activeKeepLeaf) {
  const ws = app && app.workspace;
  const splitRoot = explicitSplitRoot || (ws && ws.rightSplit) || null;
  if (!ws || !splitRoot) return 0;
  const groups = collectSplitTabGroups(splitRoot);
  if (groups.length <= 1) return 0;
  const targetTabs = groups.find((g) => g.children.length > 1) || groups[0];
  let moved = 0;
  if (app) app.__aaReparentingSidebarLeafDepth = (app.__aaReparentingSidebarLeafDepth || 0) + 1;
  try {
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      if (g === targetTabs) continue;
      const snap = g.children.slice();
      for (let j = 0; j < snap.length; j++) {
        const l = snap[j];
        if (!l || typeof g.removeChild !== "function" || typeof targetTabs.insertChild !== "function") continue;
        g.removeChild(l);
        targetTabs.insertChild(targetTabs.children.length, l);
        ensureLeafSidebarExpanded(app, l);
        moved++;
      }
    }
  } finally {
    if (app) app.__aaReparentingSidebarLeafDepth = Math.max(0, (app.__aaReparentingSidebarLeafDepth || 1) - 1);
  }
  if (activeKeepLeaf && targetTabs.children.indexOf(activeKeepLeaf) >= 0 && typeof targetTabs.selectTab === "function") {
    try { targetTabs.selectTab(activeKeepLeaf); } catch (_) {}
    if (typeof ws.revealLeaf === "function") {
      try { ws.revealLeaf(activeKeepLeaf); } catch (_) {}
    }
  }
  if (typeof splitRoot.recomputeChildrenDimensions === "function") {
    try { splitRoot.recomputeChildrenDimensions(); } catch (_) {}
  }
  if (app && app.__aaPinnedSuiteDockWatcher && typeof app.__aaPinnedSuiteDockWatcher.sweep === "function") {
    app.__aaPinnedSuiteDockWatcher.sweep();
  }
  return moved;
}

function applyCalmAutoTwirlIfCramped(app, splitRoot, protectedLeaves) {
  if (!splitRoot) return 0;
  const keepSet = new Set((protectedLeaves || []).filter(Boolean));
  const groups = collectSplitTabGroups(splitRoot);
  if (groups.length < 3) return 0;

  let splitH = 900;
  try {
    if (splitRoot.containerEl && typeof splitRoot.containerEl.getBoundingClientRect === "function") {
      const r = splitRoot.containerEl.getBoundingClientRect();
      if (r && r.height > 120) splitH = r.height;
    } else if (typeof window !== "undefined" && window.innerHeight > 120) {
      splitH = window.innerHeight;
    }
  } catch (_) {}

  const aporiaCards = [];
  let collapsedCount = 0;
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const idx = typeof g.currentTab === "number" ? g.currentTab : 0;
    const activeLeaf = g.children[idx] || g.children[0];
    if (!activeLeaf) continue;
    const uhead = findLeafSidebarUheadEl(activeLeaf);
    if (!uhead || typeof uhead.__aaIsSidebarCollapsed !== "function" || typeof uhead.__aaSetSidebarCollapsed !== "function") {
      continue;
    }
    const isCol = Boolean(uhead.__aaIsSidebarCollapsed());
    if (isCol) collapsedCount++;
    aporiaCards.push({ leaf: activeLeaf, uhead, isCol });
  }

  let expandedCount = groups.length - collapsedCount;
  if (expandedCount < 3) return 0;
  const availPerExpanded = () => (splitH - collapsedCount * 36) / Math.max(1, expandedCount);
  if (availPerExpanded() >= 230) return 0;

  let autoTwirled = 0;
  for (let i = 0; i < aporiaCards.length; i++) {
    const c = aporiaCards[i];
    if (c.isCol || keepSet.has(c.leaf)) continue;
    if (expandedCount <= 2 || availPerExpanded() >= 230) break;
    c.uhead.__aaSetSidebarCollapsed(true, true);
    c.isCol = true;
    collapsedCount++;
    expandedCount--;
    autoTwirled++;
  }
  return autoTwirled;
}

function finalizeOpenedSidebarLeaf(app, leaf, preState, opts) {
  const ws = app && app.workspace;
  if (!ws || !leaf) return leaf;
  const o = opts && typeof opts === "object" ? opts : {};
  const splitRoot = resolveSidebarSplitForLeaf(app, leaf);
  if (!splitRoot || splitRoot !== ws.rightSplit) return leaf;

  ensureLeafSidebarExpanded(app, leaf);

  const winH = (typeof window !== "undefined" && window.innerHeight) ? window.innerHeight : 900;
  const forceTab = Boolean(o.forceTab);
  const forceStack = Boolean(o.forceStack) && !isMobileSidebarRuntime();
  const isZoteroInspector =
    Boolean(o.pinTop) || getLeafViewTypeSafe(leaf) === "taxonomy-zotero-sync-inspector";

  if (forceTab) {
    const merged = mergeSidebarLeafIntoTabGroup(app, leaf, splitRoot);
    if (isZoteroInspector) moveSidebarGroupToSplitIndex(app, merged, 0);
    return merged;
  }
  if (isMobileSidebarRuntime() || (winH < 640 && !forceStack)) {
    if (isZoteroInspector) moveSidebarGroupToSplitIndex(app, leaf, 0);
    return leaf;
  }
  if (getSidebarLaunchMode(app) === "tabs" && !forceStack) {
    if (isZoteroInspector) moveSidebarGroupToSplitIndex(app, leaf, 0);
    return leaf;
  }

  const parentTabs = leaf.parent;
  if (!parentTabs || !Array.isArray(parentTabs.children) || parentTabs.children.length <= 1) {
    if (isZoteroInspector) moveSidebarGroupToSplitIndex(app, leaf, 0);
    applyCalmAutoTwirlIfCramped(app, splitRoot, [leaf]);
    return leaf;
  }

  const prevInSameGroup =
    preState && preState.activeLeafByGroup && typeof preState.activeLeafByGroup.get === "function"
      ? preState.activeLeafByGroup.get(parentTabs)
      : null;
  const displacedAporiaSibling = Boolean(
    prevInSameGroup && prevInSameGroup !== leaf && isAporiaRightSidebarLeaf(prevInSameGroup)
  );
  const displacedAnySibling = Boolean(
    parentTabs.children.some((c) => c && c !== leaf)
  );

  if (forceStack || displacedAporiaSibling || displacedAnySibling) {
    const stackedLeaf = popSidebarLeafToVerticalStack(app, leaf, splitRoot, {
      restorePrevLeaf: prevInSameGroup && prevInSameGroup !== leaf ? prevInSameGroup : null,
    });
    if (isZoteroInspector) {
      moveSidebarGroupToSplitIndex(app, stackedLeaf, 0);
    }
    const keepOpen = [stackedLeaf];
    if (displacedAporiaSibling && prevInSameGroup) keepOpen.push(prevInSameGroup);
    applyCalmAutoTwirlIfCramped(app, splitRoot, keepOpen);
    return stackedLeaf;
  }
  if (isZoteroInspector) moveSidebarGroupToSplitIndex(app, leaf, 0);
  return leaf;
}

function finalizeSidebarCompanionPlacement(app, item, ev, preState, explicitMode) {
  const ws = app && app.workspace;
  if (!ws || !item || !Array.isArray(item.viewTypes) || typeof ws.getLeavesOfType !== "function") return null;
  let targetLeaf = null;
  for (let i = 0; i < item.viewTypes.length; i++) {
    const leaves = ws.getLeavesOfType(item.viewTypes[i]) || [];
    const rightMatch = leaves.find((l) => resolveSidebarSplitForLeaf(app, l) === ws.rightSplit);
    if (rightMatch) {
      targetLeaf = rightMatch;
      break;
    }
  }
  if (!targetLeaf) return null;
  const forceTab = explicitMode === "tab" || Boolean(ev && ev.altKey && !ev.shiftKey);
  const forceStack = explicitMode === "stack" || Boolean(ev && ev.shiftKey);
  return finalizeOpenedSidebarLeaf(app, targetLeaf, preState, { forceTab, forceStack });
}

function openCompanionSidebarLaunchMenu(app, item, btn, ev, dockOpts, plugins, cmds) {
  const MenuCtor = obsidian && obsidian.Menu;
  if (typeof MenuCtor !== "function") return false;
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  const doc = getDoc(btn);
  const menu = new MenuCtor();
  const launchWithMode = (mode) => {
    const preState = captureSidebarStackPreState(app);
    let res;
    let handled = false;
    if (dockOpts && typeof dockOpts.onOpenCompanion === "function") {
      const h = dockOpts.onOpenCompanion(item.target, btn, item, null);
      if (h !== false) {
        handled = true;
        res = h;
      }
    }
    if (!handled) {
      const inst = plugins[item.pluginId];
      if (inst && item.openMethod && typeof inst[item.openMethod] === "function") {
        res = item.openArg !== undefined ? inst[item.openMethod](item.openArg, undefined, btn) : inst[item.openMethod](btn);
      } else if (inst && item.altMethod && typeof inst[item.altMethod] === "function") {
        res = inst[item.altMethod](btn);
      } else if (item.commandId && cmds[item.commandId] && app && app.commands && typeof app.commands.executeCommandById === "function") {
        app.commands.executeCommandById(item.commandId);
      }
    }
    Promise.resolve(res)
      .then(() => {
        finalizeSidebarCompanionPlacement(app, item, null, preState, mode);
        scheduleInWin(btn, () => finalizeSidebarCompanionPlacement(app, item, null, preState, mode), 36);
      })
      .catch(() => {});
  };
  menu.addItem((mi) => {
    mi.setTitle(`Stack ${item.label} Below in Right Sidebar`);
    if (typeof mi.setIcon === "function") mi.setIcon("rows-2");
    mi.onClick(() => launchWithMode("stack"));
  });
  menu.addItem((mi) => {
    mi.setTitle(`Open ${item.label} as Sidebar Tab`);
    if (typeof mi.setIcon === "function") mi.setIcon("panel-right");
    mi.onClick(() => launchWithMode("tab"));
  });
  return showTrackedWorkspaceMenu(app, menu, btn, ev, { doc, useEventPosition: true });
}

function moveSidebarGroupToSplitIndex(app, leaf, targetIndex) {
  const ws = app && app.workspace;
  if (!ws || !leaf || !leaf.parent) return false;
  const splitRoot = resolveSidebarSplitForLeaf(app, leaf);
  if (!splitRoot || !Array.isArray(splitRoot.children) || splitRoot.children.length < 2) return false;
  const group = leaf.parent;
  const idx = splitRoot.children.indexOf(group);
  if (idx < 0) return false;
  const clampedIdx = Math.max(0, Math.min(splitRoot.children.length - 1, Number(targetIndex) || 0));
  if (clampedIdx === idx) return false;
  if (typeof splitRoot.removeChild !== "function" || typeof splitRoot.insertChild !== "function") return false;
  if (app) app.__aaReparentingSidebarLeafDepth = (app.__aaReparentingSidebarLeafDepth || 0) + 1;
  try {
    splitRoot.removeChild(group);
    splitRoot.insertChild(clampedIdx, group);
  } finally {
    if (app) app.__aaReparentingSidebarLeafDepth = Math.max(0, (app.__aaReparentingSidebarLeafDepth || 1) - 1);
  }
  if (typeof splitRoot.recomputeChildrenDimensions === "function") {
    try { splitRoot.recomputeChildrenDimensions(); } catch (_) {}
  }
  if (app && app.__aaPinnedSuiteDockWatcher && typeof app.__aaPinnedSuiteDockWatcher.sweep === "function") {
    app.__aaPinnedSuiteDockWatcher.sweep();
  }
  if (typeof ws.requestSaveLayout === "function") {
    try { ws.requestSaveLayout(); } catch (_) {}
  }
  return true;
}

function moveSidebarGroupInSplit(app, leaf, delta) {
  const splitRoot = resolveSidebarSplitForLeaf(app, leaf);
  if (!splitRoot || !leaf || !leaf.parent || !Array.isArray(splitRoot.children)) return false;
  const idx = splitRoot.children.indexOf(leaf.parent);
  if (idx < 0) return false;
  const nextIdx = idx + (delta < 0 ? -1 : 1);
  if (nextIdx < 0 || nextIdx >= splitRoot.children.length) return false;
  return moveSidebarGroupToSplitIndex(app, leaf, nextIdx);
}

function ensureSidebarDividerPullToExpand(app, doc) {
  if (!app || !doc || typeof doc.addEventListener !== "function") return;
  if (doc.__aaSidebarDividerPullBound) return;
  doc.__aaSidebarDividerPullBound = true;

  const onPointerDown = (ev) => {
    if (!ev || ev.button !== 0) return;
    const t = ev.target;
    if (!t || typeof t.closest !== "function") return;
    const handle = t.closest(
      ".mod-right-split .workspace-leaf-resize-handle, .mod-left-split .workspace-leaf-resize-handle"
    );
    if (!handle) return;
    const ownerTabsEl = handle.closest(".workspace-tabs");
    if (!ownerTabsEl || !ownerTabsEl.parentElement) return;
    const ws = app && app.workspace;
    const splitRoot = handle.closest(".mod-left-split") ? (ws && ws.leftSplit) : (ws && ws.rightSplit);
    if (!splitRoot || !Array.isArray(splitRoot.children)) return;
    const ownerIdx = splitRoot.children.findIndex((c) => c && c.containerEl === ownerTabsEl);
    if (ownerIdx < 0) return;
    const aboveGroup = splitRoot.children[ownerIdx];
    const belowGroup = splitRoot.children[ownerIdx + 1] || null;

    const getGroupCollapsedUhead = (g) => {
      if (!g || !Array.isArray(g.children)) return null;
      const l = g.children[typeof g.currentTab === "number" ? g.currentTab : 0] || g.children[0];
      const u = findLeafSidebarUheadEl(l);
      return u && typeof u.__aaIsSidebarCollapsed === "function" && u.__aaIsSidebarCollapsed() ? u : null;
    };
    const isGroupFoldedNative = (g) =>
      Boolean(g && g.containerEl && g.containerEl.classList && g.containerEl.classList.contains("aa-native-tabs-folded"));

    let aboveUhead = getGroupCollapsedUhead(aboveGroup);
    let belowUhead = getGroupCollapsedUhead(belowGroup);
    let aboveFoldedNative = isGroupFoldedNative(aboveGroup) ? aboveGroup : null;
    let belowFoldedNative = isGroupFoldedNative(belowGroup) ? belowGroup : null;
    if (!aboveUhead && !belowUhead && !aboveFoldedNative && !belowFoldedNative) return;

    const startY = ev.clientY;
    const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
    if (!win) return;

    const onMove = (mev) => {
      const dy = mev.clientY - startY;
      // Pulling handle UPWARD by > 24px expands a collapsed card BELOW the handle
      if (dy < -24) {
        if (belowUhead) {
          const u = belowUhead;
          belowUhead = null;
          if (typeof u.__aaSetSidebarCollapsed === "function") {
            u.__aaSetSidebarCollapsed(false, true);
          }
        }
        if (belowFoldedNative && belowFoldedNative.containerEl) {
          const g = belowFoldedNative;
          belowFoldedNative = null;
          setNativeSidebarTabGroupFolded(app, g.containerEl, false, true);
        }
      }
      // Pulling handle DOWNWARD by > 24px expands a collapsed card ABOVE the handle
      if (dy > 24) {
        if (aboveUhead) {
          const u = aboveUhead;
          aboveUhead = null;
          if (typeof u.__aaSetSidebarCollapsed === "function") {
            u.__aaSetSidebarCollapsed(false, true);
          }
        }
        if (aboveFoldedNative && aboveFoldedNative.containerEl) {
          const g = aboveFoldedNative;
          aboveFoldedNative = null;
          setNativeSidebarTabGroupFolded(app, g.containerEl, false, true);
        }
      }
      if (!aboveUhead && !belowUhead && !aboveFoldedNative && !belowFoldedNative) cleanup();
    };
    const cleanup = () => {
      try { win.removeEventListener("pointermove", onMove, true); } catch (_) {}
      try { win.removeEventListener("pointerup", cleanup, true); } catch (_) {}
      try { win.removeEventListener("pointercancel", cleanup, true); } catch (_) {}
    };
    win.addEventListener("pointermove", onMove, true);
    win.addEventListener("pointerup", cleanup, true);
    win.addEventListener("pointercancel", cleanup, true);
  };

  doc.addEventListener("pointerdown", onPointerDown, true);
}

function setNativeSidebarTabGroupFolded(app, tabsEl, nextFolded, persistDisk) {
  if (!tabsEl || !tabsEl.classList) return false;
  const parentSplitEl = tabsEl.parentElement;
  const inSideSplit = Boolean(
    parentSplitEl &&
      parentSplitEl.classList &&
      (parentSplitEl.classList.contains("mod-right-split") || parentSplitEl.classList.contains("mod-left-split"))
  );
  if (!inSideSplit || tabsEl.classList.contains("aa-tabs-solo-aporia")) return false;

  const folded = Boolean(nextFolded);
  const hdrCont =
    typeof tabsEl.querySelector === "function"
      ? tabsEl.querySelector(":scope > .workspace-tab-header-container")
      : null;
  const hdrH =
    hdrCont && typeof hdrCont.getBoundingClientRect === "function"
      ? Math.max(36, Math.round(hdrCont.getBoundingClientRect().height || 40))
      : 40;

  if (folded) {
    tabsEl.classList.add("aa-native-tabs-folded");
    if (tabsEl.style) {
      if (typeof tabsEl.style.setProperty === "function") {
        tabsEl.style.setProperty("--aa-folded-native-tabs-h", hdrH + "px");
      }
      if (tabsEl.style.flexGrow && tabsEl.style.flexGrow !== "0") {
        tabsEl.__aaSavedFlexGrow = tabsEl.style.flexGrow;
      }
      tabsEl.style.flexGrow = "0";
    }
  } else {
    tabsEl.classList.remove("aa-native-tabs-folded");
    if (tabsEl.style) {
      if (typeof tabsEl.style.removeProperty === "function") {
        try { tabsEl.style.removeProperty("--aa-folded-native-tabs-h"); } catch (_) {}
      }
      if (tabsEl.style.flexGrow === "0") {
        tabsEl.style.flexGrow = tabsEl.__aaSavedFlexGrow || "16";
      }
    }
  }

  const ws = app && app.workspace;
  const isLeft = Boolean(parentSplitEl && parentSplitEl.classList.contains("mod-left-split"));
  const splitRoot = isLeft ? (ws && ws.leftSplit) : (ws && ws.rightSplit);
  if (splitRoot) {
    const groups = collectSplitTabGroups(splitRoot);
    const groupObj = groups.find((g) => g && g.containerEl === tabsEl) || null;
    if (!folded && groupObj && typeof groupObj.setDimension === "function" && (Number(groupObj.dimension) || 0) < 10) {
      const restored = Math.max(15, Math.min(35, Number(groupObj.__aaPreCollapseDim) || 18));
      try { groupObj.setDimension(restored); } catch (_) {}
    }
    rebalanceSidebarSplitDimensions(app, splitRoot, !folded ? groupObj : null, { explicitToggle: true });
  }

  if (persistDisk !== false && !isLeft && app) {
    void saveAporiaUiPrefsToVault(app, { foldedRightTopTabBar: folded });
  }
  return true;
}

function ensureNativeSidebarTabClickToFold(app, doc) {
  if (!app || !doc || typeof doc.addEventListener !== "function") return;
  if (!doc.__aaNativeTabFoldBound) {
    doc.__aaNativeTabFoldBound = true;

    const resolveTargetTabHeader = (ev) => {
      if (!ev || ev.button !== 0 || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return null;
      const t = ev.target;
      if (!t || typeof t.closest !== "function") return null;
      if (t.closest(".workspace-tab-header-inner-close-button, .workspace-tab-header-new-tab, .sidebar-toggle-button")) {
        return null;
      }
      const tabHdr = t.closest(
        ".mod-right-split > .workspace-tabs:not(.aa-tabs-solo-aporia) > .workspace-tab-header-container .workspace-tab-header, .mod-left-split > .workspace-tabs:not(.aa-tabs-solo-aporia) > .workspace-tab-header-container .workspace-tab-header"
      );
      if (!tabHdr) return null;
      const tabsEl = tabHdr.closest(".workspace-tabs");
      if (!tabsEl || tabsEl.classList.contains("aa-tabs-solo-aporia")) return null;
      return { tabHdr, tabsEl };
    };

    doc.addEventListener(
      "pointerdown",
      (ev) => {
        const hit = resolveTargetTabHeader(ev);
        if (!hit) return;
        hit.tabHdr.__aaWasActiveOnDown = Boolean(hit.tabHdr.classList && hit.tabHdr.classList.contains("is-active"));
        hit.tabHdr.__aaWasFoldedOnDown = Boolean(hit.tabsEl.classList && hit.tabsEl.classList.contains("aa-native-tabs-folded"));
      },
      true
    );

    doc.addEventListener(
      "click",
      (ev) => {
        const hit = resolveTargetTabHeader(ev);
        if (!hit) return;
        const wasFolded = Boolean(hit.tabHdr.__aaWasFoldedOnDown || hit.tabsEl.classList.contains("aa-native-tabs-folded"));
        const wasActive = Boolean(hit.tabHdr.__aaWasActiveOnDown);
        hit.tabHdr.__aaWasActiveOnDown = false;
        hit.tabHdr.__aaWasFoldedOnDown = false;
        if (wasFolded) {
          setNativeSidebarTabGroupFolded(app, hit.tabsEl, false, true);
        } else if (wasActive && hit.tabHdr.classList && hit.tabHdr.classList.contains("is-active")) {
          setNativeSidebarTabGroupFolded(app, hit.tabsEl, true, true);
        }
      },
      true
    );
  }

  // Restore saved right-sidebar top native tab-bar folded preference once prefs load
  const applySavedFold = () => {
    if (!doc || typeof doc.querySelector !== "function") return;
    const prefs = app && app.__aporiaUiPrefs;
    if (!prefs || !prefs.foldedRightTopTabBar) return;
    const topNative = doc.querySelector(".mod-right-split > .workspace-tabs:not(.aa-tabs-solo-aporia)");
    if (topNative && !topNative.classList.contains("aa-native-tabs-folded")) {
      setNativeSidebarTabGroupFolded(app, topNative, true, false);
    }
  };
  if (app && app.__aporiaUiPrefs) {
    applySavedFold();
  } else {
    void ensureAporiaUiPrefsLoaded(app).then(applySavedFold);
  }
}

function openSidebarHeaderContextMenu(app, leafView, headerEl, ev, ctrl) {
  const MenuCtor = obsidian && obsidian.Menu;
  if (typeof MenuCtor !== "function") return false;
  const leaf = leafView && leafView.leaf;
  if (!leaf) return false;
  if (ev) {
    ev.preventDefault();
    ev.stopPropagation();
  }
  const doc = getDoc(headerEl);
  const st = describeSidebarLeafStackState(app, leaf);
  if (!st.inSideSplit) return false;
  const menu = new MenuCtor();
  const collapsed = ctrl && typeof ctrl.isCollapsed === "function" ? ctrl.isCollapsed() : false;
  menu.addItem((mi) => {
    mi.setTitle(collapsed ? `Expand ${ctrl.title}` : `Collapse ${ctrl.title} to Header Bar`);
    if (typeof mi.setIcon === "function") mi.setIcon(collapsed ? "chevron-down" : "chevron-right");
    mi.onClick(() => {
      if (ctrl && typeof ctrl.setCollapsed === "function") ctrl.setCollapsed(!collapsed);
    });
  });
  if (headerEl && typeof headerEl.__aaSoloExpandSidebar === "function" && st.siblingGroupCount >= 1) {
    menu.addItem((mi) => {
      mi.setTitle(`Solo-Expand ${ctrl.title} (Collapse Other Suite Bars)`);
      if (typeof mi.setIcon === "function") mi.setIcon("maximize-2");
      mi.onClick(() => {
        headerEl.__aaSoloExpandSidebar();
      });
    });
  }
  if (!isMobileSidebarRuntime()) {
    if (!st.isSoloStacked && leaf.parent && Array.isArray(leaf.parent.children) && leaf.parent.children.length > 1) {
      menu.addItem((mi) => {
        mi.setTitle("Stack Card Vertically Below in Sidebar");
        if (typeof mi.setIcon === "function") mi.setIcon("rows-2");
        mi.onClick(() => {
          popSidebarLeafToVerticalStack(app, leaf, st.splitRoot);
          if (ctrl && typeof ctrl.syncUi === "function") ctrl.syncUi();
        });
      });
    } else if (st.isSoloStacked && st.siblingGroupCount > 0) {
      menu.addItem((mi) => {
        mi.setTitle("Merge Card Back into Sidebar Tabs");
        if (typeof mi.setIcon === "function") mi.setIcon("panel-right");
        mi.onClick(() => {
          mergeSidebarLeafIntoTabGroup(app, leaf, st.splitRoot);
          if (ctrl && typeof ctrl.syncUi === "function") ctrl.syncUi();
        });
      });
    }
    if (st.siblingGroupCount >= 1) {
      const groups = collectSplitTabGroups(st.splitRoot);
      const curGroupIdx = groups.indexOf(leaf.parent);
      if (curGroupIdx > 0) {
        menu.addItem((mi) => {
          mi.setTitle("Move Card to Top of Sidebar");
          if (typeof mi.setIcon === "function") mi.setIcon("arrow-up-to-line");
          mi.onClick(() => {
            moveSidebarGroupToSplitIndex(app, leaf, 0);
            if (ctrl && typeof ctrl.syncUi === "function") ctrl.syncUi();
          });
        });
        menu.addItem((mi) => {
          mi.setTitle("Move Card Up in Sidebar");
          if (typeof mi.setIcon === "function") mi.setIcon("arrow-up");
          mi.onClick(() => {
            moveSidebarGroupInSplit(app, leaf, -1);
            if (ctrl && typeof ctrl.syncUi === "function") ctrl.syncUi();
          });
        });
      }
      if (curGroupIdx >= 0 && curGroupIdx < groups.length - 1) {
        menu.addItem((mi) => {
          mi.setTitle("Move Card Down in Sidebar");
          if (typeof mi.setIcon === "function") mi.setIcon("arrow-down");
          mi.onClick(() => {
            moveSidebarGroupInSplit(app, leaf, 1);
            if (ctrl && typeof ctrl.syncUi === "function") ctrl.syncUi();
          });
        });
        if (groups.length > 2 && curGroupIdx < groups.length - 1) {
          menu.addItem((mi) => {
            mi.setTitle("Move Card to Bottom of Sidebar");
            if (typeof mi.setIcon === "function") mi.setIcon("arrow-down-to-line");
            mi.onClick(() => {
              moveSidebarGroupToSplitIndex(app, leaf, groups.length - 1);
              if (ctrl && typeof ctrl.syncUi === "function") ctrl.syncUi();
            });
          });
        }
      }
      menu.addItem((mi) => {
        mi.setTitle("Merge All Sidebar Cards into Tabs");
        if (typeof mi.setIcon === "function") mi.setIcon("layers");
        mi.onClick(() => {
          mergeAllSidebarLeavesToTabs(app, st.splitRoot, leaf);
          if (ctrl && typeof ctrl.syncUi === "function") ctrl.syncUi();
        });
      });
    }
    const splitDomEl = st.splitRoot && st.splitRoot.containerEl;
    const nativeTabGroupEl =
      splitDomEl && typeof splitDomEl.querySelector === "function"
        ? splitDomEl.querySelector(":scope > .workspace-tabs:not(.aa-tabs-solo-aporia)")
        : null;
    if (nativeTabGroupEl) {
      const isNativeFolded = Boolean(
        nativeTabGroupEl.classList && nativeTabGroupEl.classList.contains("aa-native-tabs-folded")
      );
      menu.addItem((mi) => {
        mi.setTitle(
          isNativeFolded
            ? "Unfold Top Obsidian Tab Bar"
            : "Fold Top Obsidian Tab Bar to Icon Strip (Click Active Icon)"
        );
        if (typeof mi.setIcon === "function") mi.setIcon(isNativeFolded ? "panel-top-open" : "panel-top-close");
        mi.onClick(() => {
          setNativeSidebarTabGroupFolded(app, nativeTabGroupEl, !isNativeFolded, true);
          if (ctrl && typeof ctrl.syncUi === "function") ctrl.syncUi();
        });
      });
    }
    if (typeof menu.addSeparator === "function") menu.addSeparator();
    const curMode = getSidebarLaunchMode(app);
    menu.addItem((mi) => {
      mi.setTitle("Default Launch: Stack Cards (Zotero-Style)");
      if (typeof mi.setChecked === "function") mi.setChecked(curMode === "stack");
      if (typeof mi.setIcon === "function") mi.setIcon("rows-2");
      mi.onClick(() => { void setSidebarLaunchMode(app, "stack", doc); });
    });
    menu.addItem((mi) => {
      mi.setTitle("Default Launch: Switch Tabs");
      if (typeof mi.setChecked === "function") mi.setChecked(curMode === "tabs");
      if (typeof mi.setIcon === "function") mi.setIcon("panel-right");
      mi.onClick(() => { void setSidebarLaunchMode(app, "tabs", doc); });
    });
  }
  if (typeof menu.addSeparator === "function") menu.addSeparator();
  const guideBtnRef =
    headerEl && typeof headerEl.querySelector === "function"
      ? headerEl.querySelector("button.aa-guide-icon-btn")
      : null;
  if (guideBtnRef && typeof guideBtnRef.click === "function") {
    menu.addItem((mi) => {
      mi.setTitle(`Open ${ctrl.title} Quick Guide`);
      if (typeof mi.setIcon === "function") mi.setIcon("help-circle");
      mi.onClick(() => {
        guideBtnRef.click();
      });
    });
  }
  const cartBtnRef =
    headerEl && typeof headerEl.querySelector === "function"
      ? headerEl.querySelector("button.aa-capture-cart-btn")
      : null;
  if (cartBtnRef && typeof cartBtnRef.click === "function") {
    const shareN = getObsidianShareKitCartStore(app).items.length;
    const snapN = getObsidianCaptureCartStore(app).items.length;
    const cartTotal = shareN + snapN;
    menu.addItem((mi) => {
      mi.setTitle(cartTotal > 0 ? `Open Atelier Share Kit & Cart (${cartTotal})` : "Open Atelier Share Kit & Cart");
      if (typeof mi.setIcon === "function") mi.setIcon("shopping-cart");
      mi.onClick(() => {
        cartBtnRef.click();
      });
    });
  }
  const docBtnRef =
    headerEl && typeof headerEl.querySelector === "function"
      ? headerEl.querySelector("button.aa-doctor-icon-btn")
      : null;
  if (docBtnRef && typeof docBtnRef.click === "function") {
    menu.addItem((mi) => {
      mi.setTitle("Open Organon Suite Doctor");
      if (typeof mi.setIcon === "function") mi.setIcon("stethoscope");
      mi.onClick(() => {
        docBtnRef.click();
      });
    });
  }
  menu.addItem((mi) => {
    mi.setTitle("Open Aporia Atelier Suite Menu");
    if (typeof mi.setIcon === "function") mi.setIcon("compass");
    mi.onClick(() => {
      handleAporiaOrbActivation(app, headerEl, null, { source: "sidebar-context" });
    });
  });
  if (typeof menu.addSeparator === "function") menu.addSeparator();
  menu.addItem((mi) => {
    mi.setTitle(`Close ${ctrl.title}`);
    if (typeof mi.setIcon === "function") mi.setIcon("x");
    mi.onClick(() => {
      if (typeof leaf.detach === "function") leaf.detach();
    });
  });
  return showTrackedWorkspaceMenu(app, menu, headerEl, ev, { doc, useEventPosition: true });
}

function isSidebarRollupCollapsed(app, rollupKey) {
  const k = String(rollupKey || "").trim().toLowerCase();
  if (!k || !app || !app.__aporiaUiPrefs || !app.__aporiaUiPrefs.collapsedSidebars) return false;
  return Boolean(app.__aporiaUiPrefs.collapsedSidebars[k]);
}

async function setSidebarRollupCollapsed(app, rollupKey, collapsed) {
  const k = String(rollupKey || "").trim().toLowerCase();
  if (!k) return normalizeUiPrefs(app && app.__aporiaUiPrefs);
  const cur = (app && app.__aporiaUiPrefs) ? app.__aporiaUiPrefs : normalizeUiPrefs(null);
  const nextMap = Object.assign({}, cur.collapsedSidebars || {});
  if (collapsed) nextMap[k] = true;
  else delete nextMap[k];
  return saveAporiaUiPrefsToVault(app, { collapsedSidebars: nextMap });
}

async function ensureAporiaUiPrefsLoaded(app) {
  if (!app) return normalizeUiPrefs(null);
  if (app.__aporiaUiPrefs && app.__aporiaUiPrefs.schema === "aa-ui-prefs-v1") return app.__aporiaUiPrefs;
  if (app.__aaUiPrefsLoadPromise) return app.__aaUiPrefsLoadPromise;
  app.__aaUiPrefsLoadPromise = (async () => {
    let loaded = null;
    try {
      if (app.vault && app.vault.adapter && typeof app.vault.adapter.read === "function") {
        const cfgPath = getVaultConfigFilePath(app, "aporia-ui-prefs.json");
        const exists = typeof app.vault.adapter.exists === "function" ? await app.vault.adapter.exists(cfgPath) : true;
        if (exists) {
          loaded = JSON.parse(String((await app.vault.adapter.read(cfgPath)) || "{}"));
        }
      }
    } catch (_) {}
    const norm = normalizeUiPrefs(loaded);
    app.__aporiaUiPrefs = norm;
    return norm;
  })();
  return app.__aaUiPrefsLoadPromise;
}

async function saveAporiaUiPrefsToVault(app, patch) {
  const cur = (app && app.__aporiaUiPrefs) ? app.__aporiaUiPrefs : normalizeUiPrefs(null);
  const next = normalizeUiPrefs(Object.assign({}, cur, patch || {}));
  if (app) {
    app.__aporiaUiPrefs = next;
    app.__aaUiPrefsLoadPromise = Promise.resolve(next);
  }
  try {
    if (app && app.vault && app.vault.adapter && typeof app.vault.adapter.write === "function") {
      const cfgPath = getVaultConfigFilePath(app, "aporia-ui-prefs.json");
      await app.vault.adapter.write(cfgPath, JSON.stringify(next, null, 2) + "\n");
    }
  } catch (_) {}
  return next;
}

function countActiveAporiaPlugins(app) {
  if (!app) return 0;
  const loaded = (app.plugins && app.plugins.plugins) || {};
  const enabled = app.plugins && app.plugins.enabledPlugins;
  const owners = app.__aaSuiteRibbonConsolidator && app.__aaSuiteRibbonConsolidator.owners;
  const seen = new Set();
  for (let i = 0; i < APORIA_SUITE_PLUGIN_IDS.length; i++) {
    const id = APORIA_SUITE_PLUGIN_IDS[i];
    if (loaded[id] || (enabled && typeof enabled.has === "function" && enabled.has(id)) || (owners && owners.has(id))) {
      seen.add(id);
    }
  }
  return seen.size;
}

function isSuiteRibbonConsolidatedActive(app) {
  const prefs = (app && app.__aporiaUiPrefs) || normalizeUiPrefs(null);
  const count = countActiveAporiaPlugins(app);
  if (count === 0) return false;
  if (prefs.ribbonMode === "individual") return false;
  if (prefs.ribbonMode === "consolidated") return true;
  return count >= 2;
}

async function setSuiteRibbonMode(app, mode, hostDoc) {
  await saveAporiaUiPrefsToVault(app, { ribbonMode: mode });
  if (app && app.__aaSuiteRibbonConsolidator && typeof app.__aaSuiteRibbonConsolidator.syncAll === "function") {
    app.__aaSuiteRibbonConsolidator.syncAll();
  }
  const msg =
    mode === "individual"
      ? "Showing individual Aporia left-ribbon icons. Right-click the Aporia button in the left ribbon anytime to hide them again."
      : "Consolidated Aporia left-ribbon icons into the single Aporia Orb quick-launch button.";
  showWindowAwareNotice(hostDoc || getDoc(null), msg, 3800);
}

function renderRibbonOrbMonochromeSvg(size) {
  const sz = size || 18;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" class="svg-icon aa-ribbon-orb-svg" aria-hidden="true">',
    '<path d="M 17.4 3.6 A 9.6 9.6 0 1 0 20.6 7.0" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/>',
    '<circle cx="19.35" cy="4.75" r="1.4" fill="var(--aa-orb-spark, #a78bfa)"/>',
    '<path d="M 7.5 17.4 L 12 6.2 L 16.5 17.4" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"/>',
    '<line x1="9.25" y1="13.6" x2="14.75" y2="13.6" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>',
    '<circle cx="12" cy="13.6" r="1.45" fill="var(--aa-orb-spark, #a78bfa)"/>',
    "</svg>",
  ].join("");
}

function renderYamlSchemaBentoSVG(theme) {
  const isLight = theme === "light";
  const shellFill = isLight ? "#f8fafc" : "#0b1120";
  const shellStroke = isLight ? "#cbd5e1" : "#1e293b";
  const tileStart = isLight ? "#7c3aed" : "#6d28d9";
  const tileEnd = isLight ? "#4f46e5" : "#4338ca";
  const slotFill = isLight ? "#ffffff" : "#111827";
  const slotStroke = isLight ? "#cbd5e1" : "#263248";
  const barMuted = isLight ? "#94a3b8" : "#475569";
  const cL0 = isLight ? "#dc2626" : "#f87171";
  const cL2 = isLight ? "#0284c7" : "#38bdf8";
  const cL4 = isLight ? "#d97706" : "#fbbf24";
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 46" width="76" height="46" role="img" aria-label="YAML Property Map Bento">',
    "<defs>",
    '<linearGradient id="aaFmTileGrad" x1="0" y1="0" x2="1" y2="1">',
    '<stop offset="0%" stop-color="' + tileStart + '"/>',
    '<stop offset="100%" stop-color="' + tileEnd + '"/>',
    "</linearGradient>",
    "</defs>",
    '<rect x="0.75" y="0.75" width="74.5" height="44.5" rx="8" fill="' + shellFill + '" stroke="' + shellStroke + '" stroke-width="1.2"/>',
    '<rect x="4.5" y="5" width="26" height="36" rx="6" fill="url(#aaFmTileGrad)"/>',
    '<line x1="9.5" y1="10.8" x2="25.5" y2="10.8" stroke="#e9d5ff" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="2.4 2.2"/>',
    '<path d="M 12.2 17.5 C 10.6 17.5 10.6 19.2 10.6 20.6 C 10.6 21.8 9.9 22.8 9.0 22.8 C 9.9 22.8 10.6 23.8 10.6 25.0 C 10.6 26.4 10.6 28.1 12.2 28.1" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
    '<path d="M 22.8 17.5 C 24.4 17.5 24.4 19.2 24.4 20.6 C 24.4 21.8 25.1 22.8 26.0 22.8 C 25.1 22.8 24.4 23.8 24.4 25.0 C 24.4 26.4 24.4 28.1 22.8 28.1" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
    '<circle cx="15.4" cy="22.8" r="1.45" fill="#fde047"/>',
    '<line x1="18.3" y1="22.8" x2="21.0" y2="22.8" stroke="#bae6fd" stroke-width="1.6" stroke-linecap="round"/>',
    '<line x1="9.5" y1="34.8" x2="25.5" y2="34.8" stroke="#e9d5ff" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="2.4 2.2"/>',
    '<path d="M 30.5 14 C 34.5 14 35.5 10.2 39.5 10.2" fill="none" stroke="' + cL0 + '" stroke-width="1.35" stroke-linecap="round"/>',
    '<line x1="30.5" y1="23" x2="39.5" y2="23" stroke="' + cL2 + '" stroke-width="1.35" stroke-linecap="round"/>',
    '<path d="M 30.5 32 C 34.5 32 35.5 35.8 39.5 35.8" fill="none" stroke="' + cL4 + '" stroke-width="1.35" stroke-linecap="round"/>',
    '<rect x="39.5" y="5.4" width="32" height="9.6" rx="4" fill="' + slotFill + '" stroke="' + slotStroke + '" stroke-width="1"/>',
    '<line x1="43" y1="10.2" x2="52" y2="10.2" stroke="' + cL0 + '" stroke-width="2" stroke-linecap="round"/>',
    '<line x1="55" y1="10.2" x2="63.5" y2="10.2" stroke="' + barMuted + '" stroke-width="1.6" stroke-linecap="round"/>',
    '<circle cx="67.6" cy="10.2" r="1.5" fill="' + cL0 + '"/>',
    '<rect x="39.5" y="18.2" width="32" height="9.6" rx="4" fill="' + slotFill + '" stroke="' + slotStroke + '" stroke-width="1"/>',
    '<line x1="43" y1="23" x2="54" y2="23" stroke="' + cL2 + '" stroke-width="2" stroke-linecap="round"/>',
    '<line x1="57" y1="23" x2="63.5" y2="23" stroke="' + barMuted + '" stroke-width="1.6" stroke-linecap="round"/>',
    '<circle cx="67.6" cy="23" r="1.5" fill="' + cL2 + '"/>',
    '<rect x="39.5" y="31" width="32" height="9.6" rx="4" fill="' + slotFill + '" stroke="' + slotStroke + '" stroke-width="1"/>',
    '<line x1="43" y1="35.8" x2="51" y2="35.8" stroke="' + cL4 + '" stroke-width="2" stroke-linecap="round"/>',
    '<line x1="54" y1="35.8" x2="63.5" y2="35.8" stroke="' + barMuted + '" stroke-width="1.6" stroke-linecap="round"/>',
    '<circle cx="67.6" cy="35.8" r="1.5" fill="' + cL4 + '"/>',
    "</svg>",
  ].join("");
}

function openRibbonOrbContextMenu(app, orbBtn, ev) {
  const MenuCtor = obsidian && obsidian.Menu;
  if (typeof MenuCtor !== "function") return false;
  const doc = getDoc(orbBtn);
  const menu = new MenuCtor();
  menu.addItem((mi) => {
    mi.setTitle("YAML Frontmatter Property Map…");
    if (typeof mi.setIcon === "function") mi.setIcon("sliders-horizontal");
    mi.onClick(() => openFrontmatterSchemaModal(app, { sourceEl: orbBtn, targetDoc: doc }));
  });
  menu.addItem((mi) => {
    mi.setTitle("Research Pipeline Guide (L0 → L5)");
    if (typeof mi.setIcon === "function") mi.setIcon("compass");
    mi.onClick(() => openPipelineGuideModal(app, "l0", orbBtn));
  });
  menu.addItem((mi) => {
    mi.setTitle("Organon Suite Doctor & Feedback (F4)");
    if (typeof mi.setIcon === "function") mi.setIcon("stethoscope");
    mi.onClick(() => openSuiteDoctorOrFallback(app, { targetDoc: doc }));
  });
  if (typeof menu.addSeparator === "function") menu.addSeparator();
  if (!isMobileSidebarRuntime()) {
    const curLaunchMode = getSidebarLaunchMode(app);
    menu.addItem((mi) => {
      mi.setTitle("Sidebar Launch: Stack Cards (Zotero-Style)");
      if (typeof mi.setChecked === "function") mi.setChecked(curLaunchMode === "stack");
      if (typeof mi.setIcon === "function") mi.setIcon("rows-2");
      mi.onClick(() => { void setSidebarLaunchMode(app, "stack", doc); });
    });
    menu.addItem((mi) => {
      mi.setTitle("Sidebar Launch: Switch Tabs");
      if (typeof mi.setChecked === "function") mi.setChecked(curLaunchMode === "tabs");
      if (typeof mi.setIcon === "function") mi.setIcon("panel-right");
      mi.onClick(() => { void setSidebarLaunchMode(app, "tabs", doc); });
    });
    if (typeof menu.addSeparator === "function") menu.addSeparator();
  }
  const consolidatedNow = isSuiteRibbonConsolidatedActive(app);
  menu.addItem((mi) => {
    mi.setTitle(
      consolidatedNow
        ? "Show Individual App Ribbon Icons"
        : "Hide Individual App Ribbon Icons"
    );
    if (typeof mi.setIcon === "function") {
      mi.setIcon(consolidatedNow ? "panel-left-open" : "panel-left-close");
    }
    mi.onClick(() => {
      if (doc && typeof doc.__aaCloseRibbonFlyout === "function") doc.__aaCloseRibbonFlyout();
      void setSuiteRibbonMode(app, consolidatedNow ? "individual" : "consolidated", doc);
    });
  });
  return showTrackedWorkspaceMenu(app, menu, orbBtn, ev, { doc, useEventPosition: true });
}

function toggleSuiteRibbonFlyoutBar(app, orbBtn, openOpts) {
  if (!orbBtn || !orbBtn.ownerDocument || !orbBtn.ownerDocument.body) return;
  const oo = openOpts && typeof openOpts === "object" ? openOpts : {};
  const doc = orbBtn.ownerDocument;
  const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
  if (doc.__aaActiveRibbonFlyout) {
    const wasSame = doc.__aaActiveRibbonFlyout.anchorEl === orbBtn;
    if (typeof doc.__aaCloseRibbonFlyout === "function") doc.__aaCloseRibbonFlyout();
    if (wasSame) return;
  }

  dismissActiveWorkspaceMenu(doc, app);

  const bar = doc.createElement("div");
  bar.className = "aa-ribbon-flyout-bar";
  bar.setAttribute("role", "toolbar");
  orbBtn.classList.add("is-open");
  orbBtn.setAttribute("aria-expanded", "true");
  const cleanupBarTips = installBarBelowTooltipGuard(bar, doc);

  const listeners = [];
  const bind = (target, type, fn, capture) => {
    if (!target || typeof target.addEventListener !== "function") return;
    target.addEventListener(type, fn, capture);
    listeners.push({ target, type, fn, capture });
  };

  let closed = false;
  const closeFlyout = () => {
    if (closed) return;
    closed = true;
    try { cleanupBarTips(); } catch (_) {}
    for (let i = 0; i < listeners.length; i++) {
      const l = listeners[i];
      try { l.target.removeEventListener(l.type, l.fn, l.capture); } catch (_) {}
    }
    listeners.length = 0;
    try { orbBtn.classList.remove("is-open"); } catch (_) {}
    try { orbBtn.setAttribute("aria-expanded", "false"); } catch (_) {}
    try { if (bar.parentNode) bar.parentNode.removeChild(bar); } catch (_) {}
    if (doc.__aaActiveRibbonFlyout && doc.__aaActiveRibbonFlyout.bar === bar) {
      doc.__aaActiveRibbonFlyout = null;
      doc.__aaCloseRibbonFlyout = null;
    }
  };

  doc.__aaActiveRibbonFlyout = { bar, anchorEl: orbBtn };
  doc.__aaCloseRibbonFlyout = closeFlyout;

  const kicker = bar.createEl ? bar.createEl("span", { cls: "aa-ribbon-flyout-kicker", text: "APORIA" }) : (function () {
    const s = doc.createElement("span");
    s.className = "aa-ribbon-flyout-kicker";
    s.textContent = "APORIA";
    bar.appendChild(s);
    return s;
  })();
  kicker.setAttribute("aria-label", "Aporia Atelier — Right-click Orb in left ribbon for icon & layout options");
  kicker.setAttribute("data-tooltip-position", "bottom");
  kicker.setAttribute("data-tooltip-delay", "160");

  renderSuiteCompanionDock(bar, app, {
    selfTarget: "",
    tooltipPos: "bottom",
    extraClass: "aa-ribbon-flyout-dock",
    onOpenCompanion: (_target, _btn, _item, ev) => {
      if (!ev || !ev.shiftKey) closeFlyout();
      return false;
    },
  });

  bar.createSpan({ cls: "aa-suite-dock-sep" });
  const utilWrap = bar.createDiv({ cls: "aa-suite-dock aa-ribbon-flyout-utils" });
  const setIconFn = obsidian && typeof obsidian.setIcon === "function" ? obsidian.setIcon : null;

  const yamlBtn = utilWrap.createEl("button", {
    type: "button",
    cls: "aa-suite-btn is-dock-constellation aa-ribbon-util-yaml",
  });
  yamlBtn.setAttribute("aria-label", "YAML Frontmatter Property Map — Customize note property names");
  yamlBtn.setAttribute("data-tooltip-position", "bottom");
  yamlBtn.setAttribute("data-tooltip-delay", "160");
  if (setIconFn) setIconFn(yamlBtn, "sliders-horizontal");
  if (!yamlBtn.firstChild) yamlBtn.textContent = "Y";
  yamlBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    closeFlyout();
    openFrontmatterSchemaModal(app, { sourceEl: orbBtn, targetDoc: doc });
  });

  const pipeBtn = utilWrap.createEl("button", {
    type: "button",
    cls: "aa-suite-btn is-dock-cc aa-ribbon-util-guide",
  });
  pipeBtn.setAttribute("aria-label", "Research Pipeline Guide (L0 → L5)");
  pipeBtn.setAttribute("data-tooltip-position", "bottom");
  pipeBtn.setAttribute("data-tooltip-delay", "160");
  appendSafeSvg(pipeBtn, renderHelpCircleSvg(14));
  pipeBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    closeFlyout();
    openPipelineGuideModal(app, "l0", orbBtn);
  });

  const docBtn = utilWrap.createEl("button", {
    type: "button",
    cls: "aa-suite-btn is-dock-organon aa-ribbon-util-doctor",
  });
  docBtn.setAttribute("aria-label", "Organon Suite Doctor & Feedback (F4)");
  docBtn.setAttribute("data-tooltip-position", "bottom");
  docBtn.setAttribute("data-tooltip-delay", "160");
  appendSafeSvg(docBtn, renderDoctorPulseSvg(14));
  docBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    closeFlyout();
    openSuiteDoctorOrFallback(app, { targetDoc: doc });
  });

  doc.body.appendChild(bar);

  const rect = typeof orbBtn.getBoundingClientRect === "function"
    ? orbBtn.getBoundingClientRect()
    : { right: 44, top: 120, height: 32 };
  const barRect = typeof bar.getBoundingClientRect === "function"
    ? bar.getBoundingClientRect()
    : { width: 340, height: 38 };
  const vw = (win && win.innerWidth) || 1280;
  const vh = (win && win.innerHeight) || 800;
  const leftPx = Math.max(8, Math.min(vw - Math.min(barRect.width || 320, vw - 16) - 8, Math.round(rect.right + 8)));
  const idealTop = Math.round(rect.top + (rect.height || 32) / 2 - (barRect.height || 38) / 2);
  const topPx = Math.max(8, Math.min(vh - (barRect.height || 38) - 10, idealTop));
  setCssVar(bar, "--aa-rf-left", leftPx + "px");
  setCssVar(bar, "--aa-rf-top", topPx + "px");

  bar.addEventListener("keydown", (kev) => {
    if (!kev) return;
    if (kev.key === "ArrowRight" || kev.key === "ArrowLeft" || kev.key === "Home" || kev.key === "End") {
      const btns = Array.from(bar.querySelectorAll("button.aa-suite-btn:not(:disabled)"));
      if (!btns.length) return;
      const curI = btns.indexOf(doc.activeElement);
      let nextI = 0;
      if (kev.key === "ArrowRight") nextI = curI >= 0 ? (curI + 1) % btns.length : 0;
      else if (kev.key === "ArrowLeft") nextI = curI > 0 ? curI - 1 : btns.length - 1;
      else if (kev.key === "End") nextI = btns.length - 1;
      kev.preventDefault();
      try { btns[nextI].focus({ preventScroll: true }); } catch (_) { btns[nextI].focus(); }
    }
  });

  if (oo.focusFirst) {
    const firstBtn = bar.querySelector("button.aa-suite-btn:not(:disabled)");
    if (firstBtn && typeof firstBtn.focus === "function") {
      try { firstBtn.focus({ preventScroll: true }); } catch (_) { firstBtn.focus(); }
    }
  }

  const onKeyDown = (kev) => {
    if (kev && kev.key === "Escape") {
      kev.preventDefault();
      kev.stopPropagation();
      if (typeof kev.stopImmediatePropagation === "function") kev.stopImmediatePropagation();
      closeFlyout();
      if (orbBtn && typeof orbBtn.focus === "function") {
        try { orbBtn.focus({ preventScroll: true }); } catch (_) { orbBtn.focus(); }
      }
    }
  };
  const onPointerDown = (pev) => {
    const t = pev && pev.target;
    if (!t) return;
    if (bar.contains(t) || orbBtn.contains(t)) return;
    closeFlyout();
  };
  bind(win || doc, "keydown", onKeyDown, true);
  bind(doc, "pointerdown", onPointerDown, true);
  if (win) {
    bind(win, "blur", closeFlyout, false);
    bind(win, "resize", closeFlyout, false);
  }
}

const RIBBON_CONSOLIDATOR_VERSION = 30;
const APORIA_PROTOCOL_OWNER_PLUGIN_IDS = [
  "taxonomy-pdf-triage",
  "taxonomy-zotero-sync",
  "qualitative-studio",
  "evidence-loom",
  "taxonomy-constellation",
  "taxonomy-notetaker",
  "citation-provenance",
  "atelier-organon",
  "vault-fleet-sync",
];
const APORIA_UNIFIED_ORB_TIP =
  "Aporia Atelier — Click for L0 → L5 Suite & Active Study menu · Shift+Click for Command Center";
const APORIA_RIBBON_ORB_TIP =
  "Aporia Atelier — Click for L0 → L5 Suite & Active Study menu · Shift+Click for Command Center · Right-click for Ribbon & Sidebar options";
const APORIA_UNIFIED_ORB_SELECTOR = [
  ".aa-pipe-orb-btn",
  ".aa-pipe-orb-seal",
  ".aa-sguide-orb-btn",
  ".tzs-aa-mark",
  ".tzs-aa-corner-seal",
  ".tnt-aa-mark",
  ".tnt-aa-corner-seal",
  ".tnt-aa-float-orb",
  ".tnt-rail-aa",
  ".tnt-rail-aa-orb",
  ".qs-aa-mark",
  ".qs-aa-corner-seal",
  ".tpt-aa-mark",
  ".tpt-aa-corner-seal",
  ".tct-aa-mark",
  ".tct-aa-corner-seal",
  ".el-aa-mark",
  ".el-aa-corner-seal",
  ".cpa-aa-mark",
  ".cpa-aa-corner-seal",
  ".ao-header-seal-btn",
  ".ao-seal-btn",
  ".ao-doc-orb-btn",
  ".ao-aa-mark",
  ".ao-aa-corner-seal",
  ".vfs-aa-mark",
  ".vfs-aa-corner-seal",
].join(", ");

function createAporiaOrbMenuSvgEl(doc, size) {
  if (!doc || typeof doc.createElementNS !== "function") return null;
  const ns = "http://www.w3.org/2000/svg";
  const px = String(size || 13.5);
  const svg = doc.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 28 28");
  svg.setAttribute("width", px);
  svg.setAttribute("height", px);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "tpt-status-orb-svg");

  const ring = doc.createElementNS(ns, "path");
  ring.setAttribute("d", "M 19.8 4.2 A 11.4 11.4 0 1 0 23.8 8.2");
  ring.setAttribute("fill", "none");
  ring.setAttribute("stroke", "var(--tpt-orb-ring, #6366F1)");
  ring.setAttribute("stroke-width", "1.9");
  ring.setAttribute("stroke-linecap", "round");
  svg.appendChild(ring);

  const spark = doc.createElementNS(ns, "circle");
  spark.setAttribute("cx", "22.3");
  spark.setAttribute("cy", "5.7");
  spark.setAttribute("r", "1.65");
  spark.setAttribute("fill", "var(--tpt-orb-spark, #A78BFA)");
  svg.appendChild(spark);

  const apex = doc.createElementNS(ns, "path");
  apex.setAttribute("d", "M 8.6 20.4 L 14 7.0 L 19.4 20.4");
  apex.setAttribute("fill", "none");
  apex.setAttribute("stroke", "var(--tpt-orb-apex, #8B5CF6)");
  apex.setAttribute("stroke-width", "2.05");
  apex.setAttribute("stroke-linecap", "round");
  apex.setAttribute("stroke-linejoin", "round");
  svg.appendChild(apex);

  const bar = doc.createElementNS(ns, "line");
  bar.setAttribute("x1", "10.6");
  bar.setAttribute("y1", "15.8");
  bar.setAttribute("x2", "17.4");
  bar.setAttribute("y2", "15.8");
  bar.setAttribute("stroke", "var(--tpt-orb-bar, #7C3AED)");
  bar.setAttribute("stroke-width", "1.55");
  bar.setAttribute("stroke-linecap", "round");
  svg.appendChild(bar);

  const node = doc.createElementNS(ns, "circle");
  node.setAttribute("cx", "14");
  node.setAttribute("cy", "15.8");
  node.setAttribute("r", "1.8");
  node.setAttribute("fill", "var(--tpt-orb-bar, #7C3AED)");
  node.setAttribute("stroke", "var(--tpt-orb-node-stroke, #C4B5FD)");
  node.setAttribute("stroke-width", "0.95");
  svg.appendChild(node);

  return svg;
}

function getSuiteOrbPipelineSpecs() {
  return [
    {
      id: "zotero-desk",
      levelCode: "L0",
      sortOrder: 0,
      chronCode: "L0",
      stageId: "l0",
      tone: "l0",
      icon: "library",
      label: "Zotero Desk",
      role: "Library & Loupe",
      pluginId: "taxonomy-zotero-sync",
      viewTypes: ["taxonomy-zotero-sync-cc", "taxonomy-zotero-sync-view"],
      commandId: "taxonomy-zotero-sync:open-command-center",
      openMethod: "openCommandCenter",
      openArg: "sync",
    },
    {
      id: "library-sentinel",
      levelCode: "L0",
      sortOrder: 1,
      chronCode: "L0",
      stageId: "l0",
      tone: "sentinel",
      icon: "shield",
      label: "Library Sentinel",
      role: "Discovery & Hygiene",
      pluginId: "taxonomy-zotero-sync",
      viewTypes: ["taxonomy-library-sentinel-workspace"],
      commandId: "taxonomy-zotero-sync:open-library-sentinel",
      openMethod: "openSentinelWorkspace",
      altMethod: "openSentinelSidebar",
    },
    {
      id: "taxonomy-notetaker",
      levelCode: "L1",
      sortOrder: 2,
      chronCode: "L1",
      stageId: "l1",
      tone: "l1",
      icon: "highlighter",
      label: "Taxonomy Note-Taker",
      role: "9-Slot Palette",
      pluginId: "taxonomy-notetaker",
      viewTypes: [],
      commandId: "taxonomy-notetaker:taxonomy-quick-start-guide",
    },
    {
      id: "qualitative-studio",
      levelCode: "L1.5",
      sortOrder: 3,
      chronCode: "L1.5",
      stageId: "l15",
      tone: "l15",
      icon: "tags",
      label: "Qualitative Studio",
      role: "CAQDAS & Codes",
      pluginId: "qualitative-studio",
      viewTypes: ["qualitative-studio-workspace", "qualitative-studio-view", "qualitative-studio"],
      commandId: "qualitative-studio:open-qualitative-studio",
      openMethod: "activateView",
    },
    {
      id: "command-center",
      levelCode: "L2",
      sortOrder: 4,
      chronCode: "L2",
      stageId: "l2",
      tone: "l2",
      icon: "layout-dashboard",
      label: "Command Center",
      role: "8-Tab Hub + Share",
      pluginId: "taxonomy-pdf-triage",
      viewTypes: ["taxonomy-command-center", "tpt-command-center"],
    },
    {
      id: "taxonomy-triage-studio",
      levelCode: "L2",
      sortOrder: 5,
      chronCode: "L2",
      stageId: "l2",
      tone: "l2",
      icon: "wand-2",
      label: "Taxonomy Triage",
      role: "Analyze PDFs…",
      pluginId: "taxonomy-pdf-triage",
      viewTypes: [],
    },
    {
      id: "research-radar",
      levelCode: "L2",
      sortOrder: 6,
      chronCode: "L2",
      stageId: "l2",
      tone: "radar",
      icon: "radar",
      label: "Research Radar",
      role: "Right Sidebar",
      pluginId: "taxonomy-pdf-triage",
      rightSidebarTarget: "research-radar",
      viewTypes: ["taxonomy-research-radar", "tpt-research-radar"],
    },
    {
      id: "taxonomy-constellation",
      levelCode: "L3",
      sortOrder: 7,
      chronCode: "L3",
      stageId: "l3",
      tone: "l3",
      icon: "sparkles",
      label: "Taxonomy Constellation",
      role: "Epistemic Graph",
      pluginId: "taxonomy-constellation",
      viewTypes: ["taxonomy-constellation-view", "taxonomy-constellation"],
      commandId: "taxonomy-constellation:open-constellation",
      openMethod: "activateView",
    },
    {
      id: "synthesis-matrix",
      levelCode: "L3",
      sortOrder: 8,
      chronCode: "L3",
      stageId: "l3",
      tone: "l3",
      icon: "table-2",
      label: "Synthesis Matrix",
      role: ".base Table",
      pluginId: "taxonomy-constellation",
      viewTypes: [],
      openMethod: "openOrCreateSynthesisMatrixBase",
    },
    {
      id: "evidence-loom",
      levelCode: "L3.5",
      sortOrder: 9,
      chronCode: "L3.5",
      stageId: "l35",
      tone: "l35",
      icon: "layers",
      label: "Evidence Loom",
      role: "Manuscript & R&R",
      pluginId: "evidence-loom",
      viewTypes: ["evidence-loom-workspace", "evidence-loom-view", "evidence-loom"],
      commandId: "evidence-loom:open-evidence-loom",
      openMethod: "activateView",
    },
    {
      id: "citation-provenance",
      levelCode: "L4",
      sortOrder: 10,
      chronCode: "L4",
      stageId: "l4",
      tone: "l4",
      icon: "shield-check",
      label: "Citation Provenance",
      role: "Audit Sidebar",
      pluginId: "citation-provenance",
      rightSidebarTarget: "citation-provenance",
      viewTypes: ["citation-provenance-audit", "citation-provenance"],
      commandId: "citation-provenance:open-sidebar",
      openMethod: "activateView",
    },
    {
      id: "atelier-organon",
      levelCode: "L5",
      sortOrder: 11,
      chronCode: "L5",
      stageId: "l5-ai",
      tone: "l5",
      icon: "compass",
      label: "Atelier Organon",
      role: "AI Workbench",
      pluginId: "atelier-organon",
      rightSidebarTarget: "atelier-organon",
      viewTypes: ["atelier-organon-workbench", "atelier-organon-view", "atelier-organon"],
      commandId: "atelier-organon:open-workbench",
      openMethod: "activateWorkbench",
      altMethod: "activateView",
    },
    {
      id: "vault-fleet-sync",
      levelCode: "L5",
      sortOrder: 12,
      chronCode: "L5",
      stageId: "l5-fleet",
      tone: "fleet",
      icon: "folder-sync",
      label: "Vault Fleet Sync",
      role: "Multi-Vault",
      pluginId: "vault-fleet-sync",
      viewTypes: ["vault-fleet-matrix-view", "vault-fleet-matrix", "vault-fleet-sync"],
      commandId: "vault-fleet-sync:open-fleet-matrix",
      openMethod: "activateMatrixView",
    },
  ];
}

function resolveOrbContextualStage(anchorEl) {
  const toneToStage = {
    zotero: { stageId: "l0", pluginId: "taxonomy-zotero-sync", pluginName: "Zotero Desk" },
    l0: { stageId: "l0", pluginId: "taxonomy-zotero-sync", pluginName: "Zotero Desk" },
    sentinel: { stageId: "l0", pluginId: "taxonomy-zotero-sync", pluginName: "Library Sentinel" },
    discovery: { stageId: "l0", pluginId: "taxonomy-zotero-sync", pluginName: "Library Sentinel" },
    frontier: { stageId: "l0", pluginId: "taxonomy-zotero-sync", pluginName: "Library Sentinel" },
    notetaker: { stageId: "l1", pluginId: "taxonomy-notetaker", pluginName: "Taxonomy Note-Taker" },
    l1: { stageId: "l1", pluginId: "taxonomy-notetaker", pluginName: "Taxonomy Note-Taker" },
    qualitative: { stageId: "l15", pluginId: "qualitative-studio", pluginName: "Qualitative Studio" },
    l15: { stageId: "l15", pluginId: "qualitative-studio", pluginName: "Qualitative Studio" },
    triage: { stageId: "l2", pluginId: "taxonomy-pdf-triage", pluginName: "Taxonomy Triage" },
    cc: { stageId: "l2", pluginId: "taxonomy-pdf-triage", pluginName: "Command Center" },
    radar: { stageId: "l2", pluginId: "taxonomy-pdf-triage", pluginName: "Research Radar" },
    l2: { stageId: "l2", pluginId: "taxonomy-pdf-triage", pluginName: "Taxonomy Triage" },
    constellation: { stageId: "l3", pluginId: "taxonomy-constellation", pluginName: "Taxonomy Constellation" },
    l3: { stageId: "l3", pluginId: "taxonomy-constellation", pluginName: "Taxonomy Constellation" },
    loom: { stageId: "l35", pluginId: "evidence-loom", pluginName: "Evidence Loom" },
    l35: { stageId: "l35", pluginId: "evidence-loom", pluginName: "Evidence Loom" },
    provenance: { stageId: "l4", pluginId: "citation-provenance", pluginName: "Citation Provenance" },
    shield: { stageId: "l4", pluginId: "citation-provenance", pluginName: "Citation Provenance" },
    l4: { stageId: "l4", pluginId: "citation-provenance", pluginName: "Citation Provenance" },
    organon: { stageId: "l5-ai", pluginId: "atelier-organon", pluginName: "Atelier Organon" },
    doctor: { stageId: "l5-ai", pluginId: "atelier-organon", pluginName: "Organon Suite Doctor" },
    l5: { stageId: "l5-ai", pluginId: "atelier-organon", pluginName: "Atelier Organon" },
    fleet: { stageId: "l5-fleet", pluginId: "vault-fleet-sync", pluginName: "Vault Fleet Sync" },
  };
  if (anchorEl && typeof anchorEl.closest === "function") {
    const leafTypeEl = anchorEl.closest(".workspace-leaf-content[data-type]");
    if (leafTypeEl && typeof leafTypeEl.getAttribute === "function") {
      const leafVt = String(leafTypeEl.getAttribute("data-type") || "");
      if (
        leafVt === "taxonomy-library-sentinel-workspace" ||
        leafVt === "taxonomy-zotero-sync-sentinel" ||
        leafVt === "taxonomy-zotero-sync-sentinel-sidebar"
      ) {
        return toneToStage.sentinel;
      }
    }
    const uhead = anchorEl.closest(".aa-uhead[data-aa-tone], [data-aa-host-tone]");
    if (uhead && typeof uhead.getAttribute === "function") {
      const tone = String(uhead.getAttribute("data-aa-tone") || uhead.getAttribute("data-aa-host-tone") || "").toLowerCase();
      if (tone && toneToStage[tone]) return toneToStage[tone];
    }
    const cls = String(anchorEl.className || "");
    if (/\btzs-/.test(cls)) return toneToStage.zotero;
    if (/\btnt-/.test(cls)) return toneToStage.notetaker;
    if (/\bqs-/.test(cls)) return toneToStage.qualitative;
    if (/\btpt-/.test(cls)) return toneToStage.triage;
    if (/\btct-/.test(cls)) return toneToStage.constellation;
    if (/\bel-/.test(cls)) return toneToStage.loom;
    if (/\bcpa-/.test(cls)) return toneToStage.provenance;
    if (/\bao-/.test(cls)) return toneToStage.organon;
    if (/\bvfs-/.test(cls)) return toneToStage.fleet;
  }
  return { stageId: "l0", pluginId: "taxonomy-pdf-triage", pluginName: "Aporia Atelier" };
}

function closeEnclosingModalIfNavigatingToWorkspace(anchorEl) {
  if (!anchorEl || typeof anchorEl.closest !== "function") return;
  const modalBox = anchorEl.closest(".modal-container");
  if (!modalBox || typeof modalBox.querySelector !== "function") return;
  const closeBtn = modalBox.querySelector(".modal-close-button");
  if (closeBtn && typeof closeBtn.click === "function") {
    try { closeBtn.click(); } catch (_) {}
  }
}

function openAporiaCommandCenterFromOrb(app, anchorEl, _ev) {
  const doc = getDoc(anchorEl);
  dismissActiveWorkspaceMenu(doc, app);
  if (doc && typeof doc.__aaCloseRibbonFlyout === "function") {
    try { doc.__aaCloseRibbonFlyout(); } catch (_) {}
  }
  const plugins = (app && app.plugins && app.plugins.plugins) || {};
  const cmds = (app && app.commands && app.commands.commands) || {};
  const tpt = plugins["taxonomy-pdf-triage"];
  if (tpt && typeof tpt.activateCommandCenterView === "function") {
    closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
    void tpt.activateCommandCenterView("cockpit");
    return "command-center";
  }
  if (tpt && typeof tpt.openCommandCenter === "function") {
    closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
    void tpt.openCommandCenter("cockpit");
    return "command-center";
  }
  if (cmds["taxonomy-pdf-triage:open-command-center"] && app && app.commands && typeof app.commands.executeCommandById === "function") {
    closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
    app.commands.executeCommandById("taxonomy-pdf-triage:open-command-center");
    return "command-center";
  }
  const ctx = resolveOrbContextualStage(anchorEl);
  openPipelineGuideModal(app, ctx.stageId || "l2", anchorEl, "overview");
  return "pipeline-guide-fallback";
}

function launchSuiteOrbPipelineSpec(app, spec, anchorEl, ev) {
  if (!spec || !app) return;
  const plugins = (app.plugins && app.plugins.plugins) || {};
  const cmds = (app.commands && app.commands.commands) || {};
  const inst = plugins[spec.pluginId];

  if (!inst && !(spec.commandId && cmds[spec.commandId])) {
    openPipelineGuideModal(app, spec.stageId || "l0", anchorEl, spec.stageId || "overview");
    return;
  }

  if (spec.id !== "taxonomy-triage-studio" && spec.id !== "taxonomy-notetaker") {
    closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
  }

  const isRightSide = Boolean(spec.rightSidebarTarget);
  if (isRightSide) {
    const tog = toggleOrPrepareRightSidebarCompanion(
      app,
      { target: spec.rightSidebarTarget, viewTypes: spec.viewTypes || [] },
      ev
    );
    if (tog && tog.action === "collapsed") {
      return;
    }
  }
  const preState = isRightSide ? captureSidebarStackPreState(app) : null;

  let res;
  if (spec.id === "command-center") {
    if (inst && typeof inst.activateCommandCenterView === "function") res = inst.activateCommandCenterView("objectives");
    else if (inst && typeof inst.openCommandCenter === "function") res = inst.openCommandCenter("objectives");
    else if (cmds["taxonomy-pdf-triage:open-command-center"] && app.commands && typeof app.commands.executeCommandById === "function") {
      app.commands.executeCommandById("taxonomy-pdf-triage:open-command-center");
    }
  } else if (spec.id === "research-radar") {
    if (inst && typeof inst.activateResearchRadarView === "function") res = inst.activateResearchRadarView();
    else if (cmds["taxonomy-pdf-triage:open-research-radar"] && app.commands && typeof app.commands.executeCommandById === "function") {
      app.commands.executeCommandById("taxonomy-pdf-triage:open-research-radar");
    }
  } else if (spec.id === "taxonomy-triage-studio") {
    const activeFile = app.workspace && typeof app.workspace.getActiveFile === "function" ? app.workspace.getActiveFile() : null;
    if (activeFile && String(activeFile.extension || "").toLowerCase() === "pdf" && inst && typeof inst.runActiveAnalysis === "function") {
      res = inst.runActiveAnalysis();
    } else if (inst && typeof inst.collectAllVaultPdfs === "function") {
      const pdfs = inst.collectAllVaultPdfs() || [];
      if (pdfs.length > 0 && typeof inst.openBatchTriageModal === "function") {
        inst.openBatchTriageModal(pdfs, "Batch Analyze Vault PDFs (" + pdfs.length + " PDF" + (pdfs.length === 1 ? "" : "s") + ")");
      } else if (typeof inst.openVaultPdfPicker === "function") {
        inst.openVaultPdfPicker();
      }
    } else if (inst && typeof inst.openVaultPdfPicker === "function") {
      inst.openVaultPdfPicker();
    }
  } else if (spec.id === "taxonomy-notetaker") {
    const hasEd = inst && typeof inst.getActiveEditorAnyView === "function" ? Boolean(inst.getActiveEditorAnyView()) : false;
    if (hasEd && cmds["taxonomy-notetaker:taxonomy-open-floating-palette"] && app.commands && typeof app.commands.executeCommandById === "function") {
      closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
      app.commands.executeCommandById("taxonomy-notetaker:taxonomy-open-floating-palette");
    } else if (inst && typeof inst.openQuickStartGuide === "function") {
      res = inst.openQuickStartGuide(anchorEl);
    } else if (inst && typeof inst.openQuickStartModal === "function") {
      res = inst.openQuickStartModal(anchorEl);
    } else if (spec.commandId && cmds[spec.commandId] && app.commands && typeof app.commands.executeCommandById === "function") {
      app.commands.executeCommandById(spec.commandId);
    }
  } else if (spec.id === "synthesis-matrix") {
    if (inst && typeof inst.openOrCreateSynthesisMatrixBase === "function") {
      res = inst.openOrCreateSynthesisMatrixBase();
    } else {
      const baseFile = app.vault && typeof app.vault.getAbstractFileByPath === "function"
        ? app.vault.getAbstractFileByPath("_Constellation_Exports/Synthesis_Matrix.base")
        : null;
      if (baseFile && app.workspace && typeof app.workspace.getLeaf === "function") {
        res = app.workspace.getLeaf("tab").openFile(baseFile);
      } else if (inst && typeof inst.activateView === "function") {
        res = inst.activateView(anchorEl);
      }
    }
  } else if (inst && spec.openMethod && typeof inst[spec.openMethod] === "function") {
    res = spec.openArg !== undefined ? inst[spec.openMethod](spec.openArg, undefined, anchorEl) : inst[spec.openMethod](anchorEl);
  } else if (inst && spec.altMethod && typeof inst[spec.altMethod] === "function") {
    res = inst[spec.altMethod](anchorEl);
  } else if (spec.commandId && cmds[spec.commandId] && app.commands && typeof app.commands.executeCommandById === "function") {
    app.commands.executeCommandById(spec.commandId);
  }

  Promise.resolve(res)
    .then(() => {
      if (isRightSide) {
        const itemDef = { target: spec.rightSidebarTarget, viewTypes: spec.viewTypes || [] };
        finalizeSidebarCompanionPlacement(app, itemDef, ev, preState);
        scheduleInWin(anchorEl, () => finalizeSidebarCompanionPlacement(app, itemDef, ev, preState), 36);
        scheduleInWin(anchorEl, () => finalizeSidebarCompanionPlacement(app, itemDef, ev, preState), 140);
      } else if (Array.isArray(spec.viewTypes) && spec.viewTypes.length && app.workspace && typeof app.workspace.getLeavesOfType === "function") {
        for (let i = 0; i < spec.viewTypes.length; i++) {
          const leaves = app.workspace.getLeavesOfType(spec.viewTypes[i]) || [];
          const leafWin = leaves[0] && leaves[0].view && leaves[0].view.containerEl && leaves[0].view.containerEl.ownerDocument
            ? leaves[0].view.containerEl.ownerDocument.defaultView
            : null;
          if (leafWin && typeof leafWin.focus === "function") {
            try { leafWin.focus(); } catch (_) {}
            break;
          }
        }
      }
    })
    .catch(() => {});
}

function decorateSuiteOrbMenuRow(item, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const pillCode = String(o.pill || "").trim();
  const label = String(o.label || "").trim();
  const role = String(o.role || "").trim();
  const plain = pillCode
    ? "[" + pillCode + "] " + label + (role ? " — " + role : "")
    : label + (role ? " — " + role : "");
  if (typeof item.setTitle === "function") item.setTitle(plain);
  if (o.icon && typeof item.setIcon === "function") item.setIcon(o.icon);

  const titleEl = item && item.titleEl;
  const doc = titleEl && titleEl.ownerDocument;
  if (!titleEl || !doc || typeof doc.createElement !== "function") return;

  if (item.dom && item.dom.classList) {
    item.dom.classList.add("tpt-smenu-item");
    if (o.tone) item.dom.setAttribute("data-lvl-tone", o.tone);
    if (o.inactive) item.dom.classList.add("is-companion-inactive");
    if (o.drifted) item.dom.classList.add("is-drifted");
  }

  while (titleEl.firstChild) titleEl.removeChild(titleEl.firstChild);
  const row = doc.createElement("span");
  row.className = "tpt-smenu-row";

  if (pillCode) {
    const pill = doc.createElement("span");
    pill.className = "tpt-smenu-lvl-pill" + (o.widePill ? " is-wide" : "");
    if (o.tone) pill.setAttribute("data-lvl-tone", o.tone);
    pill.textContent = pillCode;
    row.appendChild(pill);
  }

  const nameEl = doc.createElement("span");
  nameEl.className = "tpt-smenu-name";
  nameEl.textContent = label;
  row.appendChild(nameEl);

  if (role || o.ledLight) {
    const metaWrap = doc.createElement("span");
    metaWrap.className = "tpt-smenu-meta";
    if (o.ledLight === "green" || o.ledLight === "orange") {
      const led = doc.createElement("span");
      led.className = "tpt-smenu-led is-" + o.ledLight;
      metaWrap.appendChild(led);
    }
    if (role) {
      const roleEl = doc.createElement("span");
      roleEl.className = "tpt-smenu-role" + (o.drifted ? " is-drifted" : "");
      roleEl.textContent = role;
      metaWrap.appendChild(roleEl);
    }
    row.appendChild(metaWrap);
  }

  titleEl.appendChild(row);
}

function openAporiaSuiteOrbMenu(app, anchorEl, ev, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const MenuCtor = (o.MenuCtor && typeof o.MenuCtor === "function" ? o.MenuCtor : null) || (obsidian && obsidian.Menu);
  if (typeof MenuCtor !== "function") {
    return openAporiaCommandCenterFromOrb(app, anchorEl, ev);
  }
  if (anchorEl && Date.now() < (anchorEl.__aaSuppressOrbReopenUntil || 0)) {
    anchorEl.__aaSuppressOrbReopenUntil = 0;
    return false;
  }
  const hostDoc = getDoc(anchorEl);
  if (hostDoc && typeof hostDoc.__aaCloseRibbonFlyout === "function") {
    try { hostDoc.__aaCloseRibbonFlyout(); } catch (_) {}
  }
  if (hostDoc && hostDoc.__aaActiveOrbMenuAnchor && hostDoc.__aaActiveOrbMenuAnchor === anchorEl) {
    dismissActiveWorkspaceMenu(hostDoc, app);
    hostDoc.__aaActiveOrbMenuAnchor = null;
    return false;
  }

  const plugins = (app && app.plugins && app.plugins.plugins) || {};
  const cmds = (app && app.commands && app.commands.commands) || {};
  const tpt = plugins["taxonomy-pdf-triage"] || null;
  const ctx = resolveOrbContextualStage(anchorEl);
  const originStageId = o.stageId || ctx.stageId || "l0";

  let packMeta = null;
  try {
    if (tpt && typeof tpt.getActiveStudySummaryMeta === "function") {
      packMeta = tpt.getActiveStudySummaryMeta();
    }
  } catch (_) {}

  let studyName = "";
  let traffic = null;
  try {
    const rt = getObsidianChronicleRuntime(app);
    const activeChron = rt && typeof rt.getActiveChronicle === "function" ? rt.getActiveChronicle() : null;
    if (activeChron && activeChron.studyName) studyName = String(activeChron.studyName).trim();
    if (rt && typeof rt.getTrafficLights === "function") traffic = rt.getTrafficLights(activeChron);
  } catch (_) {}

  const shortStudy = studyName
    ? studyName.length > 20
      ? studyName.slice(0, 19) + "…"
      : studyName
    : "Workspace";
  const recordedStages = traffic ? (traffic.greenCount || 0) + (traffic.orangeCount || 0) : 0;
  const chronLed = traffic && traffic.orangeCount > 0 ? "orange" : recordedStages > 0 ? "green" : "";

  let canRenderSectionLabels = false;
  try {
    const probe = new MenuCtor();
    probe.addItem((it) => {
      canRenderSectionLabels = typeof it.setIsLabel === "function";
    });
  } catch (_) {}

  const menu = new MenuCtor();
  if (typeof menu.setUseNativeMenu === "function") {
    try { menu.setUseNativeMenu(false); } catch (_) {}
  }
  if (menu.dom && menu.dom.classList) {
    menu.dom.classList.add("tpt-study-status-menu", "aa-suite-orb-menu");
  }

  const addSectionKicker = (kickerText, withOrb) => {
    if (!canRenderSectionLabels) return;
    menu.addItem((item) => {
      if (typeof item.setIsLabel === "function") {
        item.setTitle(kickerText);
        item.setIsLabel(true);
        if (item.dom && item.dom.classList) {
          item.dom.classList.add("tpt-smenu-kicker");
          if (withOrb) item.dom.classList.add("has-orb");
        }
        if (withOrb && item.titleEl && item.titleEl.ownerDocument && typeof item.titleEl.ownerDocument.createElement === "function") {
          const kDoc = item.titleEl.ownerDocument;
          while (item.titleEl.firstChild) item.titleEl.removeChild(item.titleEl.firstChild);
          const wrap = kDoc.createElement("span");
          wrap.className = "tpt-smenu-kicker-row";
          const orb = createAporiaOrbMenuSvgEl(kDoc, 13.5);
          if (orb) wrap.appendChild(orb);
          const txt = kDoc.createElement("span");
          txt.textContent = kickerText;
          wrap.appendChild(txt);
          item.titleEl.appendChild(wrap);
        }
      }
    });
  };

  // Section 1: Active Study, Study Packs & Pipeline Architecture Guide
  addSectionKicker("ACTIVE STUDY & ORCHESTRATION", true);

  menu.addItem((item) => {
    decorateSuiteOrbMenuRow(item, {
      pill: "L0–L5",
      widePill: true,
      tone: "chronicle",
      icon: "scroll-text",
      label: "Study Chronicle",
      role: shortStudy + " · " + recordedStages + "/8",
      ledLight: chronLed,
    });
    item.onClick(() => {
      if (tpt && typeof tpt.activateCommandCenterView === "function") {
        closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
        void tpt.activateCommandCenterView("chronicle");
      } else {
        openPipelineGuideModal(app, originStageId, anchorEl, "chronicle");
      }
    });
  });

  if (packMeta && Array.isArray(packMeta.allPacks) && packMeta.allPacks.length > 0 && tpt) {
    const shortPack = packMeta.packName.length > 18 ? packMeta.packName.slice(0, 17) + "…" : packMeta.packName;
    const packRole = packMeta.objectiveCount + " Obj" + (packMeta.totalDrift > 0 ? " · " + packMeta.totalDrift + " Drift" : "");
    let attachedPackSubmenu = false;
    menu.addItem((item) => {
      decorateSuiteOrbMenuRow(item, {
        pill: "PACK",
        widePill: true,
        tone: "pack",
        icon: "package",
        label: "Study Pack: " + shortPack,
        role: packRole,
        drifted: packMeta.totalDrift > 0,
      });
      if (typeof item.setSubmenu === "function") {
        const sub = item.setSubmenu();
        if (sub) {
          attachedPackSubmenu = true;
          if (sub.dom && sub.dom.classList) {
            sub.dom.classList.add("tpt-study-status-menu", "aa-suite-orb-menu", "is-pack-submenu");
          }
          sub.addItem((subItem) => {
            decorateSuiteOrbMenuRow(subItem, {
              pill: "L2",
              tone: "l2",
              icon: "sliders-horizontal",
              label: "Manage Study Packs & Objectives…",
              role: "Command Center",
            });
            subItem.onClick(() => {
              closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
              void tpt.activateCommandCenterView("packs");
            });
          });
          if (typeof sub.addSeparator === "function") sub.addSeparator();
          for (let pi = 0; pi < Math.min(12, packMeta.allPacks.length); pi++) {
            const pack = packMeta.allPacks[pi];
            const isCur = Boolean(tpt.settings && tpt.settings.activeStudyPackId && tpt.settings.activeStudyPackId === pack.id);
            sub.addItem((pItem) => {
              pItem.setTitle((isCur && typeof pItem.setChecked !== "function" ? "✓ " : "") + (pack.icon || "📦") + " " + pack.name);
              if (typeof pItem.setChecked === "function") pItem.setChecked(isCur);
              pItem.onClick(async () => {
                if (typeof tpt.installStudyPack === "function") {
                  await tpt.installStudyPack(pack, "full");
                  showWindowAwareNotice(hostDoc, "Armed Study Pack “" + pack.name + "” (previous workspace snapshotted).");
                }
              });
            });
          }
        }
      }
      if (!attachedPackSubmenu) {
        item.onClick(() => {
          closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
          void tpt.activateCommandCenterView("packs");
        });
      }
    });
  }

  const shareCartStore = getObsidianShareKitCartStore(app);
  const stagedCartCount = shareCartStore && Array.isArray(shareCartStore.items) ? shareCartStore.items.length : 0;
  menu.addItem((item) => {
    decorateSuiteOrbMenuRow(item, {
      pill: "KIT",
      widePill: true,
      tone: "sentinel",
      icon: "package-check",
      label: "Share Kit & Package Builder",
      role: stagedCartCount > 0 ? stagedCartCount + " Staged · 6-Bay .zip" : "6-Bay .zip & Cart",
      ledLight: stagedCartCount > 0 ? "green" : "",
    });
    item.onClick((clickEv) => {
      const useDrawer = Boolean((clickEv && (clickEv.shiftKey || clickEv.altKey)) || !(tpt && typeof tpt.activateCommandCenterView === "function"));
      if (useDrawer) {
        openCaptureCartDrawer(app, {
          compartment: "share",
          targetDoc: hostDoc,
          sourcePluginId: ctx.pluginId || "taxonomy-pdf-triage",
          sourcePluginName: ctx.pluginName || "Aporia Atelier",
        });
      } else {
        closeEnclosingModalIfNavigatingToWorkspace(anchorEl);
        void tpt.activateCommandCenterView("package-builder");
      }
    });
  });

  menu.addItem((item) => {
    decorateSuiteOrbMenuRow(item, {
      pill: "MAP",
      widePill: true,
      tone: "guide",
      icon: "git-merge",
      label: "Pipeline Architecture Guide",
      role: "L0 → L5 Flow",
    });
    item.onClick(() => openPipelineGuideModal(app, originStageId, anchorEl, "overview"));
  });

  // Section 2: Smart-Sorted L0 -> L5 Research Pipeline
  if (typeof menu.addSeparator === "function") menu.addSeparator();
  addSectionKicker("RESEARCH PIPELINE (L0 → L5)", false);

  const sortedSpecs = getSuiteOrbPipelineSpecs().slice().sort((a, b) => a.sortOrder - b.sortOrder);
  for (let i = 0; i < sortedSpecs.length; i++) {
    const spec = sortedSpecs[i];
    const isAvailable = Boolean(plugins[spec.pluginId] || (spec.commandId && cmds[spec.commandId]));
    const stEntry = traffic && traffic.byLevel ? traffic.byLevel[spec.chronCode] : null;
    const stageLed = isAvailable && stEntry && (stEntry.light === "green" || stEntry.light === "orange") ? stEntry.light : "";
    menu.addItem((item) => {
      decorateSuiteOrbMenuRow(item, {
        pill: spec.levelCode,
        tone: spec.tone,
        icon: spec.icon,
        label: spec.label,
        role: isAvailable ? spec.role : "Guide ↗",
        ledLight: stageLed,
        inactive: !isAvailable,
      });
      item.onClick((clickEv) => launchSuiteOrbPipelineSpec(app, spec, anchorEl, clickEv || ev));
    });
  }

  // Section 3: Schema & Suite Diagnostics
  if (typeof menu.addSeparator === "function") menu.addSeparator();
  addSectionKicker("SCHEMA & SUITE DIAGNOSTICS", false);

  menu.addItem((item) => {
    decorateSuiteOrbMenuRow(item, {
      pill: "YAML",
      widePill: true,
      tone: "yaml",
      icon: "sliders-horizontal",
      label: "YAML Property Map",
      role: "Frontmatter Keys",
    });
    item.onClick(() => openFrontmatterSchemaModal(app, { sourceEl: anchorEl, targetDoc: hostDoc }));
  });

  menu.addItem((item) => {
    decorateSuiteOrbMenuRow(item, {
      pill: "F4",
      tone: "doctor",
      icon: "stethoscope",
      label: "Organon Suite Doctor",
      role: "Health & Cart",
    });
    item.onClick(() =>
      openSuiteDoctorOrFallback(app, {
        targetDoc: hostDoc,
        sourcePluginId: ctx.pluginId || "taxonomy-pdf-triage",
        sourcePluginName: ctx.pluginName || "Aporia Atelier",
      })
    );
  });

  if (hostDoc) {
    hostDoc.__aaActiveOrbMenuAnchor = anchorEl || null;
  }
  if (anchorEl && anchorEl.classList) {
    anchorEl.classList.add("is-open");
  }
  if (typeof menu.onHide === "function") {
    try {
      menu.onHide(() => {
        if (anchorEl && anchorEl.classList) anchorEl.classList.remove("is-open");
        if (hostDoc && hostDoc.__aaActiveOrbMenuAnchor === anchorEl) {
          hostDoc.__aaActiveOrbMenuAnchor = null;
        }
      });
    } catch (_) {}
  }

  const shown = showTrackedWorkspaceMenu(app, menu, anchorEl, ev, {
    doc: hostDoc,
    alignRight: o.source !== "ribbon",
  });

  if (shown && anchorEl && menu && menu.dom && typeof anchorEl.getBoundingClientRect === "function") {
    const winRef = (hostDoc && hostDoc.defaultView) || (typeof window !== "undefined" ? window : null);
    const clampOrbMenuPosition = () => {
      if (!menu.dom || menu.dom.isConnected === false) return;
      if (!anchorEl || anchorEl.isConnected === false) return;
      const orbRect = anchorEl.getBoundingClientRect();
      if (!orbRect || (orbRect.width === 0 && orbRect.height === 0)) return;
      const vw = (winRef && winRef.innerWidth) || 1200;
      const vh = (winRef && winRef.innerHeight) || 800;
      menu.dom.style.maxHeight = "";
      const rawMenuRect = menu.dom.getBoundingClientRect();
      if (!rawMenuRect || rawMenuRect.height <= 0) return;

      if (o.source === "ribbon") {
        const maxH = Math.max(180, Math.floor(vh - 16));
        if (rawMenuRect.height > maxH) {
          menu.dom.style.maxHeight = `${maxH}px`;
          menu.dom.style.overflowY = "auto";
        }
        return;
      }

      const spaceBelow = vh - orbRect.bottom - 14;
      const spaceAbove = orbRect.top - 14;
      const flipUp = rawMenuRect.height > spaceBelow && spaceAbove > spaceBelow;

      if (flipUp) {
        const maxUpH = Math.max(140, Math.floor(orbRect.top - 14));
        menu.dom.style.maxHeight = `${maxUpH}px`;
        menu.dom.style.overflowY = "auto";
        const menuRect = menu.dom.getBoundingClientRect();
        const topPx = Math.max(8, Math.round(orbRect.top - menuRect.height - 6));
        menu.dom.style.top = `${topPx}px`;
        menu.dom.style.bottom = "auto";
      } else {
        const maxDownH = Math.max(160, Math.floor(vh - orbRect.bottom - 14));
        if (rawMenuRect.height > maxDownH) {
          menu.dom.style.maxHeight = `${maxDownH}px`;
          menu.dom.style.overflowY = "auto";
        }
        const topPx = Math.max(8, Math.round(orbRect.bottom + 6));
        menu.dom.style.top = `${topPx}px`;
        menu.dom.style.bottom = "auto";
      }

      const finalRect = menu.dom.getBoundingClientRect();
      let leftPx = Math.round(orbRect.left);
      if (leftPx + finalRect.width > vw - 8 || (o.source !== "ribbon" && orbRect.left > vw * 0.55)) {
        leftPx = Math.round(orbRect.right - finalRect.width);
      }
      leftPx = Math.max(8, Math.min(Math.max(8, Math.round(vw - finalRect.width - 8)), leftPx));
      menu.dom.style.left = `${leftPx}px`;
      menu.dom.style.right = "auto";
    };
    clampOrbMenuPosition();
    rafInWin(winRef, clampOrbMenuPosition);
  }

  return shown;
}

function handleAporiaOrbActivation(app, anchorEl, ev, opts) {
  if (ev && ev.shiftKey) {
    return openAporiaCommandCenterFromOrb(app, anchorEl, ev);
  }
  return openAporiaSuiteOrbMenu(app, anchorEl, ev, opts);
}

function syncCollapsedSidebarsInDoc(doc) {
  if (!doc || typeof doc.querySelectorAll !== "function") return;
  const setCls = (el, clsName, on) => {
    if (!el || !el.classList) return;
    const has = typeof el.classList.contains === "function" && el.classList.contains(clsName);
    if (on && !has && typeof el.classList.add === "function") el.classList.add(clsName);
    else if (!on && has && typeof el.classList.remove === "function") el.classList.remove(clsName);
  };
  const heads = doc.querySelectorAll(".mod-right-split .aa-uhead.is-sidebar, .mod-left-split .aa-uhead.is-sidebar");
  for (let i = 0; i < heads.length; i++) {
    const u = heads[i];
    if (!u || u.isConnected === false) continue;
    if (typeof u.__aaSyncSidebarRollup === "function") {
      try { u.__aaSyncSidebarRollup(); } catch (_) {}
    }
    const isCol = Boolean(u.classList && typeof u.classList.contains === "function" && u.classList.contains("is-sidebar-collapsed"));
    const cardHost = typeof u.closest === "function" ? u.closest(".aa-uhead-host-card") : null;
    if (cardHost) setCls(cardHost, "aa-card-sidebar-collapsed", isCol);
    const lc = typeof u.closest === "function" ? u.closest(".workspace-leaf-content") : null;
    if (lc) setCls(lc, "aa-leaf-sidebar-collapsed", isCol);
    if (isCol) {
      const vc = typeof u.closest === "function" ? u.closest(".view-content") : null;
      if (vc) {
        let br = cardHost || u.parentElement;
        while (br && br !== vc && br.nodeType === 1) {
          setCls(br, "aa-uhead-branch", true);
          br = br.parentElement;
        }
        if (vc.scrollTop) {
          try { vc.scrollTop = 0; } catch (_) {}
        }
      }
    }
  }
}

function normalizeSingleOrbA11y(orbEl) {
  if (!orbEl || typeof orbEl.setAttribute !== "function") return;
  if (typeof orbEl.classList === "object" && orbEl.classList && typeof orbEl.classList.contains === "function" && orbEl.classList.contains("aa-consolidated-ribbon-btn")) {
    return;
  }
  if (orbEl.getAttribute("aria-label") !== APORIA_UNIFIED_ORB_TIP) {
    orbEl.setAttribute("aria-label", APORIA_UNIFIED_ORB_TIP);
  }
  if (!orbEl.getAttribute("data-tooltip-position")) {
    orbEl.setAttribute("data-tooltip-position", "top");
  }
  orbEl.setAttribute("data-tooltip-delay", "160");
  const tag = String(orbEl.tagName || "").toUpperCase();
  if (tag !== "BUTTON") {
    if (!orbEl.hasAttribute("role")) orbEl.setAttribute("role", "button");
    if (!orbEl.hasAttribute("tabindex")) orbEl.setAttribute("tabindex", "0");
  }
}

function normalizeUnifiedOrbsInScope(scopeNode) {
  if (!scopeNode || typeof scopeNode.querySelectorAll !== "function") return;
  try {
    const orbs = scopeNode.querySelectorAll(APORIA_UNIFIED_ORB_SELECTOR);
    for (let i = 0; i < orbs.length; i++) {
      normalizeSingleOrbA11y(orbs[i]);
    }
  } catch (_) {}
}

function bindUnifiedAporiaOrbsInDoc(doc, app) {
  if (!doc || typeof doc.addEventListener !== "function") return;
  normalizeUnifiedOrbsInScope(doc);
  if (doc.__aaUnifiedOrbsCleanup && doc.__aaUnifiedOrbsRev === RIBBON_CONSOLIDATOR_VERSION) return;
  if (typeof doc.__aaUnifiedOrbsCleanup === "function") {
    try { doc.__aaUnifiedOrbsCleanup(); } catch (_) {}
  }
  const findOrb = (target) => {
    if (!target || typeof target.closest !== "function") return null;
    return target.closest(APORIA_UNIFIED_ORB_SELECTOR);
  };
  const normalizeOrbA11y = normalizeSingleOrbA11y;
  const onPointerDown = (ev) => {
    if (!ev || ev.shiftKey) return;
    const activeAnchor = doc.__aaActiveOrbMenuAnchor;
    if (!activeAnchor) return;
    const t = ev.target;
    if (t && (t === activeAnchor || (typeof activeAnchor.contains === "function" && activeAnchor.contains(t)))) {
      activeAnchor.__aaSuppressOrbReopenUntil = Date.now() + 280;
    }
  };
  const onPointerOver = (ev) => {
    const orbEl = findOrb(ev && ev.target);
    if (orbEl) normalizeOrbA11y(orbEl);
  };
  const onClick = (ev) => {
    if (!ev || (typeof ev.button === "number" && ev.button !== 0)) return;
    const orbEl = findOrb(ev.target);
    if (!orbEl) return;
    normalizeOrbA11y(orbEl);
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
    handleAporiaOrbActivation(app, orbEl, ev, { source: "orb" });
  };
  const onKeyDown = (ev) => {
    if (!ev || (ev.key !== "Enter" && ev.key !== " ")) return;
    const orbEl = findOrb(ev.target);
    if (!orbEl) return;
    normalizeOrbA11y(orbEl);
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
    handleAporiaOrbActivation(app, orbEl, ev, { source: "orb" });
  };
  doc.addEventListener("pointerdown", onPointerDown, true);
  doc.addEventListener("pointerover", onPointerOver, true);
  doc.addEventListener("click", onClick, true);
  doc.addEventListener("keydown", onKeyDown, true);
  doc.__aaUnifiedOrbsRev = RIBBON_CONSOLIDATOR_VERSION;
  doc.__aaUnifiedOrbsCleanup = () => {
    try { doc.removeEventListener("pointerdown", onPointerDown, true); } catch (_) {}
    try { doc.removeEventListener("pointerover", onPointerOver, true); } catch (_) {}
    try { doc.removeEventListener("click", onClick, true); } catch (_) {}
    try { doc.removeEventListener("keydown", onKeyDown, true); } catch (_) {}
    delete doc.__aaUnifiedOrbsCleanup;
    delete doc.__aaUnifiedOrbsRev;
    delete doc.__aaActiveOrbMenuAnchor;
  };
}
const SHARED_UNIFIED_CSS_BLOCK_RE =
  /\/\* === APORIA_UNIFIED_HEADER_CSS_START === \*\/[\s\S]*?\/\* === APORIA_CAPTURE_CART_V2_CSS_END === \*\//;
const SHARED_UNIFIED_CSS_PLACEHOLDER = "/* === APORIA_UNIFIED_HEADER_CSS_DEDUPED === */";
const APORIA_FAST_TIP_ROOT_SELECTOR =
  ".aa-uhead, .aa-floating-suite-popover, .aa-ribbon-flyout-bar, .aa-consolidated-ribbon-btn, .aa-pipe-modal, .aa-cart-drawer, .aa-cart-lightbox-modal, .aa-modal-has-uhead, .ao-doctor-modal, .tzs-sidebar-pane, .tzs-sent-root, .tzs-cc-root, .tzs-pdf-root, .tzs-writeback-bar, .tpt-radar-root, .tpt-cc-root, .cpa-view, .ao-view-root, .qs-root, .tct-view-root, .tct-bases-matrix-root, .el-root, .vfs-matrix-root";

function dedupeSharedUnifiedCssInDoc(doc) {
  if (!doc || !doc.head || typeof doc.head.querySelectorAll !== "function") return;
  const styles = Array.from(doc.head.querySelectorAll("style"));
  const matching = [];
  let extractedBlock = doc.__aaSharedUnifiedCssText || "";
  for (let i = 0; i < styles.length; i++) {
    const st = styles[i];
    if (!st || st.id === "aporia-unified-shared-css") continue;
    const txt = st.textContent || "";
    if (txt.indexOf("/* === APORIA_UNIFIED_HEADER_CSS_START === */") !== -1) {
      const m = txt.match(SHARED_UNIFIED_CSS_BLOCK_RE);
      if (m && m[0]) {
        if (!extractedBlock || m[0].length > extractedBlock.length) {
          extractedBlock = m[0];
        }
        matching.push(st);
      }
    } else if (txt.indexOf(SHARED_UNIFIED_CSS_PLACEHOLDER) !== -1) {
      matching.push(st);
    }
  }
  if (matching.length < 2 || !extractedBlock) return;
  doc.__aaSharedUnifiedCssText = extractedBlock;
  let sharedEl = doc.getElementById ? doc.getElementById("aporia-unified-shared-css") : null;
  if (!sharedEl) {
    sharedEl = doc.createElement("style");
    sharedEl.id = "aporia-unified-shared-css";
    sharedEl.textContent = extractedBlock;
  } else if (sharedEl.textContent !== extractedBlock) {
    sharedEl.textContent = extractedBlock;
  }
  const lastPluginStyle = matching[matching.length - 1];
  if (lastPluginStyle && lastPluginStyle.parentNode === doc.head) {
    if (lastPluginStyle.nextSibling !== sharedEl) {
      doc.head.insertBefore(sharedEl, lastPluginStyle.nextSibling);
    }
  } else if (sharedEl.parentNode !== doc.head) {
    doc.head.appendChild(sharedEl);
  }
  for (let i = 0; i < matching.length; i++) {
    const st = matching[i];
    const txt = st.textContent || "";
    if (txt.indexOf("/* === APORIA_UNIFIED_HEADER_CSS_START === */") !== -1) {
      st.textContent = txt.replace(SHARED_UNIFIED_CSS_BLOCK_RE, SHARED_UNIFIED_CSS_PLACEHOLDER);
    }
  }
}

function restoreSharedUnifiedCssInDoc(doc) {
  if (!doc || !doc.head || typeof doc.head.querySelectorAll !== "function") return;
  const savedBlock = doc.__aaSharedUnifiedCssText || "";
  if (savedBlock) {
    const styles = Array.from(doc.head.querySelectorAll("style"));
    for (let i = 0; i < styles.length; i++) {
      const st = styles[i];
      if (!st || st.id === "aporia-unified-shared-css") continue;
      const txt = st.textContent || "";
      if (txt.indexOf(SHARED_UNIFIED_CSS_PLACEHOLDER) !== -1) {
        st.textContent = txt.replace(SHARED_UNIFIED_CSS_PLACEHOLDER, savedBlock);
      }
    }
  }
  const sharedEl = doc.getElementById ? doc.getElementById("aporia-unified-shared-css") : null;
  if (sharedEl && sharedEl.parentNode) {
    sharedEl.parentNode.removeChild(sharedEl);
  }
}

function bindFastSuiteTooltipsInDoc(doc) {
  if (!doc || typeof doc.addEventListener !== "function" || doc.__aaFastTipCleanup) return;
  const onPointerOver = (ev) => {
    const t = ev && ev.target;
    if (!t || typeof t.closest !== "function") return;
    const tipEl = t.closest("[aria-label]");
    if (!tipEl || typeof tipEl.hasAttribute !== "function" || tipEl.hasAttribute("data-tooltip-delay")) return;
    const tag = String(tipEl.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "SVG") return;
    const role = typeof tipEl.getAttribute === "function" ? String(tipEl.getAttribute("role") || "") : "";
    if (role === "tablist" || role === "toolbar" || role === "dialog" || role === "region") return;
    if (!tipEl.closest(APORIA_FAST_TIP_ROOT_SELECTOR)) return;
    tipEl.setAttribute("data-tooltip-delay", "160");
  };
  doc.addEventListener("pointerover", onPointerOver, true);
  doc.__aaFastTipCleanup = () => {
    try { doc.removeEventListener("pointerover", onPointerOver, true); } catch (_) {}
    delete doc.__aaFastTipCleanup;
  };
}

function findVaultLiteratureNoteByZoteroRef(app, params) {
  if (!app || !app.vault || typeof app.vault.getMarkdownFiles !== "function") return null;
  const p = params && typeof params === "object" ? params : {};
  const rawKey = String(p.key || p.itemKey || "").trim().toUpperCase();
  const rawCite = String(p.citekey || p.citationKey || "").trim().replace(/^@+/, "").toLowerCase();
  if (!rawKey && !rawCite) return null;
  const files = app.vault.getMarkdownFiles() || [];
  const mc = app.metadataCache;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (!f || !f.path || /\.excalidraw\.md$/i.test(f.path)) continue;
    const cache = mc && typeof mc.getFileCache === "function" ? mc.getFileCache(f) : null;
    const fm = cache && cache.frontmatter ? cache.frontmatter : null;
    if (fm) {
      if (rawKey) {
        const kCand = String(fm["zotero-key"] || fm.zotero_key || fm.zoteroKey || fm.itemKey || fm.aporia_zotero_key || "").trim().toUpperCase();
        if (kCand && kCand === rawKey) return f;
      }
      if (rawCite) {
        const cCand = String(fm.citekey || fm["citation-key"] || fm.citation_key || fm.aporia_citekey || "").trim().replace(/^@+/, "").toLowerCase();
        if (cCand && cCand === rawCite) return f;
      }
    }
    if (rawCite) {
      const base = String(f.basename || "").trim().replace(/^@+/, "").toLowerCase();
      if (base === rawCite) return f;
    }
  }
  return null;
}

async function handleSuiteObsidianProtocolAction(app, rawParams) {
  if (!app || !app.workspace) return false;
  const p = rawParams && typeof rawParams === "object" ? rawParams : {};
  const rawTarget = String(p.target || p.app || p.stage || p.action || "").trim().toLowerCase();
  if (!rawTarget) return false;

  try {
    if (typeof activeWindow !== "undefined" && activeWindow && typeof activeWindow.focus === "function") {
      activeWindow.focus();
    }
    if (typeof window !== "undefined" && window && typeof window.focus === "function") {
      window.focus();
    }
  } catch (_) {}

  const plugins = (app.plugins && app.plugins.plugins) || {};
  const rawKey = String(p.key || p.itemKey || "").trim().toUpperCase();
  const rawLibId = String(p.libraryID || p.groupID || "").trim();
  const rawCite = String(p.citekey || "").trim().replace(/^@+/, "");
  const tabHint = String(p.tab || "").trim().toLowerCase();
  const hostDoc = (typeof activeDocument !== "undefined" && activeDocument) || (typeof document !== "undefined" ? document : null);

  if (rawTarget === "open-lit-note" || rawTarget === "lit-note") {
    const noteFile = findVaultLiteratureNoteByZoteroRef(app, p);
    if (noteFile && typeof app.workspace.getLeaf === "function") {
      await app.workspace.getLeaf("tab").openFile(noteFile);
      showWindowAwareNotice(hostDoc, "Opened Literature Note: " + noteFile.basename, 2800);
      return true;
    }
    const tzs = plugins["taxonomy-zotero-sync"];
    if (tzs) {
      if (rawKey && tzs.browserState) {
        const scope = rawLibId && rawLibId !== "0" && rawLibId !== "1" ? "groups/" + rawLibId : "users/0";
        tzs.browserState.selectedItemId = scope + ":" + rawKey;
      }
      if (typeof tzs.openCommandCenter === "function") await tzs.openCommandCenter("sync");
      if (typeof tzs.refreshWorkspaceViews === "function") tzs.refreshWorkspaceViews();
      if (typeof tzs.refreshInspectorViews === "function") tzs.refreshInspectorViews();
      showWindowAwareNotice(hostDoc, "No vault Literature Note found yet — opened item in Zotero Desk.", 3200);
      return true;
    }
    showWindowAwareNotice(hostDoc, "No vault Literature Note found for " + (rawCite ? "@" + rawCite : rawKey || "item") + ".", 3200);
    return false;
  }

  if (rawTarget === "yaml-schema" || rawTarget === "frontmatter-map" || rawTarget === "yaml") {
    openFrontmatterSchemaModal(app, { targetDoc: hostDoc });
    return true;
  }

  if (rawTarget === "suite-doctor" || rawTarget === "doctor") {
    openSuiteDoctorOrFallback(app, { targetDoc: hostDoc });
    return true;
  }

  if (rawTarget === "package-builder" || rawTarget === "share-kit" || rawTarget === "share-studio") {
    const tpt = plugins["taxonomy-pdf-triage"];
    const wantCart = String(p.mode || "").toLowerCase() === "cart";
    if (!wantCart && tpt && typeof tpt.activateCommandCenterView === "function") {
      await tpt.activateCommandCenterView("package-builder", p.recipe ? { recipeId: String(p.recipe) } : null);
    } else {
      openCaptureCartDrawer(app, { compartment: "share", targetDoc: hostDoc });
    }
    return true;
  }

  if (rawTarget === "study-chronicle" || rawTarget === "chronicle") {
    const tpt = plugins["taxonomy-pdf-triage"];
    if (tpt && typeof tpt.activateCommandCenterView === "function") {
      await tpt.activateCommandCenterView("chronicle");
    } else {
      openPipelineGuideModal(app, "l2", null, "chronicle");
    }
    return true;
  }

  if (rawTarget === "pipeline-guide" || rawTarget === "guide") {
    openPipelineGuideModal(app, String(p.stageId || "l0"), null, String(p.page || "overview"));
    return true;
  }

  if (
    (rawTarget === "library-sentinel" ||
      rawTarget === "literature-discovery" ||
      rawTarget === "living-frontier" ||
      rawTarget === "frontier" ||
      rawTarget === "citation-chaser" ||
      rawTarget === "chaser") &&
    plugins["taxonomy-zotero-sync"]
  ) {
    const tzs = plugins["taxonomy-zotero-sync"];
    const wsTab =
      rawTarget === "citation-chaser" || rawTarget === "chaser" || tabHint === "chaser"
        ? "chaser"
        : rawTarget === "living-frontier" ||
            rawTarget === "frontier" ||
            rawTarget === "literature-discovery" ||
            tabHint === "frontier" ||
            tabHint === "openalex" ||
            tabHint === "discovery"
          ? "openalex"
          : tabHint || undefined;
    if (rawKey && tzs.browserState) {
      const scope = rawLibId && rawLibId !== "0" && rawLibId !== "1" ? "groups/" + rawLibId : "users/0";
      tzs.browserState.selectedItemId = scope + ":" + rawKey;
    }
    if (typeof tzs.openSentinelWorkspace === "function") {
      await tzs.openSentinelWorkspace(wsTab);
    } else if (typeof tzs.openSentinelSidebar === "function" && rawTarget === "library-sentinel") {
      await tzs.openSentinelSidebar();
    } else if (typeof tzs.openCommandCenter === "function") {
      await tzs.openCommandCenter("frontier", wsTab === "chaser" ? "chaser" : "frontier");
    }
    return true;
  }

  if (rawTarget === "zotero-desk" && plugins["taxonomy-zotero-sync"]) {
    const tzs = plugins["taxonomy-zotero-sync"];
    if (rawKey && tzs.browserState) {
      const scope = rawLibId && rawLibId !== "0" && rawLibId !== "1" ? "groups/" + rawLibId : "users/0";
      tzs.browserState.selectedItemId = scope + ":" + rawKey;
    }
    if (typeof tzs.openCommandCenter === "function") {
      await tzs.openCommandCenter(tabHint || "sync");
    }
    if (rawKey) {
      if (typeof tzs.refreshWorkspaceViews === "function") tzs.refreshWorkspaceViews();
      if (typeof tzs.refreshInspectorViews === "function") tzs.refreshInspectorViews();
    }
    return true;
  }

  if (rawTarget === "qualitative-studio") {
    const qs = plugins["qualitative-studio"];
    if (qs && typeof qs.activateView === "function") {
      await qs.activateView(tabHint || undefined);
      if (rawCite) {
        showWindowAwareNotice(hostDoc, "Qualitative Studio ready · @" + rawCite, 2600);
      }
      return true;
    }
    openStudioGuideModal(app, "qualitative-studio", null);
    return true;
  }

  if (rawTarget === "evidence-loom") {
    const el = plugins["evidence-loom"];
    if (el && typeof el.activateView === "function") {
      await el.activateView();
      if (rawCite) {
        showWindowAwareNotice(hostDoc, "Evidence Loom ready · @" + rawCite, 2600);
      }
      return true;
    }
    openStudioGuideModal(app, "evidence-loom", null);
    return true;
  }

  const aliasId = rawTarget === "taxonomy-triage" ? "taxonomy-triage-studio" : rawTarget;
  const specs = getSuiteOrbPipelineSpecs();
  const matched = specs.find((s) => s.id === aliasId);
  if (matched) {
    if (rawTarget === "command-center" && tabHint && plugins["taxonomy-pdf-triage"] && typeof plugins["taxonomy-pdf-triage"].activateCommandCenterView === "function") {
      await plugins["taxonomy-pdf-triage"].activateCommandCenterView(tabHint);
      return true;
    }
    launchSuiteOrbPipelineSpec(app, matched, null, null);
    return true;
  }

  return false;
}

function ensureSuiteObsidianProtocolBridge(app) {
  if (!app || !app.plugins || !app.plugins.plugins) return false;
  app.__aaProtocolRouterDispatch = (params) => {
    void handleSuiteObsidianProtocolAction(app, params);
  };
  const plugins = app.plugins.plugins;
  const curOwner = app.__aaProtocolRouterOwnerId;
  if (curOwner && plugins[curOwner] && Number(app.__aaProtocolRouterVer || 0) >= RIBBON_CONSOLIDATOR_VERSION) {
    return true;
  }
  for (let i = 0; i < APORIA_PROTOCOL_OWNER_PLUGIN_IDS.length; i++) {
    const pid = APORIA_PROTOCOL_OWNER_PLUGIN_IDS[i];
    const inst = plugins[pid];
    if (!inst || typeof inst.registerObsidianProtocolHandler !== "function") continue;
    try {
      inst.registerObsidianProtocolHandler("aporia-atelier", (params) => {
        if (typeof app.__aaProtocolRouterDispatch === "function") {
          app.__aaProtocolRouterDispatch(params);
        }
      });
      app.__aaProtocolRouterOwnerId = pid;
      app.__aaProtocolRouterVer = RIBBON_CONSOLIDATOR_VERSION;
      if (typeof inst.register === "function") {
        inst.register(() => {
          if (app.__aaProtocolRouterOwnerId === pid) {
            delete app.__aaProtocolRouterOwnerId;
            setTimeout(() => {
              try { ensureSuiteObsidianProtocolBridge(app); } catch (_) {}
            }, 25);
          }
        });
      }
      return true;
    } catch (_) {}
  }
  return false;
}

function ensureSuiteRibbonConsolidator(app, ownerId) {
  if (!app || !app.workspace) return null;
  const key = String(ownerId || "suite");
  ensureObsidianAtelierCartUnloadOwner(app, key);
  let ctrl = app.__aaSuiteRibbonConsolidator;
  let inheritedOwners = null;
  if (ctrl && !ctrl.disposed) {
    if (Number(ctrl.version || 0) >= RIBBON_CONSOLIDATOR_VERSION) {
      ctrl.owners.add(key);
      ctrl.scheduleSync();
      return ctrl;
    }
    inheritedOwners = Array.from(ctrl.owners || []);
    try {
      ctrl.dispose();
    } catch (_) {
      delete app.__aaSuiteRibbonConsolidator;
    }
  }

  const owners = new Set(inheritedOwners || []);
  owners.add(key);
  const observers = new Map();
  const wsRefs = [];
  let syncTimer = null;
  let syncingDom = false;

  const clearRibbonMutationsInDoc = (doc) => {
    if (!doc || typeof doc.querySelectorAll !== "function") return;
    if (typeof doc.__aaFastTipCleanup === "function") {
      try { doc.__aaFastTipCleanup(); } catch (_) {}
    }
    if (typeof doc.__aaUnifiedOrbsCleanup === "function") {
      try { doc.__aaUnifiedOrbsCleanup(); } catch (_) {}
    }
    if (typeof doc.__aaChartStagesCleanup === "function") {
      try { doc.__aaChartStagesCleanup(); } catch (_) {}
    }
    restoreSharedUnifiedCssInDoc(doc);
    if (typeof doc.__aaCloseRibbonFlyout === "function") {
      try { doc.__aaCloseRibbonFlyout(); } catch (_) {}
    }
    const hiddenEls = doc.querySelectorAll(".aa-ribbon-consolidated-hidden");
    for (let i = 0; i < hiddenEls.length; i++) {
      hiddenEls[i].classList.remove("aa-ribbon-consolidated-hidden");
    }
    const orbs = doc.querySelectorAll(".aa-consolidated-ribbon-btn");
    for (let i = 0; i < orbs.length; i++) {
      const el = orbs[i];
      if (el.parentNode) el.parentNode.removeChild(el);
    }
  };

  const syncRibbonInDoc = (doc) => {
    if (!doc || typeof doc.querySelector !== "function") return;
    const container =
      doc.querySelector(".workspace-ribbon:is(.mod-left, .side-dock-ribbon, .mod-primary) .side-dock-actions") ||
      doc.querySelector(".workspace-ribbon .side-dock-actions") ||
      doc.querySelector(".workspace-ribbon.mod-left");
    if (!container) return;

    if (!observers.has(container) && typeof MutationObserver === "function") {
      const mo = new MutationObserver(() => {
        if (!syncingDom && !ctrl.disposed) scheduleSync();
      });
      try {
        mo.observe(container, { childList: true });
        observers.set(container, mo);
      } catch (_) {}
    }

    const consolidate = isSuiteRibbonConsolidatedActive(app);
    syncingDom = true;
    try {
      const actions = container.querySelectorAll(".side-dock-ribbon-action");
      let matchedNativeCount = 0;
      let firstMatchedEl = null;
      for (let i = 0; i < actions.length; i++) {
        const act = actions[i];
        if (act.classList.contains("aa-consolidated-ribbon-btn")) continue;
        const lbl = String(act.getAttribute("aria-label") || "").trim();
        if (APORIA_NATIVE_RIBBON_LABELS.has(lbl)) {
          matchedNativeCount++;
          if (!firstMatchedEl) firstMatchedEl = act;
          if (consolidate) act.classList.add("aa-ribbon-consolidated-hidden");
          else act.classList.remove("aa-ribbon-consolidated-hidden");
        }
      }

      const prefsNow = (app && app.__aporiaUiPrefs) || normalizeUiPrefs(null);
      const showOrb =
        matchedNativeCount > 0 &&
        (consolidate || countActiveAporiaPlugins(app) >= 2 || prefsNow.ribbonMode === "individual");
      let orbBtn = container.querySelector(".aa-consolidated-ribbon-btn");
      if (!showOrb) {
        if (typeof doc.__aaCloseRibbonFlyout === "function") doc.__aaCloseRibbonFlyout();
        if (orbBtn && orbBtn.parentNode) orbBtn.parentNode.removeChild(orbBtn);
        for (let i = 0; i < actions.length; i++) {
          actions[i].classList.remove("aa-ribbon-consolidated-hidden");
        }
      } else {
        if (!orbBtn) {
          orbBtn = doc.createElement("div");
          orbBtn.className = "clickable-icon side-dock-ribbon-action aa-consolidated-ribbon-btn";
          orbBtn.setAttribute("role", "button");
          orbBtn.setAttribute("tabindex", "0");
          orbBtn.setAttribute("aria-haspopup", "menu");
          orbBtn.setAttribute("aria-expanded", "false");
          orbBtn.setAttribute("data-tooltip-position", "right");
          orbBtn.setAttribute("data-tooltip-delay", "160");
          appendSafeSvg(orbBtn, renderRibbonOrbMonochromeSvg(18));
          orbBtn.addEventListener("click", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            handleAporiaOrbActivation(app, orbBtn, ev, { source: "ribbon" });
          });
          orbBtn.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowRight") {
              ev.preventDefault();
              ev.stopPropagation();
              handleAporiaOrbActivation(app, orbBtn, ev, { source: "ribbon" });
            }
          });
          orbBtn.addEventListener("contextmenu", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            openRibbonOrbContextMenu(app, orbBtn, ev);
          });
          if (firstMatchedEl && firstMatchedEl.parentNode === container) {
            container.insertBefore(orbBtn, firstMatchedEl);
          } else {
            container.appendChild(orbBtn);
          }
        }
        orbBtn.classList.toggle("is-individual-shown", !consolidate);
        orbBtn.setAttribute("aria-label", APORIA_RIBBON_ORB_TIP);
      }
    } finally {
      syncingDom = false;
    }
  };

  const syncAll = () => {
    if (ctrl.disposed) return;
    ensureSuiteObsidianProtocolBridge(app);
    for (const [el, mo] of Array.from(observers.entries())) {
      if (!el || el.isConnected === false) {
        try { mo.disconnect(); } catch (_) {}
        observers.delete(el);
      }
    }
    const docs = collectWorkspaceOpenDocs(app, null);
    for (let i = 0; i < docs.length; i++) {
      dedupeSharedUnifiedCssInDoc(docs[i]);
      bindFastSuiteTooltipsInDoc(docs[i]);
      bindUnifiedAporiaOrbsInDoc(docs[i], app);
      bindUniversalChartStagesInDoc(docs[i], app);
      syncCollapsedSidebarsInDoc(docs[i]);
      syncRibbonInDoc(docs[i]);
    }
  };

  const scheduleSync = () => {
    if (ctrl.disposed || syncTimer) return;
    syncTimer = setTimeout(() => {
      syncTimer = null;
      syncAll();
    }, 24);
  };

  const dispose = () => {
    if (ctrl.disposed) return;
    ctrl.disposed = true;
    if (syncTimer) {
      clearTimeout(syncTimer);
      syncTimer = null;
    }
    for (const mo of observers.values()) {
      try { mo.disconnect(); } catch (_) {}
    }
    observers.clear();
    if (app.workspace && typeof app.workspace.offref === "function") {
      while (wsRefs.length) {
        try { app.workspace.offref(wsRefs.pop()); } catch (_) {}
      }
    }
    const docs = collectWorkspaceOpenDocs(app, null);
    for (let i = 0; i < docs.length; i++) {
      clearRibbonMutationsInDoc(docs[i]);
    }
    if (app.__aaSuiteRibbonConsolidator === ctrl) {
      delete app.__aaSuiteRibbonConsolidator;
    }
  };

  ctrl = {
    version: RIBBON_CONSOLIDATOR_VERSION,
    owners,
    disposed: false,
    syncAll,
    scheduleSync,
    dispose,
  };
  app.__aaSuiteRibbonConsolidator = ctrl;

  if (typeof app.workspace.on === "function") {
    try { wsRefs.push(app.workspace.on("layout-change", scheduleSync)); } catch (_) {}
    try { wsRefs.push(app.workspace.on("window-open", scheduleSync)); } catch (_) {}
    try { wsRefs.push(app.workspace.on("css-change", scheduleSync)); } catch (_) {}
  }
  if (typeof app.workspace.onLayoutReady === "function") {
    try { app.workspace.onLayoutReady(scheduleSync); } catch (_) {}
  }
  void ensureAporiaUiPrefsLoaded(app).then(() => scheduleSync());
  scheduleSync();
  return ctrl;
}

function teardownSuiteRibbonConsolidator(app, ownerId) {
  if (!app || !app.__aaSuiteRibbonConsolidator) return false;
  const ctrl = app.__aaSuiteRibbonConsolidator;
  const key = String(ownerId || "suite");
  ctrl.owners.delete(key);
  if (app.__aaAtelierCartUnloadOwner === key) {
    if (ctrl.owners.size === 0) {
      void flushPersistObsidianAtelierCart(app, { isUnload: true, ownerId: key });
      delete app.__aaAtelierCartUnloadOwner;
    } else {
      const nextOwner = Array.from(ctrl.owners)[0];
      app.__aaAtelierCartUnloadOwner = nextOwner || "suite";
    }
  }
  if (ctrl.owners.size === 0) {
    ctrl.dispose();
    return true;
  }
  ctrl.scheduleSync();
  return false;
}

class AporiaFrontmatterSchemaModal extends Modal {
  constructor(app, opts) {
    super(app);
    this.opts = opts && typeof opts === "object" ? opts : {};
    const cur = pipeCore && typeof pipeCore.getActiveFrontmatterPropertyMap === "function"
      ? pipeCore.getActiveFrontmatterPropertyMap()
      : { preset: "clean", keys: {} };
    this.draftKeys = Object.assign({}, cur.keys || {});
    this.scopeFolder = "";
    this.dryRunResult = null;
  }

  async onOpen() {
    this.modalEl.addClass("aa-pipe-modal");
    this.modalEl.addClass("aa-fm-modal");
    const loaded = await ensureFrontmatterPropertyMapLoaded(this.app);
    if (loaded && loaded.keys) {
      this.draftKeys = Object.assign({}, loaded.keys);
    }
    this._cssChangeRef =
      this.app && this.app.workspace && typeof this.app.workspace.on === "function"
        ? this.app.workspace.on("css-change", () => {
            if (this.contentEl && this.contentEl.isConnected) this.render();
          })
        : null;
    this.render();
  }

  getNormalizedDraft() {
    return pipeCore && typeof pipeCore.normalizeFrontmatterPropertyMap === "function"
      ? pipeCore.normalizeFrontmatterPropertyMap({ keys: this.draftKeys })
      : { schema: "aa-frontmatter-map-v1", preset: "clean", keys: Object.assign({}, this.draftKeys) };
  }

  applyPreset(presetId) {
    if (!pipeCore || typeof pipeCore.buildFrontmatterPresetMap !== "function") return;
    this.draftKeys = Object.assign({}, pipeCore.buildFrontmatterPresetMap(presetId));
    this.dryRunResult = null;
    this.render();
  }

  async runDryRunVaultPreview() {
    if (!this.app || !this.app.vault || typeof this.app.vault.getMarkdownFiles !== "function") return;
    if (!pipeCore || typeof pipeCore.migrateMarkdownFrontmatterKeys !== "function") return;
    const norm = this.getNormalizedDraft();
    const prefix = String(this.scopeFolder || "").trim().replace(/^\/+|\/+$/g, "");
    const files = this.app.vault.getMarkdownFiles();
    const matches = [];
    let totalRenames = 0;

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f || !f.path) continue;
      if (isBlockedIrbFile(f.path)) continue;
      if (/\.excalidraw\.md$/i.test(f.path)) continue;
      if (prefix && f.path !== prefix && !f.path.startsWith(prefix + "/")) continue;
      try {
        const txt = await this.app.vault.cachedRead(f);
        const mig = pipeCore.migrateMarkdownFrontmatterKeys(txt, norm);
        if (mig.changed && mig.renames.length > 0) {
          totalRenames += mig.renames.length;
          matches.push({ file: f, path: f.path, renames: mig.renames });
        }
      } catch (_) {}
    }

    this.dryRunResult = {
      scannedCount: files.length,
      changedFiles: matches,
      totalRenames,
      targetNorm: norm,
    };
    this.render();
  }

  async applyVaultKeyMigration() {
    const dr = this.dryRunResult;
    if (!dr || !Array.isArray(dr.changedFiles) || !dr.changedFiles.length) return;
    if (!this.app || !this.app.vault || typeof this.app.vault.process !== "function") return;
    const norm = this.getNormalizedDraft();
    await saveFrontmatterPropertyMapToVault(this.app, norm);
    let appliedNotes = 0;
    for (let i = 0; i < dr.changedFiles.length; i++) {
      const item = dr.changedFiles[i];
      if (!item || !item.file) continue;
      try {
        await this.app.vault.process(item.file, (cur) => {
          const res = pipeCore.migrateMarkdownFrontmatterKeys(cur, norm);
          return res.changed ? res.markdown : cur;
        });
        appliedNotes++;
      } catch (_) {}
    }
    this.dryRunResult = null;
    showWindowAwareNotice(
      getDoc(this.modalEl),
      "Saved YAML Property Map and updated frontmatter keys across " + appliedNotes + " note(s).",
      4200
    );
    this.render();
  }

  render() {
    const box = this.contentEl;
    box.empty();
    const theme = getTheme(box);
    const norm = this.getNormalizedDraft();
    const fields = (pipeCore && Array.isArray(pipeCore.APORIA_FRONTMATTER_FIELDS))
      ? pipeCore.APORIA_FRONTMATTER_FIELDS
      : [];

    const uhead = renderUnifiedHeader(box, this.app, {
      variant: "modal",
      extraClass: "aa-pipe-head aa-fm-head",
      tone: "constellation",
      stageId: "l3",
      microCode: "YAML",
      microLabel: "SCHEMA",
      bentoSvg: renderYamlSchemaBentoSVG(theme),
      title: "YAML PROPERTY MAP",
      subtitle: "Customize the YAML frontmatter keys Aporia Atelier writes — while permanently dual-reading clean & legacy aliases.",
    });
    const brandPair = uhead.rightEl;
    appendBetaBadge(brandPair, this.app, {
      sourcePluginId: this.opts.sourcePluginId || "taxonomy-pdf-triage",
      sourcePluginName: this.opts.sourcePluginName || "YAML Property Map",
    });
    appendSuiteDoctorButton(brandPair, this.app, {
      compact: true,
      sourcePluginId: this.opts.sourcePluginId || "taxonomy-pdf-triage",
      sourcePluginName: this.opts.sourcePluginName || "YAML Property Map",
    });
    const helpBtn = brandPair.createEl("button", {
      type: "button",
      cls: "aa-guide-icon-btn is-compact is-in-modal",
      attr: {
        "aria-label": "Open Research Pipeline Guide (L0 → L5)",
        "data-tooltip-position": "bottom",
      },
    });
    mountGuideQuestionIcon(helpBtn, 13);
    helpBtn.addEventListener("click", () => openPipelineGuideModal(this.app, "l2", helpBtn));
    const brandOrb = brandPair.createEl("button", {
      type: "button",
      cls: "aa-pipe-orb-btn aa-pipe-orb-seal",
      attr: {
        "aria-label": APORIA_UNIFIED_ORB_TIP,
        "data-tooltip-position": "bottom",
        "data-tooltip-delay": "160",
      },
    });
    appendSafeSvg(brandOrb, renderAporiaEmblemSvg(theme, 24));

    const presetBar = box.createDiv({ cls: "aa-edge-track aa-fm-preset-bar" });
    const presetRow = presetBar.createDiv({ cls: "aa-fm-preset-row" });
    presetRow.createSpan({ cls: "aa-fm-kicker", text: "SCHEMA PRESETS" });

    const presets = [
      { id: "clean", label: "Clean Readable (Default)", tip: "Plain English keys: reading_tier, thesis, cluster, audit_status" },
      { id: "namespaced", label: "Namespaced (aporia_*)", tip: "Alphabetically grouped under aporia_* in Obsidian Properties" },
      { id: "legacy", label: "Legacy (tpt_* / tct_*)", tip: "Pre-launch internal prefixes (tpt_reading_tier, tct_cluster, tct_audit)" },
    ];
    const pillWrap = presetRow.createDiv({ cls: "aa-fm-preset-pills" });
    for (let i = 0; i < presets.length; i++) {
      const p = presets[i];
      const pBtn = pillWrap.createEl("button", {
        type: "button",
        cls: "aa-fm-preset-pill" + (norm.preset === p.id ? " is-active" : ""),
        text: p.label,
      });
      pBtn.setAttribute("aria-label", p.tip);
      pBtn.setAttribute("data-tooltip-position", "bottom");
      pBtn.addEventListener("click", () => this.applyPreset(p.id));
    }

    const utilBtns = presetRow.createDiv({ cls: "aa-fm-preset-utils" });
    const copyJsonBtn = utilBtns.createEl("button", {
      type: "button",
      cls: "aa-pipe-nav-btn aa-fm-util-btn",
      text: "Copy JSON",
    });
    copyJsonBtn.setAttribute("aria-label", "Copy .obsidian/aporia-frontmatter-map.json to clipboard");
    copyJsonBtn.addEventListener("click", () => {
      void copyTextInHostWindow(copyJsonBtn, JSON.stringify(this.getNormalizedDraft(), null, 2)).then((ok) => {
        showWindowAwareNotice(getDoc(copyJsonBtn), ok ? "Copied YAML Property Map JSON to clipboard." : "Clipboard unavailable.");
      });
    });

    presetBar.createDiv({
      cls: "aa-fm-assurance",
      text: "Zero lock-in guarantee: every reader across L0 → L5 automatically checks your custom key first, then clean defaults, aporia_*, and legacy tpt_*/tct_* aliases.",
    });

    const gridScroll = box.createDiv({ cls: "aa-fm-grid-scroll" });
    const stageGroups = [
      { code: "L0", title: "L0 · Bibliographic Identity Keys", filter: (f) => f.stage === "L0" },
      { code: "L2", title: "L2 · Taxonomy Triage & Research Radar", filter: (f) => f.stage === "L2" },
      { code: "L3", title: "L3 · Constellation & Synthesis Matrix (.base)", filter: (f) => f.stage === "L3" },
      { code: "L4", title: "L4 · Citation Provenance Stamps", filter: (f) => f.stage === "L4" },
    ];

    for (let gIdx = 0; gIdx < stageGroups.length; gIdx++) {
      const grp = stageGroups[gIdx];
      const grpFields = fields.filter(grp.filter);
      if (!grpFields.length) continue;
      const sec = gridScroll.createDiv({ cls: "aa-fm-group-card", attr: { "data-fm-stage": grp.code.toLowerCase() } });
      sec.createDiv({ cls: "aa-fm-group-head", text: grp.title });
      const rowsEl = sec.createDiv({ cls: "aa-fm-rows" });

      for (let fIdx = 0; fIdx < grpFields.length; fIdx++) {
        const f = grpFields[fIdx];
        const row = rowsEl.createDiv({ cls: "aa-fm-row" });
        const metaCol = row.createDiv({ cls: "aa-fm-row-meta" });
        const titleLine = metaCol.createDiv({ cls: "aa-fm-row-title-line" });
        titleLine.createSpan({ cls: "aa-fm-stage-chip is-" + f.stage.toLowerCase(), text: f.stage });
        titleLine.createSpan({ cls: "aa-fm-field-label", text: f.label });
        metaCol.createDiv({ cls: "aa-fm-field-desc", text: f.desc });

        const ctrlCol = row.createDiv({ cls: "aa-fm-row-ctrl" });
        const inp = ctrlCol.createEl("input", {
          type: "text",
          cls: "aa-fm-key-input",
          attr: {
            spellcheck: "false",
            "aria-label": f.label + " YAML frontmatter key",
            "data-fm-field": f.id,
          },
        });
        inp.value = norm.keys[f.id] || f.defaultKey;

        const aliasList = pipeCore && typeof pipeCore.listFrontmatterCandidateKeys === "function"
          ? pipeCore.listFrontmatterCandidateKeys(f.id, norm).filter((k) => k !== inp.value)
          : [];
        const aliasEl = ctrlCol.createDiv({
          cls: "aa-fm-aliases",
          text: aliasList.length ? "Also reads: " + aliasList.slice(0, 3).join(", ") : "Direct key",
        });

        inp.addEventListener("change", () => {
          const clean = pipeCore && typeof pipeCore.sanitizeFrontmatterPropertyKey === "function"
            ? pipeCore.sanitizeFrontmatterPropertyKey(inp.value, f.defaultKey)
            : inp.value.trim() || f.defaultKey;
          this.draftKeys[f.id] = clean;
          this.dryRunResult = null;
          const updatedNorm = this.getNormalizedDraft();
          inp.value = updatedNorm.keys[f.id] || clean;
          const nextAliases = pipeCore && typeof pipeCore.listFrontmatterCandidateKeys === "function"
            ? pipeCore.listFrontmatterCandidateKeys(f.id, updatedNorm).filter((k) => k !== inp.value)
            : [];
          aliasEl.textContent = nextAliases.length ? "Also reads: " + nextAliases.slice(0, 3).join(", ") : "Direct key";
        });
      }
    }

    const migDeck = box.createDiv({ cls: "aa-edge-track is-emerald aa-fm-migrate-deck" });
    const migTop = migDeck.createDiv({ cls: "aa-fm-migrate-top" });
    const migInfo = migTop.createDiv({ cls: "aa-fm-migrate-info" });
    migInfo.createDiv({ cls: "aa-fm-kicker", text: "OPTIONAL VAULT YAML KEY RENAMER (SURGICAL --- FRONTMATTER --- ONLY)" });
    migInfo.createDiv({
      cls: "aa-fm-migrate-sub",
      text: "Preview exact YAML property renames across existing notes before applying. Body prose, sync zones, and Excalidraw canvases are never touched.",
    });

    const migControls = migTop.createDiv({ cls: "aa-fm-migrate-controls" });
    const folderInp = migControls.createEl("input", {
      type: "text",
      cls: "aa-fm-folder-input",
      placeholder: "All folders (or e.g. _Literature_Notes)",
      attr: { "aria-label": "Optional folder filter for dry-run YAML rename", spellcheck: "false" },
    });
    folderInp.value = this.scopeFolder;
    folderInp.addEventListener("input", () => {
      this.scopeFolder = folderInp.value;
      this.dryRunResult = null;
    });

    const previewBtn = migControls.createEl("button", {
      type: "button",
      cls: "aa-pipe-nav-btn is-accent aa-fm-preview-btn",
      text: "Preview Key Rename",
    });
    previewBtn.addEventListener("click", () => {
      void this.runDryRunVaultPreview();
    });

    if (this.dryRunResult) {
      const dr = this.dryRunResult;
      const resBox = migDeck.createDiv({ cls: "aa-fm-dryrun-box" });
      if (dr.changedFiles.length === 0) {
        resBox.createDiv({
          cls: "aa-fm-dryrun-summary is-clean",
          text: "Dry-run complete across " + dr.scannedCount + " Markdown note(s): 0 notes need YAML key renaming for this property map.",
        });
      } else {
        const sumRow = resBox.createDiv({ cls: "aa-fm-dryrun-head" });
        sumRow.createSpan({
          cls: "aa-fm-dryrun-summary",
          text: "Dry-run preview: " + dr.changedFiles.length + " note(s) (" + dr.totalRenames + " YAML key" + (dr.totalRenames === 1 ? "" : "s") + ") ready to rename.",
        });
        const applyBtn = sumRow.createEl("button", {
          type: "button",
          cls: "aa-pipe-nav-btn mod-cta aa-fm-apply-mig-btn",
          text: "Apply to " + dr.changedFiles.length + " Note" + (dr.changedFiles.length === 1 ? "" : "s"),
        });
        applyBtn.addEventListener("click", () => {
          void this.applyVaultKeyMigration();
        });

        const sampleList = resBox.createDiv({ cls: "aa-fm-diff-list" });
        const sampleSlice = dr.changedFiles.slice(0, 8);
        for (let i = 0; i < sampleSlice.length; i++) {
          const item = sampleSlice[i];
          const chip = sampleList.createDiv({ cls: "aa-fm-diff-row" });
          chip.createSpan({ cls: "aa-fm-diff-path", text: item.path });
          const pairs = item.renames.map((r) => r.fromKey + " → " + r.toKey).join(", ");
          chip.createSpan({ cls: "aa-fm-diff-keys", text: pairs });
        }
      }
    }

    const footer = box.createDiv({ cls: "aa-pipe-footer aa-fm-footer" });
    footer.createSpan({
      cls: "aa-fm-footer-status",
      text: "Preset: " + norm.preset.toUpperCase() + " · Stored per-vault in .obsidian/aporia-frontmatter-map.json",
    });
    footer.createDiv({ cls: "aa-pipe-footer-spacer" });

    const cancelBtn = footer.createEl("button", {
      type: "button",
      cls: "aa-pipe-nav-btn",
      text: "Cancel",
    });
    cancelBtn.addEventListener("click", () => this.close());

    const saveBtn = footer.createEl("button", {
      type: "button",
      cls: "aa-pipe-nav-btn mod-cta aa-fm-save-btn",
      text: "Save Property Map",
    });
    saveBtn.addEventListener("click", async () => {
      const saved = await saveFrontmatterPropertyMapToVault(this.app, this.getNormalizedDraft());
      showWindowAwareNotice(
        getDoc(this.modalEl),
        "Saved YAML Frontmatter Property Map (" + saved.preset + ").",
        3200
      );
      this.close();
    });
  }

  onClose() {
    if (this._cssChangeRef && this.app && this.app.workspace && typeof this.app.workspace.offref === "function") {
      try { this.app.workspace.offref(this._cssChangeRef); } catch (_) {}
    }
    this._cssChangeRef = null;
    this.contentEl.empty();
  }
}

const APORIA_CHART_STAGE_SELECTOR = [
  ".qs-svg-wrap:not(.qs-waveform-host)",
  ".tpt-cc-svg-stage",
  ".tpt-svg-stage",
  ".tpt-prisma-box",
  ".tpt-radar-svg-wrap",
  ".el-gauge-svg-wrap",
  "[data-aa-chart-stage]",
].join(", ");

function sanitizeChartBaseName(raw) {
  return (
    String(raw || "analytical-chart")
      .replace(/\.(svg|png)$/i, "")
      .replace(/[\\/:*?"<>|#]+/g, "-")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 92) || "analytical-chart"
  );
}

function measureChartSvgBox(svgElOrMarkup) {
  let vbAttr = "";
  let wAttr = 0;
  let hAttr = 0;
  if (typeof svgElOrMarkup === "string") {
    const m = /viewBox=["']\s*([-\d.]+)[,\s]+([-\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)\s*["']/i.exec(svgElOrMarkup);
    if (m) {
      return { width: Math.max(1, Number(m[3]) || 800), height: Math.max(1, Number(m[4]) || 480) };
    }
    const mw = /\bwidth=["']([\d.]+)/i.exec(svgElOrMarkup);
    const mh = /\bheight=["']([\d.]+)/i.exec(svgElOrMarkup);
    return {
      width: Math.max(1, (mw && Number(mw[1])) || 800),
      height: Math.max(1, (mh && Number(mh[1])) || 480),
    };
  }
  if (svgElOrMarkup && typeof svgElOrMarkup.getAttribute === "function") {
    vbAttr = String(svgElOrMarkup.getAttribute("viewBox") || "");
    const parts = vbAttr.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && parts[2] > 0 && Number.isFinite(parts[3]) && parts[3] > 0) {
      return { width: parts[2], height: parts[3] };
    }
    wAttr = Number(svgElOrMarkup.getAttribute("width")) || 0;
    hAttr = Number(svgElOrMarkup.getAttribute("height")) || 0;
  }
  return { width: wAttr > 0 ? wAttr : 800, height: hAttr > 0 ? hAttr : 480 };
}

function isEligibleAnalyticalChartSvg(svgEl) {
  if (!svgEl || typeof svgEl.getAttribute !== "function") return false;
  if (svgEl.getAttribute("data-aa-no-chart-hud") === "true") return false;
  const dims = measureChartSvgBox(svgEl);
  return dims.width >= 180 && dims.height >= 75;
}

function serializeLiveChartSvg(svgEl, hostWin) {
  if (!svgEl) return "";
  try {
    const clone = svgEl.cloneNode(true);
    if (clone && clone.style) {
      clone.style.transform = "";
      clone.style.transformOrigin = "";
    }
    if (!clone.getAttribute("xmlns")) {
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    }
    const dims = measureChartSvgBox(clone);
    if (!clone.getAttribute("width")) clone.setAttribute("width", String(Math.round(dims.width)));
    if (!clone.getAttribute("height")) clone.setAttribute("height", String(Math.round(dims.height)));
    const Ser = (hostWin && hostWin.XMLSerializer) || XMLSerializer;
    let raw = new Ser().serializeToString(clone);
    if (!/\bxmlns=/.test(raw)) {
      raw = raw.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    return raw;
  } catch (_) {
    return "";
  }
}

function inferChartStageMetadata(stageEl, svgEl) {
  const explicit = (stageEl && stageEl.__aaChartMeta && typeof stageEl.__aaChartMeta === "object")
    ? stageEl.__aaChartMeta
    : {};
  const ctxStage = resolveOrbContextualStage(stageEl);
  let inferredTitle = explicit.title || "";
  if (!inferredTitle && svgEl && typeof svgEl.getAttribute === "function") {
    inferredTitle = String(svgEl.getAttribute("aria-label") || "").trim();
  }
  if (!inferredTitle && stageEl && typeof stageEl.closest === "function") {
    const card = stageEl.closest(".qs-analytics-card, .tpt-cc-card, .tpt-radar-card, .el-card, .aa-uhead-host-card");
    if (card && typeof card.querySelector === "function") {
      const hd = card.querySelector(".qs-card-title, .tpt-cc-chart-title, .tpt-radar-kicker, h3, h4");
      if (hd && hd.textContent) inferredTitle = String(hd.textContent).trim();
    }
  }
  const title = inferredTitle || "Analytical Chart";
  return {
    title,
    fileNameBase: sanitizeChartBaseName(explicit.fileNameBase || title),
    stageId: explicit.stageId || ctxStage.stageId || "l2",
    collection: explicit.collection || ctxStage.pluginName || "Aporia Atelier",
    getSvgForTheme: typeof explicit.getSvgForTheme === "function" ? explicit.getSvgForTheme : null,
    svgMarkup: typeof explicit.svgMarkup === "string" ? explicit.svgMarkup : "",
  };
}

function rasterizeSvgMarkupToPngBlob(doc, svgMarkup, scaleFactor, surfaceBg) {
  return new Promise((resolve, reject) => {
    try {
      const win = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);
      if (!doc || !win || !svgMarkup) {
        reject(new Error("Missing document context for PNG rasterization"));
        return;
      }
      const dims = measureChartSvgBox(svgMarkup);
      const ratio = Math.max(1, Math.min(3, Number(scaleFactor) || 2));
      const maxPx = 4096;
      const clampScale = Math.min(ratio, maxPx / Math.max(1, dims.width), maxPx / Math.max(1, dims.height));
      const outW = Math.max(64, Math.round(dims.width * clampScale));
      const outH = Math.max(48, Math.round(dims.height * clampScale));
      const ensuredSvg = /\bxmlns=/.test(svgMarkup)
        ? svgMarkup
        : svgMarkup.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
      const UrlCtor = win.URL || URL;
      const BlobCtor = win.Blob || Blob;
      const ImgCtor = win.Image || Image;
      const svgBlob = new BlobCtor([ensuredSvg], { type: "image/svg+xml;charset=utf-8" });
      const blobUrl = UrlCtor.createObjectURL(svgBlob);
      const img = new ImgCtor();
      img.onload = () => {
        try {
          UrlCtor.revokeObjectURL(blobUrl);
          const canvas = doc.createElement("canvas");
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("2D canvas context unavailable"));
            return;
          }
          if (surfaceBg) {
            ctx.fillStyle = surfaceBg;
            ctx.fillRect(0, 0, outW, outH);
          }
          ctx.drawImage(img, 0, 0, outW, outH);
          canvas.toBlob((pngBlob) => {
            if (pngBlob) resolve(pngBlob);
            else reject(new Error("PNG blob encoding returned empty result"));
          }, "image/png");
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => {
        try { UrlCtor.revokeObjectURL(blobUrl); } catch (_) {}
        reject(new Error("SVG image decode failed"));
      };
      img.src = blobUrl;
    } catch (err) {
      reject(err);
    }
  });
}

async function downloadObsidianChartSvg(app, doc, rawSvg, fileNameBase) {
  const d = (doc && doc.body) ? doc : (typeof document !== "undefined" ? document : null);
  if (!d || !rawSvg) return false;
  const irb = await loadObsidianIrbShieldFailClosed(app);
  if (irb.corruptError) {
    showWindowAwareNotice(d, "⛔ Fail-Closed IRB Shield Block: " + irb.corruptError);
    return false;
  }
  const cleanSvg = scrubObsidianShareTextWithIrb(rawSvg, irb);
  const cleanFn = sanitizeChartBaseName(scrubObsidianShareTextWithIrb(fileNameBase, irb)) + ".svg";
  const win = d.defaultView || (typeof window !== "undefined" ? window : null);
  const UrlCtor = (win && win.URL) || URL;
  const BlobCtor = (win && win.Blob) || Blob;
  const blob = new BlobCtor([cleanSvg], { type: "image/svg+xml;charset=utf-8" });
  const url = UrlCtor.createObjectURL(blob);
  const a = d.createElement("a");
  a.href = url;
  a.download = cleanFn;
  d.body.appendChild(a);
  a.click();
  d.body.removeChild(a);
  setTimeout(() => {
    try { UrlCtor.revokeObjectURL(url); } catch (_) {}
  }, 1600);
  showWindowAwareNotice(d, "💾 Exported vector chart: " + cleanFn, 2800);
  return true;
}

async function stageObsidianChartToShareKit(app, doc, rawSvg, meta) {
  const d = (doc && doc.body) ? doc : (typeof document !== "undefined" ? document : null);
  if (!rawSvg) return false;
  const base = sanitizeChartBaseName((meta && meta.fileNameBase) || (meta && meta.title) || "chart");
  const res = await stageUniversalShareKitAssets(
    app,
    [
      {
        id: "chart::" + String((meta && meta.stageId) || "l2") + "::" + base,
        title: (meta && meta.title) || base,
        fileName: base + ".svg",
        ext: ".svg",
        stageId: (meta && meta.stageId) || "l2",
        collection: (meta && meta.collection) || "Analytics",
        content: rawSvg,
      },
    ],
    { sourceDoc: d }
  );
  return Boolean(res && res.ok);
}

function openAporiaChartLightbox(app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const d =
    (o.targetDoc && o.targetDoc.body ? o.targetDoc : null) ||
    (o.sourceEl && o.sourceEl.ownerDocument && o.sourceEl.ownerDocument.body ? o.sourceEl.ownerDocument : null) ||
    (typeof document !== "undefined" ? document : null);
  if (!d || !d.body) return null;
  const win = d.defaultView || (typeof window !== "undefined" ? window : null);

  const existing = d.querySelector(".aa-chart-lightbox-backdrop");
  if (existing) {
    if (typeof existing.__aaCloseChartLightbox === "function") existing.__aaCloseChartLightbox();
    else if (existing.parentNode) existing.parentNode.removeChild(existing);
  }

  let surfaceTheme = d.body.classList && d.body.classList.contains("theme-light") ? "light" : "dark";
  const resolveSvgMarkup = (th) => {
    if (typeof o.getSvgForTheme === "function") {
      try {
        const res = o.getSvgForTheme(th, { fullLabels: true, lightbox: true });
        if (typeof res === "string" && /<svg[\s>]/i.test(res)) return res;
        if (res && typeof res.svg === "string" && /<svg[\s>]/i.test(res.svg)) return res.svg;
      } catch (_) {}
    }
    if (typeof o.svgMarkup === "string" && /<svg[\s>]/i.test(o.svgMarkup)) return o.svgMarkup;
    if (o.sourceEl) {
      const liveSvg = o.sourceEl.tagName && String(o.sourceEl.tagName).toLowerCase() === "svg"
        ? o.sourceEl
        : (typeof o.sourceEl.querySelector === "function" ? o.sourceEl.querySelector("svg") : null);
      if (liveSvg) return serializeLiveChartSvg(liveSvg, win);
    }
    return "";
  };

  let currentRawSvg = resolveSvgMarkup(surfaceTheme);
  if (!currentRawSvg) return null;

  const meta = {
    title: o.title || "Interactive Chart Lightbox",
    fileNameBase: sanitizeChartBaseName(o.fileNameBase || o.title || "analytical-chart"),
    stageId: o.stageId || "l2",
    collection: o.collection || "Analytics",
  };
  const stageMeta = pipeCore.inferShareKitStageMeta({ stageId: meta.stageId, ext: ".svg" });

  const backdrop = d.body.createDiv({ cls: "aa-cart-lightbox-backdrop aa-chart-lightbox-backdrop" });
  const modal = backdrop.createDiv({ cls: "aa-cart-lightbox-modal aa-chart-lightbox-modal" });
  const head = modal.createDiv({ cls: "aa-cart-lightbox-head aa-chart-lightbox-head" });

  const titleWrap = head.createDiv({ cls: "aa-cart-lightbox-title aa-chart-lightbox-title" });
  titleWrap.createSpan({
    cls: "aa-share-stage-pill",
    text: stageMeta.stageCode,
    attr: { "data-aa-tone": stageMeta.tone },
  });
  titleWrap.createSpan({ cls: "aa-share-lightbox-name", text: meta.title });
  titleWrap.createSpan({
    cls: "aa-chart-lightbox-hint",
    text: "Wheel to zoom · Drag to pan · Esc to close",
  });

  const bar = head.createDiv({ cls: "aa-chart-lightbox-toolbar" });
  const zoomOutBtn = bar.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-clb-btn", text: "−" });
  zoomOutBtn.setAttribute("aria-label", "Zoom out");
  const zoomReadoutBtn = bar.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-clb-btn is-readout", text: "100%" });
  zoomReadoutBtn.setAttribute("aria-label", "Reset zoom and pan to fit");
  const zoomInBtn = bar.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-clb-btn", text: "+" });
  zoomInBtn.setAttribute("aria-label", "Zoom in");
  const fitBtn = bar.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-clb-btn", text: "Fit" });

  bar.createSpan({ cls: "aa-chart-hud-sep" });
  const surfaceBtn = bar.createEl("button", {
    type: "button",
    cls: "aa-cart-mini-btn aa-clb-btn",
    text: surfaceTheme === "light" ? "☀ Paper" : "☾ Slate",
  });
  surfaceBtn.setAttribute("aria-label", "Toggle Lightbox stage backdrop between Slate and Paper");

  bar.createSpan({ cls: "aa-chart-hud-sep" });
  const copySvgBtn = bar.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-clb-btn", text: "📋 Copy .svg" });
  const saveSvgBtn = bar.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-clb-btn", text: "💾 .svg" });
  const savePngBtn = bar.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-clb-btn", text: "🖼️ 2× .png" });
  const shareBtn = bar.createEl("button", { type: "button", cls: "aa-cart-mini-btn aa-clb-btn is-share", text: "🎁 + Share Kit" });
  const closeBtn = bar.createEl("button", { type: "button", cls: "aa-cart-drawer-close", text: "×" });
  closeBtn.setAttribute("aria-label", "Close Chart Lightbox");

  const viewport = modal.createDiv({
    cls: "aa-chart-lightbox-viewport " + (surfaceTheme === "light" ? "is-paper-surface" : "is-slate-surface"),
  });
  const canvasHost = viewport.createDiv({ cls: "aa-chart-lightbox-canvas" });

  let scale = 1;
  let tx = 0;
  let ty = 0;
  const applyTransform = () => {
    canvasHost.style.setProperty("--aa-clb-tx", tx.toFixed(1) + "px");
    canvasHost.style.setProperty("--aa-clb-ty", ty.toFixed(1) + "px");
    canvasHost.style.setProperty("--aa-clb-scale", scale.toFixed(4));
    zoomReadoutBtn.textContent = Math.round(scale * 100) + "%";
  };

  let userAdjustedZoom = false;
  const resetNative100 = () => {
    userAdjustedZoom = true;
    scale = 1;
    tx = 0;
    ty = 0;
    applyTransform();
  };

  const resetFit = () => {
    userAdjustedZoom = false;
    const vpRect = viewport.getBoundingClientRect();
    const svgEl = canvasHost.querySelector("svg");
    const sRect = svgEl ? svgEl.getBoundingClientRect() : null;
    if (vpRect && vpRect.width > 120 && vpRect.height > 120 && sRect && sRect.width > 16 && sRect.height > 16) {
      const baseW = sRect.width / Math.max(0.05, scale);
      const baseH = sRect.height / Math.max(0.05, scale);
      const availW = Math.max(120, vpRect.width - 44);
      const availH = Math.max(120, vpRect.height - 44);
      const fit = Math.max(0.35, Math.min(3.2, Math.min(availW / Math.max(1, baseW), availH / Math.max(1, baseH))));
      scale = fit;
      tx = -baseW * (fit - 1) / 2;
      ty = -baseH * (fit - 1) / 2;
      applyTransform();
      return;
    }
    scale = 1;
    tx = 0;
    ty = 0;
    applyTransform();
  };

  const mountCurrentSvg = (svgText) => {
    canvasHost.empty();
    appendSafeSvg(canvasHost, svgText);
    const mountedSvg = canvasHost.querySelector("svg");
    if (mountedSvg) {
      mountedSvg.setAttribute("data-aa-no-chart-hud", "true");
    }
  };

  mountCurrentSvg(currentRawSvg);
  resetFit();
  rafInWin(d, () => {
    if (backdrop.isConnected && !userAdjustedZoom) resetFit();
  });

  void loadObsidianIrbShieldFailClosed(app).then((irb) => {
    if (!backdrop.isConnected) return;
    if (irb.corruptError) {
      canvasHost.empty();
      canvasHost.createDiv({ cls: "aa-share-lightbox-pre", text: "⛔ Fail-Closed IRB Shield Block: " + irb.corruptError });
      return;
    }
    currentRawSvg = scrubObsidianShareTextWithIrb(currentRawSvg, irb);
    mountCurrentSvg(currentRawSvg);
    if (!userAdjustedZoom) resetFit();
  });

  const zoomAt = (factor, focalClientX, focalClientY) => {
    userAdjustedZoom = true;
    const nextScale = Math.max(0.35, Math.min(5.5, scale * factor));
    if (Math.abs(nextScale - scale) < 0.0005) return;
    const vpRect = viewport.getBoundingClientRect();
    const svgEl = canvasHost.querySelector("svg");
    const sRect = svgEl ? svgEl.getBoundingClientRect() : vpRect;
    const fx = Number.isFinite(focalClientX) ? focalClientX : vpRect.left + vpRect.width / 2;
    const fy = Number.isFinite(focalClientY) ? focalClientY : vpRect.top + vpRect.height / 2;
    const ratio = nextScale / scale;
    tx = (Number.isFinite(tx) ? tx : 0) + (fx - sRect.left) * (1 - ratio);
    ty = (Number.isFinite(ty) ? ty : 0) + (fy - sRect.top) * (1 - ratio);
    scale = nextScale;
    applyTransform();
  };

  zoomOutBtn.addEventListener("click", () => zoomAt(1 / 1.25));
  zoomInBtn.addEventListener("click", () => zoomAt(1.25));
  zoomReadoutBtn.addEventListener("click", () => {
    if (Math.abs(scale - 1) > 0.01 || Math.hypot(tx, ty) > 1.5) resetNative100();
    else resetFit();
  });
  fitBtn.addEventListener("click", resetFit);

  viewport.addEventListener(
    "wheel",
    (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const factor = ev.deltaY < 0 ? 1.16 : 1 / 1.16;
      zoomAt(factor, ev.clientX, ev.clientY);
    },
    { passive: false }
  );

  let dragState = null;
  viewport.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 && ev.button !== 1) return;
    dragState = {
      pointerId: ev.pointerId,
      startX: ev.clientX,
      startY: ev.clientY,
      origTx: tx,
      origTy: ty,
      captured: false,
    };
  });
  viewport.addEventListener("pointermove", (ev) => {
    if (!dragState || ev.pointerId !== dragState.pointerId) return;
    const dx = ev.clientX - dragState.startX;
    const dy = ev.clientY - dragState.startY;
    if (!dragState.captured && Math.hypot(dx, dy) >= 4) {
      dragState.captured = true;
      viewport.classList.add("is-panning");
      try { viewport.setPointerCapture(ev.pointerId); } catch (_) {}
    }
    if (dragState.captured) {
      tx = dragState.origTx + dx;
      ty = dragState.origTy + dy;
      applyTransform();
    }
  });
  const endLightboxDrag = (ev) => {
    if (!dragState || (ev && ev.pointerId !== dragState.pointerId)) return;
    if (dragState.captured) {
      try { viewport.releasePointerCapture(dragState.pointerId); } catch (_) {}
    }
    viewport.classList.remove("is-panning");
    dragState = null;
  };
  viewport.addEventListener("pointerup", endLightboxDrag);
  viewport.addEventListener("pointercancel", endLightboxDrag);
  viewport.addEventListener("dblclick", resetFit);

  surfaceBtn.addEventListener("click", async () => {
    surfaceTheme = surfaceTheme === "light" ? "dark" : "light";
    surfaceBtn.textContent = surfaceTheme === "light" ? "☀ Paper" : "☾ Slate";
    viewport.classList.toggle("is-paper-surface", surfaceTheme === "light");
    viewport.classList.toggle("is-slate-surface", surfaceTheme !== "light");
    const fresh = resolveSvgMarkup(surfaceTheme);
    if (fresh) {
      const irb = await loadObsidianIrbShieldFailClosed(app);
      if (!irb.corruptError) {
        currentRawSvg = scrubObsidianShareTextWithIrb(fresh, irb);
        mountCurrentSvg(currentRawSvg);
      }
    }
  });

  copySvgBtn.addEventListener("click", async () => {
    const irb = await loadObsidianIrbShieldFailClosed(app);
    if (irb.corruptError) {
      showWindowAwareNotice(d, "⛔ Fail-Closed IRB Shield Block: " + irb.corruptError);
      return;
    }
    const clean = scrubObsidianShareTextWithIrb(currentRawSvg, irb);
    const ok = await copyTextInHostWindow(d, clean);
    showWindowAwareNotice(
      d,
      ok ? "📋 Copied vector SVG markup to clipboard." : "Clipboard unavailable — click 💾 .svg to download.",
      2600
    );
  });

  saveSvgBtn.addEventListener("click", () => {
    void downloadObsidianChartSvg(app, d, currentRawSvg, meta.fileNameBase);
  });

  savePngBtn.addEventListener("click", async () => {
    const irb = await loadObsidianIrbShieldFailClosed(app);
    if (irb.corruptError) {
      showWindowAwareNotice(d, "⛔ Fail-Closed IRB Shield Block: " + irb.corruptError);
      return;
    }
    try {
      const clean = scrubObsidianShareTextWithIrb(currentRawSvg, irb);
      const bgHex = surfaceTheme === "light" ? "#f8fafc" : "#070b14";
      const pngBlob = await rasterizeSvgMarkupToPngBlob(d, clean, 2, bgHex);
      const UrlCtor = (win && win.URL) || URL;
      const url = UrlCtor.createObjectURL(pngBlob);
      const cleanFn = sanitizeChartBaseName(scrubObsidianShareTextWithIrb(meta.fileNameBase, irb)) + ".png";
      const a = d.createElement("a");
      a.href = url;
      a.download = cleanFn;
      d.body.appendChild(a);
      a.click();
      d.body.removeChild(a);
      setTimeout(() => {
        try { UrlCtor.revokeObjectURL(url); } catch (_) {}
      }, 1600);
      showWindowAwareNotice(d, "🖼️ Exported 2× Retina PNG: " + cleanFn, 2800);
    } catch (err) {
      showWindowAwareNotice(d, "PNG export error: " + String((err && err.message) || err));
    }
  });

  shareBtn.addEventListener("click", () => {
    void stageObsidianChartToShareKit(app, d, currentRawSvg, meta);
  });

  let closed = false;
  const close = (closeEv) => {
    if (closed) return;
    closed = true;
    if (win && typeof win.removeEventListener === "function") {
      try { win.removeEventListener("keydown", onKey, true); } catch (_) {}
      try { win.removeEventListener("pagehide", close, false); } catch (_) {}
    }
    if (backdrop.__aaCloseChartLightbox === close) backdrop.__aaCloseChartLightbox = null;
    if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
  };
  backdrop.__aaCloseChartLightbox = close;

  const onKey = (ev) => {
    if (!ev) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      close();
    } else if ((ev.key === "=" || ev.key === "+") && !ev.metaKey && !ev.ctrlKey) {
      ev.preventDefault();
      zoomAt(1.22);
    } else if (ev.key === "-" && !ev.metaKey && !ev.ctrlKey) {
      ev.preventDefault();
      zoomAt(1 / 1.22);
    } else if (ev.key === "0" && !ev.metaKey && !ev.ctrlKey) {
      ev.preventDefault();
      resetFit();
    }
  };
  if (win && typeof win.addEventListener === "function") {
    win.addEventListener("keydown", onKey, true);
    win.addEventListener("pagehide", close, false);
  }
  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (ev) => {
    if (ev.target === backdrop) close();
  });
  return { close };
}

function enhanceAporiaChartStage(app, stageEl, opts) {
  if (!stageEl || typeof stageEl.querySelector !== "function") return null;
  if (opts && typeof opts === "object") {
    stageEl.__aaChartMeta = Object.assign({}, stageEl.__aaChartMeta || {}, opts);
  }
  const svgEl = stageEl.querySelector("svg");
  if (!isEligibleAnalyticalChartSvg(svgEl)) return null;
  const doc = stageEl.ownerDocument || (typeof document !== "undefined" ? document : null);
  if (!doc || typeof doc.createElement !== "function" || !stageEl.classList || typeof stageEl.classList.add !== "function") return null;
  const win = doc.defaultView || (typeof window !== "undefined" ? window : null);

  stageEl.classList.add("aa-chart-stage-enhanced");

  let st = stageEl.__aaChartZoomState;
  if (!st) {
    st = { scale: 1, tx: 0, ty: 0, readoutBtn: null, suppressClickUntil: 0 };
    stageEl.__aaChartZoomState = st;
  }

  const applyInlineTransform = () => {
    const zoomed = Math.abs(st.scale - 1) > 0.01 || Math.hypot(st.tx, st.ty) > 1.5;
    stageEl.style.setProperty("--aa-cz-tx", st.tx.toFixed(1) + "px");
    stageEl.style.setProperty("--aa-cz-ty", st.ty.toFixed(1) + "px");
    stageEl.style.setProperty("--aa-cz-scale", st.scale.toFixed(4));
    stageEl.classList.toggle("is-aa-zoomed", zoomed);
    if (st.readoutBtn) {
      st.readoutBtn.textContent = Math.round(st.scale * 100) + "%";
      st.readoutBtn.classList.toggle("is-active", zoomed);
    }
  };

  const resetInlineZoom = () => {
    st.scale = 1;
    st.tx = 0;
    st.ty = 0;
    applyInlineTransform();
  };

  const zoomInlineAt = (factor, focalClientX, focalClientY, snapToOne) => {
    const nextScale = Math.max(0.35, Math.min(5.5, st.scale * factor));
    if (snapToOne && st.scale > 1.02 && nextScale <= 1.02 && factor < 1) {
      resetInlineZoom();
      return;
    }
    if (Math.abs(nextScale - st.scale) < 0.0005) return;
    const rect = stageEl.getBoundingClientRect();
    const curSvg = stageEl.querySelector("svg");
    const sRect = curSvg ? curSvg.getBoundingClientRect() : rect;
    const fx = Number.isFinite(focalClientX) ? focalClientX : rect.left + rect.width / 2;
    const fy = Number.isFinite(focalClientY) ? focalClientY : rect.top + rect.height / 2;
    const ratio = nextScale / st.scale;
    st.tx = (Number.isFinite(st.tx) ? st.tx : 0) + (fx - sRect.left) * (1 - ratio);
    st.ty = (Number.isFinite(st.ty) ? st.ty : 0) + (fy - sRect.top) * (1 - ratio);
    st.scale = nextScale;
    applyInlineTransform();
  };

  let existingHud = null;
  const children = stageEl.children || [];
  for (let i = 0; i < children.length; i++) {
    if (children[i] && children[i].classList && children[i].classList.contains("aa-chart-hover-actions")) {
      existingHud = children[i];
      break;
    }
  }

  if (!existingHud) {
    st.scale = 1;
    st.tx = 0;
    st.ty = 0;
    const hud = doc.createElement("div");
    hud.className = "aa-chart-hover-actions";

    const mkBtn = (cls, text, tip, onClick) => {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = "aa-chart-hud-btn" + (cls ? " " + cls : "");
      b.textContent = text;
      b.setAttribute("aria-label", tip);
      b.setAttribute("data-tooltip-position", "top");
      b.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        onClick(ev);
      });
      hud.appendChild(b);
      return b;
    };

    mkBtn("", "−", "Zoom out inline (or Ctrl+Wheel)", () => zoomInlineAt(1 / 1.25, NaN, NaN, false));
    st.readoutBtn = mkBtn("is-readout", "100%", "Click to reset inline zoom & pan to 100%", () => resetInlineZoom());
    mkBtn("", "+", "Zoom in inline (then drag to pan)", () => zoomInlineAt(1.25, NaN, NaN, false));

    const sep = doc.createElement("span");
    sep.className = "aa-chart-hud-sep";
    hud.appendChild(sep);

    mkBtn("is-popout", "⤢", "Pop out interactive full-screen Chart Lightbox", () => {
      const curSvg = stageEl.querySelector("svg");
      const meta = inferChartStageMetadata(stageEl, curSvg);
      openAporiaChartLightbox(app, Object.assign({}, meta, { sourceEl: stageEl, targetDoc: doc }));
    });
    mkBtn("", ".svg", "Export IRB-scrubbed vector .svg", () => {
      const curSvg = stageEl.querySelector("svg");
      const meta = inferChartStageMetadata(stageEl, curSvg);
      const isLight = Boolean(doc.body && doc.body.classList && doc.body.classList.contains("theme-light"));
      let raw = "";
      if (meta.getSvgForTheme) {
        try {
          const r = meta.getSvgForTheme(isLight ? "light" : "dark", { fullLabels: true });
          raw = typeof r === "string" ? r : (r && r.svg) || "";
        } catch (_) {}
      }
      if (!raw && curSvg) raw = serializeLiveChartSvg(curSvg, win);
      if (raw) void downloadObsidianChartSvg(app, doc, raw, meta.fileNameBase);
    });
    mkBtn("is-share", "🎁", "Stage active chart (.svg) to Universal Share Kit Cart", () => {
      const curSvg = stageEl.querySelector("svg");
      const meta = inferChartStageMetadata(stageEl, curSvg);
      const isLight = Boolean(doc.body && doc.body.classList && doc.body.classList.contains("theme-light"));
      let raw = "";
      if (meta.getSvgForTheme) {
        try {
          const r = meta.getSvgForTheme(isLight ? "light" : "dark", { fullLabels: true });
          raw = typeof r === "string" ? r : (r && r.svg) || "";
        } catch (_) {}
      }
      if (!raw && curSvg) raw = serializeLiveChartSvg(curSvg, win);
      if (raw) void stageObsidianChartToShareKit(app, doc, raw, meta);
    });

    stageEl.appendChild(hud);
    applyInlineTransform();
  }

  if (!stageEl.__aaChartEventsBound) {
    stageEl.__aaChartEventsBound = true;

    stageEl.addEventListener(
      "wheel",
      (ev) => {
        const curSvg = stageEl.querySelector("svg");
        if (!isEligibleAnalyticalChartSvg(curSvg)) return;
        const isZoomed = Math.abs(st.scale - 1) > 0.01;
        if (!ev.ctrlKey && !ev.metaKey && !isZoomed) return;
        ev.preventDefault();
        ev.stopPropagation();
        const factor = ev.deltaY < 0 ? 1.18 : 1 / 1.18;
        zoomInlineAt(factor, ev.clientX, ev.clientY, !ev.ctrlKey && !ev.metaKey);
      },
      { passive: false }
    );

    let drag = null;
    stageEl.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 && ev.button !== 1) return;
      if (ev.target && typeof ev.target.closest === "function" && ev.target.closest(".aa-chart-hover-actions")) return;
      const curSvg = stageEl.querySelector("svg");
      if (!isEligibleAnalyticalChartSvg(curSvg)) return;
      drag = {
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        origTx: st.tx,
        origTy: st.ty,
        panning: false,
      };
    });

    stageEl.addEventListener("pointermove", (ev) => {
      if (!drag || ev.pointerId !== drag.pointerId) return;
      const dx = ev.clientX - drag.startX;
      const dy = ev.clientY - drag.startY;
      if (!drag.panning && Math.hypot(dx, dy) >= 5) {
        drag.panning = true;
        stageEl.classList.add("is-aa-panning");
        try { stageEl.setPointerCapture(ev.pointerId); } catch (_) {}
      }
      if (drag.panning) {
        st.tx = drag.origTx + dx;
        st.ty = drag.origTy + dy;
        applyInlineTransform();
      }
    });

    const endInlineDrag = (ev) => {
      if (!drag || (ev && ev.pointerId !== drag.pointerId)) return;
      if (drag.panning) {
        st.suppressClickUntil = Date.now() + 90;
        try { stageEl.releasePointerCapture(drag.pointerId); } catch (_) {}
      }
      stageEl.classList.remove("is-aa-panning");
      drag = null;
    };
    stageEl.addEventListener("pointerup", endInlineDrag);
    stageEl.addEventListener("pointercancel", endInlineDrag);

    stageEl.addEventListener(
      "click",
      (ev) => {
        if (st.suppressClickUntil > Date.now()) {
          st.suppressClickUntil = 0;
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
        }
      },
      true
    );

    stageEl.addEventListener("dblclick", (ev) => {
      if (ev.target && typeof ev.target.closest === "function") {
        if (ev.target.closest(".aa-chart-hover-actions, .qs-hm-cell, .tpt-ego-node, .aa-pipe-svg-node, button, a")) {
          return;
        }
      }
      const curSvg = stageEl.querySelector("svg");
      if (!isEligibleAnalyticalChartSvg(curSvg)) return;
      ev.preventDefault();
      ev.stopPropagation();
      const meta = inferChartStageMetadata(stageEl, curSvg);
      openAporiaChartLightbox(app, Object.assign({}, meta, { sourceEl: stageEl, targetDoc: doc }));
    });
  }

  return { resetZoom: resetInlineZoom };
}

function bindUniversalChartStagesInDoc(doc, app) {
  if (!doc || typeof doc.querySelectorAll !== "function") return;
  try {
    const stages = doc.querySelectorAll(APORIA_CHART_STAGE_SELECTOR);
    for (let i = 0; i < stages.length; i++) {
      enhanceAporiaChartStage(app, stages[i]);
    }
  } catch (_) {}

  if (doc.__aaChartStagesRev === RIBBON_CONSOLIDATOR_VERSION && typeof doc.__aaChartStagesCleanup === "function") {
    return;
  }
  if (typeof doc.__aaChartStagesCleanup === "function") {
    try { doc.__aaChartStagesCleanup(); } catch (_) {}
  }

  const onPointerOver = (ev) => {
    const t = ev && ev.target;
    if (!t || typeof t.closest !== "function") return;
    const hit = t.closest(APORIA_CHART_STAGE_SELECTOR);
    if (hit) enhanceAporiaChartStage(app, hit);
  };
  doc.addEventListener("pointerover", onPointerOver, true);
  doc.__aaChartStagesRev = RIBBON_CONSOLIDATOR_VERSION;
  doc.__aaChartStagesCleanup = () => {
    try { doc.removeEventListener("pointerover", onPointerOver, true); } catch (_) {}
    delete doc.__aaChartStagesCleanup;
    delete doc.__aaChartStagesRev;
  };
}

function openFrontmatterSchemaModal(app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const modal = new AporiaFrontmatterSchemaModal(app, o);
  const anchor =
    o.sourceEl ||
    (o.targetDoc && (o.targetDoc.body || o.targetDoc)) ||
    (o.hostDoc && (o.hostDoc.body || o.hostDoc)) ||
    null;
  return openModalInHostDoc(modal, anchor);
}

function createDualOpenPopoutGlyph(popBtn) {
  if (!popBtn) return;
  if (obsidian && typeof obsidian.setIcon === "function") {
    try {
      obsidian.setIcon(popBtn, "external-link");
      if (typeof popBtn.querySelector === "function" && popBtn.querySelector("svg")) {
        return;
      }
    } catch (_) {}
  }
  const doc = popBtn.ownerDocument || (typeof document !== "undefined" ? document : null);
  if (doc && typeof doc.createElementNS === "function" && typeof DOMParser === "function") {
    try {
      const svgStr =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>';
      const parsed = new DOMParser().parseFromString(svgStr, "image/svg+xml");
      if (parsed && parsed.documentElement && String(parsed.documentElement.nodeName || "").toLowerCase() === "svg") {
        popBtn.appendChild(doc.importNode(parsed.documentElement, true));
        return;
      }
    } catch (_) {}
  }
  popBtn.textContent = "⧉";
}

function getPreferredObsidianLeaf(app, opts) {
  if (!app || !app.workspace || typeof app.workspace.getLeaf !== "function") return null;
  const o = opts && typeof opts === "object" ? opts : {};
  const isMobile = Boolean(obsidian && obsidian.Platform && obsidian.Platform.isMobile);
  if (o.newWindow && !isMobile) {
    try {
      const winLeaf = app.workspace.getLeaf("window");
      if (winLeaf) return winLeaf;
    } catch (_) {}
  }
  const fallbackMode = o.paneMode !== undefined ? o.paneMode : "tab";
  try {
    return app.workspace.getLeaf(fallbackMode);
  } catch (_) {
    try {
      return app.workspace.getLeaf(false);
    } catch (_2) {
      return null;
    }
  }
}

async function openObsidianFileTarget(app, targetSpec, opts) {
  if (!app || !app.vault || !app.workspace) return false;
  const o = opts && typeof opts === "object" ? opts : {};
  let tfile = null;
  let rawPath = "";
  let subpath = String(o.subpath || "").trim();
  let lineNumber = Number(o.lineNumber || o.line || 0) || 0;

  if (targetSpec && typeof targetSpec === "object") {
    if (typeof targetSpec.extension === "string" && typeof targetSpec.path === "string") {
      tfile = targetSpec;
      rawPath = targetSpec.path;
    } else {
      if (targetSpec.file && typeof targetSpec.file.path === "string") {
        tfile = targetSpec.file;
      }
      rawPath = String(targetSpec.path || targetSpec.filePath || "").trim();
      if (!subpath && targetSpec.subpath) subpath = String(targetSpec.subpath).trim();
      if (!lineNumber && (targetSpec.lineNumber || targetSpec.line)) {
        lineNumber = Number(targetSpec.lineNumber || targetSpec.line) || 0;
      }
    }
  } else if (typeof targetSpec === "string") {
    rawPath = targetSpec.trim();
  }

  if (!tfile && rawPath) {
    let filePath = rawPath;
    const hashIdx = rawPath.indexOf("#");
    if (hashIdx !== -1) {
      filePath = rawPath.slice(0, hashIdx);
      if (!subpath) subpath = rawPath.slice(hashIdx);
    }
    if (subpath && !subpath.startsWith("#")) subpath = "#" + subpath;
    if (typeof app.vault.getAbstractFileByPath === "function") {
      const af = app.vault.getAbstractFileByPath(filePath);
      if (af && (typeof af.extension === "string" || !af.children)) {
        tfile = af;
      }
    }
    if (!tfile && app.metadataCache && typeof app.metadataCache.getFirstLinkpathDest === "function") {
      tfile = app.metadataCache.getFirstLinkpathDest(filePath, "");
    }
  } else if (subpath && !subpath.startsWith("#")) {
    subpath = "#" + subpath;
  }

  if (!tfile || typeof getPreferredObsidianLeaf !== "function") return false;
  const leaf = getPreferredObsidianLeaf(app, o);
  if (!leaf || typeof leaf.openFile !== "function") return false;

  const openState = {};
  if (subpath) {
    openState.eState = Object.assign({}, openState.eState, { subpath });
  }
  if (lineNumber > 0) {
    const lineIdx = Math.max(0, Math.floor(lineNumber) - 1);
    openState.eState = Object.assign({}, openState.eState, { line: lineIdx });
  }
  await leaf.openFile(tfile, Object.keys(openState).length > 0 ? openState : undefined);
  if (o.focus !== false && typeof app.workspace.revealLeaf === "function") {
    try { app.workspace.revealLeaf(leaf); } catch (_) {}
  }
  if (lineNumber > 0 && leaf.view && leaf.view.editor) {
    const lineIdx = Math.max(0, Math.floor(lineNumber) - 1);
    const editor = leaf.view.editor;
    try {
      const lineLen = typeof editor.getLine === "function" ? String(editor.getLine(lineIdx) || "").length : 0;
      if (typeof editor.setCursor === "function") {
        editor.setCursor({ line: lineIdx, ch: 0 });
      }
      if (typeof editor.scrollIntoView === "function") {
        editor.scrollIntoView({ from: { line: lineIdx, ch: 0 }, to: { line: lineIdx, ch: lineLen } }, true);
      }
      if (o.focus !== false && typeof editor.focus === "function") {
        editor.focus();
      }
    } catch (_) {}
  }
  return true;
}

async function openObsidianPdfTarget(app, pdfSpec, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const rawStr = typeof pdfSpec === "string" ? pdfSpec.trim() : "";
  const spec = pdfSpec && typeof pdfSpec === "object" ? pdfSpec : {};
  const isMobile = Boolean(obsidian && obsidian.Platform && obsidian.Platform.isMobile);
  const paneMode = o.newWindow && !isMobile ? "window" : (o.paneMode || "tab");

  if (app && app.plugins && app.plugins.plugins) {
    const zotDesk = app.plugins.plugins["taxonomy-zotero-sync"];
    if (zotDesk && typeof zotDesk.openPdfInReaderTab === "function") {
      try {
        const readerArg = rawStr && /^zotero:\/\/open-pdf\//i.test(rawStr) ? rawStr : (rawStr ? { vaultPath: rawStr, page: o.page } : spec);
        const opened = await zotDesk.openPdfInReaderTab(readerArg, paneMode);
        if (opened !== false) return true;
      } catch (_) {}
    }
  }

  const vaultPath = String(
    (rawStr && !/^[a-z][a-z0-9+.-]*:\/\//i.test(rawStr) ? rawStr : "") ||
    spec.vaultPath ||
    spec.filePath ||
    spec.path ||
    ""
  ).trim();
  if (vaultPath && app && app.vault) {
    const pageNum = Number(o.page || spec.page || spec.pageLabel || 0) || 0;
    const subpath = pageNum > 0 ? `#page=${pageNum}` : "";
    const ok = await openObsidianFileTarget(app, { path: vaultPath, subpath }, { newWindow: Boolean(o.newWindow) });
    if (ok) return true;
  }

  const extUri = String(
    o.fallbackExternalUri ||
    spec.zoteroPdfUri ||
    spec.externalUri ||
    (rawStr && /^(?:zotero|obsidian):\/\//i.test(rawStr) ? rawStr : "") ||
    ""
  ).trim();
  if (extUri && /^(?:zotero|obsidian):\/\//i.test(extUri)) {
    const hostWin = (o.sourceEl && o.sourceEl.ownerDocument && o.sourceEl.ownerDocument.defaultView) ||
      (typeof window !== "undefined" ? window : null);
    if (hostWin && typeof hostWin.open === "function") {
      hostWin.open(extUri);
      return true;
    }
  }
  return false;
}

function pairButtonWithDualOpenPopout(mainBtn, popSpec, extraOpts) {
  if (!mainBtn || !mainBtn.parentNode) return null;
  const o = typeof popSpec === "function"
    ? Object.assign({}, extraOpts && typeof extraOpts === "object" ? extraOpts : {}, { onNewWindowOpen: popSpec })
    : (popSpec && typeof popSpec === "object" ? popSpec : {});
  const doc = mainBtn.ownerDocument || (typeof document !== "undefined" ? document : null);
  if (!doc || typeof doc.createElement !== "function") return null;

  const parent = mainBtn.parentNode;
  if (parent.classList && typeof parent.classList.contains === "function" && parent.classList.contains("aa-dual-open-cluster")) {
    return parent;
  }

  const cluster = doc.createElement("span");
  cluster.className = `aa-dual-open-cluster${o.clusterCls ? ` ${o.clusterCls}` : ""}`;
  parent.insertBefore(cluster, mainBtn);
  if (mainBtn.classList && typeof mainBtn.classList.add === "function") {
    mainBtn.classList.add("aa-dual-open-main");
  }
  cluster.appendChild(mainBtn);

  const popBtn = doc.createElement("button");
  popBtn.type = "button";
  const inheritedCls = o.popCls != null
    ? String(o.popCls)
    : String(mainBtn.className || "")
        .split(/\s+/)
        .filter((c) => c && c !== "aa-dual-open-main" && c !== "is-primary" && c !== "mod-cta")
        .join(" ");
  popBtn.className = `${inheritedCls ? `${inheritedCls} ` : ""}aa-dual-open-pop`;
  const winTip = String(o.winTip || o.title || "Open in a floating pop-out window");
  popBtn.setAttribute("aria-label", winTip);
  popBtn.setAttribute("data-tooltip-position", o.tipPos || "top");
  popBtn.setAttribute("data-tooltip-delay", "160");
  createDualOpenPopoutGlyph(popBtn);

  popBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof o.onNewWindowOpen === "function") {
      o.onNewWindowOpen(ev, popBtn);
    } else if (typeof o.onOpen === "function") {
      o.onOpen(true, ev, popBtn);
    }
  });
  cluster.appendChild(popBtn);
  return cluster;
}

function renderObsidianDualOpenCluster(host, spec) {
  if (!host) return null;
  const o = spec && typeof spec === "object" ? spec : {};
  const doc = host.ownerDocument || (typeof document !== "undefined" ? document : null);
  if (!doc || typeof doc.createElement !== "function") return null;

  const cluster = doc.createElement("span");
  cluster.className = `aa-dual-open-cluster${o.clusterCls ? ` ${o.clusterCls}` : ""}`;

  const mainBtn = doc.createElement("button");
  mainBtn.type = "button";
  const baseCls = String(o.btnCls || "aa-cart-mini-btn").trim();
  mainBtn.className = `${baseCls} aa-dual-open-main${o.mainExtraCls ? ` ${o.mainExtraCls}` : ""}`;
  mainBtn.textContent = String(o.label || "Open");
  if (o.tabTip) {
    mainBtn.setAttribute("aria-label", String(o.tabTip));
    mainBtn.setAttribute("data-tooltip-position", o.tipPos || "top");
    mainBtn.setAttribute("data-tooltip-delay", "160");
  }
  mainBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof o.onNormalOpen === "function") {
      o.onNormalOpen(ev, mainBtn);
    } else if (typeof o.onOpen === "function") {
      o.onOpen(false, ev, mainBtn);
    }
  });

  const popBtn = doc.createElement("button");
  popBtn.type = "button";
  const popBaseCls = String(o.popCls != null ? o.popCls : baseCls.split(/\s+/).filter((c) => c !== "is-primary" && c !== "mod-cta").join(" ")).trim();
  popBtn.className = `${popBaseCls ? `${popBaseCls} ` : ""}aa-dual-open-pop`;
  const winTip = String(o.winTip || "Open in a floating pop-out window");
  popBtn.setAttribute("aria-label", winTip);
  popBtn.setAttribute("data-tooltip-position", o.tipPos || "top");
  popBtn.setAttribute("data-tooltip-delay", "160");
  createDualOpenPopoutGlyph(popBtn);
  popBtn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof o.onNewWindowOpen === "function") {
      o.onNewWindowOpen(ev, popBtn);
    } else if (typeof o.onOpen === "function") {
      o.onOpen(true, ev, popBtn);
    }
  });

  cluster.appendChild(mainBtn);
  cluster.appendChild(popBtn);
  host.appendChild(cluster);
  return cluster;
}

/* ── Suite-Wide Avionics Selector Popover & 4-Archetype Primitives (9-Way Shared) ── */

let _activeAvionicsPopoverCleanup = null;

function closeActiveAvionicsPopovers() {
  if (typeof _activeAvionicsPopoverCleanup === "function") {
    const fn = _activeAvionicsPopoverCleanup;
    _activeAvionicsPopoverCleanup = null;
    try {
      fn();
    } catch (_) {}
  }
}

function detectAvionicsEffectiveTheme(anchorEl, doc) {
  try {
    if (anchorEl && typeof anchorEl.closest === "function") {
      const themedRoot = anchorEl.closest("[data-tzs-theme], [data-aa-theme], [data-theme]");
      if (themedRoot) {
        const t =
          themedRoot.getAttribute("data-aa-theme") ||
          themedRoot.getAttribute("data-tzs-theme") ||
          themedRoot.getAttribute("data-theme") ||
          "";
        if (t === "light") return "light";
        if (t === "dark" || t === "oled") return "dark";
      }
    }
    if (doc && doc.body && doc.body.classList && doc.body.classList.contains("theme-light")) {
      return "light";
    }
  } catch (_) {}
  return "dark";
}

function normalizeAvionicsOptionList(rawOptions) {
  if (!rawOptions) return [];
  if (!Array.isArray(rawOptions) && typeof rawOptions === "object") {
    return Object.entries(rawOptions).map(([k, v]) => ({
      value: String(k),
      label: String(v == null ? k : v),
      desc: "",
      swatchHex: "",
      badge: "",
      disabled: false,
    }));
  }
  const list = Array.isArray(rawOptions) ? rawOptions : [];
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (item === null || item === undefined) continue;
    if (Array.isArray(item)) {
      out.push({
        value: String(item[0] == null ? "" : item[0]),
        label: String(item[1] == null ? item[0] : item[1]),
        desc: item[2] ? String(item[2]) : "",
        swatchHex: item[3] ? String(item[3]) : "",
        badge: item[4] ? String(item[4]) : "",
        disabled: false,
      });
    } else if (typeof item === "object") {
      const val = item.value !== undefined ? item.value : item.id;
      out.push({
        value: String(val == null ? "" : val),
        label: String(item.label != null ? item.label : (item.text != null ? item.text : val)),
        desc: item.desc ? String(item.desc) : "",
        swatchHex: item.swatchHex ? String(item.swatchHex) : "",
        badge: item.badge ? String(item.badge) : "",
        disabled: Boolean(item.disabled),
      });
    } else {
      out.push({
        value: String(item),
        label: String(item),
        desc: "",
        swatchHex: "",
        badge: "",
        disabled: false,
      });
    }
  }
  return out;
}

function createAvionicsSelect(parentEl, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const doc = getDoc(parentEl);
  let options = normalizeAvionicsOptionList(o.options);
  let currentValue =
    o.value !== undefined && o.value !== null
      ? String(o.value)
      : options[0]
      ? options[0].value
      : "";
  if (options.length > 0 && !options.some((x) => x.value === currentValue) && o.allowUnlistedValue !== true) {
    currentValue = options[0].value;
  }
  const extraChangeHandlers = [];
  if (typeof o.onChange === "function") extraChangeHandlers.push(o.onChange);

  const clsParts = ["aa-avio-select-btn", "tzs-avio-select-btn"];
  if (o.cls) clsParts.push(String(o.cls).trim());
  if (o.compact) clsParts.push("is-compact");

  const btn =
    parentEl && typeof parentEl.createEl === "function"
      ? parentEl.createEl("button", {
          type: "button",
          cls: clsParts.join(" "),
        })
      : (() => {
          const b = doc.createElement("button");
          b.type = "button";
          b.className = clsParts.join(" ");
          if (parentEl && o.mount !== false && typeof parentEl.appendChild === "function") {
            parentEl.appendChild(b);
          }
          return b;
        })();

  if (o.id) btn.id = String(o.id);
  if (o.disabled) btn.disabled = true;
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  if (o.ariaLabel) {
    btn.setAttribute("aria-label", String(o.ariaLabel));
  }
  if (o.tip || o.title) {
    const tipStr = String(o.tip || o.title);
    btn.setAttribute("aria-label", tipStr);
    btn.setAttribute("data-tooltip-position", o.tipPos || "top");
    btn.setAttribute("data-tooltip-delay", "180");
  }

  let kickerEl = null;
  if (o.kicker) {
    kickerEl = doc.createElement("span");
    kickerEl.className = "aa-avio-sel-kicker tzs-avio-sel-kicker";
    kickerEl.textContent = String(o.kicker);
    btn.appendChild(kickerEl);
  }

  const swatchEl = doc.createElement("span");
  swatchEl.className = "aa-avio-sel-swatch tzs-avio-sel-swatch is-hidden";
  btn.appendChild(swatchEl);

  const valEl = doc.createElement("span");
  valEl.className = "aa-avio-sel-val tzs-avio-sel-val";
  btn.appendChild(valEl);

  const caretEl = doc.createElement("span");
  caretEl.className = "aa-avio-sel-caret tzs-avio-sel-caret";
  caretEl.textContent = "▾";
  btn.appendChild(caretEl);

  const syncButtonDisplay = () => {
    const activeOpt = options.find((x) => x.value === currentValue) || (o.allowUnlistedValue ? null : options[0]) || null;
    valEl.textContent = activeOpt
      ? activeOpt.label
      : currentValue && o.allowUnlistedValue
      ? currentValue
      : o.placeholder || "Select…";
    if (activeOpt && activeOpt.swatchHex) {
      swatchEl.classList.remove("is-hidden");
      swatchEl.style.backgroundColor = activeOpt.swatchHex;
    } else {
      swatchEl.classList.add("is-hidden");
      swatchEl.style.backgroundColor = "";
    }
  };
  syncButtonDisplay();

  const fireChange = (pickedOpt) => {
    try {
      const WinEv = (doc && doc.defaultView && doc.defaultView.Event) || Event;
      btn.dispatchEvent(new WinEv("change", { bubbles: true }));
    } catch (_) {}
    for (let i = 0; i < extraChangeHandlers.length; i++) {
      try {
        extraChangeHandlers[i](currentValue, pickedOpt || null);
      } catch (_) {}
    }
  };

  const openPopover = () => {
    if (btn.disabled || !options.length) return;
    if (btn.getAttribute("aria-expanded") === "true") {
      closeActiveAvionicsPopovers();
      return;
    }
    closeActiveAvionicsPopovers();

    const hostDoc = getDoc(btn);
    const hostWin = (hostDoc && hostDoc.defaultView) || (typeof window !== "undefined" ? window : null);
    if (!hostDoc || !hostDoc.body) return;

    const theme = detectAvionicsEffectiveTheme(btn, hostDoc);
    btn.setAttribute("aria-expanded", "true");
    btn.classList.add("is-open");

    const pop = hostDoc.createElement("div");
    pop.className = "aa-avio-popover tzs-avio-popover";
    pop.setAttribute("data-aa-theme", theme);
    pop.setAttribute("data-tzs-theme", theme);
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", String(o.heading || o.kicker || o.ariaLabel || "Select Option"));

    const head = hostDoc.createElement("div");
    head.className = "aa-avio-pop-head tzs-avio-pop-head";
    const headTitle = hostDoc.createElement("span");
    headTitle.className = "aa-avio-pop-kicker tzs-avio-pop-kicker";
    headTitle.textContent = String(o.heading || o.kicker || o.ariaLabel || "INSTRUMENT SELECTOR").toUpperCase();
    head.appendChild(headTitle);

    const headCount = hostDoc.createElement("span");
    headCount.className = "aa-avio-pop-count tzs-avio-pop-count";
    headCount.textContent = String(options.length);
    head.appendChild(headCount);
    pop.appendChild(head);

    const showSearch = o.searchable === true || (o.searchable !== false && options.length >= 7);
    let searchInput = null;
    let filterQuery = "";
    if (showSearch) {
      const sWrap = hostDoc.createElement("div");
      sWrap.className = "aa-avio-pop-search-wrap tzs-avio-pop-search-wrap";
      searchInput = hostDoc.createElement("input");
      searchInput.type = "text";
      searchInput.className = "aa-avio-pop-search tzs-avio-pop-search";
      searchInput.placeholder = o.searchPlaceholder || "Filter options…";
      sWrap.appendChild(searchInput);
      pop.appendChild(sWrap);
    }

    const listEl = hostDoc.createElement("div");
    listEl.className = "aa-avio-pop-list tzs-avio-pop-list";
    listEl.setAttribute("role", "listbox");
    pop.appendChild(listEl);

    let filtered = options.slice();
    let focusIdx = Math.max(0, filtered.findIndex((x) => x.value === currentValue));

    const commitChoice = (opt) => {
      if (!opt || opt.disabled) return;
      const changed = opt.value !== currentValue;
      currentValue = opt.value;
      syncButtonDisplay();
      closeActiveAvionicsPopovers();
      try {
        btn.focus();
      } catch (_) {}
      if (changed || o.fireOnSameSelect) {
        fireChange(opt);
      }
    };

    const renderOptions = () => {
      while (listEl.firstChild) listEl.removeChild(listEl.firstChild);
      const q = filterQuery.trim().toLowerCase();
      filtered = q
        ? options.filter((x) =>
            (x.label + " " + (x.desc || "") + " " + (x.badge || "") + " " + x.value).toLowerCase().includes(q)
          )
        : options.slice();
      headCount.textContent = q ? filtered.length + "/" + options.length : String(options.length);

      if (!filtered.length) {
        const empty = hostDoc.createElement("div");
        empty.className = "aa-avio-pop-empty tzs-avio-pop-empty";
        empty.textContent = "No matching options.";
        listEl.appendChild(empty);
        return;
      }

      if (focusIdx >= filtered.length) focusIdx = filtered.length - 1;
      if (focusIdx < 0) focusIdx = 0;

      for (let i = 0; i < filtered.length; i++) {
        const opt = filtered[i];
        const isCurrent = opt.value === currentValue;
        const isFocused = i === focusIdx;
        const row = hostDoc.createElement("button");
        row.type = "button";
        row.className =
          "aa-avio-opt tzs-avio-opt" +
          (isCurrent ? " is-selected" : "") +
          (isFocused ? " is-kb-focus" : "") +
          (opt.disabled ? " is-disabled" : "");
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", isCurrent ? "true" : "false");
        if (opt.disabled) row.disabled = true;

        if (opt.swatchHex) {
          const sw = hostDoc.createElement("span");
          sw.className = "aa-avio-opt-swatch tzs-avio-opt-swatch";
          sw.style.backgroundColor = opt.swatchHex;
          row.appendChild(sw);
        } else {
          const led = hostDoc.createElement("span");
          led.className = "aa-avio-opt-led tzs-avio-opt-led" + (isCurrent ? " is-on" : "");
          row.appendChild(led);
        }

        const copyCol = hostDoc.createElement("span");
        copyCol.className = "aa-avio-opt-copy tzs-avio-opt-copy";
        const lbl = hostDoc.createElement("span");
        lbl.className = "aa-avio-opt-lbl tzs-avio-opt-lbl";
        lbl.textContent = opt.label;
        copyCol.appendChild(lbl);
        if (opt.desc) {
          const d = hostDoc.createElement("span");
          d.className = "aa-avio-opt-desc tzs-avio-opt-desc";
          d.textContent = opt.desc;
          copyCol.appendChild(d);
        }
        row.appendChild(copyCol);

        if (opt.badge) {
          const b = hostDoc.createElement("span");
          b.className = "aa-avio-opt-badge tzs-avio-opt-badge";
          b.textContent = opt.badge;
          row.appendChild(b);
        }
        if (isCurrent) {
          const chk = hostDoc.createElement("span");
          chk.className = "aa-avio-opt-check tzs-avio-opt-check";
          chk.textContent = "✓";
          row.appendChild(chk);
        }

        row.addEventListener("mouseenter", () => {
          focusIdx = i;
        });
        row.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          commitChoice(opt);
        });
        listEl.appendChild(row);
        if (isFocused && typeof row.scrollIntoView === "function") {
          try {
            row.scrollIntoView({ block: "nearest" });
          } catch (_) {}
        }
      }
    };

    renderOptions();
    const modalContainer =
      btn && typeof btn.closest === "function" ? btn.closest(".modal-container") : null;
    const mountParent = modalContainer || hostDoc.body;
    mountParent.appendChild(pop);

    const positionPopover = () => {
      if (btn.isConnected === false || pop.isConnected === false) {
        closeActiveAvionicsPopovers();
        return;
      }
      const rect = btn.getBoundingClientRect();
      const vw = (hostWin && hostWin.innerWidth) || (hostDoc.documentElement && hostDoc.documentElement.clientWidth) || 1024;
      const vh = (hostWin && hostWin.innerHeight) || (hostDoc.documentElement && hostDoc.documentElement.clientHeight) || 768;
      const minW = Math.max(210, Math.min(380, Math.round(rect.width || 210)));
      pop.style.minWidth = minW + "px";
      const popRect = pop.getBoundingClientRect();
      const pw = Math.max(minW, Math.round(popRect.width || minW));
      const ph = Math.round(popRect.height || 240);

      let left = Math.round(rect.left);
      if (left + pw > vw - 10) left = Math.max(10, vw - pw - 10);
      if (left < 10) left = 10;

      const spaceBelow = vh - rect.bottom - 10;
      const spaceAbove = rect.top - 10;
      let top = Math.round(rect.bottom + 5);
      if (ph > spaceBelow && spaceAbove > spaceBelow) {
        top = Math.max(10, Math.round(rect.top - Math.min(ph, spaceAbove) - 5));
      }
      pop.style.left = left + "px";
      pop.style.top = top + "px";
      const verifyRect = pop.getBoundingClientRect();
      if (Math.abs(verifyRect.left - left) > 1 || Math.abs(verifyRect.top - top) > 1) {
        pop.style.left = Math.round(left + (left - verifyRect.left)) + "px";
        pop.style.top = Math.round(top + (top - verifyRect.top)) + "px";
      }
    };
    positionPopover();

    const appRef =
      o.app ||
      (hostWin && hostWin.app) ||
      (typeof globalThis !== "undefined" && globalThis.app) ||
      null;
    let pushedScope = null;
    if (
      typeof Scope === "function" &&
      appRef &&
      appRef.keymap &&
      typeof appRef.keymap.pushScope === "function" &&
      typeof appRef.keymap.popScope === "function"
    ) {
      try {
        pushedScope = new Scope(appRef.keymap);
        pushedScope.register([], "Escape", () => {
          closeActiveAvionicsPopovers();
          try {
            btn.focus();
          } catch (_) {}
          return false;
        });
        appRef.keymap.pushScope(pushedScope);
      } catch (_) {
        pushedScope = null;
      }
    }

    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
        closeActiveAvionicsPopovers();
        try {
          btn.focus();
        } catch (_) {}
        return;
      }
      if (!filtered.length) return;
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        focusIdx = Math.min(filtered.length - 1, focusIdx + 1);
        renderOptions();
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        focusIdx = Math.max(0, focusIdx - 1);
        renderOptions();
      } else if (ev.key === "Home" && !searchInput) {
        ev.preventDefault();
        focusIdx = 0;
        renderOptions();
      } else if (ev.key === "End" && !searchInput) {
        ev.preventDefault();
        focusIdx = Math.max(0, filtered.length - 1);
        renderOptions();
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        ev.stopPropagation();
        const hit = filtered[focusIdx];
        if (hit) commitChoice(hit);
      }
    };

    const onPointerDownOutside = (ev) => {
      const t = ev && ev.target;
      if (t && (pop.contains(t) || btn.contains(t))) return;
      closeActiveAvionicsPopovers();
    };

    const onResizeOrBlur = () => closeActiveAvionicsPopovers();

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        filterQuery = searchInput.value || "";
        focusIdx = 0;
        renderOptions();
        positionPopover();
      });
    }
    pop.addEventListener("keydown", onKeyDown, true);
    hostDoc.addEventListener("pointerdown", onPointerDownOutside, true);
    if (hostWin && typeof hostWin.addEventListener === "function") {
      hostWin.addEventListener("keydown", onKeyDown, true);
      hostWin.addEventListener("resize", onResizeOrBlur);
      hostWin.addEventListener("blur", onResizeOrBlur);
    } else {
      hostDoc.addEventListener("keydown", onKeyDown, true);
    }

    _activeAvionicsPopoverCleanup = () => {
      btn.setAttribute("aria-expanded", "false");
      btn.classList.remove("is-open");
      if (pushedScope && appRef && appRef.keymap && typeof appRef.keymap.popScope === "function") {
        try {
          appRef.keymap.popScope(pushedScope);
        } catch (_) {}
        pushedScope = null;
      }
      try {
        hostDoc.removeEventListener("pointerdown", onPointerDownOutside, true);
        hostDoc.removeEventListener("keydown", onKeyDown, true);
      } catch (_) {}
      if (hostWin && typeof hostWin.removeEventListener === "function") {
        try {
          hostWin.removeEventListener("keydown", onKeyDown, true);
          hostWin.removeEventListener("resize", onResizeOrBlur);
          hostWin.removeEventListener("blur", onResizeOrBlur);
        } catch (_) {}
      }
      if (pop.parentNode) {
        pop.parentNode.removeChild(pop);
      }
    };

    if (searchInput) {
      scheduleInWin(hostDoc, () => {
        if (searchInput.isConnected !== false) searchInput.focus();
      }, 10);
    } else {
      const firstRow = listEl.querySelector(".aa-avio-opt.is-selected") || listEl.querySelector(".aa-avio-opt");
      if (firstRow && typeof firstRow.focus === "function") {
        scheduleInWin(hostDoc, () => {
          if (firstRow.isConnected !== false) firstRow.focus();
        }, 10);
      }
    }
  };

  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    openPopover();
  });
  btn.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      openPopover();
    }
  });

  Object.defineProperty(btn, "value", {
    configurable: true,
    enumerable: true,
    get() {
      return currentValue;
    },
    set(nextVal) {
      currentValue = String(nextVal == null ? "" : nextVal);
      syncButtonDisplay();
    },
  });

  Object.defineProperty(btn, "options", {
    configurable: true,
    enumerable: true,
    get() {
      return options.map((opt) => ({
        value: opt.value,
        label: opt.label,
        text: opt.label,
        textContent: opt.label,
      }));
    },
  });

  Object.defineProperty(btn, "selectedIndex", {
    configurable: true,
    enumerable: true,
    get() {
      return options.findIndex((opt) => opt.value === currentValue);
    },
  });

  btn.selectEl = btn;

  btn.setAvionicsOptions = (nextOptions, nextVal) => {
    options = normalizeAvionicsOptionList(nextOptions);
    if (nextVal !== undefined && nextVal !== null) {
      currentValue = String(nextVal);
    } else if (options.length > 0 && !options.some((x) => x.value === currentValue) && o.allowUnlistedValue !== true) {
      currentValue = options[0].value;
    }
    syncButtonDisplay();
    return btn;
  };

  btn.addOption = (val, label, extra) => {
    const ext = extra && typeof extra === "object" ? extra : {};
    const vStr = String(val == null ? "" : val);
    const lStr = String(label == null ? vStr : label);
    const existingIdx = options.findIndex((x) => x.value === vStr);
    const entry = {
      value: vStr,
      label: lStr,
      desc: ext.desc ? String(ext.desc) : "",
      swatchHex: ext.swatchHex ? String(ext.swatchHex) : "",
      badge: ext.badge ? String(ext.badge) : "",
      disabled: Boolean(ext.disabled),
    };
    if (existingIdx >= 0) options[existingIdx] = entry;
    else options.push(entry);
    if (!currentValue && options.length === 1) currentValue = vStr;
    syncButtonDisplay();
    return btn;
  };

  btn.addOptions = (recordOrList) => {
    const added = normalizeAvionicsOptionList(recordOrList);
    for (let i = 0; i < added.length; i++) {
      btn.addOption(added[i].value, added[i].label, added[i]);
    }
    return btn;
  };

  btn.setValue = (val) => {
    btn.value = val;
    return btn;
  };

  btn.getValue = () => currentValue;

  btn.onChange = (fn) => {
    if (typeof fn === "function") extraChangeHandlers.push(fn);
    return btn;
  };

  btn.setDisabled = (dis) => {
    btn.disabled = Boolean(dis);
    return btn;
  };

  return btn;
}

function replaceSettingDropdownWithAvionicsSelect(setting, builderOrOpts, extraOpts) {
  if (!setting) return setting;
  const ext = extraOpts && typeof extraOpts === "object" ? extraOpts : {};
  const host = setting.controlEl || setting.settingEl || setting;
  const inferredHeading =
    ext.heading ||
    (setting.nameEl && setting.nameEl.textContent ? String(setting.nameEl.textContent).trim() : "") ||
    "Select Option";
  if (typeof builderOrOpts === "function") {
    const btn = createAvionicsSelect(
      host,
      Object.assign(
        {
          cls: "aa-setting-avio-sel",
          heading: inferredHeading,
          ariaLabel: inferredHeading,
          options: [],
        },
        ext
      )
    );
    builderOrOpts(btn);
    return setting;
  }
  const selOpts = builderOrOpts && typeof builderOrOpts === "object" ? builderOrOpts : {};
  createAvionicsSelect(
    host,
    Object.assign(
      {
        cls: "aa-setting-avio-sel",
        heading: inferredHeading,
        ariaLabel: inferredHeading,
      },
      ext,
      selOpts
    )
  );
  return setting;
}

function createAvionicsRockerSwitch(parentEl, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const doc = getDoc(parentEl);
  let isOn = Boolean(o.value !== undefined ? o.value : o.checked);
  const onText = o.onLabel != null ? String(o.onLabel) : "ON";
  const offText = o.offLabel != null ? String(o.offLabel) : "OFF";

  const clsParts = ["aa-rocker-switch"];
  if (isOn) clsParts.push("is-on");
  if (o.compact) clsParts.push("is-compact");
  if (o.cls) clsParts.push(String(o.cls).trim());

  const btn =
    parentEl && typeof parentEl.createEl === "function"
      ? parentEl.createEl("button", { type: "button", cls: clsParts.join(" ") })
      : (() => {
          const b = doc.createElement("button");
          b.type = "button";
          b.className = clsParts.join(" ");
          if (parentEl && o.mount !== false && typeof parentEl.appendChild === "function") {
            parentEl.appendChild(b);
          }
          return b;
        })();

  if (o.id) btn.id = String(o.id);
  if (o.disabled) btn.disabled = true;
  btn.setAttribute("aria-pressed", isOn ? "true" : "false");
  if (o.tip || o.title) {
    btn.setAttribute("aria-label", String(o.tip || o.title));
    btn.setAttribute("data-tooltip-position", o.tipPos || "top");
    btn.setAttribute("data-tooltip-delay", "170");
  }

  const ledEl = doc.createElement("span");
  ledEl.className = "aa-rocker-led";
  btn.appendChild(ledEl);

  const lblEl = doc.createElement("span");
  lblEl.className = "aa-rocker-lbl";
  lblEl.textContent = String(o.label || "");
  btn.appendChild(lblEl);

  let stateEl = null;
  if (!o.hideStateStamp) {
    stateEl = doc.createElement("span");
    stateEl.className = "aa-rocker-state";
    stateEl.textContent = isOn ? onText : offText;
    btn.appendChild(stateEl);
  }

  const syncUi = () => {
    btn.classList.toggle("is-on", isOn);
    btn.setAttribute("aria-pressed", isOn ? "true" : "false");
    if (stateEl) stateEl.textContent = isOn ? onText : offText;
  };

  btn.addEventListener("click", (ev) => {
    if (btn.disabled) return;
    ev.preventDefault();
    if (o.stopPropagation) ev.stopPropagation();
    isOn = !isOn;
    syncUi();
    try {
      const WinEv = (doc && doc.defaultView && doc.defaultView.Event) || Event;
      btn.dispatchEvent(new WinEv("change", { bubbles: true }));
    } catch (_) {}
    if (typeof o.onChange === "function") {
      o.onChange(isOn, ev);
    }
  });

  Object.defineProperty(btn, "checked", {
    configurable: true,
    enumerable: true,
    get() {
      return isOn;
    },
    set(v) {
      isOn = Boolean(v);
      syncUi();
    },
  });

  btn.setRockerState = (v) => {
    isOn = Boolean(v);
    syncUi();
    return btn;
  };

  return btn;
}

function renderSemicircularAvionicsGaugeSvg(opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const rawVal = Number.isFinite(Number(o.value)) ? Number(o.value) : 0;
  const maxVal = Number.isFinite(Number(o.max)) && Number(o.max) > 0 ? Number(o.max) : 100;
  const ratio = Math.max(0, Math.min(1, rawVal / maxVal));
  const pct100 = Math.round(ratio * 100);
  const isLight = o.theme === "light";
  const arcColor =
    o.accentHex ||
    (pct100 >= 85
      ? isLight
        ? "#059669"
        : "#34d399"
      : pct100 >= 50
      ? isLight
        ? "#d97706"
        : "#fbbf24"
      : isLight
      ? "#dc2626"
      : "#f87171");
  const trackColor = isLight ? "#cbd5e1" : "rgba(148,163,184,0.22)";
  const textColor = isLight ? "#0f172a" : "#f8fafc";
  const subColor = isLight ? "#475569" : "#94a3b8";

  const cx = 56;
  const cy = 50;
  const r = 38;
  const startX = cx - r;
  const startY = cy;
  const endAngle = Math.PI * (1 - ratio);
  const endX = (cx + r * Math.cos(endAngle)).toFixed(2);
  const endY = (cy - r * Math.sin(endAngle)).toFixed(2);
  const needleR = r - 7;
  const nx = (cx + needleR * Math.cos(endAngle)).toFixed(2);
  const ny = (cy - needleR * Math.sin(endAngle)).toFixed(2);
  const displayVal = String(o.displayValue != null ? o.displayValue : `${pct100}%`)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const subLbl = String(o.subLabel != null ? o.subLabel : "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const activePath =
    ratio <= 0.004
      ? ""
      : `<path d="M ${startX} ${startY} A ${r} ${r} 0 0 1 ${endX} ${endY}" fill="none" stroke="${arcColor}" stroke-width="6.5" stroke-linecap="round"/>`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 66" width="${Number(o.width) || 104}" height="${Number(o.height) || 61}" data-aa-no-chart-hud="true">`,
    `<path d="M ${startX} ${startY} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="var(--background-modifier-border, ${trackColor})" stroke-width="6.5" stroke-linecap="round"/>`,
    activePath,
    `<line x1="${cx}" y1="${cy}" x2="${nx}" y2="${ny}" stroke="${arcColor}" stroke-width="2" stroke-linecap="round" opacity="0.9"/>`,
    `<circle cx="${cx}" cy="${cy}" r="3.4" fill="${arcColor}"/>`,
    `<text x="${cx}" y="${subLbl ? 41 : 45}" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13.5" font-weight="800" fill="var(--text-normal, ${textColor})">${displayVal}</text>`,
    subLbl
      ? `<text x="${cx}" y="62" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="7.8" font-weight="800" letter-spacing="0.06em" fill="var(--text-muted, ${subColor})">${subLbl}</text>`
      : "",
    `</svg>`,
  ].join("");
}

function mountAvionicsSvg(hostEl, svgMarkup) {
  if (!hostEl || !svgMarkup) return null;
  const doc = getDoc(hostEl);
  const ParserCtor = (doc && doc.defaultView && doc.defaultView.DOMParser) || (typeof DOMParser === "function" ? DOMParser : null);
  if (!doc || !ParserCtor) return null;
  try {
    const parsed = new ParserCtor().parseFromString(String(svgMarkup), "image/svg+xml");
    const root = parsed && parsed.documentElement;
    if (!root || String(root.nodeName || "").toLowerCase() !== "svg") return null;
    root.removeAttribute("aria-label");
    const imported = typeof doc.importNode === "function" ? doc.importNode(root, true) : root;
    while (hostEl.firstChild) hostEl.removeChild(hostEl.firstChild);
    hostEl.appendChild(imported);
    return imported;
  } catch (_) {
    return null;
  }
}

function bindObsidianShareKitToggle(btn, app, spec) {
  if (!btn || !app) return btn;
  const o = spec && typeof spec === "object" ? spec : {};
  const doc = getDoc(btn);
  const win = (doc && doc.defaultView) || (typeof window !== "undefined" ? window : null);
  const idleLabel = String(o.labelIdle || "🎁 + Share Kit");
  const loadedLabel = String(o.labelLoaded || "✓ Share Kit");
  btn.classList.add("aa-share-toggle-btn");

  const checkLoaded = () => {
    try {
      const store = getObsidianShareKitCartStore(app);
      const items = (store && Array.isArray(store.items) && store.items) || [];
      if (typeof o.matchItem === "function") {
        return items.some((it) => it && o.matchItem(it));
      }
      if (o.fileName) {
        return items.some((it) => it && (it.fileName === o.fileName || it.relPath === o.fileName));
      }
      if (o.itemKey) {
        return items.some((it) => it && (it.key === o.itemKey || it.id === o.itemKey || it.dedupeKey === o.itemKey));
      }
    } catch (_) {}
    return false;
  };

  const syncVisual = () => {
    const loaded = checkLoaded();
    btn.classList.toggle("is-loaded-toggle", loaded);
    btn.setAttribute("aria-pressed", loaded ? "true" : "false");
    btn.textContent = loaded ? loadedLabel : idleLabel;
    if (o.tipIdle || o.tipLoaded) {
      btn.setAttribute("aria-label", loaded ? String(o.tipLoaded || "Click again to remove from Share Kit") : String(o.tipIdle || "Stage into Colleague Share Kit"));
    }
  };
  syncVisual();

  btn.addEventListener("click", async (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (checkLoaded()) {
      const pred =
        typeof o.matchItem === "function"
          ? o.matchItem
          : o.fileName
          ? (it) => Boolean(it && (it.fileName === o.fileName || it.relPath === o.fileName))
          : (it) => Boolean(it && (it.key === o.itemKey || it.id === o.itemKey || it.dedupeKey === o.itemKey));
      unstageUniversalShareKitAssets(app, pred, { anchorEl: btn });
      syncVisual();
      if (typeof o.onToggled === "function") o.onToggled(false);
      return;
    }
    const built = typeof o.buildAssets === "function" ? await o.buildAssets() : o.assets;
    const list = Array.isArray(built) ? built : built ? [built] : [];
    if (list.length) {
      await stageUniversalShareKitAssets(app, list, {
        anchorEl: btn,
        sourcePluginId: o.sourcePluginId || "",
        sourcePluginName: o.sourcePluginName || "",
        stageId: o.stageId || "",
      });
    }
    syncVisual();
    if (typeof o.onToggled === "function") o.onToggled(true);
  });

  if (win && typeof win.addEventListener === "function") {
    const onCartChange = () => {
      if (btn.isConnected === false) {
        try {
          win.removeEventListener("aporia-capture-cart-changed", onCartChange);
        } catch (_) {}
        return;
      }
      syncVisual();
    };
    win.addEventListener("aporia-capture-cart-changed", onCartChange);
  }
  btn.syncShareKitToggle = syncVisual;
  return btn;
}

// ── Suite-Wide Portable UV Skim Runtime Store, Color Studio & Avionics Widgets ──

const UV_SKIM_SHARED_CSS_REV = "1";
const UV_SKIM_SHARED_CSS_TEXT = `
.aa-uv-prose-well {
  padding: 10px 12px;
  border-radius: 7px;
  border: 1px solid rgba(139, 92, 246, 0.24);
  background: rgba(11, 16, 28, 0.72);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.theme-light .aa-uv-prose-well,
[data-aa-theme="light"] .aa-uv-prose-well {
  background: rgba(248, 250, 252, 0.94);
  border-color: rgba(109, 40, 217, 0.22);
}
.aa-uv-prose-body {
  font-size: 12.6px;
  line-height: 1.58;
  white-space: pre-wrap;
  word-break: break-word;
}
.aa-uv-prose-well.is-uv-on .aa-uv-plain,
.is-aa-uv-skim-on .aa-uv-plain {
  opacity: var(--aa-uv-dim-opacity, 0.72);
  transition: opacity 110ms ease;
}
.aa-uv-tok {
  background: transparent;
  padding: 0;
  border-radius: 0;
  font-weight: 640;
}
.aa-uv-tok.is-uv-query {
  color: var(--aa-uv-query, #5eead4);
}
.aa-uv-tok.is-uv-study {
  color: var(--aa-uv-study, #c4b5fd);
}
.aa-uv-tok.is-uv-methods {
  color: var(--aa-uv-methods, #fcd34d);
}
.aa-uv-tok.is-uv-imrad {
  color: var(--aa-uv-imrad, #7dd3fc);
  font-size: 0.92em;
  font-weight: 760;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}
.aa-uv-tok.is-uv-active-hit {
  outline: 1.5px solid currentColor;
  outline-offset: 2px;
  border-radius: 2px;
}
.aa-uv-imrad-sep {
  opacity: 0.45;
}
::highlight(aa-uv-query) {
  color: var(--aa-uv-query, #5eead4);
  background-color: transparent;
}
::highlight(aa-uv-study) {
  color: var(--aa-uv-study, #c4b5fd);
  background-color: transparent;
}
::highlight(aa-uv-methods) {
  color: var(--aa-uv-methods, #fcd34d);
  background-color: transparent;
}
::highlight(aa-uv-imrad) {
  color: var(--aa-uv-imrad, #7dd3fc);
  background-color: transparent;
}
.aa-uv-tray {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 7px;
  border-top: 1px solid rgba(148, 163, 184, 0.16);
}
.aa-uv-ctrl-row,
.aa-uv-chip-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}
.aa-uv-toolbar-cluster {
  display: inline-flex;
  align-items: center;
  border-radius: 5.5px;
  border: 1px solid rgba(139, 92, 246, 0.34);
  background: rgba(15, 23, 42, 0.78);
  overflow: hidden;
  flex-shrink: 0;
}
.theme-light .aa-uv-toolbar-cluster,
[data-aa-theme="light"] .aa-uv-toolbar-cluster {
  background: rgba(248, 250, 252, 0.96);
  border-color: rgba(109, 40, 217, 0.30);
}
.aa-uv-toolbar-cluster.is-on {
  border-color: rgba(167, 139, 250, 0.62);
  box-shadow: 0 0 0 1px rgba(139, 92, 246, 0.16);
}
.aa-uv-rocker-btn,
.aa-uv-caret-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--text-normal, #e2e8f0);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 650;
  height: 23px;
  padding: 0 7px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.aa-uv-caret-btn {
  padding: 0 5px;
  border-left: 1px solid rgba(148, 163, 184, 0.22);
  font-size: 9.5px;
  opacity: 0.86;
}
.aa-uv-rocker-btn:hover,
.aa-uv-caret-btn:hover {
  background: rgba(139, 92, 246, 0.16);
}
.aa-uv-rocker-led {
  font-size: 9.5px;
  color: rgba(148, 163, 184, 0.65);
}
.aa-uv-toolbar-cluster.is-on .aa-uv-rocker-led,
.aa-uv-standalone-rocker.is-on .aa-uv-rocker-led {
  color: #c4b5fd;
  text-shadow: 0 0 6px rgba(196, 181, 253, 0.72);
}
.theme-light .aa-uv-toolbar-cluster.is-on .aa-uv-rocker-led,
.theme-light .aa-uv-standalone-rocker.is-on .aa-uv-rocker-led {
  color: #6d28d9;
  text-shadow: none;
}
.aa-uv-standalone-rocker {
  appearance: none;
  height: 22px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid rgba(139, 92, 246, 0.36);
  background: rgba(15, 23, 42, 0.75);
  color: var(--text-normal, #e2e8f0);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10.5px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.theme-light .aa-uv-standalone-rocker,
[data-aa-theme="light"] .aa-uv-standalone-rocker {
  background: rgba(248, 250, 252, 0.96);
  color: #1e293b;
}
.aa-uv-standalone-rocker.is-on {
  background: rgba(109, 40, 217, 0.22);
  border-color: rgba(167, 139, 250, 0.62);
}
.theme-light .aa-uv-standalone-rocker.is-on {
  background: rgba(109, 40, 217, 0.10);
  border-color: rgba(109, 40, 217, 0.45);
}
.aa-uv-chan-pill {
  appearance: none;
  height: 22px;
  padding: 0 7px;
  border-radius: 5px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(15, 23, 42, 0.52);
  color: var(--text-muted, #94a3b8);
  font-size: 10.6px;
  font-weight: 620;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.theme-light .aa-uv-chan-pill,
[data-aa-theme="light"] .aa-uv-chan-pill {
  background: rgba(241, 245, 249, 0.9);
  color: #475569;
}
.aa-uv-chan-pill.is-chan-query.is-on {
  color: var(--aa-uv-query, #5eead4);
  background: var(--aa-uv-query-bg, rgba(94, 234, 212, 0.12));
  border-color: var(--aa-uv-query-border, rgba(94, 234, 212, 0.36));
}
.aa-uv-chan-pill.is-chan-study.is-on {
  color: var(--aa-uv-study, #c4b5fd);
  background: var(--aa-uv-study-bg, rgba(196, 181, 253, 0.12));
  border-color: var(--aa-uv-study-border, rgba(196, 181, 253, 0.36));
}
.aa-uv-chan-pill.is-chan-methods.is-on {
  color: var(--aa-uv-methods, #fcd34d);
  background: var(--aa-uv-methods-bg, rgba(252, 211, 77, 0.12));
  border-color: var(--aa-uv-methods-border, rgba(252, 211, 77, 0.36));
}
.aa-uv-chan-pill.is-chan-imrad.is-on {
  color: var(--aa-uv-imrad, #7dd3fc);
  background: var(--aa-uv-imrad-bg, rgba(125, 211, 252, 0.12));
  border-color: var(--aa-uv-imrad-border, rgba(125, 211, 252, 0.36));
}
.aa-uv-chan-pill.is-off {
  opacity: 0.54;
}
.aa-uv-chip {
  display: inline-flex;
  align-items: center;
  border-radius: 4.5px;
  border: 1px solid rgba(148, 163, 184, 0.24);
  background: rgba(15, 23, 42, 0.55);
  overflow: hidden;
  font-size: 10.6px;
}
.theme-light .aa-uv-chip,
[data-aa-theme="light"] .aa-uv-chip {
  background: rgba(241, 245, 249, 0.92);
}
.aa-uv-chip.is-chan-query.is-hit {
  background: var(--aa-uv-query-bg, rgba(94, 234, 212, 0.12));
  border-color: var(--aa-uv-query-border, rgba(94, 234, 212, 0.36));
  color: var(--aa-uv-query, #5eead4);
}
.aa-uv-chip.is-chan-study.is-hit {
  background: var(--aa-uv-study-bg, rgba(196, 181, 253, 0.12));
  border-color: var(--aa-uv-study-border, rgba(196, 181, 253, 0.36));
  color: var(--aa-uv-study, #c4b5fd);
}
.aa-uv-chip.is-zero {
  opacity: 0.58;
}
.aa-uv-chip.is-muted {
  opacity: 0.42;
}
.aa-uv-chip-main,
.aa-uv-chip-act {
  appearance: none;
  border: none;
  background: transparent;
  color: inherit;
  font-size: 10.5px;
  height: 20px;
  padding: 0 5px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  cursor: pointer;
}
.aa-uv-chip-act {
  padding: 0 4px;
  border-left: 1px solid rgba(148, 163, 184, 0.18);
  opacity: 0.75;
}
.aa-uv-chip-act:hover,
.aa-uv-chip-main:hover {
  background: rgba(148, 163, 184, 0.14);
  opacity: 1;
}
.aa-uv-util-btn {
  appearance: none;
  height: 21px;
  padding: 0 7px;
  border-radius: 4.5px;
  border: 1px dashed rgba(148, 163, 184, 0.34);
  background: transparent;
  color: var(--text-muted, #94a3b8);
  font-size: 10.4px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}
.aa-uv-util-btn:hover,
.aa-uv-util-btn.is-active {
  border-style: solid;
  border-color: rgba(167, 139, 250, 0.52);
  color: var(--text-normal, #e2e8f0);
  background: rgba(139, 92, 246, 0.14);
}
.theme-light .aa-uv-util-btn:hover,
.theme-light .aa-uv-util-btn.is-active,
[data-aa-theme="light"] .aa-uv-util-btn.is-active {
  color: #1e293b;
}
.aa-uv-inline-form {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.aa-uv-mini-input {
  height: 21px;
  width: 124px;
  padding: 0 6px;
  border-radius: 4px;
  border: 1px solid rgba(139, 92, 246, 0.45);
  background: rgba(15, 23, 42, 0.9);
  color: #f8fafc;
  font-size: 10.8px;
}
.theme-light .aa-uv-mini-input,
[data-aa-theme="light"] .aa-uv-mini-input {
  background: #ffffff;
  color: #0f172a;
}
.aa-uv-color-studio {
  margin-top: 4px;
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: rgba(9, 14, 26, 0.82);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.theme-light .aa-uv-color-studio,
[data-aa-theme="light"] .aa-uv-color-studio {
  background: rgba(241, 245, 249, 0.95);
  border-color: rgba(148, 163, 184, 0.34);
}
.aa-uv-color-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 9.8px;
  font-weight: 750;
  letter-spacing: 0.05em;
  color: var(--text-muted, #94a3b8);
}
.aa-uv-color-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
}
.aa-uv-color-lbl {
  font-size: 10.8px;
  font-weight: 640;
  min-width: 118px;
}
.aa-uv-swatch-strip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.aa-uv-swatch-dot {
  appearance: none;
  width: 15px;
  height: 15px;
  padding: 0;
  border-radius: 4px;
  border: 1.5px solid rgba(255, 255, 255, 0.22);
  cursor: pointer;
}
.theme-light .aa-uv-swatch-dot,
[data-aa-theme="light"] .aa-uv-swatch-dot {
  border-color: rgba(15, 23, 42, 0.22);
}
.aa-uv-swatch-dot.is-selected {
  outline: 2px solid #f8fafc;
  outline-offset: 1px;
}
.theme-light .aa-uv-swatch-dot.is-selected,
[data-aa-theme="light"] .aa-uv-swatch-dot.is-selected {
  outline-color: #0f172a;
}
.aa-uv-hex-input {
  width: 66px;
  height: 19px;
  padding: 0 5px;
  border-radius: 4px;
  border: 1px solid rgba(148, 163, 184, 0.30);
  background: rgba(15, 23, 42, 0.78);
  color: #e2e8f0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
}
.theme-light .aa-uv-hex-input,
[data-aa-theme="light"] .aa-uv-hex-input {
  background: #ffffff;
  color: #0f172a;
}
.aa-uv-dim-seg {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.aa-uv-dim-btn {
  appearance: none;
  height: 20px;
  padding: 0 7px;
  border-radius: 4px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: transparent;
  color: var(--text-muted, #94a3b8);
  font-size: 10px;
  font-weight: 640;
  cursor: pointer;
}
.aa-uv-dim-btn.is-active {
  background: rgba(139, 92, 246, 0.22);
  border-color: rgba(167, 139, 250, 0.56);
  color: var(--text-normal, #f8fafc);
}
.theme-light .aa-uv-dim-btn.is-active,
[data-aa-theme="light"] .aa-uv-dim-btn.is-active {
  color: #1e293b;
}
.aa-uv-popover {
  position: fixed;
  z-index: 9995;
  width: 388px;
  max-width: calc(100vw - 20px);
  max-height: min(520px, calc(100vh - 24px));
  overflow-y: auto;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid rgba(139, 92, 246, 0.42);
  background: linear-gradient(180deg, #111827 0%, #0b101d 100%);
  color: #e2e8f0;
  box-shadow: 0 16px 38px rgba(2, 6, 23, 0.62);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.aa-uv-popover[data-aa-theme="light"] {
  background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
  color: #0f172a;
  border-color: rgba(109, 40, 217, 0.32);
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.18);
}
.aa-uv-pop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.aa-uv-pop-title {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10.2px;
  font-weight: 800;
  letter-spacing: 0.06em;
  color: #c4b5fd;
}
.aa-uv-popover[data-aa-theme="light"] .aa-uv-pop-title {
  color: #6d28d9;
}
.aa-uv-nav-cluster {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.aa-uv-nav-readout {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  padding: 0 4px;
  opacity: 0.85;
}
`;

function ensureObsidianUvSkimStylesInDoc(doc) {
  const d = doc || (typeof document !== "undefined" ? document : null);
  if (!d || !d.head || typeof d.createElement !== "function") return;
  let el = typeof d.getElementById === "function" ? d.getElementById("aporia-uv-skim-shared-css") : null;
  if (!el) {
    el = d.createElement("style");
    el.id = "aporia-uv-skim-shared-css";
    el.setAttribute("data-aa-rev", UV_SKIM_SHARED_CSS_REV);
    el.textContent = UV_SKIM_SHARED_CSS_TEXT;
    d.head.appendChild(el);
  } else if (el.getAttribute("data-aa-rev") !== UV_SKIM_SHARED_CSS_REV) {
    el.setAttribute("data-aa-rev", UV_SKIM_SHARED_CSS_REV);
    el.textContent = UV_SKIM_SHARED_CSS_TEXT;
  }
}

function resolveObsidianUvLensConfigPath(app) {
  const fname = (pipeCore && pipeCore.APORIA_UV_LENS_FILENAME) || "aporia-uv-lens.json";
  if (typeof getVaultConfigFilePath === "function") {
    return getVaultConfigFilePath(app, fname);
  }
  const dir = String((app && app.vault && app.vault.configDir) || ".obsidian").replace(/\/+$/, "");
  return `${dir}/${fname}`;
}

function getObsidianUvLensStore(app) {
  const effApp = app || (typeof globalThis !== "undefined" && globalThis.app) || null;
  const holder = effApp || (typeof globalThis !== "undefined" ? globalThis : {});
  if (!holder.__aaUvLensStore || !holder.__aaUvLensStore.state) {
    const initState =
      pipeCore && typeof pipeCore.normalizeUvLensState === "function"
        ? pipeCore.normalizeUvLensState({})
        : {
            schema: "aporia-uv-lens-v1",
            uvEnabled: true,
            channels: { query: true, study: true, methods: true, imrad: true },
            channelColors: { query: "teal", study: "violet", methods: "amber", imrad: "sky" },
            dimStrength: "balanced",
            customTerms: [],
            mutedTermIds: [],
            dismissedAutoIds: [],
            termEdits: {},
          };
    holder.__aaUvLensStore = {
      state: initState,
      listeners: new Set(),
      hydrated: false,
      hydrateStarted: false,
      hydratePromise: null,
      persistTimer: null,
      lastWrittenJson: "",
    };
  }
  if (effApp && !holder.__aaUvLensStore.hydrated && !holder.__aaUvLensStore.hydrateStarted) {
    holder.__aaUvLensStore.hydrateStarted = true;
    void ensureObsidianUvLensHydrated(effApp, holder.__aaUvLensStore);
  }
  return holder.__aaUvLensStore;
}

function broadcastObsidianUvLensChanged(app) {
  const store = getObsidianUvLensStore(app);
  if (typeof document !== "undefined" && document.documentElement) {
    applyObsidianUvLensCssVars(document.documentElement, app);
  }
  for (const fn of Array.from(store.listeners)) {
    try {
      fn(store.state);
    } catch (_) {}
  }
}

async function ensureObsidianUvLensHydrated(app, passedStore) {
  const effApp = app || (typeof globalThis !== "undefined" && globalThis.app) || null;
  const store = passedStore || getObsidianUvLensStore(effApp);
  store.hydrateStarted = true;
  if (store.hydrated) return store.state;
  if (store.hydratePromise) return store.hydratePromise;
  const adapter = effApp && effApp.vault && effApp.vault.adapter;
  if (!adapter || typeof adapter.read !== "function") {
    store.hydrated = true;
    return store.state;
  }
  const cfgPath = resolveObsidianUvLensConfigPath(effApp);
  store.hydratePromise = (async () => {
    try {
      const candidates = [cfgPath, `${cfgPath}.bak`];
      for (let i = 0; i < candidates.length; i++) {
        const p = candidates[i];
        const exists = typeof adapter.exists === "function" ? await adapter.exists(p) : true;
        if (!exists) continue;
        const txt = await adapter.read(p);
        if (pipeCore && typeof pipeCore.deserializePersistedUvLens === "function") {
          const res = pipeCore.deserializePersistedUvLens(txt);
          if (res && res.ok) {
            store.state = res.state;
            store.lastWrittenJson = String(txt || "");
            break;
          }
        }
      }
    } catch (_) {
    } finally {
      store.hydrated = true;
      store.hydratePromise = null;
      broadcastObsidianUvLensChanged(effApp);
    }
    return store.state;
  })();
  return store.hydratePromise;
}

async function flushPersistObsidianUvLens(app) {
  const effApp = app || (typeof globalThis !== "undefined" && globalThis.app) || null;
  const store = getObsidianUvLensStore(effApp);
  if (store.persistTimer) {
    clearTimeout(store.persistTimer);
    store.persistTimer = null;
  }
  const adapter = effApp && effApp.vault && effApp.vault.adapter;
  if (!adapter || typeof adapter.write !== "function" || !pipeCore || typeof pipeCore.serializePersistedUvLens !== "function") {
    return false;
  }
  const cfgPath = resolveObsidianUvLensConfigPath(effApp);
  const payload = pipeCore.serializePersistedUvLens(store.state);
  const nextJson = JSON.stringify(payload, null, 2);
  if (nextJson === store.lastWrittenJson) return true;
  const tmpPath = `${cfgPath}.tmp`;
  const bakPath = `${cfgPath}.bak`;
  try {
    await adapter.write(tmpPath, nextJson);
    try {
      const hasPrev = typeof adapter.exists === "function" ? await adapter.exists(cfgPath) : true;
      if (hasPrev && typeof adapter.read === "function") {
        const prevTxt = await adapter.read(cfgPath);
        const check = pipeCore.deserializePersistedUvLens(prevTxt);
        if (check && check.ok) await adapter.write(bakPath, prevTxt);
      }
    } catch (_) {}
    let renamed = false;
    if (typeof adapter.rename === "function") {
      try {
        if (typeof adapter.exists === "function" && (await adapter.exists(cfgPath)) && typeof adapter.remove === "function") {
          await adapter.remove(cfgPath);
        }
        await adapter.rename(tmpPath, cfgPath);
        renamed = true;
      } catch (_) {}
    }
    if (!renamed) {
      await adapter.write(cfgPath, nextJson);
      try {
        if (typeof adapter.remove === "function" && typeof adapter.exists === "function" && (await adapter.exists(tmpPath))) {
          await adapter.remove(tmpPath);
        }
      } catch (_) {}
    }
    store.lastWrittenJson = nextJson;
    return true;
  } catch (_) {
    return false;
  }
}

function schedulePersistObsidianUvLens(app) {
  const store = getObsidianUvLensStore(app);
  if (store.persistTimer) clearTimeout(store.persistTimer);
  store.persistTimer = setTimeout(() => {
    store.persistTimer = null;
    void flushPersistObsidianUvLens(app);
  }, 260);
}

function updateObsidianUvLens(app, mutator) {
  const store = getObsidianUvLensStore(app);
  const draft = JSON.parse(JSON.stringify(store.state));
  if (typeof mutator === "function") {
    const maybe = mutator(draft);
    if (maybe && typeof maybe === "object") {
      store.state =
        pipeCore && typeof pipeCore.normalizeUvLensState === "function"
          ? pipeCore.normalizeUvLensState(maybe)
          : maybe;
    } else {
      store.state =
        pipeCore && typeof pipeCore.normalizeUvLensState === "function"
          ? pipeCore.normalizeUvLensState(draft)
          : draft;
    }
  } else if (mutator && typeof mutator === "object") {
    store.state =
      pipeCore && typeof pipeCore.normalizeUvLensState === "function"
        ? pipeCore.normalizeUvLensState(Object.assign({}, draft, mutator))
        : Object.assign({}, draft, mutator);
  }
  broadcastObsidianUvLensChanged(app);
  schedulePersistObsidianUvLens(app);
  return store.state;
}

function subscribeObsidianUvLens(app, listener) {
  if (typeof listener !== "function") return () => {};
  const store = getObsidianUvLensStore(app);
  store.listeners.add(listener);
  return () => {
    store.listeners.delete(listener);
  };
}

function isObsidianDocLightTheme(docOrEl) {
  const doc =
    docOrEl && docOrEl.nodeType === 9
      ? docOrEl
      : (docOrEl && docOrEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
  if (!doc || !doc.body || !doc.body.classList) return false;
  return doc.body.classList.contains("theme-light") && !doc.body.classList.contains("theme-dark");
}

function applyObsidianUvLensCssVars(targetEl, app, isLightOverride) {
  if (!targetEl || !targetEl.style || typeof targetEl.style.setProperty !== "function") return null;
  if (!pipeCore || typeof pipeCore.resolveUvLensPaletteTokens !== "function") return null;
  const store = getObsidianUvLensStore(app);
  const isLight = typeof isLightOverride === "boolean" ? isLightOverride : isObsidianDocLightTheme(targetEl);
  const pal = pipeCore.resolveUvLensPaletteTokens(store.state);
  const vars = isLight ? pal.cssVarsLight : pal.cssVarsDark;
  for (const [k, v] of Object.entries(vars)) {
    targetEl.style.setProperty(k, v);
  }
  return pal;
}

function resolveObsidianActiveStudyUvContext(app) {
  const effApp = app || (typeof globalThis !== "undefined" && globalThis.app) || null;
  const studyObjectives = [];
  const codebookCodes = [];
  try {
    const plugins = effApp && effApp.plugins && effApp.plugins.plugins;
    const tpt = plugins && plugins["taxonomy-pdf-triage"];
    if (tpt) {
      if (typeof tpt.getCommandCenterWorkspaceState === "function") {
        const ws = tpt.getCommandCenterWorkspaceState() || {};
        if (Array.isArray(ws.objectives)) studyObjectives.push(...ws.objectives);
      } else if (tpt.settings && Array.isArray(tpt.settings.researchObjectives)) {
        studyObjectives.push(...tpt.settings.researchObjectives);
      }
    }
    const qs = plugins && plugins["qualitative-studio"];
    if (qs) {
      const proj = (typeof qs.getActiveProject === "function" && qs.getActiveProject()) || qs.project || (qs.settings && qs.settings.project);
      if (proj && Array.isArray(proj.codes)) {
        codebookCodes.push(...proj.codes);
      }
    }
    const reg =
      (effApp && effApp.__researcherSuiteRegistry) ||
      (typeof globalThis !== "undefined" && globalThis.ResearcherSuiteRegistry) ||
      null;
    if (reg && !studyObjectives.length && typeof reg.getActiveStudyObjectives === "function") {
      const ro = reg.getActiveStudyObjectives();
      if (Array.isArray(ro)) studyObjectives.push(...ro);
    }
  } catch (_) {}
  return { studyObjectives, codebookCodes };
}

function renderObsidianUvColorStudioPanel(hostEl, app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const doc = (hostEl && hostEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
  if (!hostEl || !doc || !pipeCore) return null;
  ensureObsidianUvSkimStylesInDoc(doc);
  const store = getObsidianUvLensStore(app);
  const isLight = isObsidianDocLightTheme(doc);

  const panel = doc.createElement("div");
  panel.className = "aa-uv-color-studio";
  hostEl.appendChild(panel);

  const head = doc.createElement("div");
  head.className = "aa-uv-color-head";
  const titleSpan = doc.createElement("span");
  titleSpan.textContent = "UV LENS COLOR & CONTRAST STUDIO (PORTABLE ACROSS SUITE)";
  head.appendChild(titleSpan);

  const resetColorsBtn = doc.createElement("button");
  resetColorsBtn.type = "button";
  resetColorsBtn.className = "aa-uv-util-btn";
  resetColorsBtn.textContent = "↺ Default Colors";
  resetColorsBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    updateObsidianUvLens(app, (d) => {
      d.channelColors = Object.assign({}, pipeCore.DEFAULT_UV_CHANNEL_COLORS);
      d.dimStrength = "balanced";
    });
    if (typeof o.onChanged === "function") o.onChanged();
  });
  head.appendChild(resetColorsBtn);
  panel.appendChild(head);

  const specs = pipeCore.UV_CHANNEL_SPECS || [];
  const swatches = pipeCore.UV_COLOR_SWATCH_CATALOG || [];

  for (let ci = 0; ci < specs.length; ci++) {
    const spec = specs[ci];
    const curRaw = store.state.channelColors[spec.id] || spec.defaultSwatch;
    const resolved = pipeCore.deriveDualThemeUvColorPair(curRaw, spec.id);

    const row = doc.createElement("div");
    row.className = "aa-uv-color-row";

    const lbl = doc.createElement("span");
    lbl.className = "aa-uv-color-lbl";
    lbl.textContent = spec.label;
    lbl.style.color = isLight ? resolved.lightHex : resolved.darkHex;
    row.appendChild(lbl);

    const strip = doc.createElement("div");
    strip.className = "aa-uv-swatch-strip";
    for (let si = 0; si < swatches.length; si++) {
      const sw = swatches[si];
      const dot = doc.createElement("button");
      dot.type = "button";
      const isSel = typeof curRaw === "string" && curRaw.toLowerCase() === sw.id;
      dot.className = "aa-uv-swatch-dot" + (isSel ? " is-selected" : "");
      dot.style.backgroundColor = isLight ? sw.lightHex : sw.darkHex;
      dot.setAttribute("aria-label", `${spec.label}: ${sw.label}`);
      dot.setAttribute("data-tooltip-delay", "140");
      dot.addEventListener("click", (ev) => {
        ev.stopPropagation();
        updateObsidianUvLens(app, (d) => {
          d.channelColors[spec.id] = sw.id;
        });
        if (typeof o.onChanged === "function") o.onChanged();
      });
      strip.appendChild(dot);
    }

    const hexInp = doc.createElement("input");
    hexInp.type = "text";
    hexInp.className = "aa-uv-hex-input";
    hexInp.value = isLight ? resolved.lightHex : resolved.darkHex;
    hexInp.placeholder = "#rrggbb";
    hexInp.setAttribute("aria-label", `Custom hex color for ${spec.label}`);
    const commitHex = () => {
      const val = String(hexInp.value || "").trim();
      if (pipeCore.parseUvHexToRgb(val)) {
        updateObsidianUvLens(app, (d) => {
          d.channelColors[spec.id] = val.startsWith("#") ? val : "#" + val;
        });
        if (typeof o.onChanged === "function") o.onChanged();
      }
    };
    hexInp.addEventListener("change", commitHex);
    hexInp.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        commitHex();
      }
    });
    strip.appendChild(hexInp);
    row.appendChild(strip);
    panel.appendChild(row);
  }

  const dimRow = doc.createElement("div");
  dimRow.className = "aa-uv-color-row";
  const dimLbl = doc.createElement("span");
  dimLbl.className = "aa-uv-color-lbl";
  dimLbl.textContent = "Unlit Prose Contrast";
  dimRow.appendChild(dimLbl);

  const dimSeg = doc.createElement("div");
  dimSeg.className = "aa-uv-dim-seg";
  const dimKeys = ["subtle", "balanced", "deep"];
  for (let di = 0; di < dimKeys.length; di++) {
    const dk = dimKeys[di];
    const preset = pipeCore.UV_DIM_STRENGTH_PRESETS[dk];
    if (!preset) continue;
    const db = doc.createElement("button");
    db.type = "button";
    db.className = "aa-uv-dim-btn" + (store.state.dimStrength === dk ? " is-active" : "");
    db.textContent = preset.label;
    db.addEventListener("click", (ev) => {
      ev.stopPropagation();
      updateObsidianUvLens(app, (d) => {
        d.dimStrength = dk;
      });
      if (typeof o.onChanged === "function") o.onChanged();
    });
    dimSeg.appendChild(db);
  }
  dimRow.appendChild(dimSeg);
  panel.appendChild(dimRow);
  return panel;
}

function renderObsidianUvLensControlsBody(hostEl, app, extracted, segRes, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const doc = (hostEl && hostEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
  if (!hostEl || !doc || !pipeCore) return;
  const store = getObsidianUvLensStore(app);
  const st = store.state;
  const rerender = () => {
    if (typeof o.onChanged === "function") o.onChanged();
  };

  const ctrlRow = doc.createElement("div");
  ctrlRow.className = "aa-uv-ctrl-row";
  hostEl.appendChild(ctrlRow);

  if (o.includeRocker !== false) {
    const rocker = doc.createElement("button");
    rocker.type = "button";
    rocker.className = "aa-uv-standalone-rocker" + (st.uvEnabled ? " is-on" : "");
    rocker.setAttribute("aria-pressed", st.uvEnabled ? "true" : "false");
    rocker.setAttribute(
      "aria-label",
      st.uvEnabled
        ? "UV Skim letter-only illumination ON — click to view plain prose"
        : "UV Skim OFF — click to illuminate active concepts & methods"
    );
    const led = doc.createElement("span");
    led.className = "aa-uv-rocker-led";
    led.textContent = st.uvEnabled ? "●" : "○";
    const txt = doc.createElement("span");
    txt.textContent = "UV | " + (st.uvEnabled ? "ON" : "OFF");
    rocker.appendChild(led);
    rocker.appendChild(txt);
    rocker.addEventListener("click", (ev) => {
      ev.stopPropagation();
      updateObsidianUvLens(app, (d) => {
        d.uvEnabled = !d.uvEnabled;
      });
      rerender();
    });
    ctrlRow.appendChild(rocker);
  }

  const counts = (segRes && segRes.channelCounts) || { query: 0, study: 0, methods: 0, imrad: 0 };
  const chanDefs = [
    { id: "query", label: "Query", count: counts.query || 0 },
    { id: "study", label: "Study", count: counts.study || 0 },
    { id: "methods", label: "Methods & N=", count: counts.methods || 0 },
    { id: "imrad", label: "Landmarks", count: counts.imrad || 0 },
  ];
  for (let ci = 0; ci < chanDefs.length; ci++) {
    const cd = chanDefs[ci];
    const isOn = st.channels[cd.id] !== false;
    const cb = doc.createElement("button");
    cb.type = "button";
    cb.className =
      `aa-uv-chan-pill is-chan-${cd.id}` + (isOn && st.uvEnabled ? " is-on" : "") + (!isOn ? " is-off" : "");
    cb.setAttribute("aria-pressed", isOn ? "true" : "false");
    cb.textContent = `${isOn ? "●" : "○"} ${cd.label} · ${cd.count}`;
    cb.addEventListener("click", (ev) => {
      ev.stopPropagation();
      updateObsidianUvLens(app, (d) => {
        d.channels[cd.id] = !(d.channels[cd.id] !== false);
        if (d.channels[cd.id] && !d.uvEnabled) d.uvEnabled = true;
      });
      rerender();
    });
    ctrlRow.appendChild(cb);
  }

  const colorBtn = doc.createElement("button");
  colorBtn.type = "button";
  colorBtn.className = "aa-uv-util-btn" + (o.colorStudioOpen ? " is-active" : "");
  colorBtn.textContent = "🎨 Colors";
  colorBtn.setAttribute("aria-label", "Personalize UV Skim channel colors & unlit prose contrast");
  colorBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (typeof o.onToggleColorStudio === "function") o.onToggleColorStudio();
  });
  ctrlRow.appendChild(colorBtn);

  const chipRow = doc.createElement("div");
  chipRow.className = "aa-uv-chip-row";
  hostEl.appendChild(chipRow);

  const terms = (extracted && Array.isArray(extracted.terms)) ? extracted.terms : [];
  const mutedSet = new Set((st.mutedTermIds || []).map((x) => String(x).toLowerCase()));
  for (let ti = 0; ti < terms.length; ti++) {
    const term = terms[ti];
    const hits = (segRes && segRes.termCounts && segRes.termCounts[term.id]) || 0;
    if (o.editingTermId === term.id) {
      const form = doc.createElement("div");
      form.className = "aa-uv-inline-form";
      const inp = doc.createElement("input");
      inp.type = "text";
      inp.className = "aa-uv-mini-input";
      inp.value = term.label;
      const commit = () => {
        const nextVal = String(inp.value || "").replace(/\s+/g, " ").trim();
        if (nextVal) {
          updateObsidianUvLens(app, (d) => {
            if (term.isCustom) {
              d.customTerms = (d.customTerms || []).map((ct) => {
                const rawLbl = typeof ct === "string" ? ct : (ct && ct.label) || "";
                if (rawLbl.toLowerCase() === term.originalLabel.toLowerCase()) {
                  return typeof ct === "object" && ct ? Object.assign({}, ct, { label: nextVal }) : nextVal;
                }
                return ct;
              });
            } else {
              if (!d.termEdits) d.termEdits = {};
              d.termEdits[term.id] = nextVal;
            }
          });
        }
        if (typeof o.onSetEditingTermId === "function") o.onSetEditingTermId("");
        rerender();
      };
      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          commit();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof o.onSetEditingTermId === "function") o.onSetEditingTermId("");
          rerender();
        }
      });
      const okB = doc.createElement("button");
      okB.type = "button";
      okB.className = "aa-uv-util-btn";
      okB.textContent = "✓";
      okB.addEventListener("click", (ev) => {
        ev.stopPropagation();
        commit();
      });
      form.appendChild(inp);
      form.appendChild(okB);
      chipRow.appendChild(form);
      setTimeout(() => {
        try { if (inp.isConnected) inp.focus(); } catch (_) {}
      }, 15);
      continue;
    }

    const chip = doc.createElement("div");
    chip.className =
      `aa-uv-chip is-chan-${term.channel}` +
      (term.muted ? " is-muted" : hits > 0 ? " is-hit" : " is-zero") +
      (term.isCustom ? " is-custom" : "");

    const mainB = doc.createElement("button");
    mainB.type = "button";
    mainB.className = "aa-uv-chip-main";
    mainB.textContent = `${term.muted ? "○" : "●"} ${term.label} · ${hits}`;
    mainB.setAttribute("aria-label", `${term.muted ? "Unmute" : "Mute"} "${term.label}" (${hits} hits) · Double-click or ✎ to edit`);
    mainB.addEventListener("click", (ev) => {
      ev.stopPropagation();
      updateObsidianUvLens(app, (d) => {
        const cur = new Set((d.mutedTermIds || []).map((x) => String(x).toLowerCase()));
        const k = term.id.toLowerCase();
        if (cur.has(k) || mutedSet.has(k)) cur.delete(k);
        else cur.add(k);
        d.mutedTermIds = Array.from(cur);
      });
      rerender();
    });
    mainB.addEventListener("dblclick", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof o.onSetEditingTermId === "function") o.onSetEditingTermId(term.id);
      rerender();
    });
    chip.appendChild(mainB);

    if (typeof o.onSetEditingTermId === "function") {
      const edB = doc.createElement("button");
      edB.type = "button";
      edB.className = "aa-uv-chip-act";
      edB.textContent = "✎";
      edB.setAttribute("aria-label", `Edit "${term.label}"`);
      edB.addEventListener("click", (ev) => {
        ev.stopPropagation();
        o.onSetEditingTermId(term.id);
        rerender();
      });
      chip.appendChild(edB);
    }

    const rmB = doc.createElement("button");
    rmB.type = "button";
    rmB.className = "aa-uv-chip-act";
    rmB.textContent = "×";
    rmB.setAttribute("aria-label", `${term.isCustom ? "Remove" : "Dismiss"} "${term.label}"`);
    rmB.addEventListener("click", (ev) => {
      ev.stopPropagation();
      updateObsidianUvLens(app, (d) => {
        if (term.isCustom) {
          d.customTerms = (d.customTerms || []).filter((ct) => {
            const rawLbl = typeof ct === "string" ? ct : (ct && ct.label) || "";
            return rawLbl.toLowerCase() !== term.originalLabel.toLowerCase();
          });
        } else {
          d.dismissedAutoIds = (d.dismissedAutoIds || []).concat([term.id]);
        }
      });
      rerender();
    });
    chip.appendChild(rmB);
    chipRow.appendChild(chip);
  }

  if (o.addingTermOpen) {
    const addForm = doc.createElement("div");
    addForm.className = "aa-uv-inline-form";
    const addInp = doc.createElement("input");
    addInp.type = "text";
    addInp.className = "aa-uv-mini-input";
    addInp.placeholder = "Word or phrase…";
    const commitAdd = () => {
      const clean = String(addInp.value || "").replace(/\s+/g, " ").trim();
      if (clean) {
        updateObsidianUvLens(app, (d) => {
          d.customTerms = (d.customTerms || []).concat([clean]);
          d.uvEnabled = true;
        });
      }
      if (typeof o.onSetAddingTermOpen === "function") o.onSetAddingTermOpen(false);
      rerender();
    };
    addInp.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        commitAdd();
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof o.onSetAddingTermOpen === "function") o.onSetAddingTermOpen(false);
        rerender();
      }
    });
    const addOk = doc.createElement("button");
    addOk.type = "button";
    addOk.className = "aa-uv-util-btn";
    addOk.textContent = "Add";
    addOk.addEventListener("click", (ev) => {
      ev.stopPropagation();
      commitAdd();
    });
    addForm.appendChild(addInp);
    addForm.appendChild(addOk);
    chipRow.appendChild(addForm);
    setTimeout(() => {
      try { if (addInp.isConnected) addInp.focus(); } catch (_) {}
    }, 15);
  } else if (typeof o.onSetAddingTermOpen === "function") {
    const plusB = doc.createElement("button");
    plusB.type = "button";
    plusB.className = "aa-uv-util-btn";
    plusB.textContent = "+ Term";
    plusB.setAttribute("aria-label", "Add a custom word or phrase to your portable Suite UV Lens");
    plusB.addEventListener("click", (ev) => {
      ev.stopPropagation();
      o.onSetAddingTermOpen(true);
      rerender();
    });
    chipRow.appendChild(plusB);
  }

  const hasEditsOrMutes =
    Boolean(extracted && extracted.hasDismissedAutoTerms) ||
    (st.mutedTermIds && st.mutedTermIds.length > 0) ||
    (st.termEdits && Object.keys(st.termEdits).length > 0);
  if (hasEditsOrMutes) {
    const rstB = doc.createElement("button");
    rstB.type = "button";
    rstB.className = "aa-uv-util-btn";
    rstB.textContent = "↺";
    rstB.setAttribute("aria-label", "Restore muted/edited/dismissed auto terms");
    rstB.addEventListener("click", (ev) => {
      ev.stopPropagation();
      updateObsidianUvLens(app, (d) => {
        d.mutedTermIds = [];
        d.dismissedAutoIds = [];
        d.termEdits = {};
      });
      rerender();
    });
    chipRow.appendChild(rstB);
  }

  if (o.colorStudioOpen) {
    renderObsidianUvColorStudioPanel(hostEl, app, { onChanged: rerender });
  }
}

function renderObsidianUvSkimProseBlock(hostEl, app, rawText, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const doc = (hostEl && hostEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
  if (!hostEl || !doc || !pipeCore) return null;
  ensureObsidianUvSkimStylesInDoc(doc);

  const well = doc.createElement("div");
  well.className = "aa-uv-prose-well" + (o.extraClass ? " " + o.extraClass : "");
  hostEl.appendChild(well);

  const uiState = {
    colorStudioOpen: false,
    addingTermOpen: false,
    editingTermId: "",
  };

  const paint = () => {
    while (well.firstChild) well.removeChild(well.firstChild);
    applyObsidianUvLensCssVars(well, app);
    const store = getObsidianUvLensStore(app);
    const st = store.state;
    well.classList.toggle("is-uv-on", Boolean(st.uvEnabled));
    well.classList.toggle("is-uv-off", !st.uvEnabled);

    const studyCtx = resolveObsidianActiveStudyUvContext(app);
    const extracted = pipeCore.extractSuiteUvSkimTerms({
      queryText: o.queryText || "",
      seedLabel: o.seedLabel || "",
      localFilter: o.localFilter || "",
      documentTitle: o.documentTitle || "",
      customTerms: st.customTerms,
      studyObjectives: (o.studyObjectives && o.studyObjectives.length ? o.studyObjectives : studyCtx.studyObjectives),
      codebookCodes: (o.codebookCodes && o.codebookCodes.length ? o.codebookCodes : studyCtx.codebookCodes),
      dismissedAutoIds: st.dismissedAutoIds,
      mutedTermIds: st.mutedTermIds,
      termEdits: st.termEdits,
    });
    const segRes = pipeCore.segmentTextForUvSkim(rawText, {
      uvEnabled: st.uvEnabled,
      channels: st.channels,
      terms: extracted.terms,
      mode: o.mode || "abstract",
    });

    const prose = doc.createElement("div");
    prose.className = "aa-uv-prose-body";
    const segs = Array.isArray(segRes.segments) ? segRes.segments : [];
    for (let si = 0; si < segs.length; si++) {
      const seg = segs[si];
      if (!seg || !seg.text) continue;
      if (seg.kind === "plain") {
        const sp = doc.createElement("span");
        sp.className = "aa-uv-plain";
        sp.textContent = seg.text;
        prose.appendChild(sp);
      } else if (seg.kind === "imrad") {
        if (si > 0 && o.mode !== "transcript") {
          const prevTxt = String((segs[si - 1] && segs[si - 1].text) || "");
          if (prevTxt && !/\n\s*$/.test(prevTxt)) {
            const sep = doc.createElement("span");
            sep.className = "aa-uv-imrad-sep";
            sep.textContent = /\s$/.test(prevTxt) ? "· " : " · ";
            prose.appendChild(sep);
          }
        }
        const sp = doc.createElement("span");
        sp.className = "aa-uv-tok is-uv-imrad";
        sp.textContent = seg.text;
        prose.appendChild(sp);
      } else {
        const sp = doc.createElement("span");
        sp.className = "aa-uv-tok is-uv-" + seg.kind;
        sp.textContent = seg.text;
        if (seg.termId) sp.setAttribute("data-uv-term-id", seg.termId);
        prose.appendChild(sp);
      }
    }
    well.appendChild(prose);

    if (o.showTray !== false) {
      const tray = doc.createElement("div");
      tray.className = "aa-uv-tray";
      well.appendChild(tray);
      renderObsidianUvLensControlsBody(tray, app, extracted, segRes, {
        includeRocker: true,
        colorStudioOpen: uiState.colorStudioOpen,
        addingTermOpen: uiState.addingTermOpen,
        editingTermId: uiState.editingTermId,
        onToggleColorStudio: () => {
          uiState.colorStudioOpen = !uiState.colorStudioOpen;
          paint();
        },
        onSetAddingTermOpen: (v) => {
          uiState.addingTermOpen = Boolean(v);
        },
        onSetEditingTermId: (id) => {
          uiState.editingTermId = String(id || "");
        },
        onChanged: () => {
          paint();
          if (typeof o.onChanged === "function") o.onChanged();
        },
      });
    }
  };

  paint();
  const unsub = subscribeObsidianUvLens(app, () => {
    if (!well.isConnected) {
      unsub();
      return;
    }
    paint();
  });
  well._aaUnsubUvLens = unsub;
  return well;
}

function createObsidianUvToolbarControl(hostEl, app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const doc = (hostEl && hostEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
  if (!hostEl || !doc || !pipeCore) return null;
  ensureObsidianUvSkimStylesInDoc(doc);

  const cluster = doc.createElement("div");
  cluster.className = "aa-uv-toolbar-cluster" + (o.extraClass ? " " + o.extraClass : "");
  hostEl.appendChild(cluster);

  const rockerBtn = doc.createElement("button");
  rockerBtn.type = "button";
  rockerBtn.className = "aa-uv-rocker-btn";
  const ledSpan = doc.createElement("span");
  ledSpan.className = "aa-uv-rocker-led";
  const lblSpan = doc.createElement("span");
  rockerBtn.appendChild(ledSpan);
  rockerBtn.appendChild(lblSpan);

  const caretBtn = doc.createElement("button");
  caretBtn.type = "button";
  caretBtn.className = "aa-uv-caret-btn";
  caretBtn.textContent = "▾";
  caretBtn.setAttribute("aria-haspopup", "dialog");
  caretBtn.setAttribute("aria-expanded", "false");
  caretBtn.setAttribute("aria-label", "Open UV Skim Word Lens & Color Studio");

  cluster.appendChild(rockerBtn);
  cluster.appendChild(caretBtn);

  const isActiveFn = () => {
    if (typeof o.getEnabled === "function") return Boolean(o.getEnabled());
    return Boolean(getObsidianUvLensStore(app).state.uvEnabled);
  };

  const syncClusterVisual = () => {
    const on = isActiveFn();
    cluster.classList.toggle("is-on", on);
    ledSpan.textContent = on ? "●" : "○";
    const hitBadge = typeof o.getHitCount === "function" ? Number(o.getHitCount()) || 0 : 0;
    lblSpan.textContent = on ? (hitBadge > 0 ? `UV · ${hitBadge}` : "UV | ON") : "UV";
    rockerBtn.setAttribute("aria-pressed", on ? "true" : "false");
    rockerBtn.setAttribute(
      "aria-label",
      on
        ? "UV Skim ON ($0.00 non-destructive optical skimming) — click to turn OFF, or ▾ for Word Lens & Colors"
        : "Turn ON UV Skim optical concept & methods illumination ($0.00, zero permanent highlights)"
    );
  };
  syncClusterVisual();

  rockerBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    const next = !isActiveFn();
    if (typeof o.setEnabled === "function") {
      o.setEnabled(next);
    } else {
      updateObsidianUvLens(app, (d) => {
        d.uvEnabled = next;
      });
    }
    syncClusterVisual();
    if (typeof o.onToggled === "function") o.onToggled(next);
  });

  let popCleanup = null;
  const closePop = () => {
    if (typeof popCleanup === "function") {
      const fn = popCleanup;
      popCleanup = null;
      fn();
    }
  };

  caretBtn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (popCleanup) {
      closePop();
      return;
    }
    const isLight = isObsidianDocLightTheme(doc);
    const pop = doc.createElement("div");
    pop.className = "aa-uv-popover";
    pop.setAttribute("data-aa-theme", isLight ? "light" : "dark");
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "UV Skim Word Lens & Color Studio");

    const uiState = {
      colorStudioOpen: false,
      addingTermOpen: false,
      editingTermId: "",
    };

    const paintPop = () => {
      while (pop.firstChild) pop.removeChild(pop.firstChild);
      applyObsidianUvLensCssVars(pop, app, isLight);
      const st = getObsidianUvLensStore(app).state;
      const sampleText = typeof o.getSampleText === "function" ? String(o.getSampleText() || "") : "";
      const ctxExtra = (typeof o.getContext === "function" ? o.getContext() : null) || {};
      const studyCtx = resolveObsidianActiveStudyUvContext(app);
      const extracted = pipeCore.extractSuiteUvSkimTerms({
        queryText: ctxExtra.queryText || "",
        seedLabel: ctxExtra.seedLabel || "",
        localFilter: ctxExtra.localFilter || "",
        documentTitle: ctxExtra.documentTitle || "",
        customTerms: st.customTerms,
        studyObjectives: ctxExtra.studyObjectives || studyCtx.studyObjectives,
        codebookCodes: ctxExtra.codebookCodes || studyCtx.codebookCodes,
        dismissedAutoIds: st.dismissedAutoIds,
        mutedTermIds: st.mutedTermIds,
        termEdits: st.termEdits,
      });
      const segRes = pipeCore.segmentTextForUvSkim(sampleText, {
        uvEnabled: isActiveFn(),
        channels: st.channels,
        terms: extracted.terms,
        mode: o.mode || "article",
      });

      const head = doc.createElement("div");
      head.className = "aa-uv-pop-head";
      const title = doc.createElement("span");
      title.className = "aa-uv-pop-title";
      title.textContent = o.popoverTitle || "UV SKIM WORD LENS & COLOR STUDIO";
      head.appendChild(title);

      if (typeof o.onNavigateHit === "function") {
        const nav = doc.createElement("div");
        nav.className = "aa-uv-nav-cluster";
        const prevB = doc.createElement("button");
        prevB.type = "button";
        prevB.className = "aa-uv-util-btn";
        prevB.textContent = "‹";
        prevB.setAttribute("aria-label", "Previous UV match");
        const readout = doc.createElement("span");
        readout.className = "aa-uv-nav-readout";
        const navInfo = typeof o.getNavStatus === "function" ? o.getNavStatus() : null;
        readout.textContent = navInfo ? `${navInfo.current}/${navInfo.total}` : `${segRes.totalHits || 0} hits`;
        const nextB = doc.createElement("button");
        nextB.type = "button";
        nextB.className = "aa-uv-util-btn";
        nextB.textContent = "›";
        nextB.setAttribute("aria-label", "Next UV match");
        prevB.addEventListener("click", (e2) => {
          e2.stopPropagation();
          o.onNavigateHit(-1);
          paintPop();
        });
        nextB.addEventListener("click", (e2) => {
          e2.stopPropagation();
          o.onNavigateHit(1);
          paintPop();
        });
        nav.appendChild(prevB);
        nav.appendChild(readout);
        nav.appendChild(nextB);
        head.appendChild(nav);
      }
      pop.appendChild(head);

      renderObsidianUvLensControlsBody(pop, app, extracted, segRes, {
        includeRocker: typeof o.getEnabled !== "function",
        colorStudioOpen: uiState.colorStudioOpen,
        addingTermOpen: uiState.addingTermOpen,
        editingTermId: uiState.editingTermId,
        onToggleColorStudio: () => {
          uiState.colorStudioOpen = !uiState.colorStudioOpen;
          paintPop();
        },
        onSetAddingTermOpen: (v) => {
          uiState.addingTermOpen = Boolean(v);
        },
        onSetEditingTermId: (id) => {
          uiState.editingTermId = String(id || "");
        },
        onChanged: () => {
          syncClusterVisual();
          if (typeof o.onLensChanged === "function") o.onLensChanged();
          paintPop();
        },
      });
    };

    paintPop();
    const mountHost =
      (typeof caretBtn.closest === "function" && caretBtn.closest(".modal-container")) || doc.body;
    mountHost.appendChild(pop);
    caretBtn.setAttribute("aria-expanded", "true");

    const rect = typeof caretBtn.getBoundingClientRect === "function"
      ? caretBtn.getBoundingClientRect()
      : { left: 40, bottom: 40, right: 80, top: 20 };
    const win = doc.defaultView || (typeof window !== "undefined" ? window : null);
    const vw = (win && win.innerWidth) || 1200;
    const vh = (win && win.innerHeight) || 800;
    const pw = 388;
    let left = Math.round(rect.right - pw);
    if (left < 10) left = Math.max(10, Math.round(rect.left));
    if (left + pw > vw - 10) left = Math.max(10, vw - pw - 10);
    let top = Math.round(rect.bottom + 6);
    if (top + 320 > vh - 10 && rect.top > 330) {
      top = Math.max(10, Math.round(rect.top - 310));
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;

    const onDown = (e2) => {
      const t = e2 && e2.target;
      if (t && ((typeof pop.contains === "function" && pop.contains(t)) || (typeof cluster.contains === "function" && cluster.contains(t)))) {
        return;
      }
      closePop();
    };
    const onKey = (e2) => {
      if (e2.key === "Escape") {
        e2.preventDefault();
        e2.stopPropagation();
        if (typeof e2.stopImmediatePropagation === "function") e2.stopImmediatePropagation();
        closePop();
      }
    };
    doc.addEventListener("mousedown", onDown, true);
    doc.addEventListener("keydown", onKey, true);
    popCleanup = () => {
      doc.removeEventListener("mousedown", onDown, true);
      doc.removeEventListener("keydown", onKey, true);
      caretBtn.setAttribute("aria-expanded", "false");
      if (pop.parentNode) pop.parentNode.removeChild(pop);
    };
  });

  const unsub = subscribeObsidianUvLens(app, () => {
    if (!cluster.isConnected) {
      closePop();
      unsub();
      return;
    }
    syncClusterVisual();
  });

  cluster.syncUvCluster = syncClusterVisual;
  cluster.closeUvPopover = closePop;
  return cluster;
}

function applyObsidianCssHighlightsUvSkim(doc, rootEl, app, opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const d = doc || (rootEl && rootEl.ownerDocument) || (typeof document !== "undefined" ? document : null);
  const win = (d && d.defaultView) || (typeof window !== "undefined" ? window : null);
  const gObj = typeof globalThis !== "undefined" ? globalThis : null;
  const cssObj = (win && win.CSS) || (gObj && gObj.CSS) || null;
  const HighlightCtor =
    (win && win.Highlight) || (gObj && typeof gObj.Highlight === "function" ? gObj.Highlight : null);
  const names = ["aa-uv-query", "aa-uv-study", "aa-uv-methods", "aa-uv-imrad"];
  if (!d || !rootEl || !pipeCore) return { supported: false, totalHits: 0, ranges: [] };
  ensureObsidianUvSkimStylesInDoc(d);
  applyObsidianUvLensCssVars(d.documentElement || rootEl, app);

  const clearHighlights = () => {
    rootEl.classList.remove("is-aa-uv-skim-on");
    if (cssObj && cssObj.highlights) {
      for (let i = 0; i < names.length; i++) cssObj.highlights.delete(names[i]);
    }
  };

  const st = getObsidianUvLensStore(app).state;
  const active = o.enabled !== undefined ? Boolean(o.enabled) : Boolean(st.uvEnabled);
  if (!active || !cssObj || !cssObj.highlights || !HighlightCtor || typeof d.createTreeWalker !== "function") {
    clearHighlights();
    return { supported: Boolean(cssObj && cssObj.highlights && HighlightCtor), totalHits: 0, ranges: [] };
  }

  const studyCtx = resolveObsidianActiveStudyUvContext(app);
  const extracted = pipeCore.extractSuiteUvSkimTerms({
    queryText: o.queryText || "",
    seedLabel: o.seedLabel || "",
    localFilter: o.localFilter || "",
    documentTitle: o.documentTitle || "",
    customTerms: st.customTerms,
    studyObjectives: o.studyObjectives || studyCtx.studyObjectives,
    codebookCodes: o.codebookCodes || studyCtx.codebookCodes,
    dismissedAutoIds: st.dismissedAutoIds,
    mutedTermIds: st.mutedTermIds,
    termEdits: st.termEdits,
  });

  const buckets = { query: [], study: [], methods: [], imrad: [] };
  const orderedRanges = [];
  const skipSelector =
    o.skipSelector ||
    "mark, code, pre, .callout[data-callout^='tnt-'], .cm-callout, .tnt-coded-block, .aa-uv-tray, .aa-uv-popover";

  const NF = (win && win.NodeFilter) || (gObj && gObj.NodeFilter) || { SHOW_TEXT: 4 };
  const walker = d.createTreeWalker(rootEl, NF.SHOW_TEXT || 4);
  let node;
  while ((node = walker.nextNode())) {
    const val = node.nodeValue;
    if (!val || val.trim().length < 2) continue;
    const parent = node.parentElement;
    if (!parent) continue;
    if (typeof parent.closest === "function" && parent.closest(skipSelector)) continue;
    const segRes = pipeCore.segmentTextForUvSkim(val, {
      uvEnabled: true,
      channels: st.channels,
      terms: extracted.terms,
      mode: o.mode || "note",
    });
    const matches = Array.isArray(segRes.matches) ? segRes.matches : [];
    for (let mi = 0; mi < matches.length; mi++) {
      const m = matches[mi];
      if (!buckets[m.kind]) continue;
      try {
        const rng = d.createRange();
        rng.setStart(node, m.start);
        rng.setEnd(node, m.end);
        buckets[m.kind].push(rng);
        orderedRanges.push(rng);
      } catch (_) {}
    }
  }

  for (const ch of ["query", "study", "methods", "imrad"]) {
    const hName = "aa-uv-" + ch;
    if (buckets[ch].length > 0) {
      cssObj.highlights.set(hName, new HighlightCtor(...buckets[ch]));
    } else {
      cssObj.highlights.delete(hName);
    }
  }
  rootEl.classList.add("is-aa-uv-skim-on");
  return { supported: true, totalHits: orderedRanges.length, ranges: orderedRanges };
}

if (typeof globalThis !== "undefined") {
  globalThis.__aaOpenFrontmatterSchemaModal = openFrontmatterSchemaModal;
}

module.exports = {
  AporiaFrontmatterSchemaModal,
  openFrontmatterSchemaModal,
  openAporiaChartLightbox,
  enhanceAporiaChartStage,
  bindUniversalChartStagesInDoc,
  ensureFrontmatterPropertyMapLoaded,
  saveFrontmatterPropertyMapToVault,
  ensureSuiteRibbonConsolidator,
  teardownSuiteRibbonConsolidator,
  ensureSuiteObsidianProtocolBridge,
  handleSuiteObsidianProtocolAction,
  findVaultLiteratureNoteByZoteroRef,
  setSuiteRibbonMode,
  isSuiteRibbonConsolidatedActive,
  openAporiaSuiteOrbMenu,
  handleAporiaOrbActivation,
  openAporiaCommandCenterFromOrb,
  getSuiteOrbPipelineSpecs,
  syncCollapsedSidebarsInDoc,
  isSidebarRollupCollapsed,
  setSidebarRollupCollapsed,
  getSidebarLaunchMode,
  setSidebarLaunchMode,
  captureSidebarStackPreState,
  popSidebarLeafToVerticalStack,
  mergeSidebarLeafIntoTabGroup,
  mergeAllSidebarLeavesToTabs,
  describeSidebarLeafStackState,
  finalizeOpenedSidebarLeaf,
  finalizeSidebarCompanionPlacement,
  forceExpandRightSidebarLeaf,
  toggleOrPrepareRightSidebarCompanion,
  moveSidebarGroupInSplit,
  moveSidebarGroupToSplitIndex,
  renderYamlSchemaBentoSVG,
  AporiaPipelineGuideModal,
  AporiaStudioGuideModal,
  AporiaOfflineIssueModal,
  SuiteComponentPickerModal,
  openSuiteComponentPickerModal,
  renderTargetComponentTriggerButton,
  getObsidianCaptureCartStore,
  getObsidianShareKitCartStore,
  ensureObsidianAtelierCartHydrated,
  ensureObsidianAtelierCartUnloadOwner,
  schedulePersistObsidianAtelierCart,
  flushPersistObsidianAtelierCart,
  openObsidianFileTarget,
  openObsidianPdfTarget,
  pairButtonWithDualOpenPopout,
  renderObsidianDualOpenCluster,
  createAvionicsSelect,
  closeActiveAvionicsPopovers,
  replaceSettingDropdownWithAvionicsSelect,
  createAvionicsRockerSwitch,
  renderSemicircularAvionicsGaugeSvg,
  mountAvionicsSvg,
  bindObsidianShareKitToggle,
  stageUniversalShareKitAssets,
  unstageUniversalShareKitAssets,
  clearUniversalShareKitCart,
  openShareKitItemLightbox,
  downloadObsidianShareKitZip,
  notifyCaptureCartChanged,
  triggerSuiteWideBlurredSnap,
  readCartImageFromClipboard,
  collectSensitiveDomHintRects,
  renderTrueRatioBlackoutCanvas,
  renumberCartItems,
  autoSmartBlackoutCartItems,
  openCartImageLightbox,
  openCaptureCartDrawer,
  appendCaptureCartButton,
  recordWorkspaceNavState,
  bindWorkspaceNavButtons,
  openWorkspaceMoreMenu,
  showTrackedWorkspaceMenu,
  dismissActiveWorkspaceMenu,
  installSuiteMultiWindowMenuGuard,
  teardownSuiteMultiWindowMenuGuard,
  syncActiveWindowForTarget,
  dismissOrphanDomMenusInDoc,
  openPipelineGuideModal,
  openStudioGuideModal,
  appendGuideRichText,
  openModalInHostDoc,
  isTopmostModalInDoc,
  copyTextInHostWindow,
  ensureAccessibleModalClose,
  appendPipelineStagePill,
  CANONICAL_SUITE_DOCK_DEFS,
  renderSuiteCompanionDock,
  renderUnifiedHeader,
  appendUnifiedPathChip,
  revealVaultPathInExplorer,
  triggerExplorerRevealSpotlight,
  teardownFloatingSuiteDocks,
  teardownSuiteWorkspaceHistoryIfEmpty,
  openSuiteDoctorOrFallback,
  appendSuiteDoctorButton,
  appendBetaBadge,
  renderCopySheetsSvg,
  mountCopySheetsIcon,
  showWindowAwareNotice,
  mountGuideQuestionIcon,
  renderHelpCircleSvg,
  renderDoctorPulseSvg,
  scrubFallbackText,
  neutralizeFallbackBreakouts,
  containsIrbShieldSchemaText,
  UNIFIED_IRB_SCHEMA_RE,
  getObsidianChronicleRuntime,
  collectObsidianLiveLevelReport,
  appendStudyChronicleButton,
  scheduleInWin,
  cancelInWin,
  rafInWin,
  cancelRafInWin,
  readCartImageFromClipboardDetailed,
  hasValidRasterMagicBytes,
  isValidRasterDataUrl,
  isBlockedIrbFile,
  getObsidianUvLensStore,
  ensureObsidianUvLensHydrated,
  flushPersistObsidianUvLens,
  updateObsidianUvLens,
  subscribeObsidianUvLens,
  applyObsidianUvLensCssVars,
  resolveObsidianActiveStudyUvContext,
  ensureObsidianUvSkimStylesInDoc,
  renderObsidianUvColorStudioPanel,
  renderObsidianUvSkimProseBlock,
  createObsidianUvToolbarControl,
  applyObsidianCssHighlightsUvSkim,
  pipeCore,
};
