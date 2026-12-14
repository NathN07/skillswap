import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resolveUserName, useStore } from '../store.jsx';
import { getBalance, getOpenSlots } from '../engine.js';

function StepIcon({ step }) {
  const props = {
    width: 24,
    height: 24,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: '#1F5C4D',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  if (step === 1) {
    return (
      <svg {...props}>
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="M9 12h6M13 9l3 3-3 3" />
      </svg>
    );
  }
  if (step === 2) {
    return (
      <svg {...props}>
        <rect x="4" y="4" width="16" height="16" rx="2" />
        <path d="M8 9h8M8 13h5" />
        <circle cx="16" cy="15" r="2" fill="#C2711F" stroke="none" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <path d="M5 7h14M5 12h14M5 17h9" />
      <path d="M16 16l2 2 3-4" />
    </svg>
  );
}

export default function IntroPage() {
  const { state, isFirebaseConfigured, isGoogleSignedIn, authUser, signInWithGoogle } = useStore();
  const navigate = useNavigate();
  const [now] = useState(() => Date.now());

  async function handleGoogleSignIn() {
    const res = await signInWithGoogle();
    if (res?.ok) {
      navigate('/home');
    }
  }

  // Live metrics from store state
  const offerCount = state.offers.length;
  const openSlotCount = state.offers.reduce(
    (sum, offer) => sum + getOpenSlots(offer, now).length,
    0
  );
  const completedCount = state.bookings.filter((b) => b.status === 'Completed').length;
  const totalCredits = state.members.reduce(
    (sum, member) => sum + getBalance(state, member.id),
    0
  );

  // Demo members (exclude isSelf if signed in, or show all non-self members)
  const demoMembers = state.members.filter((m) => !m.isSelf);

  function buildMemberHint(member) {
    const hostedOffers = state.offers.filter((o) => o.mentorId === member.id);
    const pastBookedAsMentor = state.bookings.find(
      (b) => b.mentorId === member.id && b.status === 'Booked' && b.startTs <= now
    );
    const futureOpenSlots = hostedOffers.reduce(
      (sum, offer) => sum + getOpenSlots(offer, now).length,
      0
    );

    if (pastBookedAsMentor) {
      return `Hosts ${pastBookedAsMentor.offerTitle}; has past-start session ${pastBookedAsMentor.id} ready to complete.`;
    }
    if (hostedOffers.length > 0) {
      return `Hosts ${hostedOffers[0].title} (${futureOpenSlots} open ${
        futureOpenSlots === 1 ? 'slot' : 'slots'
      }).`;
    }
    return 'Ready to browse Marketplace and book open slots.';
  }

  return (
    <div className="intro-shell">
      <main className="container intro-container">
        {/* Top Hero: Lanyard Tag + Headline + Actions (above the fold at 360px and 1280px) */}
        <section className="intro-hero" aria-label="SkillSwap overview">
          <div>
            <div className="intro-kicker">Community timebank</div>
            <h1 className="hero-headline">SkillSwap</h1>
            <p className="hero-sub">
              Teach one hour. Learn one hour. A peer skill-exchange built like a library checkout
              desk where every member starts with 10 time credits and trades sessions fairly.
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
            <div className="lanyard-id">MSU Roll No.: 261812200004</div>
          </aside>
        </section>

        {/* 1. Why SkillSwap */}
        <section className="intro-section card" aria-label="Why SkillSwap">
          <h2>Why SkillSwap</h2>
          <p>
            Paid one-on-one tutoring is expensive, while informal peer help usually depends on who
            you already happen to know.
          </p>
          <p>
            SkillSwap turns learning into a shared timebank: an hour spent teaching earns an hour
            to learn something new, tracked openly across the community.
          </p>
          <p style={{ marginBottom: 0 }}>
            Every credit is accounted for in an append-only ledger so nothing is created out of thin
            air or lost when sessions are booked, completed, or cancelled.
          </p>
        </section>

        {/* 2. Try it in 60 seconds */}
        <section className="intro-section" aria-label="Try it in 60 seconds">
          <h2>Try it in 60 seconds</h2>
          <div className="intro-steps-grid">
            <article className="index-card">
              <span className="index-card-tab">Step 1</span>
              <div className="how-step-head" style={{ marginBottom: '0.4rem' }}>
                <StepIcon step={1} />
                <h3 className="offer-title" style={{ margin: 0 }}>
                  Enter without signing in
                </h3>
              </div>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>
                Press Enter SkillSwap to open the timebank immediately with 6 demo members.
              </p>
            </article>

            <article className="index-card">
              <span className="index-card-tab">Step 2</span>
              <div className="how-step-head" style={{ marginBottom: '0.4rem' }}>
                <StepIcon step={2} />
                <h3 className="offer-title" style={{ margin: 0 }}>
                  Pick a member and book
                </h3>
              </div>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>
                Choose any member from the picker and book an open slot in the Marketplace.
              </p>
            </article>

            <article className="index-card">
              <span className="index-card-tab">Step 3</span>
              <div className="how-step-head" style={{ marginBottom: '0.4rem' }}>
                <StepIcon step={3} />
                <h3 className="offer-title" style={{ margin: 0 }}>
                  Walk through all 14 rules
                </h3>
              </div>
              <p style={{ margin: 0, fontSize: '0.92rem' }}>
                Open the Demo guide to test every booking, refund, completion, and rating rule.
              </p>
            </article>
          </div>

          <div className="hero-actions" style={{ marginTop: '1.1rem' }}>
            <Link to="/home" className="btn btn-primary">
              Enter SkillSwap
            </Link>
            <Link to="/guide" className="btn">
              Open the demo guide
            </Link>
          </div>
        </section>

        {/* 3. How a credit travels */}
        <section className="intro-section card" aria-label="How a credit travels">
          <h2>How a credit travels</h2>
          <div className="diagram-wrap">
            <svg
              viewBox="0 0 680 190"
              width="100%"
              role="img"
              aria-label="Diagram showing credits moving from learner wallet to booking hold, then to mentor wallet on completion or back to learner on cancellation"
              className="intro-svg"
            >
              {/* Learner Wallet */}
              <rect x="12" y="54" width="146" height="72" rx="4" fill="#F4EEE2" stroke="#1E2A2B" strokeWidth="1.8" />
              <text x="85" y="84" textAnchor="middle" fill="#1E2A2B" fontSize="14" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                Learner wallet
              </text>
              <text x="85" y="106" textAnchor="middle" fill="#1F5C4D" fontSize="12" fontFamily="IBM Plex Mono, monospace">
                -cost on book
              </text>

              {/* Arrow to Booking Hold */}
              <line x1="158" y1="90" x2="218" y2="90" stroke="#1E2A2B" strokeWidth="1.8" />
              <polygon points="218,85 228,90 218,95" fill="#1E2A2B" />

              {/* Booking Hold */}
              <rect x="230" y="54" width="164" height="72" rx="4" fill="#FBF8F1" stroke="#C2711F" strokeWidth="2" strokeDasharray="5 3" />
              <text x="312" y="84" textAnchor="middle" fill="#1E2A2B" fontSize="14" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                Booked session
              </text>
              <text x="312" y="106" textAnchor="middle" fill="#1E2A2B" fontSize="12" fontFamily="IBM Plex Mono, monospace">
                credits held
              </text>

              {/* Arrow to Mentor Wallet (top branch) */}
              <path d="M394 74 L478 44" stroke="#1F5C4D" strokeWidth="1.8" fill="none" />
              <polygon points="476,39 487,41 480,49" fill="#1F5C4D" />
              <text x="432" y="43" textAnchor="middle" fill="#1F5C4D" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                complete
              </text>

              <rect x="490" y="14" width="176" height="58" rx="4" fill="#F4EEE2" stroke="#1F5C4D" strokeWidth="1.8" />
              <text x="578" y="39" textAnchor="middle" fill="#1E2A2B" fontSize="13.5" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                Mentor wallet
              </text>
              <text x="578" y="58" textAnchor="middle" fill="#1F5C4D" fontSize="12" fontFamily="IBM Plex Mono, monospace">
                +cost earned
              </text>

              {/* Arrow to Cancel Refund (bottom branch) */}
              <path d="M394 108 L478 138" stroke="#9A2F2F" strokeWidth="1.8" fill="none" />
              <polygon points="480,133 487,141 476,143" fill="#9A2F2F" />
              <text x="434" y="142" textAnchor="middle" fill="#9A2F2F" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                cancel
              </text>

              <rect x="490" y="114" width="176" height="58" rx="4" fill="#F4EEE2" stroke="#9A2F2F" strokeWidth="1.8" />
              <text x="578" y="139" textAnchor="middle" fill="#1E2A2B" fontSize="13.5" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                Learner refund
              </text>
              <text x="578" y="158" textAnchor="middle" fill="#9A2F2F" fontSize="12" fontFamily="IBM Plex Mono, monospace">
                100% or 50% floor
              </text>
            </svg>
          </div>
          <p style={{ marginTop: '0.75rem', marginBottom: 0 }}>
            Balance is always 10 plus the sum of the ledger, never stored separately.
          </p>
        </section>

        {/* 4. The 2-hour cancellation rule */}
        <section className="intro-section card" aria-label="The 2-hour cancellation rule">
          <h2>The 2-hour cancellation rule</h2>
          <div className="diagram-wrap" style={{ marginBottom: '1rem' }}>
            <svg
              viewBox="0 0 640 110"
              width="100%"
              role="img"
              aria-label="Timeline showing full refund 2 hours or more before start and 50% rounded down under 2 hours"
              className="intro-svg"
            >
              {/* Full refund zone */}
              <rect x="16" y="34" width="320" height="28" rx="3" fill="#F4EEE2" stroke="#1F5C4D" strokeWidth="1.8" />
              <text x="176" y="53" textAnchor="middle" fill="#1F5C4D" fontSize="13" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                Full refund (2h or more before)
              </text>

              {/* Under 2h zone */}
              <rect x="336" y="34" width="210" height="28" rx="3" fill="#F4EEE2" stroke="#C2711F" strokeWidth="1.8" />
              <text x="441" y="53" textAnchor="middle" fill="#1E2A2B" fontSize="12.5" fontWeight="600" fontFamily="IBM Plex Sans, sans-serif">
                50% refund, rounded down
              </text>

              {/* 2h mark */}
              <line x1="336" y1="20" x2="336" y2="76" stroke="#1E2A2B" strokeWidth="2" />
              <text x="336" y="95" textAnchor="middle" fill="#1E2A2B" fontSize="12" fontFamily="IBM Plex Mono, monospace">
                -2h 00m
              </text>

              {/* Start mark */}
              <line x1="546" y1="20" x2="546" y2="76" stroke="#9A2F2F" strokeWidth="2" />
              <text x="562" y="95" textAnchor="middle" fill="#9A2F2F" fontSize="12" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                Session start
              </text>
            </svg>
          </div>

          <table className="passbook-table" style={{ marginBottom: '1rem' }}>
            <thead>
              <tr>
                <th>Session cost</th>
                <th>Cancelled before start</th>
                <th>Refund credited</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td data-label="Session cost" className="mono">3 credits</td>
                <td data-label="Cancelled before start" className="mono">5 hours before</td>
                <td data-label="Refund credited" className="mono">3 credits back</td>
              </tr>
              <tr>
                <td data-label="Session cost" className="mono">3 credits</td>
                <td data-label="Cancelled before start" className="mono">1 hour before</td>
                <td data-label="Refund credited" className="mono">1 credit back</td>
              </tr>
              <tr>
                <td data-label="Session cost" className="mono">1 credit</td>
                <td data-label="Cancelled before start" className="mono">30 minutes before</td>
                <td data-label="Refund credited" className="mono">0 credits back</td>
              </tr>
            </tbody>
          </table>

          <p style={{ marginBottom: 0, fontSize: '0.94rem' }}>
            <strong>Booking blocks enforced by the engine:</strong> you cannot book if you do not
            have enough credits, if the slot is already taken or in the past, if you already hold 3
            active bookings, if the slot overlaps another booked session, or if it is your own
            offer.
          </p>
        </section>

        {/* 5. SkillSwap right now */}
        <section className="intro-section card" aria-label="SkillSwap right now">
          <h2>SkillSwap right now</h2>
          <div className="ruled-strip">
            <div className="ruled-strip-item ruled-strip-item--lead">
              <div className="ruled-strip-num">{offerCount}</div>
              <div className="mono ruled-strip-label">Skill offers</div>
            </div>
            <div className="ruled-strip-item">
              <div className="ruled-strip-num">{openSlotCount}</div>
              <div className="mono ruled-strip-label">Open slots</div>
            </div>
            <div className="ruled-strip-item">
              <div className="ruled-strip-num">{completedCount}</div>
              <div className="mono ruled-strip-label">Completed sessions</div>
            </div>
            <div className="ruled-strip-item">
              <div className="ruled-strip-num">{totalCredits}</div>
              <div className="mono ruled-strip-label">Total credits</div>
            </div>
          </div>
          <p style={{ marginTop: '0.85rem', marginBottom: 0, fontSize: '0.92rem' }}>
            Total credits across the demo members stay constant because credits only move between
            wallets rather than being minted on booking.
          </p>
        </section>

        {/* 6. The demo members */}
        <section className="intro-section card" aria-label="The demo members">
          <h2>The demo members</h2>
          <ul className="demo-members-list">
            {demoMembers.map((member) => {
              const balance = getBalance(state, member.id);
              return (
                <li key={member.id} className="demo-member-row">
                  <div className="demo-member-ident">
                    <span className="stamp">{member.avatar}</span>
                    <strong>{member.name}</strong>
                    <span className="mono" style={{ fontSize: '0.85rem' }}>
                      {balance} {balance === 1 ? 'hr' : 'hrs'}
                    </span>
                  </div>
                  <div className="demo-member-hint">{buildMemberHint(member)}</div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 7. Under the hood */}
        <section className="intro-section card" aria-label="Under the hood">
          <h2>Under the hood</h2>
          <ul className="intro-list">
            <li>
              All rules live in one pure-function engine (<span className="mono">engine.js</span>)
              so the wallet and ledger cannot disagree.
            </li>
            <li>
              22 automated tests including a seeded 200-action random run check that balances
              reconcile after every step.
            </li>
            <li>
              Data persists in <span className="mono">localStorage</span> and syncs per visitor to
              Firebase (anonymous sign-in, plus optional Google sign-in that gives you your own
              member).
            </li>
            <li>
              Built with React and Vite, designed and planned with Claude, generated with
              Antigravity.
            </li>
          </ul>
        </section>

        {/* 8. Questions */}
        <section className="intro-section card" aria-label="Frequently asked questions">
          <h2>Questions</h2>
          <div className="faq-list">
            <details className="faq-item">
              <summary className="faq-summary">Do I need to sign in?</summary>
              <p className="faq-answer">
                No. Click Enter SkillSwap to use the full app right away with the 6 demo members.
              </p>
            </details>

            <details className="faq-item">
              <summary className="faq-summary">What does Google sign-in do?</summary>
              <p className="faq-answer">
                It creates your own member with 10 starting credits and saves your progress to your
                account across devices.
              </p>
            </details>

            <details className="faq-item">
              <summary className="faq-summary">Where is my data stored? Can I reset it?</summary>
              <p className="faq-answer">
                Everything is saved immediately in localStorage and synced to Firestore when
                configured. Yes, click Reset demo data in the sidebar at any time.
              </p>
            </details>

            <details className="faq-item">
              <summary className="faq-summary">How do I test both sides of a session?</summary>
              <p className="faq-answer">
                Switch members using the Active member picker in the sidebar or top bar to act as
                either the learner or the mentor.
              </p>
            </details>
          </div>
        </section>

        {/* 9. Footer */}
        <footer className="intro-footer card">
          <div>
            <p style={{ marginBottom: '0.25rem', fontWeight: 600 }}>
              Built by Niladri Kumar Nath, Enrollment ID 2601070010, MSU Roll No. 261812200004
            </p>
            <a
              href="https://github.com/NathN07/skillswap"
              target="_blank"
              rel="noreferrer"
              className="mono"
              style={{ fontSize: '0.88rem' }}
            >
              https://github.com/NathN07/skillswap
            </a>
          </div>
          <Link to="/home" className="btn btn-primary">
            Enter SkillSwap
          </Link>
        </footer>
      </main>
    </div>
  );
}
