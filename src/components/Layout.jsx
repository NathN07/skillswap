import { NavLink, Link } from 'react-router-dom';
import { useStore } from '../store.jsx';

export default function Layout({ children }) {
  const {
    state,
    activeMember,
    activeBalance,
    setActiveMember,
    toasts,
    dismissToast,
    resetDemo,
  } = useStore();

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <div className="header-top">
            <Link to="/" className="brand-link">
              <span className="brand-wordmark">SkillSwap</span>
              <span className="brand-sub">Timebank</span>
            </Link>

            <div className="member-controls">
              <div className="field-inline">
                <label htmlFor="member-picker" className="field-label">
                  Active Member
                </label>
                <select
                  id="member-picker"
                  className="select-input"
                  value={activeMember.id}
                  onChange={(e) => setActiveMember(e.target.value)}
                >
                  {state.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.avatar})
                    </option>
                  ))}
                </select>
              </div>
              <span className="credit-pill" title="Derived from starting credits + ledger">
                {activeBalance} credits
              </span>
            </div>
          </div>

          <nav className="nav-bar" aria-label="Primary">
            <NavLink
              to="/marketplace"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Marketplace
            </NavLink>
            <NavLink
              to="/wallet"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Wallet
            </NavLink>
            <NavLink
              to="/sessions"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              My Sessions
            </NavLink>
            <NavLink
              to="/mentor"
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              Mentor Desk
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="main-content">
        <div className="container">{children}</div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>SkillSwap Community Timebank — Local Ledger Prototype</span>
          <button type="button" className="btn btn-sm" onClick={resetDemo}>
            Reset Demo Data
          </button>
        </div>
      </footer>

      {toasts.length > 0 && (
        <div className="toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast toast-${t.type}`}>
              <span>{t.message}</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
              >
                Close
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
