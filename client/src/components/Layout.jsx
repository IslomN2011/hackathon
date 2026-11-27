import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { usePrefs } from '../context/PrefsContext.jsx';
import { Logo } from './Logo.jsx';
import { Icon } from './Icon.jsx';
import { PrefsControls } from './PrefsControls.jsx';
import styles from './Layout.module.css';

export function PublicLayout() {
  const { user } = useAuth();
  const { t } = usePrefs();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <Link to="/" aria-label="Karvon" onClick={closeMenu}>
            <Logo size={34} />
          </Link>

          <nav className={styles.desktopNav} aria-label="Asosiy menyu">
            <NavLink to="/" end className={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>
              {t('nav.home')}
            </NavLink>
            <NavLink to="/credit" className={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>
              {t('nav.credit')}
            </NavLink>
            <NavLink to="/app/pay" className={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>
              {t('nav.pay')}
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => (isActive ? styles.activeLink : styles.link)}>
              {t('nav.contact')}
            </NavLink>
          </nav>

          <div className={styles.actions}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <PrefsControls compact />
            </div>
            {user ? (
              <Link to={user.role === 'admin' ? '/admin' : '/app'} className={styles.cta}>
                {user.role === 'admin' ? t('nav.admin') : t('nav.cabinet')}
              </Link>
            ) : (
              <Link to="/login" className={styles.cta}>
                {t('nav.login')}
              </Link>
            )}

            <button
              type="button"
              className={styles.burger}
              onClick={() => setMenuOpen(true)}
              aria-label="Menyuni ochish"
              aria-expanded={menuOpen}
            >
              <Icon name="menu" size={24} />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className={styles.drawer} role="dialog" aria-modal="true" aria-label="Mobil menyu">
          <div className={styles.drawerHead}>
            <Logo size={32} />
            <button type="button" className={styles.burger} onClick={closeMenu} aria-label="Yopish">
              <Icon name="close" size={24} />
            </button>
          </div>
          <div>
            <PrefsControls />
          </div>
          <nav className={styles.drawerNav}>
            <Link to="/" onClick={closeMenu}>{t('nav.home')}</Link>
            <Link to="/credit" onClick={closeMenu}>{t('nav.credit')}</Link>
            <Link to="/app/pay" onClick={closeMenu}>{t('nav.pay')}</Link>
            <Link to="/contact" onClick={closeMenu}>{t('nav.contact')}</Link>
            <Link to="/credits" onClick={closeMenu}>{t('nav.credits')}</Link>
            {user ? (
              <Link to={user.role === 'admin' ? '/admin' : '/app'} className={styles.drawerCta} onClick={closeMenu}>
                {user.role === 'admin' ? t('nav.admin') : t('nav.cabinet')}
              </Link>
            ) : (
              <Link to="/login" className={styles.drawerCta} onClick={closeMenu}>
                {t('nav.login')}
              </Link>
            )}
          </nav>
        </div>
      )}

      <main className={`${styles.main} fade-in`}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div className={`container ${styles.footerGrid}`}>
          <div>
            <Logo variant="white" size={32} />
            <p className={styles.slogan}>Yo&apos;lingiz biz bilan boshlanadi.</p>
          </div>
          <div className={styles.footerCol}>
            <h4>{t('nav.credit')}</h4>
            <Link to="/credit">{t('credit.title')}</Link>
            <Link to="/app/pay">{t('nav.pay')}</Link>
            <Link to="/app/transfer">{t('app.transfer')}</Link>
          </div>
          <div className={styles.footerCol}>
            <h4>{t('nav.contact')}</h4>
            <Link to="/contact">{t('nav.contact')}</Link>
            <Link to="/credits">{t('nav.credits')}</Link>
            <Link to="/login">{t('nav.login')}</Link>
          </div>
        </div>
        <div className={`container ${styles.footerBottom}`}>
          <span>{t('footer.demo')}</span>
          <span className="mono">+998 71 200 00 00</span>
        </div>
      </footer>
    </div>
  );
}
