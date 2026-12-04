# Jeff Compute Network — API Specification

Version 1.0 (pilot). Base URL: `https://jeff.angy.mom/compute`.

nginx strips the `/compute` prefix before proxying to the coordinator. Internally the coordinator serves `/` (static files) and `/api/...`.

## 1. Conventions

- JSON request and response bodies use `Content-Type: application/json`.
- Timestamps are Unix seconds unless stated otherwise.
- IDs are 32-character lowercase hex UUIDs.
- Errors:

```json
{
  "error": {
    "code": "forbidden",
    "message": "Administrator approval required"
  }
}
```

- Pagination: `?limit=50&cursor=<opaque>`. Responses include `next_cursor`.
- Rate limits return `429` with `Retry-After`.
- All state-changing requests are audited.
- Website POSTs may include `Idempotency-Key`; the coordinator returns the original response for a repeated key within 24 hours.

## 2. Authentication

### Website

- `POST /api/login` sets `jeff_compute_session` (HttpOnly, Secure, SameSite=Lax, Path=/compute, 30 days).
- The session token is random; only its SHA-256 is stored.
- `POST /api/logout` revokes the session.
- Admin endpoints require `users.role = 'admin'`.

### Worker

Every worker request includes:

```
X-Jeff-Worker: <worker_id>
X-Jeff-Timestamp: <unix seconds>
X-Jeff-Nonce: <random 128-bit hex>
X-Jeff-Signature: <base64 Ed25519 signature>
```

Signature input:

```
METHOD + "\n" +
PATH + "\n" +
SHA256(body) + "\n" +
TIMESTAMP + "\n" +
NONCE
```

- Timestamp must be within 300 seconds of server time.
- Nonce must be unused for that worker; duplicates are rejected and stored for 10 minutes.
- The worker public key must be active and not revoked.

## 3. Public endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Landing page |
| GET | `/login` | Login page |
| GET | `/health` | Liveness: `{"ok":true,"version":"..."}` |
| POST | `/api/login` | Website login |
| POST | `/api/logout` | Website logout |

Public registration is disabled for the pilot. `GET /apply` is reachable only after login.

## 4. Contributor endpoints

All require a website session. Pending accounts may call `/api/me` and
`/api/application` so they can submit and track an application. Dashboard,
workers, pairing, and leaderboard require an approved account and return `403
pending_approval` otherwise. Suspended accounts cannot log in.

A session created with a temporary password may call only `/api/me`,
`/api/logout`, and `/api/password`; every other API call returns `403
password_change_required` until the password is changed.

### `POST /api/password`

```json
{ "current_password": "...", "new_password": "..." }
```

