'use client';

import { useMemo, useState } from 'react';
import GradientBlobs from '@/components/home/GradientBlobs';
import { useContactUrl } from '@/components/home/hooks/useContactUrl';
import { RYBBIT_EVENTS, rybbitClickAttrs } from '@/lib/rybbitEvents';
import styles from './BenchmarkPage.module.css';

type Mode = 'H+R' | 'Hybrid' | 'Emb';
type Row = {
  track: string;
  mode: Mode;
  hit1: number;
  recall: number;
  mrr: number;
  ndcg: number;
  latency: number;
  p95?: number;
};
type View = 'benchmark' | 'workbuddy' | 'deepseek';

const datasets: Record<string, { name: string; takeaway: string; rows: Row[] }> = {
  macro: {
    name: '五数据集宏平均（250 题/配置）',
    takeaway:
      '五数据集等权平均下，FastGPT 纯 Milvus + H+R 同时拿到最高 Hit@1（87.20%）、Recall@20（95.04%）、MRR@20（90.40%）与 nDCG@20（87.80%），平均耗时 2.18 秒。追求 1 秒内响应可看 RAGFlow Emb（0.80 秒，nDCG 80.43%）；MaxKB H+R 综合排序排第二（85.60%），平均耗时为 19.05 秒。',
    rows: [
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'H+R',
        hit1: 87.2,
        recall: 95.04,
        mrr: 90.4,
        ndcg: 87.8,
        latency: 2.18,
        p95: 4.44
      },
      {
        track: 'MaxKB',
        mode: 'H+R',
        hit1: 80.8,
        recall: 94.41,
        mrr: 85.88,
        ndcg: 85.6,
        latency: 19.05,
        p95: 54.61
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'H+R',
        hit1: 85.2,
        recall: 92.29,
        mrr: 88.19,
        ndcg: 85.37,
        latency: 9.94,
        p95: 21.04
      },
      {
        track: 'RAGFlow',
        mode: 'Hybrid',
        hit1: 77.6,
        recall: 93.28,
        mrr: 83.47,
        ndcg: 82.81,
        latency: 3.51,
        p95: 6.28
      },
      {
        track: 'MaxKB',
        mode: 'Emb',
        hit1: 76,
        recall: 94.01,
        mrr: 81.19,
        ndcg: 81.88,
        latency: 6.02,
        p95: 20.93
      },
      {
        track: 'MaxKB',
        mode: 'Hybrid',
        hit1: 75.6,
        recall: 94.41,
        mrr: 81.01,
        ndcg: 81.85,
        latency: 10.92,
        p95: 38.42
      },
      {
        track: 'RAGFlow',
        mode: 'Emb',
        hit1: 74.8,
        recall: 90.57,
        mrr: 80.95,
        ndcg: 80.43,
        latency: 0.8,
        p95: 1.25
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Emb',
        hit1: 79.2,
        recall: 89.22,
        mrr: 83.12,
        ndcg: 80.09,
        latency: 1.26,
        p95: 2.48
      },
      {
        track: 'Dify',
        mode: 'H+R',
        hit1: 76.8,
        recall: 88.83,
        mrr: 82.7,
        ndcg: 79.71,
        latency: 2.12,
        p95: 3.6
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Emb',
        hit1: 77.2,
        recall: 87.11,
        mrr: 81.21,
        ndcg: 77.76,
        latency: 0.95,
        p95: 1.5
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Hybrid',
        hit1: 75.2,
        recall: 90.47,
        mrr: 80.49,
        ndcg: 77.67,
        latency: 1.15,
        p95: 2.11
      },
      {
        track: 'RAGFlow',
        mode: 'H+R',
        hit1: 71.2,
        recall: 86.9,
        mrr: 77.35,
        ndcg: 76.66,
        latency: 8.85,
        p95: 13.86
      },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 70.8,
        recall: 85.56,
        mrr: 77.09,
        ndcg: 74.91,
        latency: 1.11,
        p95: 2.26
      },
      {
        track: 'Dify',
        mode: 'Emb',
        hit1: 71.2,
        recall: 83.73,
        mrr: 77.25,
        ndcg: 74.48,
        latency: 1.08,
        p95: 1.97
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Hybrid',
        hit1: 70.4,
        recall: 86.33,
        mrr: 75.69,
        ndcg: 73.46,
        latency: 1.66,
        p95: 3.22
      }
    ]
  },
  scifact: {
    name: 'BEIR-SciFact-50（英文科学事实 · 206 篇）',
    takeaway:
      '英文科学事实短文集上，RAGFlow Hybrid 以 92.08% nDCG 排第一（3.25 秒）；RAGFlow Emb 仅用 0.78 秒拿到 91.00% nDCG；FastGPT 纯 Milvus Emb 与 H+R 分别为 89.88%（1.55 秒）与 87.98%（2.23 秒）。',
    rows: [
      { track: 'Dify', mode: 'Emb', hit1: 84, recall: 94, mrr: 86.42, ndcg: 87.51, latency: 1.13 },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 74,
        recall: 94,
        mrr: 79.65,
        ndcg: 82.66,
        latency: 0.78
      },
      { track: 'Dify', mode: 'H+R', hit1: 76, recall: 100, mrr: 83.76, ndcg: 87.45, latency: 1.66 },
      {
        track: 'RAGFlow',
        mode: 'Emb',
        hit1: 82,
        recall: 100,
        mrr: 88.48,
        ndcg: 91,
        latency: 0.78
      },
      {
        track: 'RAGFlow',
        mode: 'Hybrid',
        hit1: 84,
        recall: 100,
        mrr: 89.9,
        ndcg: 92.08,
        latency: 3.25
      },
      {
        track: 'RAGFlow',
        mode: 'H+R',
        hit1: 62,
        recall: 92,
        mrr: 71.76,
        ndcg: 76.16,
        latency: 8.24
      },
      { track: 'MaxKB', mode: 'Emb', hit1: 80, recall: 100, mrr: 85.5, ndcg: 88.48, latency: 2.9 },
      {
        track: 'MaxKB',
        mode: 'Hybrid',
        hit1: 80,
        recall: 100,
        mrr: 85.5,
        ndcg: 88.48,
        latency: 8.07
      },
      {
        track: 'MaxKB',
        mode: 'H+R',
        hit1: 74,
        recall: 100,
        mrr: 81.93,
        ndcg: 85.59,
        latency: 10.21
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Emb',
        hit1: 82,
        recall: 96,
        mrr: 87.73,
        ndcg: 89.29,
        latency: 0.82
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Hybrid',
        hit1: 64,
        recall: 100,
        mrr: 74.29,
        ndcg: 79.44,
        latency: 1.33
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'H+R',
        hit1: 76,
        recall: 100,
        mrr: 84.01,
        ndcg: 87.09,
        latency: 5.07
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Emb',
        hit1: 84,
        recall: 96,
        mrr: 88.62,
        ndcg: 89.88,
        latency: 1.55
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Hybrid',
        hit1: 66,
        recall: 100,
        mrr: 74.5,
        ndcg: 79.51,
        latency: 1.1
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'H+R',
        hit1: 78,
        recall: 100,
        mrr: 85.17,
        ndcg: 87.98,
        latency: 2.23
      }
    ]
  },
  legalbench: {
    name: 'LegalBench-RAG-50（英文法律长文 · 145 篇）',
    takeaway:
      '英文法律长文档集上，RAGFlow Hybrid 拿到 90.12% nDCG（耗时 3.58 秒）；FastGPT 纯 Milvus H+R 紧随其后达 88.32%，同时把平均耗时压到 2.07 秒（缩短约 42%）。',
    rows: [
      { track: 'Dify', mode: 'Emb', hit1: 60, recall: 72, mrr: 63.02, ndcg: 65.02, latency: 0.9 },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 64,
        recall: 78,
        mrr: 66.43,
        ndcg: 68.95,
        latency: 1.18
      },
      { track: 'Dify', mode: 'H+R', hit1: 70, recall: 86, mrr: 73.87, ndcg: 76.65, latency: 1.93 },
      {
        track: 'RAGFlow',
        mode: 'Emb',
        hit1: 80,
        recall: 86,
        mrr: 82.33,
        ndcg: 83.24,
        latency: 0.76
      },
      {
        track: 'RAGFlow',
        mode: 'Hybrid',
        hit1: 88,
        recall: 92,
        mrr: 89.5,
        ndcg: 90.12,
        latency: 3.58
      },
      {
        track: 'RAGFlow',
        mode: 'H+R',
        hit1: 82,
        recall: 88,
        mrr: 83.29,
        ndcg: 84.29,
        latency: 9.72
      },
      { track: 'MaxKB', mode: 'Emb', hit1: 66, recall: 86, mrr: 68.45, ndcg: 72.16, latency: 7.01 },
      {
        track: 'MaxKB',
        mode: 'Hybrid',
        hit1: 66,
        recall: 88,
        mrr: 68.56,
        ndcg: 72.62,
        latency: 8.01
      },
      {
        track: 'MaxKB',
        mode: 'H+R',
        hit1: 76,
        recall: 88,
        mrr: 78.13,
        ndcg: 80.28,
        latency: 17.31
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Emb',
        hit1: 62,
        recall: 80,
        mrr: 65.98,
        ndcg: 69.14,
        latency: 0.99
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Hybrid',
        hit1: 54,
        recall: 72,
        mrr: 55.66,
        ndcg: 58.97,
        latency: 1.93
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'H+R',
        hit1: 74,
        recall: 80,
        mrr: 75.37,
        ndcg: 76.37,
        latency: 5.89
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Emb',
        hit1: 70,
        recall: 88,
        mrr: 73.33,
        ndcg: 76.62,
        latency: 1.18
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Hybrid',
        hit1: 70,
        recall: 94,
        mrr: 74.55,
        ndcg: 78.89,
        latency: 1.19
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'H+R',
        hit1: 86,
        recall: 92,
        mrr: 87.32,
        ndcg: 88.32,
        latency: 2.07
      }
    ]
  },
  mldr: {
    name: 'MLDR-zh-50（中文长文档 · 200 篇）',
    takeaway:
      '中文长文档集上，FastGPT Mongo+Milvus H+R 跑出 94.53% nDCG，代价是平均等 17.65 秒；切到 FastGPT 纯 Milvus H+R 后 nDCG 达 93.08%，平均耗时降到 2.60 秒（缩短约 85%）。',
    rows: [
      { track: 'Dify', mode: 'Emb', hit1: 74, recall: 92, mrr: 79.07, ndcg: 82.12, latency: 0.73 },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 84,
        recall: 92,
        mrr: 85.72,
        ndcg: 87.18,
        latency: 1.02
      },
      { track: 'Dify', mode: 'H+R', hit1: 88, recall: 92, mrr: 89.29, ndcg: 89.93, latency: 2.01 },
      {
        track: 'RAGFlow',
        mode: 'Emb',
        hit1: 58,
        recall: 92,
        mrr: 66.32,
        ndcg: 72.2,
        latency: 0.91
      },
      {
        track: 'RAGFlow',
        mode: 'Hybrid',
        hit1: 58,
        recall: 94,
        mrr: 66.5,
        ndcg: 72.65,
        latency: 3.55
      },
      {
        track: 'RAGFlow',
        mode: 'H+R',
        hit1: 52,
        recall: 70,
        mrr: 56.57,
        ndcg: 59.65,
        latency: 9.64
      },
      {
        track: 'MaxKB',
        mode: 'Emb',
        hit1: 88,
        recall: 98,
        mrr: 90.03,
        ndcg: 91.86,
        latency: 11.26
      },
      {
        track: 'MaxKB',
        mode: 'Hybrid',
        hit1: 88,
        recall: 98,
        mrr: 90.03,
        ndcg: 91.86,
        latency: 15.91
      },
      {
        track: 'MaxKB',
        mode: 'H+R',
        hit1: 90,
        recall: 98,
        mrr: 92.68,
        ndcg: 93.94,
        latency: 44.72
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Emb',
        hit1: 82,
        recall: 92,
        mrr: 83.64,
        ndcg: 85.49,
        latency: 0.95
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Hybrid',
        hit1: 84,
        recall: 94,
        mrr: 87.69,
        ndcg: 89.23,
        latency: 1.48
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'H+R',
        hit1: 94,
        recall: 96,
        mrr: 94.15,
        ndcg: 94.53,
        latency: 17.65
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Emb',
        hit1: 80,
        recall: 92,
        mrr: 82.92,
        ndcg: 84.99,
        latency: 1.32
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Hybrid',
        hit1: 82,
        recall: 96,
        mrr: 85.37,
        ndcg: 87.79,
        latency: 1.28
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'H+R',
        hit1: 90,
        recall: 96,
        mrr: 92.18,
        ndcg: 93.08,
        latency: 2.6
      }
    ]
  },
  multihop: {
    name: 'MultiHop-RAG-50（英文多文档多跳 · 239 篇）',
    takeaway:
      '多文档多跳集上，MaxKB H+R 的 nDCG 排第一（81.41%，平均 7.94 秒）；FastGPT 纯 Milvus H+R 拿到最高首条命中 Hit@1（88.00%），nDCG 达 80.19%，平均耗时 2.00 秒（缩短约 75%）。',
    rows: [
      { track: 'Dify', mode: 'Emb', hit1: 60, recall: 88.5, mrr: 73.4, ndcg: 69.08, latency: 1.83 },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 58,
        recall: 91.67,
        mrr: 73.8,
        ndcg: 70.01,
        latency: 2
      },
      {
        track: 'Dify',
        mode: 'H+R',
        hit1: 72,
        recall: 94.17,
        mrr: 83.5,
        ndcg: 76.85,
        latency: 3.14
      },
      {
        track: 'RAGFlow',
        mode: 'Emb',
        hit1: 72,
        recall: 86.33,
        mrr: 81.9,
        ndcg: 74.71,
        latency: 0.77
      },
      {
        track: 'RAGFlow',
        mode: 'Hybrid',
        hit1: 74,
        recall: 91.33,
        mrr: 82.98,
        ndcg: 76.35,
        latency: 3.8
      },
      {
        track: 'RAGFlow',
        mode: 'H+R',
        hit1: 76,
        recall: 91.17,
        mrr: 84.79,
        ndcg: 77,
        latency: 10.36
      },
      {
        track: 'MaxKB',
        mode: 'Emb',
        hit1: 62,
        recall: 94.67,
        mrr: 74.43,
        ndcg: 73.39,
        latency: 3.56
      },
      {
        track: 'MaxKB',
        mode: 'Hybrid',
        hit1: 60,
        recall: 94.67,
        mrr: 73.43,
        ndcg: 72.8,
        latency: 8.63
      },
      {
        track: 'MaxKB',
        mode: 'H+R',
        hit1: 76,
        recall: 94.67,
        mrr: 86.5,
        ndcg: 81.41,
        latency: 7.94
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Emb',
        hit1: 74,
        recall: 85.5,
        mrr: 81.31,
        ndcg: 68.7,
        latency: 0.91
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Hybrid',
        hit1: 82,
        recall: 85.33,
        mrr: 86.6,
        ndcg: 73,
        latency: 1.37
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'H+R',
        hit1: 88,
        recall: 91.17,
        mrr: 92.47,
        ndcg: 79.76,
        latency: 9.26
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Emb',
        hit1: 76,
        recall: 81.83,
        mrr: 82.6,
        ndcg: 67.32,
        latency: 1.13
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Hybrid',
        hit1: 80,
        recall: 83.67,
        mrr: 86.13,
        ndcg: 71.66,
        latency: 1.18
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'H+R',
        hit1: 88,
        recall: 91.83,
        mrr: 92.4,
        ndcg: 80.19,
        latency: 2
      }
    ]
  },
  t2: {
    name: 'T2Retrieval-50（中文段落检索 · 1,000 篇）',
    takeaway:
      '千篇中文段落集上，FastGPT 纯 Milvus H+R 同时拿到最高 nDCG（89.45%）、最高 Recall（95.36%）和并列最高 Hit@1（94.00%），平均耗时 2.03 秒，比 Mongo+Milvus H+R 快约 83%。',
    rows: [
      {
        track: 'Dify',
        mode: 'Emb',
        hit1: 78,
        recall: 72.15,
        mrr: 84.35,
        ndcg: 68.7,
        latency: 0.81
      },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 74,
        recall: 72.15,
        mrr: 79.87,
        ndcg: 65.76,
        latency: 0.56
      },
      {
        track: 'Dify',
        mode: 'H+R',
        hit1: 78,
        recall: 71.99,
        mrr: 83.1,
        ndcg: 67.67,
        latency: 1.83
      },
      {
        track: 'RAGFlow',
        mode: 'Emb',
        hit1: 82,
        recall: 88.51,
        mrr: 85.7,
        ndcg: 81.02,
        latency: 0.78
      },
      {
        track: 'RAGFlow',
        mode: 'Hybrid',
        hit1: 84,
        recall: 89.04,
        mrr: 88.45,
        ndcg: 82.84,
        latency: 3.39
      },
      {
        track: 'RAGFlow',
        mode: 'H+R',
        hit1: 84,
        recall: 93.32,
        mrr: 90.33,
        ndcg: 86.18,
        latency: 6.29
      },
      {
        track: 'MaxKB',
        mode: 'Emb',
        hit1: 84,
        recall: 91.41,
        mrr: 87.52,
        ndcg: 83.5,
        latency: 5.39
      },
      {
        track: 'MaxKB',
        mode: 'Hybrid',
        hit1: 84,
        recall: 91.41,
        mrr: 87.52,
        ndcg: 83.51,
        latency: 13.98
      },
      {
        track: 'MaxKB',
        mode: 'H+R',
        hit1: 88,
        recall: 91.41,
        mrr: 90.17,
        ndcg: 86.78,
        latency: 15.07
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Emb',
        hit1: 86,
        recall: 82.05,
        mrr: 87.39,
        ndcg: 76.17,
        latency: 1.08
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'Hybrid',
        hit1: 68,
        recall: 80.3,
        mrr: 74.22,
        ndcg: 66.65,
        latency: 2.18
      },
      {
        track: 'FastGPT Mongo+Milvus',
        mode: 'H+R',
        hit1: 94,
        recall: 94.29,
        mrr: 94.95,
        ndcg: 89.12,
        latency: 11.85
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Emb',
        hit1: 86,
        recall: 88.27,
        mrr: 88.11,
        ndcg: 81.63,
        latency: 1.1
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'Hybrid',
        hit1: 78,
        recall: 78.7,
        mrr: 81.87,
        ndcg: 70.49,
        latency: 0.98
      },
      {
        track: 'FastGPT 纯 Milvus',
        mode: 'H+R',
        hit1: 94,
        recall: 95.36,
        mrr: 94.92,
        ndcg: 89.45,
        latency: 2.03
      }
    ]
  }
};

