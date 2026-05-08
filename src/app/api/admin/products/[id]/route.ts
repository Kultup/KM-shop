import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

type Params = {
  params: {
    id: string;
  };
};

// PATCH: Оновити товар
export async function PATCH(request: Request, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const productId = parseInt(params.id, 10);
    if (isNaN(productId)) {
      return NextResponse.json({ error: 'Неправильний ID товару' }, { status: 400 });
    }

    const body = await request.json();
    const { name, description, imageUrl, categoryId, isActive, department } = body;

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (imageUrl !== undefined) updateData.imageUrl = imageUrl;
    if (categoryId !== undefined) updateData.categoryId = categoryId ? parseInt(categoryId, 10) : null;
    if (department !== undefined) updateData.department = department;
    if (isActive !== undefined) updateData.isActive = isActive === true;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'Немає даних для оновлення' }, { status: 400 });
    }

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: `Товар "${updatedProduct.name}" успішно оновлено!`,
      product: updatedProduct,
    });
  } catch (error) {
    console.error('Помилка оновлення товару:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при оновленні товару' },
      { status: 500 }
    );
  }
}

// DELETE: Видалити товар
export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const productId = parseInt(params.id, 10);
    if (isNaN(productId)) {
      return NextResponse.json({ error: 'Неправильний ID товару' }, { status: 400 });
    }

    await prisma.product.delete({
      where: { id: productId },
    });

    return NextResponse.json({
      success: true,
      message: 'Товар успішно видалено!',
    });
  } catch (error) {
    console.error('Помилка видалення товару:', error);
    return NextResponse.json(
      { error: 'Не вдалося видалити товар. Можливо, він вже фігурує у замовленнях.' },
      { status: 500 }
    );
  }
}
