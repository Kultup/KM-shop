import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { sendTelegramNotification, formatOrderMessage } from '@/lib/telegram';

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Авторизуйтесь, щоб оформити замовлення' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { city, institution, items, comments } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Кошик порожній або неправильний формат товарів' },
        { status: 400 }
      );
    }

    // --- КРОК 6 з плану: Авто-розділення замовлень по відділах ---

    // 1. Отримуємо department кожного товару з БД
    const productIds = items.map((i: any) => i.id);
    const productsFromDb = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, department: true },
    });
    const deptMap: Record<number, string> = {};
    productsFromDb.forEach((p) => {
      deptMap[p.id] = p.department || 'reception';
    });

    // 2. Групуємо items по відділах
    //    Товари з department="both" -> визначаємо по поточному перемикачу (передається з кошика)
    //    або за замовчуванням до 'reception'
    const grouped: Record<string, typeof items> = {};

    for (const item of items) {
      let dept = deptMap[item.id] || item.department || 'reception';
      
      // Товари "both" — відносимо до відділу, зазначеного в кошику клієнта
      if (dept === 'both') {
        dept = item.department || 'reception';
      }
      // Нормалізуємо — лише reception або workshop
      if (dept !== 'workshop') dept = 'reception';
      
      if (!grouped[dept]) grouped[dept] = [];
      grouped[dept].push(item);
    }

    const departments = Object.keys(grouped);

    // 3. Створюємо окремі замовлення для кожного відділу
    const createdOrderIds: number[] = [];

    const orderResults = await prisma.$transaction(async (tx) => {
      const orders = [];

      for (const dept of departments) {
        const deptItems = grouped[dept];

        // Створюємо замовлення з відділом
        const order = await tx.order.create({
          data: {
            userId: user.id,
            status: 'pending',
            department: dept,
            city: city || user.city || null,
            institution: institution || user.institution || null,
          },
        });

        // Створюємо товари замовлення
        const orderItemsData = deptItems.map((item: any) => {
          const itemComment = comments && comments[item.id] ? comments[item.id] : null;
          return {
            orderId: order.id,
            productId: item.id,
            quantity: item.quantity,
            comment: itemComment,
          };
        });

        await tx.orderItem.createMany({
          data: orderItemsData,
        });

        orders.push(order);
      }

      // Очищуємо кошик користувача в БД
      await tx.cartItem.deleteMany({
        where: { userId: user.id },
      });

      return orders;
    });

    // 4. Надсилаємо Telegram сповіщення для кожного замовлення
    for (const order of orderResults) {
      createdOrderIds.push(order.id);

      const fullOrder = await prisma.order.findUnique({
        where: { id: order.id },
        include: {
          user: {
            select: {
              username: true,
              email: true,
              city: true,
              institution: true,
            }
          },
          items: {
            include: {
              product: {
                select: {
                  name: true,
                }
              }
            }
          }
        }
      });

      if (fullOrder) {
        const msg = formatOrderMessage(fullOrder as any);
        sendTelegramNotification(msg).catch((err) => {
          console.error('Помилка відправки Telegram сповіщення:', err);
        });
      }
    }

    // 5. Повертаємо результат
    const isSplit = createdOrderIds.length > 1;

    return NextResponse.json({
      success: true,
      orderId: createdOrderIds[0], // Для зворотної сумісності
      orderIds: createdOrderIds,
      orderCount: createdOrderIds.length,
      isSplit,
      message: isSplit
        ? `Створено ${createdOrderIds.length} замовлення (по одному на кожен відділ)`
        : 'Замовлення успішно створене!',
    });

  } catch (error) {
    console.error('Помилка оформлення замовлення:', error);
    return NextResponse.json(
      { error: 'Сталася помилка при оформленні замовлення' },
      { status: 500 }
    );
  }
}
