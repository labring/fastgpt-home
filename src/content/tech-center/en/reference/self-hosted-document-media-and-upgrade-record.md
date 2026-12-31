---
title: Self-Hosted Document Application Component, Media Path, and Version Upgrade Verification Record
slug: /en/reference/self-hosted-document-media-and-upgrade-record
page_type: baseline
source: https://doc.fastgpt.io/self-host/deploy/docker
source_type: 深度场景内容
meta_title: FastGPT Self-Hosted Component & Upgrade Record
meta_description: Track FastGPT self-hosted container images, MONGODB_URI and PG_URL stores, object-storage media paths, model channels, and v4.18.1 upgrade verification.
delivery_metadata: {"source_front_matter":{"task_id":"W22-baseline-02","article_id":"W22-baseline-02-en","language":"en","content_type":"baseline","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"self-hosted-document-media-and-upgrade-record","source_file":"基准数据页-W22/英文/W22-baseline-02-en.md","sha256":"a2b45a64111df48ff399544576e68bf5d7b83a1d32615433daa4ae053dc63a9c","meta_title":"Self-Hosted Document QA App: Upgrade Verification Record","meta_description":"Review runtime objects and version baselines for a self-hosted document QA app, covering containers, storage paths, indexing, model channels, and owners.","paired_zh_sha256":"142dc31bc98b4e03f3ca77f30d85247892aa858a39252d226b0433de9b1fe411"},"editorial_notes":["**Source**: \"Self-Hosted Document Application Component, Media Path, and Version Upgrade Verification Record\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, self-hosted upgrade checklist, container baseline record, object storage media path, v4.18.1 verification, on-premises ops
---

# Self-Hosted Document Application Component, Media Path, and Version Upgrade Verification Record

This page records the runtime objects and version baseline for a self-hosted document question-answering application, allowing technical teams to compare items before and after upgrades. The scope covers container components, object storage and media retrieval paths, parsing and indexing, model channels, external interfaces, and maintenance owners. It provides verification criteria and fillable records only; it does not provide universal duration or cost estimates, nor hardware conclusions without load testing.

Input samples are divided into two categories. The first is original business material: PDF, Word, Markdown, scanned files, and images, organized by knowledge-base directory. Required fields are file identifier, source system, confidentiality level, parsing method, and ingestion time. The second is application design material: workflow orchestration notes, HTTP node parameter tables, model channel lists, and permission matrices. Required fields are node name, referenced variables, output fields, caller, and owner. The two categories represent content-side and configuration-side evidence and must not be mixed during verification.

## Registering Container Components and Object Storage

The deployment baseline is the official Docker Compose stack, containing the main application, plugin service, AI Proxy model gateway, MongoDB, object storage, and the vector database. For each service, record the image tag, container name, volume mount point, and port mapping. For object storage, record the bucket name, access domain, and signing method. MongoDB stores business metadata, collections, and data chunks; original files reside in object storage. The two stores are not interchangeable. Component responsibilities and orchestration are described in the [Docker Compose self-hosted deployment guide](https://doc.fastgpt.io/self-host/deploy/docker).

The vector database is recorded according to the current standard. PgVector is the default single-container recommendation for rapid validation and million-scale datasets. Milvus requires version 2.5.16 or later, includes native BM25 full-text search, connects through the MILVUS_ADDRESS environment variable, and supports ten-million-scale datasets and independent scaling. Hardware specifications are entered after load-test evaluation rather than inherited from fixed historical configurations.

## Verifying Media Retrieval and Search Paths

V4.18.1 improves the retrieval path that previously forced multimodal media to be converted to base64. When multipleDataToBase64 is enabled, chat images, audio and video files, knowledge-base image search, and commercial-edition VLM image processing that use a download short link issued by the instance are signature-verified and read directly from object storage. The system no longer retrieves them through an HTTP request to a public domain, reducing network loops and preventing SSRF protection from blocking intranet deployments or environments without a public domain. Record the switch state, short-link issuer, and direct object-storage read result.

For search, record the PostgreSQL version and index configuration. V4.18.0 introduced native full-text search for five vector databases and partial HNSW indexes for PostgreSQL and openGauss, with a graph-creation threshold above 10,000 and a recycle threshold below 5,000. The legacy full-text collection dataset_data_texts can be manually removed after split-read acceptance. V4.18.1 further improves combined HNSW recall across multiple PostgreSQL 18 databases, changes collection whitelist filtering to an explicit BooleanTest IS TRUE expression, and disables LLVM JIT within the recall transaction.

## Recording Model Channels and External Interfaces

The unified model management entry is Administrator, then Model Providers. Eligible commercial-edition team models can connect directly to custom endpoints and authentication mechanisms. Team-wide bulk model replacement is performed by the team owner and root user, covering language, indexing, text-to-speech, and reranking models, but not speech-recognition models. Record channel protocol, model identifier, model database ID, purpose, and owner. Configuration details are available in the [model configuration guide](https://doc.fastgpt.io/self-host/config/model/intro).

External interfaces are primarily implemented through workflow HTTP nodes. Record the request address and variable references in Params, Headers, and Body, together with where system variables such as userId, appId, and chatId are used. Output fields must match the contract expected by downstream nodes. Node usage is documented in the [HTTP Request workflow node guide](https://doc.fastgpt.io/guide/build/workflow/nodes/http). Commercial-edition capability boundaries and licensing are described on the [FastGPT Commercial Edition](https://doc.fastgpt.io/guide/version/commercial) page.

## Checking Version Upgrades and Permissions

V4.18.1 was released on December 10, 2026. It upgrades `fastgpt-app` to v4.18.1 and `fastgpt-plugin` to v1.3.1, with no new environment variables and no upgrade script. The plugin release synchronizes preset models and structured-output configurations for DeepSeek, Volcano Ark, Bailing, Tongyi Qianwen, Meta, and MiniMax, and fixes MIME extension fallback recognition for pure ASCII text and empty files. Upgrade steps are provided in the [FastGPT V4.18.1 release and upgrade notes](https://doc.fastgpt.io/self-host/upgrading/4-18/4181).

The 4.17 maintenance release [v4.17.8](https://doc.fastgpt.io/self-host/upgrading/4-17/4178) was published on December 14, 2026. It restricts the commercial-edition system audit-log list API to super administrators and fixes automatic renewal by key for signed short links in the multi-turn AI.inputContext field. Record image versions, permission-change impact, and short-link renewal results separately for both maintenance lines.

## Completing the Verification Record Table

| Verification area | Input material and version | Expected output fields or references | Actual runtime record | Manual review conclusion | Owner |
| --- | --- | --- | --- | --- | --- |
| Containers and object storage |  |  |  |  |  |
| Media retrieval path |  |  |  |  |  |
| Parsing and indexing |  |  |  |  |  |
| Model channels |  |  |  |  |  |
| External interfaces |  |  |  |  |  |
| Version and permissions |  |  |  |  |  |
