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

// 16. Cancel at exact 2h0m boundary gives full refund
test('Cancel at exact 2h0m before start gives full refund', () => {
  const state = createSeedState(BASE_NOW);
  const booked = bookSlot(state, 'm5', 'off-1', 'slot-1-5h', BASE_NOW);
  assert.equal(booked.ok, true);
  const exactTwoHoursBefore = booked.booking.startTs - 2 * HOUR_MS;
  const cancelled = cancelBooking(booked.state, 'm5', booked.booking.id, exactTwoHoursBefore);
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.refundAmount, 3);
  assertLedgerReconciles(cancelled.state);
});

// 17. Cancel under 2h with cost 1, 4, 5 and re-bookability of freed slot
test('Cancel under 2h refunds floor(cost*0.5) including 0 for cost 1, and frees slot', () => {
  let state = createSeedState(BASE_NOW);
  // Create offers of cost 1, 4, 5 starting in 1 hour
  const makeOffer = (cost) =>
    createOffer(
      state,
      'm2',
      {
        title: `Cost ${cost} session`,
        category: 'Programming',
        level: 'Beginner',
        durationMin: 30,
        cost,
        slots: [BASE_NOW + 1 * HOUR_MS],
      },
      BASE_NOW
    );

  const o1 = makeOffer(1);
  assert.equal(o1.ok, true);
  state = o1.state;

  const o4 = makeOffer(4);
  assert.equal(o4.ok, true);
  state = o4.state;

  const o5 = makeOffer(5);
  assert.equal(o5.ok, true);
  state = o5.state;

  const b1 = bookSlot(state, 'm4', o1.offer.id, o1.offer.slots[0].id, BASE_NOW);
  assert.equal(b1.ok, true);
  const c1 = cancelBooking(b1.state, 'm4', b1.booking.id, BASE_NOW);
  assert.equal(c1.ok, true);
  assert.equal(c1.refundAmount, 0);
  const zeroEntry = c1.state.ledger.find(
    (e) => e.bookingId === b1.booking.id && e.type === 'refund'
  );
  assert.equal(zeroEntry.amount, 0);
  assertLedgerReconciles(c1.state);

  // Freed slot is bookable again by another member
  const rebook = bookSlot(c1.state, 'm5', o1.offer.id, o1.offer.slots[0].id, BASE_NOW);
  assert.equal(rebook.ok, true);
  assertLedgerReconciles(rebook.state);

  // Cost 4 -> refund 2; Cost 5 -> refund 2
  const b4 = bookSlot(rebook.state, 'm4', o4.offer.id, o4.offer.slots[0].id, BASE_NOW);
  const c4 = cancelBooking(b4.state, 'm4', b4.booking.id, BASE_NOW);
  assert.equal(c4.refundAmount, 2);

  const b5 = bookSlot(c4.state, 'm4', o5.offer.id, o5.offer.slots[0].id, BASE_NOW);
  const c5 = cancelBooking(b5.state, 'm4', b5.booking.id, BASE_NOW);
  assert.equal(c5.refundAmount, 2);
  assertLedgerReconciles(c5.state);
});

// 18. Mentor completion ownership and cancelled-cannot-complete
test('Mentor cannot complete another mentor offer or a cancelled booking', () => {
  const state = createSeedState(BASE_NOW);
  // SS-104A2 is mentored by m2; m3 must be blocked
  const wrongMentor = completeBooking(state, 'm3', 'SS-104A2', BASE_NOW);
  assert.equal(wrongMentor.ok, false);
  assert.match(wrongMentor.error, /mentor/i);

  // Book and cancel, then try completing after start time
  const booked = bookSlot(state, 'm5', 'off-1', 'slot-1-5h', BASE_NOW);
  const cancelled = cancelBooking(booked.state, 'm5', booked.booking.id, BASE_NOW);
  const afterCancelComplete = completeBooking(
    cancelled.state,
    'm2',
    booked.booking.id,
    booked.booking.startTs + 1000
  );
  assert.equal(afterCancelComplete.ok, false);
  assert.match(afterCancelComplete.error, /Cancelled/i);
  assertLedgerReconciles(cancelled.state);
});

