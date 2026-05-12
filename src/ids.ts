import { createHash } from "node:crypto";
import path from "node:path";
import { ulid } from "ulid";
import { brand } from "./internal-brand.ts";

export type { ArtifactRefString } from "./artifacts.ts";

export type WorkspaceId = string & { readonly __brand: "WorkspaceId" };
export type PlanId = string & { readonly __brand: "PlanId" };
export type PlanSlug = string & { readonly __brand: "PlanSlug" };
export type WaveId = string & { readonly __brand: "WaveId" };
export type AgentRunId = string & { readonly __brand: "AgentRunId" };
export type CorrelationId = string & { readonly __brand: "CorrelationId" };
export type ToolCallId = string & { readonly __brand: "ToolCallId" };
export type SpineSeq = number & { readonly __brand: "SpineSeq" };
export type LifecycleObjectId = string & { readonly __brand: "LifecycleObjectId" };
export type ConcordEventId = string & { readonly __brand: "ConcordEventId" };
export type FleetRunId = string & { readonly __brand: "FleetRunId" };

export type ParseResult<T> = { ok: true; value: T } | { ok: false; reason: string };

type GeneratedPrefix = "run" | "pln" | "corr" | "tool" | "fleet";

export type LifecycleObjectParse =
  | { ok: true; value: LifecycleObjectId; prefix: string; isExtension: boolean }
  | { ok: false; reason: string };

export type ConcordEventIdParse =
  | { ok: true; value: ConcordEventId; prefix: "concord"; daemonNonce?: string; id: string }
  | { ok: false; reason: string };

const ulidPattern = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
const workspacePattern = /^ws_[0-9a-f]{16}$/;
const planSlugPattern = /^[a-z0-9][a-z0-9-]*$/;
const wavePattern = /^(?:[a-z0-9][a-z0-9-]*:)?W\d+(?:-[a-z0-9][a-z0-9-]*)?$/;

export function isUlidShaped(value: string): boolean {
  return ulidPattern.test(value);
}

export function isLegacyId(prefix: GeneratedPrefix, value: string): boolean {
  const expected = `${prefix}_`;
  if (!value.startsWith(expected)) return false;
  const suffix = value.slice(expected.length);
  return suffix.length > 0 && !isUlidShaped(suffix);
}

export function newAgentRunId(): AgentRunId {
  return brand<"AgentRunId">(`run_${ulid()}`);
}

export function parseAgentRunId(value: string): ParseResult<AgentRunId> {
  return parseCanonicalGeneratedId<"AgentRunId">("run", value, "agent_run_id");
}

export function parseLegacyAgentRunId(value: string): ParseResult<AgentRunId> {
  return parseLegacyGeneratedId<"AgentRunId">("run", value, "agent_run_id");
}

export function newPlanId(): PlanId {
  return brand<"PlanId">(`pln_${ulid()}`);
}

export function parsePlanId(value: string): ParseResult<PlanId> {
  return parseCanonicalGeneratedId<"PlanId">("pln", value, "plan_id");
}

export function parseLegacyPlanId(value: string): ParseResult<PlanId> {
  return parseLegacyGeneratedId<"PlanId">("pln", value, "plan_id");
}

export function newCorrelationId(): CorrelationId {
  return brand<"CorrelationId">(`corr_${ulid()}`);
}

export function parseCorrelationId(value: string): ParseResult<CorrelationId> {
  return parseCanonicalGeneratedId<"CorrelationId">("corr", value, "correlation_id");
}

export function parseLegacyCorrelationId(value: string): ParseResult<CorrelationId> {
  return parseLegacyGeneratedId<"CorrelationId">("corr", value, "correlation_id");
}

export function newToolCallId(): ToolCallId {
  return brand<"ToolCallId">(`tool_${ulid()}`);
}

export function parseToolCallId(value: string): ParseResult<ToolCallId> {
  return parseCanonicalGeneratedId<"ToolCallId">("tool", value, "tool_call_id");
}

export function parseLegacyToolCallId(value: string): ParseResult<ToolCallId> {
  return parseLegacyGeneratedId<"ToolCallId">("tool", value, "tool_call_id");
}

export function newFleetRunId(): FleetRunId {
  return brand<"FleetRunId">(`fleet_${ulid()}`);
}

export function parseFleetRunId(value: string): ParseResult<FleetRunId> {
  return parseCanonicalGeneratedId<"FleetRunId">("fleet", value, "fleet_run_id");
}

export function parseLegacyFleetRunId(value: string): ParseResult<FleetRunId> {
  return parseLegacyGeneratedId<"FleetRunId">("fleet", value, "fleet_run_id");
}

export function newWorkspaceId(worktreeRoot: string): WorkspaceId {
  const resolved = path.resolve(worktreeRoot);
  const hash = createHash("sha256").update(resolved).digest("hex").slice(0, 16);
  return brand<"WorkspaceId">(`ws_${hash}`);
}

