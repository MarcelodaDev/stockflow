import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';

// The `loading` branch is essential: AuthProvider bootstraps by calling /auth/me, so
// there is a window where user is null but the session is perfectly valid. Without it
// every hard refresh on a deep route bounces the user to the login screen.
export default function ProtectedRoute({ roles, children }: { roles?: Role[]; children: ReactNode }) {
    const { user, status } = useAuth();
    const location = useLocation();

    if (status === 'loading') {
        return (
            <div className="flex h-screen items-center justify-center bg-surface-dim">
                <Loader2 size={32} className="animate-spin text-primary-600" />
            </div>
        );
    }

    if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
    if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

    return <>{children}</>;
}
