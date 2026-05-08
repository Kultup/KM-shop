'use client';

import React, { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/components/Toast';
import { ShoppingCart, Plus, Minus } from 'lucide-react';

type ProductViewerProps = {
  images: string[];
  productName: string;
};

export default function ProductViewer({ images, productName }: ProductViewerProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  const activeImage = images[activeIdx] || '/static/uploads/products/placeholder.png';

  return (
    <div className="flex flex-col gap-4">
      {/* Головне велике зображення */}
      <div className="relative aspect-[4/3] rounded-[24px] overflow-hidden bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 shadow-md">
        <img
          src={activeImage}
          alt={productName}
          className="object-cover w-full h-full transition-all duration-300"
        />
      </div>

      {/* Рядок мініатюр (якщо більше ніж 1 зображення) */}
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setActiveIdx(idx)}
              className={`relative w-20 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-slate-50 border transition-all ${
                activeIdx === idx 
                  ? 'border-purple-500 ring-2 ring-purple-500/20 shadow' 
                  : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={img}
                alt={`${productName} thumbnail ${idx + 1}`}
                className="object-cover w-full h-full"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type ActionsProps = {
  product: {
    id: number;
    name: string;
    main_image: string;
    department?: string;
  };
};

export function ProductActions({ product }: ActionsProps) {
  const [qty, setQty] = useState(1);
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const handleAdd = () => {
    addToCart(product, qty);
    showToast(`🧸 ${product.name} (x${qty}) додано до вашого кошика!`, 'success');
  };

  const increment = () => setQty((prev) => prev + 1);
  const decrement = () => setQty((prev) => (prev > 1 ? prev - 1 : 1));

  return (
    <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center mt-4">
      {/* Лічильник кількості */}
      <div className="flex items-center justify-between rounded-2xl bg-slate-100/70 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/80 p-1 max-w-[150px] w-full">
        <button
          onClick={decrement}
          className="p-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 hover:shadow-sm transition-all"
        >
          <Minus className="w-4 h-4" />
        </button>
        <span className="font-bold text-sm text-slate-800 dark:text-slate-200 w-8 text-center select-none">
          {qty}
        </span>
        <button
          onClick={increment}
          className="p-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 hover:shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Кнопка купити */}
      <button
        onClick={handleAdd}
        className="flex-1 flex items-center justify-center gap-2.5 py-4 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-sm shadow-lg shadow-purple-500/20 active:scale-98 hover:scale-101 transition-all duration-150"
      >
        <ShoppingCart className="w-5 h-5" />
        Додати до кошика
      </button>
    </div>
  );
}


