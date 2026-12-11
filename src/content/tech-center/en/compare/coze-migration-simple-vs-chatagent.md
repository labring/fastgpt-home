---
title: Simple vs. ChatAgent Selection Matrix for Workflow and Bot Migration in FastGPT
slug: /en/compare/coze-migration-simple-vs-chatagent
page_type: matrix
source: https://doc.fastgpt.io/developers/coze-migration
source_type: 深度场景内容
meta_title: FastGPT Simple vs ChatAgent Migration Selection Matrix
meta_description: Compare FastGPT simple and ChatAgent apps, four directory trees, migration paths, workflow validation, scope boundaries, and operational acceptance checks.
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-01","article_id":"W21-matrix-01-en","language":"en","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-migration-simple-vs-chatagent","source_file":"决策矩阵-W21/英文/W21-matrix-01-en.md","sha256":"bcd18fe707ee3239c2f37913959bc4e12844b2d31e4a31e45a3bf8544a643529","meta_title":"FastGPT Simple vs ChatAgent Migration Selection Matrix","meta_description":"Compare FastGPT simple and ChatAgent apps, four directory trees, migration paths, workflow validation, scope boundaries, and operational acceptance checks.","paired_zh_sha256":"4f0d21a41d56a4101b7bcc2cc975851307c8cd567850a2712eb9b920cb3c33bd"},"editorial_notes":["**Source**: \"Simple vs. ChatAgent Selection Matrix for Workflow and Bot Migration in FastGPT\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Simple vs. ChatAgent Selection Matrix for Workflow and Bot Migration in FastGPT

