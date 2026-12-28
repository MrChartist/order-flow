import type { IndicatorSpec } from '../indicators/catalog.js';
import type { IndicatorState, WidgetAlert, WidgetSettings, WorkspaceAlerts, WorkspaceJSON } from './types.js';
export declare const WORKSPACE_FORMAT = "chartist-lite-workspace";
export declare const WORKSPACE_VERSION = 2;
export declare function defaultSettings(): WidgetSettings;
/** Indicator params checked against the spec's inputs: unknown keys dropped, values clamped; issues say what changed. */
export declare function validateParams(spec: Pick<IndicatorSpec, 'inputs'>, raw: unknown): {
    params: Record<string, number | string | boolean>;
    issues: string[];
};
/** One saved indicator, or null when its id is unknown to `catalog`. */
export declare function normalizeIndicator(v: unknown, catalog: readonly IndicatorSpec[]): IndicatorState | null;
/** Limits of stored price alerts: per symbol, in all, and how many symbols keep alerts. */
export declare const ALERT_LIMITS: {
    readonly perSymbol: 100;
    readonly total: 1000;
    readonly symbols: 200;
};
/** One stored alert, or null when it is not one (bad id, a price that is not finite and positive). */
export declare function normalizeAlert(v: unknown): WidgetAlert | null;
/**
 * Stored alerts (`{ version: 1, bySymbol: { [symbol]: alerts } }`) checked field by field: junk is left out, never
 * thrown; ids unique per symbol; at most `ALERT_LIMITS` (first ones kept). Null when there is nothing to keep.
 */
export declare function normalizeAlerts(raw: unknown): WorkspaceAlerts | null;
/**
 * Version 1 (the first preview) kept `studies: [{ name, inputs }]`, `type` for the chart type, `dark: boolean` and a
 * plain symbol string. Bring it to version 2.
 */
export declare function migrateWorkspace(raw: unknown): Record<string, unknown> | null;
/** Read any saved workspace (object or JSON text) into a complete one, or null when it is not a workspace. */
export declare function readWorkspace(input: unknown, catalog: readonly IndicatorSpec[], base: WorkspaceJSON): WorkspaceJSON | null;
