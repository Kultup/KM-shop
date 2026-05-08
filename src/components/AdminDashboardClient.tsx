'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useToast } from '@/components/Toast';
import { UKRAINE_SVG_PATHS } from '@/components/UkraineSvgPaths';
import { 
  ClipboardList, 
  Tag, 
  Users, 
  Settings as SettingsIcon, 
  TrendingUp, 
  Package, 
  CheckCircle2, 
  AlertCircle,
  Search,
  Eye,
  Trash2,
  Plus,
  Edit2,
  X,
  Bot,
  FolderTree,
  Paintbrush,
  Store,
  Upload,
  ImageIcon,
  Printer,
  Loader2,
  Map
} from 'lucide-react';

const ITEMS_PER_PAGE = 15;

const PaginationControls = ({ currentPage, totalItems, onPageChange }: { currentPage: number; totalItems: number; onPageChange: (p: number) => void }) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  
  React.useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      onPageChange(totalPages);
    }
  }, [currentPage, totalPages, onPageChange]);

  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 p-4 bg-slate-50/50 dark:bg-slate-900/30">
      <span className="text-xs text-slate-500 font-medium">Сторінка {safeCurrentPage} з {totalPages} (усього: {totalItems})</span>
      <div className="flex items-center gap-2">
        <button 
          onClick={() => onPageChange(safeCurrentPage - 1)} 
          disabled={safeCurrentPage <= 1}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-50 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          Попередня
        </button>
        <button 
          onClick={() => onPageChange(safeCurrentPage + 1)} 
          disabled={safeCurrentPage >= totalPages}
          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-50 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        >
          Наступна
        </button>
      </div>
    </div>
  );
};

type AdminDashboardProps = {
  initialOrders: Array<{
    id: number;
    userId: number;
    status: string;
    department?: string;
    city: string | null;
    institution: string | null;
    createdAt: string;
    updatedAt: string;
    user: { username: string; email: string; city: string | null; institution: string | null };
    items: Array<{
      id: number;
      quantity: number;
      comment: string | null;
      product: { id: number; name: string; imageUrl: string | null };
    }>;
  }>;
  initialUsers: Array<{
    id: number;
    username: string;
    email: string;
    city: string | null;
    institution: string | null;
    isAdmin: boolean;
    isBlocked: boolean;
    createdAt: string;
  }>;
  initialProducts: Array<{
    id: number;
    name: string;
    description: string | null;
    imageUrl: string | null;
    categoryId: number | null;
    department: string;
    isActive: boolean;
    createdAt: string;
    categoryObj: { id: number; name: string } | null;
    _count?: {
      orderItems: number;
    };
  }>;
  categories: Array<{
    id: number;
    name: string;
    department?: string;
    parentId?: number | null;
    parent?: { id: number; name: string } | null;
    _count?: { products: number; children: number };
  }>;
  initialSettings: Record<string, string>;
};

const OBLAST_CENTROIDS: Record<string, { x: number; y: number }> = {
  'cherkasy': { x: 528.9, y: 279.5 },
  'chernihiv': { x: 567.5, y: 108.4 },
  'chernivtsi': { x: 249.4, y: 355.7 },
  'crimea': { x: 640.0, y: 540.0 },
  'dnipropetrovsk': { x: 735.7, y: 363.1 },
  'donetsk': { x: 881.7, y: 374.2 },
  'ivano-frankivsk': { x: 147.7, y: 329.5 },
  'kharkiv': { x: 803.0, y: 264.3 },
  'kherson': { x: 669.3, y: 513.5 },
  'khmelnytskyi': { x: 278.7, y: 263.1 },
  'kirovohrad': { x: 574.2, y: 356.5 },
  'kyiv': { x: 477.6, y: 200.6 },
  'kyiv-city': { x: 535.0, y: 145.0 },
  'luhansk': { x: 935.7, y: 324.9 },
  'lviv': { x: 127.9, y: 242.6 },
  'mykolaiv': { x: 566.0, y: 443.6 },
  'odessa': { x: 471.8, y: 528.2 },
  'poltava': { x: 685.6, y: 250.6 },
  'rivne': { x: 240.5, y: 142.5 },
  'sumy': { x: 679.6, y: 151.0 },
  'ternopil': { x: 213.6, y: 279.3 },
  'vinnytsia': { x: 383.7, y: 298.2 },
  'volyn': { x: 174.9, y: 129.3 },
  'zakarpattia': { x: 80.6, y: 349.6 },
  'zaporizhia': { x: 786.5, y: 439.2 },
  'zhytomyr': { x: 367.7, y: 175.7 },
};

const getOblastIdForCity = (cityName: string): string => {
  const clean = cityName.trim().toLowerCase();
  
  const CITY_TO_OBLAST: Record<string, string> = {
    'київ': 'kyiv-city', 'киів': 'kyiv-city', 'kyiv': 'kyiv-city',
    'львів': 'lviv', 'lviv': 'lviv',
    'харків': 'kharkiv', 'kharkiv': 'kharkiv',
    'одеса': 'odessa', 'odesa': 'odessa',
    'дніпро': 'dnipropetrovsk', 'dnipro': 'dnipropetrovsk', 'дніпропетровськ': 'dnipropetrovsk',
    'запоріжжя': 'zaporizhia', 'zaporizhzhia': 'zaporizhia',
    'кривий ріг': 'dnipropetrovsk', 'kryvyi rih': 'dnipropetrovsk',
    'миколаїв': 'mykolaiv', 'mykolaiv': 'mykolaiv',
    'маріуполь': 'donetsk', 'mariupol': 'donetsk',
    'луганськ': 'luhansk', 'luhansk': 'luhansk',
    'донецьк': 'donetsk', 'donetsk': 'donetsk',
    'вінниця': 'vinnytsia', 'vinnytsia': 'vinnytsia',
    'полтава': 'poltava', 'poltava': 'poltava',
    'чернігів': 'chernihiv', 'chernihiv': 'chernihiv',
    'черкаси': 'cherkasy', 'cherkasy': 'cherkasy',
    'суми': 'sumy', 'sumy': 'sumy',
    'житомир': 'zhytomyr', 'zhytomyr': 'zhytomyr',
    'хмельницький': 'khmelnytskyi', 'khmelnytskyi': 'khmelnytskyi',
    'рівне': 'rivne', 'rivne': 'rivne',
    'івано-франківськ': 'ivano-frankivsk', 'ivano-frankivsk': 'ivano-frankivsk',
    'тернопіль': 'ternopil', 'ternopil': 'ternopil',
    'луцьк': 'volyn', 'lutsk': 'volyn',
    'ужгород': 'zakarpattia', 'uzhhorod': 'zakarpattia',
    'чернівці': 'chernivtsi', 'chernivtsi': 'chernivtsi',
    'херсон': 'kherson', 'kherson': 'kherson',
    'кропивницький': 'kirovohrad', 'kropyvnytskyi': 'kirovohrad',
    'кіровоград': 'kirovohrad',
    'сімферополь': 'crimea', 'simferopol': 'crimea', 'севастополь': 'crimea',
  };

  if (CITY_TO_OBLAST[clean]) return CITY_TO_OBLAST[clean];
  
  for (const [key, val] of Object.entries(CITY_TO_OBLAST)) {
    if (clean.includes(key) || key.includes(clean)) {
      return val;
    }
  }

  return 'kyiv';
};

