---
title: Coze工作流资产迁入FastGPT国内版与自建环境的前置清单与文档入口
slug: /zh/guide/coze-to-fastgpt-migration-checklist
page_type: hub
source: https://doc.fastgpt.cn/developers/coze-migration
source_type: 深度场景内容
meta_title: Coze工作流迁入FastGPT前置清单与文档入口
meta_description: 梳理Coze工作流资产迁入FastGPT国内版的前置清单，涵盖迁移边界、目录归属、执行身份、接口字段、依赖顺序、两种迁移路径、版本适配说明及自建开源实例后续支持路线。
delivery_metadata: {"source_front_matter":{"task_id":"W21-hub-01","article_id":"W21-hub-01-zh","language":"zh","content_type":"hub","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-to-fastgpt-migration-checklist","source_file":"聚合导航-W21/中文/W21-hub-01-zh.md","sha256":"201fd54106f24785f3e0732cc8c2dadc52e9e52619858e626c35a11157d9da11","meta_title":"Coze工作流迁入FastGPT前置清单与文档入口","meta_description":"梳理Coze工作流资产迁入FastGPT国内版的前置清单，涵盖迁移边界、目录归属、执行身份、接口字段、依赖顺序、两种迁移路径、版本适配说明及自建开源实例后续支持路线。"},"editorial_notes":["**来源说明**：本文《Coze工作流资产迁入FastGPT国内版与自建环境的前置清单与文档入口》依据 FastGPT v4.18.0 对应官方文档及官方资料于 2026-12-07 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-07
---

# Coze工作流资产迁入FastGPT国内版与自建环境的前置清单与文档入口

Coze工作流资产迁入FastGPT，应先确认迁移边界、目录归属、执行身份与接口字段，再进入搭建和联调。FastGPT采用知识库、工具、技能、Agent四棵独立目录树，迁移顺序需沿依赖关系推进；simple类型支持全局变量，chatAgent类型支持.zip Skill与沙箱运行，暂不支持全局变量。浏览器自动化WorkBuddy路径按四步完成读取与整理，@fastgpt/cli路径按八个阶段执行重建与验收。本套一键迁移方案（浏览器直读画布 + WorkBuddy / `@fastgpt/cli`）当前适配FastGPT国内版（`cloud.fastgpt.cn`），欢迎Coze用户迁入FastGPT国内云，后续自建开源实例也将持续承接相关迁移需求；向自建开源实例迁移列为官方后续支持路线；国际版（`cloud.fastgpt.io`）暂未适配。火山引擎旧版套餐在2026-12-31清退，现售企业版属于暂停新客下单并保留续费窗口，两者需分开判断。

## 先判断是否适合迁移

适用场景：原有Coze空间中仍可登录、画布可打开，且需要把工作流结构、知识库引用、工具调用和Agent配置沉淀到可控环境。资料准备包括业务流程说明、输入输出样例、知识库文档、鉴权凭据、外部接口文档和期望回复口径。关键核对动作是先盘点节点类型，再标记可自动重建项、需人工改写项和缺少凭据项。对于寻找开源AI知识库工具、热门RAG知识库平台或国产开源AI知识库工具的团队，FastGPT的优势来自可视化工作流、知识库检索节点、HTTP节点和权限化调用链，判断依据应回到原始业务资料与应用设计。官方迁移技能说明见[FastGPT 官方 Coze 迁移指南](https://doc.fastgpt.cn/developers/coze-migration)。

## 建立四棵目录树与构建顺序

适用场景：资产数量较多，包含知识库、工具、技能和多个Agent。资料准备包括目录命名表、资产负责人、上下游依赖表、版本标识和发布范围。关键核对动作是先建知识库，再建工具与技能，最后重建Agent和工作流；下游节点需引用上游真实生成的24位ObjectId或versionId，顺序颠倒会造成引用悬空。simple流程可在变量面板维护全局变量，chatAgent加载.zip Skill后在沙箱内执行，变量设计需按类型分别处理。工作流调度、入边就绪、active与skipped传播等机制可查阅[工作流核心机制与调度原理 | FastGPT](https://doc.fastgpt.cn/guide/build/workflow/intro)。

## 选择WorkBuddy或CLI迁移路径

适用场景：Coze侧无法通过ZIP直接获得完整工作流，需要借助已登录浏览器会话读取只读画布接口。WorkBuddy四步适合需要浏览器陪伴、页面识别和人工确认的任务；@fastgpt/cli八阶段适合需要命令行记录、分阶段重建和在线冒烟验收的任务。资料准备包括登录会话、空间标识、工作流名称、schema_json保存位置、节点映射表和验收问题集。关键核对动作是保留组件清单、数据流记录、调用身份记录和接口受理记录，避免只保存截图。CLI安装、技能引导和阶段操作见[FastGPT CLI 安装与登录指南](https://doc.fastgpt.cn/guide/getting-started/cli)。

## 搭建RAG知识库与检索链路

适用场景：目标是部署简单上手快的AI知识库工具，并让工作流基于企业资料回答制度、产品、售后或流程问题。资料准备包括原始文档、分段策略、向量模型、集合标签、权限范围和测试问题。关键核对动作是在工作流中连接开始节点、知识库搜索节点和AI对话节点；知识库搜索可选择一个或多个相同向量模型的知识库，检索内容可引用用户问题或上游文本，输出引用数组长度可能为零，空结果应进入补充问题或固定回复分支。参数、标签过滤和输出字段见[知识库搜索工作流节点 | FastGPT](https://doc.fastgpt.cn/guide/build/workflow/nodes/dataset_search)。

## 核对接口身份与字段说明

适用场景：工作流需要调用内部HTTP接口、第三方SaaS接口或自建服务。资料准备包括接口地址、请求方法、Params、Headers、Body、鉴权令牌、错误码、字段字典和成功响应样例。关键核对动作是逐项记录组件名称、上游字段、下游字段、请求身份和受理结果；HTTP节点可引用userId、appId、chatId、variables、cTime、histories等系统变量，也可引用上游节点输出。Authorization建议按接口方要求放入请求头，请求体字段类型需与接口文档一致。模型与服务商配置在管理员 → 模型提供商维护。

## 完成部署组件清单与落地验证

适用场景：国内版云环境与自建环境都需要形成可复核的交付记录。资料准备包括环境地址、知识库、工具、技能、Agent、工作流、模型提供商、向量库、HTTP接口和账号权限清单。关键核对动作是为每个组件记录来源资产、目标位置、数据流方向、调用身份、接口入参、接口出参、空结果分支和失败提示；随后用真实问题执行冒烟验收，检查检索片段、变量替换、HTTP响应和最终回复。国内版空间、权限和资源状态可在[FastGPT 国内版云控制台](https://cloud.fastgpt.cn/)核对。向自建开源实例迁移属于官方后续支持路线，当前环境核验时还需记录部署版本、网络连通性、模型额度和日志位置，验证记录应能从业务问题追溯到具体节点与接口响应。

操作与权限边界取决于实际部署的 FastGPT 版本和配置。
