import { NextResponse } from 'next/server';
import { getSessionUser, setSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function PUT(request: Request) {
  try {
    const user = await getSessionUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Неавторизований користувач' }, { status: 401 });
    }

    const body = await request.json();
    const { username, city, institution } = body;

    if (!username || username.trim() === '') {
      return NextResponse.json({ error: "Ім'я користувача не може бути порожнім" }, { status: 400 });
    }

    // Перевіряємо, чи нікнейм вже зайнятий іншим користувачем
    if (username !== user.username) {
      const existingUser = await prisma.user.findUnique({
        where: { username },
      });
      if (existingUser) {
        return NextResponse.json({ error: "Ім'я користувача вже зайняте" }, { status: 400 });
      }
    }

    // Оновлюємо користувача в базі даних
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        username: username.trim(),
        city: city ? city.trim() : null,
        institution: institution ? institution.trim() : null,
      },
    });

    // Оновлюємо сесію (перезаписуємо cookie)
    const sessionData = {
      id: updatedUser.id,
      username: updatedUser.username,
      email: updatedUser.email,
      isAdmin: updatedUser.isAdmin,
      city: updatedUser.city,
      institution: updatedUser.institution,
      avatarUrl: (updatedUser as any).avatarUrl || null,
    };

    setSession(sessionData);

    return NextResponse.json({
      success: true,
      message: 'Профіль успішно оновлено',
      user: {
        username: updatedUser.username,
        email: updatedUser.email,
        city: updatedUser.city,
        institution: updatedUser.institution,
        avatarUrl: (updatedUser as any).avatarUrl || null,
      },
    });
  } catch (error) {
    console.error('Помилка оновлення профілю:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера' },
      { status: 500 }
    );
  }
}
