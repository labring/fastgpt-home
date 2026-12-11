---
title: WorkBuddy全自动迁移与@fastgpt/cli分步迁移的适用场景与控制边界对照
slug: /zh/compare/coze-migration-workbuddy-vs-cli
page_type: matrix
source: https://doc.fastgpt.cn/developers/coze-migration
source_type: 深度场景内容
meta_title: WorkBuddy与CLI迁移边界决策矩阵
meta_description: 对照WorkBuddy全自动迁移与@fastgpt/cli分步迁移的适用场景、控制边界、切换成本与验证记录，帮助技术团队在FastGPT国内版完成Coze资产承接。
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-02","article_id":"W21-matrix-02-zh","language":"zh","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-migration-workbuddy-vs-cli","source_file":"决策矩阵-W21/中文/W21-matrix-02-zh.md","sha256":"944ff63e57abc857b58baaa16e80c91dfcf56a542bf1eed615d462cab9d13046","meta_title":"WorkBuddy与CLI迁移边界决策矩阵","meta_description":"对照WorkBuddy全自动迁移与@fastgpt/cli分步迁移的适用场景、控制边界、切换成本与验证记录，帮助技术团队在FastGPT国内版完成Coze资产承接。"},"editorial_notes":["**来源说明**：本文《WorkBuddy全自动迁移与@fastgpt/cli分步迁移的适用场景与控制边界对照》依据 FastGPT v4.18.0 对应官方文档及官方发布资料于 2026-12-07 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-07
---

# WorkBuddy全自动迁移与@fastgpt/cli分步迁移的适用场景与控制边界对照

面向已有节点、业务接口与定制代码的团队，优先按资产耦合度选择迁移路径：结构清晰、批量读取、目标目录明确的资产，可用WorkBuddy在已授权浏览器会话内完成四步自动搬运；涉及接口身份、字段契约、审批回调、沙箱技能与逐节点验收的资产，应采用@fastgpt/cli八阶段分步迁移。两条路径均仅面向FastGPT国内版cloud.fastgpt.cn，火山引擎旧版套餐在2026-12-31清退，现售企业版与团队版暂停新客下单但属于非整体停服场景，迁移前仍须核对账户、额度与资产归属。

| 维度 | WorkBuddy全自动迁移 | @fastgpt/cli分步迁移 |
|---|---|---|
| 适用起点 | Coze资源库可在已登录浏览器中打开，画布与目录可只读访问 | 工作流含HTTP节点、审批接口、鉴权头、定制代码或复杂分支 |
| 操作节奏 | 官方实操资料定义为登录、读取、映射、验收四步 | 官方CLI技能按盘点、抽取、建库、建工具、建技能、建Agent、连线、冒烟八阶段推进 |
| 目录控制 | 按知识库、工具、技能、Agent四棵独立目录树批量落位 | 每棵目录树单独确认ObjectId与versionId，再建立引用 |
| 变量与技能 | simple形态可承接全局变量；chatAgent支持.zip Skill与沙箱，不支持全局变量 | 可在节点、参数、Body、Headers中逐项处理全局变量、系统变量与上游输出 |
| 接口边界 | 适合低耦合页面资产与标准节点搬运，接口契约需另行复核 | 适合对接企业审批、出差申请、业务台账等接口，可记录身份与字段 |
| 团队收益 | 上手快，适合先获得可运行资产骨架 | 控制粒度细，适合私有化部署、代码评审、灰度回放与审计 |

## 选型判定顺序

第一步确认目标环境为FastGPT国内版（cloud.fastgpt.cn）；向自建开源实例迁移列为官方后续路线，国际版（cloud.fastgpt.io）暂不在该迁移工具的适配范围内。第二步盘点资产属于哪一棵目录树，知识库、工具、技能、Agent在FastGPT中独立管理，构建顺序须从被依赖资产指向引用方。第三步检查是否存在业务接口、审批系统、出差申请流程、令牌、签名、回调地址或定制代码；只要存在其中一项，就进入CLI路径。第四步判断技能形态：simple可使用全局变量，chatAgent可加载.zip Skill并在沙箱运行，但全局变量不能按simple方式套用。第五步才评估自动化范围，页面可读、字段标准、依赖简单的资产交给WorkBuddy；跨目录引用、条件分支和接口字段复杂的资产交给CLI。

