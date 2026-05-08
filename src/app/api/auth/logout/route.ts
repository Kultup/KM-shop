import { NextResponse } from 'next/server';
import { destroySession } from '@/lib/auth';

export async function POST() {
  try {
    destroySession();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Помилка при виході з системи:', error);
    return NextResponse.json(
      { error: 'Не вдалося вийти з системи' },
      { status: 500 }
    );
  }
}
