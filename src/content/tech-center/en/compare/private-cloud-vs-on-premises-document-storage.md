---
title: Private Cloud Hosting vs. On-Premises Deployment: Container, Object Storage, and Model Path Matrix
slug: /en/compare/private-cloud-vs-on-premises-document-storage
page_type: matrix
source: https://doc.fastgpt.io/self-host/deploy/docker
source_type: 深度场景内容
meta_title: FastGPT Private Cloud vs On-Premises Deployment Matrix
meta_description: Compare FastGPT private cloud hosting and on-premises deployment across Docker containers, object storage, MONGODB_URI and PG_URL stores, and model paths.
delivery_metadata: {"source_front_matter":{"task_id":"W22-matrix-06","article_id":"W22-matrix-06-en","language":"en","content_type":"matrix","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"private-cloud-vs-on-premises-document-storage","source_file":"决策矩阵-W22/英文/W22-matrix-06-en.md","sha256":"8d9a7d6c3454d00224f3f471bff5089cc56bd586d3b0bc58e12889663b1d0038","meta_title":"Private Cloud vs On-Prem FastGPT Matrix","meta_description":"Compare FastGPT private cloud hosting and on-premises deployment across containers, object storage, vector databases, model routing, and operations.","paired_zh_sha256":"c644d7475d25506cae22abf43afd4deb79a40ac3d59de1b5a669a0e7b841559f"},"editorial_notes":["**Source**: \"Private Cloud Hosting vs. On-Premises Deployment: Container, Object Storage, and Model Path Matrix\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, private cloud vs on-premises, self-hosted Docker, object storage path, MONGODB_URI, enterprise deployment
---

# Private Cloud Hosting vs. On-Premises Deployment: Container, Object Storage, and Model Path Matrix

The selection boundary begins with four decisions: where service components run, which network stores original files, where model requests exit, and who owns daily operations. In private cloud hosting, the provider operates container orchestration, object storage, and upgrades within an isolated dedicated environment. In on-premises deployment, the technical team starts the main application, plugin services, AI Proxy, MongoDB, RustFS, and the vector database on owned Linux servers through Docker Compose, while source materials remain inside the private network. The matrix uses two representative business materials to compare input forms, field conventions, processing paths, and output structures.

| Dimension | Private Cloud Hosting | On-Premises Deployment |
| --- | --- | --- |
| Input material format | Scanned contract PDF and after-sales Q&A spreadsheet uploaded through a dedicated line or console | The same contract PDF and Q&A spreadsheet placed in the internal console or connected to an internal file source |
| Field conventions | Contract records use contract number, customer name, effective date, and renewal reminder; Q&A records use standard question, answer, and applicable product line | The field structure remains identical and is enforced by the team in knowledge bases and data tables |
| Processing path | Hosted containers parse, split, vectorize with an indexing model, rerank, and read from or write to object storage | Owned containers parse content; RustFS stores source files, MongoDB stores metadata and chunks, and the vector database stores embeddings |
| Output structure | Contract renewal reminder section, after-sales standard Q&A section, cited sources, and model invocation records | Both sections are produced with team-defined API fields, while logs remain inside the private network |
| Maintenance responsibility | The provider handles image upgrades, capacity checks, certificates, and backup policies | The team handles Compose orchestration, upgrades, backups, vector database scaling, and load testing |
| Model egress path | Models are accessed through the dedicated network or private line defined in the hosting agreement | Internal AI Proxy forwards requests to an internal inference framework or approved external endpoint |

The decision sequence follows data-egress restrictions, scale, model supply, and operational capability. The first check is whether original contracts and after-sales records may leave the owned network. The next step evaluates total chunks and concurrent retrieval demand. Endpoint and authentication details for language, indexing, and reranking models are then verified. The final assessment determines whether the team can support containers, backups, and version upgrades. The transition to on-premises deployment typically occurs when compliance requires data to remain in-network, internal inference resources already exist, or the vector database requires independent scaling.

## Reviewing Container Components and Deployment Topology

On-premises deployment follows the [Docker Compose self-hosted guide](https://doc.fastgpt.io/self-host/deploy/docker). One orchestration includes the main application, plugin services, the AI Proxy model gateway, MongoDB, RustFS object storage, and a vector database option such as PostgreSQL with pgvector, Milvus, Zilliz, OceanBase, SeekDB, or OpenGauss. MongoDB stores business metadata, collections, and chunks. Object storage such as RustFS stores original files. AI Proxy is a required component that proxies model requests and manages channels. These components also exist in private cloud hosting; the difference is that the provider performs orchestration, monitoring, upgrades, and backups under the hosting agreement, while the enterprise manages knowledge-base content, application workflows, and permissions.

## Mapping Fields and Paths for Two Materials

The contract PDF is unstructured material. Its record fields are contract number, customer name, signing entity, effective date, expiration date, and renewal owner. After the file enters object storage, the parsing service extracts text and page numbers, chunks are written to MongoDB, the indexing model creates vectors, and vectors are written to the vector database. During retrieval, filters are applied to recall relevant chunks, the reranking model adjusts order, and the language model produces renewal reminders and renewal talking points. Results are sent to the contract reminder section with file name and page citations.

The after-sales Q&A spreadsheet is structured material. Its fixed columns are standard question, similar questions, standard answer, applicable product line, update time, and active status. Import validation runs row by row. Standard and similar questions enter the index, standard answers become direct-response candidates, and product line and status become filter fields. The output section contains standard Q&A, matched phrasing, product-line tags, and update time for service agents to review. Both deployment modes use the same fields and processing components; the differences are network location and operational responsibility.

## Selecting Vector Storage and Capacity Approach

PgVector is the default single-container recommendation for rapid validation and workloads around the million-chunk or approximately 5M-chunk range. It is simple to deploy and maintained with PostgreSQL. Milvus requires version 2.5.16 or later, includes BM25 full-text search, connects through the MILVUS_ADDRESS environment variable, and suits larger datasets above 10M chunks plus independent scaling scenarios. PgVector uses PostgreSQL connection parameters, and the two configuration approaches must not be mixed. OceanBase, SeekDB, OpenGauss, and Zilliz can be selected according to the existing architecture. Fixed CPU and memory values are not appropriate; sizing should reflect concurrency, document volume, retrieval latency, and load-test results.

From v4.18.0, five vector databases support native full-text search, while PostgreSQL and openGauss support partial HNSW indexes: graph construction begins above 10,000 records and reclamation occurs below 5,000. The legacy full-text collection dataset_data_texts should be manually cleaned after cut-over read validation. In v4.18.1, multipleDataToBase64 is optimized, and short links in this scenario are signed for direct object-storage reads. PostgreSQL 18 supports cross-database HNSW combined recall, expresses Boolean conditions as BooleanTest IS TRUE, and disables LLVM JIT within the transaction.

## Configuring Model Routing and Access Roles

Models in a self-hosted environment are configured under Administrator and Model Providers. AI Proxy connects OpenAI-compatible APIs, local inference frameworks, and third-party providers, centralizing channel forwarding, load balancing, invocation logs, and usage dashboards. At least one language model and one indexing model are required. Supported model types include language, indexing, reranking, text-to-speech, and speech-to-text; only one speech-to-text model is active at a time. Configuration details are available in the [model configuration guide](https://doc.fastgpt.io/self-host/config/model/intro).

The commercial edition adds the `fastgpt-pro` image and a License to community capabilities, providing multi-tenant governance, SSO, file-level knowledge-base permissions, channel publishing, application evaluation, and auditing. Eligible commercial team models can connect directly to custom endpoints with authentication. Team owners and root users can perform bulk team model replacement across language, indexing, text-to-speech, and reranking models, excluding speech-to-text. Commercial capability boundaries are defined by [FastGPT Commercial Edition](https://doc.fastgpt.io/guide/version/commercial).

## Defining Operations Responsibility and Deliverables

Private cloud hosting deliverables focus on the service catalog: instance region, network isolation method, object-storage bucket policy, model channels, backup window, upgrade schedule, and responsible parties. On-premises delivery documentation should add the server inventory, Compose service inventory, data directories, object-storage volumes, MongoDB backup policy, vector database connection method, AI Proxy channels, and load-test report. Before launching the contract reminder and after-sales Q&A sections, sample contracts and spreadsheets should validate parsing, filtering, hybrid retrieval, reranking, page citations, and permission isolation. Capacity should then be confirmed through realistic concurrency tests.
