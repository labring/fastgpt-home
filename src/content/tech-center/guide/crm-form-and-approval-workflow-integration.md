---
title: 连接CRM查询、表单补全与内部审批接口的业务工作流导航入口
slug: /zh/guide/crm-form-and-approval-workflow-integration
page_type: hub
source: https://doc.fastgpt.cn/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: FastGPT连接CRM查询、表单补全与审批工作流入口
meta_description: 面向CRM资料查询、动态表单补全与审批回写场景，梳理FastGPT工作流在formInputResult采集、HTTP节点调用与responseData回执上的配置入口。
delivery_metadata: {"source_front_matter":{"task_id":"W22-hub-07","article_id":"W22-hub-07-zh","language":"zh","content_type":"hub","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"crm-form-and-approval-workflow-integration","source_file":"聚合导航-W22/中文/W22-hub-07-zh.md","sha256":"9385f438c177ff86f185c783de86d3d803edcdb9186fdd67d1a29e9a34676bf9","meta_title":"CRM查询表单补全审批接口工作流入口","meta_description":"面向CRM查询、表单解析、内部审批与数据回写场景，按输入材料、字段约定、处理路径和输出栏目分流，核对FastGPT工作流节点与官方接口文档。"},"editorial_notes":["**来源说明**：本文《连接CRM查询、表单补全与内部审批接口的业务工作流导航入口》依据 FastGPT v4.18.1 对应官方文档及官方发布资料于 2026-12-15 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, 业务工作流编排, CRM查询接口, 表单输入补全, formInputResult, 审批接口对接
---

# 连接CRM查询、表单补全与内部审批接口的业务工作流导航入口

分流原则先看输入材料：一类是自然语言问题、制度文档和知识库片段，适合先走检索增强，再由模型生成答复或待确认字段；另一类是客户编号、申请单、表单文件和接口报文，适合先做字段抽取与校验，再通过HTTP节点调用CRM、审批或回写接口。输出也要提前定界：问答类返回答案、引用和追问；事务类返回结构化字段、接口状态、单据编号和错误信息。

## 一、产品资料问答与CRM客户查询

输入材料包括产品手册、售后政策、报价说明等知识库资料，以及来自会话或全局变量的客户编号、客户名称。字段边界要分开：检索内容只承载问题或改写后的查询词；客户编号、合同号、地区等过滤条件进入参数或请求体，避免让模型臆造客户身份。处理路径为流程开始后接入知识库搜索，取得引用数组；需要客户档案时，再由HTTP请求节点携带鉴权头查询CRM。输出栏目建议设为answer、quoteList、customerId、customerName、creditStatus和sourceDoc。知识库引用是数组，长度可以为零，空结果时可进入补充问题或固定回复分支。参数与权限按[知识库搜索工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/dataset_search)核对。

## 二、表单解析、字段补全与结构化入库

输入材料采用两类：第一类是PDF、图片或表格中的申请内容，经文件识别或文本提取后进入模型；第二类是业务人员在对话中补充的缺漏信息，如金额、日期、用途、成本中心。字段约定在开始节点或全局变量中列明，例如formType、applicant、department、amount、currency、startDate、endDate、reason和attachmentUrl。处理路径先抽取字段，再用判断器检查必填项、金额格式和日期关系；缺失时回到追问，完整后组装JSON并调用业务系统。输出样式采用固定栏目：parsedFields、missingFields、confidence、requestBody、writebackId和errorMessage。接口地址、Params、Headers和Body均可引用全局变量、系统变量与上游节点输出，具体写法对照[HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)。

## 三、出差申请与企业审批系统对接

输入材料包括差旅制度知识库和员工提交的出差申请。制度资料负责回答期限、标准、城市分类和报销要求；申请单负责提供审批所需事实。字段边界应保持稳定：制度文本不直接写入审批单号，员工填写内容不直接覆盖制度阈值。处理路径先检索制度，再抽取申请字段并校验预算、日期和城市标准；通过后由HTTP节点向审批系统创建流程，随后查询审批状态。输出栏目包括policyAnswer、tripForm、approvalId、approvalStatus、approver、nextAction和failReason。工作流由流程开始启动，调度器依据入边依赖推进；无依赖节点可并发执行，未选中的分支会产生跳过传播，编排时据此放置校验、提交和通知节点。运行机制以[工作流核心机制与调度原理](https://doc.fastgpt.cn/guide/build/workflow/intro)为准。

## 四、自然语言查数与业务分析回写

输入材料包括员工的自然语言问题，以及数据库或分析服务暴露的受控查询接口。字段约定要限制可查询范围，例如metric、timeRange、dimension、customerSegment和limit；敏感表、直连账号和自由SQL不放入普通对话变量。处理路径先识别指标与时间范围，再做权限判断和参数补全，随后调用分析API，最后把结果交给模型生成摘要。输出栏目分为sqlOrQueryId、chartType、rows、summary、warning和auditId。若结果用于CRM跟进或审批备注，回写报文只传摘要、指标编号、操作者ID和关联单据，保留接口返回的状态码与错误体。

## 任务路由速查表

| 任务 | 输入形态 | 字段约定 | 处理路径 | 输出样式 |
| --- | --- | --- | --- | --- |
| 产品资料问答 | 产品文档、用户问题 | question、productCode、tags | 知识库搜索后生成答案 | answer、quoteList、sourceDoc |
| CRM客户查询 | 客户编号、自然语言问题 | customerId、customerName、token | 检索资料并调用CRM接口 | customerProfile、creditStatus、errorMessage |
| 表单补全 | 表单文件、对话补充信息 | applicant、amount、dates、reason | 抽取、校验、追问、组装JSON | parsedFields、missingFields、writebackId |
| 出差审批 | 差旅制度、出差申请单 | department、city、budget、startDate | 制度核对后创建审批并轮询状态 | approvalId、approvalStatus、nextAction |
| 业务分析 | 自然语言问题、分析API参数 | metric、dimension、timeRange、limit | 语义解析、鉴权、取数、摘要 | rows、chartType、summary、auditId |

落地时先准备两类原始材料：可检索文档和可调用接口资料；再为每个应用固定输入字段、分支条件和输出栏目。调试顺序建议先用单条记录验证字段映射，再检查空引用、接口超时、鉴权失败和分支跳过，最后开放给对应权限范围的使用者。
