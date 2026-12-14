import { STARTING_CREDITS } from './seed.js';

export const MAX_ACTIVE_BOOKINGS = 3;
export const REFUND_FULL_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours
export const VALID_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const VALID_DURATIONS = [30, 60];

const BOOKING_ID_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateBookingId(existingBookings) {
  const existing = new Set(existingBookings.map((b) => b.id));
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let code = '';
    for (let i = 0; i < 5; i += 1) {
      code += BOOKING_ID_CHARS[Math.floor(Math.random() * BOOKING_ID_CHARS.length)];
    }
    const candidate = `SS-${code}`;
    if (!existing.has(candidate)) return candidate;
  }
  return `SS-${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Derive a member's credit balance from starting credits + all ledger entries.
 * Balance is never stored separately.
 */
export function getBalance(state, memberId) {
  const delta = state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return STARTING_CREDITS + delta;
}

/**
 * Compute average rating for an offer, or null if there are no ratings yet.
 */
export function getAverageRating(offer) {
  if (!offer || !Array.isArray(offer.ratings) || offer.ratings.length === 0) {
    return null;
  }
  const sum = offer.ratings.reduce((acc, r) => acc + r, 0);
  return Number((sum / offer.ratings.length).toFixed(2));
}

/**
 * Return unbooked future slots for an offer, sorted chronologically.
 */
export function getOpenSlots(offer, now = Date.now()) {
  if (!offer || !Array.isArray(offer.slots)) return [];
  return offer.slots
    .filter((slot) => slot.bookingId === null && slot.startTs > now)
    .sort((a, b) => a.startTs - b.startTs);
}

/**
 * Return all bookings where memberId is the learner, sorted by start time.
 */
export function getMemberBookings(state, memberId) {
  return state.bookings
    .filter((b) => b.learnerId === memberId)
    .slice()
    .sort((a, b) => a.startTs - b.startTs);
}

/**
 * Return all bookings where mentorId is the mentor, sorted by start time.
 */
export function getMentorBookings(state, mentorId) {
  return state.bookings
    .filter((b) => b.mentorId === mentorId)
    .slice()
    .sort((a, b) => a.startTs - b.startTs);
}

/**
 * Verify that every booking, slot, ledger entry, and derived balance is consistent.
 * Throws an Error with diagnostic details if any invariant is violated.
 */
export function assertLedgerReconciles(state) {
  for (const member of state.members) {
    const balance = getBalance(state, member.id);
    if (balance < 0) {
      throw new Error(`Member ${member.id} has negative balance: ${balance}`);
    }
  }

  const bookingById = new Map(state.bookings.map((b) => [b.id, b]));
  const offerById = new Map(state.offers.map((o) => [o.id, o]));

  // Every ledger entry must correspond to a valid booking and match its state
  for (const entry of state.ledger) {
    const booking = bookingById.get(entry.bookingId);
    if (!booking) {
      throw new Error(`Ledger entry ${entry.id} references missing booking ${entry.bookingId}`);
    }
    if (entry.type === 'booking') {
      if (entry.memberId !== booking.learnerId || entry.amount !== -booking.cost) {
        throw new Error(`Booking ledger mismatch on ${entry.id} for ${booking.id}`);
      }
    } else if (entry.type === 'refund') {
      if (
        booking.status !== 'Cancelled' ||
        entry.memberId !== booking.learnerId ||
        entry.amount < 0 ||
        entry.amount > booking.cost
      ) {
        throw new Error(`Refund ledger mismatch on ${entry.id} for ${booking.id}`);
      }
    } else if (entry.type === 'earning') {
      if (
        booking.status !== 'Completed' ||
        entry.memberId !== booking.mentorId ||
        entry.amount !== booking.cost
      ) {
        throw new Error(`Earning ledger mismatch on ${entry.id} for ${booking.id}`);
      }
    } else {
      throw new Error(`Unknown ledger entry type: ${entry.type}`);
    }
  }

  // Every booking must have the exact expected ledger entries and slot linkage
  for (const booking of state.bookings) {
    const entries = state.ledger.filter((e) => e.bookingId === booking.id);
    const bookingEntries = entries.filter((e) => e.type === 'booking');
    const refundEntries = entries.filter((e) => e.type === 'refund');
    const earningEntries = entries.filter((e) => e.type === 'earning');

    if (bookingEntries.length !== 1) {
      throw new Error(`Booking ${booking.id} must have exactly 1 booking ledger entry`);
    }

    const offer = offerById.get(booking.offerId);
    const slot = offer?.slots.find((s) => s.id === booking.slotId);
    if (!slot) {
      throw new Error(`Booking ${booking.id} references missing slot ${booking.slotId}`);
    }

    if (booking.status === 'Booked') {
      if (refundEntries.length !== 0 || earningEntries.length !== 0) {
        throw new Error(`Booked session ${booking.id} cannot have refund or earning entries`);
      }
      if (slot.bookingId !== booking.id) {
        throw new Error(`Booked session ${booking.id} is not linked on slot ${slot.id}`);
      }
    } else if (booking.status === 'Cancelled') {
      if (refundEntries.length !== 1 || earningEntries.length !== 0) {
        throw new Error(`Cancelled session ${booking.id} must have 1 refund and 0 earning entries`);
      }
      if (slot.bookingId === booking.id) {
        throw new Error(`Cancelled session ${booking.id} still holds slot ${slot.id}`);
      }
    } else if (booking.status === 'Completed') {
      if (earningEntries.length !== 1 || refundEntries.length !== 0) {
        throw new Error(`Completed session ${booking.id} must have 1 earning and 0 refund entries`);
      }
    } else {
      throw new Error(`Unknown booking status: ${booking.status}`);
    }
  }

  // Every slot marked taken must point to an active Booked or Completed booking
  for (const offer of state.offers) {
    for (const slot of offer.slots) {
      if (slot.bookingId !== null) {
        const booking = bookingById.get(slot.bookingId);
        if (!booking || (booking.status !== 'Booked' && booking.status !== 'Completed')) {
          throw new Error(`Slot ${slot.id} points to invalid/non-active booking ${slot.bookingId}`);
        }
      }
    }
  }

  return true;
}

/**
 * Book an open future slot on an offer.
 * Enforces: not own offer, slot open, slot in future, sufficient credits,
 * max 3 active Booked bookings, and no time overlap with other Booked sessions.
 */
export function bookSlot(state, memberId, offerId, slotId, now = Date.now()) {
  const member = state.members.find((m) => m.id === memberId);
  if (!member) {
    return { ok: false, error: 'Selected member does not exist.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Offer not found.' };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Time slot not found.' };
  }

  // Rule: cannot book your own offer
  if (offer.mentorId === memberId) {
    return { ok: false, error: 'You cannot book your own offer.' };
  }

  // Rule: slot must not already be taken
  if (slot.bookingId !== null) {
    return { ok: false, error: 'This time slot is already taken.' };
  }

  // Rule: slot must be in the future
  if (slot.startTs <= now) {
    return { ok: false, error: 'Cannot book a time slot in the past.' };
  }

  // Rule: learner must have enough derived credits
  const balance = getBalance(state, memberId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Insufficient credits: this session costs ${offer.cost}, but you have ${balance}.`,
    };
  }

  // Rule: learner may hold at most 3 active (Booked) bookings
  const activeBookings = state.bookings.filter(
    (b) => b.learnerId === memberId && b.status === 'Booked'
  );
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one before booking another.`,
    };
  }

  // Rule: new session [newStart, newEnd) must not overlap any existing Booked session
  const newStart = slot.startTs;
  const newEnd = slot.startTs + offer.durationMin * 60 * 1000;
  const overlapping = activeBookings.find((b) => {
    const bStart = b.startTs;
    const bEnd = b.startTs + b.durationMin * 60 * 1000;
    return newStart < bEnd && bStart < newEnd;
  });
  if (overlapping) {
    return {
      ok: false,
      error: `This slot overlaps with your booked session "${overlapping.offerTitle}" (${overlapping.id}).`,
    };
  }

  const bookingId = generateBookingId(state.bookings);
  const booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId: memberId,
    mentorId: offer.mentorId,
    offerTitle: offer.title,
    category: offer.category,
    durationMin: offer.durationMin,
    cost: offer.cost,
    startTs: slot.startTs,
    status: 'Booked',
    createdTs: now,
    completedTs: null,
    cancelledTs: null,
    ratedStars: null,
  };

  const ledgerEntry = {
    id: generateId('led'),
    memberId,
    type: 'booking',
    amount: -offer.cost,
    ts: now,
    bookingId,
    offerTitle: offer.title,
  };

  const nextOffers = state.offers.map((o) => {
    if (o.id !== offer.id) return o;
    return {
      ...o,
      slots: o.slots.map((s) => (s.id === slot.id ? { ...s, bookingId } : s)),
    };
  });

  const nextState = {
    ...state,
    offers: nextOffers,
    bookings: [...state.bookings, booking],
    ledger: [...state.ledger, ledgerEntry],
  };

  return { ok: true, state: nextState, booking };
}

/**
 * Preview cancellation refund amount and timing without mutating state.
 * Full refund if cancelled >= 2 hours before start; otherwise floor(cost * 0.5).
 */
export function getRefundPreview(booking, now = Date.now()) {
  const timeUntilStartMs = booking.startTs - now;
  const isFullRefund = timeUntilStartMs >= REFUND_FULL_WINDOW_MS;
  const refundAmount = isFullRefund
    ? booking.cost
    : Math.floor(booking.cost * 0.5);
  return { refundAmount, isFullRefund, timeUntilStartMs };
}

/**
 * Cancel an active Booked session.
 * Full refund if cancelled >= 2 hours before start; otherwise floor(cost * 0.5).
 */
export function cancelBooking(state, memberId, bookingId, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (booking.learnerId !== memberId) {
    return { ok: false, error: 'Only the learner who booked this session can cancel it.' };
  }

  // Rule: only Booked sessions can be cancelled
  if (booking.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot cancel a booking with status "${booking.status}".`,
    };
  }

  // Rule: 2-hour refund threshold
  const { refundAmount } = getRefundPreview(booking, now);

  const refundEntry = {
    id: generateId('led'),
    memberId,
    type: 'refund',
    amount: refundAmount,
    ts: now,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
  };

  const updatedBooking = {
    ...booking,
    status: 'Cancelled',
    cancelledTs: now,
  };

  const nextOffers = state.offers.map((o) => {
    if (o.id !== booking.offerId) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === booking.slotId ? { ...s, bookingId: null } : s
      ),
    };
  });

  const nextState = {
    ...state,
    offers: nextOffers,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
    ledger: [...state.ledger, refundEntry],
  };

  return { ok: true, state: nextState, refundAmount, booking: updatedBooking };
}

