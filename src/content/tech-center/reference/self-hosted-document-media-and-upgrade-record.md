---
title: 私有化部署文档应用的容器组件、媒体读取链路与版本升级核对记录表
slug: /zh/reference/self-hosted-document-media-and-upgrade-record
page_type: baseline
source: https://doc.fastgpt.cn/self-host/deploy/docker
source_type: 深度场景内容
meta_title: FastGPT私有化文档应用容器组件与升级核对记录表
meta_description: 面向技术运维团队的FastGPT私有化部署核对记录表，统一登记容器镜像、对象存储短链读取、MONGODB_URI与PG_URL连接、模型提供商渠道及v4.18.1升级前后核验结果。
delivery_metadata: {"source_front_matter":{"task_id":"W22-baseline-02","article_id":"W22-baseline-02-zh","language":"zh","content_type":"baseline","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"self-hosted-document-media-and-upgrade-record","source_file":"基准数据页-W22/中文/W22-baseline-02-zh.md","sha256":"142dc31bc98b4e03f3ca77f30d85247892aa858a39252d226b0433de9b1fe411","meta_title":"私有化部署文档应用容器组件与升级核对记录表","meta_description":"面向技术团队的私有化部署核对页，登记对象存储、解析、模型与外部接口，给出两类输入材料、字段约定、处理路径与输出栏目，并对齐v4.18.1与v4.17.8的升级与权限边界。"},"editorial_notes":["**来源说明**：本文《私有化部署文档应用的容器组件、媒体读取链路与版本升级核对记录表》依据 FastGPT v4.18.1 对应官方文档及官方发布资料于 2026-12-15 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, 私有化部署核对表, 容器组件登记, 对象存储短链, v4.18.1升级核验, 本地部署运维
---

# 私有化部署文档应用的容器组件、媒体读取链路与版本升级核对记录表

本页用于登记一套私有化部署文档问答应用的运行对象与版本基线，供技术团队在升级前后逐项比对。登记范围限定为容器组件、对象存储与媒体读取链路、解析与索引环节、模型渠道、外部接口以及维护责任人。页面只给出核对口径与可填写的记录表，不提供统一耗时或成本估算，也不给出脱离压测的硬件结论。

输入样本分两类。第一类是原始业务资料：PDF、Word、Markdown、扫描件与图片，按知识库目录归档，字段约定为文件标识、来源系统、密级、解析方式、入库时间。第二类是应用设计材料：工作流编排说明、HTTP 节点参数表、模型渠道清单与权限矩阵，字段约定为节点名称、引用变量、输出字段、调用方与责任人。两类材料分别对应内容侧与配置侧，核对时不得混填。

## 容器组件与对象存储登记

部署形态以官方 Docker Compose 为基准，服务栈包含主应用、插件服务、AI Proxy 模型网关、MongoDB、对象存储与向量数据库。登记时逐项记录镜像 tag、容器名、数据卷挂载点与端口映射，对象存储需记录桶名、访问域名与签名方式。MongoDB 保存业务元数据、集合与数据块，原始文件由对象存储承载，两者不可互相替代。具体编排与组件职责见 [Docker Compose 私有化部署指南](https://doc.fastgpt.cn/self-host/deploy/docker)。

向量库按现行口径登记。PgVector 为默认单容器推荐方案，适用快速验证与百万级规模；Milvus 要求 2.5.16 及以上，内置 BM25 全文检索，通过环境变量 MILVUS_ADDRESS 连接，适用千万级规模与独立扩容场景。硬件规格按压测评估后填写，不沿用历史固定配置。

## 媒体读取链路与检索路径

v4.18.1 优化了多模态媒体强制转 base64 的读取路径：开启 multipleDataToBase64 时，对话图片、音视频、知识库图片检索及商业版 VLM 图片处理命中本实例签发的下载短链后，改为验签并直接从对象存储读取，不再经 HTTP 自取公开域名，减少网络回环，也避免内网部署或未配置公开域名时被 SSRF 防护拦截。核对时记录该开关状态、短链签发方与对象存储直读结果。

检索侧需登记 PostgreSQL 版本与索引配置。v4.18.0 引入五大向量库原生全文检索与 PG、openGauss 局部 HNSW 索引，建图阈值大于 10000、回收阈值小于 5000；旧全文集合 dataset_data_texts 在切读验收后按需手动清理。v4.18.1 进一步优化 PG 18 多库 HNSW 联合召回，集合白名单过滤改用 BooleanTest 的 IS TRUE 判断，并在召回事务内显式关闭 LLVM JIT。

## 模型渠道与外部接口登记

模型管理入口统一为管理员 → 模型提供商。商业版团队模型在符合条件时可直连自定义端点与鉴权，团队批量模型替换由团队所有者与 root 执行，覆盖语言、索引、语音合成与重排模型，不含语音识别模型。登记字段为渠道协议、模型标识、模型数据库 ID、用途与责任人，配置细节参见 [模型配置说明](https://doc.fastgpt.cn/self-host/config/model/intro)。

外部接口以工作流 HTTP 节点为主，需记录请求地址、Params、Headers、Body 中的变量引用，以及 userId、appId、chatId 等系统变量的使用位置，输出字段与下游节点约定一致。节点用法见 [HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)。商业版能力边界与授权方式参见 [FastGPT 商业版](https://doc.fastgpt.cn/guide/version/commercial)。

## 版本升级与权限核对要点

v4.18.1 于 2026 年 12 月 10 日发布，升级 `fastgpt-app` 至 v4.18.1、`fastgpt-plugin` 至 v1.3.1，无需新增环境变量或执行升级脚本；插件同步 DeepSeek、火山方舟、百灵、通义千问、Meta 与 MiniMax 等预设模型及结构化输出配置，并修复纯 ASCII 文本与空文件的 MIME 扩展名回退识别。升级步骤见 [FastGPT V4.18.1 更新说明](https://doc.fastgpt.cn/self-host/upgrading/4-18/4181)。

4.17 维护线 [v4.17.8](https://doc.fastgpt.cn/self-host/upgrading/4-17/4178) 于 2026 年 12 月 14 日发布，将商业版系统审计日志列表接口收紧为仅超级管理员可查，并修复多轮对话 AI.inputContext 签名短链按 key 自动续签。核对时分别记录两条维护线的镜像版本、权限变更影响面与短链续签验证结果。

## 核对记录表

| 核对环节 | 输入材料与版本 | 预期输出字段/引用 | 实际运行记录 | 人工复核结论 | 责任人 |
| --- | --- | --- | --- | --- | --- |
| 容器与对象存储 |  |  |  |  |  |
| 媒体读取链路 |  |  |  |  |  |
| 解析与索引 |  |  |  |  |  |
| 模型渠道 |  |  |  |  |  |
| 外部接口 |  |  |  |  |  |
| 版本与权限 |  |  |  |  |  |
