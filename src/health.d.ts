import { type ArtifactRefString } from "./artifacts.ts";
import { type CorrelationId, type FleetRunId, type WorkspaceId } from "./ids.ts";
export type HealthStatus = "ok" | "warn" | "fail";
export type HealthCheckStatus = "ok" | "warn" | "fail" | "skip";
export type HealthCheck = {
    name: string;
    status: HealthCheckStatus;
    message?: string;
    detail?: unknown;
    durationMs?: number;
    artifact_ref?: ArtifactRefString;
};
export type HealthSummary = {
    ok: number;
    warn: number;
    fail: number;
    skip: number;
};
export type HealthReport = {
    schema_version: 1;
    source: string;
    status: HealthStatus;
    checks: HealthCheck[];
    summary: HealthSummary;
    started_at: string;
    finished_at: string;
    durationMs: number;
    workspace_id?: WorkspaceId;
    fleet_run_id?: FleetRunId;
    correlation_id?: CorrelationId;
};
export declare function summarizeChecks(checks: HealthCheck[]): {
    summary: HealthSummary;
    status: HealthStatus;
};
export declare function makeHealthReport(input: {
    source: string;
    checks: HealthCheck[];
    started_at: string;
    finished_at: string;
    workspace_id?: WorkspaceId;
    fleet_run_id?: FleetRunId;
    correlation_id?: CorrelationId;
}): HealthReport;
export declare function validateHealthReport(input: unknown): {
    ok: true;
    value: HealthReport;
} | {
    ok: false;
    errors: string[];
};
export declare function normalizeFleetHealthReport(input: unknown): {
    ok: true;
    value: HealthReport;
} | {
    ok: false;
    errors: string[];
};
