import { parseArtifactRef } from "./artifacts.js";
import { newSpineSeq, parseAgentRunId, parseConcordEventId, parseCorrelationId, parseFleetRunId, parseLifecycleObjectId, parsePlanId, parsePlanSlug, parseToolCallId, parseWaveId, parseWorkspaceId, } from "./ids.js";
export function emptyFleetContext() {
    return {
        workspace_id: null,
        plan_id: null,
        plan_slug: null,
        wave_id: null,
        agent_run_id: null,
        correlation_id: null,
        tool_call_id: null,
        spine_seq: null,
        artifact_ref: null,
        lifecycle_object_id: null,
        concord_event_id: null,
        fleet_run_id: null,
    };
}
export function mergeFleetContext(base, override) {
    return {
        workspace_id: override.workspace_id ?? base.workspace_id,
        plan_id: override.plan_id ?? base.plan_id,
        plan_slug: override.plan_slug ?? base.plan_slug,
        wave_id: override.wave_id ?? base.wave_id,
        agent_run_id: override.agent_run_id ?? base.agent_run_id,
        correlation_id: override.correlation_id ?? base.correlation_id,
        tool_call_id: override.tool_call_id ?? base.tool_call_id,
        spine_seq: override.spine_seq ?? base.spine_seq,
        artifact_ref: override.artifact_ref ?? base.artifact_ref,
        lifecycle_object_id: override.lifecycle_object_id ?? base.lifecycle_object_id,
        concord_event_id: override.concord_event_id ?? base.concord_event_id,
        fleet_run_id: override.fleet_run_id ?? base.fleet_run_id,
    };
}
export function decodeFleetContext(input) {
    if (!isRecord(input))
        return { ok: false, errors: ["fleet context must be a plain object"] };
    const ctx = emptyFleetContext();
    const errors = [];
    const workspaceId = optionalString(input, "workspace_id", "workspaceId", errors);
    if (workspaceId.present && workspaceId.value !== null) {
        const parsed = parseWorkspaceId(workspaceId.value);
        if (parsed.ok)
            ctx.workspace_id = parsed.value;
        else
            errors.push(`workspace_id: ${parsed.reason}`);
    }
    const planId = optionalString(input, "plan_id", "planId", errors);
    if (planId.present && planId.value !== null) {
        const parsed = parsePlanId(planId.value);
        if (parsed.ok)
            ctx.plan_id = parsed.value;
        else
            errors.push(`plan_id: ${parsed.reason}`);
    }
    const planSlug = optionalString(input, "plan_slug", "planSlug", errors);
    if (planSlug.present && planSlug.value !== null) {
        const parsed = parsePlanSlug(planSlug.value);
        if (parsed.ok)
            ctx.plan_slug = parsed.value;
        else
            errors.push(`plan_slug: ${parsed.reason}`);
    }
    const waveId = optionalString(input, "wave_id", "waveId", errors);
    if (waveId.present && waveId.value !== null) {
        const parsed = parseWaveId(waveId.value);
        if (parsed.ok)
            ctx.wave_id = parsed.value;
        else
            errors.push(`wave_id: ${parsed.reason}`);
    }
    const agentRunId = optionalString(input, "agent_run_id", "agentRunId", errors);
    if (agentRunId.present && agentRunId.value !== null) {
        const parsed = parseAgentRunId(agentRunId.value);
        if (parsed.ok)
            ctx.agent_run_id = parsed.value;
        else
            errors.push(`agent_run_id: ${parsed.reason}`);
    }
    const correlationId = optionalString(input, "correlation_id", "correlationId", errors);
    if (correlationId.present && correlationId.value !== null) {
        const parsed = parseCorrelationId(correlationId.value);
        if (parsed.ok)
            ctx.correlation_id = parsed.value;
        else
            errors.push(`correlation_id: ${parsed.reason}`);
    }
    const toolCallId = optionalString(input, "tool_call_id", "toolCallId", errors);
    if (toolCallId.present && toolCallId.value !== null) {
        const parsed = parseToolCallId(toolCallId.value);
        if (parsed.ok)
            ctx.tool_call_id = parsed.value;
        else
            errors.push(`tool_call_id: ${parsed.reason}`);
    }
    const spineSeq = optionalNumber(input, "spine_seq", "spineSeq", errors);
    if (spineSeq.present && spineSeq.value !== null) {
        try {
            ctx.spine_seq = newSpineSeq(spineSeq.value);
        }
        catch (error) {
            errors.push(`spine_seq: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    const artifactRef = optionalString(input, "artifact_ref", "artifactRef", errors);
    if (artifactRef.present && artifactRef.value !== null) {
        const parsed = parseArtifactRef(artifactRef.value);
        if (parsed.ok)
            ctx.artifact_ref = parsed.value.ref;
        else
            errors.push(`artifact_ref: ${parsed.reason}`);
    }
    const lifecycleObjectId = optionalString(input, "lifecycle_object_id", "lifecycleObjectId", errors);
    if (lifecycleObjectId.present && lifecycleObjectId.value !== null) {
        const parsed = parseLifecycleObjectId(lifecycleObjectId.value);
        if (parsed.ok)
            ctx.lifecycle_object_id = parsed.value;
        else
            errors.push(`lifecycle_object_id: ${parsed.reason}`);
    }
    const concordEventId = optionalString(input, "concord_event_id", "concordEventId", errors);
    if (concordEventId.present && concordEventId.value !== null) {
        const parsed = parseConcordEventId(concordEventId.value);
        if (parsed.ok)
            ctx.concord_event_id = parsed.value;
        else
            errors.push(`concord_event_id: ${parsed.reason}`);
    }
    const fleetRunId = optionalString(input, "fleet_run_id", "fleetRunId", errors);
    if (fleetRunId.present && fleetRunId.value !== null) {
        const parsed = parseFleetRunId(fleetRunId.value);
        if (parsed.ok)
            ctx.fleet_run_id = parsed.value;
        else
            errors.push(`fleet_run_id: ${parsed.reason}`);
    }
    if (errors.length > 0)
        return { ok: false, errors };
    return { ok: true, value: ctx };
}
export function fleetContextToJson(ctx) {
    return {
        workspace_id: ctx.workspace_id,
        plan_id: ctx.plan_id,
        plan_slug: ctx.plan_slug,
        wave_id: ctx.wave_id,
        agent_run_id: ctx.agent_run_id,
        correlation_id: ctx.correlation_id,
        tool_call_id: ctx.tool_call_id,
        spine_seq: ctx.spine_seq,
        artifact_ref: ctx.artifact_ref,
        lifecycle_object_id: ctx.lifecycle_object_id,
        concord_event_id: ctx.concord_event_id,
        fleet_run_id: ctx.fleet_run_id,
    };
}
function optionalString(input, snake, camel, errors) {
    const value = input[snake] ?? input[camel];
    if (value === undefined)
        return { present: false };
    if (value === null)
        return { present: true, value: null };
    if (typeof value !== "string") {
        errors.push(`${snake}: expected string or null`);
        return { present: false };
    }
    return { present: true, value };
}
function optionalNumber(input, snake, camel, errors) {
    const value = input[snake] ?? input[camel];
    if (value === undefined)
        return { present: false };
    if (value === null)
        return { present: true, value: null };
    if (typeof value !== "number") {
        errors.push(`${snake}: expected number or null`);
        return { present: false };
    }
    return { present: true, value };
}
function isRecord(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