export function parseWorkspaceId(value: string): ParseResult<WorkspaceId> {
  if (!workspacePattern.test(value)) {
    return { ok: false, reason: "workspace_id must match ws_<16 lowercase sha256 hex chars>" };
  }
  return { ok: true, value: brand<"WorkspaceId">(value) };
}

export function parsePlanSlug(value: string): ParseResult<PlanSlug> {
  if (!planSlugPattern.test(value)) {
    return { ok: false, reason: "plan_slug must be lowercase path-safe [a-z0-9][a-z0-9-]*" };
  }
  return { ok: true, value: brand<"PlanSlug">(value) };
}

export function parseWaveId(value: string): ParseResult<WaveId> {
  if (!wavePattern.test(value)) {
    return {
      ok: false,
      reason: "wave_id must be W<int>, W<int>-<slug>, or <plan_slug>:W<int>[-<slug>]",
    };
  }
  return { ok: true, value: brand<"WaveId">(value) };
}

export function parseLifecycleObjectId(value: string): LifecycleObjectParse {
  const colon = value.indexOf(":");
  if (colon <= 0 || colon === value.length - 1) {
    return { ok: false, reason: "lifecycle_object_id must be <prefix>:<value>" };
  }
  const prefix = value.slice(0, colon);
  const rest = value.slice(colon + 1);
  if (prefix === "source-file") {
    if (rest.trim().length === 0) return { ok: false, reason: "source-file path must be nonempty" };
    return { ok: true, value: brand<"LifecycleObjectId">(value), prefix, isExtension: false };
  }
  if (prefix === "package-export") {
    const hash = rest.indexOf("#");
    if (hash <= 0 || hash === rest.length - 1) {
      return {
        ok: false,
        reason: "package-export must be package-export:<pkg-name>#<export-name>",
      };
    }
    return { ok: true, value: brand<"LifecycleObjectId">(value), prefix, isExtension: false };
  }
  if (prefix === "concord-event") {
    const parsed = parseConcordEventId(rest);
    if (!parsed.ok) return { ok: false, reason: `concord-event payload invalid: ${parsed.reason}` };
    return { ok: true, value: brand<"LifecycleObjectId">(value), prefix, isExtension: false };
  }
  return { ok: true, value: brand<"LifecycleObjectId">(value), prefix, isExtension: true };
}

export function parseConcordEventId(value: string): ConcordEventIdParse {
  const parts = value.split(":");
  const first = parts[0];
  if (first !== "concord")
    return { ok: false, reason: "concord_event_id must start with concord:" };
  if (parts.length === 2) {
    const id = parts[1];
    if (!id) return { ok: false, reason: "concord_event_id id must be nonempty" };
    return { ok: true, value: brand<"ConcordEventId">(value), prefix: "concord", id };
  }
  if (parts.length === 3) {
    const daemonNonce = parts[1];
    const id = parts[2];
    if (!daemonNonce)
      return { ok: false, reason: "concord_event_id daemon nonce must be nonempty" };
    if (!id) return { ok: false, reason: "concord_event_id id must be nonempty" };
    return { ok: true, value: brand<"ConcordEventId">(value), prefix: "concord", daemonNonce, id };
  }
  return {
    ok: false,
    reason: "concord_event_id must be concord:<id> or concord:<daemonNonce>:<id>",
  };
}

export function newSpineSeq(value: number): SpineSeq {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("spine_seq must be a non-negative safe integer");
  }
  return brand<"SpineSeq">(value);
}

function parseCanonicalGeneratedId<Name extends string>(
  prefix: GeneratedPrefix,
  value: string,
  field: string,
): ParseResult<string & { readonly __brand: Name }> {
  const expected = `${prefix}_`;
  if (!value.startsWith(expected))
    return { ok: false, reason: `${field} must start with ${expected}` };
  const suffix = value.slice(expected.length);
  if (suffix.length === 0) return { ok: false, reason: `${field} suffix must be nonempty` };
  if (!isUlidShaped(suffix)) {
    return { ok: false, reason: `${field} suffix must be a canonical ULID` };
  }
  return { ok: true, value: brand<Name>(value) };
}

function parseLegacyGeneratedId<Name extends string>(
  prefix: GeneratedPrefix,
  value: string,
  field: string,
): ParseResult<string & { readonly __brand: Name }> {
  const expected = `${prefix}_`;
  if (!value.startsWith(expected))
    return { ok: false, reason: `${field} must start with ${expected}` };
  if (!isLegacyId(prefix, value)) {
    return {
      ok: false,
      reason: `${field} must be an explicit legacy ${expected}<non-ulid> identifier`,
    };
  }
  return { ok: true, value: brand<Name>(value) };
}
