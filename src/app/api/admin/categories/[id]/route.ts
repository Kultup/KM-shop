import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

type Params = {
  params: {
    id: string;
  };
};

// Рекурсивна перевірка для уникнення циклів залежностей (чи є childId нащадком potentialAncestorId)
async function isDescendant(childId: number, potentialAncestorId: number): Promise<boolean> {
  let currentId: number | null = childId;
  const visited = new Set<number>(); // Захист від зациклення

  while (currentId !== null && !visited.has(currentId)) {
    if (currentId === potentialAncestorId) {
      return true;
    }
    visited.add(currentId);

    const dbCategory: { parentId: number | null } | null = await prisma.category.findUnique({
      where: { id: currentId },
      select: { parentId: true }
    });
    currentId = dbCategory ? dbCategory.parentId : null;
  }
  return false;
}

// PATCH: Редагувати категорію за ID
export async function PATCH(request: Request, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const id = parseInt(params.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Недійсний ID категорії' }, { status: 400 });
    }

    const body = await request.json();
    const { name, parentId, department } = body;

    if (!name || name.trim() === '') {
      return NextResponse.json({ error: "Назва категорії є обов'язковою" }, { status: 400 });
    }

    const parentIdValue = parentId ? parseInt(parentId, 10) : null;

    // 1. Перевірка: категорія не може бути батьківською для самої себе
    if (parentIdValue === id) {
      return NextResponse.json({ error: 'Категорія не може бути батьківською для самої себе' }, { status: 400 });
    }

    // 2. Перевірка: нова батьківська категорія не повинна бути нащадком поточної (циклічна залежність)
    if (parentIdValue !== null) {
      const isCycle = await isDescendant(parentIdValue, id);
      if (isCycle) {
        return NextResponse.json({ error: 'Категорія не може бути підкатегорією своєї власної підкатегорії' }, { status: 400 });
      }
    }

    // 3. Перевірка унікальності назви серед інших категорій
    const existing = await prisma.category.findFirst({
      where: {
        name: name.trim(),
        NOT: { id }
      }
    });
    if (existing) {
      return NextResponse.json({ error: 'Інша категорія з такою назвою вже існує' }, { status: 400 });
    }

    const updatedCategory = await prisma.category.update({
      where: { id },
      data: {
        name: name.trim(),
        ...(department !== undefined ? { department } : {}),
        parent: parentIdValue ? { connect: { id: parentIdValue } } : { disconnect: true },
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
      message: 'Категорію успішно оновлено!',
      category: updatedCategory
    });
  } catch (error) {
    console.error('Помилка оновлення категорії:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при оновленні категорії' },
      { status: 500 }
    );
  }
}

// DELETE: Видалити категорію за ID
export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const id = parseInt(params.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Недійсний ID категорії' }, { status: 400 });
    }

    // 1. Перевірка: чи немає товарів у цій категорії
    const productsCount = await prisma.product.count({
      where: { categoryId: id }
    });
    if (productsCount > 0) {
      return NextResponse.json({ error: 'Неможливо видалити категорію, в якій є товари' }, { status: 400 });
    }

    // 2. Перевірка: чи немає підкатегорій
    const childrenCount = await prisma.category.count({
      where: { parentId: id }
    });
    if (childrenCount > 0) {
      return NextResponse.json({ error: 'Неможливо видалити категорію, яка має підкатегорії' }, { status: 400 });
    }

    await prisma.category.delete({
      where: { id }
    });

    return NextResponse.json({
      success: true,
      message: 'Категорію успішно видалено!'
    });
  } catch (error) {
    console.error('Помилка видалення категорії:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при видаленні категорії' },
      { status: 500 }
    );
  }
}
