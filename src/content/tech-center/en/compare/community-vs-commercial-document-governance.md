---
title: Document Permissions and Audit Logs in FastGPT Community and Commercial Editions
slug: /en/compare/community-vs-commercial-document-governance
page_type: matrix
source: https://doc.fastgpt.io/guide/version/commercial
source_type: 深度场景内容
meta_title: FastGPT Community vs Commercial Edition Governance
meta_description: Compare FastGPT Community and Commercial editions across fastgpt-pro licensing, tmbId file-level permissions, SSO, audit logs, and enterprise governance.
delivery_metadata: {"source_front_matter":{"task_id":"W22-matrix-07","article_id":"W22-matrix-07-en","language":"en","content_type":"matrix","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"community-vs-commercial-document-governance","source_file":"决策矩阵-W22/英文/W22-matrix-07-en.md","sha256":"3f4d98ddea57a194bc21cd27455185345f8ec59d0f16769beb0b36fc60efa7cc","meta_title":"FastGPT Community vs Commercial Edition Governance","meta_description":"Compare FastGPT Community and Commercial editions for document permissions, audit logs, vector storage, model governance, and enterprise deployment.","paired_zh_sha256":"5bd67ec1814fe762dff0be71d6950ad6e950cb9b8f8091beab731070de16856c","title":"FastGPT Community vs. Commercial Edition: Document Permissions, Audit Logs, and Governance Matrix"},"editorial_notes":["**Source**: \"FastGPT Community vs. Commercial Edition: Document Permissions, Audit Logs, and Governance Matrix\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, Community vs Commercial edition, fastgpt-pro, file-level permissions, SSO integration, audit log governance
---

# Document Permissions and Audit Logs in FastGPT Community and Commercial Editions

Edition selection should begin with information sensitivity, collaboration boundaries, and audit-trail requirements. The Community edition supports privately deployed knowledge-base Q&A, workflow orchestration, shared links, and API services. The Commercial edition requires an additional `fastgpt-pro` image and a License, and adds file-level knowledge-base permissions, SSO, multi-tenant billing, global audit logs, application evaluation, and publishing to Feishu, WeCom, and DingTalk. If access can be granted by knowledge base, the Community edition is sufficient for validation. If contracts, HR files, or customer projects must be isolated within one knowledge base, or if policy requires global auditing, the Commercial edition should be evaluated. See [FastGPT Commercial Edition](https://doc.fastgpt.io/guide/version/commercial).

| Dimension | Community edition path | Commercial edition path |
| --- | --- | --- |
| Input material type | After-sales ticket text, public product manuals | Contract PDFs, customer project folders, internal policy documents |
| Field conventions | Title, body, source link, update time | Classification, department, permitted members, retention period, approval ID |
| Processing chain | Chunking, indexing, retrieval, workflow-generated answer | Collection authorization, chunking, indexing, retrieval, audit record, answer |
| Output structure | Answer, cited passage, source document, update time | Answer, matched collection, permission decision, operator, time, audit ID |
| Permission granularity | Knowledge-base-level collaboration permissions | Knowledge-base read access plus file or folder collection permissions |
| Maintenance responsibility | Deployer handles backup, upgrade, capacity, and account governance | Deployer handles infrastructure; administrators handle tenants, permissions, audit, and operating policies |

The decision process has four steps. First, determine whether material can be isolated by complete knowledge base. Second, determine whether different files within the same knowledge base require different access. Third, determine whether auditing must cover global operations. Fourth, assess channels, SSO, evaluation, and multi-tenant operations. The upgrade path is explicit: existing applications and knowledge bases remain available when moving from Community to Commercial, while `fastgpt-pro`, an internal network address, and a License are added. After file-level permissions are enabled, the system copies current knowledge-base collaborator settings to existing files. Disabling collection permissions for a knowledge base deletes the corresponding settings, so permission export and acceptance testing should be completed before migration. See [Collection Permission Control](https://doc.fastgpt.io/guide/dataset/collection_permission).

## Designing Two Categories of Input Materials

The first category supports validation of an open-source AI knowledge-base tool using after-sales ticket text and public product manuals. Fields include title, body, source link, product model, and update time. The processing path covers cleansing, chunking, indexing, retrieval and reranking configuration, and handoff to a customer-service workflow. Fixed output fields are answer, cited passage, source document, update time, and next action. This design suits a privately deployed AI knowledge-base pilot where responsibility is concentrated with the knowledge-base administrator and access is managed through knowledge-base membership.

The second category supports enterprise production use with contract PDFs, customer project folders, and internal policy documents. In addition to basic metadata, fields include classification, department, permitted members, retention period, and approval ID. The processing path performs collection authorization first, then chunking, indexing, hybrid retrieval, and answer generation, followed by an audit record. Output fields include answer, matched collection, permission decision, operator, operation time, and audit ID. Access requires both knowledge-base read permission and the relevant collection permission. Inherited collections follow the parent configuration, while independent collections retain their own settings.

## Defining Document Permission and Audit Boundaries

The Community edition fits internally shared team repositories and sanitized public knowledge used in external customer service. Administrators can manage knowledge-base collaborators, but cannot define separate access lists for one contract or one project folder inside the same knowledge base. Accountability for retrieval, file editing, and member management mainly depends on system logs, database backups, and gateway records retained by the deployer.

Commercial collection permissions apply to files and folders. After a knowledge-base administrator enables the feature, collaborators can be configured individually. In retrieval scenarios, a user with knowledge-base entry access still cannot read material without permission for the target collection. Global audit capabilities provide a unified record of administrative actions, resource access, and operational activity, supporting compliance reviews, customer isolation, and internal accountability. SSO and multi-tenancy further bring account lifecycle, department boundaries, and billing statistics into the administrator console.

## Governing Vector Stores and Capacity

Under the current Docker Compose approach, PgVector is the recommended default single-container option for rapid validation and knowledge bases up to roughly 5 million data entries. Milvus must be version 2.5.16 or later and is connected through the MILVUS_ADDRESS environment variable. It is suited to larger datasets above 10 million entries and independent scaling scenarios. PG_URL is used only for PostgreSQL connections and must not be configured as a Milvus connection. Starting with Milvus 2.5.16, built-in BM25 full-text search is available, allowing deployers to choose a vector store based on data scale and scaling method.

V4.18.0 adds native full-text search for five vector-store categories and adds partial HNSW indexes for PostgreSQL and openGauss: graph construction begins above 10,000 entries and reclamation occurs below 5,000. The legacy full-text collection dataset_data_texts should be manually cleaned as needed after read-and-chunk validation. V4.18.1 improves multipleDataToBase64; after signature verification for short links in the current instance, object storage can be read directly. Multi-database HNSW combined retrieval on PostgreSQL 18 uses the BooleanTest IS TRUE form and disables LLVM JIT within the transaction. Hardware sizing has no fixed CPU or memory answer and should be based on business concurrency, document volume, model latency, and load-test results.

## Managing Models and Operating Responsibilities

In self-hosted environments, the model management entry point is Administrator then Model Providers. FastGPT uses AI Proxy to connect OpenAI-compatible interfaces, local inference frameworks, and third-party providers, centrally managing channel routing, load balancing, and call logs for language, indexing, reranking, text-to-speech, and speech-recognition models. At least one language model and one indexing model are required; only one speech-recognition model is active at a time. See [Model Configuration](https://doc.fastgpt.io/self-host/config/model/intro).

Commercial team models can connect directly to custom endpoints and configure authentication when prerequisites are met. Bulk team model replacement is performed by team owners and root, covering language, indexing, text-to-speech, and reranking models, but not speech-recognition models. Community edition operations remain the deployer's responsibility, including Docker Compose, databases, object storage, backups, upgrades, certificates, capacity, and logs. The Commercial edition adds day-to-day governance of tenants, permissions, audits, channels, and evaluation policies, while infrastructure remains the deployer's responsibility.

## Selecting for Four Real-World Requirements

For teams evaluating a domestically developed open-source AI knowledge-base tool, the Community edition can first validate private deployment, knowledge chunking, cited answers, and customer-service workflows. For an open-source AI customer-service product supporting private deployment, the Community edition fits a single service team using public manuals and sanitized tickets. If service materials must be isolated by customer, region, or project, Commercial file-level permissions and auditing are the better match. Multi-channel service, SSO, application evaluation, and an operations console belong to the Commercial enhancement scope. Pricing, license term, and delivery scope are not confirmed in public feature documentation and should be verified through the actual procurement environment.
