---
title: External Product Support vs. Internal Employee Policy Q&A: Data Scope and Auth Matrix
slug: /en/compare/product-support-vs-employee-policy-data-access
page_type: matrix
source: https://doc.fastgpt.io/guide/dataset/collection_tags
source_type: 深度场景内容
meta_title: FastGPT External Support vs Internal Policy Q&A Matrix
meta_description: Compare FastGPT external product support and internal employee policy Q&A across dataset scope, collection tags, shareId channels, and tmbId permissions.
delivery_metadata: {"source_front_matter":{"task_id":"W22-matrix-04","article_id":"W22-matrix-04-en","language":"en","content_type":"matrix","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"product-support-vs-employee-policy-data-access","source_file":"决策矩阵-W22/英文/W22-matrix-04-en.md","sha256":"286cbd4d08fa834829574b2273238307ab4599495babb5c364c6c31e8cea5bcb","meta_title":"FastGPT External Support vs Internal Policy Q&A","meta_description":"Compare FastGPT external product support and internal employee policy Q&A across dataset scope, collection tags, workflow retrieval, and permissions.","paired_zh_sha256":"8eab67ae252189d39bbec209ad798aa8f60c0998c1f082221f160ab971e96407"},"editorial_notes":["**Source**: \"External Product Support vs. Internal Employee Policy Q&A: Data Scope and Auth Matrix\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, external product support, internal employee policy Q&A, collection tags, tmbId file permissions, shareId auth
---

# External Product Support vs. Internal Employee Policy Q&A: Data Scope and Auth Matrix

The selection boundary starts with three factors: whether users are anonymous, whether the materials may be published, and whether retrieval permissions must be validated per person. External product support serves customers and uses product manuals, release notes, FAQs, and service policies. Its answers should provide directly usable guidance, source citations, and clear handoff conditions. Internal employee policy Q&A serves current employees and uses employee handbooks, travel reimbursement rules, attendance and leave policies, training materials, and department notices. Its answers should emphasize policy clauses, applicability, effective dates, processing entry points, and responsible owners. Both applications can run in one FastGPT environment, but their data scope, tags, and authorization design should remain separate.

| Dimension | External Product Support | Internal Employee Policy Q&A |
| --- | --- | --- |
| Input material types | Product manuals, release notes, FAQs, service policies, incident notices | Employee handbooks, travel rules, attendance rules, training materials, department notices |
| Field conventions | Product line, version, public level, document date, applicable region | Department, confidentiality level, effective date, applicable role, policy number |
| Processing path | Search public collections, filter by product line and version tags, and use a fixed reply or agent handoff when no result is found | Verify identity first, filter by department, confidentiality level, and role tags, then apply collection permissions |
| Output structure | Answer, cited source, applicable version, follow-up questions, support handoff | Clause summary, applicable audience, process, effective date, responsible department, source link |
| Maintenance responsibility | Product, support, and documentation teams maintain public materials | HR, administration, finance, legal, and business teams maintain policy materials |
| Access control | Knowledge-base read access is granted to the support application; internal collections exclude public materials | Access requires both knowledge-base read permission and file or folder permission |

The decision sequence begins with access identity. Customers or unauthenticated visitors should reach only publicly releasable product materials, with retrieval narrowed by product line, version, and public-level tags. Employees must first be recognized within the organization, then evaluated by department, role, and confidentiality clearance; policy files are controlled through collection permissions. The boundary changes when a file contains internal pricing, unreleased features, personnel policy, or customer data: such a file belongs in the internal knowledge base. Internal material may be copied or adapted into the external support knowledge base only after redaction, approval, and confirmation of the approved external message.

## Defining Input Materials and Field Conventions

External support materials should retain stable metadata. Product manuals should record product line, model or version, language, applicable region, and document update date. FAQs should record the question, standard answer, applicable version, and expiration date. Service policies should record service scope, response time, exceptions, and effective date. These fields support retrieval filtering and answer presentation, preventing guidance from different versions from appearing in the same result set.

Internal policy materials should use management-oriented fields. An employee handbook can use Department: HR, Confidentiality: Internal, effective date, and applicable roles. A travel policy can use Department: Finance, reimbursement category, city tier, and policy number. Training content can use target audience, course version, required-course status, and completion requirements. FastGPT documentation recommends orthogonal tags based on organization, product, and security level. Tag attributes support options, numbers, and dates, with up to 64 selectable options per file. See [Collection Tag System and Scope Filtering](https://doc.fastgpt.io/guide/dataset/collection_tags).

## Designing Workflow Retrieval and Permission Paths

The external support workflow can use a start node, dataset search, AI conversation, conditional branch, and fixed reply. The dataset search node selects the public product knowledge base, uses the submitted question as retrieval content, and applies product-line, version, or public-level tag filters. When no result is found, the citation array length is zero and the workflow can continue through a conditional branch to follow-up questions, service-hour guidance, or human support.

The internal policy workflow adds identity information before retrieval. The start node receives employee identifier, department, role, or user group, and the workflow uses those values for knowledge-base selection and tag filtering. Files or folders are then constrained a second time through collection permissions. Official documentation states that access requires both knowledge-base read permission and the corresponding collection permission. In the permission inheritance tree, inherited collections follow parent changes, while independent collections retain their own configuration. See [Collection Permission Control](https://doc.fastgpt.io/guide/dataset/collection_permission).

The dataset search node can select one or more knowledge bases using the same vector model. Retrieval content accepts a string array, and the citation limit uses tokens to manage the returned content budget. Search mode, similarity threshold, reranking, and query expansion are controlled through search parameters. Inputs, tag filters, and citation outputs are described in [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search).

## Setting Output Sections and Answer Boundaries

External support pages should consistently display five sections: answer, applicable product and version, cited sources, unresolved-question entry point, and human-support conditions. Answers should cite only snippets from public collections. If the version is uncertain, the response should list applicable versions and recommend checking the order or device model. The value of the support scenario comes from alignment between source materials and application design: manuals explain features, FAQs consolidate common phrasing, policies define service limits, and workflows handle retrieval, citation, and handoff.

Internal assistant pages should display six sections: clause summary, applicable audience, process, required materials, effective date, and responsible department. Questions involving reimbursement deadlines, leave duration, approval levels, or compensation confidentiality must include a policy number or original source. Files that a user is not permitted to access must not be exposed through prompt instructions. The internal scenario benefits from department fields, confidentiality tags, effective dates, and collection permissions jointly constraining retrieval, reducing misuse of policies intended for other departments.

## Maintaining Ownership and Cross-Domain Switching Rules

For external materials, product managers confirm feature scope, technical writers maintain version accuracy, and support owners maintain common questions and handoff rules. After each release, new or changed files are processed first, followed by checks of tags, expiration dates, and cited answers. Retired files should be removed from public retrieval so customers cannot continue citing outdated versions.

For internal materials, the policy-owning department is accountable for content accuracy. HR, finance, legal, and other teams maintain their domains, while knowledge-base administrators maintain tag dictionaries, permission templates, and periodic reviews. During organizational changes, department tags, user groups, and folder inheritance should be checked first. When confidentiality increases, the collection should switch to independent permissions and collaborators should be reviewed. External support and internal assistants should not directly share raw collections; cross-domain use requires redaction, approval, and metadata reconstruction.

For privately hosted environments, the FastGPT open-source edition supports knowledge bases, workflows, and application orchestration. Collection permissions are a commercial capability and should be verified against the actual edition before procurement or version planning. In self-hosted deployments, model configuration is available through Administrator, Model Providers, with separate usable services and quotas prepared for language, indexing, and reranking models.
