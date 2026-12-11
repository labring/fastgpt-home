---
title: From Coze Canvas JSON to FastGPT Deployment: WorkBuddy Automation and Eight-Stage CLI Guide
slug: /en/guide/coze-canvas-to-fastgpt-workbuddy-cli
page_type: deep
source: https://doc.fastgpt.io/developers/coze-migration
source_type: 深度场景内容
meta_title: Coze JSON to FastGPT: WorkBuddy and CLI Migration
meta_description: Learn how to migrate Coze canvas JSON to FastGPT using WorkBuddy automation or the eight-stage CLI, with validation, publishing, and post-launch checks.
delivery_metadata: {"source_front_matter":{"task_id":"W21-deep-02","article_id":"W21-deep-02-en","language":"en","content_type":"deep","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-canvas-to-fastgpt-workbuddy-cli","source_file":"深度内容-W21/英文/W21-deep-02-en.md","sha256":"b8ead227f5781e1cd7fc605dc4610aa9671711bd709c95868ddb6fb89f6e4789","meta_title":"Coze JSON to FastGPT: WorkBuddy and CLI Migration","meta_description":"Learn how to migrate Coze canvas JSON to FastGPT using WorkBuddy automation or the eight-stage CLI, with validation, publishing, and post-launch checks.","paired_zh_sha256":"4d57941171f379e2d7c2280cb6e15097cc398a5590b7b299e7017fa0ff5fd0b5"},"editorial_notes":["**Source**: \"From Coze Canvas JSON to FastGPT Deployment: WorkBuddy Automation and Eight-Stage CLI Guide\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# From Coze Canvas JSON to FastGPT Deployment: WorkBuddy Automation and Eight-Stage CLI Guide

Migrating Coze browser canvas JSON into FastGPT currently has two practical routes. The WorkBuddy desktop Agent suits teams that want browser automation to connect extraction, conversion, upload, and acceptance. The @fastgpt/cli route suits engineers who need stage-by-stage records, repeatable execution, and manual review. Both routes follow the same asset sequence: stabilize source workspace and canvas data, build assets by dependency order, then verify the online result with workflow diff, agent test, agent run, and agent logs list.

The dependency order is avatars, directory trees, knowledge bases, tools, Skills, advanced workflows, and agents. The official TeachersDaycard_1 sample verified on 2026-12-01 took 5 minutes 24 seconds, passed two self-healing rounds from v1.0.0 to v1.0.2, and ran a four-node workflow in 5.27 seconds. The target document recall score was 0.7567, while the comparison document scored 0.1858. These figures are operational records only and do not imply equivalent migration support elsewhere.

This official migration workflow currently applies to FastGPT China Cloud (cloud.fastgpt.cn); direct migration to self-hosted open-source instances is listed by FastGPT as a subsequent roadmap path, and FastGPT International (cloud.fastgpt.io) is not supported.

## Migration Boundaries and Account Preparation

Three prerequisites must be confirmed before migration. First, the source side requires an account that can access coze.cn normally. The target side requires a FastGPT China Cloud console account with available team model credits. Knowledge vector indexing, workflow trial runs, agent test, and agent run all consume a small amount of credits.

The local Node.js version must be 20.12.0 or later and the terminal needs access to the npm registry. Confirm the workspace’s plan and contract before scheduling the migration. The Volcano Engine legacy plan retirement and the currently sold enterprise plan renewal window have separate timelines.

Use `fastgpt login` to sign in to the destination account and `fastgpt whoami` to check your identity and team. Prepare Coze source assets your account is authorized to migrate. See the [FastGPT CLI setup and sign-in guide](https://doc.fastgpt.io/guide/getting-started/cli).

## Input, Configuration, and Acceptance Comparison

| Comparison Item | WorkBuddy Four-Step Route | @fastgpt/cli Eight-Stage Route | Manual Review |
|---|---|---|---|
| Input assets | coze.cn workspace, browser canvas JSON, avatars and resource files | Same source JSON, exported knowledge documents, tool and Skill archives | Confirm workspace IDs, workflow IDs, and resource counts match the source |
| Configuration | Authorize access to the source workspace and migration files | Local terminal, authorized FastGPT account, CLI parameters for each stage | Check Node.js, current identity, and destination team |
| Execution | Run the official FastGPT migration Skill with WorkBuddy and the FastGPT CLI | Engineer runs FastGPT CLI commands in stages | Save command output, resource-ID mappings, and errors at each stage |
| Build output | Avatars, four directory trees, knowledge bases, tools, Skills, advanced workflows, agents | Equivalent resources and orchestration, with item-by-item rebuild and repeated validation | Compare hierarchy, node and edge counts, tool bindings, and published versions |
| Acceptance | workflow diff, agent test, agent run, and a supplementary configuration list | template load, inspect, validate, save, publish, diff, test, run, logs list | Confirm inSync is true; inspect replies, recall scores, and runtime logs |

## Route One: WorkBuddy Desktop Agent in Four Steps

Create a WorkBuddy task and set up the official migration Skill and FastGPT CLI as described in [FastGPT’s Coze migration guide](https://doc.fastgpt.io/developers/coze-migration). Grant access to the authorized workspace and the files needed for the migration.

Next, log in to coze.cn in the ego lite browser, confirm that the target workspace and workflow can be opened, enter /coze, and select coze-to-fastgpt. The task instructions must include two hard rules: avatars are converted from webp to png before upload, and every resource is uploaded independently. The fixed build order is avatars, four directory trees, knowledge bases, MCP and HTTP tools, Skills, advanced workflows, and agents.

Use the official migration workflow to prepare the authorized source files. Verify workflow IDs, node counts, and edge counts before rebuilding the graph. Store IDs as strings so the source-to-target mappings retain their precision.

The third step is construction and self-healing. In the official sample, TeachersDaycard_1 exported the four-node, three-edge schema_json from a standard workflow in a free workspace, closed the browser, generated a 512×512 PNG avatar, uploaded it independently, and used a code node to replace the sub-image-stream slot. v1.0.1 set the middle chatNode isResponseAnswerText value to false to remove duplicate output. v1.0.2 changed quotePrompt to conditional rules to suppress empty-citation prompts. workflow diff then confirmed inSync: true.

The final step performs delivery checks, ensures agent test --detail and agent run --detail pass, saves the source Coze ID to target FastGPT ID mapping table, and separately completes secrets, model quotas, and external-service allowlists.

## Stage 0: CLI Installation and Sign-In

Install the CLI with `npm install -g @fastgpt/cli`. Run `fastgpt --version` and check the command list for the orchestration commands available in your version. See the [FastGPT CLI setup and sign-in guide](https://doc.fastgpt.io/guide/getting-started/cli).

Use a FastGPT account with permission to create and edit assets in the destination team. Reserve API Keys for commands that support API Key authentication.

Run `fastgpt login`, then confirm the signed-in account and current team with `fastgpt whoami`. Check the destination workspace before creating resources and record the CLI version, Node.js version, and sign-in check.

## Stages 1 to 3: Resources, Trees, and Knowledge Bases

Stage 1 prepares source workflow definitions, knowledge-base documents, and resource metadata from the authorized Coze workspace. Preserve IDs as strings when reading, converting, and writing source data. Store them in string columns in the mapping table to avoid rounding a long identifier.

Stage 2 creates four directory trees for applications, knowledge bases, tools, and plugins or Skills. Parent identifiers, visibility scopes, and mount parameters differ by tree. The application tree focuses on publishing and collaboration boundaries; the knowledge tree focuses on team visibility; the tool tree focuses on invocation protocols; the Skill tree focuses on runtime loading. After creation, read back the hierarchy paths before mounting child resources to the correct nodes.

Avatar processing is completed in this stage. Convert webp to png, then call an independent upload for each knowledge base, tool, or application. Multiple resources must not share one path. When an application is deleted, the platform calls removeImageByPath by path to clean the S3 object; a shared path can break images still used by other resources.

Stage 3 imports knowledge bases and completes recall acceptance. The knowledge-base directory creation command must include --avatar; omission can make directory cards and later resource ownership unstable. After document import, wait for segmentation, vectorization, and indexing to finish, then run retrieval with fixed questions. If scores are abnormal, inspect parsed text, segment count, indexing status, model-provider configuration, and the knowledge-binding node, then rerun retrieval. The [FastGPT Knowledge Base Search Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) documentation covers retrieval-node configuration. For simple conversational agents, file upload can be enabled in the left-side upload setting. In workflows, connect the file URL from the start node to a document-parsing node, then send parsed content to an AI dialogue, content-extraction, or [HTTP Request Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http).

## Stages 4 to 5: HTTP, MCP, and Skill Import

Stage 4 imports HTTP and MCP tools. HTTP tool creation requires --target-url and --tool-list. The former defines the service base address; the latter declares callable tools and their input and output structures. If either is missing, validation produces an incomplete node and later workflow binding becomes unstable.

For MCP tools, verify service discovery, authentication headers, timeout settings, and the available-tool list. External addresses must be reachable from the target network. After import, run each tool probe and confirm that response fields match the original Coze tool. Secret fields are not included in migration JSON and must be configured separately in the target environment.

Stage 5 processes Skill zip packages. The archive root must directly contain SKILL.md. It must not add another folder with the same name after extraction, nor place the instruction file in src or docs and rely on default discovery. The package should contain required scripts, reference materials, and permission declarations. Directory names, command names, and resource paths must preserve capitalization.

After upload, inspect Skill recognition, then trigger one load with a minimal prompt to confirm that the runtime can read instructions and scripts. Skills requiring sandbox, network, or system permissions must be mounted under a chatAgent capability. The default simple form is suitable for ordinary dialogue, not for Skill execution or isolated tool use.

## Stage 6: workflow-build Six-Step Self-Healing Loop

Stage 6 sends converted schema_json into workflow-build and forms a six-step loop. First run agent create --type advanced to create an advanced application for complex orchestration, rather than forcing a multi-node flow into a simple form. Second, run agent pull to obtain the remote application context, then workflow-build template load. The current library contains 132 templates; the loader maps source node types to FastGPT node prototypes and fills default fields.

Third, run inspect and validate. inspect lists nodes, edges, inputs, outputs, unconnected ports, and type suspicions. validate performs structural, expression, tool-reference, and required-parameter checks. Errors require corrections in the template or conversion layer, followed by repeated checks until no blocking issue remains.

Fourth, run agent save and agent publish. Saving creates a new version; publishing makes that version available to the online runtime. Before publishing, confirm that model nodes, knowledge nodes, HTTP nodes, document-parsing nodes, and file-input connections all belong to the correct team workspace.

Fifth, run workflow diff to compare local orchestration with the remote published state. The target result is inSync: true. Differences caused by default-field normalization can be accepted after the platform completes fields and the state is pulled again. Differences caused by node parameters require returning to inspection and repair. The [FastGPT Workflow Orchestration Documentation](https://doc.fastgpt.io/guide/build/workflow/intro) can be used to verify node semantics and connection rules.

Sixth, run agent test and agent run, then use agent logs list to inspect execution traces. test focuses on structured cases and detailed assertions; run focuses on real conversational triggering; logs list locates node duration, inputs, outputs, and model responses. In the official sample, two self-healing rounds from v1.0.0 to v1.0.2 removed duplicate answers and empty-citation prompts, and the final four-node workflow completed in 5.27 seconds.

## Stage 7: Agent Connection and Post-Launch Review

Stage 7 connects the advanced workflow to the agent entry point. If the application only needs fixed workflow results, the advanced application can serve directly as the published entry. If conversational dispatch, Skill mounting, tool sandboxing, or multi-turn file understanding is required, create or upgrade to a chatAgent and mount workflows, knowledge bases, HTTP tools, MCP tools, and Skills under least-privilege principles.

Choose `simple` when the migrated app needs global variables, dataset retrieval, or MCP, HTTP, and workflow tools. Choose `chatAgent` when the migrated app requires Agent Skills, VM sandbox execution, or autonomous planning. After connecting the resources, rerun `agent test`, `agent run`, and `agent logs list`. Confirm the workflow’s document-parsing nodes emit text into the conversation.

Post-launch review covers four layers: resources, orchestration, runtime, and governance. Verify directory trees, node and edge counts, inSync status, log responses, secret permissions, and credit consumption. Perform a test-application deletion drill to confirm that independently uploaded avatars do not share S3 paths. For self-hosted environments, deployment topology and network access should be checked against the [FastGPT Docker Compose Deployment Guide](https://doc.fastgpt.io/self-host/deploy/docker).

Deployment behavior and permissions depend on your FastGPT version and configuration.
