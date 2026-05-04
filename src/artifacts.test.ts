import { describe, expect, test } from "bun:test";
import {
  buildArtifactRef,
  isCanonicalArtifactRef,
  isLegacyArtifactRef,
  normalizeLegacyArtifactRef,
  parseArtifactRef,
} from "./artifacts.ts";

const hash = "a".repeat(64);

describe("artifact references", () => {
  test("round-trips canonical artifact refs", () => {
    const built = buildArtifactRef({ kind: "plan", path: ".opencode/plans/foo.md", hash });
    const parsed = parseArtifactRef(built.ref);
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.value.kind).toBe("plan");
    expect(parsed.value.path).toBe(".opencode/plans/foo.md");
    expect(parsed.value.hash).toBe(`sha256:${hash}`);
    expect(isCanonicalArtifactRef(built.ref)).toBe(true);
  });

  test("rejects invalid artifact kind", () => {
    const parsed = parseArtifactRef(`artifact:not-a-kind:file.txt:sha256:${hash}`);
    expect(parsed.ok).toBe(false);
  });

  test("rejects bad canonical hashes", () => {
    expect(() => buildArtifactRef({ kind: "plan", path: "x", hash: "abc123" })).toThrow("64");
    expect(parseArtifactRef("artifact:plan:x:sha256:abc123").ok).toBe(false);
  });

  test("accepts Engram legacy artifact refs", () => {
    const parsed = parseArtifactRef("artifact:foo/bar.md:abc123");
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.value.kind).toBe("lifecycle");
    expect(parsed.value.path).toBe("foo/bar.md");
    expect(parsed.value.hash).toBe("sha256:abc123");
    expect(isLegacyArtifactRef("artifact:foo/bar.md:abc123")).toBe(true);
  });

  test("normalizes legacy refs with caller-supplied kind", () => {
    const normalized = normalizeLegacyArtifactRef("artifact:foo/bar.md:abc123", "journal");
    expect(normalized.kind).toBe("journal");
    expect(String(normalized.ref)).toBe("artifact:journal:foo%2Fbar.md:sha256:abc123");
  });

  test("URL encodes and decodes paths with spaces and question marks", () => {
    const built = buildArtifactRef({ kind: "fleet_report", path: "reports/my file?.json", hash });
    expect(built.ref).toContain("my%20file%3F.json");
    const parsed = parseArtifactRef(built.ref);
    if (!parsed.ok) throw new Error(parsed.reason);
    expect(parsed.value.path).toBe("reports/my file?.json");
  });
});
