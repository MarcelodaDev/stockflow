import { products } from './products';
import type { Combo } from '../types';

// Helper to find product by id
const getP = (id: string) => products.find(p => p.id === id)!;

export const combos: Combo[] = [
  // Combos The Champ / Legendary / StockFlow Power
  {
    id: 'c-champ',
    name: 'Combo "The Champ"',
    description: 'Incluye de regalo: 1 Serving de Psychotic y 1 Protein Crisp Bar.',
    products: [getP('prot-2'), getP('crea-3')],
    totalPrice: 70.00, // 40 + 25 + 5
    discountPrice: 62.00
  },
  {
    id: 'c-legendary',
    name: 'Combo "Legendary"',
    description: 'Incluye de regalo: 1 Serving de Psychotic y 1 Protein Crisp Bar.',
    products: [getP('prot-2'), getP('crea-2')],
    totalPrice: 73.00, // 40 + 28 + 5
    discountPrice: 65.00
  },
  {
    id: 'c-iso-rec',
    name: 'Combo "ISO Recovery"',
    description: 'Incluye de regalo: 1 Serving de Psychotic y 1 Protein Crisp Bar.',
    products: [getP('prot-1'), getP('crea-3')],
    totalPrice: 85.00, // 55 + 25 + 5
    discountPrice: 75.00
  },

  // Combos Salud
  {
    id: 'c-vitalidad',
    name: 'Combo Vitalidad',
    description: 'Proteína Hoch Sport + Citrato de Magnesio para bienestar integral.',
    products: [getP('prot-2'), getP('salud-3')],
    totalPrice: 65.00, // 40 + 20 + 5
    discountPrice: 58.00
  },
  {
    id: 'c-salud-full',
    name: 'Combo Salud Full',
    description: 'Omega 3 VivaNaturals + Selenio Thorne. Máxima protección y salud.',
    products: [getP('salud-1'), getP('salud-2')],
    totalPrice: 113.00, // 80 + 28 + 5
    discountPrice: 105.00
  },

  // Combos Fitness Full
  {
    id: 'c-fitness-full-1',
    name: 'Combo Fitness Full (Hoch)',
    description: 'Hoch + Nutrex + Citrato. Incluye Regalos: Psychotic + Protein Crisp Bar.',
    products: [getP('prot-2'), getP('crea-3'), getP('salud-3')],
    totalPrice: 90.00, // 40 + 25 + 20 + 5
    discountPrice: 78.00
  },
  {
    id: 'c-iso-full-max',
    name: 'Combo ISO Full (Dragon)',
    description: 'ISO Premium + Dragon Pharma + Citrato. Incluye Regalos: Psychotic + Protein Crisp Bar.',
    products: [getP('prot-1'), getP('crea-1'), getP('salud-3')],
    totalPrice: 115.00, // 55 + 35 + 20 + 5
    discountPrice: 100.00
  }
];
