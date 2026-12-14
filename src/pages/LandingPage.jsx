import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { getBalance, getOpenSlots } from '../engine.js';
import PunchCard from '../components/PunchCard.jsx';
import DotCost from '../components/DotCost.jsx';

function formatDepartureTime(ts) {
  const date = new Date(ts);
  const day = date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${day} · ${time}`;
}

function StepMark({ step }) {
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

  switch (step) {
    case 1:
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
      );
    case 2:
      return (
        <svg {...props}>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M8 3v4M16 3v4M4 10h16" />
          <circle cx="12" cy="15" r="1.5" fill="#C2711F" stroke="none" />
        </svg>
      );
    case 3:
      return (
        <svg {...props}>
          <path d="M4 6.5C4 5.5 6 5 9 5s3.5 1 3.5 2v11c0-.8-1.5-1.5-3.5-1.5s-5 .7-5 1.5V6.5Z" />
          <path d="M20 6.5C20 5.5 18 5 15 5s-3.5 1-3.5 2v11c0-.8 1.5-1.5 3.5-1.5s5 .7 5 1.5V6.5Z" />
        </svg>
      );
    case 4:
      return (
        <svg {...props}>
          <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" />
          <path d="M20 4v4.5h-4.5" />
          <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5" />
          <path d="M4 20v-4.5h4.5" />
        </svg>
      );
    default:
      return null;
  }
}

export default function LandingPage() {
  const { state, activeMember, activeBalance, isGoogleSignedIn } = useStore();

  const memberById = new Map(state.members.map((m) => [m.id, m]));
  const [now] = useState(() => Date.now());

  const selfMember = state.members.find((m) => m.isSelf) || null;
  const selfFirstName = selfMember ? selfMember.name.trim().split(/\s+/)[0] : '';
  const selfHours = selfMember ? getBalance(state, selfMember.id) : activeBalance;

  const upcomingSlots = state.offers
    .flatMap((offer) =>
      getOpenSlots(offer, now).map((slot) => ({
        slotId: slot.id,
        startTs: slot.startTs,
        offerTitle: offer.title,
        mentorName: memberById.get(offer.mentorId)?.name || 'Member',
        cost: offer.cost,
      }))
    )
    .sort((a, b) => a.startTs - b.startTs)
    .slice(0, 6);

  // Top 5 mentors by number of Completed sessions taught
  const mentorStats = new Map();
  for (const booking of state.bookings) {
    if (booking.status !== 'Completed') continue;
    const prev = mentorStats.get(booking.mentorId) || { count: 0, credits: 0 };
    mentorStats.set(booking.mentorId, {
      count: prev.count + 1,
      credits: prev.credits + booking.cost,
    });
  }

  const topMentors = Array.from(mentorStats.entries())
    .map(([mentorId, stats]) => ({
      mentorId,
      name: memberById.get(mentorId)?.name || 'Member',
      count: stats.count,
      credits: stats.credits,
    }))
    .sort((a, b) => b.count - a.count || b.credits - a.credits)
    .slice(0, 5);

  return (
    <div>
      {/* Asymmetric Hero + Lanyard Tag & PunchCard */}
      <section className="landing-hero" aria-label="SkillSwap introduction">
        <div>
          <h1 className="hero-headline">Teach one hour. Learn one hour.</h1>
          <p className="hero-sub">
            A community timebank where every member starts with ten hours on their punch card,
            books open mentor sessions, and earns time back by teaching.
          </p>
          {isGoogleSignedIn && selfMember && (
            <p className="hero-welcome">
              Welcome,{' '}
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                {selfFirstName}
              </span>
              . You have <span className="mono">{selfHours}</span>{' '}
              {selfHours === 1 ? 'hour' : 'hours'} left.
            </p>
          )}
          <div className="hero-actions">
            <Link to="/marketplace" className="btn btn-primary">
              Browse marketplace
            </Link>
            <Link to="/sessions" className="btn">
              My sessions
            </Link>
          </div>
        </div>

        <div className="hero-right-cluster">
          <aside className="lanyard-tag" aria-label="Member ID lanyard">
            <span className="lanyard-hole" aria-hidden="true" />
            <div className="lanyard-role">Timebank cardholder</div>
            <div className="lanyard-name">Niladri Kumar Nath</div>
            <div className="lanyard-id">Enrollment ID: 2601070010</div>
          </aside>

          <PunchCard memberName={activeMember.name} balance={activeBalance} />
        </div>
      </section>

      {/* Departures Board: Next 6 Open Slots */}
      <section className="departures-board" aria-label="Upcoming open slots departures board">
        <div className="departures-header">
          <h2 className="departures-title">Departures board</h2>
          <span className="departures-note">Next {upcomingSlots.length} open sessions</span>
        </div>

        {upcomingSlots.length === 0 ? (
          <p className="departures-note">No open future slots available right now.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="departures-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Skill</th>
                  <th>Mentor</th>
                  <th>Cost</th>
                </tr>
              </thead>
              <tbody>
                {upcomingSlots.map((item) => (
                  <tr key={item.slotId}>
                    <td>{formatDepartureTime(item.startTs)}</td>
                    <td className="departures-skill">{item.offerTitle}</td>
                    <td className="departures-mentor">{item.mentorName}</td>
                    <td>
                      <DotCost cost={item.cost} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Top Mentors Leaderboard */}
      <section className="card" style={{ marginBottom: '2rem' }} aria-label="Top mentors">
        <div className="card-header">
          <h2 style={{ margin: 0 }}>Top mentors</h2>
          <span className="field-label">By completed sessions taught</span>
        </div>

        {topMentors.length === 0 ? (
          <div className="empty-state">
            <p style={{ margin: 0 }}>
              No completed mentoring sessions yet. Mark a past session completed in Mentor Desk.
            </p>
          </div>
        ) : (
          <ol className="leaderboard-list">
            {topMentors.map((mentor, index) => (
              <li key={mentor.mentorId} className="leaderboard-row">
                <div className="leaderboard-left">
                  <span className="leaderboard-rank">{index + 1}</span>
                  <span style={{ fontWeight: 600 }}>{mentor.name}</span>
                </div>
                <div className="leaderboard-right">
                  <span className="mono">
                    {mentor.count} {mentor.count === 1 ? 'session' : 'sessions'}
                  </span>
                  <span className="badge badge-completed mono">+{mentor.credits} cr</span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* 4-Step How It Works Strip */}
      <section aria-label="How SkillSwap works">
        <h2 className="how-section-title">How it works</h2>
        <div className="how-strip">
          <article className="how-step">
            <div className="how-step-head">
              <StepMark step={1} />
              <h3 className="how-step-title">1. Pick a skill</h3>
            </div>
            <p className="how-step-copy">
              Browse peer offers across six categories, each priced from 1 to 5 credits.
            </p>
          </article>

          <article className="how-step">
            <div className="how-step-head">
              <StepMark step={2} />
              <h3 className="how-step-title">2. Book a slot</h3>
            </div>
            <p className="how-step-copy">
              Hold up to 3 active bookings at once with no overlapping session times.
            </p>
          </article>

          <article className="how-step">
            <div className="how-step-head">
              <StepMark step={3} />
              <h3 className="how-step-title">3. Learn</h3>
            </div>
            <p className="how-step-copy">
              Cancel at least 2 hours before start for a full refund; later cancellations refund half.
            </p>
          </article>

          <article className="how-step">
            <div className="how-step-head">
              <StepMark step={4} />
              <h3 className="how-step-title">4. Earn it back</h3>
            </div>
            <p className="how-step-copy">
              Host a session and mark it completed at or after start time to receive your credits.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
