---
title: Business API Workflow Input, Auth Identity, and Receipt Record
slug: /en/reference/business-api-workflow-identity-receipt-record
page_type: baseline
source: https://doc.fastgpt.io/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: Business API Workflow Input, Auth, and Receipt Records
meta_description: Review FastGPT business API workflow inputs, authentication identity, structured extraction, HTTP evidence, version checks, and receipt record fields.
delivery_metadata: {"source_front_matter":{"task_id":"W20-baseline-03","article_id":"W20-baseline-03-en","language":"en","content_type":"baseline","product_version":"v4.17.6","review_date":"2026-11-30","translation_group":"business-api-workflow-identity-receipt-record","source_file":"基准数据页-W20/英文/W20-baseline-03-en.md","sha256":"0a94abfc62f982dbb13679666cb338153b648ed26f675cdea30c5429da82fbc1","meta_title":"Business API Workflow Input, Auth, and Receipt Records","meta_description":"Review FastGPT business API workflow inputs, authentication identity, structured extraction, HTTP evidence, version checks, and receipt record fields.","bound_zh_sha256":"6120cd80d4f48d825f18f3cf6d290f90f961bd53bc28ed08d08f0ca408a6ef7c"},"editorial_notes":["**Source**: \"Business API Workflow Input, Auth Identity, and Receipt Record\" is compiled and verified against FastGPT v4.17.6 official documentation as of 2026-11-30; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-11-30
---

# Business API Workflow Input, Auth Identity, and Receipt Record

This page checks baseline information for business-API workflows across data intake, personnel identity, field passing, and acceptance evidence. Relevant scenarios include evaluating an AI knowledge base platform with API integration, connecting an open AI platform to enterprise approval systems for travel requests, linking a product knowledge base to CRM, and retrieving internal data for structured reports. The page records only configuration facts supported by the formal FastGPT v4.17.6 documentation; it does not state measured throughput, accuracy, or customer outcomes.

## Review Objectives and Sample Boundaries

The sample is limited to three workflow nodes: Form Input, HTTP Request, and Text Content Extraction. The review covers request identity, input fields, variable sources, API request locations, structured output, and business acceptance evidence. The Form Input node handles user interaction. After activation, the conversation enters an interactive state, the workflow pauses and records its state, and execution resumes after required information is submitted. The HTTP Request node sends requests to a specified address in a manner similar to Postman or ApiFox. Params, Headers, and Body can be configured, and variables can be referenced with double braces in Params, Headers, Body, and URL. The Text Content Extraction node extracts structured data from text, commonly extending the HTTP module, and can also perform direct extraction tasks such as translation.

## Request Identity and Authentication Fields

Headers in the HTTP Request node can carry special information. The official example includes Authorization, with a value written as Bearer followed by a token variable. Variables may come from global variables, system variables, and outputs of preceding nodes. System variables include appId, chatId, responseChatItemId, variables, cTime, and histories. In test mode, chatId and responseChatItemId do not exist. By default, histories contains at most ten records, and that length cannot be modified. When authentication identity is checked, the review should record which global variable or preceding node supplies the token, whether the header key is Authorization, whether request addresses distinguish test and production environments, and whether a receipt can be associated with a session when chatId is absent.

## Input Fields and Structured Extraction

Processes such as travel requests, CRM queries, and internal reports usually collect defined fields before calling an external system. The Form Input node can collect the required user information precisely and pass submitted results to later nodes. If information is provided across multiple conversation turns, the Text Content Extraction node can use history to produce a more complete extraction. Each target field includes a unique key, a field description, and a required flag. Every added field creates a corresponding output. The complete extraction result is a JSON string containing all fields, and each target-field extraction result has a string type. Field design should come directly from the original business document or application design—for example, applicant, destination, start and end dates, and reason in a travel request; customer name, contact, and opportunity number in CRM integration; and metric name, time range, and output definition in report generation.

## API Calls and Business Acceptance Evidence

The [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http) sends workflow data to enterprise approval, CRM, internal data, or reporting services. Params are generally used for GET requests, while Body is generally used for POST and PUT requests; Body takes effect only for specific request types. Business acceptance evidence can be archived around request address, method, key headers, request-body fields, returned status, returned number, and session identifier. If the external system returns an acceptance number, a later node can store it or write it back to the conversation. If an error is returned, the error body and corresponding request fields should be recorded. Every claim of advantage must trace to original business material or a clear application design: approval systems require authentication and document numbers, CRM requires consistent customer fields, and internal reports require traceable data definitions.

## Version-Difference Materials and Issue Follow-Up

Validation should prepare materials that show version differences: one set corresponding to the v4.17.6 official node descriptions, and another retaining older screenshots, field names, or workflow descriptions. A set of follow-up questions should also be prepared, such as where the token belongs, when a form resumes after pausing, how an empty extracted field is judged, for which request types HTTP Body takes effect, and the maximum number of history records. Each question should record source location, actual quotation, and follow-up conclusion. The [Form Input Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/form_input) is used to verify interactive state, required information, and passing to later nodes. The [Text Content Extraction Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/content_extract) is used to verify extraction requirements, history, target fields, and JSON-string output.

## Blank Review Record Table

| Review Item | Expected Material Version | Actual Reference Location | Original Text Location | Actual Quotation | Follow-Up Conclusion | Manual Decision | Archivist |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Form input fields |  |  |  |  |  |  |  |
| Authentication header |  |  |  |  |  |  |  |
| HTTP request parameters |  |  |  |  |  |  |  |
| Structured target fields |  |  |  |  |  |  |  |
| Acceptance receipt number |  |  |  |  |  |  |  |
| Version-difference issue |  |  |  |  |  |  |  |

Manual decisions use only three outcomes: consistent, inconsistent, or additional evidence required. Reference locations should identify the node document, field description, or parameter description precisely. Actual quotations should excerpt short source statements that support the judgment; experience should not replace a source. For API integration, approval connection, CRM linkage, and internal data reporting, every judgment requires a formally released source. If business materials differ from official documentation, both versions, field names, and workflow screenshots should be retained, and the application owner should confirm which design is adopted.

Actual behavior depends on the deployment version and configuration.
