---
title: FastGPT Official SDK and OpenAPI Hub: Dataset Upload Polling, Interactive Resume, and OpenAI SDK Migration
slug: /en/guide/sdk-upload-poll-indexed-and-openai-compatibility-hub
page_type: hub
source: https://doc.fastgpt.io/openapi/dataset
source_type: 深度场景内容
meta_title: FastGPT SDK, OpenAPI, Dataset Polling and Resume
meta_description: Learn how FastGPT official SDKs, dataset upload polling, interactive resume, and OpenAI-compatible client migration work with key authentication checks.
delivery_metadata: {"source_front_matter":{"task_id":"W23-hub-01","article_id":"W23-hub-01-en","language":"en","content_type":"hub","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"sdk-upload-poll-indexed-and-openai-compatibility-hub","source_file":"聚合导航-W23/英文/W23-hub-01-en.md","sha256":"e1188cd5dbc27baac1cafbd6d491f6a2eca9d9b65ed9826a368d63e341453dc6","meta_title":"FastGPT SDK, OpenAPI, Dataset Polling and Resume","meta_description":"Use FastGPT official SDKs and OpenAPI correctly for dataset uploads, training polling, interactive workflow resume, and OpenAI-compatible client migration.","paired_zh_sha256":"a273921f89832eb6349ba5c9a7701905eb0bb726728b02e68989b95b99bcdbad","suggested_path":"/api/sdk-upload-poll-indexed-and-openai-compatibility-hub","length":"1223","length_unit":"en_words"},"editorial_notes":["**Source**: \"FastGPT Official SDK and OpenAPI Hub: Dataset Upload Polling, Interactive Resume, and OpenAI SDK Migration\" is compiled and verified against FastGPT v4.18.3 official documentation as of 2026-12-21; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, official SDK, OpenAPI integration, dataset upload polling, slowestTrainingStatus, OpenAI SDK migration
---

# FastGPT Official SDK and OpenAPI Hub: Dataset Upload Polling, Interactive Resume, and OpenAI SDK Migration

FastGPT v4.18.0 introduced official SDK support through `@fastgpt/sdk`, `fastgpt-sdk`, and `fastgpt-go`, together with a Java 17 typed SDK. Routing starts with key type: an app Key calls chat endpoints and returns session data, while a personal key carries dataset write permission, uploads files, obtains `collectionId`, and then polls until `slowestTrainingStatus=ready`.

## Selecting Official SDKs and Authorization Keys

A common failure occurs when a script uses an app Key to call dataset creation directly; the service then returns a permission error or reports that the resource is not visible. The FastGPT key model introduced in v4.18.0 separates authorization into two boundaries. An app Key is bound to one app, covers only that app’s chat and session management APIs, does not require `appId` in the request, and is recorded server-side with `sourceType=app`. A personal key acts under a team member identity, and its accessible dataset scope follows team resource permissions.

Uploading dataset files or creating text and link collections requires a personal key with write permission on the target `datasetId`; the request must include `Authorization: Bearer <personal_key>`. Verification should confirm key ownership in the API access panel of the publishing channel and write permission in the dataset member settings. Multilingual projects may use the Node.js `@fastgpt/sdk`, Python `fastgpt-sdk`, Go `fastgpt-go`, or the Java 17 typed SDK. REST integrations can follow the [dataset ingestion and retrieval OpenAPI reference](https://doc.fastgpt.io/openapi/dataset).

For an internal user system, `customUid` can be sent in a chat request and passed unchanged into the workflow’s `userId`. Personal keys also support `authProxy` for internal resource access based on team member permissions. In one request, `customUid` and `authProxy` are mutually exclusive; sending both returns a parameter error.

## Polling Collection Training and Chunk Indexing

A successful file upload does not mean the content is retrievable. A frequent mistake is starting a question immediately after collection creation and receiving no citations. FastGPT v4.18.0 uses a document-level training queue. The collection detail endpoint, `GET /api/core/dataset/collection/detail`, returns `slowestTrainingStatus` as the collection-level state, with values `running`, `ready`, and `error`.

The collection is fully processed only when `slowestTrainingStatus` is `ready` and `trainingAmount` is 0. If the value is `error`, the failure message should be read before resubmission. Chunk-level states are separately represented by `parsed`, `indexing`, and `indexed`. The value `indexed` means only that one chunk has completed indexing; chunks in `parsed` or `indexing` are not retrievable.

The verification sequence is to call collection detail periodically with the returned `collectionId`, confirm collection-level `slowestTrainingStatus=ready`, inspect whether chunks have reached `indexed`, and then submit a known-answer question through search testing to verify sources. Field definitions and examples are available in the [collection detail API documentation](https://doc.fastgpt.io/openapi/reference/dataset-collection/detail); version behavior can be checked in the [v4.18.0 release notes](https://doc.fastgpt.io/self-host/upgrading/4-18/4180).

## Resuming Suspended Workflow Interaction Nodes

When workflow execution reaches a form-input or option-selection interaction node, the conversation enters a suspended state. The client must return the user-provided result to the same conversation. The principal error is constructing JSON with `formInputResult` or `selectResult` as client request fields. Those names are internal node output variables passed between runtime nodes and must not appear in a resume request.

The correct method is to call the chat API again with the same `chatId` from the first response and submit data in the `content` of the newest `role: "user"` message in the `messages` array. For `userSelect`, `content` contains the selected option text. For `formInput`, it contains a serialized form key-value JSON string. Normal chat parameters may remain in the request body, but a new `chatId` must not be created because the runtime would be unable to locate the suspended instance.

Verification should first identify the suspended node type in the workflow editor, inspect whether the resume request reuses the original `chatId`, confirm that `content` matches the node type, and observe whether execution continues downstream. Scheduling behavior is described in the [workflow core mechanics guide](https://doc.fastgpt.io/guide/build/workflow/intro), and resume semantics are covered in the [interactive resume API guide](https://doc.fastgpt.io/openapi/interactive-and-variables).

## Migrating Existing Chat Completions Clients

Migration failures usually occur when a client still points to the previous service address or sends a previous provider key, causing authorization rejection. FastGPT provides an OpenAI-compatible Chat Completions endpoint. Migration requires changing the client `base_url` to the instance’s `/api/v1` or `/api/v2` path and replacing `api_key` with a FastGPT-accepted app Key or a personal key with app access. The previous address and key must not remain configured.

Business-level global variables are sent through the request body’s `variables` object and can be read directly by the workflow start node. When knowledge citations are required, include `detail=true`; the response then contains `quoteList`, which can display source excerpts and collection information. With an app Key, the server routes to the bound app and no `appId` is required. With a personal key, explicitly sending `appId` in the request body is recommended.

A minimal chat request should be completed first, followed by separate checks for `variables` injection and `quoteList` output. Authorization headers, pagination, and error codes can be checked in the guides for [accessing an app through API](https://doc.fastgpt.io/guide/build/publish/openapi) and [API getting started](https://doc.fastgpt.io/openapi/intro).

## Following the Prelaunch Integration and Observation Sequence

Validation should proceed serially through five stages: keys, import, training, chat, and interaction resume. This avoids attributing a failure to the wrong stage. In the key stage, upload operations must use a personal key with write access to the target dataset, while chat operations use an app Key or an authorized personal key. In the import stage, `datasetId` and `collectionId` should be retained. In the training stage, collection readiness is determined by `slowestTrainingStatus` and `trainingAmount`, followed by chunk-level `indexed` checks.

In the chat stage, retrieval testing should precede Chat Completions calls, and `detail=true` should expose `quoteList`. In the interaction stage, the same `chatId` is reused, and option text or form JSON is submitted in the user message `content` according to node type. In chat logs, the authenticator column shows team member identity; multiple keys belonging to the same member appear identically there. To distinguish traffic from a specific API key channel, the channel name column should be used.

| FastGPT Mechanism / Configuration Entry | Symptom or Requirement | Key Parameter and Decision | Verification Action |
| --- | --- | --- | --- |
| Dataset upload and collection creation | App Key calls upload API and receives a permission error | Use a personal key with target-dataset write permission and submit `datasetId` | Check member write permission in dataset settings |
| Collection detail training polling | Questions start immediately after upload and citations are empty | `slowestTrainingStatus` is `ready` and `trainingAmount` is 0 | Call collection detail periodically and record state transitions |
| Chunk indexing status | Some content remains unavailable for retrieval | Chunks are retrievable only after `indexed`; `parsed` and `indexing` are excluded | Inspect chunk lists and run search tests |
| Interaction node resume | Form or option workflow remains suspended | Reuse the same `chatId`; submit option text or form JSON in user message `content` | Inspect `messages` structure and node type in captured traffic |
| OpenAI-compatible client | Client authorization fails or traffic does not reach the app | `base_url` points to `/api/v1` or `/api/v2`; use a FastGPT key | After a minimal chat request, verify `variables` and `quoteList` |
