---
title: Business API Report and Approval Workflow Input Fields, Output Sections, and Receipt Record
slug: /en/reference/api-report-fields-and-approval-receipt-record
page_type: baseline
source: https://doc.fastgpt.io/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: FastGPT API Report & Approval Workflow Field Record
meta_description: Document FastGPT workflow formInputResult fields, HTTP request variables, structured report sections, and approval API responseData receipts in one table.
delivery_metadata: {"source_front_matter":{"task_id":"W22-baseline-03","article_id":"W22-baseline-03-en","language":"en","content_type":"baseline","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"api-report-fields-and-approval-receipt-record","source_file":"基准数据页-W22/英文/W22-baseline-03-en.md","sha256":"966d9348406b0babffc04ea41fc75eeec32ca2c3292b618324d64faeefeca346","meta_title":"API Report and Approval Workflow Fields Guide","meta_description":"Explore FastGPT workflow inputs, field conventions, HTTP integration paths, structured report outputs, approval receipts, and verification record tables.","paired_zh_sha256":"20a5a002e2ebfb13622250f5ce0aff637f22763801205cd4f5eb567d920746b3"},"editorial_notes":["**Source**: \"Business API Report and Approval Workflow Input Fields, Output Sections, and Receipt Record\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, approval workflow record, API integration checklist, formInputResult, HTTP responseData receipt, workflow QA
---

# Business API Report and Approval Workflow Input Fields, Output Sections, and Receipt Record

## Defining the Review Scope and Verification Basis

This page is used to verify the input materials, field conventions, processing paths, and output evidence when a FastGPT workflow connects to enterprise internal systems, product knowledge bases, customer relationship management platforms, and approval systems. The scope is limited to workflow design and API integration. It does not record model-effect commitments, and demonstration results must not be presented as production performance. Every conclusion must be supported by formally released documentation, original business records, or a clear application design specification.

Representative scenarios include an AI knowledge base platform integrated through APIs, an open-source AI platform connected to an enterprise approval system for travel requests, a product knowledge base linked with CRM, and structured reports generated from data retrieved from internal systems. FastGPT workflow nodes can support form collection, text structuring, and HTTP API invocation. Account permissions, endpoint addresses, authentication tokens, field dictionaries, and receipt rules remain determined by the enterprise systems in use.

## Specifying the Two Input Types and Field Rules

The first input type is a travel request form, suitable for collection through the [Form Input Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/form_input). After the form is triggered, the conversation waits for submission, and submitted values are passed downstream by key. Recommended fields are applicant name `applicantName`, string; employee ID `employeeId`, string; department `department`, string; destination city `destination`, string; start date `startDate`, string; end date `endDate`, string; expense budget `budget`, number; urgency `urgency`, string restricted by enumeration to normal or expedited; and business reason `reason`, string.

The second input type is business text or report source material returned by internal systems, such as CRM follow-up records, order summaries, knowledge base entries, and travel-policy excerpts. Such material can be processed by the [Text Content Extraction Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/content_extract). Target fields may include customer ID `customerId`, customer name `customerName`, opportunity amount `opportunityAmount`, risk level `riskLevel`, report title `reportTitle`, core conclusion `summary`, and action items `actionItems`. The node uses prompt instructions to constrain model output to JSON and supports string, number, boolean, array, and object types. Required fields can have default values to prevent downstream APIs from receiving empty keys.

## Describing the Processing Path and API Integration

The travel approval path begins at the form node, where required values and field types are validated before applicant, date, city, budget, and related variables are passed to the approval system. The [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http) sends requests to a specified address using an approach consistent with API debugging tools such as Postman and Apifox. Query parameters are placed in Params, the request payload in Body, and authentication information normally in Headers. Global variables, system variables, and upstream node outputs can be referenced in URLs, Params, Body, and Headers.

For report generation, an HTTP node may first retrieve JSON, text excerpts, and business identifiers from CRM, data services, or knowledge base APIs. A content extraction node can then produce fixed fields. If the API returns a status code, acceptance number, or processing opinion, the workflow should retain those fields as received rather than rewriting them through the model. System variables including `userId`, `appId`, `chatId`, `responseChatItemId`, and `cTime` can support tracing of conversations, applications, and request time. Actual tokens must not be placed in public samples and should be governed through secure configuration and access policies.

## Organizing Output Sections and Acceptance Evidence

For the approval flow, recommended output sections are request identity, request fields, API result, and business acceptance evidence. Request identity records `userId`, `appId`, and `chatId`; request fields record employee ID, destination, start and end dates, budget, and urgency; API result records HTTP status, approval number, approval status, and error message; business acceptance evidence records acceptance time, receipt number, downstream system link, and reviewer.

For structured reports, recommended output sections are report header, customer facts, business metrics, risk notes, and follow-up actions. The header contains report number, customer name, and generation time. Customer facts contain source system, customer ID, and source-material summary. Business metrics contain numeric fields such as amount, date, and quantity. Risk notes cite policy clauses or API return codes. Follow-up actions contain owner, due date, and status. Output fields for both flow types should be frozen during design; any added field requires synchronized updates to API documentation and review records.

## Mapping Inputs, Processing Steps, and Outputs

| Input form | Field convention | Processing path | Output format |
| --- | --- | --- | --- |
| Travel request form | applicantName, employeeId, destination, startDate, endDate, budget, urgency | Form validation followed by HTTP submission to the approval system | Approval number, status, acceptance time, error message |
| CRM customer record | customerId, customerName, opportunityAmount, riskLevel | HTTP data retrieval followed by structuring through content extraction | Customer summary, amount, risk level, action items |
| Product knowledge base text | productCode, productName, category, keywords | Standard-field extraction after retrieval or API reading | Product entry, category, keywords, cited source |
| Internal data service JSON | reportTitle, period, metrics, owner | Upstream variables mapped to Body; response archived after return | Metrics table, report number, generation time, review status |
| Approval system receipt | receiptNo, approvalStatus, submittedAt, approver | Original response saved and associated with chatId | Acceptance receipt, trace number, exception explanation |

## Completing the Blank Verification Record Table

| Review step | Input material and version | Expected output fields or references | Actual run record | Manual review conclusion | Owner |
| --- | --- | --- | --- | --- | --- |
| Form field validation |  |  |  |  |  |
| Travel approval API |  |  |  |  |  |
| CRM data retrieval |  |  |  |  |  |
| Report field extraction |  |  |  |  |  |
| Receipt archiving |  |  |  |  |  |
| Permission and exception review |  |  |  |  |  |

When the table is completed, input materials should identify the document name, sample number, API version, or documentation version. Expected output fields should state the key, type, required status, and source node. Actual run records should contain only status codes, returned fields, timestamps, conversation identifiers, and observed exceptions. Manual review conclusions are limited to approved, returned for revision, additional materials required, or pending confirmation. Without original records, performance figures, accuracy rates, or approval pass rates must not be inserted.
