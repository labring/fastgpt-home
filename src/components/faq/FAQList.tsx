'use client';

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import FAQCard from './FAQCard';
import FAQFilter from './FAQFilter';
import { X } from 'lucide-react';

const PAGE_SIZE = 30;

export interface FAQIndexEntry {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface FAQCategoryLink {
  slug: string;
  label: string;
  count: number;
  href: string;
}

interface FAQListProps {
  initialFaqs: FAQIndexEntry[];
  categories: FAQCategoryLink[];
  totalCount: number;
  indexUrl: string;
  locale: Record<string, string>;
  langName: string;
}

export default function FAQList({
  initialFaqs,
  categories: categoryDirectory,
  totalCount,
  indexUrl,
  locale,
  langName
}: FAQListProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [fullIndex, setFullIndex] = useState<FAQIndexEntry[] | null>(null);
  const [isLoadingIndex, setIsLoadingIndex] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const indexPromiseRef = useRef<Promise<FAQIndexEntry[] | null> | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const ensureFullIndex = useCallback(() => {
    if (fullIndex) return Promise.resolve(fullIndex);
    if (indexPromiseRef.current) return indexPromiseRef.current;

    setIsLoadingIndex(true);
    setLoadError(false);
    const request = fetch(indexUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Failed to fetch FAQ index: ${response.status}`);
        return response.json() as Promise<FAQIndexEntry[]>;
      })
      .then((items) => {
        setFullIndex(items);
        setIsLoadingIndex(false);
        return items;
      })
      .catch(() => {
        indexPromiseRef.current = null;
        setIsLoadingIndex(false);
        setLoadError(true);
        return null;
      });

    indexPromiseRef.current = request;
    return request;
  }, [fullIndex, indexUrl]);

  const handleCategoryChange = useCallback(
    (cat: string) => {
      setSelectedCategory(cat);
      setVisibleCount(PAGE_SIZE);
      if (cat !== 'All') void ensureFullIndex();
    },
    [ensureFullIndex]
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = e.target.value;
      setSearchQuery(nextValue);
      setVisibleCount(PAGE_SIZE);
      if (nextValue.trim()) void ensureFullIndex();
    },
    [ensureFullIndex]
  );

  const handleClear = useCallback(() => {
    setSearchQuery('');
    setVisibleCount(PAGE_SIZE);
    searchRef.current?.focus();
  }, []);

  const filterCategories = useMemo(
    () => ['All', ...categoryDirectory.map((item) => item.label)],
    [categoryDirectory]
  );

  const activeItems = fullIndex ?? initialFaqs;

  const filteredFAQs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return activeItems.filter((item) => {
      const categoryMatch =
        selectedCategory === 'All' || item.category === selectedCategory;
      const searchMatch =
        !query ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return categoryMatch && searchMatch;
    });
  }, [activeItems, selectedCategory, searchQuery]);

  const visibleFAQs = filteredFAQs.slice(0, visibleCount);
  const hasMore = fullIndex
    ? visibleCount < filteredFAQs.length
    : visibleCount < totalCount;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          void ensureFullIndex();
          setVisibleCount((c) => c + PAGE_SIZE);
        }
      },
      { rootMargin: '200px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, ensureFullIndex]);

  const [focused, setFocused] = useState(false);

  // Handle mobile keyboard: scroll input into safe area above keyboard
  useEffect(() => {
    if (typeof window === 'undefined' || !searchRef.current) return;
    const vv = window.visualViewport;
    if (!vv) return;

    const handleResize = () => {
      if (!focused || !searchRef.current) return;
      const keyboardHeight = window.innerHeight - vv.height;
      if (keyboardHeight > 0) {
        window.scrollTo({
          top: searchRef.current.getBoundingClientRect().top + window.scrollY - vv.height / 3,
          behavior: 'smooth'
        });
      }
    };

    vv.addEventListener('resize', handleResize);
    return () => vv.removeEventListener('resize', handleResize);
  }, [focused]);

  const isZh = langName.startsWith('zh');
  const loadingText = isZh ? '正在加载全部问题…' : 'Loading full FAQ index…';
  const retryText = isZh ? '索引加载失败，点击重试' : 'Failed to load full index. Retry';

  return (
    <div className="w-full">
      {/* Search Bar with embedded Filter */}
      <div className="mb-8 flex justify-center">
        <div
          className="w-full max-w-[600px] flex items-center"
          style={{
            height: 48,
            borderRadius: 9999,
            border: '1px solid #d4d4d4',
            backgroundColor: focused ? '#fff' : 'rgba(255,255,255,0.4)',
            boxShadow: focused
              ? '0 1px 3px 0 rgba(0,0,0,0.08)'
              : '0 1px 2px 0 rgba(0,0,0,0.04)',
            transition: 'background-color 0.2s, box-shadow 0.2s'
          }}
        >
          <div className="pl-3 py-1.5 w-[140px] md:w-auto flex-shrink-0">
            <FAQFilter
              categories={filterCategories}
              selected={selectedCategory}
              onSelect={handleCategoryChange}
              locale={locale}
            />
          </div>
          <div
            style={{
              width: 1,
              height: 20,
              backgroundColor: '#d4d4d4',
              flexShrink: 0,
              margin: '0 8px'
            }}
          />
          <input
            ref={searchRef}
            type="text"
            placeholder={locale.searchPlaceholder || '搜索问题...'}
            value={searchQuery}
            onChange={handleSearchChange}
            onFocus={() => {
              setFocused(true);
              void ensureFullIndex();
              setTimeout(
                () => searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
                300
              );
            }}
            onBlur={() => setFocused(false)}
            className="flex-1 px-3 bg-transparent border-0 focus:outline-none text-[14px] min-w-0"
            style={{ color: 'rgb(2, 6, 23)', height: '100%' }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={locale.clearFilters || 'Clear search'}
              className="flex items-center justify-center mr-3 flex-shrink-0"
              style={{ width: 20, height: 20, color: '#6d6d6d' }}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Static crawlable category hub links */}
      {categoryDirectory.length > 0 && (
        <nav
          aria-label={locale.filterByCategory || (isZh ? '按分类浏览' : 'Browse by category')}
          className="mb-12 flex flex-wrap items-center justify-center gap-2"
        >
          {categoryDirectory.map((category) => (
            <a
              key={category.slug}
              href={category.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/80 px-3.5 py-1.5 text-[13px] leading-5 text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-[#020617]"
            >
              <span>{category.label}</span>
              <span className="text-[12px] text-slate-400">{category.count}</span>
            </a>
          ))}
        </nav>
      )}

      {/* FAQ Grid */}
      {visibleFAQs.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[80px]">
            {visibleFAQs.map((item) => (
              <FAQCard
                key={item.id}
                id={item.id}
                data={{
                  Category: item.category,
                  Question: item.question,
                  Answers: item.answer
                }}
                langName={langName}
                locale={locale}
                headingLevel="h2"
              />
            ))}
          </div>
          {isLoadingIndex && (
            <p className="mt-8 text-center text-[14px] text-slate-500">{loadingText}</p>
          )}
          {loadError && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => void ensureFullIndex()}
                className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-[13px] text-slate-700 hover:border-slate-300"
              >
                {retryText}
              </button>
            </div>
          )}
          {hasMore && <div ref={sentinelRef} className="h-10 mt-4" />}
        </>
      ) : isLoadingIndex ? (
        <div className="text-center py-12">
          <p className="text-[15px] text-slate-500">{loadingText}</p>
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-[16px]" style={{ color: 'rgb(71, 85, 105)' }}>
            {locale.noResults || '未找到匹配的问题'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setVisibleCount(PAGE_SIZE);
            }}
            className="mt-4 px-4 py-2 text-[14px] font-medium rounded-full transition-colors"
            style={{
              border: '1px solid #d4d4d4',
              color: 'rgb(2, 6, 23)',
              background: '#fff'
            }}
          >
            {locale.clearFilters || '清除筛选'}
          </button>
        </div>
      )}
    </div>
  );
}