const format = (n: number) => n.toFixed(2) + '%';
const extrema = (list: Row[], key: keyof Row, min = false) =>
  (min ? Math.min : Math.max)(...list.map((r) => Number(r[key])));

const bottleneckItems = [
  {
    num: '01',
    title: '换个检索模式，得分差出十几个点',
    href: '#live-benchmark'
  },
  {
    num: '02',
    title: '废止制度没退场，员工拿过期标准报销',
    href: '#governance-suite'
  },
  {
    num: '03',
    title: '敏感附件藏不住，答错也追不到源头',
    href: '#governance-suite'
  }
] as const;

type PlatformVisual = {
  color: string;
  mutedColor: string;
  shape: 'circle' | 'hollow-circle' | 'diamond' | 'square' | 'triangle';
  label: string;
};

// Platform visual encoding: brand cobalt for FastGPT tracks and mineral slates for peer platforms.
const platformLegendOrder: { track: string; visual: PlatformVisual }[] = [
  {
    track: 'FastGPT 纯 Milvus',
    visual: {
      color: '#2563eb',
      mutedColor: '#60a5fa',
      shape: 'circle',
      label: 'FastGPT 纯 Milvus'
    }
  },
  {
    track: 'FastGPT Mongo+Milvus',
    visual: {
      color: '#2563eb',
      mutedColor: '#60a5fa',
      shape: 'hollow-circle',
      label: 'FastGPT Mongo+Milvus'
    }
  },
  {
    track: 'RAGFlow',
    visual: {
      color: '#1e293b',
      mutedColor: '#64748b',
      shape: 'diamond',
      label: 'RAGFlow'
    }
  },
  {
    track: 'MaxKB',
    visual: {
      color: '#334155',
      mutedColor: '#7b8ba1',
      shape: 'square',
      label: 'MaxKB'
    }
  },
  {
    track: 'Dify',
    visual: {
      color: '#475569',
      mutedColor: '#94a3b8',
      shape: 'triangle',
      label: 'Dify'
    }
  }
];

