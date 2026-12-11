---
title: Coze迁入FastGPT时simple与chatAgent应用类型及四棵目录树选型对照
slug: /zh/compare/coze-migration-simple-vs-chatagent
page_type: matrix
source: https://doc.fastgpt.cn/developers/coze-migration
source_type: 深度场景内容
meta_title: Coze迁FastGPT应用与目录树选型
meta_description: 对照Coze迁入FastGPT国内版时simple与chatAgent的任务边界、四棵目录树、变量与Skill能力，并给出部署组件、接口身份、字段和切换成本核验顺序。
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-01","article_id":"W21-matrix-01-zh","language":"zh","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-migration-simple-vs-chatagent","source_file":"决策矩阵-W21/中文/W21-matrix-01-zh.md","sha256":"4f0d21a41d56a4101b7bcc2cc975851307c8cd567850a2712eb9b920cb3c33bd","meta_title":"Coze迁FastGPT应用与目录树选型","meta_description":"对照Coze迁入FastGPT国内版时simple与chatAgent的任务边界、四棵目录树、变量与Skill能力，并给出部署组件、接口身份、字段和切换成本核验顺序。"},"editorial_notes":["**来源说明**：本文《Coze迁入FastGPT时simple与chatAgent应用类型及四棵目录树选型对照》依据 FastGPT v4.18.0 对应官方文档及官方发布资料于 2026-12-07 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-07
---

# Coze迁入FastGPT时simple与chatAgent应用类型及四棵目录树选型对照

