---
title: 跨部门复用企业智能体与文档工作流：输入字段契约与结构化输出设计
slug: /zh/guide/cross-department-agent-input-and-output-contracts
page_type: deep
source: https://doc.fastgpt.cn/guide/build/workflow/intro
source_type: 深度场景内容
meta_title: FastGPT跨部门智能体字段契约与结构化输出设计
meta_description: 企业跨部门复用智能体常因字段名称、必填规则与回传结构不统一而复制应用。FastGPT通过表单输入formInputResult与可视化工作流统一入口契约，保障权限与接口收敛。
delivery_metadata: {"source_front_matter":{"task_id":"W22-deep-01","article_id":"W22-deep-01-zh","language":"zh","content_type":"deep","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"cross-department-agent-input-and-output-contracts","source_file":"深度内容-W22/中文/W22-deep-01-zh.md","sha256":"173529127238acc8d6dbbeb91c31ed4eb76fd5651698bf5f3b4cbe44c26d08f5","meta_title":"跨部门复用企业智能体：字段契约与结构化输出设计","meta_description":"企业跨部门复用智能体常因字段名称、必填规则与回传结构不统一而复制应用。FastGPT用可视化工作流统一入口契约，把部门差异收敛到字段、分支与输出模板，保障权限与接口不分叉。"},"editorial_notes":["**来源说明**：本文《跨部门复用企业智能体与文档工作流：输入字段契约与结构化输出设计》依据 FastGPT v4.18.1 对应官方文档及官方发布资料于 2026-12-15 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, 企业智能体搭建, 跨部门工作流复用, formInputResult, 输入字段契约, 结构化输出
---

# 跨部门复用企业智能体与文档工作流：输入字段契约与结构化输出设计

企业把智能体从单点问答推进到跨部门复用时，最先暴露的问题通常在入口：合同、制度、工单、报销单、客户邮件进入同一条流程，若字段名称、必填规则、检索范围和回传结构没有契约，部门间只能复制应用，后续权限、提示词和接口也会分叉。FastGPT 的处理方式是把对话、表单、知识库、判断、模型和外部接口放进可视化工作流，由图调度引擎按节点依赖推进；技术团队可在一套底座上保留通用配置，再把部门差异收敛到字段、分支和输出模板。

## 选型背景：私有化、开源与文档自动化同时出现

技术团队评估热门 RAG 知识库平台时，常见线索包括适合私有化部署的 AI 知识库工具、部署简单上手快的工具、开源方案以及可承接文档自动化的平台。前两类诉求关注安装、模型配置、权限和资料导入；开源诉求关注代码可获得、可审计和可二次开发；文档自动化则要求系统能接收真实材料，抽取固定栏目，调用内部系统，并留下可回查记录。

FastGPT v4.18.1 的工作流以节点和连线构成处理管线。流程开始后，调度器依据入边依赖判断节点是否就绪；无依赖节点可并发执行，条件未选中的分支会产生跳过传播。该机制使合同审查、制度问答、售后工单等任务可以共用模型、知识库和接口节点，同时通过条件分支维持部门规则。[工作流核心机制与调度原理](https://doc.fastgpt.cn/guide/build/workflow/intro)说明了图调度、连线状态和跳过传播的运行方式。

## 底座组成：通用配置与部门差异分层

一套可复用方案建议先固定通用层：管理员在「管理员 → 模型提供商」维护语言、索引、重排和语音合成等模型能力；知识库按资料密级、业务域和向量模型划分；HTTP 节点统一定义内部合同、工单、归档系统的地址、鉴权头和错误处理。部门层只保留差异内容，例如法务关心相对方、金额、付款节点和风险条款，人事关心制度编号、适用人群、生效日期和例外审批，售后关心客户编号、产品型号、故障现象和承诺期限。

通用层减少重复配置，部门层通过表单字段、知识库集合、提示词和 JSON 输出模板体现差异。跨部门复用时，应避免让每个部门直接修改主流程。更稳妥的做法是发布一个主应用，在表单中设置业务类型，再由问题分类或判断器进入对应分支；部门管理员维护本部门知识库和输出模板，平台管理员维护模型与接口。

## 两类输入材料的字段契约

第一类材料是合同 PDF 或 Word 草案。入口采用文件字段加少量文本字段，建议字段包括 `materialType` 固定为合同、`contractFile` 为文件链接列表、`counterparty` 为相对方名称、`department` 为发起部门、`expectedAction` 为审查、归档或用印申请。文件字段提交后输出可供后续节点使用的链接列表，实际类型和数量受部署限制；合同正文可由文档解析链路进入文本处理，元数据用于路由和留痕。

第二类材料是内部制度网页或制度文件，例如差旅、采购、考勤制度。入口字段建议包括 `materialType` 固定为制度、`docTitle`、`docNumber`、`effectiveDate`、`audienceScope`、`questionText` 和 `collectionTag`。其中 `questionText` 承接员工的自然语言问题，`collectionTag` 用于限制检索集合。字段名称展示给填写人，唯一变量 key 进入下游节点；必填项未填写时表单会显示校验提示，避免空字段进入检索或模型节点。

[表单输入工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/form_input)支持用户交互、可重复添加和触发执行。节点触发后，对话进入交互状态并隐藏常规输入框，系统保存当前工作流状态；用户提交后，节点按 key 输出完整对象，也提供每个字段的独立输出。单选、多选可使用固定选项或变量引用的动态选项；动态选项列表为空时节点返回明确错误，这一行为适合在发布前通过调试暴露配置问题。

## 从真实输入到可运行任务

合同任务可按以下路径运行：表单收集文件和元数据，文件链接进入文档解析或内部解析服务，解析文本与相对方、金额等字段进入模型节点；提示词要求输出固定 JSON，包含合同主体、标的、金额币种、付款安排、交付期限、违约条款、风险等级和待确认问题。模型输出经字段校验后，由 HTTP 节点写入合同台账或发起审批；若缺少关键栏目，进入人工补充分支。

制度任务则从员工问题出发：表单接收制度标题、适用范围和问题，知识库搜索节点选择一个或多个相同向量模型的知识库，检索内容可引用用户问题或上游改写后的查询。[知识库搜索工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/dataset_search)以数组输出引用，长度可以为零；即使没有命中片段，链路仍可继续。流程可用判断器检查数组长度，空结果进入补充提问或固定回复，命中后由模型节点按依据、结论、适用条件、例外情形和来源片段输出。

外部系统对接由 [HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)完成。其用法与 Postman、Apifoy 等接口调试工具接近，Params、Headers、Body 可引用全局变量、系统变量和上游输出；系统变量包含 userId、appId、chatId、cTime 和 histories 等。合同分支可把结构化结果 POST 到台账，制度分支可把高频问题和来源写回运营表。调用身份、鉴权令牌和接口限额应在部署侧统一管理。

## 实操对照表

| 输入形态 | 字段约定 | 工作流处理路径 | 结构化输出 | 人工回查动作 |
| --- | --- | --- | --- | --- |
| 合同 PDF 草案，附相对方和申请部门 | `materialType=contract`；`contractFile` 必填文件；`counterparty` 必填文本；`department` 单选 | 表单 → 文档解析 → 条款抽取模型 → 字段校验 → HTTP 写入台账 | `parties`、`subject`、`amount`、`paymentTerms`、`deliveryDate`、`riskLevel`、`openQuestions` | 法务核对风险等级和缺失条款，确认后允许用印 |
| 供应商合同 Word 修订版 | `contractFile`；`versionNo`；`redlineOnly` 布尔；`expectedAction=review` | 表单 → 解析服务 → 差异分支 → 风险条款模型 → 判断器 | `changedClauses`、`riskTags`、`suggestedReply`、`approvalRequired` | 采购负责人确认商务条款，法务确认免责和违约责任 |
| 差旅制度文件加员工提问 | `materialType=policy`；`docTitle`；`audienceScope`；`questionText` 必填；`collectionTag` | 表单 → 知识库搜索 → 空结果判断 → 制度问答模型 → 指定回复 | `answer`、`basisSnippets`、`effectiveDate`、`applicableRoles`、`exceptionPath` | 人事每月抽检高争议答案，维护过期制度集合 |
| 采购制度网页链接和场景描述 | `docUrl`；`docNumber`；`scenarioText`；`amountRange`；`department` | 表单 → 标签过滤检索 → 阈值判断 → 模型生成办理口径 | `conclusion`、`requiredDocuments`、`approvalChain`、`sourceTitles` | 采购管理员复核金额边界和审批链，反馈错误来源 |
| 售后制度知识条目与客户问题 | `productLine` 多选；`customerQuestion`；`region`；`serviceLevel` | 表单 → 多知识库检索 → 重排 → 答复模型 → 工单系统 HTTP | `replyDraft`、`policyBasis`、`commitmentDeadline`、`ticketPayload` | 客服主管检查承诺期限，超范围答复转二线 |

## 输出栏目设计与复用边界

结构化输出应服务下游系统和人工审核，字段名保持稳定，字段含义在部门模板中写明。合同输出保留原文位置或条款编号，便于审查人回到原文；制度输出必须包含来源标题、片段和生效日期，避免模型只给结论。金额、期限、审批链等字段采用明确类型，布尔字段只表达真或假，枚举值由表单选项约束。自由文本字段限制在结论、建议和待确认问题，避免把整段模型回答当作数据入库。

复用边界同样需要前置定义。主流程可以复用模型提供方、调度机制、表单校验、HTTP 调用和知识库搜索节点；部门私有的资料、密级标签、提示词、输出枚举和审批接口不应强行共用。知识库搜索只应选择相同向量模型的库，标签过滤的可用性受版本和商业能力影响；文件字段受部署的文件类型与数量约束；外部接口要确认服务额度、网络连通和调用身份权限。

落地时可先选一条合同审查流程和一条制度问答流程完成端到端调试，再把稳定节点沉淀为团队通用配置。每次调整字段 key、必填规则或输出栏目，都应检查下游变量引用、HTTP Body 和人工审核表。这样形成的智能体复用，范围清晰，输入可校验，输出可入库，异常分支和人工回查也能在运行详情中追踪。
