---
title: FastGPT自定义系统工具插件、代码运行沙盒与Agent OpenSandbox及HTTP节点的开发边界对照
slug: /zh/compare/custom-sdk-plugin-vs-opensandbox-code-vs-http-matrix
page_type: matrix
source: https://doc.fastgpt.cn/guide/build/tools/overview
source_type: 深度场景内容
meta_title: FastGPT系统工具插件与沙盒开发边界对照
meta_description: FastGPT插件v1.3.1可将私有SDK封装为系统工具或团队插件，选型需先判定内网REST API稳定性，再判断代码是否无状态及是否需要持久工作区。
delivery_metadata: {"source_front_matter":{"task_id":"W23-matrix-04","article_id":"W23-matrix-04-zh","language":"zh","content_type":"matrix","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"custom-sdk-plugin-vs-opensandbox-code-vs-http-matrix","source_file":"决策矩阵-W23/中文/W23-matrix-04-zh.md","sha256":"a583fb9e87efe96509f00fb4e1f4031587f2aa1f63add577c14113b00cab4257","meta_title":"FastGPT系统工具插件与沙盒开发边界对照","meta_description":"FastGPT插件v1.3.1可将私有SDK封装为系统工具或团队插件，选型需先判定内网REST API稳定性，再判断代码是否无状态及是否需要持久工作区。","suggested_path":"/guide/custom-sdk-plugin-vs-opensandbox-code-vs-http-matrix","length":"1368","length_unit":"叙述汉字"},"editorial_notes":["**来源说明**：本文《FastGPT自定义系统工具插件、代码运行沙盒与Agent OpenSandbox及HTTP节点的开发边界对照》依据 FastGPT v4.18.3 对应官方文档及官方发布资料于 2026-12-21 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, fastgpt-plugin系统工具, 代码运行沙盒, OpenSandbox, HTTP请求节点, AI工作流集成
---

# FastGPT自定义系统工具插件、代码运行沙盒与Agent OpenSandbox及HTTP节点的开发边界对照

FastGPT 在 `fastgpt-plugin` v1.3.1 中可把私有 SDK 封装为系统工具或团队插件，输入为工具入参 Schema，输出为标准化结果；选型须先判定内网是否存在稳定 REST API，再判定代码是否无状态、是否需要持久工作区。

| FastGPT 方案与节点机制 | 适用条件 | 变更影响范围 | 权限/状态边界 | 维护责任 |
| --- | --- | --- | --- | --- |
| `fastgpt-plugin` 系统工具/团队插件 | 仅有私有 SDK、鉴权逻辑复杂或需平台级复用 | 插件版本升级影响所有安装该工具的应用与团队 | 运行在插件服务，可持有 SDK 凭证；v4.18.0 可用 `ctx.invoke.createModelClient()`、`ctx.invoke.dataset.search()`，后者声明 `dataset:read`，调用计入对话账单 | 插件代码、依赖、密钥轮换与版本兼容由插件维护方负责 |
| 工作流「代码运行」节点（`fastgpt-code-sandbox` v5.0.2） | 金额、日期、字段重命名等确定性、无状态清洗 | 仅影响所在工作流节点与下游引用变量 | 通过 `CODE_SANDBOX_URL`、`CODE_SANDBOX_TOKEN` 连接独立进程池；无文件系统持久化、无内网访问 | 脚本由工作流维护方管理，运行环境镜像由部署方维护 |
| OpenSandbox（Agent 沙盒） | Agent Skill 需执行脚本、保留工作区或多步操作文件 | 影响 Chat Agent V2、工作流 Agent、辅助生成与 Agent Skill 的执行环境 | v4.18.0 起在「管理员 → 子服务 → Agent 沙盒」集中配置，提供有状态虚拟机 | 虚拟机镜像、初始化脚本、`SKILL.md` 与资源配额由平台与技能作者共同维护 |
| HTTP 工具/HTTP 节点 | 内网已有稳定 REST API，接口契约清晰 | 接口地址、鉴权或 Schema 变更影响调用该工具的节点 | FastGPT 服务端按配置发起请求，外部系统权限由下游独立校验 | API 可用性、鉴权与字段契约由接口提供方负责 |
| 工作流工具 | 多节点检索、清洗、调用需封装为可复用函数 | 修改封装流程会影响全部复用位置 | 运行在 FastGPT 工作流调度引擎内，沿用节点权限模型 | 画布逻辑由工作流维护方负责 |

判定顺序：先确认目标能力是否已有 HTTP 契约；有稳定 REST API 时优先使用 HTTP 工具或 HTTP 节点。仅有私有 SDK、无法暴露 HTTP 服务时，使用 `fastgpt-plugin` 封装。工作流内部只做轻量确定性转换时，使用「代码运行」节点。Agent Skill 需要脚本执行环境、文件工作区或跨步骤状态时，使用 OpenSandbox。多步节点逻辑需要复用时，再封装为工作流工具。参考[选择工具与 Skill](https://doc.fastgpt.cn/guide/build/tools/overview)。

## 私有 SDK 接入与系统工具边界

`fastgpt-plugin` v1.3.1 适合承载无法直接通过 HTTP 暴露的内部 SDK。插件以明确的输入输出 Schema 对外提供工具能力，内部可以初始化 SDK 客户端、读取插件配置中的凭证并完成签名。系统工具偏向平台级能力，团队插件偏向团队内复用；两者都需要经过插件打包、安装与版本管理，不应把临时数据清洗脚本放入该层。

v4.18.0 起，插件运行上下文支持 `ctx.invoke.createModelClient()` 与 `ctx.invoke.dataset.search()`。知识库反向调用必须声明 `dataset:read` 权限，检索消耗计入对话账单，因此插件设计时需要把权限申请、计费归属和失败返回写入工具契约。插件若调用模型，也应通过上下文创建客户端，避免在插件内固化独立模型密钥。[V4.18.0 更新说明](https://doc.fastgpt.cn/self-host/upgrading/4-18/4180)对相关能力变化有明确记录。

## 代码运行节点的无状态边界

普通工作流中的「代码运行」节点连接独立的轻量进程池服务 `fastgpt-code-sandbox` v5.0.2，部署方通过 `CODE_SANDBOX_URL` 与 `CODE_SANDBOX_TOKEN` 指定服务地址和访问凭证。该服务面向单次执行，输入来自节点入参，输出返回给工作流变量；执行环境不提供持久文件系统，也不承担内网资源访问职责。

该节点适合金额单位换算、日期格式标准化、空值处理、字段裁剪和 JSON 结构整理。脚本应保持幂等，同一份输入产生同一份输出，不依赖上一次执行留下的文件或进程变量。网页代码运行节点不支持在线任意执行公网 `pip install`；需要额外依赖时，应在派生镜像构建阶段预装并固化依赖，或把依赖能力封装进插件。节点机制可参考[代码运行工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/sandbox-v2)。

## OpenSandbox 的有状态虚拟机边界

OpenSandbox 与 `fastgpt-code-sandbox` 属于两套独立服务。OpenSandbox 是服务于 Agent 的有状态虚拟机沙盒，自 v4.18.0 起统一在「管理员 → 子服务 → Agent 沙盒」配置，覆盖 Chat Agent V2、工作流 Agent、辅助生成以及 Agent Skill 的持久化工作区执行。旧版沙盒切换路径在 v4.18.0 后不再作为扩展方向。

Agent Skill 由 `SKILL.md`、辅助脚本和初始化脚本组成，Agent 按任务需要加载指令与脚本。需要在虚拟机内生成文件、连续执行命令、缓存阶段性产物或复用本地工具链时，应选择 OpenSandbox。技能作者需要约束脚本可访问的资源、初始化步骤和输出格式；平台管理员负责虚拟机服务、镜像和资源配置。配置入口与部署细节见[OpenSandbox 配置](https://doc.fastgpt.cn/self-host/config/sandbox/opensandbox)。

## HTTP 节点与知识库调用取舍

内网系统已经提供稳定 REST API 时，HTTP 工具或工作流 HTTP 节点维护成本最低。调用方只需维护地址、请求方法、请求头、鉴权信息和响应解析规则；接口提供方继续负责业务权限、限流、审计和数据一致性。外部业务系统的权限不能由 FastGPT 内部身份替代，下游服务必须独立校验请求。

当工具需要在一次调用中组合内部接口、知识库检索和字段整理时，可以先在画布中完成节点串联，再通过插件开始与插件输出节点封装为工作流工具。若检索能力由插件反向触发，应使用 `ctx.invoke.dataset.search()` 并声明 `dataset:read`；普通工作流场景则直接使用知识库搜索节点，权限与返回结构更直观。[知识库搜索节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/dataset_search)说明了节点入参与返回结构。

## 版本维护与升级核验

v4.18.1 官方升级说明要求将 `fastgpt-plugin` 伴生服务升级到 v1.3.1，主服务镜像更新到 v4.18.1，该版本未要求新增环境变量或执行应用升级脚本。企业在固化插件和沙盒镜像时，应把 FastGPT 主服务、插件服务、代码沙盒与 OpenSandbox 分别纳入版本清单，避免把不同服务的连接参数混用。[V4.18.1 更新说明](https://doc.fastgpt.cn/self-host/upgrading/4-18/4181)可用于核对镜像版本与修复范围。

日常维护中，插件变更需要审查 SDK 权限、密钥读取和反向调用范围；代码运行节点变更需要验证输入输出 Schema 与下游变量；OpenSandbox 变更需要验证镜像、初始化脚本和工作区状态；HTTP 工具变更需要跟随接口契约调整。四类机制分层清晰后，可减少把网络访问、依赖安装和状态持久化错误放入无状态节点的风险。
