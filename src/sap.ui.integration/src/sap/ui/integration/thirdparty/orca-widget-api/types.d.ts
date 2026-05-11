/*!
 * ${copyright}
 */
export declare enum Status {
    UNKNOWN = "unknown",
    RUNNING = "running",
    READY = "ready",
    ERROR = "error",
    FAILED = "failed"
}
export declare enum ErrorCode {
    INPUT_VALIDATION = "INPUT_VALIDATION",
    UNKNOWN = "UNKNOWN",
    LOGIN = "LOGIN",
    IMPL_CORRUPTED = "IMPL_CORRUPTED",
    TIMEOUT = "TIMEOUT",
    CREDENTIALS_ERROR = "CREDENTIALS_ERROR",
    SYSTEM_UNAVAILABLE = "SYSTEM_UNAVAILABLE",
    SYSTEM_IN_MAINTENANCE = "SYSTEM_IN_MAINTENANCE",
    TENANT_LOCKED = "TENANT_LOCKED",
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
    UNEXPECTED_ERROR = "UNEXPECTED_ERROR"
}
export declare enum LogLevel {
    DEBUG = "debug",
    ERROR = "error"
}
export declare enum InputType {
    PRELOAD = "preload",
    RENDER = "render",
    RENDER_METRICS = "render_metrics",
    RENDER_METRICS_LIST = "render_metrics_list",
    RENDER_METRIC = "render_metric",
    PROMPT = "prompt",
    PROMPT_VAR = "prompt_var"
}
export declare enum MetricRedirectTarget {
    STORY = "story",
    METRICS_APP = "metricsapplication",
    NONE = "none"
}
export type PreloadPolicy = "BOOTSTRAP_ONLY" | "FULL";
export type SmartInsightsLayout = "hidden" | "right" | "below";
export type PlainObjectRecord = string | number | boolean | null | PlainObjectRecord[] | {
    [key: string]: PlainObjectRecord;
};
export type PlainObject = Record<string, PlainObjectRecord>;
export type StoryDefinition = string | PlainObject;
export type BookmarkDefinition = string | PlainObject;
export type Interpretation = string | PlainObject;
export type TenantInfo = string | TenantProxy;
export interface SessionData {
    sessionResponse: PlainObject;
    csrfToken: string;
}
export interface CompleteHandlers {
    onSuccess: (vResponse?: unknown) => void;
    onFailure: (oError: Error, bLog?: boolean) => void;
    onCancel?: () => void;
}
export interface FilterValue {
    dimension: string;
    value: string;
    hierarchy?: string;
    operation?: string;
    unbooked?: boolean;
}
export interface FilterInfo {
    model: string;
    values: FilterValue[];
}
export interface VariableValue {
    parameter: string;
    value: string;
}
export interface VariableInfo {
    model: string;
    values: VariableValue[];
}
export interface BaseOptionsParams {
    tenant?: {
        integration?: string;
        hostPrefix?: string;
    };
    session?: SessionData;
}
export interface BaseOptions extends BaseOptionsParams {
    renderComplete?: CompleteHandlers;
}
export interface PromptOptions extends BaseOptionsParams {
    promptComplete?: CompleteHandlers;
    onlyMandatory?: boolean;
}
export interface PreloadOptions extends BaseOptions {
    preloadPolicy?: PreloadPolicy;
}
export interface Options extends BaseOptions {
    bookmarkIdOrDefinition?: BookmarkDefinition;
    filters?: FilterInfo[];
    variables?: VariableInfo[];
    attributes?: {
        enableInteraction?: boolean;
        showHeader?: boolean;
        showFooter?: boolean;
        useHostTheme?: boolean;
        showFooterWatermark?: boolean;
    };
}
export interface MetricsApplicationOptions extends BaseOptions {
    smartInsights?: {
        layout?: SmartInsightsLayout;
    };
    attributes?: {
        enableInteraction?: boolean;
        useHostTheme?: boolean;
    };
}
export interface MetricsListOptions extends BaseOptions {
    onMetricSelect?: (metricsListId: string, metricId: string) => void;
    attributes?: {
        enableInteraction?: boolean;
        useHostTheme?: boolean;
        redirectTarget?: MetricRedirectTarget;
    };
}
export interface MetricOptions extends BaseOptions {
    onMetricClick?: 'disabled' | 'sameTab' | 'newTab';
    tenantUrl?: string;
    attributes?: {
        enableInteraction?: boolean;
        useHostTheme?: boolean;
        redirectTarget?: MetricRedirectTarget;
    };
}
export interface TenantProxy {
    proxy: string;
    tenant?: string;
}
export interface InputWrapperBase {
    sContainerId: string;
    vTenantUrl: TenantInfo | TenantInfo[];
    mOptions: Options | PreloadOptions;
    mCompleteHandlers: CompleteHandlers;
    bValid: boolean;
}
export interface InputWrapperRender extends InputWrapperBase {
    vStoryIdOrDefinition: StoryDefinition;
    sWidgetId: string;
}
export interface InputWrapperJustAsk extends InputWrapperRender {
    mInterpretation: Interpretation;
}
export interface InputWrapperPrompt extends InputWrapperBase {
    mOptions: Options | PreloadOptions | PromptOptions;
    sStoryId: string;
}
export interface InputWrapperPromptVar extends InputWrapperPrompt {
    vVariables: string | PlainObject;
}
export interface InputWrapperMetrics extends InputWrapperBase {
    mOptions: MetricsApplicationOptions | PreloadOptions;
}
export interface InputWrapperMetricsList extends InputWrapperBase {
    mOptions: MetricsListOptions | PreloadOptions;
    metricsListId?: string;
}
export interface InputWrapperMetric extends InputWrapperBase {
    mOptions: MetricOptions | PreloadOptions;
    metricId: string;
}
export type InputWrapper = InputWrapperBase | InputWrapperJustAsk | InputWrapperRender | InputWrapperPrompt | InputWrapperPromptVar | InputWrapperMetrics | InputWrapperMetricsList | InputWrapperMetric;
export interface Settings {
    language?: string;
    dataAccessLanguage?: string;
    theme?: string;
    dateFormat?: string;
    timeFormat?: string;
    decimalFormat?: string;
    scaleFormat?: string;
    currencyUnitFormat?: string;
    enableRaptr?: string;
    raptrConsole?: string;
    debugLog?: string;
}
export interface WidgetInfo {
    title: string;
    subTitle: string;
    htmlTitle: string;
    htmlSubTitle: string;
}
export interface Api {
    getBookmark: (sContainerId: string) => Promise<PlainObject | undefined>;
    export: (sContainerId: string, sFormat?: string, mOptions?: PlainObject) => Promise<PlainObject | undefined>;
    getWidgetInfo: (sContainerId: string) => Promise<WidgetInfo | undefined>;
    getWidgetSummary: (sContainerId: string) => Promise<string | undefined>;
}
export interface WidgetApi extends Api {
    version: string;
    setup: (mPayload: Settings) => boolean;
    preload: (vTenantUrl: TenantInfo | TenantInfo[], mOptions?: PreloadOptions) => void;
    renderWidget: (sContainerId: string, vTenantUrl: TenantInfo | TenantInfo[], vStoryIdOrDefinition: StoryDefinition, sWidgetId: string, mOptions?: Options) => void;
    renderWidgetForJustAsk: (sContainerId: string, vTenantUrl: TenantInfo | TenantInfo[], mInterpretation: string | PlainObject, mOptions?: Options) => void;
    showPromptDialog: (sPromptContainerId: string, vTenantUrl: TenantInfo | TenantInfo[], sStoryId: string, mOptions?: PromptOptions) => void;
    setPromptDialogValues: (sContainerId: string, vTenantUrl: TenantInfo | TenantInfo[], sStoryId: string, vVariables: string | PlainObject) => Promise<void>;
}
export interface MetricsApi {
    version: string;
    renderMetricsApplication: (sContainerId: string, vTenantUrl: TenantInfo | TenantInfo[], mOptions?: MetricsApplicationOptions) => void;
    renderMetricsList: (sContainerId: string, vTenantUrl: TenantInfo | TenantInfo[], metricsListId?: string, mOptions?: MetricsListOptions) => void;
    renderMetric: (sContainerId: string, vTenantUrl: TenantInfo | TenantInfo[], metricId: string, mOptions?: MetricOptions) => void;
}
export interface SACSettings {
    "lang"?: string;
    "dataAccessLanguage"?: string;
    "sap-ui-theme"?: string;
    "date_format"?: string;
    "time_format"?: string;
    "decimal_format"?: string;
    "scale_format"?: string;
    "currency_unit_format"?: string;
    "enableRAPTR"?: string;
    "sap-raptr-console"?: string;
    "sap-debug-log"?: string;
}
export interface TenantInfoInner {
    origin: string;
    path: string;
}
export interface NavigationData {
    containerID: string;
    params: [StoryDefinition, string, Partial<Options> & {
        interpretation?: Interpretation;
    }];
    renderComplete?: CompleteHandlers;
}
export interface PromptData {
    promptContainerID: string;
    storyId: string;
    mOptions: Partial<PromptOptions>;
    promptComplete: CompleteHandlers;
}
export interface PromptVarData {
    promptContainerID: string;
    storyId: string;
    vVariables: string | PlainObject;
}
export interface WidgetApiImpl extends Api {
    navigate: (oNavData: NavigationData) => void;
    preload?: () => Promise<void>;
    showPromptDialog: (oPromptData: PromptData) => void;
    setPromptDialogValues: (oPromptVarData: PromptVarData) => Promise<void>;
    renderMetricsApplication: (sContainerId: string, mOptions?: MetricsApplicationOptions) => void;
    renderMetricsList: (sContainerId: string, metricsListId?: string, mOptions?: MetricsListOptions) => void;
    renderMetric: (sContainerId: string, metricId: string, mOptions?: MetricOptions) => void;
}
export interface IError {
    code: ErrorCode;
    message?: string;
    description?: string;
}
export interface ITranslatedError {
    code: ErrorCode;
    message: string;
    description: string;
}
export interface TenantDataEmpty {
    status: Status.UNKNOWN | Status.RUNNING | Status.FAILED | Status.ERROR;
    error?: IError;
}
export interface SDKObject {
    impl: WidgetApiImpl;
}
export interface TenantDataReady extends SDKObject {
    status: Status.READY;
    orca: {
        _buildTimestamp: string;
    };
    loadEntryPoints: (oSession?: SessionData, sPreloadPolicy?: PreloadPolicy) => Promise<SDKObject | void>;
}
export type TenantData = TenantDataEmpty | TenantDataReady;
export interface TenantRecord {
    origin?: string;
    uiVersion?: string | null;
    webRoot?: string;
    data: TenantData;
    promise?: Promise<TenantData>;
}
export interface EnvVersions {
    jquery: string | undefined;
    ui5: string | undefined;
    ui5_wc: string | undefined;
    firefly: string | undefined;
}
export interface PerforLog {
    done?: boolean;
    startLoadingTime?: number;
}
export interface LocalCache {
    origins: Record<string, string>;
    containers2origins: Record<string, string>;
    corsPatched: boolean;
    activeDestinations: Record<string, boolean>;
    settings: SACSettings | undefined;
    containers: Record<string, Promise<WidgetApiImpl | undefined>>;
    builds: Record<string, Promise<SDKObject | void>>;
    tenants: Record<string, TenantRecord>;
    perf: Record<string, PerforLog>;
    Q: Queue;
    ui5detectionInterval?: number;
}
export declare enum TaskStatus {
    WAITING = "waiting",
    RUNNING = "running",
    FULFILLED = "fulfilled"
}
export interface Task {
    id: string;
    origin: string;
    group?: TaskGroup;
    status: TaskStatus;
    promise: Promise<any>;
    run: () => void;
}
export interface TaskGroup {
    id: string;
    origin: string;
    startTime: number;
    addTask: (oTask: Task) => void;
    updateTask: (oTask: Task) => void;
    run: () => void;
}
export interface Queue {
    current?: TaskGroup;
    waiting: TaskGroup[];
}
//# sourceMappingURL=types.d.ts.map