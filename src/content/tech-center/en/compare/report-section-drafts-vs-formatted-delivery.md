---
title: Workflow Section Draft Generation vs. Formatted Final Business Report Delivery Matrix
slug: /en/compare/report-section-drafts-vs-formatted-delivery
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/nodes/text_editor
source_type: 深度场景内容
meta_title: FastGPT Section Draft vs Formatted Report Matrix
meta_description: Compare FastGPT structured HTTP metric reporting routes with quoteList chapter-drafting workflows and external layout engines for business reports.
delivery_metadata: {"source_front_matter":{"task_id":"W22-matrix-10","article_id":"W22-matrix-10-en","language":"en","content_type":"matrix","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"report-section-drafts-vs-formatted-delivery","source_file":"决策矩阵-W22/英文/W22-matrix-10-en.md","sha256":"e0803108b4db57a9aa99abcd281bbcfa665c1ca77b3e0a241e4613db50b52cc1","meta_title":"FastGPT Workflow: Section Draft vs Formatted Report","meta_description":"Compare FastGPT structured reporting and chapter-writing workflows, covering inputs, nodes, formatting, writeback, model setup, and maintenance duties.","paired_zh_sha256":"634f1f53c54857fe64a4524c758fafbfe5afc7398dc22b46670ed9e2cbe6a8f3"},"editorial_notes":["**Source**: \"Workflow Section Draft Generation vs. Formatted Final Business Report Delivery Matrix\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, report generation workflow, section draft automation, formatted business report, HTTP responseData, quoteList
---

# Workflow Section Draft Generation vs. Formatted Final Business Report Delivery Matrix

Selection begins with the delivery boundary. Daily, weekly, and monthly operations reports should use a structured reporting route when the main requirement is to retrieve data from internal systems, populate fixed fields, and create auditable records. A chapter-authoring route is appropriate when the main requirement is to turn business materials into complete sections using an enterprise template. Both routes can be connected in one application, but field ownership and acceptance criteria must remain separate.

| Dimension | Structured reporting route | Chapter finalization route |
| --- | --- | --- |
| Input format | JSON metrics, dates, departments, and document statuses returned by business APIs | Meeting notes, operating reviews, project briefs, and other source materials |
| Field constraints | reportDate, deptId, metricName, metricValue, compareRate, dataSource | reportTitle, chapterNo, chapterTitle, sourceDoc, templateStyle, audience |
| Processing path | HTTP retrieval, field validation, text assembly, and limited AI explanation of exceptions | Prompt and material assembly, AI-generated sections, and column-based organization |
| Output structure | Metric tables, exception summaries, daily report text, and writeback payloads | Cover details, section headings, paragraphs, risks, recommendations, and facts to verify |
| Output style | Fixed fields and short statements for system records and message delivery | Enterprise-template formatting with complete paragraphs for review and archiving |
| Maintenance owner | The business system owns APIs, metric definitions, authentication, and writeback | The application configuration owner manages templates, prompts, source scope, and style |

The decision sequence starts with data origin. If order, inventory, customer-service, finance, or project data must be read under permissions, the API, parameters, authentication, and response fields are confirmed before report fields are defined. The next question is writeback. If results must enter tickets, group bots, reporting platforms, or business databases, field names, null handling, and retry behavior belong in the structured route. The final question is formal presentation. Outputs for executive review that require headings, paragraphs, risk language, and approved wording use the chapter route.

The switching boundary is field stability and material completeness. When metric fields are stable and definitions are clear, the API should perform calculation and filtering, while the workflow handles requests, assembly, and limited interpretation. Frequently changing definitions or missing APIs should not be absorbed into text templates; the business side should first provide a reliable data service. The model is used for writing only when source materials are sufficient. Sparse figures or missing date ranges should produce a missing-information list rather than unsupported content.

## Defining Two Input Types and Field Contracts

The first input type is internal system data. The HTTP Request node sends requests to a specified address. Params, Headers, and Body configuration follow the same pattern as API debugging tools such as Postman and Apifox, and global variables, system variables, and upstream node outputs can be inserted into the address, headers, parameters, and request body. For daily reports, reportDate can represent the statistical date, deptId the department, metricName the metric, metricValue the current value, compareRate the period-over-period or year-over-year rate, and dataStatus the retrieval status.

The second input type is original business material, such as weekly meeting notes, customer-feedback excerpts, project progress statements, and operating-review comments. sourceDoc identifies the material source, reportTitle identifies the report, chapterNo and chapterTitle identify the section position, templateStyle identifies the enterprise template, and audience identifies the reader group. Materials may be uploaded through the start node or referenced through accessible links. Source names and date ranges should be preserved before writing so reviewers can trace claims.

## Retrieving Structured Data and Generating Drafts

The structured route begins with an HTTP request to the internal API using date, department, and token parameters. After the response is received, the workflow places metric values, comparison rates, exception thresholds, and data sources into a fixed template. The [Text Editor workflow node](https://doc.fastgpt.io/guide/build/workflow/nodes/text_editor) writes fixed text and inserts upstream variables in the editing area. At execution time, it returns a string result that can be passed to AI Chat, HTTP Request, or a designated reply. It is suitable for prefixes, fields, line breaks, and fixed sentences, but it does not perform numerical calculation or structural conversion.

A daily-report draft can use four output columns: a core metric table with metric name, current value, and comparison rate; an exception summary for threshold breaches; operating conclusions limited to changes supported by available data; and confirmation items for null values, API failures, and unclear definitions. Weekly and monthly reports can reuse the same fields, extend reportDate into startDate and endDate, and add periodType to distinguish reporting periods.

## Writing Chapters and Producing Formatted Reports

The chapter route is designed for enterprise-template writing. The Text Editor node first assembles role, task, output columns, source scope, and prohibited behavior into a prompt, then inserts sourceDoc, templateStyle, audience, and other variables in the required positions. The [AI Chat workflow node](https://doc.fastgpt.io/guide/build/workflow/nodes/ai_chat) calls the model using the current question, prompt, and selected context. Its primary outputs are the AI response and new context. The prompt can define the task, response format, and permitted evidence range.

A formal report should use five fixed sections: cover information containing report title, period, department, and preparation date; chapter body text rendered as continuous paragraphs by chapterNo; key findings citing only verifiable facts from the materials; risks and recommendations stated separately, with recommendations tied to trigger conditions; and facts to verify where sources are missing or figures conflict. When AI output is hidden, the response can still be passed to downstream nodes, allowing a draft to enter validation or assembly before a display decision is made.

## Handling Writeback Models and Maintenance Ownership

After formatted content is complete, an HTTP node can write reportId, chapterNo, chapterTitle, contentHtml or contentMarkdown, and reviewStatus back to a document, ticket, or reporting system. The writeback payload should be separated from report prose: prose serves readers, while writeback fields represent system state. If retrieval fails, fields are empty, or the model returns no content, error details should remain in node outputs and a pending record should be created.

In private deployments, FastGPT uses AI Proxy to connect OpenAI-compatible endpoints, local inference frameworks, and third-party providers through one integration layer. It centrally manages channel routing, load balancing, and invocation logs for language, indexing, reranking, and speech models. Administrators maintain available channels in model configuration; at least one language model and one indexing model are required for normal operation. Entry points and parameters are described in [Model Configuration](https://doc.fastgpt.io/self-host/config/model/intro).

Maintenance is divided by node ownership. Business-system owners maintain endpoint addresses, authentication, metric definitions, and writeback status. Application owners maintain field mapping, text templates, prompts, section structure, and exception branches. Report reviewers confirm sources, numerical definitions, and formal wording. The [HTTP Request workflow node](https://doc.fastgpt.io/guide/build/workflow/nodes/http) connects systems, Text Editor provides deterministic formatting, and AI Chat performs constrained writing. With these responsibilities separated, daily, weekly, monthly, and ad hoc reports can share one auditable process.
