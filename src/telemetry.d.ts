import { type ArtifactRefString } from "./artifacts.ts";
import { type AgentRunId, type ConcordEventId, type CorrelationId, type FleetRunId, type LifecycleObjectId, type PlanId, type PlanSlug, type SpineSeq, type ToolCallId, type WaveId, type WorkspaceId } from "./ids.ts";
export type TelemetryStatus = "ok" | "error";
export type TelemetryKind = "plugin.loaded" | "plugin.failed" | "plugin.validation_failed" | "tool.executed" | "tool.failed" | "hook.failed" | "trace.propagated" | "fleet.command.started" | "fleet.command.finished" | "fleet.command.failed" | "health.reported" | `${string}.${string}`;
export type TelemetryError = {
    message: string;
    name?: string;
    code?: string;
    retryable?: boolean;
};
export type FleetTelemetryEnvelope = {
    schema_version: 1;
    ts: string;
    kind: TelemetryKind;
    plugin: string;
    tool?: string;
    durationMs?: number;
    status: TelemetryStatus;
    error?: TelemetryError;
    workspace_id: WorkspaceId | null;
    plan_id: PlanId | null;
    plan_slug: PlanSlug | null;
    wave_id: WaveId | null;
    agent_run_id: AgentRunId | null;
    correlation_id: CorrelationId | null;
    tool_call_id: ToolCallId | null;
    spine_seq: SpineSeq | null;
    artifact_ref: ArtifactRefString | null;
    lifecycle_object_id: LifecycleObjectId | null;
    concord_event_id: ConcordEventId | null;
    fleet_run_id: FleetRunId | null;
    opencode?: {
        sessionID?: string;
        callID?: string;
    };
};
export declare function validateTelemetryEnvelope(input: unknown): {
    ok: true;
    value: FleetTelemetryEnvelope;
} | {
    ok: false;
    errors: string[];
};
export declare function makeEnvelope(partial: {
    kind: TelemetryKind;
    plugin: string;
    status: TelemetryStatus;
} & Partial<Omit<FleetTelemetryEnvelope, "schema_version" | "kind" | "plugin" | "status">>): FleetTelemetryEnvelope;
