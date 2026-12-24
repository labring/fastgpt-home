/* eslint-disable @next/next/no-html-link-for-pages */
'use client';

import { useMemo, useState } from 'react';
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
type View = 'benchmark' | 'workbuddy' | 'deepseek' | 'dify';
const colors: Record<string, string> = {
  'FastGPT 纯 Milvus': '#2563eb',
  'FastGPT Mongo+Milvus': '#60a5fa',
  Dify: '#0f766e',
  RAGFlow: '#7c3aed',
  MaxKB: '#d97706'
};
const rows: Row[] = [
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
];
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
      {
        track: 'Dify',
        mode: 'Emb',
        hit1: 84,
        recall: 94,
        mrr: 86.42,
        ndcg: 87.51,
        latency: 1.13
      },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 74,
        recall: 94,
        mrr: 79.65,
        ndcg: 82.66,
        latency: 0.78
      },
      {
        track: 'Dify',
        mode: 'H+R',
        hit1: 76,
        recall: 100,
        mrr: 83.76,
        ndcg: 87.45,
        latency: 1.66
      },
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
      {
        track: 'MaxKB',
        mode: 'Emb',
        hit1: 80,
        recall: 100,
        mrr: 85.5,
        ndcg: 88.48,
        latency: 2.9
      },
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
      {
        track: 'Dify',
        mode: 'Emb',
        hit1: 60,
        recall: 72,
        mrr: 63.02,
        ndcg: 65.02,
        latency: 0.9
      },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 64,
        recall: 78,
        mrr: 66.43,
        ndcg: 68.95,
        latency: 1.18
      },
      {
        track: 'Dify',
        mode: 'H+R',
        hit1: 70,
        recall: 86,
        mrr: 73.87,
        ndcg: 76.65,
        latency: 1.93
      },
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
      {
        track: 'MaxKB',
        mode: 'Emb',
        hit1: 66,
        recall: 86,
        mrr: 68.45,
        ndcg: 72.16,
        latency: 7.01
      },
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
      {
        track: 'Dify',
        mode: 'Emb',
        hit1: 74,
        recall: 92,
        mrr: 79.07,
        ndcg: 82.12,
        latency: 0.73
      },
      {
        track: 'Dify',
        mode: 'Hybrid',
        hit1: 84,
        recall: 92,
        mrr: 85.72,
        ndcg: 87.18,
        latency: 1.02
      },
      {
        track: 'Dify',
        mode: 'H+R',
        hit1: 88,
        recall: 92,
        mrr: 89.29,
        ndcg: 89.93,
        latency: 2.01
      },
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
      {
        track: 'Dify',
        mode: 'Emb',
        hit1: 60,
        recall: 88.5,
        mrr: 73.4,
        ndcg: 69.08,
        latency: 1.83
      },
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
const views: Array<{ id: View; label: string; href: string }> = [
  { id: 'benchmark', label: '01 总览 /benchmark', href: '/benchmark' },
  { id: 'workbuddy', label: '02 WorkBuddy + ima', href: '/compare/workbuddy-vs-fastgpt' },
  { id: 'deepseek', label: '03 DeepSeek 三种搭法', href: '/compare/deepseek-knowledge-base' },
  { id: 'dify', label: '04 Dify 对比页', href: '/compare/dify-vs-fastgpt' }
];
const format = (n: number) => n.toFixed(2) + '%';
const extrema = (list: Row[], key: keyof Row, min = false) =>
  (min ? Math.min : Math.max)(...list.map((r) => Number(r[key])));