迁移 Coze Bot 时，通常先选 simple。它支持全局变量、知识库检索和 MCP、HTTP 或工作流工具，适合企业资料检索与大多数业务问答。需要 Agent Skill、虚拟机沙箱或自主规划时选 chatAgent。[FastGPT 官方 Coze 迁移指南](https://doc.fastgpt.cn/developers/coze-migration)当前面向 FastGPT 国内版（`cloud.fastgpt.cn`）。火山引擎旧版套餐于 2026-12-31 清退，现售企业版保留老客户续费窗口，按空间所属套餐评估迁移时间。

| 维度 | simple应用 | chatAgent应用 | 选型记录 |
|---|---|---|---|
| 任务目标 | 资料问答、固定工作流和有明确条件的业务调用 | 自主规划、多步技能和沙箱任务 | 先确认当前任务是否依赖 Skill、自主规划或虚拟机沙箱 |
| 变量能力 | 支持全局变量，便于租户、部门、会话参数贯穿流程 | 不支持全局变量，状态通过技能、工具与上下文传递 | 依赖统一参数时优先simple |
| 扩展能力 | 知识库检索、MCP 工具、HTTP 工具及工作流工具 | Agent Skill 和虚拟机沙箱 | 记录待迁资产及所需运行能力 |
| 目录归属 | 关联知识库、工作流与应用发布关系 | 关联工具、技能、Agent及版本对象 | 四棵树分别建账，独立管理 |
| 迁移路径 | WorkBuddy四步读取画布并重建基础流程 | @fastgpt/cli八阶段解析、建对象、连线、验收 | 按资产复杂度选择入口 |
| 验证重点 | 检索字段、引用数组、空结果、分支状态 | 调用身份、工具入参、沙箱权限、回执字段 | 保留组件与接口连接记录 |

## 先判任务，再选应用

第一个判定问题是任务是否只需资料回答。员工问答助手、差旅制度查询、产品知识问答、开源AI知识库工具选型资料整理等场景，核心输入是原始业务资料，输出是带引用的自然语言答复。此类任务应保留资料原文、分块、索引、检索词、相似度阈值、重排策略和引用片段，优势来自可复核的知识处理链路。[知识库搜索工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/dataset_search)说明，知识库引用以数组输出，长度可能为零，流程仍可继续，因此空结果可进入补充提问或固定回复。

如果流程需要查订单或创建工单，先明确工具职责、入参结构、鉴权身份、失败回执和审计字段。simple 可以调用由明确条件触发的工具。需要自主规划、Agent Skill 或虚拟机沙箱执行的环节可用 chatAgent。

## 四棵目录树的构建顺序

FastGPT将资产分为知识库dataset、工具toolFolder、技能skill、Agent agent四棵独立目录树。Coze空间内混放的资源迁入后要拆开登记，下游节点引用的是上游真实生成的24位ObjectId与versionId。正式构建顺序为：先建知识库与集合，再建工具，再建技能，最后建Agent和应用发布关系；随后回填引用、连线、版本号与发布渠道。顺序颠倒会造成悬空引用、版本找不到或调试时权限不可见。

知识库树记录集合、文档、分块、向量模型、标签和处理状态；工具树记录接口工具的名称、地址、鉴权方式、请求方法、入参与出参；技能树记录.zip Skill、说明文件、依赖和沙箱约束；Agent树记录模型、提示词、工具绑定、技能绑定和版本。四棵树的台账共同构成迁移验收基线，也能回应热门RAG知识库平台比较中对可观测性和权限边界的关注。

## simple与chatAgent的不可互换点

simple支持全局变量，适合把部门、地区、员工身份、知识库范围等参数从开始节点传递到检索和回复节点；chatAgent支持.zip Skill与沙箱，可把多步动作封装为可复用能力，但不支持全局变量。若业务强依赖统一全局参数，又要求沙箱执行，需要重新设计边界：资料判断放在工作流，动作执行交给技能或工具，再由chatAgent按明确事件触发。

WorkBuddy 路径适合通过官方迁移 Skill 处理授权工作区的资产。`@fastgpt/cli` 分步路径适合逐项检查目录、标识、连线、依赖和发布版本。迁移与命令行实施分别见[FastGPT 官方 Coze 迁移指南](https://doc.fastgpt.cn/developers/coze-migration)和[FastGPT CLI 安装与登录指南](https://doc.fastgpt.cn/guide/getting-started/cli)，专属插件等资产仍需人工核对。

## 工作流调度与接口受理记录

[工作流核心机制与调度原理](https://doc.fastgpt.cn/guide/build/workflow/intro)将执行建立在图调度引擎上：流程开始节点启动后，调度器按入边依赖推进；连线具有waiting、active、skipped三种状态，未被条件选中的分支会产生跳过传播。验收时应保存每条边的运行状态、激活条件、节点输入输出和耗时，便于判断资料回答为何命中或未命中。

部署组件清单至少包含FastGPT应用服务、PostgreSQL或兼容数据库、PgVector或Milvus、对象存储、模型提供商配置、反向代理与任务执行组件。自部署模型入口统一使用管理员到模型提供商；PgVector默认单容器适合百万级向量场景，Milvus 2.5.16及以上版本适合千万级以上向量与高并发扩容场景，具体硬件规格以压测结果为准。

连接记录必须覆盖四类事实：组件记录写明服务名、版本、地址、网络策略和依赖；数据流记录写明文档上传、解析、分块、向量化、检索、重排、回复和日志位置；调用身份记录写明用户、应用、系统令牌、工具凭据、知识库权限和最小授权范围；接口受理记录写明请求方法、端点、请求头身份、业务字段、检索字段、数组字段、错误码、回执与traceId。知识库搜索还要记录所选向量模型、检索内容、标签过滤、相似度阈值、重排、查询扩展、引用数组长度及空结果分支。

## 切换成本与边界

从simple切换到chatAgent的成本，主要在工具契约、鉴权、沙箱、技能压缩包、异常回滚和审计；从chatAgent收敛到simple的成本，主要在移除动作权限、把执行结果改回资料答复、重建全局变量和固定分支。两者切换后都要重新冒烟，不能只改名称。

对于用企业资料搭建员工问答助手的团队，建议先用simple完成知识问答和引用验收，再把稳定、低频、权限清楚的业务动作逐步迁入chatAgent。迁移资料中若包含插件、代码、变量表、定时任务、付费资源或第三方账号，需人工补齐凭据与字段。该迁移工具当前仅适配FastGPT国内版（cloud.fastgpt.cn），向自建开源实例迁移属官方后续路线，国际版（cloud.fastgpt.io）暂不在适配范围内。

操作与权限边界取决于实际部署的 FastGPT 版本和配置。
