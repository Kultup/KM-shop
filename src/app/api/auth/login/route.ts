import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyPassword } from '@/lib/password';
import { setSession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json(
        { error: 'Вкажіть ім\'я користувача та пароль' },
        { status: 400 }
      );
    }

    // Шукаємо користувача за ім'ям або електронною поштою
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: username },
          { email: username },
        ],
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Невірне ім\'я користувача або пароль' },
        { status: 401 }
      );
    }

    // Перевіряємо, чи користувача не заблоковано
    if (user.isBlocked) {
      return NextResponse.json(
        { error: 'Ваш акаунт заблоковано адміністратором' },
        { status: 403 }
      );
    }

    // Перевіряємо пароль через сумісний верифікатор
    const isPasswordCorrect = verifyPassword(password, user.passwordHash);
    
    if (!isPasswordCorrect) {
      return NextResponse.json(
        { error: 'Невірне ім\'я користувача або пароль' },
        { status: 401 }
      );
    }

    // Створюємо сесію
    const sessionData = {
      id: user.id,
      username: user.username,
      email: user.email,
      isAdmin: user.isAdmin,
      city: user.city,
      institution: user.institution,
      avatarUrl: (user as any).avatarUrl || null,
    };

    setSession(sessionData);

    return NextResponse.json({
      success: true,
      user: {
        username: user.username,
        email: user.email,
        isAdmin: user.isAdmin,
        avatarUrl: (user as any).avatarUrl || null,
      }
    });

  } catch (error) {
    console.error('Помилка при спробі авторизації:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера' },
      { status: 500 }
    );
  }
}
