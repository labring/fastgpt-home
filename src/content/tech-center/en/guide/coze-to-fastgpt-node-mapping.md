---
title: FastGPT Migration Architecture: Coze Node Mapping, Simple vs. ChatAgent, and Manual Boundaries
slug: /en/guide/coze-to-fastgpt-node-mapping
page_type: deep
source: https://doc.fastgpt.io/developers/coze-migration
source_type: 深度场景内容
meta_title: FastGPT Coze Migration: Nodes, Apps, Manual Work
meta_description: Learn FastGPT Coze migration node mapping, simple versus ChatAgent selection, asset limits, manual setup, and deployment validation boundaries.
delivery_metadata: {"source_front_matter":{"task_id":"W21-deep-03","article_id":"W21-deep-03-en","language":"en","content_type":"deep","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-to-fastgpt-node-mapping","source_file":"深度内容-W21/英文/W21-deep-03-en.md","sha256":"e30f9c44b982d1f9378c94aac8e1509b7775a69e50f62e369b370c62a6a88096","meta_title":"FastGPT Coze Migration: Nodes, Apps, Manual Work","meta_description":"Learn FastGPT Coze migration node mapping, simple versus ChatAgent selection, asset limits, manual setup, and deployment validation boundaries.","paired_zh_sha256":"08853dc62c4f683eaaf6efdf3c01e189f1dabbc7c2940b018e968ece61fa0c12"},"editorial_notes":["**Source**: \"FastGPT Migration Architecture: Coze Node Mapping, Simple vs. ChatAgent, and Manual Boundaries\" is compiled and verified against FastGPT v4.18.0 official documentation as of 2026-12-07; actual behavior depends on deployment version and configuration."]}
schema_type: Article
date_modified: 2026-12-07
---

# FastGPT Migration Architecture: Coze Node Mapping, Simple vs. ChatAgent, and Manual Boundaries

When migrating Coze workflows and Bots to FastGPT China Cloud, a simple application usually covers most Bot forms, including chatConfig.variables user-form variables, welcomeConfig greetings, knowledge bases, workflows, MCP tools, and HTTP tools. A chatAgent is required only when the business must mount a .zip Skill or depends on the virtual-machine code sandbox useAgentSandbox. This official migration workflow currently applies to FastGPT China Cloud (cloud.fastgpt.cn); direct migration to self-hosted open-source instances is listed by FastGPT as a subsequent roadmap path, and FastGPT International (cloud.fastgpt.io) is not supported.

## Four Directory Trees and Build Order

FastGPT separates assets into four independent directory trees: dataset, toolFolder, skill, and agent. Bots, plugins, knowledge bases, and data tables mixed together in a Coze space cannot be placed in their original hierarchy. The dataset tree stores knowledge-base folders, collections, and chunks. The toolFolder tree carries HTTP, OpenAPI, MCP, and similar tools. The skill tree stores zip Skill packages whose root directory directly contains SKILL.md. The agent tree stores final applications.

Downstream nodes refer to upstream resources through generated 24-character ObjectId or versionId values. The server returns these IDs only after resources are created. Therefore, folders and resources should be created first, followed by tools and skills, and finally workflows and Agents. If the order is reversed, node references become invalid and compiled JSON cannot pass validation.