/**
 * Mark a Booked session as Completed and credit the mentor.
 * Enforces: only the offer's mentor, status must be Booked, and now >= startTs.
 */
export function completeBooking(state, mentorId, bookingId, now = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  // Rule: only the offer's mentor can complete
  if (booking.mentorId !== mentorId) {
    return { ok: false, error: 'Only the mentor for this offer can mark it completed.' };
  }

  // Rule: Cancelled or already Completed sessions can never be completed
  if (booking.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot complete a booking with status "${booking.status}".`,
    };
  }

  // Rule: session must have started (now >= startTs)
  if (now < booking.startTs) {
    return {
      ok: false,
      error: 'Cannot mark a session completed before its scheduled start time.',
    };
  }

  const earningEntry = {
    id: generateId('led'),
    memberId: mentorId,
    type: 'earning',
    amount: booking.cost,
    ts: now,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
  };

  const updatedBooking = {
    ...booking,
    status: 'Completed',
    completedTs: now,
  };

  const nextState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
    ledger: [...state.ledger, earningEntry],
  };

  return { ok: true, state: nextState, booking: updatedBooking };
}

/**
 * Rate a Completed session once with an integer from 1 to 5.
 */
export function rateBooking(state, learnerId, bookingId, stars) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  if (booking.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner who attended can rate this session.' };
  }

  // Rule: only Completed sessions can be rated
  if (booking.status !== 'Completed') {
    return { ok: false, error: 'You can only rate a completed session.' };
  }

  // Rule: rate only once
  if (booking.ratedStars !== null && booking.ratedStars !== undefined) {
    return { ok: false, error: 'You have already rated this session.' };
  }

  // Rule: stars must be integer 1..5
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { ok: false, error: 'Rating must be an integer between 1 and 5.' };
  }

  const updatedBooking = {
    ...booking,
    ratedStars: stars,
  };

  const nextOffers = state.offers.map((o) => {
    if (o.id !== booking.offerId) return o;
    return {
      ...o,
      ratings: [...o.ratings, stars],
    };
  });

  const nextState = {
    ...state,
    offers: nextOffers,
    bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
  };

  return { ok: true, state: nextState, booking: updatedBooking };
}

/**
 * Create a new skill offer with at least one valid future slot.
 */
export function createOffer(state, mentorId, form, now = Date.now()) {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor not found.' };
  }

  const title = typeof form?.title === 'string' ? form.title.trim() : '';
  if (!title) {
    return { ok: false, error: 'Offer title is required.' };
  }

  const category = typeof form?.category === 'string' ? form.category.trim() : '';
  if (!category) {
    return { ok: false, error: 'Category is required.' };
  }

  const level = form?.level;
  if (!VALID_LEVELS.includes(level)) {
    return {
      ok: false,
      error: `Level must be one of: ${VALID_LEVELS.join(', ')}.`,
    };
  }

  const durationMin = Number(form?.durationMin);
  if (!VALID_DURATIONS.includes(durationMin)) {
    return { ok: false, error: 'Duration must be 30 or 60 minutes.' };
  }

  const cost = Number(form?.cost);
  if (!Number.isInteger(cost) || cost < 1 || cost > 5) {
    return { ok: false, error: 'Cost must be a whole number from 1 to 5 credits.' };
  }

  const rawSlots = Array.isArray(form?.slots) ? form.slots : [];
  const validFutureSlots = rawSlots
    .map((item) => (typeof item === 'number' ? item : Number(item?.startTs)))
    .filter((ts) => Number.isFinite(ts) && ts > now)
    .sort((a, b) => a - b)
    .map((startTs, idx) => ({
      id: `${generateId('slot')}-${idx}`,
      startTs,
      bookingId: null,
    }));

  if (validFutureSlots.length === 0) {
    return {
      ok: false,
      error: 'Please provide at least one valid future time slot.',
    };
  }

  const offer = {
    id: generateId('off'),
    title,
    mentorId,
    category,
    level,
    durationMin,
    cost,
    ratings: [],
    slots: validFutureSlots,
  };

  const nextState = {
    ...state,
    offers: [...state.offers, offer],
  };

  return { ok: true, state: nextState, offer };
}
