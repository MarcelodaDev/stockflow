import type {
    Card, Client, DashboardStats, Expense, Paginated, Product, Role,
    Sale, StockHistoryEntry, User,
} from '../types';

export const TOKEN_KEY = 'token';

export class ApiError extends Error {
    constructor(public status: number, message: string, public code?: string) {
        super(message);
        this.name = 'ApiError';
    }
}

type Query = Record<string, string | number | undefined | null>;

function withQuery(path: string, query?: Query) {
    if (!query) return path;
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
    }
    const qs = params.toString();
    return qs ? `${path}?${qs}` : path;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = localStorage.getItem(TOKEN_KEY);

    const res = await fetch(`/api${path}`, {
        ...init,
        headers: {
            ...(init.body ? { 'Content-Type': 'application/json' } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...init.headers,
        },
    });

    // 401 means the session is gone — log out. 403 means the session is fine but the
    // role is insufficient; the caller shows a message and the user stays logged in.
    if (res.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new Event('auth-error'));
        throw new ApiError(401, 'Tu sesión expiró. Vuelve a iniciar sesión.', 'UNAUTHENTICATED');
    }

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.error ?? 'Ocurrió un error inesperado', body.code);
    }

    if (res.status === 204) return undefined as T;

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) return (await res.text()) as T;
    return res.json();
}

const body = (data: unknown) => ({ body: JSON.stringify(data) });

export const api = {
    auth: {
        login: (username: string, password: string) =>
            request<{ token: string; user: User }>('/auth/login', { method: 'POST', ...body({ username, password }) }),
        me: () => request<User>('/auth/me'),
        changePassword: (current_password: string, new_password: string) =>
            request<{ message: string }>('/auth/me/password', {
                method: 'PUT',
                ...body({ current_password, new_password }),
            }),
    },

    products: {
        list: () => request<Product[]>('/products'),
        create: (data: Partial<Product>) => request<{ id: number }>('/products', { method: 'POST', ...body(data) }),
        update: (id: number, data: Partial<Product>) =>
            request<{ message: string }>(`/products/${id}`, { method: 'PUT', ...body(data) }),
        remove: (id: number) => request<{ message: string }>(`/products/${id}`, { method: 'DELETE' }),
        buy: (id: number, data: { card_id: number | 'cash'; quantity: number; estimated_payment_date?: string }) =>
            request<{ message: string; totalCost: number }>(`/products/${id}/buy`, { method: 'POST', ...body(data) }),
        stockHistory: (id: number) => request<StockHistoryEntry[]>(`/products/${id}/stock-history`),
        removeStockEntry: (expenseId: number) =>
            request<{ message: string }>(`/products/stock-history/${expenseId}`, { method: 'DELETE' }),
        updateStockEntry: (expenseId: number, new_quantity: number) =>
            request<{ message: string }>(`/products/stock-history/${expenseId}`, {
                method: 'PUT',
                ...body({ new_quantity }),
            }),
    },

    clients: {
        list: () => request<Client[]>('/clients'),
        create: (data: Partial<Client>) => request<{ id: number }>('/clients', { method: 'POST', ...body(data) }),
        update: (id: number, data: Partial<Client>) =>
            request<{ message: string }>(`/clients/${id}`, { method: 'PUT', ...body(data) }),
        remove: (id: number) => request<{ message: string }>(`/clients/${id}`, { method: 'DELETE' }),
    },

    sales: {
        list: (query?: Query) => request<Paginated<Sale>>(withQuery('/sales', query)),
        byClient: (clientId: number) => request<Sale[]>(`/sales/client/${clientId}`),
        create: (data: unknown) => request<{ message: string; totalPrice: number; profit: number }>('/sales', {
            method: 'POST',
            ...body(data),
        }),
        update: (id: number, data: unknown) => request<{ message: string }>(`/sales/${id}`, { method: 'PUT', ...body(data) }),
        remove: (id: number) => request<{ message: string }>(`/sales/${id}`, { method: 'DELETE' }),
    },

    cards: {
        list: () => request<Card[]>('/cards'),
        create: (data: Partial<Card>) => request<{ id: number }>('/cards', { method: 'POST', ...body(data) }),
        update: (id: number, data: Partial<Card>) =>
            request<{ message: string }>(`/cards/${id}`, { method: 'PUT', ...body(data) }),
        remove: (id: number) => request<{ message: string }>(`/cards/${id}`, { method: 'DELETE' }),
        pay: (id: number) => request<{ message: string; restored_amount: number }>(`/cards/${id}/pay`, { method: 'POST' }),
    },

    expenses: {
        list: (cardId?: number) => request<Expense[]>(withQuery('/expenses', { card_id: cardId })),
        create: (data: Partial<Expense>) => request<{ id: number }>('/expenses', { method: 'POST', ...body(data) }),
        update: (id: number, data: Partial<Expense>) =>
            request<{ message: string }>(`/expenses/${id}`, { method: 'PUT', ...body(data) }),
        remove: (id: number) => request<{ message: string }>(`/expenses/${id}`, { method: 'DELETE' }),
        pay: (id: number) => request<{ message: string }>(`/expenses/${id}/pay`, { method: 'PUT' }),
    },

    users: {
        list: () => request<User[]>('/users'),
        create: (data: { username: string; password: string; role: Role }) =>
            request<User>('/users', { method: 'POST', ...body(data) }),
        update: (id: number, data: { role?: Role; password?: string }) =>
            request<User>(`/users/${id}`, { method: 'PUT', ...body(data) }),
        remove: (id: number) => request<void>(`/users/${id}`, { method: 'DELETE' }),
    },

    dashboard: {
        stats: (range: string) => request<DashboardStats>(withQuery('/dashboard/stats', { range })),
    },

    reports: {
        sales: (query?: Query) => request<Record<string, unknown>[]>(withQuery('/reports/sales', query)),
        inventory: () => request<Record<string, unknown>[]>('/reports/inventory'),
        profit: (query?: Query) => request<Record<string, unknown>[]>(withQuery('/reports/profit', query)),
    },
};
