---
title: Coze工作流与Bot迁入FastGPT选型指南：节点映射、应用类型与人工补配边界
slug: /zh/guide/coze-to-fastgpt-node-mapping
page_type: deep
source: https://doc.fastgpt.cn/developers/coze-migration
source_type: 深度场景内容
meta_title: Coze迁入FastGPT选型与节点映射指南
meta_description: 面向架构师梳理Coze工作流与Bot迁入FastGPT国内版的四棵目录树、七类节点映射、simple与chatAgent选型边界及四类人工补配清单。
delivery_metadata: {"source_front_matter":{"task_id":"W21-deep-03","article_id":"W21-deep-03-zh","language":"zh","content_type":"deep","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"coze-to-fastgpt-node-mapping","source_file":"深度内容-W21/中文/W21-deep-03-zh.md","sha256":"08853dc62c4f683eaaf6efdf3c01e189f1dabbc7c2940b018e968ece61fa0c12","meta_title":"Coze迁入FastGPT选型与节点映射指南","meta_description":"面向架构师梳理Coze工作流与Bot迁入FastGPT国内版的四棵目录树、七类节点映射、simple与chatAgent选型边界及四类人工补配清单。"},"editorial_notes":["**来源说明**：本文《Coze工作流与Bot迁入FastGPT选型指南：节点映射、应用类型与人工补配边界》依据 FastGPT v4.18.0 对应官方文档及官方资料于 2026-12-07 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-07
---

# Coze工作流与Bot迁入FastGPT选型指南：节点映射、应用类型与人工补配边界

将Coze工作流与Bot迁入FastGPT国内版时，默认创建simple应用即可承接绝大多数Bot形态，包括chatConfig.variables用户表单变量、welcomeConfig欢迎语、知识库、工作流以及MCP和HTTP工具；仅当业务必须挂载.zip格式Skill，或依赖虚拟机代码沙箱useAgentSandbox时，才升级为chatAgent。迁移前须先建立dataset、toolFolder、skill、agent四棵独立目录树，并按上游依赖顺序取得24位ObjectId与versionId，再编排下游工作流和Agent。第三方密钥、Coze专属插件与图像流画板、表格型知识库、Data Table与发布渠道回调属于人工改造范围，自动流程只能搬运定义、原文件、公开工具和智能体配置。火山引擎旧版Coze在2026-12-31清退的背景与现售企业版应分开判断；本套一键迁移方案（浏览器直读画布 + WorkBuddy / `@fastgpt/cli`）当前适配FastGPT国内版（`cloud.fastgpt.cn`），欢迎Coze用户迁入国内云承接，后续自建开源实例也会作为承接路径纳入官方支持路线；向自建开源实例迁移列为官方后续支持路线，国际版（`cloud.fastgpt.io`）暂未适配。

## 四棵目录树与构建顺序

FastGPT将资产拆分为知识库dataset、工具toolFolder、技能skill、智能体agent四棵独立目录树，Coze空间内混排的Bot、插件、知识库和数据表不能按原层级直接落位。dataset保存知识库文件夹、集合和分段；toolFolder承载HTTP、OpenAPI、MCP等工具；skill保存根目录直接包含SKILL.md的zip技能包；agent保存最终应用。下游节点通过真实生成的24位ObjectId或versionId引用上游资源，ID在资源创建后由服务端返回，因此应先建目录和资源，再建工具与技能，最后创建工作流和Agent；若顺序颠倒，节点中的引用会落空，编译态JSON也无法通过校验。

知识库文件夹创建时须显式提供avatar参数，服务端不会补齐默认图标；图标资源应逐个独立上传，避免多个资源共用同一对象路径后被覆盖或删除。资源图标可在本地由webp转为png后上传，原文件、分段文本和向量训练在知识库导入阶段处理。实操前可在浏览器保持Coze登录会话，通过只读接口提取工作流拓扑、节点入参、提示词和代码脚本，再配合[FastGPT CLI 安装与登录指南](https://doc.fastgpt.cn/guide/getting-started/cli)完成资源创建。

## 七类核心节点映射

Coze工作流迁入后，应按节点语义选择FastGPT的flowNodeType，并在workflow-build模板中使用对应内置模板ID。开始节点负责全局入参和用户表单；大模型节点承接系统提示词、模型参数和上下文；代码节点进入JavaScript沙箱，入口固定为main函数；知识库检索节点绑定dataset集合；条件分支改写为if与else连线；API和插件优先落到HTTP请求节点，公开MCP服务可作为工具挂载；结束节点将变量指派为最终回答。

| Coze节点/输入 | FastGPT配置位置 | flowNodeType与模板ID | 执行主体 | 输出与人工回查 |
| --- | --- | --- | --- | --- |
| 开始节点（类型1），接收用户输入和表单字段 | 工作流开始节点 | workflowStart；builtin:workflow-start | FastGPT工作流引擎 | 输出启动变量；核对字段名、必填项和类型 |
| 大模型节点（类型3），含提示词与模型参数 | AI对话节点 | chatNode；builtin:ai-chat | 配置的语言模型 | 输出模型文本；回查模型、温度、提示词和引用变量 |
| 代码节点（类型5），运行JS逻辑 | 代码节点 | code；builtin:code | JavaScript沙箱main函数 | 输出return对象；回查依赖、超时、入参结构和返回字段 |
| 知识库检索节点，查询召回片段 | 知识库搜索节点 | datasetSearchNode；builtin:dataset-search | FastGPT检索与向量库 | 输出分段列表；回查datasetId、相似度、重排和TopK |
| 条件分支节点，按表达式分流 | 条件分支节点 | ifElseNode；builtin:if-else | 工作流引擎 | 输出分支连线；回查空值、布尔判断和默认分支 |
| API/插件节点（类型4），调用外部服务 | HTTP请求节点或MCP工具 | httpRequest468；builtin:http-request | 外部HTTP/MCP服务 | 输出响应体；回查鉴权、字段映射和错误码 |
| 结束节点（类型2），返回最终内容 | 指定回答节点 | answerNode；builtin:assigned-answer | 工作流引擎 | 输出最终答复；回查变量引用、流式内容和空回答 |

节点迁移后应在[FastGPT 工作流编排文档](https://doc.fastgpt.cn/guide/build/workflow/intro)对照连线规则进行试运行。代码节点不能依赖宿主机文件系统或专有npm包；HTTP节点需要重新确认请求头、查询参数、Body模板和响应解析；知识库搜索节点必须引用已完成训练的dataset资源。

## simple与chatAgent选型边界

创建Bot时默认首选--type simple。simple应用支持chatConfig.variables定义用户表单变量，支持welcomeConfig欢迎语和推荐问题，可关联知识库、工作流、HTTP工具、OpenAPI工具和Streamable HTTP或SSE形态的MCP服务。常规问答、表单收集、知识库检索、业务流程编排和外部接口调用均落在simple边界内。

chatAgent仅在两类条件出现时使用：第一，业务能力已经按zip技能包组织，压缩包根目录直接放置SKILL.md；第二，代码执行必须使用虚拟机沙箱useAgentSandbox。创建chatAgent时必须携带--file参数，skills字段采用包含五个固定键的对象数组，用于描述技能加载、执行和权限相关配置。chatAgent当前不支持全局变量，原Coze Bot中的全局变量需要下沉到advanced工作流，由开始节点入参承接，再通过工具调用或子流程传给Agent。

选型判断可按三步执行：先确认是否存在zip业务Skill或虚拟机沙箱硬需求；没有则使用simple；有则检查全局变量和表单变量，将变量迁移到advanced工作流后再创建chatAgent。具体迁移命令和技能结构可参照[FastGPT 官方 Coze 迁移指南](https://doc.fastgpt.cn/developers/coze-migration)。

## 可自动迁移的五类资产

第一类是工作流定义，包括拓扑、节点入参、模型提示词和代码脚本，提取过程依赖浏览器已登录会话访问只读内部接口。第二类是资源图标与目录树，图标完成格式转换后逐个上传，并初始化四类文件夹。第三类是知识库原文件与分段文本，PDF、DOCX、Markdown等原文件以及纯文本分段可导入后自动向量化。第四类是公开工具与技能包，包括公开HTTP、OpenAPI插件、自定义MCP服务和符合结构的zip技能包。第五类是智能体配置，包括系统提示词、欢迎语、推荐问题、全局变量、知识库和工具关联。

自动迁移完成后仍须执行链路级验收：在工作流中逐节点试运行，检查ObjectId和versionId是否指向目标环境资源；在应用调试页验证表单变量、欢迎语、知识库召回和工具调用；在日志中确认模型、HTTP和代码节点的耗时与错误。知识库向量索引、工作流试运行以及agent test、agent run会消耗团队模型积分，实施前应确认额度。

## 四类人工补配清单

第一类是第三方API密钥与OAuth凭证。Coze导出的配置不含第三方明文私钥，迁入FastGPT后须通过--header-secret注入，或在网页控制台的工具配置中重新填写；完成后用最小请求验证鉴权、过期刷新和权限范围。

第二类是Coze专属插件与图像流画板。扣子商店中依赖平台鉴权的专属插件无法按同名组件搬迁；图像流flow_mode=1中的图像生成type 16和画板type 23 canvasSchema也没有对应同名组件。实施时应将生图能力替换为外部HTTP或MCP接口，将画板交互拆解为数据结构、代码处理和结果渲染，并在code节点中保留占位逻辑。

第三类是表格型知识库format_type=1。这类数据不能直接按普通长文本上传。需要语义检索时，先从Coze导出CSV或XLSX，再转换为以“列名: 值”组织的Markdown小节，使每行记录具备独立语义后导入dataset；需要精确条件查询时，应将数据落入业务数据库，并封装HTTP工具供工作流按条件调用。

第四类是Data Table、长期记忆和发布渠道。Coze内置Data Table、用户记忆、历史对话以及微信公众号、企业微信、飞书机器人回调地址不会自动迁移。数据表应改由外部数据库或HTTP工具承接；长期记忆按FastGPT的记忆与变量机制重建；回调地址、Webhook和外链须在[FastGPT 国内版云控制台](https://cloud.fastgpt.cn/)的发布渠道中重新配置，并用真实渠道消息完成验签和端到端测试。

## 上线前验收与版本边界

验收应覆盖资源、编排、应用和渠道四层。资源层确认四棵目录树独立存在，图标未共用错误路径，知识库分段已完成向量化；编排层确认七类节点模板、连线、分支和输出字段正确；应用层确认simple或chatAgent选型符合能力边界，chatAgent变量已下沉至advanced工作流；渠道层确认密钥、Webhook、外链和回调事件可用。自建开源实例迁移作为官方后续支持路线推进，届时可在开源实例中按相同资源模型重建，模型入口统一使用管理员 → 模型提供商。

操作与权限边界取决于实际部署的 FastGPT 版本和配置。
