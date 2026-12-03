//! Job lifecycle state machine.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum JobState {
    Queued,
    Assigned,
    Accepted,
    Running,
    Uploading,
    Verifying,
    Completed,
    Failed,
    Expired,
    Rejected,
    Cancelled,
}

impl JobState {
    pub fn as_str(self) -> &'static str {
        match self {
            JobState::Queued => "QUEUED",
            JobState::Assigned => "ASSIGNED",
            JobState::Accepted => "ACCEPTED",
            JobState::Running => "RUNNING",
            JobState::Uploading => "UPLOADING",
            JobState::Verifying => "VERIFYING",
            JobState::Completed => "COMPLETED",
            JobState::Failed => "FAILED",
            JobState::Expired => "EXPIRED",
            JobState::Rejected => "REJECTED",
            JobState::Cancelled => "CANCELLED",
        }
    }

    pub fn is_terminal(self) -> bool {
        matches!(
            self,
            JobState::Completed
                | JobState::Failed
                | JobState::Expired
                | JobState::Rejected
                | JobState::Cancelled
        )
    }

    pub fn can_transition_to(self, next: JobState) -> bool {
        use JobState::*;
        match self {
            Queued => matches!(next, Assigned | Expired | Cancelled),
            Assigned => matches!(next, Accepted | Rejected | Expired | Cancelled),
            Accepted => matches!(next, Running | Failed | Rejected | Expired | Cancelled),
            Running => matches!(next, Uploading | Failed | Expired | Cancelled),
            Uploading => matches!(next, Verifying | Failed | Rejected | Cancelled),
            Verifying => matches!(next, Completed | Failed | Rejected),
            Completed | Failed | Expired | Rejected | Cancelled => false,
        }
    }
}

impl std::str::FromStr for JobState {
    type Err = ();

    fn from_str(value: &str) -> Result<Self, Self::Err> {
        match value {
            "QUEUED" => Ok(JobState::Queued),
            "ASSIGNED" => Ok(JobState::Assigned),
            "ACCEPTED" => Ok(JobState::Accepted),
            "RUNNING" => Ok(JobState::Running),
            "UPLOADING" => Ok(JobState::Uploading),
            "VERIFYING" => Ok(JobState::Verifying),
            "COMPLETED" => Ok(JobState::Completed),
            "FAILED" => Ok(JobState::Failed),
            "EXPIRED" => Ok(JobState::Expired),
            "REJECTED" => Ok(JobState::Rejected),
            "CANCELLED" => Ok(JobState::Cancelled),
            _ => Err(()),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn happy_path_is_allowed() {
        use JobState::*;
        assert!(Queued.can_transition_to(Assigned));
        assert!(Assigned.can_transition_to(Accepted));
        assert!(Accepted.can_transition_to(Running));
        assert!(Running.can_transition_to(Uploading));
        assert!(Uploading.can_transition_to(Verifying));
        assert!(Verifying.can_transition_to(Completed));
    }

    #[test]
    fn terminal_states_do_not_move() {
        for state in [
            JobState::Completed,
            JobState::Failed,
            JobState::Expired,
            JobState::Rejected,
            JobState::Cancelled,
        ] {
            assert!(state.is_terminal());
            for next in [JobState::Queued, JobState::Running, JobState::Completed] {
                assert!(!state.can_transition_to(next));
            }
        }
    }

    #[test]
    fn skips_are_rejected() {
        assert!(!JobState::Queued.can_transition_to(JobState::Running));
        assert!(!JobState::Assigned.can_transition_to(JobState::Completed));
        assert!(!JobState::Completed.can_transition_to(JobState::Queued));
    }

    #[test]
    fn round_trips_through_strings() {
        use JobState::*;
        for state in [
            Queued, Assigned, Accepted, Running, Uploading, Verifying, Completed, Failed, Expired,
            Rejected, Cancelled,
        ] {
            assert_eq!(state.as_str().parse::<JobState>(), Ok(state));
        }
    }
}
