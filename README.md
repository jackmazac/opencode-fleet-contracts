# @jackmazac/opencode-fleet-contracts

Canonical ID, telemetry, artifact, and health contracts shared across the OpenCode plugin fleet (Host Adapter, Conductor, Engram, Concord, Codemem, opencode-fleet).

## What this package is (and is not)

This is a small zero-runtime-dependency package, aside from `ulid`, that owns the shared vocabulary every fleet plugin agrees on: IDs, telemetry envelopes, artifact references, and health reports. It contains hand-written TypeScript types plus runtime validators, constructors, parsers, and normalizers. It is built for Bun + TSGo and is consumed directly by CLIs, daemons, plugins, and build tooling.

This is not a plugin wrapper; use `@jackmazac/opencode-host-adapter` for plugin-boundary safety. It is not a validation library for arbitrary data; use Zod or Ajv for product schemas. It is not a product-behavior package. It defines shared shapes and offers focused helpers for constructing, parsing, and normalizing those shapes. Nothing more.

## Install

Two integration patterns are supported.

**A. Direct import** (CLIs, daemons, fleet tooling):

```bash
bun add @jackmazac/opencode-fleet-contracts
```

```ts
import { newCorrelationId, validateTelemetryEnvelope } from "@jackmazac/opencode-fleet-contracts";
```

**B. Via Host Adapter** (plugin authors, avoiding a second dependency):

```ts
// Namespace form (recommended when you also use wrapPlugin):
import { fleetContracts } from "@jackmazac/opencode-host-adapter";
fleetContracts.validateTelemetryEnvelope(envelope);

// Or subpath flat form:
import { validateTelemetryEnvelope } from "@jackmazac/opencode-host-adapter/contracts";
```

Both patterns resolve to the same module instance, verified by compatibility tests.

## What's inside

- **`./ids`** — Branded types (`WorkspaceId`, `PlanId`, `PlanSlug`, `WaveId`, `AgentRunId`, `CorrelationId`, `ToolCallId`, `SpineSeq`, `LifecycleObjectId`, `ConcordEventId`, `FleetRunId`) plus constructors (`newAgentRunId`, `newPlanId`, `newCorrelationId`, `newToolCallId`, `newFleetRunId`, `newWorkspaceId(worktreeRoot)`, `newSpineSeq(n)`), parsers (`parseAgentRunId`, `parsePlanId`, `parsePlanSlug`, `parseWaveId`, `parseCorrelationId`, `parseToolCallId`, `parseFleetRunId`, `parseWorkspaceId`, `parseLifecycleObjectId`, `parseConcordEventId`), and legacy helpers (`isUlidShaped`, `isLegacyId`). ULID generation comes from the `ulid` npm package. `workspace_id` is `ws_<16 lc sha256 hex>` of the resolved worktree root, matching Conductor's existing algorithm.
- **`./context`** — `FleetContext` with nullable correlation IDs, `emptyFleetContext()`, `mergeFleetContext(base, override)`, `decodeFleetContext(unknown)`, and `fleetContextToJson(ctx)`. `decodeFleetContext` is the canonical edge decoder: it accepts snake_case or camelCase keys, ignores unknown fields, and returns `{ok: true, value}` or `{ok: false, errors}`.
- **`./telemetry`** — `FleetTelemetryEnvelope` with `schema_version: 1`, ISO 8601 `ts`, `kind`, `plugin`, optional `tool`, optional `durationMs`, `status`, optional `error`, all correlation IDs nullable, and optional `opencode: {sessionID?, callID?}` passthrough. Exports include `TelemetryStatus`, `TelemetryKind` (named kinds plus custom `<seg>.<seg>` strings), `TelemetryError`, `validateTelemetryEnvelope(unknown)`, and `makeEnvelope(partial)`.
- **`./artifacts`** — `ArtifactKind` (14 kinds: `plan`, `subplan`, `audit`, `progress`, `audit_progress`, `status`, `handoff`, `journal`, `run`, `concord_collision`, `concord_guidance`, `lifecycle`, `bench_result`, `fleet_report`), `ArtifactRef`, `ArtifactRefString`, `buildArtifactRef`, `parseArtifactRef`, `normalizeLegacyArtifactRef(legacy, kind)`, `isCanonicalArtifactRef`, and `isLegacyArtifactRef`. The parser accepts canonical refs and legacy Engram `artifact:<rel>:<hash>` refs.
- **`./health`** — `HealthReport`, `HealthStatus` (`ok|warn|fail`), `HealthCheckStatus` (`ok|warn|fail|skip`), `HealthCheck`, `HealthSummary`, `summarizeChecks`, `makeHealthReport`, `validateHealthReport`, and `normalizeFleetHealthReport`. `normalizeFleetHealthReport` maps today's Fleet `pass` to `ok` and `details` to `detail`.
- **`.`** — Root export that re-exports every subpath for flat imports.

