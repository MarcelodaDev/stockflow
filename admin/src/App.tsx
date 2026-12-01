import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ConfirmDialog from './components/ui/ConfirmDialog';
import ProtectedRoute from './routes/ProtectedRoute';
import AppLayout from './components/AppLayout';
import LoginView from './components/LoginView';
import { Spinner } from './components/ui';

const DashboardView = lazy(() => import('./components/DashboardView'));
const InventoryView = lazy(() => import('./components/InventoryView'));
const SalesView = lazy(() => import('./components/SalesView'));
const ClientsView = lazy(() => import('./components/ClientsView'));
const CardsView = lazy(() => import('./components/CardsView'));
const ReportsView = lazy(() => import('./components/ReportsView'));
const UsersView = lazy(() => import('./components/UsersView'));
const ProfileView = lazy(() => import('./components/ProfileView'));

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <ToastProvider>
                    <ConfirmDialog>
                        <Suspense fallback={<Spinner />}>
                            <Routes>
                                <Route path="/login" element={<LoginView />} />
                                <Route
                                    element={
                                        <ProtectedRoute>
                                            <AppLayout />
                                        </ProtectedRoute>
                                    }
                                >
                                    <Route path="/" element={<DashboardView />} />
                                    <Route path="/inventario" element={<InventoryView />} />
                                    <Route path="/ventas" element={<SalesView />} />
                                    <Route path="/clientes" element={<ClientsView />} />
                                    <Route path="/reportes" element={<ReportsView />} />
                                    <Route path="/perfil" element={<ProfileView />} />
                                    <Route
                                        path="/tarjetas"
                                        element={
                                            <ProtectedRoute roles={['admin']}>
                                                <CardsView />
                                            </ProtectedRoute>
                                        }
                                    />
                                    <Route
                                        path="/usuarios"
                                        element={
                                            <ProtectedRoute roles={['admin']}>
                                                <UsersView />
                                            </ProtectedRoute>
                                        }
                                    />
                                </Route>
                                <Route path="*" element={<Navigate to="/" replace />} />
                            </Routes>
                        </Suspense>
                    </ConfirmDialog>
                </ToastProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}
