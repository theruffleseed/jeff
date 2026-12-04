# Deployment — Jeff Model Test Server

**Live URL:** http://77.216.174.221
**Authentication:** HTTP Basic Auth (credentials stored separately)
**Server:** Contabo VPS, 4 vCPU, 7.8GB RAM, 94GB disk, Ubuntu 24.04.5 LTS

## Architecture

```
Browser -> nginx (port 80, basic auth) -> jeff-runtime (127.0.0.1:8080)
                                              |
                                              +-- model.safetensors (23MB)
                                              +-- tokenizer.json
                                              +-- config.json
```

- `jeff-runtime`: Rust/Candle inference server, ~25MB RAM.
- `nginx`: reverse proxy with HTTP Basic Auth.
- `jeff.service`: systemd unit, auto-restart on failure.
- Firewall: UFW allows 22, 80, 443 only.
- Model is not exposed directly; nginx is the only public entry point.

## Server management

```bash
# SSH access
ssh jeff-vps

# Service status
sudo systemctl status jeff
sudo journalctl -u jeff -f

# Restart model server
sudo systemctl restart jeff

# Restart nginx
sudo systemctl restart nginx

# View credentials
sudo cat /root/jeff_web_password
```

## API endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/` | GET | Browser app (chat + compare + operational brain) |
| `/health` | GET | Public liveness JSON (no auth) |
| `/api/status` | GET | Model name, parameters, context, tokenizer, status |
| `/api/operational` | GET | Unified operational snapshot (runtime, training, inference, health) |
| `/api/models` | GET | Model registry (reads `models.json` if present) |
| `/api/generate` | POST | Generate text (non-streaming) |
| `/api/generate_stream` | POST | Generate text as Server-Sent Events |
| `/operational.js` | GET | Operational brain module (state machine + renderer) |
| `/fonts/*.woff2` | GET | Embedded OpenMono web fonts |

### Generate request

```json
{
  "prompt": "The",
  "max_tokens": 100,
  "temperature": 0.8,
  "top_k": 40
}
```

### Generate response

```json
{
  "text": "Theical and the war . The city was the city...",
  "tokens": 52,
  "model": "Jeff-LLM-001",
  "elapsed_ms": 941
}
```

## Updating the model

1. Train/export a new checkpoint locally.
2. Export to safetensors: `python scripts/parity_check.py --checkpoint <path> --tokenizer <path> --output-dir artifacts/release`
3. Upload: `scp artifacts/release/* jeff-vps:/home/jeff/app/`
4. Restart: `ssh jeff-vps 'sudo systemctl restart jeff'`

## Model registry

`scripts/registry.py` builds `deploy/models.json` from real `runs/*/summary.json`
and `runs/*/eval.json` files. It only emits measured values; missing metrics are
`null`, never guessed.

```bash
python scripts/registry.py --current <run-id>
scp deploy/models.json jeff-vps:/home/jeff/app/models.json
```

The app shows this registry in the sidebar (validation bits/byte per run).

## Operational brain

The sidebar 3D brain reflects real runtime state (idle, thinking, training,
offline, degraded, error) from `/api/operational` and SSE telemetry. See
[docs/OPERATIONAL_BRAIN.md](docs/OPERATIONAL_BRAIN.md) for states, priority,
thresholds, and build/deploy requirements. Frontend changes require a runtime
rebuild because `web/index.html` and `web/operational.js` are embedded.

## Asciify background assets

The `/login` Swell background and the chat Drift background are built from
`web/asciify-login.src.js` and `web/asciify-chat.src.js` into
`web/asciify-login.js` and `web/asciify-chat.js` with esbuild, then embedded
into the runtime.

```bash
cd web
npm install
npm run build:asciify
cd ../runtime
cargo build --release
```

`npm install` is only needed to rebuild the assets; the running runtime does
not need Node.

## Streaming

`/api/generate_stream` uses Server-Sent Events with chunked transfer encoding.
nginx must disable buffering, which `deploy/nginx-jeff.conf` already does:

```nginx
proxy_buffering off;
proxy_cache off;
chunked_transfer_encoding on;
```

## Security notes

- HTTP Basic Auth over plaintext HTTP. For production, add TLS via Let's Encrypt.
- The model runs as the unprivileged `jeff` user with systemd hardening.
- Model files are read-only to the service (`ProtectSystem=strict`, `ProtectHome=read-only`).
- The Rust server binds to `127.0.0.1` only; nginx is the sole public entry.
- SSH key-only authentication is configured; rotate the root password used during setup.

## Current model

- **Name:** Jeff-LLM-001
- **Parameters:** 5,839,360
- **Architecture:** 6-layer decoder-only Transformer, width 256, 4 heads, context 256
- **Tokenizer:** BPE, 4,096 vocab, independently trained
- **Training:** 3.072M tokens on WikiText-103-raw-v1 subset, AdamW, 3,000 steps
- **Validation:** 2.136 bits/byte, 174.20 perplexity
- **Status:** Research baseline, not a general-purpose chatbot
