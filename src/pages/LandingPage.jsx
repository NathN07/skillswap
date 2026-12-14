import { Link } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { getOpenSlots, getMemberBookings, getMentorBookings } from '../engine.js';

export default function LandingPage() {
  const { state, activeMember, activeBalance } = useStore();

  const totalOpenSlots = state.offers.reduce(
    (sum, offer) => sum + getOpenSlots(offer).length,
    0
  );
  const myBookings = getMemberBookings(state, activeMember.id);
  const activeBookedCount = myBookings.filter((b) => b.status === 'Booked').length;
  const mentorPendingCount = getMentorBookings(state, activeMember.id).filter(
    (b) => b.status === 'Booked'
  ).length;

  return (
    <div>
      <section className="hero-grid" aria-label="SkillSwap Overview">
        <div className="hero-card">
          <div className="hero-kicker">Community Timebank Ledger</div>
          <h1 className="hero-title">SkillSwap</h1>
          <p className="hero-tagline">Teach one hour. Learn one hour.</p>
          <p className="hero-lead">
            A peer skill-exchange built like a neighbourhood library checkout desk.
            Every member starts with 10 time credits, books open mentor slots, and
            earns credits back by teaching what they know.
          </p>
          <div className="hero-actions">
            <Link to="/marketplace" className="btn btn-primary">
              Browse Marketplace
            </Link>
            <Link to="/sessions" className="btn">
              My Sessions ({activeBookedCount})
            </Link>
            <Link to="/mentor" className="btn btn-secondary">
              Mentor Desk ({mentorPendingCount})
            </Link>
          </div>
        </div>

        <aside className="id-stamp-card" aria-label="Stamped Member Badge">
          <div className="id-stamp-header">
            <span className="id-stamp-kicker">Timebank Cardholder</span>
            <span className="id-stamp-seal">Verified</span>
          </div>
          <div className="id-stamp-name">Niladri Kumar Nath</div>
          <div className="id-stamp-code">Enrollment ID: 2601070010</div>
          <div className="card-footer">
            <span className="field-label">Active Demo Account</span>
            <span className="ticket-stamp">{activeMember.name}</span>
          </div>
        </aside>
      </section>

      <section className="grid-3" aria-label="Timebank Snapshot">
        <div className="card">
          <div className="stat-label">Derived Credit Balance</div>
          <div className="stat-value">{activeBalance} cr</div>
          <p className="field-label" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
            10 starting + ledger entries
          </p>
        </div>

        <div className="card">
          <div className="stat-label">Catalog Offers</div>
          <div className="stat-value">{state.offers.length}</div>
          <p className="field-label" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
            {totalOpenSlots} open future slots
          </p>
        </div>

        <div className="card">
          <div className="stat-label">Active Bookings</div>
          <div className="stat-value">{activeBookedCount} / 3</div>
          <p className="field-label" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
            Max 3 concurrent booked
          </p>
        </div>
      </section>

      <section className="card card-ruled" aria-label="Timebank House Rules">
        <div className="card-header">
          <h2>Timebank Checkout Rules</h2>
          <span className="badge badge-ochre">Engine Active</span>
        </div>
        <table className="ledger-table">
          <thead>
            <tr>
              <th>Rule</th>
              <th>Policy</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Starting Credits</td>
              <td className="mono">10 credits per member (derived from ledger)</td>
            </tr>
            <tr>
              <td>Booking Limit</td>
              <td className="mono">Up to 3 active Booked sessions; no time overlaps</td>
            </tr>
            <tr>
              <td>Cancellation Refund</td>
              <td className="mono">100% if &ge; 2h before start; floor(50%) under 2h</td>
            </tr>
            <tr>
              <td>Mentor Payout</td>
              <td className="mono">Credited only when mentor marks Completed at/after start</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
