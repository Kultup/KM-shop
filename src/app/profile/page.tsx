'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/Toast';
import { 
  User, 
  Mail, 
  MapPin, 
  Building2, 
  Save, 
  Loader2, 
  ArrowLeft,
  Lock,
  Camera
} from 'lucide-react';
import { getAvatarForUser } from '@/lib/avatar';

type UserProfile = {
  id: number;
  username: string;
  email: string;
  city: string | null;
  institution: string | null;
  avatarUrl?: string | null;
};

export default function ProfilePage() {
  const { showToast } = useToast();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);

  const [username, setUsername] = useState('');
  const [city, setCity] = useState('');
  const [institution, setInstitution] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            setUser(data.user);
            setUsername(data.user.username || '');
            setCity(data.user.city || '');
            setInstitution(data.user.institution || '');
            setAvatarUrl(data.user.avatarUrl || null);
          } else {
            showToast('Будь ласка, авторизуйтесь для перегляду профілю', 'error');
            router.push('/login');
          }
        }
      } catch (error) {
        console.error('Помилка завантаження профілю:', error);
        showToast('Помилка з\'єднання з сервером', 'error');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [router, showToast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      showToast('Ім\'я користувача обов\'язкове', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          city: city.trim() || null,
          institution: institution.trim() || null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, 'success');
        setUser(data.user);
        // Refresh the router so other components like Header reload and get the updated info
        router.refresh();
      } else {
        showToast(data.error || 'Помилка збереження даних', 'error');
      }
    } catch (error) {
      console.error('Помилка збереження профілю:', error);
      showToast('Помилка з\'єднання з сервером', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Перевірка розміру (макс 3MB)
    if (file.size > 3 * 1024 * 1024) {
      showToast('Файл занадто великий. Максимум 3 МБ', 'warning');
      return;
    }

    // Перевірка типу
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      showToast('Непідтримуваний формат. Дозволені: JPG, PNG, WEBP', 'warning');
      return;
    }

    setUploadingAvatar(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/user/upload-avatar', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setAvatarUrl(data.avatarUrl);
        showToast(data.message, 'success');
        
        // Оновимо також локального користувача
        if (user) {
          setUser({ ...user, avatarUrl: data.avatarUrl });
        }
        
        // Оновимо сторінку, щоб оновилась шапка
        router.refresh();
      } else {
        showToast(data.error || 'Помилка при завантаженні фото', 'error');
      }
    } catch (err) {
      console.error('Помилка завантаження фото:', err);
      showToast('Помилка зв\'язку з сервером', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        <p className="text-sm font-medium text-slate-500 animate-pulse">Завантаження профілю...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950/40 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-6">
        
        {/* Кнопка Повернутись */}
        <Link 
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Повернутися на головну
        </Link>

        {/* Картка профілю */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Декоративна шапка */}
          <div className="h-32 bg-gradient-to-r from-indigo-500 to-purple-600 relative flex items-end px-8 pb-4">
            <div className="absolute -bottom-12 left-8 p-1.5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100/50 dark:border-slate-800 shadow-lg">
              <div 
                onClick={() => !uploadingAvatar && fileInputRef.current?.click()}
                className="w-20 h-20 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer relative overflow-hidden group hover:opacity-95 transition-all"
                title="Змінити фото профілю"
              >
                {uploadingAvatar ? (
                  <div className="flex flex-col items-center justify-center gap-1">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600 dark:text-indigo-400" />
                  </div>
                ) : avatarUrl ? (
                  <img src={avatarUrl} alt={username} className="w-full h-full object-cover rounded-xl" />
                ) : (
                  (() => {
                    const avatar = getAvatarForUser(username);
                    return (
                      <div className={`w-full h-full rounded-xl bg-gradient-to-tr ${avatar.gradient} flex items-center justify-center text-3xl select-none`}>
                        {avatar.emoji}
                      </div>
                    );
                  })()
                )}
                
                {/* Hover overlay */}
                {!uploadingAvatar && (
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity duration-200">
                    <Camera className="w-4 h-4 mb-0.5" />
                    <span className="text-[9px] font-bold">Оновити</span>
                  </div>
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleAvatarUpload}
                accept="image/jpeg,image/png,image/webp,image/jpg"
                className="hidden"
              />
            </div>
          </div>

          <div className="pt-16 px-8 pb-8 space-y-6">
            
            {/* Назва та пошта */}
            <div>
              <h1 className="text-2xl font-bold font-display text-slate-800 dark:text-slate-100">{user.username}</h1>
              <p className="text-sm text-slate-400 font-medium">{user.email}</p>
            </div>

            <hr className="border-slate-100 dark:border-slate-800" />

            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Поле: Ім'я користувача */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-indigo-500" />
                  Ім'я користувача (Логін)
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full text-sm px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                  placeholder="Ваше ім'я"
                  required
                />
              </div>

              {/* Поле: Пошта (Тільки читання) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 select-none">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  Електронна пошта
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full text-sm px-4 py-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-950/20 text-slate-400 font-medium select-none cursor-not-allowed"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300">
                    <Lock className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-[10px] text-slate-400">Пошту змінити неможливо.</p>
              </div>

              {/* Поле: Місто */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  Місто доставки
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full text-sm px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                  placeholder="Введіть місто доставки"
                />
              </div>

              {/* Поле: Заклад */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                  Заклад
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full text-sm px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                  placeholder="наприклад, м. Київ, Оболонь"
                />
              </div>

              {/* Кнопка Зберегти */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/20 transition-all disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Save className="w-5 h-5" />
                  )}
                  {submitting ? 'Збереження...' : 'Зберегти зміни'}
                </button>
              </div>

            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
