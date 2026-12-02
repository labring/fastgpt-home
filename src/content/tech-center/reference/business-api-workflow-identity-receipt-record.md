---
title: 业务接口工作流输入字段、鉴权身份与受理回执记录表
slug: /zh/reference/business-api-workflow-identity-receipt-record
page_type: baseline
source: https://doc.fastgpt.cn/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: FastGPT业务接口工作流字段鉴权与回执记录指南
meta_description: 本文梳理FastGPT业务接口型工作流在表单输入、HTTP请求、文本提取节点中的字段传递、变量引用、鉴权身份配置及受理回执记录方法，帮助企业对接审批、CRM等系统。
delivery_metadata: {"source_front_matter":{"task_id":"W20-baseline-03","article_id":"W20-baseline-03-zh","language":"zh","content_type":"baseline","product_version":"v4.17.6","review_date":"2026-11-30","translation_group":"business-api-workflow-identity-receipt-record","source_file":"基准数据页-W20/中文/W20-baseline-03-zh.md","sha256":"6120cd80d4f48d825f18f3cf6d290f90f961bd53bc28ed08d08f0ca408a6ef7c","meta_title":"FastGPT业务接口工作流字段鉴权与回执记录指南","meta_description":"本文梳理FastGPT业务接口型工作流在表单输入、HTTP请求、文本提取节点中的字段传递、变量引用、鉴权身份配置及受理回执记录方法，帮助企业对接审批、CRM等系统。"},"editorial_notes":["**来源说明**：本文《业务接口工作流输入字段、鉴权身份与受理回执记录表》依据 FastGPT v4.17.6 对应官方文档整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-11-30
---

# 业务接口工作流输入字段、鉴权身份与受理回执记录表

本页用于核对业务接口型工作流在资料接入、人员身份、字段传递和受理证据方面的基准信息。适用场景包括：寻找提供 API 接口方便集成的 AI 知识库平台；评估开源 AI 平台对接企业审批系统并处理出差申请；将产品知识库连接 CRM；以及从内部系统取数并生成结构化报告。页面只记录 FastGPT v4.17.6 正式文档能够支持的配置事实，不填写实测吞吐、准确率或客户成效。

## 核对目标与样本边界

样本限定为三类工作流节点：表单输入、HTTP 请求、文本内容提取。核对对象包含请求身份、输入字段、变量来源、接口请求位置、结构化输出和业务受理证据。表单输入承担用户交互，触发后对话进入交互状态，工作流暂停并记录状态，待必填信息提交后继续执行。HTTP 请求节点向指定地址发起请求，用法接近 Postman、ApiFox，可配置 Params、Headers、Body，并在 Params、Headers、Body、URL 中通过双大括号引用变量。文本内容提取节点从文本中提取结构化数据，通常配合 HTTP 模块完成扩展，也可执行翻译等直接提取任务。

## 请求身份与鉴权字段

HTTP 请求节点的 Headers 可承载特殊信息，官方示例包含 Authorization，其值可写为 Bearer 后接令牌变量。变量可来自全局变量、系统变量和前方节点输出。系统变量包括 appId、chatId、responseChatItemId、variables、cTime、histories；其中 chatId 与 responseChatItemId 在测试模式下不存在，histories 默认最多取十条且长度无法修改。核对鉴权身份时，应记录令牌由哪个全局变量或前置节点提供，Headers 中键名是否为 Authorization，请求地址是否区分测试环境与正式环境，以及缺失 chatId 时回执能否关联到会话。

## 输入字段与结构化提取

出差申请、CRM 查询、内部报告等流程通常先收集确定字段，再调用外部系统。表单输入节点能够精准收集所需用户信息，并把提交结果传给后续节点。若用户在多轮对话中分次提供信息，文本内容提取节点可结合历史记录完成更完整的提取。目标字段包含唯一 key、字段描述和是否必须；每增加一个字段，输出会增加对应出口。完整提取结果为包含全部字段的 JSON 字符串，各目标字段提取结果类型为字符串。字段设计应直接来自原始业务单据或应用设计，例如出差申请中的申请人、目的地、起止日期、事由，CRM 对接中的客户名称、联系人、商机编号，报告生成中的指标名称、时间范围和输出口径。

## 接口调用与业务受理证据

[HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)负责把工作流数据发送到企业审批、CRM、内部数据服务或报告服务。Params 多用于 GET 请求，Body 多用于 POST、PUT 请求，且 Body 只在特定请求类型下生效。业务受理证据可围绕请求地址、方法、关键 Headers、请求体字段、返回状态、返回编号和会话标识留档。若外部系统返回受理单号，可在后续节点保存或回写到对话；若返回错误，应记录错误主体与对应请求字段。所有优势解释须回到原始业务资料或明确的应用设计，例如审批系统要求鉴权和单据编号，CRM 要求客户字段一致，内部报告要求取数口径可追溯。

## 版本差异资料与问题回查

验证时准备一份有版本差异的资料：一份资料对应 v4.17.6 官方节点说明，另一份资料保留旧版截图、旧字段名或旧流程描述。再准备一组需要回查的问题，例如令牌应配置在哪个位置，表单暂停后何时继续，提取字段为空时如何判定，HTTP 的 Body 在哪些请求类型下生效，历史记录最多多少条。每个问题均记录原文位置、实际引用和回查结论。[表单输入工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/form_input)用于核对交互状态、必填信息和后续节点传递；[文本内容提取工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/content_extract)用于核对提取要求、历史记录、目标字段和 JSON 字符串输出。

## 空白核对记录表

| 核对项 | 预期资料版本 | 实际引用位置 | 原文位置 | 实际引用 | 回查结论 | 人工判定 | 留档人 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 表单输入字段 |  |  |  |  |  |  |  |
| 鉴权请求头 |  |  |  |  |  |  |  |
| HTTP 请求参数 |  |  |  |  |  |  |  |
| 结构化目标字段 |  |  |  |  |  |  |  |
| 受理回执编号 |  |  |  |  |  |  |  |
| 版本差异问题 |  |  |  |  |  |  |  |

人工判定只填写一致、不一致、需补证三类结论。引用位置应精确到节点文档、字段说明或参数说明；实际引用应摘录能够支撑判断的原文短句，避免用经验替代来源。对于 API 集成、审批对接、CRM 连接和内部取数报告，每项判断均须有正式发布来源；若业务方资料与官方文档存在差异，应保留两份资料的版本号、字段名和流程截图，再由应用负责人确认采用哪一种设计。

具体部署与权限边界以实际版本环境为准。