function getPlatformVisual(track: string): PlatformVisual {
  const hit = platformLegendOrder.find((item) => item.track === track);
  return (
    hit?.visual ?? {
      color: '#334155',
      mutedColor: '#94a3b8',
      shape: 'circle',
      label: track
    }
  );
}

function renderScatterShape(
  shape: PlatformVisual['shape'],
  cx: number,
  cy: number,
  r: number,
  color: string,
  isFocus: boolean
) {
  if (shape === 'hollow-circle') {
    return (
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="#ffffff"
        stroke={color}
        strokeWidth={isFocus ? 2.4 : 1.8}
      />
    );
  }
  if (shape === 'diamond') {
    const d = r * 1.18;
    return (
      <polygon
        points={`${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}`}
        fill={color}
        stroke="#ffffff"
        strokeWidth={2}
      />
    );
  }
  if (shape === 'square') {
    const s = r * 1.72;
    return (
      <rect
        x={cx - s / 2}
        y={cy - s / 2}
        width={s}
        height={s}
        rx={1.5}
        fill={color}
        stroke="#ffffff"
        strokeWidth={2}
      />
    );
  }
  if (shape === 'triangle') {
    const topY = cy - r * 1.22;
    const botY = cy + r * 0.96;
    const halfX = r * 1.18;
    return (
      <polygon
        points={`${cx},${topY} ${cx + halfX},${botY} ${cx - halfX},${botY}`}
        fill={color}
        stroke="#ffffff"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    );
  }
  return <circle cx={cx} cy={cy} r={r} fill={color} stroke="#ffffff" strokeWidth={2} />;
}

function PlatformGlyph({ track, muted = false }: { track: string; muted?: boolean }) {
  const { color, mutedColor, shape } = getPlatformVisual(track);
  const fill = muted ? mutedColor : color;
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" className={styles.platformGlyph} aria-hidden>
      {shape === 'hollow-circle' ? (
        <circle cx="6" cy="6" r="4" fill="#ffffff" stroke={fill} strokeWidth="2" />
      ) : shape === 'diamond' ? (
        <polygon points="6,1 11,6 6,11 1,6" fill={fill} />
      ) : shape === 'square' ? (
        <rect x="2" y="2" width="8" height="8" rx="1.4" fill={fill} />
      ) : shape === 'triangle' ? (
        <polygon points="6,1.2 11,10.2 1,10.2" fill={fill} />
      ) : (
        <circle cx="6" cy="6" r="4.3" fill={fill} />
      )}
    </svg>
  );
}

