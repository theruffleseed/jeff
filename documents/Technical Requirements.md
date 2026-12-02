\# Independent Small LLM

\## Technical Requirements Specification



\*\*Version:\*\* 1.0 — Approved  

\*\*Approval date:\*\* 2 December 2026



\### 1. Initial objective



Build a complete, independently trained tiny language model.



Required components:



\- Tokenizer.

\- Dataset preparation pipeline.

\- Model architecture.

\- Training engine.

\- Checkpoint management.

\- Inference engine.

\- Text generation.

\- Evaluation framework.

\- Experiment tracking.



\### 2. Initial model requirements



| Component | Requirement |

|---|---|

| Architecture | Conventional Transformer |

| Parameter target | 1M–10M |

| Initialization | Random |

| Initial language | English |

| Training objective | Next-token prediction |

| Tokenizer | Independently developed |

| ML framework | To be researched |

| Programming language | Rust preferred |

| Operating system | Linux |



Exact architecture dimensions and model configuration must be selected through research and hardware benchmarking.



\### 3. Modular architecture



\*\*Tokenizer\*\*

\- Vocabulary construction.

\- Text normalization.

\- Encoding and decoding.

\- Special tokens.

\- Version management.



\*\*Dataset management\*\*

\- Ingestion.

\- Provenance and licensing.

\- Cleaning and deduplication.

\- Train, validation and test separation.

\- Dataset versioning.



\*\*Model\*\*

\- Configurable layers.

\- Configurable attention heads.

\- Configurable context length.

\- Configurable embedding dimensions.

\- Parameter counting.



\*\*Training\*\*

\- Gradient-based training.

\- Optimizer configuration.

\- Learning-rate scheduling.

\- Checkpoint creation and restoration.

\- Training metrics.

\- Reproducibility.



\*\*Inference\*\*

\- Checkpoint loading.

\- Text generation.

\- Sampling configuration.

\- Performance and memory measurements.

\- Local API.



\### 4. Continuous learning



Investigate three complementary mechanisms.



A. Weight learning: additional training on accumulated approved information.



B. External memory: persistent knowledge storage without requiring immediate weight updates.



C. Scheduled learning: periodic consolidation of approved information into training datasets.



Investigate catastrophic forgetting, knowledge retention and interference between learning stages.



\### 5. Research directions



Progressively investigate:



\- Supervised learning.

\- Self-supervised learning.

\- Curriculum learning.

\- Reinforcement learning.

\- Continual learning.

\- Synthetic data generation.

\- Alternative learning objectives.

\- Alternative architectures.

\- Evolutionary optimisation.



Teacher-generated data and distillation are excluded unless separately approved.



\### 6. Self-improvement subsystem



The eventual system should:



1\. Observe model performance.

2\. Identify weaknesses.

3\. Formulate hypotheses.

4\. Propose modifications.

5\. Prepare experiment configurations.

6\. Request owner approval.

7\. Execute approved experiments.

8\. Record outcomes.

9\. Compare with predecessors.

10\. Recommend retaining or rejecting modifications.



Research proposals may be generated autonomously. Execution requires approval.



\### 7. Independent evaluation



Measure:



\- Language modelling loss.

\- Perplexity.

\- Generalisation to unseen data.

\- Reasoning.

\- Mathematics.

\- Learning efficiency.

\- Inference efficiency.

\- Training efficiency.



Maintain a protected benchmark suite and separate experimental benchmarks.



Prevent training leakage into evaluation data.



Report uncertainty, benchmark variance and regressions. Do not claim improvements solely from the model's self-assessment.



\### 8. Successor management



Maintain unique identifiers for each generation, including architecture, training history, datasets, checkpoints, benchmark results and known limitations.



Experimental branches must be kept separate from the primary lineage.



New model releases require owner approval.



Preserve previous successful checkpoints for rollback.



\### 9. Infrastructure



Known constraints:



\- 96GB memory selected; machine type unknown.

\- CPU-only GPU availability selected.

\- Dedicated GPU availability unconfirmed.

\- Cloud compute permitted with explicit spending approval.

\- Initial budget RM0.

\- No fixed deadline.



Benchmark actual hardware before selecting training dimensions, batch sizes or performance expectations.



\### 10. Engineering



\- Rust-first where practical.

\- Framework selected through research.

\- Modular components.

\- Automated tests.

\- Version control.

\- Reproducible configurations.

\- Structured logs.

\- Checkpoint integrity verification.

\- Error recovery.

\- Resource monitoring.



\### 11. Security



Autonomous source-code modifications are restricted to a designated version-controlled project workspace.



The model must not modify the independent evaluation authority or approval records.



Network access, dataset ingestion and external API use must respect their respective approval requirements.



\### 12. Initial acceptance criteria



The first release is acceptable when:



1\. A tokenizer can be built and tested.

2\. A dataset can be processed reproducibly.

3\. A model can be randomly initialized.

4\. Training completes successfully.

5\. Checkpoints can be saved and restored.

6\. Text can be generated.

7\. Evaluation metrics can be produced.

8\. Training can be reproduced from documented configurations.

9\. No pretrained foundational weights are required.



No claim of meaningful intelligence is required for the first release.

