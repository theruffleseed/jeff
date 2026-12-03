#!/bin/sh
set -eu
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT=/home/jeffcompute/backups/compute-$STAMP.db
/home/jeffcompute/compute/bin/jeff-compute-admin backup --db /home/jeffcompute/compute/data/compute.db --out "$OUT"
find /home/jeffcompute/backups -type f -name 'compute-*.db' -mtime +14 -delete
