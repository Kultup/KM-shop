import React from 'react';
import prisma from '@/lib/prisma';
import ProductCard from '@/components/ProductCard';
import { Sparkles, ShoppingBag, SearchX, Compass } from 'lucide-react';
import Link from 'next/link';
import TransparentImage from '@/components/TransparentImage';
import HeroImage from '@/components/HeroImage';

type HomeProps = {
  searchParams: {
    q?: string;
    category?: string;
    dept?: string; // 'workshop' | 'reception'
    page?: string;
  };
};

export default async function HomePage({ searchParams }: HomeProps) {
  const query = searchParams.q || '';
  const categoryIdStr = searchParams.category || '';
  const dept = searchParams.dept || ''; // Відділ: workshop або reception
  const selectedCategoryId = categoryIdStr ? parseInt(categoryIdStr, 10) : null;
  
  // Пагінація: Отримуємо номер сторінки (за замовчуванням 1)
  const pageStr = searchParams.page || '1';
  const currentPage = Math.max(1, parseInt(pageStr, 10));
  const ITEMS_PER_PAGE = 12;

  // 1. Отримуємо головні категорії для фільтрів, підкатегорії та вибрану категорію паралельно!
  const [categories, subCategories, selectedCategory] = await Promise.all([
    prisma.category.findMany({
      where: {
        parentId: null,
        ...(dept ? { department: { in: [dept, 'both'] } } : {}),
      },
      include: {
        children: true
      }
    }),
    selectedCategoryId
      ? prisma.category.findMany({
          where: { parentId: selectedCategoryId },
          select: { id: true }
        })
      : Promise.resolve([]),
    selectedCategoryId
      ? prisma.category.findUnique({
          where: { id: selectedCategoryId },
          select: { name: true }
        })
      : Promise.resolve(null)
  ]);

  const targetCategoryIds: number[] = selectedCategoryId
    ? [selectedCategoryId, ...subCategories.map(sub => sub.id)]
    : [];

  // Спільний об'єкт фільтрації для товарів
  const whereClause = {
    isActive: true,
    ...(dept ? { department: { in: [dept, 'both'] } } : {}),
    ...(targetCategoryIds.length > 0 ? { categoryId: { in: targetCategoryIds } } : {}),
    ...(query ? {
      OR: [
        { name: { contains: query } },
        { description: { contains: query } }
      ]
    } : {})
  };

  // 2. Завантажуємо загальну кількість відфільтрованих товарів та товари для поточної сторінки паралельно!
  const [totalProducts, products] = await Promise.all([
    prisma.product.count({
      where: whereClause
    }),
    prisma.product.findMany({
      where: whereClause,
      include: {
        categoryObj: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        id: 'desc'
      },
      skip: (currentPage - 1) * ITEMS_PER_PAGE,
      take: ITEMS_PER_PAGE
    })
  ]);

  const totalPages = Math.ceil(totalProducts / ITEMS_PER_PAGE);
  const selectedCategoryName = selectedCategory?.name || '';

  // Генератор URL для пагінації з урахуванням інших активних фільтрів
  const getPageUrl = (pageNumber: number) => {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (categoryIdStr) params.set('category', categoryIdStr);
    if (dept) params.set('dept', dept);
    params.set('page', pageNumber.toString());
    return `/?${params.toString()}#toys-grid`;
  };

  return (
    <div className="flex flex-col gap-12 w-full animate-float" style={{ animationDuration: '8s' }}>

      {/* 1. Секція HERO з казковим дизайном */}
      {!query && !selectedCategoryId && (
        <section className="relative rounded-[32px] overflow-hidden bg-gradient-to-tr from-pink-100 via-purple-100 to-sky-100 dark:from-[#1e1b4b] dark:via-[#111827] dark:to-[#0f172a] p-6 md:p-10 flex flex-col items-center justify-center gap-4 premium-shadow text-center">
          {/* Градієнтні сфери під логотипом для епічного світіння */}
          <div className="w-full max-w-xl h-72 rounded-full bg-gradient-to-tr from-pink-500/10 via-purple-500/15 to-sky-400/10 opacity-70 absolute filter blur-3xl animate-pulse" style={{ animationDuration: '8s' }}></div>

          {/* Розумний контейнер левітації на весь блок */}
          <div className="w-full max-w-2xl flex justify-center items-center relative z-10">
            <HeroImage />
          </div>

          {/* Кнопка дії */}
          <div className="z-10 mt-4">
            <a
              href="#toys-grid"
              className="px-8 py-4 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-base shadow-lg shadow-purple-500/30 hover:scale-105 transition-all duration-300 inline-block"
            >
              Перейти до товарів
            </a>
          </div>
        </section>
      )}

      {/* 2. Швидкий вибір Категорій (Карусель) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl md:text-2xl font-bold font-display flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-purple-500" />
            Оберіть категорію
          </h2>
          {(query || selectedCategoryId) && (
            <Link
              href="/"
              className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline"
            >
              Скинути фільтри
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-none md:overflow-x-visible md:flex-wrap">
          <Link
            href={dept ? `/?dept=${dept}` : '/'}
            className={`px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-300 ${!selectedCategoryId
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
          >
            Усі товари
          </Link>

          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={dept ? `/?dept=${dept}&category=${cat.id}` : `/?category=${cat.id}`}
              className={`px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-300 ${selectedCategoryId === cat.id
                  ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Головна сітка Товарів */}
      <section id="toys-grid" className="scroll-mt-28 flex flex-col gap-6">
        {/* Хедер результатів пошуку або фільтру */}
        {(query || selectedCategoryName) && (
          <div className="flex items-center justify-between bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/30 dark:border-slate-800/40 p-4 rounded-2xl">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {query && `Результати пошуку для: "${query}"`}
              {selectedCategoryName && `Товари у категорії: "${selectedCategoryName}"`}
            </span>
            <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
              Знайдено товарів: {totalProducts}
            </span>
          </div>
        )}

        {products.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

            {/* Блок чарівної пагінації */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 pt-6 border-t border-slate-200/30 dark:border-slate-800/50">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Показано <span className="text-slate-800 dark:text-slate-200">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span>-
                  <span className="text-slate-800 dark:text-slate-200">{Math.min(currentPage * ITEMS_PER_PAGE, totalProducts)}</span> із{' '}
                  <span className="text-slate-800 dark:text-slate-200">{totalProducts}</span> іграшок
                </span>
                
                <div className="flex items-center gap-1">
                  {/* Кнопка Назад */}
                  <Link
                    href={currentPage > 1 ? getPageUrl(currentPage - 1) : '#'}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 select-none ${
                      currentPage > 1
                        ? 'bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:scale-[1.02]'
                        : 'opacity-40 pointer-events-none text-slate-400 border border-slate-100 dark:border-slate-800/40'
                    }`}
                  >
                    Назад
                  </Link>

                  {/* Списки номерів сторінок */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    // Показуємо першу, останню, поточну та сусідні сторінки
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      Math.abs(pageNum - currentPage) <= 1
                    ) {
                      return (
                        <Link
                          key={pageNum}
                          href={getPageUrl(pageNum)}
                          className={`w-9 h-9 flex items-center justify-center rounded-xl text-xs font-extrabold transition-all duration-300 hover:scale-105 ${
                            currentPage === pageNum
                              ? 'bg-gradient-to-tr from-pink-500 to-purple-600 text-white shadow-lg shadow-purple-500/20'
                              : 'bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {pageNum}
                        </Link>
                      );
                    }

                    // Три крапки для пропусків
                    if (pageNum === 2 || pageNum === totalPages - 1) {
                      return (
                        <span key={pageNum} className="w-6 text-center text-slate-400 dark:text-slate-600 text-xs font-bold select-none">
                          ...
                        </span>
                      );
                    }

                    return null;
                  })}

                  {/* Кнопка Вперед */}
                  <Link
                    href={currentPage < totalPages ? getPageUrl(currentPage + 1) : '#'}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 select-none ${
                      currentPage < totalPages
                        ? 'bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:scale-[1.02]'
                        : 'opacity-40 pointer-events-none text-slate-400 border border-slate-100 dark:border-slate-800/40'
                    }`}
                  >
                    Вперед
                  </Link>
                </div>
              </div>
            )}
          </>
        ) : (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-20 text-center gap-4 bg-white dark:bg-slate-900/20 border border-slate-100 dark:border-slate-800/60 rounded-3xl p-6">
            <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-400">
              <SearchX className="w-8 h-8" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-bold font-display">Нічого не знайдено</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-xs">
                Спробуйте змінити ключові слова або обрати іншу категорію іграшок.
              </p>
            </div>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity mt-2"
            >
              Переглянути всі іграшки
            </Link>
          </div>
        )}
      </section>

    </div>
  );
}
