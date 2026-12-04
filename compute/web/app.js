(() => {
  "use strict";

  const state = {
    user: null,
    application: null,
    pendingTimer: null,
  };

  const $ = (id) => document.getElementById(id);
  const views = ["login", "password", "application", "dashboard", "leaderboard", "admin"];
  const rankLabels = {
    unranked: "Unranked",
    seeder: "Seeder",
    computer: "Computer",
    researcher: "Researcher",
  };

  // ---------- helpers ----------

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "html") node.innerHTML = value; // only static, never data
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else if (key === "dataset") Object.assign(node.dataset, value);
      else node.setAttribute(key, value === true ? "" : value);
    }
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child.nodeType ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  function setView(name) {
    for (const view of views) {
      const section = $(`view-${view}`);
      if (section) section.hidden = view !== name;
    }
    for (const link of document.querySelectorAll("[data-nav]")) {
      const active = link.dataset.nav === name;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    const box = $("notice");
    if (box) box.hidden = true;
    window.scrollTo(0, 0);
  }

  let noticeTimer = null;
  function notice(message, kind = "info") {
    const box = $("notice");
    box.textContent = message;
    box.className = `notice ${kind}`;
    box.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      box.hidden = true;
    }, kind === "error" ? 9000 : 5000);
  }

  async function api(path, options = {}) {
    const init = {
      method: options.method || "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    };
    if (options.body !== undefined) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }
    try {
      const response = await fetch(path, init);
      let data = null;
      const text = await response.text();
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = null;
        }
      }
      return { ok: response.ok, status: response.status, data };
    } catch (error) {
      return { ok: false, status: 0, data: null, network: true };
    }
  }

  function errorText(result, fallback) {
    if (result.network) return "Network error. Check your connection and try again.";
    const message = result.data && result.data.error && result.data.error.message;
    return message || fallback;
  }

  function fmtHours(seconds) {
    const hours = (Number(seconds) || 0) / 3600;
    return hours.toFixed(hours >= 100 ? 0 : 1);
  }

  function fmtDate(seconds) {
    if (!seconds) return "—";
    const date = new Date(Number(seconds) * 1000);
    if (Number.isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  }

  function pill(text, tone = "") {
    return el("span", { class: `pill ${tone}`.trim(), text });
  }

  function actionButton(label, onClick, tone = "") {
    return el("button", {
      class: `button small ${tone}`.trim(),
      type: "button",
      onclick: onClick,
      text: label,
    });
  }

  function emptyRow(cols, message) {
    return el("tr", {}, el("td", { colspan: String(cols), class: "muted", text: message }));
  }

  async function refreshMe() {
    const result = await api("./api/me");
    if (result.ok && result.data && result.data.user) {
      state.user = result.data.user;
      return state.user;
    }
    state.user = null;
    return null;
  }

  // ---------- account chrome ----------

  function renderAccount() {
    const nav = $("nav");
    const account = $("account");
    const adminLink = $("nav-admin");
    if (!state.user) {
      nav.hidden = true;
      account.hidden = true;
      adminLink.hidden = true;
      return;
    }
    nav.hidden = Boolean(state.user.must_change_password);
    account.hidden = false;
    $("account-name").textContent = state.user.username;
    adminLink.hidden =
      state.user.role !== "admin" ||
      state.user.status !== "approved" ||
      Boolean(state.user.must_change_password);
  }

  // ---------- routing ----------

  function route() {
    if (!state.user) {
      setView("login");
      return;
    }
    if (state.user.must_change_password) {
      setView("password");
      return;
    }
    if (state.user.status !== "approved") {
      setView("application");
      loadApplication();
      return;
    }
    const target = (location.hash || "#dashboard").replace("#", "");
    if (target === "admin" && state.user.role === "admin") {
      setView("admin");
      loadAdmin();
      return;
    }
    if (target === "leaderboard") {
      setView("leaderboard");
      loadLeaderboard();
      return;
    }
    setView("dashboard");
    loadDashboard();
  }

  // ---------- login ----------

  $("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = $("login-username").value.trim();
    const password = $("login-password").value;
    if (!username || !password) return;
    const result = await api("./api/login", {
      method: "POST",
      body: { username, password },
    });
    if (!result.ok) {
      notice(errorText(result, "Sign in failed."), "error");
      return;
    }
    state.user = result.data.user;
    $("login-password").value = "";
    renderAccount();
    if (state.user.must_change_password) {
      setView("password");
    } else if (state.user.status !== "approved") {
      setView("application");
      loadApplication();
    } else {
      location.hash = "#dashboard";
      route();
    }
  });

  $("password-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const current = $("password-current").value;
    const next = $("password-new").value;
    const confirm = $("password-confirm").value;
    if (next !== confirm) {
      notice("The new passwords do not match.", "error");
      return;
    }
    if (next.length < 12) {
      notice("The new password must be at least 12 characters.", "error");
      return;
    }
    const result = await api("./api/password", {
      method: "POST",
      body: { current_password: current, new_password: next },
    });
    if (!result.ok) {
      notice(errorText(result, "Could not change the password."), "error");
      return;
    }
    $("password-current").value = "";
    $("password-new").value = "";
    $("password-confirm").value = "";
    await refreshMe();
    renderAccount();
    notice("Password changed.", "ok");
    location.hash = "#dashboard";
    route();
  });

  $("logout").addEventListener("click", async () => {
    await api("./api/logout", { method: "POST" });
    state.user = null;
    state.application = null;
    clearTimeout(state.pendingTimer);
    renderAccount();
    setView("login");
  });

  // ---------- application ----------

  async function loadApplication() {
    const result = await api("./api/application");
    const title = $("application-title");
    const status = $("application-status");
    const submit = $("application-submit");

    if (!result.ok) {
      notice(errorText(result, "Could not load your application."), "error");
      return;
    }
    state.application = result.data.application;
    const application = state.application;

    if (!application) {
      title.textContent = "Your account is ready.";
      status.textContent =
        "Tell the administrator about your machine and how much time you can contribute.";
      submit.textContent = "Submit application";
      submit.disabled = false;
      $("application-message").value = "";
      return;
    }

    $("application-message").value = application.message || "";
    if (application.status === "pending") {
      title.textContent = "Application received.";
      status.textContent =
        "An administrator reviews applications manually. This page updates automatically.";
      submit.textContent = "Update application";
      submit.disabled = false;
      schedulePendingRefresh();
    } else if (application.status === "rejected") {
      title.textContent = "Application needs another look.";
      status.textContent = "You can revise your message and submit it again.";
      submit.textContent = "Resubmit application";
      submit.disabled = false;
    } else {
      title.textContent = "You are approved.";
      status.textContent = "Opening your dashboard…";
      submit.disabled = true;
      refreshMe().then((user) => {
        renderAccount();
        if (user && user.status === "approved") route();
      });
    }
  }

  function schedulePendingRefresh() {
    clearTimeout(state.pendingTimer);
    state.pendingTimer = setTimeout(async () => {
      const user = await refreshMe();
      if (user && user.status === "approved") {
        renderAccount();
        location.hash = "#dashboard";
        route();
      } else {
        schedulePendingRefresh();
      }
    }, 15000);
  }

  $("application-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = $("application-message").value.trim();
    const submit = $("application-submit");
    submit.disabled = true;
    const result = await api("./api/application", {
      method: "POST",
      body: { message },
    });
    submit.disabled = false;
    if (!result.ok) {
      notice(errorText(result, "Could not submit the application."), "error");
      return;
    }
    notice("Application submitted.", "ok");
    state.application = result.data.application;
    loadApplication();
  });

  // ---------- dashboard ----------

  async function loadDashboard() {
    const [dashboard, workers] = await Promise.all([
      api("./api/dashboard"),
      api("./api/workers"),
    ]);
    if (dashboard.status === 401) {
      state.user = null;
      renderAccount();
      setView("login");
      return;
    }
    if (!dashboard.ok) {
      notice(errorText(dashboard, "Could not load the dashboard."), "error");
      return;
    }

    const data = dashboard.data;
    $("greeting").textContent = `${data.user.username}`;
    const rank = String(data.rank || "unranked").toLowerCase();
    $("rank-name").textContent = rankLabels[rank] || data.rank;
    $("verified-hours").textContent = fmtHours(data.verified_seconds);
    $("contributions").textContent = String(data.contributions ?? 0);
    $("workers-online").textContent = String(data.workers_online ?? 0);

    const progress = Math.max(0, Math.min(1, Number(data.progress) || 0));
    const percent = Math.round(progress * 100);
    $("rank-bar").style.width = `${percent}%`;
    $("rank-progress").setAttribute("aria-valuenow", String(percent));

    if (rank === "unranked" && data.next_rank) {
      $("rank-next").textContent = "Your first verified contribution awards Seeder.";
    } else if (data.next_rank) {
      const remaining = Number(data.hours_remaining);
      const next = rankLabels[String(data.next_rank).toLowerCase()] || data.next_rank;
      $("rank-next").textContent = Number.isFinite(remaining)
        ? `${remaining.toFixed(1)} verified hours to ${next}.`
        : `Next rank: ${next}.`;
    } else {
      $("rank-next").textContent = "Top rank reached. Thank you for contributing.";
    }

    renderRecent(data.recent || []);
    renderWorkers(workers.ok ? workers.data.workers || [] : []);
    if (!workers.ok) {
      notice(errorText(workers, "Could not load workers."), "error");
    }
  }

  function renderRecent(rows) {
    const body = $("recent-body");
    body.replaceChildren();
    if (!rows.length) {
      body.append(emptyRow(3, "No verified work yet."));
      return;
    }
    for (const row of rows) {
      body.append(
        el("tr", {}, [
          el("td", { text: row.job_type || "job" }),
          el("td", { text: `${fmtHours(row.verified_seconds)} h` }),
          el("td", { text: fmtDate(row.created_at) }),
        ])
      );
    }
  }

  function renderWorkers(rows) {
    const list = $("workers-list");
    list.replaceChildren();
    if (!rows.length) {
      list.append(el("p", { class: "muted", text: "No workers paired yet." }));
      return;
    }
    for (const worker of rows) {
      const revoke = actionButton(
        "Revoke",
        async () => {
          if (!window.confirm(`Revoke ${worker.name}? It will stop receiving jobs.`)) return;
          const result = await api(`./api/workers/${encodeURIComponent(worker.id)}`, {
            method: "DELETE",
          });
          if (!result.ok) {
            notice(errorText(result, "Could not revoke the worker."), "error");
            return;
          }
          notice("Worker revoked.", "ok");
          loadDashboard();
        },
        "danger"
      );
      if (worker.status === "revoked") {
        revoke.disabled = true;
        revoke.textContent = "Revoked";
      }
      list.append(
        el("div", { class: "list-row" }, [
          el("div", { class: "list-main" }, [
            el("b", { text: worker.name }),
            el("span", { class: "muted", text: `${worker.platform} · ${worker.arch}` }),
          ]),
          el("div", { class: "list-meta" }, [
            pill(worker.status, statusTone(worker.status)),
            el("span", { class: "muted", text: worker.last_seen_at ? `seen ${fmtDate(worker.last_seen_at)}` : "never seen" }),
            revoke,
          ]),
        ])
      );
    }
  }

  function statusTone(status) {
    if (status === "online" || status === "approved" || status === "completed") return "good";
    if (status === "pending" || status === "queued" || status === "assigned") return "warn";
    if (status === "revoked" || status === "suspended" || status === "failed" || status === "rejected") return "bad";
    return "";
  }

  $("pair-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = $("pair-name").value.trim();
    if (!name) return;
    const result = await api("./api/workers/pairing-code", {
      method: "POST",
      body: { name },
    });
    if (!result.ok) {
      notice(errorText(result, "Could not create a pairing code."), "error");
      return;
    }
    const { code, expires_at } = result.data;
    const box = $("pair-result");
    box.replaceChildren(
      el("p", { class: "eyebrow", text: "One-time pairing code" }),
      el("p", { class: "pair-code", text: code }),
      el("p", {
        class: "muted",
        text: `Expires ${fmtDate(expires_at)}. Single use.`,
      }),
      el("p", { class: "muted", text: "On the worker machine, run:" }),
      el("pre", { class: "command", text: `jeff-worker pair --code ${code}` }),
      el("p", {
        class: "muted",
        text: "The worker download is not public yet. Keep this code private.",
      })
    );
    box.hidden = false;
    $("pair-name").value = "";
    notice("Pairing code created.", "ok");
  });

  // ---------- leaderboard ----------

  async function loadLeaderboard() {
    const result = await api("./api/leaderboard");
    const body = $("leaderboard-body");
    body.replaceChildren();
    if (!result.ok) {
      body.append(emptyRow(5, errorText(result, "Could not load the leaderboard.")));
      return;
    }
    const leaders = result.data.leaders || [];
    if (!leaders.length) {
      body.append(emptyRow(5, "No verified contributions yet."));
      return;
    }
    leaders.forEach((row, index) => {
      const rank = String(row.rank || "unranked").toLowerCase();
      body.append(
        el("tr", { class: row.username === state.user.username ? "me" : "" }, [
          el("td", { text: String(index + 1) }),
          el("td", { text: row.username }),
          el("td", {}, pill(rankLabels[rank] || row.rank, rank === "researcher" ? "good" : "")),
          el("td", { text: fmtHours(row.verified_hours * 3600) }),
          el("td", { text: String(row.contributions ?? 0) }),
        ])
      );
    });
  }

  // ---------- admin ----------

  async function loadAdmin() {
    if (!state.user || state.user.role !== "admin") {
      notice("Administrator access required.", "error");
      return;
    }
    const [users, applications, workers, jobs, audit] = await Promise.all([
      api("./api/admin/users"),
      api("./api/admin/applications"),
      api("./api/admin/workers"),
      api("./api/admin/jobs"),
      api("./api/admin/audit"),
    ]);
    renderAdminApplications(applications);
    renderAdminUsers(users);
    renderAdminWorkers(workers);
    renderAdminJobs(jobs);
    renderAdminAudit(audit);
  }

  async function adminAction(path, body, success) {
    const result = await api(path, body === undefined ? { method: "POST" } : { method: "POST", body });
    if (!result.ok) {
      notice(errorText(result, "Administrator action failed."), "error");
      return false;
    }
    notice(success, "ok");
    loadAdmin();
    return true;
  }

  function renderAdminApplications(result) {
    const body = $("admin-applications");
    body.replaceChildren();
    if (!result.ok) {
      body.append(emptyRow(5, errorText(result, "Could not load applications.")));
      return;
    }
    const rows = result.data.applications || [];
    if (!rows.length) {
      body.append(emptyRow(5, "No applications."));
      return;
    }
    for (const row of rows) {
      const actions = el("div", { class: "actions" });
      if (row.status === "pending") {
        actions.append(
          actionButton("Approve", () =>
            adminAction(`./api/admin/applications/${encodeURIComponent(row.id)}/approve`, undefined, "Application approved."),
            "primary"
          ),
          actionButton("Reject", () =>
            adminAction(`./api/admin/applications/${encodeURIComponent(row.id)}/reject`, undefined, "Application rejected."),
            "danger"
          )
        );
      } else {
        actions.append(el("span", { class: "muted", text: "reviewed" }));
      }
      body.append(
        el("tr", {}, [
          el("td", { text: row.username }),
          el("td", {}, pill(row.status, statusTone(row.status))),
          el("td", { class: "message", text: row.message || "—" }),
          el("td", { text: fmtDate(row.created_at) }),
          el("td", {}, actions),
        ])
      );
    }
  }

  function renderAdminUsers(result) {
    const body = $("admin-users");
    body.replaceChildren();
    if (!result.ok) {
      body.append(emptyRow(5, errorText(result, "Could not load users.")));
      return;
    }
    const rows = result.data.users || [];
    if (!rows.length) {
      body.append(emptyRow(5, "No users."));
      return;
    }
    for (const row of rows) {
      const actions = el("div", { class: "actions" });
      if (row.status === "pending") {
        actions.append(
          actionButton("Approve", () =>
            adminAction(`./api/admin/users/${encodeURIComponent(row.id)}/approve`, undefined, "User approved."),
            "primary"
          )
        );
      } else if (row.status === "approved" && row.username !== state.user.username) {
        actions.append(
          actionButton("Suspend", () =>
            adminAction(`./api/admin/users/${encodeURIComponent(row.id)}/suspend`, undefined, "User suspended."),
            "danger"
          )
        );
      } else {
        actions.append(el("span", { class: "muted", text: "—" }));
      }
      body.append(
        el("tr", {}, [
          el("td", { text: row.username }),
          el("td", { text: row.role }),
          el("td", {}, pill(row.status, statusTone(row.status))),
          el("td", { text: fmtDate(row.created_at) }),
          el("td", {}, actions),
        ])
      );
    }
  }

  function renderAdminWorkers(result) {
    const body = $("admin-workers");
    body.replaceChildren();
    if (!result.ok) {
      body.append(emptyRow(6, errorText(result, "Could not load workers.")));
      return;
    }
    const rows = result.data.workers || [];
    if (!rows.length) {
      body.append(emptyRow(6, "No workers."));
      return;
    }
    for (const row of rows) {
      const actions = el("div", { class: "actions" });
      if (row.status !== "revoked") {
        actions.append(
          actionButton("Revoke", () =>
            adminAction(`./api/admin/workers/${encodeURIComponent(row.id)}/revoke`, undefined, "Worker revoked."),
            "danger"
          )
        );
      } else {
        actions.append(el("span", { class: "muted", text: "revoked" }));
      }
      body.append(
        el("tr", {}, [
          el("td", { text: row.name }),
          el("td", { text: row.username }),
          el("td", { text: `${row.platform} · ${row.arch}` }),
          el("td", {}, pill(row.status, statusTone(row.status))),
          el("td", { text: row.last_seen_at ? fmtDate(row.last_seen_at) : "never" }),
          el("td", {}, actions),
        ])
      );
    }
  }

  function renderAdminJobs(result) {
    const body = $("admin-jobs");
    body.replaceChildren();
    if (!result.ok) {
      body.append(emptyRow(5, errorText(result, "Could not load jobs.")));
      return;
    }
    const rows = result.data.jobs || [];
    if (!rows.length) {
      body.append(emptyRow(5, "No jobs."));
      return;
    }
    const terminal = new Set(["COMPLETED", "FAILED", "EXPIRED", "REJECTED", "CANCELLED"]);
    for (const row of rows) {
      const actions = el("div", { class: "actions" });
      if (row.state === "VERIFYING") {
        actions.append(
          actionButton("Verify", () =>
            adminAction(`./api/admin/jobs/${encodeURIComponent(row.id)}/verify`, { passed: true }, "Job verified."),
            "primary"
          ),
          actionButton("Reject", () =>
            adminAction(`./api/admin/jobs/${encodeURIComponent(row.id)}/verify`, { passed: false }, "Job rejected."),
            "danger"
          )
        );
      }
      if (!terminal.has(row.state)) {
        actions.append(
          actionButton("Cancel", () =>
            adminAction(`./api/admin/jobs/${encodeURIComponent(row.id)}/cancel`, undefined, "Job cancelled."),
            "danger"
          )
        );
      }
      if (!actions.childElementCount) actions.append(el("span", { class: "muted", text: "—" }));
      body.append(
        el("tr", {}, [
          el("td", { class: "mono", text: row.id.slice(0, 8) }),
          el("td", { text: row.job_type }),
          el("td", {}, pill(row.state.toLowerCase(), statusTone(row.state.toLowerCase()))),
          el("td", { text: fmtDate(row.created_at) }),
          el("td", {}, actions),
        ])
      );
    }
  }

  function renderAdminAudit(result) {
    const body = $("admin-audit");
    body.replaceChildren();
    if (!result.ok) {
      body.append(emptyRow(4, errorText(result, "Could not load the audit log.")));
      return;
    }
    const rows = result.data.audit || [];
    if (!rows.length) {
      body.append(emptyRow(4, "No audit entries."));
      return;
    }
    for (const row of rows) {
      body.append(
        el("tr", {}, [
          el("td", { text: fmtDate(row.created_at) }),
          el("td", { text: row.actor || "system" }),
          el("td", { text: row.action }),
          el("td", { class: "mono", text: row.target_id ? row.target_id.slice(0, 10) : "—" }),
        ])
      );
    }
  }

  function syncJobFields() {
    const evalJob = $("job-type").value === "eval.v1";
    for (const node of document.querySelectorAll(".benchmark-only")) node.hidden = evalJob;
    for (const node of document.querySelectorAll(".eval-only")) node.hidden = !evalJob;
  }
  $("job-type").addEventListener("change", syncJobFields);
  syncJobFields();

  $("job-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const type = $("job-type").value;
    let result;
    if (type === "eval.v1") {
      const body = {
        split: $("job-split").value,
        windows: Number($("job-windows").value) || 512,
        batch_size: Number($("job-batch").value) || 8,
      };
      result = await api("./api/admin/jobs/eval", { method: "POST", body });
    } else {
      const duration = Number($("job-duration").value) || 5;
      const threads = Number($("job-threads").value) || 2;
      const cpu = Number($("job-cpu").value) || 2;
      const ram = Number($("job-ram").value) || 1024;
      const manifest = {
        job_type: type,
        config: { duration_sec: duration, threads },
        requirements: { cpu_cores: 1, ram_mb: 512, disk_mb: 128 },
        limits: {
          wall_sec: duration + 30,
          cpu_cores: cpu,
          ram_mb: ram,
          disk_mb: 512,
        },
        outputs: [{ name: "result.json", max_bytes: 1048576, schema: "benchmark-result.v1" }],
      };
      result = await api("./api/admin/jobs", { method: "POST", body: manifest });
    }
    if (!result.ok) {
      notice(errorText(result, "Could not queue the job."), "error");
      return;
    }
    notice(`Job ${String(result.data.job_id).slice(0, 8)} queued.`, "ok");
    loadAdmin();
  });

  // ---------- boot ----------

  async function boot() {
    const status = $("status");
    const statusText = $("status-text");
    api("./health").then((result) => {
      const online = result.ok && result.data && result.data.ok;
      status.className = `status ${online ? "online" : "offline"}`;
      statusText.textContent = online ? "online" : "offline";
    });

    const user = await refreshMe();
    renderAccount();
    if (!user) {
      setView("login");
      return;
    }
    route();
    setInterval(() => {
      if (state.user && state.user.status !== "approved") refreshMe().then(() => route());
    }, 30000);
  }

  window.addEventListener("hashchange", () => {
    if (state.user && state.user.status === "approved") route();
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && state.user) route();
  });

  boot();
})();
