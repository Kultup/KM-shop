'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useTheme } from '@/context/ThemeContext';
import { useCart } from '@/context/CartContext';
import { useDepartment } from '@/context/DepartmentContext';
import { useToast } from '@/components/Toast';
import TransparentImage from './TransparentImage';
import { getAvatarForUser } from '@/lib/avatar';
import { 
  ShoppingCart, 
  User, 
  Search, 
  Menu, 
  X, 
  Sun, 
  Moon, 
  LogOut, 
  ShieldCheck, 
  ShoppingBag, 
  Sparkles,
  Paintbrush,
  Store
} from 'lucide-react';

type HeaderProps = {
  user: {
    id: number;
    username: string;
    email: string;
    isAdmin: boolean;
    avatarUrl?: string | null;
  } | null;
};

export default function Header({ user }: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { cartCount } = useCart();
  const { department, setDepartment } = useDepartment();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const isAuthPage = pathname === '/login';
  
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Програмна перевірка наявності логотипу для уникнення race condition при SSR гідратації
  useEffect(() => {
    const img = new window.Image();
    img.src = '/static/logo.png';
    img.onload = () => setLogoError(false);
    img.onerror = () => setLogoError(true);
  }, []);

  // Слідкуємо за прокруткою сторінки для додавання тіні/ефекту скла
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Синхронізуємо поле пошуку зі статус-баром URL
  useEffect(() => {
    const q = searchParams.get('q');
    if (q) {
      setSearchQuery(q);
    }
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/');
    }
    setIsOpen(false);
  };

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        showToast('Ви успішно вийшли з системи', 'success');
        router.push('/');
        router.refresh();
      } else {
        showToast('Не вдалося вийти з системи', 'error');
      }
    } catch (e) {
      showToast('Сталася технічна помилка', 'error');
    }
  };

  return (
    <header className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 print:hidden ${
      scrolled 
        ? 'py-3 shadow-lg bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50' 
        : 'py-5 bg-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 md:px-8 flex items-center justify-between">
        
        {/* Логотип */}
        <Link href="/" className="flex items-center group" aria-label="Головна сторінка Країна Мрій">
          {!logoError ? (
            <img 
              src="/static/logo.png" 
              alt="Країна Мрій Лого" 
              className="h-9 md:h-11 w-auto object-contain group-hover:scale-103 transition-transform duration-300"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pink-500/10 to-purple-500/10 border border-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-all duration-300 shadow-sm">
              <Sparkles className="w-5 h-5 text-pink-500 animate-pulse" />
            </div>
          )}
        </Link>

        {/* Перемикач відділу */}
        {!isAuthPage && (
          <div className="hidden md:flex items-center rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200/50 dark:border-slate-700/50 p-0.5 gap-0.5">
            <button
              onClick={() => setDepartment('workshop')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 ${
                department === 'workshop'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              Майстерня
            </button>
            <button
              onClick={() => setDepartment('reception')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 ${
                department === 'reception'
                  ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-sm shadow-purple-500/20'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              Рецепція
            </button>
          </div>
        )}

        {/* Десктопний пошук */}
        {!isAuthPage && (
          <form onSubmit={handleSearch} className="hidden md:flex items-center relative max-w-md w-full mx-8">
            <input
              type="text"
              placeholder="Яку іграшку шукаємо сьогодні? 🧸"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 dark:focus:ring-purple-400 focus:border-transparent transition-all"
            />
            <Search className="w-5 h-5 text-slate-400 absolute left-4" />
          </form>
        )}

        {/* Десктопні кнопки */}
        <nav className="hidden md:flex items-center gap-4">

          {/* Кошик */}
          <Link 
            href="/cart" 
            className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-slate-600 dark:text-slate-300 relative flex items-center"
            title="Перейти до кошика"
          >
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center animate-bounce">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Авторизація / Адмін панель */}
          {user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200 dark:border-slate-800">
              {user.isAdmin && (
                <Link 
                  href="/admin" 
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full bg-indigo-500 text-white hover:bg-indigo-600 transition-colors shadow-sm shadow-indigo-500/20"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Панель
                </Link>
              )}
              <Link
                href="/profile"
                className="w-9 h-9 rounded-full border border-slate-200/60 dark:border-slate-800 hover:scale-105 overflow-hidden flex items-center justify-center transition-all"
                title="Мій Профіль"
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.username} className="w-full h-full object-cover" />
                ) : (
                  (() => {
                    const avatar = getAvatarForUser(user.username);
                    return (
                      <div className={`w-full h-full bg-gradient-to-tr ${avatar.gradient} flex items-center justify-center text-base select-none`}>
                        {avatar.emoji}
                      </div>
                    );
                  })()
                )}
              </Link>
              <div className="flex flex-col text-right">
                <Link
                  href="/profile"
                  className="text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                  title="Перейти до профілю"
                >
                  {user.username}
                </Link>
                {user.isAdmin && (
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    Адміністратор
                  </span>
                )}
              </div>
              <button
                onClick={handleLogout}
                className="p-2.5 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-500 transition-colors"
                title="Вийти з профілю"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link 
              href="/login" 
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition-all shadow-sm"
            >
              <User className="w-4 h-4" />
              Вхід
            </Link>
          )}
        </nav>

        {/* Мобільні елементи керування (гамбургер меню) */}
        <div className="flex items-center gap-2 md:hidden">

          <Link href="/cart" className="p-2.5 text-slate-600 relative">
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 bg-pink-500 text-white text-[9px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>

          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-2 text-slate-600 dark:text-slate-300"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

      </div>

      {/* Мобільне меню */}
      {isOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-white dark:bg-[#0b0f19] border-b border-slate-200 dark:border-slate-800 shadow-2xl p-4 flex flex-col gap-4 transition-all animate-float">
          {/* Пошук */}
          {!isAuthPage && (
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                placeholder="Шукати іграшки... 🧸"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </form>
          )}

          {/* Перемикач відділу (мобільний) */}
          {!isAuthPage && (
            <div className="flex items-center rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/50 dark:border-slate-700/50 p-1 gap-1">
              <button
                onClick={() => { setDepartment('workshop'); setIsOpen(false); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all ${
                  department === 'workshop'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                Майстерня
              </button>
              <button
                onClick={() => { setDepartment('reception'); setIsOpen(false); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold transition-all ${
                  department === 'reception'
                    ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                Рецепція
              </button>
            </div>
          )}

          {/* Користувач / Адмінка у мобільному меню */}
          {user ? (
            <div className="flex flex-col gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900">
              <div className="flex justify-between items-center">
                <div className="flex flex-col">
                  <Link 
                    href="/profile"
                    onClick={() => setIsOpen(false)}
                    className="text-sm font-bold hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex items-center gap-1.5"
                  >
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.username} className="w-5 h-5 rounded-md object-cover border border-slate-200/50 dark:border-slate-800" />
                    ) : (
                      (() => {
                        const avatar = getAvatarForUser(user.username);
                        return (
                          <div className={`w-5 h-5 rounded-md bg-gradient-to-tr ${avatar.gradient} flex items-center justify-center text-[10px] select-none border border-slate-200/30 dark:border-slate-800`}>
                            {avatar.emoji}
                          </div>
                        );
                      })()
                    )}
                    {user.username}
                  </Link>
                  <span className="text-[10px] text-slate-400">{user.email}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 text-xs text-rose-500 hover:text-rose-600 font-semibold"
                >
                  <LogOut className="w-4 h-4" />
                  Вийти
                </button>
              </div>
              {user.isAdmin && (
                <Link 
                  href="/admin" 
                  onClick={() => setIsOpen(false)}
                  className="mt-2 flex items-center justify-center gap-1.5 w-full py-2.5 text-sm font-semibold rounded-lg bg-indigo-500 text-white hover:bg-indigo-600 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Панель адміністратора
                </Link>
              )}
            </div>
          ) : (
            <Link 
              href="/login" 
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 text-sm font-semibold"
            >
              <User className="w-4 h-4" />
              Ввійти у профіль
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
