import { create } from "zustand";

export interface CartItem {
  variantId: string;
  name: string;
  color: string;
  price: number;
  priceCash: number;
  image: string;
  quantity: number;
}

interface CartState {
  cart: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  getTotal: () => number;
  getCount: () => number; 
}

export const useCart = create<CartState>((set, get) => ({
  cart: [],
  
  addItem: (newItem) => set((state) => {
    const existingIndex = state.cart.findIndex(i => i.variantId === newItem.variantId);
    if (existingIndex > -1) {
      const updatedCart = [...state.cart];
      updatedCart[existingIndex].quantity += 1;
      return { cart: updatedCart };
    }
    return { cart: [...state.cart, { ...newItem, quantity: 1 }] };
  }),

  removeItem: (variantId) => set((state) => ({
    cart: state.cart.filter((i) => i.variantId !== variantId)
  })),

  clearCart: () => set({ cart: [] }),

  getTotal: () => {
    return get().cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  },

  getCount: () => {
    return get().cart.reduce((count, item) => count + item.quantity, 0);
  }
}));