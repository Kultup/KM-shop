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
    const currentUser = await getSessionUser();
    if (!currentUser || !currentUser.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const targetUserId = parseInt(params.id, 10);
    if (isNaN(targetUserId)) {
      return NextResponse.json({ error: 'Неправильний ID користувача' }, { status: 400 });
    }

    // Запобігаємо самоблокуванню
    if (currentUser.id === targetUserId) {
      return NextResponse.json(
        { error: 'Ви не можете заблокувати або змінити права власного акаунту!' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { isBlocked, isAdmin } = body;

    const updateData: any = {};
    if (isBlocked !== undefined) {
      updateData.isBlocked = isBlocked === true;
    }
    if (isAdmin !== undefined) {
      updateData.isAdmin = isAdmin === true;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'Немає даних для оновлення' }, { status: 400 });
    }

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: `Користувача ${updatedUser.username} успішно оновлено!`,
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        isBlocked: updatedUser.isBlocked,
        isAdmin: updatedUser.isAdmin,
      },
    });
  } catch (error) {
    console.error('Помилка оновлення користувача:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при оновленні користувача' },
      { status: 500 }
    );
  }
}
