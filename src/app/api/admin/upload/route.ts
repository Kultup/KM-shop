import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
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

    // Перевірка розміру (макс 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Файл занадто великий. Максимум 5 МБ' },
        { status: 400 }
      );
    }

    // Генеруємо унікальне ім'я файлу
    const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15);
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeName = file.name
      .replace(/\.[^/.]+$/, '')   // Видалити розширення
      .replace(/[^a-zA-Z0-9_а-яА-ЯіІїЇєЄґҐ-]/g, '_') // Безпечні символи
      .slice(0, 40);              // Обрізати довгі імена
    const fileName = `${timestamp}_${safeName}.${ext}`;

    // Шлях збереження
    const uploadDir = path.join(process.cwd(), 'public', 'static', 'uploads', 'products');
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, fileName);
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    await writeFile(filePath, buffer);

    const publicUrl = `/static/uploads/products/${fileName}`;

    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName,
    });
  } catch (error) {
    console.error('Помилка завантаження файлу:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при завантаженні' },
      { status: 500 }
    );
  }
}
