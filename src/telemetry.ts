import { parseArtifactRef, type ArtifactRefString } from "./artifacts.ts";
import {
  newSpineSeq,
  parseAgentRunId,
  parseConcordEventId,
  parseCorrelationId,
  parseFleetRunId,
  parseLifecycleObjectId,
  parsePlanId,
  parsePlanSlug,
  parseToolCallId,
  parseWaveId,
  parseWorkspaceId,
  type AgentRunId,
  type ConcordEventId,
  type CorrelationId,
  type FleetRunId,
  type LifecycleObjectId,
  type PlanId,
  type PlanSlug,
  type SpineSeq,
  type ToolCallId,
  type WaveId,
  type WorkspaceId,
} from "./ids.ts";

export type TelemetryStatus = "ok" | "error";

export type TelemetryKind =
  | "plugin.loaded"
  | "plugin.failed"
  | "plugin.validation_failed"
  | "tool.executed"
  | "tool.failed"
  | "hook.failed"
  | "trace.propagated"
  | "fleet.command.started"
  | "fleet.command.finished"
  | "fleet.command.failed"
  | "health.reported"
  | `${string}.${string}`;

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
  opencode?: { sessionID?: string; callID?: string };
};

export function validateTelemetryEnvelope(
  input: unknown,
): { ok: true; value: FleetTelemetryEnvelope } | { ok: false; errors: string[] } {
  if (!isRecord(input)) return { ok: false, errors: ["telemetry envelope must be a plain object"] };
  const errors: string[] = [];

  if (input.schema_version !== 1) errors.push("schema_version must be 1");
  const ts = requireString(input.ts, "ts", errors);
  if (ts !== undefined && !isIsoTimestamp(ts)) errors.push("ts must be a valid ISO 8601 timestamp");

  const rawKind = requireString(input.kind, "kind", errors);
  const kind = rawKind !== undefined && isTelemetryKind(rawKind) ? rawKind : undefined;
  if (rawKind !== undefined && kind === undefined) {
    errors.push("kind must be a non-empty dot-delimited string like <segment>.<segment>");
  }
  const plugin = requireString(input.plugin, "plugin", errors);
  if (plugin !== undefined && plugin.trim().length === 0) errors.push("plugin must be nonempty");

  const rawStatus = requireString(input.status, "status", errors);
  const status = rawStatus !== undefined && isTelemetryStatus(rawStatus) ? rawStatus : undefined;
  if (rawStatus !== undefined && status === undefined) errors.push("status must be ok or error");

  const workspaceId = readNullableId(input.workspace_id, "workspace_id", parseWorkspaceId, errors);
  const planId = readNullableId(input.plan_id, "plan_id", parsePlanId, errors);
  const planSlug = readNullableId(input.plan_slug, "plan_slug", parsePlanSlug, errors);
  const waveId = readNullableId(input.wave_id, "wave_id", parseWaveId, errors);
  const agentRunId = readNullableId(input.agent_run_id, "agent_run_id", parseAgentRunId, errors);
  const correlationId = readNullableId(
    input.correlation_id,
    "correlation_id",
    parseCorrelationId,
    errors,
  );
  const toolCallId = readNullableId(input.tool_call_id, "tool_call_id", parseToolCallId, errors);
  const spineSeq = readNullableSpineSeq(input.spine_seq, errors);
  const artifactRef = readNullableArtifactRef(input.artifact_ref, errors);
  const lifecycleObjectId = readNullableLifecycleObjectId(input.lifecycle_object_id, errors);
  const concordEventId = readNullableConcordEventId(input.concord_event_id, errors);
  const fleetRunId = readNullableId(input.fleet_run_id, "fleet_run_id", parseFleetRunId, errors);

  const tool = optionalString(input.tool, "tool", errors);
  const durationMs = optionalDuration(input.durationMs, "durationMs", errors);
  const telemetryError = optionalTelemetryError(input.error, errors);
  const opencode = optionalOpencode(input.opencode, errors);

  if (
    errors.length > 0 ||
    ts === undefined ||
    kind === undefined ||
    plugin === undefined ||
    status === undefined
  ) {
    return { ok: false, errors };
  }

  const envelope: FleetTelemetryEnvelope = {
    schema_version: 1,
    ts,
    kind,
    plugin,
    status,
    workspace_id: workspaceId,
    plan_id: planId,
    plan_slug: planSlug,
    wave_id: waveId,
    agent_run_id: agentRunId,
    correlation_id: correlationId,
    tool_call_id: toolCallId,
    spine_seq: spineSeq,
    artifact_ref: artifactRef,
    lifecycle_object_id: lifecycleObjectId,
    concord_event_id: concordEventId,
    fleet_run_id: fleetRunId,
  };
  if (tool !== undefined) envelope.tool = tool;
  if (durationMs !== undefined) envelope.durationMs = durationMs;
  if (telemetryError !== undefined) envelope.error = telemetryError;
  if (opencode !== undefined) envelope.opencode = opencode;
  return { ok: true, value: envelope };
}

