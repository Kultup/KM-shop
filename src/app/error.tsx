'use client';

import React, { useEffect } from 'react';
import { RefreshCw, Home, AlertTriangle, MessageSquare } from 'lucide-react';
import Link from 'next/link';

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Реєстрація помилки в консолі сервера/клієнта для налагодження
    console.error('Помилка додатку (500):', error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 relative overflow-hidden">
      
      {/* Чарівне світіння на фоні */}
      <div className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-rose-500/10 via-amber-500/10 to-purple-500/10 opacity-70 filter blur-3xl animate-pulse" style={{ animationDuration: '8s' }}></div>

      <div className="relative z-10 flex flex-col items-center gap-6 max-w-lg">
        
        {/* Іконка попередження */}
        <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/20 text-rose-500 flex items-center justify-center shadow-lg shadow-rose-500/10 animate-bounce" style={{ animationDuration: '3s' }}>
          <AlertTriangle className="w-8 h-8" />
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold font-display">
            Ой-ой! Сталася якась помилка... 🛠️
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            Наші чарівні ельфи вже поспішають виправити цю ситуацію! Щось пішло не так під час обробки запиту. Спробуйте оновити сторінку або повернутися на головну.
          </p>
          {error.digest && (
            <span className="text-[10px] font-mono font-semibold px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-500 max-w-max mx-auto mt-2 select-all">
              ID помилки: {error.digest}
            </span>
          )}
        </div>

        {/* Дії для виправлення */}
        <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
          <button
            onClick={() => reset()}
            className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-sm shadow-lg shadow-purple-500/25 hover:scale-105 transition-all duration-300"
          >
            <RefreshCw className="w-4 h-4" />
            Спробувати знову
          </button>
          
          <Link
            href="/"
            className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-300"
          >
            <Home className="w-4 h-4 text-purple-500" />
            На головну
          </Link>
        </div>

        {/* Контакти менеджера */}
        <div className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1.5 justify-center mt-6 py-2 px-4 rounded-full bg-slate-100/50 dark:bg-slate-900/30 border border-slate-200/20 dark:border-slate-800/20">
          <MessageSquare className="w-3.5 h-3.5 text-pink-500" />
          Якщо помилка повторюється, будь ласка, повідомте нашого адміністратора
        </div>

      </div>
    </div>
  );
}
