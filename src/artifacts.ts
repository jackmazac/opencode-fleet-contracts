import { brand } from "./internal-brand.ts";
import type { WorkspaceId } from "./ids.ts";

export type ArtifactKind =
  | "plan"
  | "subplan"
  | "audit"
  | "progress"
  | "audit_progress"
  | "status"
  | "handoff"
  | "journal"
  | "run"
  | "concord_collision"
  | "concord_guidance"
  | "lifecycle"
  | "bench_result"
  | "fleet_report";

export type ArtifactRefString = string & { readonly __brand: "ArtifactRef" };

export type ArtifactRef = {
  kind: ArtifactKind;
  path: string;
  hash: `sha256:${string}`;
  workspace_id?: WorkspaceId;
  ref: ArtifactRefString;
};

export type ArtifactRefParseResult =
  | { ok: true; value: ArtifactRef }
  | { ok: false; reason: string };

const fullHashPattern = /^[0-9a-f]{64}$/;
const prefixedFullHashPattern = /^sha256:([0-9a-f]{64})$/;
const legacyHashPattern = /^(?:sha256:)?[0-9a-fA-F]+$/;

export function buildArtifactRef(input: {
  kind: ArtifactKind;
  path: string;
  hash: string;
  workspace_id?: WorkspaceId;
}): ArtifactRef {
  if (!isArtifactKind(input.kind)) throw new Error(`invalid artifact kind: ${input.kind}`);
  const normalizedPath = normalizeArtifactPath(input.path);
  if (!normalizedPath) throw new Error("artifact path must be nonempty");
  const hash = normalizeStrictHash(input.hash);
  const ref = brand<"ArtifactRef">(
    `artifact:${input.kind}:${encodeURIComponent(normalizedPath)}:${hash}`,
  );
  return artifactRefObject(input.kind, normalizedPath, hash, ref, input.workspace_id);
}

/**
 * Parses canonical refs and Engram's legacy `artifact:<rel>:<hash>` refs.
 * Legacy refs return `kind: "lifecycle"` and preserve the legacy `ref` string;
 * callers that know the true kind can call `normalizeLegacyArtifactRef`.
 */
export function parseArtifactRef(value: string): ArtifactRefParseResult {
  const parts = value.split(":");
  const first = parts[0];
  if (first !== "artifact") return { ok: false, reason: "artifact_ref must start with artifact:" };

  if (parts.length === 5) {
    const kind = parts[1];
    const encodedPath = parts[2];
    const hashPrefix = parts[3];
    const hashValue = parts[4];
    if (!kind || !isArtifactKind(kind))
      return { ok: false, reason: "artifact_ref kind is invalid" };
    if (!encodedPath) return { ok: false, reason: "artifact_ref path must be nonempty" };
    if (hashPrefix !== "sha256" || !hashValue || !fullHashPattern.test(hashValue)) {
      return { ok: false, reason: "artifact_ref hash must be sha256:<64 lowercase hex>" };
    }
    const decoded = decodePath(encodedPath);
    if (!decoded.ok) return decoded;
    const hash = withSha256Prefix(hashValue);
    return {
      ok: true,
      value: artifactRefObject(kind, decoded.value, hash, brand<"ArtifactRef">(value)),
    };
  }

  if (isLegacyArtifactRef(value)) {
    const rel = parts[1];
    const hash = parts[2];
    if (!rel || !hash || !legacyHashPattern.test(hash)) {
      return { ok: false, reason: "legacy artifact_ref must be artifact:<rel>:<hex-hash>" };
    }
    return {
      ok: true,
      value: artifactRefObject(
        "lifecycle",
        normalizeArtifactPath(rel),
        normalizeLegacyHash(hash),
        brand<"ArtifactRef">(value),
      ),
    };
  }

  return {
    ok: false,
    reason:
      "artifact_ref must be artifact:<kind>:<encoded-path>:sha256:<64 hex> or legacy artifact:<rel>:<hash>",
  };
}

export function normalizeLegacyArtifactRef(legacy: string, kind: ArtifactKind): ArtifactRef {
  if (!isArtifactKind(kind)) throw new Error(`invalid artifact kind: ${kind}`);
  const parsed = parseArtifactRef(legacy);
  if (!parsed.ok) throw new Error(parsed.reason);
  const canonical = brand<"ArtifactRef">(
    `artifact:${kind}:${encodeURIComponent(parsed.value.path)}:${parsed.value.hash}`,
  );
  return artifactRefObject(kind, parsed.value.path, parsed.value.hash, canonical);
}

export function isCanonicalArtifactRef(value: string): boolean {
  return parseArtifactRef(value).ok && value.split(":").length === 5;
}

export function isLegacyArtifactRef(value: string): boolean {
  const parts = value.split(":");
  return parts.length === 3 && parts[0] === "artifact";
}

function isArtifactKind(value: string): value is ArtifactKind {
  switch (value) {
    case "plan":
    case "subplan":
    case "audit":
    case "progress":
    case "audit_progress":
    case "status":
    case "handoff":
    case "journal":
    case "run":
    case "concord_collision":
    case "concord_guidance":
    case "lifecycle":
    case "bench_result":
    case "fleet_report":
      return true;
    default:
      return false;
  }
}

function normalizeArtifactPath(value: string): string {
  return value.replace(/\\/g, "/");
}

function normalizeStrictHash(value: string): `sha256:${string}` {
  const lower = value.toLowerCase();
  if (prefixedFullHashPattern.test(lower)) return withSha256Prefix(lower.slice("sha256:".length));
  if (fullHashPattern.test(lower)) return withSha256Prefix(lower);
  throw new Error("artifact hash must be bare 64 lowercase hex or sha256:<64 lowercase hex>");
}

function normalizeLegacyHash(value: string): `sha256:${string}` {
  const lower = value.toLowerCase();
  return lower.startsWith("sha256:")
    ? withSha256Prefix(lower.slice("sha256:".length))
    : withSha256Prefix(lower);
}

function withSha256Prefix(value: string): `sha256:${string}` {
  return `sha256:${value}`;
}

function decodePath(value: string): { ok: true; value: string } | { ok: false; reason: string } {
  try {
    const decoded = normalizeArtifactPath(decodeURIComponent(value));
    if (!decoded) return { ok: false, reason: "artifact_ref path must be nonempty" };
    return { ok: true, value: decoded };
  } catch (error) {
    return {
      ok: false,
      reason: `artifact_ref path is not valid URL encoding: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function artifactRefObject(
  kind: ArtifactKind,
  artifactPath: string,
  hash: `sha256:${string}`,
  ref: ArtifactRefString,
  workspaceId?: WorkspaceId,
): ArtifactRef {
  const base = { kind, path: artifactPath, hash, ref };
  if (workspaceId === undefined) return base;
  return { ...base, workspace_id: workspaceId };
}
