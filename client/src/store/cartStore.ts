import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Product } from '../types';
import { useAuthStore } from './authStore';

interface CartState {
  carts: Record<string, CartItem[]>;
  activeUserId: string;
  items: CartItem[]; // alias for current user's items
  
  _setActiveUser: (userId: string) => void;

  addItem: (product: Product, variantId?: string) => void;
  removeItem: (productId: string, variantId?: string) => void;
  updateQty: (productId: string, variantId: string | undefined, qty: number) => void;
  clearCart: () => void;
  totalItems: () => number;
  totalPrice: () => number;
}

const key = (id: string, variantId?: string) => `${id}::${variantId ?? ''}`;

const getInitialUserId = () => useAuthStore.getState().user?.id || 'guest';

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      carts: {},
      activeUserId: 'guest',
      items: [],

      _setActiveUser(userId) {
        set(state => ({
          activeUserId: userId,
          items: state.carts[userId] || [],
        }));
      },

      addItem(product, variantId) {
        set(state => {
          const userId = state.activeUserId;
          const userItems = state.carts[userId] || [];
          const k = key(product.id, variantId);
          const existing = userItems.find(i => key(i.product.id, i.variantId) === k);
          
          let newItems;
          if (existing) {
            newItems = userItems.map(i =>
              key(i.product.id, i.variantId) === k
                ? { ...i, quantity: i.quantity + 1 }
                : i
            );
          } else {
            newItems = [...userItems, { product, variantId, quantity: 1 }];
          }
          return { carts: { ...state.carts, [userId]: newItems }, items: newItems };
        });
      },

      removeItem(productId, variantId) {
        set(state => {
          const userId = state.activeUserId;
          const userItems = state.carts[userId] || [];
          const newItems = userItems.filter(i => key(i.product.id, i.variantId) !== key(productId, variantId));
          return { carts: { ...state.carts, [userId]: newItems }, items: newItems };
        });
      },

      updateQty(productId, variantId, qty) {
        if (qty < 1) { get().removeItem(productId, variantId); return; }
        set(state => {
          const userId = state.activeUserId;
          const userItems = state.carts[userId] || [];
          const newItems = userItems.map(i =>
            key(i.product.id, i.variantId) === key(productId, variantId)
              ? { ...i, quantity: qty }
              : i
          );
          return { carts: { ...state.carts, [userId]: newItems }, items: newItems };
        });
      },

      clearCart: () => {
        set(state => {
          const userId = state.activeUserId;
          return { carts: { ...state.carts, [userId]: [] }, items: [] };
        });
      },

      totalItems: () => get().items.reduce((s, i) => s + i.quantity, 0),

      totalPrice: () =>
        get().items.reduce((s, i) => {
          const variant = i.product.variants.find(v => v.id === i.variantId);
          const basePrice = i.product.salePrice ?? i.product.price;
          return s + (basePrice + (variant?.priceDelta ?? 0)) * i.quantity;
        }, 0),
    }),
    { 
      name: 'vr-cart',
      partialize: (state) => ({ carts: state.carts }),
    }
  )
);

// Khởi tạo ban đầu
useCartStore.getState()._setActiveUser(getInitialUserId());

// Đồng bộ khi user đăng nhập/đăng xuất
useAuthStore.subscribe((state) => {
  const userId = state.user?.id || 'guest';
  useCartStore.getState()._setActiveUser(userId);
});
