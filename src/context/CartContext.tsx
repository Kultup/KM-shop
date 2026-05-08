'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type CartItemType = {
  id: number;          // product id
  name: string;        // product name
  image_url: string;   // product image
  quantity: number;    // quantity added
  department?: string; // 'reception' | 'workshop' | 'both'
};

type CartContextType = {
  cart: CartItemType[];
  addToCart: (product: { id: number; name: string; main_image: string; department?: string }, qty?: number) => void;
  removeFromCart: (productId: number) => void;
  updateQuantity: (productId: number, qty: number) => void;
  clearCart: () => void;
  cartCount: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItemType[]>([]);
  const [mounted, setMounted] = useState(false);

  // Отримання кошика при першому рендері
  useEffect(() => {
    setMounted(true);
    const savedCart = localStorage.getItem('dreamland_cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error('Помилка парсингу кошика:', e);
      }
    }
  }, []);

  // Збереження кошика при зміні його вмісту
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('dreamland_cart', JSON.stringify(cart));
    }
  }, [cart, mounted]);

  const addToCart = (product: { id: number; name: string; main_image: string; department?: string }, qty: number = 1) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + qty }
            : item
        );
      }
      return [
        ...prevCart,
        {
          id: product.id,
          name: product.name,
          image_url: product.main_image || '/static/uploads/products/placeholder.png',
          quantity: qty,
          department: product.department || 'reception',
        },
      ];
    });
  };

  const removeFromCart = (productId: number) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== productId));
  };

  const updateQuantity = (productId: number, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === productId ? { ...item, quantity: qty } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
