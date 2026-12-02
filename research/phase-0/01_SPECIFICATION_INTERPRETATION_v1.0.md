# Report 1 — Specification Interpretation

**Status:** Research draft; not an approved amendment  
**Date:** 2 December 2026  
**Scope:** Interpretation of the four approved v1.0 specifications

## 1. Documents verified

| Document | Version | Approval status | Approval date | Governing role |
|---|---:|---|---|---|
| Project Constitution | 1.0 | Approved | 2 December 2026 | Purpose, independence, governance, non-negotiable restrictions |
| Technical Requirements Specification | 1.0 | Approved | 2 December 2026 | Model, training, evaluation, infrastructure and acceptance requirements |
| Research Platform Specification | 1.0 | Approved | 2 December 2026 | Dashboard, chat, registry, approvals, monitoring and deployment |
| Incremental Development and Research Roadmap | 1.0 | Approved | 2 December 2026 | Phase ordering, deliverables and exit criteria |

All four documents were read in full. This report does not replace or amend them.

## 2. Concise interpretation

The project is an open-ended scientific investigation, not a commitment to produce a generally capable chatbot. Its first obligation is to construct a trustworthy experimental baseline:

1. Train a tokenizer independently on approved training text; do not import a pretrained vocabulary as the foundation.
2. Initialize a conventional English Transformer with 1M–10M parameters from random weights.
3. Train with next-token prediction on documented, licensed data.
4. Preserve data provenance, configurations, code revisions, checkpoints and negative results.
5. Evaluate on unseen data using reproducible metrics and independent controls.
6. Add persistent memory, continual learning, self-evaluation and research automation only after the baseline is measurable.
7. Treat recursive self-improvement as a hypothesis. A model's statement that it has improved is not evidence.

The platform is a research control plane, not part of the model. It must remain useful when the model is offline and must survive model replacement. Approval is a backend-enforced execution control, not a visual workflow.

## 3. Requirements and dependencies

### Foundational requirements

- Randomly initialized foundational weights; no pretrained foundation or silent distillation.
- English next-token prediction with a conventional Transformer baseline.
- Independently trained/versioned tokenizer and data pipeline.
- Rust preferred where practical, but not at the cost of invalid or unnecessarily obstructed research.
- Linux target environment.
- Automated tests, reversible Git history, reproducible configurations and structured records.
- One primary lineage with separately recorded experimental branches.
- Owner approval for experiments, dataset ingestion, releases, expenditure and external APIs.
- Protected independent evaluation that the model and research controller cannot redefine.

### Dependency order

```text
Approved specifications
  -> environment and framework decision
  -> dataset rights/provenance approval
  -> tokenizer and dataset manifests
  -> reproducible model/training baseline
  -> evaluation and experiment registry
  -> platform and approval enforcement
  -> persistent memory and continual-learning experiments
  -> self-evaluation and controlled research proposals
  -> approved autonomous experiment execution
  -> successor generation and independent comparison
  -> recursive-improvement research
```

The dashboard can be developed after the baseline contracts exist, but elaborate autonomy must not precede measurement. The platform's registries and approval model are prerequisites for safe autonomous execution.

## 4. Constraints

- Initial budget: RM0.
- Initial parameter range: approximately 1M–10M.
- No fixed completion deadline.
- No unapproved dataset ingestion or external API use.
- No unapproved expenditure or cloud resources.
- Research-only phase prohibits implementation, package installation, training and ML experiments.
- Existing approved documents must not be silently modified.
- Model-generated explanations must not be presented as faithful records of hidden computation.

## 5. Ambiguities requiring interpretation

### 5.1 “Independently developed tokenizer”

The scientifically useful interpretation is an independently **trained and versioned** tokenizer with a documented algorithm, normalization policy and vocabulary provenance. It need not require a novel tokenization algorithm. Using a permissively licensed implementation is compatible with the Constitution's allowance for open-source software. A from-scratch educational implementation can be a conformance test, but should not be a prerequisite for research.

