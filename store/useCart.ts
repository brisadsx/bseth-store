
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

const MAX_QUANTITY = 10;

export interface CartItem {
  variantId: string;
  name: string;
  color: string;
  price: number;
  priceCash: number;
  image: string;
  quantity: number;
  stockQuantity?: number;
}

interface CartState {
  cart: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">) => boolean;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  getTotal: () => number;
  getCount: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      cart: [],

      addItem: (newItem) => {
        const availableStock = newItem.stockQuantity ?? MAX_QUANTITY;
        const maxQuantity = Math.min(MAX_QUANTITY, availableStock);

        if (maxQuantity < 1) return false;

        const existingItem = get().cart.find(
          (item) => item.variantId === newItem.variantId
        );

        if (existingItem && existingItem.quantity >= maxQuantity) {
          return false;
        }

        set((state) => {
          const alreadyInCart = state.cart.some(
            (item) => item.variantId === newItem.variantId
          );

          if (alreadyInCart) {
            return {
              cart: state.cart.map((item) =>
                item.variantId === newItem.variantId
                  ? {
                      ...item,
                      stockQuantity: availableStock,
                      quantity: Math.min(item.quantity + 1, maxQuantity),
                    }
                  : item
              ),
            };
          }

          return {
            cart: [
              ...state.cart,
              {
                ...newItem,
                stockQuantity: availableStock,
                quantity: 1,
              },
            ],
          };
        });

        return true;
      },

      updateQuantity: (variantId, quantity) => {
        if (!Number.isInteger(quantity)) return;

        if (quantity <= 0) {
          set((state) => ({
            cart: state.cart.filter(
              (item) => item.variantId !== variantId
            ),
          }));
          return;
        }

        set((state) => ({
          cart: state.cart.map((item) => {
            if (item.variantId !== variantId) return item;

            const availableStock = item.stockQuantity ?? MAX_QUANTITY;
            const maxQuantity = Math.min(MAX_QUANTITY, availableStock);

            return {
              ...item,
              quantity: Math.min(quantity, maxQuantity),
            };
          }),
        }));
      },

      removeItem: (variantId) =>
        set((state) => ({
          cart: state.cart.filter(
            (item) => item.variantId !== variantId
          ),
        })),

      clearCart: () => set({ cart: [] }),

      getTotal: () =>
        get().cart.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        ),

      getCount: () =>
        get().cart.reduce(
          (count, item) => count + item.quantity,
          0
        ),
    }),
    {
      name: "bseth-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        cart: state.cart,
      }),
    }
  )
);

export const rehydrateCart = () => useCart.persist.rehydrate();
