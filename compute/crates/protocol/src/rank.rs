//! Contributor ranking. Recognition only; no financial incentives.

use serde::{Deserialize, Serialize};

pub const COMPUTER_SECONDS: i64 = 10 * 3600;
pub const RESEARCHER_SECONDS: i64 = 100 * 3600;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Rank {
    Unranked,
    Seeder,
    Computer,
    Researcher,
}

impl Rank {
    pub fn as_str(self) -> &'static str {
        match self {
            Rank::Unranked => "Unranked",
            Rank::Seeder => "Seeder",
            Rank::Computer => "Computer",
            Rank::Researcher => "Researcher",
        }
    }

    pub fn next(self) -> Option<Rank> {
        match self {
            Rank::Unranked => Some(Rank::Seeder),
            Rank::Seeder => Some(Rank::Computer),
            Rank::Computer => Some(Rank::Researcher),
            Rank::Researcher => None,
        }
    }

    pub fn threshold_seconds(self) -> Option<i64> {
        match self {
            Rank::Unranked => None,
            Rank::Seeder => Some(COMPUTER_SECONDS),
            Rank::Computer => Some(RESEARCHER_SECONDS),
            Rank::Researcher => None,
        }
    }
}

/// Rank from lifetime verified seconds and successful contributions.
///
/// A first verified contribution awards Seeder even below ten hours.
pub fn rank_for(verified_seconds: i64, contributions: i64) -> Rank {
    if verified_seconds >= RESEARCHER_SECONDS {
        Rank::Researcher
    } else if verified_seconds >= COMPUTER_SECONDS {
        Rank::Computer
    } else if contributions > 0 {
        Rank::Seeder
    } else {
        Rank::Unranked
    }
}

/// Progress toward the next rank, 0.0 to 1.0.
///
/// The denominator is the next absolute threshold, so a Seeder at 7.5 h is
/// 0.75 toward Computer and a Computer at 45 h is 0.45 toward Researcher.
pub fn progress_toward_next(verified_seconds: i64) -> Option<f64> {
    let current = rank_for(verified_seconds, 1);
    // `threshold_seconds` is the threshold that awards the current rank, which
    // is also the denominator for progress made since the previous rank.
    let threshold = current.threshold_seconds()?;
    if threshold <= 0 {
        return None;
    }
    Some((verified_seconds as f64 / threshold as f64).clamp(0.0, 1.0))
}

/// Seconds remaining until the next rank, or None at the highest rank.
pub fn seconds_until_next(verified_seconds: i64) -> Option<i64> {
    let current = rank_for(verified_seconds, 1);
    let threshold = current.threshold_seconds()?;
    Some((threshold - verified_seconds).max(0))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn thresholds_are_exact() {
        assert_eq!(rank_for(0, 0), Rank::Unranked);
        assert_eq!(rank_for(1, 1), Rank::Seeder);
        assert_eq!(rank_for(COMPUTER_SECONDS - 1, 1), Rank::Seeder);
        assert_eq!(rank_for(COMPUTER_SECONDS, 1), Rank::Computer);
        assert_eq!(rank_for(RESEARCHER_SECONDS - 1, 1), Rank::Computer);
        assert_eq!(rank_for(RESEARCHER_SECONDS, 1), Rank::Researcher);
        assert_eq!(rank_for(RESEARCHER_SECONDS + 1, 1), Rank::Researcher);
    }

    #[test]
    fn progress_examples_match_product_copy() {
        let seven_and_a_half = 7.5 * 3600.0;
        let p = progress_toward_next(seven_and_a_half as i64).unwrap();
        assert!((p - 0.75).abs() < 1e-9);

        let forty_five = 45 * 3600;
        let p = progress_toward_next(forty_five).unwrap();
        assert!((p - 0.45).abs() < 1e-9);
        assert_eq!(seconds_until_next(forty_five), Some(55 * 3600));
    }

    #[test]
    fn researcher_has_no_next() {
        assert_eq!(progress_toward_next(RESEARCHER_SECONDS), None);
        assert_eq!(seconds_until_next(RESEARCHER_SECONDS), None);
    }
}
