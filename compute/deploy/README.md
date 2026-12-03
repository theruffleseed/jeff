# Closed Pilot Deployment

This deploys the Jeff Compute coordinator on the existing VPS behind
`https://jeff.angy.mom/compute/`. It does not open public registration and does
not create an owner account automatically.

## What the installer does

- Creates the system user `jeffcompute`.
- Installs `jeff-coordinator`, `jeff-compute-admin`, the static web shell, and
  the backup script under `/home/jeffcompute/compute`.
- Creates `/home/jeffcompute/compute/data` (mode 700) and
  `/home/jeffcompute/backups`.
- Installs and starts `jeff-compute.service`.
- Installs a daily `jeff-compute-backup.timer` at 03:15 UTC.
- Adds the `/compute` nginx route and reloads nginx.
- Leaves the existing `/` model app untouched.

## Install

Build the release binaries on Linux/WSL, stage them, and run the installer as
root:

```bash
cd compute
cargo build --release -p jeff-compute-coordinator -p jeff-compute-admin

STAGE=/tmp/jeff-compute-stage
rm -rf "$STAGE"
mkdir -p "$STAGE/bin" "$STAGE/web" "$STAGE/deploy"
cp target/release/jeff-coordinator target/release/jeff-compute-admin "$STAGE/bin/"
cp web/* "$STAGE/web/"
cp deploy/* "$STAGE/deploy/"
tar -czf /tmp/jeff-compute-stage.tgz -C /tmp jeff-compute-stage
```

Copy the archive to the VPS and run:

```bash
scp /tmp/jeff-compute-stage.tgz root@77.216.174.221:/tmp/
ssh root@77.216.174.221
rm -rf /tmp/jeff-compute-stage
tar -xzf /tmp/jeff-compute-stage.tgz -C /tmp
bash /tmp/jeff-compute-stage/deploy/install.sh
```

## Create the owner account

The installer deliberately leaves the database without users. Run this once and
choose a strong password at the prompt:

```bash
runuser -u jeffcompute -- /home/jeffcompute/compute/bin/jeff-compute-admin init \
  --db /home/jeffcompute/compute/data/compute.db \
  --username owner
```

## Sync evaluation artifacts

The `eval.v1` workload needs the model export and tokenized dataset in the
coordinator's content-addressed store. Copy `sync_artifacts.py` results to the
VPS, or run the script there against the release:

```bash
runuser -u jeffcompute -- python3 /home/jeffcompute/compute/deploy/sync_artifacts.py \
  --release /home/jeffcompute/release_v3 \
  --data /home/jeffcompute/wikitext103_full \
  --out /home/jeffcompute/compute/data/artifacts \
  --executor-hash linux=<linux-jeff-eval-sha256> \
  --executor-hash windows=<windows-jeff-eval-sha256>
```

Pass `--executor PLATFORM=PATH` instead when the `jeff-eval` binaries are
present. The pinned hashes are placed in the signed `eval.v1` manifest, and the
worker verifies its own binary against the entry for its platform.

If the catalog is missing, `POST /api/admin/jobs/eval` returns
`503 artifacts_not_ready`.

Then add contributors manually:

```bash
runuser -u jeffcompute -- /home/jeffcompute/compute/bin/jeff-compute-admin user create \
  --db /home/jeffcompute/compute/data/compute.db \
  --username alice
runuser -u jeffcompute -- /home/jeffcompute/compute/bin/jeff-compute-admin user approve \
  --db /home/jeffcompute/compute/data/compute.db \
  --username alice
```

## Verify

```bash
systemctl status jeff-compute --no-pager
curl -fsS http://127.0.0.1:8090/health
curl -fsS https://jeff.angy.mom/compute/health
curl -fsS https://jeff.angy.mom/ | head
```

`/compute/` is a public landing page. `/compute/api/*` requires a session.
There is no registration endpoint.

## Backups

The timer writes `/home/jeffcompute/backups/compute-<timestamp>.db` daily and
keeps 14 days. Run one immediately with:

```bash
systemctl start jeff-compute-backup.service
```

Restore test:

```bash
cp /home/jeffcompute/backups/compute-<timestamp>.db /tmp/restore.db
runuser -u jeffcompute -- /home/jeffcompute/compute/bin/jeff-compute-admin user list \
  --db /tmp/restore.db
```

## Rollback

```bash
systemctl disable --now jeff-compute.service jeff-compute-backup.timer
rm -f /etc/systemd/system/jeff-compute.service
rm -f /etc/systemd/system/jeff-compute-backup.service
rm -f /etc/systemd/system/jeff-compute-backup.timer
systemctl daemon-reload
# Remove the BEGIN/END jeff-compute block from /etc/nginx/sites-available/jeff
nginx -t && systemctl reload nginx
```

The model app at `/` is not modified by this deployment.
