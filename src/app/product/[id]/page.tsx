import React from 'react';
import prisma from '@/lib/prisma';
import { notFound } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import ProductViewer, { ProductActions } from '@/components/ProductViewer';
import { ShieldCheck, Compass, Sparkles, ShoppingBag } from 'lucide-react';
import Link from 'next/link';

type ProductPageProps = {
  params: {
    id: string;
  };
};

export default async function ProductPage({ params }: ProductPageProps) {
  const productId = parseInt(params.id, 10);
  if (isNaN(productId)) {
    notFound();
  }

  // 1. Отримуємо деталі товару, категорію та додаткові зображення
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      categoryObj: true,
      images: {
        orderBy: {
          displayOrder: 'asc'
        }
      }
    }
  });

  if (!product) {
    notFound();
  }

  // Збираємо список усіх зображень для переглядача
  const allImages = [
    product.imageUrl || '/static/uploads/products/placeholder.png',
    ...product.images.map((img: { imageUrl: string | null }) => img.imageUrl)
  ].filter(Boolean) as string[];

  // 2. Отримуємо схожі товари (у тій же категорії, крім поточного)
  const relatedProducts = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      isActive: true,
    },
    include: {
      categoryObj: {
        select: {
          name: true
        }
      }
    },
    take: 4,
    orderBy: {
      id: 'desc'
    }
  });

  return (
    <div className="flex flex-col gap-16 w-full animate-float" style={{ animationDuration: '9s' }}>
      
      {/* Хлібні крихти */}
      <nav className="text-xs text-slate-400 dark:text-slate-500 font-semibold flex items-center gap-1.5">
        <Link href="/" className="hover:text-purple-500 transition-colors">Головна</Link>
        <span>/</span>
        {product.categoryObj && (
          <>
            <Link href={`/?category=${product.categoryObj.id}`} className="hover:text-purple-500 transition-colors">
              {product.categoryObj.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-slate-600 dark:text-slate-300 truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Головний блок товару */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        
        {/* Клієнтський фото-галерея переглядач */}
        <ProductViewer images={allImages} productName={product.name} />

        {/* Деталі товару */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            {product.categoryObj && (
              <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                {product.categoryObj.name}
              </span>
            )}
            <h1 className="text-3xl md:text-4xl font-extrabold font-display leading-tight">
              {product.name}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              В наявності
            </span>
            <span className="text-xs text-slate-400">Код товару: #00{product.id}</span>
          </div>

          <div className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-t border-b border-slate-100 dark:border-slate-800 py-6">
            <h3 className="font-bold font-display text-slate-800 dark:text-slate-200 mb-2">Опис товару:</h3>
            <p className="whitespace-pre-line">
              {product.description || 'Для цього товару ще немає детального опису. Будь ласка, зверніться до нашого менеджера за додатковою інформацією.'}
            </p>
          </div>

          {/* Клієнтська кнопка покупки з вибором кількості */}
          <ProductActions 
            product={{
              id: product.id,
              name: product.name,
              main_image: product.imageUrl || '',
              department: product.department || 'reception',
            }} 
          />



        </div>
      </div>

      {/* Схожі товари */}
      {relatedProducts.length > 0 && (
        <section className="flex flex-col gap-6 pt-10 border-t border-slate-200/50 dark:border-slate-800/50">
          <h2 className="text-2xl font-bold font-display flex items-center gap-2">
            <ShoppingBag className="w-5.5 h-5.5 text-purple-500" />
            Вам також сподобається
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {relatedProducts.map((p: any) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
