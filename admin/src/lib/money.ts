import type { Product } from '../types';

type Priced = Pick<Product, 'sale_price' | 'purchase_price' | 'vfi'>;

// VFI (variable fee per item) has to come out of every margin calculation. It used to
// be omitted in the sale forms but subtracted in the dashboard, so the profit shown at
// checkout was higher than the real one.
export const unitProfit = (p: Priced) => p.sale_price - p.purchase_price - (p.vfi ?? 0);

export const formatMoney = (value: number) =>
    new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(value ?? 0);

export const formatNumber = (value: number) => new Intl.NumberFormat('es-EC').format(value ?? 0);
