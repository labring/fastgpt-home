---
title: FastGPT System Tool Plugins, Code Execution Sandbox, Agent OpenSandbox, and HTTP Nodes: Integration Matrix
slug: /en/compare/custom-sdk-plugin-vs-opensandbox-code-vs-http-matrix
page_type: matrix
source: https://doc.fastgpt.io/guide/build/tools/overview
source_type: 深度场景内容
meta_title: FastGPT Tools, Sandboxes, and HTTP Nodes Matrix
meta_description: Compare FastGPT system plugins, stateless code execution, stateful Agent OpenSandbox, HTTP nodes, and workflow tools by scope, permissions, and upkeep.
delivery_metadata: {"source_front_matter":{"task_id":"W23-matrix-04","article_id":"W23-matrix-04-en","language":"en","content_type":"matrix","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"custom-sdk-plugin-vs-opensandbox-code-vs-http-matrix","source_file":"决策矩阵-W23/英文/W23-matrix-04-en.md","sha256":"90fdc72026d3869b0a7d08669cf6c62cc18c88e04aa0dd9475b5d816d6cee3d8","meta_title":"FastGPT Tools, Sandboxes, and HTTP Nodes Matrix","meta_description":"Compare FastGPT system plugins, stateless code execution, stateful Agent OpenSandbox, HTTP nodes, and workflow tools by scope, permissions, and upkeep.","paired_zh_sha256":"a583fb9e87efe96509f00fb4e1f4031587f2aa1f63add577c14113b00cab4257","suggested_path":"/guide/custom-sdk-plugin-vs-opensandbox-code-vs-http-matrix","length":"1258","length_unit":"en_words"},"editorial_notes":["**Source**: \"FastGPT System Tool Plugins, Code Execution Sandbox, Agent OpenSandbox, and HTTP Nodes: Integration Matrix\" is compiled and verified against FastGPT v4.18.3 official documentation as of 2026-12-21; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, fastgpt-plugin system tools, code execution sandbox, OpenSandbox, HTTP request node, workflow integration matrix
---

# FastGPT System Tool Plugins, Code Execution Sandbox, Agent OpenSandbox, and HTTP Nodes: Integration Matrix

FastGPT allows private SDK capabilities to be exposed as system tools or team plugins through `fastgpt-plugin` v1.3.1, with a tool-input Schema and standardized output. Selection should first establish whether a stable internal REST API already exists, then determine whether the logic is stateless and whether a persistent workspace is required.

| FastGPT Mechanism / Parameter | Suitable Condition | Change Impact | Permission and State Boundary | Maintenance Responsibility |
| --- | --- | --- | --- | --- |
| `fastgpt-plugin` system tool or team plugin | Only a private SDK is available, authentication is complex, or platform-level reuse is needed | Plugin version upgrades affect every app and team that has installed the tool | Runs in the plugin service and may hold SDK credentials; v4.18.0 supports `ctx.invoke.createModelClient()` and `ctx.invoke.dataset.search()`, with the latter requiring `dataset:read` and usage billed to the conversation | The plugin maintainer owns code, dependencies, credential rotation, and version compatibility |
| Workflow Code Execution node (`fastgpt-code-sandbox` v5.0.2) | Deterministic, stateless cleansing such as currency, date, and field-rename operations | Affects only the workflow node and downstream referenced variables | Connects to an independent process pool through `CODE_SANDBOX_URL` and `CODE_SANDBOX_TOKEN`; no persistent filesystem and no internal-network access | Workflow maintainers manage scripts; the deployment operator maintains the runtime image |
| OpenSandbox for Agents | An Agent Skill must run scripts, retain a workspace, or operate files across multiple steps | Affects the execution environment for Chat Agent V2, workflow Agents, assisted generation, and Agent Skills | Configured centrally from v4.18.0 under Admin, Sub-services, Agent Sandbox; provides a stateful virtual machine | Platform administrators and skill authors jointly maintain the VM image, initialization scripts, `SKILL.md`, and resource quotas |
| HTTP tool or HTTP node | A stable REST API already exists on the internal network and the contract is clear | Endpoint, authentication, or Schema changes affect every node calling the tool | The FastGPT server sends requests according to configuration; the downstream system independently enforces its own permissions | The API provider owns availability, authentication, and the field contract |
| Workflow tool | Multi-node retrieval, cleansing, and invocation logic must be packaged as a reusable function | Changes to the packaged flow affect every reuse point | Runs inside the FastGPT workflow scheduling engine and follows the node permission model | The workflow maintainer owns canvas logic |

The decision sequence is to confirm an HTTP contract first. When a stable REST API exists, an HTTP tool or HTTP node is preferred. When only a private SDK is available and an HTTP service cannot be exposed, use `fastgpt-plugin`. Use the Code Execution node for lightweight deterministic transformations inside a workflow. Use OpenSandbox when an Agent Skill needs script execution, a file workspace, or cross-step state. Package a workflow tool only when multi-step node logic must be reused. See [Choose tools and Skills](https://doc.fastgpt.io/guide/build/tools/overview).

## Integrating Private SDKs Through System Tools

`fastgpt-plugin` v1.3.1 is appropriate for internal SDKs that cannot be exposed directly over HTTP. A plugin presents tool capabilities through explicit input and output Schemas, while internally it can initialize an SDK client, read credentials from plugin configuration, and complete request signing. System tools are oriented to platform-wide capabilities, whereas team plugins support reuse within a team. Both require packaging, installation, and version management; ad hoc data-cleansing scripts should not be placed in this layer.

From v4.18.0, the plugin invocation context supports `ctx.invoke.createModelClient()` and `ctx.invoke.dataset.search()`. Dataset callbacks must declare the `dataset:read` permission, and retrieval consumption is billed to the conversation. The tool contract should therefore document permission requests, billing attribution, and failure responses. Plugins that call a model should create the client through the context rather than embedding a separate model key in plugin code. The [V4.18.0 release notes](https://doc.fastgpt.io/self-host/upgrading/4-18/4180) record these capability changes.

## Keeping Code Execution Nodes Stateless

The Code Execution node in a standard workflow connects to the independent lightweight process-pool service `fastgpt-code-sandbox` v5.0.2. The deployment operator specifies the service address and access credential through `CODE_SANDBOX_URL` and `CODE_SANDBOX_TOKEN`. The service is designed for one execution at a time: input comes from node parameters and output is returned to workflow variables. The runtime does not provide persistent filesystem storage and is not responsible for accessing internal-network resources.

The node is suitable for currency-unit conversion, date-format normalization, null handling, field trimming, and JSON restructuring. Scripts should be idempotent: the same input should produce the same output without relying on files or process variables left by a previous run. The web Code Execution node does not support arbitrary online public `pip install` operations. Extra dependencies should be preinstalled and fixed during a derived-image build, or the required capability should be wrapped in a plugin. Node mechanics are described in [Code Execution Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/sandbox-v2).

## Running Stateful Agent Skills in OpenSandbox

OpenSandbox and `fastgpt-code-sandbox` are separate services. OpenSandbox is a stateful virtual-machine sandbox for Agents. From v4.18.0, it is configured centrally under Admin, Sub-services, Agent Sandbox and covers persistent-workspace execution for Chat Agent V2, workflow Agents, assisted generation, and Agent Skills. The legacy sandbox migration path is no longer the extension direction after v4.18.0.

An Agent Skill consists of `SKILL.md`, helper scripts, and initialization scripts. The Agent loads instructions and scripts according to task needs. OpenSandbox is the correct choice when files must be generated inside a virtual machine, commands must run continuously, intermediate artifacts must be cached, or a local toolchain must be reused. Skill authors should constrain accessible resources, initialization steps, and output formats; platform administrators operate the virtual-machine service, images, and resource configuration. Deployment details are available in [OpenSandbox Configuration](https://doc.fastgpt.io/self-host/config/sandbox/opensandbox).

## Choosing HTTP Nodes and Dataset Retrieval

When an internal system already provides a stable REST API, the HTTP tool or workflow HTTP node has the lowest maintenance cost. The caller maintains only the address, method, headers, authentication information, and response parsing rules. The API provider remains responsible for business permissions, rate limiting, audit trails, and data consistency. FastGPT internal identity cannot replace permissions in the external business system; the downstream service must independently verify each request.

When one tool call must combine internal APIs, dataset retrieval, and field normalization, the nodes can first be connected on the canvas and then packaged as a workflow tool through plugin-start and plugin-output nodes. If retrieval is triggered from a plugin callback, use `ctx.invoke.dataset.search()` and declare `dataset:read`. In ordinary workflows, use the dataset search node directly because its permissions and return structure are more explicit. The [Dataset search Workflow Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) documents node inputs and return structures.

## Verifying Versions and Upgrade Boundaries

The official v4.18.1 upgrade guidance requires the `fastgpt-plugin` companion service to be upgraded to v1.3.1 and the main service image to v4.18.1. That release does not require new environment variables or an application upgrade script. When pinning plugin and sandbox images, enterprises should maintain separate version records for the FastGPT main service, plugin service, code sandbox, and OpenSandbox, and should not mix connection parameters across services. The [V4.18.1 release notes](https://doc.fastgpt.io/self-host/upgrading/4-18/4181) can be used to verify image versions and fixes.

For routine changes, plugin updates require review of SDK permissions, credential reads, and callback scope; Code Execution node changes require validation of input and output Schemas and downstream variables; OpenSandbox changes require validation of images, initialization scripts, and workspace state; HTTP tool changes must follow the interface contract. Clear separation across the four mechanisms reduces the risk of placing network access, dependency installation, or state persistence in a stateless node.
