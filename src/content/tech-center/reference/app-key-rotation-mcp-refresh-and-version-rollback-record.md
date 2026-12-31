---
title: FastGPT应用级API Key轮换、MCP工具参数刷新与工作流版本回滚运维核对表
slug: /zh/reference/app-key-rotation-mcp-refresh-and-version-rollback-record
page_type: baseline
source: https://doc.fastgpt.cn/self-host/deploy/docker
source_type: 深度场景内容
meta_title: FastGPT密钥轮换与版本回滚运维核对表
meta_description: 面向FastGPT生产变更的运维核对表，覆盖应用级API Key轮换、远端MCP工具参数刷新与工作流版本回退，登记双版本基线、请求ID与回退阈值。
delivery_metadata: {"source_front_matter":{"task_id":"W23-baseline-01","article_id":"W23-baseline-01-zh","language":"zh","content_type":"baseline","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"app-key-rotation-mcp-refresh-and-version-rollback-record","source_file":"基准数据页-W23/中文/W23-baseline-01-zh.md","sha256":"e93bc721efad4ec850dae6bde3097aa69482e091947d94c5e98e8a6b2cc25a1a","meta_title":"FastGPT密钥轮换与版本回滚运维核对表","meta_description":"面向FastGPT生产变更的运维核对表，覆盖应用级API Key轮换、远端MCP工具参数刷新与工作流版本回退，登记双版本基线、请求ID与回退阈值。","suggested_path":"/reference/app-key-rotation-mcp-refresh-and-version-rollback-record","length":"1537","length_unit":"叙述汉字"},"editorial_notes":["**来源说明**：本文《FastGPT应用级API Key轮换、MCP工具参数刷新与工作流版本回滚运维核对表》依据 FastGPT v4.18.3 对应官方文档及官方发布资料于 2026-12-21 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, 应用API Key轮换表, MCP参数刷新核对, 工作流版本回滚记录, 私有化运维台账, 本地部署
---

# FastGPT应用级API Key轮换、MCP工具参数刷新与工作流版本回滚运维核对表

本核对表适用于 FastGPT 生产环境应用级 API Key 轮换、远端 MCP 工具集改参同步与工作流历史版本回退三类变更演练：以 `customUid` 登记使用者、以健康检查接口返回与对话日志 `channel name` 作为可验证输出。

| FastGPT 核对模块与配置项 | 变更前版本/取值 | 变更后版本/取值 | 影响范围 | 验证请求 ID | 回退触发阈值 | 记录人/时间 |
| --- | --- | --- | --- | --- | --- | --- |
| 应用级 API Key（创建时间/到期时间） |  |  |  |  |  |  |
| 对话日志渠道名（`channel name`）与鉴权者 |  |  |  |  |  |  |
| MCP 工具集地址、鉴权与传输方式 |  |  |  |  |  |  |
| 子工具调试与 `formInputResult`/`selectResult` 引用 |  |  |  |  |  |  |
| 工作流历史版本号与回退抽检结果 |  |  |  |  |  |  |
| 健康检查 `GET /api/support/openapi/health` |  |  |  |  |  |  |

## 变更分级与双版本基线留档

三类变更均须在执行前建立变更前后双版本基线。API Key 基线记录应用标识、密钥名称（不记录密钥明文）、创建时间、到期时间、绑定权限与计划废弃时间；MCP 工具集基线记录工具集名称、远端地址、鉴权类型、解析得到的子工具清单与参数 schema 摘要；工作流基线记录应用历史版本号、发布时间、提示词与节点连线快照编号。基线一经登记不得覆盖，后续每一步验证均追加记录，便于在异常时按版本号或密钥名称逐项回退。变更窗口内冻结同应用的提示词编辑与工具集改参，避免多个变量同时进入现网运行导致归因困难。私有化实例在变更前还应确认配置中心与服务栈状态，相关升级与配置口径以官方升级说明核实，可参阅 [Docker Compose 私有化部署指南](https://doc.fastgpt.cn/self-host/deploy/docker)。

## 应用级 API Key 轮换核对

应用级密钥仅用于绑定应用的对话与会话管理；知识库文件上传、创建集合等操作须使用具备目标库写权限的个人密钥，不得借应用级密钥绕行。轮换时先创建新密钥并登记创建时间与到期时间，再以 `Authorization: Bearer <apiKey>` 请求头调用 `GET /api/support/openapi/health`，v4.18.0 起该接口不再接受查询参数传密钥，登记返回体中的请求标识与调用时间。灰度切流后在对话日志核对流量归属：『鉴权者』列显示团队成员身份，同一成员名下的两把密钥在该列显示相同，无法据此区分具体密钥；必须核对『渠道名』（英文 `channel name`）列，确认请求从旧密钥渠道迁移至新密钥渠道。同时登记『使用者』（`customUid`）与会话 `chatId`，使单次请求可在业务侧与日志侧双向追溯。`customUid` 与 `authProxy` 在同一对话请求中严格互斥，不得组合同传；`authProxy` 仅按团队成员权限控制对 FastGPT 内部资源的访问，外部业务系统权限由下游独立校验。旧密钥观察期内若渠道名仍出现旧值、健康检查失败或业务侧错误率触及预设阈值，立即恢复旧密钥并记录请求 ID。业务系统侧的密钥注入与会话复用方式可参阅 [业务系统集成应用](https://doc.fastgpt.cn/openapi/best-practices/app-integration)。

## 远端 MCP 工具参数刷新

远端工具改参后，在工具集配置页重新点击解析，拉取最新工具名称、用途与参数 schema，并逐个子工具执行独立调试，禁止只看解析成功即判定完成。当前连接优先使用 Streamable HTTP；当该传输返回 429 以外的任意 4xx 状态码时，客户端回退尝试 SSE，认证、网络或服务端错误仍须按返回信息处理，仅修改地址后缀不能确认协议兼容。调试时为每个子工具登记入参样例、返回摘要与请求标识，并核对下游交互节点的输出变量引用：表单类交互读取 `formInputResult`，选项类交互读取 `selectResult`，二者均为工作流内部节点输出变量，严禁写成客户端续跑请求字段。客户端恢复运行须沿用原 `chatId`，在对话接口 `messages` 的用户消息 `content` 中直接提交所选选项值或序列化表单 JSON 字符串。若参数 schema 变更导致变量路径漂移、子工具返回结构变化或节点执行明细报错，回滚工具集至上一版解析结果并重做联调。连接与鉴权配置细节可参阅 [连接 MCP 工具集](https://doc.fastgpt.cn/guide/build/tools/mcp_tools)。

## 工作流版本回退与发布后抽检

提示词或节点逻辑需要回退时，从应用历史版本中选定目标版本，记录回退前后版本号、操作人、回退原因与影响节点，执行回退并完成发布，使目标版本正式生效。回退后须重新抽检对话日志：核对『渠道名』确认请求仍经由预期密钥渠道进入，打开节点执行明细逐节点检查输入输出，重点核对交互节点 `formInputResult`、`selectResult` 的取值与引用路径，以及调用 MCP 子工具的入参与返回是否与基线一致。普通工作流开始节点固定输出用户问题与文件链接；若回退版本依赖自定义结构化入参，须确认对应工作流工具使用了插件开始（`Plugin Start`）节点，避免入参声明缺失导致运行异常。抽检覆盖新建对话与沿用原 `chatId` 的续跑两类场景，登记每笔请求 ID。

## 回退阈值与记录归档

每类变更在开工前须写明可量化的回退触发条件，例如健康检查连续失败、渠道名在观察期内仍归属旧密钥、子工具调试返回参数校验错误、回退后节点执行明细出现异常等，阈值由变更负责人按业务容忍度填写，本核对表不代填任何延迟、并发或成功率数字。触发阈值后按预案恢复旧密钥、旧工具集解析结果或上一工作流版本，并在记录表中追加处置动作与时间。全部验证通过后，将双版本基线、请求 ID、对话日志截图编号与最终版本号归档至同一变更单号；商业版实例的权限边界与审计能力以实际订阅版本为准，可参阅 [FastGPT 商业版](https://doc.fastgpt.cn/guide/version/commercial) 与 [V4.18.0 更新说明与升级指南](https://doc.fastgpt.cn/self-host/upgrading/4-18/4180)。
