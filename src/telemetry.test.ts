import { describe, expect, test } from "bun:test";
import { buildArtifactRef } from "./artifacts.ts";
import {
  makeEnvelope,
  validateTelemetryEnvelope,
  type FleetTelemetryEnvelope,
} from "./telemetry.ts";
import {
  newAgentRunId,
  newCorrelationId,
  newFleetRunId,
  newPlanId,
  newSpineSeq,
  newToolCallId,
  newWorkspaceId,
  parseConcordEventId,
  parseLifecycleObjectId,
  parsePlanSlug,
  parseWaveId,
} from "./ids.ts";

const hash = "c".repeat(64);

function minimalEnvelope(): FleetTelemetryEnvelope {
  return makeEnvelope({ kind: "tool.executed", plugin: "conductor", status: "ok" });
}

describe("telemetry envelopes", () => {
  test("validates a minimal envelope", () => {
    const envelope = minimalEnvelope();
    const validated = validateTelemetryEnvelope(envelope);
    expect(validated.ok).toBe(true);
  });

  test("validates a full envelope with canonical IDs", () => {
    const slug = parsePlanSlug("fleet-correlation");
    const wave = parseWaveId("W0");
    const lifecycle = parseLifecycleObjectId("source-file:src/index.ts");
    const concord = parseConcordEventId("concord:42");
    if (!slug.ok) throw new Error(slug.reason);
    if (!wave.ok) throw new Error(wave.reason);
    if (!lifecycle.ok) throw new Error(lifecycle.reason);
    if (!concord.ok) throw new Error(concord.reason);
    const envelope = makeEnvelope({
      kind: "fleet.command.finished",
      plugin: "opencode-fleet",
      status: "error",
      tool: "doctor",
      durationMs: 12,
      error: { message: "failed", name: "Error", code: "E_FAIL", retryable: false },
      workspace_id: newWorkspaceId("/tmp/repo"),
      plan_id: newPlanId(),
      plan_slug: slug.value,
      wave_id: wave.value,
      agent_run_id: newAgentRunId(),
      correlation_id: newCorrelationId(),
      tool_call_id: newToolCallId(),
      spine_seq: newSpineSeq(2),
      artifact_ref: buildArtifactRef({ kind: "fleet_report", path: "reports/run.json", hash }).ref,
      lifecycle_object_id: lifecycle.value,
      concord_event_id: concord.value,
      fleet_run_id: newFleetRunId(),
      opencode: { sessionID: "ses", callID: "call" },
    });
    const validated = validateTelemetryEnvelope(envelope);
    if (!validated.ok) throw new Error(validated.errors.join("; "));
    expect(validated.value.kind).toBe("fleet.command.finished");
    expect(validated.value.status).toBe("error");
  });

  test("rejects missing schema_version", () => {
    const envelope = { ...minimalEnvelope(), schema_version: undefined };
    const validated = validateTelemetryEnvelope(envelope);
    expect(validated.ok).toBe(false);
  });

  test("rejects wrong schema_version", () => {
    const envelope = { ...minimalEnvelope(), schema_version: 2 };
    const validated = validateTelemetryEnvelope(envelope);
    expect(validated.ok).toBe(false);
  });

  test("rejects invalid timestamps", () => {
    const validated = validateTelemetryEnvelope({ ...minimalEnvelope(), ts: "not-a-date" });
    expect(validated.ok).toBe(false);
  });

  test("rejects invalid kind shape", () => {
    const validated = validateTelemetryEnvelope({ ...minimalEnvelope(), kind: "notdotdelimited" });
    expect(validated.ok).toBe(false);
  });

  test("rejects unknown status", () => {
    const validated = validateTelemetryEnvelope({ ...minimalEnvelope(), status: "skip" });
    expect(validated.ok).toBe(false);
  });

  test("accepts null correlation fields", () => {
    const envelope = minimalEnvelope();
    expect(envelope.workspace_id).toBeNull();
    expect(envelope.fleet_run_id).toBeNull();
    expect(validateTelemetryEnvelope(envelope).ok).toBe(true);
  });

  test("rejects malformed IDs with clear reasons", () => {
    const validated = validateTelemetryEnvelope({ ...minimalEnvelope(), workspace_id: "bad" });
    expect(validated.ok).toBe(false);
    if (validated.ok) throw new Error("expected failure");
    expect(validated.errors.join("\n")).toContain("workspace_id");
  });

  test("makeEnvelope round-trips through the validator", () => {
    const envelope = makeEnvelope({ kind: "custom.event", plugin: "custom", status: "ok" });
    const validated = validateTelemetryEnvelope(envelope);
    if (!validated.ok) throw new Error(validated.errors.join("; "));
    expect(validated.value.plugin).toBe("custom");
  });
});
