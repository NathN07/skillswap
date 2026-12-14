import { NavLink, Link } from 'react-router-dom';
import { resolveUserName, useStore } from '../store.jsx';

function NavIcon({ name }) {
  const props = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (name) {
    case 'marketplace':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 10h18" />
          <path d="M9 4v16" />
        </svg>
      );
    case 'wallet':
      return (
        <svg {...props}>
          <rect x="2" y="6" width="20" height="14" rx="2" />
          <path d="M16 13h6" />
          <circle cx="16" cy="13" r="1" fill="currentColor" />
          <path d="M6 6V4h12v2" />
        </svg>
      );
    case 'sessions':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M8 3v4M16 3v4M3 10h18" />
          <path d="M9 15l2 2 4-4" />
        </svg>
      );
    case 'mentor':
      return (
        <svg {...props}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
    default:
      return null;
  }
}

const NAV_ITEMS = [
  { to: '/marketplace', label: 'Marketplace', icon: 'marketplace' },
  { to: '/wallet', label: 'Wallet', icon: 'wallet' },
  { to: '/sessions', label: 'My Sessions', icon: 'sessions' },
  { to: '/mentor', label: 'Mentor Desk', icon: 'mentor' },
];

function getSyncLabel(syncStatus) {
  if (syncStatus === 'saved') return 'Saved to cloud';
  if (syncStatus === 'saving') return 'Saving...';
  return 'Offline, saved on this device';
}

export default function Layout({ children }) {
  const {
    state,
    activeMember,
    activeBalance,
    setActiveMember,
    resetDemo,
    syncStatus,
    isFirebaseConfigured,
    isGoogleSignedIn,
    authUser,
    signInWithGoogle,
    signOutGoogle,
  } = useStore();

  const filledMini = Math.min(10, Math.max(0, activeBalance));
  const syncLabel = getSyncLabel(syncStatus);
  const signedInName = isGoogleSignedIn ? resolveUserName(authUser) : '';

  const orderedMembers = [
    ...state.members.filter((m) => m.isSelf),
    ...state.members.filter((m) => !m.isSelf),
  ];

  return (
    <div className="app-shell">
      {/* Desktop Left Spine Navigation */}
      <aside className="spine-nav" aria-label="Primary navigation">
        <div className="spine-top">
          <Link to="/home" className="brand-link">
            <span className="brand-wordmark">SkillSwap</span>
            <span className="brand-sub">Timebank</span>
          </Link>

          <nav className="spine-links">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `spine-link${isActive ? ' active' : ''}`}
              >
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="spine-bottom">
          <div className="field-stack">
            <label htmlFor="spine-member-picker" className="field-label">
              Active member
            </label>
            <select
              id="spine-member-picker"
              className="select-input"
              value={activeMember.id}
              onChange={(e) => setActiveMember(e.target.value)}
            >
              {orderedMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.isSelf ? `You: ${m.name}` : `${m.name} (${m.avatar})`}
                </option>
              ))}
            </select>
          </div>

          <div className="mini-punch" aria-label={`Balance: ${activeBalance} credits`}>
            <div className="mini-punch-row">
              <span className="field-label">Punch balance</span>
              <span className="mono" style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                {activeBalance} hr
              </span>
            </div>
            <div className="mini-punch-holes" aria-hidden="true">
              {Array.from({ length: 10 }, (_, idx) => (
                <span
                  key={idx}
                  className={`mini-hole ${idx < filledMini ? 'mini-hole--filled' : 'mini-hole--empty'}`}
                />
              ))}
            </div>
          </div>

          <div className={`sync-chip sync-chip--${syncStatus}`} aria-live="polite">
            {syncLabel}
          </div>

          {isGoogleSignedIn ? (
            <div className="auth-box">
              <span className="field-label">Signed in as {signedInName}</span>
              <button type="button" className="btn btn-sm" onClick={signOutGoogle}>
                Sign out
              </button>
            </div>
          ) : (
            isFirebaseConfigured && (
              <button type="button" className="btn btn-sm" onClick={signInWithGoogle}>
                Sign in with Google
              </button>
            )
          )}

          <NavLink
            to="/guide"
            className={({ isActive }) => `spine-link${isActive ? ' active' : ''}`}
          >
            <span>Demo guide</span>
          </NavLink>

          <button type="button" className="btn btn-sm" onClick={resetDemo}>
            Reset demo data
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="mobile-topbar">
        <div className="mobile-topbar-left">
          <Link to="/home" className="brand-link">
            <span className="brand-wordmark">SkillSwap</span>
          </Link>
          <NavLink
            to="/guide"
            className={({ isActive }) => `mobile-guide-link${isActive ? ' active' : ''}`}
          >
            Demo guide
          </NavLink>
        </div>

        <div className="field-inline">
          <label htmlFor="mobile-member-picker" className="field-label">
            Member
          </label>
          <select
            id="mobile-member-picker"
            className="select-input"
            value={activeMember.id}
            onChange={(e) => setActiveMember(e.target.value)}
          >
            {orderedMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.isSelf ? `You: ${m.name}` : m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mobile-topbar-meta">
          <span className={`sync-chip sync-chip--${syncStatus}`} aria-live="polite">
            {syncLabel}
          </span>
          {isGoogleSignedIn ? (
            <span className="field-label">
              Signed in as {signedInName}{' '}
              <button type="button" className="link-btn" onClick={signOutGoogle}>
                Sign out
              </button>
            </span>
          ) : (
            isFirebaseConfigured && (
              <button type="button" className="link-btn" onClick={signInWithGoogle}>
                Sign in with Google
              </button>
            )
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="main-workspace">
        <div className="container">{children}</div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="bottom-bar" aria-label="Mobile navigation">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `bottom-tab${isActive ? ' active' : ''}`}
          >
            <NavIcon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
