import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const [orders, products, users, settings] = await Promise.all([
      prisma.order.findMany({ select: { id: true, status: true } }),
      prisma.product.findMany({ select: { id: true, isActive: true } }),
      prisma.user.findMany({ select: { id: true, isBlocked: true } }),
      prisma.settings.findMany(),
    ]);

    const settingsMap: Record<string, string> = {};
    settings.forEach((s: any) => { settingsMap[s.key] = s.value || ''; });

    return NextResponse.json({
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.status === 'pending').length,
      completedOrders: orders.filter((o) => o.status === 'completed').length,
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.isActive).length,
      totalUsers: users.length,
      blockedUsers: users.filter((u) => u.isBlocked).length,
      telegramEnabled: settingsMap.telegram_enabled === 'true',
    });
  } catch (error) {
    console.error('Помилка отримання статистики:', error);
    return NextResponse.json({ error: 'Серверна помилка' }, { status: 500 });
  }
}
