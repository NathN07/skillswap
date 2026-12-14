import assert from 'node:assert/strict';
import { createSeedState } from './seed.js';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  rateBooking,
  createOffer,
  getBalance,
  getAverageRating,
  getRefundPreview,
  assertLedgerReconciles,
} from './engine.js';

const HOUR_MS = 60 * 60 * 1000;
const BASE_NOW = 1_765_700_000_000;

let passed = 0;

function test(name, fn) {
  fn();
  passed += 1;
  console.log(`PASS ${passed}. ${name}`);
}

// Verify seed state reconciles out of the box
test('Seed state reconciles', () => {
  const state = createSeedState(BASE_NOW);
  assert.equal(assertLedgerReconciles(state), true);
  assert.equal(state.members.length, 6);
  assert.ok(state.offers.length >= 14);
});

// 1. Book with 10 credits gives balance 7 (cost 3)
test('Book with 10 credits gives balance 7', () => {
  const state = createSeedState(BASE_NOW);
  // m2 has 10 starting credits and no seeded bookings
  assert.equal(getBalance(state, 'm2'), 10);
  // off-4 is mentored by m3 and costs 3
  const res = bookSlot(state, 'm2', 'off-4', 'slot-4-d2', BASE_NOW);
  assert.equal(res.ok, true);
  assert.match(res.booking.id, /^SS-[A-Z0-9]{5}$/);
  assert.equal(getBalance(res.state, 'm2'), 7);
  assert.equal(assertLedgerReconciles(res.state), true);
});

// 2. Insufficient credits
test('Block booking when insufficient credits', () => {
  let state = createSeedState(BASE_NOW);
  // m4 starts with 10; book cost 5 (off-12), cost 4 (off-11) -> balance 1
  let res = bookSlot(state, 'm4', 'off-12', 'slot-12-d3', BASE_NOW);
  assert.equal(res.ok, true);
  state = res.state;
  assertLedgerReconciles(state);

  res = bookSlot(state, 'm4', 'off-11', 'slot-11-d2', BASE_NOW);
  assert.equal(res.ok, true);
  state = res.state;
  assertLedgerReconciles(state);
  assert.equal(getBalance(state, 'm4'), 1);

  // Now try to book cost 3 (off-4) with balance 1
  const fail = bookSlot(state, 'm4', 'off-4', 'slot-4-d2', BASE_NOW);
  assert.equal(fail.ok, false);
  assert.match(fail.error, /Insufficient credits/i);
  assertLedgerReconciles(state);
});

// 3. Own offer
test('Block booking own offer', () => {
  const state = createSeedState(BASE_NOW);
  // off-1 is mentored by m2
  const fail = bookSlot(state, 'm2', 'off-1', 'slot-1-5h', BASE_NOW);
  assert.equal(fail.ok, false);
  assert.match(fail.error, /own offer/i);
  assertLedgerReconciles(state);
});

// 4. Taken slot
test('Block booking already taken slot', () => {
  const state = createSeedState(BASE_NOW);
  const res = bookSlot(state, 'm4', 'off-1', 'slot-1-5h', BASE_NOW);
  assert.equal(res.ok, true);
  assertLedgerReconciles(res.state);

  const fail = bookSlot(res.state, 'm5', 'off-1', 'slot-1-5h', BASE_NOW);
  assert.equal(fail.ok, false);
  assert.match(fail.error, /already taken/i);
  assertLedgerReconciles(res.state);
});

// 5. 4th booking
test('Block 4th active booking', () => {
  let state = createSeedState(BASE_NOW);
  // m5 books 3 non-overlapping offers (cost 2, 2, 2 => 6 credits)
  let r1 = bookSlot(state, 'm5', 'off-2', 'slot-2-d2', BASE_NOW);
  assert.equal(r1.ok, true);
  state = r1.state;
  assertLedgerReconciles(state);

  let r2 = bookSlot(state, 'm5', 'off-3', 'slot-3-d1', BASE_NOW);
  assert.equal(r2.ok, true);
  state = r2.state;
  assertLedgerReconciles(state);

  let r3 = bookSlot(state, 'm5', 'off-14', 'slot-14-d1', BASE_NOW);
  assert.equal(r3.ok, true);
  state = r3.state;
  assertLedgerReconciles(state);

  // 4th active booking must be blocked
  const r4 = bookSlot(state, 'm5', 'off-1', 'slot-1-d1', BASE_NOW);
  assert.equal(r4.ok, false);
  assert.match(r4.error, /3 active bookings/i);
  assertLedgerReconciles(state);
});

