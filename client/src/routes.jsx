import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { PublicLayout } from './components/Layout.jsx';
import { Skeleton } from './components/Skeleton.jsx';
import { Home } from './pages/Home.jsx';
import { Credit } from './pages/Credit.jsx';
import { Contact } from './pages/Contact.jsx';
import { Credits } from './pages/Credits.jsx';
import { Login } from './pages/Login.jsx';
import { Register } from './pages/Register.jsx';
import { NotFound } from './pages/NotFound.jsx';

const AppLayout = lazy(() => import('./pages/app/AppLayout.jsx').then((m) => ({ default: m.AppLayout })));
const Dashboard = lazy(() => import('./pages/app/Dashboard.jsx').then((m) => ({ default: m.Dashboard })));
const Loans = lazy(() => import('./pages/app/Loans.jsx').then((m) => ({ default: m.Loans })));
const Pay = lazy(() => import('./pages/app/Pay.jsx').then((m) => ({ default: m.Pay })));
const Transfer = lazy(() => import('./pages/app/Transfer.jsx').then((m) => ({ default: m.Transfer })));
const History = lazy(() => import('./pages/app/History.jsx').then((m) => ({ default: m.History })));
const Profile = lazy(() => import('./pages/app/Profile.jsx').then((m) => ({ default: m.Profile })));

const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx').then((m) => ({ default: m.AdminLayout })));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx').then((m) => ({ default: m.AdminDashboard })));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers.jsx').then((m) => ({ default: m.AdminUsers })));
const AdminUserDetail = lazy(() => import('./pages/admin/AdminUserDetail.jsx').then((m) => ({ default: m.AdminUserDetail })));
const AdminLoans = lazy(() => import('./pages/admin/AdminLoans.jsx').then((m) => ({ default: m.AdminLoans })));
const AdminPayments = lazy(() => import('./pages/admin/AdminPayments.jsx').then((m) => ({ default: m.AdminPayments })));
const AdminTransfers = lazy(() => import('./pages/admin/AdminTransfers.jsx').then((m) => ({ default: m.AdminTransfers })));
const AdminCars = lazy(() => import('./pages/admin/AdminCars.jsx').then((m) => ({ default: m.AdminCars })));
const AdminMessages = lazy(() => import('./pages/admin/AdminMessages.jsx').then((m) => ({ default: m.AdminMessages })));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings.jsx').then((m) => ({ default: m.AdminSettings })));

function PageLoader() {
  return (
    <div className="container" style={{ paddingBlock: 32 }}>
      <Skeleton height="200px" radius="14px" />
    </div>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  return children;
}

function RequireAdmin({ children }) {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (user.role !== 'admin') {
    return (
      <div className="container" style={{ paddingBlock: 64, maxWidth: 480, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1>Admin ruxsati talab qilinadi</h1>
        <p style={{ color: 'var(--muted)' }}>
          Siz hozir oddiy foydalanuvchi ({user.phone}) sifatida kirgansiz. Admin panelga kirish uchun administrator hisobi bilan kiring.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={async () => {
              await logout();
              window.location.assign('/login?next=/admin');
            }}
            style={{
              minHeight: 48,
              padding: '0 20px',
              borderRadius: 12,
              border: 'none',
              background: 'var(--saffron)',
              color: 'var(--ink)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Admin sifatida kirish
          </button>
          <a
            href="/app"
            style={{
              minHeight: 48,
              padding: '0 20px',
              borderRadius: 12,
              border: '1px solid var(--line)',
              background: 'var(--paper)',
              color: 'var(--ink)',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            Kabinetga qaytish
          </a>
        </div>
      </div>
    );
  }
  return children;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/credit" element={<Credit />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/credits" element={<Credits />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route
          path="/app"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="loans" element={<Loans />} />
          <Route path="pay" element={<Pay />} />
          <Route path="transfer" element={<Transfer />} />
          <Route path="history" element={<History />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="users/:id" element={<AdminUserDetail />} />
          <Route path="loans" element={<AdminLoans />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="transfers" element={<AdminTransfers />} />
          <Route path="cars" element={<AdminCars />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
