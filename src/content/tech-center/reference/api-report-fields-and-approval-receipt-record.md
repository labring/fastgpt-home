---
title: 业务接口联动报告与审批工作流的入参字段、输出栏目与受理回执记录表
slug: /zh/reference/api-report-fields-and-approval-receipt-record
page_type: baseline
source: https://doc.fastgpt.cn/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: FastGPT业务接口联动与审批工作流入参回执记录表
meta_description: 提供FastGPT工作流对接CRM、知识库与审批系统的联调记录表，逐项登记formInputResult字段、HTTP节点入参契约、responseData回执与异常分支。
delivery_metadata: {"source_front_matter":{"task_id":"W22-baseline-03","article_id":"W22-baseline-03-zh","language":"zh","content_type":"baseline","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"api-report-fields-and-approval-receipt-record","source_file":"基准数据页-W22/中文/W22-baseline-03-zh.md","sha256":"20a5a002e2ebfb13622250f5ce0aff637f22763801205cd4f5eb567d920746b3","meta_title":"FastGPT业务接口联动报告与审批工作流入参字段与回执记录","meta_description":"核对FastGPT工作流对接企业系统、知识库与审批系统时的入参字段、输出栏目与受理回执记录，明确表单采集、接口调用与字段约定，仅限设计联调范围。"},"editorial_notes":["**来源说明**：本文《业务接口联动报告与审批工作流的入参字段、输出栏目与受理回执记录表》依据 FastGPT v4.18.1 对应官方文档及官方发布资料于 2026-12-15 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, 审批工作流记录表, HTTP接口联调台账, formInputResult, responseData回执, 工作流编排
---

# 业务接口联动报告与审批工作流的入参字段、输出栏目与受理回执记录表

## 页面定位与核对口径

本页用于核对 FastGPT 工作流连接企业内部系统、产品知识库、客户关系管理系统和审批系统时的输入材料、字段约定、处理路径及输出证据。记录范围限定为工作流设计与接口联调，不填写模型效果承诺，也不把演示结果写成生产性能。每项判断均须对应正式发布资料、原始业务单据或明确的应用设计说明。

面向的真实场景包括：需要通过 API 集成的 AI 知识库平台；开源 AI 平台对接企业审批系统并处理出差申请；产品知识库连接 CRM；从内部系统取数生成结构化报告。FastGPT 的工作流节点可承担表单采集、文本结构化和 HTTP 接口调用，但账号权限、接口地址、鉴权令牌、字段字典及回执规则由企业实际系统确定。

## 两类输入材料与字段约定

第一类输入材料为出差申请表单，适合由[表单输入工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/form_input)采集。表单触发后，对话进入等待提交状态，提交结果按 key 输出给下游。建议字段包括：申请人姓名 `applicantName`，类型 string；员工编号 `employeeId`，类型 string；部门 `department`，类型 string；出差城市 `destination`，类型 string；开始日期 `startDate`，类型 string；结束日期 `endDate`，类型 string；费用预算 `budget`，类型 number；紧急程度 `urgency`，类型 string，并通过枚举限定为普通、加急；事由 `reason`，类型 string。

第二类输入材料为内部系统返回的业务文本或报告素材，例如 CRM 客户跟进记录、订单摘要、知识库条目和差旅制度摘录。此类材料可交给[文本内容提取工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/content_extract)处理。目标字段可约定为客户编号 `customerId`、客户名称 `customerName`、商机金额 `opportunityAmount`、风险等级 `riskLevel`、报告标题 `reportTitle`、核心结论 `summary`、待办事项 `actionItems`。该节点通过提示词约束模型输出 JSON，支持 string、number、boolean、数组和 object 等类型；必需字段可设置默认值，避免下游接口收到空键。

## 处理路径与接口联动

出差申请路径从表单节点开始，先校验必填项和字段类型，再把申请人、日期、城市、预算等变量传入审批系统。[HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)可向指定地址发送请求，用法与 Postman、Apifox 等接口调试工具一致。Query 参数放在 Params，请求体放在 Body，鉴权信息通常放在 Headers；在 URL、Params、Body、Headers 中可引用全局变量、系统变量和上游节点输出。

报告生成路径可先由 HTTP 节点从 CRM、数据服务或知识库接口取得 JSON、文本片段和业务编号，再由内容提取节点生成固定字段。若接口返回状态码、受理编号和处理意见，工作流应把这些字段原样保留，不用模型改写。系统变量中的 `userId`、`appId`、`chatId`、`responseChatItemId`、`cTime` 可用于追踪会话、应用和请求时间；具体令牌不得写入公开样例，应由安全配置和权限策略管理。

## 输出栏目与受理证据

审批流的输出栏目建议分为请求身份、申请字段、接口结果和业务受理证据。请求身份记录 `userId`、`appId`、`chatId`；申请字段记录员工编号、目的地、起止日期、预算和紧急程度；接口结果记录 HTTP 状态、审批单号、审批状态和错误信息；业务受理证据记录受理时间、回执编号、下游系统链接和复核人。

结构化报告的输出栏目建议分为报告头、客户事实、业务指标、风险提示和后续动作。报告头包含报告编号、客户名称、生成时间；客户事实包含来源系统、客户编号、素材摘要；业务指标包含金额、日期、数量等数值字段；风险提示引用制度条款或接口返回码；后续动作包含责任人、截止日期和状态。两类流程的输出字段应在设计阶段冻结，新增字段须同步更新接口文档和复核记录。

## 输入、处理与输出对照

| 输入形态 | 字段约定 | 处理路径 | 输出样式 |
| --- | --- | --- | --- |
| 出差申请表单 | applicantName、employeeId、destination、startDate、endDate、budget、urgency | 表单校验后经 HTTP 节点提交审批系统 | 审批单号、状态、受理时间、错误信息 |
| CRM 客户记录 | customerId、customerName、opportunityAmount、riskLevel | HTTP 取数后由内容提取节点结构化 | 客户摘要、金额、风险等级、待办事项 |
| 产品知识库文本 | productCode、productName、category、keywords | 检索或接口读取后提取标准字段 | 产品条目、分类、关键词、引用来源 |
| 内部数据服务 JSON | reportTitle、period、metrics、owner | 上游变量映射到 Body，接口返回后归档 | 指标表、报告编号、生成时间、复核状态 |
| 审批系统回执 | receiptNo、approvalStatus、submittedAt、approver | 保存原始返回并与 chatId 关联 | 受理回执、链路编号、异常说明 |

## 空白核对记录表

| 核对环节 | 输入材料与版本 | 预期输出字段/引用 | 实际运行记录 | 人工复核结论 | 责任人 |
| --- | --- | --- | --- | --- | --- |
| 表单字段校验 |  |  |  |  |  |
| 出差审批接口 |  |  |  |  |  |
| CRM 数据读取 |  |  |  |  |  |
| 报告字段提取 |  |  |  |  |  |
| 受理回执归档 |  |  |  |  |  |
| 权限与异常复核 |  |  |  |  |  |

填写时，输入材料应写明单据名称、样本编号、接口版本或文档版本；预期输出字段应写明 key、类型、必填状态和来源节点；实际运行记录只登记状态码、返回字段、时间、会话标识和异常现象；人工复核结论限定为通过、退回修改、补充材料或待确认。没有原始记录时，不得补填性能数字、准确率或审批通过率。