export default function BenchmarkPage({ initialView = 'benchmark' }: { initialView?: View }) {
  const [view, setView] = useState<View>(initialView);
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
  const [consultOpen, setConsultOpen] = useState(false);
  const [consultSuccess, setConsultSuccess] = useState(false);
  const [consultName, setConsultName] = useState('');
  const [consultPhone, setConsultPhone] = useState('');
  const current = datasets[dataset];
  const filtered = useMemo(
    () =>
      current.rows
        .filter((r) => mode === 'all' || r.mode === mode)
        .sort(
          (a, b) => (Number(a[sort.key]) - Number(b[sort.key])) * (sort.dir === 'asc' ? 1 : -1)
        ),
    [current, mode, sort]
  );
  const switchView = (next: View) => {
    setView(next);
    window.history.replaceState({}, '', views.find((v) => v.id === next)?.href || '/benchmark');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const toggle = (key: string) =>
    setChecks((old) => (old.includes(key) ? old.filter((v) => v !== key) : old.concat(key)));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        '| 采购评审必问问题 | FastGPT | Dify |\\n| --- | --- | --- |\\n| 首次部署和环境联调由谁配合？ | 原厂团队配合 | 待填写 |'
      );
      setToast('已复制 4 项采购责任核对表');
    } catch {
      setToast('浏览器未开启剪贴板权限');
    }
    setTimeout(() => setToast(''), 2400);
  };
  return (
    <div
      className={styles.shell}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest('[data-consult]')) {
          event.preventDefault();
          setConsultOpen(true);
          setConsultSuccess(false);
        }
      }}
    >
      <div className={styles.bar}>
        <div className={styles.barIn}>
          <div className={styles.tabs} role="tablist">
            {views.map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={view === v.id}
                className={styles.tab + ' ' + (view === v.id ? styles.tabActive : '')}
                onClick={() => switchView(v.id)}
              >
                {v.label}
              </button>
            ))}
          </div>
          <span className={styles.url}>fastgpt.cn{views.find((v) => v.id === view)?.href}</span>
        </div>
      </div>
      <main>
        {view === 'benchmark' ? (
          <BenchmarkOverview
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
          <ComparisonView view={view} checks={checks} toggle={toggle} copy={copy} />
        )}
      </main>
      {consultOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="consult-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setConsultOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 30,
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            background: '#0f172a99'
          }}
        >
          <div
            style={{ width: 'min(100%, 520px)', padding: 28, borderRadius: 16, background: '#fff' }}
          >
            {consultSuccess ? (
              <>
                <h2 id="consult-title">咨询信息已收到</h2>
                <p>解决方案顾问会根据你的文档与部署目标安排 POC。</p>
                <button
                  type="button"
                  className={styles.btn + ' ' + styles.dark}
                  onClick={() => setConsultOpen(false)}
                >
                  返回页面
                </button>
              </>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!consultName.trim() || !consultPhone.trim()) {
                    setToast('请填写姓名和手机号');
                    setTimeout(() => setToast(''), 2400);
                    return;
                  }
                  setConsultSuccess(true);
                }}
              >
                <h2 id="consult-title">预约免费 POC</h2>
                <p className={styles.note}>留下联系方式，顾问会根据你的文档和权限场景安排评测。</p>
                <label>
                  姓名
                  <input
                    required
                    value={consultName}
                    onChange={(event) => setConsultName(event.target.value)}
                    style={{
                      display: 'block',
                      width: '100%',
                      margin: '6px 0 14px',
                      padding: 11,
                      border: '1px solid #cbd5e1',
                      borderRadius: 8
                    }}
                  />
                </label>
                <label>
                  手机号
                  <input
                    required
                    inputMode="tel"
                    value={consultPhone}
                    onChange={(event) => setConsultPhone(event.target.value)}
                    style={{
                      display: 'block',
                      width: '100%',
                      margin: '6px 0 18px',
                      padding: 11,
                      border: '1px solid #cbd5e1',
                      borderRadius: 8
                    }}
                  />
                </label>
                <div className={styles.actions}>
                  <button type="submit" className={styles.btn + ' ' + styles.dark}>
                    提交咨询
                  </button>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => setConsultOpen(false)}
                  >
                    取消
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            right: 20,
            bottom: 20,
            zIndex: 20,
            padding: '12px 16px',
            borderRadius: 10,
            color: '#fff',
            background: '#0f172a',
            fontSize: 13
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function BenchmarkOverview({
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
  const maxN = extrema(filtered, 'ndcg'),
    maxR = extrema(filtered, 'recall'),
    maxH = extrema(filtered, 'hit1'),
    minL = extrema(filtered, 'latency', true);
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.inner}>
          <div className={styles.crumb}>
            <a href="/">首页</a>
            <span>/</span>
            <span>企业知识库 RAG 评测</span>
          </div>
          <div className={styles.gridHero}>
            <div>
              <span className={styles.eyebrow}>FastGPT knowledge engineering</span>
              <h1 className={styles.h1}>企业 AI 知识库评测：你的 RAG 系统能让全公司放心用吗？</h1>
              <p className={styles.lead}>
                企业知识库选型既要看公开集硬指标，也要经得起内部制度实战。我们用 5
                个中英公开数据集完成 3,750 次查询，并用差旅制度测试员工查询、财务复核与管理员排障。
              </p>
              <div className={styles.actions}>
                <a
                  className={styles.btn + ' ' + styles.dark}
                  href="/contact?topic=私有化部署"
                  data-consult="true"
                >
                  带自有文档约一次免费 POC →
                </a>
                <a className={styles.btn} href="/downloads/fastgpt-kb-benchmark-60q.csv" download>
                  下载 60 题自测表（CSV）↓
                </a>
              </div>
            </div>
            <div className={styles.stats}>
              <div className={styles.stat + ' ' + styles.accent}>
                <strong>87.80%</strong>
                <span>nDCG@20 · FastGPT 纯 Milvus H+R</span>
              </div>
              <div className={styles.stat}>
                <strong>2.18 s</strong>
                <span>平均响应延迟</span>
              </div>
              <div className={styles.stat}>
                <strong>3,750</strong>
                <span>公开集与内部制度查询次数</span>
              </div>
            </div>
          </div>
          <div className={styles.entryGrid}>
            <article className={styles.entry}>
              <div>
                <h3>从个人好用到全公司共用</h3>
                <p>
                  跨部门统一答复、文件级角色权限隔离，以及第二位管理员接手更新的成本都要纳入验收。
                </p>
              </div>
              <div className={styles.links}>
                <a className={styles.link} href="/compare/workbuddy-vs-fastgpt">
                  WorkBuddy + ima 对比 FastGPT →
                </a>
                <a className={styles.link} href="/compare/deepseek-knowledge-base">
                  DeepSeek 企业知识库三种搭法 →
                </a>
              </div>
            </article>
            <article className={styles.entry}>
              <div>
                <h3>直接核对四平台检索实测</h3>
                <p>
                  同一套题集看清各平台开重排前后的真实涨跌，再对照私有化联调与版本升级各自归谁负责。
                </p>
              </div>
              <div className={styles.links}>
                <a className={styles.link} href="#live-benchmark">
                  直达 3,750 次检索实测榜 ↓
                </a>
                <a className={styles.link} href="/compare/dify-vs-fastgpt">
                  Dify 与 FastGPT 对比 →
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>
      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.head}>
            <div>
              <h2 className={styles.title}>企业知识库上线的三个常见瓶颈</h2>
              <p className={styles.sub}>
                检索模式、旧版干扰与权限隔离决定了知识库能否进入生产流程。
              </p>
            </div>
          </div>
          <div className={styles.cards}>
            <article className={styles.card}>
              <span className={styles.badge}>检索开关影响大</span>
              <h3>换个检索模式，得分差出十几个点</h3>
              <p>
                纯向量、混合检索、混合加重排跑出来是三套成绩。配置重排权重前需要按真实题集压测。
              </p>
            </article>
            <article className={styles.card}>
              <span className={styles.badge + ' ' + styles.amber}>旧版干扰</span>
              <h3>废止制度没退场，员工拿过期标准报销</h3>
              <p>停用旧集合并为同一正文挂多条索引，才能让新旧生效区间各自回到正确答案。</p>
            </article>
            <article className={styles.card}>
              <span className={styles.badge + ' ' + styles.rose}>权限与排障</span>
              <h3>敏感附件藏不住，答错也追不到源头</h3>
              <p>文件级权限、版本号与召回切片日志需要一起配置，提示词无法代替检索入口的隔离。</p>
            </article>
          </div>
        </div>
      </section>
      <section className={styles.section} id="live-benchmark">
        <div className={styles.inner}>
          <div className={styles.head}>
            <div>
              <h2 className={styles.title}>RAG 检索实测全榜</h2>
              <p className={styles.sub}>
                切换数据集、检索模式和排序指标，查看 15 套配置的完整指标与质量速度分布。
              </p>
            </div>
          </div>
          <div className={styles.controls}>
            <div className={styles.pills}>
              {Object.entries(datasets).map(([key, d]) => (
                <button
                  type="button"
                  key={key}
                  className={styles.pill + ' ' + (dataset === key ? styles.pillActive : '')}
                  onClick={() => setDataset(key)}
                >
                  {key === 'macro' ? '五数据集宏平均' : d.name.split('（')[0]}
                </button>
              ))}
            </div>
            <div className={styles.pills}>
              {(['all', 'H+R', 'Hybrid', 'Emb'] as const).map((key) => (
                <button
                  type="button"
                  key={key}
                  className={styles.pill + ' ' + (mode === key ? styles.pillActive : '')}
                  onClick={() => setMode(key)}
                >
                  {key === 'all' ? '全部 15 套' : key}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.chartGrid}>
            <figure className={styles.chart}>
              <h3>{current.name} · 质量与速度分布</h3>
              <div className={styles.canvas}>
                {filtered.map((r) => {
                  const x =
                    12 +
                    (Math.log1p(r.latency) /
                      Math.log1p(Math.max(4, ...filtered.map((x) => x.latency)))) *
                      76;
                  const y =
                    10 +
                    ((r.ndcg - Math.min(...filtered.map((x) => x.ndcg))) /
                      Math.max(1, maxN - Math.min(...filtered.map((x) => x.ndcg)))) *
                      78;
                  return (
                    <span
                      className={styles.dot}
                      tabIndex={0}
                      key={r.track + r.mode}
                      aria-label={r.track + ' ' + r.mode}
                      style={{ left: x + '%', bottom: y + '%', background: colors[r.track] }}
                    >
                      <span className={styles.tip}>
                        {r.track} · {r.mode}
                        <br />
                        nDCG@20 {format(r.ndcg)}
                        <br />
                        Recall@20 {format(r.recall)}
                        <br />
                        平均耗时 {r.latency.toFixed(2)} s
                      </span>
                    </span>
                  );
                })}
              </div>
              <p className={styles.note}>
                横轴为平均响应延迟，纵轴为 nDCG@20。左上区域代表更快且更准的配置。
              </p>
            </figure>
            <aside className={styles.aside}>
              <h3>先看排得准不准，再看等得久不久</h3>
              <p>{current.takeaway}</p>
              <div className={styles.rule}>
                <b>指标说明</b>
                <br />
                nDCG@20 看排序质量，Recall@20 看召回覆盖，Hit@1 / MRR@20 看首条命中。
              </div>
            </aside>
          </div>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>排名</th>
                  <th>平台与轨道</th>
                  {(['ndcg', 'recall', 'hit1', 'mrr', 'latency'] as const).map((key) => (
                    <th key={key}>
                      <button
                        type="button"
                        onClick={() =>
                          setSort({
                            key,
                            dir: sort.key === key && sort.dir === 'desc' ? 'asc' : 'desc'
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
                          : '平均延迟'}{' '}
                        ↕
                      </button>
                    </th>
                  ))}
                  <th>P95 延迟</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr
                    key={r.track + r.mode}
                    className={r.track === 'FastGPT 纯 Milvus' ? styles.fastRow : ''}
                  >
                    <td className={styles.mono}>{String(i + 1).padStart(2, '0')}</td>
                    <td>
                      <strong>{r.track}</strong> <span className={styles.badge}>{r.mode}</span>
                    </td>
                    <td className={styles.mono + ' ' + (r.ndcg === maxN ? styles.best : '')}>
                      {format(r.ndcg)}
                    </td>
                    <td className={styles.mono + ' ' + (r.recall === maxR ? styles.best : '')}>
                      {format(r.recall)}
                    </td>
                    <td className={styles.mono + ' ' + (r.hit1 === maxH ? styles.best : '')}>
                      {format(r.hit1)}
                    </td>
                    <td className={styles.mono}>{format(r.mrr)}</td>
                    <td className={styles.mono + ' ' + (r.latency === minL ? styles.fast : '')}>
                      {r.latency.toFixed(2)} s
                    </td>
                    <td className={styles.mono}>{r.p95 ? r.p95.toFixed(2) + ' s' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.note}>
            公开基准集来源包括 BEIR-SciFact、LegalBench-RAG、MLDR、MultiHop-RAG 与
            T2Retrieval。生产环境请用自有文档复测。
          </p>
        </div>
      </section>
      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.head}>
            <div>
              <h2 className={styles.title}>一份差旅制度连测四道关</h2>
              <p className={styles.sub}>切换考题与登录身份，对照常见翻车点和过线标准。</p>
            </div>
          </div>
          <div className={styles.sandbox}>
            <div className={styles.sandboxTop}>
              <div className={styles.pills}>
                {cases.map((c, i) => (
                  <button
                    type="button"
                    key={c[0]}
                    className={styles.pill + ' ' + (caseIndex === i ? styles.pillActive : '')}
                    onClick={() => setCaseIndex(i)}
                  >
                    第 {i + 1} 关
                  </button>
                ))}
              </div>
              <div className={styles.pills}>
                {['普通员工', '财务人员', '知识库管理员'].map((item) => (
                  <button
                    type="button"
                    key={item}
                    className={styles.pill + ' ' + (role === item ? styles.pillActive : '')}
                    onClick={() => setRole(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className={styles.rule}>
              测试规则 上海住宿报销上限自 <b>7 月 1 日</b>起从 <b>500 元/晚</b>调到 <b>650 元/晚</b>
              ，按实际入住日执行。
            </div>
            <div className={styles.sandboxPanel}>
              <div className={styles.query}>
                <strong>「{cases[caseIndex][0]}」</strong>
                <span className={styles.badge}>{role}视角</span>
              </div>
              <div className={styles.result + ' ' + styles.fail}>
                <span className={styles.badge + ' ' + styles.rose}>常见翻车点</span>
                <h3>没做治理时的典型翻车</h3>
                <p>
                  {caseIndex === 2
                    ? '提示词说保密，引用卡片和原文预览仍可能把受限附件露出来。'
                    : '旧版切片或提问日期干扰了模型判断，系统回答缺少生效区间依据。'}
                </p>
              </div>
              <div className={styles.result + ' ' + styles.pass}>
                <span className={styles.badge + ' ' + styles.green}>过线标准</span>
                <h3>{role}过线标准</h3>
                <p>{cases[caseIndex][1]} 当前角色需要同时验证答案、原文依据和权限表现。</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.cta}>
            <h2>用你的文档做一次真实 POC</h2>
            <p>
              带上制度、产品手册和权限角色，我们按同一套题集跑检索、回测和交接，给出可复核的选型证据。
            </p>
            <div className={styles.actions}>
              <a className={styles.btn} href="/contact?topic=私有化部署" data-consult="true">
                预约免费 POC →
              </a>
              <a className={styles.btn} href="/price">
                查看方案与价格
              </a>
            </div>
          </div>
          <div className={styles.foot}>
            数据更新于 2026 年 12
            月。公开基准数据来自固定版本题集，企业验收请以自有数据与部署环境为准。
          </div>
        </div>
      </section>
    </>
  );
}

function ComparisonView({
  view,
  checks,
  toggle,
  copy
}: {
  view: Exclude<View, 'benchmark'>;
  checks: string[];
  toggle: (k: string) => void;
  copy: () => void;
}) {
  const data = {
    workbuddy: {
      eyebrow: 'WORKBUDDY + IMA / FASTGPT',
      title: 'WorkBuddy + ima 对比 FastGPT：企业知识库选型',
      desc: '日常文档整理与写稿留在 WorkBuddy，跨部门统一答复、文件级角色权限隔离与企业协作发布交给 FastGPT.',
      steps: [
        ['01', '个人效率', 'WorkBuddy + ima 适合临时整理资料、写稿与个人工作流。'],
        ['02', '团队共用', 'FastGPT 把权限、引用、版本与多渠道发布纳入同一条链路。'],
        ['03', '上线验收', '用双账号跑 60 题自测表，验证第二位管理员能独立接手。']
      ]
    },
    deepseek: {
      eyebrow: 'DEEPSEEK / KNOWLEDGE BASE',
      title: 'DeepSeek 企业知识库三种搭法：自建与 FastGPT 对比',
      desc: '锁定同一版 DeepSeek 模型，对比直接问文件、调 API 自建 RAG 与 FastGPT 接入三条路径的重复操作和研发维护模块。',
      steps: [
        ['01', '直接问文件', '适合一次性查档，权限、版本和回归测试由人工承担。'],
        ['02', 'API 自建 RAG', '需要长期维护分块、检索、日志、权限和升级。'],
        ['03', 'FastGPT 接入', '把工程模块收进可配置平台，研发团队专注业务系统与验收题集。']
      ]
    },
    dify: {
      eyebrow: 'DIFY / FASTGPT',
      title: 'Dify 对比 FastGPT：检索实测、私有部署与原厂支持',
      desc: '把插件生态、细粒度知识库维护、同轮 RAG 检索成绩与工单排障流程放进同一份采购评审。',
      steps: [
        ['01', '检索质量', '固定题集对比 Emb、Hybrid 与 Hybrid+Rerank 三种模式。'],
        ['02', '部署边界', '分别确认环境联调、版本升级、模型调用和安全补丁责任。'],
        ['03', '支持链路', '把答错日志、缺陷介入、回归题集与服务档位写进合同。']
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
        <div className={styles.inner}>
          <div className={styles.crumb}>
            <a href="/benchmark">知识库 Benchmark</a>
            <span>/</span>
            <span>{data.eyebrow}</span>
          </div>
          <span className={styles.eyebrow}>{data.eyebrow}</span>
          <h1 className={styles.h1}>{data.title}</h1>
          <p className={styles.lead}>{data.desc}</p>
          <div className={styles.actions}>
            <a
              className={styles.btn + ' ' + styles.dark}
              href="/contact?topic=私有化部署"
              data-consult="true"
            >
              带自有文档约一次免费 POC →
            </a>
            <button type="button" className={styles.btn} onClick={copy}>
              复制采购责任核对表
            </button>
          </div>
        </div>
      </section>
      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.head}>
            <div>
              <h2 className={styles.title}>三步看清上线路径</h2>
              <p className={styles.sub}>每一步都有可复测的边界与验收证据。</p>
            </div>
          </div>
          <div className={styles.steps}>
            {data.steps.map((s) => (
              <article className={styles.step} key={s[0]}>
                <b>{s[0]}</b>
                <h3>{s[1]}</h3>
                <p>{s[2]}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      {view === 'deepseek' && (
        <section className={styles.section}>
          <div className={styles.inner}>
            <div className={styles.head}>
              <div>
                <h2 className={styles.title}>自建 RAG 会长期维护哪些模块？</h2>
                <p className={styles.sub}>勾选生产治理项，查看研发团队需要持续承担的工程范围。</p>
              </div>
            </div>
            <div className={styles.chartGrid}>
              <div className={styles.card}>
                <div className={styles.checks}>
                  {Object.entries(labels).map(([key, label]) => (
                    <label className={styles.check} key={key}>
                      <input
                        type="checkbox"
                        checked={checks.includes(key)}
                        onChange={() => toggle(key)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <aside className={styles.aside}>
                <h3>
                  {checks.length <= 1
                    ? '当前属于轻量查档场景'
                    : '若走 API 自建，研发需长期维护这 ' + checks.length + ' 块工程'}
                </h3>
                <p>
                  这些模块都会进入上线后的长期维护清单。FastGPT 接入 DeepSeek
                  后可配置现成能力，把研发精力留给业务系统。
                </p>
              </aside>
            </div>
          </div>
        </section>
      )}
      {view === 'dify' && (
        <section className={styles.section}>
          <div className={styles.inner}>
            <div className={styles.head}>
              <div>
                <h2 className={styles.title}>采购评审四问</h2>
                <p className={styles.sub}>把支持边界写进合同，避免上线后重复解释与工单转交。</p>
              </div>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>采购问题</th>
                    <th>FastGPT</th>
                    <th>Dify</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    [
                      '首次部署和环境联调由谁上场配合？',
                      '原厂团队配合确认环境与联调安排',
                      '待填写'
                    ],
                    [
                      '线上答错或报错时，谁直接接收检索日志？',
                      '商业客户通过专属工单直交技术团队',
                      '待填写'
                    ],
                    ['什么条件下由产品研发团队直接介入？', '按商业版支持档位升级', '待填写'],
                    [
                      '大版本升级与业务回归分别由谁负责？',
                      '原厂协助版本范围，业务跑完黄金集回归',
                      '待填写'
                    ]
                  ].map((r) => (
                    <tr key={r[0]}>
                      {r.map((c) => (
                        <td key={c}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
      <section className={styles.section}>
        <div className={styles.inner}>
          <div className={styles.cta}>
            <h2>带真实业务文档来验收</h2>
            <p>用同一份题集、同一套权限角色和同一条支持责任链，比较平台是否适合生产。</p>
            <div className={styles.actions}>
              <a className={styles.btn} href="/contact?topic=私有化部署" data-consult="true">
                预约免费 POC →
              </a>
              <a className={styles.btn} href="/benchmark">
                回到 Benchmark 总览
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
