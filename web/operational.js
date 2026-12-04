/*
 * Jeff operational brain.
 *
 * A dependency-free module with two parts:
 *   1. deriveState(status, ctx) - a pure state machine mapping backend
 *      telemetry to an operational view-model. Kept pure so it is unit tested.
 *   2. createBrain(canvas) - a lightweight canvas 2D "3D" renderer. No WebGL
 *      required; it degrades to a static frame under prefers-reduced-motion and
 *      pauses when the tab is hidden.
 *
 * Loaded as a classic script in the browser (window.JeffOperational) and as a
 * CommonJS module in tests (module.exports).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.JeffOperational = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  "use strict";

  const STATES = {
    ERROR: "error",
    OFFLINE: "offline",
    RECOVERING: "recovering",
    STARTING: "starting",
    TRAINING: "training",
    INFERENCE: "inference",
    DEGRADED: "degraded",
    IDLE: "idle",
  };

  const LABELS = {
    error: "ERROR",
    offline: "OFFLINE",
    recovering: "RECOVERING",
    starting: "STARTING",
    training: "TRAINING",
    inference: "THINKING",
    degraded: "DEGRADED",
    idle: "ONLINE · IDLE",
  };

  // Health state priority, highest first. Used by the state machine and tests.
  const PRIORITY = [
    STATES.ERROR,
    STATES.OFFLINE,
    STATES.RECOVERING,
    STATES.STARTING,
    STATES.TRAINING,
    STATES.INFERENCE,
    STATES.DEGRADED,
    STATES.IDLE,
  ];

  function num(value) {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  function str(value) {
    return typeof value === "string" && value.trim() ? value : null;
  }

  function toIso(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === "number") {
      const ms = value < 1e12 ? value * 1000 : value;
      const d = new Date(ms);
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    }
    return str(value);
  }

  /*
   * Map a backend snapshot plus local connectivity context to an operational
   * view-model. Never throws on missing or invalid fields.
   *
   * ctx:
   *   offline           - confirmed unreachable (caller's failure threshold met)
   *   statusUnavailable - reachable but the status endpoint is failing
   *   starting          - within the initial startup window
   *   recovering        - returned to service recently after a gap
   */
  function deriveState(status, ctx) {
    const c = ctx || {};
    const value = status && typeof status === "object" ? status : null;

    const out = {
      state: STATES.IDLE,
      label: LABELS.idle,
      activity: 0.12,
      degraded: false,
      error: null,
      training: null,
      inference: null,
      health: "healthy",
    };

    const health = (value && value.health) || {};
    const rawTraining = value && value.training;
    const rawInference = value && value.inference;
    const healthState = str(health.state) || "healthy";
    const lastError = str(health.last_error);
    out.health = healthState;

    if (rawTraining && typeof rawTraining === "object") {
      out.training = {
        active: !!rawTraining.active,
        step: num(rawTraining.step),
        totalSteps: num(rawTraining.total_steps),
        progressPercent: num(rawTraining.progress_percent),
        tokensPerSecond: num(rawTraining.tokens_per_second),
        elapsedSeconds: num(rawTraining.elapsed_seconds),
        estimatedRemainingSeconds: num(rawTraining.estimated_remaining_seconds),
        updatedAt: toIso(rawTraining.updated_at),
        stale: !!rawTraining.stale,
      };
    }
    if (rawInference && typeof rawInference === "object") {
      out.inference = {
        active: !!rawInference.active,
        tokensGenerated: num(rawInference.tokens_generated) || 0,
        tokensPerSecond: num(rawInference.tokens_per_second) || 0,
        elapsedMs: num(rawInference.elapsed_ms) || 0,
      };
    }

    const set = (state, activity, extra) => {
      out.state = state;
      out.label = LABELS[state] || LABELS.idle;
      out.activity = activity;
      if (extra) Object.assign(out, extra);
      return out;
    };

    if (healthState === "error") {
      return set(STATES.ERROR, 0.05, { error: lastError || "runtime error" });
    }
    if (c.offline) {
      return set(STATES.OFFLINE, 0.0, { error: lastError });
    }
    if (c.recovering) {
      return set(STATES.RECOVERING, 0.35, { error: lastError });
    }
    if (c.starting) {
      return set(STATES.STARTING, 0.4, { error: lastError });
    }
    if (out.training && out.training.active) {
      const replying = !!(out.inference && out.inference.active);
      return set(STATES.TRAINING, 0.85, {
        degraded: healthState === "degraded",
        concurrent: replying,
        label: replying ? "TRAINING · THINKING" : LABELS.training,
      });
    }
    if (out.inference && out.inference.active) {
      return set(STATES.INFERENCE, 0.7, { degraded: healthState === "degraded" });
    }
    if (c.clientError) {
      return set(STATES.DEGRADED, 0.15, {
        degraded: true,
        error: String(c.clientError),
      });
    }
    if (c.statusUnavailable) {
      return set(STATES.DEGRADED, 0.15, {
        degraded: true,
        error: lastError || "telemetry unavailable",
      });
    }
    if (healthState === "degraded") {
      return set(STATES.DEGRADED, 0.15, {
        degraded: true,
        error: lastError || "telemetry degraded",
      });
    }
    return set(STATES.IDLE, 0.12, {});
  }

  // ---- renderer ----

  const TAU = Math.PI * 2;

  function buildBrainNodes() {
    const nodes = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 62; i++) {
        const y = -1 + (2 * (i + 0.5)) / 62;
        const a = i * 2.399963229728653 + (side < 0 ? 0.17 : 0);
        const ring = Math.sqrt(Math.max(0, 1 - y * y));
        const lobe = 1 + 0.08 * Math.sin(a * 3 + y * 4) + 0.035 * Math.cos(a * 5 - y * 3);
        const front = 0.94 + 0.08 * Math.cos(a * 2);
        const x = side * (0.17 + 0.66 * ring * Math.cos(a) * lobe) * front;
        const z = 0.54 * ring * Math.sin(a) * lobe;
        const hash = ((i * 17 + (side > 0 ? 9 : 3)) % 29) / 28;
        nodes.push({
          x,
          y: y * 0.84,
          z,
          r: 1.5 * (0.8 + 0.4 * hash),
          phase: ((i * 7 + (side > 0 ? 11 : 0)) % 31) / 31,
          side,
        });
      }
    }
    const edges = [];
    for (let i = 0; i < nodes.length; i++) {
      const nearest = nodes
        .map((p, j) => ({
          j,
          d:
            j === i
              ? Infinity
              : (p.x - nodes[i].x) ** 2 +
                (p.y - nodes[i].y) ** 2 +
                (p.z - nodes[i].z) ** 2,
        }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);
      for (const n of nearest) if (n.j > i) edges.push([i, n.j]);
    }
    return { nodes, edges };
  }

  const PALETTE = {
    idle: { signal: "86,129,47", node: "116,124,116", accent: "147,197,114" },
    inference: { signal: "242,196,48", node: "150,132,90", accent: "255,226,120" },
    training: { signal: "86,129,47", node: "110,120,110", accent: "147,197,114" },
    starting: { signal: "176,150,60", node: "140,132,110", accent: "200,170,90" },
    recovering: { signal: "176,150,60", node: "140,132,110", accent: "200,170,90" },
    degraded: { signal: "196,140,40", node: "150,132,96", accent: "220,170,80" },
    error: { signal: "190,70,60", node: "160,110,110", accent: "220,110,100" },
    offline: { signal: "140,145,140", node: "170,172,170", accent: "160,164,160" },
  };

  function createBrain(canvas, options) {
    const opts = options || {};
    const ctx = canvas.getContext("2d");
    const reduced =
      typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;

    const { nodes, edges } = buildBrainNodes();
    let width = 0;
    let height = 0;
    let model = deriveState(null, {});
    let raf = 0;
    let running = false;
    let observer = null;
    let timeOffset = 0;
    let lastFrame = 0;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(lastFrame);
    }

    function draw(time) {
      if (!ctx) return;
      const palette = PALETTE[model.state] || PALETTE.idle;
      const active = model.state === "training" || model.state === "inference";
      const firing = !!(model.inference && model.inference.active);
      const offline = model.state === "offline";
      const signalPalette = firing ? PALETTE.inference : palette;
      const energy = offline ? 0 : active ? model.activity : 0.08 + model.activity * 0.2;

      ctx.clearRect(0, 0, width, height);

      const angle = reduced ? -0.12 : time * 0.00016 + 0.4;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const tilt = 0.16 * Math.sin(angle * 0.7);

      const projected = nodes.map((p, index) => {
        const x = p.x * ca - p.z * sa;
        const z = p.x * sa + p.z * ca;
        const y = p.y * Math.cos(tilt) - z * Math.sin(tilt);
        const depth = p.y * Math.sin(tilt) + z * Math.cos(tilt);
        const perspective = 1 / (1.15 + depth * 0.22);
        return {
          x: width / 2 + x * width * 0.4 * perspective,
          y: height / 2 + y * height * 0.44 * perspective,
          depth,
          scale: perspective,
          r: p.r,
          phase: p.phase,
          index,
        };
      });

      // connections
      ctx.lineWidth = 0.65;
      for (const [ia, ib] of edges) {
        const a = projected[ia];
        const b = projected[ib];
        const alpha =
          0.1 + ((a.depth + b.depth + 2) / 4) * 0.16 + (active ? energy * 0.1 : 0);
        ctx.strokeStyle = `rgba(${palette.node},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // central fissure
      ctx.strokeStyle = `rgba(${palette.node},0.24)`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(width / 2, height * 0.18);
      ctx.bezierCurveTo(width * 0.47, height * 0.38, width * 0.53, height * 0.58, width / 2, height * 0.82);
      ctx.stroke();

      // travelling signals (gold whenever inference is firing, even during training)
      const pulseCount = offline
        ? 0
        : Math.round(
            (active ? 6 + energy * 14 : 2) *
              (model.state === "training" ? 1.3 : 1) *
              (firing ? 1.7 : 1)
          );
      for (let p = 0; p < pulseCount; p++) {
        const speed = (0.00012 + energy * 0.00045) * (firing ? 1.6 : 1);
        const progress = reduced ? (p + 0.5) / pulseCount : (time * speed + p / pulseCount) % 1;
        const edge = edges[(p * 37) % edges.length];
        const a = projected[edge[0]];
        const b = projected[edge[1]];
        const x = a.x + (b.x - a.x) * progress;
        const y = a.y + (b.y - a.y) * progress;
        const radius = firing ? 1.95 : 1.5;
        if (firing) {
          // soft halo so the firing reads as a burst rather than a dot
          ctx.beginPath();
          ctx.arc(x, y, radius * 2.6, 0, TAU);
          ctx.fillStyle = `rgba(${signalPalette.accent},0.18)`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);
        ctx.fillStyle = `rgba(${signalPalette.signal},${firing ? 0.95 : 0.85})`;
        ctx.fill();
      }

      // nodes, far to near
      projected.sort((a, b) => a.depth - b.depth);
      for (const n of projected) {
        const pulse = reduced
          ? 0.5
          : 0.5 + 0.5 * Math.sin(time * (0.001 + energy * 0.004) + n.phase * TAU);
        const activation = offline ? 0 : Math.min(1, energy * 0.7 + pulse * 0.5);
        const radius = n.r * n.scale * (1 + activation * 0.18);
        ctx.beginPath();
        ctx.arc(n.x, n.y, radius, 0, TAU);
        const fill = 0.8 + activation * 0.15;
        ctx.fillStyle = `rgba(255,255,255,${fill.toFixed(3)})`;
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = `rgba(${palette.node},${(0.5 + activation * 0.35).toFixed(3)})`;
        ctx.stroke();
        if (activation > 0.55) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, radius + (firing ? 1.4 : 0.8), 0, TAU);
          ctx.strokeStyle = `rgba(${signalPalette.accent},${(activation * (firing ? 0.55 : 0.35)).toFixed(3)})`;
          ctx.lineWidth = firing ? 1.1 : 0.8;
          ctx.stroke();
        }
      }
    }

    function loop(time) {
      if (!running) return;
      if (!document.hidden && time - lastFrame >= 33) {
        lastFrame = time;
        draw(time + timeOffset);
      }
      raf = requestAnimationFrame(loop);
    }

    function start() {
      if (running || reduced) {
        draw(performance.now());
        return;
      }
      running = true;
      raf = requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    function setView(next) {
      model = next || deriveState(null, {});
      draw(performance.now());
    }

    function onVisibility() {
      if (document.hidden) stop();
      else start();
    }

    if (typeof ResizeObserver === "function") {
      observer = new ResizeObserver(resize);
      observer.observe(canvas);
    }
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    resize();
    start();

    return {
      setView,
      destroy() {
        stop();
        window.removeEventListener("resize", resize);
        document.removeEventListener("visibilitychange", onVisibility);
        if (observer) observer.disconnect();
      },
    };
  }

  return { STATES, LABELS, PRIORITY, PALETTE, deriveState, createBrain };
});
