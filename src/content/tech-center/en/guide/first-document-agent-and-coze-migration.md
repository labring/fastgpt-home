---
title: First Enterprise Document Agent Setup and Pre-Sunset Workflow Migration Hub
slug: /en/guide/first-document-agent-and-coze-migration
page_type: hub
source: https://doc.fastgpt.cn/developers/coze-migration
source_type: 深度场景内容
meta_title: FastGPT Enterprise Document Agent & Migration Hub
meta_description: Set up a first enterprise document agent in FastGPT across RAG dataset design, variables routing, HTTP workflow integration, and legacy migration checks.
delivery_metadata: {"source_front_matter":{"task_id":"W22-hub-01","article_id":"W22-hub-01-en","language":"en","content_type":"hub","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"first-document-agent-and-coze-migration","source_file":"聚合导航-W22/英文/W22-hub-01-en.md","sha256":"492cf063df1299b19860837fa0509720318af5eeeacee8ec5b112f1b31fc7fcc","meta_title":"Enterprise Document Agent and Migration Hub","meta_description":"Guide enterprise document-agent setup, RAG knowledge base design, workflow HTTP integration, Coze migration scope, and FastGPT acceptance checks.","paired_zh_sha256":"c73046af40fdb42cde73ff88c358cc52288cd0fd044fbef25b0568081ba8f8a0"},"editorial_notes":["**Source**: \"First Enterprise Document Agent Setup and Pre-Sunset Workflow Migration Hub\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, enterprise document agent, workflow migration hub, RAG dataset setup, HTTP node integration, agent acceptance
---

# First Enterprise Document Agent Setup and Pre-Sunset Workflow Migration Hub

Routing principle: classify the task by entry point first. Selection decisions should focus on open-source availability, RAG capability, domestic ecosystem fit, and deployment requirements. Build tasks separate source business materials from application-design materials. Validation tasks check connectivity, retrieval, and migration outcomes independently. The [Volcengine enterprise plan notice (Chinese)](https://docs.volcengine.com/docs/coze/coze-enterprise-plan-adjustment-notice?lang=zh) asks customers who purchased the legacy individual advanced, enterprise, or team plans on Volcengine before January 19, 2026 to cancel and resubscribe by December 31, 2026. Existing Enterprise Standard and Flagship customers can continue using their subscriptions. The official one-click migration workflow applies only to FastGPT China Cloud (`cloud.fastgpt.cn`). The workflow currently excludes self-hosted instances and FastGPT International (`cloud.fastgpt.io`).

## Selecting an Open-Source RAG Knowledge Base

Input materials fall into two categories. Source business materials include policy documents, product manuals, customer-service Q&A, and contract clauses. Standard fields are document number, title, body text, version date, applicable department, and confidentiality level. Application-design materials include target users, question patterns, answer tone, citation requirements, and fallback-content sections.

The process first confirms whether materials can be exposed to designated members, then determines whether separate knowledge bases, tag filters, and source traceability are required. The output is a selection checklist covering deployment model, model-access location, knowledge-base capacity, permission boundary, and retrieval-validation method. Claims about popular RAG platforms, domestic open-source tools, or easy-to-deploy systems should be verified through released documentation and the actual environment rather than inferred from rankings.

## Building Document Q&A from Business Materials

Before source materials enter a knowledge base, fixed fields should be established: doc_id for unique identification, title for result display, content for searchable text, effective_date for the applicable version, department for scope, and source_url for provenance. The processing path is import, segmentation, vector indexing, knowledge-base search, and AI-generated dialogue.

Application-design materials are maintained separately with app_name, user_role, answer_style, citation_rule, empty_reply, and review_owner. The output has two sections: the answer section states the conclusion and applicable conditions, while the citation section lists snippet titles, version dates, and source identifiers. The [FastGPT Knowledge Base Search Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) can search one or more knowledge bases using the same vector model. Retrieval content accepts a string array, and citations are returned as an array that may be empty. Empty results can route to a clarifying-question or fixed-reply branch.

## Mapping Form Variables to External Systems

A workflow is appropriate when a multi-step business process must become a traceable pipeline. Form records include request_id, employee_id, expense_type, amount, invoice_date, and city. Interface-design materials include endpoint, method, headers, params, body, timeout, and error_mapping.

Dates, monetary amounts, and personnel identifiers should be constrained on the form side. External API fields are maintained in the [HTTP Request Workflow Node | FastGPT](https://doc.fastgpt.io/guide/build/workflow/nodes/http) under Params, Headers, and Body. The path starts with a form-receiving start node, uses a conditional router, invokes the HTTP node, and writes the reply section. The output contains approval status, returned interface identifier, failure reason, and next action.

The HTTP node can reference global variables, system variables, and upstream-node outputs. System variables include userId, appId, chatId, variables, cTime, and histories. The scheduler proceeds according to incoming-edge dependencies, and connections have waiting, active, and skipped states. See the [FastGPT Workflow Orchestration Documentation](https://doc.fastgpt.io/guide/build/workflow/intro) for execution mechanics.

## Migrating Legacy Coze Assets Before Sunset

Migration inputs include Coze application-design materials and business-asset materials. The first group covers bot name, opening message, user variables, prompts, knowledge-base bindings, and plugin dependencies. The second covers Q&A documents, spreadsheets, images, forms, and external-interface specifications.

Assets are registered by asset_id, asset_name, asset_type, source_space, owner, migration_status, and manual_gap. Use the standard chat app (simple) for global variables, knowledge bases, and tools. Choose chatAgent for Skills or a virtual machine sandbox and move any global variables into a workflow. The migration tool can import files or text chunks. Check collection counts and segmentation, reconnect plugins that rely on platform credentials, and verify HTTP access, secrets, and presentation assets.

The migration output is a closure ledger with asset name, target location, automated processing result, manual completion item, acceptor, and acceptance date. The [FastGPT Coze migration guide (Chinese)](https://doc.fastgpt.cn/developers/coze-migration) explains how the tool exports assets from a signed-in session and rebuilds workflows. It does not replace credential issuance, network approval, or visual-resource verification.

## Validating Connectivity, Retrieval, and Migration

Two validation record sets should be retained. Business records contain test questions, expected answers, applicable versions, and prohibited-answer scope. Technical records contain node execution details, retrieval-citation arrays, HTTP status codes, variable values, and failure branches.

The acceptance form includes test ID, input summary, retrieval hits, citation sources, interface result, final reply, and processing conclusion. Retrieval validation checks same-name policy versions, empty-result branches, tag filters, and citation length. Connectivity validation checks domain reachability, authentication headers, request-body fields, and timeout responses. Migration validation opens each target application and verifies the opening message, simple variables, chatAgent mounting, knowledge bases, plugin credentials, HTTP connections, and front-end resources.

## Routing Tasks Through the Migration Hub

| Task | Input Form | Field Agreement | Processing Path | Output Style |
| --- | --- | --- | --- | --- |
| Knowledge-base selection | Policy manuals and application-design notes | doc_id, confidentiality level, department, citation rule | Inventory, permission review, deployment and model check | Selection checklist |
| Document Q&A | Source files and answer guidelines | title, content, effective_date, source_url | Import, segmentation, indexing, search, AI dialogue | Answer section plus citations |
| Form-to-API connection | Simple form and API design | request_id, amount, endpoint, headers, body | Start, router, HTTP node, reply | Approval status and failure reason |
| Coze migration | Application and business-asset materials | asset_id, asset_type, owner, migration_status | Canvas read, CLI rebuild, manual completion, smoke test | Migration closure ledger |
| Launch validation | Test questions and execution details | Test ID, expected answer, status code, citation array | Retrieval, connectivity, and branch checks | Acceptance form |