// 6. Overlap
test('Block overlapping session booking', () => {
  const state = createSeedState(BASE_NOW);
  // off-1 slot-1-1h starts at BASE_NOW + 1h (duration 60m)
  const r1 = bookSlot(state, 'm5', 'off-1', 'slot-1-1h', BASE_NOW);
  assert.equal(r1.ok, true);
  assertLedgerReconciles(r1.state);

  // off-2 slot-2-1h starts at BASE_NOW + 1h15m (overlaps!)
  const r2 = bookSlot(r1.state, 'm5', 'off-2', 'slot-2-1h', BASE_NOW);
  assert.equal(r2.ok, false);
  assert.match(r2.error, /overlaps/i);
  assertLedgerReconciles(r1.state);
});

// 7. Cancel at 5h gives full refund
test('Cancel at 5 hours before start gives full refund', () => {
  const state = createSeedState(BASE_NOW);
  // off-1 costs 3, slot-1-5h is 5h in future
  const booked = bookSlot(state, 'm5', 'off-1', 'slot-1-5h', BASE_NOW);
  assert.equal(booked.ok, true);
  assert.equal(getBalance(booked.state, 'm5'), 7);
  assertLedgerReconciles(booked.state);

  const cancelled = cancelBooking(booked.state, 'm5', booked.booking.id, BASE_NOW);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.refundAmount, 3);
  assert.equal(getBalance(cancelled.state, 'm5'), 10);
  assertLedgerReconciles(cancelled.state);
});

// 8. Cancel at 1h with cost 3 gives refund of 1
test('Cancel at 1 hour before start with cost 3 gives refund of 1', () => {
  const state = createSeedState(BASE_NOW);
  // off-1 costs 3, slot-1-1h is 1h in future
  const booked = bookSlot(state, 'm5', 'off-1', 'slot-1-1h', BASE_NOW);
  assert.equal(booked.ok, true);
  assert.equal(getBalance(booked.state, 'm5'), 7);
  assertLedgerReconciles(booked.state);

  const cancelled = cancelBooking(booked.state, 'm5', booked.booking.id, BASE_NOW);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.refundAmount, 1);
  assert.equal(getBalance(cancelled.state, 'm5'), 8);
  assertLedgerReconciles(cancelled.state);
});

// 9. Cancel Completed
test('Block cancelling a Completed booking', () => {
  const state = createSeedState(BASE_NOW);
  // Seeded booking SS-104A2 has startTs in the past, learner m1, mentor m2
  const completed = completeBooking(state, 'm2', 'SS-104A2', BASE_NOW);
  assert.equal(completed.ok, true);
  assertLedgerReconciles(completed.state);

  const fail = cancelBooking(completed.state, 'm1', 'SS-104A2', BASE_NOW);
  assert.equal(fail.ok, false);
  assert.match(fail.error, /Completed/i);
  assertLedgerReconciles(completed.state);
});

// 10. Complete before start
test('Block completing a booking before start time', () => {
  const state = createSeedState(BASE_NOW);
  const booked = bookSlot(state, 'm5', 'off-1', 'slot-1-5h', BASE_NOW);
  assert.equal(booked.ok, true);
  assertLedgerReconciles(booked.state);

  const fail = completeBooking(booked.state, 'm2', booked.booking.id, BASE_NOW + 1 * HOUR_MS);
  assert.equal(fail.ok, false);
  assert.match(fail.error, /before its scheduled start/i);
  assertLedgerReconciles(booked.state);
});

// 11. Complete after start credits the mentor
test('Complete after start time credits the mentor', () => {
  const state = createSeedState(BASE_NOW);
  const booked = bookSlot(state, 'm5', 'off-1', 'slot-1-5h', BASE_NOW);
  assert.equal(booked.ok, true);
  assertLedgerReconciles(booked.state);

  const mentorBefore = getBalance(booked.state, 'm2');
  const completed = completeBooking(
    booked.state,
    'm2',
    booked.booking.id,
    booked.booking.startTs
  );
  assert.equal(completed.ok, true);
  assert.equal(getBalance(completed.state, 'm2'), mentorBefore + 3);
  assertLedgerReconciles(completed.state);
});

