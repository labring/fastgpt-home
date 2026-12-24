import type { Metadata } from 'next';
import Footer from '@/components/home/Footer';
import GradientBlobs from '@/components/home/GradientBlobs';
import HomeThemeFix from '@/components/home/HomeThemeFix';
import Navbar from '@/components/home/Navbar';
import { getDictionary } from '@/lib/i18n';
import { getAlternates, getRobotsPolicy, localeMap } from '@/lib/seo';
import { getOwnedLocaleUrl } from '@/lib/siteRouting';
import BenchmarkPage from './BenchmarkPage';

type View = 'benchmark' | 'workbuddy' | 'deepseek' | 'dify';
const meta: Record<View, { title: string; description: string; path: string }> = {
  benchmark: {
    title: '企业知识库 RAG 评测：4 平台 3750 次实测 | FastGPT',
    description:
      '对比 FastGPT、Dify、RAGFlow、MaxKB 在 5 个公开数据集的 RAG 检索准确率与响应延迟，附企业知识库 60 题验收表。',
    path: '/benchmark'
  },
  workbuddy: {
    title: 'WorkBuddy + ima 对比 FastGPT：企业知识库选型',
    description: '对比 WorkBuddy、ima 与 FastGPT 的企业知识库协作、权限隔离和上线验收边界。',
    path: '/compare/workbuddy-vs-fastgpt'
  },
  deepseek: {
    title: 'DeepSeek 企业知识库三种搭法：自建与 FastGPT 对比',
    description: '对比直接问文件、API 自建 RAG 与 FastGPT 接入 DeepSeek 的长期维护边界。',
    path: '/compare/deepseek-knowledge-base'
  },
  dify: {
    title: 'Dify 对比 FastGPT：检索实测、私有部署与原厂支持',
    description: '对比 Dify 与 FastGPT 的检索质量、私有部署和原厂支持责任。',
    path: '/compare/dify-vs-fastgpt'
  }
};

export function getBenchmarkMetadata(view: View): Metadata {
  const item = meta[view];
  return {
    title: item.title,
    description: item.description,
    alternates: getAlternates('zh', item.path),
    robots: getRobotsPolicy(true),
    openGraph: {
      title: item.title,
      description: item.description,
      type: 'article',
      locale: localeMap.zh || 'zh_CN',
      url: getOwnedLocaleUrl('zh', item.path)
    },
    twitter: { card: 'summary_large_image', title: item.title, description: item.description }
  };
}

export default async function BenchmarkRoute({ view = 'benchmark' }: { view?: View }) {
  const dict = await getDictionary('zh');
  return (
    <div className="home overflow-x-hidden comparison-page-shell benchmark-page-shell">
      <HomeThemeFix />
      <Navbar links={dict.links} t={dict.Home.navCta} locale="zh" variant="comparison" />
      <div className="pointer-events-none mx-auto relative container">
        <GradientBlobs />
      </div>
      <BenchmarkPage initialView={view} />
      <Footer t={dict.Home.footer} locale="zh" />
    </div>
  );
}
