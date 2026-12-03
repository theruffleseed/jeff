//! Signed job manifest.
//!
//! A manifest is canonicalized without its signature, hashed with SHA-256,
//! and signed with Ed25519. Workers verify the signature before execution.

use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine as _;
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier, VerifyingKey};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use thiserror::Error;

use crate::canonical::canonical_bytes;
use crate::{ALLOWED_JOB_TYPES, FORBIDDEN_OUTPUT_EXTENSIONS, PROTOCOL_VERSION};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct ArtifactRef {
    pub id: String,
    pub artifact_sha256: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Requirements {
    #[serde(default)]
    pub cpu_cores: u32,
    #[serde(default)]
    pub ram_mb: u64,
    #[serde(default)]
    pub gpu_vendor: Option<String>,
    #[serde(default)]
    pub gpu_mem_mb: u64,
    #[serde(default)]
    pub disk_mb: u64,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct Limits {
    #[serde(default)]
    pub wall_sec: u64,
    #[serde(default)]
    pub cpu_cores: u32,
    #[serde(default)]
    pub ram_mb: u64,
    #[serde(default)]
    pub gpu_mem_mb: u64,
    #[serde(default)]
    pub disk_mb: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(deny_unknown_fields)]
pub struct OutputSpec {
    pub name: String,
    pub max_bytes: u64,
    pub schema: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Manifest {
    #[serde(default)]
    pub manifest_version: u32,
    #[serde(default)]
    pub job_id: String,
    pub job_type: String,
    #[serde(default)]
    pub campaign_id: Option<String>,
    #[serde(default)]
    pub created_at: i64,
    #[serde(default)]
    pub expires_at: i64,
    #[serde(default)]
    pub lease_seconds: u64,
    #[serde(default)]
    pub model: Option<ArtifactRef>,
    #[serde(default)]
    pub dataset: Option<ArtifactRef>,
    #[serde(default)]
    pub config: Value,
    #[serde(default)]
    pub requirements: Requirements,
    #[serde(default)]
    pub limits: Limits,
    #[serde(default)]
    pub outputs: Vec<OutputSpec>,
    #[serde(default)]
    pub key_id: String,
    #[serde(default)]
    pub signature: Option<String>,
}

#[derive(Debug, Error)]
pub enum ManifestError {
    #[error("manifest is unsigned")]
    Unsigned,
    #[error("manifest signature is invalid")]
    BadSignature,
    #[error("unsupported manifest version")]
    UnsupportedVersion,
    #[error("unsupported job type")]
    UnsupportedType,
    #[error("manifest expired")]
    Expired,
    #[error("invalid lease")]
    InvalidLease,
    #[error("invalid limits")]
    InvalidLimits,
    #[error("invalid output name: {0}")]
    InvalidOutputName(String),
    #[error("forbidden output type: {0}")]
    ForbiddenOutput(String),
    #[error("json error: {0}")]
    Json(#[from] serde_json::Error),
}

impl Manifest {
    /// The manifest without its signature, as a JSON value.
    pub fn signing_value(&self) -> Result<Value, ManifestError> {
        let mut value = serde_json::to_value(self)?;
        if let Some(object) = value.as_object_mut() {
            object.remove("signature");
        }
        Ok(value)
    }

    /// Canonical bytes that are hashed and signed.
    pub fn signing_payload(&self) -> Result<Vec<u8>, ManifestError> {
        Ok(canonical_bytes(&self.signing_value()?))
    }

    /// SHA-256 of the canonical unsigned manifest, lowercase hex.
    pub fn manifest_hash_hex(&self) -> Result<String, ManifestError> {
        Ok(hex(&Sha256::digest(self.signing_payload()?)))
    }

    pub fn sign(&mut self, key: &SigningKey) -> Result<(), ManifestError> {
        let payload = self.signing_payload()?;
        self.signature = Some(B64.encode(key.sign(&payload).to_bytes()));
        Ok(())
    }

    pub fn verify(&self, key: &VerifyingKey) -> Result<(), ManifestError> {
        let encoded = self.signature.as_ref().ok_or(ManifestError::Unsigned)?;
        let bytes = B64
            .decode(encoded)
            .map_err(|_| ManifestError::BadSignature)?;
        let signature = Signature::from_slice(&bytes).map_err(|_| ManifestError::BadSignature)?;
        key.verify(&self.signing_payload()?, &signature)
            .map_err(|_| ManifestError::BadSignature)
    }

    /// Structural checks a worker can run before touching the job.
    pub fn validate_basic(&self, now: i64) -> Result<(), ManifestError> {
        if self.manifest_version != PROTOCOL_VERSION {
            return Err(ManifestError::UnsupportedVersion);
        }
        if !ALLOWED_JOB_TYPES.contains(&self.job_type.as_str()) {
            return Err(ManifestError::UnsupportedType);
        }
        if self.expires_at <= now {
            return Err(ManifestError::Expired);
        }
        if self.lease_seconds == 0 || self.lease_seconds > 3600 {
            return Err(ManifestError::InvalidLease);
        }
        if self.limits.wall_sec == 0 || self.limits.wall_sec > 86_400 {
            return Err(ManifestError::InvalidLimits);
        }
        for output in &self.outputs {
            validate_output_name(&output.name)?;
            if output.max_bytes == 0 || output.max_bytes > 268_435_456 {
                return Err(ManifestError::InvalidOutputName(output.name.clone()));
            }
        }
        Ok(())
    }
}

pub fn validate_output_name(name: &str) -> Result<(), ManifestError> {
    if name.is_empty()
        || name.len() > 128
        || name.starts_with('/')
        || name.starts_with('.')
        || name.contains('/')
        || name.contains('\\')
        || name.contains("..")
        || !name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_' || c == '-')
    {
        return Err(ManifestError::InvalidOutputName(name.to_string()));
    }
    if let Some((_, extension)) = name.rsplit_once('.') {
        let extension = extension.to_ascii_lowercase();
        if FORBIDDEN_OUTPUT_EXTENSIONS.contains(&extension.as_str()) {
            return Err(ManifestError::ForbiddenOutput(extension));
        }
    }
    Ok(())
}

pub fn hex(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        out.push_str(&format!("{byte:02x}"));
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use rand_core::OsRng;

    fn sample() -> Manifest {
        Manifest {
            manifest_version: PROTOCOL_VERSION,
            job_id: "job-1".into(),
            job_type: "eval.v1".into(),
            campaign_id: None,
            created_at: 1_760_000_000,
            expires_at: 1_760_003_600,
            lease_seconds: 120,
            model: Some(ArtifactRef {
                id: "jeff-v3".into(),
                artifact_sha256: "a".repeat(64),
            }),
            dataset: Some(ArtifactRef {
                id: "wikitext103".into(),
                artifact_sha256: "b".repeat(64),
            }),
            config: serde_json::json!({"seed": 7, "sample_count": 200}),
            requirements: Requirements {
                cpu_cores: 2,
                ram_mb: 2048,
                ..Requirements::default()
            },
            limits: Limits {
                wall_sec: 1800,
                cpu_cores: 4,
                ram_mb: 4096,
                disk_mb: 4096,
                ..Limits::default()
            },
            outputs: vec![OutputSpec {
                name: "result.json".into(),
                max_bytes: 1_048_576,
                schema: "eval-result.v1".into(),
            }],
            key_id: "coord-test".into(),
            signature: None,
        }
    }

    #[test]
    fn sign_and_verify_round_trip() {
        let key = SigningKey::generate(&mut OsRng);
        let mut manifest = sample();
        manifest.sign(&key).unwrap();
        manifest.verify(&key.verifying_key()).unwrap();
    }

    #[test]
    fn tampering_breaks_signature() {
        let key = SigningKey::generate(&mut OsRng);
        let mut manifest = sample();
        manifest.sign(&key).unwrap();
        manifest.config = serde_json::json!({"seed": 8});
        assert!(matches!(
            manifest.verify(&key.verifying_key()),
            Err(ManifestError::BadSignature)
        ));
    }

    #[test]
    fn hash_ignores_signature() {
        let key = SigningKey::generate(&mut OsRng);
        let mut manifest = sample();
        let before = manifest.manifest_hash_hex().unwrap();
        manifest.sign(&key).unwrap();
        assert_eq!(before, manifest.manifest_hash_hex().unwrap());
    }

    #[test]
    fn rejects_expired_and_unknown() {
        let manifest = sample();
        assert!(matches!(
            manifest.validate_basic(1_760_003_601),
            Err(ManifestError::Expired)
        ));
        let mut unknown = sample();
        unknown.job_type = "shell.v1".into();
        assert!(matches!(
            unknown.validate_basic(1_760_000_001),
            Err(ManifestError::UnsupportedType)
        ));
    }

    #[test]
    fn rejects_forbidden_outputs() {
        assert!(validate_output_name("result.json").is_ok());
        assert!(validate_output_name("../result.json").is_err());
        assert!(validate_output_name("payload.exe").is_err());
        assert!(validate_output_name("dir/result.json").is_err());
    }
}
