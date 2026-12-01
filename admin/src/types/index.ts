export type Role = 'admin' | 'vendedor' | 'lectura';

export interface User {
    id: number;
    username: string;
    role: Role;
    created_at?: string;
}

export interface Product {
    id: number;
    name: string;
    brand: string | null;
    category: string | null;
    stock: number;
    purchase_price: number;
    sale_price: number;
    vfi: number | null;
}

export interface Client {
    id: number;
    name: string;
    contact: string | null;
    notes: string | null;
}

export type RecommendationStatus = 'GREEN' | 'YELLOW' | 'RED';

export interface Card {
    id: number;
    name: string;
    bank: string;
    last_digits: string | null;
    cut_day: number;
    payment_day: number;
    payment_type: string;
    available_limit: number;
    last_cut_date: string;
    next_payment_date: string;
    payment_if_bought_today: string;
    financing_days: number;
    days_since_cut: number;
    days_until_next_cut: number;
    recommendation_status: RecommendationStatus;
    debt_amount?: number;
}

export interface Expense {
    id: number;
    card_id: number | null;
    amount: number;
    description: string | null;
    purchase_date: string;
    estimated_payment_date: string | null;
    is_paid: number;
    product_id: number | null;
    quantity: number | null;
}

export interface SaleItem {
    id: number;
    sale_id: number;
    product_id: number;
    product_name: string;
    quantity: number;
    unit_price: number;
    unit_profit: number;
}

export interface ShippingDetails {
    type: string;
    address?: string;
    phone?: string;
    courier?: string;
    name?: string;
    dni?: string;
    city?: string;
    place?: string;
}

export interface Sale {
    id: number;
    product_id: number | null;
    client_id: number | null;
    client_name: string | null;
    quantity: number;
    description: string | null;
    sale_date: string;
    total_price: number;
    profit: number;
    shipping_details: ShippingDetails | null;
    items: SaleItem[];
}

export interface Paginated<T> {
    data: T[];
    page: number;
    limit: number;
    total: number;
}

export interface StockHistoryEntry {
    id: number;
    amount: number;
    purchase_date: string;
    quantity: number;
    card_id: number | null;
    card_name: string | null;
    card_bank: string | null;
}

export interface DashboardStats {
    range: string;
    totals: {
        sales_count: number;
        revenue: number;
        profit: number;
        inventory_units: number;
        inventory_cost_value: number;
        expected_profit: number;
        product_count: number;
        low_stock_count: number;
        total_debt: number;
    };
    timeline: { bucket: string; sales: number; revenue: number; profit: number }[];
    topProducts: { name: string; brand: string | null; units: number; revenue: number }[];
    byCategory: { category: string; units: number; revenue: number }[];
    lowStock: { id: number; name: string; brand: string | null; stock: number }[];
    cards: Card[];
    bestCard: Card | null;
}
