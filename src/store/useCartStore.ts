import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { USE_MOCK } from "@/api/config";

export interface CartItem {
  id: string; // unique item key (server cartItemId when synced, or variantId for guests)
  productId: string;
  variantId: string;
  name: string;
  category: string;
  price: number;
  image: string;
  color: string;
  size: string | null;
  quantity: number;
}

interface AddItemOptions {
  openDrawer?: boolean;
}

export interface ChangeVariantPayload {
  variantId: string;
  color: string;
  size: string | null;
  price?: number;
  image?: string;
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  isServerSynced: boolean;
  serverSubtotal: number | null;
  error: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  fetchServerCart: () => Promise<void>;
  mergeGuestCart: () => Promise<void>;
  resetToGuestCart: () => void;
  addItem: (item: Omit<CartItem, "id"> | CartItem, options?: AddItemOptions) => void;
  removeItem: (variantId: string) => void;
  updateQty: (variantId: string, quantity: number) => void;
  changeVariant: (itemId: string, newVariant: ChangeVariantPayload) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      isServerSynced: false,
      serverSubtotal: null,
      error: null,

      openDrawer: () => set({ isOpen: true }),
      closeDrawer: () => set({ isOpen: false }),
      toggleDrawer: () => set((state) => ({ isOpen: !state.isOpen })),

      fetchServerCart: async () => {
        if (USE_MOCK) return;
        try {
          const res = await fetch("/api/cart", { method: "GET" });
          const data = await res.json();
          if (res.ok && Array.isArray(data.items)) {
            set({
              items: data.items,
              serverSubtotal: typeof data.subtotal === "number" ? data.subtotal : null,
              isServerSynced: true,
              error: null,
            });
          }
        } catch {
          // Keep current state on transient network errors
        }
      },

