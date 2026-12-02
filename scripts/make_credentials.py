#!/usr/bin/env python3
"""Generate credentials.json for the Jeff runtime (salted SHA-256).

Usage:
    python scripts/make_credentials.py --username jeff
    python scripts/make_credentials.py --username jeff --password 1991

If --password is omitted you will be prompted. Output is written to
deploy/credentials.json by default and must be kept out of Git.
"""

import argparse
import getpass
import hashlib
import json
import secrets
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--username", default="jeff")
    ap.add_argument("--password", default=None)
    ap.add_argument("--output", default=str(REPO / "deploy" / "credentials.json"))
    args = ap.parse_args()

    password = args.password
    if password is None:
        password = getpass.getpass("Password: ")
        confirm = getpass.getpass("Confirm: ")
        if password != confirm:
            raise SystemExit("Passwords do not match")

    salt = secrets.token_hex(16)
    digest = hashlib.sha256(f"{salt}{password}".encode()).hexdigest()

    out = Path(args.output)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({
        "username": args.username,
        "salt": salt,
        "password_sha256": digest,
    }, indent=2) + "\n")
    out.chmod(0o600)
    print(f"Wrote {out} for user '{args.username}'")


if __name__ == "__main__":
    main()
