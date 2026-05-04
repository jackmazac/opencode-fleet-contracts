import { parseArtifactRef, type ArtifactRefString } from "./artifacts.ts";
import {
  parseCorrelationId,
  parseFleetRunId,
  parseWorkspaceId,
  type CorrelationId,
  type FleetRunId,
  type WorkspaceId,
} from "./ids.ts";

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

export type HealthSummary = { ok: number; warn: number; fail: number; skip: number };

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

export function summarizeChecks(checks: HealthCheck[]): {
  summary: HealthSummary;
  status: HealthStatus;
} {
  const summary: HealthSummary = { ok: 0, warn: 0, fail: 0, skip: 0 };
  for (const check of checks) summary[check.status] += 1;
  const status: HealthStatus = summary.fail > 0 ? "fail" : summary.warn > 0 ? "warn" : "ok";
  return { summary, status };
}

export function makeHealthReport(input: {
  source: string;
  checks: HealthCheck[];
  started_at: string;
  finished_at: string;
  workspace_id?: WorkspaceId;
  fleet_run_id?: FleetRunId;
  correlation_id?: CorrelationId;
}): HealthReport {
  const { summary, status } = summarizeChecks(input.checks);
  const durationMs = timestampDiff(input.started_at, input.finished_at);
  const report: HealthReport = {
    schema_version: 1,
    source: input.source,
    status,
    checks: input.checks,
    summary,
    started_at: input.started_at,
    finished_at: input.finished_at,
    durationMs,
  };
  if (input.workspace_id !== undefined) report.workspace_id = input.workspace_id;
  if (input.fleet_run_id !== undefined) report.fleet_run_id = input.fleet_run_id;
  if (input.correlation_id !== undefined) report.correlation_id = input.correlation_id;
  return report;
}

export function validateHealthReport(
  input: unknown,
): { ok: true; value: HealthReport } | { ok: false; errors: string[] } {
  if (!isRecord(input)) return { ok: false, errors: ["health report must be a plain object"] };
  const errors: string[] = [];

  if (input.schema_version !== 1) errors.push("schema_version must be 1");
  const source = requireNonemptyString(input.source, "source", errors);
  const rawStatus = requireNonemptyString(input.status, "status", errors);
  const status = rawStatus !== undefined && isHealthStatus(rawStatus) ? rawStatus : undefined;
  if (rawStatus !== undefined && status === undefined)
    errors.push("status must be ok, warn, or fail");
  const checks = readChecks(input.checks, errors);
  const summary = readSummary(input.summary, errors);
  const startedAt = requireNonemptyString(input.started_at, "started_at", errors);
  const finishedAt = requireNonemptyString(input.finished_at, "finished_at", errors);
  if (startedAt !== undefined && !isIsoTimestamp(startedAt)) {
    errors.push("started_at must be a valid ISO 8601 timestamp");
  }
  if (finishedAt !== undefined && !isIsoTimestamp(finishedAt)) {
    errors.push("finished_at must be a valid ISO 8601 timestamp");
  }
  const durationMs = readDuration(input.durationMs, "durationMs", errors);
  const workspaceId = readOptionalId(input.workspace_id, "workspace_id", parseWorkspaceId, errors);
  const fleetRunId = readOptionalId(input.fleet_run_id, "fleet_run_id", parseFleetRunId, errors);
  const correlationId = readOptionalId(
    input.correlation_id,
    "correlation_id",
    parseCorrelationId,
    errors,
  );

  if (checks !== undefined) {
    const actual = summarizeChecks(checks);
    if (status !== undefined && actual.status !== status) {
      errors.push(`status mismatch: checks imply ${actual.status} but report status is ${status}`);
    }
    if (summary !== undefined && !sameSummary(actual.summary, summary)) {
      errors.push("summary mismatch: counts do not match checks");
    }
  }

  if (
    errors.length > 0 ||
    source === undefined ||
    status === undefined ||
    checks === undefined ||
    summary === undefined ||
    startedAt === undefined ||
    finishedAt === undefined ||
    durationMs === undefined
  ) {
    return { ok: false, errors };
  }

  const report: HealthReport = {
    schema_version: 1,
    source,
    status,
    checks,
    summary,
    started_at: startedAt,
    finished_at: finishedAt,
    durationMs,
  };
  if (workspaceId !== undefined) report.workspace_id = workspaceId;
  if (fleetRunId !== undefined) report.fleet_run_id = fleetRunId;
  if (correlationId !== undefined) report.correlation_id = correlationId;
  return { ok: true, value: report };
}

export function normalizeFleetHealthReport(
  input: unknown,
): { ok: true; value: HealthReport } | { ok: false; errors: string[] } {
  if (!isRecord(input))
    return { ok: false, errors: ["legacy fleet health report must be an object"] };
  const errors: string[] = [];
  const checksInput = input.checks;
  if (!Array.isArray(checksInput)) return { ok: false, errors: ["checks must be an array"] };
  const checks: HealthCheck[] = [];
  for (const [index, raw] of checksInput.entries()) {
    if (!isRecord(raw)) {
      errors.push(`checks[${index}] must be an object`);
      continue;
    }
    const name = requireNonemptyString(raw.name, `checks[${index}].name`, errors);
    const rawStatus = requireNonemptyString(raw.status, `checks[${index}].status`, errors);
    const status = rawStatus !== undefined ? normalizeFleetStatus(rawStatus) : undefined;
    if (rawStatus !== undefined && status === undefined) {
      errors.push(`checks[${index}].status must be pass, warn, fail, or skip`);
    }
    if (name === undefined || status === undefined) continue;
    const check: HealthCheck = { name, status };
    if (raw.message !== undefined) {
      if (typeof raw.message === "string") check.message = raw.message;
      else errors.push(`checks[${index}].message must be a string when present`);
    }
    if (raw.details !== undefined) check.detail = raw.details;
    checks.push(check);
  }
  if (errors.length > 0) return { ok: false, errors };
  const now = new Date().toISOString();
  return validateHealthReport(
    makeHealthReport({ source: "opencode-fleet", checks, started_at: now, finished_at: now }),
  );
}

