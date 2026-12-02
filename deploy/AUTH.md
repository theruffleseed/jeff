# Authenticated login for the Jeff web app

The runtime now serves its own login page and session cookie. nginx no longer
uses HTTP Basic Auth.

## How it works

- `GET /login` serves the login page.
- `POST /api/login` verifies `username`/`password` against `credentials.json`.
- On success the server sets an `HttpOnly`, `SameSite=Lax` session cookie
  (`jeff_session`) valid for 12 hours.
- Unauthenticated browser requests to `/` are redirected to `/login`.
- Unauthenticated `/api/*` requests return `401`.
- `POST /api/logout` revokes the session and clears the cookie.

Sessions are stored in memory, so restarting the service signs everyone out.

## Credentials file

`credentials.json` holds a salted SHA-256 digest; the password is never stored
in plaintext. The file is gitignored.

Generate or reset credentials:

```bash
python scripts/make_credentials.py --username jeff --password 1991
```

Omit `--password` to be prompted instead.

Deploy:

```bash
scp deploy/credentials.json jeff-vps:/home/jeff/app/credentials.json
ssh jeff-vps 'sudo chown jeff:jeff /home/jeff/app/credentials.json && sudo chmod 600 /home/jeff/app/credentials.json && sudo systemctl restart jeff'
```

## Service command

`jeff.service` must pass the credentials path:

```ini
ExecStart=/home/jeff/app/jeff-runtime \
  --model /home/jeff/app/model.safetensors \
  --config /home/jeff/app/config.json \
  --tokenizer /home/jeff/app/tokenizer.json \
  --credentials /home/jeff/app/credentials.json \
  --serve 8080
```

## Verification

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://jeff.angy.mom/login        # 200
curl -s -o /dev/null -w '%{http_code}\n' https://jeff.angy.mom/api/status   # 401
curl -s -i -X POST https://jeff.angy.mom/api/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"jeff","password":"1991"}' | grep -i set-cookie
```

## Limitations

- No rate limiting or lockout yet; nginx should be configured with
  `limit_req` before exposing the login publicly at scale.
- Session state is in-memory and lost on restart.
- HTTPS terminates at nginx; the backend listens on loopback only.
