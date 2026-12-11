---
title: Private Deployment Components, Vector Store Selection, and Model Provider Hub
slug: /en/guide/private-deployment-vector-stores-model-providers
page_type: hub
source: https://doc.fastgpt.io/self-host/deploy/docker
source_type: 深度场景内容
meta_title: FastGPT Private Deployment and Vector Store Guide
meta_description: Learn FastGPT private deployment boundaries, PgVector or Milvus selection, model provider setup, dataset search, HTTP integration, and acceptance records.
delivery_metadata: {"source_front_matter":{"task_id":"W21-hub-05","article_id":"W21-hub-05-en","language":"en","content_type":"hub","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"private-deployment-vector-stores-model-providers","source_file":"聚合导航-W21/英文/W21-hub-05-en.md","sha256":"56080ffe1a8270ee60251c71913d8c8a09ca4a7e0d0e4f1ea2da911ca9ec9074","meta_title":"FastGPT Private Deployment and Vector Store Guide","meta_description":"Learn FastGPT private deployment boundaries, PgVector or Milvus selection, model provider setup, dataset search, HTTP integration, and acceptance records.","paired_zh_sha256":"966c2c229f4ad545c8f3de6b5d302242ade1bb6f28a86ceab7275721bcfa3bf5"},"editorial_notes":["**Source**: \"Private Deployment Components, Vector Store Selection, and Model Provider Hub\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Private Deployment Components, Vector Store Selection, and Model Provider Hub

FastGPT is suitable for evaluating private AI knowledge bases and open-source AI customer-service systems where data security and control matter. Before implementation, deployment location, data flow, and component responsibilities should be separated. Traceable records should then cover knowledge-base retrieval, workflow orchestration, and external API calls. According to v4.18.0 documentation, workflows are driven by a graph scheduling engine through incoming-edge dependencies, and links have waiting, active, and skipped states. A dataset search node can use only knowledge bases associated with the same vector model. An HTTP node can reference system variables and upstream outputs in the address, headers, parameters, and body. Model access in a private environment is configured through Admin and Model Providers. Current capacity guidance identifies PgVector as the default single-container option for million-scale, roughly 5M datasets, while Milvus 2.5.16 or later supports ten-million-scale, 10M-plus scenarios. Hardware sizing should be based on load testing.

## 1. Define Deployment Boundaries and Component Responsibilities

This section applies when technical teams compare AI knowledge-base systems that support private deployment and must explain boundaries to security, operations, and business stakeholders. Preparation covers servers and container platforms, database and vector-store planning, object storage or local-file strategy, internal domains, outbound access policy, and the location of model services. The key check is a responsibility table for application services, relational databases, vector stores, file storage, model services, and reverse proxies. The table should identify internal components and requests that must reach external model APIs. It should retain component names, versions, network zones, data write locations, and owners. Workflow execution responsibilities can follow the official explanation of graph scheduling, node dependencies, and skip propagation, rather than treating retrieval, generation, and API invocation as one step.

Reference: [Workflow Core Mechanics and Scheduling Principles](https://doc.fastgpt.io/guide/build/workflow/intro)

## 2. Select a Vector Store by Data Scale

This section applies when corporate policies, product manuals, support tickets, and other materials keep growing and a capacity decision is needed between PgVector and Milvus. Preparation should include expected document volume, chunk count, vector dimension, concurrent query volume, update frequency, and retrieval-latency targets. The capacity statement should be written into the deployment inventory: the default single-container PgVector profile targets million-scale, roughly 5M data; Milvus must be version 2.5.16 or later when evaluating ten-million-scale, 10M-plus data. Hardware should not be promised from a fixed template; it should be tested with real chunks, indexes, and concurrency samples. The inventory should also record the vector-store endpoint, database tables or collections, index parameters, backup policy, and scale-out triggers.

## 3. Configure Model Providers in the Admin Area

This section applies when a self-hosted environment must connect private models, internal inference services, or commercial model APIs while meeting permissions, quotas, and audit requirements. Preparation includes the model endpoint, protocol, key or token, model name, context length, embedding dimension, available quota, and network connectivity results. The key action is to open Admin, then Model Providers, add or test the relevant provider, and verify chat, embedding, reranking, and speech-related models separately. After a knowledge base is created, its embedding model should be checked because a retrieval node can select only knowledge bases using the same vector model. Connection records should state the calling identity, key storage location, model purpose, quota limit, permitted applications, and failure messages.

## 4. Verify Knowledge-Base Search Nodes and Fields

This section applies to validation of private knowledge-base Q&A, support assistance, and policy lookup, with emphasis on retrieved content, filters, citation output, and empty-result branches. Preparation includes imported and processed business materials, collection tags, test questions, expected matching chunks, and retrieval-account permissions. The key action is to connect the start node, dataset search node, and AI chat node in a workflow, then verify content type, token budget, search mode, similarity threshold, reranking, and query-expansion settings. The official node documentation states that knowledge-base citations are output as an array and the length may be zero. When the array is empty, the flow can continue, and a condition node can route to a follow-up question or fixed response. Records should preserve the knowledge-base ID, vector model, retrieval input, tag filters, returned chunks, source information, and run details.

Reference: [Dataset Search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search)

## 5. Verify External API Identity and Accepted Fields

This section applies when FastGPT is integrated with order, ticket, CRM, identity, or internal support systems and evidence is required for the caller, submitted fields, and accepted request. Preparation includes endpoint, HTTP method, query parameters, headers, body structure, authentication method, field dictionary, test account, and acceptance logs from the target system. The key action is to configure Params, Headers, and Body with an HTTP Request node and use the variable selector to reference system variables or upstream outputs such as userId, appId, chatId, responseChatItemId, variables, cTime, and histories. Connection records should include request time, node name, method, URL, Authorization identity, key fields, response status code, response body, and trace ID. If acceptance fails, workflow run details and target-system logs should both be retained to distinguish field errors, insufficient permissions, and network faults.

Reference: [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http)

## 6. Build a Deployment Inventory and Acceptance Record

This section applies to acceptance of a privately controlled AI knowledge-base tool or a PoC review for an open-source AI customer-service product. Preparation should cover the deployment architecture, component versions, model-provider configuration, vector-store capacity assessment, knowledge-base processing records, exported workflows, API field descriptions, and test-account permissions. The key action is to connect components, data flow, calling identity, and API acceptance into one traceable chain: a user question enters the start node, the retrieval node accesses the designated vector store, the model request carries the identity configured for the provider, and the HTTP node sends system variables and business fields to an external system. Each acceptance case should record input materials, executed nodes, storage and services traversed, credential ownership, output fields, and empty-result or error branches. Operations, security, and business teams can then review deployment location, permission boundaries, and interface responsibilities against the same inventory.

Deployment behavior and permissions depend on your FastGPT version and configuration.