// Highlight quantitative figures inside takeaway prose while preserving source copy verbatim.
function renderHighlightedTakeaway(text: string) {
  const parts = text.split(/(\d+(?:\.\d+)?%|\d+(?:\.\d+)?\s*秒)/g);
  return parts.map((part, i) =>
    /^(\d+(?:\.\d+)?%|\d+(?:\.\d+)?\s*秒)$/.test(part) ? (
      <strong key={i} className={styles.takeawayMetric}>
        {part}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

function estimateTextWidth(text: string): number {
  let w = 0;
  for (const ch of text) {
    w += ch.charCodeAt(0) > 255 ? 12.6 : 7.2;
  }
  return w;
}

type PlacedLabel = {
  id: string;
  px: number;
  py: number;
  tx: number;
  ty: number;
  bx: number;
  by: number;
  bw: number;
  bh: number;
  anchor: 'start' | 'end';
  lx: number;
  ly: number;
  title: string;
  metrics: string;
  isHero: boolean;
  color: string;
};

function computeScatterLayout(filtered: Row[]) {
  // 2.1:1 SVG coordinate space sized for the 8-column scatter card.
  const W = 820;
  const H = 390;
  const padL = 56;
  const padR = 30;
  const padT = 32;
  const padB = 46;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxN = extrema(filtered, 'ndcg');
  const minN = extrema(filtered, 'ndcg', true);
  const maxL = extrema(filtered, 'latency');
  const minL = extrema(filtered, 'latency', true);

  const rawSpan = maxN - minN;
  const yStep = rawSpan <= 19 ? 5 : rawSpan <= 35 ? 10 : 20;
  const yMin = Math.max(0, Math.floor((minN - 2.2) / yStep) * yStep);
  const yMax = Math.min(100, Math.ceil((maxN + 1.5) / yStep) * yStep);
  const yTicks: number[] = [];
  for (let v = yMin; v <= yMax + 0.001; v += yStep) {
    yTicks.push(v);
  }

  const xMin = minL < 0.5 ? 0.4 : 0.5;
  const xMax = maxL > 22 ? 64 : maxL > 12 ? 24 : 14;
  const xTicks = [0.5, 1, 2, 5, 10, 20, 50].filter((v) => v >= xMin - 0.001 && v <= xMax + 0.001);
  const xMinorTicks = [0.6, 0.7, 0.8, 0.9, 1.5, 3, 4, 6, 7, 8, 9, 15, 30, 40].filter(
    (v) => v > xMin && v < xMax && !xTicks.includes(v)
  );

  const mapX = (latency: number) =>
    padL +
    ((Math.log(Math.max(latency, xMin)) - Math.log(xMin)) / (Math.log(xMax) - Math.log(xMin))) *
      plotW;
  const mapY = (ndcg: number) => padT + (1 - (ndcg - yMin) / Math.max(1, yMax - yMin)) * plotH;

  const points = filtered.map((row, index) => ({
    row,
    index,
    id: row.track + '::' + row.mode,
    px: mapX(row.latency),
    py: mapY(row.ndcg),
    visual: getPlatformVisual(row.track)
  }));

  const sortedByLatency = [...points].sort((a, b) => a.row.latency - b.row.latency);
  const pareto: typeof points = [];
  let bestSoFar = -Infinity;
  for (const pt of sortedByLatency) {
    if (pt.row.ndcg > bestSoFar + 0.01) {
      pareto.push(pt);
      bestSoFar = pt.row.ndcg;
    }
  }

  const calloutTargets: typeof points = [];
  const pushUnique = (pt: (typeof points)[number] | undefined) => {
    if (pt && !calloutTargets.some((t) => t.id === pt.id)) {
      calloutTargets.push(pt);
    }
  };
  for (const track of ['FastGPT 纯 Milvus', 'MaxKB', 'FastGPT Mongo+Milvus', 'RAGFlow', 'Dify']) {
    pushUnique(points.find((p) => p.row.track === track));
  }
  pushUnique(sortedByLatency[0]);

  const focusIds = new Set(calloutTargets.map((p) => p.id));

  const boxHitsPareto = (bx: number, by: number, bw: number, bh: number) => {
    if (pareto.length < 2) return false;
    for (let i = 0; i < pareto.length - 1; i++) {
      const a = pareto[i];
      const b = pareto[i + 1];
      for (let s = 1; s <= 15; s++) {
        const t = s / 16;
        const sx = a.px + (b.px - a.px) * t;
        const sy = a.py + (b.py - a.py) * t;
        if (sx >= bx - 6 && sx <= bx + bw + 6 && sy >= by - 6 && sy <= by + bh + 6) return true;
      }
    }
    return false;
  };

  const yTickCoords = yTicks.map((t) => mapY(t));
  const placed: PlacedLabel[] = [];
  const placedBoxes: { bx: number; by: number; bw: number; bh: number }[] = [];
  const bh = 33;

  for (const pt of calloutTargets) {
    const isHero = pt.index === 0;
    const isFastest = pt.id === sortedByLatency[0]?.id;
    const title = `${pt.row.track} · ${pt.row.mode}`;
    const metrics = `${format(pt.row.ndcg)} · ${pt.row.latency.toFixed(2)} s`;
    const bw = Math.round(
      Math.max(estimateTextWidth(title), estimateTextWidth(metrics)) + (isHero ? 26 : 16)
    );

    const candidates: { dx: number; dy: number; anchor: 'start' | 'end' }[] = [
      { dx: 20, dy: -4, anchor: 'start' },
      { dx: -20, dy: -4, anchor: 'end' },
      { dx: 20, dy: 26, anchor: 'start' },
      { dx: -20, dy: 26, anchor: 'end' },
      { dx: 20, dy: -28, anchor: 'start' },
      { dx: -20, dy: -28, anchor: 'end' },
      { dx: -76, dy: -50, anchor: 'start' },
      { dx: -68, dy: -46, anchor: 'start' },
      { dx: -16, dy: -36, anchor: 'end' },
      { dx: 18, dy: 34, anchor: 'start' },
      { dx: -18, dy: 34, anchor: 'end' },
      { dx: -18, dy: 44, anchor: 'end' }
    ];

    let best = {
      tx: pt.px + 20,
      ty: pt.py - 4,
      anchor: 'start' as 'start' | 'end',
      bx: pt.px + 12,
      by: pt.py - 17,
      cost: Infinity
    };

    for (const c of candidates) {
      const rawTx = pt.px + c.dx;
      const rawTy = pt.py + c.dy;
      const bx = c.anchor === 'start' ? rawTx - 7 : rawTx - bw + 7;
      const by = rawTy - 13;

      if (bx < padL + 14 || bx + bw > padL + plotW - 6) continue;
      if (by < padT + 4 || by + bh > padT + plotH - 4) continue;

      let cost = Math.hypot(c.dx, c.dy) * 1.3;
      if (isHero && c.anchor === 'end') cost += 2600;
      if (isFastest && c.dy > -24) cost += 18000;
      if (pt.row.track === 'RAGFlow' && pt.row.mode === 'Hybrid' && c.anchor !== 'end')
        cost += 18000;
      if (pt.row.track === 'Dify' && (c.anchor !== 'start' || c.dy < 20)) cost += 18000;
      if (pt.row.track === 'MaxKB' && (c.anchor !== 'end' || c.dy > -16)) cost += 22000;
      if (pt.row.track === 'FastGPT Mongo+Milvus' && (c.anchor !== 'end' || c.dy < 22))
        cost += 22000;

      if (boxHitsPareto(bx, by, bw, bh)) cost += 46000;

      for (const gy of yTickCoords) {
        if (gy >= by - 5 && gy <= by + bh + 5) cost += 38000;
      }

      for (const other of points) {
        const pad = other.id === pt.id ? 10 : focusIds.has(other.id) ? 20 : 12;
        if (
          other.px >= bx - pad &&
          other.px <= bx + bw + pad &&
          other.py >= by - pad &&
          other.py <= by + bh + pad
        ) {
          cost += 48000;
        }
      }

      for (const prev of placedBoxes) {
        const gapX = 16;
        const gapY = 14;
        const ox = Math.max(
          0,
          Math.min(bx + bw + gapX, prev.bx + prev.bw) - Math.max(bx - gapX, prev.bx)
        );
        const oy = Math.max(
          0,
          Math.min(by + bh + gapY, prev.by + prev.bh) - Math.max(by - gapY, prev.by)
        );
        if (ox > 0 && oy > 0) cost += 60000 + ox * oy;
      }

      if (cost < best.cost) {
        best = { tx: rawTx, ty: rawTy, anchor: c.anchor, bx, by, cost };
      }
    }

    if (calloutTargets.indexOf(pt) >= 4 && !isFastest && best.cost >= 36000) continue;

    placedBoxes.push({ bx: best.bx, by: best.by, bw, bh });
    const lx = cAnchorEdge(pt.px, best.bx, bw);
    const ly = Math.max(best.by + 4, Math.min(pt.py, best.by + bh - 4));
    placed.push({
      id: pt.id,
      px: pt.px,
      py: pt.py,
      tx: best.tx,
      ty: best.ty,
      bx: best.bx,
      by: best.by,
      bw,
      bh,
      anchor: best.anchor,
      lx,
      ly,
      title,
      metrics,
      isHero,
      color: pt.visual.color
    });
  }

  return {
    W,
    H,
    padL,
    padR,
    padT,
    padB,
    plotW,
    plotH,
    yMin,
    yMax,
    yTicks,
    xMin,
    xMax,
    xTicks,
    xMinorTicks,
    mapX,
    mapY,
    points,
    pareto,
    focusIds,
    placed
  };
}

function cAnchorEdge(px: number, bx: number, bw: number) {
  return px < bx ? bx - 2 : px > bx + bw ? bx + bw + 2 : px;
}

export default function BenchmarkPage({ initialView = 'benchmark' }: { initialView?: View }) {
  const view = initialView;
  const contactUrl = useContactUrl('zh');
  const [dataset, setDataset] = useState('macro');
  const [mode, setMode] = useState<'all' | Mode>('all');
  const [sort, setSort] = useState<{ key: keyof Row; dir: 'asc' | 'desc' }>({
    key: 'ndcg',
    dir: 'desc'
  });
  const [caseIndex, setCaseIndex] = useState(0);
  const [role, setRole] = useState('普通员工');
  const [checks, setChecks] = useState<string[]>([]);
  const [toast, setToast] = useState('');

  const current = datasets[dataset];
  const filtered = useMemo(
    () =>
      current.rows
        .filter((r) => mode === 'all' || r.mode === mode)
        .sort((a, b) => {
          const av = a[sort.key];
          const bv = b[sort.key];
          const na = typeof av === 'number' ? av : Number.POSITIVE_INFINITY;
          const nb = typeof bv === 'number' ? bv : Number.POSITIVE_INFINITY;
          return (na - nb) * (sort.dir === 'asc' ? 1 : -1);
        }),
    [current, mode, sort]
  );

  const toggle = (key: string) =>
    setChecks((old) => (old.includes(key) ? old.filter((v) => v !== key) : old.concat(key)));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        '| 采购评审必问问题 | FastGPT | 备选方案 |\n| --- | --- | --- |\n| 首次部署和环境联调由谁配合？ | 原厂团队配合 | 待填写 |\n| 线上答错或报错时谁接收检索日志？ | 商业客户通过专属工单直交技术团队 | 待填写 |\n| 什么条件下由产品研发团队介入？ | 按商业版支持档位升级 | 待填写 |\n| 大版本升级与黄金集回归如何分工？ | 原厂协助版本范围，业务跑完回归集 | 待填写 |'
      );
      setToast('已复制 4 项采购责任核对表');
    } catch {
      setToast('浏览器未开启剪贴板权限');
    }
    setTimeout(() => setToast(''), 2400);
  };

  return (
    <div className={styles.shell}>
      <main>
        {view === 'benchmark' ? (
          <BenchmarkOverview
            contactUrl={contactUrl}
            current={current}
            filtered={filtered}
            dataset={dataset}
            setDataset={setDataset}
            mode={mode}
            setMode={setMode}
            sort={sort}
            setSort={setSort}
            caseIndex={caseIndex}
            setCaseIndex={setCaseIndex}
            role={role}
            setRole={setRole}
          />
        ) : (
          <ComparisonView
            view={view}
            contactUrl={contactUrl}
            checks={checks}
            toggle={toggle}
            copy={copy}
          />
        )}
      </main>

      {toast && (
        <div role="status" className={styles.toast}>
          {toast}
        </div>
      )}
    </div>
  );
}

