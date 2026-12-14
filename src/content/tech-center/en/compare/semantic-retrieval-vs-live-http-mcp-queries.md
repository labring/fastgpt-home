---
title: Knowledge Retrieval vs. Live HTTP/MCP API Queries: Responsibility Matrix
slug: /en/compare/semantic-retrieval-vs-live-http-mcp-queries
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: Knowledge Retrieval vs Live API Query Matrix
meta_description: Compare FastGPT knowledge retrieval with live HTTP/MCP API queries by data freshness, identity, outputs, setup, errors, and deployment boundaries.
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-05","article_id":"W21-matrix-05-en","language":"en","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"semantic-retrieval-vs-live-http-mcp-queries","source_file":"决策矩阵-W21/英文/W21-matrix-05-en.md","sha256":"aeb718cd4fa5d12c618c723dea3478ae139cdb15cc667e9d4e0e9bc1db240a64","meta_title":"Knowledge Retrieval vs Live API Query Matrix","meta_description":"Compare FastGPT knowledge retrieval with live HTTP/MCP API queries by data freshness, identity, outputs, setup, errors, and deployment boundaries.","paired_zh_sha256":"c89b3c676957002fe8c110b66608e35ac82ee313b74d11f43a04104a0b105a14"},"editorial_notes":["**Source**: \"Knowledge Retrieval vs. Live HTTP/MCP API Queries: Responsibility Matrix\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Knowledge Retrieval vs. Live HTTP/MCP API Queries: Responsibility Matrix

For CRM, database, and internal-system question answering, FastGPT responsibilities should first be determined by data freshness and authoritative source. Knowledge semantic retrieval handles imported, chunked, vectorized historical materials, policies, product descriptions, and static knowledge. Live HTTP/MCP business API queries in a workflow handle current CRM orders, customers, inventory, bills, and permissions. The former answers what documents state or how historical content is interpreted; the latter obtains what a system records at that moment. The released [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) can select one or more knowledge bases using the same vector model and returns a citation array. The [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http) sends requests using endpoint, Params, Headers, and Body, and can reference global variables, system variables, and upstream outputs.

## Decision Matrix

| Dimension | Knowledge Semantic Retrieval | Live Workflow HTTP/MCP API Query |
| --- | --- | --- |
| Data object | Imported and processed documents, policies, product materials, historical Q&A sources | Current customer, order, inventory, billing, and similar records in CRM, ERP, database gateways, or internal services |
| Freshness | Depends on content updates, reprocessing, and indexing time; suited to stable facts and explanatory content | Triggers a request in each conversation and returns the API result accepted at that moment; suited to changing state data |
| Calling identity | Accesses selected knowledge bases under the application runtime identity, with model, knowledge-base, and tag-scope permissions | Accesses business systems through Headers, tokens, or gateway credentials; can use userId, appId, chatId, and other system variables |
| Output form | Citation array, potentially empty; contains chunks and sources for the AI conversation to organize an answer | JSON, text, or status codes returned by the API; field structure follows the business API contract and requires extraction and exception branches |
| Core configuration | Knowledge bases, retrieval content, similarity threshold, reranking, query expansion, tag filters, token budget | URL, Method, Params, Headers, Body, variable mapping, authentication, timeout, error codes, response fields |
| Typical questions | Travel policy, product parameters, contract templates, after-sales policy, historical solution explanations | Customer tier, order amount, pending opportunities, stock quantity, monthly receipts, current ticket status |

## Non-Interchangeable Selection Sequence

First, determine whether the answer must come from current business-system records. Balances, quotas, owners, approval status, shipment location, customer ownership, and real-time pricing should use the HTTP/MCP path. Answers based on document text, historical solutions, manuals, and product knowledge should use the knowledge-base path. Second, determine whether historical versions may be cited. Knowledge-base materials require clear version, effective date, and applicability scope; business APIs require clear query object, tenant, organization, and data permissions. Third, determine whether traceable passages are required. Original-text citations call for knowledge-base references; document numbers, amounts, timestamps, and similar fields call for API response fields. Fourth, assess write operations. Read-only APIs can feed model summaries after workflow retrieval. Create, update, and delete actions require confirmation nodes, parameter validation, and least-privilege credentials, preventing the model from directly triggering high-risk operations.

## Typical Implementation Paths

When a product knowledge base connects to CRM, product manuals, pricing rules, and after-sales terms can be imported into the knowledge base, while customer profiles, opportunity stages, and contract status remain in CRM. The workflow receives the question, retrieves product explanations from the knowledge base, calls the CRM API for current customer information, and lets the AI conversation separate rule basis from customer facts. For natural-language queries over enterprise internal data, databases should not be exposed directly to the model. A safer path is a data-service API or controlled MCP service: the workflow passes identity, query scope, and structured parameters, while the interface layer enforces SQL constraints, tenant filtering, and field masking. Open-source, private-deployment, and API-integration needs can be validated under the same architecture: FastGPT handles application orchestration, knowledge retrieval, conversation, and API invocation; external systems own authoritative data and business authorization.

## Deployment Components and Connection Records

The validation environment should record component name, version, address, purpose, and responsibility boundary: FastGPT application service, PostgreSQL, vector database, AI model services, CRM or database API gateway, MCP service, authentication service, logging, and audit components. Self-hosted model entries are configured uniformly through Admin, Model Providers, with Embedding, Rerank, and chat-model quotas and availability confirmed. Vector capacity should follow official guidance: PgVector's default single-container deployment targets million-scale workloads and roughly 5M vectors; Milvus 2.5.16 or later targets ten-million-scale workloads and 10M+ vectors; hardware capacity should be assessed through load testing.

Connection records require at least four evidence types. Component records identify instance addresses and versions for FastGPT, knowledge bases, vector models, business APIs, and MCP Servers. Data-flow records show the sequence among start, dataset-search, HTTP/MCP, field-processing, conditional, and AI conversation nodes. Identity records document knowledge-base access identity, model-calling identity, CRM token type, user-ID propagation, expiration, and rotation policy. API acceptance records document method, path, Query, Header names, Body fields, response fields, error codes, timeout settings, and one redacted successful request-response pair.

## API Identity and Field Notes

HTTP node Headers can carry Authorization, with a value referencing workflow variables. Params suit GET query conditions; Body suits structured POST or PUT parameters. Before node configuration, API documentation should specify field name, type, requirement status, sample value, enum range, and masking rule. MCP scenarios likewise require registered tool name, input schema, output schema, service address, authorization scope, and invocation logs. On the knowledge-base side, records should cover collection name, tags, vector model, chunking strategy, material version, update time, and accessible applications.

If the knowledge base returns an empty array, the flow can continue through a judge node into a follow-up question, fixed response, or live-query branch. For HTTP/MCP 401, 403, 404, 429, and 5xx responses, separate prompts should be configured for no permission, no data, rate limiting, and service failure; API error text must not be presented as fact. Missing fields, inconsistent amount units, timezone differences, and conflicting customer IDs should be resolved in the API layer or field-processing node.

## Switching Costs and Boundaries

Moving from a knowledge base alone to live APIs adds costs mainly in API inventory, authentication integration, field contracts, exception handling, audit trails, and network connectivity. Extending API queries with a knowledge base adds costs mainly in content governance, chunk review, permission tags, index updates, and citation evaluation. The two paths can be combined, but content synchronization cannot replace strongly consistent queries, and business APIs should not handle long-document semantic interpretation. Before release, the same question set should validate hit rate, citation source, API success rate, field accuracy, unauthorized-access blocking, and latency. Customer privacy, finance, contract, and HR data require authorization and filtering on the business-system side.

Deployment behavior and permissions depend on your FastGPT version and configuration.
