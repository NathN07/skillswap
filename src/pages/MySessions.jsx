import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store.jsx';
import { getMemberBookings, getRefundPreview } from '../engine.js';
import DotCost from '../components/DotCost.jsx';

function formatDay(ts) {
  return new Date(ts).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatTimeRange(startTs, durationMin) {
  const start = new Date(startTs);
  const end = new Date(startTs + durationMin * 60 * 1000);
  const opts = { hour: '2-digit', minute: '2-digit', hour12: false };
  return `${start.toLocaleTimeString(undefined, opts)} – ${end.toLocaleTimeString(undefined, opts)}`;
}

function formatCountdown(ms) {
  if (ms <= 0) return 'already started';
  const totalMin = Math.floor(ms / 60000);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const mm = String(mins).padStart(2, '0');
  return `${hours}h ${mm}m`;
}

function getStatusBadgeClass(status) {
  if (status === 'Booked') return 'badge badge-booked';
  if (status === 'Completed') return 'badge badge-completed';
  if (status === 'Cancelled') return 'badge badge-cancelled';
  return 'badge';
}

export default function MySessions() {
  const { state, activeMember, cancelBooking, rateBooking } = useStore();
  const [filter, setFilter] = useState('All');
  const [confirmCancelId, setConfirmCancelId] = useState(null);
  const [selectedStars, setSelectedStars] = useState({});
  const [now] = useState(() => Date.now());

  const memberById = new Map(state.members.map((m) => [m.id, m]));
  const allBookings = getMemberBookings(state, activeMember.id);

  const counts = {
    All: allBookings.length,
    Booked: allBookings.filter((b) => b.status === 'Booked').length,
    Completed: allBookings.filter((b) => b.status === 'Completed').length,
    Cancelled: allBookings.filter((b) => b.status === 'Cancelled').length,
  };

  const visibleBookings =
    filter === 'All' ? allBookings : allBookings.filter((b) => b.status === filter);

  function handleCancelClick(booking) {
    if (booking.status === 'Booked') {
      setConfirmCancelId(booking.id);
    } else {
      // Call engine directly on Completed / Cancelled to surface "only Booked can be cancelled"
      cancelBooking(booking.id);
    }
  }

  function handleConfirmCancel(bookingId) {
    cancelBooking(bookingId);
    setConfirmCancelId(null);
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Sessions</h1>
        <span className="field-label">
          Sessions for <strong>{activeMember.name}</strong>
        </span>
      </div>

      <div className="filter-tabs" role="tablist" aria-label="Filter sessions by status">
        {['All', 'Booked', 'Completed', 'Cancelled'].map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            className={`tab-btn${filter === tab ? ' active' : ''}`}
            onClick={() => setFilter(tab)}
          >
            {tab} (<span className="mono">{counts[tab]}</span>)
          </button>
        ))}
      </div>

      {visibleBookings.length === 0 ? (
        <div className="empty-state">
          <p>No sessions yet. Find something to learn in the Marketplace.</p>
          <Link to="/marketplace" className="btn btn-primary">
            Browse marketplace
          </Link>
        </div>
      ) : (
        <section className="sessions-grid" aria-label="Session list">
          {visibleBookings.map((booking) => {
            const mentorName = memberById.get(booking.mentorId)?.name || 'Mentor';
            const isConfirming = confirmCancelId === booking.id;
            const preview = isConfirming ? getRefundPreview(booking, now) : null;
            const currentStarPick = selectedStars[booking.id] ?? 5;

            return (
              <article key={booking.id} className="index-card">
                <span className="index-card-tab">{booking.category}</span>

                <div className="card-header">
                  <span className="stamp">{booking.id}</span>
                  <span className={getStatusBadgeClass(booking.status)}>{booking.status}</span>
                </div>

                <h2 className="offer-title">{booking.offerTitle}</h2>
                <div className="offer-mentor">with {mentorName}</div>

                <div className="offer-meta-row">
                  <span className="mono">
                    {formatDay(booking.startTs)}, {formatTimeRange(booking.startTs, booking.durationMin)}
                  </span>
                  <DotCost cost={booking.cost} />
                </div>

                {/* Rating UI for Completed sessions */}
                {booking.status === 'Completed' && (
                  <div className="rating-box">
                    {booking.ratedStars != null ? (
                      <>
                        <span>
                          Your rating: <strong className="mono">{booking.ratedStars} / 5</strong>
                        </span>
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => rateBooking(booking.id, booking.ratedStars)}
                        >
                          Rate again
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="field-label">Rate session:</span>
                        <div className="star-group" role="group" aria-label={`Rate ${booking.offerTitle}`}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                              aria-pressed={currentStarPick === star}
                              className={`star-btn${currentStarPick === star ? ' active' : ''}`}
                              onClick={() =>
                                setSelectedStars((prev) => ({ ...prev, [booking.id]: star }))
                              }
                            >
                              {star}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => rateBooking(booking.id, currentStarPick)}
                        >
                          Submit rating
                        </button>
                      </>
                    )}
                  </div>
                )}

                {/* In-page cancellation confirmation for Booked sessions */}
                {isConfirming && preview && (
                  <div className="cancel-confirm-box" role="region" aria-label="Cancellation preview">
                    <div>
                      {preview.timeUntilStartMs > 0 ? (
                        <>
                          Starts in <span className="mono">{formatCountdown(preview.timeUntilStartMs)}</span>:{' '}
                        </>
                      ) : (
                        <>Session start has passed: </>
                      )}
                      {preview.isFullRefund ? (
                        <>
                          full refund of <strong className="mono">{preview.refundAmount}</strong>{' '}
                          {preview.refundAmount === 1 ? 'credit' : 'credits'}.
                        </>
                      ) : (
                        <>
                          50% refund, <strong className="mono">{preview.refundAmount}</strong>{' '}
                          {preview.refundAmount === 1 ? 'credit' : 'credits'}.
                        </>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleConfirmCancel(booking.id)}
                      >
                        Confirm cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setConfirmCancelId(null)}
                      >
                        Keep booking
                      </button>
                    </div>
                  </div>
                )}

                <div className="card-footer">
                  <span className="mono" style={{ fontSize: '0.82rem' }}>
                    {booking.durationMin} min
                  </span>
                  <button
                    type="button"
                    className={`btn btn-sm ${booking.status === 'Booked' ? 'btn-danger' : ''}`}
                    onClick={() => handleCancelClick(booking)}
                  >
                    Cancel session
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