## Dependency graph

```text
                    @jackmazac/opencode-fleet-contracts (this package)
                                 │
                                 │  depended on by
                                 ▼
                    @jackmazac/opencode-host-adapter
                                 │
                                 │  re-exported as `fleetContracts` and `/contracts`
                                 │  peer/runtime-dep by every plugin
                                 ▼
          ┌────────────┬──────────┬──────────┬──────────┐
          ▼            ▼          ▼          ▼          ▼
     conductor      engram     concord    codemem    opencode-fleet
     (plans,        (memory,   (locks,    (graph,    (install,
      lifecycle,    artifacts, conflict   drift,     doctor, test,
      run mirrors)  retrieval) events)    review)    reports)
```

CLIs and daemons may import directly from `@jackmazac/opencode-fleet-contracts` without going through Host Adapter. That is the intended path for Rust-adjacent tooling and standalone scripts that have no plugin wrapping semantics.

## Import rules

1. **Never `import` from two copies.** Every fleet plugin MUST resolve the contracts package to exactly one module instance. Use `file:` dependencies for local development (`"@jackmazac/opencode-fleet-contracts": "file:../opencode-fleet-contracts"`). Bun's linker shares symlinks correctly.
2. **No type assertions (`as`, `!`, double casts) when consuming contracts.** Use the provided parsers (`parseAgentRunId`, etc.) which return `{ok, reason|value}`. If inference fails, pass through `decodeFleetContext`.
3. **No re-defining contract types in your plugin.** If you need a narrower type, such as only the IDs your plugin cares about, use `Pick<FleetContext, "workspace_id" | "correlation_id">`, not a new interface.
4. **No invention of IDs that parse as canonical.** If your plugin receives a string like `ws_foo`, pass it through `parseWorkspaceId`; do not assert its type. Legacy-shaped IDs with a non-ULID suffix under a canonical prefix are accepted by the parsers; your plugin should not guard against them.
5. **All telemetry goes through `makeEnvelope()` then Host Adapter's `emit()`.** Do not hand-build envelopes; you will miss fields.
6. **Schema version stays at `1` for Wave 0-W7.** Breaking changes bump to `2` with a migration plan.

## Versioning & compatibility

- Semver with `0.x` signaling pre-stable.
- Additive new fields are patch releases, for example `0.1.0` to `0.1.1`.
- New required fields or renamed fields are breaking changes and coordinate with a new `schema_version`.
- Legacy parsers stay supported indefinitely. Historical Conductor records with non-ULID IDs continue to validate.

## Development

```bash
bun install
bun run check    # typecheck + tests
```

There are 44 unit tests across 5 modules, all passing at `0.1.0`.

## Status

Pre-stable. Ships as part of the OpenCode plugin fleet rollout (plan slug `fleet-correlation`). Wave 0: this package exists. Wave 1+: plugins adopt.

## License

MIT.
