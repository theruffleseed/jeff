//! Shared protocol types for the Jeff Compute coordinator and worker.
//!
//! The protocol is deliberately small: signed job manifests, the job state
//! machine, and the contribution rank rules. It contains no product logic.

pub mod canonical;
pub mod manifest;
pub mod rank;
pub mod state;

pub use manifest::{ArtifactRef, Limits, Manifest, OutputSpec, Requirements};
pub use rank::{rank_for, Rank, COMPUTER_SECONDS, RESEARCHER_SECONDS};
pub use state::JobState;

/// Wire protocol version. Bumped only for breaking changes.
pub const PROTOCOL_VERSION: u32 = 1;

/// Job types the pilot coordinator may schedule. Workers advertise a subset.
pub const ALLOWED_JOB_TYPES: &[&str] = &["benchmark.v1", "eval.v1", "hparam.v1", "train.v1"];

/// Output extensions that may never be uploaded by a worker.
pub const FORBIDDEN_OUTPUT_EXTENSIONS: &[&str] = &[
    "exe", "dll", "so", "dylib", "bat", "cmd", "ps1", "sh", "msi", "scr", "com",
];
