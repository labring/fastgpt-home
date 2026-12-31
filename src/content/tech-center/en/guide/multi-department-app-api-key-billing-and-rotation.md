---
title: Governing App-Scoped API Keys Across Shared FastGPT Instances: Department Usage Filtering and Zero-Downtime Rotation
slug: /en/guide/multi-department-app-api-key-billing-and-rotation
page_type: deep
source: https://doc.fastgpt.io/guide/build/publish/openapi
source_type: 深度场景内容
meta_title: FastGPT App API Key Governance and Rotation Guide
meta_description: Learn how to govern app-scoped FastGPT API keys across departments, filter usage accurately, preserve customer identity, and rotate keys without downtime.
delivery_metadata: {"source_front_matter":{"task_id":"W23-deep-01","article_id":"W23-deep-01-en","language":"en","content_type":"deep","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"multi-department-app-api-key-billing-and-rotation","source_file":"深度内容-W23/英文/W23-deep-01-en.md","sha256":"e734a09f84f9e4fdd32cdfb6e628f195a789e41413972e71cbdb29ce480e894e","meta_title":"FastGPT App API Key Governance and Rotation Guide","meta_description":"Learn how to govern app-scoped FastGPT API keys across departments, filter usage accurately, preserve customer identity, and rotate keys without downtime.","paired_zh_sha256":"aea2f11ab1467a0db5ce06f11df8610c369174374e525e6f8208adfb45d1b3b2","suggested_path":"/guide/multi-department-app-api-key-billing-and-rotation","length":"1851","length_unit":"en_words"},"editorial_notes":["**Source**: \"Governing App-Scoped API Keys Across Shared FastGPT Instances: Department Usage Filtering and Zero-Downtime Rotation\" is compiled and verified against FastGPT v4.18.3 official documentation as of 2026-12-21; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, app-scoped API key, multi-department quota, usage billing filter, zero-downtime key rotation, AI agent governance
---

# Governing App-Scoped API Keys Across Shared FastGPT Instances: Department Usage Filtering and Zero-Downtime Rotation

FastGPT provides app-scoped API keys on the app publishing page starting with v4.18.0. Callers send `customUid` in the request body, such as `cs-user-108`, with a maximum length of 1024 characters. This value appears per conversation in the End User column of conversation logs, while the `channel name` column identifies traffic from each key. The following operating model is based on v4.18.3 documentation and covers key allocation, department usage allocation, and zero-downtime rotation for a shared instance.

## Defining Boundaries Between App Keys and Personal Keys

Before v4.18.0, open API access relied primarily on personal keys. A personal key acts under the identity of the team member who created it, and its permissions follow that member's team role and resource grants. Departure, role changes, or reduced permissions can therefore affect production calls. In v4.18.0, FastGPT added app keys in the API access channel of the app publishing page, managed separately from personal keys.

An app key is bound to one app and is intended for that app's chat and session-management APIs. App administrators jointly maintain these keys and can view, create, and disable every app key under the app, including keys created by other administrators. The list shows creation time and expiration time. Authorization is attached to the key itself and remains independent of later changes to the owning member's app access.

When multiple departments share one FastGPT instance, each department-facing app should have at least one app key. The department's backend service stores the key; it is not distributed to browsers or mobile clients. Chat and conversation-management calls made with an app key do not require `appId` or `sourceType`. The server always uses the bound app and `sourceType=app`. Even if a request includes `appId` or an `apiKey-appId` suffix, the bound app remains unchanged, preventing cross-department app reuse. Under an app key, the session list API returns API-source sessions only, separating them from online debugging sessions.

Personal keys remain appropriate for knowledge-base writes, collection management, and other operations requiring member-level resource permissions. The two key types should be stored separately and named through distinct channels. API fields and authorization behavior can be verified in [Access App via API](https://doc.fastgpt.io/guide/build/publish/openapi).

## Comparing Affected Steps Before and After the Change

The customer service department's order assistant illustrates the change. Previously, one company-wide personal key connected several backend systems. A member permission adjustment affected every caller, conversation logs showed the same authorizing member, and monthly credits could not be divided by department. After the change, customer service, sales, and operations apps receive separate app keys. Each key receives a recognizable channel name, and callers send the business user's `customUid`.

Workflow nodes require no modification. The start node still outputs the user question and file links, and the original `customUid` is passed to the workflow's `userId`. Business-system integration details are available in [Integrate Apps with Business Systems](https://doc.fastgpt.io/openapi/best-practices/app-integration).

| FastGPT Mechanism / Parameter | Business Input and Prerequisite | Version Difference Before and After | Verifiable Output and Log Check |
| --- | --- | --- | --- |
| App publishing page, API access, app key | App administrator signed in; department backend has registered callback domains | Added in v4.18.0 and bound to one app; earlier versions used personal keys | List shows key name, creation time, and expiration time |
| Chat request body field `customUid` | Backend completes business authentication and sends a value such as `cs-user-108`, length at most 1024 characters | From v4.18.0, app-key calls can omit `appId`; older usage required a personal key | End User column in conversation logs displays `cs-user-108` |
| Conversation log `channel name` column | Old and new app keys receive separate channel names | Earlier versions lacked an app-key channel dimension; v4.18.0 groups traffic by key channel | Hourly comparison shows old-channel requests reaching zero and new-channel traffic taking over |
| Conversation log Authorizer column | One administrator creates both the old and new key | This column shows team-member identity only; both keys display the same member | It cannot identify a key and is used only to verify member ownership |
| Account, Usage Records, department filter | Organization structure contains departments and subdepartments | Commercial edition supports mutually exclusive department filtering, including child departments | Dashboard trends and CSV exports group credits by department |
| Billing detail LLM cache unit price | Commercial edition usage details are expanded per record | From v4.18.0, cache reads and cache creation show separate prices per million tokens | Detail dialog verifies cached token counts and unit prices |

## Applying Mutually Exclusive Department Filters and Credit Accounting

The account center's usage records contain usage details and dashboard tabs. The filter bar applies one subject dimension at a time: member, department, or group. Switching dimensions clears prior selections, so department accounting must use the Department dimension alone and avoid mixing it with member or group conditions, which would omit records. Selecting a parent department automatically includes members in child departments. The organization hierarchy can be traversed through breadcrumbs and child-level entry points. Time range and usage source, such as API, online usage, and scheduled tasks, can be combined with the department filter.

Each record shows time, member, type, project name, and AI credit consumption. The detail view shows underlying model input and output token counts and unit prices. In v4.18.0 commercial edition, system LLM cache reads and cache creation support separate prices per million tokens. During department reconciliation, the detail dialog should be used to verify token counts and amounts for cache hits and newly created cache separately, rather than assigning cache effects to one app in aggregate.

The dashboard and usage details share filters and summarize total consumption for the selected interval plus the daily trend. A practical sequence is to confirm that the department's monthly curve has no unexplained spike in the dashboard, then open usage details for record-level investigation. After the scope is confirmed, the export action writes the current filters, including department hierarchy, into the CSV. Finance can then perform a second allocation by project name, which corresponds to each department's app. Only team administrators can use subject filters; regular members see only their own records. Permission boundaries and navigation are described in [Usage Records, Billing, and Invoices](https://doc.fastgpt.io/guide/workspace/usage-and-billing).

## Distinguishing Three Identity Columns in Conversation Logs

The most common interpretation error in multi-caller deployments is treating the conversation log Authorizer column as a key identifier. The Authorizer column displays a team-member identity. For an app key, that identity is the administrator who created or owns the key. Two keys created by the same administrator therefore produce the same Authorizer value and cannot be separated by that column. The field that identifies a specific API key is the `channel name` column. The channel name assigned when each app key is created is written to every log record, so a naming standard must be established before rotation. A useful name includes department, app, environment, and version sequence, such as `cs-order-prod-key01` and `cs-order-prod-key02`; old and new names can then be aggregated directly in logs.

The external business customer corresponds to the End User column and is supplied by `customUid` in the request body, with a maximum length of 1024 characters. If the field is absent, `null`, or an empty string, the value falls back to the default member identity. In one request, `customUid` and `authProxy` are mutually exclusive. `authProxy` is intended only for personal-key access to internal resources under team-member permissions and should not be used when an app key connects to an external customer system.

During the customer service order assistant rotation window, the backend keeps the same end user's `customUid` stable; for example, `cs-user-108` remains unchanged throughout. Logs can then show key migration through `channel name` while confirming customer-session continuity through End User. These dimensions are independent and do not overwrite each other. Workflow values and node behavior are covered in [Workflow Core Mechanics and Scheduling Principles](https://doc.fastgpt.io/guide/build/workflow/intro).

## Running a Dual-Key Parallel Rotation Without Downtime

First, an app administrator opens the order assistant publishing page and creates a second app key with channel name `cs-order-prod-key02` and an expiration date aligned with the rotation cycle. The old key, `cs-order-prod-key01`, remains enabled. Second, the backend configuration center delivers the new key gradually to a subset of caller instances. Requests continue to include the original `customUid`; app-key calls do not require `appId`, and the server routes traffic to the bound order assistant.

Third, operations staff aggregate conversation logs hourly by `channel name`. Requests on the new channel should rise with the rollout percentage while requests on the old channel decline. At the same time, records for one `customUid`, such as `cs-user-108`, should be sampled across both channels. This confirms that the app-key session list continues to query API-source sessions and that historical sessions remain available.

Fourth, after full cutover, the old key remains enabled for an observation period but is not injected into any caller. Hourly checks should show old-channel traffic stable at zero, the new channel carrying all traffic, and no abnormal error rate. Only then is the old key disabled on the publishing page. Disabling does not delete historical logs; the old channel name remains searchable during observation and audit periods. If the new channel shows a problem during rollout, rollback points configuration back to the old key without issuing a replacement. End users experience no interruption, and the business session identifier `customUid` remains constant throughout. Version capabilities and the health-check authorization change, where `GET /api/support/openapi/health` uses the `Authorization: Bearer <apiKey>` header, are governed by the [V4.18.0 Release Notes & Upgrade Guide](https://doc.fastgpt.io/self-host/upgrading/4-18/4180).

## Maintaining Monthly Reconciliation and Long-Term Governance

At month-end, a team administrator opens usage records in the account center, selects Department as the only subject dimension, chooses the customer service department including child departments, covers the complete month, and selects API as the usage source. After exporting the CSV, credits are summarized by project name, the order assistant, and channel name. Because member, department, and group filters are mutually exclusive, the filter bar must contain only department conditions before export, preventing mixed group scope from entering the report.

The CSV can be joined with the backend ticket system through `customUid` to allocate department cost to business lines. Charges to external customers remain based on records in the business backend; FastGPT usage data supports internal accounting.

Long-term governance has four components. First, every app key has an expiration date and a registered owner, and rotation follows the dual-key process before expiry. Second, channel names are globally unique and include a version sequence. Names of disabled keys are not reused, preserving log traceability. Third, app keys are used only for chat and session management. Knowledge-base file upload, collection creation, and similar write operations use a personal key with permission to the target knowledge base. Collection training status is determined by the detail API field `slowestTrainingStatus`, which returns `running`, `ready`, or `error`. Fourth, department dashboard trends and cache-price details are reviewed periodically; spikes are investigated down to channel and end-user dimensions. When upgrading to later v4.18.x patch releases, configuration changes are checked against official upgrade notes so that production behavior remains aligned with documentation.
