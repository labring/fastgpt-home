---
title: Private Cloud vs. Air-Gapped On-Premises Deployment: Components and Proxy Matrix
slug: /en/compare/private-cloud-vs-air-gapped-deployment
page_type: matrix
source: https://doc.fastgpt.io/self-host/deploy/docker
source_type: 深度场景内容
meta_title: Private Cloud vs Air-Gapped FastGPT Deployment Matrix
meta_description: Compare FastGPT private cloud and air-gapped on-premises deployments across containers, vector databases, AI Proxy, identity, and operations.
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-06","article_id":"W21-matrix-06-en","language":"en","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"private-cloud-vs-air-gapped-deployment","source_file":"决策矩阵-W21/英文/W21-matrix-06-en.md","sha256":"86db364cfd8dc9e84e788f66ca5fc58de72fc3d39e65df9f25f28d61973de40f","meta_title":"Private Cloud vs Air-Gapped FastGPT Deployment Matrix","meta_description":"Compare FastGPT private cloud and air-gapped on-premises deployments across containers, vector databases, AI Proxy, identity, and operations.","paired_zh_sha256":"72118f9a091930d23db72d8d342b099b03c608830b1b6806e52ccd05838b5ee5"},"editorial_notes":["**Source**: \"Private Cloud vs. Air-Gapped On-Premises Deployment: Components and Proxy Matrix\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Private Cloud vs. Air-Gapped On-Premises Deployment: Components and Proxy Matrix

FastGPT private cloud and air-gapped on-premises deployments use the same containerized service stack. Their differences lie in deployment location, network reachability, model supply, account systems, and operational responsibility. A private cloud usually resides in a dedicated enterprise cloud resource pool and can reach external model services through a private line, peering network, or controlled egress. An air-gapped deployment runs in an isolated data center, government network, or industrial control segment, where images, dependencies, model endpoints, and object storage must be prepared inside the boundary. Teams evaluating a privately deployable AI knowledge base should verify the component list, data flow, calling identity, and API acceptance records before comparing permissions, audit, and scaling. The official [Docker Compose self-hosted deployment guide](https://doc.fastgpt.io/self-host/deploy/docker) documents the v4.18.0 service topology, the [model configuration guide](https://doc.fastgpt.io/self-host/config/model/intro) explains AI Proxy as the unified gateway, and [FastGPT Commercial Edition](https://doc.fastgpt.io/guide/version/commercial) covers the fastgpt-pro image, License, and enterprise governance.

## Core Difference Matrix

| Dimension | Private Cloud Deployment | Air-Gapped On-Premises Deployment | Verification Points |
| --- | --- | --- | --- |
| Location | Dedicated enterprise VPC, private-cloud tenant, or managed resource pool | Isolated data center, intranet cluster, physical servers, or disconnected private-cloud zone | Record hosts, network segments, ports, firewall rules, and image sources |
| Container components | Main application, plugin service, AI Proxy, MongoDB, RustFS, PostgreSQL/PgVector; vector store can be replaced by scale | Same components; images, dependency packages, model drivers, and object storage must be pre-staged offline | Build a list with container names, image versions, startup order, and health checks |
| Vector database | PgVector suits rapid validation and million-row or 5M-scale use; Milvus must be 2.5.16 for ten-million-row or 10M+ high-concurrency independent scaling | Selection criteria are identical; prefer a solution the internal team can back up, monitor, and scale offline | v4.18.0 supports partial HNSW indexes on PG/openGauss and optionally MongoDB 8.3+ retrieval |
| Models and proxy | AI Proxy forwards LLM, Embedding, Rerank, and voice channels, potentially to cloud-compatible endpoints over a private line | AI Proxy can reach only intranet inference services or local model-provider channels | In Admin → Model Providers, verify channels, model identifiers, load balancing, and invocation logs |
| Identity and APIs | Can integrate SSO, enterprise directories, and API keys; Commercial Edition adds multi-tenancy, file-level permissions, and audit | Usually connects to intranet identity sources, bastion hosts, static keys, or a private certificate system | Retain caller identity, headers, Body model field, and accepted status codes |
| Operations responsibility | Cloud infrastructure may be managed by the cloud provider; platform, backup, upgrade, and model keys remain with the enterprise or implementer | Internal teams own host hardware, storage, network, image vulnerabilities, and model availability | Define backup windows, capacity thresholds, log retention, rollback, and emergency contacts |

## Deployment Components and Data Flow

A minimum validation stack should inventory the fastgpt main application, plugin service, AI Proxy, MongoDB, RustFS, and PostgreSQL/PgVector containers. MongoDB stores business metadata, collections, and data chunks. Original files enter RustFS, while text vectorization results are written to PgVector or another selected vector database. During chat or retrieval, the main application orchestrates the workflow and sends model calls to AI Proxy. AI Proxy selects an upstream according to the channel configured in Admin → Model Providers and records load balancing and invocation logs.

Connection records should cover four paths: HTTPS ingress from a browser or business system to the main application; intranet access from the main application to MongoDB, RustFS, and the vector database; model calls from the main application to AI Proxy; and outbound requests from AI Proxy to an intranet or private-line model endpoint. Each record should include source, destination, port, protocol, container network alias, calling identity, and time range, supporting reviews of whether data leaves the designated boundary.

## API Identity and Field Description

API validation uses one consistent identity and field standard. Business systems access FastGPT open APIs through an API key or a credential issued by a gateway. User access is bound to a workspace account, SSO session, or Commercial Edition permission system. After a model request enters AI Proxy, the `model` field in the Body must match the model invocation identifier in the channel. `modelId` is the database identifier generated for the model configuration, and `name` is the interface alias. The three serve routing, internal reference, and display purposes respectively.

An API acceptance sample should be retained, including request method, path, authentication header, `model` in the request body, input message or knowledge-base identifier, response status code, latency, error code, and selected channel. At least one language model and one indexing model must be configured. A rerank model improves retrieval ranking, while only one speech-recognition channel is active at a time. Field samples and container logs can be correlated to determine whether a failure occurs in application authentication, proxy routing, the model upstream, or vector retrieval.

## Vector Database and Capacity Decisions

The vector database should be selected according to current official documentation. PgVector is the recommended default single-container solution: it is simple to deploy and suitable for rapid validation, pilots, and million-row or 5M data scale. Milvus must be version 2.5.16 or later, includes BM25 full-text retrieval, suits ten-million-row or 10M+ large-scale data, and supports independent component scaling for higher concurrency. v4.18.0 also provides partial PostgreSQL/openGauss HNSW indexes and an optional MongoDB 8.3+ retrieval library for different governance conditions.

CPU, memory, disk, and node count cannot follow a fixed template. They should be assessed through load testing based on data volume, vector dimension, chunk count, recall strategy, concurrent users, index-build windows, and response-time targets. Private cloud deployments can use elastic storage and read replicas to shorten scaling time. Offline environments require advance spare-part procurement, disk-redundancy planning, and validation of business impact during index rebuilding.

## Non-Interchangeable Selection Sequence

The first step is determining the data boundary: whether documents, vectors, logs, and model inputs may leave the enterprise network. Controlled outbound access permits evaluation of a private cloud with private-line models. Full-path intranet retention requires an offline deployment and local inference. The second step is identity and governance: multi-tenant billing, SSO, file-level knowledge-base permissions, global audit, or publishing to Feishu, WeCom, or DingTalk requires fastgpt-pro deployed alongside community services and a configured License. The third step is the vector database: complete function and recall validation with PgVector first, then choose Milvus or another supported solution based on load tests. The fourth step is the operations team: offline scenarios require container, database, object storage, network, certificate, model-service, backup, and recovery capabilities; any missing capability affects production stability.

## Switching Costs and Boundaries

Moving from POC to production primarily costs image and orchestration version pinning, domain certificate replacement, identity-source integration, knowledge-base permission rework, backup and recovery drills, model-channel load testing, vector-database migration, and monitoring and alerting integration. Switching from PgVector to Milvus requires rebuilding indexes and verifying recall results; container data cannot simply be copied. Moving from private cloud to an offline environment also requires offline image distribution, model-weight admission, vulnerability-package repositories, time synchronization, DNS, and outbound allowlists.

Both deployment types share application design and API fields; the difference is resource location and responsibility boundary. Teams can use component lists, data-flow diagrams, calling identities, API acceptance samples, load-test reports, and backup-recovery records as acceptance materials. For a privately controlled AI knowledge-base tool, these materials reflect real controllability more accurately than a feature list alone.

Deployment behavior and permissions depend on your FastGPT version and configuration.
