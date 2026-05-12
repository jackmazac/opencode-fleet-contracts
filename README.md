# @jackmazac/opencode-fleet-contracts

Canonical ID, telemetry, artifact, and health contracts for the OpenCode plugin fleet.

## What this is

This package is the shared vocabulary every fleet component agrees on: branded IDs, correlation context, telemetry envelopes, artifact references, and health reports. It is consumed directly by CLIs and daemons, and re-exported from `@jackmazac/opencode-host-adapter` for plugin authors who already depend on that package. It intentionally has one tiny runtime dependency, `ulid`, and no validation-framework dependencies.

This is not a plugin wrapper (use `@jackmazac/opencode-host-adapter` for that), not a general-purpose validation library, and not a product-behavior package.

## What's inside

Five subpath modules, all re-exported from `.` for flat imports:

- **`./ids`** — Branded types (`WorkspaceId`, `PlanId`, `PlanSlug`, `WaveId`, `AgentRunId`, `CorrelationId`, `ToolCallId`, `SpineSeq`, `LifecycleObjectId`, `ConcordEventId`, `FleetRunId`) plus constructors (`newAgentRunId`, `newPlanId`, `newCorrelationId`, `newToolCallId`, `newFleetRunId`, `newWorkspaceId(worktreeRoot)`, `newSpineSeq(n)`), canonical parsers (`parseAgentRunId`, `parsePlanId`, `parsePlanSlug`, `parseWaveId`, `parseCorrelationId`, `parseToolCallId`, `parseFleetRunId`, `parseWorkspaceId`, `parseLifecycleObjectId`, `parseConcordEventId`), explicit legacy parsers (`parseLegacyAgentRunId`, `parseLegacyPlanId`, `parseLegacyCorrelationId`, `parseLegacyToolCallId`, `parseLegacyFleetRunId`), and guards (`isUlidShaped`, `isLegacyId`). `workspace_id` is `ws_<16 lc sha256 hex>` derived from the resolved worktree root. Canonical generated-ID parsers require a ULID suffix; legacy non-ULID values must be parsed through the explicit legacy helpers. All parsers return `{ ok: true, value }` or `{ ok: false, reason }`.

- **`./context`** — `FleetContext` (all 12 correlation IDs, all nullable), `emptyFleetContext()`, `mergeFleetContext(base, override)`, `decodeFleetContext(unknown)`, `fleetContextToJson(ctx)`. `decodeFleetContext` is the canonical edge decoder: accepts snake_case or camelCase keys, ignores unknown fields.

- **`./telemetry`** — `FleetTelemetryEnvelope` (`schema_version: 1`, ISO 8601 `ts`, `kind`, `plugin`, optional `tool` / `durationMs` / `error`, `status`, all 12 correlation IDs nullable, optional `opencode: { sessionID?, callID? }` passthrough). Also exports `TelemetryStatus`, `TelemetryKind`, `TelemetryError`, `validateTelemetryEnvelope(unknown)`, and `makeEnvelope(partial)`.

- **`./artifacts`** — `ArtifactKind` (14 kinds: `plan`, `subplan`, `audit`, `progress`, `audit_progress`, `status`, `handoff`, `journal`, `run`, `concord_collision`, `concord_guidance`, `lifecycle`, `bench_result`, `fleet_report`), `ArtifactRef`, `ArtifactRefString`, `buildArtifactRef`, `parseArtifactRef`, `normalizeLegacyArtifactRef(legacy, kind)`, `isCanonicalArtifactRef`, `isLegacyArtifactRef`. The parser accepts canonical refs (`artifact:<kind>:<encoded-path>:sha256:<64hex>`) and Engram's legacy `artifact:<rel>:<hash>` refs.

- **`./health`** — `HealthReport` (`schema_version: 1`), `HealthStatus` (`ok|warn|fail`), `HealthCheckStatus` (`ok|warn|fail|skip`), `HealthCheck`, `HealthSummary`, `summarizeChecks`, `makeHealthReport`, `validateHealthReport`, `normalizeFleetHealthReport`. `normalizeFleetHealthReport` maps Fleet's legacy `pass` status to `ok` and `details` to `detail`. Plugin metrics such as RSS, queue depth, dropped work, store bytes, and operation histograms belong under named `HealthCheck.detail` objects; top-level plugin-specific metrics are not part of the canonical report and are not preserved by validation.

