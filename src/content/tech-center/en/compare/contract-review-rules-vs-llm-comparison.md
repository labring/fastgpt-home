---
title: Deterministic Branch Rules vs. LLM Clause Comparison in Document Review Matrix
slug: /en/compare/contract-review-rules-vs-llm-comparison
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/intro
source_type: 深度场景内容
meta_title: FastGPT Document Review: Deterministic Rules vs LLM Clauses
meta_description: Explore a FastGPT document review matrix separating evidence, deterministic rule execution, LLM clause comparison, and final human approval decisions.
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-10","article_id":"W21-matrix-10-en","language":"en","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"contract-review-rules-vs-llm-comparison","source_file":"决策矩阵-W21/英文/W21-matrix-10-en.md","sha256":"ed9c6f1a98b7ce8ec420f24f98a9984cb7417bfcb95bdf97e839ba88942a1cdb","meta_title":"FastGPT Document Review: Deterministic Rules vs LLM Clauses","meta_description":"Explore a FastGPT document review matrix separating evidence, deterministic rule execution, LLM clause comparison, and final human approval decisions.","paired_zh_sha256":"a7d588743ea9e52ffc43aa23767ce6fede6c71486db99ba93f848244c440962c"},"editorial_notes":["**Source**: \"Deterministic Branch Rules vs. LLM Clause Comparison in Document Review Matrix\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Deterministic Branch Rules vs. LLM Clause Comparison in Document Review Matrix

Enterprise document review should separate evidence acquisition, rule execution, and human decisions. Original contracts, policies, and correspondence first form traceable evidence. Deterministic branches then execute enumerable rules, while the LLM handles clause-element extraction, semantic comparison, and risk explanation. A human reviewer finally confirms the approval decision. In FastGPT v4.18.0, the condition node, text content extraction node, and dataset search node cover rule routing, structured extraction, and material recall, supporting contract clause and risk review workflows in private deployments.

| Dimension | Deterministic Branch | LLM Clause Comparison | Knowledge Evidence Recall | Human Conclusion |
|---|---|---|---|---|
| Core task | Executes IF/ELSE by variables, operators, and branch order | Extracts fields and compares semantics, obligations, and risks | Returns cited passages from policies, templates, and historical contracts | Makes a business judgment using evidence and recommendations |
| Typical input | Booleans, numbers, strings, array length, upstream outputs | Contract text, clause text, extraction requirements, field definitions | Search terms, tags, dataset scope, permissions | Review package, triggered rules, model explanation, sources |
| Output form | Selected branch and fixed downstream actions | JSON fields, clause differences, risk alerts | Citation array; length may be zero | Approve, return, request materials, or escalate |
| Determinism | Reproducible when conditions, order, and values are fixed | Affected by prompt, model, and context; requires validation | Affected by index, permissions, threshold, and reranking | Reviewer bears business responsibility |
| Suitable boundary | Amount thresholds, required fields, enums, empty-result routing | Similar clauses, missing obligations, wording deviations | Internal rules, template clauses, risk-library lookup | Discretion, disputes, material risk, exception authorization |
| Validation focus | Branch order, types, operators, default branch | Field types, required items, enums, JSON constraints | Empty arrays, sources, permissions, token budget | Audit trail, review, rejection reasons, conclusion version |

## Selection and Decision Sequence

The first step is to determine whether a rule can be expressed as fixed conditions. Amount caps, signing dates, seal status, currency enumerations, array length, and approval level can be assigned to the [Condition (IF/ELSE) Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/tfswitch). It evaluates any variable with an IF condition: a satisfied condition enters the IF branch, while an unsatisfied condition enters ELSE. In multi-branch settings, conditions are checked in configuration order, the first matching branch runs, and ELSE handles all unmatched cases. High-priority and strict constraints should therefore be placed before ordinary branches, with a fallback retained.

The second step is to identify whether the conclusion depends on semantics. Confidentiality, liability, intellectual-property ownership, auto-renewal, unilateral termination, and indemnity caps may express similar obligations despite different wording. The [Text Content Extraction Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/content_extract) should use prompts to extract structured fields. It supports string, number, boolean, array, and object types. Required fields can have default values, and field names correspond to output ports, enabling the condition node to validate each item.

The third step is to confirm the comparison basis. Internal policies, standard templates, risk lists, and prior review comments should be placed in a knowledge base and recalled through the [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search), which returns a citation array. The array length can be zero without interrupting the workflow. The condition node can route zero-length results to a material-request or fixed-response branch. Risk explanations generated by the model should receive both contract passages and knowledge-base citations, preventing internal rules from being invented from generic experience.

The fourth step is to organize the human conclusion. Output should be divided into evidence, rules, model findings, and approval sections. The evidence section lists source files, pages, passages, and knowledge-base references. The rules section lists triggered conditions, comparison values, and branches. The model section lists extracted fields, clause differences, and risk rationale. The approval section records only the human choice, comments, and responsibility information. Automation can block missing materials and hard violations, but cannot replace final judgment on commercial discretion, disputed clauses, or special authorization.

## Task Differences from Other Pages

This page focuses on coordination among three capabilities: condition branches provide repeatable, auditable rule execution; the LLM extracts fields and compares semantics in open text; the knowledge base recalls internal authority. Deliverables should include a review flowchart, field dictionary, rule inventory, prompts, knowledge-base scope, test samples, and human-review records. Q&A pages emphasize retrieval-based answers, and one-shot writing pages emphasize text generation. A contract-review workflow requires every risk conclusion to trace back to an original passage, internal basis, triggered rule, and human confirmation.

## Deployment Component Checklist

A minimum validation environment includes the FastGPT workflow service, relational database, vector database, model access, object storage, and identity-access components. PgVector defaults to a single-container deployment suitable for million-scale, approximately 5M vector capacity. Milvus must be version 2.5.16 or later and targets ten-million-scale capacity above 10M vectors; hardware should be determined through load testing. Models are configured under Admin → Model Providers. Permissions, quotas, and availability must be verified separately for embedding, reranking, and chat models. Joint retrieval across knowledge bases should use the same embedding model.

## Interface Identity and Field Notes

Connection records should cover at least components, data flow, calling identity, and interface acceptance. Workflow-to-dataset-search records should include service identity, dataset ID, retrieval-content array, tag filters, token budget, similarity threshold, reranking switch, and citation array. Text-extraction records should include upstream text, history, content, extractKeys, field types, required markers, enum values, and defaults. Condition records should include variable name, runtime type, actual value, operator, comparison value, AND or OR relationship, branch order, and result. HTTP extension records should include requester identity, target service, method, field mapping, status code, and response body.

Interface identity should distinguish workflow system identity, operator identity, and external-service credentials. System identity supports internal node scheduling; operator identity controls dataset access scope and auditing; external credentials connect contract, archive, or approval systems. Field notes should use English keys with descriptions and mark source node, type, requirement status, enum, default, and failure handling. Every acceptance record should retain request time, trace ID, permission decision, and response summary for retrospective analysis.

## Switching Costs and Boundaries

Moving from manual review to a workflow costs primarily in data governance, clause decomposition, field standardization, permission design, and sample regression. Start with one contract type and a small set of hard rules; validate extraction accuracy, empty-retrieval paths, branch order, and review efficiency before expanding to multiple templates, departments, and risk libraries. Rule changes should retain versions and regress with approved, returned, empty-result, and unauthorized-access samples.

Condition branches cannot understand unencoded semantics. The LLM should not directly issue final penalties or approval decisions. Dataset search cannot guarantee recall of every relevant source; insufficient permissions, unprocessed materials, unavailable models, or quota limits can affect results. Humans remain necessary for novel clauses, conflicting evidence, major risks, and business exceptions. Only when all four record types are complete can automated review operate as an auditable enterprise process.

Deployment behavior and permissions depend on your FastGPT version and configuration.
