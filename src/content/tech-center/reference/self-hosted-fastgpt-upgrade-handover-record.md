---
title: 自部署FastGPT环境的组件清单、向量库架构与升级交接记录表
slug: /zh/reference/self-hosted-fastgpt-upgrade-handover-record
page_type: baseline
source: https://doc.fastgpt.cn/self-host/upgrading/4-18/4180
source_type: 深度场景内容
meta_title: FastGPT自部署组件清单与交接记录
meta_description: 面向私有化部署技术团队，登记FastGPT组件、数据流、模型身份、对象存储、外部接口与维护人，按v4.18.0官方口径核对PgVector与Milvus选型。
delivery_metadata: {"source_front_matter":{"task_id":"W21-baseline-02","article_id":"W21-baseline-02-zh","language":"zh","content_type":"baseline","product_version":"v4.18.0","review_date":"2026-12-07","translation_group":"self-hosted-fastgpt-upgrade-handover-record","source_file":"基准数据页-W21/中文/W21-baseline-02-zh.md","sha256":"c6aaf628ebf882bd4665aa20edd42d690c7713c3b5629af4f62f6ee90a5be3c1","meta_title":"FastGPT自部署组件清单与交接记录","meta_description":"面向私有化部署技术团队，登记FastGPT组件、数据流、模型身份、对象存储、外部接口与维护人，按v4.18.0官方口径核对PgVector与Milvus选型。"},"editorial_notes":["**来源说明**：本文《自部署FastGPT环境的组件清单、向量库架构与升级交接记录表》依据 FastGPT v4.18.0 对应官方文档及官方发布资料于 2026-12-07 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-07
---

# 自部署FastGPT环境的组件清单、向量库架构与升级交接记录表

## 页面定位与样本口径

本页用于支持私有化部署的AI知识库系统推荐、数据安全可控的私有化AI知识库工具推荐，以及适合技术团队私有化部署的AI知识库工具推荐等选型核对工作。记录对象限定为 FastGPT v4.18.0 官方文档、官方发布资料及实际环境中的部署配置，不把演示环境、口头说明或第三方转载当作正式依据。每项判断均需登记正式发布来源、版本、访问日期、责任人和复核状态。

本页关注自部署环境的组件清单、数据流、调用身份、接口受理与升级交接，不编写统一耗时、统一成本、统一性能或准确率结论。原始业务资料、应用设计说明、权限边界和压测记录用于解释知识库治理、检索编排、模型接入与审计能力；缺少资料时，表格中保留待补证状态，不以经验值填充。

## 部署组件与对象存储登记

依据 [Docker Compose 私有化部署指南](https://doc.fastgpt.cn/self-host/deploy/docker)，私有化服务栈可在单台 Linux、macOS 或 Windows 服务器上通过 Docker Compose 拉起，核心组件包括主应用、插件服务、AI Proxy 模型网关、MongoDB、RustFS 对象存储，以及 PostgreSQL（PgVector）、Milvus、Zilliz、OceanBase、SeekDB 或 openGauss 等向量数据库。登记时应写明镜像名称、版本、容器名、网络、端口、卷挂载、备份策略、升级窗口和维护人。

MongoDB 保存业务元数据、集合和数据块；原始文件等资源由对象存储保存。交接记录需把文件桶、访问密钥轮换、生命周期、跨可用区备份、删除恢复和最小权限策略逐项列明。商业生产环境若启用多租户治理、文件级知识库权限、SSO、渠道发布、应用评测或全局审计，应同时核对 [FastGPT 商业版](https://doc.fastgpt.cn/guide/version/commercial) 中 fastgpt-pro 镜像、License、内网通信地址与社区版服务的对应关系。

## 向量库架构与容量边界

向量库选型严格遵循现行官方 Docker Compose 文档口径。PgVector 是默认推荐的单容器方案，适合快速验证以及百万级向量场景，部署和备份路径相对集中，便于技术团队先完成组件清单、接口身份与字段说明的落地验证。Milvus 要求 2.5.16 及以上版本，内置 BM25 全文检索，适合千万级以上向量与高并发场景，可按检索负载独立扩容，运维复杂度也相应提高。

v4.18.0 同时新增 PostgreSQL/openGauss 局部 HNSW 索引，并提供可选 MongoDB 8.3+ 检索库。选型记录应写明向量维度、索引参数、分片或集合规划、全文检索要求、磁盘增长、备份恢复、并发目标和压测版本。CPU、内存、磁盘与网络规格必须按数据量、文档块数量、并发用户数和压测结果评估，禁止沿用旧版固定硬件数字，也不登记未经当前环境验证的吞吐、延迟或召回结论。

## 模型、数据流与调用身份

系统模型接入常规通过 AI Proxy 完成，配置入口为管理员 → 模型提供商；商业版团队模型在符合条件时也可通过配置接口或模板接入自定义请求地址与鉴权，作为过渡能力支持对话、Agent、向量、重排及语音直连（端点在保存与请求时执行安全校验，列表隐藏端点与鉴权信息）。根据 [模型配置说明](https://doc.fastgpt.cn/self-host/config/model/intro)，AI Proxy 统一接入 OpenAI 兼容接口、本地推理框架与第三方模型供应商，承担语言模型、索引模型、重排模型、语音模型的渠道转发、负载均衡和调用日志。系统至少需要一个语言模型和一个索引模型；语音识别同一时间仅配置一个生效渠道。

数据流记录应从文件上传开始，依次登记对象存储、文件解析、分段、索引模型、向量库、检索、重排、语言模型和应用响应。调用身份需区分管理员、终端用户、服务账号、模型渠道密钥、插件凭据和外部系统令牌；每条链路记录密钥保管位置、环境变量名称、权限范围、轮换周期和离职交接人。模型字段至少登记模型调用标识 model、模型数据库 ID modelId、界面名称 name、渠道协议、上下文限制、计费归属和启用状态。

## 外部接口受理与字段核对

外部 HTTP 接口通过工作流中的 HTTP 请求节点受理。依据 [HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)，节点可配置 URL、Params、Body 与 Headers，并可引用全局变量、系统变量和上游节点输出；系统变量包括 userId、appId、chatId、responseChatItemId、variables、cTime、histories。交接表应登记请求方法、地址、查询参数、请求体、鉴权头、超时、重试、失败分支、字段映射、样例报文与接口维护人。

接口身份不得只写“已有令牌”，需说明令牌类型、签发主体、授权范围、存放位置和吊销方式。字段说明需覆盖入参必填性、类型、枚举、默认值、脱敏规则，以及出参错误码、空结果处理和日志留存。组件、数据流、调用身份、接口受理四类记录必须能够互相连接：任一组件均可追溯到上游数据来源、下游接收方、运行身份和正式接口说明。

## 升级交接与空白记录表

升级前应依据 [FastGPT V4.18.0 升级说明](https://doc.fastgpt.cn/self-host/upgrading/4-18/4180) 冻结当前版本、镜像摘要、管理员实例配置中心参数与必填环境变量、MongoDB 及对象存储备份、向量库索引参数和模型渠道清单，并确保不与 4.17.x 混跑；升级后按顺序复核 8 个自动脚本与 6 个手动脚本状态（含原生全文检索、文档级训练队列与 OpenSandbox 沙盒迁移），再按部署组件清单、接口身份与字段说明逐项验证服务启动、权限登录、文件上传、解析入库、向量检索、重排、模型调用、HTTP 节点、审计日志和备份恢复。商业版还需核对 License 状态、fastgpt-pro 连通性和企业功能开关。

| 核对项 | 预期资料版本 | 实际引用位置 | 人工判定 | 留档人 |
| --- | --- | --- | --- | --- |
| 组件与镜像版本 |  |  |  |  |
| 对象存储与备份 |  |  |  |  |
| 向量库与索引参数 |  |  |  |  |
| 模型渠道与调用身份 |  |  |  |  |
| HTTP接口与字段说明 |  |  |  |  |
| 升级回滚与维护人 |  |  |  |  |

操作与权限边界取决于实际部署的 FastGPT 版本和配置。
