import { Link, useNavigate } from 'react-router-dom';
import { resolveUserName, useStore } from '../store.jsx';

const MODULES = [
  {
    category: 'Module 1',
    title: 'Marketplace',
    summary: 'Search and filter peer skill offers by category, level, and credit cost.',
  },
  {
    category: 'Module 2',
    title: 'Wallet',
    summary: 'Inspect your 10-hole punch card, passbook ledger, reconciliation check, and CSV export.',
  },
  {
    category: 'Module 3',
    title: 'Session booking',
    summary: 'Pick open 15-minute-aligned slots with instant conflict, credit, and limit enforcement.',
  },
  {
    category: 'Module 4',
    title: 'My Sessions',
    summary: 'Review upcoming bookings, preview 2-hour cancellation refunds, and rate completed sessions.',
  },
  {
    category: 'Module 5',
    title: 'Mentor Desk',
    summary: 'Publish new offers with future slots and mark hosted sessions completed to earn credits.',
  },
];

export default function IntroPage() {
  const { isFirebaseConfigured, isGoogleSignedIn, authUser, signInWithGoogle } = useStore();
  const navigate = useNavigate();

  async function handleGoogleSignIn() {
    const res = await signInWithGoogle();
    if (res?.ok) {
      navigate('/home');
    }
  }

  return (
    <div className="intro-shell">
      <main className="container intro-container">
        {/* Top Hero: Lanyard Tag + Headline + Actions (above the fold at 360px and 1280px) */}
        <section className="intro-hero" aria-label="SkillSwap overview">
          <div>
            <div className="intro-kicker">Community timebank prototype</div>
            <h1 className="hero-headline">SkillSwap</h1>
            <p className="hero-sub">
              SkillSwap is a peer skill-exchange and timebank built like a neighbourhood library
              checkout desk. Every member starts with ten time credits, books open mentor sessions,
              and earns credits back by teaching what they know.
            </p>

            <div className="hero-actions" style={{ marginBottom: '0.75rem' }}>
              <Link to="/home" className="btn btn-primary">
                Enter SkillSwap
              </Link>
              {isGoogleSignedIn ? (
                <span className="badge badge-completed" style={{ alignSelf: 'center' }}>
                  Signed in as {resolveUserName(authUser)}
                </span>
              ) : (
                <button
                  type="button"
                  className="btn"
                  onClick={handleGoogleSignIn}
                  disabled={!isFirebaseConfigured}
                >
                  Sign in with Google (optional)
                </button>
              )}
            </div>

            <p className="intro-note">
              Optional. Sign in to keep your progress across devices. Everyone can use the app
              without signing in.
            </p>
          </div>

          <aside className="lanyard-tag" aria-label="Student enrollment badge">
            <span className="lanyard-hole" aria-hidden="true" />
            <div className="lanyard-role">Project author</div>
            <div className="lanyard-name">Niladri Kumar Nath</div>
            <div className="lanyard-id">Enrollment ID: 2601070010</div>
          </aside>
        </section>

        {/* 5 Modules as short index-cards */}
        <section aria-label="Application modules" style={{ marginBottom: '2rem' }}>
          <h2 style={{ marginBottom: '0.85rem' }}>Modules</h2>
          <div className="intro-modules-grid">
            {MODULES.map((mod) => (
              <article key={mod.title} className="index-card">
                <span className="index-card-tab">{mod.category}</span>
                <h3 className="offer-title">{mod.title}</h3>
                <p style={{ margin: 0, fontSize: '0.92rem' }}>{mod.summary}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Key Rules + Tech Stack & AI Tools */}
        <section className="intro-bottom-grid" aria-label="Rules and architecture">
          <div className="card">
            <div className="card-header">
              <h2 style={{ margin: 0 }}>Key timebank rules</h2>
            </div>
            <ul className="intro-list">
              <li>Every member begins with 10 starting credits derived from their ledger.</li>
              <li>Learners can hold up to 3 active bookings at once, with no overlapping times.</li>
              <li>Each session costs between 1 and 5 credits depending on the offer.</li>
              <li>
                Cancelling at least 2 hours before start gives a full refund; later cancellations
                refund 50% rounded down.
              </li>
            </ul>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 style={{ margin: 0 }}>Stack &amp; build tools</h2>
            </div>
            <ul className="intro-list">
              <li>
                <strong>Tech stack:</strong> React, Vite, Firebase (Auth + Firestore) with
                localStorage fallback.
              </li>
              <li>
                <strong>AI tools used:</strong> Claude as architect and prompt planner, Antigravity
                with Gemini as builder.
              </li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
