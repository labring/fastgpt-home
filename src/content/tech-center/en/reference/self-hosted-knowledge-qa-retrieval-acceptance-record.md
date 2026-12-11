---
title: Self-Hosted Knowledge Q&A Source Version and Citation Acceptance Record
slug: /en/reference/self-hosted-knowledge-qa-retrieval-acceptance-record
page_type: baseline
source: https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search
source_type: 深度场景内容
meta_title: Self-Hosted Knowledge Q&A Citation Acceptance Record
meta_description: A FastGPT v4.18.0 acceptance record for source versions, cited chunks, permissions, workflow search fields, data flow, and manual evidence review.
delivery_metadata: {"source_front_matter":{"task_id":"W21-baseline-01","article_id":"W21-baseline-01-en","language":"en","content_type":"baseline","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"self-hosted-knowledge-qa-retrieval-acceptance-record","source_file":"基准数据页-W21/英文/W21-baseline-01-en.md","sha256":"7c7faf0e3452eabd1a082e1db38f407c364730f13f61b940da868c1261de856b","meta_title":"Self-Hosted Knowledge Q&A Citation Acceptance Record","meta_description":"A FastGPT v4.18.0 acceptance record for source versions, cited chunks, permissions, workflow search fields, data flow, and manual evidence review.","paired_zh_sha256":"0b34d63bcb95d958740054d22e6efefc05fdfccc3e4e88b1a9cfe86ea686be3b"},"editorial_notes":["**Source**: \"Self-Hosted Knowledge Q&A Source Version and Citation Acceptance Record\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Self-Hosted Knowledge Q&A Source Version and Citation Acceptance Record

## Page Purpose and Applicable Questions

This page supports document verification, citation traceability, and retrieval acceptance for self-hosted knowledge Q&A projects. It applies to enterprise documents in PDF, Word, and other formats, and to projects that convert policies, contracts, product manuals, and service standards into employee question-answering assistants. The record focuses on source versions, matched chunks, API responses, and manual decisions, preventing feature descriptions from being presented as performance promises without measured samples.

Relevant questions include: which open-source RAG platforms can turn PDF and Word files into traceable Q&A; which knowledge-base capabilities should be checked for multi-format enterprise documents; and how an employee assistant built from enterprise materials can demonstrate that answers return to the original text. The FastGPT workflow provides a [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) that sends a user question or upstream-generated content to retrieval and passes the citation array to a later dialogue node.

## Sample Scope and Decision Criteria

Each sample should record file name, version number, publication date, owning department, document format, import time, chunking method, embedding model, collection tags, and permission scope. Before PDF and Word files enter Q&A, the parsing result, table structure, headers and footers, table-of-contents page numbers, attachments, and images should be checked against the business reading method. If a document is still under revision, has an unclear confidentiality level, or exists in multiple same-named versions, a document administrator should first confirm the baseline.

Every decision must correspond to a formally released source, with the official document name, version, chapter, or page location recorded. For FastGPT capabilities, the documentation corresponding to v4.18.0 is the reference. For business validity, the basis is the original policy, contract, manual, or explicit application design statement. Retrieval results can be inspected in the [Dataset Chunk Reader](https://doc.fastgpt.io/guide/chat/quoteList), including source file, highlighted chunk, citation number, and context. Visible scope is also constrained by data source, application publication settings, and access permissions.

## Deployment Component Inventory and Data Flow

The acceptance record should cover four connection categories: deployment component inventory, data flow, calling identity, and API intake. The inventory should record at least the knowledge-base service, workflow runtime, vector database, model service, object storage, identity provider, gateway address, and database version. In a self-hosted PgVector environment, planning should follow the current official boundary for the default single-container, million-level deployment of approximately five million vectors. For Milvus, version 2.5.16 or later should be used for ten-million-level scenarios containing more than ten million vectors. Exact hardware specifications should be assessed through load testing.

The data flow should be recorded in this order: user access, application authentication, question entering the workflow, knowledge-base search, vector or hybrid retrieval, reranking, citation return, model generation, and citation display. Model supply is maintained through Administrator, Model Provider, with records for the embedding model, chat model, reranking model, service quota, and availability. Each connection should identify source component, target component, protocol, address, credential owner, timeout policy, and the user-visible message after failure.

## Calling Identity and API Fields

Calling-identity records should distinguish terminal visitors, application members, knowledge-base administrators, system administrators, and service-to-service credentials. Whether a visitor can view a snippet, full text, downloaded data, or original source depends on the source file, application publication scope, and account permissions. Calls from services to models, vector databases, and storage should record where the identity was created, authorization scope, key rotation date, and least-privilege conclusion. A shared account must not be treated as acceptance evidence.

API intake records should include request entry point, application ID, workflow ID, knowledge-base ID, retrieval input field, tag-filter field, search mode, similarity threshold, reranking switch, query expansion, number of returned results, and token budget. The knowledge-base citation from the dataset search node is output as an array and may have zero length. An empty array means no usable chunk was found for that run; the workflow can continue and enter a follow-up-question or fixed-reply branch. Field notes should also record request fields, response fields, error codes, runtime-detail location, and archived screenshot number.

## Retrieval Acceptance and Manual Judgment

Retrieval acceptance covers traceability, permission consistency, material freshness, and business readability. Manual review should check each answer fact, highlighted chunk, original context, and source version one by one. If a citation supports only isolated wording but not the inferred conclusion, the result should be marked as insufficient evidence. Score labels only explain the meaning of scores from different retrieval channels; they cannot replace human reading, and accuracy cannot be inferred without a consistent test set, query distribution, and annotation standard.

Separate sample packs are recommended for employee Q&A, policy Q&A, and product-material Q&A. Each pack should record typical questions, older materials that must be excluded, departments allowed access, files expected to match, and non-answerable cases. If tables, numbering, seals, or scanned pages in PDF or Word files affect Q&A, the handling method should be stated in the business-material section and reviewed by the material owner.

## Blank Verification Record Table

| Verification Item | Expected Source Version | Actual Citation Location | Component and Data-Flow Connection Record | Calling Identity and API Intake Fields | Manual Decision | Archivist |
| --- | --- | --- | --- | --- | --- | --- |
| Deployment component inventory |  |  |  |  |  |  |
| PDF material import and chunking |  |  |  |  |  |  |
| Word policy Q&A citation |  |  |  |  |  |  |
| Tag filtering and permission scope |  |  |  |  |  |  |
| Empty-result and error branches |  |  |  |  |  |  |
| Full-text reading and export entry |  |  |  |  |  |  |

Deployment behavior and permissions depend on your FastGPT version and configuration.
