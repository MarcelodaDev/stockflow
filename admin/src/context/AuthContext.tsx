import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { api, TOKEN_KEY } from '../lib/apiClient';
import type { Role, User } from '../types';

type Status = 'loading' | 'authenticated' | 'anonymous';

interface AuthValue {
    user: User | null;
    status: Status;
    login: (username: string, password: string) => Promise<void>;
    logout: () => void;
    can: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [status, setStatus] = useState<Status>('loading');

    // The stored token is only a hint; /auth/me is what actually decides. This also
    // means a role changed by an admin takes effect on the next page load.
    const bootstrap = useCallback(async () => {
        if (!localStorage.getItem(TOKEN_KEY)) {
            setStatus('anonymous');
            return;
        }
        try {
            setUser(await api.auth.me());
            setStatus('authenticated');
        } catch {
            localStorage.removeItem(TOKEN_KEY);
            setUser(null);
            setStatus('anonymous');
        }
    }, []);

    useEffect(() => {
        bootstrap();
    }, [bootstrap]);

    useEffect(() => {
        const onAuthError = () => {
            setUser(null);
            setStatus('anonymous');
        };
        window.addEventListener('auth-error', onAuthError);
        return () => window.removeEventListener('auth-error', onAuthError);
    }, []);

    const login = useCallback(async (username: string, password: string) => {
        const { token, user: loggedIn } = await api.auth.login(username, password);
        localStorage.setItem(TOKEN_KEY, token);
        setUser(loggedIn);
        setStatus('authenticated');
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
        setStatus('anonymous');
    }, []);

    const can = useCallback((...roles: Role[]) => !!user && roles.includes(user.role), [user]);

    return (
        <AuthContext.Provider value={{ user, status, login, logout, can }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
    return ctx;
}

export const ROLE_LABELS: Record<Role, string> = {
    admin: 'Administrador',
    vendedor: 'Vendedor',
    lectura: 'Solo lectura',
};

export const CAN_WRITE: Role[] = ['admin', 'vendedor'];
