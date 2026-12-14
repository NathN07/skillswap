import { createContext, useContext, useEffect, useState } from 'react';
import { load, save, clear } from './storage.js';
import { createSeedState, SCHEMA_VERSION } from './seed.js';
import {
  bookSlot as engineBookSlot,
  cancelBooking as engineCancelBooking,
  completeBooking as engineCompleteBooking,
  rateBooking as engineRateBooking,
  createOffer as engineCreateOffer,
  getBalance,
} from './engine.js';

const StoreContext = createContext(null);

function initState() {
  const saved = load();
  const isValid =
    saved &&
    saved.schemaVersion === SCHEMA_VERSION &&
    Array.isArray(saved.members) &&
    saved.members.length > 0 &&
    Array.isArray(saved.offers) &&
    Array.isArray(saved.bookings) &&
    Array.isArray(saved.ledger);
  if (isValid) {
    return saved;
  }
  const seeded = createSeedState();
  save(seeded);
  return seeded;
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(initState);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    save(state);
  }, [state]);

  function pushToast(type, message) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }

  function dismissToast(id) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function setActiveMember(memberId) {
    const exists = state.members.some((m) => m.id === memberId);
    if (!exists) return;
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
  }

  function runAction(fn, successMessage) {
    const result = fn(state);
    if (result.ok) {
      setState(result.state);
      if (successMessage) {
        pushToast('success', typeof successMessage === 'function' ? successMessage(result) : successMessage);
      }
    } else {
      pushToast('error', result.error);
    }
    return result;
  }

  function bookSlot(offerId, slotId) {
    return runAction(
      (s) => engineBookSlot(s, s.activeMemberId, offerId, slotId),
      (res) => `Booked session ${res.booking.id}.`
    );
  }

  function cancelBooking(bookingId) {
    return runAction(
      (s) => engineCancelBooking(s, s.activeMemberId, bookingId),
      (res) =>
        `Cancelled ${res.booking.id}. Refund: ${res.refundAmount} ${
          res.refundAmount === 1 ? 'credit' : 'credits'
        }.`
    );
  }

  function completeBooking(bookingId) {
    return runAction(
      (s) => engineCompleteBooking(s, s.activeMemberId, bookingId),
      (res) => `Marked ${res.booking.id} completed.`
    );
  }

  function rateBooking(bookingId, stars) {
    return runAction(
      (s) => engineRateBooking(s, s.activeMemberId, bookingId, stars),
      `Saved ${stars}-star rating.`
    );
  }

  function createOffer(form) {
    return runAction(
      (s) => engineCreateOffer(s, s.activeMemberId, form),
      (res) => `Published "${res.offer.title}".`
    );
  }

  function resetDemo() {
    clear();
    const fresh = createSeedState();
    setState(fresh);
    save(fresh);
    pushToast('success', 'Demo data reset to initial timebank state.');
  }

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) || state.members[0];
  const activeBalance = getBalance(state, activeMember.id);

  const value = {
    state,
    activeMember,
    activeBalance,
    toasts,
    dismissToast,
    setActiveMember,
    bookSlot,
    cancelBooking,
    completeBooking,
    rateBooking,
    createOffer,
    resetDemo,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