An avatar parameter must be supplied explicitly when a knowledge-base folder is created; the server does not add a default icon. Icon files should be uploaded independently so that multiple resources do not share one object path and later suffer overwrite or deletion. Local webp icons can be converted to png before upload. Source files, chunk text, and vector training are handled during knowledge-base import. Before execution, a browser can retain the signed-in Coze session while read-only interfaces extract workflow topology, node inputs, prompts, and code scripts. Resource creation can then follow the [FastGPT Docker Compose Deployment Guide](https://doc.fastgpt.io/self-host/deploy/docker) model for self-hosted environments.

## Seven Core Node Mappings

After a Coze workflow is migrated, the FastGPT flowNodeType should be selected by node semantics, and the matching built-in template ID should be used in the workflow-build template. The start node handles global inputs and user forms. The large-model node carries system prompts, model parameters, and context. The code node enters a JavaScript sandbox with main as the fixed entry function. Knowledge retrieval binds to dataset collections. Conditional branches become if and else connections. API and plugin nodes are preferably represented by HTTP request nodes, while public MCP services can be mounted as tools. The end node assigns variables to the final answer.

| Coze Node or Input | FastGPT Configuration Location | flowNodeType and Template ID | Execution Entity | Output and Manual Review |
| --- | --- | --- | --- | --- |
| Start node, type 1, receiving user input and form fields | Workflow start node | workflowStart; builtin:workflow-start | FastGPT workflow engine | Emits startup variables; check field names, required flags, and types |
| Large-model node, type 3, with prompts and model parameters | AI chat node | chatNode; builtin:ai-chat | Configured language model | Emits model text; review model, temperature, prompts, and referenced variables |
| Code node, type 5, running JS logic | Code node | code; builtin:code | JavaScript sandbox main function | Emits the return object; review dependencies, timeout, input structure, and returned fields |
| Knowledge retrieval node, querying recalled segments | Knowledge base search node | datasetSearchNode; builtin:dataset-search | FastGPT retrieval and vector store | Emits a chunk list; review datasetId, similarity, reranking, and TopK |
| Conditional branch node, routing by expression | If-else node | ifElseNode; builtin:if-else | Workflow engine | Emits branch connections; review null values, Boolean logic, and default branch |
| API or plugin node, type 4, calling external services | HTTP request node or MCP tool | httpRequest468; builtin:http-request | External HTTP or MCP service | Emits the response body; review authentication, field mapping, and error codes |
| End node, type 2, returning final content | Assigned answer node | answerNode; builtin:assigned-answer | Workflow engine | Emits the final reply; review variable references, streaming content, and empty answers |

After node migration, a trial run should follow the connection rules in the [FastGPT Workflow Orchestration Documentation](https://doc.fastgpt.io/guide/build/workflow/intro). Code nodes must not depend on host machine filesystems or proprietary npm packages. HTTP nodes require renewed confirmation of headers, query parameters, Body templates, and response parsing. The [FastGPT Knowledge Base Search Node](https://doc.fastgpt.io/guide/build/workflow/nodes/dataset_search) must reference a trained dataset resource. External service calls can be modeled with the [FastGPT HTTP Request Node](https://doc.fastgpt.io/guide/build/workflow/nodes/http).

## Simple Versus ChatAgent Selection Boundary

The default choice for Bot creation is --type simple. A simple application supports user-form variables defined through chatConfig.variables, welcomeConfig greetings, and recommended questions. It can connect knowledge bases, workflows, HTTP tools, OpenAPI tools, and MCP services using Streamable HTTP or SSE. Routine question answering, form collection, knowledge retrieval, business-process orchestration, and external API calls all remain within the simple boundary.

ChatAgent should be used only under two conditions. First, the business capability is already organized as a zip Skill package with SKILL.md placed directly in the archive root. Second, code execution must use the virtual-machine sandbox useAgentSandbox. Creating a chatAgent requires the --file parameter. The skills field is an array of objects containing five fixed keys that describe Skill loading, execution, and permission configuration. ChatAgent currently does not support global variables. Global variables from the original Coze Bot must be moved down to an advanced workflow, received by start-node inputs, and passed to the Agent through tool calls or sub-workflows.

The selection can be made in three steps: determine whether a zip business Skill or virtual-machine sandbox is a hard requirement; if not, use simple; if yes, inspect global and form variables, move those variables into an advanced workflow, and then create the chatAgent.

## Five Asset Categories That Can Be Automated

The first category is workflow definitions, including topology, node inputs, model prompts, and code scripts. Extraction relies on a browser session that is already signed in to read-only internal interfaces. The second category is resource icons and directory trees: icons are converted and uploaded one by one, and the four folder types are initialized. The third category is knowledge-base source files and chunk text. PDF, DOCX, Markdown, and other source files, together with plain-text chunks, can be vectorized automatically after import. The fourth category is public tools and Skill packages, including public HTTP and OpenAPI plugins, custom MCP services, and structurally valid zip Skill packages. The fifth category is agent configuration, including system prompts, greetings, recommended questions, global variables, knowledge bases, and tool associations.

Link-level acceptance is still required after automatic migration. Each workflow node should be test-run to verify that ObjectId and versionId values point to resources in the target environment. The application debugging page should validate form variables, greetings, knowledge recall, and tool invocation. Logs should confirm latency and errors for model, HTTP, and code nodes. Vector indexing, workflow trial runs, agent test, and agent run consume team model credits, so quotas should be confirmed beforehand.

## Four Manual Configuration Checklists

The first checklist covers third-party API keys and OAuth credentials. Coze-exported configuration does not include plaintext third-party private keys. After migration, secrets must be injected through --header-secret or re-entered in the web console tool configuration. Minimal requests should then verify authentication, refresh-on-expiry, and permission scopes.

The second checklist covers Coze-exclusive plugins and image-flow canvases. Store plugins that depend on platform authentication cannot be migrated as same-name components. In flow_mode=1, image-generation type 16 and canvas type 23 canvasSchema also have no same-name FastGPT component. Image generation should be replaced with an external HTTP or MCP interface. Canvas interaction should be decomposed into data structures, code processing, and result rendering, with placeholder logic retained in code nodes.

The third checklist covers tabular knowledge bases with format_type=1. Such data cannot be uploaded directly as ordinary long text. For semantic retrieval, CSV or XLSX data should first be exported from Coze and converted into Markdown sections organized as "column: value", giving each row independent semantics before dataset import. For precise conditional queries, data should be placed in a business database and wrapped as an HTTP tool for conditional workflow calls.

The fourth checklist covers Data Table, long-term memory, and publishing channels. Coze built-in Data Table, user memory, conversation history, and callbacks for WeChat Official Account, WeCom, and Feishu bots are not migrated automatically. Data tables should be replaced by external databases or HTTP tools. Long-term memory should be rebuilt with FastGPT memory and variable mechanisms. Callback URLs, webhooks, and external links must be reconfigured in publishing channels and verified with real channel messages, signature validation, and end-to-end tests.

## Pre-Launch Acceptance and Version Boundaries

Acceptance covers four layers: resources, orchestration, applications, and channels. The resource layer confirms that the four directory trees exist independently, icons do not share incorrect paths, and knowledge-base chunks have completed vectorization. The orchestration layer confirms that the seven node templates, connections, branches, and output fields are correct. The application layer confirms that simple or chatAgent selection matches the capability boundary and that chatAgent variables have been moved into advanced workflows. The channel layer confirms that keys, webhooks, external links, and callback events are usable. Private deployments can rebuild the same resource model in open-source instances, with model access unified through Administrator then Model Providers. Vector-store capacity should be assessed using current official guidance; PgVector's default single container is suitable for million-scale, roughly 5M vectors, while Milvus 2.5.16 or later is required for ten-million-scale, more than 10M vectors. Hardware specifications should be determined by load testing.

Deployment behavior and permissions depend on your FastGPT version and configuration.
