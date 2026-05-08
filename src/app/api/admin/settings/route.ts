import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    // 1. Безпека: перевіряємо, чи користувач адмін
    const user = await getSessionUser();
    if (!user || !user.isAdmin) {
      return NextResponse.json({ error: 'Доступ заборонено' }, { status: 403 });
    }

    const body = await request.json();
    const { telegram_bot_token, telegram_chat_id, telegram_enabled } = body;

    // Оновлюємо або створюємо налаштування в транзакції
    await prisma.$transaction([
      prisma.settings.upsert({
        where: { key: 'telegram_bot_token' },
        update: { value: telegram_bot_token || '' },
        create: { key: 'telegram_bot_token', value: telegram_bot_token || '' },
      }),
      prisma.settings.upsert({
        where: { key: 'telegram_chat_id' },
        update: { value: telegram_chat_id || '' },
        create: { key: 'telegram_chat_id', value: telegram_chat_id || '' },
      }),
      prisma.settings.upsert({
        where: { key: 'telegram_enabled' },
        update: { value: String(telegram_enabled === true || telegram_enabled === 'true') },
        create: { key: 'telegram_enabled', value: String(telegram_enabled === true || telegram_enabled === 'true') },
      }),
    ]);

    return NextResponse.json({ success: true, message: 'Налаштування успішно збережено!' });
  } catch (error) {
    console.error('Помилка збереження налаштувань:', error);
    return NextResponse.json(
      { error: 'Внутрішня помилка сервера при збереженні налаштувань' },
      { status: 500 }
    );
  }
}