export function makeEnvelope(
  partial: { kind: TelemetryKind; plugin: string; status: TelemetryStatus } & Partial<
    Omit<FleetTelemetryEnvelope, "schema_version" | "kind" | "plugin" | "status">
  >,
): FleetTelemetryEnvelope {
  const envelope: FleetTelemetryEnvelope = {
    schema_version: 1,
    ts: partial.ts ?? new Date().toISOString(),
    kind: partial.kind,
    plugin: partial.plugin,
    status: partial.status,
    workspace_id: partial.workspace_id ?? null,
    plan_id: partial.plan_id ?? null,
    plan_slug: partial.plan_slug ?? null,
    wave_id: partial.wave_id ?? null,
    agent_run_id: partial.agent_run_id ?? null,
    correlation_id: partial.correlation_id ?? null,
    tool_call_id: partial.tool_call_id ?? null,
    spine_seq: partial.spine_seq ?? null,
    artifact_ref: partial.artifact_ref ?? null,
    lifecycle_object_id: partial.lifecycle_object_id ?? null,
    concord_event_id: partial.concord_event_id ?? null,
    fleet_run_id: partial.fleet_run_id ?? null,
  };
  if (partial.tool !== undefined) envelope.tool = partial.tool;
  if (partial.durationMs !== undefined) envelope.durationMs = partial.durationMs;
  if (partial.error !== undefined) envelope.error = partial.error;
  if (partial.opencode !== undefined) envelope.opencode = partial.opencode;
  const validated = validateTelemetryEnvelope(envelope);
  if (!validated.ok) throw new Error(`invalid telemetry envelope: ${validated.errors.join("; ")}`);
  return validated.value;
}

function isTelemetryStatus(value: string): value is TelemetryStatus {
  return value === "ok" || value === "error";
}

function isTelemetryKind(value: string): value is TelemetryKind {
  return /^[^.\s]+(?:\.[^.\s]+)+$/.test(value);
}

