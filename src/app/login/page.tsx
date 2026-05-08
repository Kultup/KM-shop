'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useToast } from '@/components/Toast';
import { 
  User, 
  Lock, 
  Mail, 
  MapPin, 
  Building2, 
  Sparkles, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const redirectPath = searchParams.get('redirect') || '/';

  // Режим форми: 'login' або 'register'
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  // Стан для входу
  const [loginUser, setLoginUser] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Стан для реєстрації
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regCity, setRegCity] = useState('');
  const [regInstitution, setRegInstitution] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUser.trim() || !loginPassword.trim()) {
      showToast('Заповніть усі поля', 'warning');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUser.trim(),
          password: loginPassword,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        showToast(`Вітаємо, ${data.user.username}! Успішний вхід. 🎉`, 'success');
        router.push(redirectPath);
        router.refresh();
      } else {
        showToast(data.error || 'Невірний логін або пароль', 'error');
      }
    } catch (err) {
      showToast('Помилка з\'єднання з сервером', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUsername.trim() || !regEmail.trim() || !regPassword.trim()) {
      showToast('Заповніть усі обов\'язкові поля', 'warning');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: regUsername.trim(),
          email: regEmail.trim(),
          password: regPassword,
          city: regCity.trim() || null,
          institution: regInstitution.trim() || null,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        showToast('Акаунт успішно створено! Ласкаво просимо! 🌈', 'success');
        router.push(redirectPath);
        router.refresh();
      } else {
        showToast(data.error || 'Помилка реєстрації', 'error');
      }
    } catch (err) {
      showToast('Помилка з\'єднання з сервером', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md w-full mx-auto py-10 flex flex-col gap-6 animate-float" style={{ animationDuration: '7s' }}>
      
      {/* Шапка форми */}
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-500 flex items-center justify-center text-white shadow-md">
          <Sparkles className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold font-display">
          {mode === 'login' ? 'Ласкаво просимо!' : 'Реєстрація'}
        </h1>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          {mode === 'login' 
            ? 'Авторизуйтесь у казковому світі іграшок "Країна Мрій"' 
            : 'Створіть свій особистий кабінет покупця за кілька секунд'}
        </p>
      </div>

      {/* Перемикач режимів */}
      <div className="flex rounded-xl bg-slate-100 dark:bg-slate-900 border p-1">
        <button
          onClick={() => setMode('login')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
            mode === 'login' 
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-sm' 
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Вхід
        </button>
        <button
          onClick={() => setMode('register')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
            mode === 'register' 
              ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-sm' 
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Реєстрація
        </button>
      </div>

      {/* ВХІД */}
      {mode === 'login' ? (
        <form onSubmit={handleLogin} className="flex flex-col gap-4 bg-white dark:bg-[#111827] rounded-3xl p-6 border border-slate-100 dark:border-slate-800/80 shadow-sm">
          {/* Логін */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="loginUser" className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Ім'я користувача або Email:
            </label>
            <div className="relative flex items-center">
              <input
                id="loginUser"
                type="text"
                required
                placeholder="Введіть ваш логін"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                className="w-full text-sm pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <User className="w-4 h-4 text-slate-400 absolute left-4" />
            </div>
          </div>

          {/* Пароль */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="loginPassword" className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Пароль:
            </label>
            <div className="relative flex items-center">
              <input
                id="loginPassword"
                type={showLoginPassword ? 'text' : 'password'}
                required
                placeholder="Введіть ваш пароль"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full text-sm pl-11 pr-12 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-4" />
              <button
                type="button"
                onClick={() => setShowLoginPassword(!showLoginPassword)}
                className="absolute right-4 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-lg select-none"
                aria-label={showLoginPassword ? 'Сховати пароль' : 'Показати пароль'}
              >
                {showLoginPassword ? '🐵' : '🙈'}
              </button>
            </div>
          </div>

          {/* Кнопка входу */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-sm shadow-md shadow-purple-500/10 active:scale-98 transition-all disabled:opacity-50 mt-2 flex items-center justify-center gap-2"
          >
            {loading ? 'Увійти...' : 'Авторизуватися'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        /* РЕЄСТРАЦІЯ */
        <form onSubmit={handleRegister} className="flex flex-col gap-4 bg-white dark:bg-[#111827] rounded-3xl p-6 border border-slate-100 dark:border-slate-800/80 shadow-sm">
          {/* Логін */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="regUsername" className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Ім'я користувача (логін) <span className="text-rose-500">*</span>:
            </label>
            <div className="relative flex items-center">
              <input
                id="regUsername"
                type="text"
                required
                placeholder="Вигадайте логін"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                className="w-full text-sm pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <User className="w-4 h-4 text-slate-400 absolute left-4" />
            </div>
          </div>

          {/* Email */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="regEmail" className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Електронна пошта (Email) <span className="text-rose-500">*</span>:
            </label>
            <div className="relative flex items-center">
              <input
                id="regEmail"
                type="email"
                required
                placeholder="Введіть пошту"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="w-full text-sm pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-4" />
            </div>
          </div>

          {/* Пароль */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="regPassword" className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Пароль <span className="text-rose-500">*</span>:
            </label>
            <div className="relative flex items-center">
              <input
                id="regPassword"
                type={showRegPassword ? 'text' : 'password'}
                required
                placeholder="Вигадайте надійний пароль"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                className="w-full text-sm pl-11 pr-12 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-4" />
              <button
                type="button"
                onClick={() => setShowRegPassword(!showRegPassword)}
                className="absolute right-4 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-lg select-none"
                aria-label={showRegPassword ? 'Сховати пароль' : 'Показати пароль'}
              >
                {showRegPassword ? '🐵' : '🙈'}
              </button>
            </div>
          </div>

          {/* Місто */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="regCity" className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Місто (бажано):
            </label>
            <div className="relative flex items-center">
              <input
                id="regCity"
                type="text"
                placeholder="Наприклад: Київ"
                value={regCity}
                onChange={(e) => setRegCity(e.target.value)}
                className="w-full text-sm pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <MapPin className="w-4 h-4 text-slate-400 absolute left-4" />
            </div>
          </div>

          {/* Установа */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="regInstitution" className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Заклад:
            </label>
            <div className="relative flex items-center">
              <input
                id="regInstitution"
                type="text"
                placeholder="наприклад, м. Київ, Оболонь"
                value={regInstitution}
                onChange={(e) => setRegInstitution(e.target.value)}
                className="w-full text-sm pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <Building2 className="w-4 h-4 text-slate-400 absolute left-4" />
            </div>
          </div>

          {/* Кнопка створення */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-sm shadow-md shadow-purple-500/10 active:scale-98 transition-all disabled:opacity-50 mt-2 flex items-center justify-center gap-2"
          >
            {loading ? 'Реєстрація...' : 'Зареєструватися'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

    </div>
  );
}
