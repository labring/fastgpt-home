---
title: Chunked Source Documents vs. Structured QA Pairs in Enterprise Knowledge Organization Matrix
slug: /en/compare/document-chunks-vs-structured-qa-pairs
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search
source_type: 深度场景内容
meta_title: FastGPT Chunked Documents vs Structured QA Pairs
meta_description: Compare FastGPT chunkSize source document ingestion with structured QA pairs across citation traceability, review workflows, and knowledge maintenance.
delivery_metadata: {"source_front_matter":{"task_id":"W22-matrix-03","article_id":"W22-matrix-03-en","language":"en","content_type":"matrix","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"document-chunks-vs-structured-qa-pairs","source_file":"决策矩阵-W22/英文/W22-matrix-03-en.md","sha256":"d6eeff14e03ed320f1d7e0cae654b83a009b4f670d06442e2d476c78052c8ac4","meta_title":"Chunked Documents vs QA Pairs for Knowledge","meta_description":"Compare FastGPT chunked source documents with structured QA pairs, covering fields, workflows, traceability, review, and maintenance boundaries.","paired_zh_sha256":"f1878648885225d6b34f9d7c93ce8d6e3ee5bf95a14eda9d133f12aaa34b5cc8"},"editorial_notes":["**Source**: \"Chunked Source Documents vs. Structured QA Pairs in Enterprise Knowledge Organization Matrix\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, chunked source documents, structured QA pairs, chunkSize, knowledge base organization, RAG data prep
---

# Chunked Source Documents vs. Structured QA Pairs in Enterprise Knowledge Organization Matrix

Use chunked source documents when the enterprise already has formal PDFs, Word files, or manuals and answers must cite page, section, or version. Use structured QA pairs when support scripts, onboarding answers, and reimbursement rules have stable boundaries and answers can be approved by business owners. The first method preserves source context and citations; the second converts knowledge into auditable question-and-answer records.

| Dimension | Chunked source documents | Structured QA pairs |
|---|---|---|
| Input format | Business originals such as PDF, Word, or Markdown, split by section or length | Approved questions, standard answers, and applicability records |
| Required fields | Collection name, source file, chunk text, indexing model, tags | Question, answer, category, status, owner, last updated date |
| Processing path | Import parsing, chunking, embedding, retrieval, reranking, citation return | Template preparation or workflow generation, review, item-level publishing |
| Output structure | Retrieved chunk array containing text and source metadata | FAQ section containing question title, answer body, and category |
| Maintenance owner | Data administrator replaces files and reviews chunks, permissions, tags | Policy owner approves wording and retires outdated entries |
| Best-fit boundary | Long, multi-version content requiring traceability | Frequent questions with short answers and controlled changes |

The decision sequence begins with whether a formal source file exists. PDFs and Word files containing complete clauses, tables, and version identifiers should be retained and chunked first; retrieval then passes matched passages and sources to the conversation node. The second check is whether an answer can stand alone. If the same question has different answers by department, city, or role, tags and applicability rules must be completed before QA generation. The third check is the update action. Policy revisions usually replace the file and reprocess content; support wording changes usually update individual QA records.

## Defining Two Input Types and Field Requirements

The first input type consists of original materials such as travel policy PDFs, procurement contracts, and product manuals. Each collection retains file name, material type, business department, version number, and effective date. Chunks retain body text, section heading, and source location. Tags restrict results by region, legal entity, or employee type. Retrieval content supports a string array, and citation limits use token budgets so long files do not consume excessive model context.

The second input type consists of FAQ records consolidated from tickets, meeting notes, and policy interpretations. Each record contains at least a question, standard answer, category, owner, status, and update date. Conditional guidance adds target audience, processing entry point, and validity period. Fields are finalized in a spreadsheet or business system before knowledge-base import. Answers include policy numbers and processing links, while reviewers remain accountable for the approved wording.

## Processing Long Documents and Returning Traceable Output

The long-document path starts with file import, followed by parsing, chunking, embedding, and knowledge-base storage. A workflow connects the start node, dataset search, AI conversation, and designated reply. The [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) can query one or more knowledge bases using the same vector model and returns a knowledge citation array. The array may be empty, and the workflow can continue through a fallback branch.

Recommended output fields are answer, cited source, applicable clause, and follow-up question. The answer is generated only from matched chunks. The citation displays file name, section, or chunk. When no match is found, the process enters a clarification branch. Search mode, similarity threshold, reranking, and query expansion are configured in search parameters. The calling identity must have knowledge-base access, and the model service must have available quota.

## Generating Structured QA Through Controlled Review

The QA path first consolidates ticket questions, standard replies, and policy clauses into a uniform table for business-owner review. Automated generation produces drafts only: candidate questions are extracted from long documents, assembled in a fixed format, rewritten by a language model, and then submitted for human confirmation. The [Text Editor Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/text_editor) inserts upstream variables into a template and returns a concatenated string for AI conversation, HTTP request, or designated reply nodes.

The FAQ output style includes question title, concise answer, processing route, applicability scope, and latest review date. Status values distinguish draft, active, and retired entries. When one question has multiple answers, the target-audience field separates them to prevent conflicting guidance from being retrieved. Numeric calculation or structural transformation belongs in a code execution node; text assembly handles template composition only.

## Managing Switching Boundaries and Shared Maintenance

When long documents repeatedly trigger fixed questions and an answer requires several passages to explain, the approved answer can be converted into a QA record. When QA answers begin citing many clauses, attachments, and version differences, the content should return to chunked long-document storage to prevent distortion from manual copying. Both paths can coexist in one assistant: QA retrieval supplies direct guidance first, then long-document retrieval supplies clause-level support, and the final response displays QA sources and file sources separately.

Maintenance cadence follows the update method. File replacement requires checks of parsing results, chunk boundaries, tags, and permissions. QA changes require owner approval, effective dates, and retirement records. Before launch, real questions are replayed to record unanswered cases, incorrect citations, and unauthorized visibility. Corrections are fed back into file versions or FAQ fields.
