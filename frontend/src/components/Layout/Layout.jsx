import { NavLink, Outlet } from 'react-router-dom';
import styles from './Layout.module.css';

const navLinkClass = ({ isActive }) =>
  isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink;

export function Layout({ user, onLogout }) {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brand}>
            <div className={styles.logoIcon}>AI</div>
            <span className={styles.brandTitle}>AITaskPlanner</span>
            <span className={styles.badge}>v0.1.0-alpha</span>
          </div>
          <nav className={styles.nav} aria-label="Головна навігація">
            <NavLink to="/" className={navLinkClass} end>
              Головна
            </NavLink>
            <NavLink to="/projects" className={navLinkClass}>
              Проєкти
            </NavLink>
          </nav>
          {user && (
            <div className={styles.userActions}>
              <span className={styles.userName}>{user.username}</span>
              <button type="button" className={styles.logoutButton} onClick={onLogout}>Вийти</button>
            </div>
          )}
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p>© {new Date().getFullYear()} AITaskPlanner Team. Веб-технології та веб-дизайн · MVP (ПР5).</p>
          <div className={styles.footerLinks}>
            <span className={styles.footerLink}>React + Vite</span>
            <span className={styles.footerLink}>CSS Modules</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Layout;