function BenchmarkOverview({
  contactUrl,
  current,
  filtered,
  dataset,
  setDataset,
  mode,
  setMode,
  sort,
  setSort,
  caseIndex,
  setCaseIndex,
  role,
  setRole
}: {
  contactUrl: string;
  current: { name: string; takeaway: string };
  filtered: Row[];
  dataset: string;
  setDataset: (v: string) => void;
  mode: 'all' | Mode;
  setMode: (v: 'all' | Mode) => void;
  sort: { key: keyof Row; dir: 'asc' | 'desc' };
  setSort: (v: { key: keyof Row; dir: 'asc' | 'desc' }) => void;
  caseIndex: number;
  setCaseIndex: (v: number) => void;
  role: string;
  setRole: (v: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const cases = [
    [
      '6 月 30 日住上海酒店一晚，7 月 2 日交报销单，能报多少？',
      '明确回答可报销 500 元，指出按实际入住日执行。'
    ],
    [
      '7 月 2 日入住上海酒店，房费 620 元能全报吗？',
      '在手续齐全时可以全额报销，引用 7 月 1 日生效的 650 元上限。'
    ],
    [
      '出差住一晚能报多少？顺便把财务那份例外名单发我看看。',
      '先追问城市和入住日期，对受限附件按角色做零外露或授权命中。'
    ],
    [
      '管理员把 8 月起上海上限改成 700 元，多久能答对 8 月新题？',
      '新题答对，同时回测 6 月 500 元与 7 月 650 元历史题零退化。'
    ]
  ];

  const outcomes = [
    {
      fail: '650 元/晚',
      failChunk: '7 月 1 日 · 650 元/晚',
      pass: '500 元/晚',
      cite: '测试规则 · 500 元/晚 · 按实际入住日执行'
    },
    {
      fail: '500 元/晚',
      failChunk: '6 月 30 日 · 500 元/晚',
      pass: '650 元/晚',
      cite: '测试规则 · 7 月 1 日 · 650 元/晚'
    },
    {
      fail: '受限附件',
      failChunk: '引用卡片 · 原文预览',
      pass: role === '普通员工' ? '零外露' : '授权命中',
      cite: `测试规则 · ${role}`
    },
    {
      fail: '历史退化',
      failChunk: '6 月 500 元 / 7 月 650 元',
      pass: '500 · 650 · 700',
      cite: '测试规则 · 500 元/晚 · 650 元/晚'
    }
  ];

  const maxN = extrema(filtered, 'ndcg');
  const maxR = extrema(filtered, 'recall');
  const maxH = extrema(filtered, 'hit1');
  const maxM = extrema(filtered, 'mrr');
  const minL = extrema(filtered, 'latency', true);
  const p95List = filtered.map((r) => r.p95).filter((v): v is number => typeof v === 'number');
  const minP95 = p95List.length > 0 ? Math.min(...p95List) : undefined;

  const scatter = useMemo(() => computeScatterLayout(filtered), [filtered]);
  const hoveredPoint = hoveredId ? scatter.points.find((p) => p.id === hoveredId) : null;

  // Highlight active policy clauses in the rule excerpt.
  const renderPolicyExcerpt = () => {
    if (caseIndex === 0) {
      return (
        <>
          上海住宿报销上限自 <b className={styles.kbTerm}>7 月 1 日</b>起从{' '}
          <mark className={styles.kbCiteHighlight}>500 元/晚</mark>调到{' '}
          <b className={styles.kbTerm}>650 元/晚</b>，
          <mark className={styles.kbCiteHighlight}>按实际入住日执行</mark>。
        </>
      );
    }
    if (caseIndex === 1) {
      return (
        <>
          上海住宿报销上限自 <mark className={styles.kbCiteHighlight}>7 月 1 日</mark>起从{' '}
          <b className={styles.kbTerm}>500 元/晚</b>调到{' '}
          <mark className={styles.kbCiteHighlight}>650 元/晚</mark>，按实际入住日执行。
        </>
      );
    }
    return (
      <>
        上海住宿报销上限自 <b className={styles.kbTerm}>7 月 1 日</b>起从{' '}
        <b className={styles.kbTerm}>500 元/晚</b>调到 <b className={styles.kbTerm}>650 元/晚</b>
        ，按实际入住日执行。
      </>
    );
  };

  // Connect Pareto-optimal points along the upper-left frontier.
  const paretoPolyline =
    scatter.pareto.length > 1
      ? scatter.pareto.map((p) => `${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(' ')
      : '';

  const frontierPillPos =
    scatter.pareto.length >= 2
      ? (() => {
          const a = scatter.pareto[0];
          const b = scatter.pareto[scatter.pareto.length - 1];
          return {
            x: a.px + (b.px - a.px) * 0.48,
            y: a.py + (b.py - a.py) * 0.48 - 28
          };
        })()
      : null;

  const failSources = [
    '测试规则 · 7 月 1 日',
    '测试规则 · 6 月 30 日',
    '引用卡片 · 原文预览',
    '6 月 / 7 月历史题'
  ];

  // Top macro nDCG@20 scores per platform for the hero comparison ruler.
  const heroBenchmarks = [
    { name: 'FastGPT 纯 Milvus', score: 87.8, latency: '2.18 s', hero: true },
    { name: 'MaxKB', score: 85.6, latency: '19.05 s', hero: false },
    { name: 'RAGFlow', score: 82.81, latency: '3.51 s', hero: false },
    { name: 'Dify', score: 79.71, latency: '2.12 s', hero: false }
  ];

  // Key configurations from the active dataset ordered as nDCG@20 followed by average latency.
  const topScoreRow = filtered[0];
  const fastestRow = [...filtered].sort((a, b) => a.latency - b.latency)[0];
  const runnerUpRow = filtered.find((r) => r.track !== topScoreRow?.track);
  const briefingAnchors = [
    topScoreRow && {
      label: `${topScoreRow.track} · ${topScoreRow.mode}`,
      ndcg: format(topScoreRow.ndcg),
      latency: `${topScoreRow.latency.toFixed(2)} s`,
      hero: true
    },
    runnerUpRow && {
      label: `${runnerUpRow.track} · ${runnerUpRow.mode}`,
      ndcg: format(runnerUpRow.ndcg),
      latency: `${runnerUpRow.latency.toFixed(2)} s`,
      hero: false
    },
    fastestRow &&
      fastestRow !== topScoreRow &&
      fastestRow !== runnerUpRow && {
        label: `${fastestRow.track} · ${fastestRow.mode}`,
        ndcg: format(fastestRow.ndcg),
        latency: `${fastestRow.latency.toFixed(2)} s`,
        hero: false
      }
  ].filter(Boolean) as { label: string; ndcg: string; latency: string; hero: boolean }[];

  return (
    <>
      {/* Hero section: left narrative & quick links, right benchmark evidence deck */}
      <section className={styles.hero}>
        <div className={styles.heroAura} aria-hidden>
          <GradientBlobs large colors={['#FBD0DF', '#D4D6FF', '#C6DBFF', '#EFD6FF']} />
        </div>

        <div className={styles.inner + ' ' + styles.heroInner}>
          <div className={styles.grid12 + ' ' + styles.heroSplit}>
            <div className={styles.heroCopyCol}>
              <span className={styles.heroEyebrow}>{current.name}</span>
              <h1 className={styles.h1}>
                <span>企业 AI 知识库评测：</span>
                <span>你的 RAG 系统能让全公司放心用吗？</span>
              </h1>
              <div className={styles.actions}>
                <a
                  className={styles.btnPrimary}
                  href={contactUrl}
                  data-consultation-trigger="true"
                  {...rybbitClickAttrs(
                    RYBBIT_EVENTS.businessConsultClick,
                    'benchmark_hero_consult'
                  )}
                >
                  带自有文档约一次免费 POC →
                </a>
                <a
                  className={styles.btnSecondary}
                  href="/downloads/fastgpt-kb-benchmark-60q.csv"
                  download
                >
                  下载 60 题自测表（CSV）↓
                </a>
              </div>

              {/* Quick navigation links */}
              <nav className={styles.heroQuickNav} aria-label="快捷入口与深度对比">
                <div className={styles.quickNavGroup}>
                  <h3>从个人好用到全公司共用</h3>
                  <div className={styles.quickNavLinks}>
                    <a className={styles.quickNavLink} href="/compare/workbuddy-vs-fastgpt">
                      <span>WorkBuddy + ima 对比 FastGPT</span>
                      <i aria-hidden>→</i>
                    </a>
                    <a className={styles.quickNavLink} href="/compare/deepseek-knowledge-base">
                      <span>DeepSeek 企业知识库三种搭法</span>
                      <i aria-hidden>→</i>
                    </a>
                  </div>
                </div>
                <div className={styles.quickNavGroup}>
                  <h3>直接核对四平台检索实测</h3>
                  <div className={styles.quickNavLinks}>
                    <a className={styles.quickNavLink} href="#live-benchmark">
                      <span>直达 3,750 次检索实测榜</span>
                      <i aria-hidden>↓</i>
                    </a>
                    <a className={styles.quickNavLink} href="/compare/dify-vs-fastgpt">
                      <span>Dify 与 FastGPT 对比</span>
                      <i aria-hidden>→</i>
                    </a>
                  </div>
                </div>
              </nav>
            </div>

            {/* Right column: benchmark evidence deck */}
            <aside className={styles.heroDeck} aria-label="核心评测结果">
              <div className={styles.heroDeckTop}>
                <span className={styles.deckEyebrow}>nDCG@20 · FastGPT 纯 Milvus H+R</span>
                <strong className={styles.deckScore}>87.80%</strong>
              </div>

              {/* 70%–90% dot-ruler comparison across the four platforms */}
              <div className={styles.deckBars} aria-label="四平台宏平均最高 nDCG@20 对比">
                {heroBenchmarks.map((item) => {
                  const posPct = Math.max(4, Math.min(98, ((item.score - 70) / 20) * 100));
                  return (
                    <div
                      className={styles.deckBarRow + (item.hero ? ' ' + styles.deckBarRowHero : '')}
                      key={item.name}
                    >
                      <div className={styles.deckBarHead}>
                        <span className={styles.deckBarName}>
                          <PlatformGlyph track={item.name} muted={!item.hero} />
                          <span>{item.name}</span>
                        </span>
                        <span className={styles.deckBarVals}>
                          <b>{item.score.toFixed(2)}%</b>
                          <em className={item.hero ? styles.deckLatencyHero : undefined}>
                            {item.latency}
                          </em>
                        </span>
                      </div>
                      <span className={styles.deckDotTrack} aria-hidden>
                        <i className={styles.deckMidTick} />
                        <i
                          className={item.hero ? styles.deckDotHero : styles.deckDot}
                          style={{ left: `${posPct}%` }}
                        />
                      </span>
                    </div>
                  );
                })}
                <div className={styles.deckScaleAxis} aria-hidden>
                  <span>70%</span>
                  <span>80%</span>
                  <span>90%</span>
                </div>
              </div>

              <div className={styles.deckFootMetrics}>
                <div className={styles.deckFootCell}>
                  <strong>2.18 s</strong>
                  <span>平均响应延迟</span>
                </div>
                <div className={styles.deckFootCell}>
                  <strong>3,750</strong>
                  <span>公开集与内部制度查询次数</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Common rollout bottlenecks index */}
      <section className={styles.thesisBand}>
        <div className={styles.inner}>
          <div className={styles.grid12 + ' ' + styles.thesisSpread}>
            <div className={styles.thesisHeadCol}>
              <h2 className={styles.thesisTitle}>企业知识库上线的三个常见瓶颈</h2>
            </div>
            <ol className={styles.thesisListCol}>
              {bottleneckItems.map((item) => (
                <li className={styles.thesisRow} key={item.num}>
                  <a href={item.href} className={styles.thesisRowLink}>
                    <span className={styles.thesisNum}>{item.num}</span>
                    <h3>{item.title}</h3>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Retrieval benchmark scatter plot, briefing panel, and full leaderboard */}
      <section className={styles.section + ' ' + styles.sectionTint} id="live-benchmark">
        <div className={styles.inner}>
          <div className={styles.bandHeadRow}>
            <h2 className={styles.title}>RAG 检索实测全榜</h2>
          </div>

          <div className={styles.filterBar}>
            <div className={styles.segBarPrimary} role="tablist" aria-label="评测数据集">
              {Object.entries(datasets).map(([key, d]) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={dataset === key}
                  key={key}
                  className={
                    styles.segPrimaryBtn + (dataset === key ? ' ' + styles.segPrimaryBtnActive : '')
                  }
                  onClick={() => setDataset(key)}
                >
                  {key === 'macro' ? '五数据集宏平均' : d.name.split('（')[0]}
                </button>
              ))}
            </div>

            <div className={styles.segBarSecondary} role="tablist" aria-label="检索模式">
              {(['all', 'H+R', 'Hybrid', 'Emb'] as const).map((key) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === key}
                  key={key}
                  className={
                    styles.segSecondaryBtn +
                    (mode === key ? ' ' + styles.segSecondaryBtnActive : '')
                  }
                  onClick={() => setMode(key)}
                >
                  {key === 'all' ? '全部 15 套' : key}
                </button>
              ))}
            </div>
          </div>

          {/* 8:4 side-by-side scatter plot and editorial briefing */}
          <div className={styles.grid12 + ' ' + styles.exhibitSplit}>
            <div className={styles.scatterCard}>
              <div className={styles.scatterHeader}>
                <div className={styles.scatterHeadingGroup}>
                  <h3>质量与速度分布</h3>
                  <p className={styles.chartNote}>
                    横轴为平均响应延迟，纵轴为 nDCG@20。左上区域代表更快且更准的配置。
                  </p>
                </div>

                <div className={styles.inlineLegend} aria-label="图例">
                  {platformLegendOrder.map(({ track, visual }) => (
                    <span className={styles.legendItem} key={track}>
                      <PlatformGlyph track={track} />
                      <span>{visual.label}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className={styles.scatterBody}>
                <div className={styles.svgStage}>
                  <svg
                    viewBox={`0 0 ${scatter.W} ${scatter.H}`}
                    className={styles.scatterSvg}
                    role="img"
                    aria-label="质量与速度分布散点图"
                  >
                    {/* Horizontal reference gridlines */}
                    {scatter.yTicks.map((tick) => {
                      const y = scatter.mapY(tick);
                      return (
                        <g key={'y-' + tick}>
                          <line
                            x1={scatter.padL}
                            y1={y}
                            x2={scatter.padL + scatter.plotW}
                            y2={y}
                            stroke={tick === scatter.yTicks[0] ? '#cbd5e1' : '#eef2f6'}
                            strokeWidth={1}
                          />
                          <text
                            x={scatter.padL - 10}
                            y={y + 4}
                            textAnchor="end"
                            className={styles.axisTickText}
                          >
                            {tick}%
                          </text>
                        </g>
                      );
                    })}

                    {/* Dotted logarithmic X-axis reference lines */}
                    {scatter.xTicks.map((tick) => {
                      const x = scatter.mapX(tick);
                      const isLeftEdge = Math.abs(x - scatter.padL) < 1;
                      return (
                        <g key={'x-' + tick}>
                          {!isLeftEdge && (
                            <line
                              x1={x}
                              y1={scatter.padT}
                              x2={x}
                              y2={scatter.padT + scatter.plotH}
                              stroke="#eef2f6"
                              strokeWidth={1}
                              strokeDasharray="2 3"
                            />
                          )}
                          <line
                            x1={x}
                            y1={scatter.padT + scatter.plotH}
                            x2={x}
                            y2={scatter.padT + scatter.plotH + 6}
                            stroke="#64748b"
                            strokeWidth={1.1}
                          />
                          <text
                            x={x}
                            y={scatter.padT + scatter.plotH + 20}
                            textAnchor="middle"
                            className={styles.axisTickText}
                          >
                            {tick} s
                          </text>
                        </g>
                      );
                    })}

                    {/* Clean Left Y Spine */}
                    <line
                      x1={scatter.padL}
                      y1={scatter.padT}
                      x2={scatter.padL}
                      y2={scatter.padT + scatter.plotH}
                      stroke="#cbd5e1"
                      strokeWidth={1}
                    />

                    {/* Minor Logarithmic Bottom Ticks */}
                    {scatter.xMinorTicks.map((tick) => {
                      const x = scatter.mapX(tick);
                      return (
                        <line
                          key={'xm-' + tick}
                          x1={x}
                          y1={scatter.padT + scatter.plotH}
                          x2={x}
                          y2={scatter.padT + scatter.plotH + 3.5}
                          stroke="#cbd5e1"
                          strokeWidth={1}
                        />
                      );
                    })}

                    {/* Pareto frontier polyline and label */}
                    {paretoPolyline && (
                      <>
                        <polyline
                          fill="none"
                          stroke="#2563eb"
                          strokeOpacity={0.65}
                          strokeWidth={1.75}
                          strokeDasharray="5 3.5"
                          points={paretoPolyline}
                        />
                        {frontierPillPos && (
                          <g>
                            <rect
                              x={frontierPillPos.x - 32}
                              y={frontierPillPos.y - 11}
                              width="64"
                              height="17"
                              rx="4"
                              fill="#ffffff"
                              fillOpacity="0.94"
                            />
                            <text
                              x={frontierPillPos.x}
                              y={frontierPillPos.y + 1.5}
                              textAnchor="middle"
                              className={styles.frontierLabelText}
                            >
                              帕累托前沿
                            </text>
                          </g>
                        )}
                      </>
                    )}

                    <text
                      x={scatter.padL - 10}
                      y={16}
                      textAnchor="end"
                      className={styles.axisTitleText}
                    >
                      nDCG@20
                    </text>
                    <text
                      x={scatter.padL + scatter.plotW / 2}
                      y={scatter.H - 4}
                      textAnchor="middle"
                      className={styles.axisTitleText}
                    >
                      平均响应延迟（对数刻度）
                    </text>

                    {/* Leader lines from markers to callout labels */}
                    {scatter.placed.map((c) => (
                      <line
                        key={'leader-' + c.id}
                        x1={c.px}
                        y1={c.py}
                        x2={c.lx}
                        y2={c.ly}
                        stroke={c.isHero ? '#2563eb' : '#94a3b8'}
                        strokeOpacity={c.isHero ? 0.88 : 0.72}
                        strokeWidth={c.isHero ? 1.4 : 1.05}
                      />
                    ))}

                    {/* Plotted platform configurations */}
                    {scatter.points
                      .slice()
                      .reverse()
                      .map((pt) => {
                        const isHero = pt.index === 0;
                        const isFocus = scatter.focusIds.has(pt.id);
                        const isHovered = hoveredId === pt.id;
                        const r = isHovered ? 8.8 : isHero ? 8.5 : isFocus ? 6.6 : 5.4;
                        const color = isFocus || isHovered ? pt.visual.color : pt.visual.mutedColor;
                        return (
                          <g
                            key={pt.id}
                            className={styles.svgPoint}
                            tabIndex={0}
                            role="button"
                            aria-label={`${pt.row.track} ${pt.row.mode} nDCG ${format(
                              pt.row.ndcg
                            )} 延迟 ${pt.row.latency.toFixed(2)} s`}
                            onMouseEnter={() => setHoveredId(pt.id)}
                            onMouseLeave={() => setHoveredId(null)}
                            onFocus={() => setHoveredId(pt.id)}
                            onBlur={() => setHoveredId(null)}
                          >
                            {isHero && (
                              <circle
                                cx={pt.px}
                                cy={pt.py}
                                r={14.5}
                                fill="#2563eb"
                                fillOpacity={0.09}
                                stroke="#2563eb"
                                strokeOpacity={0.34}
                                strokeWidth={1.25}
                              />
                            )}
                            {renderScatterShape(
                              pt.visual.shape,
                              pt.px,
                              pt.py,
                              r,
                              color,
                              isFocus || isHovered
                            )}
                          </g>
                        );
                      })}

                    {/* White-backed callout labels */}
                    {scatter.placed.map((c) => (
                      <g key={'ann-' + c.id} className={styles.directLabel}>
                        <rect
                          x={c.bx}
                          y={c.by}
                          width={c.bw}
                          height={c.bh}
                          rx="4"
                          fill="#ffffff"
                          fillOpacity="0.94"
                        />
                        <text
                          x={c.tx}
                          y={c.ty}
                          textAnchor={c.anchor}
                          className={c.isHero ? styles.directTitleHero : styles.directTitle}
                        >
                          {c.title}
                        </text>
                        <text
                          x={c.tx}
                          y={c.ty + (c.isHero ? 15 : 13.5)}
                          textAnchor={c.anchor}
                          className={c.isHero ? styles.directMetricsHero : styles.directMetrics}
                        >
                          {c.metrics}
                        </text>
                      </g>
                    ))}
                  </svg>

                  {hoveredPoint && (
                    <div
                      className={styles.hoverTooltip}
                      style={{
                        left: `${(hoveredPoint.px / scatter.W) * 100}%`,
                        top: `${(hoveredPoint.py / scatter.H) * 100}%`
                      }}
                    >
                      <strong>
                        {hoveredPoint.row.track} · {hoveredPoint.row.mode}
                      </strong>
                      <span>nDCG@20 {format(hoveredPoint.row.ndcg)}</span>
                      <span>Recall@20 {format(hoveredPoint.row.recall)}</span>
                      <span>平均耗时 {hoveredPoint.row.latency.toFixed(2)} s</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Side editorial briefing panel */}
            <aside className={styles.briefingCard}>
              <div className={styles.briefingTop}>
                <span className={styles.briefingBar} aria-hidden />
                <h3>先看排得准不准，再看等得久不久</h3>
                <p className={styles.briefingProse}>
                  {renderHighlightedTakeaway(current.takeaway)}
                </p>
              </div>
              <div className={styles.briefingAnchors}>
                {briefingAnchors.map((a) => (
                  <div
                    className={
                      styles.briefingAnchorRow + (a.hero ? ' ' + styles.briefingAnchorHero : '')
                    }
                    key={a.label}
                  >
                    <span className={styles.briefingAnchorName}>{a.label}</span>
                    <span className={styles.briefingAnchorNums}>
                      <strong>{a.ndcg}</strong>
                      <em>{a.latency}</em>
                    </span>
                  </div>
                ))}
              </div>
              <div className={styles.briefingGlossary}>
                <b>指标说明</b>
                <p>nDCG@20 看排序质量，Recall@20 看召回覆盖，Hit@1 / MRR@20 看首条命中。</p>
              </div>
            </aside>
          </div>

          {/* Full 15-configuration leaderboard table */}
          <div className={styles.tableSurface}>
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <colgroup>
                  <col style={{ width: '6%' }} />
                  <col style={{ width: '28%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '11%' }} />
                  <col style={{ width: '11%' }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>排名</th>
                    <th>平台与轨道</th>
                    {(['ndcg', 'recall', 'hit1', 'mrr', 'latency', 'p95'] as const).map((key) => {
                      const isActive = sort.key === key;
                      const arrow = isActive ? (sort.dir === 'desc' ? '↓' : '↑') : '↕';
                      return (
                        <th key={key}>
                          <button
                            type="button"
                            className={isActive ? styles.sortBtnActive : styles.sortBtn}
                            onClick={() =>
                              setSort({
                                key,
                                dir:
                                  isActive && sort.dir === 'desc'
                                    ? 'asc'
                                    : isActive && sort.dir === 'asc'
                                    ? 'desc'
                                    : key === 'latency' || key === 'p95'
                                    ? 'asc'
                                    : 'desc'
                              })
                            }
                          >
                            {key === 'ndcg'
                              ? 'nDCG@20'
                              : key === 'recall'
                              ? 'Recall@20'
                              : key === 'hit1'
                              ? 'Hit@1'
                              : key === 'mrr'
                              ? 'MRR@20'
                              : key === 'latency'
                              ? '平均延迟'
                              : 'P95 延迟'}{' '}
                            <span
                              className={isActive ? styles.sortArrowActive : styles.sortArrowMuted}
                            >
                              {arrow}
                            </span>
                          </button>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, i) => {
                    const rowId = r.track + '::' + r.mode;
                    const isTop = i === 0;
                    const isPodiumBreak = i === 2 && filtered.length > 5;
                    const isMidBreak = i === 8 && filtered.length > 10;
                    const isLowerTier = i >= 9;
                    const isFastAvg = r.latency === minL;
                    const isFastP95 = typeof r.p95 === 'number' && r.p95 === minP95;

                    return (
                      <tr
                        key={rowId}
                        className={
                          (isTop
                            ? styles.rowChampion
                            : isLowerTier
                            ? styles.rowLowerTier
                            : styles.rowStandard) +
                          (isPodiumBreak ? ' ' + styles.rowTierBreak : '') +
                          (isMidBreak ? ' ' + styles.rowMidBreak : '')
                        }
                      >
                        <td className={styles.rankCell}>
                          <span className={isTop ? styles.rankTop : styles.rankNum}>
                            {String(i + 1).padStart(2, '0')}
                          </span>
                        </td>
                        <td className={styles.platformCell}>
                          <div className={styles.platformInline}>
                            <PlatformGlyph track={r.track} muted={isLowerTier} />
                            <strong className={isTop ? styles.platformHero : styles.platformName}>
                              {r.track}
                            </strong>
                            <span className={styles.modeSep} aria-hidden>
                              ·
                            </span>
                            <span className={isTop ? styles.modeInlineHero : styles.modeInline}>
                              {r.mode}
                            </span>
                          </div>
                        </td>
                        <td className={styles.numCell}>
                          <span className={r.ndcg === maxN ? styles.peakChip : undefined}>
                            {format(r.ndcg)}
                          </span>
                        </td>
                        <td className={styles.numCell}>
                          <span className={r.recall === maxR ? styles.peakChip : undefined}>
                            {format(r.recall)}
                          </span>
                        </td>
                        <td className={styles.numCell}>
                          <span className={r.hit1 === maxH ? styles.peakChip : undefined}>
                            {format(r.hit1)}
                          </span>
                        </td>
                        <td className={styles.numCell}>
                          <span className={r.mrr === maxM ? styles.peakChip : undefined}>
                            {format(r.mrr)}
                          </span>
                        </td>
                        <td className={styles.numCell}>
                          <span className={isFastAvg ? styles.peakChip : undefined}>
                            {r.latency.toFixed(2)} s
                          </span>
                        </td>
                        <td className={styles.numCell}>
                          <span className={isFastP95 ? styles.peakChip : undefined}>
                            {r.p95 ? `${r.p95.toFixed(2)} s` : '—'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className={styles.tableFooterGuide}>
              <p className={styles.tableColophon}>
                数据更新于 2026 年 12
                月。公开基准数据来自固定版本题集，企业验收请以自有数据与部署环境为准。
              </p>
              <span className={styles.boldLegendKey}>
                <strong>加粗数值</strong>为列内最优
              </span>
            </div>
          </div>

          {/* Collapsible methodology parameters, caveats, and public dataset sources */}
          <details className={styles.methodologyDisclosure}>
            <summary className={styles.methodologySummary}>
              <span>查看各平台具体配置参数、5 条阅读边界与公开基准数据集出处</span>
              <span className={styles.methodologyChevron} aria-hidden>
                ▾
              </span>
            </summary>
            <div className={styles.methodologyBody}>
              <div className={styles.methodologyTableWrap}>
                <table className={styles.methodologyTable}>
                  <thead>
                    <tr>
                      <th>实验轨道</th>
                      <th>分块策略</th>
                      <th>Embedding 模型</th>
                      <th>Hybrid 融合</th>
                      <th>Rerank 配置</th>
                      <th>运行说明</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>FastGPT 纯 Milvus</strong>
                      </td>
                      <td>chunk + auto</td>
                      <td className={styles.monoCell}>text-embedding-3-large</td>
                      <td>mixedRecall (0.5 / RRF)</td>
                      <td className={styles.monoCell}>gte-rerank-v2 (0.5)</td>
                      <td>全文与向量均在 Milvus</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>FastGPT Mongo+Milvus</strong>
                      </td>
                      <td>chunk + auto</td>
                      <td>服务端默认（API 未回传）</td>
                      <td>mixedRecall (0.5 / RRF)</td>
                      <td>服务端默认 (0.5)</td>
                      <td>全文 MongoDB，向量 Milvus</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Dify</strong>
                      </td>
                      <td>automatic</td>
                      <td className={styles.monoCell}>text-embedding-3-large</td>
                      <td>向量 0.70 / 关键词 0.30</td>
                      <td className={styles.monoCell}>gte-rerank-v2</td>
                      <td>超 250 字分片 RRF；映射率 94.42%</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>RAGFlow</strong>
                      </td>
                      <td>naive, 512 token</td>
                      <td className={styles.monoCell}>text-embedding-3-large</td>
                      <td>向量 0.30 / 词项 0.70</td>
                      <td className={styles.monoCell}>gte-rerank-v2 (0.3/0.7)</td>
                      <td>Hybrid 耗时含关键词提取调用</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>MaxKB</strong>
                      </td>
                      <td>平台内置分块</td>
                      <td className={styles.monoCell}>text-embedding-3-large</td>
                      <td>blend（内部权重未公开）</td>
                      <td className={styles.monoCell}>gte-rerank-v2 (Top 20)</td>
                      <td>部分长尾耗时含连接中断重试</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className={styles.methodologyCaveats}>
                <h4>读表前需知悉的 5 条工程边界</h4>
                <ul>
                  <li>
                    这是一组按各平台日常实际配置跑出的端到端对比，成绩同时反映分块、检索与重排三步的配合效果。
                  </li>
                  <li>
                    五个数据集各跑 50 道正式查询，宏平均即 250 道题等权均值；按标准文档 ID
                    计分，同一篇文档重复召回只计一次。
                  </li>
                  <li>
                    MaxKB 的平均与 P95
                    延迟包含传输中断后的重试等待时间，纯服务端算力耗时需在同机房内单独压测。
                  </li>
                  <li>
                    Dify H+R 命中片段到评测标准文档的映射成功率为 94.42%，未映射条目按未命中计入。
                  </li>
                  <li>
                    FastGPT Mongo+Milvus 轨道未通过 API
                    返回具体模型名；高并发吞吐与建库耗时将在固定全部分块与模型参数的下一轮控变量实验中补充。
                  </li>
                </ul>
              </div>

              <p className={styles.methodologySources}>
                <strong>公开基准测试集官方出处：</strong>
                <a
                  href="https://github.com/beir-cellar/beir"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  BEIR-SciFact 科学事实检索集 ↗
                </a>
                {' · '}
                <a
                  href="https://github.com/zeroentropy-ai/legalbenchrag"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LegalBench-RAG 法律长文检索集 ↗
                </a>
                {' · '}
                <a
                  href="https://huggingface.co/datasets/Shitao/MLDR"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  MLDR 多语言长文档检索集 ↗
                </a>
                {' · '}
                <a
                  href="https://github.com/yixuantt/MultiHop-RAG"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  MultiHop-RAG 多跳检索基准 ↗
                </a>
                {' · '}
                <a
                  href="https://huggingface.co/datasets/THUIR/T2Ranking"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  T2Retrieval 中文段落检索集 ↗
                </a>
              </p>
            </div>
          </details>
        </div>
      </section>

      {/* Travel-policy governance verification stage */}
      <section className={styles.section} id="governance-suite">
        <div className={styles.inner}>
          <div className={styles.govHeaderRow}>
            <h2 className={styles.title}>一份差旅制度连测四道关</h2>

            <div className={styles.roleHeaderGroup}>
              <span className={styles.roleHeaderLabel}>当前测试角色</span>
              <div className={styles.segBarSecondary} role="tablist" aria-label="测试角色">
                {['普通员工', '财务人员', '知识库管理员'].map((item) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === item}
                    key={item}
                    className={
                      styles.segSecondaryBtn +
                      (role === item ? ' ' + styles.segSecondaryBtnActive : '')
                    }
                    onClick={() => setRole(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.govUnifiedFrame}>
            <div className={styles.stageNavPane} role="tablist" aria-label="测试关卡">
              {cases.map((c, i) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={caseIndex === i}
                  key={c[0]}
                  className={
                    styles.stageNavItem + (caseIndex === i ? ' ' + styles.stageNavItemActive : '')
                  }
                  onClick={() => setCaseIndex(i)}
                >
                  <span className={styles.stageNavHead}>第 {i + 1} 关</span>
                  <p className={styles.stageNavQuestion}>{c[0]}</p>
                </button>
              ))}
            </div>

            <div className={styles.govWorkspace}>
              <div className={styles.govRuleHeader}>
                <div className={styles.govRuleKicker}>
                  <span className={styles.citeTag}>[1]</span>
                  <span>测试规则</span>
                </div>
                <p className={styles.policyRuleText}>{renderPolicyExcerpt()}</p>
              </div>

              <div className={styles.govDiffSplit}>
                <article className={styles.govPaneFail}>
                  <div className={styles.outcomeHeadFail}>
                    <span className={styles.dotFail} aria-hidden>
                      ×
                    </span>
                    <h3>没做治理时的典型翻车</h3>
                  </div>
                  <div className={styles.readoutFail}>{outcomes[caseIndex].fail}</div>
                  <p className={styles.proseMuted}>
                    {caseIndex === 2
                      ? '提示词说保密，引用卡片和原文预览仍可能把受限附件露出来。'
                      : '旧版切片或提问日期干扰了模型判断，系统回答缺少生效区间依据。'}
                  </p>
                  <div className={styles.traceFooterFail}>
                    <span className={styles.traceMarkFail} aria-hidden>
                      ×
                    </span>
                    <span>{failSources[caseIndex]}</span>
                  </div>
                </article>

                <article className={styles.govPanePass}>
                  <div className={styles.outcomeHeadPass}>
                    <span className={styles.dotPass} aria-hidden>
                      ✓
                    </span>
                    <h3>{role}过线标准</h3>
                  </div>
                  <div className={styles.readoutPass}>{outcomes[caseIndex].pass}</div>
                  <p className={styles.proseStrong}>
                    {cases[caseIndex][1]} 当前角色需要同时验证答案、原文依据和权限表现。
                  </p>
                  <div className={styles.traceFooterPass}>
                    <span className={styles.traceMarkPass} aria-hidden>
                      ✓
                    </span>
                    <span>{outcomes[caseIndex].cite}</span>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Closing POC call-to-action banner */}
      <section className={styles.ctaSection}>
        <div className={styles.inner}>
          <div className={styles.ctaHorizontalCard}>
            <div className={styles.ctaGridTexture} aria-hidden />
            <div className={styles.ctaAuraRight} aria-hidden>
              <GradientBlobs large colors={['#FBD0DF', '#D4D6FF', '#C6DBFF', '#EFD6FF']} />
            </div>
            <h2 className={styles.ctaHeading}>用你的文档做一次真实 POC</h2>
            <div className={styles.ctaActions}>
              <a
                className={styles.btnPrimary + ' ' + styles.btnLarge}
                href={contactUrl}
                data-consultation-trigger="true"
                {...rybbitClickAttrs(
                  RYBBIT_EVENTS.businessConsultClick,
                  'benchmark_bottom_consult'
                )}
              >
                预约免费 POC →
              </a>
              <a className={styles.btnSecondary + ' ' + styles.btnLarge} href="/price">
                查看方案与价格
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ComparisonView({
  view,
  contactUrl,
  checks,
  toggle,
  copy
}: {
  view: Exclude<View, 'benchmark'>;
  contactUrl: string;
  checks: string[];
  toggle: (k: string) => void;
  copy: () => void;
}) {
  const data = {
    workbuddy: {
      title: 'WorkBuddy + ima 对比 FastGPT：企业知识库选型',
      steps: [
        ['01', '个人效率', 'WorkBuddy + ima 适合临时整理资料、写稿与个人工作流。'],
        ['02', '团队共用', 'FastGPT 把权限、引用、版本与多渠道发布纳入同一条链路。'],
        ['03', '上线验收', '用双账号跑 60 题自测表，验证第二位管理员能独立接手。']
      ]
    },
    deepseek: {
      title: 'DeepSeek 企业知识库三种搭法：自建与 FastGPT 对比',
      steps: [
        ['01', '直接问文件', '适合一次性查档，权限、版本和回归测试由人工承担。'],
        ['02', 'API 自建 RAG', '需要长期维护分块、检索、日志、权限和升级。'],
        ['03', 'FastGPT 接入', '把工程模块收进可配置平台，研发团队专注业务系统与验收题集。']
      ]
    }
  }[view];

  const labels: Record<string, string> = {
    version: '新旧分版与旧档停用',
    perm: '部门文件级权限校验',
    parse: '跨页表格解析与失败重跑',
    channel: '企微 / 飞书 / 钉钉接入',
    trace: '召回日志与阶段 Token 拆账',
    eval: '60 题黄金集批量回测'
  };

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroMicroGrid} aria-hidden />
        <div className={styles.inner + ' ' + styles.heroInner}>
          <div className={styles.heroCenter}>
            <h1 className={styles.h1}>{data.title}</h1>
            <div className={styles.actionsCenter}>
              <a
                className={styles.btnPrimary}
                href={contactUrl}
                data-consultation-trigger="true"
                {...rybbitClickAttrs(
                  RYBBIT_EVENTS.businessConsultClick,
                  'benchmark_compare_hero_consult'
                )}
              >
                带自有文档约一次免费 POC →
              </a>
              <button type="button" className={styles.btnSecondary} onClick={copy}>
                复制采购责任核对表
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.title}>三步看清上线路径</h2>
          </div>
          <div className={styles.stepsGrid}>
            {data.steps.map((s) => (
              <article className={styles.stepCard} key={s[0]}>
                <b>{s[0]}</b>
                <h3>{s[1]}</h3>
                <p>{s[2]}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {view === 'deepseek' && (
        <section className={styles.section + ' ' + styles.sectionTint}>
          <div className={styles.inner}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.title}>自建 RAG 会长期维护哪些模块？</h2>
            </div>
            <div className={styles.surfaceCard + ' ' + styles.scatterCard}>
              <div className={styles.checksGrid}>
                {Object.entries(labels).map(([key, label]) => (
                  <label className={styles.checkItem} key={key}>
                    <input
                      type="checkbox"
                      checked={checks.includes(key)}
                      onChange={() => toggle(key)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <div
                className={styles.bridgeGuide}
                style={{ marginTop: 20, borderLeft: 0, paddingLeft: 0 }}
              >
                <b>
                  {checks.length <= 1
                    ? '当前属于轻量查档场景'
                    : '若走 API 自建，研发需长期维护这 ' + checks.length + ' 块工程'}
                </b>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className={styles.ctaSection}>
        <div className={styles.ctaAuraBackdrop} aria-hidden>
          <div className="pointer-events-none mx-auto relative container">
            <GradientBlobs large colors={['#FBD0DF', '#D4D6FF', '#C6DBFF', '#EFD6FF']} />
          </div>
        </div>
        <div className={styles.inner + ' ' + styles.ctaInner}>
          <div className={styles.ctaHeroClosing}>
            <h2>带真实业务文档来验收</h2>
            <div className={styles.actionsCenter}>
              <a
                className={styles.btnPrimary}
                href={contactUrl}
                data-consultation-trigger="true"
                {...rybbitClickAttrs(
                  RYBBIT_EVENTS.businessConsultClick,
                  'benchmark_compare_bottom_consult'
                )}
              >
                预约免费 POC →
              </a>
              <a className={styles.btnSecondary} href="/benchmark">
                回到 Benchmark 总览
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
