---
title: FastGPT空白服务器灾备恢复演练与50人试点扩全公司生产上线验收记录表
slug: /zh/reference/bare-server-restore-drill-and-enterprise-rollout-checklist
page_type: baseline
source: https://doc.fastgpt.cn/self-host/deploy/docker
source_type: 深度场景内容
meta_title: FastGPT空白服务器灾备恢复演练与试点扩产验收记录表
meta_description: 面向空白服务器灾备演练与试点扩产场景，梳理FastGPT三层状态持久化备份恢复、解析队列与对话负载隔离、权限校验及RTO实测的核对项与验收记录表。
delivery_metadata: {"source_front_matter":{"task_id":"W23-baseline-02","article_id":"W23-baseline-02-zh","language":"zh","content_type":"baseline","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"bare-server-restore-drill-and-enterprise-rollout-checklist","source_file":"基准数据页-W23/中文/W23-baseline-02-zh.md","sha256":"23c9f6d4f842b7662c3b3c9fe0a2f6a2fc9c2eacb3b9dafb313d8b3926bb02b3","meta_title":"FastGPT空白服务器灾备恢复演练与试点扩产验收记录表","meta_description":"面向空白服务器灾备演练与试点扩产场景，梳理FastGPT三层状态持久化备份恢复、解析队列与对话负载隔离、权限校验及RTO实测的核对项与验收记录表。","suggested_path":"/reference/bare-server-restore-drill-and-enterprise-rollout-checklist","length":"942","length_unit":"叙述汉字"},"editorial_notes":["**来源说明**：本文《FastGPT空白服务器灾备恢复演练与50人试点扩全公司生产上线验收记录表》依据 FastGPT v4.18.3 对应官方文档及官方发布资料于 2026-12-21 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, 空白服务器灾备恢复, 数据库备份演练, 试点扩全公司验收表, 生产上线核对清单, 工作流编排
---

# FastGPT空白服务器灾备恢复演练与50人试点扩全公司生产上线验收记录表

FastGPT 灾备演练的起点是把 `PG_URL` 与 `MILVUS_ADDRESS` 指向空白服务器上的新实例，导入 MongoDB 备份后启动主应用，验证知识库检索返回的 `quoteList` 与备份前一致，再逐项比对对象存储附件可下载。演练与扩产验收共用同一套核对表，逐行填写实测值与结论，避免跨组件状态遗漏。

## 三层状态持久化缺一不可

FastGPT 的运行状态分布在三个位置，任一缺失都会造成恢复后功能残缺。MongoDB 保存应用工作流、团队权限、集合元数据与系统配置；PostgreSQL（pgvector）或 Milvus 保存向量与原生全文索引；对象存储保存原始文档、集合内联受管图片与沙盒卷。加密环境变量（`FILE_TOKEN_KEY`、`AES256_SECRET_KEY`、`INVOKE_TOKEN_SECRET`）属于第四类必须同步迁移的资产，缺失会导致已加密数据无法解密。备份顺序建议先停写入，再导出 MongoDB，随后做向量库快照与对象存储同步，最后归档环境变量文件。恢复顺序相反：先起数据库与对象存储，再起主应用与插件服务。部署拓扑与组件职责可对照 [Docker Compose 私有化部署指南](https://doc.fastgpt.cn/self-host/deploy/docker) 核对，环境变量清单以 [环境变量说明](https://doc.fastgpt.cn/self-host/config/env) 为准。

## 空白服务器恢复步骤与校验点

空白服务器需先完成基础依赖安装与目录规划，再按 compose 文件拉起 MongoDB、向量库、对象存储、AI Proxy、主应用与插件服务。恢复后逐项校验：登录后团队与成员列表完整；知识库集合数量与文档数一致；随机抽取若干文档触发检索，确认 `quoteList` 命中片段与备份前相同；上传一张图片确认对象存储写入路径可读；调用一次工作流确认 `formInputResult` 与 `selectResult` 字段正常回填。向量库选型影响恢复方式，单容器 PostgreSQL 备份简单，Milvus 需按集合维度做快照，两者容量边界按压测结果评估，不预设固定规格。

## 试点扩产的负载隔离与权限验收

从数十人试点推广至全公司前，需验证文档解析队列与在线对话负载互不挤占。解析任务集中在文档训练阶段，对话请求集中在工作时段，两者共用同一套服务进程时容易相互拖慢，验收时应在解析高峰同时发起对话请求，记录响应是否稳定。商业版需开启 `TEAM_MODE` 并逐部门校验权限边界，确认跨部门不可见、成员离职交接进入待确认状态。性能分析面板用于记录基线延迟，恢复演练同步记录 RTO 实测值，作为扩产容量评估依据。并发上限以压测结论为准，页面不给出未经压测的固定人数承诺。工作流中涉及外部调用的环节可参考 [HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http) 核对超时与重试配置。

## 版本差异与回退准备

升级到 v4.18.x 后部分配置项行为变化，`SYNC_INDEX` 不再生效由系统自动维护，沙盒统一为 OpenSandbox，旧引擎相关环境变量下线。演练前应核对当前版本与目标版本的差异项，参见 [V4.18.0 更新说明与升级指南](https://doc.fastgpt.cn/self-host/upgrading/4-18/4180)。回退方案需包含数据库快照回滚点、对象存储版本保留与旧版本镜像留存，回退后重新校验三层状态一致性。历史草稿恢复任务需待旧节点全部下线后由管理员手动执行，不随启动自动运行。

## 验收记录表

| FastGPT 核对模块与配置项 | 备份方式与位置 | 恢复后校验结果 | RTO 实测 | 责任人 | 结论 |
| --- | --- | --- | --- | --- | --- |
| MongoDB 应用与权限数据 |  |  |  |  |  |
| `PG_URL` 向量与全文索引 |  |  |  |  |  |
| `MILVUS_ADDRESS` 集合快照 |  |  |  |  |  |
| 对象存储原始文档与内联图片 |  |  |  |  |  |
| 加密环境变量与密钥归档 |  |  |  |  |  |
| `TEAM_MODE` 部门权限校验 |  |  |  |  |  |
