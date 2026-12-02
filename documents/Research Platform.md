\# Independent Small LLM

\## Research Platform Specification



\*\*Version:\*\* 1.0 — Approved  

\*\*Approval date:\*\* 2 December 2026



\### 1. Purpose



Develop a browser-based research control centre through which the project owner can monitor, communicate with, supervise and manage the evolving LLM and its research infrastructure.



The platform must remain independent of individual model generations.



\### 2. Main components



1\. Research dashboard.

2\. Direct model chat.

3\. Activity monitoring.

4\. Research journal.

5\. Experiment management.

6\. Model registry.

7\. Approval centre.

8\. Resource monitoring.

9\. Notifications.



\### 3. Dashboard



Display:



\*\*Model status\*\*

\- Current generation.

\- Version.

\- Training and inference status.

\- Current objective.

\- Latest evaluation.



\*\*Research activity\*\*

\- Current research task.

\- Hypotheses.

\- Proposed experiments.

\- Experiment history.

\- Failures and discoveries.

\- Identified weaknesses.



\*\*System activity\*\*

\- CPU and memory utilisation.

\- GPU utilisation when available.

\- Storage.

\- Training progress.

\- Inference performance.

\- Cloud expenditure.



\*\*Model evolution\*\*

\- Model lineage.

\- Version comparisons.

\- Architecture changes.

\- Configuration differences.

\- Performance improvements and regressions.



\### 4. Reasoning and activity visibility



Expose all meaningful observable information, including:



\- Model-generated outputs.

\- Reasoning summaries.

\- Tool calls.

\- Intermediate outputs.

\- Research hypotheses.

\- Execution logs.

\- Training and evaluation metrics.

\- Generated explanations of decisions.



The interface must distinguish actual observable computations from generated explanations.



It must never claim that a generated explanation is necessarily a faithful transcript of hidden internal computations.



\### 5. Direct chat



The owner must be able to:



\- Ask questions.

\- Provide research objectives.

\- Challenge hypotheses.

\- Request explanations.

\- Review experimental findings.

\- Discuss weaknesses.

\- Give feedback.

\- Request experiment proposals.



Identify the model generation responding to each conversation.



Future capability: chat with multiple generations and compare their responses.



\### 6. Research journal



Maintain a permanent, searchable journal.



Each entry should contain:



\- Timestamp.

\- Model generation.

\- Research objective.

\- Hypothesis.

\- Methodology.

\- Expected outcome.

\- Actual outcome.

\- Conclusions.

\- Evidence.

\- Experiment identifiers.



Failed experiments must be retained.



Historical records must not disappear when a model is replaced.



\### 7. Experiment management



The platform must provide an experiment proposal queue.



Each proposal should include:



\- Experiment name.

\- Research question.

\- Hypothesis.

\- Proposed modifications.

\- Required datasets.

\- Expected compute.

\- Expected duration.

\- Evaluation methodology.

\- Potential risks.

\- Rollback strategy.



The owner must explicitly approve or reject experiments before execution.



\### 8. Approval centre



Explicit approval required for:



\- Initiating experiments.

\- Dataset ingestion.

\- Model releases.

\- Cloud spending.

\- External API and service access.



Record the request, requesting subsystem, requested action, relevant configuration, owner decision, timestamp and execution outcome.



Approvals must be auditable and enforced by the execution infrastructure, not merely displayed in the interface.



\### 9. Model registry



For each generation, maintain:



\- Version identifier.

\- Architecture.

\- Parameter count.

\- Training history.

\- Dataset versions.

\- Checkpoints.

\- Benchmark results.

\- Known limitations.

\- Successor relationship.



Enable comparison between generations.



\### 10. Notifications



Initially, the owner initiates conversations.



Eventually support notifications for:



\- Important discoveries.

\- Completed experiments.

\- Failed experiments.

\- Technical problems.

\- Approval requests.

\- Resource thresholds.

\- Proposed model releases.



\### 11. Deployment



\- Browser-based interface.

\- Local network access.

\- Remote access with authentication.

\- Secure API communication.

\- Persistent storage.

\- Separation of frontend and model runtime.



Remote access must not expose management or execution endpoints without authentication and authorisation.



\### 12. Architecture



Research and implement a modular platform comprising:



\- Model runtime.

\- Research controller.

\- Experiment execution service.

\- Independent evaluation service.

\- Dataset and checkpoint registry.

\- Persistent database.

\- Event and activity logging.

\- Dashboard frontend.

\- Chat interface.

\- Authentication and authorisation.



Technology choices remain subject to architecture research.



\### 13. Initial acceptance criteria



The first platform release must allow the owner to:



1\. View model status.

2\. Monitor training activity.

3\. Inspect metrics.

4\. Communicate with the model.

5\. View experiment history.

6\. Inspect model versions.

7\. Review and approve experiment proposals.

8\. Review dataset ingestion requests.

9\. Monitor resource consumption.

10\. Read research journal entries.



The platform must remain useful when the model is offline.

