export type { ArtifactRefString } from "./artifacts.ts";
export type WorkspaceId = string & {
    readonly __brand: "WorkspaceId";
};
export type PlanId = string & {
    readonly __brand: "PlanId";
};
export type PlanSlug = string & {
    readonly __brand: "PlanSlug";
};
export type WaveId = string & {
    readonly __brand: "WaveId";
};
export type AgentRunId = string & {
    readonly __brand: "AgentRunId";
};
export type CorrelationId = string & {
    readonly __brand: "CorrelationId";
};
export type ToolCallId = string & {
    readonly __brand: "ToolCallId";
};
export type SpineSeq = number & {
    readonly __brand: "SpineSeq";
};
export type LifecycleObjectId = string & {
    readonly __brand: "LifecycleObjectId";
};
export type ConcordEventId = string & {
    readonly __brand: "ConcordEventId";
};
export type FleetRunId = string & {
    readonly __brand: "FleetRunId";
};
export type ParseResult<T> = {
    ok: true;
    value: T;
} | {
    ok: false;
    reason: string;
};
type GeneratedPrefix = "run" | "pln" | "corr" | "tool" | "fleet";
export type LifecycleObjectParse = {
    ok: true;
    value: LifecycleObjectId;
    prefix: string;
    isExtension: boolean;
} | {
    ok: false;
    reason: string;
};
export type ConcordEventIdParse = {
    ok: true;
    value: ConcordEventId;
    prefix: "concord";
    daemonNonce?: string;
    id: string;
} | {
    ok: false;
    reason: string;
};
export declare function isUlidShaped(value: string): boolean;
export declare function isLegacyId(prefix: GeneratedPrefix, value: string): boolean;
export declare function newAgentRunId(): AgentRunId;
export declare function parseAgentRunId(value: string): ParseResult<AgentRunId>;
export declare function parseLegacyAgentRunId(value: string): ParseResult<AgentRunId>;
export declare function newPlanId(): PlanId;
export declare function parsePlanId(value: string): ParseResult<PlanId>;
export declare function parseLegacyPlanId(value: string): ParseResult<PlanId>;
export declare function newCorrelationId(): CorrelationId;
export declare function parseCorrelationId(value: string): ParseResult<CorrelationId>;
export declare function parseLegacyCorrelationId(value: string): ParseResult<CorrelationId>;
export declare function newToolCallId(): ToolCallId;
export declare function parseToolCallId(value: string): ParseResult<ToolCallId>;
export declare function parseLegacyToolCallId(value: string): ParseResult<ToolCallId>;
export declare function newFleetRunId(): FleetRunId;
export declare function parseFleetRunId(value: string): ParseResult<FleetRunId>;
export declare function parseLegacyFleetRunId(value: string): ParseResult<FleetRunId>;
export declare function newWorkspaceId(worktreeRoot: string): WorkspaceId;
export declare function parseWorkspaceId(value: string): ParseResult<WorkspaceId>;
export declare function parsePlanSlug(value: string): ParseResult<PlanSlug>;
export declare function parseWaveId(value: string): ParseResult<WaveId>;
export declare function parseLifecycleObjectId(value: string): LifecycleObjectParse;
export declare function parseConcordEventId(value: string): ConcordEventIdParse;
export declare function newSpineSeq(value: number): SpineSeq;
