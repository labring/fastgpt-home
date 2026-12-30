---
title: FastGPT Tool-Calling Control Matrix: Read-Only Auto-Run vs. Cancel Confirmation, Leading-Zero Validation, and Tool Disambiguation
slug: /en/compare/tool-confirmation-type-validation-and-disambiguation-matrix
page_type: matrix
source: https://doc.fastgpt.io/guide/build/workflow/nodes/user-selection
source_type: 深度场景内容
meta_title: FastGPT Tool Control: Auto Read, Cancel Confirmation
meta_description: FastGPT automatically runs order lookup as a read-only action, while cancellation pauses for explicit confirmation before an HTTP write request.
delivery_metadata: {"source_front_matter":{"task_id":"W23-matrix-02","article_id":"W23-matrix-02-en","language":"en","content_type":"matrix","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"tool-confirmation-type-validation-and-disambiguation-matrix","source_file":"决策矩阵-W23/英文/W23-matrix-02-en.md","sha256":"26223c86de17c9f63c63d07799757a30c00a604ca9446cfefc13060b4c07fb09","meta_title":"FastGPT Tool Control: Auto Read, Cancel Confirmation","meta_description":"FastGPT automatically runs order lookup as a read-only action, while cancellation pauses for explicit confirmation before an HTTP write request.","paired_zh_sha256":"5a303436b048759b5be27c69e2ab2ed0d457525d2a09a13785f8d013a2cbe8b3","suggested_path":"/guide/tool-confirmation-type-validation-and-disambiguation-matrix","length":"1222","length_unit":"en_words"},"editorial_notes":["**Source**: \"FastGPT Tool-Calling Control Matrix: Read-Only Auto-Run vs. Cancel Confirmation, Leading-Zero Validation, and Tool Disambiguation\" is compiled and verified against FastGPT v4.18.3 official documentation as of 2026-12-21; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, tool call confirmation, leading-zero validation, tool disambiguation, functionCall control, workflow safety
---

# FastGPT Tool-Calling Control Matrix: Read-Only Auto-Run vs. Cancel Confirmation, Leading-Zero Validation, and Tool Disambiguation

FastGPT uses the `userSelect` node and its `selectResult` output to make order lookup an Agent-triggered read action while requiring an explicit click before order cancellation sends an HTTP request. The input remains the user's original wording and order intent; verifiable outputs are a read-only branch that returns status directly, and a write branch that pauses for confirmation.

| FastGPT Mechanism / Parameter | Applicable Condition | Change Impact | Permission or State Boundary | Maintenance Responsibility |
| --- | --- | --- | --- | --- |
| Agent/tool automatic read-only query | Order, logistics, or service-case status lookup that does not modify downstream data | Tool descriptions, input schemas, and the Agent's enabled-tool list | The server authorizes downstream access by tool; the model only decides call timing | Application owners verify tool semantics and logs |
| Cancellation gated by `userSelect` | Write actions such as cancellation, refund, or appointment change | Workflow branches, confirmation copy, option wiring, and HTTP-node placement | The conversation enters an interactive state and saves workflow state; after a click, execution resumes only on the selected branch | Business owners approve option copy; developers maintain downstream APIs |
| Parameter schema using `string` and regular expressions | Postal codes, employee IDs, and document numbers with leading zeros or fixed length | Tool input definitions, precondition rules, and code-based validation | Validation failure blocks the call; `007541` is not converted to `7541` | API owners maintain patterns and error messages |
| Validation in `fastgpt-code-sandbox` | Format normalization, prefix checks, or branch routing before invocation | Code nodes and variable references in standard workflows | An independent lightweight stateless sandbox with no file-system or intranet access | Developers maintain scripts; operations staff maintain sandbox address and token |
| MCP/HTTP subtool description override and step debugging | Order lookup and service-case lookup have similar names and may be confused | In v4.18.0 workflow direct-connect tool sets, individual subtool descriptions | Debugging validates one step's inputs and response without changing downstream permissions | Tool-set owners standardize prefixes and descriptions |

The decision order is fixed: separate tools by read/write nature, determine whether `userSelect` is required, validate parameter types and patterns, then use document prefixes and step debugging to remove ambiguity between similar tools.

## Separating Read Traffic From Confirmed Write Actions

When a read-only query is attached to an Agent or automatic tool chain, the model may select the order-query tool directly from the user's question and return the result to the conversation. This path permits status-reading interfaces only. The tool description should state the returned fields, required parameters, and empty-result behavior, and must not combine cancellation or refund capabilities in the same tool. If one external API supports both query and cancellation, the downstream service or tool wrapper should expose two separate capabilities before integration with FastGPT, preventing a write action through a query-oriented entry point.

Write operations must use an independent workflow branch. That branch first prepares the order summary, cancellation consequences, and options, and then enters the user-selection node. After the node is triggered, the normal bottom input box is hidden, clickable options appear, and workflow state is saved pending resumption. The HTTP request node can be connected only after the confirmation option. It must not be called before the node, and model-generated confirmation text cannot replace the click.

## Managing User Selection State and Output Values

The [User Select Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/user-selection) is an interactive node. Options are distinguished by their keys, and the selected text is emitted as the string variable `selectResult`; on resumption, only the branch matching that option runs. A cancellation scenario needs at least two exits: confirm cancellation and abandon cancellation. The confirmation exit connects to the HTTP node; the abandonment exit connects to an explanatory response. If a dynamic option list is empty, the node returns a clear error rather than waiting without options.

`selectResult` is an internal workflow variable and can be referenced only by later nodes; it must not be written as a client resume-request field. Client resumption uses the original `chatId` and submits the selected option value in the user message `content` within the chat API's `messages` array. The access channel must also support interactive state, and the node should not be placed inside a parallel execution container. If execution does not continue after selection, option wiring and session resumption should be checked first.

## Preserving Leading Zeros Through Schema and Sandbox Checks

Postal codes, employee IDs, document numbers, and similar fields must be explicitly declared as `string` in the tool input schema, with regular-expression constraints added according to business rules. Examples include a fixed digit count for postal codes, fixed-length employee IDs, and document numbers requiring a letter prefix followed by digits. If the schema uses `integer` or `number`, the model and parameter-assembly stage may normalize `007541` into `7541`; the downstream system then queries the wrong primary key, and logs show only the numericized value.

Format checks can be placed in a precondition rule or in the standard workflow [Code Execution Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/sandbox-v2). The node runs in the independent, lightweight, stateless `fastgpt-code-sandbox`, without file-system or intranet access. It is a different execution environment from the Agent-specific, stateful virtual-machine form of `OpenSandbox`, and deployment settings must not be mixed. The validation script receives upstream variables only and returns pass/fail status, a normalized standard string, and an error reason; it does not store secrets or access the intranet.

## Comparing Logs and Debugging Ambiguous Tool Calls

Before the schema correction, logs should compare three points: the model-extracted value, the assembled input value, and the HTTP request body. If the original wording contains employee ID `007541` but the request body contains numeric `7541`, the type declaration is the fault location. After correction, all three points should retain the quoted string and show a successful pattern check. On validation failure, logs stop at the code node or precondition branch, and no downstream cancellation or query request appears.

Similar tools are disambiguated by name, description, and document prefix together. Order lookup accepts only the `ORD-` prefix, while service-case lookup accepts only the `RMA-` prefix. Their descriptions should identify suitable questions, returned fields, and unsupported scope. The v4.18.0 workflow direct-connect MCP/HTTP tool set supports overriding each subtool description independently and debugging individual steps; the [V4.18.0 Release Notes](https://doc.fastgpt.io/self-host/upgrading/4-18/4180) can verify version capabilities. During debugging, both number types should be entered separately to confirm selected tool, parameters, and response before Agent auto-selection is enabled.

## Reviewing Tool Integration and Workflow Behavior

When connecting an [MCP tool set](https://doc.fastgpt.io/guide/build/tools/mcp_tools), the MCP address and authentication settings are entered in the workspace; after parsing, tool names, purposes, and parameters must be reviewed. Current connections prefer Streamable HTTP and fall back to SSE only for 4xx errors other than 429. Authentication failures, unreachable networks, and server errors should be diagnosed by status code; changing only an address suffix does not establish protocol compatibility.

Final review follows the [Workflow Core Mechanics](https://doc.fastgpt.io/guide/build/workflow/intro) node by node: the start node receives the question, read-only tools can run automatically, write actions show an order summary and enter `userSelect`, HTTP is called only after confirmation, string-pattern failures produce an understandable correction prompt, and `ORD-` and `RMA-` numbers reach their respective tools. Before release, the debug panel should retain a session set covering leading zeros, cancellation confirmation, cancellation abandonment, and both number types as a regression baseline for later description changes.
