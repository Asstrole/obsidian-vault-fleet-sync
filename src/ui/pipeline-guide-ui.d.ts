import type { App, Modal } from "obsidian";

export interface PipelineStagePillOptions {
  compact?: boolean;
  micro?: boolean;
  tight?: boolean;
  microCode?: string;
  microLabel?: string;
  initialPage?: string;
  tooltipPos?: string;
  onOpenStage?: (stageId: string) => void;
}

export function ensureAccessibleModalClose(
  modal: Modal | HTMLElement,
  closeFn?: () => void
): HTMLElement | null;

export function openModalInHostDoc<T extends Modal>(
  modal: T,
  sourceEl?: HTMLElement | Document | null
): T;

export function appendPipelineStagePill(
  container: HTMLElement,
  app: App,
  stageId: string,
  options?: PipelineStagePillOptions
): HTMLButtonElement | null;

export function openPipelineGuideModal(
  app: App,
  initialStageIdOrOptions?:
    | string
    | {
        currentStageId?: string;
        initialPage?: string;
        sourceEl?: HTMLElement | null;
      },
  sourceEl?: HTMLElement | null,
  initialPage?: string
): void;

export interface SuiteDoctorButtonOptions {
  compact?: boolean;
  skipCart?: boolean;
  extraClass?: string;
  sourcePluginId?: string;
  sourcePluginName?: string;
  activeTab?: string;
  activeIssue?: string;
  tooltip?: string;
  tooltipPos?: string;
  onClick?: (ev: MouseEvent) => void;
  getContext?: () => Record<string, unknown>;
}

export function appendCaptureCartButton(
  parent: HTMLElement,
  app: App,
  options?: SuiteDoctorButtonOptions
): HTMLButtonElement | null;

export function openCaptureCartDrawer(
  app: App,
  options?: Record<string, unknown>
): { close: () => void } | null;

export function autoSmartBlackoutCartItems(
  items: unknown[],
  doc?: Document | null
): Promise<number>;

export function bindWorkspaceNavButtons(
  view: unknown,
  backBtn: HTMLButtonElement,
  fwdBtn: HTMLButtonElement,
  options?: {
    getCurrentState?: () => string;
    onRestoreState?: (stateToken: string) => void;
  }
): void;

export interface WorkspaceMoreMenuItem {
  title: string;
  icon?: string;
  section?: string;
  onClick: () => void;
}

export function openWorkspaceMoreMenu(
  app: App,
  view: unknown,
  ev: MouseEvent,
  options?: {
    anchorEl?: HTMLElement | null;
    sourcePluginId?: string;
    sourcePluginName?: string;
    activeTab?: string;
    onOpenGuide?: () => void;
    items?: WorkspaceMoreMenuItem[];
  }
): boolean;

export function dismissActiveWorkspaceMenu(targetDoc?: Document | null, app?: App | null): void;
export function showTrackedWorkspaceMenu(app: App, menu: unknown, anchorEl?: HTMLElement | null, ev?: MouseEvent | null, opts?: Record<string, unknown>): boolean;
export function teardownFloatingSuiteDocks(app?: App | null): void;
export function teardownSuiteWorkspaceHistoryIfEmpty(app?: App | null): void;
export function installSuiteMultiWindowMenuGuard(app: App, ownerId?: string): unknown;
export function teardownSuiteMultiWindowMenuGuard(app: App, ownerId?: string): boolean;

export function appendSuiteDoctorButton(
  parent: HTMLElement,
  app: App,
  options?: SuiteDoctorButtonOptions
): HTMLButtonElement | null;

export function openSuiteDoctorOrFallback(
  app: App,
  options?: SuiteDoctorButtonOptions
): unknown;

export function mountGuideQuestionIcon(
  btn: HTMLElement,
  size?: number
): HTMLElement | null;

export function appendBetaBadge(
  parent: HTMLElement,
  app: App,
  options?: SuiteDoctorButtonOptions
): HTMLButtonElement | null;

export function showWindowAwareNotice(
  doc: Document | null | undefined,
  message: string,
  durationMs?: number
): unknown;

export function mountCopySheetsIcon(
  host: HTMLElement,
  size?: number
): HTMLElement | null;

export interface StudioGuideAction {
  label: string;
  cls?: string;
  accent?: boolean;
  primary?: boolean;
  closeOnClick?: boolean;
  tooltip?: string;
  whenTab?: string;
  onClick: (ctx: { close: () => void; setTab: (id: string) => void; activeTab: { id: string } }) => void;
}

export interface StudioGuideOptions {
  initialTab?: string;
  sourceEl?: HTMLElement | null;
  targetDoc?: Document | null;
  titleOverride?: string;
  subtitleOverride?: string;
  modalClass?: string;
  hidePipelineButton?: boolean;
  onBetaClick?: (ev: MouseEvent) => void;
  actions?: StudioGuideAction[];
}