## Dependency graph

```text
          @jackmazac/opencode-fleet-contracts  (this package)
                           |
                           |  depended on by
                           v
          @jackmazac/opencode-host-adapter
                           |
                           |  re-exported as `fleetContracts` and `/contracts`
                           |  peer/runtime-dep by every plugin
                           v
      +----------+---------+---------+-----------+
      |          |         |         |           |
      v          v         v         v           v
 conductor    engram    concord   codemem   opencode-fleet
 (plans,      (memory,  (locks,   (graph,   (install,
  lifecycle,  artifacts, conflict  drift,    doctor, test,
  run mirrors) retrieval) events)  review)   reports)
```

CLIs and daemons (including Rust-adjacent tooling) may import directly from `@jackmazac/opencode-fleet-contracts` without going through Host Adapter.

## Import rules

1. **One module instance only.** Every fleet component must resolve the contracts package to exactly one copy. Use `file:` dependencies for local development (`"@jackmazac/opencode-fleet-contracts": "file:../opencode-fleet-contracts"`). Bun's linker shares symlinks correctly.
2. **No type assertions when consuming contracts.** Use the provided parsers (`parseAgentRunId`, etc.) which return `{ ok, reason | value }`. Never use `as`, `!`, or double-cast to force a branded type.
3. **No re-defining contract types in your plugin.** If you need a narrower type, use `Pick<FleetContext, "workspace_id" | "correlation_id">`, not a new interface.
4. **No ID invention.** Do not construct branded ID strings manually. If you receive a string, pass it through the appropriate parser.
5. **All telemetry through `makeEnvelope()` then Host Adapter's `emit()`.** Do not hand-build envelopes; required fields will be missed.
6. **`schema_version` stays at `1` for Waves 0–7.** Breaking changes bump to `2` with a migration plan across all consumers.

## Install

**A. Direct import** (CLIs, daemons, fleet tooling, Rust-adjacent scripts):

```bash
bun add @jackmazac/opencode-fleet-contracts
```

```ts
import { newCorrelationId, validateTelemetryEnvelope } from "@jackmazac/opencode-fleet-contracts";
```

**B. Via Host Adapter** (plugin authors, to avoid a second dependency):

```ts
// Namespace form (recommended when you also use wrapPlugin):
import { fleetContracts } from "@jackmazac/opencode-host-adapter";
fleetContracts.validateTelemetryEnvelope(envelope);

// Or flat subpath form:
import { validateTelemetryEnvelope } from "@jackmazac/opencode-host-adapter/contracts";
```

Both patterns resolve to the same module instance, verified by compatibility tests.

## Versioning & compatibility

- Semver with `0.x` signaling pre-stable. Current version: `0.1.0`.
- Additive new fields are patch releases (e.g. `0.1.0` → `0.1.1`).
- New required fields, renamed fields, or removed fields are breaking changes and require a new `schema_version` coordinated across all consumers.
- Legacy parsers (`parseLegacy*Id`, `isLegacyId`, legacy artifact ref) stay supported indefinitely. Historical records with non-ULID ID suffixes continue to parse only through the explicit legacy helpers; canonical telemetry and context validation requires current ID shapes.

## Development

```bash
bun install
bun run check
```

## Fleet context

This package is the foundation layer for the OpenCode plugin fleet (plan slug `fleet-correlation`, 8 waves complete). The other seven components:

| Component | Role | CLI |
|---|---|---|
| `@jackmazac/opencode-host-adapter` | Plugin-boundary safety: validate, wrap, telemetry emit, contract tests | `opencode-check-no-zod-import`, `opencode-audit-zod` |
| `opencode-conductor` | Doctrine, plans/waves, run records, lifecycle artifacts, spine | `conductor` |
| `engram` | Durable memory, artifacts, telemetry sink, retrieval | `engram` |
| `concord` | Live edit coordination, hunk-level locks, collision events | `concord` |
| `codemem` | Code-graph truth, drift, impact, review focus | `codemem` |
| `opencode-fleet` | Install/update/doctor/test/hygiene/generate-opencode-json/telemetry/policy | `opencode-fleet` |
| `~/.config/opencode` | Runtime distribution: `fleet.jsonc` manifest, generated `opencode.json`, Fleet script wrappers | — |

## License

MIT
