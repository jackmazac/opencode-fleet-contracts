import { type ArtifactRefString } from "./artifacts.ts";
import { type AgentRunId, type ConcordEventId, type CorrelationId, type FleetRunId, type LifecycleObjectId, type PlanId, type PlanSlug, type SpineSeq, type ToolCallId, type WaveId, type WorkspaceId } from "./ids.ts";
export type FleetContext = {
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
};
export declare function emptyFleetContext(): FleetContext;
export declare function mergeFleetContext(base: FleetContext, override: Partial<FleetContext>): FleetContext;
export declare function decodeFleetContext(input: unknown): {
    ok: true;
    value: FleetContext;
} | {
    ok: false;
    errors: string[];
};
export declare function fleetContextToJson(ctx: FleetContext): Record<string, string | number | null>;
