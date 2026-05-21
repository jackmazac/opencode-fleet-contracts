import { createHash } from "node:crypto";
import path from "node:path";
import { ulid } from "ulid";
import { brand } from "./internal-brand.js";
const ulidPattern = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
const workspacePattern = /^ws_[0-9a-f]{16}$/;
const planSlugPattern = /^[a-z0-9][a-z0-9-]*$/;
const wavePattern = /^(?:[a-z0-9][a-z0-9-]*:)?W\d+(?:-[a-z0-9][a-z0-9-]*)?$/;
export function isUlidShaped(value) {
    return ulidPattern.test(value);
}
export function isLegacyId(prefix, value) {
    const expected = `${prefix}_`;
    if (!value.startsWith(expected))
        return false;
    const suffix = value.slice(expected.length);
    return suffix.length > 0 && !isUlidShaped(suffix);
}
export function newAgentRunId() {
    return brand(`run_${ulid()}`);
}
export function parseAgentRunId(value) {
    return parseCanonicalGeneratedId("run", value, "agent_run_id");
}
export function parseLegacyAgentRunId(value) {
    return parseLegacyGeneratedId("run", value, "agent_run_id");
}
export function newPlanId() {
    return brand(`pln_${ulid()}`);
}
export function parsePlanId(value) {
    return parseCanonicalGeneratedId("pln", value, "plan_id");
}
export function parseLegacyPlanId(value) {
    return parseLegacyGeneratedId("pln", value, "plan_id");
}
export function newCorrelationId() {
    return brand(`corr_${ulid()}`);
}
export function parseCorrelationId(value) {
    return parseCanonicalGeneratedId("corr", value, "correlation_id");
}
export function parseLegacyCorrelationId(value) {
    return parseLegacyGeneratedId("corr", value, "correlation_id");
}
export function newToolCallId() {
    return brand(`tool_${ulid()}`);
}
export function parseToolCallId(value) {
    return parseCanonicalGeneratedId("tool", value, "tool_call_id");
}
export function parseLegacyToolCallId(value) {
    return parseLegacyGeneratedId("tool", value, "tool_call_id");
}
export function newFleetRunId() {
    return brand(`fleet_${ulid()}`);
}
export function parseFleetRunId(value) {
    return parseCanonicalGeneratedId("fleet", value, "fleet_run_id");
}
export function parseLegacyFleetRunId(value) {
    return parseLegacyGeneratedId("fleet", value, "fleet_run_id");
}
export function newWorkspaceId(worktreeRoot) {
    const resolved = path.resolve(worktreeRoot);
    const hash = createHash("sha256").update(resolved).digest("hex").slice(0, 16);
    return brand(`ws_${hash}`);
}
export function parseWorkspaceId(value) {
    if (!workspacePattern.test(value)) {
        return { ok: false, reason: "workspace_id must match ws_<16 lowercase sha256 hex chars>" };
    }
    return { ok: true, value: brand(value) };
}
export function parsePlanSlug(value) {
    if (!planSlugPattern.test(value)) {
        return { ok: false, reason: "plan_slug must be lowercase path-safe [a-z0-9][a-z0-9-]*" };
    }
    return { ok: true, value: brand(value) };
}
export function parseWaveId(value) {
    if (!wavePattern.test(value)) {
        return {
            ok: false,
            reason: "wave_id must be W<int>, W<int>-<slug>, or <plan_slug>:W<int>[-<slug>]",
        };
    }
    return { ok: true, value: brand(value) };
}
export function parseLifecycleObjectId(value) {
    const colon = value.indexOf(":");
    if (colon <= 0 || colon === value.length - 1) {
        return { ok: false, reason: "lifecycle_object_id must be <prefix>:<value>" };
    }
    const prefix = value.slice(0, colon);
    const rest = value.slice(colon + 1);
    if (prefix === "source-file") {
        if (rest.trim().length === 0)
            return { ok: false, reason: "source-file path must be nonempty" };
        return { ok: true, value: brand(value), prefix, isExtension: false };
    }
    if (prefix === "package-export") {
        const hash = rest.indexOf("#");
        if (hash <= 0 || hash === rest.length - 1) {
            return {
                ok: false,
                reason: "package-export must be package-export:<pkg-name>#<export-name>",
            };
        }
        return { ok: true, value: brand(value), prefix, isExtension: false };
    }
    if (prefix === "concord-event") {
        const parsed = parseConcordEventId(rest);
        if (!parsed.ok)
            return { ok: false, reason: `concord-event payload invalid: ${parsed.reason}` };
        return { ok: true, value: brand(value), prefix, isExtension: false };
    }
    return { ok: true, value: brand(value), prefix, isExtension: true };
}
export function parseConcordEventId(value) {
    const parts = value.split(":");
    const first = parts[0];
    if (first !== "concord")
        return { ok: false, reason: "concord_event_id must start with concord:" };
    if (parts.length === 2) {
        const id = parts[1];
        if (!id)
            return { ok: false, reason: "concord_event_id id must be nonempty" };
        return { ok: true, value: brand(value), prefix: "concord", id };
    }
    if (parts.length === 3) {
        const daemonNonce = parts[1];
        const id = parts[2];
        if (!daemonNonce)
            return { ok: false, reason: "concord_event_id daemon nonce must be nonempty" };
        if (!id)
            return { ok: false, reason: "concord_event_id id must be nonempty" };
        return { ok: true, value: brand(value), prefix: "concord", daemonNonce, id };
    }
    return {
        ok: false,
        reason: "concord_event_id must be concord:<id> or concord:<daemonNonce>:<id>",
    };
}
export function newSpineSeq(value) {
    if (!Number.isSafeInteger(value) || value < 0) {
        throw new Error("spine_seq must be a non-negative safe integer");
    }
    return brand(value);
}
function parseCanonicalGeneratedId(prefix, value, field) {
    const expected = `${prefix}_`;
    if (!value.startsWith(expected))
        return { ok: false, reason: `${field} must start with ${expected}` };
    const suffix = value.slice(expected.length);
    if (suffix.length === 0)
        return { ok: false, reason: `${field} suffix must be nonempty` };
    if (!isUlidShaped(suffix)) {
        return { ok: false, reason: `${field} suffix must be a canonical ULID` };
    }
    return { ok: true, value: brand(value) };
}
function parseLegacyGeneratedId(prefix, value, field) {
    const expected = `${prefix}_`;
    if (!value.startsWith(expected))
        return { ok: false, reason: `${field} must start with ${expected}` };
    if (!isLegacyId(prefix, value)) {
        return {
            ok: false,
            reason: `${field} must be an explicit legacy ${expected}<non-ulid> identifier`,
        };
    }
    return { ok: true, value: brand(value) };
}
