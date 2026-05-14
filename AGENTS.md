# @mazac-fox/opencode-fleet-contracts — agent guide

## Scope

This repo is pure contracts. Types, runtime validators, constructors, parsers, and normalizers. No business logic. No network. No side effects except test fixtures.

Five source modules: `ids.ts`, `context.ts`, `telemetry.ts`, `artifacts.ts`, `health.ts`. One barrel: `index.ts`. One internal helper: `internal-brand.ts` (never export it).

## What agents do here

- **Add a new ID kind**: add a branded type and `new*` / `parse*` pair to `ids.ts`, expose on `FleetContext`, extend `validateTelemetryEnvelope` / `decodeFleetContext` / `makeEnvelope`, add tests.
- **Extend the telemetry envelope**: add an optional field to `FleetTelemetryEnvelope` in `telemetry.ts`, update `validateTelemetryEnvelope` and `makeEnvelope`, update tests. If the field is required or renames an existing field, this is a breaking change — see Schema changes below.
- **Add an artifact kind**: add the string literal to `ArtifactKind` in `artifacts.ts` and the corresponding `case` in `isArtifactKind`. Add a test.
- **Extend health report fields**: add an optional field to `HealthReport` in `health.ts`, update `makeHealthReport` and `validateHealthReport`, update tests.

## What agents do NOT do here

- Do not add plugin-specific fields to shared shapes (e.g. a `conductor_plan_slug` field on `FleetContext`). Use `Pick<FleetContext, ...>` in the plugin.
- Do not invent new ID prefixes without coordinating with all plugins that parse them.
- Do not add Zod, Ajv, Joi, or any schema-validation library as a dependency. Hand-written validators keep this package zero-dep (beyond `ulid`).
- Do not remove or mutate legacy parsers (`isLegacyId`, legacy `artifact:<rel>:<hash>` refs). Back-compat is indefinite.
- Do not publish to npm without explicit user approval.
- Do not add a `schema_version: 2` path without a migration plan covering all consumers.

## Type safety rules

- No `as` on unknown data. Use `isRecord()` / `isString()` / `typeof x === "string"` guards before narrowing.
- Branded types are constructed only via the exported `new*` constructors or via `brand()` in `internal-brand.ts`. Never call `brand()` from outside that file; never use `as BrandedType` elsewhere.
- `internal-brand.ts` is the ONE place the `Brand` helper and `brand()` function live. It is not exported from the package.
- Parsers return `{ ok: true, value: T }` or `{ ok: false, reason: string }` — always check `ok` before using `value`.

## Schema changes

- **Additive fields** (new optional fields on existing shapes): no version bump, no migration. Patch release.
- **Renamed or removed fields, new required fields**: bump `schema_version` from `1` to `2`. Write a migration plan before touching any source. Coordinate with every plugin that imports the affected shape. Legacy `schema_version: 1` parsers must remain working alongside new ones.
- **Legacy parsers** (`isLegacyId`, `isLegacyArtifactRef`, `normalizeLegacyArtifactRef`): never remove. Historical Conductor records with non-ULID ID suffixes and historical Engram `artifact:<rel>:<hash>` refs must continue to parse.

## Validation

```bash
bun run check    # typecheck (tsgo --noEmit) + bun test
```

44 tests today across 5 modules (ids, context, telemetry, artifacts, health). Every new exported behavior needs a test. No test requires network access or mocks — all inputs are inline fixtures.

## Common commands

```bash
bun install
bun run typecheck    # tsgo --noEmit
bun test             # run all 44 tests
bun run check        # typecheck + tests (run before every commit)
```

## How this fits the fleet

This package is Wave 0 of the `fleet-correlation` plan — the foundation everything else depends on. The canonical plan lives at `~/Developer/opencode-conductor/.opencode/plans/fleet-correlation.md`.

The correlation model threaded end-to-end:

```text
plan(plan_id, plan_slug)
  └─ wave(wave_id)
       └─ agent_run(agent_run_id, correlation_id, workspace_id)
            └─ tool_call(tool_call_id)
                 ├─ lifecycle_object_id[]
                 ├─ artifact_ref[]
                 ├─ spine_seq[]
                 ├─ concord_event_id
                 └─ telemetry envelopes --> fleet_run_id
```

All 12 IDs are defined here. All plugins carry them via `FleetContext`. All telemetry envelopes carry them via `FleetTelemetryEnvelope`.

## Coordination

Changes here ripple to every plugin. If you're adding an ID or field:

1. Update this package and its tests first.
2. Update `@mazac-fox/opencode-host-adapter`: re-export the new type from `fleetContracts` and `/contracts`; update `wrapPlugin` if the new field participates in telemetry propagation.
3. Update every plugin that consumes the affected shape. Contract tests in host-adapter catch structural gaps.
4. Update `opencode-fleet/src/manifest.ts` expected_tools defaults if tool surface changed.
5. If `opencode.json` shape changed, regenerate: `opencode-fleet generate-opencode-json --force`.

When in doubt, add to this package first, verify `bun run check` passes, then propagate outward.
