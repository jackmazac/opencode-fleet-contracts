import { describe, expect, test } from "bun:test";
import { buildArtifactRef } from "./artifacts.ts";
import {
  makeHealthReport,
  normalizeFleetHealthReport,
  summarizeChecks,
  validateHealthReport,
  type HealthCheck,
} from "./health.ts";
import { newCorrelationId, newFleetRunId, newWorkspaceId } from "./ids.ts";

const hash = "d".repeat(64);
const started = "2026-05-03T00:00:00.000Z";
const finished = "2026-05-03T00:00:01.250Z";

describe("health reports", () => {
  test("validates a full report", () => {
    const checks: HealthCheck[] = [
      {
        name: "contracts",
        status: "ok",
        message: "green",
        detail: { files: 5 },
        durationMs: 10,
        artifact_ref: buildArtifactRef({ kind: "fleet_report", path: "reports/health.json", hash })
          .ref,
      },
    ];
    const report = makeHealthReport({
      source: "opencode-fleet",
      checks,
      started_at: started,
      finished_at: finished,
      workspace_id: newWorkspaceId("/tmp/repo"),
      fleet_run_id: newFleetRunId(),
      correlation_id: newCorrelationId(),
    });
    const validated = validateHealthReport(report);
    if (!validated.ok) throw new Error(validated.errors.join("; "));
    expect(validated.value.durationMs).toBe(1250);
    expect(validated.value.summary.ok).toBe(1);
  });

  test("makeHealthReport derives summary, status, and duration", () => {
    const report = makeHealthReport({
      source: "conductor",
      checks: [{ name: "warning", status: "warn" }],
      started_at: started,
      finished_at: finished,
    });
    expect(report.status).toBe("warn");
    expect(report.summary.warn).toBe(1);
    expect(report.durationMs).toBe(1250);
    expect(validateHealthReport(report).ok).toBe(true);
  });

  test("retains plugin metrics under HealthCheck.detail", () => {
    const report = makeHealthReport({
      source: "codemem",
      started_at: started,
      finished_at: finished,
      checks: [
        {
          name: "memory_rss",
          status: "ok",
          detail: { rssBytes: 42_000_000, queueDepth: 0, droppedBatches: 0 },
        },
        {
          name: "latency_metrics",
          status: "ok",
          detail: {
            operations: { check: { count: 3, p50Ms: 10, p95Ms: 20, maxMs: 30 } },
            counters: { dropped: 0 },
          },
        },
      ],
    });
    const validated = validateHealthReport(report);
    if (!validated.ok) throw new Error(validated.errors.join("; "));
    expect(validated.value.checks[0]?.detail).toEqual({
      rssBytes: 42_000_000,
      queueDepth: 0,
      droppedBatches: 0,
    });
    expect(validated.value.checks[1]?.detail).toEqual({
      operations: { check: { count: 3, p50Ms: 10, p95Ms: 20, maxMs: 30 } },
      counters: { dropped: 0 },
    });
  });

  test("summarizeChecks aggregates statuses correctly", () => {
    const result = summarizeChecks([
      { name: "a", status: "ok" },
      { name: "b", status: "warn" },
      { name: "c", status: "fail" },
      { name: "d", status: "skip" },
    ]);
    expect(result.status).toBe("fail");
    expect(result.summary).toEqual({ ok: 1, warn: 1, fail: 1, skip: 1 });
  });

  test("normalizes Fleet pass/details health output", () => {
    const normalized = normalizeFleetHealthReport({
      status: "pass",
      checks: [{ name: "source", status: "pass", message: "ok", details: { path: "/tmp" } }],
    });
    if (!normalized.ok) throw new Error(normalized.errors.join("; "));
    expect(normalized.value.status).toBe("ok");
    expect(normalized.value.checks[0]?.status).toBe("ok");
    expect(normalized.value.checks[0]?.detail).toEqual({ path: "/tmp" });
  });

  test("rejects invalid schema_version", () => {
    const report = makeHealthReport({
      source: "engram",
      checks: [{ name: "ok", status: "ok" }],
      started_at: started,
      finished_at: finished,
    });
    const validated = validateHealthReport({ ...report, schema_version: 2 });
    expect(validated.ok).toBe(false);
  });

  test("rejects status mismatch with checks", () => {
    const report = makeHealthReport({
      source: "codemem",
      checks: [{ name: "fail", status: "fail" }],
      started_at: started,
      finished_at: finished,
    });
    const validated = validateHealthReport({ ...report, status: "ok" });
    expect(validated.ok).toBe(false);
    if (validated.ok) throw new Error("expected failure");
    expect(validated.errors.join("\n")).toContain("status mismatch");
  });

  test("rejects malformed Fleet legacy reports", () => {
    const normalized = normalizeFleetHealthReport({ checks: [{ name: "bad", status: "unknown" }] });
    expect(normalized.ok).toBe(false);
  });
});
