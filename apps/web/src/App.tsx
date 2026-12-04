import { useEffect } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppErrorFallback } from '@/components/AppErrorFallback';
import { DocumentSeo } from '@/components/DocumentSeo';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { AppLayout } from '@/layouts/AppLayout';
import { AdminFeedbackPage } from '@/pages/admin/AdminFeedbackPage';
import { AdminIngestionPage } from '@/pages/admin/AdminIngestionPage';
import { AdminLayout } from '@/pages/admin/AdminLayout';
import { AdminLotteriesPage } from '@/pages/admin/AdminLotteriesPage';
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage';
import { LoginPage } from '@/pages/LoginPage';
import { LotteriesPage } from '@/pages/LotteriesPage';
import { LotteryDetailPage } from '@/pages/LotteryDetailPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { RegisterPage } from '@/pages/RegisterPage';
import { useAuthStore } from '@/stores/authStore';

function AppRoutes() {
  const hydrate = useAuthStore((s) => s.hydrate);
  useRealtimeSync();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <>
      <DocumentSeo />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<LotteriesPage />} />
          <Route path="lotteries/:stolotoName" element={<LotteryDetailPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="users" replace />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="lotteries" element={<AdminLotteriesPage />} />
            <Route path="feedback" element={<AdminFeedbackPage />} />
            <Route path="links" element={<Navigate to="/admin/lotteries" replace />} />
            <Route path="ingestion" element={<AdminIngestionPage />} />
          </Route>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary FallbackComponent={AppErrorFallback}>
        <AppRoutes />
      </ErrorBoundary>
    </BrowserRouter>
  );
}
