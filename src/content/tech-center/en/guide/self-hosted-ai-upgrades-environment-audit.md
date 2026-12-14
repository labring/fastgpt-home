---
title: Self-Hosted AI Operations Hub: Version Upgrades, Env Variables, and Audit Logs
slug: /en/guide/self-hosted-ai-upgrades-environment-audit
page_type: hub
source: https://doc.fastgpt.io/self-host/upgrading/4-18/4180
source_type: 深度场景内容
meta_title: Self-Hosted AI Ops: Upgrades, Variables, Audit Logs
meta_description: Guide to FastGPT self-hosted upgrades, environment variables, components, workflow checks, dataset access, HTTP fields, audit trails, and cost reviews.
delivery_metadata: {"source_front_matter":{"task_id":"W21-hub-06","article_id":"W21-hub-06-en","language":"en","content_type":"hub","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"self-hosted-ai-upgrades-environment-audit","source_file":"聚合导航-W21/英文/W21-hub-06-en.md","sha256":"ed9cd6ad14ae0fc93eaaccd2e54940d9333acd34cc512f67e62b03739a2a038e","meta_title":"Self-Hosted AI Ops: Upgrades, Variables, Audit Logs","meta_description":"Guide to FastGPT self-hosted upgrades, environment variables, components, workflow checks, dataset access, HTTP fields, audit trails, and cost reviews.","paired_zh_sha256":"a6532dab213dcc5dc217cb8aaf82d8eae808f9aec4ede28419735123c8f118c9"},"editorial_notes":["**Source**: \"Self-Hosted AI Operations Hub: Version Upgrades, Env Variables, and Audit Logs\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Self-Hosted AI Operations Hub: Version Upgrades, Env Variables, and Audit Logs

FastGPT supports technical teams evaluating privately deployed enterprise content assistants and knowledge-base question-answering applications. Operations should form a closed loop covering official release sources, original business materials, application design, component capacity, calling identities, interface fields, and runtime records. Every decision should retain official release evidence, avoiding permission, model, or upgrade-path changes based only on informal experience.

## Maintainers and Resource Inventory

Applicable scenario: an enterprise plans private deployment of a content assistant and must first identify system administrators, knowledge-base maintainers, application designers, interface owners, and audit reviewers. Preparation covers personnel responsibilities, model-provider accounts, vector-database selection, server capacity, network boundaries, backup policies, and cost categories. Key checks include confirming model permissions and quotas under administrator and model-provider settings, and recording the PgVector or Milvus version, capacity basis, and load-test results. PgVector is normally evaluated as a single container for million-scale (~5M) vectors; Milvus 2.5.16 or later is evaluated for 10M+ vectors and high-concurrency workloads. Hardware requirements remain subject to actual load testing.

## Version Upgrades and Release Evidence

Applicable scenario: upgrading an existing self-hosted deployment, or assessing whether the open-source product can support an enterprise knowledge base. Preparation includes the current version number, images and orchestration files, database changes, environment-variable differences, plugin dependencies, rollback windows, and business announcements. Key checks include reviewing the [FastGPT V4.18.0 Release and Upgrade Guide](https://doc.fastgpt.io/self-host/upgrading/4-18/4180), completing prior 4.17.x migrations without mixed-version running, backing up MongoDB and object storage, verifying Admin Instance Config Center settings alongside all 8 automatic and 6 manual upgrade scripts (including `TMP_MIGRATE_FULL_TEXT=true` dual-write and OpenSandbox migration), and recording upgrade time, operator, change ticket, and validation result. Business value should come from original policies, product manuals, ticket records, or a clear application orchestration design; generic marketing claims should not replace evidence.

## Deployment Component Checklist

Applicable scenario: building integration, production, or migration environments. Preparation should cover web services, API services, databases, vector databases, object storage, sandboxes, model services, domains, certificates, and intranet access policies. Key checks include producing a connection record with component name, version, namespace, port, account owner, data directory, backup interval, and responsible person. Data flows between components should also be recorded, such as browser to application service, application service to database, knowledge base to vector retrieval, workflow to model service, and HTTP node to external business systems.

## Workflow and Data-Flow Validation

Applicable scenario: turning complex document question answering, policy retrieval, approval assistance, or customer-service routing into traceable processes. Preparation includes workflow start fields, user questions, global variables, branch conditions, knowledge-base scope, response templates, and exception branches. Official documentation states that FastGPT workflows use a graph scheduling engine and drive nodes through incoming-edge dependencies; connections have waiting, active, and skipped states. Validation should retain canvas screenshots, node order, branch conditions, concurrent nodes, and skip-propagation records. See [Workflow Core Mechanics and Scheduling Principles](https://doc.fastgpt.io/guide/build/workflow/intro).

## Knowledge-Base Identity and Fields

Applicable scenario: verifying whether private knowledge-base tools can retrieve enterprise materials according to permissions. Preparation includes knowledge-base names, collection tags, chunking status, embedding models, similarity thresholds, reranking switches, query expansion, and citation budgets. Key checks include selecting knowledge bases that use the same embedding model, confirming that materials have completed processing, and inspecting retrieved content types, tag-filter fields, operators, empty-array results, and error details. The calling identity must have the corresponding access permission, and the model service must have available quota. See [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search).

## Interface Intake and Audit Trails

Applicable scenario: connecting a content assistant to internal systems, or troubleshooting interface identity, field mapping, and intake failures. Preparation includes request address, method, Params, Headers, Body, authentication token, field examples, return codes, timeout settings, and interface owner. Key checks include recording calling subject, user identifier, application identifier, session identifier, message identifier, request time, intake status, and error response. The HTTP node can reference system variables such as userId, appId, chatId, responseChatItemId, variables, cTime, and histories, and template variables can be used in URL, Params, Body, and Headers. See [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http).

## Cost and Usage Reviews

Applicable scenario: ongoing management of self-hosted resources and model consumption. Preparation includes token usage, vector-database character scale, storage growth, call volume, active users, failure rate, backup capacity, and manual maintenance hours. Key checks include aggregating costs by application, knowledge base, calling identity, and month, and including empty results, permission denials, model rate limits, interface timeouts, and node failures in reviews. The deliverable should remain distinct from other pages: this page focuses on maintenance organization, version upgrades, environment variables, component lists, interface identity, field descriptions, and audit connection records, helping technical teams move private deployment from demonstrable to verifiable, traceable, and sustainable operation.

Deployment behavior and permissions depend on your FastGPT version and configuration.
