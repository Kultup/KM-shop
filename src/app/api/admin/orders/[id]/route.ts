import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

type Params = {
  params: {
    id: string;
  };
};

export async function PATCH(request: Request, { params }: Params) {
  try {
    // 1. Безпека
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const orderId = parseInt(params.id, 10);
    if (isNaN(orderId)) {
      return NextResponse.json({ error: 'Неправильний ID замовлення' }, { status: 400 });
    }

    const body = await request.json();
    const { status } = body;

    const allowedStatuses = ['pending', 'processing', 'completed', 'cancelled'];
    if (!allowedStatuses.includes(status)) {
      return NextResponse.json({ error: 'Неправильний статус замовлення' }, { status: 400 });
    }

    // Оновлюємо статус замовлення
    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Статус замовлення #${orderId} успішно змінено на "${status}"!`,
      order: updatedOrder,
    });
  } catch (error) {
    console.error('Помилка оновлення замовлення:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при оновленні замовлення' },
      { status: 500 }
    );
  }
}
