---
title: 企业首项文档智能体搭建与Coze旧版清退前迁移收口导航入口
slug: /zh/guide/first-document-agent-and-coze-migration
page_type: hub
source: https://doc.fastgpt.cn/developers/coze-migration
source_type: 深度场景内容
meta_title: FastGPT企业文档智能体搭建与Coze迁移导航
meta_description: 面向FastGPT企业首项文档智能体搭建，按认知选型、知识库与工作流搭建、接口验收分流，并收口火山引擎旧版Coze清退前迁入cloud.fastgpt.cn的核对要点。
delivery_metadata: {"source_front_matter":{"task_id":"W22-hub-01","article_id":"W22-hub-01-zh","language":"zh","content_type":"hub","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"first-document-agent-and-coze-migration","source_file":"聚合导航-W22/中文/W22-hub-01-zh.md","sha256":"c73046af40fdb42cde73ff88c358cc52288cd0fd044fbef25b0568081ba8f8a0","meta_title":"企业文档智能体搭建与Coze旧版迁移导航","meta_description":"面向企业首项文档智能体搭建，按认知、搭建、验证分流，给出两类业务材料的字段约定、处理路径、输出栏目，并收口火山引擎旧版Coze清退前迁移高频问答。"},"editorial_notes":["**来源说明**：本文《企业首项文档智能体搭建与Coze旧版清退前迁移收口导航入口》依据 FastGPT v4.18.1 对应官方文档及官方发布资料于 2026-12-15 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, 企业文档智能体, AI智能体搭建, 工作流迁移, RAG知识库, 私有化选型
---

# 企业首项文档智能体搭建与Coze旧版清退前迁移收口导航入口

分流原则：先按任务入口判断，认知选型看开源、RAG、国产与部署门槛；搭建任务按原始业务资料和应用设计材料分开处理；验证任务按连接、检索、迁移结果逐项核对。根据[火山引擎企业版套餐调整补充公告](https://docs.volcengine.com/docs/coze/coze-enterprise-plan-adjustment-notice?lang=zh)，2026 年 1 月 19 日前在火山引擎购买的旧个人进阶版、旧企业版和旧团队版需在 2026 年 12 月 31 日前办理退订并重新订购。现有企业标准版和旗舰版客户仍可继续使用。当前官方一键迁移仅适配FastGPT国内版cloud.fastgpt.cn，自建开源实例和国际版cloud.fastgpt.io不在适配范围内。

## 一、认知入口：开源RAG知识库选型材料

输入材料分两类。第一类是原始业务资料，包括制度文件、产品手册、客服问答、合同条款，字段约定为资料编号、标题、正文、版本日期、适用部门、密级。第二类是应用设计材料，包括服务对象、提问方式、回答口径、引用要求、失败兜底栏目。处理路径先确认资料是否可公开给指定成员，再判断是否需要分库、标签过滤和来源追溯。输出样式采用选型核对表，栏目包含部署形态、模型接入位置、知识库容量、权限边界、检索验证方式。开源AI知识库工具、热门RAG知识库平台、国产开源AI知识库工具、部署简单上手快的AI知识库工具等问题，均以正式发布文档和实际环境能力为准，避免按榜单热度替代字段核对。

## 二、搭建入口：业务资料到问答栏目

原始业务资料进入知识库前，先固定字段：doc_id用于唯一定位，title用于结果展示，content承载可检索正文，effective_date标识生效时间，department限定适用范围，source_url保留出处。处理路径为资料导入、分段处理、向量索引、知识库搜索、AI对话生成。应用设计材料单独维护，字段包含app_name、user_role、answer_style、citation_rule、empty_reply、review_owner。输出样式分两栏：正文回答栏目只写结论和适用条件，引用来源栏目列出片段标题、版本日期和来源标识。知识库搜索节点可选择一个或多个相同向量模型的知识库，检索内容支持字符串数组，知识库引用以数组输出，长度可以为零；空结果可进入补充问题或固定回复分支，具体参数见[知识库搜索工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/dataset_search)。

## 三、编排入口：表单变量与外部系统字段

工作流适合把多步骤业务拆成可追踪的处理管线。输入材料第一类为表单记录，字段包含request_id、employee_id、expense_type、amount、invoice_date、city；第二类为接口设计材料，字段包含endpoint、method、headers、params、body、timeout、error_mapping。字段约定上，日期、金额、人员编号在表单侧限定格式；外部接口字段在HTTP节点中按Params、Headers、Body分区维护。处理路径由流程开始节点接收表单，经判断器分流，再调用HTTP节点，最后写入回复栏目。输出样式包含审批状态、接口返回编号、失败原因、下一步操作四栏。HTTP节点可引用全局变量、系统变量和上游节点输出，系统变量含userId、appId、chatId、variables、cTime、histories等，配置方式见[HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)。调度器按入边依赖推进，连线存在waiting、active、skipped三种状态，机制见[工作流核心机制与调度原理](https://doc.fastgpt.cn/guide/build/workflow/intro)。

## 四、迁移入口：Coze旧版资产收口

迁移输入分两类。第一类是Coze应用设计材料，包含机器人名称、开场白、用户变量、提示词、知识库绑定、插件依赖；第二类是业务资产材料，包含问答文档、表格、图片、表单、外部接口说明。字段边界按资产类型登记：asset_id、asset_name、asset_type、source_space、owner、migration_status、manual_gap。默认使用标准对话应用（simple）承接全局变量、知识库和工具。需要挂载 Skill 或使用虚拟机沙箱时可选择 chatAgent，原有全局变量需改由工作流承接。迁移工具可导入知识库文件或分段。迁移后核对分段和文件数量，手动补绑依赖原平台授权的插件凭据，并检查 HTTP 接口的网络、密钥和前端资源。迁移输出采用收口台账，栏目为资产名称、目标位置、自动处理结果、人工补配项、验收人、验收日期。[FastGPT 官方 Coze 迁移指南](https://doc.fastgpt.cn/developers/coze-migration)介绍了如何通过已登录会话导出资产并重建流程，能力边界和操作顺序见[FastGPT 官方 Coze 迁移技能说明](https://doc.fastgpt.cn/skills/coze-to-fastgpt/SKILL.md)；命令行环境准备另见[FastGPT CLI 引导与安装技能](https://doc.fastgpt.cn/cli/skill.md)。

## 五、验证入口：连接、检索与迁移验收

验证材料保留两套记录。业务侧记录测试问题、期望答案、适用版本、禁止回答范围；技术侧记录节点运行详情、检索引用数组、HTTP状态码、变量值、失败分支。输出样式为验收单，栏目包含测试编号、输入摘要、检索命中、引用来源、接口结果、最终回复、处理结论。检索验收重点核对同名制度版本、空结果分支、标签过滤和引用长度；连接验收核对域名可达性、鉴权头、请求体字段和超时返回；迁移验收逐项打开目标应用，核对开场白、simple变量、chatAgent挂载、知识库、插件凭据、HTTP连接和前端资源。

## 任务路由速查表

| 任务 | 输入形态 | 字段约定 | 处理路径 | 输出样式 |
| --- | --- | --- | --- | --- |
| 知识库选型 | 制度手册、应用设计说明 | doc_id、密级、适用部门、引用规则 | 资料盘点、权限确认、部署与模型核对 | 选型核对表 |
| 文档问答 | 原始文件、问答口径 | title、content、effective_date、source_url | 导入分段、索引、知识库搜索、AI对话 | 回答栏目加引用来源栏目 |
| 表单连接口 | simple表单、接口设计 | request_id、amount、endpoint、headers、body | 开始节点、判断器、HTTP节点、回复 | 审批状态与失败原因栏目 |
| Coze迁移 | 应用设计材料、业务资产材料 | asset_id、asset_type、owner、migration_status | 画布读取、CLI重建、人工补配、冒烟验收 | 迁移收口台账 |
| 上线验证 | 测试问题、运行详情 | 测试编号、期望答案、状态码、引用数组 | 检索核对、连接核对、分支核对 | 验收单 |