function isIsoTimestamp(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

function readNullableId<T>(
  input: unknown,
  field: string,
  parser: (value: string) => { ok: true; value: T } | { ok: false; reason: string },
  errors: string[],
): T | null {
  if (input === null) return null;
  if (input === undefined) {
    errors.push(`${field} is required and must be null or a valid string`);
    return null;
  }
  if (typeof input !== "string") {
    errors.push(`${field} must be null or string`);
    return null;
  }
  const parsed = parser(input);
  if (parsed.ok) return parsed.value;
  errors.push(`${field}: ${parsed.reason}`);
  return null;
}

function readNullableSpineSeq(input: unknown, errors: string[]): SpineSeq | null {
  if (input === null) return null;
  if (input === undefined) {
    errors.push("spine_seq is required and must be null or a non-negative safe integer");
    return null;
  }
  if (typeof input !== "number") {
    errors.push("spine_seq must be null or number");
    return null;
  }
  try {
    return newSpineSeq(input);
  } catch (error) {
    errors.push(`spine_seq: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

function readNullableArtifactRef(input: unknown, errors: string[]): ArtifactRefString | null {
  if (input === null) return null;
  if (input === undefined) {
    errors.push("artifact_ref is required and must be null or artifact ref string");
    return null;
  }
  if (typeof input !== "string") {
    errors.push("artifact_ref must be null or string");
    return null;
  }
  const parsed = parseArtifactRef(input);
  if (parsed.ok) return parsed.value.ref;
  errors.push(`artifact_ref: ${parsed.reason}`);
  return null;
}

function readNullableLifecycleObjectId(input: unknown, errors: string[]): LifecycleObjectId | null {
  if (input === null) return null;
  if (input === undefined) {
    errors.push("lifecycle_object_id is required and must be null or valid lifecycle object id");
    return null;
  }
  if (typeof input !== "string") {
    errors.push("lifecycle_object_id must be null or string");
    return null;
  }
  const parsed = parseLifecycleObjectId(input);
  if (parsed.ok) return parsed.value;
  errors.push(`lifecycle_object_id: ${parsed.reason}`);
  return null;
}

function readNullableConcordEventId(input: unknown, errors: string[]): ConcordEventId | null {
  if (input === null) return null;
  if (input === undefined) {
    errors.push("concord_event_id is required and must be null or valid concord event id");
    return null;
  }
  if (typeof input !== "string") {
    errors.push("concord_event_id must be null or string");
    return null;
  }
  const parsed = parseConcordEventId(input);
  if (parsed.ok) return parsed.value;
  errors.push(`concord_event_id: ${parsed.reason}`);
  return null;
}

function requireString(input: unknown, field: string, errors: string[]): string | undefined {
  if (typeof input !== "string") {
    errors.push(`${field} must be a string`);
    return undefined;
  }
  return input;
}

function optionalString(input: unknown, field: string, errors: string[]): string | undefined {
  if (input === undefined) return undefined;
  if (typeof input !== "string") {
    errors.push(`${field} must be a string when present`);
    return undefined;
  }
  if (input.length === 0) errors.push(`${field} must be nonempty when present`);
  return input;
}

function optionalDuration(input: unknown, field: string, errors: string[]): number | undefined {
  if (input === undefined) return undefined;
  if (typeof input !== "number" || !Number.isFinite(input) || input < 0) {
    errors.push(`${field} must be a non-negative finite number`);
    return undefined;
  }
  return input;
}

function optionalTelemetryError(input: unknown, errors: string[]): TelemetryError | undefined {
  if (input === undefined) return undefined;
  if (!isRecord(input)) {
    errors.push("error must be an object when present");
    return undefined;
  }
  const message = input.message;
  if (typeof message !== "string" || message.trim().length === 0) {
    errors.push("error.message must be a nonempty string");
    return undefined;
  }
  const output: TelemetryError = { message };
  if (input.name !== undefined) {
    if (typeof input.name === "string") output.name = input.name;
    else errors.push("error.name must be a string when present");
  }
  if (input.code !== undefined) {
    if (typeof input.code === "string") output.code = input.code;
    else errors.push("error.code must be a string when present");
  }
  if (input.retryable !== undefined) {
    if (typeof input.retryable === "boolean") output.retryable = input.retryable;
    else errors.push("error.retryable must be a boolean when present");
  }
  return output;
}

function optionalOpencode(
  input: unknown,
  errors: string[],
): { sessionID?: string; callID?: string } | undefined {
  if (input === undefined) return undefined;
  if (!isRecord(input)) {
    errors.push("opencode must be an object when present");
    return undefined;
  }
  const output: { sessionID?: string; callID?: string } = {};
  if (input.sessionID !== undefined) {
    if (typeof input.sessionID === "string") output.sessionID = input.sessionID;
    else errors.push("opencode.sessionID must be a string when present");
  }
  if (input.callID !== undefined) {
    if (typeof input.callID === "string") output.callID = input.callID;
    else errors.push("opencode.callID must be a string when present");
  }
  return output;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
