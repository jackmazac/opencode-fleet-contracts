import { describe, expect, test } from "bun:test";
import { buildArtifactRef } from "./artifacts.ts";
import {
  decodeFleetContext,
  emptyFleetContext,
  fleetContextToJson,
  mergeFleetContext,
} from "./context.ts";
import {
  newAgentRunId,
  newCorrelationId,
  newFleetRunId,
  newPlanId,
  newSpineSeq,
  newToolCallId,
  newWorkspaceId,
  parsePlanSlug,
  parseWaveId,
} from "./ids.ts";

const hash = "b".repeat(64);

describe("fleet context", () => {
  test("empty context contains all nullable fields", () => {
    expect(emptyFleetContext()).toEqual({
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
    });
  });

  test("decodes snake_case keys", () => {
    const slug = parsePlanSlug("fleet-correlation");
    const wave = parseWaveId("W0");
    if (!slug.ok) throw new Error(slug.reason);
    if (!wave.ok) throw new Error(wave.reason);
    const artifact = buildArtifactRef({ kind: "plan", path: "plan.md", hash });
    const decoded = decodeFleetContext({
      workspace_id: newWorkspaceId("/tmp/repo"),
      plan_id: newPlanId(),
      plan_slug: slug.value,
      wave_id: wave.value,
      agent_run_id: newAgentRunId(),
      correlation_id: newCorrelationId(),
      tool_call_id: newToolCallId(),
      spine_seq: newSpineSeq(7),
      artifact_ref: artifact.ref,
      lifecycle_object_id: "source-file:src/index.ts",
      concord_event_id: "concord:42",
      fleet_run_id: newFleetRunId(),
    });
    if (!decoded.ok) throw new Error(decoded.errors.join("; "));
    expect(String(decoded.value.plan_slug)).toBe("fleet-correlation");
    expect(Number(decoded.value.spine_seq)).toBe(7);
  });

  test("decodes camelCase keys", () => {
    const decoded = decodeFleetContext({
      workspaceId: newWorkspaceId("/tmp/repo"),
      planId: newPlanId(),
      planSlug: "fleet-correlation",
      waveId: "W1-adoption",
      agentRunId: newAgentRunId(),
      correlationId: newCorrelationId(),
      toolCallId: newToolCallId(),
      spineSeq: 3,
      artifactRef: buildArtifactRef({ kind: "status", path: "status/run.json", hash }).ref,
      lifecycleObjectId: "package-export:@scope/pkg#tool",
      concordEventId: "concord:daemon:99",
      fleetRunId: newFleetRunId(),
    });
    if (!decoded.ok) throw new Error(decoded.errors.join("; "));
    expect(String(decoded.value.wave_id)).toBe("W1-adoption");
    expect(String(decoded.value.agent_run_id)).toMatch(/^run_/);
  });

  test("ignores unknown fields", () => {
    const decoded = decodeFleetContext({ unknown: "field", plan_slug: "fleet-correlation" });
    if (!decoded.ok) throw new Error(decoded.errors.join("; "));
    expect(String(decoded.value.plan_slug)).toBe("fleet-correlation");
  });

  test("collects invalid field errors", () => {
    const decoded = decodeFleetContext({ workspace_id: "bad", plan_slug: "Bad", spine_seq: -1 });
    expect(decoded.ok).toBe(false);
    if (decoded.ok) throw new Error("expected failure");
    expect(decoded.errors.length).toBe(3);
    expect(decoded.errors.join("\n")).toContain("workspace_id");
  });

  test("merge preserves base values when overrides are nullish", () => {
    const base = emptyFleetContext();
    const workspace = newWorkspaceId("/tmp/repo");
    const merged = mergeFleetContext({ ...base, workspace_id: workspace }, { workspace_id: null });
    expect(merged.workspace_id).toBe(workspace);
  });

  test("context JSON round-trips through the decoder", () => {
    const decoded = decodeFleetContext({
      workspace_id: newWorkspaceId("/tmp/repo"),
      plan_slug: "fleet-correlation",
      spine_seq: 1,
    });
    if (!decoded.ok) throw new Error(decoded.errors.join("; "));
    const json = fleetContextToJson(decoded.value);
    const roundTrip = decodeFleetContext(json);
    if (!roundTrip.ok) throw new Error(roundTrip.errors.join("; "));
    expect(roundTrip.value.workspace_id).toBe(decoded.value.workspace_id);
    expect(Number(roundTrip.value.spine_seq)).toBe(1);
  });
});
