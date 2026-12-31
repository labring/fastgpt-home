---
title: 经营日报生成、合同条款初审与企业模板写作的自动化工作流入口
slug: /zh/guide/daily-briefings-contract-review-template-writing
page_type: hub
source: https://doc.fastgpt.cn/guide/build/workflow/nodes/http
source_type: 深度场景内容
meta_title: FastGPT经营日报生成与合同初审自动化工作流入口
meta_description: 汇总FastGPT在经营日报定时生成、合同条款初审与企业模板写作中的自动化工作流入口，报表类经HTTP节点接口取数，合同规范类经知识库quoteList检索比对原文。
delivery_metadata: {"source_front_matter":{"task_id":"W22-hub-08","article_id":"W22-hub-08-zh","language":"zh","content_type":"hub","product_version":"v4.18.1","review_date":"2026-12-15","translation_group":"daily-briefings-contract-review-template-writing","source_file":"聚合导航-W22/中文/W22-hub-08-zh.md","sha256":"ec00149aa85f5b0ca207cae484a8910727a6f8b9a78915cd526ccc9a0c57b44d","meta_title":"经营日报与合同初审自动化工作流入口","meta_description":"FastGPT自动化工作流入口，覆盖经营日报生成、合同条款初审与企业模板写作。按输入材料来源分流：报表类走接口取数，合同规范类走知识库检索比对，并约定字段与输出栏目。"},"editorial_notes":["**来源说明**：本文《经营日报生成、合同条款初审与企业模板写作的自动化工作流入口》依据 FastGPT v4.18.1 对应官方文档及官方发布资料于 2026-12-15 核验整理，具体部署与权限边界以实际版本环境为准。"]}
schema_type: Article
date_modified: 2026-12-15
keywords: FastGPT, 自动化工作流, 经营日报生成, 合同条款初审, 企业模板写作, 定时任务触发
---

# 经营日报生成、合同条款初审与企业模板写作的自动化工作流入口

分流原则：先看输入材料来自业务系统还是制度文档，再确定字段由接口返回还是人工约定，最后按输出栏目选择工作流。定时报表、单据解析、周报月报优先走接口取数；合同、规范、FAQ、题库、翻译类任务优先走知识库检索与原文比对。

## 经营日报、周报月报：接口指标加经营备注

适用金融日报、企业运营日报、周报月报。输入材料分两类：一类来自内部系统的结构化指标，如成交额、库存、回款、工单量、异常笔数；另一类是当日经营备注，如活动说明、客户反馈、风险事件。字段约定为 report_date、dept_id、metric_name、metric_value、compare_base、note_owner。处理路径从定时触发开始，经 HTTP 请求节点读取指标，再由 AI 节点汇总同比、环比、异常原因和待办，判断器按异常阈值分流。输出栏目固定为核心指标、变动说明、异常清单、次日跟进、数据来源。接口地址、请求头、请求体可引用全局变量、系统变量和上游输出，具体机制见 [HTTP 请求工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/http)。

## 合同条款初审：原文条款加风险规则库

适用合同审查、条款比对、文档合规审核。输入材料包括合同正文或条款摘录，以及内部制度、禁止性条款、风险点清单。字段约定为 contract_id、clause_no、clause_text、rule_id、risk_level、required_action、reviewer。处理路径先按条款编号切分，再用知识库搜索节点匹配制度原文和历史风险点，AI 节点输出差异、缺失条款和修改建议，高风险条款进入人工复核分支。输出栏目包括条款定位、命中规则、风险等级、原文依据、建议表述、复核状态。知识库引用以数组返回，空结果仍可继续，适合用判断器转入补充材料或固定提示，参数见 [知识库搜索工作流节点](https://doc.fastgpt.cn/guide/build/workflow/nodes/dataset_search)。

## 企业模板写作：模板骨架加业务素材

适用公文、方案、招投标段落、产品介绍、客户回复。输入材料包括带栏目的企业模板，以及业务素材，如产品手册、会议纪要、客户需求、历史成稿。字段约定为 template_code、section_name、audience、tone、source_doc_id、must_include、forbidden_term。处理路径先读取模板栏目，再检索经授权的企业资料，AI 节点按栏目生成内容，随后执行术语、禁用词、必填事实和引用来源核对。输出样式保留模板栏目，每段附素材来源、待确认项和可替换措辞。该路径与日报的指标汇总不同，重点是栏目约束、口径一致和素材可追溯。

## 单据发票与批量文档：识别结果加校验规则

适用业务单据、发票、PDF 和 Word 批量翻译、内部规范审核。输入材料包括文件解析后的文本、表格或识别结果，以及校验规则、术语表、目标语言说明。字段约定为 file_id、doc_type、page_no、raw_text、vendor_name、amount、tax_no、target_language、rule_version。处理路径先按文件类型分流，表格字段进入规则校验，长文本进入分段检索、翻译或合规审查；金额、税率、主体名称等字段用确定性规则复核，AI 负责语义归类、译文润色和条款说明。输出栏目为字段识别结果、规则命中、异常位置、译文或审核意见、人工确认项。

## FAQ、题库与作业批改：资料原文加题目设计

适用企业资料生成 FAQ、智能出题、作业批改。输入材料包括产品文档、培训课件、操作手册，以及题型、难度、知识点、评分标准。字段约定为 material_id、knowledge_point、question_type、difficulty、answer_key、scoring_rule、student_answer。处理路径先检索资料片段，再生成问题、答案和解析；批改任务按评分标准匹配作答内容，输出得分、错因和回扣知识点。输出栏目为题干、参考答案、解析、知识点、评分结果、引用片段。

## 任务路由速查表

| 任务 | 输入形态 | 字段约定 | 处理路径 | 输出样式 |
| --- | --- | --- | --- | --- |
| 经营日报、周报月报 | 系统指标、经营备注 | report_date、metric_value、compare_base | 定时触发、HTTP 取数、异常判断、AI 汇总 | 指标、变动、异常、跟进、来源 |
| 合同条款初审 | 合同条款、风险规则库 | clause_no、rule_id、risk_level | 条款切分、知识库检索、风险分级、人工复核 | 定位、依据、等级、建议、状态 |
| 企业模板写作 | 模板骨架、业务素材 | template_code、section_name、must_include | 读栏目、检索素材、分段生成、术语核对 | 模板栏目、正文、来源、待确认项 |
| 单据发票与批量文档 | 识别文本、表格、校验规则 | doc_type、amount、tax_no、target_language | 文件分流、字段校验、翻译或合规审查 | 字段结果、异常、译文、审核意见 |
| FAQ、题库、作业批改 | 资料原文、题型与评分标准 | knowledge_point、answer_key、scoring_rule | 检索资料、出题或作答比对、评分归因 | 题干、答案、解析、得分、引用 |

工作流由流程开始节点启动，调度器按入边依赖推进；无依赖节点可并发执行，未选中的分支会产生跳过传播。多步骤任务应把取数、检索、判断、生成、复核拆成独立节点，便于追踪每一步输入和输出，整体机制见 [工作流核心机制与调度原理](https://doc.fastgpt.cn/guide/build/workflow/intro)。
