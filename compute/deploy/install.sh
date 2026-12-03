#!/bin/bash
# Closed-pilot installer. Run as root on the Jeff VPS from the staging root.
# Creates a service user, installs binaries/web, enables the coordinator and
# daily backups, and adds the /compute nginx route. It does not create an
# owner account and does not enable public registration.

set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
    echo "run as root" >&2
    exit 1
fi

SCRIPT_DIR=$(cd "$(dirname "$0")" && pwd)
STAGE=$(dirname "$SCRIPT_DIR")
APP=/home/jeffcompute/compute
USER=jeffcompute
NGINX_CONF=/etc/nginx/sites-available/jeff

if [ ! -f "$STAGE/bin/jeff-coordinator" ]; then
    echo "missing $STAGE/bin/jeff-coordinator" >&2
    exit 1
fi
if [ ! -f "$NGINX_CONF" ]; then
    echo "missing $NGINX_CONF" >&2
    exit 1
fi

if ! id "$USER" >/dev/null 2>&1; then
    useradd --system --create-home --home-dir /home/jeffcompute --shell /usr/sbin/nologin "$USER"
fi

install -d -o "$USER" -g "$USER" -m 755 "$APP" "$APP/bin" "$APP/web" "$APP/deploy" "$APP/data"
install -d -o "$USER" -g "$USER" -m 700 /home/jeffcompute/backups

install -o "$USER" -g "$USER" -m 755 "$STAGE/bin/jeff-coordinator" "$APP/bin/jeff-coordinator"
install -o "$USER" -g "$USER" -m 755 "$STAGE/bin/jeff-compute-admin" "$APP/bin/jeff-compute-admin"
install -o "$USER" -g "$USER" -m 755 "$STAGE/deploy/backup.sh" "$APP/bin/backup.sh"
install -o "$USER" -g "$USER" -m 755 "$STAGE/deploy/sync_artifacts.py" "$APP/deploy/sync_artifacts.py"
install -o "$USER" -g "$USER" -m 644 "$STAGE/web/"* "$APP/web/"
chmod 700 "$APP/data"
chown -R "$USER:$USER" "$APP"

install -m 644 "$STAGE/deploy/jeff-compute.service" /etc/systemd/system/jeff-compute.service
install -m 644 "$STAGE/deploy/jeff-compute-backup.service" /etc/systemd/system/jeff-compute-backup.service
install -m 644 "$STAGE/deploy/jeff-compute-backup.timer" /etc/systemd/system/jeff-compute-backup.timer

systemctl daemon-reload
systemctl enable jeff-compute.service
systemctl restart jeff-compute.service
systemctl enable --now jeff-compute-backup.timer

STAGE="$STAGE" python3 - <<'PY'
import os
from pathlib import Path

conf = Path("/etc/nginx/sites-available/jeff")
snippet = Path(os.environ["STAGE"]) / "deploy" / "nginx-compute.conf"
block = snippet.read_text().strip("\n")
text = conf.read_text()
start = "# BEGIN jeff-compute"
end = "# END jeff-compute"
if start in text and end in text:
    before = text[: text.index(start)]
    after = text[text.index(end) + len(end):]
    text = before + block + after
else:
    index = text.rfind("}")
    text = text[:index] + "\n" + block + "\n" + text[index:]
conf.write_text(text)
PY

nginx -t
systemctl reload nginx

for _ in $(seq 1 20); do
    if curl -fsS http://127.0.0.1:8090/health >/dev/null 2>&1; then
        break
    fi
    sleep 1
done

echo
echo "Closed deployment ready."
curl -fsS http://127.0.0.1:8090/health
echo
echo
echo "No owner account was created. Create one with:"
echo "  runuser -u $USER -- $APP/bin/jeff-compute-admin init --db $APP/data/compute.db --username owner"
echo
echo "Public URL: https://jeff.angy.mom/compute/"
echo "Registration is not exposed. Add users manually with jeff-compute-admin."
