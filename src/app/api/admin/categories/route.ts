import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

// GET: Отримати всі категорії з підрахунком товарів та підкатегорій
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const categories = await prisma.category.findMany({
      include: {
        parent: {
          select: { id: true, name: true }
        },
        _count: {
          select: { products: true, children: true }
        }
      },
      orderBy: { name: 'asc' }
    });

    return NextResponse.json({ success: true, categories });
  } catch (error) {
    console.error('Помилка отримання категорій:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при отриманні категорій' },
      { status: 500 }
    );
  }
}

// POST: Створити нову категорію
export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const body = await request.json();
    const { name, parentId, department } = body;

    if (!name || name.trim() === '') {
      return NextResponse.json({ error: "Назва категорії є обов'язковою" }, { status: 400 });
    }

    // Перевірка на унікальність імені
    const existing = await prisma.category.findUnique({
      where: { name: name.trim() }
    });
    if (existing) {
      return NextResponse.json({ error: 'Категорія з такою назвою вже існує' }, { status: 400 });
    }

    const parentIdValue = parentId ? parseInt(parentId, 10) : null;

    const newCategory = await prisma.category.create({
      data: {
        name: name.trim(),
        department: department || 'reception',
        ...(parentIdValue ? { parent: { connect: { id: parentIdValue } } } : {}),
      },
      include: {
        parent: {
          select: { id: true, name: true }
        },
        _count: {
          select: { products: true, children: true }
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Категорію успішно створено!',
      category: newCategory
    });
  } catch (error) {
    console.error('Помилка створення категорії:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при створенні категорії' },
      { status: 500 }
    );
  }
}
