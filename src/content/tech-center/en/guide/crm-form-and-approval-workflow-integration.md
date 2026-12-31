---
title: Business Workflow Integration Hub for CRM Lookups, Form Completion, and Internal Approvals
slug: /en/guide/crm-form-and-approval-workflow-integration
page_type: hub
source: https://doc.fastgpt.io/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: FastGPT Workflow Hub for CRM, Forms, and Approvals
meta_description: Connect knowledge search, CRM lookups, formInputResult collection, approval APIs, and controlled write-backs in FastGPT business workflows.
delivery_metadata: {"source_front_matter":{"task_id":"W22-hub-07","article_id":"W22-hub-07-en","language":"en","content_type":"hub","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"crm-form-and-approval-workflow-integration","source_file":"聚合导航-W22/英文/W22-hub-07-en.md","sha256":"ecc260fbcfe2e4de7d28afff29ef28d1bd78de9be162a67df377bb44bd8f74bf","meta_title":"FastGPT Workflow Hub for CRM, Forms, and Approvals","meta_description":"Learn how FastGPT workflows connect knowledge search, CRM lookup, form completion, approval APIs, analytics retrieval, and controlled writebacks.","paired_zh_sha256":"9385f438c177ff86f185c783de86d3d803edcdb9186fdd67d1a29e9a34676bf9"},"editorial_notes":["**Source**: \"Business Workflow Integration Hub for CRM Lookups, Form Completion, and Internal Approvals\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, business workflow hub, CRM lookup workflow, formInputResult, approval API integration, controlled write-back
---

# Business Workflow Integration Hub for CRM Lookups, Form Completion, and Internal Approvals

Routing begins with the input material. Natural-language questions, policy documents, and knowledge-base excerpts are suited to retrieval augmentation first, followed by model-generated answers or fields requiring confirmation. Customer IDs, request forms, form files, and API messages are better handled through field extraction and validation, followed by HTTP calls to CRM, approval, or writeback services. Output boundaries should also be defined in advance: question-answering flows return answers, citations, and follow-up questions; transactional flows return structured fields, interface status, document numbers, and error messages.

## Handling Product Q&A and CRM Customer Lookups

Input materials include knowledge-base resources such as product manuals, after-sales policies, and pricing notes, along with customer IDs or customer names obtained from conversation or global variables. Field boundaries should remain separate: retrieval content carries only the question or rewritten query; filters such as customer ID, contract number, and region belong in parameters or the request body, preventing the model from inventing a customer identity. After workflow start, the path connects to knowledge-base search and obtains a citation array. When customer profile data is required, an HTTP Request node then calls CRM with authentication headers. Recommended output fields are answer, quoteList, customerId, customerName, creditStatus, and sourceDoc. Knowledge-base citations are an array and may have zero length; an empty-result branch can request more information or return a fixed response. Parameters and permissions should be checked against the [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search).

## Parsing Forms and Completing Fields for Storage

Two input types are used. The first is application content found in PDFs, images, or spreadsheets, which enters the model after file recognition or text extraction. The second is missing information supplied during conversation, such as amount, date, purpose, or cost center. Field conventions should be listed in the start node or global variables, including formType, applicant, department, amount, currency, startDate, endDate, reason, and attachmentUrl. The workflow first extracts fields, then uses a conditional node to check required items, amount formats, and date relationships. If information is missing, the flow returns to a follow-up question; when complete, it assembles JSON and calls the business system. Fixed output fields are parsedFields, missingFields, confidence, requestBody, writebackId, and errorMessage. Endpoint address, Params, Headers, and Body can reference global variables, system variables, and upstream node outputs. Implementation details should follow the [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http).

## Connecting Travel Requests to Enterprise Approval Systems

Input materials include the travel-policy knowledge base and employee-submitted travel requests. Policy materials answer questions about deadlines, standards, city classifications, and reimbursement requirements; request forms provide the facts needed for approval. Field boundaries should remain stable: policy text is not written directly into an approval number, and employee-entered content does not directly override policy thresholds. The flow first retrieves policy rules, then extracts request fields and validates budget, dates, and city standards. After validation, an HTTP node creates a process in the approval system and then queries approval status. Output fields include policyAnswer, tripForm, approvalId, approvalStatus, approver, nextAction, and failReason. The workflow starts from the process start node, and the scheduler advances according to incoming-edge dependencies. Independent nodes can run concurrently, while unselected branches propagate skip behavior; validation, submission, and notification nodes should be placed accordingly. Runtime behavior is governed by [Workflow Core Mechanics and Scheduling Principles](https://doc.fastgpt.io/guide/build/workflow/intro).

## Retrieving Business Metrics and Writing Analysis Back

Input materials include employee questions in natural language and controlled query interfaces exposed by databases or analytics services. Field conventions should constrain the permitted query scope, such as metric, timeRange, dimension, customerSegment, and limit. Sensitive tables, direct database credentials, and unrestricted SQL must not be placed in ordinary conversation variables. The flow first identifies the metric and time range, then performs permission checks and parameter completion, calls the analytics API, and sends the result to the model for summary generation. Output fields are sqlOrQueryId, chartType, rows, summary, warning, and auditId. When results are used for CRM follow-up or approval notes, the writeback message should contain only the summary, metric ID, operator ID, and related document ID, while retaining the interface status code and error body returned by the service.

## Routing Tasks by Input and Output Pattern

| Task | Input form | Field conventions | Processing path | Output style |
| --- | --- | --- | --- | --- |
| Product knowledge Q&A | Product documents, user question | question, productCode, tags | Search the knowledge base, then generate an answer | answer, quoteList, sourceDoc |
| CRM customer lookup | Customer ID, natural-language question | customerId, customerName, token | Retrieve materials and call the CRM interface | customerProfile, creditStatus, errorMessage |
| Form completion | Form file, conversational supplemental information | applicant, amount, dates, reason | Extract, validate, ask follow-up questions, assemble JSON | parsedFields, missingFields, writebackId |
| Travel approval | Travel policy, travel request form | department, city, budget, startDate | Check policy, create approval, poll status | approvalId, approvalStatus, nextAction |
| Business analytics | Natural-language question, analytics API parameters | metric, dimension, timeRange, limit | Parse intent, authorize, retrieve data, summarize | rows, chartType, summary, auditId |

Implementation starts with two source-material categories: searchable documents and callable interface specifications. Each application should then fix its input fields, branch conditions, and output columns. Debugging should begin with one record to verify field mapping, then check empty citations, interface timeouts, authentication failures, and skipped branches, before access is opened to users within the appropriate permission scope.