### 5.2 “Linux” versus the available host

The host is Windows 11 with WSL2 Ubuntu 26.04.1 LTS. WSL2 is a plausible Linux target but currently has constrained memory. The specifications do not establish whether native Linux, dual boot, another machine or a future server is intended. This is an environment decision, not permission to change the host during research.

### 5.3 “96GB memory”

This does not match the inspected 8GB machine. It may describe a different intended machine or an erroneous selection. All estimates in this research package use the verified machine and identify where another machine would change the conclusion.

### 5.4 “Independent evaluation”

The documents require protection from leakage and manipulation, but do not specify an adversary. The proportionate initial interpretation is independence from the model and training code, with sealed test data, separate evaluation code and backend-controlled result import. Protection against a privileged host administrator or deliberately malicious checkpoint requires stronger OS/VM isolation and should be stated separately.

### 5.5 “Reasoning visibility”

Observable artifacts include prompts, generated outputs, tool calls, controller decisions, metrics, logs and model-generated summaries. They do not automatically include a faithful transcript of internal reasoning. The platform must label these categories distinctly.

### 5.6 “Improvement”

No single percentage threshold is scientifically defensible across all metrics. Improvement must be metric-specific, measured on unseen data, compared with the correct predecessor and baseline, checked for regressions, and supported by uncertainty estimates and repeated runs where feasible.

## 6. Contradictions and technical concerns

1. **Hardware mismatch:** 96GB is recorded, but the inspected host has approximately 8GB RAM and no dedicated GPU.
2. **Roadmap/assignment tension:** Phase 0 lists hardware benchmarking and a reproducible environment as deliverables, while the current research-only instruction prohibits ML experiments, installation and configuration changes. This package supplies an inventory and a benchmark protocol, not benchmark results or an installed environment.
3. **WSL memory:** Ubuntu currently sees approximately 3.86GB RAM and 1GB swap. This is below the already constrained Windows physical memory and must be resolved before substantial training.
4. **Version-control gap:** The local project directory is not currently a Git working tree, although a public GitHub repository exists. The roadmap's preservation requirements cannot yet be satisfied locally.
5. **Model-capability risk:** A 1M–10M model cannot be assumed to generate useful research hypotheses, evaluate itself reliably or modify code safely. Early research control must be external and deterministic.
6. **Teacher-data risk:** TinyStories is scientifically relevant to tiny-model research but is generated by GPT-3.5/GPT-4. It is excluded from foundational training unless the owner approves a policy amendment.
7. **Web-corpus rights risk:** A dataset-level license does not eliminate the need to examine underlying content provenance. FineWeb's ODC-BY label is not, by itself, a complete answer for every source page.
8. **Scope risk:** Building a distributed platform or autonomous controller before establishing a baseline would conflict with the Constitution's prohibition on premature complexity.

## 7. Missing decisions

- The authoritative training machine and its RAM/GPU configuration.
- Whether WSL2, native Linux or another Linux host is the target.
- The exact corpus, corpus revision, jurisdiction-specific rights review and redistribution policy.
- Whether “independent tokenizer” requires an educational implementation in addition to an independently trained vocabulary.
- The initial framework split: PyTorch research plus Rust runtime, or Rust-native training as a research objective.
- The first experiment's token budget and acceptable wall-clock duration.
- The protected evaluation suite and rules for access to final test data.
- The number of random seeds affordable for baseline and successor comparisons.
- The threat model for independent evaluation and remote access.
- Retention policy for checkpoints, logs, failed runs and derived datasets.

## 8. Interpretation retained for this research package

- Start with a conventional decoder-only Transformer and a reproducible baseline.
- Prefer the simplest mechanism that answers the current research question.
- Keep model runtime, research controller, evaluation authority and approval records separate.
- Use analytical estimates only where measurements are unavailable.
- Treat a polished UI, plausible text and autonomous activity as non-evidence of intelligence or improvement.
- Preserve the approved documents unchanged and record proposed changes as separate decisions.