---
title: 把既有模型、CRM查询与审批系统接入FastGPT工作流：字段映射与受控写入实操
slug: /zh/guide/crm-queries-and-controlled-approval-writes
page_type: deep
source: https://doc.fastgpt.cn/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: FastGPT工作流接入模型与CRM审批接口实操
meta_description: 详解FastGPT工作流连接既有模型、CRM查询与内部审批接口的实操路径，通过variables字段映射、表单确认与HTTP节点responseData回执实现受控业务写入。
delivery_metadata: {"source_front_matter":{"task_id":"W22-deep-04","article_id":"W22-deep-04-zh","language":"zh","content_type":"deep","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"crm-queries-and-controlled-approval-writes","source_file":"深度内容-W22/中文/W22-deep-04-zh.md","sha256":"eb4a16ca3e19b2d9ccb1b150275564ecdc7e67b753baf2fe302feeedbbceab14","meta_title":"FastGPT工作流接入模型与CRM审批实操","meta_description":"讲解FastGPT工作流接入既有模型、CRM查询与审批系统的实操方法，涵盖输入材料与字段契约定义、字段映射、受控写入及节点核对，助团队搭建可验证的智能业务流程。"},"editorial_notes":["**来源说明**：本文《把既有模型、CRM查询与审批系统接入FastGPT工作流：字段映射与受控写入实操》依据 FastGPT v4.18.1 对应官方文档及官方发布资料于 2026-12-15 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, 可视化工作流, CRM接口集成, 审批系统对接, HTTP请求节点, responseData
---

# 把既有模型、CRM查询与审批系统接入FastGPT工作流：字段映射与受控写入实操

企业把产品知识库、客户资料和差旅审批放进同一套智能流程时，最先要划清的边界是模型与业务接口的职责。语言模型负责理解自然语言、抽取字段、生成答复和草拟单据；CRM、审批系统和权限服务仍由各自接口承担查询、校验、写入与流转。FastGPT 工作流位于两者之间，用节点把用户输入、知识库检索、HTTP 调用、表单确认和分支选择串成可回放的执行链路。实施团队只要先固定输入材料、字段契约和输出栏目，再逐节点核对运行详情，就能得到一条从资料读取到受控业务动作的可验证路径。

## 一、先定义两类输入材料与字段契约

第一类材料是产品与制度资料，包括产品手册、售后政策、差旅标准、报销期限和审批层级。资料进入知识库前，应按业务主题拆分文档，保留标题、版本、适用区域、生效日期和来源链接。工作流通过知识库搜索取得片段，模型只能基于引用内容回答制度类问题；搜索结果为空时进入补充提问或固定提示分支，避免凭经验编造。

第二类材料是业务动作请求，包括客户查询、联系人变更、出差申请和报销提交。这类材料不能停留在自由文本，必须收敛为字段。CRM 查询常用字段包括 customerName、customerId、contactName、phone、ownerDept 和 queryScope；出差申请常用字段包括 applicantId、dept、city、startDate、endDate、reason、budget、currency 和 attachmentUrls。字段名、类型、是否必填、枚举值和长度限制在表单与接口两侧保持一致，日期统一使用带年月日的格式，金额单独保留币种。

字段契约还要标明读写性质。customerId、applicantId、dept 可从登录态或上游系统取得，不由用户随意填写；customerName、city、startDate、endDate、reason、budget 由用户提交；审批单号、审批状态、失败原因由业务系统返回。模型可以补全建议文本和结构化草案，不能直接授予权限，也不能跳过接口校验。

## 二、用节点编排读取、判断与写入

开始节点接收用户问题或会话变量后，先进入意图判断。制度咨询走知识库搜索，业务办理走表单输入，已有单据查询走 CRM 或审批系统的只读接口。[知识库搜索工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/dataset_search)可选择一个或多个相同向量模型的知识库，输出引用数组；数组长度可能为零，因此下游要按空结果设置分支。检索内容可引用用户问题，也可引用上游整理后的检索词，返回预算按 tokens 控制。

需要精确收集联系人、行程和金额时，使用[表单输入工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/form_input)。每个输入项设置展示名称、唯一 key、类型和必填状态；文本可限制长度，数值可设置范围，单选和多选可使用固定选项，也可引用上游数组动态生成。提交后节点输出完整对象，同时提供各字段独立输出，HTTP 节点和模型节点都能按 key 引用。动态选项为空会返回明确错误，编排时应为上游查询失败准备提示分支。

涉及查询后修改、创建客户跟进记录或提交审批时，在写入前增加[用户选择工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/user-selection)。页面展示系统取回的客户名称、行程、预算和制度依据，用户选择确认、修改或取消。选择节点只恢复被选中的分支，确认分支才连接写入接口；修改分支回到表单，取消分支结束流程。这样模型生成内容与最终业务动作之间保留了一次明确的人工确认。

## 三、HTTP接口承担系统边界内的真实动作

[HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)的用法与 Postman、Apifox 一致，可配置 URL、Params、Headers 和 Body，并在各处引用全局变量、系统变量与上游节点输出。只读查询通常使用 GET，把 customerId、queryScope 或 approvalNo 放入 Params；创建和审批动作使用 POST 或 PUT，在 JSON Body 中传递表单字段。鉴权令牌放入 Header，令牌申请、刷新和吊销由企业权限服务管理。

CRM 查询接口应返回客户主档、联系人、归属部门和最近跟进记录；审批接口应负责预算校验、假期冲突检查、审批人计算和单据落库。FastGPT 不复制这些业务规则，只传递契约内字段并处理返回值。接口返回成功后，工作流记录 customerId、approvalNo、status 和 submittedAt；返回失败时保留 errorCode、errorMessage 和 requestId，页面提示用户修改或联系管理员。

为了让写入受控，HTTP 节点前至少设置三类检查：必填字段检查、枚举与格式检查、制度引用检查。金额超过差旅标准时，页面同时展示知识库引用、预算金额和升级审批分支；客户关键字匹配多条记录时，先让用户从动态选项中选择唯一客户，再进入后续写入。

## 四、字段映射与处理路径对照

| 输入形态 | 字段约定 | 工作流处理路径 | 结构化输出 | 人工回查动作 |
| --- | --- | --- | --- | --- |
| “华东区张伟负责的客户最近报价是多少” | customerName、ownerName、region、queryScope；均为字符串，queryScope 限本部门 | 知识库搜索产品政策；HTTP 调 CRM 只读接口；模型合并报价与条款 | customerId、customerName、quoteAmount、currency、policyVersion、sourceUrl | 核对客户归属与报价版本，确认是否允许继续外发 |
| 表单填写上海出差三天 | applicantId、dept、city、startDate、endDate、reason、budget；日期和金额必填 | 表单校验；检索差旅制度；HTTP 预校验预算；用户选择确认或修改 | travelRequestDraft、standardLimit、budget、overLimit、approverLevel | 员工确认行程与金额；主管查看制度依据后决定是否提交 |
| 上传报销说明并选择审批单 | approvalNo、expenseType、amount、invoiceUrls；附件输出为链接列表 | 读取审批单；校验单据状态；HTTP 写入报销材料；返回受理结果 | approvalNo、expenseType、amount、submittedAt、status、requestId | 财务按 requestId 查验发票、单据状态和写入结果 |
| “客户电话改成新号码” | customerId、contactName、phone、changeReason；phone 限长度与格式 | CRM 查询客户；表单回填旧值；用户确认变更；HTTP 发起受控更新 | customerId、fieldName、oldValueMasked、newValueMasked、changeTicketNo | 客户负责人核对变更票据，敏感号码脱敏展示 |
| 自然语言询问报销期限 | question、policyType、employeeRegion；无写入字段 | 知识库搜索制度文档；空结果转人工；模型按引用回答 | answer、deadlineRule、documentTitle、effectiveDate、quotedSnippets | 制度管理员定期核对引用片段与现行版本 |
| 预算超标后选择加签 | approvalNo、overLimit、nextApprover、comment；nextApprover 来自接口 | 选择节点展示超标原因；确认分支调审批加签接口；取消分支退回草稿 | approvalNo、routingStatus、nextApprover、comment、updatedAt | 审批人查看预算、制度引用和加签记录 |

## 五、输出栏目固定后再训练和验收

制度问答的输出建议固定为 answer、basis、documentTitle、effectiveDate、sourceUrl 和 confidenceFlag。answer 只放面向用户的答复，basis 放引用片段，confidenceFlag 在无引用或引用冲突时标记为需人工确认。业务办理的输出建议固定为 action、draft、validation、systemResponse 和 auditTrail。draft 保存表单字段，validation 保存格式、预算和权限检查结果，systemResponse 保存接口返回，auditTrail 保存操作者、时间、requestId 和审批单号。

验收时按材料类型准备样例。制度类问题要验证命中版本、空结果分支和越权区域提示；CRM 查询要验证同名客户、无权限客户和接口超时；出差申请要验证短日期、超标预算、缺失附件和取消提交。每个样例都在运行详情中查看节点输入输出，重点核对表单 key、HTTP Body 字段、接口返回状态和选择分支，禁止只看最终自然语言答复。

## 六、面向私有化与文档自动化的落地建议

希望自然语言查询内部数据、同时要求数据留在自有环境的团队，可采用私有化部署，模型凭据在管理员 → 模型提供商处配置；商业版团队模型符合条件时可直连自定义端点与鉴权，团队批量模型替换由团队所有者与 root 执行，涵盖语言、索引、语音合成和重排模型，不含语音识别模型。向量库按数据规模选择，PgVector 默认单容器适合百万级、约五百万 tokens 的场景，Milvus 2.5.16 及以上适合千万级、千万 tokens 以上的场景，实际硬件以压测结果为准。

文档自动化诉求应拆成收集、检索、校验、确认、写入和回查六段。收集靠表单，检索靠知识库，校验同时使用本地规则和业务接口，确认靠用户选择，写入只发生在 HTTP 接口成功之后，回查依赖审批单号、requestId 和固定输出栏目。上线前把字段字典、接口鉴权、错误码、脱敏规则和审批人计算方式写入交付文档；上线后按失败样例持续补充制度文档和表单校验，模型、知识库与业务系统各自的责任边界即可长期保持清晰。