function readChecks(input: unknown, errors: string[]): HealthCheck[] | undefined {
  if (!Array.isArray(input)) {
    errors.push("checks must be an array");
    return undefined;
  }
  const checks: HealthCheck[] = [];
  for (const [index, raw] of input.entries()) {
    if (!isRecord(raw)) {
      errors.push(`checks[${index}] must be an object`);
      continue;
    }
    const name = requireNonemptyString(raw.name, `checks[${index}].name`, errors);
    const rawStatus = requireNonemptyString(raw.status, `checks[${index}].status`, errors);
    const status =
      rawStatus !== undefined && isHealthCheckStatus(rawStatus) ? rawStatus : undefined;
    if (rawStatus !== undefined && status === undefined) {
      errors.push(`checks[${index}].status must be ok, warn, fail, or skip`);
    }
    if (name === undefined || status === undefined) continue;
    const check: HealthCheck = { name, status };
    if (raw.message !== undefined) {
      if (typeof raw.message === "string") check.message = raw.message;
      else errors.push(`checks[${index}].message must be a string when present`);
    }
    if (raw.detail !== undefined) check.detail = raw.detail;
    if (raw.durationMs !== undefined) {
      const duration = readDuration(raw.durationMs, `checks[${index}].durationMs`, errors);
      if (duration !== undefined) check.durationMs = duration;
    }
    if (raw.artifact_ref !== undefined) {
      if (typeof raw.artifact_ref === "string") {
        const parsed = parseArtifactRef(raw.artifact_ref);
        if (parsed.ok) check.artifact_ref = parsed.value.ref;
        else errors.push(`checks[${index}].artifact_ref: ${parsed.reason}`);
      } else {
        errors.push(`checks[${index}].artifact_ref must be a string when present`);
      }
    }
    checks.push(check);
  }
  return checks;
}

function readSummary(input: unknown, errors: string[]): HealthSummary | undefined {
  if (!isRecord(input)) {
    errors.push("summary must be an object");
    return undefined;
  }
  const ok = readCount(input.ok, "summary.ok", errors);
  const warn = readCount(input.warn, "summary.warn", errors);
  const fail = readCount(input.fail, "summary.fail", errors);
  const skip = readCount(input.skip, "summary.skip", errors);
  if (ok === undefined || warn === undefined || fail === undefined || skip === undefined)
    return undefined;
  return { ok, warn, fail, skip };
}

function readCount(input: unknown, field: string, errors: string[]): number | undefined {
  if (typeof input !== "number" || !Number.isSafeInteger(input) || input < 0) {
    errors.push(`${field} must be a non-negative safe integer`);
    return undefined;
  }
  return input;
}

function readDuration(input: unknown, field: string, errors: string[]): number | undefined {
  if (typeof input !== "number" || !Number.isFinite(input) || input < 0) {
    errors.push(`${field} must be a non-negative finite number`);
    return undefined;
  }
  return input;
}

function readOptionalId<T>(
  input: unknown,
  field: string,
  parser: (value: string) => { ok: true; value: T } | { ok: false; reason: string },
  errors: string[],
): T | undefined {
  if (input === undefined) return undefined;
  if (typeof input !== "string") {
    errors.push(`${field} must be a string when present`);
    return undefined;
  }
  const parsed = parser(input);
  if (parsed.ok) return parsed.value;
  errors.push(`${field}: ${parsed.reason}`);
  return undefined;
}

function timestampDiff(startedAt: string, finishedAt: string): number {
  const started = Date.parse(startedAt);
  const finished = Date.parse(finishedAt);
  if (!Number.isFinite(started) || !Number.isFinite(finished) || finished < started) {
    throw new Error(
      "health timestamps must be valid ISO 8601 values with finished_at >= started_at",
    );
  }
  return finished - started;
}

function requireNonemptyString(
  input: unknown,
  field: string,
  errors: string[],
): string | undefined {
  if (typeof input !== "string" || input.trim().length === 0) {
    errors.push(`${field} must be a nonempty string`);
    return undefined;
  }
  return input;
}

function isHealthStatus(value: string): value is HealthStatus {
  return value === "ok" || value === "warn" || value === "fail";
}

function isHealthCheckStatus(value: string): value is HealthCheckStatus {
  return value === "ok" || value === "warn" || value === "fail" || value === "skip";
}

function normalizeFleetStatus(value: string): HealthCheckStatus | undefined {
  if (value === "pass") return "ok";
  if (isHealthCheckStatus(value)) return value;
  return undefined;
}

function sameSummary(a: HealthSummary, b: HealthSummary): boolean {
  return a.ok === b.ok && a.warn === b.warn && a.fail === b.fail && a.skip === b.skip;
}

function isIsoTimestamp(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
