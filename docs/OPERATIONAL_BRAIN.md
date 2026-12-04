# Operational Brain

The sidebar brain is an operational visualization of the runtime, not a
decorative animation. It is driven by real backend telemetry and degrades
gracefully. This document defines the states, the telemetry sources, the
priority order, and the build/deploy requirements.

## Components

| Component | Location | Role |
|---|---|---|
| `web/operational.js` | embedded in the runtime | Pure state machine (`deriveState`) + canvas 3D renderer (`createBrain`) |
| `web/index.html` | embedded in the runtime | Card, polling loop, SSE merge, session/model/training panels |
| `runtime/src/server.rs` | runtime | `GET /health`, `GET /api/operational`, inference telemetry |

`web/operational.js` and `web/index.html` are embedded with `include_str!` /
`include_bytes!`. **Frontend changes require a runtime rebuild and redeploy.**

## States

| State | Meaning | Brain behaviour |
|---|---|---|
| `error` | Runtime reachable and reporting an operational error | Warning colour, activity stops |
| `offline` | Runtime unreachable after the failure threshold | Inactive, static |
| `recovering` | Returned to service recently after a gap | Intermittent activity ramping up |
| `starting` | No authoritative snapshot yet | Gradual activation |
| `training` | A real training job is active | Broad, sustained activity, high signal count |
| `inference` | A prompt is being generated | Focused, rapid signal propagation |
| `degraded` | Reachable but telemetry is stale/unavailable, or an error occurred | Reduced/irregular activity + message |
| `idle` | Healthy, nothing running | Calm, low-frequency pulsing |

Labels: `ERROR`, `OFFLINE`, `RECOVERING`, `STARTING`, `TRAINING`, `THINKING`,
`DEGRADED`, `ONLINE · IDLE`. Colour is never the only signal: the label and the
detail line always state the condition.

## State priority

`deriveState(status, ctx)` resolves in this order (see `PRIORITY` in
`web/operational.js`):

1. `error` (health.state == "error")
2. `offline` (ctx.offline)
3. `recovering` (ctx.recovering)
4. `starting` (no snapshot yet)
5. `training` (training.active)
6. `inference` (inference.active)
7. `degraded` (ctx.clientError / ctx.statusUnavailable / health.state degraded)
8. `idle`

Training outranks inference, but both objects are returned, so concurrent
training and inference are both represented (`operation.type` picks the
dominant one). A degraded health does not hide an active operation: the
operation state is shown with `degraded: true`.

## Telemetry sources

### `GET /health` (public, read-only)

Liveness only. Returns `{ ok, service, model, version, uptime_seconds }` with no
auth. Used to distinguish "runtime reachable but status failing" from
"unreachable".

### `GET /api/operational` (session, read-only)

```json
{
  "runtime": { "state": "online", "healthy": true, "model": "Jeff-LLM-003",
               "version": "0.1.0", "uptime_seconds": 1234,
               "last_heartbeat": "2026-12-04T09:10:45Z" },
  "operation": { "type": "training", "state": "running" },
  "training": { "active": true, "stale": false, "status": "training",
                "run": "baseline_full_v4", "step": 1200, "total_steps": 18925,
                "progress_percent": 6.34, "tokens_per_second": 1200,
                "elapsed_seconds": 3600, "estimated_remaining_seconds": 30000,
                "updated_at": "2026-12-04T09:00:00Z", "snapshot_age_seconds": 4 },
  "inference": { "active": false, "tokens_generated": 0,
                 "tokens_per_second": 0, "elapsed_ms": 0,
                 "last_completed_at": null },
  "health": { "state": "healthy", "last_error": null },
  "updated_at": "2026-12-04T09:10:45Z"
}
```

Every snapshot is timestamped. Missing data is `null`, never invented.

- **Inference** is measured in `generate_stream` (and `generate`): the runtime
  increments an active counter on start, records real `tokens_generated` and
  `elapsed_ms` per token, and records the completion time. The frontend also
  merges SSE `tokens_generated`/`elapsed_ms` events for smooth updates.
- **Training** is read from `training_status.json` (written by the VPS progress
  publisher). Source of truth for `step`, `total_steps`, `progress`,
  `tokens_per_sec`, `elapsed_sec`, `eta_sec`.

## Health and staleness thresholds

- **Training stale:** a `training` snapshot older than **120 s** (file mtime) is
  treated as not active (`training.active = false`, `training.stale = true`)
  and sets `health.state = "degraded"` with `last_error = "training status is
  stale"`. This prevents a dead run from showing TRAINING forever.
- **Inference error:** an executor error sets `health.state = "degraded"` with a
  short message (no internal traces).
- **Offline:** the frontend tolerates **3 consecutive** failed `/api/operational`
  polls, then probes `/health`. If `/health` also fails, state becomes
  `offline`; if `/health` succeeds but status fails, state becomes `degraded`
  (session/telemetry issue, not a dead runtime).

## Frontend behaviour

- Polls `/api/operational` every 2 s; merges SSE events during generation.
- Animation pauses when the tab is hidden (`visibilitychange`) and respects
  `prefers-reduced-motion` (static frame).
- Handles resize and device pixel ratio via `ResizeObserver`.
- No third-party dependency; custom canvas 2D projection (no WebGL required).
- `initOperational()` is wrapped in try/catch: a visualizer failure never breaks
  chat.

## Build requirements

```bash
cd runtime
cargo build --release        # embeds web/index.html and web/operational.js
```

Frontend unit tests (state machine):

```bash
cd web
npm test        # node --test  -> web/tests/operational.test.js
```

## Production deployment requirements

The operational brain is **not deployed**. Production currently runs the older
2D visualizer binary (`sha256 d1b48646...`), which has `neural-canvas` and SSE
`tokens_generated` but no `operational.js`, no `/api/operational`, and no public
`/health`. Deploying this requires, with explicit owner approval:

1. `cargo build --release` in `runtime/`.
2. Back up `/home/jeff/app/jeff-runtime`.
3. Swap the binary and restart `jeff` only.
4. Verify `/health` returns 200 and `/api/operational` returns the schema above.

## Known limitations

- The runtime does not currently emit a distinct `health.state = "error"`; the
  ERROR state is unit-tested but is only reachable if the backend reports it.
  Degraded/stale is fully wired.
- Offline detection is a client heuristic (3 failures + `/health` probe), not a
  server-pushed signal.
- The training snapshot is only as fresh as the progress publisher; if the
  publisher stops while training continues, the brain shows DEGRADED until it
  resumes.
- Platform/training status is read from the process working directory
  (`training_status.json`); the systemd unit sets the working directory.
