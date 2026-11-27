import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePrefs } from '../../context/PrefsContext.jsx';
import { Logo } from '../../components/Logo.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Avatar } from '../../components/Avatar.jsx';
import { PrefsControls } from '../../components/PrefsControls.jsx';
import styles from './AppLayout.module.css';

export function AppLayout() {
  const { user, logout } = useAuth();
  const { t } = usePrefs();
  const navigate = useNavigate();

  const NAV_ITEMS = [
    { to: '/app', label: t('app.home'), icon: 'home', end: true },
    { to: '/app/pay', label: t('app.pay'), icon: 'card' },
    { to: '/app/transfer', label: t('app.transfer'), icon: 'transfer' },
    { to: '/app/history', label: t('app.history'), icon: 'history' },
    { to: '/app/profile', label: t('app.profile'), icon: 'user' },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={`container ${styles.topbarInner}`}>
          <Link to="/" aria-label="Karvon">
            <Logo size={32} />
          </Link>

          <nav className={styles.desktopNav} aria-label="Kabinet menyusi">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? styles.activeNav : styles.navLink)}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </NavLink>
            ))}
            <NavLink
              to="/app/loans"
              className={({ isActive }) => (isActive ? styles.activeNav : styles.navLink)}
            >
              <Icon name="car" size={18} />
              <span>{t('app.loans')}</span>
            </NavLink>
          </nav>

          <div className={styles.right}>
            <PrefsControls compact />
            <Link to="/app/profile" aria-label="Profil">
              <Avatar name={user?.fullName} fileId={user?.avatarFileId} size={36} />
            </Link>
            <button type="button" className={styles.logoutBtn} onClick={handleLogout} aria-label="Chiqish">
              <Icon name="logout" size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className={`container ${styles.main} fade-in`}>
        <Outlet />
      </main>

      <nav className={styles.bottomNav} aria-label="Pastki menyu">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? styles.bottomActive : styles.bottomItem)}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
