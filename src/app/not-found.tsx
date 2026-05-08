import React from 'react';
import Link from 'next/link';
import { Compass, Sparkles, Home, ShoppingCart } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 relative overflow-hidden">
      
      {/* Чарівне світіння на фоні */}
      <div className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-pink-500/10 via-purple-500/10 to-sky-400/10 opacity-70 filter blur-3xl animate-pulse" style={{ animationDuration: '8s' }}></div>

      <div className="relative z-10 flex flex-col items-center gap-6 max-w-lg">
        
        {/* Анімований номер 404 */}
        <div className="relative">
          <h1 className="text-9xl font-extrabold font-display bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 bg-clip-text text-transparent select-none drop-shadow-sm">
            404
          </h1>
          <Sparkles className="w-8 h-8 text-yellow-400 absolute -top-2 -right-4 animate-bounce" style={{ animationDuration: '3s' }} />
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-2xl md:text-3xl font-extrabold font-display">
            Ой! Сторінка загубилася в Країні Мрій... 🎈
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            Ми шукали скрізь — під кожною чарівною хмаринкою та за кожною веселкою, але цієї сторінки тут немає. Можливо, посилання застаріло або іграшку вже забрали до іншого закладу.
          </p>
        </div>

        {/* Швидкі корисні посилання */}
        <div className="flex flex-wrap items-center justify-center gap-4 mt-4">
          <Link
            href="/"
            className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-sm shadow-lg shadow-purple-500/25 hover:scale-105 transition-all duration-300"
          >
            <Home className="w-4 h-4" />
            На головну
          </Link>
          
          <Link
            href="/cart"
            className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 hover:scale-105 transition-all duration-300"
          >
            <ShoppingCart className="w-4 h-4 text-purple-500" />
            До кошика
          </Link>
        </div>

        {/* Декоративна порада */}
        <div className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1.5 justify-center mt-6 py-2 px-4 rounded-full bg-slate-100/50 dark:bg-slate-900/30 border border-slate-200/20 dark:border-slate-800/20">
          <Compass className="w-3.5 h-3.5 text-pink-500 animate-spin" style={{ animationDuration: '20s' }} />
          Спробуйте скористатися головним меню для пошуку потрібних іграшок
        </div>

      </div>
    </div>
  );
}
