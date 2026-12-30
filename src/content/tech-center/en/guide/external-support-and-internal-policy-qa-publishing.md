---
title: Input Scope and Publishing Hub for External Product Support and Internal Policy Q&A
slug: /en/guide/external-support-and-internal-policy-qa-publishing
page_type: hub
source: https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search
source_type: 深度场景内容
meta_title: FastGPT Support & Internal Policy Q&A Publishing Hub
meta_description: Define dataset inputs, shareId external channels, tmbId employee permissions, and workflow outputs for FastGPT product support and internal policy Q&A.
delivery_metadata: {"source_front_matter":{"task_id":"W22-hub-04","article_id":"W22-hub-04-en","language":"en","content_type":"hub","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"external-support-and-internal-policy-qa-publishing","source_file":"聚合导航-W22/英文/W22-hub-04-en.md","sha256":"77d3d39285f8bc1f80b1edc6c4a7c55ca988ce0008761e39cef5a30fac85220a","meta_title":"FastGPT Scope and Publishing Hub for Support and Policy Q&A","meta_description":"Define approved knowledge inputs, retrieval and HTTP workflows, permissions, branch checks, and publishing entry points for support and policy assistants.","paired_zh_sha256":"7d914aaa8d6439ed4d34685b575fbc935bceada740baeadd1fd34d853f288d28"},"editorial_notes":["**Source**: \"Input Scope and Publishing Hub for External Product Support and Internal Policy Q&A\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, product support chatbot, internal policy Q&A, shareId publishing, tmbId permissions, knowledge base scope
---

# Input Scope and Publishing Hub for External Product Support and Internal Policy Q&A

Routing starts with the audience and information source. A customer-facing product support assistant uses publicly released product manuals, feature descriptions, release announcements, pre-sales Q&A, and resolved post-sales ticket conclusions. Its response sections should emphasize citable sources, applicable versions, and a handoff to live support. An employee policy Q&A assistant uses approved company policies, process standards, training courseware, role descriptions, and internal form guidance. Its response sections should emphasize policy clauses, covered personnel, effective dates, and the service path. Both applications can share FastGPT workflow orchestration, while knowledge permissions, field definitions, and publishing scope are configured separately.

## Defining Inputs and Answer Sections for Customer Support

Input materials are limited to source documents approved for customer publication. Collections should first be labeled by product line, version, language, and customer segment. Field conventions should include at least the document title, document ID, version number, publication date, eligible plan, body excerpt, and source link. The processing path begins when the workflow receives a question, performs dataset search, and lets the AI dialogue node generate an answer with citations. If retrieval produces no match, the workflow follows a fixed-response or clarifying-question branch. The recommended response format is conclusion, applicable version, procedure, cited source, and contact path if the issue remains unresolved. Product manuals, pricing descriptions, and API documents should have publication dates checked separately so beta or internal-test notes are not included in public support answers.

## Setting Field Boundaries for Internal Policy and Training

Input materials are limited to approved policy originals, training materials, and process instructions. Drafts, meeting minutes, and personal notes must not be added directly to the knowledge base. Field conventions should include policy name, policy ID, version, effective date, applicable department, applicable role, responsible department, clause text, and attachment entry point. After an employee submits a question, the workflow first searches the policy library and then determines by question type whether business systems such as travel, attendance, or expense management must be queried. The recommended response format is official policy interpretation, covered audience, eligibility conditions, required materials, service entry point, and effective date. For compensation, disciplinary action, or employment-contract matters, the answer must retain a confirmation path to the responsible department, rather than treating training explanations as final approval decisions.

## Handling Citations and Empty Results in Retrieval Nodes

The dataset search node can select one or more knowledge bases using the same embedding model. Its retrieval content can reference the user question from the start node or normalized retrieval content from an upstream node. Customer support can search product manuals, FAQs, and announcement collections together; the internal assistant can search separate policy, training, and form libraries. The node returns a citation array containing retrieved excerpts and source metadata, and the array may be empty. The workflow should connect an empty array to a condition branch: customer-facing scenarios request the missing product model or order details, while internal scenarios prompt employees to select department, city, or policy type. Similarity threshold, reranking, query expansion, and returned tokens should be tuned according to material density, and the citation limit should leave room for source titles and links. See the [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search).

## Passing Fields Between Orders Tickets and Internal Systems

When customer support must check order status, post-sales tickets, or customer region, the HTTP Request node can call existing business APIs. Its URL, Params, Headers, and Body can reference global variables, system variables, and upstream node outputs. Only fields needed for the answer should be transmitted, such as order number, product model, and ticket status; customer-sensitive information must follow API authentication and data-masking rules. When the internal assistant invokes leave, reimbursement, or training-registration systems, it can pass employee ID, department, request type, and document ID, and receive processing status, next approver, and form link. Returned structures must be explicitly mapped in the workflow to response sections; raw JSON should not be sent directly to end users. See the [HTTP Request Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http).

## Validating Branches Permissions and Debug Records Before Release

A workflow starts from the process start node, and the scheduler advances according to incoming-edge dependencies. Independent nodes can run in parallel, while branches not selected by a condition generate skip propagation. Before release, each real question should be debugged individually: customer questions require checks on product version, customer visibility, citation links, and live-support conditions; employee questions require checks on identity, department eligibility, policy effective date, and business-system redirect. After testing passes, publish separately to the customer entry point and employee entry point. Administrators then assign knowledge-base and API access permissions by application in the management console. For execution details, see [Workflow Core Mechanics and Scheduling Principles](https://doc.fastgpt.io/guide/build/workflow/intro).

## Reviewing Task Routing Rules in a Quick Reference Table

| Task | Input form | Field conventions | Processing path | Output format |
| --- | --- | --- | --- | --- |
| Product feature consultation | Product manuals, announcements, public Q&A | Title, version, publication date, plan, source link | Start node → dataset search → AI dialogue | Conclusion, applicable version, steps, citation, support entry |
| Post-sales issue routing | Fault description, order or ticket fields | Order number, product model, symptom, ticket status | Knowledge retrieval → HTTP ticket lookup → branch response | Handling advice, ticket status, additional materials, contact path |
| Employee policy Q&A | Approved policy text, process standards, attachments | Policy ID, effective date, department, role, responsible department | Identity variable → policy search → clause-based answer | Policy interpretation, covered audience, conditions, materials, service entry |
| Training and form assistance | Training courseware, screen recording, form guidance | Course name, role, department, form fields, deadline | Training-library search → HTTP registration or document lookup | Learning path, form fields, processing status, responsible department |
| Government and enterprise policy Q&A | Public policy, authorized internal materials | Document number, issuing authority, applicable region, confidentiality level, validity period | Permission check → separated-library search → reviewed response | Policy basis, applicability, eligibility, source, review notice |
