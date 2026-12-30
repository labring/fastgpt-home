---
title: FastGPT Simple Chat Apps vs. Deterministic Workflows vs. Hybrid ChatAgent Sub-Apps: Evolution and Rework Matrix
slug: /en/compare/simple-app-vs-workflow-vs-hybrid-chatagent-matrix
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/intro
source_type: 深度场景内容
meta_title: FastGPT Chat Apps vs Workflows vs ChatAgent Sub-Apps
meta_description: Compare FastGPT simple chat apps, deterministic workflows, ChatAgent sub-apps, loop_run, and parallel nodes for reuse, permissions, and upgrades.
delivery_metadata: {"source_front_matter":{"task_id":"W23-matrix-01","article_id":"W23-matrix-01-en","language":"en","content_type":"matrix","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"simple-app-vs-workflow-vs-hybrid-chatagent-matrix","source_file":"决策矩阵-W23/英文/W23-matrix-01-en.md","sha256":"8fcfa2624aaa1d509bd478088c297764a4ab887e60d7eb71fdc8bccd0e3b4e33","meta_title":"FastGPT Chat Apps vs Workflows vs ChatAgent Sub-Apps","meta_description":"Compare FastGPT simple chat apps, deterministic workflows, ChatAgent sub-apps, loop_run, and parallel nodes for reuse, permissions, and upgrades.","paired_zh_sha256":"fb0291c6749486cf567bf8f5dfe07d6d1577315706867ce15dd144ed928ab820","suggested_path":"/compare/simple-app-vs-workflow-vs-hybrid-chatagent-matrix","length":"1347","length_unit":"en_words"},"editorial_notes":["**Source**: \"FastGPT Simple Chat Apps vs. Deterministic Workflows vs. Hybrid ChatAgent Sub-Apps: Evolution and Rework Matrix\" is compiled and verified against FastGPT v4.18.3 official documentation as of 2026-12-21; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, simple chat app vs workflow, ChatAgent sub-app, deterministic workflow, agent architecture matrix, visual workflow
---

# FastGPT Simple Chat Apps vs. Deterministic Workflows vs. Hybrid ChatAgent Sub-Apps: Evolution and Rework Matrix

FastGPT uses a simple chat app for knowledge-base FAQ scenarios: a customer enters an after-sales question, `quoteList` returns matched segments and citations, and the answer can be checked against its source. When order lookup, refund approval, or batch contract extraction is added, the design should move to a workflow or a standalone ChatAgent according to determinism and reuse needs. Single-turn Q&A uses a simple app; branches, HTTP data retrieval, human forms, and approval audit trails use a workflow; open-ended multi-tool reasoning uses a standalone ChatAgent; dependent serial items with memory use `loop_run`; independent field extraction uses parallel nodes.

| FastGPT Mechanism / Parameter | Suitable Conditions | Change Impact | Permission and State Boundary | Maintenance Responsibility |
| --- | --- | --- | --- | --- |
| Simple chat app | Pure knowledge-base FAQ and single-turn retrieval-augmented Q&A requiring fast launch | Local changes to prompts, knowledge bases, and model parameters; one-click conversion to workflow is supported | Lightweight session state; citations exposed through `quoteList`; no cross-system write permission | App owner maintains knowledge and response standards |
| Deterministic workflow | Fixed steps such as order lookup and refund approval requiring conditional branches and audit records | Node-level changes; edge states `waiting`/`active`/`skipped` control propagation | Forms pass through `formInputResult`; choices pass through `selectResult`; HTTP credentials remain controlled inside the node | Workflow owner reviews nodes and rollback plans |
| Standalone ChatAgent as sub-app or tool | Open-ended reasoning and multi-tool selection that must be reused by multiple flows | From v4.18.0, it can be mounted as a workflow sub-app or tool; internal iteration does not require rebuilding the main flow | Independent permission and memory boundary; the main flow consumes only structured output | Agent owner manages tools and system prompts |
| Loop node `loop_run` | Batch items have sequential dependencies and memory must carry across rounds | Changes to the iteration body apply to every round; context passes between successful iterations and interaction checkpoints are retained | Each round has inspectable input and output; failed rounds are interrupted or recorded according to error policy | Workflow owner validates rounds and idempotency |
| Parallel node | Independent field extraction from multiple documents with no sequential dependency | One change to the concurrent body; successful results merge in input order | Concurrency is constrained by both the platform limit and the upstream model RPM quota | Operations and workflow owners jointly control quotas |

The decision order is fixed: first determine whether the use case is pure FAQ; then determine whether steps can be drawn in advance as a deterministic graph; then identify a reusable open-ended reasoning unit; finally distinguish dependencies among batch items. This order prevents premature Agent adoption and avoids forcing complex approvals into a simple app.

## Starting with a Simple Chat App and Converting It

The simple chat app is designed for knowledge-base Q&A. Configuration centers on model parameters, system prompts, and knowledge retrieval. After a question is submitted, the app performs retrieval and generation; citations in the answer can be verified through `quoteList` against specific knowledge segments. This pattern fits after-sales policies, product specifications, and operating procedures where standards are stable, launch time is short, and operations staff can maintain knowledge items directly.

When FAQ requests begin to require real-time order status or refund decisions, pure knowledge Q&A cannot guarantee current state. FastGPT can convert a simple app to a workflow with one action while retaining prompts, knowledge references, and the chat entry point. After conversion, business nodes are added on the canvas. This is an orchestration upgrade: historical knowledge assets do not need rebuilding, and publishing channels and app identifiers remain continuous.

## Handling Order Lookup and Refund Approval Through Workflows

A workflow runs on a graph scheduling engine and starts from the workflow-start node. The scheduler advances according to incoming-edge dependencies. A node becomes ready when all required incoming edges have completed and at least one edge is `active`; unselected outputs from question classification or conditional nodes are marked `skipped` and cascade downstream. This creates a traceable chain for order lookup, risk review, and refund approval, with every input and output available in run records.

In a typical upgrade, the original knowledge-search node continues to explain policy. A new HTTP Request node queries the order and can reference global variables, system variables, and upstream outputs in URL, Params, Headers, and Body through variable placeholders. System variables include `userId`, `appId`, `chatId`, and `histories`. When an order number or refund reason is missing, a form-input node collects it and the flow reads `formInputResult`; when responsibility must be confirmed from fixed options, a user-choice node provides `selectResult`. The branch then calls a refund API or returns a human-support route. See [Workflow Core Mechanics and Scheduling Principles](https://doc.fastgpt.io/guide/build/workflow/intro) and [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http).

## Reusing a Standalone ChatAgent as a Sub-App

Beyond order lookup and refunds, open-ended tasks may require deciding whether to inspect an order, invoice, shipment, or escalation path based on a user description. Fixed branches expand as rules accumulate. Tool selection and reasoning can instead be encapsulated in a standalone ChatAgent. Starting in v4.18.0, a standalone ChatAgent can be reused directly as a workflow sub-app or tool without rebuilding the main flow; version context is available in the [V4.18.0 Release Notes & Upgrade Guide](https://doc.fastgpt.io/self-host/upgrading/4-18/4180).

A hybrid design should keep boundaries clear: the workflow owns deterministic retrieval, approval conditions, forms, and auditability; the ChatAgent owns intent clarification, tool selection, and unstructured-material understanding. The main flow passes explicit context and a target structure to the sub-app, receives a structured conclusion, and continues through downstream decisions. Prompt or tool changes inside the sub-app should preserve the caller contract. If multiple flows share the sub-app, one Agent owner should review changes so tool-permission edits do not affect other callers.

## Processing Batch Contract Extraction with Loops and Parallel Nodes

Batch contract extraction begins by separating item relationships. If field extraction for each contract is independent, such as parties, amount, signing date, and renewal date, a parallel node runs the same extraction logic concurrently and merges successful results in input order, preserving alignment with the original file list. If memory must pass between successful iterations, such as extracting a contract list and then using entity relationships from the prior contract to supplement related clauses, use `loop_run`. The loop body retains interaction checkpoints, allowing each round's input, output, and intermediate decision to be inspected when locating a single-item exception.

Concurrency scale should not be based only on document count. Parallel execution is constrained by the platform concurrency limit and the upstream model RPM quota; exceeding either can produce queueing, rate limiting, or failures. HTTP retrieval is also limited by target-system throughput and authentication policy. Engineering rollout should first validate field accuracy and retry behavior on a small batch, then increase concurrency within quota, while retaining source-text location checks for key fields such as amounts and dates. Loop tasks must make each round idempotent to prevent duplicate writes during retries.

## Reusing Nodes and Following a Controlled Upgrade Checklist

When moving from single-turn FAQ to order lookup and approval, the knowledge-search node, service-language standards in the system prompt, and citation-display logic can be reused. New components include the order-query HTTP node, conditional logic, the `formInputResult` form, and the refund write API. The original start node and chat output remain unchanged, so the front end can support a more complex flow without modification. In the batch stage, a single-contract extraction node can be reused as the parallel body; dependent synthesis belongs in `loop_run`; open-ended material judgment can call a standalone ChatAgent.

Four checks are required before release: node output field names and types, avoiding treatment of `selectResult` as free text; HTTP authentication headers, timeouts, and error branches; sub-app tool permissions and minimum-necessary data transfer from the main flow; and concurrency limits, model RPM, and target-system capacity. After these checks, release in stages for FAQ, lookup, approval, and batch extraction, retaining run samples and rollback orchestration at each stage so knowledge assets, deterministic processes, and Agent capabilities evolve independently.