// 12. Rate twice
test('Allow rating Completed once and block rating twice', () => {
  const state = createSeedState(BASE_NOW);
  const completed = completeBooking(state, 'm2', 'SS-104A2', BASE_NOW);
  assert.equal(completed.ok, true);
  assertLedgerReconciles(completed.state);

  const firstRate = rateBooking(completed.state, 'm1', 'SS-104A2', 5);
  assert.equal(firstRate.ok, true);
  const off1 = firstRate.state.offers.find((o) => o.id === 'off-1');
  assert.equal(getAverageRating(off1), 4.75); // [5,5,4,5] -> 19/4 = 4.75
  assertLedgerReconciles(firstRate.state);

  const secondRate = rateBooking(firstRate.state, 'm1', 'SS-104A2', 4);
  assert.equal(secondRate.ok, false);
  assert.match(secondRate.error, /already rated/i);
  assertLedgerReconciles(firstRate.state);
});

// 13. Offer with no slot
test('Reject creating an offer with zero valid future slots', () => {
  const state = createSeedState(BASE_NOW);
  const failEmpty = createOffer(
    state,
    'm1',
    {
      title: 'Docker Compose Patterns',
      category: 'Programming',
      level: 'Intermediate',
      durationMin: 60,
      cost: 3,
      slots: [],
    },
    BASE_NOW
  );
  assert.equal(failEmpty.ok, false);
  assert.match(failEmpty.error, /future time slot/i);

  const failPast = createOffer(
    state,
    'm1',
    {
      title: 'Docker Compose Patterns',
      category: 'Programming',
      level: 'Intermediate',
      durationMin: 60,
      cost: 3,
      slots: [BASE_NOW - 1000],
    },
    BASE_NOW
  );
  assert.equal(failPast.ok, false);
  assert.match(failPast.error, /future time slot/i);
  assertLedgerReconciles(state);
});

// 14. Full reconciliation check across multi-step flow
test('Reconciliation holds after every step in a multi-step lifecycle', () => {
  let state = createSeedState(BASE_NOW);
  assertLedgerReconciles(state);

  const offerRes = createOffer(
    state,
    'm6',
    {
      title: 'Statistical Testing Workshop',
      category: 'Data & Math',
      level: 'Intermediate',
      durationMin: 30,
      cost: 2,
      slots: [BASE_NOW + 3 * HOUR_MS, BASE_NOW + 10 * HOUR_MS],
    },
    BASE_NOW
  );
  assert.equal(offerRes.ok, true);
  state = offerRes.state;
  assertLedgerReconciles(state);

  const bookRes = bookSlot(state, 'm4', offerRes.offer.id, offerRes.offer.slots[0].id, BASE_NOW);
  assert.equal(bookRes.ok, true);
  state = bookRes.state;
  assertLedgerReconciles(state);

  const completeRes = completeBooking(state, 'm6', bookRes.booking.id, BASE_NOW + 3 * HOUR_MS);
  assert.equal(completeRes.ok, true);
  state = completeRes.state;
  assertLedgerReconciles(state);

  const rateRes = rateBooking(state, 'm4', bookRes.booking.id, 5);
  assert.equal(rateRes.ok, true);
  state = rateRes.state;
  assertLedgerReconciles(state);
});

// 15. getRefundPreview matches 2-hour refund rule
test('getRefundPreview returns full refund at >= 2h and floor(50%) under 2h', () => {
  const sampleBooking = { cost: 3, startTs: BASE_NOW + 5 * HOUR_MS };
  const fullPreview = getRefundPreview(sampleBooking, BASE_NOW);
  assert.equal(fullPreview.isFullRefund, true);
  assert.equal(fullPreview.refundAmount, 3);

  const lateBooking = { cost: 3, startTs: BASE_NOW + 1 * HOUR_MS };
  const halfPreview = getRefundPreview(lateBooking, BASE_NOW);
  assert.equal(halfPreview.isFullRefund, false);
  assert.equal(halfPreview.refundAmount, 1);
});

console.log(`\nAll ${passed} engine tests passed.`);
