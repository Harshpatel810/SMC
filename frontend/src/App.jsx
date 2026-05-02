import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';

const AuthPage = lazy(() => import('./pages/AuthPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const MaintenancePage = lazy(() => import('./pages/user/MaintenancePage'));
const PaymentRequestsPage = lazy(() => import('./pages/user/PaymentRequestsPage'));
const UserNoticesPage = lazy(() => import('./pages/user/UserNoticesPage'));
const ReceiptsPage = lazy(() => import('./pages/user/ReceiptsPage'));
const UserComplaintsPage = lazy(() => import('./pages/user/UserComplaintsPage'));
const ManagerJoinRequestsPage = lazy(() => import('./pages/manager/ManagerJoinRequestsPage'));
const ManagerMembersPage = lazy(() => import('./pages/manager/ManagerMembersPage'));
const ManagerBillsPage = lazy(() => import('./pages/manager/ManagerBillsPage'));
const ManagerPaymentsPage = lazy(() => import('./pages/manager/ManagerPaymentsPage'));
const ManagerPasswordPage = lazy(() => import('./pages/manager/ManagerPasswordPage'));
const ManagerNoticesPage = lazy(() => import('./pages/manager/ManagerNoticesPage'));
const ManagerComplaintsPage = lazy(() => import('./pages/manager/ManagerComplaintsPage'));
const ManagerWingsPage = lazy(() => import('./pages/manager/ManagerWingsPage'));
const AdminSocietiesPage = lazy(() => import('./pages/admin/AdminSocietiesPage'));

function App() {
  return (
    <Suspense fallback={<div className="screen-center">Loading...</div>}>
      <Routes>
        <Route path="/login" element={<AuthPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['user']} />}>
          <Route element={<AppLayout />}>
            <Route path="/user/maintenance" element={<MaintenancePage />} />
            <Route path="/user/payments" element={<PaymentRequestsPage />} />
            <Route path="/user/notices" element={<UserNoticesPage />} />
            <Route path="/user/receipts" element={<ReceiptsPage />} />
            <Route path="/user/complaints" element={<UserComplaintsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['manager']} />}>
          <Route element={<AppLayout />}>
            <Route path="/manager/requests" element={<ManagerJoinRequestsPage />} />
            <Route path="/manager/members" element={<ManagerMembersPage />} />
            <Route path="/manager/bills" element={<ManagerBillsPage />} />
            <Route path="/manager/payments" element={<ManagerPaymentsPage />} />
            <Route path="/manager/password" element={<ManagerPasswordPage />} />
            <Route path="/manager/notices" element={<ManagerNoticesPage />} />
            <Route path="/manager/complaints" element={<ManagerComplaintsPage />} />
            <Route path="/manager/wings" element={<ManagerWingsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route element={<AppLayout />}>
            <Route path="/admin/societies" element={<AdminSocietiesPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
