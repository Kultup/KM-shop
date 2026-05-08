import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

// GET: Отримати повний список товарів для адмінки
export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const products = await prisma.product.findMany({
      include: {
        categoryObj: {
          select: { name: true }
        },
        _count: {
          select: { orderItems: true }
        }
      },
      orderBy: { id: 'desc' }
    });

    return NextResponse.json({ success: true, products });
  } catch (error) {
    console.error('Помилка отримання товарів:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при отриманні товарів' },
      { status: 500 }
    );
  }
}

// POST: Створити новий товар
export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const body = await request.json();
    const { name, description, imageUrl, categoryId, isActive, department } = body;

    if (!name) {
      return NextResponse.json({ error: 'Назва товару є обов\'язковою' }, { status: 400 });
    }

    const newProduct = await prisma.product.create({
      data: {
        name,
        description: description || null,
        imageUrl: imageUrl || '/static/uploads/products/placeholder.png',
        categoryId: categoryId ? parseInt(categoryId, 10) : null,
        department: department || 'reception',
        isActive: isActive !== false,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Товар успішно створено!',
      product: newProduct,
    });
  } catch (error) {
    console.error('Помилка створення товару:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при створенні товару' },
      { status: 500 }
    );
  }
}