## 已有节点与定制代码边界

FastGPT工作流由图调度引擎驱动，节点依据入边依赖进入等待、激活或跳过状态，无依赖节点可并发执行。迁移时不能只比对画布外观，应保留节点类型、入边分组、分支条件、上游输出名和异常处理路径。对已有判断器、问题分类、代码执行、AI对话和HTTP请求节点，CLI路径允许逐节点重建并回放执行轨迹；WorkBuddy适合搬运标准节点与基础连线，遇到脚本语义、运行身份、外部域名白名单、文件型Skill时应转人工确认。[工作流核心机制与调度原理](https://doc.fastgpt.cn/guide/build/workflow/intro)说明了调度、连线状态与跳过传播的正式机制，可作为节点复核依据。

## 业务接口与审批连接记录

对接企业审批系统时，落地验证场景采用“部署组件清单、接口身份与字段说明”。部署组件清单记录FastGPT应用、工作流、知识库、数据库或向量库、模型提供商、网络出口、审批系统适配器与日志组件；管理员如需配置模型，入口统一为管理员 → 模型提供商。数据流记录从流程开始、变量装载、HTTP请求、审批端受理、结果回写、分支判断到最终回复的完整链路。调用身份记录调用方名称、认证方式、令牌来源、权限范围、过期轮换与最小权限原则；接口受理记录请求方法、URL、Headers、Params、Body、响应码、业务码、错误信息与重试策略。

字段说明须区分系统变量与业务字段。userId、appId、chatId、responseChatItemId、variables、cTime、histories属于运行时系统变量；出差申请中的申请人、部门、起止日期、城市、预算、成本中心、审批单号与回调状态属于业务字段。HTTP节点可在地址、Params、Headers和Body中通过变量语法引用全局变量、系统变量及上游节点输出，[HTTP请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)给出了参数结构和变量引用方式。每条连接记录至少保留一次成功受理、一次字段校验失败和一次权限失败样本，便于识别接口契约问题。

## 迁移执行与切换成本

WorkBuddy路径的主要成本在登录授权、目录映射规则和迁移后抽检；其优势来自已登录浏览器会话读取只读画布信息，减少手工重建。CLI路径的主要成本在资产盘点、接口梳理、标识绑定、代码审查与冒烟用例，但能把四棵目录树的依赖关系、接口身份和字段契约沉淀为可审计材料。官方[FastGPT 官方 Coze 迁移指南](https://doc.fastgpt.cn/developers/coze-migration)适合用于确认自动读取、映射与验收要点；[FastGPT CLI 安装与登录指南](https://doc.fastgpt.cn/guide/getting-started/cli)适合团队建立八阶段操作规范。

切换时建议先迁移知识库与工具，再迁移simple或chatAgent技能，最后迁移Agent与工作流引用。若先建引用方，下游拿不到真实24位ObjectId与versionId，会产生断链。切换后并行运行旧流程与新流程，比对审批单号、字段回写、分支选择、回复内容和日志耗时。WorkBuddy骨架转CLI治理时，应补齐接口身份、字段说明、沙箱文件清单、变量作用域和回滚方案；CLI资产回退到WorkBuddy批量处理时，只宜纳入标准节点，不应把审批接口和定制代码重新压入自动搬运。

## 典型决策结果

适合技术团队私有化部署且要求对接审批系统的场景，应选择CLI路径，并把部署组件清单、数据流、调用身份、接口受理记录纳入上线材料。追求部署简单、上手快，以内部制度问答、资料检索和标准流程引导为主的团队，可先用WorkBuddy形成可运行骨架，再按业务复杂度逐步治理。处理出差申请时，若仅检索制度与填写指引，自动迁移可满足多数页面资产承接；若要创建审批单、查询审批状态、接收回调或写入业务系统，必须逐项验证HTTP节点、身份凭据和字段契约。

操作与权限边界取决于实际部署的 FastGPT 版本和配置。
