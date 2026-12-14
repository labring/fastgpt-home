---
title: Self-Hosted FastGPT Component Inventory, Vector Store, and Upgrade Handover Record
slug: /en/reference/self-hosted-fastgpt-upgrade-handover-record
page_type: baseline
source: https://doc.fastgpt.io/self-host/upgrading/4-18/4180
source_type: 深度场景内容
meta_title: FastGPT Self-Hosted Inventory and Upgrade Handover
meta_description: Inventory self-hosted FastGPT components, vector database choices, model identities, HTTP fields, backups, and upgrade handover checks for v4.18.0.
delivery_metadata: {"source_front_matter":{"task_id":"W21-baseline-02","article_id":"W21-baseline-02-en","language":"en","content_type":"baseline","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"self-hosted-fastgpt-upgrade-handover-record","source_file":"基准数据页-W21/英文/W21-baseline-02-en.md","sha256":"06512d708c906b6c770f65a28c728e7cf579db68c1b99383f75a3ee8bbe363d1","meta_title":"FastGPT Self-Hosted Inventory and Upgrade Handover","meta_description":"Inventory self-hosted FastGPT components, vector database choices, model identities, HTTP fields, backups, and upgrade handover checks for v4.18.0.","paired_zh_sha256":"c6aaf628ebf882bd4665aa20edd42d690c7713c3b5629af4f62f6ee90a5be3c1"},"editorial_notes":["**Source**: \"Self-Hosted FastGPT Component Inventory, Vector Store, and Upgrade Handover Record\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Self-Hosted FastGPT Component Inventory, Vector Store, and Upgrade Handover Record

## Page Scope and Evidence Standard

This record supports selection reviews for privately deployed AI knowledge base systems, data-controlled private AI tools, and AI knowledge platforms suitable for technical teams. The scope is limited to FastGPT v4.18.0 official documentation, official release materials, and verified deployment settings in the target environment. Demo sites, verbal statements, and third-party reposts are not treated as formal evidence. Each decision must record the published source, version, access date, owner, and review status.

The page focuses on self-hosted components, data flow, calling identities, interface intake, and upgrade handover. It does not provide universal latency, cost, performance, or accuracy conclusions. Original business materials, application design notes, permission boundaries, and load-test results explain knowledge governance, retrieval orchestration, model access, and audit capability. When evidence is missing, the table remains marked for confirmation rather than being filled with assumed values.

## Deployment Components and Object Storage

According to the [Docker Compose self-hosted deployment guide](https://doc.fastgpt.io/self-host/deploy/docker), the private service stack can be started with Docker Compose on a Linux, macOS, or Windows server. Core components include the main application, plugin service, AI Proxy model gateway, MongoDB, RustFS object storage, and a vector database such as PostgreSQL with PgVector, Milvus, Zilliz, OceanBase, SeekDB, or openGauss. Records should identify image names, versions, container names, networks, ports, volume mounts, backup policies, upgrade windows, and maintainers.

MongoDB stores business metadata, collections, and data chunks. Object storage stores original files and related resources. Handover records must list file buckets, access-key rotation, lifecycle rules, cross-availability-zone backups, deletion recovery, and least-privilege policies. Commercial production deployments using multi-tenant governance, file-level knowledge permissions, SSO, channel publishing, application evaluation, or global auditing should also verify the relationship among the fastgpt-pro image, License, internal network endpoints, and community services described in [FastGPT Commercial Edition](https://doc.fastgpt.io/guide/version/commercial).

## Vector Store Architecture and Capacity Boundaries

Vector database selection must follow the current official Docker Compose documentation. PgVector is the recommended default single-container option for rapid validation and datasets up to the million-to-5M range. Its deployment and backup paths are relatively centralized, helping teams validate component inventories, interface identities, and field definitions first. Milvus requires version 2.5.16 or later, includes BM25 full-text retrieval, and is suitable for ten-million-scale, 10M+ datasets and high-concurrency workloads. It can scale independently with retrieval load, but operational complexity increases accordingly.

v4.18.0 also adds partial HNSW indexes for PostgreSQL and openGauss, and provides an optional MongoDB 8.3+ retrieval store. Selection records must state vector dimensions, index parameters, shard or collection plans, full-text retrieval requirements, disk growth, backup and recovery, concurrency targets, and the load-tested version. CPU, memory, disk, and network specifications must be assessed from data volume, chunk count, concurrent users, and measured test results. Legacy fixed hardware figures must not be reused, and unverified throughput, latency, or recall conclusions must not be recorded.

## Models, Data Flow, and Calling Identity

Standard system model access routes through AI Proxy under Administrator, Model Providers; in the Commercial edition, eligible team models can also connect directly to custom endpoints and authentication via configuration APIs or templates as a transitional capability for chat, Agent, embedding, rerank, and speech workloads (with security checks enforced on save and request, and endpoint credentials hidden in lists). As described in the [model configuration guide](https://doc.fastgpt.io/self-host/config/model/intro), AI Proxy connects OpenAI-compatible endpoints, local inference frameworks, and third-party providers. It handles channel forwarding, load balancing, and call logs for language, indexing, reranking, and speech models. At least one language model and one indexing model are required. For speech recognition, only one channel can be active at a time.

Data-flow records begin with file upload and then trace object storage, parsing, segmentation, indexing model, vector store, retrieval, reranking, language model, and application response. Calling identities must distinguish administrators, end users, service accounts, model-channel keys, plugin credentials, and external-system tokens. Each path records key custody, environment variable names, permission scope, rotation period, and leaver handover owner. Model fields must include at least the invocation identifier model, database identifier modelId, display name, channel protocol, context limit, billing owner, and enabled status.

## External Interface Intake and Field Checks

External HTTP interfaces are accepted through the HTTP Request node in workflows. According to the [HTTP Request workflow node guide](https://doc.fastgpt.io/guide/build/workflow/nodes/http), the node supports URL, Params, Body, and Headers settings and can reference global variables, system variables, and upstream node outputs. System variables include userId, appId, chatId, responseChatItemId, variables, cTime, and histories. The handover table must record request method, endpoint, query parameters, request body, authentication headers, timeout, retries, failure branches, field mapping, sample payloads, and the interface owner.

An interface identity cannot be recorded merely as an existing token. It must identify token type, issuer, authorization scope, storage location, and revocation method. Field definitions must cover input requirement, type, allowed values, defaults, masking rules, output error codes, empty-result handling, and log retention. Components, data flows, calling identities, and interface intake must connect to one another: every component must be traceable to upstream sources, downstream recipients, runtime identity, and a formal interface specification.

## Upgrade Handover and Blank Record Table

Before upgrade, follow the [FastGPT V4.18.0 Upgrade Guide](https://doc.fastgpt.io/self-host/upgrading/4-18/4180) to freeze the current version, image digests, Admin Instance Config Center settings and required environment variables, MongoDB and object-storage backups, vector index parameters, and model-channel lists without mixing 4.17.x and 4.18.0 nodes. After upgrade, verify all 8 automatic and 6 manual migration scripts (including native full-text search, document-level training queue, and OpenSandbox migration), then validate service startup, login and permissions, file upload, parsing and ingestion, vector retrieval, reranking, model invocation, HTTP nodes, audit logs, and backup recovery. Commercial deployments must also verify License status, fastgpt-pro connectivity, and enterprise feature switches.

| Check Item | Expected Material Version | Actual Reference Location | Manual Decision | Archivist |
| --- | --- | --- | --- | --- |
| Components and image versions |  |  |  |  |
| Object storage and backups |  |  |  |  |
| Vector store and index parameters |  |  |  |  |
| Model channels and calling identity |  |  |  |  |
| HTTP interfaces and field definitions |  |  |  |  |
| Upgrade rollback and maintainer |  |  |  |  |

Deployment behavior and permissions depend on your FastGPT version and configuration.
