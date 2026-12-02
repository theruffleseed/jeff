# Report 6 — Long-Term Research Architecture

**Status:** Proposed research architecture; no autonomy authorized  
**Date:** 2 December 2026

## 1. Architectural principle

The system must distinguish four independently versioned objects:

1. **Parametric model \(M_t\):** architecture, weights, tokenizer and training recipe.
2. **External memory \(K_t\):** retrieval documents, curated datasets, replay buffers and episodic research history.
3. **Research controller \(C_t\):** deterministic workflow, proposal generation, scheduling and analysis.
4. **Independent evaluator \(E\):** protected tests, promotion rules and audit controls.

A measured improvement must be attributed to the correct object. Better retrieval is not automatically better weights; more search compute is not automatically a better controller; a plausible self-assessment is not an independent evaluation.

## 2. Component boundaries

```text
                         OWNER
                           |
                    approvals / objectives
                           v
+--------------------------------------------------------------+
|                  RESEARCH CONTROL PLANE                      |
|                                                              |
|  Proposal -> Approval -> Queue -> Runner -> Result staging    |
|      ^                                      |                |
|      |                                      v                |
|  Research journal <---- Event log <---- Validated importer   |
+---------------+----------------------+-----------------------+
                |                      |
                v                      v
        MODEL RUNTIME           INDEPENDENT EVALUATOR
        train / chat            sealed tests / fixed metrics
                |                      |
                v                      v
        Artifact registry       Evaluation results
                |                      |
                +----------+-----------+
                           v
                  Model/dataset registry
```

- The browser never talks directly to the model, runner or evaluator.
- The controller proposes; the backend approval/queue authorizes and schedules.
- The evaluator cannot modify experiments, checkpoints, approvals or registry history.
- The model cannot modify evaluation criteria or approval records.
- Generated code runs in a restricted workspace with explicit resource limits.

## 3. Persistent external memory

### 3.1 Memory classes

| Class | Contents | Update rule |
|---|---|---|
| Source memory | Approved documents, source metadata, hashes and rights records | Immutable versions |
| Semantic memory | Curated facts/claims with provenance and confidence | Quarantined proposal, then reviewed/versioned |
| Episodic memory | Experiments, failures, decisions, outputs and owner feedback | Append-only events |
| Replay memory | Real training examples stratified by domain/capability/rarity | Versioned, never silently overwritten |
| Retrieval index | Searchable chunks/embeddings derived from approved sources | Rebuilt from versioned sources; never the sole source of truth |

### 3.2 Required metadata

Every memory item carries:

- Stable ID, source URI/version, content digest and ingestion timestamp.
- Rights/provenance record and data classification.
- Human, model or synthetic origin, including generator/model version where applicable.
- Parent/derived-from relationships and transformation recipe.
- Confidence/verification state and reviewer where applicable.
- Retention/expiry policy and contamination status.

### 3.3 Retrieval and revision

Start with lexical search and a relational metadata store. Add vector retrieval only when a measured task requires semantic similarity. Embeddings are derived artifacts and can be rebuilt; they must not be the only copy of a document.

A memory write is not automatically a learning event. The system must be able to answer:

- What source supports this statement?
- Was it retrieved, inferred or generated?
- Has it been contradicted or superseded?
- Was it present in training, validation or test data?
- Can it be removed without rewriting model history?

## 4. Weight learning and scheduled consolidation

### 4.1 Three mechanisms kept separate

- **External memory update:** new information becomes retrievable, weights unchanged.
- **Scheduled consolidation:** a versioned training proposal combines new approved data with replay and regularization.
- **Weight update:** an approved training run produces a candidate checkpoint.

The scheduler may propose consolidation based on data volume, distribution shift, measured retention loss or resource availability. A calendar schedule alone is not evidence that consolidation is useful.

### 4.2 Required baselines

For each consolidation stage, compare:

1. Naive sequential fine-tuning.
2. Real replay only.
3. EWC only.
4. Replay + EWC.
5. Cumulative retraining from the original initialization on all retained data available at that stage.
6. Frozen-weight/retrieval-only control.

Use the same new data and comparable compute. A continual-learning claim requires multiple successive updates, not one before/after comparison.

### 4.3 Replay policy

Stratify by source, task, time, difficulty, rarity and safety relevance. Random discard is a baseline, not the final policy. Keep immutable real-data anchors and record unique versus repeated tokens. Repeated replay is not equivalent to fresh information.

## 5. Self-evaluation and weakness identification

### 5.1 Evidence sources

- Protected benchmark results and per-task error classifications.
- Calibration/uncertainty measurements, with the caveat that confidence is not correctness.
- Failed task examples and retrieval failures.
- Comparisons with previous generations under identical conditions.
- Training/validation divergence, forgetting and tail-performance measurements.
- Owner feedback, recorded as evidence rather than ground truth by default.

### 5.2 Weakness record

Each proposed weakness includes:

- Affected capability and evidence.
- Affected model/data/evaluation versions.
- Reproducibility and uncertainty.
- Possible causes, explicitly labeled as hypotheses.
- Proposed discriminating experiment.
- Safety or regression implications.

The model may generate hypotheses, but the controller must verify that the underlying measurements exist. The model cannot change a metric, remove a failed case or promote its own assessment.

## 6. Autonomous research controller

### 6.1 Initial deterministic workflow

1. Observe registered measurements.
2. Identify a candidate weakness with evidence.
3. Generate a testable hypothesis.
4. Construct an immutable experiment proposal.
5. Estimate compute and resource needs from measured history.
6. Request owner approval.
7. Execute only the approved revision in the queue.
8. Analyze results through independent evaluation.
9. Append a research-journal entry, including negative results.
10. Recommend retain, reject or further test.

