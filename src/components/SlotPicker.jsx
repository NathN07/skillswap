import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store.jsx';
import DotCost from './DotCost.jsx';

function formatDayHeading(ts) {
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

export default function SlotPicker({ offer, mentorName, onClose }) {
  const { bookSlot, activeBalance } = useStore();
  const navigate = useNavigate();

  const [now] = useState(() => Date.now());
  const sortedSlots = [...offer.slots].sort((a, b) => a.startTs - b.startTs);
  const firstOpen = sortedSlots.find((s) => s.bookingId === null && s.startTs > now);

  const [selectedSlotId, setSelectedSlotId] = useState(firstOpen ? firstOpen.id : '');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const sheetRef = useRef(null);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    closeBtnRef.current?.focus();

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [onClose]);

  // Group slots by calendar day
  const dayGroups = [];
  const groupMap = new Map();
  for (const slot of sortedSlots) {
    const dayLabel = formatDayHeading(slot.startTs);
    if (!groupMap.has(dayLabel)) {
      const group = { dayLabel, slots: [] };
      groupMap.set(dayLabel, group);
      dayGroups.push(group);
    }
    groupMap.get(dayLabel).slots.push(slot);
  }

  function handleConfirm() {
    setErrorMsg('');
    const result = bookSlot(offer.id, selectedSlotId);
    if (result.ok) {
      setConfirmedBooking(result.booking);
    } else {
      setErrorMsg(result.error);
    }
  }

  function handleViewSessions() {
    onClose();
    navigate('/sessions');
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet" ref={sheetRef}>
        <div className="modal-header">
          <div>
            <h2 id="slot-picker-title" style={{ marginBottom: '0.2rem' }}>
              {confirmedBooking ? 'Booking confirmed' : offer.title}
            </h2>
            <div style={{ fontSize: '0.88rem' }}>
              Mentor: <strong>{mentorName}</strong> ·{' '}
              <span className="mono">{offer.durationMin} min</span>
            </div>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-sm"
            onClick={onClose}
            aria-label="Close slot picker"
          >
            Close
          </button>
        </div>

        {confirmedBooking ? (
          <>
            <div className="modal-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                <span className="field-label">Booking ticket</span>
                <span className="stamp-confirmed">{confirmedBooking.id}</span>
              </div>

              <div className="confirm-details">
                <div>
                  <strong>Skill:</strong> {confirmedBooking.offerTitle}
                </div>
                <div>
                  <strong>Mentor:</strong> {mentorName}
                </div>
                <div>
                  <strong>Time:</strong>{' '}
                  <span className="mono">
                    {formatDayHeading(confirmedBooking.startTs)},{' '}
                    {formatTimeRange(confirmedBooking.startTs, confirmedBooking.durationMin)}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <strong>Credits spent:</strong>
                  <DotCost cost={confirmedBooking.cost} />
                </div>
                <div>
                  <strong>New balance:</strong>{' '}
                  <span className="mono">{activeBalance} credits</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn" onClick={onClose}>
                Close
              </button>
              <button type="button" className="btn btn-primary" onClick={handleViewSessions}>
                View my sessions
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="modal-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="field-label">Select a time slot</span>
                <DotCost cost={offer.cost} />
              </div>

              {errorMsg && (
                <div className="modal-error" role="alert">
                  {errorMsg}
                </div>
              )}

              {dayGroups.length === 0 ? (
                <div className="empty-state">
                  <p>No time slots scheduled for this offer.</p>
                </div>
              ) : (
                dayGroups.map((group) => (
                  <div key={group.dayLabel} className="slot-day-group">
                    <div className="slot-day-title">{group.dayLabel}</div>
                    <div className="slot-list">
                      {group.slots.map((slot) => {
                        const isTaken = slot.bookingId !== null;
                        const isPast = slot.startTs <= now;
                        const isMuted = isTaken || isPast;
                        const isSelected = selectedSlotId === slot.id;

                        return (
                          <button
                            key={slot.id}
                            type="button"
                            className={`slot-option${isSelected ? ' slot-option--selected' : ''}${
                              isMuted ? ' slot-option--muted' : ''
                            }`}
                            onClick={() => {
                              setSelectedSlotId(slot.id);
                              setErrorMsg('');
                            }}
                          >
                            <span className="mono">
                              {formatTimeRange(slot.startTs, offer.durationMin)}
                            </span>
                            {isTaken ? (
                              <span className="badge badge-cancelled">Taken</span>
                            ) : isPast ? (
                              <span className="badge">Past</span>
                            ) : (
                              <span className="badge badge-completed">
                                {isSelected ? 'Selected' : 'Open'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirm}
              >
                Confirm booking
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
