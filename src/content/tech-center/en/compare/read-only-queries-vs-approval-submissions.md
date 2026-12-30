---
title: Read-Only Business Data Lookups vs. Write-Back Approval Workflows: Confirmation and Receipt Matrix
slug: /en/compare/read-only-queries-vs-approval-submissions
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/nodes/form_input
source_type: 深度场景内容
meta_title: FastGPT Read-Only Lookups vs Write-Back Approvals
meta_description: Compare FastGPT read-only data lookups with write-back approval workflows across formInputResult contracts, selectResult confirmation gates, and receipts.
delivery_metadata: {"source_front_matter":{"task_id":"W22-matrix-08","article_id":"W22-matrix-08-en","language":"en","content_type":"matrix","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"read-only-queries-vs-approval-submissions","source_file":"决策矩阵-W22/英文/W22-matrix-08-en.md","sha256":"5308fd87917ae0e4dc526de438bbc1f2d91d434e4c43230cd53386498682eb63","meta_title":"Read-Only Lookups vs. Write-Back Approval Workflows","meta_description":"Compare read-only business data lookups with write-back approval workflows: input contracts, confirmation gates, receipt fields, and handoff rules.","paired_zh_sha256":"2fb215cba99ee5542f2a790fc9350595d88c05d588ecb72d491c8323896643c1"},"editorial_notes":["**Source**: \"Read-Only Business Data Lookups vs. Write-Back Approval Workflows: Confirmation and Receipt Matrix\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, read-only lookup workflow, write-back approval workflow, selectResult confirmation, formInputResult, API receipt
---

# Read-Only Business Data Lookups vs. Write-Back Approval Workflows: Confirmation and Receipt Matrix

For travel requests, CRM record verification, and product knowledge base Q&A, FastGPT workflows separate read-only lookups from approval write-backs. Lookup paths read CRM records, travel standards, or knowledge documents and return information that users can verify. Write-back paths create approval tickets through an API only after users complete structured fields and confirm submission. The two input categories are raw business material and explicit application design input. Raw material covers customer profiles, travel policies, expense standards, historical orders, and knowledge documents, and serves as the source of facts. Application design input covers form fields, options, API parameters, and receipt columns, and serves as the system constraint layer.

| Dimension | Read-only business data lookup | Approval ticket write-back |
| --- | --- | --- |
| Input material form | Search terms such as customer name, trip purpose, city, and dates; policy and knowledge base documents | Applicant, department, itinerary, budget, customer ID, and confirmation options in a form |
| Field conventions | Query fields are limited to search conditions and never rewrite business systems directly | Each item defines a name, unique variable key, type, required status, and value range |
| Processing path | Knowledge retrieval or HTTP lookup against CRM, then candidate results are organized | Form collection, user selection confirmation, HTTP submission to the approval system, and response logging |
| Output structure | Customer summary, travel standards, cited sources, and items pending confirmation | Approval ticket number, submission status, ticket link, failure reason, and timestamp |
| Maintenance ownership | Business teams maintain data definitions; administrators configure data sources and permissions | Application owners maintain field mappings; approval system administrators maintain APIs and authentication |
| Handoff boundary | Missing key fields or conflicting results trigger supplementary lookups | Writes are allowed only when required fields are complete, the user confirms, and API authentication is valid |

The decision order starts with whether the task changes the state of an external system. Answering questions about customer profiles, product knowledge, travel standards, or budget balances belongs to lookup. Creating, modifying, or canceling approval tickets belongs to write-back. The next check is whether the input already satisfies a field contract. Natural language works for retrieval, and it must be converted into fixed keys before write-back. The final check is whether the output requires a business receipt. Lookup output centers on summaries and sources, while write-back output must retain the ticket number and status returned by the approval system.

## Separating Raw Business Material from Designed Field Contracts

The first material category comes from business operations, such as trip notes submitted by sales staff, CRM customer cards, product knowledge documents, and corporate travel policies. Such material may contain colloquial descriptions, attachments, customer short names, or multiple versions, so the workflow retrieves, compares, and excerpts rather than sending whole passages to an approval API. The second category comes from application design, such as a travel request form. Fields can be defined as applicantName, department, customerId, cityFrom, cityTo, startDate, endDate, budgetAmount, reason, and confirmSubmit. Amounts use numeric fields with bounded ranges, dates use date types, customer and department use option lists, and the confirmation item uses a required selection.

The [Form Input Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/form_input) hides the regular input box after triggering and preserves workflow state while waiting for user input and submission. The node outputs a complete object keyed by field name and also exposes each field as an independent output. Single-select and multi-select fields can reference dynamic options, and empty dynamic options return an explicit error. This mechanism suits the task of narrowing uncertain information from raw material into fields that an approval API can recognize. File fields can output link lists, while file types and counts are limited by deployment rules.

## Assigning Lookup, Confirmation, and Submission Responsibilities

The AI workflow performs the lookup. Its responsibility is to search CRM, knowledge bases, and travel policies using the customer name, city, or dates supplied by the user, then organize customer summaries, applicable standards, budget references, and missing materials. The user confirms accuracy by checking personnel, itinerary, amounts, customer IDs, and cost attribution. Department heads or approvers then approve inside the approval system according to policy. The application system performs the submission action, maps confirmed fields to the API, and stores the response.

When a user decision is required, the [User Select Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/user-selection) displays options and routes to different branches based on the choice. For example, when lookup results contain multiple customer profiles, options can list customer name plus ID, and the workflow continues only along the selected branch. The node outputs the selection as a string, and dynamic options can come from arrays produced by upstream code or HTTP nodes. When a user must fill several structured fields at once, form input is the right choice; when the only decision is to continue, modify, or cancel, user selection is more direct.

## Structuring the Read-Only Lookup Path and Output Columns

The lookup path starts from natural language or search terms, identifies the task type, and then calls knowledge retrieval or a business API. A CRM lookup can fetch customer profiles, opportunity stages, and recent follow-up records by customerId, customer name, or sales rep ID. A travel lookup can match transport and accommodation standards by city, job grade, and dates. A product knowledge lookup can return specifications, pricing boundaries, and after-sales policies. Output columns are fixed as lookup topic, matched results, key facts, cited sources, discrepancy notes, and items pending user confirmation.

Lookup results never generate approval ticket numbers and never display a successful submission. When CRM returns multiple customers, the page lists customer ID, customer name, region, and last update time for the user to choose. When policy documents conflict with budget balances, the page shows the conflicting fields and their sources, then routes to the form for supplementation. This approach limits answers from a product knowledge base connected to CRM to verifiable scope and preserves clear evidence for later approval write-back.

## Defining the Write-Back Path and Receipt Boundaries

The write-back path starts with the form. After the user completes itinerary and budget, the workflow merges the customer summary and travel standards obtained during lookup with the form fields to generate a confirmation page. The page shows applicant, department, customer ID, origin, destination, start and end dates, budget amount, reason, attachment links, and expense category. After the user selects confirm and submit, the workflow sends a request to the approval system through the [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http). This node can reference global variables, system variables, and upstream node outputs in the URL, Params, Headers, and Body, following the same usage pattern as API debugging tools such as Postman and Apifox.

The request Body uses the JSON structure agreed with the approval system, Headers carry authentication information, and query parameters can carry application or session identifiers. After the API responds, output columns are limited to approval ticket number, approval status, submission time, ticket link, failure reason, and next handler. On network failure, authentication failure, or field validation failure, user-entered content remains unchanged, the page shows the failure reason, and the user can return to the form. Approval, rejection, or added signers are subsequent states inside the approval system; FastGPT can refresh them through a query API and never treats AI confirmation as an approval decision.

## Applying Handoff Rules and Maintenance Ownership

Switching from lookup to write-back requires three conditions at once: a unique business object, key fields that pass form validation, and explicit user confirmation. Duplicate customer names, missing dates, over-standard budgets, or unreadable attachments keep the workflow in lookup or material supplementation. When the user chooses to modify, the workflow returns to the form; when the user chooses to cancel, the flow ends and the lookup record is retained. API permissions follow least privilege, lookup and write accounts are separated, and the approval system records the real calling identity, time, and request ID.

Business teams maintain CRM data, travel standards, product knowledge, and approval policies. Application owners maintain field keys, option sources, required rules, field mappings, and receipt columns. Administrators maintain models, data sources, API endpoints, and authentication settings. During version upgrades or API changes, test tickets verify fields, permissions, and responses before the switch to the production approval API. Systems that expose APIs integrate this way, so knowledge base Q&A, data confirmation, and approval submission complete in stages within one workflow, and every stage output and responsibility remains auditable.
