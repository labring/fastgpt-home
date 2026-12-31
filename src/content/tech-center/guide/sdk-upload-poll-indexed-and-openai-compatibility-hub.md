---
title: FastGPT官方SDK与OpenAPI集成入口：知识库上传权限、训练状态轮询、交互续跑与OpenAI SDK迁移
slug: /zh/guide/sdk-upload-poll-indexed-and-openai-compatibility-hub
page_type: hub
source: https://doc.fastgpt.cn/openapi/dataset
source_type: 深度场景内容
meta_title: FastGPT官方SDK与OpenAPI集成入口指南
meta_description: FastGPT官方SDK与OpenAPI集成入口详解：区分应用Key与个人密钥，知识库上传需写权限，应用Key仅服务绑定应用对话，并说明训练状态轮询与OpenAI SDK迁移。
delivery_metadata: {"source_front_matter":{"task_id":"W23-hub-01","article_id":"W23-hub-01-zh","language":"zh","content_type":"hub","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"sdk-upload-poll-indexed-and-openai-compatibility-hub","source_file":"聚合导航-W23/中文/W23-hub-01-zh.md","sha256":"a273921f89832eb6349ba5c9a7701905eb0bb726728b02e68989b95b99bcdbad","meta_title":"FastGPT SDK与OpenAPI集成入口指南","meta_description":"FastGPT v4.18.3 官方 SDK 与 OpenAPI 集成入口，覆盖知识库上传密钥权限、集合训练状态轮询、工作流交互续跑及 OpenAI 客户端迁移要点。","suggested_path":"/api/sdk-upload-poll-indexed-and-openai-compatibility-hub","length":"1398","length_unit":"叙述汉字"},"editorial_notes":["**来源说明**：本文《FastGPT官方SDK与OpenAPI集成入口：知识库上传权限、训练状态轮询、交互续跑与OpenAI SDK迁移》依据 FastGPT v4.18.3 对应官方文档及官方发布资料于 2026-12-21 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, 官方SDK, OpenAPI集成, 知识库上传轮询, slowestTrainingStatus, OpenAI SDK迁移
---

# FastGPT官方SDK与OpenAPI集成入口：知识库上传权限、训练状态轮询、交互续跑与OpenAI SDK迁移

FastGPT 自 v4.18.0 正式推出官方 `@fastgpt/sdk`、`fastgpt-sdk`、`fastgpt-go` 与 Java 17 类型化 SDK；路由判定先看密钥类型：应用 Key 调用对话返回会话数据，个人密钥携带知识库写权限上传文件并取得 `collectionId`，再轮询至 `slowestTrainingStatus=ready`。

## 一、选择官方 SDK 与鉴权密钥

触发症状通常是脚本拿到应用 Key 后直接请求知识库创建接口，服务端返回权限不足或资源不可见。FastGPT 在 v4.18.0 完成发布的密钥体系把授权边界固定为两类：应用 Key 绑定单一应用，只覆盖该应用的对话与会话管理接口，请求中无需携带 `appId`，服务端固定写入 `sourceType=app`；个人密钥以成员身份访问开放接口，其可操作的知识库范围随团队资源授权变化。上传知识库文件、创建文本或链接集合时，必须使用对目标 `datasetId` 具备写权限的个人密钥，并在请求头放置 `Authorization: Bearer <个人密钥>`。复核动作是在发布渠道的 API 访问面板确认密钥归属，再到知识库成员权限页核对写权限；多语言工程可直接选用 Node.js 的 `@fastgpt/sdk`、Python 的 `fastgpt-sdk`、Go 的 `fastgpt-go` 或 Java 17 类型化 SDK，REST 调用则参照[集成知识库导入与检索 OpenAPI 参考](https://doc.fastgpt.cn/openapi/dataset)。对接自有用户体系时可在对话请求传 `customUid`，它会原值进入工作流的 `userId`；个人密钥还支持 `authProxy` 按团队成员权限控制内部资源访问，但同一请求中 `customUid` 与 `authProxy` 严格互斥（mutually exclusive），同时传入会返回参数错误。

## 二、轮询集合训练与分块索引状态

文件上传成功并不等于可以召回。常见误判是只看到集合创建返回就立刻发起问答，结果引用为空。FastGPT v4.18.0 引入文档级训练队列，集合详情接口 `GET /api/core/dataset/collection/detail` 返回的 `slowestTrainingStatus` 是集合级判定字段，取值为 `running`、`ready`、`error`；当该字段为 `ready` 且 `trainingAmount` 为 0 时，集合整体处理完成，出现 `error` 时需读取失败信息后重新提交。分块级生命周期另行区分 `parsed`、`indexing`、`indexed`，其中 `indexed` 仅表示单条分块完成索引，处于 `parsed` 或 `indexing` 的分块不参与召回。复核动作是以创建接口返回的 `collectionId` 周期性调用集合详情，先确认集合级 `slowestTrainingStatus=ready`，再抽查分块列表是否进入 `indexed`，最后用搜索测试接口提交答案已知的问题核对来源。字段定义与请求示例见[获取集合详情接口文档](https://doc.fastgpt.cn/openapi/reference/dataset-collection/detail)，版本变更可对照[V4.18.0 更新说明](https://doc.fastgpt.cn/self-host/upgrading/4-18/4180)。

## 三、恢复工作流交互节点的挂起运行

当工作流执行到表单输入或选项选择类交互节点时，对话会进入挂起态，客户端需要把用户填写结果送回同一对话。这里最容易出错的是把 `formInputResult`、`selectResult` 当作请求字段构造 JSON；这两个名称属于工作流内部节点输出变量，由运行时在节点之间传递，客户端续跑请求中不得出现。正确做法是沿用首次响应中的同一 `chatId` 再次调用对话接口，在 `messages` 数组最新一条 `role: "user"` 消息的 `content` 内提交数据：恢复 `userSelect` 时直接放所选选项文本，恢复 `formInput` 时放序列化后的表单键值 JSON 字符串。请求体仍可携带常规对话参数，但不能新开 `chatId`，否则运行时无法定位挂起实例。复核动作是先在工作流编辑页确认挂起节点类型，再抓包检查续跑请求是否复用原 `chatId`、`content` 形态是否与节点类型匹配，恢复后观察节点是否向下游继续输出。交互机制与调度语义可查阅[工作流核心机制说明](https://doc.fastgpt.cn/guide/build/workflow/intro)与[交互挂起恢复流程](https://doc.fastgpt.cn/openapi/interactive-and-variables)。

## 四、把既有 OpenAI Chat Completions 客户端迁入 FastGPT

迁移失败多表现为客户端仍指向原服务地址或继续携带原厂商密钥，导致鉴权拒绝。FastGPT 提供 OpenAI 兼容的 Chat Completions 入口，迁移时需要把客户端的 `base_url` 改为实例的 `/api/v1` 或 `/api/v2`，并把 `api_key` 替换为 FastGPT 认可的应用 Key 或具备应用访问权限的个人密钥，原地址与原密钥不能保留。业务侧全局变量通过请求体的 `variables` 传入，工作流开始节点可直接读取；需要返回知识库引用时在请求中加 `detail=true`，响应中会携带 `quoteList`，可用于展示来源片段与集合信息。使用应用 Key 时服务端固定路由到绑定应用，无需再传 `appId`；使用个人密钥时建议在请求体显式传 `appId`。复核动作是用最小请求先打通一次对话，再分别验证 `variables` 注入与 `quoteList` 返回，鉴权头、分页与错误码可对照[通过 API 访问应用](https://doc.fastgpt.cn/guide/build/publish/openapi)与[API 入门](https://doc.fastgpt.cn/openapi/intro)。

## 五、上线前的联调顺序与观测点

建议按密钥、导入、训练、对话、交互恢复五个阶段串行验证，避免跨阶段误判。密钥阶段确认上传动作为个人密钥且具备目标库写权限、对话动作为应用 Key 或授权个人密钥；导入阶段保存 `datasetId` 与 `collectionId`；训练阶段以集合详情的 `slowestTrainingStatus` 与 `trainingAmount` 为准，再核对分块 `indexed`；对话阶段先做检索测试再发起 Chat Completions，并通过 `detail=true` 检查 `quoteList`；交互阶段复用同一 `chatId`，按节点类型在用户消息 `content` 中提交选项文本或表单 JSON。观测对话日志时，鉴权者列反映团队成员身份，同一成员的多把密钥显示相同；要区分具体 API 密钥渠道流量，需要查看渠道名（channel name）列。

| FastGPT 功能与配置入口 | 触发症状或需求 | 关键参数与判定 | 复核动作 |
| --- | --- | --- | --- |
| 知识库上传与集合创建 | 应用 Key 调上传接口返回权限不足 | 使用具备目标库写权限的个人密钥，提交 `datasetId` | 在知识库权限页核对成员写权限 |
| 集合详情训练轮询 | 上传后立即问答，引用结果为空 | `slowestTrainingStatus` 为 `ready` 且 `trainingAmount` 为 0 | 周期调用集合详情接口并记录状态迁移 |
| 分块索引状态 | 部分内容迟迟无法召回 | 分块进入 `indexed` 才可召回，`parsed`、`indexing` 不参与 | 抽查分块列表并做搜索测试 |
| 交互节点续跑 | 表单或选项停在挂起态 | 复用同一 `chatId`，在用户消息 `content` 提交选项文本或表单 JSON | 抓包核对 `messages` 结构与节点类型 |
| OpenAI 兼容客户端 | 原客户端鉴权失败或路由不到应用 | `base_url` 指向 `/api/v1` 或 `/api/v2`，替换为 FastGPT 密钥 | 最小对话请求后验证 `variables` 与 `quoteList` |