export default function AdminDashboardClient({
  initialOrders,
  initialUsers,
  initialProducts,
  categories: initialCategories,
  initialSettings,
}: AdminDashboardProps) {
  const { showToast } = useToast();

  // Локальні стани для даних
  const [orders, setOrders] = useState(initialOrders);
  const [users, setUsers] = useState(initialUsers);
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);

  // Пагінація
  const [orderPage, setOrderPage] = useState(1);
  const [productPage, setProductPage] = useState(1);
  const [userPage, setUserPage] = useState(1);
  const [categoryPage, setCategoryPage] = useState(1);

  // Пошук
  const [searchTerm, setSearchTerm] = useState('');
  const term = searchTerm.toLowerCase();

  // Модальне вікно видалення
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    type: 'product' | 'category';
    id: number;
    title: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredOrders = orders.filter(o => 
    o.user.username.toLowerCase().includes(term) ||
    o.user.email.toLowerCase().includes(term) ||
    String(o.id).includes(term) ||
    (o.city || '').toLowerCase().includes(term) ||
    (o.institution || '').toLowerCase().includes(term)
  );

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(term) ||
    (p.description || '').toLowerCase().includes(term) ||
    (p.categoryObj?.name || '').toLowerCase().includes(term)
  );

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(term) ||
    u.email.toLowerCase().includes(term) ||
    String(u.id).includes(term) ||
    (u.city || '').toLowerCase().includes(term) ||
    (u.institution || '').toLowerCase().includes(term)
  );

  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(term) ||
    String(c.id).includes(term)
  );

  const paginatedOrders = filteredOrders.slice((orderPage - 1) * ITEMS_PER_PAGE, orderPage * ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice((productPage - 1) * ITEMS_PER_PAGE, productPage * ITEMS_PER_PAGE);
  const paginatedUsers = filteredUsers.slice((userPage - 1) * ITEMS_PER_PAGE, userPage * ITEMS_PER_PAGE);
  const paginatedCategories = filteredCategories.slice((categoryPage - 1) * ITEMS_PER_PAGE, categoryPage * ITEMS_PER_PAGE);

  // Активна вкладка: 'orders' | 'products' | 'users' | 'settings' | 'categories' | 'analytics' | 'map'
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'users' | 'settings' | 'categories' | 'analytics' | 'map'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('adminActiveTab');
      if (saved && ['orders', 'products', 'users', 'settings', 'categories', 'analytics', 'map'].includes(saved)) {
        return saved as 'orders' | 'products' | 'users' | 'settings' | 'categories' | 'analytics' | 'map';
      }
    }
    return 'orders';
  });

  useEffect(() => {
    localStorage.setItem('adminActiveTab', activeTab);
  }, [activeTab]);

  // Стан для форми категорії (додавання/редагування)
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [catName, setCatName] = useState('');
  const [catParentId, setCatParentId] = useState('');
  const [catDept, setCatDept] = useState('reception');

  // Детальний перегляд замовлення (активне замовлення в модальному вікні)
  const [viewingOrder, setViewingOrder] = useState<typeof initialOrders[0] | null>(null);

  // Стан для форми товару (додавання/редагування)
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<typeof initialProducts[0] | null>(null);
  
  // Поля форми товару
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImg, setProdImg] = useState('');
  const [prodCatId, setProdCatId] = useState('');
  const [prodDept, setProdDept] = useState('reception');
  const [prodActive, setProdActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Поля форми Telegram налаштувань
  const [botToken, setBotToken] = useState(initialSettings.telegram_bot_token || '');
  const [chatId, setChatId] = useState(initialSettings.telegram_chat_id || '');
  const [tgEnabled, setTgEnabled] = useState(initialSettings.telegram_enabled === 'true');
  const [savingSettings, setSavingSettings] = useState(false);

  // --- Стан для детального перегляду аналітики ---
  const [activeDetailModal, setActiveDetailModal] = useState<{
    type: 'products' | 'cities' | 'institutions' | 'buyers' | 'buyerOrders' | null;
    buyerEmail?: string;
    buyerName?: string;
  }>({ type: null });
  const [detailSearch, setDetailSearch] = useState('');

  // --- Стан для інтерактивної карти ---
  const [mapSearch, setMapSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState<string | null>(null);

  // --- Стан для фільтрації пікових днів активності замовлень ---
  const [activityStartDate, setActivityStartDate] = useState<string>('');
  const [activityEndDate, setActivityEndDate] = useState<string>('');

  // Розрахунок географічних даних для інтерактивної карти (на верхньому рівні)
  const mapCitiesData = React.useMemo(() => {
    const oblastMap: Record<string, { id: string; name: string; count: number; orders: typeof orders; institutions: Set<string> }> = {};
    
    // Ініціалізуємо всі 26 областей з 0 замовлень, щоб показати повну карту!
    UKRAINE_SVG_PATHS.forEach(p => {
      oblastMap[p.id] = { id: p.id, name: p.name, count: 0, orders: [], institutions: new Set() };
    });

    orders.forEach(o => {
      const city = o.city || o.user.city || 'Не вказано';
      const oblastId = getOblastIdForCity(city);
      const institution = o.institution || o.user.institution || '';
      
      if (oblastMap[oblastId]) {
        oblastMap[oblastId].count += 1;
        oblastMap[oblastId].orders.push(o);
        if (institution && institution !== 'Не вказано') {
          oblastMap[oblastId].institutions.add(institution);
        }
      }
    });
    
    return Object.values(oblastMap).sort((a, b) => b.count - a.count);
  }, [orders]);

  // --- 1. Динамічна статистика з auto-refresh ---
  const [liveStats, setLiveStats] = useState({
    totalOrders: orders.length,
    pendingOrders: orders.filter((o) => o.status === 'pending').length,
    completedOrders: orders.filter((o) => o.status === 'completed').length,
    activeProducts: products.filter((p) => p.isActive).length,
    totalProducts: products.length,
    totalUsers: users.length,
    blockedUsers: users.filter((u) => u.isBlocked).length,
    telegramEnabled: initialSettings.telegram_enabled === 'true',
  });

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/stats');
      if (res.ok) {
        const data = await res.json();
        setLiveStats(data);
      }
    } catch { /* тихо ігноруємо */ }
  }, []);

  useEffect(() => {
    const interval = setInterval(fetchStats, 30000); // кожні 30 сек
    return () => clearInterval(interval);
  }, [fetchStats]);

  const stats = liveStats;

  // --- Розрахунок аналітичних метрик ---
  const analyticsData = React.useMemo(() => {
    const totalOrdersCount = orders.length;
    const completedOrders = orders.filter(o => o.status === 'completed');
    const pendingOrders = orders.filter(o => o.status === 'pending');
    const processingOrders = orders.filter(o => o.status === 'processing');
    const cancelledOrders = orders.filter(o => o.status === 'cancelled');

    let totalItemsCount = 0;
    orders.forEach(o => {
      o.items.forEach(i => {
        totalItemsCount += i.quantity;
      });
    });

    const avgItemsPerOrder = totalOrdersCount > 0 ? (totalItemsCount / totalOrdersCount).toFixed(1) : '0';

    // Популярні товари (Top 5)
    const productSalesMap: Record<number, { name: string; imageUrl: string | null; qty: number; category: string }> = {};
    orders.forEach(o => {
      o.items.forEach(i => {
        const prodId = i.product.id;
        const prodFull = products.find(p => p.id === prodId);
        const catName = prodFull?.categoryObj?.name || 'Без категорії';
        
        if (!productSalesMap[prodId]) {
          productSalesMap[prodId] = {
            name: i.product.name,
            imageUrl: i.product.imageUrl,
            qty: 0,
            category: catName,
          };
        }
        productSalesMap[prodId].qty += i.quantity;
      });
    });

    const topProducts = Object.values(productSalesMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    // Розподіл по відділах
    const workshopOrders = orders.filter(o => o.department === 'workshop').length;
    const receptionOrders = orders.filter(o => o.department === 'reception' || !o.department).length;

    // Розподіл за містами
    const cityMap: Record<string, number> = {};
    orders.forEach(o => {
      const city = o.city || o.user.city || 'Не вказано';
      const cleanCity = city.trim();
      cityMap[cleanCity] = (cityMap[cleanCity] || 0) + 1;
    });
    const topCities = Object.entries(cityMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Розподіл за закладами (Оболонь, школи тощо)
    const institutionMap: Record<string, number> = {};
    orders.forEach(o => {
      const inst = o.institution || o.user.institution || 'Не вказано';
      const cleanInst = inst.trim();
      institutionMap[cleanInst] = (institutionMap[cleanInst] || 0) + 1;
    });
    const topInstitutions = Object.entries(institutionMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Активність за днями тижня
    const dayNames = ['Неділя', 'Понеділок', 'Вівторок', 'Середа', 'Четвер', "П'ятниця", 'Субота'];
    const dayMap: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 0: 0 };
    
    orders.forEach(o => {
      const orderDate = new Date(o.createdAt);
      
      if (activityStartDate) {
        const start = new Date(activityStartDate);
        start.setHours(0, 0, 0, 0);
        if (orderDate < start) return;
      }
      if (activityEndDate) {
        const end = new Date(activityEndDate);
        end.setHours(23, 59, 59, 999);
        if (orderDate > end) return;
      }

      const day = orderDate.getDay();
      dayMap[day] = (dayMap[day] || 0) + 1;
    });

    const weekdayActivity = [1, 2, 3, 4, 5, 6, 0].map(dayNum => ({
      name: dayNames[dayNum],
      count: dayMap[dayNum] || 0,
    }));

    // Топ покупців
    const buyerMap: Record<string, { username: string; email: string; ordersCount: number; totalItems: number }> = {};
    orders.forEach(o => {
      const email = o.user.email;
      if (!buyerMap[email]) {
        buyerMap[email] = {
          username: o.user.username,
          email: o.user.email,
          ordersCount: 0,
          totalItems: 0,
        };
      }
      buyerMap[email].ordersCount += 1;
      o.items.forEach(i => {
        buyerMap[email].totalItems += i.quantity;
      });
    });
    const totalUniqueBuyers = Object.keys(buyerMap).length;
    const topBuyers = Object.values(buyerMap)
      .sort((a, b) => b.ordersCount - a.ordersCount)
      .slice(0, 5);

    return {
      totalOrdersCount,
      completedOrdersCount: completedOrders.length,
      pendingOrdersCount: pendingOrders.length,
      processingOrdersCount: processingOrders.length,
      cancelledOrdersCount: cancelledOrders.length,
      totalItemsCount,
      avgItemsPerOrder,
      topProducts,
      workshopOrders,
      receptionOrders,
      topCities,
      topInstitutions,
      weekdayActivity,
      topBuyers,
      totalUniqueBuyers,
    };
  }, [orders, products, activityStartDate, activityEndDate]);

  // --- Розрахунки для модальних вікон детального аналізу ---
  const filteredProductsDetail = React.useMemo(() => {
    if (activeDetailModal.type !== 'products') return [];
    
    const salesMap: Record<number, { name: string; imageUrl: string | null; qty: number; category: string }> = {};
    orders.forEach(o => {
      o.items.forEach(i => {
        const prodId = i.product.id;
        const prodFull = products.find(p => p.id === prodId);
        const catName = prodFull?.categoryObj?.name || 'Без категорії';
        
        if (!salesMap[prodId]) {
          salesMap[prodId] = {
            name: i.product.name,
            imageUrl: i.product.imageUrl,
            qty: 0,
            category: catName,
          };
        }
        salesMap[prodId].qty += i.quantity;
      });
    });

    const list = Object.values(salesMap).sort((a, b) => b.qty - a.qty);
    if (!detailSearch) return list;
    const term = detailSearch.toLowerCase();
    return list.filter(item => 
      item.name.toLowerCase().includes(term) || 
      item.category.toLowerCase().includes(term)
    );
  }, [orders, products, activeDetailModal.type, detailSearch]);

  const filteredCitiesDetail = React.useMemo(() => {
    if (activeDetailModal.type !== 'cities') return [];
    const cityMap: Record<string, number> = {};
    orders.forEach(o => {
      const city = o.city || o.user.city || 'Не вказано';
      const cleanCity = city.trim();
      cityMap[cleanCity] = (cityMap[cleanCity] || 0) + 1;
    });
    const list = Object.entries(cityMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    if (!detailSearch) return list;
    const term = detailSearch.toLowerCase();
    return list.filter(item => item.name.toLowerCase().includes(term));
  }, [orders, activeDetailModal.type, detailSearch]);

  const filteredInstitutionsDetail = React.useMemo(() => {
    if (activeDetailModal.type !== 'institutions') return [];
    const instMap: Record<string, number> = {};
    orders.forEach(o => {
      const inst = o.institution || o.user.institution || 'Не вказано';
      const cleanInst = inst.trim();
      instMap[cleanInst] = (instMap[cleanInst] || 0) + 1;
    });
    const list = Object.entries(instMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    if (!detailSearch) return list;
    const term = detailSearch.toLowerCase();
    return list.filter(item => item.name.toLowerCase().includes(term));
  }, [orders, activeDetailModal.type, detailSearch]);

  const filteredBuyersDetail = React.useMemo(() => {
    if (activeDetailModal.type !== 'buyers') return [];
    const buyerMap: Record<string, { username: string; email: string; ordersCount: number; totalItems: number }> = {};
    orders.forEach(o => {
      const email = o.user.email;
      if (!buyerMap[email]) {
        buyerMap[email] = {
          username: o.user.username,
          email: o.user.email,
          ordersCount: 0,
          totalItems: 0,
        };
      }
      buyerMap[email].ordersCount += 1;
      o.items.forEach(i => {
        buyerMap[email].totalItems += i.quantity;
      });
    });
    const list = Object.values(buyerMap).sort((a, b) => b.ordersCount - a.ordersCount);
    if (!detailSearch) return list;
    const term = detailSearch.toLowerCase();
    return list.filter(item => 
      item.username.toLowerCase().includes(term) || 
      item.email.toLowerCase().includes(term)
    );
  }, [orders, activeDetailModal.type, detailSearch]);

  const buyerOrdersDetail = React.useMemo(() => {
    if (activeDetailModal.type !== 'buyerOrders' || !activeDetailModal.buyerEmail) return [];
    const list = orders.filter(o => o.user.email === activeDetailModal.buyerEmail);
    if (!detailSearch) return list;
    const term = detailSearch.toLowerCase();
    return list.filter(o => 
      String(o.id).includes(term) || 
      (o.city || '').toLowerCase().includes(term) ||
      (o.institution || '').toLowerCase().includes(term) ||
      o.items.some(i => i.product.name.toLowerCase().includes(term))
    );
  }, [orders, activeDetailModal.type, activeDetailModal.buyerEmail, detailSearch]);

  // --- 2. Функції керування Замовленнями ---
  const handleStatusChange = async (orderId: number, nextStatus: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, 'success');
          setOrders((prev) =>
            prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
          );
          fetchStats();
        if (viewingOrder?.id === orderId) {
          setViewingOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
        }
      } else {
        showToast(data.error || 'Помилка оновлення статусу', 'error');
      }
    } catch (e) {
      showToast('Помилка з\'єднання з сервером', 'error');
    }
  };

  // --- 3. Функції керування Користувачами ---
  const handleUserToggleBlock = async (userId: number, currentBlockStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isBlocked: !currentBlockStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, 'success');
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, isBlocked: !currentBlockStatus } : u))
        );
      } else {
        showToast(data.error || 'Помилка зміни статусу користувача', 'error');
      }
    } catch (e) {
      showToast('Помилка з\'єднання з сервером', 'error');
    }
  };

  const handleUserToggleAdmin = async (userId: number, currentAdminStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAdmin: !currentAdminStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, 'success');
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, isAdmin: !currentAdminStatus } : u))
        );
      } else {
        showToast(data.error || 'Помилка зміни прав користувача', 'error');
      }
    } catch (e) {
      showToast('Помилка з\'єднання з сервером', 'error');
    }
  };

  // --- 4. Функції керування Товарами ---
  const openProductCreate = () => {
    setEditingProduct(null);
    setProdName('');
    setProdDesc('');
    setProdImg('');
    setProdCatId('');
    setProdDept('reception');
    setProdActive(true);
    setIsProductFormOpen(true);
  };

  const openProductEdit = (product: typeof initialProducts[0]) => {
    setEditingProduct(product);
    setProdName(product.name);
    setProdDesc(product.description || '');
    setProdImg(product.imageUrl || '');
    setProdCatId(product.categoryId ? String(product.categoryId) : '');
    setProdDept(product.department || 'reception');
    setProdActive(product.isActive);
    setIsProductFormOpen(true);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) {
      showToast('Вкажіть назву товару', 'warning');
      return;
    }

    const payload = {
      name: prodName.trim(),
      description: prodDesc.trim() || null,
      imageUrl: prodImg.trim() || null,
      categoryId: prodCatId ? parseInt(prodCatId, 10) : null,
      department: prodDept,
      isActive: prodActive,
    };

    try {
      if (editingProduct) {
        // Редагування існуючого товару
        const res = await fetch(`/api/admin/products/${editingProduct.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast(data.message, 'success');
          setProducts((prev) =>
            prev.map((p) => {
              if (p.id === editingProduct.id) {
                const catObj = categories.find(c => c.id === payload.categoryId) || null;
                return { ...p, ...data.product, categoryObj: catObj };
              }
              return p;
            })
          );
          setIsProductFormOpen(false);
        } else {
          showToast(data.error || 'Помилка оновлення товару', 'error');
        }
      } else {
        // Створення нового товару
        const res = await fetch('/api/admin/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast(data.message, 'success');
          const catObj = categories.find(c => c.id === payload.categoryId) || null;
          const newProd = { ...data.product, categoryObj: catObj, _count: { orderItems: 0 } };
          setProducts((prev) => [newProd, ...prev]);
          setIsProductFormOpen(false);
          fetchStats();
        } else {
          showToast(data.error || 'Помилка створення товару', 'error');
        }
      }
    } catch (err) {
      showToast('Помилка з\'єднання з сервером', 'error');
    }
  };

  const executeProductDelete = async (productId: number) => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, 'success');
        setProducts((prev) => prev.filter((p) => p.id !== productId));
        fetchStats();
      } else {
        showToast(data.error || 'Не вдалося видалити товар', 'error');
      }
    } catch (e) {
      showToast('Помилка з\'єднання з сервером', 'error');
    } finally {
      setIsDeleting(false);
      setDeleteModal(null);
    }
  };

  // --- 5. Збереження налаштувань Telegram ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegram_bot_token: botToken.trim(),
          telegram_chat_id: chatId.trim(),
          telegram_enabled: tgEnabled,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, 'success');
      } else {
        showToast(data.error || 'Не вдалося зберегти налаштування', 'error');
      }
    } catch (err) {
      showToast('Помилка з\'єднання', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  // --- 6. Функції керування Категоріями ---
  const openCategoryCreate = () => {
    setEditingCategory(null);
    setCatName('');
    setCatParentId('');
    setCatDept('reception');
    setIsCategoryFormOpen(true);
  };

  const openCategoryEdit = (cat: any) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatParentId(cat.parentId ? String(cat.parentId) : '');
    setCatDept(cat.department || 'reception');
    setIsCategoryFormOpen(true);
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      showToast("Назва категорії є обов'язковою", 'error');
      return;
    }

    const payload = {
      name: catName.trim(),
      parentId: catParentId ? parseInt(catParentId, 10) : null,
      department: catDept,
    };

    try {
      if (editingCategory) {
        const res = await fetch(`/api/admin/categories/${editingCategory.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast(data.message, 'success');
          setCategories((prev) =>
            prev.map((c) => (c.id === editingCategory.id ? data.category : c))
          );
          setIsCategoryFormOpen(false);
        } else {
          showToast(data.error || 'Помилка оновлення категорії', 'error');
        }
      } else {
        const res = await fetch('/api/admin/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showToast(data.message, 'success');
          setCategories((prev) => [...prev, data.category]);
          setIsCategoryFormOpen(false);
        } else {
          showToast(data.error || 'Помилка створення категорії', 'error');
        }
      }
    } catch (err) {
      showToast('Помилка з\'єднання з сервером', 'error');
    }
  };

  const executeCategoryDelete = async (catId: number) => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/categories/${catId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.message, 'success');
        setCategories((prev) => prev.filter((c) => c.id !== catId));
      } else {
        showToast(data.error || 'Не вдалося видалити категорію', 'error');
      }
    } catch (e) {
      showToast('Помилка з\'єднання з сервером', 'error');
    } finally {
      setIsDeleting(false);
      setDeleteModal(null);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-8 w-full print:hidden">
      
      {/* 1. Блок віджетів Статистики */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {/* Замовлення */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-100 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-pink-50 dark:bg-pink-950/20 text-pink-500 flex items-center justify-center flex-shrink-0">
            <ClipboardList className="w-5.5 h-5.5" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Замовлень</span>
            <span className="text-xl md:text-2xl font-extrabold font-display">{stats.totalOrders}</span>
            <span className="text-[9px] text-slate-400">{stats.pendingOrders} нових</span>
          </div>
        </div>

        {/* Товари */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-100 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/20 text-purple-500 flex items-center justify-center flex-shrink-0">
            <Package className="w-5.5 h-5.5" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Товарів</span>
            <span className="text-xl md:text-2xl font-extrabold font-display">{stats.totalProducts}</span>
            <span className="text-[9px] text-slate-400">Всіх: {products.length}</span>
          </div>
        </div>

        {/* Користувачі */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-100 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 md:w-12 md:h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/20 text-sky-500 flex items-center justify-center flex-shrink-0">
            <Users className="w-5.5 h-5.5" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Покупців</span>
            <span className="text-xl md:text-2xl font-extrabold font-display">{stats.totalUsers}</span>
            <span className="text-[9px] text-slate-400">{stats.blockedUsers} заблоковано</span>
          </div>
        </div>

        {/* Telegram */}
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-100 dark:border-slate-800/80 shadow-sm flex items-center gap-4">
          <div className={`w-10 h-10 md:w-12 md:h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${stats.telegramEnabled ? 'bg-emerald-50 dark:bg-emerald-950/20 text-emerald-500' : 'bg-slate-100 text-slate-400'}`}>
            <Bot className="w-5.5 h-5.5" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Telegram сповіщення</span>
            <span className="text-base font-extrabold font-display truncate">
              {stats.telegramEnabled ? 'Увімкнено 🟢' : 'Вимкнено 🔴'}
            </span>
            <span className="text-[9px] text-slate-400">Сповіщення про замовлення</span>
          </div>
        </div>
      </section>

      {/* 2. Пошуковий рядок */}
      <div className="flex items-center gap-2 px-5 py-3.5 bg-white dark:bg-[#111827] border border-slate-100 dark:border-slate-800/80 rounded-3xl shadow-sm w-full md:w-2/3 lg:w-1/2">
        <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
        <input
          type="text"
          placeholder="Глобальний пошук (назва, email, номер замовлення, адреса)..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setOrderPage(1);
            setProductPage(1);
            setUserPage(1);
            setCategoryPage(1);
          }}
          className="w-full text-sm font-medium bg-transparent focus:outline-none placeholder-slate-400 dark:placeholder-slate-500"
        />
        {searchTerm && (
          <button 
            onClick={() => { setSearchTerm(''); setOrderPage(1); setProductPage(1); setUserPage(1); setCategoryPage(1); }} 
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4 text-slate-400" />
          </button>
        )}
      </div>

      {/* 3. Навігаційне меню вкладок */}
      <section className="flex border-b border-slate-200 dark:border-slate-800 gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'orders' 
              ? 'border-indigo-500 text-indigo-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          📋 Замовлення ({filteredOrders.length})
        </button>
        <button
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'products' 
              ? 'border-indigo-500 text-indigo-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Tag className="w-4 h-4" />
          🧸 Товари ({filteredProducts.length})
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'users' 
              ? 'border-indigo-500 text-indigo-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Users className="w-4 h-4" />
          👥 Покупці ({filteredUsers.length})
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'categories' 
              ? 'border-indigo-500 text-indigo-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <FolderTree className="w-4 h-4" />
          📁 Категорії ({filteredCategories.length})
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'settings' 
              ? 'border-indigo-500 text-indigo-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Bot className="w-4 h-4" />
          ⚙️ Telegram Бот
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'analytics' 
              ? 'border-indigo-500 text-indigo-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          📈 Аналітика
        </button>
        <button
          onClick={() => setActiveTab('map')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'map' 
              ? 'border-indigo-500 text-indigo-500' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          <Map className="w-4 h-4 text-sky-500" />
          🗺️ Карта замовлень
        </button>
      </section>

      {/* 3. Контент Вкладок */}
      <section className="bg-white dark:bg-[#111827] border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm overflow-hidden">
        
        {/* вкладка: ЗАМОВЛЕННЯ */}
        {activeTab === 'orders' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-display">Історія замовлень</h2>
              <span className="text-xs text-slate-400 font-semibold">Усього записів: {filteredOrders.length}</span>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Відділ</th>
                    <th className="py-3 px-4">Покупець</th>
                    <th className="py-3 px-4">Адреса доставки</th>
                    <th className="py-3 px-4">Дата</th>
                    <th className="py-3 px-4">Статус</th>
                    <th className="py-3 px-4 text-center">Дії</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedOrders.map((order) => (
                    <tr key={order.id} className="border-b last:border-0 border-slate-100 dark:border-slate-800/40 hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="py-3 px-4 font-bold">#00{order.id}</td>
                      <td className="py-3 px-4">
                        {order.department === 'workshop' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40">
                            🎨 Майстерня
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-900/40">
                            🏪 Рецепція
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-bold">{order.user.username}</span>
                          <span className="text-[10px] text-slate-400">{order.user.email}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-col text-slate-500">
                          <span>📍 {order.city || order.user.city || 'Не вказано'}</span>
                          <span className="text-[10px]">🏢 {order.institution || order.user.institution || 'Не вказано'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {new Date(order.createdAt).toLocaleDateString('uk-UA')}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className={`px-3 py-1.5 rounded-full font-bold text-[10px] uppercase tracking-wide focus:outline-none focus:ring-1.5 focus:ring-indigo-500 bg-opacity-10 border transition-colors cursor-pointer ${
                            order.status === 'pending' ? 'bg-amber-100 text-amber-600 border-amber-300' :
                            order.status === 'processing' ? 'bg-sky-100 text-sky-600 border-sky-300' :
                            order.status === 'completed' ? 'bg-emerald-100 text-emerald-600 border-emerald-300' :
                            'bg-rose-100 text-rose-600 border-rose-300'
                          }`}
                        >
                          <option value="pending">Нове</option>
                          <option value="processing">В роботі</option>
                          <option value="completed">Виконано</option>
                          <option value="cancelled">Скасовано</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => setViewingOrder(order)}
                          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-indigo-500 transition-colors"
                          title="Переглянути товари"
                        >
                          <Eye className="w-4 h-4 mx-auto" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls currentPage={orderPage} totalItems={filteredOrders.length} onPageChange={setOrderPage} />
          </div>
        )}

        {/* вкладка: ТОВАРИ */}
        {activeTab === 'products' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-display">Каталог товарів</h2>
              <button
                onClick={openProductCreate}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow shadow-purple-500/10 transition-transform hover:scale-101"
              >
                <Plus className="w-4 h-4" />
                Додати іграшку
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                    <th className="py-3 px-4">Зображення</th>
                    <th className="py-3 px-4">Назва</th>
                    <th className="py-3 px-4">Відділ</th>
                    <th className="py-3 px-4">Категорія</th>
                    <th className="py-3 px-4 text-center">Замовлень</th>
                    <th className="py-3 px-4">Статус</th>
                    <th className="py-3 px-4 text-right">Дії</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedProducts.map((product) => (
                    <tr key={product.id} className="border-b last:border-0 border-slate-100 dark:border-slate-800/40 hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="py-2 px-4">
                        <div className="w-12 h-10 rounded-lg overflow-hidden bg-slate-50 border flex-shrink-0">
                          <img src={product.imageUrl || '/static/uploads/products/placeholder.png'} alt={product.name} className="w-full h-full object-cover" />
                        </div>
                      </td>
                      <td className="py-3 px-4 font-bold max-w-xs truncate">{product.name}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold ${
                          product.department === 'workshop' 
                            ? 'bg-amber-50 text-amber-600 border border-amber-200' 
                            : product.department === 'both'
                              ? 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                              : 'bg-purple-50 text-purple-600 border border-purple-200'
                        }`}>
                          {product.department === 'workshop' ? <><Paintbrush className="w-3 h-3" /> Майстерня</> 
                           : product.department === 'both' ? '✨ Обидва'
                           : <><Store className="w-3 h-3" /> Рецепція</>}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 rounded-full bg-slate-100 text-[10px] font-bold text-slate-500">
                          {product.categoryObj?.name || 'Без категорії'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-400">
                        {product._count?.orderItems || 0}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${product.isActive ? 'text-emerald-500' : 'text-slate-400'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${product.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                          {product.isActive ? 'Активний' : 'Прихований'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openProductEdit(product)}
                            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-purple-500 transition-colors"
                            title="Редагувати"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteModal({ isOpen: true, type: 'product', id: product.id, title: product.name })}
                            className="p-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 hover:text-rose-600 transition-colors"
                            title="Видалити"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls currentPage={productPage} totalItems={filteredProducts.length} onPageChange={setProductPage} />
          </div>
        )}

        {/* вкладка: ПОКУПЦІ */}
        {activeTab === 'users' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold font-display">Управління покупцями</h2>
              <span className="text-xs text-slate-400 font-semibold">Знайдено: {filteredUsers.length}</span>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Логін</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Адреса за замовчуванням</th>
                    <th className="py-3 px-4">Роль</th>
                    <th className="py-3 px-4 text-right">Статус доступу</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedUsers.map((u) => (
                    <tr key={u.id} className="border-b last:border-0 border-slate-100 dark:border-slate-800/40 hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="py-3 px-4 text-slate-400">#00{u.id}</td>
                      <td className="py-3 px-4 font-bold">{u.username}</td>
                      <td className="py-3 px-4">{u.email}</td>
                      <td className="py-3 px-4 text-slate-500">
                        {u.city ? `📍 ${u.city}` : ''} {u.institution ? `🏢 ${u.institution}` : ''}
                        {!u.city && !u.institution && <span className="text-slate-300">Дані відсутні</span>}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleUserToggleAdmin(u.id, u.isAdmin)}
                          className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider border ${
                            u.isAdmin 
                              ? 'bg-indigo-50 text-indigo-600 border-indigo-200' 
                              : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                          }`}
                        >
                          {u.isAdmin ? 'Адміністратор' : 'Покупець'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleUserToggleBlock(u.id, u.isBlocked)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            u.isBlocked
                              ? 'bg-rose-100 text-rose-600 hover:bg-rose-200'
                              : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                          }`}
                        >
                          {u.isBlocked ? 'Заблокований 🔒' : 'Дозволений ✅'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls currentPage={userPage} totalItems={filteredUsers.length} onPageChange={setUserPage} />
          </div>
        )}

        {/* вкладка: TELEGRAM settings */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="flex flex-col gap-6 max-w-xl">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Bot className="w-5.5 h-5.5" />
              </div>
              <div className="flex flex-col">
                <h2 className="text-base font-bold font-display">Налаштування Telegram-сповіщень</h2>
                <p className="text-[10px] text-slate-400">Система надсилатиме сповіщення про кожне замовлення в реальному часі.</p>
              </div>
            </div>

            {/* Активувати сповіщення */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-bold">Увімкнути сповіщення</span>
                <span className="text-[10px] text-slate-400">Вмикає або вимикає миттєві сповіщення ботом</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={tgEnabled}
                  onChange={(e) => setTgEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            {/* Токен бота */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="botToken" className="text-xs font-bold text-slate-500">
                Telegram Token Бота:
              </label>
              <input
                id="botToken"
                type="text"
                placeholder="Приклад: 123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                className="w-full text-xs px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-1.5 focus:ring-indigo-500"
              />
            </div>

            {/* Чат ID */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="chatId" className="text-xs font-bold text-slate-500">
                Telegram Chat ID (Отримувач або група):
              </label>
              <input
                id="chatId"
                type="text"
                placeholder="Приклад: -100123456789 або 12345678"
                value={chatId}
                onChange={(e) => setChatId(e.target.value)}
                className="w-full text-xs px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-1.5 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-500/10 self-start transition-all disabled:opacity-50"
            >
              {savingSettings ? 'Збереження...' : 'Зберегти зміни'}
            </button>
          </form>
        )}

        {/* вкладка: КАТЕГОРІЇ */}
        {activeTab === 'categories' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="text-lg font-bold font-display">Керування категоріями</h2>
                <p className="text-[10px] text-slate-400">Створення та налаштування категорій товарів.</p>
              </div>
              <button
                onClick={openCategoryCreate}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow shadow-indigo-500/10 transition-transform hover:scale-101"
              >
                <Plus className="w-4 h-4" />
                Додати категорію
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Назва категорії</th>
                    <th className="py-3 px-4">Відділ</th>
                    <th className="py-3 px-4">Батьківська категорія</th>
                    <th className="py-3 px-4 text-center">Товарів у категорії</th>
                    <th className="py-3 px-4 text-center">Підкатегорій</th>
                    <th className="py-3 px-4 text-center">Дії</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCategories.map((cat) => (
                    <tr key={cat.id} className="border-b last:border-0 border-slate-100 dark:border-slate-800/40 hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                      <td className="py-3 px-4 font-bold text-slate-400">#{cat.id}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-slate-800">{cat.name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold ${
                          cat.department === 'workshop' 
                            ? 'bg-amber-50 text-amber-600 border border-amber-200' 
                            : cat.department === 'both'
                              ? 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                              : 'bg-purple-50 text-purple-600 border border-purple-200'
                        }`}>
                          {cat.department === 'workshop' ? <><Paintbrush className="w-3 h-3" /> Майстерня</> 
                           : cat.department === 'both' ? '✨ Обидва'
                           : <><Store className="w-3 h-3" /> Рецепція</>}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {cat.parent ? (
                          <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-medium text-[10px]">
                            📁 {cat.parent.name}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-300 dark:text-slate-600">Головна категорія</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-600 dark:text-slate-400">
                        {cat._count?.products ?? 0}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-600 dark:text-slate-400">
                        {cat._count?.children ?? 0}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => openCategoryEdit(cat)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-500 transition-colors"
                            title="Редагувати"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteModal({ isOpen: true, type: 'category', id: cat.id, title: cat.name })}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-rose-500 transition-colors"
                            title="Видалити"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {categories.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                        Категорії відсутні. Створіть першу категорію!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <PaginationControls currentPage={categoryPage} totalItems={filteredCategories.length} onPageChange={setCategoryPage} />
          </div>
        )}

        {/* вкладка: АНАЛІТИКА */}
        {activeTab === 'analytics' && (
          <div className="flex flex-col gap-8 animate-in fade-in duration-300">
            
            {/* Заголовок */}
            <div className="flex flex-col gap-1.5 border-b border-slate-100 dark:border-slate-800/60 pb-4">
              <h2 className="text-xl font-extrabold font-display flex items-center gap-2">
                📈 Аналітичний звіт та статистика
              </h2>
              <p className="text-xs text-slate-400">Детальний аналіз активності замовлень, популярних товарів та поведінки покупців.</p>
            </div>

            {/* Блок KPI картів */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* Картка 1: Замовлення */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-950/10 dark:to-rose-950/5 border border-pink-100/40 dark:border-pink-950/20 shadow-sm flex flex-col gap-2">
                <span className="text-[10px] text-pink-500 font-bold uppercase tracking-wider">Усього замовлень</span>
                <span className="text-3xl font-extrabold font-display text-pink-600 dark:text-pink-400">
                  {analyticsData.totalOrdersCount}
                </span>
                <div className="grid grid-cols-2 gap-1 text-[9px] text-slate-500 font-medium">
                  <span>🟢 {analyticsData.completedOrdersCount} викон.</span>
                  <span>🟡 {analyticsData.pendingOrdersCount} нових</span>
                  <span>🔵 {analyticsData.processingOrdersCount} в роб.</span>
                  <span>🔴 {analyticsData.cancelledOrdersCount} скас.</span>
                </div>
              </div>

              {/* Картка 2: Кількість товарів */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/10 dark:to-indigo-950/5 border border-purple-100/40 dark:border-purple-950/20 shadow-sm flex flex-col justify-between">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-purple-500 font-bold uppercase tracking-wider">Замовлено іграшок</span>
                  <span className="text-3xl font-extrabold font-display text-purple-600 dark:text-purple-400">
                    {analyticsData.totalItemsCount} <span className="text-xs font-semibold">шт.</span>
                  </span>
                </div>
                <span className="text-[9px] text-slate-400 font-medium mt-2">Загальний обсяг резервацій</span>
              </div>

              {/* Картка 3: Середній чек (кількість) */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-sky-50 dark:from-blue-950/10 dark:to-sky-950/5 border border-blue-100/40 dark:border-blue-950/20 shadow-sm flex flex-col justify-between">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-blue-500 font-bold uppercase tracking-wider">Середнє замовлення</span>
                  <span className="text-3xl font-extrabold font-display text-blue-600 dark:text-blue-400">
                    {analyticsData.avgItemsPerOrder} <span className="text-xs font-semibold">іграшок</span>
                  </span>
                </div>
                <span className="text-[9px] text-slate-400 font-medium mt-2">Кількість одиниць в одному кошику</span>
              </div>

              {/* Картка 4: Клієнти */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/10 dark:to-teal-950/5 border border-emerald-100/40 dark:border-emerald-950/20 shadow-sm flex flex-col justify-between">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider">Унікальних клієнтів</span>
                  <span className="text-3xl font-extrabold font-display text-emerald-600 dark:text-emerald-400">
                    {analyticsData.totalUniqueBuyers}
                  </span>
                </div>
                <span className="text-[9px] text-slate-400 font-medium mt-2">Покупці з активними замовленнями</span>
              </div>

            </div>

            {/* Основний блок детальної графіки */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Популярні товари (Progress Bars) */}
              {/* Популярні товари (Progress Bars) */}
              <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col gap-5">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                  <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    🧸 Популярні Товари
                  </h3>
                  <button 
                    onClick={() => { setActiveDetailModal({ type: 'products' }); setDetailSearch(''); }}
                    className="text-xs font-bold text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline transition-colors flex items-center gap-1"
                  >
                    Переглянути все ➔
                  </button>
                </div>
                
                <div className="flex flex-col gap-4">
                  {analyticsData.topProducts.map((p, idx) => {
                    const maxQty = Math.max(...analyticsData.topProducts.map(tp => tp.qty), 1);
                    const percent = Math.round((p.qty / maxQty) * 100);
                    
                    return (
                      <div key={idx} className="flex flex-col gap-1.5 group">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-md bg-purple-100 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 text-[10px] font-black flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span className="font-bold truncate max-w-[200px] sm:max-w-[300px]">{p.name}</span>
                            <span className="text-[9px] text-slate-400 font-normal">({p.category})</span>
                          </div>
                          <span className="font-extrabold text-slate-600 dark:text-slate-400">{p.qty} шт.</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div 
                            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-1000 group-hover:scale-y-105"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {analyticsData.topProducts.length === 0 && (
                    <span className="text-xs text-slate-400 italic py-6 text-center">Немає даних для аналізу товарів</span>
                  )}
                </div>
              </div>

              {/* Розподіл по Відділах & Розподіл за Містами */}
              <div className="flex flex-col gap-6">
                
                {/* Відділи */}
                <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col gap-4">
                  <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    🏢 Замовлення за відділами
                  </h3>
                  
                  {(() => {
                    const total = analyticsData.workshopOrders + analyticsData.receptionOrders || 1;
                    const workshopPercent = Math.round((analyticsData.workshopOrders / total) * 100);
                    const receptionPercent = 100 - workshopPercent;
                    
                    return (
                      <div className="flex flex-col gap-4">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                            🎨 Майстерня ({analyticsData.workshopOrders})
                          </div>
                          <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400">
                            🏪 Рецепція ({analyticsData.receptionOrders})
                          </div>
                        </div>

                        <div className="w-full h-4 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                          <div 
                            className="h-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-1000"
                            style={{ width: `${workshopPercent}%` }}
                            title={`Майстерня: ${workshopPercent}%`}
                          />
                          <div 
                            className="h-full bg-gradient-to-r from-purple-400 to-indigo-400 transition-all duration-1000"
                            style={{ width: `${receptionPercent}%` }}
                            title={`Рецепція: ${receptionPercent}%`}
                          />
                        </div>

                        <div className="flex justify-between text-[10px] text-slate-400 font-semibold">
                          <span>{workshopPercent}% замовлень</span>
                          <span>{receptionPercent}% замовлень</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Міста */}
                <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col gap-4">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                    <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      📍 Географія замовлень
                    </h3>
                    <button 
                      onClick={() => { setActiveDetailModal({ type: 'cities' }); setDetailSearch(''); }}
                      className="text-xs font-bold text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline transition-colors flex items-center gap-1"
                    >
                      Переглянути все ➔
                    </button>
                  </div>

                  <div className="flex flex-col gap-3 pt-2">
                    {analyticsData.topCities.map((c, idx) => {
                      const maxCity = Math.max(...analyticsData.topCities.map(tc => tc.count), 1);
                      const percent = Math.round((c.count / maxCity) * 100);
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs font-semibold gap-4">
                          <span className="text-slate-600 dark:text-slate-400 min-w-[80px] truncate">📍 {c.name}</span>
                          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-gradient-to-r from-blue-500 to-cyan-400"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <span className="font-extrabold text-slate-600 dark:text-slate-400 whitespace-nowrap">{c.count} зам.</span>
                        </div>
                      );
                    })}
                    {analyticsData.topCities.length === 0 && (
                      <span className="text-xs text-slate-400 italic text-center py-2">Немає географічних даних</span>
                    )}
                  </div>
                </div>

              </div>

            </div>

            {/* Активність за днями та Заклади */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Активність за днями тижня (Стовпчики) */}
              <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col gap-5">
                <div className="flex flex-col gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800/60">
                  <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-500 flex items-center gap-1.5 flex-shrink-0">
                    🗓️ Пікові дні активності замовлень
                  </h3>
                  
                  {/* Фільтри періоду */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Кнопки пресетів */}
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl text-[10px] font-bold">
                      <button
                        onClick={() => {
                          setActivityStartDate('');
                          setActivityEndDate('');
                        }}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          !activityStartDate && !activityEndDate
                            ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Усі
                      </button>
                      <button
                        onClick={() => {
                          const todayStr = new Date().toISOString().split('T')[0];
                          setActivityStartDate(todayStr);
                          setActivityEndDate(todayStr);
                        }}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          activityStartDate && activityStartDate === activityEndDate && activityStartDate === new Date().toISOString().split('T')[0]
                            ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Сьогодні
                      </button>
                      <button
                        onClick={() => {
                          const now = new Date();
                          const day = now.getDay();
                          const diff = now.getDate() - day + (day === 0 ? -6 : 1);
                          const startOfWeek = new Date(now.setDate(diff));
                          const startStr = startOfWeek.toISOString().split('T')[0];
                          const todayStr = new Date().toISOString().split('T')[0];
                          setActivityStartDate(startStr);
                          setActivityEndDate(todayStr);
                        }}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          activityStartDate && activityEndDate &&
                          activityStartDate === (() => {
                            const now = new Date();
                            const day = now.getDay();
                            const diff = now.getDate() - day + (day === 0 ? -6 : 1);
                            return new Date(now.setDate(diff)).toISOString().split('T')[0];
                          })() &&
                          activityEndDate === new Date().toISOString().split('T')[0]
                            ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Тиждень
                      </button>
                      <button
                        onClick={() => {
                          const now = new Date();
                          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                          const year = startOfMonth.getFullYear();
                          const month = String(startOfMonth.getMonth() + 1).padStart(2, '0');
                          const startStr = `${year}-${month}-01`;
                          const todayStr = new Date().toISOString().split('T')[0];
                          setActivityStartDate(startStr);
                          setActivityEndDate(todayStr);
                        }}
                        className={`px-2.5 py-1 rounded-lg transition-all ${
                          activityStartDate && activityEndDate &&
                          activityStartDate.endsWith('-01') &&
                          activityEndDate === new Date().toISOString().split('T')[0]
                            ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-white shadow-sm'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        Місяць
                      </button>
                    </div>

                    {/* Календарі періоду з input[type="date"] */}
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-slate-400">
                      <div className="relative flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-transparent focus-within:border-indigo-400 transition-all">
                        <span>З:</span>
                        <input
                          type="date"
                          value={activityStartDate}
                          onChange={(e) => setActivityStartDate(e.target.value)}
                          className="bg-transparent focus:outline-none text-slate-800 dark:text-slate-200 max-w-[105px] font-bold cursor-pointer"
                        />
                      </div>
                      <div className="relative flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-transparent focus-within:border-indigo-400 transition-all">
                        <span>По:</span>
                        <input
                          type="date"
                          value={activityEndDate}
                          onChange={(e) => setActivityEndDate(e.target.value)}
                          className="bg-transparent focus:outline-none text-slate-800 dark:text-slate-200 max-w-[105px] font-bold cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {analyticsData.weekdayActivity.reduce((sum, d) => sum + d.count, 0) === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-slate-400 dark:text-slate-500 text-xs italic gap-2 animate-in fade-in duration-300">
                    <span className="text-2xl">📅</span>
                    <span>Немає замовлень за вказаний період</span>
                  </div>
                ) : (
                  <div className="flex items-end justify-between h-40 pt-4 px-2">
                    {analyticsData.weekdayActivity.map((day, idx) => {
                      const maxCount = Math.max(...analyticsData.weekdayActivity.map(d => d.count), 1);
                      const heightPercent = Math.round((day.count / maxCount) * 80); // Максимум 80% висоти
                      const isToday = new Date().getDay() === (idx === 6 ? 0 : idx + 1);

                      return (
                        <div key={idx} className="flex flex-col items-center gap-2 flex-1 group">
                          <span className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                            {day.count}
                          </span>
                          <div className="w-5 sm:w-8 rounded-t-lg bg-slate-100 dark:bg-slate-800/80 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-950/20 h-32 flex items-end overflow-hidden transition-all">
                            <div 
                              className={`w-full rounded-t-md transition-all duration-1000 ${
                                isToday 
                                  ? 'bg-gradient-to-t from-pink-500 to-purple-500' 
                                  : 'bg-gradient-to-t from-indigo-500 to-indigo-400'
                              }`}
                              style={{ height: `${day.count > 0 ? Math.max(heightPercent, 5) : 0}%` }}
                            />
                          </div>
                          <span className={`text-[9px] font-bold tracking-tight ${isToday ? 'text-pink-500' : 'text-slate-400 dark:text-slate-500'}`}>
                            {day.name.slice(0, 3)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Топ Закладів / Шкіл */}
              <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col gap-4">
                <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                  <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    🏢 Провідні заклади та райони
                  </h3>
                  <button 
                    onClick={() => { setActiveDetailModal({ type: 'institutions' }); setDetailSearch(''); }}
                    className="text-xs font-bold text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline transition-colors flex items-center gap-1"
                  >
                    Переглянути все ➔
                  </button>
                </div>

                <div className="flex flex-col gap-3.5 pt-2">
                  {analyticsData.topInstitutions.map((inst, idx) => {
                    const maxInst = Math.max(...analyticsData.topInstitutions.map(ti => ti.count), 1);
                    const percent = Math.round((inst.count / maxInst) * 100);
                    return (
                      <div key={idx} className="flex items-center justify-between text-xs font-semibold gap-4">
                        <span className="text-slate-600 dark:text-slate-400 min-w-[120px] truncate">🏢 {inst.name}</span>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="font-extrabold text-slate-600 dark:text-slate-400 whitespace-nowrap">{inst.count} зам.</span>
                      </div>
                    );
                  })}
                  {analyticsData.topInstitutions.length === 0 && (
                    <span className="text-xs text-slate-400 italic text-center py-2">Немає інформації про заклади</span>
                  )}
                </div>
              </div>

            </div>

            {/* Таблиця лідерів покупців */}
            <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                <h3 className="text-sm font-bold font-display uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  👑 Активні покупці
                </h3>
                <button 
                  onClick={() => { setActiveDetailModal({ type: 'buyers' }); setDetailSearch(''); }}
                  className="text-xs font-bold text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline transition-colors flex items-center gap-1"
                >
                  Переглянути все ➔
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/50 dark:border-slate-800 text-slate-400 font-bold uppercase">
                      <th className="py-2 px-4">Користувач</th>
                      <th className="py-2 px-4">Email</th>
                      <th className="py-2 px-4 text-center">Усього замовлень</th>
                      <th className="py-2 px-4 text-center">Замовлено одиниць</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analyticsData.topBuyers.map((b, idx) => (
                      <tr 
                        key={idx} 
                        onClick={() => setActiveDetailModal({ type: 'buyerOrders', buyerEmail: b.email, buyerName: b.username })}
                        className="border-b last:border-0 border-slate-100 dark:border-slate-800/40 hover:bg-slate-100/40 dark:hover:bg-slate-800/20 cursor-pointer transition-colors"
                        title="Клацніть, щоб переглянути замовлення користувача"
                      >
                        <td className="py-3 px-4 font-bold flex items-center gap-2">
                          <span className="text-sm">👤</span>
                          {b.username}
                        </td>
                        <td className="py-3 px-4 text-slate-500">{b.email}</td>
                        <td className="py-3 px-4 text-center font-extrabold text-indigo-600 dark:text-indigo-400">{b.ordersCount}</td>
                        <td className="py-3 px-4 text-center font-bold text-slate-600 dark:text-slate-400">{b.totalItems} шт.</td>
                      </tr>
                    ))}
                    {analyticsData.topBuyers.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-400 italic">Активні покупці відсутні</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* вкладка: КАРТА ЗАМОВЛЕНЬ */}
        {activeTab === 'map' && (() => {
          const filteredMapCities = mapCitiesData.filter(c => 
            c.name.toLowerCase().includes(mapSearch.toLowerCase())
          );

          return (
            <div className="flex flex-col gap-6 animate-in fade-in duration-300">
              
              {/* Заголовок */}
              <div className="flex flex-col gap-1.5 border-b border-slate-100 dark:border-slate-800/60 pb-4">
                <h2 className="text-xl font-extrabold font-display flex items-center gap-2">
                  🗺️ Інтерактивна карта замовлень України
                </h2>
                <p className="text-xs text-slate-400">Візуалізація географічного розподілу замовлень по областях з детальним аналізом.</p>
              </div>

              {/* Основна сітка */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* ЛІВА ЧАСТИНА: КАРТА (8 колонок) */}
                <div className="lg:col-span-8 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 flex flex-col gap-4 relative">
                  
                  {/* Фонова сітка та SVG карта */}
                  <div className="relative w-full aspect-[1000/670] rounded-xl bg-slate-100/50 dark:bg-slate-950/40 border dark:border-slate-800/60 overflow-hidden shadow-inner flex items-center justify-center">
                    
                    {/* Градієнтні сітки */}
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />

                    {/* SVG Малюнок карти України */}
                    <svg viewBox="0 0 1000 670" className="w-full h-full text-slate-200 dark:text-slate-800 transition-colors duration-500">
                      {/* Області України як окремі шляхи */}
                      {UKRAINE_SVG_PATHS.map((oblast) => {
                        const oblastData = mapCitiesData.find(c => c.id === oblast.id);
                        const count = oblastData?.count || 0;
                        const isSelected = selectedCity === oblast.name;
                        
                        // Dynamic heatmap color classes
                        let fillClass = "fill-slate-100 dark:fill-slate-900/40";
                        if (count > 0) {
                          if (count > 10) {
                            fillClass = "fill-indigo-500/35 dark:fill-indigo-500/40";
                          } else if (count > 5) {
                            fillClass = "fill-indigo-500/25 dark:fill-indigo-500/30";
                          } else {
                            fillClass = "fill-indigo-500/15 dark:fill-indigo-500/20";
                          }
                        }
                        if (isSelected) {
                          fillClass = "fill-indigo-500/55 dark:fill-indigo-500/60";
                        }

                        return (
                          <path
                            key={oblast.id}
                            d={oblast.d}
                            id={oblast.id}
                            className={`${fillClass} stroke-slate-300 dark:stroke-slate-700/80 hover:fill-indigo-500/30 dark:hover:fill-indigo-500/35 hover:stroke-indigo-500 dark:hover:stroke-indigo-400 transition-all duration-200 cursor-pointer`}
                            strokeWidth={isSelected ? "2" : "1"}
                            onClick={() => setSelectedCity(oblast.name)}
                          />
                        );
                      })}
                    </svg>

                    {/* РЕНДЕР КНОПОК-МАРКЕРІВ */}
                    {mapCitiesData.map((city, idx) => {
                      const coords = OBLAST_CENTROIDS[city.id];
                      if (!coords) return null;
                      
                      const isSelected = selectedCity === city.name;
                      
                      const maxOrdersInSingleCity = Math.max(...mapCitiesData.map(c => c.count), 1);
                      const relativeWeight = city.count / maxOrdersInSingleCity;
                      const markerSize = Math.max(16, Math.min(32, 16 + relativeWeight * 16));
                      const pulseScale = 1.8 + relativeWeight * 1.5;

                      const leftPercent = `${(coords.x / 1000) * 100}%`;
                      const topPercent = `${(coords.y / 670) * 100}%`;

                      // Тільки для областей, що мають замовлення
                      if (city.count === 0) return null;

                      return (
                        <div
                          key={idx}
                          className="absolute -translate-x-1/2 -translate-y-1/2 group/marker z-10"
                          style={{ left: leftPercent, top: topPercent }}
                        >
                          {/* Пульсуючий фоновий анімований ореол */}
                          <div 
                            className="absolute inset-0 rounded-full bg-indigo-500/30 dark:bg-indigo-400/30 animate-ping pointer-events-none"
                            style={{ 
                              animationDuration: `${Math.max(1, 3 - relativeWeight * 1.5)}s`,
                              transform: `scale(${pulseScale})`
                            }}
                          />

                          {/* Кнопка-маркер */}
                          <button
                            onClick={() => setSelectedCity(city.name)}
                            onMouseEnter={() => setSelectedCity(city.name)}
                            className={`rounded-full shadow-lg border-2 flex items-center justify-center transition-all duration-300 cursor-pointer ${
                              isSelected 
                                ? 'bg-indigo-600 border-white text-white scale-125 z-30' 
                                : 'bg-white dark:bg-slate-900 border-indigo-500 text-indigo-500 hover:scale-115 hover:border-white'
                            }`}
                            style={{ width: `${markerSize}px`, height: `${markerSize}px` }}
                          >
                            {city.count > 1 ? (
                              <span className="text-[10px] font-black">{city.count}</span>
                            ) : (
                              <div className="w-1.5 h-1.5 bg-indigo-500 dark:bg-indigo-400 rounded-full" />
                            )}
                          </button>

                          {/* Tooltip при наведенні */}
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 p-3 bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur text-white rounded-2xl shadow-2xl border border-slate-700/50 w-52 opacity-0 scale-90 group-hover/marker:opacity-100 group-hover/marker:scale-100 transition-all duration-200 pointer-events-none z-50">
                            <h4 className="text-xs font-extrabold flex items-center gap-1">
                              <span>📍</span> {city.name}
                            </h4>
                            <div className="flex flex-col gap-1.5 mt-2 text-[10px] text-slate-300 font-medium">
                              <span className="flex justify-between border-b border-slate-800 pb-1">
                                <span>Замовлень:</span>
                                <span className="font-extrabold text-indigo-400">{city.count}</span>
                              </span>
                              {city.institutions.size > 0 && (
                                <div className="flex flex-col gap-0.5 mt-0.5">
                                  <span className="text-slate-400 uppercase tracking-wide text-[8px] font-bold">Заклади ({city.institutions.size}):</span>
                                  <span className="truncate italic">
                                    {Array.from(city.institutions).slice(0, 2).join(', ')}
                                    {city.institutions.size > 2 && '...'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                  </div>

                  {/* Підказка */}
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-100/50 dark:bg-slate-900/40 text-[10px] text-slate-500 font-semibold justify-center">
                    <span>💡</span>
                    <span>Клацніть на область на карті або виберіть зі списку праворуч, щоб детально переглянути всі замовлення з цього регіону.</span>
                  </div>

                  {/* Детальний оверлей вибраного міста */}
                  {selectedCity && (() => {
                    const cityData = mapCitiesData.find(c => c.name === selectedCity);
                    if (!cityData) return null;
                    return (
                      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-md flex flex-col gap-4 animate-in slide-in-from-bottom duration-300">
                        <div className="flex items-center justify-between border-b dark:border-slate-800 pb-2.5">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">📍</span>
                            <div className="flex flex-col">
                              <span className="text-base font-extrabold font-display">{cityData.name}</span>
                              <span className="text-[10px] text-slate-400 font-medium">Усього замовлень: <b className="text-indigo-500">{cityData.count}</b></span>
                            </div>
                          </div>
                          <button 
                            onClick={() => setSelectedCity(null)}
                            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Список замовлень цього міста */}
                        <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto pr-1">
                          {cityData.orders.map((o) => (
                            <div 
                              key={o.id}
                              className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/30 hover:border-indigo-400 dark:hover:border-indigo-500/40 flex items-center justify-between transition-all"
                            >
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2 text-xs">
                                  <span className="font-extrabold text-slate-400">#00{o.id}</span>
                                  <span className="font-bold text-slate-800 dark:text-slate-200">{o.user.username}</span>
                                  <span className="text-[9px] text-slate-400">({o.user.email})</span>
                                </div>
                                <span className="text-[10px] text-slate-500">
                                  {o.institution ? `🏢 Заклад: ${o.institution}` : 'Заклад не вказано'}
                                </span>
                              </div>

                              <div className="flex items-center gap-4">
                                <div className="flex flex-col items-end">
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                                    o.status === 'completed' 
                                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' 
                                      : o.status === 'pending'
                                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/20'
                                        : o.status === 'processing'
                                          ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/20'
                                          : 'bg-slate-50 text-slate-500'
                                  }`}>
                                    {o.status === 'completed' ? 'Виконано' : o.status === 'pending' ? 'Нове' : o.status === 'processing' ? 'В роботі' : 'Скасовано'}
                                  </span>
                                  <span className="text-[9px] text-slate-400 mt-1">{new Date(o.createdAt).toLocaleDateString('uk-UA')}</span>
                                </div>

                                <button
                                  onClick={() => setViewingOrder(o)}
                                  className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/20 text-indigo-500 hover:bg-indigo-100 transition-colors flex items-center justify-center"
                                  title="Переглянути деталі замовлення"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                </div>

                {/* ПРАВА ЧАСТИНА: РЕЄСТР ТА СТАТИСТИКА (4 колонки) */}
                <div className="lg:col-span-4 flex flex-col gap-5">
                  
                  {/* Пошук міст */}
                  <div className="p-5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/20 shadow-sm flex flex-col gap-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Швидкий пошук</h3>
                    <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 w-full">
                      <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <input
                        type="text"
                        placeholder="Введіть область..."
                        value={mapSearch}
                        onChange={(e) => setMapSearch(e.target.value)}
                        className="w-full text-xs font-medium bg-transparent focus:outline-none placeholder-slate-400 dark:placeholder-slate-500"
                      />
                      {mapSearch && (
                        <button onClick={() => setMapSearch('')}>
                          <X className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Список міст */}
                  <div className="p-5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/20 shadow-sm flex flex-col gap-4">
                    <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800/60">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Області за замовленнями</h3>
                      <span className="text-[10px] text-slate-400 font-extrabold">{filteredMapCities.length} регіонів</span>
                    </div>

                    <div className="flex flex-col gap-2 max-h-[350px] overflow-y-auto pr-1 scrollbar-thin">
                      {filteredMapCities.map((city, idx) => {
                        const isSelected = selectedCity === city.name;
                        return (
                          <button
                            key={idx}
                            onClick={() => setSelectedCity(city.name)}
                            className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                              isSelected 
                                ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-950/20 dark:border-indigo-800/80 scale-101' 
                                : 'bg-transparent border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-900/40 hover:border-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-base">📍</span>
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{city.name}</span>
                                <span className="text-[9px] text-slate-400 font-medium">Закладів: {city.institutions.size}</span>
                              </div>
                            </div>
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                              isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            }`}>
                              {city.count} зам.
                            </span>
                          </button>
                        );
                      })}
                      {filteredMapCities.length === 0 && (
                        <div className="text-center py-6 text-slate-400 text-xs italic">
                          Нічого не знайдено
                        </div>
                      )}
                    </div>
                  </div>

                </div>

              </div>

            </div>
          );
        })()}

      </section>

      {/* --- Модальне вікно підтвердження видалення --- */}
      {deleteModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-rose-500 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                Підтвердження видалення
              </h3>
              <button 
                onClick={() => setDeleteModal(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                disabled={isDeleting}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Ви впевнені, що хочете видалити {deleteModal.type === 'product' ? 'цей товар' : 'цю категорію'}?
              </p>
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                <p className="font-bold text-slate-800 dark:text-slate-200">{deleteModal.title}</p>
              </div>
              <p className="text-xs text-rose-500 bg-rose-50 dark:bg-rose-500/10 p-3 rounded-lg border border-rose-100 dark:border-rose-500/20">
                Ця дія незворотна. Всі пов'язані дані можуть бути також видалені.
              </p>
            </div>

            <div className="p-6 pt-0 flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteModal(null)}
                className="px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                disabled={isDeleting}
              >
                Скасувати
              </button>
              <button
                onClick={() => deleteModal.type === 'product' ? executeProductDelete(deleteModal.id) : executeCategoryDelete(deleteModal.id)}
                className="px-6 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold shadow-md shadow-rose-500/20 transition-colors flex items-center gap-2"
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                {isDeleting ? 'Видалення...' : 'Видалити'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- 4. Модальне вікно перегляду товарів у ЗАМОВЛЕННІ --- */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#111827] rounded-3xl max-w-2xl w-full border border-slate-100 dark:border-slate-800 shadow-2xl p-6 flex flex-col gap-6 max-h-[90vh] overflow-y-auto relative animate-float" style={{ animationDuration: '0s' }}>
            
            {/* Кнопки дій */}
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                onClick={() => window.print()}
                className="p-1.5 px-3 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-900 dark:hover:bg-indigo-950/40 text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex items-center gap-1.5 font-bold text-xs border border-slate-100 dark:border-slate-800"
                title="Роздрукувати замовлення"
              >
                <Printer className="w-4 h-4 text-indigo-500" />
                <span>Друк</span>
              </button>
              <button
                onClick={() => setViewingOrder(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Шапка модалки */}
            <div className="flex flex-col gap-1 pr-32">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Деталі замовлення</span>
                {viewingOrder.department === 'workshop' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/40">
                    🎨 Творча Майстерня
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-900/40">
                    🏪 Рецепція
                  </span>
                )}
              </div>
              <h3 className="text-xl font-extrabold font-display">Замовлення №00{viewingOrder.id}</h3>
              <span className="text-[10px] text-slate-400">Створено: {new Date(viewingOrder.createdAt).toLocaleString('uk-UA')}</span>
            </div>

            {/* Користувач */}
            <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border text-xs">
              <div className="flex flex-col gap-1">
                <span className="text-slate-400 font-semibold">👤 Покупець:</span>
                <span className="font-bold">{viewingOrder.user.username}</span>
                <span className="text-slate-400">{viewingOrder.user.email}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-slate-400 font-semibold">📍 Адреса доставки:</span>
                <span className="font-bold">м. {viewingOrder.city || viewingOrder.user.city || 'Не вказано'}</span>
                <span className="text-slate-500">{viewingOrder.institution || viewingOrder.user.institution || 'Не вказано'}</span>
              </div>
            </div>

            {/* Товари в замовленні */}
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-bold font-display uppercase tracking-wider text-slate-400">Товари у замовленні ({viewingOrder.items.length})</h4>
              
              <div className="flex flex-col gap-3 max-h-[30vh] overflow-y-auto">
                {viewingOrder.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-4 p-3 rounded-xl bg-white dark:bg-slate-900 border text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-8 rounded bg-slate-50 border overflow-hidden">
                        <img src={item.product.imageUrl || '/static/uploads/products/placeholder.png'} alt={item.product.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold">{item.product.name}</span>
                        {item.comment && (
                          <span className="text-[10px] text-purple-500 italic mt-0.5">📝 Коментар: {item.comment}</span>
                        )}
                      </div>
                    </div>
                    <span className="font-extrabold text-slate-500">{item.quantity} шт.</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Зміна статусу */}
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4 mt-2">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 font-semibold uppercase">Керування замовленням</span>
                <span className="text-xs font-bold">Змінити поточний статус замовлення:</span>
              </div>
              <div className="flex gap-2">
                {['pending', 'processing', 'completed', 'cancelled'].map((st) => (
                  <button
                    key={st}
                    onClick={() => handleStatusChange(viewingOrder.id, st)}
                    className={`px-3 py-1.5 rounded-xl font-bold text-[9px] uppercase tracking-wider transition-all border ${
                      viewingOrder.status === st
                        ? st === 'pending' ? 'bg-amber-100 text-amber-600 border-amber-300 shadow-sm' :
                          st === 'processing' ? 'bg-sky-100 text-sky-600 border-sky-300 shadow-sm' :
                          st === 'completed' ? 'bg-emerald-100 text-emerald-600 border-emerald-300 shadow-sm' :
                          'bg-rose-100 text-rose-600 border-rose-300 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {st === 'pending' ? 'Нове' : st === 'processing' ? 'В роботі' : st === 'completed' ? 'Виконано' : 'Скасовано'}
                  </button>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* --- 5. Модальне вікно СТВОРЕННЯ/РЕДАГУВАННЯ ТОВАРУ --- */}
      {isProductFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <form 
            onSubmit={handleProductSubmit}
            className="bg-white dark:bg-[#111827] rounded-3xl max-w-lg w-full border border-slate-100 dark:border-slate-800 shadow-2xl p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto relative animate-float"
            style={{ animationDuration: '0s' }}
          >
            <button
              type="button"
              onClick={() => setIsProductFormOpen(false)}
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col gap-1 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-xl font-extrabold font-display">
                {editingProduct ? `Редагувати: ${editingProduct.name}` : 'Додати новий товар 🧸'}
              </h3>
              <p className="text-[10px] text-slate-400">
                Заповніть інформацію, щоб оновити або розмістити нову іграшку в каталозі.
              </p>
            </div>

            {/* Назва товару */}
            <div className="flex flex-col gap-1">
              <label htmlFor="prodName" className="text-xs font-bold text-slate-500">Назва іграшки *:</label>
              <input
                id="prodName"
                type="text"
                required
                placeholder="Введіть назву товару"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="w-full text-xs px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-1.5 focus:ring-indigo-500"
              />
            </div>

            {/* Опис товару */}
            <div className="flex flex-col gap-1">
              <label htmlFor="prodDesc" className="text-xs font-bold text-slate-500">Опис іграшки:</label>
              <textarea
                id="prodDesc"
                rows={3}
                placeholder="Вкажіть корисні матеріали, розміри або особливості іграшки"
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                className="w-full text-xs px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-1.5 focus:ring-indigo-500 resize-none"
              />
            </div>

            {/* Завантаження фото */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-500">Фото товару:</label>
              
              {/* Прев'ю поточного зображення */}
              {prodImg && (
                <div className="relative w-full h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 mb-1">
                  <img src={prodImg} alt="Прев'ю" className="w-full h-full object-contain" />
                  <button
                    type="button"
                    onClick={() => setProdImg('')}
                    className="absolute top-2 right-2 p-1 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Кнопка завантаження */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  
                  setUploading(true);
                  try {
                    const formData = new FormData();
                    formData.append('file', file);
                    
                    const res = await fetch('/api/admin/upload', {
                      method: 'POST',
                      body: formData,
                    });
                    const data = await res.json();
                    
                    if (data.success) {
                      setProdImg(data.url);
                      showToast('Фото успішно завантажено!', 'success');
                    } else {
                      showToast(data.error || 'Помилка завантаження', 'error');
                    }
                  } catch {
                    showToast('Не вдалося завантажити фото', 'error');
                  } finally {
                    setUploading(false);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }
                }}
              />
              
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl border-2 border-dashed text-xs font-bold transition-all ${
                  uploading
                    ? 'border-amber-300 bg-amber-50 text-amber-600 cursor-wait'
                    : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-600 cursor-pointer'
                }`}
              >
                {uploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                    Завантажується...
                  </>
                ) : (
                  <>
                    {prodImg ? <ImageIcon className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                    {prodImg ? 'Змінити фото' : 'Обрати фото з пристрою'}
                  </>
                )}
              </button>
              <span className="text-[9px] text-slate-400 text-center">JPG, PNG, WEBP • макс. 5 МБ</span>
            </div>

            {/* Відділ товару (ПЕРЕД категорією щоб фільтрувати) */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-500">Відділ *:</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setProdDept('reception'); setProdCatId(''); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold border transition-all ${
                    prodDept === 'reception'
                      ? 'bg-purple-50 text-purple-600 border-purple-300 shadow-sm'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  Рецепція
                </button>
                <button
                  type="button"
                  onClick={() => { setProdDept('workshop'); setProdCatId(''); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold border transition-all ${
                    prodDept === 'workshop'
                      ? 'bg-amber-50 text-amber-600 border-amber-300 shadow-sm'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  Майстерня
                </button>
                <button
                  type="button"
                  onClick={() => { setProdDept('both'); setProdCatId(''); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold border transition-all ${
                    prodDept === 'both'
                      ? 'bg-indigo-50 text-indigo-600 border-indigo-300 shadow-sm'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                  }`}
                >
                  ✨ Обидва
                </button>
              </div>
            </div>

            {/* Категорія товару (фільтрована по відділу) */}
            <div className="flex flex-col gap-1">
              <label htmlFor="prodCat" className="text-xs font-bold text-slate-500">Категорія *:</label>
              <select
                id="prodCat"
                value={prodCatId}
                required
                onChange={(e) => setProdCatId(e.target.value)}
                className="w-full text-xs px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-1.5 focus:ring-indigo-500"
              >
                <option value="">-- Оберіть категорію --</option>
                {categories
                  .filter((cat) => {
                    const dept = cat.department || 'reception';
                    return dept === prodDept || dept === 'both' || prodDept === 'both';
                  })
                  .map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
              </select>
            </div>

            {/* Статус активності (isActive) */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border text-xs">
              <div className="flex flex-col">
                <span className="font-bold">Відображати в каталозі</span>
                <span className="text-[10px] text-slate-400">Покупці бачитимуть цей товар на сайті</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodActive}
                  onChange={(e) => setProdActive(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            {/* Кнопки збереження */}
            <div className="flex gap-3 justify-end border-t border-slate-100 dark:border-slate-800 pt-4 mt-2">
              <button
                type="button"
                onClick={() => setIsProductFormOpen(false)}
                className="px-5 py-2.5 rounded-xl border text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow shadow-purple-500/10 transition-transform hover:scale-101"
              >
                {editingProduct ? 'Зберегти зміни' : 'Опублікувати'}
              </button>
            </div>

          </form>
        </div>
      )}
      {/* --- 6. Модальне вікно СТВОРЕННЯ/РЕДАГУВАННЯ КАТЕГОРІЇ --- */}
      {isCategoryFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <form 
            onSubmit={handleCategorySubmit}
            className="bg-white dark:bg-[#111827] rounded-3xl max-w-md w-full border border-slate-100 dark:border-slate-800 shadow-2xl p-6 flex flex-col gap-5 relative animate-float"
            style={{ animationDuration: '0s' }}
          >
            <button
              type="button"
              onClick={() => setIsCategoryFormOpen(false)}
              className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col gap-1 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-xl font-extrabold font-display">
                {editingCategory ? `Редагувати: ${editingCategory.name}` : 'Додати нову категорію 📂'}
              </h3>
              <p className="text-[10px] text-slate-400">
                Заповніть назву та вкажіть батьківську категорію для побудови ієрархії.
              </p>
            </div>

            {/* Назва категорії */}
            <div className="flex flex-col gap-1">
              <label htmlFor="catName" className="text-xs font-bold text-slate-500">Назва категорії *:</label>
              <input
                id="catName"
                type="text"
                required
                placeholder="Приклад: Ляльки, Для хлопчиків"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full text-xs px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-1.5 focus:ring-indigo-500"
              />
            </div>

            {/* Відділ категорії — ПЕРЕД батьківською, щоб фільтрувати список */}
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-500">Відділ *:</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setCatDept('reception'); setCatParentId(''); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold border transition-all ${
                    catDept === 'reception'
                      ? 'bg-purple-50 text-purple-600 border-purple-300 shadow-sm'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                  }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  Рецепція
                </button>
                <button
                  type="button"
                  onClick={() => { setCatDept('workshop'); setCatParentId(''); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold border transition-all ${
                    catDept === 'workshop'
                      ? 'bg-amber-50 text-amber-600 border-amber-300 shadow-sm'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                  }`}
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  Майстерня
                </button>
                <button
                  type="button"
                  onClick={() => { setCatDept('both'); setCatParentId(''); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl text-xs font-bold border transition-all ${
                    catDept === 'both'
                      ? 'bg-indigo-50 text-indigo-600 border-indigo-300 shadow-sm'
                      : 'bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600'
                  }`}
                >
                  ✨ Обидва
                </button>
              </div>
            </div>

            {/* Батьківська категорія — фільтрується по обраному відділу */}
            <div className="flex flex-col gap-1">
              <label htmlFor="catParent" className="text-xs font-bold text-slate-500">Батьківська категорія (підкатегорія для):</label>
              <select
                id="catParent"
                value={catParentId}
                onChange={(e) => setCatParentId(e.target.value)}
                className="w-full text-xs px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-1.5 focus:ring-indigo-500"
              >
                <option value="">-- Немає (Головна категорія) --</option>
                {categories
                  .filter((cat) => {
                    if (editingCategory && cat.id === editingCategory.id) return false;
                    const dept = cat.department || 'reception'; // NULL/undefined → 'reception'
                    return dept === catDept || dept === 'both' || catDept === 'both';
                  })
                  .map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
              </select>
            </div>


            {/* Кнопки збереження */}
            <div className="flex gap-3 justify-end border-t border-slate-100 dark:border-slate-800 pt-4 mt-2">
              <button
                type="button"
                onClick={() => setIsCategoryFormOpen(false)}
                className="px-5 py-2.5 rounded-xl border text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Скасувати
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow shadow-indigo-500/10 transition-transform hover:scale-101"
              >
                {editingCategory ? 'Зберегти зміни' : 'Створити'}
              </button>
            </div>

          </form>
        </div>
      )}

      </div>

      {/* --- 7. Шаблон для друку замовлення --- */}
      {viewingOrder && (
        <div className="hidden print:block bg-white text-black p-8 font-sans text-xs min-h-screen">
          {/* Заголовок */}
          <div className="text-center mb-6 border-b-2 border-gray-300 pb-4">
            <h1 className="text-2xl font-bold text-gray-900 uppercase">Країна Мрій</h1>
            <p className="text-lg font-bold text-gray-700 mt-1">ЗАМОВЛЕННЯ №00{viewingOrder.id}</p>
            <p className="text-xs text-gray-500 mt-1">
              Дата: {new Date(viewingOrder.createdAt).toLocaleString('uk-UA')}
            </p>
            {viewingOrder.department && (
              <p className="text-xs font-bold text-gray-800 mt-1">
                Відділ: {viewingOrder.department === 'workshop' ? '🎨 Творча Майстерня' : '🏪 Рецепція'}
              </p>
            )}
          </div>

          {/* Інформація про замовника */}
          <div className="mb-6">
            <h2 className="text-sm font-bold text-gray-900 mb-2 border-b border-gray-200 pb-1 uppercase tracking-wide">Замовник</h2>
            <table className="w-full text-xs">
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-1 text-gray-500 font-bold w-1/3">Логін:</td>
                  <td className="py-1 text-gray-900">{viewingOrder.user.username}</td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-1 text-gray-500 font-bold">Пошта:</td>
                  <td className="py-1 text-gray-900">{viewingOrder.user.email}</td>
                </tr>
                {(viewingOrder.city || viewingOrder.user.city) && (
                  <tr className="border-b border-gray-100">
                    <td className="py-1 text-gray-500 font-bold">Місто:</td>
                    <td className="py-1 text-gray-900">{viewingOrder.city || viewingOrder.user.city}</td>
                  </tr>
                )}
                {(viewingOrder.institution || viewingOrder.user.institution) && (
                  <tr className="border-b border-gray-100">
                    <td className="py-1 text-gray-500 font-bold">Заклад / Адреса:</td>
                    <td className="py-1 text-gray-900">{viewingOrder.institution || viewingOrder.user.institution}</td>
                  </tr>
                )}
                <tr>
                  <td className="py-1 text-gray-500 font-bold">Статус замовлення:</td>
                  <td className="py-1 text-gray-900 font-bold uppercase">
                    {viewingOrder.status === 'pending' ? 'Нове' :
                     viewingOrder.status === 'processing' ? 'В роботі' :
                     viewingOrder.status === 'completed' ? 'Виконано' : 'Скасовано'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Товари */}
          <div className="mb-6">
            <h2 className="text-sm font-bold text-gray-900 mb-2 border-b border-gray-200 pb-1 uppercase tracking-wide">Товари у замовленні</h2>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100 border border-gray-300">
                  <th className="border border-gray-300 px-3 py-1.5 text-center font-bold text-gray-700 w-10">№</th>
                  <th className="border border-gray-300 px-3 py-1.5 text-left font-bold text-gray-700">Назва товару</th>
                  <th className="border border-gray-300 px-3 py-1.5 text-left font-bold text-gray-700">Коментар</th>
                  <th className="border border-gray-300 px-3 py-1.5 text-center font-bold text-gray-700 w-24">Кількість</th>
                </tr>
              </thead>
              <tbody>
                {viewingOrder.items.map((item, index) => (
                  <tr key={item.id} className="border border-gray-300">
                    <td className="border border-gray-300 px-3 py-1.5 text-center text-gray-600">{index + 1}</td>
                    <td className="border border-gray-300 px-3 py-1.5 text-gray-900 font-bold">{item.product.name}</td>
                    <td className="border border-gray-300 px-3 py-1.5 text-gray-600 italic">
                      {item.comment || '—'}
                    </td>
                    <td className="border border-gray-300 px-3 py-1.5 text-center text-gray-900 font-bold">{item.quantity} шт.</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Підсумок */}
          <div className="mt-6 pt-4 border-t-2 border-gray-300 text-right">
            <p className="text-xs text-gray-600">
              Всього товарів: <strong className="text-sm text-gray-900 ml-1">{viewingOrder.items.reduce((acc, i) => acc + i.quantity, 0)} шт.</strong>
            </p>
            <p className="text-xs text-gray-600 mt-1">
              Унікальних позицій: <strong className="text-sm text-gray-900 ml-1">{viewingOrder.items.length}</strong>
            </p>
          </div>

          {/* Підписи */}
          <div className="mt-12 pt-6 border-t border-gray-200">
            <div className="flex justify-between mt-12 gap-8">
              <div className="w-1/2">
                <p className="text-xs text-gray-500 mb-10">Підпис замовника:</p>
                <div className="border-t border-gray-300"></div>
              </div>
              <div className="w-1/2">
                <p className="text-xs text-gray-500 mb-10">Підпис виконавця:</p>
                <div className="border-t border-gray-300"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ДЕТАЛЬНІ МОДАЛЬНІ ВІКНА АНАЛІТИКИ */}
      {/* ========================================================================= */}
      {activeDetailModal.type && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
          <div className="bg-white dark:bg-[#111827] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Шапка модального вікна */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/20">
              <div className="flex items-center gap-2.5">
                {activeDetailModal.type === 'buyerOrders' && (
                  <button 
                    onClick={() => { setActiveDetailModal({ type: 'buyers' }); setDetailSearch(''); }}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-indigo-500 transition-colors text-xs font-bold"
                    title="Назад до списку покупців"
                  >
                    ⬅️ Назад
                  </button>
                )}
                <h3 className="font-display font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                  {activeDetailModal.type === 'products' && '🧸 Повний реєстр замовлень товарів'}
                  {activeDetailModal.type === 'cities' && '📍 Географічна статистика по містах'}
                  {activeDetailModal.type === 'institutions' && '🏢 Повний перелік закладів та локацій'}
                  {activeDetailModal.type === 'buyers' && '👑 Рейтинг активності покупців'}
                  {activeDetailModal.type === 'buyerOrders' && `👤 Замовлення покупця: ${activeDetailModal.buyerName}`}
                </h3>
              </div>
              <button
                onClick={() => setActiveDetailModal({ type: null })}
                className="p-1.5 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                title="Закрити"
              >
                ✕
              </button>
            </div>

            {/* Рядок Пошуку */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-900/10 flex items-center gap-2">
              <span className="text-sm">🔍</span>
              <input
                type="text"
                placeholder="Швидкий пошук у списку..."
                value={detailSearch}
                onChange={(e) => setDetailSearch(e.target.value)}
                className="w-full bg-transparent text-sm border-0 focus:ring-0 focus:outline-none placeholder-slate-400 focus:placeholder-slate-300 dark:text-white"
                autoFocus
              />
              {detailSearch && (
                <button 
                  onClick={() => setDetailSearch('')}
                  className="text-xs font-bold text-rose-500 hover:underline"
                >
                  Очистити
                </button>
              )}
            </div>

            {/* Контент модалки з прокруткою */}
            <div className="p-6 overflow-y-auto flex-1 max-h-[55vh]">
              
              {/* 1. ТОВАРИ */}
              {activeDetailModal.type === 'products' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="col-span-1 text-center">№</span>
                    <span className="col-span-6">Назва товару</span>
                    <span className="col-span-3">Категорія</span>
                    <span className="col-span-2 text-right">Кількість</span>
                  </div>
                  {filteredProductsDetail.map((p, idx) => {
                    const totalQty = analyticsData.totalItemsCount || 1;
                    const pct = ((p.qty / totalQty) * 100).toFixed(1);
                    return (
                      <div key={idx} className="grid grid-cols-12 items-center text-xs py-2 border-b last:border-0 border-slate-50 dark:border-slate-900 hover:bg-slate-50/40 dark:hover:bg-slate-900/10 px-1 rounded-lg transition-colors">
                        <span className="col-span-1 text-center text-slate-400 font-bold">{idx + 1}</span>
                        <div className="col-span-6 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <span className="text-base">🧸</span>
                          <span className="truncate" title={p.name}>{p.name}</span>
                        </div>
                        <span className="col-span-3 text-slate-500 truncate">{p.category}</span>
                        <div className="col-span-2 text-right flex flex-col items-end">
                          <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{p.qty} шт.</span>
                          <span className="text-[9px] text-slate-400 font-medium">{pct}% від усіх</span>
                        </div>
                      </div>
                    );
                  })}
                  {filteredProductsDetail.length === 0 && (
                    <div className="text-center py-8 text-slate-400 italic">Товарів за запитом не знайдено</div>
                  )}
                </div>
              )}

              {/* 2. МІСТА */}
              {activeDetailModal.type === 'cities' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="col-span-1 text-center">№</span>
                    <span className="col-span-8">Місто / Населений пункт</span>
                    <span className="col-span-3 text-right">Замовлень</span>
                  </div>
                  {filteredCitiesDetail.map((c, idx) => {
                    const totalCount = analyticsData.totalOrdersCount || 1;
                    const pct = ((c.count / totalCount) * 100).toFixed(1);
                    return (
                      <div key={idx} className="grid grid-cols-12 items-center text-xs py-2.5 border-b last:border-0 border-slate-50 dark:border-slate-900 hover:bg-slate-50/40 dark:hover:bg-slate-900/10 px-1 rounded-lg transition-colors">
                        <span className="col-span-1 text-center text-slate-400 font-bold">{idx + 1}</span>
                        <span className="col-span-8 font-bold text-slate-800 dark:text-slate-200">📍 {c.name}</span>
                        <div className="col-span-3 text-right flex flex-col items-end">
                          <span className="font-extrabold text-blue-600 dark:text-blue-400">{c.count} зам.</span>
                          <span className="text-[9px] text-slate-400 font-medium">{pct}% замовлень</span>
                        </div>
                      </div>
                    );
                  })}
                  {filteredCitiesDetail.length === 0 && (
                    <div className="text-center py-8 text-slate-400 italic">Міст за запитом не знайдено</div>
                  )}
                </div>
              )}

              {/* 3. ЗАКЛАДИ */}
              {activeDetailModal.type === 'institutions' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="col-span-1 text-center">№</span>
                    <span className="col-span-8">Заклад / Установа / Локація</span>
                    <span className="col-span-3 text-right">Замовлень</span>
                  </div>
                  {filteredInstitutionsDetail.map((inst, idx) => {
                    const totalCount = analyticsData.totalOrdersCount || 1;
                    const pct = ((inst.count / totalCount) * 100).toFixed(1);
                    return (
                      <div key={idx} className="grid grid-cols-12 items-center text-xs py-2.5 border-b last:border-0 border-slate-50 dark:border-slate-900 hover:bg-slate-50/40 dark:hover:bg-slate-900/10 px-1 rounded-lg transition-colors">
                        <span className="col-span-1 text-center text-slate-400 font-bold">{idx + 1}</span>
                        <span className="col-span-8 font-bold text-slate-800 dark:text-slate-200">🏢 {inst.name}</span>
                        <div className="col-span-3 text-right flex flex-col items-end">
                          <span className="font-extrabold text-purple-600 dark:text-purple-400">{inst.count} зам.</span>
                          <span className="text-[9px] text-slate-400 font-medium">{pct}% замовлень</span>
                        </div>
                      </div>
                    );
                  })}
                  {filteredInstitutionsDetail.length === 0 && (
                    <div className="text-center py-8 text-slate-400 italic">Закладів за запитом не знайдено</div>
                  )}
                </div>
              )}

              {/* 4. ПОКУПЦІ */}
              {activeDetailModal.type === 'buyers' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-12 text-[10px] font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="col-span-1 text-center">№</span>
                    <span className="col-span-5">Покупець (Email)</span>
                    <span className="col-span-3 text-center">Замовлень</span>
                    <span className="col-span-3 text-right">Куплено іграшок</span>
                  </div>
                  {filteredBuyersDetail.map((b, idx) => (
                    <div 
                      key={idx} 
                      onClick={() => setActiveDetailModal({ type: 'buyerOrders', buyerEmail: b.email, buyerName: b.username })}
                      className="grid grid-cols-12 items-center text-xs py-2.5 border-b last:border-0 border-slate-50 dark:border-slate-900 hover:bg-slate-100/40 dark:hover:bg-slate-800/20 cursor-pointer px-1 rounded-lg transition-colors"
                      title="Клацніть, щоб переглянути детальні замовлення"
                    >
                      <span className="col-span-1 text-center text-slate-400 font-bold">{idx + 1}</span>
                      <div className="col-span-5 flex flex-col gap-0.5">
                        <span className="font-bold text-slate-800 dark:text-slate-200">👤 {b.username}</span>
                        <span className="text-[10px] text-slate-400 truncate">{b.email}</span>
                      </div>
                      <span className="col-span-3 text-center font-extrabold text-indigo-600 dark:text-indigo-400 text-sm">
                        {b.ordersCount}
                      </span>
                      <span className="col-span-3 text-right font-bold text-slate-600 dark:text-slate-400">
                        {b.totalItems} шт.
                      </span>
                    </div>
                  ))}
                  {filteredBuyersDetail.length === 0 && (
                    <div className="text-center py-8 text-slate-400 italic">Покупців за запитом не знайдено</div>
                  )}
                </div>
              )}

              {/* 5. ЗАМОВЛЕННЯ КОНКРЕТНОГО ПОКУПЦЯ */}
              {activeDetailModal.type === 'buyerOrders' && (
                <div className="flex flex-col gap-4">
                  {buyerOrdersDetail.map((order, idx) => (
                    <div key={idx} className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/5 flex flex-col gap-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800/60">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-indigo-600 dark:text-indigo-400">№ {order.id}</span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {new Date(order.createdAt).toLocaleDateString('uk-UA')}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            order.status === 'completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400' :
                            order.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400' :
                            order.status === 'processing' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400' :
                            'bg-rose-100 text-rose-700 dark:bg-rose-950/20 dark:text-rose-400'
                          }`}>
                            {order.status === 'completed' ? 'Виконано' :
                             order.status === 'pending' ? 'Нове' :
                             order.status === 'processing' ? 'В роботі' : 'Скасовано'}
                          </span>
                          <button 
                            type="button"
                            onClick={() => { setViewingOrder(order); }}
                            className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-[10px] font-bold rounded-lg transition-all dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 shadow-sm"
                          >
                            Накладна 📋
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-y-1.5 text-xs text-slate-500 font-medium">
                        <div>📍 Місто: <span className="font-bold text-slate-700 dark:text-slate-300">{order.city || order.user.city || 'Не вказано'}</span></div>
                        <div>🏢 Заклад: <span className="font-bold text-slate-700 dark:text-slate-300">{order.institution || order.user.institution || 'Не вказано'}</span></div>
                        <div>🏬 Відділ: <span className="font-bold text-slate-700 dark:text-slate-300">{order.department === 'workshop' ? '🎨 Майстерня' : '🏪 Рецепція'}</span></div>
                        <div>📦 Усього іграшок: <span className="font-bold text-indigo-600 dark:text-indigo-400">{order.items.reduce((sum, item) => sum + item.quantity, 0)} шт.</span></div>
                      </div>

                      <div className="text-[11px] text-slate-400 bg-white dark:bg-slate-900/40 p-2 rounded-xl border border-slate-100/40 dark:border-slate-800">
                        <strong className="text-slate-500">Склад замовлення:</strong>
                        <ul className="list-disc pl-4 mt-1 flex flex-col gap-0.5">
                          {order.items.map((i, k) => (
                            <li key={k}>
                              <span className="font-bold text-slate-700 dark:text-slate-300">{i.product.name}</span>
                              <span className="text-indigo-500 font-extrabold ml-1">x{i.quantity} шт.</span>
                              {i.comment && <span className="text-slate-400 italic ml-1.5">({i.comment})</span>}
                            </li>
                          ))}
                        </ul>
                      </div>

                    </div>
                  ))}
                  {buyerOrdersDetail.length === 0 && (
                    <div className="text-center py-8 text-slate-400 italic">Замовлень за цим запитом не знайдено</div>
                  )}
                </div>
              )}

            </div>

          </div>
        </div>
      )}
    </>
  );
}
