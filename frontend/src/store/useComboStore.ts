import { create } from 'zustand';
import type { Product } from '../types';

interface ComboStore {
  selectedProducts: Product[];
  totalPrice: number;
  addProduct: (product: Product) => void;
  removeProduct: (productId: string) => void;
  clearCombo: () => void;
}

export const useCustomComboStore = create<ComboStore>((set) => ({
  selectedProducts: [],
  totalPrice: 0,
  addProduct: (product) => set((state) => ({
    selectedProducts: [...state.selectedProducts, product],
    totalPrice: state.totalPrice + product.price,
  })),
  removeProduct: (productId) => set((state) => {
    const productToRemove = state.selectedProducts.find(p => p.id === productId);
    if (!productToRemove) return state;
    
    // Remove only one instance of the product
    const index = state.selectedProducts.findIndex(p => p.id === productId);
    const newProducts = [...state.selectedProducts];
    newProducts.splice(index, 1);

    return {
      selectedProducts: newProducts,
      totalPrice: state.totalPrice - productToRemove.price,
    };
  }),
  clearCombo: () => set({ selectedProducts: [], totalPrice: 0 }),
}));