The new password must be at least 12 characters and differ from the current
one. Success clears `must_change_password`, revokes all existing sessions, and
returns a fresh session cookie.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/me` | Current user, role, status, `must_change_password` |
| POST | `/api/password` | Change the current password; clears the temporary flag |
| GET | `/api/application` | Application status |
| POST | `/api/application` | Submit or update application |
| GET | `/api/dashboard` | Rank, hours, progress, workers, recent contributions |
| GET | `/api/workers` | List owned workers |
| POST | `/api/workers/pairing-code` | Create one-time pairing code |
| DELETE | `/api/workers/{id}` | Revoke an owned worker |
| GET | `/api/workers/{id}/hardware` | Reported hardware |
| GET | `/api/workers/{id}/settings` | Resource settings |
| PUT | `/api/workers/{id}/settings` | Update resource settings |
| GET | `/api/contributions` | Paginated contribution history |
| GET | `/api/leaderboard` | Contributor ranking (authenticated for the pilot) |
| GET | `/api/profile` | Profile and recognition |
| PUT | `/api/profile` | Display name and public profile flags |

### `GET /api/dashboard`

```json
{
  "user": { "id": "...", "username": "ada" },
  "rank": "Seeder",
  "verified_seconds": 27000,
  "verified_hours": 7.5,
  "next_rank": "Computer",
  "next_rank_hours": 10,
  "hours_remaining": 2.5,
  "progress": 0.75,
  "contributions": 12,
  "workers_online": 1,
  "workers_total": 2,
  "cpu_hours": 7.1,
  "gpu_hours": 0.4,
  "recent": [
    { "job_type": "eval.v1", "seconds": 1800, "completed_at": 1760000000 }
  ]
}
```

Progress is `verified_seconds / next_threshold_seconds`, clamped to 1. For Researcher, `next_rank` is null and the UI shows the highest-rank state.

### `POST /api/workers/pairing-code`

Request:

```json
{ "name": "studio-desktop" }
```

Response:

```json
{ "code": "K7Q2-9M4X", "expires_at": 1760000600 }
```

The code is single-use, valid for 10 minutes, and stored hashed.

## 5. Worker endpoints

All require worker signature authentication unless noted.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/worker/register` | Pair with a one-time code (code-authenticated, not signature-authenticated) |
| POST | `/api/worker/heartbeat` | Keep the worker online and renew the lease |
| POST | `/api/worker/poll` | Claim a job; optional long-poll |
| POST | `/api/worker/jobs/{id}/accept` | Accept an assignment |
| POST | `/api/worker/jobs/{id}/reject` | Reject with a reason |
| POST | `/api/worker/jobs/{id}/progress` | Report progress |
| POST | `/api/worker/jobs/{id}/result` | Upload result and artifacts |
| GET | `/api/worker/artifacts/{sha256}` | Download an approved input artifact |
| POST | `/api/worker/jobs/{id}/cancel-ack` | Acknowledge cancellation |

The artifact endpoint serves files from the coordinator's content-addressed
store (`--artifacts`, files named by SHA-256). The store is populated by
`compute/deploy/sync_artifacts.py`, which also writes `eval_v1.json`. A signed
GET is used, so the request signature is over `GET`, the path, and the SHA-256
of the empty body.

### `POST /api/admin/jobs/eval`

Request:

```json
{ "split": "validation", "windows": 512, "batch_size": 8 }
```

The coordinator reads `eval_v1.json` from the artifact store, builds and signs
an `eval.v1` manifest, and queues it. It returns `503 artifacts_not_ready` when
the catalog is missing or invalid, and `422 unknown_split` for an unknown
split.

### `POST /api/worker/register`

```json
{
  "code": "K7Q2-9M4X",
  "name": "studio-desktop",
  "public_key": "base64-ed25519-public-key",
  "platform": "windows",
  "arch": "x86_64",
  "hardware": {
    "cpu_model": "AMD Ryzen 9 5900X",
    "cpu_cores": 12,
    "ram_mb": 32768,
    "gpu": [{ "vendor": "nvidia", "model": "RTX 3080", "vram_mb": 10240 }],
    "os_version": "Windows 11 26100",
    "probe_version": "1"
  }
}
```

Response:

```json
{
  "worker_id": "...",
  "coordinator_key": "base64-ed25519-public-key",
  "key_id": "coord-2026-01",
  "limits": { "max_body_bytes": 268435456 }
}
```

### `POST /api/worker/poll`

Request:

```json
{ "wait_seconds": 25, "capabilities": ["benchmark.v1", "eval.v1"] }
```

Response `200`:

```json
{
  "job": {
    "id": "...",
    "lease_id": "...",
    "attempt_id": "...",
    "manifest": { "...": "signed manifest" }
  }
}
```

Response `204`: no job available.

The worker must verify the manifest signature, expiry, type, requirements, and limits before accepting.

### `POST /api/worker/heartbeat`

```json
{
  "status": "running",
  "job_id": "...",
  "lease_id": "...",
  "progress": { "step": 120, "total": 500 }
}
```

Response includes `cancel_requested` when an admin has cancelled the job.

### `POST /api/worker/jobs/{id}/result`

Multipart or a two-step flow:

