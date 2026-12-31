---
title: FastGPT团队权限分工与离职交接矩阵：外包工作流编辑权与对话日志隔离、系统审计收紧及pendingLeave交接
slug: /zh/compare/outsourced-workflow-edit-vs-chat-log-privacy-and-handover-matrix
page_type: matrix
source: https://doc.fastgpt.cn/guide/workspace/team/team_roles_permissions
source_type: 深度场景内容
meta_title: FastGPT外包权限与离职交接矩阵
meta_description: 面向外包实施与人员离职场景，核对 FastGPT 协作者授权、对话日志隔离、系统审计超管校验、pendingLeave 资源交接及 API Key 与 MCP 服务失效边界。
delivery_metadata: {"source_front_matter":{"task_id":"W23-matrix-03","article_id":"W23-matrix-03-zh","language":"zh","content_type":"matrix","product_version":"v4.18.3","review_date":"2026-12-21","translation_group":"outsourced-workflow-edit-vs-chat-log-privacy-and-handover-matrix","source_file":"决策矩阵-W23/中文/W23-matrix-03-zh.md","sha256":"2abd975d4ef729ef464b10f9f3a56a8a3a66f0083caa791cd8d032fe4abaeadf","meta_title":"FastGPT外包权限与离职交接矩阵","meta_description":"面向外包实施与人员离职场景，核对 FastGPT 协作者授权、对话日志隔离、系统审计超管校验、pendingLeave 资源交接及 API Key 与 MCP 服务失效边界。","suggested_path":"/guide/outsourced-workflow-edit-vs-chat-log-privacy-and-handover-matrix","length":"1143","length_unit":"叙述汉字"},"editorial_notes":["**来源说明**：本文《FastGPT团队权限分工与离职交接矩阵：外包工作流编辑权与对话日志隔离、系统审计收紧及pendingLeave交接》依据 FastGPT v4.18.3 对应官方文档及官方发布资料于 2026-12-21 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-21
keywords: FastGPT, 团队权限管理, 工作流编辑权隔离, 对话日志隐私, pendingLeave离职交接, 系统审计日志
---

# FastGPT团队权限分工与离职交接矩阵：外包工作流编辑权与对话日志隔离、系统审计收紧及pendingLeave交接

FastGPT 商业版通过团队成员、部门、群组与应用协作者分层授权；外包账号仅在测试实例获得工作流编辑权时，可核对节点输出 `formInputResult`，生产应用与客户会话保持不可见，输出结果为测试应用可编排、生产对话日志无入口。

| FastGPT 方案与节点机制 | 适用条件 | 变更影响范围 | 权限/状态边界 | 维护责任 |
| --- | --- | --- | --- | --- |
| 团队成员、部门、群组与权限标签 | 商业版团队内分工 | 成员个人权限优先，部门与群组按并集生效 | 显式个人权限为 `0` 仍生效 | 团队所有者与管理员 |
| 应用协作者授权 | 外包只需编排或测试指定应用 | 仅影响被加入的单个应用 | 测试实例可编辑，生产应用不授权即不可见 | 应用管理员 |
| 系统审计日志列表接口 | v4.17.8 及之后商业版管理后台 | 审计查询入口的鉴权条件 | 仅超级管理员可查，普通登录态被拒绝 | 超级管理员 |
| 集合权限与 `DISABLE_APIDATASET_SUPER_ADMIN` | 知识库需要文件级隔离 | 单个文件或文件夹协作者配置 | 仅按当前成员身份鉴权时过滤；预选知识库且未按成员身份鉴权时不适用 | 知识库管理员 |
| 成员离开与 `pendingLeave` | v4.18.0 外部同步离职或账号注销后的非自有团队 | 等待管理员指定活跃接收人 | 转交完成后原成员个人 API Key 及其创建的 MCP 服务立即失效 | 团队管理员、接收人 |
| 应用级 API Key 与免登录分享链接 | 生产渠道调用或临时外部访问 | 跟随应用与发布配置 | Key 由应用管理员共同维护；分享链接可停用或刷新撤销 | 应用管理员 |

判定顺序：先确认实例边界，再确认团队与应用协作者角色，随后检查知识库集合权限和分享入口，最后核对审计查看权与离职交接状态。

## 外包账号的实例与应用边界

外部实施人员进入测试实例或测试团队后，只对指定应用授予协作者权限，工作流编排、调试输入和发布前验证在测试应用内完成。生产实例、生产应用及客户会话不添加外包账号，也不通过默认全员群组间接继承可读权限。成员权限优先级最高，部门与群组权限只在缺少个人记录时参与并集计算，因此临时授权应直接落在个人或项目群组，项目结束后移除。[成员、部门、群组与权限](https://doc.fastgpt.cn/guide/workspace/team/team_roles_permissions) 给出了四个管理标签页和判定逻辑。

## 对话日志、知识库文件与分享入口

生产客户对话记录的隔离首先依赖生产应用不可见，其次避免把外包账号加入拥有生产应用的文件夹或群组。知识库文件级权限属于商业能力，访问文件需要同时具备知识库读权限和对应集合权限；开启集合权限后，现有文件会生成当前知识库协作者快照，继承态跟随父级，独立态保留自身配置。文件级过滤只在按当前成员身份鉴权时生效；预选知识库且未按成员身份鉴权的链路不适用该过滤。开启 `DISABLE_APIDATASET_SUPER_ADMIN` 后，管理员在 API 文件库侧同样受 ACL 约束。[集合权限控制与协作](https://doc.fastgpt.cn/guide/dataset/collection_permission) 说明了开启、继承和关闭后的配置变化。免登录分享链接只承担临时发布访问，发布页可随时停用或刷新，刷新后旧链接撤销。

## 系统审计日志的查看权

v4.17.8 将商业版管理后台系统审计日志列表接口的鉴权，从普通登录态校验收紧为超级管理员权限校验。核对时使用外包账号、普通团队管理员账号和超级管理员账号分别访问审计列表：前两类账号应被拒绝，超级管理员可查询。该版本无需新增环境变量或执行应用升级脚本，镜像更新覆盖 `fastgpt-app` 与 `fastgpt-pro` 的 v4.17.8 标签。[V4.17.8 更新说明](https://doc.fastgpt.cn/self-host/upgrading/4-17/4178) 列明了该项安全修复。

## pendingLeave 交接与密钥状态

v4.18.0 下线 `TRANSFER_RESOURCE_ON_MEMBER_LEAVE`；外部成员同步离职及账号注销在非自有团队中统一进入待确认离开 `pendingLeave`，管理员指定活跃接收人完成资源转交。转交完成时，原成员个人 API Key 立即失效，其创建的 MCP 服务同步失效；接收人获得应用、知识库等指定资源后继续维护。账号注销时，本人拥有的团队会直接删除个人 API Key 并进入团队删除流程。应用级 API Key 归属于应用，由应用管理员共同维护，不随单个成员离职中断；离职核对仍应轮换暴露过的密钥，并检查 MCP 服务凭据、发布渠道和定时任务。[V4.18.0 更新说明](https://doc.fastgpt.cn/self-host/upgrading/4-18/4180) 描述了生命周期与下线项。

## 上线前核对清单

第一步，在测试实例建立外包群组，只加入测试应用和测试知识库；第二步，用外包账号登录，确认生产应用、客户对话、生产文件库和审计列表均无入口；第三步，抽查文件级权限，确认当前成员身份鉴权链路能按集合 ACL 过滤；第四步，检查发布页，停用不再需要的免登录链接并刷新旧链接；第五步，离职人员进入 `pendingLeave` 后指定活跃接收人，交接完成后立即用旧个人 API Key 发起一次健康检查，并调用原 MCP 服务，预期均失败；应用级 API Key 调用保持成功，密钥轮换后更新渠道配置。