Default to a `simple` app when migrating a Coze Bot. It supports global variables, dataset retrieval, and MCP, HTTP, or workflow tools. Choose `chatAgent` when the app requires Agent Skills, a VM sandbox, or autonomous planning. [FastGPT’s Coze migration guide](https://doc.fastgpt.io/developers/coze-migration) applies to FastGPT China Cloud (`cloud.fastgpt.cn`). Volcano Engine’s legacy plan retires on 2026-12-31, and currently sold enterprise plans retain the existing-customer renewal window. Schedule the migration based on the workspace’s plan.

| Dimension | Simple app | ChatAgent app | Selection record |
|---|---|---|---|
| Task objective | Knowledge answers, fixed workflows, and explicitly triggered tool calls | Autonomous planning, multistep Skills, and sandbox tasks | Check which runtime capabilities the task needs |
| Variable capability | Supports global variables for tenant, department, and session parameters across the flow | Does not support global variables; state passes through skills, tools, and context | Prefer simple when unified parameters are required |
| Extension capability | Dataset retrieval and MCP, HTTP, or workflow tools | Agent Skills and a VM sandbox | Inventory the assets and their runtime requirements |
| Directory ownership | Relates datasets, workflows, and app publication objects | Relates tools, skills, Agents, and version objects | Maintain four separate trees; never mix assets |
| Migration path | WorkBuddy uses four steps to read the canvas and rebuild the base flow | @fastgpt/cli uses eight phases to parse assets, create objects, connect nodes, and validate | Select the entry point by asset complexity |
| Validation focus | Retrieval fields, citation arrays, empty results, branch state | Caller identity, tool inputs, sandbox permissions, receipt fields | Preserve component and interface connection records |

## Determine the Task Before Selecting the App

The first decision is whether the task only needs knowledge-based answers. Employee assistants, travel-policy lookup, product Q&A, and open-source AI knowledge-base selection research all take business material as their main input and produce natural-language answers with citations. Such tasks should preserve source documents, chunks, indexes, search terms, similarity thresholds, reranking strategy, and quoted snippets; their reliability comes from a reviewable knowledge-processing chain. As described in [Dataset search Workflow Node | FastGPT](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search), dataset citations are returned as an array, which may have zero length while the workflow continues, so an empty result can route to a clarifying question or a fixed reply.

For actions like looking up an order or creating a ticket, document tool responsibilities, input schema, caller identity, failure receipts, and audit fields. A `simple` app can invoke tools under explicit conditions. Use `chatAgent` when the task also requires autonomous planning, Agent Skills, or VM sandbox execution.

## Build Order for the Four Directory Trees

FastGPT separates assets into four independent directory trees: dataset, toolFolder, skill, and Agent. Resources mixed together in a Coze space must be split and registered after migration because downstream nodes reference the actual upstream 24-character ObjectId and versionId. The formal order is: create datasets and collections, then tools, then skills, and finally Agents and app publication relationships; afterward, backfill references, edges, version numbers, and publication channels. Reversing the order causes dangling references, missing versions, or invisible permissions during debugging.

The dataset tree records collections, documents, chunks, embedding models, tags, and processing status. The tool tree records API tool names, addresses, authentication methods, HTTP methods, inputs, and outputs. The skill tree records .zip Skills, documentation, dependencies, and sandbox constraints. The Agent tree records models, prompts, tool bindings, skill bindings, and versions. Together, the four-tree inventory forms the migration acceptance baseline and addresses observability and permission-boundary concerns commonly raised in RAG platform comparisons.

## Non-Interchangeable Points Between Simple and ChatAgent

Simple supports global variables and is suitable for passing department, region, employee identity, and dataset scope from the start node to retrieval and reply nodes. ChatAgent supports .zip Skills and sandbox execution, allowing multi-step actions to be packaged as reusable capabilities, but it does not support global variables. If a process strongly depends on unified global parameters and also requires sandbox execution, the boundary must be redesigned: knowledge decisions remain in the workflow, while actions are handled by skills or tools and triggered by ChatAgent through explicit events.

WorkBuddy can use the official migration Skill for assets in an authorized workspace. The staged `@fastgpt/cli` route gives teams individual checks on folders, identifiers, workflow links, dependencies, and published versions. Follow [FastGPT’s Coze migration guide](https://doc.fastgpt.io/developers/coze-migration) and the [FastGPT CLI setup and sign-in guide](https://doc.fastgpt.io/guide/getting-started/cli). Review assets such as proprietary plugins manually.

## Workflow Scheduling and Interface Acceptance Records

[Workflow Core Mechanics and Scheduling Principles | FastGPT](https://doc.fastgpt.io/guide/build/workflow/intro) describes execution through a graph scheduling engine: after the start node begins, the scheduler advances according to incoming-edge dependencies. Edges have waiting, active, and skipped states; branches not selected by a condition produce skip propagation. Acceptance should retain each edge’s runtime state, activation condition, node inputs and outputs, and duration to determine why a knowledge answer was or was not retrieved.

The deployment component list should include at least the FastGPT application service, PostgreSQL or a compatible database, PgVector or Milvus, object storage, model-provider configuration, reverse proxy, and task-execution components. Self-hosted model configuration uses the administrator-to-model-provider path. PgVector capacity should be evaluated through actual load testing; Milvus must be version 2.5.16 or later, and production sizing must likewise be based on pressure tests rather than assumed defaults.

Connection records must cover four fact types. Component records identify service names, versions, addresses, network policies, and dependencies. Data-flow records identify document upload, parsing, chunking, vectorization, retrieval, reranking, replies, and log locations. Identity records identify users, apps, system tokens, tool credentials, dataset permissions, and least-privilege scopes. Interface acceptance records identify HTTP method, endpoint, identity headers, business fields, retrieval fields, array fields, error codes, receipts, and traceId. Dataset search records must also include the selected embedding model, queried content, tag filters, similarity threshold, reranking, query expansion, citation-array length, and empty-result branch.

## Switching Cost and Boundaries

Switching from simple to ChatAgent costs mainly tool contracts, authentication, sandboxing, skill packages, exception rollback, and auditing. Consolidating from ChatAgent to simple costs mainly removal of action permissions, conversion of execution results back into knowledge answers, and reconstruction of global variables and fixed branches. Both directions require fresh smoke testing; a name change alone is insufficient.

Teams building an employee assistant from enterprise material should first complete knowledge Q&A and citation acceptance with simple, then move stable, low-frequency, clearly authorized business actions into ChatAgent incrementally. Plugins, code, variable tables, scheduled tasks, paid resources, or third-party accounts require manual completion of credentials and fields. This migration workflow currently applies to FastGPT China Cloud (cloud.fastgpt.cn), with migration to self-hosted open-source instances on the subsequent official roadmap; FastGPT International (cloud.fastgpt.io) is not currently supported.

Deployment behavior and permissions depend on your FastGPT version and configuration.
