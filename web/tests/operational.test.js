import { test } from "node:test";
import assert from "node:assert/strict";
import "../operational.js";

const op = globalThis.JeffOperational;
assert.ok(op && typeof op.deriveState === "function", "operational module must load");

function status(overrides = {}) {
  return Object.assign(
    {
      runtime: { state: "online", healthy: true },
      operation: { type: "idle", state: "idle" },
      training: null,
      inference: { active: false, tokens_generated: 0, tokens_per_second: 0, elapsed_ms: 0 },
      health: { state: "healthy", last_error: null },
      updated_at: "2026-12-04T00:00:00Z",
    },
    overrides
  );
}

function training(overrides = {}) {
  return Object.assign(
    {
      active: true,
      status: "training",
      step: 1200,
      total_steps: 18925,
      progress_percent: 6.34,
      tokens_per_second: 1200,
      elapsed_seconds: 3600,
      estimated_remaining_seconds: 30000,
      stale: false,
    },
    overrides
  );
}

function inference(overrides = {}) {
  return Object.assign(
    { active: true, tokens_generated: 42, tokens_per_second: 27.5, elapsed_ms: 1527 },
    overrides
  );
}

test("priority order is explicit and stable", () => {
  assert.deepEqual(op.PRIORITY, [
    "error",
    "offline",
    "recovering",
    "starting",
    "training",
    "inference",
    "degraded",
    "idle",
  ]);
});

test("online idle when healthy with no active operation", () => {
  const view = op.deriveState(status(), {});
  assert.equal(view.state, "idle");
  assert.equal(view.label, "ONLINE · IDLE");
  assert.equal(view.training, null);
  assert.equal(view.inference.active, false);
});

test("training state exposes step, progress and rate", () => {
  const view = op.deriveState(status({ training: training() }), {});
  assert.equal(view.state, "training");
  assert.equal(view.training.step, 1200);
  assert.equal(view.training.totalSteps, 18925);
  assert.equal(view.training.progressPercent, 6.34);
  assert.equal(view.training.tokensPerSecond, 1200);
});

test("inference state exposes tokens and measured rate", () => {
  const view = op.deriveState(status({ inference: inference() }), {});
  assert.equal(view.state, "inference");
  assert.equal(view.inference.active, true);
  assert.equal(view.inference.tokensGenerated, 42);
  assert.equal(view.inference.tokensPerSecond, 27.5);
});

test("training outranks inference but both remain visible", () => {
  const view = op.deriveState(
    status({ training: training(), inference: inference() }),
    {}
  );
  assert.equal(view.state, "training");
  assert.equal(view.training.active, true);
  assert.equal(view.inference.active, true);
  assert.equal(view.concurrent, true);
  assert.match(view.label, /TRAINING/);
  assert.match(view.label, /THINKING/);
});

test("training alone has no concurrent reply flag", () => {
  const view = op.deriveState(status({ training: training() }), {});
  assert.equal(view.state, "training");
  assert.equal(view.concurrent, false);
  assert.equal(view.label, "TRAINING");
});

test("error health wins over an active operation", () => {
  const view = op.deriveState(
    status({
      training: training(),
      health: { state: "error", last_error: "model load failed" },
    }),
    {}
  );
  assert.equal(view.state, "error");
  assert.equal(view.error, "model load failed");
});

test("offline context produces an inactive brain", () => {
  const view = op.deriveState(null, { offline: true });
  assert.equal(view.state, "offline");
  assert.equal(view.activity, 0);
});

test("recovering outranks training per priority", () => {
  const view = op.deriveState(status({ training: training() }), { recovering: true });
  assert.equal(view.state, "recovering");
});

test("starting outranks training per priority", () => {
  const view = op.deriveState(status({ training: training() }), { starting: true });
  assert.equal(view.state, "starting");
});

test("degraded health shows degraded when nothing is active", () => {
  const view = op.deriveState(
    status({ health: { state: "degraded", last_error: "training status is stale" } }),
    {}
  );
  assert.equal(view.state, "degraded");
  assert.equal(view.error, "training status is stale");
});

test("degraded health does not hide active training", () => {
  const view = op.deriveState(
    status({
      training: training(),
      health: { state: "degraded", last_error: "telemetry lag" },
    }),
    {}
  );
  assert.equal(view.state, "training");
  assert.equal(view.degraded, true);
});

test("stale training snapshot is not shown as active", () => {
  const view = op.deriveState(
    status({ training: training({ active: false, stale: true }) }),
    {}
  );
  assert.equal(view.training.active, false);
  assert.notEqual(view.state, "training");
});

test("status endpoint unavailable is degraded, not offline", () => {
  const view = op.deriveState(null, { statusUnavailable: true });
  assert.equal(view.state, "degraded");
});

test("client-side inference failure is degraded with a message", () => {
  const view = op.deriveState(status(), { clientError: "inference failed" });
  assert.equal(view.state, "degraded");
  assert.equal(view.error, "inference failed");
});

test("null status with no context is idle, not error", () => {
  const view = op.deriveState(null, {});
  assert.equal(view.state, "idle");
});

test("missing telemetry fields are tolerated", () => {
  const view = op.deriveState({ health: {} }, {});
  assert.equal(view.state, "idle");
  assert.equal(view.training, null);
  assert.equal(view.inference, null);
});

test("invalid telemetry values become null without throwing", () => {
  const view = op.deriveState(
    status({
      training: { active: true, step: "nan", total_steps: {}, tokens_per_second: "fast" },
      inference: { active: true, tokens_generated: "x", elapsed_ms: null },
    }),
    {}
  );
  assert.equal(view.state, "training");
  assert.equal(view.training.step, null);
  assert.equal(view.training.totalSteps, null);
  assert.equal(view.training.tokensPerSecond, null);
  assert.equal(view.inference.tokensGenerated, 0);
  assert.equal(view.inference.elapsedMs, 0);
});

test("never reports training or thinking when the operation is inactive", () => {
  const view = op.deriveState(
    status({
      training: training({ active: false, stale: false }),
      inference: inference({ active: false }),
    }),
    {}
  );
  assert.equal(view.state, "idle");
  assert.notEqual(view.state, "training");
  assert.notEqual(view.state, "inference");
});

test("returns to idle after a completed inference", () => {
  const during = op.deriveState(status({ inference: inference() }), {});
  assert.equal(during.state, "inference");
  const after = op.deriveState(status({ inference: inference({ active: false }) }), {});
  assert.equal(after.state, "idle");
});

test("inference uses a distinct signal colour", () => {
  const inference = op.PALETTE.inference.signal;
  for (const state of ["idle", "training", "starting", "recovering", "degraded", "error", "offline"]) {
    assert.notEqual(inference, op.PALETTE[state].signal, `inference must differ from ${state}`);
  }
});

test("abnormal states have distinct signal colours", () => {
  const signals = ["error", "degraded", "offline", "starting"].map(
    (state) => op.PALETTE[state].signal
  );
  assert.equal(new Set(signals).size, signals.length);
});
