import type { Metadata } from 'next';
import BenchmarkRoute, { getBenchmarkMetadata } from '@/components/benchmark/BenchmarkRoute';
export default function Page() {
  return <BenchmarkRoute view="dify" />;
}
export function generateMetadata(): Metadata {
  return getBenchmarkMetadata('dify');
}
