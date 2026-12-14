import { useState } from 'react';
import { useStore } from '../store.jsx';
import { CATEGORIES } from '../seed.js';
import { getAverageRating, getMentorBookings, getOpenSlots } from '../engine.js';
import DotCost from '../components/DotCost.jsx';

function formatDayTime(ts, durationMin) {
  const start = new Date(ts);
  const end = new Date(ts + durationMin * 60 * 1000);
  const day = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const opts = { hour: '2-digit', minute: '2-digit', hour12: false };
  return `${day}, ${start.toLocaleTimeString(undefined, opts)} – ${end.toLocaleTimeString(undefined, opts)}`;
}

function getStatusBadgeClass(status) {
  if (status === 'Booked') return 'badge badge-booked';
  if (status === 'Completed') return 'badge badge-completed';
  if (status === 'Cancelled') return 'badge badge-cancelled';
  return 'badge';
}

function createDefaultSlotValue() {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function MentorDesk() {
  const { state, activeMember, createOffer, completeBooking } = useStore();

  const [title, setTitle] = useState('');
  const [categorySelect, setCategorySelect] = useState(CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [level, setLevel] = useState('Beginner');
  const [durationMin, setDurationMin] = useState('60');
  const [cost, setCost] = useState('2');
  const [slotInputs, setSlotInputs] = useState(() => [createDefaultSlotValue()]);
  const [formError, setFormError] = useState('');
  const [now] = useState(() => Date.now());

  const memberById = new Map(state.members.map((m) => [m.id, m]));
  const myOffers = state.offers.filter((o) => o.mentorId === activeMember.id);
  const myMentorBookings = getMentorBookings(state, activeMember.id);

  function handleAddSlot() {
    setSlotInputs((prev) => [...prev, createDefaultSlotValue()]);
  }

  function handleRemoveSlot(index) {
    setSlotInputs((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleSlotChange(index, value) {
    setSlotInputs((prev) => prev.map((v, idx) => (idx === index ? value : v)));
  }

  function handlePublish(e) {
    e.preventDefault();
    setFormError('');

    const finalCategory = categorySelect === 'Other' ? customCategory : categorySelect;
    const parsedSlots = slotInputs
      .map((val) => (val ? new Date(val).getTime() : NaN))
      .filter((ts) => Number.isFinite(ts));

    const result = createOffer({
      title,
      category: finalCategory,
      level,
      durationMin: Number(durationMin),
      cost: Number(cost),
      slots: parsedSlots,
    });

    if (result.ok) {
      setTitle('');
      setCategorySelect(CATEGORIES[0]);
      setCustomCategory('');
      setLevel('Beginner');
      setDurationMin('60');
      setCost('2');
      setSlotInputs([createDefaultSlotValue()]);
    } else {
      setFormError(result.error);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mentor Desk</h1>
        <span className="field-label">
          Hosting as <strong>{activeMember.name}</strong>
        </span>
      </div>

      <div className="mentor-stack">
        {/* Section A: Create an offer */}
        <section className="card" aria-label="Create an offer">
          <div className="card-header">
            <h2 style={{ margin: 0 }}>Create an offer</h2>
            <span className="stamp">New index card</span>
          </div>

          <form onSubmit={handlePublish} noValidate>
            {formError && (
              <div className="modal-error" role="alert" style={{ marginBottom: '1rem' }}>
                {formError}
              </div>
            )}

            <div className="form-grid" style={{ marginBottom: '1rem' }}>
              <div className="field-stack">
                <label htmlFor="offer-title" className="field-label">
                  Title
                </label>
                <input
                  id="offer-title"
                  type="text"
                  className="text-input"
                  placeholder="e.g. CSS Grid & Print Layouts"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="field-stack">
                <label htmlFor="offer-category" className="field-label">
                  Category
                </label>
                <select
                  id="offer-category"
                  className="select-input"
                  value={categorySelect}
                  onChange={(e) => setCategorySelect(e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="Other">Other</option>
                </select>
              </div>

              {categorySelect === 'Other' && (
                <div className="field-stack">
                  <label htmlFor="offer-custom-category" className="field-label">
                    Custom category
                  </label>
                  <input
                    id="offer-custom-category"
                    type="text"
                    className="text-input"
                    placeholder="Enter category name"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                  />
                </div>
              )}

              <div className="field-stack">
                <label htmlFor="offer-level" className="field-label">
                  Level
                </label>
                <select
                  id="offer-level"
                  className="select-input"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="field-stack">
                <label htmlFor="offer-duration" className="field-label">
                  Duration
                </label>
                <select
                  id="offer-duration"
                  className="select-input"
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                >
                  <option value="30">30 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
              </div>

              <div className="field-stack">
                <label htmlFor="offer-cost" className="field-label">
                  Credit cost (1 to 5)
                </label>
                <select
                  id="offer-cost"
                  className="select-input"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                >
                  {[1, 2, 3, 4, 5].map((c) => (
                    <option key={c} value={c}>
                      {c} {c === 1 ? 'credit' : 'credits'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field-stack" style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span className="field-label">Time slots</span>
                <button type="button" className="btn btn-sm" onClick={handleAddSlot}>
                  + Add slot
                </button>
              </div>

              {slotInputs.length === 0 ? (
                <div className="empty-state" style={{ padding: '0.85rem' }}>
                  No slots added yet.
                </div>
              ) : (
                slotInputs.map((slotVal, idx) => (
                  <div key={idx} className="slot-input-row">
                    <label htmlFor={`offer-slot-${idx}`} className="field-label">
                      Slot {idx + 1}
                    </label>
                    <input
                      id={`offer-slot-${idx}`}
                      type="datetime-local"
                      className="text-input mono"
                      value={slotVal}
                      onChange={(e) => handleSlotChange(idx, e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => handleRemoveSlot(idx)}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>

            <button type="submit" className="btn btn-primary">
              Publish offer
            </button>
          </form>
        </section>

        {/* Section B: My offers */}
        <section aria-label="My offers">
          <h2 style={{ marginBottom: '0.85rem' }}>My offers</h2>
          {myOffers.length === 0 ? (
            <div className="empty-state">
              <p>You have not published any offers yet.</p>
            </div>
          ) : (
            <div className="offers-grid">
              {myOffers.map((offer) => {
                const openCount = getOpenSlots(offer, now).length;
                const bookedCount = offer.slots.filter((s) => s.bookingId !== null).length;
                const avgRating = getAverageRating(offer);

                return (
                  <article key={offer.id} className="index-card">
                    <span className="index-card-tab">{offer.category}</span>
                    <h3 className="offer-title">{offer.title}</h3>
                    <div className="offer-meta-row">
                      <span className="badge">{offer.level}</span>
                      <span className="mono">{offer.durationMin} min</span>
                      <DotCost cost={offer.cost} />
                    </div>
                    <div className="offer-meta-row">
                      <span>
                        Open: <strong className="mono">{openCount}</strong>
                      </span>
                      <span>
                        Booked: <strong className="mono">{bookedCount}</strong>
                      </span>
                      <span>
                        {avgRating === null ? (
                          'No ratings yet'
                        ) : (
                          <>
                            Rating: <strong className="mono">{avgRating}</strong>
                          </>
                        )}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Section C: Bookings on my offers */}
        <section className="passbook-card" aria-label="Bookings on my offers">
          <div className="card-header">
            <h2 style={{ margin: 0 }}>Bookings on my offers</h2>
            <span className="mono" style={{ fontSize: '0.85rem' }}>
              {myMentorBookings.length} {myMentorBookings.length === 1 ? 'booking' : 'bookings'}
            </span>
          </div>

          {myMentorBookings.length === 0 ? (
            <div className="empty-state">
              <p>No learners have booked your offers yet.</p>
            </div>
          ) : (
            <table className="passbook-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Learner</th>
                  <th>Skill</th>
                  <th>Time</th>
                  <th>Credits</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {myMentorBookings.map((booking) => {
                  const learnerName = memberById.get(booking.learnerId)?.name || 'Learner';
                  return (
                    <tr key={booking.id}>
                      <td data-label="Booking ID">
                        <span className="stamp">{booking.id}</span>
                      </td>
                      <td data-label="Learner">{learnerName}</td>
                      <td data-label="Skill">{booking.offerTitle}</td>
                      <td data-label="Time" className="mono">
                        {formatDayTime(booking.startTs, booking.durationMin)}
                      </td>
                      <td data-label="Credits">
                        <DotCost cost={booking.cost} />
                      </td>
                      <td data-label="Status">
                        <span className={getStatusBadgeClass(booking.status)}>
                          {booking.status}
                        </span>
                      </td>
                      <td data-label="Action">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => completeBooking(booking.id)}
                        >
                          Mark completed
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
