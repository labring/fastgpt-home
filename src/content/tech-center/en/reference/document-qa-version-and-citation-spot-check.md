---
title: Enterprise Document Q&A Input Version, Citation Excerpt, and Manual Spot-Check Record
slug: /en/reference/document-qa-version-and-citation-spot-check
page_type: baseline
source: https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search
source_type: 深度场景内容
meta_title: FastGPT Document Q&A Citation & Spot-Check Record
meta_description: Record enterprise document Q&A input file versions, quoteList citation excerpts, chunk-reader checks, and manual review conclusions in FastGPT deployments.
delivery_metadata: {"source_front_matter":{"task_id":"W22-baseline-01","article_id":"W22-baseline-01-en","language":"en","content_type":"baseline","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"document-qa-version-and-citation-spot-check","source_file":"基准数据页-W22/英文/W22-baseline-01-en.md","sha256":"487ebe8f74b19f24ae84de12eb74264209d5bbedc0ddb8ad90d480f5f8203208","meta_title":"Document Q&A Version, Citation, and Spot-Check Record","meta_description":"Record enterprise document Q&A input versions, workflow citation fields, chunk-reader checks, and manual review conclusions with a reusable six-row table.","paired_zh_sha256":"95a4ffede22ff62bcb661e8ce3192128f08ff2c9247666a878d115d614986ff8"},"editorial_notes":["**Source**: \"Enterprise Document Q&A Input Version, Citation Excerpt, and Manual Spot-Check Record\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, document Q&A spot-check, dataset version record, quoteList citation audit, chunk reader verification, RAG acceptance
---

# Enterprise Document Q&A Input Version, Citation Excerpt, and Manual Spot-Check Record

Verification for enterprise document Q&A begins with registering the version of the input material and ends with mapping cited excerpts to manual review conclusions. The same policy document can produce different answers before and after revision. If a record only states that the file was imported into the knowledge base, later reviewers cannot determine which material version supported a particular answer. This page defines field conventions for two input-material types, describes the workflow path and output fields, and provides a blank verification table for registering expected sources, actual citations, and manual review results. Without measured data, the page records only verifiable inputs and outputs and does not claim a performance benchmark.

## Defining Version Fields for Two Input Types

The first type is a fixed-layout policy document, commonly supplied as a PDF, such as a travel management policy or reimbursement rules. Required fields include file name, issuing department, effective date, version number, page count, and section title. PDF page numbers and section titles should be preserved during processing because they serve as anchors for citation location.

The second type is a continuously revised process document, commonly supplied as Word, such as onboarding guidance or approval-process instructions. Required fields include file name, reviser, revision date, version number, clause number, and applicability scope. Clause numbers can change across revisions, so the record should use the revision date together with the clause number rather than relying on title matching alone.

Both types require version registration before import and a retained relationship between the original file and processed result after import. Version number and effective date can be stored in collection tags or document metadata and used as retrieval filters to narrow the search scope.

## Mapping Workflow Processing and Output Fields

The processing path is organized as Start node, dataset search node, and AI chat node. The Start node receives the question. The dataset search node references that question as retrieval content. Retrieval content accepts a string array, and input type can be checked through editor prompts. The citation limit controls the returned-content budget in tokens. Search mode, similarity threshold, reranking, and query expansion are controlled by search parameters. The selected model and service must have valid permissions and available quota. Parameter details are available in the [Dataset search Workflow Node | FastGPT](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search).

The dataset search node outputs dataset citations as an array, and the array length may be 0. An empty array means that no usable chunk was returned; the workflow can continue, and a conditional branch can use array length to route to a follow-up question or fixed response. In the AI chat node, the user question references the Start node, the dataset citation input selects the search-node output, and the prompt requires answers to be based on retrieved material.

Output fields are citation number, source file name, version number, matched chunk text, chunk section or page, and retrieval score. The score can be viewed in dataset search testing or in the dataset-search run details for a conversation. Score meaning differs by retrieval channel, and the hover label provides an explanation.

## Verifying Citations Through Chunk Reader Positioning

After an answer is generated, selecting the source file name below the response opens the chunk reader. The reader highlights the current citation and provides citation numbers and navigation. The number indicates the current position, such as 1/2 or 2/2; navigation controls at the boundary are unavailable. When full-text permission is enabled, surrounding context near the highlighted chunk can also be read. Visible content is determined jointly by data source, application publishing settings, and access permissions. Verification should first confirm whether the facts in the answer match the highlighted content. Operational details are available in [Dataset Chunk Reader | FastGPT](https://doc.fastgpt.io/guide/chat/quoteList).

Review should distinguish three conditions: the cited chunk supports the answer; the cited chunk exists but the answer extends beyond its scope; or the citation array is empty while the answer still provides content. The third condition must be marked pending review and cannot be treated as a valid evidence-backed record.

## Completing the Blank Verification Record Table

The following template contains one row for each verification event and should be filled in during each actual run.

| Verification stage | Input material and version | Expected output fields or citation | Actual run record | Manual review conclusion | Owner |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |
|  |  |  |  |  |  |

Completion guidance: the input-material and version column records file name, version number, and effective date; the expected output fields or citation column records the expected section or page; the actual run record column records citation number, source file name, and retrieval score; the manual review conclusion column records supported, out of scope, or empty citation pending review.

## Separating Record Duties from Page Scope

This page handles input-version registration and citation verification, producing a fillable record and review conclusion. Unlike pages that describe the complete knowledge-base construction process, it does not provide full import procedures. It registers only the versions and citations involved in each check. The two input categories cover fixed-layout policy documents and continuously revised process documents. The fixed output fields—citation number, source, version, chunk, section, and score—support item-by-item comparison.
