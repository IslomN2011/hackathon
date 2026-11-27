import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Logo } from '../../components/Logo.jsx';
import { Icon } from '../../components/Icon.jsx';
import { PrefsControls } from '../../components/PrefsControls.jsx';
import styles from './AdminLayout.module.css';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Boshqaruv', icon: 'dashboard', end: true },
  { to: '/admin/users', label: 'Foydalanuvchilar', icon: 'users' },
  { to: '/admin/loans', label: 'Kreditlar', icon: 'car' },
  { to: '/admin/payments', label: "To'lovlar", icon: 'card' },
  { to: '/admin/transfers', label: "O'tkazmalar", icon: 'transfer' },
  { to: '/admin/cars', label: 'Avtomobillar', icon: 'car' },
  { to: '/admin/messages', label: 'Murojaatlar', icon: 'mail' },
  { to: '/admin/settings', label: 'Sozlamalar', icon: 'settings' },
];

export function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className={styles.shell}>
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sideHead}>
          <Link to="/" onClick={() => setSidebarOpen(false)}>
            <Logo variant="white" size={30} />
          </Link>
          <button
            type="button"
            className={styles.closeSide}
            onClick={() => setSidebarOpen(false)}
            aria-label="Menyuni yopish"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <nav className={styles.nav} aria-label="Admin menyusi">
          {ADMIN_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => (isActive ? styles.activeItem : styles.navItem)}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.sideFoot} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <PrefsControls compact />
          <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
            <Icon name="logout" size={18} />
            <span>Chiqish</span>
          </button>
        </div>
      </aside>

      <div className={styles.contentWrap}>
        <header className={styles.mobileBar}>
          <button
            type="button"
            className={styles.menuBtn}
            onClick={() => setSidebarOpen(true)}
            aria-label="Admin menyusini ochish"
          >
            <Icon name="menu" size={22} />
          </button>
          <span className={styles.mobileTitle}>Karvon Admin</span>
          <Link to="/" className={styles.siteLink}>Saytga →</Link>
        </header>

        <main className={`${styles.main} fade-in`}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
