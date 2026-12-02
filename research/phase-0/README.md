# Phase 0 Research Package

**Date:** 2 December 2026  
**Status:** Research/proposal only. No implementation, package installation, dataset ingestion, training or ML experiments have been performed.

## Deliverables

1. [Specification Interpretation](01_SPECIFICATION_INTERPRETATION_v1.0.md)
2. [Scientific Literature Review](02_SCIENTIFIC_LITERATURE_REVIEW_v1.0.md)
3. [Architecture Decision Report](03_ARCHITECTURE_DECISION_REPORT_v1.0.md)
4. [Hardware and Training Feasibility](04_HARDWARE_AND_TRAINING_FEASIBILITY_v1.0.md)
5. [Initial Model Blueprint](05_INITIAL_MODEL_BLUEPRINT_v1.0.md)
6. [Long-Term Research Architecture](06_LONG_TERM_RESEARCH_ARCHITECTURE_v1.0.md)
7. [Research Platform Blueprint](07_RESEARCH_PLATFORM_BLUEPRINT_v1.0.md)
8. [Incremental Implementation Plan](08_INCREMENTAL_IMPLEMENTATION_PLAN_v1.0.md)
9. [Risk Register](09_RISK_REGISTER_v1.0.md)
10. [Final Research and Implementation Proposal](10_FINAL_RESEARCH_AND_IMPLEMENTATION_PROPOSAL_v1.0.md)

## Recommended baseline at a glance

- 5,839,360-parameter decoder-only Transformer; 6 layers, width 256, 4 heads, MLP 1,024, context 256.
- 4,096-entry independently trained byte-level BPE; 259-symbol byte control for the 854,656-parameter 1M-class model.
- PyTorch research/reference plane; Rust for durable runtime/platform; Burn as Rust-native training alternative and Candle as Rust inference candidate.
- Proposed corpus: pinned WikiText-103-raw-v1 subset, subject to rights review and owner approval.
- Gates: parity/gradient/resume tests -> tiny overfit -> 100k–1M-token smoke -> 1M-token pilot -> 20M-token baseline -> evidence-based extension.
- Platform: local-first Rust modular monolith, SQLite, digest-addressed artifacts, supervised child processes, independent evaluation and backend-enforced approvals.

## Important constraints

- The four files in `documents/` are approved v1.0 specifications and were not modified.
- The verified host has approximately 8GB RAM, not 96GB, and no dedicated GPU.
- TinyStories is teacher-generated and is not eligible for foundational training without a policy amendment.
- No result in this package is an experimental result. Hardware timings are analytical scenarios, not benchmarks.
- All implementation and restricted activities require explicit owner approval.