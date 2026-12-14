---
title: Migrating Coze Workflows and Assets to FastGPT China Cloud Before Legacy Plans Retire
slug: /en/guide/coze-workflows-and-assets-to-fastgpt-china-cloud
page_type: deep
source: https://doc.fastgpt.io/developers/coze-migration
source_type: 深度场景内容
meta_title: Migrate Coze Workflows to FastGPT China Cloud
meta_description: Prepare authorized Coze assets for migration to FastGPT China Cloud, rebuild them in dependency order, and validate workflows before legacy plans retire.
delivery_metadata: {"source_front_matter":{"task_id":"W21-deep-01","article_id":"W21-deep-01-en","language":"en","content_type":"deep","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-workflows-and-assets-to-fastgpt-china-cloud","source_file":"深度内容-W21/英文/W21-deep-01-en.md","sha256":"56792d0bf5882a7b073ac9abd7e3664439a1d15062da055417043a2d140820a4","meta_title":"Migrate Coze Workflows to FastGPT China Cloud Free","meta_description":"Learn how to bypass the 49 CNY Coze export paywall using the read-only canvas API and rebuild workflows in FastGPT China Cloud before legacy plans retire.","paired_zh_sha256":"ac0cbc3e74cae8d9501743a06bb081023cb4cbdeea3976375c7985fddb172bcf","title":"Migrating Coze Workflows and Assets to FastGPT China Cloud Without the 49 CNY Export Paywall"},"editorial_notes":["**Source**: \"Migrating Coze Workflows and Assets to FastGPT China Cloud Without the 49 CNY Export Paywall\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# Migrating Coze Workflows and Assets to FastGPT China Cloud Before Legacy Plans Retire

Volcano Engine’s legacy Coze plans are scheduled to retire on 2026-12-31. Identify the workflows and assets you are authorized to migrate, then use the official migration workflow and `@fastgpt/cli` to rebuild them in FastGPT China Cloud at `cloud.fastgpt.cn`. Rebuild the dataset, toolFolder, skill, and agent trees in dependency order. Secrets, proprietary plugins, tabular knowledge bases, and external callbacks require manual configuration and smoke tests. FastGPT lists direct migration to self-hosted open-source instances on its roadmap. The migration tool currently supports FastGPT China Cloud only.

## 1. Announcement Timeline and Plan Boundaries

The migration window depends on the exact scope of the announcements. The notices published on 2026-10-29 and 2026-11-27 concern the currently sold Enterprise Standard, Enterprise Flagship, and Team plans. New-customer orders for those plans stop on 2026-11-30. Existing customers may continue renewing until 2027-12-31, and upgrades plus asset retention are planned for the first quarter of 2027. This is a commercial-plan adjustment, not a complete shutdown of the Coze platform.

The year-end retirement applies specifically to legacy Personal Pro, Enterprise, and Team plans purchased through Volcano Engine before 2026-01-19. Those legacy plans stop sale and renewal on 2026-12-31, and remaining account balances are refunded automatically under the stated rules. Separately, on 2026-11-05 Coze updated its credit unit, converting 25 legacy credits to one new credit. Under the 2026-11-12 personal-plan price notice, starting on 2026-11-14 Coze adjusted personal plan pricing and monthly credit allowances: monthly Personal Pro changed from 39.9 CNY to 49 CNY, and the second-month renewal of continuous monthly Personal Flagship changed from 179 CNY to 219 CNY. After the adjustment, exporting a workflow from the resource library in a personal free space displays a 49 CNY monthly Pro paywall, and some historical canvases may also show model-discontinuation warnings.

Therefore, enterprises and teams on Volcano Engine legacy plans should treat 2026-12-31 as the hard asset-migration deadline. Existing customers on currently sold Enterprise and Team plans can renew until the end of 2027, but earlier architecture migration can still reduce exposure to future credit and model changes.

## 2. Preparing Workflow Definitions and Resource IDs

Sign in to Coze and confirm that your account is authorized to migrate the workspace, workflows, and related assets. Follow [FastGPT’s Coze migration guide](https://doc.fastgpt.io/developers/coze-migration) to prepare the workflow definitions and resource files. Keep the original nodes, edges, parameters, and branch conditions available for validation.

Coze workflows and nodes can have 19-digit IDs that exceed JavaScript’s safe integer range. Preserve the original values when parsing workflow definitions and record them as strings in the source-to-target ID mapping.

Use `@fastgpt/cli` to rebuild the assets. Install Node.js 20.12.0 or newer and follow the [FastGPT CLI setup and sign-in guide](https://doc.fastgpt.io/guide/getting-started/cli). The [FastGPT Workflow Orchestration Documentation](https://doc.fastgpt.io/guide/build/workflow/intro) covers checking the rebuilt graph, and the [FastGPT HTTP Request Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http) covers HTTP-based replacements.

## 3. Four Directory Trees and Required Execution Order

FastGPT separates assets into four independent directory trees: knowledge-base dataset, toolFolder, skill, and agent. This differs fundamentally from Coze, where assets are mixed within one space. Downstream agents or workflows must reference upstream resources through the generated 24-character ObjectId and versionId values. The build order therefore cannot be reversed. Creating an agent before rebuilding its knowledge base leaves dangling references.

The following table summarizes the inputs, configuration location, executor, output, and manual verification action for a complete migration:

| Stage | Input | Configuration Location | Executor | Output | Manual Check |
| --- | --- | --- | --- | --- | --- |
| Canvas read | Authenticated session, workflow ID | www.coze.cn canvas API | Browser script | schema_json | Compare node and edge counts |
| Knowledge-base rebuild | Documents, chunking rules, indexes | dataset directory tree | @fastgpt/cli | Knowledge-base and collection IDs | Sample retrieval and chunk inspection |
| Tool rebuild | API descriptions, input and output parameters | toolFolder directory tree | @fastgpt/cli | Tool IDs | Secret entry and integration testing |
| Skill rebuild | Workflow nodes and branches | skill directory tree | @fastgpt/cli | Skill and version IDs | Branch hits and skipped propagation |
| Agent assembly | Prompts, models, references | agent directory tree | @fastgpt/cli | Conversational agent | End-to-end smoke test and logs |

After rebuilding, the graph behavior should be compared with the workflow scheduling rules in the FastGPT documentation. A FastGPT workflow starts from the workflow-start node. The scheduler drives the graph according to incoming-edge dependencies. When all incoming edges in a group have finished and at least one edge is active, the downstream node enters the ready queue. Unselected branches are marked skipped and that state cascades downstream.

## 4. Five Asset Categories That Can Be Migrated Automatically

The migration skill covers five asset categories and can rebuild them in bulk from schema_json and the directory conventions.

The first category is workflow-canvas topology: start nodes, large-model nodes, knowledge-base search, HTTP requests, code nodes, condition evaluators, question classifiers, specified replies, and the edges and branch conditions between them. The second is basic agent configuration, including name, avatar, persona prompt, selected model, temperature, maximum reply length, and other inference parameters. The third is the structure and documents of text-oriented knowledge bases, including plain text, webpage, and file corpora; chunking rules, indexing methods, and retrieval settings are mapped according to the original strategy. The fourth is custom-tool metadata: tool name, description, input parameter Schema, output parameter Schema, HTTP method, and path. The fifth covers opening messages, suggested questions, variable definitions, and workflow input/output contracts.

After migration, the CLI produces an ID mapping table recording each Coze long-integer ID together with the corresponding FastGPT ObjectId and versionId. This table supports later validation and incremental synchronization.

## 5. Four Hard Boundaries Requiring Manual Configuration

Four asset categories cannot be migrated automatically because of platform boundaries, security models, or data-structure differences. Engineers must handle each item separately.

The first is third-party API keys and OAuth credentials. By design, Coze does not return plaintext keys, access tokens, or refresh tokens through the canvas API. After migration to FastGPT, these values must be entered again in the relevant tool or plugin configuration and verified with a real invocation. The second is Coze-proprietary plugins and image-flow capabilities, including private built-in plugins and type 16 and type 23 canvas nodes. These depend on the Coze runtime and have no equivalent FastGPT primitive; they must be re-encapsulated through HTTP tools, code nodes, or custom services. The third is tabular knowledge bases, meaning structured tables with format_type=1. Their retrieval path differs from a text vector database, so they require an external database, a table-QA workflow, or a rebuilt data model in FastGPT. The fourth covers Data Table, long-term memory, and callback configurations for WeChat, WeCom, Feishu, and similar channels. These involve external application credentials, callback URLs, and message encryption or decryption keys, and must be rebound in FastGPT channel settings or a self-managed gateway.

After manual completion, every agent should receive an end-to-end smoke test covering normal Q&A, knowledge-base hits, successful and failed tool calls, active and skipped conditional branches, and possible long-integer reference mismatches. Node inputs and outputs should be checked in execution logs. The [FastGPT Knowledge Base Search Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) provides a useful reference for retrieval-node validation.

## 6. Supported Environments and Timing Reference

The official migration path currently supports FastGPT China Cloud at cloud.fastgpt.cn only. Accounts and workspaces must be created in the China Cloud environment. Direct migration to self-hosted open-source instances is on FastGPT's subsequent roadmap and is not currently supported by the one-click CLI workflow. FastGPT International at cloud.fastgpt.io is not supported, and cross-region migration calls should not be attempted. For self-hosting, models are configured through the administrator model-provider area. Vector-store capacity should be assessed according to official guidance and actual load testing. PgVector in the default single-container deployment can support ~5M vectors; Milvus version 2.5.16 or newer can support 10M+ vectors. Final hardware sizing must be based on pressure-test results. The [FastGPT Docker Compose Deployment Guide](https://doc.fastgpt.io/self-host/deploy/docker) covers the self-hosted deployment path.

For timing, an official test on 2026-12-01 using the specific TeachersDaycard_1 sample completed full migration in 5 minutes 24 seconds, with an average post-migration response time of 2.29 seconds. That figure comes from one controlled sample. Complex enterprise projects can differ substantially according to node count, knowledge-base size, plugin count, and network conditions, so it is not a universal commitment.

## 7. Migration Execution Checklist

Before 2026-12-31, inventory the spaces, workflows, knowledge bases, and plugins under the legacy Volcano Engine plans. Install Node.js 20.12.0 or newer and `@fastgpt/cli`, then sign in to FastGPT China Cloud. Follow the official migration workflow to prepare authorized assets and preserve their ID mappings. Rebuild datasets, tool folders, Skills, and Agents in that order. Populate secrets, replace proprietary plugins, rebuild tabular knowledge bases and channel callbacks, then run smoke tests and review the logs.

Throughout the process, schema_json and the ID mapping table are sensitive assets. They should be stored in a controlled directory and never committed to a repository. After migration acceptance, schedule retirement of the old space and verify refunds, while retaining necessary export snapshots for audit purposes.

Deployment behavior and permissions depend on your FastGPT version and configuration.
