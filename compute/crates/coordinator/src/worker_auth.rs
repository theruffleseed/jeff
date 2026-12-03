//! Ed25519 request authentication for workers.

use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine as _;
use ed25519_dalek::{Signature, Verifier, VerifyingKey};
use thiserror::Error;

use crate::auth;
use crate::db::WorkerIdentity;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum AuthError {
    #[error("missing worker signature")]
    Missing,
    #[error("invalid worker signature")]
    BadSignature,
    #[error("stale worker timestamp")]
    StaleTimestamp,
}

#[allow(clippy::too_many_arguments)]
pub fn verify_signature(
    worker: &WorkerIdentity,
    method: &str,
    path: &str,
    body: &[u8],
    timestamp: &str,
    nonce: &str,
    signature: &str,
    now: i64,
) -> Result<(), AuthError> {
    let timestamp_value: i64 = timestamp.parse().map_err(|_| AuthError::StaleTimestamp)?;
    if (now - timestamp_value).abs() > 300 {
        return Err(AuthError::StaleTimestamp);
    }

    let key_bytes = B64
        .decode(&worker.public_key)
        .map_err(|_| AuthError::BadSignature)?;
    let key_bytes: [u8; 32] = key_bytes.try_into().map_err(|_| AuthError::BadSignature)?;
    let key = VerifyingKey::from_bytes(&key_bytes).map_err(|_| AuthError::BadSignature)?;

    let signature_bytes = B64.decode(signature).map_err(|_| AuthError::BadSignature)?;
    let signature = Signature::from_slice(&signature_bytes).map_err(|_| AuthError::BadSignature)?;

    let message = format!(
        "{method}\n{path}\n{}\n{timestamp}\n{nonce}",
        auth::sha256_hex(body)
    );
    key.verify(message.as_bytes(), &signature)
        .map_err(|_| AuthError::BadSignature)
}

pub fn signing_message(
    method: &str,
    path: &str,
    body: &[u8],
    timestamp: &str,
    nonce: &str,
) -> String {
    format!(
        "{method}\n{path}\n{}\n{timestamp}\n{nonce}",
        auth::sha256_hex(body)
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use ed25519_dalek::{Signer, SigningKey};
    use rand_core::OsRng;

    fn identity(key: &SigningKey) -> WorkerIdentity {
        WorkerIdentity {
            id: "w1".into(),
            user_id: "u1".into(),
            name: "test".into(),
            platform: "linux".into(),
            public_key: B64.encode(key.verifying_key().to_bytes()),
            status: "online".into(),
        }
    }

    #[test]
    fn accepts_valid_signature() {
        let key = SigningKey::generate(&mut OsRng);
        let worker = identity(&key);
        let body = br#"{"ok":true}"#;
        let message = signing_message("POST", "/api/worker/heartbeat", body, "1000", "abc");
        let signature = B64.encode(key.sign(message.as_bytes()).to_bytes());
        assert_eq!(
            verify_signature(
                &worker,
                "POST",
                "/api/worker/heartbeat",
                body,
                "1000",
                "abc",
                &signature,
                1100
            ),
            Ok(())
        );
    }

    #[test]
    fn rejects_tampering_and_stale_time() {
        let key = SigningKey::generate(&mut OsRng);
        let worker = identity(&key);
        let body = br#"{"ok":true}"#;
        let message = signing_message("POST", "/api/worker/heartbeat", body, "1000", "abc");
        let signature = B64.encode(key.sign(message.as_bytes()).to_bytes());

        assert_eq!(
            verify_signature(
                &worker,
                "POST",
                "/api/worker/heartbeat",
                b"{\"ok\":false}",
                "1000",
                "abc",
                &signature,
                1100
            ),
            Err(AuthError::BadSignature)
        );
        assert_eq!(
            verify_signature(
                &worker,
                "POST",
                "/api/worker/heartbeat",
                body,
                "1000",
                "abc",
                &signature,
                2000
            ),
            Err(AuthError::StaleTimestamp)
        );
    }
}
