import { NextResponse } from 'next/server';
import { getSessionUser, setSession } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import prisma from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Неавторизований користувач' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Файл не надано' }, { status: 400 });
    }

    // Перевірка типу файлу
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Непідтримуваний формат. Дозволені: JPG, PNG, WEBP, GIF' },
        { status: 400 }
      );
    }

    // Перевірка розміру (макс 3MB для аватара)
    if (file.size > 3 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Файл занадто великий. Максимум 3 МБ' },
        { status: 400 }
      );
    }

    // Генеруємо унікальне ім'я файлу
    const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeName = file.name
      .replace(/\.[^/.]+$/, '')   // Видалити розширення
      .replace(/[^a-zA-Z0-9_а-яА-ЯіІїЇєЄґҐ-]/g, '_') // Безпечні символи
      .slice(0, 30);              // Обрізати довгі імена
    const fileName = `user_${user.id}_${timestamp}_${safeName}.${ext}`;

    // Шлях збереження
    const uploadDir = path.join(process.cwd(), 'public', 'static', 'uploads', 'avatars');
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, fileName);
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    await writeFile(filePath, buffer);

    const publicUrl = `/static/uploads/avatars/${fileName}`;

    // Оновлюємо користувача в базі даних
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        avatarUrl: publicUrl
      } as any // Cast to any in case types aren't regenerated yet
    });

    // Оновлюємо сесію (перезаписуємо cookie з новим аватаром)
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
      message: 'Фото профілю успішно оновлено',
      avatarUrl: publicUrl
    });
  } catch (error) {
    console.error('Помилка завантаження аватара:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при завантаженні' },
      { status: 500 }
    );
  }
}