      mergeGuestCart: async () => {
        if (USE_MOCK) return;
        const guestItems = get().isServerSynced ? [] : get().items;
        try {
          if (guestItems.length > 0) {
            const res = await fetch("/api/cart/merge", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                items: guestItems.map((i) => ({
                  productVariantId: i.variantId,
                  quantity: i.quantity,
                })),
              }),
            });
            const data = await res.json();
            if (res.ok && Array.isArray(data.items)) {
              set({
                items: data.items,
                serverSubtotal: typeof data.subtotal === "number" ? data.subtotal : null,
                isServerSynced: true,
                error: null,
              });
              return;
            }
          }
          await get().fetchServerCart();
        } catch {
          await get().fetchServerCart();
        }
      },

      resetToGuestCart: () => {
        if (USE_MOCK) return;
        set({ items: [], serverSubtotal: null, isServerSynced: false, error: null });
      },

      addItem: (newItem, options) => {
        const isDesktop = typeof window !== "undefined" && window.innerWidth >= 768;
        const shouldOpen = options?.openDrawer ?? isDesktop;

        if (!USE_MOCK && get().isServerSynced) {
          const productVariantId = newItem.variantId;
          const quantity = newItem.quantity || 1;
          if (shouldOpen) {
            set({ isOpen: true });
          }
          void (async () => {
            try {
              const res = await fetch("/api/cart", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productVariantId, quantity }),
              });
              const data = await res.json();
              if (res.ok && Array.isArray(data.items)) {
                set({
                  items: data.items,
                  serverSubtotal: typeof data.subtotal === "number" ? data.subtotal : null,
                  error: null,
                });
              } else {
                set({ error: data?.error || "Failed to add item to cart" });
              }
            } catch {
              set({ error: "Unable to reach cart service" });
            }
          })();
          return;
        }

        set((state) => {
          const itemId =
            newItem.variantId ||
            ("id" in newItem ? (newItem as CartItem).id : undefined) ||
            `${newItem.productId}-${newItem.color}-${newItem.size || "nosize"}`;
          const existingIndex = state.items.findIndex(
            (item) => item.variantId === itemId || item.id === itemId
          );

          let updatedItems: CartItem[];

          if (existingIndex > -1) {
            updatedItems = [...state.items];
            updatedItems[existingIndex] = {
              ...updatedItems[existingIndex],
              quantity: updatedItems[existingIndex].quantity + (newItem.quantity || 1),
            };
          } else {
            const formattedItem: CartItem = {
              ...newItem,
              id: itemId,
              variantId: itemId,
              quantity: newItem.quantity || 1,
            };
            updatedItems = [...state.items, formattedItem];
          }

          return {
            items: updatedItems,
            isOpen: shouldOpen ? true : state.isOpen,
          };
        });
      },

      removeItem: (variantId) => {
        if (!USE_MOCK && get().isServerSynced) {
          const target = get().items.find(
            (item) => item.id === variantId || item.variantId === variantId
          );
          if (!target) return;
          void (async () => {
            try {
              const res = await fetch(`/api/cart/${encodeURIComponent(target.id)}`, {
                method: "DELETE",
              });
              const data = await res.json();
              if (res.ok && Array.isArray(data.items)) {
                set({
                  items: data.items,
                  serverSubtotal: typeof data.subtotal === "number" ? data.subtotal : null,
                  error: null,
                });
              }
            } catch {
              set({ error: "Unable to remove item from cart" });
            }
          })();
          return;
        }

        set((state) => ({
          items: state.items.filter(
            (item) => item.variantId !== variantId && item.id !== variantId
          ),
        }));
      },

      updateQty: (variantId, quantity) => {
        if (!USE_MOCK && get().isServerSynced) {
          const target = get().items.find(
            (item) => item.id === variantId || item.variantId === variantId
          );
          if (!target) return;
          if (quantity <= 0) {
            get().removeItem(target.id);
            return;
          }
          void (async () => {
            try {
              const res = await fetch(`/api/cart/${encodeURIComponent(target.id)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ quantity }),
              });
              const data = await res.json();
              if (res.ok && Array.isArray(data.items)) {
                set({
                  items: data.items,
                  serverSubtotal: typeof data.subtotal === "number" ? data.subtotal : null,
                  error: null,
                });
              }
            } catch {
              set({ error: "Unable to update cart quantity" });
            }
          })();
          return;
        }

        set((state) => ({
          items:
            quantity <= 0
              ? state.items.filter(
                  (item) => item.variantId !== variantId && item.id !== variantId
                )
              : state.items.map((item) =>
                  item.variantId === variantId || item.id === variantId
                    ? { ...item, quantity }
                    : item
                ),
        }));
      },

      changeVariant: (itemId, newVariant) => {
        if (!USE_MOCK && get().isServerSynced) {
          const target = get().items.find(
            (item) => item.id === itemId || item.variantId === itemId
          );
          if (!target) return;
          void (async () => {
            try {
              await fetch(`/api/cart/${encodeURIComponent(target.id)}`, {
                method: "DELETE",
              });
              const res = await fetch("/api/cart", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  productVariantId: newVariant.variantId,
                  quantity: target.quantity,
                }),
              });
              const data = await res.json();
              if (res.ok && Array.isArray(data.items)) {
                set({
                  items: data.items,
                  serverSubtotal: typeof data.subtotal === "number" ? data.subtotal : null,
                  error: null,
                });
              }
            } catch {
              set({ error: "Unable to change cart variant" });
            }
          })();
          return;
        }

        set((state) => {
          const targetIndex = state.items.findIndex(
            (item) => item.id === itemId || item.variantId === itemId
          );
          if (targetIndex === -1) return state;

          const existingItem = state.items[targetIndex];
          const newId = newVariant.variantId;

          // Check if the target variant already exists in another cart item
          const duplicateIndex = state.items.findIndex(
            (item, idx) =>
              idx !== targetIndex && (item.variantId === newId || item.id === newId)
          );

          if (duplicateIndex > -1) {
            const mergedItems = state.items
              .map((item, idx) => {
                if (idx === duplicateIndex) {
                  return {
                    ...item,
                    quantity: item.quantity + existingItem.quantity,
                  };
                }
                return item;
              })
              .filter((_, idx) => idx !== targetIndex);
            return { items: mergedItems };
          }

          const updatedItems = [...state.items];
          updatedItems[targetIndex] = {
            ...existingItem,
            id: newId,
            variantId: newId,
            color: newVariant.color,
            size: newVariant.size,
            price: newVariant.price ?? existingItem.price,
            image: newVariant.image ?? existingItem.image,
          };

          return { items: updatedItems };
        });
      },

      clearCart: () => {
        if (!USE_MOCK && get().isServerSynced) {
          const currentItems = get().items;
          set({ items: [], serverSubtotal: null });
          void (async () => {
            await Promise.all(
              currentItems.map((item) =>
                fetch(`/api/cart/${encodeURIComponent(item.id)}`, {
                  method: "DELETE",
                }).catch(() => null)
              )
            );
          })();
          return;
        }
        set({ items: [] });
      },

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getTotalPrice: () => {
        const state = get();
        if (!USE_MOCK && state.isServerSynced && state.serverSubtotal !== null) {
          return state.serverSubtotal;
        }
        return state.items.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        );
      },
    }),
    {
      name: "cloudlette-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.isServerSynced ? [] : state.items,
      }),
    }
  )
);
