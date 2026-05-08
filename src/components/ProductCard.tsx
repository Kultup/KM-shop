'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/components/Toast';
import { ShoppingCart, Eye } from 'lucide-react';

type ProductCardProps = {
  product: {
    id: number;
    name: string;
    description: string | null;
    imageUrl: string | null;
    categoryObj?: { name: string } | null;
    department?: string;
  };
};

export default function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault(); // Запобігаємо переходу за посиланням
    addToCart({
      id: product.id,
      name: product.name,
      main_image: product.imageUrl || '',
      department: product.department || 'reception',
    });
    showToast(`🧸 ${product.name} додано до вашого кошика!`, 'success');
  };

  // Вирішення проблеми шляху до картинки
  const displayImage = product.imageUrl || '/static/uploads/products/placeholder.png';

  return (
    <div className="group rounded-3xl bg-white dark:bg-[#111827] border border-slate-100 dark:border-slate-800/80 hover:border-purple-300 dark:hover:border-purple-900/50 hover:shadow-2xl hover:-translate-y-1.5 transition-all-300 overflow-hidden flex flex-col h-full premium-shadow">
      
      {/* Секція Зображення з ховер-ефектами */}
      <Link href={`/product/${product.id}`} className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-50 dark:bg-slate-900">
        <img
          src={displayImage}
          alt={product.name}
          className="object-cover w-full h-full group-hover:scale-108 transition-all duration-500 ease-out"
          loading="lazy"
        />
        
        {/* Градієнтне накладення для ховеру */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
          <span className="w-10 h-10 rounded-full bg-white text-slate-800 flex items-center justify-center hover:scale-110 transition-transform shadow">
            <Eye className="w-4.5 h-4.5" />
          </span>
        </div>

        {/* Категорія над товаром */}
        {product.categoryObj && (
          <span className="absolute top-3 left-3 px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-md shadow-sm">
            {product.categoryObj.name}
          </span>
        )}
      </Link>

      {/* Інформація про товар */}
      <div className="p-5 flex flex-col flex-grow">
        <Link href={`/product/${product.id}`} className="block mb-2">
          <h3 className="text-base font-bold font-display group-hover:text-purple-500 transition-colors line-clamp-1">
            {product.name}
          </h3>
        </Link>
        
        <p className="text-xs text-slate-400 dark:text-slate-500 line-clamp-2 leading-relaxed mb-4 flex-grow">
          {product.description || 'Опис дитячого товару незабаром з\'явиться у нашій чарівній крамничці.'}
        </p>

        {/* Секція Кнопки */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-400">
            В наявності ✨
          </span>
          <button
            onClick={handleAdd}
            className="flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 hover:bg-purple-600 dark:hover:bg-purple-600 hover:text-white dark:hover:text-white transition-all duration-300 shadow-sm"
          >
            <ShoppingCart className="w-4 h-4" />
            В кошик
          </button>
        </div>
      </div>

    </div>
  );
}
