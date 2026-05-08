import prisma from './prisma';

/**
 * Отримати значення системного налаштування з бази даних
 */
async function getSetting(key: string, defaultValue: string = ''): Promise<string> {
  try {
    const setting = await prisma.settings.findUnique({
      where: { key }
    });
    return setting?.value || defaultValue;
  } catch (e) {
    console.error(`Помилка при отриманні налаштування ${key}:`, e);
    return defaultValue;
  }
}

/**
 * Надіслати повідомлення у Telegram-чат
 */
export async function sendTelegramNotification(message: string): Promise<boolean> {
  try {
    // Зчитуємо динамічні налаштування з бази даних
    const enabled = await getSetting('telegram_enabled', 'false');
    if (enabled.toLowerCase() !== 'true') {
      console.log('ℹ️ Telegram сповіщення вимкнені у налаштуваннях.');
      return false;
    }

    const token = await getSetting('telegram_bot_token');
    const chatId = await getSetting('telegram_chat_id');

    if (!token || !chatId) {
      console.warn('⚠️ Налаштування Telegram (токен або chat_id) порожні!');
      return false;
    }

    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`❌ Помилка Telegram API: ${response.status} - ${errText}`);
      return false;
    }

    console.log('✅ Сповіщення успішно надіслано в Telegram!');
    return true;
  } catch (error) {
    console.error('❌ Помилка при відправці Telegram повідомлення:', error);
    return false;
  }
}

/**
 * Сформувати красиве повідомлення для замовлення
 */
export function formatOrderMessage(order: {
  id: number;
  user: { username: string; email: string; city?: string | null; institution?: string | null };
  city?: string | null;
  institution?: string | null;
  department?: string | null;
  items: Array<{
    quantity: number;
    comment?: string | null;
    product: { name: string };
  }>;
}): string {
  const buyerCity = order.city || order.user.city || 'Не вказано';
  const buyerInst = order.institution || order.user.institution || 'Не вказано';
  const deptLabel = order.department === 'workshop' ? '🎨 Творча Майстерня' : '🏪 Рецепція';

  let msg = `🛒 <b>Нове замовлення №${order.id}</b>\n`;
  msg += `🏢 <b>Відділ:</b> ${deptLabel}\n`;
  msg += `------------------------------------\n`;
  msg += `👤 <b>Покупець:</b> ${order.user.username} (${order.user.email})\n`;
  msg += `📍 <b>Місто:</b> ${buyerCity}\n`;
  msg += `🏢 <b>Установа:</b> ${buyerInst}\n`;
  msg += `------------------------------------\n`;
  msg += `📦 <b>Товари у замовленні:</b>\n`;

  order.items.forEach((item, index) => {
    msg += `\n${index + 1}. <b>${item.product.name}</b>\n`;
    msg += `   Кількість: ${item.quantity} шт.\n`;
    if (item.comment) {
      msg += `   📝 Коментар: <i>${item.comment}</i>\n`;
    }
  });

  msg += `\n🔗 <a href="http://localhost:3000/admin/orders/${order.id}">Переглянути в адмінці</a>`;
  return msg;
}