export class AporiaStudioGuideModal extends Modal {
  constructor(app: App, guideIdOrSpec: string | Record<string, unknown>, opts?: StudioGuideOptions);
  setTab(tabId: string): void;
  render(): void;
}

export function openStudioGuideModal(
  app: App,
  guideIdOrSpec: string | Record<string, unknown>,
  opts?: StudioGuideOptions
): AporiaStudioGuideModal;

export interface SuiteCompanionDockOptions {
  selfTarget?: string;
  compact?: boolean;
  includeSeparator?: boolean;
  extraClass?: string;
  btnClass?: string;
  tooltipPos?: string;
  onOpenCompanion?: (target: string, btn: HTMLButtonElement, def: Record<string, unknown>) => boolean | void;
}

export function renderSuiteCompanionDock(
  host: HTMLElement,
  app: App,
  opts?: SuiteCompanionDockOptions
): HTMLDivElement | null;

export interface UnifiedPathChipOptions {
  path?: string;
  label?: string;
  icon?: string;
  copyText?: string;
  tip?: string;
  tooltipPos?: string;
  extraClass?: string;
  fallbackToRoot?: boolean;
  onClick?: (ev: MouseEvent, chipEl: HTMLButtonElement) => void;
}

export interface UnifiedHeaderOptions {
  variant?: "workspace" | "sidebar" | "modal" | "slim";
  inModal?: boolean;
  extraClass?: string;
  logoClass?: string;
  titleClass?: string;
  subtitleClass?: string;
  rightClass?: string;
  dockClass?: string;
  dockBtnClass?: string;
  tone?: string;
  stageId?: string;
  stageInitialPage?: string;
  microCode?: string;
  microLabel?: string;
  hideStagePill?: boolean;
  collapsible?: boolean;
  guideId?: string;
  selfTarget?: string;
  theme?: "dark" | "light";
  bentoSvg?: string;
  title?: string;
  titleTag?: "h1" | "h2" | "h3" | "span" | "div";
  titleTip?: string;
  kbdBadge?: string;
  subtitle?: string;
  pathChip?: string | UnifiedPathChipOptions | null;
  inlineNav?: boolean;
  showNav?: boolean;
  navView?: unknown;
  navOpts?: {
    getCurrentState?: () => string;
    onRestoreState?: (state: string) => void;
  };
  showDock?: boolean;
  onOpenCompanion?: (target: string, btn: HTMLButtonElement, def: Record<string, unknown>) => boolean | void;
}

export interface UnifiedHeaderResult {
  rootEl: HTMLDivElement;
  leftEl: HTMLDivElement;
  logoColEl: HTMLDivElement | null;
  logoHostEl: HTMLDivElement | null;
  stagePillEl: HTMLButtonElement | null;
  stackEl: HTMLDivElement | null;
  titleRowEl: HTMLDivElement | null;
  titleEl: HTMLElement | null;
  subrowEl: HTMLDivElement;
  rightEl: HTMLDivElement;
  backBtn: HTMLButtonElement | null;
  fwdBtn: HTMLButtonElement | null;
  dockEl: HTMLDivElement | null;
  appsCueEl?: HTMLButtonElement | null;
  pathChipEl?: HTMLButtonElement | null;
  destroyPop?: (() => void) | null;
}

export function appendUnifiedPathChip(
  host: HTMLElement,
  app: App,
  chipInput: string | UnifiedPathChipOptions | null | undefined
): HTMLButtonElement | null;

export function revealVaultPathInExplorer(
  app: App,
  rawPath: string,
  sourceEl?: HTMLElement | null,
  opts?: UnifiedPathChipOptions
): Promise<boolean>;

export function renderUnifiedHeader(
  host: HTMLElement,
  app: App,
  opts: UnifiedHeaderOptions
): UnifiedHeaderResult;

export function ensureSuiteRibbonConsolidator(app: App, ownerId?: string): unknown;
export function teardownSuiteRibbonConsolidator(app: App, ownerId?: string): boolean;
export function setSuiteRibbonMode(app: App, mode: "auto" | "consolidated" | "individual", hostDoc?: Document | null): Promise<void>;
export function isSuiteRibbonConsolidatedActive(app: App): boolean;
export function isSidebarRollupCollapsed(app: App, rollupKey: string): boolean;
export function setSidebarRollupCollapsed(app: App, rollupKey: string, collapsed: boolean): Promise<unknown>;
export function openFrontmatterSchemaModal(app: App, opts?: Record<string, unknown>): unknown;
export function ensureFrontmatterPropertyMapLoaded(app: App): Promise<Record<string, unknown> | null>;
export function saveFrontmatterPropertyMapToVault(app: App, rawMap: Record<string, unknown>): Promise<Record<string, unknown>>;
