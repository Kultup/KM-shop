import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { hashPassword } from '@/lib/password';
import { setSession } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, email, password, city, institution } = body;

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: 'Будь ласка, заповніть усі обов\'язкові поля' },
        { status: 400 }
      );
    }

    // Перевірка, чи існує вже користувач із цим іменем
    const existingUsername = await prisma.user.findUnique({
      where: { username },
    });

    if (existingUsername) {
      return NextResponse.json(
        { error: 'Це ім\'я користувача вже зайняте' },
        { status: 400 }
      );
    }

    // Перевірка, чи існує вже користувач із цією поштою
    const existingEmail = await prisma.user.findUnique({
      where: { email },
    });

    if (existingEmail) {
      return NextResponse.json(
        { error: 'Користувач із цією електронною поштою вже зареєстрований' },
        { status: 400 }
      );
    }

    // Генеруємо Werkzeug-сумісний scrypt хеш паролю
    const passwordHash = hashPassword(password);

    // Створюємо нового користувача
    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        city: city || null,
        institution: institution || null,
        isAdmin: false, // за замовчуванням нові акаунти не є адмінами
        isBlocked: false,
      },
    });

    // Створюємо сесію та одразу авторизуємо нового користувача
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
    console.error('Помилка при реєстрації користувача:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера' },
      { status: 500 }
    );
  }
}
