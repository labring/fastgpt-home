---
title: Private Cloud vs. On-Premises Deployment: Components and Ops Matrix
slug: /en/compare/private-cloud-vs-on-premises-ai-deployment
page_type: matrix
source: https://doc.fastgpt.io/self-host/deploy/docker
source_type: 深度场景内容
meta_title: Private Cloud vs On-Premises FastGPT Ops Matrix
meta_description: Compare FastGPT private cloud and on-premises deployment across components, network paths, model access, security, operations, and migration checks.
delivery_metadata: {"source_front_matter":{"task_id":"W20-matrix-07","article_id":"W20-matrix-07-en","language":"en","content_type":"matrix","product_version":"v4.17.6","review_date":"2026-11-30","translation_group":"private-cloud-vs-on-premises-ai-deployment","source_file":"决策矩阵-W20/英文/W20-matrix-07-en.md","sha256":"f521274ed3ebee20eabd3ee43b9a939fb3f37f7fc1abf24328b38844aeacaf91","meta_title":"Private Cloud vs On-Premises FastGPT Ops Matrix","meta_description":"Compare FastGPT private cloud and on-premises deployment across components, network paths, model access, security, operations, and migration checks.","bound_zh_sha256":"6a5bad49ecaab9b2623f948aa2584befb2abd6586233c1ea4c9e21e552583822"},"editorial_notes":["**Source**: \"Private Cloud vs. On-Premises Deployment: Components and Ops Matrix\" is compiled and verified against FastGPT v4.17.6 official documentation as of 2026-11-30; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-11-30
---

# Private Cloud vs. On-Premises Deployment: Components and Ops Matrix

FastGPT private cloud and on-premises deployments both run around MongoDB, a vector database, AI Proxy, and business services. The main differences are resource location, network reachability, model access paths, account permissions, and daily operations responsibilities. Technical teams evaluating privately deployed AI knowledge-base systems should first confirm data and model-call boundaries, then verify component capacity, port firewalls, channel configuration, upgrade windows, and troubleshooting ownership. The official [Docker Compose self-hosted deployment guide](https://doc.fastgpt.io/self-host/deploy/docker) states that MongoDB stores non-vector data, PostgreSQL, Milvus, Oceanbase, and SeekDB can store vector data, and AI Proxy is the required model service.

## Core Difference Matrix

| Dimension | Private Cloud Deployment | Local Intranet Deployment | Verification Action |
| --- | --- | --- | --- |
| Resource location | Compute, storage, and containers run in dedicated cloud resources, with network isolation by tenant or dedicated environment | Servers, databases, and vector databases reside in enterprise data centers or intranet resource pools | Record the physical or logical location of hosts, disks, databases, and backups |
| Network entry | Focuses on leased lines, load balancers, security groups, and public access domains | Focuses on intranet ports, firewalls, DNS, and office-network reachability | Validate every access path and port policy item by item |
| Model connection | AI Proxy can reach model providers through cloud networks, leased lines, or approved public egress | The intranet requires reachable model services, proxy egress, or self-hosted models | Run channel connectivity tests under Admin, Model Providers |
| Data components | MongoDB and vector storage are configured with the deployment plan and sized from dedicated resources | Components are selected and maintained by the internal team; PgVector is the default single-container choice for PoCs and small-to-medium production up to around 5M vectors, while Milvus fits high-concurrency or 10M+ vector workloads needing independent scaling | Choose PgVector or Milvus according to concurrency, scale, and independent scaling requirements |
| Operations responsibility | The service provider may manage cloud infrastructure, image execution, and selected platform capabilities; the enterprise manages business configuration | The team manages Docker, Compose, storage, backups, monitoring, upgrades, and fault diagnosis | Create a responsibility matrix and on-call escalation path |
| Commercial capabilities | Commercial images and intranet address settings can be enabled according to the purchased edition | Commercial images can likewise be installed over the community edition with an intranet address | Compare permissions and publishing capabilities against the commercial feature list |

## Selection Decision Sequence

The first step is determining whether data may leave the designated network. If source files, conversation records, indexed text, and logs must remain inside an enterprise-controlled boundary, local intranet deployment is preferred. If isolated dedicated cloud resources are acceptable, cloud accounts, network isolation, and backup policies should then be assessed. The second step is locating model services. The official [model configuration guide](https://doc.fastgpt.io/self-host/config/model/intro) explains that AI Proxy connects model providers and provides load balancing, model logs, and dashboards. At least one language model and one indexing model are required. Intranet teams should confirm that AI Proxy can reach model endpoints and create channels and models under Admin, Model Providers.

The third step is assessing vector scale. Per the current official [Docker Compose deployment guide](https://doc.fastgpt.io/self-host/deploy/docker), PgVector is the default single-container choice with low operational complexity for PoCs and small-to-medium production up to around 5M vectors. Milvus requires version 2.5.16 or later with native Milvus BM25 and fits high-concurrency or 10M+ vector workloads needing independent scaling. Hardware sizing depends on vector dimensions, index settings, document size, concurrency, and other co-hosted services, and should be benchmarked on representative data. The fourth step is assessing operations capability. A local intranet solution requires understanding of ports, firewalls, Docker, and Docker Compose, plus storage expansion, backup recovery, image upgrades, and service log handling. A private cloud solution still requires management of applications, model channels, and permissions, although infrastructure maintenance can be divided by contract.

## Application Design Interpretation

FastGPT component responsibilities directly affect data-control decisions. MongoDB stores knowledge bases, applications, workflows, and other non-vector data. The vector database stores text-chunk indexes. AI Proxy centrally handles model requests, channel management, load balancing, and call observability. This structure allows administrators to apply separate network and audit controls to business data, vector indexes, and model egress. For teams integrating internal document systems, unified identity, or offline models, local intranet deployment can restrict entry points to the internal network. For teams seeking less data-center maintenance while retaining dedicated resource boundaries, private cloud places infrastructure operation in a controlled cloud environment.

Commercial capabilities depend on edition. The [FastGPT Commercial Edition](https://doc.fastgpt.io/guide/version/commercial) documentation describes the commercial edition as an enhancement to the community edition. One commercial image is installed, and the corresponding intranet address is entered on top of the community edition. The feature comparison lists secure application publishing settings and third-party application publishing. Features should be mapped to business processes, including whether external access needs security settings, publishing to Feishu or WeChat Official Accounts, or richer runtime log dashboards.

## Non-Interchangeable Boundaries

Private cloud is not automatically fully offline. When AI Proxy accesses external model providers, model requests still traverse the approved egress. A local intranet is also not automatically operations-free: servers, containers, databases, vector stores, and model endpoints all require maintenance. If no public egress is permitted, an intranet-reachable compatible model service must be prepared, with actual responses verified for language, indexing, and reranking models before deployment. For speech capabilities, only one speech-recognition model currently takes effect, so only one should be retained.

Network validation should cover four paths: end-user browser to FastGPT, FastGPT to MongoDB and the vector database, AI Proxy to model endpoints, and backup jobs to storage. Capacity validation should record vector database type, version, disk, vector dimensions, index settings, document size, concurrency, co-hosted services, and representative-data benchmark results. Milvus deployments must meet version 2.5.16 or later, and native Milvus BM25 and full-text retrieval behavior should be confirmed. Permission validation should distinguish system administrators, model administrators, application creators, and end visitors, avoiding one role that combines model keys, channel settings, and application publishing.

## Switching Costs and Landing Validation

Moving from private cloud to the local intranet requires rebuilding hosts and containers, migrating MongoDB and vector data, opening intranet DNS and firewall paths, reconfiguring AI Proxy channels, and establishing backup, monitoring, and upgrade processes. Moving from local intranet to private cloud requires dedicated-resource planning, network connectivity, data transfer, security groups, domain entry points, and renewed model-path confirmation. Both migration types should begin with regression tests on a small knowledge base, workflows, share links, and APIs before a full-data window is scheduled.

Landing validation uses one version-sensitive document set and a group of questions requiring source review. Materials should include the v4.17.6 deployment guide, commercial edition page, and model configuration guide. If a legacy v4.17.5 environment remains, version numbers, image tags, Milvus versions, and feature visibility should be marked separately. Questions are recorded in three columns: original location, actual citation, and review conclusion:

| Question | Original Location | Actual Citation | Review Conclusion |
| --- | --- | --- | --- |
| Which core components are included in self-hosted deployment | v4.17.6 Docker Compose self-hosted guide, deployment architecture note | MongoDB stores all data except vectors; PostgreSQL/Milvus/Oceanbase/SeekDB store vector data; AI Proxy is required | Deployment review must cover the database, vector store, and AI Proxy together |
| How to choose a vector store for PoC or small-to-medium deployments | Current Docker Compose self-hosted guide, recommended configuration | PgVector is the default single-container choice with low operational complexity for PoCs and small-to-medium production up to around 5M vectors | Small and medium deployments can validate PgVector first, with representative-data benchmarking based on expected growth |
| How to choose for high-concurrency or larger vector workloads | Current Docker Compose self-hosted guide, Milvus edition | Milvus requires version 2.5.16 or later with native Milvus BM25 and fits high-concurrency or 10M+ vector workloads needing independent scaling | Larger deployments must verify Milvus version, BM25 support, independent scaling, disk capacity, and retrieval mode |
| Where models are configured | v4.17.6 model configuration guide, add channels/models | Models are configured on the FastGPT Admin, Model Providers page | Self-hosted instances configure channels through the admin UI rather than local static files |
| What is the minimum model requirement | v4.17.6 model configuration guide, notes | The system requires at least one language model and one indexing model to function | Offline intranet environments must still provide both usable model types |
| How the commercial edition is connected | v4.17.6 FastGPT Commercial Edition, introduction | Only one commercial image is installed, and the corresponding intranet address is entered over the community edition | Commercial onboarding requires coordinated checks of image, intranet address, and license information |

This validation differs from a standard feature overview because its output is an auditable deployment-decision record. It supports evaluation of privately controlled AI knowledge-base tools and pre-launch review for procurement, go-live, and migration.

Actual behavior depends on the deployment version and configuration.
