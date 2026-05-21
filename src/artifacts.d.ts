import type { WorkspaceId } from "./ids.ts";
export type ArtifactKind = "plan" | "subplan" | "audit" | "progress" | "audit_progress" | "status" | "handoff" | "journal" | "run" | "concord_collision" | "concord_guidance" | "lifecycle" | "bench_result" | "fleet_report";
export type ArtifactRefString = string & {
    readonly __brand: "ArtifactRef";
};
export type ArtifactRef = {
    kind: ArtifactKind;
    path: string;
    hash: `sha256:${string}`;
    workspace_id?: WorkspaceId;
    ref: ArtifactRefString;
};
export type ArtifactRefParseResult = {
    ok: true;
    value: ArtifactRef;
} | {
    ok: false;
    reason: string;
};
export declare function buildArtifactRef(input: {
    kind: ArtifactKind;
    path: string;
    hash: string;
    workspace_id?: WorkspaceId;
}): ArtifactRef;
/**
 * Parses canonical refs and Engram's legacy `artifact:<rel>:<hash>` refs.
 * Legacy refs return `kind: "lifecycle"` and preserve the legacy `ref` string;
 * callers that know the true kind can call `normalizeLegacyArtifactRef`.
 */
export declare function parseArtifactRef(value: string): ArtifactRefParseResult;
export declare function normalizeLegacyArtifactRef(legacy: string, kind: ArtifactKind): ArtifactRef;
export declare function isCanonicalArtifactRef(value: string): boolean;
export declare function isLegacyArtifactRef(value: string): boolean;
