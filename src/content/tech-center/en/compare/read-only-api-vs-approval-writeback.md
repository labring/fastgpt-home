---
title: Read-Only Business Queries vs. Write-Back Approval Workflows: Security Matrix
slug: /en/compare/read-only-api-vs-approval-writeback
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: Read-Only Queries vs. Approval Write-Back Matrix
meta_description: Explore FastGPT workflow boundaries for read-only API queries, user confirmation, approval write-back, identities, receipts, and audit evidence.
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-09","article_id":"W21-matrix-09-en","language":"en","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"read-only-api-vs-approval-writeback","source_file":"决策矩阵-W21/英文/W21-matrix-09-en.md","sha256":"fbc741bc99641f554f3c24a04fb0eb3b1a6b9c5cb14e0d6e8473c0f36a44335d","meta_title":"Read-Only Queries vs. Approval Write-Back Matrix","meta_description":"Explore FastGPT workflow boundaries for read-only API queries, user confirmation, approval write-back, identities, receipts, and audit evidence.","paired_zh_sha256":"7bb1b11d44f2bca5f9a91b8b8216275812ccd0e66f80e5db9575ed3beb946990"},"editorial_notes":["**Source**: \"Read-Only Business Queries vs. Write-Back Approval Workflows: Security Matrix\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Read-Only Business Queries vs. Write-Back Approval Workflows: Security Matrix

FastGPT v4.18.0 can orchestrate travel requests, CRM lookups, product knowledge retrieval, and external approval submission in one workflow. However, the responsibilities for querying, confirming, submitting, and approving must remain separate: end users complete fields and make choices, the workflow retrieves node values, sends requests, and stores receipts, while external business systems handle authentication, acceptance, ticket creation, and approval status. Before implementation, verify the deployment component inventory, API identities, and field specifications, then use connection records to prove traceability across components, data flow, calling identity, and API acceptance.

| Comparison Dimension | Read Business API Data | Form Parsing and User Confirmation | Write to External Approval Ticket | Approval Status Write-Back or Query |
|---|---|---|---|---|
| Primary actor | HTTP node calls the query API on behalf of the application | End user completes fields and selects a branch | HTTP node submits the ticket to the approval API | Approval system processes it; workflow queries as needed |
| Node basis | URL, Params, Headers, and Body can reference variables | Required, type, length, range, and option validation | Request body carries applicant, reason, amount, and similar fields | Approval ticket number, status code, and response body serve as evidence |
| Identity material | Query token or service account | Runtime variables such as userId, appId, and chatId | Approval write token, signature, or service account | Query token or callback identity in the same acceptance domain |
| Successful output | Business records, option arrays, knowledge-related data | Complete object and separate field outputs | Approval number, acceptance time, external transaction ID | Pending, approved, rejected, withdrawn, and other statuses |
| Failure boundary | Network, authentication, and empty-result cases need branches | Empty dynamic options return an explicit error | Duplicate submission, missing fields, and insufficient permission must be blocked | Status delay and lost callbacks require polling compensation |
| Verification evidence | Request address, headers, response summary | Form keys, option keys, session restoration records | Request payload, response code, approval ticket number | Status query records and final business ledger |

## Task Division and Authoritative Sources

The official [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http) documentation states that the node can send requests to a specified address in a manner consistent with API debugging tools such as Postman and Apifox. Global variables, system variables, and upstream node outputs can be referenced in URL, Params, Body, and Headers. Therefore, reading CRM data, querying travel standards, and writing to an approval system should all be completed through this node, while the external system provides the API contract.

The [Form Input Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/form_input) is a user-interaction node. When triggered, it hides the normal input box, saves workflow state, and resumes after submission. It outputs a complete object stored by key and also provides separate field outputs, making it suitable for consolidating traveler, city, date, budget, and reason information into structured fields.

The [User Select Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/user-selection) also pauses the process and waits for a selection. On resumption, execution follows only the selected branch. It is appropriate for confirming expense type, approval path, or whether to submit. Dynamic options can reference an upstream HTTP array, and an empty list returns an explicit error.

## Selection Decision Sequence

First, determine whether the data already exists in a business API. CRM customers, product prices, travel standards, and remaining quotas should use HTTP queries, while knowledge-base materials should use retrieval nodes, avoiding duplicate user entry. Second, determine whether missing information requires structured collection. Multiple fields, required rules, length or range constraints, and file links should use form input; a single business branch should use user selection. Third, determine whether the action creates an external business consequence. Creating an approval ticket, deducting budget, or notifying an approver is a write action, must be placed after a confirmation node, and requires the approval API to return a receipt. Fourth, determine approval authority and responsibility. The FastGPT workflow submits and records acceptance results; approval, rejection, and countersign decisions remain with the external approval system and authorized approvers.

## Deployment Component Inventory and API Identity

The deployment inventory should include at least the FastGPT application runtime, the application containing the workflow, an accessible PostgreSQL or PgVector data service, the vector database required by the knowledge base, file-storage components, and network egress to external APIs such as CRM and approval systems. PgVector is commonly planned for single-container million-scale workloads; Milvus version must be 2.5.16 or later and can be evaluated for larger ten-million-scale scenarios. Actual hardware should be determined through load testing. Model provider access is maintained under Administrator, Model Providers.

API identity and field specifications should be delivered separately. Query interfaces should document read-only tokens, methods, paths, query parameters, and response arrays. Write interfaces should document token scope, signature rules, idempotency keys, applicant fields, amount fields, attachment links, and approval-number fields. Headers can use Authorization to carry tokens, while the Body can reference form fields and system variables. Production environments should separate query, write, and callback accounts.

## Connection Records and Acceptance Evidence

Each scenario should retain four categories of connection records. Component records identify addresses and connectivity for FastGPT, databases, vector databases, file services, CRM, and approval systems. Data-flow records identify form keys, HTTP response fields, variable-reference locations, and final request fields. Calling-identity records define the usage boundary among userId, appId, chatId, and service-account tokens. API-acceptance records identify request time, response code, external approval number, error code, and retry result.

A travel request can be arranged as query travel standards and customer information, collect itinerary through a form, confirm submission through user selection, create an approval ticket through HTTP, and display the ticket number in a designated reply. A combined CRM and product knowledge-base scenario can be arranged as query customer profile, retrieve product materials, generate recommendations, obtain user confirmation, and send back follow-up records. Every chain should use original business materials or application-design notes to attribute field sources, rather than treating model-generated content as external-system fact.

## Switching Cost and Boundaries

Moving from question answering to API orchestration primarily costs effort in API contracts, account authorization, field mapping, exception branches, and integration logs. Moving from read-only queries to approval write-back additionally requires user confirmation, idempotency keys, permission approval, and receipt reconciliation. If the external system lacks a stable API, cannot provide a write identity, or cannot return an acceptance number, the design should remain within querying and draft generation. If the approval system owns organizational permissions and approval decisions, workflow design must not replace approver judgment.

Deployment behavior and permissions depend on your FastGPT version and configuration.