// 19. Touching end-to-start slots (30m + 60m) do NOT overlap
test('Touching end-to-start slots do not overlap; partial overlap is blocked', () => {
  let state = createSeedState(BASE_NOW);
  const t0 = BASE_NOW + 10 * HOUR_MS;
  const o30 = createOffer(
    state,
    'm2',
    {
      title: '30m Touch',
      category: 'Programming',
      level: 'Beginner',
      durationMin: 30,
      cost: 1,
      slots: [t0],
    },
    BASE_NOW
  );
  state = o30.state;

  const o60 = createOffer(
    state,
    'm3',
    {
      title: '60m Touch & Overlap',
      category: 'Design & Craft',
      level: 'Beginner',
      durationMin: 60,
      cost: 1,
      slots: [t0 + 30 * 60 * 1000, t0 + 15 * 60 * 1000],
    },
    BASE_NOW
  );
  state = o60.state;

  const b1 = bookSlot(state, 'm5', o30.offer.id, o30.offer.slots[0].id, BASE_NOW);
  assert.equal(b1.ok, true);
  state = b1.state;

  // Touching end-to-start (t0 + 30m) succeeds
  const touchSlot = o60.offer.slots.find((s) => s.startTs === t0 + 30 * 60 * 1000);
  const overlapSlot = o60.offer.slots.find((s) => s.startTs === t0 + 15 * 60 * 1000);

  const bTouch = bookSlot(state, 'm5', o60.offer.id, touchSlot.id, BASE_NOW);
  assert.equal(bTouch.ok, true);

  // Partial overlap (t0 + 15m) is blocked
  const bOverlap = bookSlot(state, 'm5', o60.offer.id, overlapSlot.id, BASE_NOW);
  assert.equal(bOverlap.ok, false);
  assert.match(bOverlap.error, /overlaps/i);
  assertLedgerReconciles(bTouch.state);
});

// 20. Seeded 200-action randomized sequence preserves balance = 10 + ledger sum
test('200-action seeded random sequence preserves ledger reconciliation', () => {
  let seed = 421337;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  let state = createSeedState(BASE_NOW);
  let simNow = BASE_NOW;

  for (let step = 0; step < 200; step += 1) {
    simNow += Math.floor(rand() * 30) * 60 * 1000;
    const action = Math.floor(rand() * 5);

    if (action === 0) {
      const member = pick(state.members);
      const offer = pick(state.offers);
      const slot = pick(offer.slots);
      const res = bookSlot(state, member.id, offer.id, slot.id, simNow);
      if (res.ok) state = res.state;
    } else if (action === 1 && state.bookings.length > 0) {
      const booking = pick(state.bookings);
      const res = cancelBooking(state, booking.learnerId, booking.id, simNow);
      if (res.ok) state = res.state;
    } else if (action === 2 && state.bookings.length > 0) {
      const booking = pick(state.bookings);
      const res = completeBooking(state, booking.mentorId, booking.id, simNow);
      if (res.ok) state = res.state;
    } else if (action === 3 && state.bookings.length > 0) {
      const booking = pick(state.bookings);
      const stars = 1 + Math.floor(rand() * 5);
      const res = rateBooking(state, booking.learnerId, booking.id, stars);
      if (res.ok) state = res.state;
    } else {
      const mentor = pick(state.members);
      const res = createOffer(
        state,
        mentor.id,
        {
          title: `Skill ${step}`,
          category: 'Programming',
          level: 'Beginner',
          durationMin: rand() > 0.5 ? 30 : 60,
          cost: 1 + Math.floor(rand() * 5),
          slots: [simNow + (1 + Math.floor(rand() * 12)) * HOUR_MS],
        },
        simNow
      );
      if (res.ok) state = res.state;
    }

    assertLedgerReconciles(state);
    for (const m of state.members) {
      const sum = state.ledger
        .filter((e) => e.memberId === m.id)
        .reduce((acc, e) => acc + e.amount, 0);
      assert.equal(getBalance(state, m.id), 10 + sum);
    }
  }
});

console.log(`\nAll ${passed} engine tests passed.`);

// 22. Signed-in self member ("u-test") starts with 10, books, hosts, and reconciles
test('Self member (u-test, isSelf: true) starts with 10, books, hosts, and reconciles', () => {
  const base = createSeedState(BASE_NOW);
  const selfMember = { id: 'u-test', name: 'Test User', avatar: 'TU', isSelf: true };
  let state = {
    ...base,
    activeMemberId: 'u-test',
    members: [selfMember, ...base.members],
  };

  assert.equal(getBalance(state, 'u-test'), 10);
  assertLedgerReconciles(state);

  // Book a 3-credit offer (off-1, slot-1-5h) -> balance 7
  const bookRes = bookSlot(state, 'u-test', 'off-1', 'slot-1-5h', BASE_NOW);
  assert.equal(bookRes.ok, true);
  state = bookRes.state;
  assert.equal(getBalance(state, 'u-test'), 7);
  assertLedgerReconciles(state);

  // Create an offer as u-test and have demo member m2 book it
  const offerRes = createOffer(
    state,
    'u-test',
    {
      title: 'Self Member Workshop',
      category: 'Programming',
      level: 'Beginner',
      durationMin: 30,
      cost: 2,
      slots: [BASE_NOW + 6 * HOUR_MS],
    },
    BASE_NOW
  );
  assert.equal(offerRes.ok, true);
  state = offerRes.state;

  const demoBook = bookSlot(state, 'm2', offerRes.offer.id, offerRes.offer.slots[0].id, BASE_NOW);
  assert.equal(demoBook.ok, true);
  state = demoBook.state;

  assert.equal(getBalance(state, 'm2'), 8);
  assertLedgerReconciles(state);
});
