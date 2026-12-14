---
title: 从Coze浏览器画布JSON到FastGPT上线：WorkBuddy与CLI八阶段迁移实操
slug: /zh/guide/coze-canvas-to-fastgpt-workbuddy-cli
page_type: deep
source: https://doc.fastgpt.cn/developers/coze-migration
source_type: 深度场景内容
meta_title: Coze画布JSON迁入FastGPT国内版实操
meta_description: 拆解WorkBuddy四步自动迁移与@fastgpt/cli八阶段命令实操，涵盖token鉴权、头像独立上传、知识库工具导入及workflow-build六步自愈校验闭环。
delivery_metadata: {"source_front_matter":{"task_id":"W21-deep-02","article_id":"W21-deep-02-zh","language":"zh","content_type":"deep","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-canvas-to-fastgpt-workbuddy-cli","source_file":"深度内容-W21/中文/W21-deep-02-zh.md","sha256":"4d57941171f379e2d7c2280cb6e15097cc398a5590b7b299e7017fa0ff5fd0b5","meta_title":"Coze画布JSON迁入FastGPT国内版实操","meta_description":"拆解WorkBuddy四步自动迁移与@fastgpt/cli八阶段命令实操，涵盖token鉴权、头像独立上传、知识库工具导入及workflow-build六步自愈校验闭环。"},"editorial_notes":["**来源说明**：本文《从Coze浏览器画布JSON到FastGPT上线：WorkBuddy与CLI八阶段迁移实操》依据 FastGPT v4.18.0 对应官方文档及官方发布资料于 2026-12-07 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-07
---

# 从Coze浏览器画布JSON到FastGPT上线：WorkBuddy与CLI八阶段迁移实操

Coze浏览器画布JSON迁入FastGPT国内版（cloud.fastgpt.cn）当前有两条可落地路径：WorkBuddy桌面Agent适合希望由浏览器自动化串联抓取、转换、上传与验收的团队，@fastgpt/cli适合需要逐阶段留痕、可重复执行与人工回查的工程师。两条路径均围绕同一条资产主线推进：先固化源端空间与画布数据，再按头像、目录树、知识库、工具、Skill、advanced工作流与智能体的依赖顺序构建，最后以workflow diff和agent test、agent run、agent logs list完成线上核对。官方2026-12-01实测样例TeachersDaycard_1全程5分24秒，经历v1.0.0到v1.0.2两轮自愈，4节点工作流试运行耗时5.27秒，目标文档召回得分0.7567、对比文档0.1858；这些数据仅作为国内版实操记录，不延伸宣称国际版cloud.fastgpt.io具备同等迁移适配。

## 迁移前边界与账号准备

先确认 Coze 账号对源空间及待迁资产有授权，并在 FastGPT 国内版准备目标团队和可用模型积分。知识库索引、工作流试运行与智能体冒烟会消耗少量积分。本机需要 Node.js 20.12.0 或更新版本及 npm 网络访问。迁移排期应依据具体套餐和合同，火山引擎旧版于 2026-12-31 清退，现售企业版按各自合同安排续费。

按[FastGPT CLI 安装与登录指南](https://doc.fastgpt.cn/guide/getting-started/cli)使用 `fastgpt login` 登录目标 FastGPT 账号，再用 `fastgpt whoami` 核对当前身份和团队。源端资产按 Coze 账号授权范围准备，目标端使用具有编排权限的团队账号。

## 两条路径的输入、配置与验收对照

| 对比项 | WorkBuddy四步方案 | @fastgpt/cli八阶段方案 | 人工回查动作 |
|---|---|---|---|
| 输入资产 | coze.cn空间、浏览器画布JSON、头像与资源文件 | 同一批源端JSON、导出的知识库文档、工具与Skill压缩包 | 核对空间ID、工作流ID、资源数量与源端一致 |
| 配置位置 | 在浏览器登录有授权的 Coze 空间，授予 WorkBuddy 读取迁移文件所需权限 | 本机终端、FastGPT 账号登录和 CLI 各阶段参数 | 核对 Node.js 版本、登录身份与目标团队 |
| 执行主体 | WorkBuddy 配合 FastGPT 官方迁移 Skill 与 CLI | 工程师分阶段运行 FastGPT CLI | 逐阶段保存命令输出、资源 ID 映射与错误日志 |
| 构建输出 | 头像、四棵目录树、知识库、工具、Skill、advanced工作流、智能体 | 同构资源与编排，支持逐项重建和重复校验 | 比对目录层级、节点边数、工具绑定与发布版本 |
| 验收方式 | workflow diff、agent test、agent run并生成补配清单 | template load、inspect、validate、save、publish、diff、test、run、logs list | 确认inSync为true，检查对话输出、召回分数与运行日志 |

## 方式一：WorkBuddy桌面Agent四步迁移

第一步，在 WorkBuddy 中新建迁移任务，按[FastGPT 官方 Coze 迁移指南](https://doc.fastgpt.cn/developers/coze-migration)配置官方迁移 Skill 和 FastGPT CLI。为任务授权处理目标工作区和迁移文件所需的访问范围。

第二步，在浏览器登录已获授权的 Coze 空间并确认待迁工作流清单。头像转为 PNG 后按资源独立上传，然后按依赖顺序处理四棵目录树、知识库、MCP 与 HTTP 工具、Skill、advanced 工作流和智能体。

第三步进入构建与自愈试跑。官方样例TeachersDaycard_1在免费空间标准工作流下导盘4节点3边schema_json后关闭浏览器，本地生成512×512 PNG头像独立上传，以code节点承接子图像流替换槽位。v1.0.1将中间chatNode的isResponseAnswerText改为false消除双份输出；v1.0.2将quotePrompt改为条件式规则抑制空引用提示，workflow diff确认inSync: true。

第四步执行交付核对，确保agent test --detail与agent run --detail通过，保存源Coze ID到目标FastGPT ID映射表，并逐项补配密钥、模型额度与外部服务白名单。

## 方式二：阶段 0 安装与 CLI 登录

用 `npm install -g @fastgpt/cli` 安装 CLI。通过 `fastgpt --version` 和命令清单确认本机版本及所需编排命令，操作入口见[FastGPT CLI 安装与登录指南](https://doc.fastgpt.cn/guide/getting-started/cli)。

运行 `fastgpt login`，用有目标团队权限的账号登录 FastGPT 国内版。用 `fastgpt whoami` 核对身份，再确认目标团队和工作区。记录 CLI 与 Node.js 版本及鉴权检查结果。

## 阶段1至阶段3：资源拉取、目录树与知识库

阶段 1 按 Coze 源空间的授权范围准备工作流、知识库文档和资源元数据。Coze 与 FastGPT 的资源 ID 在读入、转换和写入时用字符串保留，映射表也使用字符串列，防止长标识被舍入后指向错误资源。

阶段2创建四棵目录树。四棵树分别服务应用、知识库、工具与插件或Skill类资产，创建命令的父级标识、可见范围与挂载参数并不相同；应用目录关注发布与协作边界，知识库目录关注团队可见性，工具目录关注调用协议，Skill目录关注运行时加载。目录创建完成后应回读层级路径，再把子资源挂到正确节点。头像处理在本阶段同步完成：webp先转为png，随后每个知识库、工具或应用都调用独立上传，禁止多个资源共用同一路径。原因是删除应用时平台会按路径调用removeImageByPath清理S3对象，共用路径会使仍在使用该图的其他资源同时裂图。

阶段3导入知识库并完成召回验收。创建知识库目录时必须传--avatar，缺省会导致目录卡片与后续资源归属不稳定。文档导入后等待分段、向量化与索引任务完成，再用固定问题执行检索；官方样例检索实测目标文档排第一得分0.7567，对比文档0.1858。若分数异常，先检查文档解析正文、分段数量、索引状态、模型提供商配置与知识库绑定节点，再重跑检索。涉及对话Agent简易版文件上传时，可在左侧文件上传配置项开启；工作流中则把流程开始的文件链接接入文档解析节点，再把解析结果送给AI对话、内容提取或HTTP请求节点。

## 阶段4至阶段5：HTTP、MCP与Skill导入

阶段4导入HTTP与MCP工具。HTTP工具创建时必须传--target-url和--tool-list，前者确定服务基址，后者声明可调用工具、入参与出参结构；缺少任一项，校验阶段只能得到不完整节点，后续工作流无法稳定绑定。MCP类工具还要核对服务发现、鉴权头、超时时间与可用工具列表，外部地址需在目标网络可达。导入后应逐项执行工具探测，确认返回字段与Coze原工具一致；涉及密钥的字段不进入迁移JSON，由目标环境单独配置。

阶段5处理Skill压缩包。Skill的.zip包根目录必须直接放置SKILL.md，解压后不能再多套一层同名文件夹，也不能把说明文件放进src或docs子目录后再依赖默认发现。包内应包含运行所需脚本、引用资料与权限声明，目录名、命令名和资源路径保持大小写一致。上传后先查看Skill识别结果，再用最小提示词触发一次加载，确认运行时能够读取说明与脚本。需要沙箱、网络或系统权限的Skill，在智能体挂载阶段要选择chatAgent能力；默认simple形态适合普通对话，不适合承载需要Skill执行与工具隔离的场景。

## 阶段6：workflow-build六步自愈校验闭环

阶段6把转换后的schema_json送入workflow-build，形成六步闭环。第一步执行agent create --type advanced，先创建advanced类型应用承载复杂编排，避免在simple形态中硬塞多节点流程。第二步执行agent pull取得远端应用上下文，再执行workflow-build template load加载模板；当前模板库包含132个模板，加载器会把源节点类型映射到FastGPT节点原型，并补齐默认字段。

第三步执行inspect与validate。inspect列出节点、边、输入输出、未连接端口与类型疑点；validate执行结构校验、表达式校验、工具引用校验与必填参数校验。发现错误后回到模板或转换层修正，再重复检查，直到没有阻断项。第四步执行agent save与agent publish，保存产生新版本，发布使线上运行时读取该版本；发布前需确认模型节点、知识库节点、HTTP节点、文档解析节点和文件输入连线均已落在正确团队空间。

第五步执行workflow diff，比较本地编排与远端发布态，目标结果为inSync: true。若差异来自默认字段归一化，可接受平台补全后再次拉取；若差异来自节点参数，则回到第三步修复。第六步执行agent test与agent run，并通过agent logs list查看运行轨迹。test偏向结构化用例与详细断言，run偏向真实对话触发，logs list用于定位节点耗时、输入输出和模型返回。官方样例中v1.0.0到v1.0.2经过两轮自愈，最终4节点工作流5.27秒完成运行，双份回答与空引用提示均被消除。[FastGPT 工作流编排文档](https://doc.fastgpt.cn/guide/build/workflow/intro)可用于核对节点语义与连线规则。

## 阶段7：智能体衔接与上线后回查

阶段7把advanced工作流与智能体入口衔接。若应用只需要固定工作流结果，可让advanced应用直接作为发布入口；若需要对话式调度、Skill挂载、工具沙箱或多轮文件理解，应创建或升级为chatAgent，并把工作流、知识库、HTTP工具、MCP工具与Skill按最小权限原则挂载。simple与chatAgent的选择要回到运行能力：simple保留轻量对话配置，chatAgent承担工具调用与Skill执行。挂载完成后重新执行agent test、agent run与agent logs list，确认会话中的文件会被强制解析并合并进用户消息，工作流中的文档解析节点能够输出正文。

上线后按资源、编排、运行与治理四层回查：核对目录树、节点边数、inSync状态、日志响应、密钥权限与积分消耗，并做测试应用删除演练确认独立上传头像未共用S3路径。

操作与权限边界取决于实际部署的 FastGPT 版本和配置。
