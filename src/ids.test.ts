import { describe, expect, test } from "bun:test";
import path from "node:path";
import {
  isLegacyId,
  isUlidShaped,
  newAgentRunId,
  newCorrelationId,
  newFleetRunId,
  newPlanId,
  newSpineSeq,
  newToolCallId,
  newWorkspaceId,
  parseAgentRunId,
  parseConcordEventId,
  parseCorrelationId,
  parseFleetRunId,
  parseLegacyAgentRunId,
  parseLegacyCorrelationId,
  parseLifecycleObjectId,
  parsePlanId,
  parsePlanSlug,
  parseToolCallId,
  parseWaveId,
  parseWorkspaceId,
} from "./ids.ts";

describe("ID helpers", () => {
  test("round-trips generated agent run IDs", () => {
    const id = newAgentRunId();
    const parsed = parseAgentRunId(id);
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.value).toBe(id);
    expect(isUlidShaped(id.slice("run_".length))).toBe(true);
  });

  test("round-trips generated plan IDs", () => {
    const id = newPlanId();
    const parsed = parsePlanId(id);
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.value).toBe(id);
  });

  test("round-trips generated correlation IDs", () => {
    const id = newCorrelationId();
    const parsed = parseCorrelationId(id);
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.value).toBe(id);
  });

  test("round-trips generated tool call IDs", () => {
    const id = newToolCallId();
    const parsed = parseToolCallId(id);
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.value).toBe(id);
  });

  test("round-trips generated fleet run IDs", () => {
    const id = newFleetRunId();
    const parsed = parseFleetRunId(id);
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.value).toBe(id);
  });

  test("accepts legacy run and correlation IDs only through explicit legacy parsers", () => {
    const run = parseLegacyAgentRunId("run_abc123");
    const corr = parseLegacyCorrelationId("corr_foo-bar");
    expect(run.ok).toBe(true);
    expect(corr.ok).toBe(true);
    expect(isLegacyId("run", "run_abc123")).toBe(true);
    expect(isLegacyId("corr", "corr_foo-bar")).toBe(true);
    expect(parseAgentRunId("run_abc123").ok).toBe(false);
    expect(parseCorrelationId("corr_foo-bar").ok).toBe(false);
  });

  test("canonical generated ID parsers reject malformed modern-looking IDs with reasons", () => {
    const parsed = parseCorrelationId("corr_not-ulid!");
    expect(parsed.ok).toBe(false);
    if (parsed.ok) throw new Error("expected malformed correlation id to fail");
    expect(parsed.reason).toContain("canonical ULID");
  });

  test("workspace ID is stable for an absolute path", () => {
    const one = newWorkspaceId("/Users/example/repo");
    const two = newWorkspaceId("/Users/example/repo");
    expect(one).toBe(two);
    expect(/^ws_[0-9a-f]{16}$/.test(one)).toBe(true);
  });

  test("workspace ID resolves relative paths before hashing", () => {
    const relative = newWorkspaceId(".");
    const absolute = newWorkspaceId(path.resolve("."));
    expect(relative).toBe(absolute);
  });

  test("workspace parser rejects malformed values with a reason", () => {
    const parsed = parseWorkspaceId("ws_NOTHEX");
    expect(parsed.ok).toBe(false);
    if (parsed.ok) throw new Error("expected failure");
    expect(parsed.reason).toContain("workspace_id");
  });

  test("plan slug and wave parsers accept canonical labels", () => {
    expect(parsePlanSlug("fleet-correlation").ok).toBe(true);
    expect(parseWaveId("W0").ok).toBe(true);
    expect(parseWaveId("W2-contracts-bootstrap").ok).toBe(true);
    expect(parseWaveId("fleet-correlation:W3-engram").ok).toBe(true);
  });

  test("plan slug and wave parsers reject invalid labels", () => {
    expect(parsePlanSlug("Fleet").ok).toBe(false);
    expect(parseWaveId("wave-1").ok).toBe(false);
  });

  test("lifecycle object parser accepts canonical and extension prefixes", () => {
    const sourceFile = parseLifecycleObjectId("source-file:src/index.ts");
    const packageExport = parseLifecycleObjectId("package-export:@pkg/name#exportName");
    const concordEvent = parseLifecycleObjectId("concord-event:concord:42");
    const extension = parseLifecycleObjectId("unknown:foo");
    expect(sourceFile.ok).toBe(true);
    expect(packageExport.ok).toBe(true);
    expect(concordEvent.ok).toBe(true);
    if (!extension.ok) throw new Error(extension.reason);
    expect(extension.isExtension).toBe(true);
  });

  test("concord event parser supports current and future forms", () => {
    const current = parseConcordEventId("concord:42");
    const future = parseConcordEventId("concord:daemon-a:42");
    if (!current.ok) throw new Error(current.reason);
    if (!future.ok) throw new Error(future.reason);
    expect(current.id).toBe("42");
    expect(future.daemonNonce).toBe("daemon-a");
    expect(future.id).toBe("42");
  });

  test("spine sequence constructor accepts non-negative safe integers only", () => {
    expect(Number(newSpineSeq(0))).toBe(0);
    expect(() => newSpineSeq(-1)).toThrow("spine_seq");
  });
});
