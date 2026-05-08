import React from 'react';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { redirect } from 'next/navigation';
import AdminDashboardClient from '@/components/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  // 1. Перевірка авторизації та прав адміна на сервері
  const user = await getSessionUser();
  if (!user || !user.isAdmin) {
    redirect('/login?redirect=/admin');
  }

  // 2. Паралельне завантаження всіх необхідних даних з бази даних
  const [
    dbOrders,
    dbUsers,
    dbProducts,
    dbCategories,
    dbSettings
  ] = await Promise.all([
    // Отримуємо всі замовлення, сортуємо від нових до старих
    prisma.order.findMany({
      include: {
        user: {
          select: { username: true, email: true, city: true, institution: true }
        },
        items: {
          include: {
            product: { select: { id: true, name: true, imageUrl: true } }
          }
        }
      },
      orderBy: { id: 'desc' }
    }),
    // Отримуємо всіх користувачів
    prisma.user.findMany({
      orderBy: { id: 'asc' }
    }),
    // Отримуємо товари з категоріями
    prisma.product.findMany({
      include: {
        categoryObj: { select: { id: true, name: true } }
      },
      orderBy: { id: 'desc' }
    }),
    // Отримуємо всі категорії з ієрархією та лічильниками
    prisma.category.findMany({
      include: {
        parent: {
          select: { id: true, name: true }
        },
        _count: {
          select: { products: true, children: true }
        }
      },
      orderBy: { name: 'asc' }
    }),
    // Отримуємо налаштування Telegram
    prisma.settings.findMany()
  ]);

  // Перетворюємо список налаштувань у зручний плоский об'єкт
  const settings: Record<string, string> = {};
  dbSettings.forEach((item: any) => {
    settings[item.key] = item.value || '';
  });

  return (
    <div className="flex flex-col gap-8 w-full animate-float" style={{ animationDuration: '10s' }}>
      
      {/* Шапка адмінки */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-6 print:hidden">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold font-display">Панель Керування</h1>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-full bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 border border-indigo-100/30">
          🔒 Режим Адміністратора
        </div>
      </div>

      {/* Передаємо завантажені дані в інтерактивний клієнтський компонент адмін-панелі */}
      <AdminDashboardClient
        initialOrders={dbOrders as any}
        initialUsers={dbUsers as any}
        initialProducts={dbProducts as any}
        categories={dbCategories as any}
        initialSettings={settings}
      />

    </div>
  );
}
