---
title: 本地部署模型与云端模型API在FastGPT模型提供商中的接入与治理对照
slug: /zh/compare/local-models-vs-cloud-model-apis
page_type: matrix
source: https://doc.fastgpt.cn/self-host/config/model/intro
source_type: 深度场景内容
meta_title: FastGPT本地模型与云端API接入治理对照
meta_description: 对照FastGPT私有化本地模型与云端模型API的数据路径、算力、接口身份、组件清单、切换成本与向量库选型，辅助技术团队完成安全可控部署验证。
delivery_metadata: {"source_front_matter":{"task_id":"W21-matrix-07","article_id":"W21-matrix-07-zh","language":"zh","content_type":"matrix","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"local-models-vs-cloud-model-apis","source_file":"决策矩阵-W21/中文/W21-matrix-07-zh.md","sha256":"2e58e43f14371b5f43e9b94fb5e09fb1d11234dc3fee4d834f3033098cfda43b","meta_title":"FastGPT本地模型与云端API接入治理对照","meta_description":"对照FastGPT私有化本地模型与云端模型API的数据路径、算力、接口身份、组件清单、切换成本与向量库选型，辅助技术团队完成安全可控部署验证。"},"editorial_notes":["**来源说明**：本文《本地部署模型与云端模型API在FastGPT模型提供商中的接入与治理对照》依据 FastGPT v4.18.0 对应官方文档及官方发布资料于 2026-12-07 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-07
---

# 本地部署模型与云端模型API在FastGPT模型提供商中的接入与治理对照

在 FastGPT v4.18.0 的模型提供商体系中，本地部署模型与云端模型 API 都经由管理员 → 模型提供商纳入 AI Proxy 统一治理，差异集中在数据调用路径、算力归属、网络边界、接口凭据、容量评估与运维责任。技术团队选型时，应先确认合规要求和数据出境边界，再核对推理算力、向量库规模、接口协议、字段映射与可观测日志；两类接入可在同一应用中按模型类型并存，也可在验证后调整渠道，但不能仅凭模型名称推断回答质量。

| 对照维度 | 本地部署模型 | 云端模型 API |
| --- | --- | --- |
| 数据调用路径 | 应用经 AI Proxy 转发到内网或自管推理服务，文件与元数据留在自管环境 | 应用经 AI Proxy 按供应商协议访问公网或专线端点，请求内容受供应商条款约束 |
| 算力与容量 | GPU、CPU、内存、并发与队列由团队自备，按数据量和并发压测评估 | 算力由服务商供给，重点核对额度、限流、地域、SLA 与超额策略 |
| 接口身份 | 常用内网地址、自管密钥、自建证书或网络访问控制 | 使用供应商密钥、项目标识、请求头鉴权及可能的组织级权限 |
| 模型字段 | 在模型提供商中配置渠道、模型调用标识 model、基础地址和模型类型 | 同样维护 model、端点、密钥与类型，字段需符合供应商受理规范 |
| 治理能力 | AI Proxy 提供渠道转发、负载均衡、调用日志和数据看板 | AI Proxy 同样记录渠道调用，可按供应商能力配置多密钥与负载策略 |
| 主要成本 | 服务器、推理框架、向量库、监控、备份和安全运维投入 | 按 token、并发套餐或企业合同计费，本地运维投入相对较少 |

## 判定顺序

第一步判定数据路径。若企业要求原始资料、切片、提示词和调用记录保留在自有网络，优先规划私有化服务栈与内网模型端点；若制度允许请求进入服务商环境，再评估云端 API。第二步判定算力。本地推理需预留语言模型、索引模型和重排模型的运行资源，实际规格依据数据量、并发目标和压测结果确定；云端接入需提前取得配额与限流参数。第三步判定接口。FastGPT 通过 AI Proxy 接入 OpenAI 兼容接口、本地推理框架和第三方供应商，系统至少需要一个语言模型和一个索引模型，具体入口见[模型配置说明](https://doc.fastgpt.cn/self-host/config/model/intro)。

## 部署组件清单

私有化验证应记录主应用、插件服务、AI Proxy、MongoDB、RustFS、PostgreSQL（PgVector）以及可选 Milvus 等组件的容器名、网络、端口、卷挂载、版本和启动顺序。MongoDB 保存业务元数据、集合和数据块，RustFS 保存原始文件资源，AI Proxy 承担模型请求代理和管理员渠道管理。完整服务栈可按 [Docker Compose 私有化部署指南](https://doc.fastgpt.cn/self-host/deploy/docker) 在单台 Linux、macOS 或 Windows 服务器拉起。

## 数据流与连接记录

连接记录至少包含四类证据。组件记录写明容器、网络、端口和存储卷；数据流记录写明文件上传、解析切分、索引导入、检索召回、重排、对话生成和日志落盘的先后关系；调用身份记录写明 AI Proxy 到模型端点使用的密钥、请求头、证书或内网访问策略；接口受理记录写明基础地址、路径、Header、Body 中的 model、输入字段、超时、状态码和错误体。AI 对话节点依据当前问题、提示词、上下文和知识库引用调用模型，输入输出可参考[AI 对话工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/ai_chat)。

## 接口身份与字段说明

模型渠道中的模型调用标识 model 必须与接口请求 Body 中的 model 字段一致；模型数据库 ID 是系统生成的配置标识，界面模型名仅用于展示和选择。云端 API 通常在 Authorization 请求头放置服务商密钥，本地推理可使用自管令牌或仅允许内网访问。对接非标准业务系统时，可在工作流中使用 HTTP 节点维护 Params、Headers、Body，并引用 userId、appId、chatId 等系统变量，配置方式见[HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)。

## 向量库与规模边界

v4.18.0 现行 Docker Compose 口径中，PgVector 是默认推荐的单容器方案，适合快速验证以及百万级向量场景；Milvus 版本要求不低于 2.5.16，并内置 BM25 全文检索，适合千万级以上向量、高并发和独立扩容场景。v4.18.0 还新增 PostgreSQL 与 openGauss 局部 HNSW 索引，并提供可选的 MongoDB 8.3 以上（需搭配 mongot）检索库选项。硬件规格应结合数据量、索引方式、召回并发和模型调用并发压测确定。

## 切换成本与治理边界

从云端 API 切换到本地模型，需要准备推理服务、算力、镜像、模型权重、端点、密钥、索引模型和重算策略，并重新验证提示词、召回结果、超时与错误处理。从本地模型切换到云端 API，需要审查数据合同、地域、留存、限流、费用和网络出口。切换渠道不会自动改变知识库业务结构，但更换索引模型通常涉及向量维度与重建索引。两类模式都应保留调用日志、权限变更、字段映射和压测报告，作为后续审计与容量扩容依据。

操作与权限边界取决于实际部署的 FastGPT 版本和配置。