### 6.2 Proposal grammar

The initial controller should only vary a narrow set of fields:

- Learning rate, batch composition and optimizer settings.
- Replay ratio, regularization and data-mixture weights.
- Tokenizer/model dimensions within approved bounds.
- Evaluation selection among pre-registered development suites.
- Random seed allocation and experiment budget.

It must not initially modify its own source, the evaluator, the approval service or network/security policy.

### 6.3 Search methods

- Equal-budget random search is mandatory.
- Successive halving/ASHA-style screening can allocate more budget to promising candidates, but finalists require full training and locked evaluation.
- Bayesian optimization/BOHB may be introduced after enough observations exist.
- NAS is a late-stage branch with robustification and retrained-finalist controls.
- All failed trials count toward search cost.

## 7. Synthetic data governance

Synthetic data may be proposed only for a documented coverage gap or failure mode. Each example or batch requires:

- Generator identity/version and prompt/template version.
- Source examples and generation lineage.
- Deduplication and diversity measurements.
- Verification method: deterministic answer check, execution test, source-grounded evidence or independent review.
- Real/synthetic mixture ratio and cumulative exposure by generation.
- Approval before training use.

The system must preserve real anchors and prior data, accumulate rather than replace, and monitor tail performance/diversity over multiple generations. No universal “safe synthetic ratio” is assumed. A correct final answer is not proof that a generated rationale is valid.

## 8. Successor development

### 8.1 Candidate workflow

1. Freeze the current champion and its evaluation evidence.
2. Identify a weakness and formulate a hypothesis.
3. Generate one or more challenger configurations.
4. Estimate resource requirements and obtain approval.
5. Execute candidates on isolated branches with identical data/evaluation policies.
6. Independently evaluate all candidates, including failures.
7. Compare against the predecessor and cumulative-retraining controls.
8. Recommend a successor or reject all candidates.
9. Obtain owner approval for release/promotion.
10. Preserve the previous generation and rollback path.

### 8.2 Three successor claims

- **System successor:** the complete model + memory + controller improves.
- **Parametric successor:** the model improves with memory/controller held fixed.
- **Controller successor:** the modified controller produces better candidates under the same budget.

Use a factorial evaluation to separate memory and weight effects:

| Condition | Weights | Retrieval memory |
|---|---|---|
| A | Frozen M_t | Frozen K_t |
| B | Frozen M_t | Updated K_t+1 |
| C | Updated M_t+1 | Frozen K_t |
| D | Updated M_t+1 | Updated K_t+1 |

### 8.3 Scientific promotion rule

Promotion requires:

- A preregistered primary endpoint and practical improvement threshold.
- New-task improvement with a confidence interval excluding the threshold's null region.
- Old-task non-inferiority within a preregistered margin, without a hidden severe regression.
- Locked release-test confirmation after all search has stopped.
- No contamination, provenance, safety or reproducibility failure.
- Complete accounting of failed trials and search cost.

Use independent training runs as the primary experimental units for claims about a training algorithm. Test items are not independent replications of training. Report effect sizes and 95% confidence intervals, paired tests where appropriate, and multiplicity control across confirmatory endpoints. Repeatedly querying a test set turns it into development data.

## 9. Evolution without a complete rewrite

The stable contracts are:

- Versioned model/tokenizer/config manifests.
- Dataset and evaluation manifests.
- Run/attempt and approval semantics.
- Artifact digests and immutable registry identity.
- Event schema with additive evolution and explicit schema versions.
- Runner protocol based on stdio locally and an authenticated narrow protocol for future remote workers.

Technology can change behind those contracts:

| Trigger | Evolution | Preserved contract |
|---|---|---|
| Richer UI required | Replace server-rendered pages with a richer frontend | JSON commands, SSE, server authorization |
| Remote GPU worker | Extract runner adapter into authenticated worker service | Run manifests, attempts, artifacts, events |
| Multiple writers/hosts | Move metadata/queue to PostgreSQL | Registry identity and approval semantics |
| Larger artifacts | Add object-storage adapter | Content digests and immutable references |
| Stronger adversarial evaluation | Move evaluator to VM/separate machine | Evaluation manifest and result import |

## 10. Claim boundaries

- “The system accumulated knowledge” requires full-system improvement and attribution to memory, weights or both.
- “The LM continually learned” requires updated-weight gains over frozen controls with old-capability retention across multiple stages.
- “Self-training was beneficial” requires verified synthetic data to beat compute-matched real-only training on fresh tasks over successive generations.
- “The controller automates research effectively” requires beating fixed recipes and equal-budget random search on fresh campaigns after all costs.
- “The controller improved its ability to improve” requires a modified controller to beat its parent across independent runs and fresh task families.
- “Recursive self-improvement” is reserved for repeated, independently evaluated improvement in the ability to produce capable successors. No cited work establishes this for a tiny independently trained LM.

## 11. Recommended research order

1. Independent evaluation, versioning and reproducibility.
2. External memory/RAG with retrieval-disabled controls.
3. Real replay and EWC baselines across multiple updates.
4. Verified synthetic-data accumulation with real anchors.
5. Bounded HPO/data-mixture controller with random-search baselines.
6. NAS and meta-learning only if simpler methods plateau.
7. Sandboxed controller self-modification last.

This order makes each stage falsifiable and prevents “self-improvement” from becoming a label for extra retrieval, repeated epochs, additional search compute or benchmark adaptation.