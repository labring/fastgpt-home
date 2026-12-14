---
title: Collection Permissions and Auth Path Matrix: External Support vs. Internal Policy
slug: /en/compare/support-vs-policy-qa-permissions-and-auth
page_type: matrix
source: https://doc.fastgpt.io/guide/dataset/collection_permission
source_type: 深度场景内容
meta_title: Collection Permissions and Auth Path Matrix Guide
meta_description: Compare external support and internal policy assistants across collections, sharing, identity, search filters, permissions, and deployment validation.
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-04","article_id":"W21-matrix-04-en","language":"en","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"support-vs-policy-qa-permissions-and-auth","source_file":"决策矩阵-W21/英文/W21-matrix-04-en.md","sha256":"9c6141942a3d6018dc5cf9af6d9639224fa51be404d1a91cce42a360687cca3c","meta_title":"Collection Permissions and Auth Path Matrix Guide","meta_description":"Compare external support and internal policy assistants across collections, sharing, identity, search filters, permissions, and deployment validation.","paired_zh_sha256":"8d9e9e2b436f42a220c9fdd853363a384d3e106e820f62d96ffe387b3a386a5c"},"editorial_notes":["**Source**: \"Collection Permissions and Auth Path Matrix: External Support vs. Internal Policy\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Collection Permissions and Auth Path Matrix: External Support vs. Internal Policy

External customer support and internal policy question answering can both use FastGPT knowledge bases, workflows, and application publishing, but they differ in access subject, data boundary, publishing entry, and audit requirements. External support primarily handles anonymous or customer-identity product questions through public share links, embedded scripts, or controlled business-system entries. Internal policy assistants serve employees and may cover HR, finance, legal, and R&D rules, so organizational identity, knowledge-base read permission, collection permission, and retrieval filters must form a verifiable chain. Selection should first identify the audience, then data sensitivity and calling identity, and finally the publishing method. This prevents internal policies from appearing through public entries and avoids forcing enterprise login on support visitors.

| Dimension | External Product Documentation AI Support | Internal Policy and Training Q&A Assistant |
| --- | --- | --- |
| Audience | Customers, prospects, and visitors asking about features, pricing, delivery, and troubleshooting | Employees, department members, and managers asking about policies, processes, training, and internal rules |
| Data Scope | Public product manuals, FAQs, release notes, and service policies | Internal travel, reimbursement, attendance, contract, and training data, potentially with departmental or sensitivity differences |
| Collection Organization | Tagged by product line, customer type, and public level to constrain support retrieval | Tagged by department, business domain, and sensitivity, with folder or file permission isolation |
| Access Identity | Anonymous visitors, identities passed from customer systems, or calls wrapped by a business backend | Enterprise login users, department members, and knowledge-base collaborators whose calling identity is recognized by the permission system |
| Publishing Path | Public share links, web embedding, and business-system calls; entries should connect only to public collections | Intranet entries, enterprise identity systems, restricted sharing, or system integration; entry and permissions are both narrowed |
| Validation Focus | Component reachability, public-data recall, exclusion of unauthorized data, and fallback answers for empty results | Login identity propagation, simultaneous knowledge-base and collection permission checks, tag filtering, and traceable cited sources |

## How Business Data Determines Application Design

A product-documentation support assistant benefits when source material is public, questions are repetitive, and answer boundaries are clear. Installation guides, feature descriptions, troubleshooting procedures, and service terms can be separated into collections, while a workflow uses a dataset-search node to recall citations. If multiple product lines share one knowledge base, the [Collection Tag System and Scope Filtering](https://doc.fastgpt.io/guide/dataset/collection_tags) guide describes orthogonal tags for department, product, and sensitivity to reduce irrelevant chunks.

An internal policy assistant benefits from the natural correspondence between data and organizational authority. HR policies serve employees, finance reimbursement rules may vary by department or role, and legal templates require narrower access. FastGPT documentation states that accessing data requires both knowledge-base read permission and the corresponding collection permission. Collection permission controls access to individual files and folders inside a knowledge base and is a commercial capability. A knowledge-base administrator should plan collaborators before enabling file-level permissions, rather than relying only on prompt-based restrictions.

## Non-Interchangeable Selection Sequence

The first decision is audience. Visitors do not need knowledge of the organization chart, so support entries should lower friction; employee assistants must identify a real organizational identity. The second decision is data classification: public material enters support collections, internal material enters policy knowledge bases, and folders or collections are split when sensitivity differs. The third decision is publishing entry: public links or embedded components for support, and enterprise intranet, unified login, or backend proxy for internal assistants. The fourth decision is the retrieval node. The [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) can select one or more knowledge bases using the same vector model and control recall through searched content, tag filters, similarity threshold, reranking, and citation limits.

The fifth decision is permission composition. Internal scenarios cannot rely only on knowledge-base membership. File, folder, inherited, and independent states must be checked according to [Collection Permission Control](https://doc.fastgpt.io/guide/dataset/collection_permission). Inherited collections follow parent changes; independent collections retain their own configuration; disabling collection permission returns files and folders to knowledge-base permissions. The sixth decision covers empty-result and failure branches. Knowledge-base citations are output as an array and may have zero length, allowing the workflow to continue to clarifying questions or fixed replies rather than inventing answers.

## Deployment Component Inventory and Connection Records

Private deployment validation should record components, data flow, calling identity, and API acceptance. Core components include the FastGPT application service, PostgreSQL relational database, PgVector or Milvus vector database, object storage, model-provider services, and login or proxy services used for enterprise identity. PgVector normally uses a single container and is suitable for moderate vector validation; Milvus 2.5.16 or later is appropriate for larger expansion scenarios, with hardware capacity determined by load testing. Model access is configured through Admin, Model Providers, with available quotas confirmed for embedding, rerank, and chat models.

Connection records should capture one real question-and-answer exchange: a client opens a share link or business entry; the entry sends a request to the FastGPT application; the workflow start node receives the question; the dataset-search node sends calling identity, knowledge-base ID, searched content, tag filters, and search parameters; the permission service checks both knowledge-base read permission and collection permission; the vector database returns candidates; reranking runs as configured; the node outputs a citation array; the AI chat node generates an answer from chunks; and the client receives the answer, source citations, or an empty-result branch. Each record should include time, application ID, collection ID, calling identity, matched tags, permission decision, and request ID.

## API Identity and Field Notes

API validation should not begin with excessive fields. Identity and data boundary come first. Anonymous support requests may be accepted by a public application but must connect only to public collections. When a business system passes a customer identity, the backend should retain the relationship between customer and product permissions before determining searchable product tags. Employee assistant requests must carry an enterprise-login user identity or be exchanged by a trusted backend into a calling subject recognized by FastGPT. The server then checks knowledge-base collaborator status, file permissions, and folder inheritance for that subject.

At minimum, fields should cover application ID, knowledge-base ID, collection or folder ID, user identifier, search text, tag conditions, similarity threshold, rerank switch, citation limit, citation array, error message, and run details. Tag field types include option, number, and date, and operators must match field type. Options fit fixed categories, numbers fit range comparisons, and dates fit time-sensitive material. Searched content accepts a string array and can reference the start node's user question or upstream generated content.

## Switching Cost and Applicability Boundaries

Switching from public support to an internal policy assistant mainly costs identity integration, permission snapshots, data reclassification, and entry reconstruction. Larger datasets require more initialization time when collection permissions are enabled. Existing files copy the current knowledge-base collaborator configuration, after which some collections remain inherited and others receive independent authorization. Tags also need reorganization; product, department, and sensitivity should not share one ambiguous label.

Switching from an internal assistant to public support requires migrating public material, removing internal collaborator dependencies, deleting confidential tag conditions, and retesting every entry with an anonymous account. Share links reduce friction, but link reach must match collection scope. Web embedding suits websites and help centers; business-system calls suit scenarios that pass customer identity. Either path should retain evidence of component connectivity, data flow, calling identity, API acceptance, permission decisions, and citation results for operations, security, and business acceptance.

Deployment behavior and permissions depend on your FastGPT version and configuration.
