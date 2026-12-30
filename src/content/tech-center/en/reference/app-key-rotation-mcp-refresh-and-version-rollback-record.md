---
title: FastGPT App API Key Rotation, MCP Schema Refresh, and Workflow Version Rollback Runbook Record
slug: /en/reference/app-key-rotation-mcp-refresh-and-version-rollback-record
page_type: baseline
source: https://doc.fastgpt.io/self-host/deploy/docker
source_type: 深度场景内容
meta_title: FastGPT API Key, MCP, and Workflow Runbook
meta_description: Operational runbook for FastGPT app API key rotation, remote MCP schema refresh, workflow rollback checks, thresholds, evidence, and audit records.
delivery_metadata: {"source_front_matter":{"task_id":"W23-baseline-01","article_id":"W23-baseline-01-en","language":"en","content_type":"baseline","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"app-key-rotation-mcp-refresh-and-version-rollback-record","source_file":"基准数据页-W23/英文/W23-baseline-01-en.md","sha256":"692d56906d9bd34694a35c1ded730e2e3922afafdf0d3b2f12397ed571548def","meta_title":"FastGPT API Key, MCP, and Workflow Runbook","meta_description":"Operational runbook for FastGPT app API key rotation, remote MCP schema refresh, workflow rollback checks, thresholds, evidence, and audit records.","paired_zh_sha256":"e93bc721efad4ec850dae6bde3097aa69482e091947d94c5e98e8a6b2cc25a1a","suggested_path":"/reference/app-key-rotation-mcp-refresh-and-version-rollback-record","length":"1046","length_unit":"en_words"},"editorial_notes":["**Source**: \"FastGPT App API Key Rotation, MCP Schema Refresh, and Workflow Version Rollback Runbook Record\" is compiled and verified against FastGPT v4.18.3 official documentation as of 2026-12-21; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, API key rotation checklist, MCP schema refresh record, workflow rollback runbook, self-hosted operations log, on-premises deployment
---

# FastGPT App API Key Rotation, MCP Schema Refresh, and Workflow Version Rollback Runbook Record

This runbook supports three controlled production changes in FastGPT: app-scoped API key rotation, remote MCP tool parameter synchronization, and workflow historical-version rollback. Each request is traced through `customUid`, health-check output, and the conversation-log field `channel name`.

| FastGPT Mechanism / Parameter | Baseline Value | Target Value | Impact Scope | Verification Request ID | Rollback Threshold | Owner and Time |
| --- | --- | --- | --- | --- | --- | --- |
| App API key: creation and expiration timestamps |  |  |  |  |  |  |
| Conversation log `channel name` and authenticated identity |  |  |  |  |  |  |
| MCP tool set endpoint, authentication, and transport |  |  |  |  |  |  |
| Sub-tool debug result and `formInputResult` / `selectResult` reference |  |  |  |  |  |  |
| Workflow historical version and rollback sample result |  |  |  |  |  |  |
| Health check `GET /api/support/openapi/health` |  |  |  |  |  |  |

## Establishing Dual Baselines Before Production Changes

All three change types require before-and-after baselines before execution. The API-key baseline records the application identifier, key name, creation time, expiration time, granted permissions, and planned retirement time; the secret value is never recorded. The MCP baseline records the tool-set name, remote address, authentication type, parsed sub-tool inventory, and parameter-schema digest. The workflow baseline records the historical version number, publication time, prompt snapshot, and node-connection snapshot identifier.

Baselines are append-only. Every later verification step adds evidence rather than replacing earlier records, allowing rollback by version number or key name. During the change window, prompt edits and tool-parameter modifications for the same application are frozen so that attribution is not obscured by simultaneous variables. For self-hosted environments, the configuration center and service stack must also be checked. Deployment and upgrade settings should be verified against the [Docker Compose self-hosting guide](https://doc.fastgpt.io/self-host/deploy/docker).

## Rotating App-Scoped API Keys Safely

An app-scoped key is used only for conversations and session management bound to that application. Knowledge-base file uploads, collection creation, and similar write operations require a personal key with write permission on the target knowledge base; an app key must not be used as a substitute.

During rotation, create the new key first and record its creation and expiration timestamps. Call `GET /api/support/openapi/health` using the `Authorization: Bearer <apiKey>` header. From v4.18.0 onward, this endpoint does not accept the key through a query parameter. Record the response request identifier and invocation time.

After staged traffic cutover, verify attribution in conversation logs. The authenticated-identity column shows the team member, and two keys assigned to the same member appear identically there; that column cannot identify the concrete key. The `channel name` column must therefore show that traffic moved from the old-key channel to the new-key channel. Also record `customUid` and the session `chatId`, so each request can be correlated from both the business system and FastGPT logs.

The fields `customUid` and `authProxy` are mutually exclusive in one conversation request and must not be submitted together. `authProxy` controls access to FastGPT internal resources according to the team member's permissions; permissions in the external business system remain independently enforced downstream. If the old channel name remains visible during the observation period, the health check fails, or the business-side error rate reaches the predefined threshold, restore the old key and record the request ID. Injection and session-reuse patterns are described in the [business app integration guide](https://doc.fastgpt.io/openapi/best-practices/app-integration).

## Refreshing Remote MCP Tool Parameters

After remote tool parameters change, open the tool-set configuration and run parsing again to retrieve the latest tool names, descriptions, and parameter schemas. Each sub-tool must then be debugged independently. A successful parse alone is not completion evidence.

Streamable HTTP is the preferred current transport. If it returns any 4xx status other than 429, the client may fall back to SSE. Authentication, network, and server-side errors must still be handled according to the returned message; changing only an address suffix does not establish protocol compatibility.

For every sub-tool, record the input sample, response summary, and request identifier. Verify output-variable references in downstream interaction nodes: form interactions read `formInputResult`, while selection interactions read `selectResult`. Both are internal workflow node outputs and must never be written as fields in a client resume request.

When a client resumes a run, it must reuse the original `chatId` and submit the selected option value or serialized form JSON string directly in the user-message `content` within the conversation endpoint's `messages` array. If schema changes cause variable-path drift, sub-tool response structures change, or node execution details report an error, roll the tool set back to the previous parsed result and repeat integration testing. Connection and authentication details are available in the [MCP tool-set guide](https://doc.fastgpt.io/guide/build/tools/mcp_tools).

## Rolling Back Workflow Versions and Sampling Releases

When prompts or node logic must be reversed, select the target version from the application's version history. Record the pre-rollback and post-rollback version numbers, operator, reason, and affected nodes; then perform the rollback and publish so the target version becomes active.

After rollback, sample conversation logs again. Confirm the expected `channel name`, open node execution details, and inspect each node's inputs and outputs. Pay particular attention to the values and reference paths of `formInputResult` and `selectResult`, and verify that MCP sub-tool inputs and responses match the baseline.

The start node of a standard workflow always outputs the user question and file links. If the rolled-back version depends on custom structured inputs, confirm that the corresponding workflow tool uses a `Plugin Start` node; otherwise, missing input declarations can cause runtime failures. Sampling must cover both new conversations and resumed runs that reuse an existing `chatId`. Record every request ID.

## Defining Rollback Thresholds and Archiving Evidence

Before work begins, each change needs quantitative rollback triggers, such as repeated health-check failures, continued attribution to the old key channel during observation, parameter-validation errors from sub-tool debugging, or abnormal node execution details after rollback. The change owner sets thresholds according to business tolerance; this runbook does not populate latency, concurrency, or success-rate values.

When a threshold is reached, restore the old key, previous MCP parse result, or prior workflow version according to the plan, then append the action and timestamp to the record. After all checks pass, archive both baselines, request IDs, conversation-log screenshot identifiers, and final version number under one change ticket. Permission boundaries and audit capabilities for commercial deployments depend on the active subscription; see [FastGPT Commercial Edition](https://doc.fastgpt.io/guide/version/commercial) and the [v4.18.0 release and upgrade guide](https://doc.fastgpt.io/self-host/upgrading/4-18/4180).
