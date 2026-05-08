'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/components/Toast';
import { 
  Trash2, 
  Minus, 
  Plus, 
  ShoppingBag, 
  MapPin, 
  Building2, 
  CheckCircle, 
  Lock, 
  MessageSquare,
  Sparkles,
  AlertCircle
} from 'lucide-react';

type UserProfile = {
  id: number;
  username: string;
  email: string;
  city: string | null;
  institution: string | null;
};

export default function CartPage() {
  const { cart, updateQuantity, removeFromCart, clearCart } = useCart();
  const { showToast } = useToast();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Поля форми оформлення замовлення
  const [city, setCity] = useState('');
  const [institution, setInstitution] = useState('');
  const [comments, setComments] = useState<Record<number, string>>({});

  // Стан успішного замовлення
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [createdOrderIds, setCreatedOrderIds] = useState<number[]>([]);
  const [wasSplit, setWasSplit] = useState(false);

  // Завантажуємо дані користувача для оформлення замовлення
  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            setUser(data.user);
            setIsAuthenticated(true);
            setCity(data.user.city || '');
            setInstitution(data.user.institution || '');
          }
        }
      } catch (e) {
        console.error('Помилка завантаження профілю:', e);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const handleCommentChange = (productId: number, text: string) => {
    setComments((prev) => ({
      ...prev,
      [productId]: text,
    }));
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Увійдіть в систему, щоб оформити замовлення', 'warning');
      return;
    }

    if (cart.length === 0) {
      showToast('Кошик порожній', 'warning');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city,
          institution,
          items: cart,
          comments,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setCreatedOrderIds(data.orderIds || [data.orderId]);
        setWasSplit(data.isSplit || false);
        setOrderSuccess(true);
        clearCart();
        showToast(
          data.isSplit 
            ? `Створено ${data.orderCount} замовлення по відділах! 🎉`
            : 'Замовлення успішно оформлено! 🎉',
          'success'
        );
      } else {
        showToast(data.error || 'Помилка при оформленні', 'error');
      }
    } catch (err) {
      showToast('Помилка з\'єднання з сервером', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // 1. Стан успішного створення замовлення
  if (orderSuccess) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 gap-6 max-w-md mx-auto animate-float" style={{ animationDuration: '6s' }}>
        <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/10">
          <CheckCircle className="w-10 h-10" />
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold font-display">Дякуємо за замовлення!</h1>
          {wasSplit ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Товари з різних відділів автоматично розділені на <span className="font-bold text-slate-800 dark:text-slate-200">{createdOrderIds.length} замовлення</span>:
              </p>
              <div className="flex flex-col gap-1.5 mt-1">
                {createdOrderIds.map((id, idx) => (
                  <span key={id} className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    📦 Замовлення #{String(id).padStart(3, '0')}
                  </span>
                ))}
              </div>

            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Ваше замовлення <span className="font-bold text-slate-800 dark:text-slate-200">#{String(createdOrderIds[0] || 0).padStart(3, '0')}</span> успішно зареєстроване. Наш чарівний менеджер вже перевіряє наявність іграшок та невдовзі надішле сповіщення!
            </p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full mt-4">
          <Link
            href="/"
            className="flex-1 px-6 py-3.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm text-center shadow-md shadow-purple-500/10 transition-transform hover:scale-101"
          >
            Повернутися до каталогу
          </Link>
        </div>
      </div>
    );
  }

  // 2. Порожній кошик
  if (cart.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-20 gap-4 max-w-sm mx-auto">
        <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-400">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-bold font-display">Кошик порожній 🧸</h3>
          <p className="text-xs text-slate-400 dark:text-slate-500">
            Ви ще не обрали жодної іграшки. Перейдіть до нашого каталогу, щоб знайти найкращий подарунок!
          </p>
        </div>
        <Link 
          href="/" 
          className="px-6 py-3 rounded-full bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition-colors mt-2 shadow-sm"
        >
          Шукати іграшки
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
      
      {/* Ліва частина: Товари у кошику */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        <h1 className="text-2xl md:text-3xl font-extrabold font-display">Ваш Кошик</h1>
        
        {(() => {
          // Групуємо товари за відділом
          const receptionItems = cart.filter(i => (i.department || 'reception') === 'reception' || (i.department || 'reception') === 'both');
          const workshopItems = cart.filter(i => (i.department || 'reception') === 'workshop' || (i.department || 'reception') === 'both');
          // Товари що тільки в "both" і не потрапили в жодну групу
          const hasMixed = receptionItems.length > 0 && workshopItems.length > 0;
          const groups: { key: string; label: string; emoji: string; color: string; borderColor: string; bgColor: string; items: typeof cart }[] = [];
          
          if (receptionItems.length > 0) {
            groups.push({
              key: 'reception',
              label: 'Рецепція',
              emoji: '🏪',
              color: 'text-purple-600',
              borderColor: 'border-purple-200',
              bgColor: 'bg-purple-50',
              items: receptionItems,
            });
          }
          if (workshopItems.length > 0) {
            groups.push({
              key: 'workshop',
              label: 'Творча Майстерня',
              emoji: '🎨',
              color: 'text-amber-600',
              borderColor: 'border-amber-200',
              bgColor: 'bg-amber-50',
              items: workshopItems,
            });
          }

          // Якщо тільки один відділ — без заголовків секцій
          if (!hasMixed) {
            return (
              <div className="flex flex-col gap-4 bg-white dark:bg-[#111827] rounded-3xl p-6 border border-slate-100 dark:border-slate-800/80 shadow-sm">
                {cart.map((item) => (
                  <div 
                    key={item.id} 
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 last:pb-0 border-b last:border-0 border-slate-100 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-4 flex-grow">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-900 border flex-shrink-0">
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex flex-col">
                        <Link href={`/product/${item.id}`} className="text-sm font-bold text-slate-800 dark:text-slate-200 hover:text-purple-600 transition-colors line-clamp-1">
                          {item.name}
                        </Link>
                        <span className="text-[10px] text-slate-400">Код: #00{item.id}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 justify-between w-full sm:w-auto">
                      <div className="flex items-center justify-between rounded-xl bg-slate-100 dark:bg-slate-900 border p-1 max-w-[110px] w-full">
                        <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-500">
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-bold text-xs text-slate-800 dark:text-slate-200 text-center select-none w-6">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-500">
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-colors" title="Видалити">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            );
          }

          // Якщо мікс відділів — розділяємо візуально
          return (
            <div className="flex flex-col gap-5">
              {groups.map((group) => (
                <div key={group.key} className={`rounded-3xl bg-white dark:bg-[#111827] border ${group.borderColor} dark:border-slate-800/80 shadow-sm overflow-hidden`}>
                  {/* Заголовок секції */}
                  <div className={`flex items-center gap-2 px-6 py-3 ${group.bgColor} dark:bg-slate-900/50 border-b ${group.borderColor} dark:border-slate-800`}>
                    <span className="text-lg">{group.emoji}</span>
                    <span className={`text-xs font-extrabold uppercase tracking-wider ${group.color}`}>
                      {group.label}
                    </span>
                    <span className="text-[10px] text-slate-400 ml-auto">{group.items.length} товар(ів)</span>
                  </div>
                  
                  {/* Список товарів у групі */}
                  <div className="p-6 flex flex-col gap-4">
                    {group.items.map((item) => (
                      <div 
                        key={item.id} 
                        className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 last:pb-0 border-b last:border-0 border-slate-100 dark:border-slate-800"
                      >
                        <div className="flex items-center gap-4 flex-grow">
                          <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-900 border flex-shrink-0">
                            <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex flex-col">
                            <Link href={`/product/${item.id}`} className="text-sm font-bold text-slate-800 dark:text-slate-200 hover:text-purple-600 transition-colors line-clamp-1">
                              {item.name}
                            </Link>
                            <span className="text-[10px] text-slate-400">Код: #00{item.id}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 justify-between w-full sm:w-auto">
                          <div className="flex items-center justify-between rounded-xl bg-slate-100 dark:bg-slate-900 border p-1 max-w-[110px] w-full">
                            <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-500">
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-bold text-xs text-slate-800 dark:text-slate-200 text-center select-none w-6">{item.quantity}</span>
                            <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 rounded-lg hover:bg-white dark:hover:bg-slate-800 text-slate-500">
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button onClick={() => removeFromCart(item.id)} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-colors" title="Видалити">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          );
        })()}

        {/* Коментарі до кожного товару */}
        <div className="flex flex-col gap-4 bg-white dark:bg-[#111827] rounded-3xl p-6 border border-slate-100 dark:border-slate-800/80 shadow-sm">
          <h3 className="text-sm font-bold font-display flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <MessageSquare className="w-4 h-4 text-purple-500" />
            Коментарі до товарів (за бажанням)
          </h3>
          <p className="text-[11px] text-slate-400">Тут ви можете уточнити колір, розмір або упакування для кожної іграшки окремо.</p>
          
          <div className="flex flex-col gap-4 mt-2">
            {cart.map((item) => (
              <div key={item.id} className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-slate-500 truncate">
                  ✍️ {item.name}:
                </label>
                <input
                  type="text"
                  placeholder="Наприклад: синій колір, або упакувати у подарункову коробку"
                  value={comments[item.id] || ''}
                  onChange={(e) => handleCommentChange(item.id, e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-1.5 focus:ring-purple-500"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Права частина: Оформлення замовлення */}
      <div className="flex flex-col gap-6">
        <h2 className="text-2xl font-extrabold font-display">Оформлення</h2>

        {loading ? (
          <div className="p-8 text-center bg-white dark:bg-[#111827] rounded-3xl border text-slate-400">
            Завантаження даних профілю...
          </div>
        ) : !isAuthenticated ? (
          /* Користувач не авторизований */
          <div className="flex flex-col gap-5 p-6 bg-white dark:bg-[#111827] rounded-3xl border border-slate-100 dark:border-slate-800/80 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/20 text-amber-500 flex items-center justify-center">
              <Lock className="w-5.5 h-5.5" />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-bold font-display">Потрібна авторизація</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
                Замовлення можуть оформлювати лише зареєстровані користувачі. Це дозволяє зберігати історію ваших покупок.
              </p>
            </div>
            <Link
              href="/login?redirect=/cart"
              className="w-full py-3 text-center text-xs font-bold rounded-2xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition-opacity"
            >
              Ввійти у профіль
            </Link>
          </div>
        ) : (
          /* Форма оформлення замовлення */
          <form onSubmit={handleCheckout} className="flex flex-col gap-5 bg-white dark:bg-[#111827] rounded-3xl p-6 border border-slate-100 dark:border-slate-800/80 shadow-sm">
            


            {/* Підсумок кількості */}
            <div className="flex justify-between items-center text-xs font-bold text-slate-500 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span>Загальна кількість:</span>
              <span className="text-slate-800 dark:text-slate-200">
                {cart.reduce((tot, item) => tot + item.quantity, 0)} шт.
              </span>
            </div>

            {/* Інфо-банер якщо товари з різних відділів */}
            {(() => {
              const hasReception = cart.some(i => (i.department || 'reception') === 'reception');
              const hasWorkshop = cart.some(i => (i.department || 'reception') === 'workshop');
              const isMixed = hasReception && hasWorkshop;
              
              if (!isMixed) return null;
              
              return (
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50">
                  <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                      Товари з різних відділів
                    </span>
                    <span className="text-[10px] text-amber-600/80 dark:text-amber-400/70 leading-relaxed">
                      Буде автоматично створено 2 окремі замовлення — по одному для кожного відділу (Рецепція та Майстерня).
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Кнопка підтвердження */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-sm shadow-md shadow-purple-500/10 active:scale-98 transition-all disabled:opacity-50"
            >
              {submitting 
                ? 'Оформляємо замовлення...' 
                : (() => {
                    const hasR = cart.some(i => (i.department || 'reception') === 'reception');
                    const hasW = cart.some(i => (i.department || 'reception') === 'workshop');
                    return hasR && hasW 
                      ? 'Оформити 2 замовлення' 
                      : 'Підтвердити Замовлення';
                  })()
              }
            </button>
          </form>
        )}
      </div>

    </div>
  );
}