1. `POST /api/worker/jobs/{id}/result` with JSON metadata and artifact hashes.
2. `PUT /api/worker/artifacts/{sha256}` for each declared output.

MVP uses the two-step flow so uploads can be retried independently.

Metadata:

```json
{
  "attempt_id": "...",
  "lease_id": "...",
  "status": "ok",
  "started_at": 1760000000,
  "finished_at": 1760001800,
  "metrics": { "val_bpb": 1.9123, "tokens": 51200 },
  "artifacts": [
    { "name": "result.json", "sha256": "...", "size_bytes": 812 }
  ]
}
```

The coordinator recomputes `verified_seconds` from server receipt times, not from the worker's reported timestamps.

## 6. Admin endpoints

All require an admin session and are audited.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/admin/users` | List users and status |
| POST | `/api/admin/users` | Create a user with a temporary password |
| POST | `/api/admin/users/{id}/approve` | Approve |
| POST | `/api/admin/users/{id}/suspend` | Suspend |
| POST | `/api/admin/users/{id}/reset-password` | Issue a new temporary password |
| GET | `/api/admin/applications` | Review queue |
| POST | `/api/admin/applications/{id}/approve` | Approve |
| POST | `/api/admin/applications/{id}/reject` | Reject |
| GET | `/api/admin/workers` | All workers, hardware, last seen |
| POST | `/api/admin/workers/{id}/revoke` | Revoke |
| GET | `/api/admin/jobs` | Job queue and history |
| POST | `/api/admin/jobs` | Create a job from a campaign template |
| POST | `/api/admin/jobs/eval` | Create an `eval.v1` job from the synced artifact catalog |
| POST | `/api/admin/jobs/{id}/cancel` | Cancel |
| GET | `/api/admin/jobs/{id}` | Manifest, attempts, results |
| POST | `/api/admin/jobs/{id}/verify` | Trigger or override verification |
| GET | `/api/admin/campaigns` | Campaigns |
| POST | `/api/admin/campaigns` | Create a draft campaign |
| POST | `/api/admin/campaigns/{id}/approve` | Owner approval |
| POST | `/api/admin/campaigns/{id}/activate` | Activate |
| GET | `/api/admin/artifacts` | Artifact registry |
| POST | `/api/admin/artifacts` | Register an approved artifact |
| GET | `/api/admin/audit` | Paginated audit log |
| GET | `/api/admin/leaderboard` | Full leaderboard with worker detail |

### Model promotion

There is no endpoint that promotes a model automatically. Promotion is an owner action performed by CLI after the V3 audit, and it is recorded in `audit_logs`.

## 7. Status codes

| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Created |
| 204 | No content (no job available) |
| 400 | Invalid request or manifest |
| 401 | Missing or invalid authentication |
| 403 | Authenticated but not allowed |
| 404 | Not found |
| 409 | Conflict: duplicate result, stale lease, illegal transition |
| 413 | Body or artifact too large |
| 422 | Schema validation failed |
| 429 | Rate limited |
| 500 | Internal error |
| 503 | Coordinator starting or database unavailable |

## 8. Versioning

- API version is in the path for breaking changes: `/api/v2/...`. MVP stays at `/api/...`.
- Worker protocol version is in the manifest (`manifest_version`) and the registration response.
- The coordinator rejects unknown manifest versions.
- Workers advertise supported job types and protocol versions; the coordinator only assigns compatible jobs.

## 9. Security headers

- `Strict-Transport-Security`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: no-referrer`
- `Content-Security-Policy` allowing only self-hosted scripts and styles (the static app has no inline third-party scripts).

## 10. Open API decisions

- Long-poll timeout: 25 seconds for MVP; revisit if thread pressure appears.
- Artifact upload limit: 256 MB per file; per-job total limit declared in the manifest.
- Rate limits: login 10/minute/IP; pairing 5/hour/user; poll 120/minute/worker; result upload 30/hour/worker.
- Admin user creation returns a temporary password once; the user must change it at first login.
