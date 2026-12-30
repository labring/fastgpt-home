---
title: Deterministic Branch Rules vs. LLM Semantic Comparison in Contract and Document Review Matrix
slug: /en/compare/contract-branch-rules-vs-semantic-review
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/nodes/content_extract
source_type: 深度场景内容
meta_title: FastGPT Deterministic Rules vs LLM Contract Review
meta_description: Combine deterministic FastGPT branch rules for amount and date thresholds with quoteList RAG and LLM semantic comparison in enterprise contract review.
delivery_metadata: {"source_front_matter":{"task_id":"W22-matrix-09","article_id":"W22-matrix-09-en","language":"en","content_type":"matrix","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"contract-branch-rules-vs-semantic-review","source_file":"决策矩阵-W22/英文/W22-matrix-09-en.md","sha256":"d80ef9fde44ec46d8311ca6cdabf7abe6901b79be541a27cd635a92eebc8d75a","meta_title":"Deterministic Branch Rules vs LLM Semantic Comparison","meta_description":"Compare deterministic IF/ELSE branch rules with LLM semantic comparison and knowledge-base retrieval for contract, invoice, and payment review workflows.","paired_zh_sha256":"c8bf0df5042ac9553b5a6407f45244326538773cbd48aedc2b8206d952811b57"},"editorial_notes":["**Source**: \"Deterministic Branch Rules vs. LLM Semantic Comparison in Contract and Document Review Matrix\" is compiled and verified against FastGPT v4.18.1 official documentation as of 2026-12-15; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, contract review workflow, deterministic branch rules, LLM semantic comparison, quoteList RAG, document audit
---

# Deterministic Branch Rules vs. LLM Semantic Comparison in Contract and Document Review Matrix

Automated first-pass review of enterprise contracts and transaction documents should separate evidence, rule execution, and human approval. Original contract text, invoices, acceptance certificates, and other business records serve as evidence. Deterministic condition branches handle mandatory fields, amount thresholds, date sequence, party consistency, enumerations, and other hard requirements. LLM semantic comparison and knowledge-base retrieval handle missing clauses, wording deviations, similar risk patterns, and other context-dependent issues. The final decision to accept a transaction remains in a human review field. FastGPT v4.18.1 workflow nodes can orchestrate this process. In private deployments, an administrator configures model services under Admin → Model Providers.

| Dimension | Deterministic condition branch | LLM semantic comparison |
| --- | --- | --- |
| Input form | Extracted contract fields, document fields, and enumerated values | Contract text, clause excerpts, internal policies, and risk knowledge bases |
| Field constraints | Predefined keys, types, required status, enumerations, and default values | Retrieved excerpts, source metadata, prompts, and target JSON field constraints |
| Processing chain | Content extraction feeds the judge node, which evaluates IF and ELSE branches in order | Dataset search returns citations, then content extraction or a chat node forms a semantic opinion |
| Output structure | Pass, fail, manual escalation, and a list of unmet conditions | Risk clauses, matching policy basis, difference notes, confidence level, and human decision field |
| Maintenance owner | Legal and finance teams maintain rules; workflow administrators maintain branches | Legal teams maintain the knowledge base; prompt owners maintain field descriptions and review standards |
| Suitable boundary | Stable, enumerable, calculable criteria requiring strong audit trails | Variable wording requiring contextual interpretation and similar-risk assessment |

Evaluation should begin with material completeness, followed by field type and required-field validation, then hard rules for amounts, dates, and parties. If a hard rule fails, the workflow returns the reason immediately and must not grant semantic approval. After hard rules pass, the system searches internal policies, contract templates, and risk libraries for semantic comparison. If retrieval returns no evidence, the workflow enters a supplementary-material or manual-judgment branch, preventing unsupported material from being presented as a model opinion. The boundary is determined by rule expressibility: conditions that can be stated through fixed fields, operators, and comparison values belong in the judge node; conditions requiring contextual interpretation, clause similarity, or natural-language differences belong in the semantic chain.

## Defining Two Input Material Groups and Fields

The first input group contains contract body text and contract ledger fields, such as contract_id, party_a, party_b, sign_date, effective_date, expiry_date, contract_amount, currency, payment_terms, and seal_status. The second group contains reimbursement or payment documents, with fields such as invoice_no, invoice_amount, tax_rate, acceptance_date, purchase_order_no, budget_code, and bank_account. A shared match_id links the two groups and prevents cross-document mismatches.

The contract risk knowledge base stores standard clauses, prohibited clauses, approval policies, and historical risk cases. Before ingestion, materials should be segmented and assigned permissions and validity periods. Retrieval results are evidentiary citations only and are not equivalent to approval decisions. The [Text Content Extraction Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/content_extract) can constrain model output to JSON through prompts. Target fields can use string, number, boolean, array, and object types, and can be marked as required or assigned default values, making the node suitable for converting source text into fields needed by downstream rules.

## Routing Documents Through Deterministic Rule Checks

The rule path starts with recognized text from uploaded files or upstream text, passes it through a content extraction node to generate fixed fields, and then enters the [Condition (IF/ELSE) Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/tfswitch). The judge evaluates variables through IF conditions and supports AND, OR, multiple branches, and ELSE. Branches are checked in sequence, and the first matching branch runs. A string output named Judgment Result indicates the selected branch.

Typical branches can check, in order, whether a contract number or invoice number is missing; whether contract amount is lower than invoice amount; whether the effective date is later than the acceptance date; whether the bank account differs from the registered account; whether currency is outside the allowed enumeration; and whether the seal status is unsigned. Each branch references only extracted fields and fixed comparison values, and outputs the triggered rule code, current field value, comparison standard, and recommended action. Amount comparisons require numeric-convertible inputs, and regular expressions must use valid syntax. During testing, both matching and non-matching samples should be prepared, and run details should be checked for variable types, judgment results, and downstream-node behavior.

## Running Semantic Comparison Through Retrieved Evidence

The semantic path addresses payment cadence, breach liability, confidentiality obligations, auto-renewal, dispute resolution, and similar passages in contract text. The workflow first forms retrieval content from the contract number, contract type, and clauses under review, then calls the [Dataset Search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search). The node can search one or more knowledge bases using the same vector model and returns a Dataset References array. The array may have a length of 0; an empty array means no usable excerpt is available, and the workflow can still continue.

When retrieval results enter a content extraction or AI chat node, the prompt should require itemized outputs for clause_name, contract_text, matched_policy, risk_type, difference, risk_level, evidence_id, and manual_opinion. risk_level is restricted to low, medium, or high, and evidence_id must come from retrieved excerpts. If no citation exists, the output should state “basis to be supplemented” rather than inventing a policy name. The model summarizes differences, while the judge node can still use risk level to determine whether manual escalation is required.

## Formatting Outputs and Preserving Human Decisions

A first-pass review result should use four sections. The first, Material Evidence, lists contract files, invoices, acceptance certificates, retrieval excerpt IDs, and sources. The second, Rule Execution Result, lists rule codes, triggered fields, comparison values, and judgments. The third, Semantic Comparison Opinion, lists clause names, contract excerpts, matched policies, difference explanations, and risk levels. The fourth, Human Conclusion, provides four options—approve, return for correction, reject, and escalate—and leaves space for the reviewer’s comments.

Machine output must not issue final approval. Low-risk documents that pass every rule may enter a review queue. Medium- or high-risk documents, empty-evidence cases, conflicting fields, or outputs without model citations enter the manual queue. Legal teams maintain rule codes and the risk knowledge base; finance teams maintain amount, tax-rate, and budget fields; workflow administrators own node connections, exception branches, and permission testing. This division lets an open-source, privately deployable platform provide auditable workflow orchestration while approval responsibility remains with internal enterprise roles.
